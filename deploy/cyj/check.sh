#!/usr/bin/env bash
set -euo pipefail

# Unified AIXHub (chongyejia/new-api) quality, K8s contract, and upstream-diff guardrail.
#
# Modes:
#   (default / --fast)  All deterministic guardrails + bun typecheck + CYJ oxlint + CYJ copyright + CYJ tests
#   --pre-commit        Fast local git pre-commit checks on staged changes + repo invariants
#   --ci                Yunxiao pre-build checks (zero Node/Bun dependency on runner host)
#   --full              Everything in --fast plus the full 246-file Vitest suite

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_DIR"

MODE="fast"
for arg in "$@"; do
  case "$arg" in
    --fast) MODE="fast" ;;
    --pre-commit) MODE="pre-commit" ;;
    --ci) MODE="ci" ;;
    --full) MODE="full" ;;
    -h|--help)
      sed -n '4,11p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg (expected --fast | --pre-commit | --ci | --full)" >&2
      exit 2
      ;;
  esac
done

PASS_COUNT=0
FAIL_COUNT=0

pass() {
  PASS_COUNT=$((PASS_COUNT + 1))
  printf '  [PASS] %s\n' "$1"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  printf '  [FAIL] %s\n' "$1" >&2
}

resolve_upstream_ref() {
  for ref in upstream/main upstream-main origin/upstream-main; do
    if git rev-parse --verify --quiet "$ref" >/dev/null 2>&1; then
      printf '%s\n' "$ref"
      return 0
    fi
  done
  return 1
}

UPSTREAM_REF="$(resolve_upstream_ref || true)"

# -----------------------------------------------------------------------------
# 1. License & Attribution Protection (AGPLv3)
# -----------------------------------------------------------------------------
echo "[1/6] Checking AGPLv3 license & attribution files..."
missing_licenses=()
for f in LICENSE NOTICE THIRD-PARTY-LICENSES.md; do
  if [[ ! -s "$f" ]]; then
    missing_licenses+=("$f")
  fi
done
if [[ ${#missing_licenses[@]} -gt 0 ]]; then
  fail "Missing or empty required license files: ${missing_licenses[*]}"
else
  pass "LICENSE, NOTICE, THIRD-PARTY-LICENSES.md intact"
fi

# -----------------------------------------------------------------------------
# 2. K8s ConfigMap, Dockerfile Go Version, and UPSTREAM_VERSION Contract
# -----------------------------------------------------------------------------
echo "[2/6] Checking K8s ConfigMap, Dockerfile Go version, and UPSTREAM_VERSION..."
yaml_cm_val() {
  local key="$1" file="$2"
  awk -v k="$key" '
    $0 ~ "^[ \t]*" k ":" {
      sub("^[ \t]*" k ":[ \t]*", "")
      gsub(/["'\'' \r\t]/, "")
      print
      exit
    }
  ' "$file"
}

CM_FILE="deploy/cyj/k8s/configmap.yaml"
if [[ ! -f "$CM_FILE" ]]; then
  fail "Missing $CM_FILE"
else
  cookie_secure="$(yaml_cm_val SESSION_COOKIE_SECURE "$CM_FILE" | tr '[:upper:]' '[:lower:]')"
  trusted_url="$(yaml_cm_val SESSION_COOKIE_TRUSTED_URL "$CM_FILE")"
  if [[ "$cookie_secure" == "true" ]]; then
    if [[ -z "$trusted_url" || ! "$trusted_url" =~ ^https:// ]]; then
      fail "$CM_FILE sets SESSION_COOKIE_SECURE=true without a valid https:// SESSION_COOKIE_TRUSTED_URL (causes pod CrashLoopBackOff)"
    else
      pass "ConfigMap SESSION_COOKIE_SECURE=true paired with SESSION_COOKIE_TRUSTED_URL=$trusted_url"
    fi
  else
    fail "$CM_FILE must set SESSION_COOKIE_SECURE=true (got: '${cookie_secure:-empty}')"
  fi
  trusted_proxies="$(yaml_cm_val TRUSTED_PROXIES "$CM_FILE")"
  if [[ -z "$trusted_proxies" ]]; then
    fail "$CM_FILE must set TRUSTED_PROXIES explicitly (e.g. 10.249.0.0/16,127.0.0.1/32)"
  else
    pass "ConfigMap TRUSTED_PROXIES=$trusted_proxies"
  fi
fi

GO_VER="$(awk '/^go [0-9]+\.[0-9]+/{print $2; exit}' go.mod || true)"
if [[ -z "$GO_VER" ]]; then
  fail "Could not parse Go version from go.mod"
elif ! grep -q "base-golang:${GO_VER}-alpine" Dockerfile; then
  fail "Dockerfile GOLANG_IMAGE does not match go.mod (go $GO_VER) — sync ACR base-golang:${GO_VER}-alpine and update Dockerfile"
else
  pass "Dockerfile base-golang:${GO_VER}-alpine matches go.mod"
fi

UPSTREAM_VER_FILE="deploy/cyj/UPSTREAM_VERSION"
UPSTREAM_VER="$(tr -d '\r\n ' < "$UPSTREAM_VER_FILE" 2>/dev/null || true)"
if [[ -z "$UPSTREAM_VER" || ! "$UPSTREAM_VER" =~ ^v[0-9]+\.[0-9]+ ]]; then
  fail "$UPSTREAM_VER_FILE must contain a valid vX.Y tag (got: '$UPSTREAM_VER')"
elif [[ -n "$UPSTREAM_REF" ]]; then
  LATEST_TAG="$(git describe --tags --abbrev=0 --match 'v*' "$UPSTREAM_REF" 2>/dev/null || true)"
  if [[ -n "$LATEST_TAG" && "$LATEST_TAG" != "$UPSTREAM_VER" ]]; then
    fail "$UPSTREAM_VER_FILE ($UPSTREAM_VER) drifted from $UPSTREAM_REF tag ($LATEST_TAG)"
  else
    pass "UPSTREAM_VERSION=$UPSTREAM_VER matches $UPSTREAM_REF"
  fi
else
  pass "UPSTREAM_VERSION=$UPSTREAM_VER (shallow CI clone; upstream ref skipped)"
fi

# -----------------------------------------------------------------------------
# 3. Protected Upstream Zero-Diff Guardrail
# -----------------------------------------------------------------------------
echo "[3/6] Checking protected upstream-owned files (0-diff boundary)..."
PROTECTED_LIST="deploy/cyj/PROTECTED_UPSTREAM_FILES"
if [[ ! -f "$PROTECTED_LIST" ]]; then
  fail "Missing $PROTECTED_LIST"
elif [[ -z "$UPSTREAM_REF" ]]; then
  pass "Skipped upstream diff check (no upstream/main ref in shallow CI clone)"
else
  violations=()
  while IFS= read -r path; do
    [[ -z "$path" || "$path" =~ ^[[:space:]]*# ]] && continue
    if [[ "$MODE" == "pre-commit" ]]; then
      if ! git diff --cached --quiet "$UPSTREAM_REF" -- "$path" 2>/dev/null; then
        violations+=("$path")
      fi
    else
      if ! git diff --quiet "$UPSTREAM_REF" -- "$path" 2>/dev/null; then
        violations+=("$path")
      fi
    fi
  done < "$PROTECTED_LIST"

  if [[ ${#violations[@]} -gt 0 ]]; then
    fail "Protected upstream-owned files have local diffs (move brand copy to web/src/i18n/brand-locales/ or styles to web/src/styles/index.css [data-slot]):"
    for v in "${violations[@]}"; do
      printf '         - %s\n' "$v" >&2
    done
  else
    protected_count="$(grep -cvE '^[ \t]*(#|$)' "$PROTECTED_LIST")"
    pass "All ${protected_count} protected upstream-owned files are 0-diff vs $UPSTREAM_REF"
  fi
fi

if [[ "$MODE" == "ci" ]]; then
  echo "Summary (ci): pass=$PASS_COUNT fail=$FAIL_COUNT"
  [[ $FAIL_COUNT -eq 0 ]]
  exit $?
fi

# Resolve Bun binary (required for local checks)
BUN_BIN="$(PATH="$HOME/.local/share/mise/shims:$HOME/.bun/bin:/opt/homebrew/bin:$HOME/.local/bin:$PATH" command -v bun 2>/dev/null || true)"
if [[ -z "$BUN_BIN" ]]; then
  fail "bun not found on PATH. Install with: mise use -g bun@1.4.4"
  echo "Summary ($MODE): pass=$PASS_COUNT fail=$FAIL_COUNT"
  exit 1
fi

# Gather CYJ-touched frontend files relative to web/
collect_web_files() {
  if [[ "$MODE" == "pre-commit" ]]; then
    git diff --cached --name-only --diff-filter=ACMR -- 'web/src/*' 'web/scripts/*'
  elif [[ -n "$UPSTREAM_REF" ]]; then
    {
      git diff --name-only --diff-filter=ACMR "$UPSTREAM_REF" -- 'web/src/*' 'web/scripts/*'
      git ls-files --others --exclude-standard -- 'web/src/*' 'web/scripts/*'
    } | sort -u
  else
    git status --porcelain -- 'web/src/*' 'web/scripts/*' | awk '{print $2}'
  fi
}

TOUCHED_WEB_FILES="$(collect_web_files | sed '/^$/d' || true)"

# -----------------------------------------------------------------------------
# 4. CYJ-Scoped Copyright Header Check
# -----------------------------------------------------------------------------
echo "[4/6] Checking QuantumNous AGPLv3 copyright headers on CYJ-touched files..."
if [[ -z "$TOUCHED_WEB_FILES" ]]; then
  pass "No touched web/src or web/scripts files to check"
else
  COPYRIGHT_OUT="$(cd web && node scripts/add-copyright.mjs --check 2>&1 || true)"
  FLAGGED_REL="$(printf '%s\n' "$COPYRIGHT_OUT" | sed -n 's/^- //p')"
  bad_headers=()
  while IFS= read -r rel; do
    [[ -z "$rel" ]] && continue
    if printf '%s\n' "$TOUCHED_WEB_FILES" | grep -Fxq "web/$rel"; then
      bad_headers+=("web/$rel")
    fi
  done <<< "$FLAGGED_REL"

  if [[ ${#bad_headers[@]} -gt 0 ]]; then
    fail "Missing or outdated AGPLv3 copyright headers in CYJ-touched files (fix with: cd web && node scripts/add-copyright.mjs):"
    for b in "${bad_headers[@]}"; do
      printf '         - %s\n' "$b" >&2
    done
  else
    pass "All CYJ-touched web files have valid copyright headers"
  fi
fi

# -----------------------------------------------------------------------------
# 5. Frontend Lint (oxlint on CYJ-touched JS/TS files) & Typecheck (bun check -b)
# -----------------------------------------------------------------------------
echo "[5/6] Checking frontend oxlint and TypeScript (bun check -b)..."
LINT_TARGETS="$(printf '%s\n' "$TOUCHED_WEB_FILES" | grep -E '\.(ts|tsx|js|jsx|mjs|cjs)$' | sed 's|^web/||' || true)"
if [[ -n "$LINT_TARGETS" ]]; then
  if (cd web && printf '%s\n' "$LINT_TARGETS" | xargs ./node_modules/.bin/oxlint -c .oxlintrc.json --quiet); then
    pass "oxlint passed on $(printf '%s\n' "$LINT_TARGETS" | wc -l | tr -d ' ') CYJ-touched JS/TS files"
  else
    fail "oxlint reported errors in CYJ-touched files"
  fi
else
  pass "No JS/TS files in scope for oxlint"
fi

if [[ "$MODE" != "pre-commit" ]]; then
  if (cd web && "$BUN_BIN" check -b); then
    pass "bun check -b passed (0 TypeScript errors)"
  else
    fail "bun check -b failed"
  fi
else
  pass "Skipped full bun check -b in --pre-commit mode (run ./deploy/cyj/check.sh before push)"
fi

# -----------------------------------------------------------------------------
# 6. Frontend Unit Tests (Vitest)
# -----------------------------------------------------------------------------
echo "[6/6] Running frontend unit tests..."
if [[ "$MODE" == "pre-commit" ]]; then
  pass "Skipped Vitest in --pre-commit mode (run ./deploy/cyj/check.sh before push)"
elif [[ "$MODE" == "full" ]]; then
  if (cd web && "$BUN_BIN" run test); then
    pass "Full Vitest suite passed"
  else
    fail "Full Vitest suite failed"
  fi
else
  CYJ_TESTS=(
    src/i18n/__tests__/brand-overlays.test.ts
    src/i18n/__tests__/usage-log-headers.test.ts
    src/features/home/lib/__tests__/home-catalog.test.ts
    src/features/pricing/components/__tests__/model-perf-badge.test.tsx
    src/features/channels/components/__tests__/channel-quick-options.test.tsx
    src/features/usage-logs/components/__tests__/mobile-card.test.tsx
  )
  if (cd web && "$BUN_BIN" x vitest run "${CYJ_TESTS[@]}"); then
    pass "CYJ Vitest regression suites passed (${#CYJ_TESTS[@]} files)"
  else
    fail "CYJ Vitest regression suites failed"
  fi
fi

echo "Summary ($MODE): pass=$PASS_COUNT fail=$FAIL_COUNT"
[[ $FAIL_COUNT -eq 0 ]]

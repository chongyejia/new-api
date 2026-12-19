#!/usr/bin/env bash
set -euo pipefail

# Install repo-local .git/hooks/pre-commit chained after the global gitleaks/AI-guard hook.
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
HOOK_PATH="$REPO_DIR/.git/hooks/pre-commit"

cat > "$HOOK_PATH" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel)"
if [[ "${SKIP_CYJ_CHECK:-0}" != "1" && -x "$REPO_ROOT/deploy/cyj/check.sh" ]]; then
  exec "$REPO_ROOT/deploy/cyj/check.sh" --pre-commit
fi
EOF

chmod +x "$HOOK_PATH"
echo "Installed repo-local pre-commit hook at $HOOK_PATH"

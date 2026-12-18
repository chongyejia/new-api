#!/usr/bin/env bash
set -euo pipefail

# Safely mirror upstream QuantumNous/new-api without rewriting history (--force is forbidden).
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_DIR"

echo "[1/5] Fetching upstream QuantumNous/new-api (including tags)..."
git fetch upstream --tags

echo "[2/5] Fast-forwarding upstream-main to upstream/main..."
if git show-ref --verify --quiet refs/heads/upstream-main; then
  git branch -f upstream-main upstream/main
else
  git branch upstream-main upstream/main
fi

echo "[3/5] Checking current branch..."
CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$CURRENT_BRANCH" != "cyj-internal" ]]; then
  echo "Switch to cyj-internal before merging upstream updates (currently: $CURRENT_BRANCH)." >&2
  exit 1
fi

echo "[4/5] Merging upstream/main into cyj-internal (--no-edit)..."
git merge --no-edit upstream/main

echo "[5/5] Updating UPSTREAM_VERSION and checking ACR base-golang preflight..."
UPSTREAM_TAG="$(git describe --tags --abbrev=0 --match 'v*' upstream/main 2>/dev/null || true)"
if [[ -n "$UPSTREAM_TAG" ]]; then
  printf '%s\n' "$UPSTREAM_TAG" > deploy/cyj/UPSTREAM_VERSION
  echo "Stamped deploy/cyj/UPSTREAM_VERSION = $UPSTREAM_TAG"
fi

GO_VER="$(awk '/^go [0-9]+\.[0-9]+/{print $2; exit}' go.mod || true)"
if [[ -n "$GO_VER" ]]; then
  ACR_GO_IMG="registry.cn-shanghai.aliyuncs.com/chongyejia/base-golang:${GO_VER}-alpine"
  if ! grep -q "base-golang:${GO_VER}-alpine" Dockerfile; then
    echo "WARN: go.mod requires go ${GO_VER} — update Dockerfile GOLANG_IMAGE to ${ACR_GO_IMG}" >&2
  fi
  if command -v docker >/dev/null 2>&1; then
    if ! docker manifest inspect "$ACR_GO_IMG" >/dev/null 2>&1; then
      echo "WARN: ACR mirror ${ACR_GO_IMG} not found yet. Sync linux/amd64 image before triggering Yunxiao!" >&2
    fi
  fi
fi

echo "Done. Review diff vs upstream/main with: git diff upstream/main --stat"

# AIXHub (`new-api`) Live Operations & Release Runbook

Disclosed operational reference for `https://aixhub.engine17.cn` (K8s namespace `one-api`, Yunxiao pipeline `aixhub-new-api-prod` / `pipelineId: 5406341`). Store references only; keep all secret values in 1Password and K8s Secrets.

## 1. Credentials & Access Boundaries

- **Read-only API PAT** (model catalog, channel audit, health):
  `~/.local/bin/agent-env run --service aixhub-ro -- <command>`
- **Admin console / mutating API session** (requires explicit user authorization):
  1Password item ID `6pvk2sugtbxtm3djdprxe36qbm` (`aixhub.engine17.cn`).
- **K8s Secrets**: mount via `secretKeyRef` only; keep `one-api-secrets` out of Git and out of shell output.

## 2. Runtime & API Contracts (Gotchas)

- **Session cookie hardening pair**: `SESSION_COOKIE_SECURE=true` in `one-api-config` REQUIRES `SESSION_COOKIE_TRUSTED_URL=https://aixhub.engine17.cn`. Setting `SESSION_COOKIE_SECURE=true` alone causes immediate container startup exit (`CrashLoopBackOff`). Enforced statically by `./deploy/cyj/check.sh`.
- **Admin session logout & OriginGuard**:
  - Endpoint is `POST /api/user/auth/logout` (not `/api/user/logout`).
  - `SessionCookieOriginGuard` requires `Origin: https://aixhub.engine17.cn` (untrusted origins return `HTTP 403`; trusted origin returns `HTTP 200`).
- **Channel status toggle (`v1.0.0-rc.53+`)**:
  - `PUT /api/channel/` rejects a `status` field (`Invalid parameters`). Toggle channel status via `POST /api/channel/:id/status` with `{"status": 1|2}`.
- **Multi-replica cache propagation**:
  - `one-api` runs 2 replicas syncing via Redis PubSub. After mutating channels, `ModelMeta`, or vendors via Admin API, wait ~200ms before asserting convergence and verify across 6 consecutive probes.
- **Alibaba task plugin (`type=17`, Channel `#9`)**:
  - `plugins/tasks/alibaba/plugin.js` natively routes `wan3.0-video`, `wan3.0-video-prime`, and `happywan`. Only alias `happywan-prime -> wan3.0-video-prime` via channel `model_mapping`.

## 3. ACR Base Image Preflight

Check ACR base image mirrors in one command (avoid guessing `aliyun cr` REST paths):

```bash
docker manifest inspect registry.cn-shanghai.aliyuncs.com/chongyejia/base-golang:<go_ver>-alpine
docker manifest inspect registry.cn-shanghai.aliyuncs.com/chongyejia/base-bun:1.4.4
```

If an upstream Go bump requires a new mirror (`linux/amd64`):

```bash
docker pull --platform linux/amd64 golang:<go_ver>-alpine
docker tag golang:<go_ver>-alpine registry.cn-shanghai.aliyuncs.com/chongyejia/base-golang:<go_ver>-alpine
docker push registry.cn-shanghai.aliyuncs.com/chongyejia/base-golang:<go_ver>-alpine
```

## 4. Standard Verification, Release Watch & Rollback

- **Pre-push guardrail** (fast, ~8s; pass `--full` before upstream merges):
  ```bash
  ./deploy/cyj/check.sh
  ```
- **Trigger Yunxiao release** (`pipelineId: 5406341`, `organizationId: 611a7c8f1bd96aa110f1db41`):
  Pass `EXPECTED_SOURCE_COMMIT=<40-char HEAD SHA>` after pushing `cyj-internal` to both `codeup` and `origin`.
- **Inspect or watch pipeline & ACK rollout** (compact output, avoids large MCP JSON dumps):
  ```bash
  ./deploy/cyj/watch-release.sh                # latest run summary
  ./deploy/cyj/watch-release.sh 8              # specific run summary
  ./deploy/cyj/watch-release.sh --wait 8       # wait for build + kubectl rollout status
  ```
- **Post-deploy live acceptance** (read-only, multi-replica + OriginGuard + K8s pods):
  ```bash
  python3 deploy/cyj/verify-live.py --expect-commit <shortsha> --k8s
  ```
- **Record deployed image tag**: update `deploy/cyj/k8s/deployment.yaml` after acceptance.
- **Fast rollback**:
  ```bash
  kubectl -n one-api rollout undo deploy/one-api
  ```

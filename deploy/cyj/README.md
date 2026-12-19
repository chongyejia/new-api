# 宠业家 New API（AIXHub）仓库治理与上游同步规范

> 本仓库 Fork 自 [`QuantumNous/new-api`](https://github.com/QuantumNous/new-api)，是宠业家统一大模型网关（域名 `https://aixhub.engine17.cn`，K8s 命名空间 `one-api`）的代码基线。

## 文档与脚本索引

- **现网运维、凭据引用与发版排障**：[`deploy/cyj/OPS_RUNBOOK.md`](./OPS_RUNBOOK.md)
- **代码审查判断型标准（Review Agent 专用）**：[`deploy/cyj/CODING_STANDARDS.md`](./CODING_STANDARDS.md)
- **统一前置门禁**：`./deploy/cyj/check.sh`（支持 `--pre-commit` / `--ci` / 默认 `--fast` / `--full`），受保护零差异清单见 [`PROTECTED_UPSTREAM_FILES`](./PROTECTED_UPSTREAM_FILES)
- **安装仓库级 Git pre-commit 钩子**：`./deploy/cyj/install-hooks.sh`
- **云效发布观测（精简输出）**：`./deploy/cyj/watch-release.sh [--wait] [run_id]`
- **现网只读验收**：`python3 deploy/cyj/verify-live.py --expect-commit <shortsha> --k8s`

## 1. 仓库与分支约定

- **GitHub 远端（`origin`）**：`https://github.com/chongyejia/new-api`
- **上游远端（`upstream`）**：`https://github.com/QuantumNous/new-api`
- **云效 Codeup 私有镜像（`codeup`）**：`https://codeup.aliyun.com/chongyejia/new-api`（国内 CI/CD 构建真源）
- **核心分支**：
  - `upstream-main`：只读镜像 `upstream/main`，禁止人工直接提交。
  - `cyj-internal`：宠业家主发布分支，始终通过 `./deploy/cyj/sync-upstream.sh` 合并 `upstream/main` 跟进社区更新，严禁 `git push --force`。

## 2. 三层零入侵优先迭代边界

为避免升级上游时产生 Go/React 源码冲突，所有内部需求按优先级分层落地：

1. **L1（首选，零代码修改）**：模型定价、渠道分组、倍率、限流、插件市场、K8s 环境变量均优先通过管理后台与 `one-api-config` 配置。
2. **L2（次选，仓库外扩展）**：内部消费侧集成（如 `cyjdata-index` 账本、SSO 对接）维护在消费侧或独立服务中。
3. **L3（最后手段，接缝隔离）**：
   - 前端品牌文案统一写在 `web/src/i18n/brand-locales/*.json`（经 `web/src/i18n/brand-overlays.ts` 注入），保持 7 个上游 `web/src/i18n/locales/*.json` 零差异；
   - 前端宠业家黄 VI 样式统一写在 `web/src/styles/index.css`（`@layer components` `[data-slot]` 接缝）与 `theme.css` / `theme-presets.css`，保持 `PROTECTED_UPSTREAM_FILES` 列表内 33 个上游文件零差异；
   - 保留 AGPLv3 协议文件（`LICENSE`、`NOTICE`、`THIRD-PARTY-LICENSES.md`）与源码 QuantumNous 版权头，由 `./deploy/cyj/check.sh` 强制校验。

## 3. 上游同步与本地校验流程

```bash
cd /Users/luban/codebase/new-api
git switch cyj-internal
./deploy/cyj/sync-upstream.sh
./deploy/cyj/check.sh --full
git diff upstream/main --stat
git push origin upstream-main cyj-internal
git push codeup upstream-main cyj-internal
```

## 4. K8s 基线与云效流水线

- [`deploy/cyj/k8s/`](./k8s/) 保存非敏感基线（当前线上镜像标签以集群与 [`k8s/deployment.yaml`](./k8s/deployment.yaml) 为准）；`one-api-secrets` 仅存在于集群侧，禁止落库。
- 云效流水线 [`yunxiao-newapi-prod.pipeline.yaml`](./yunxiao-newapi-prod.pipeline.yaml)（`pipelineId: 5406341`）在构建前自动执行 `bash deploy/cyj/check.sh --ci`，并从 [`UPSTREAM_VERSION`](./UPSTREAM_VERSION) 生成 `VERSION`（`<upstream>+cyj.<shortsha>`）。详细触发、ACR 镜像检查与回滚步骤见 [`OPS_RUNBOOK.md`](./OPS_RUNBOOK.md)。

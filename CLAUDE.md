# CLAUDE.md — Project Conventions for new-api (AIXHub Fork)

## CYJ Fork (`cyj-internal` / AIXHub)

This fork ships Chongyejia's white-label AI gateway **AIXHub** (`https://aixhub.engine17.cn`, K8s `one-api`). Keep user-facing branding in `web/src/i18n/brand-locales/` and `web/src/styles/` while keeping AGPLv3 attribution (`LICENSE`, `NOTICE`, `THIRD-PARTY-LICENSES.md`, and QuantumNous source headers) intact.

Load only the reference your task branch needs:

- **UI branding, seams, or upstream sync**: read `deploy/cyj/README.md` (and `web/AGENTS.md` before editing `web/`). Run `./deploy/cyj/check.sh` before pushing.
- **Live ops, credentials, K8s, or Yunxiao deploy**: read `deploy/cyj/OPS_RUNBOOK.md`.
- **Code review**: read `deploy/cyj/CODING_STANDARDS.md`.
- **Go backend, task plugins, or core gateway changes**: read the repo-root `AGENTS.md` in full before planning or editing.
- **Billing changes** (as defined under **Billing rules** in `AGENTS.md`): also read `.agents/rules/billing.md` in full before planning or editing.

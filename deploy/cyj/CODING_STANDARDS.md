# AIXHub (`cyj-internal`) Review Standards

Read during code review. Mechanical checks (TypeScript types, `oxlint`, Vitest, AGPLv3 headers, K8s ConfigMap pairing, Go image version, and the 33 protected zero-diff upstream files) are enforced by `./deploy/cyj/check.sh` and are not repeated here.

## 1. Upstream Minimal-Diff Judgement

- Any newly modified upstream file outside `deploy/cyj/PROTECTED_UPSTREAM_FILES` must have a concrete reason why L1 admin config, `web/src/i18n/brand-locales/`, or the `web/src/styles/index.css` `[data-slot]` seam cannot satisfy the requirement.
- Flag shallow className-only tweaks to upstream `components/ui/*` or feature components; absorb them into `[data-slot]` rules or add the file to `PROTECTED_UPSTREAM_FILES` once reverted.

## 2. Live Catalog Fidelity on Marketing & Public Pages

- Marketing sections (`hero`, `stats`, `core-architecture`, `pricing-showcase`, docs) must derive model counts, vendor counts, and flagship names from live `/api/pricing` via `web/src/features/home/lib/home-catalog.ts` rather than hardcoding static numbers or stale model IDs.
- Offline fallback fixtures must reflect active production models and stay free of retired/deleted legacy model names.

## 3. Visual, Responsive & Asset Quality

- Verify Chongyejia Yellow VI contrast and surface hierarchy in both light and dark themes.
- Inspect dense card footers (pricing cards, usage log mobile cards, perf badges) at both desktop (`1440px`) and narrow widths to ensure zero text truncation collisions or badge overlap.
- Raster brand assets (`logo.png`, `favicon.ico`) must use true-color RGBA lossless optimization (never low-palette quantization that introduces radial banding on dark backgrounds).

## 4. Verification Discipline

- Visual or CSS seam refactors require rendered browser verification on live or local build with zero console errors and zero failed API calls.
- Live channel/catalog/config mutations require multi-replica verification (`python3 deploy/cyj/verify-live.py --k8s`) after Redis PubSub propagation.

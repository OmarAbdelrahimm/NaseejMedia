# Workflow 10 — Rendering & Delivery

```bash
npm run render -- <timeline.json> <out.mp4> [--vertical] [--preset master|social|proxy] [--concurrency N]
```

## Engine
- Remotion 4 (`@remotion/renderer` `renderMedia`) + bundled headless Chromium 131
  (`scripts/lib/chromium.ts` extracts NSS/NSPR libs, SwiftShader software GL, `gl:'angle-egl'`).
- H.264 + AAC delivery. Presets in `config/render-presets.json`:
  - `master` 1920×1080 CRF 18 veryfast
  - `social` 1080×1920 CRF 20 veryfast
  - `proxy` 960×540 CRF 28 ultrafast (cheap motion proofs)
- Concurrency default 2 (2 vCPU / 3.8 GB). 30 fps unless native cadence favors a documented
  alternative.

## Media staging
`render.ts` stages timeline assets + brand emblem into `public/` as **hardlinks** (Remotion
copies publicDir to a temp bundle and does not follow symlinks). Raw media stays gitignored.

## Efficiency
- Prove complex motion / problematic footage with a short proxy before long masters.
- Reuse cached media and unchanged work; avoid unnecessary regeneration and paid services.
- The composition plays the radio-edit master audio; source visuals are muted.

## Outputs
- `renders/*.mp4` + `*.render.json` (settings, elapsed, dimensions).
- Editable project = this repo + the episode timeline JSON.

## Recovery
- Missing media 404 → re-run render (re-stages public/).
- Chromium lib errors → auto re-extraction.
- Fresh sandbox → `npm install`.

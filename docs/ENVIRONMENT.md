# Phase 0 — Environment & Toolchain Report (actual, verified)

Generated during repository takeover. All values measured in this sandbox.

## Hardware / OS
- CPU: 2 vCPU
- RAM: 3.8 GiB
- Disk: ~20 GiB free on workspace volume
- OS: Debian 12 (bookworm), glibc 2.36
- Node: v22.22.3 · npm: 10.9.8 · Python: 3.11.2

## Repository state at takeover
- Branch `arena/cd556d7e-naseejmedia` from `main` @ `73f0b25`.
- Initial commit contained only `README.md` (one Arabic tagline). Preserved.

## Production toolchain
| Tool | Version / source | Notes |
| --- | --- | --- |
| Remotion | 4.0.547 (`remotion`, `@remotion/cli`, `@remotion/renderer`, `@remotion/bundler`) | Bundles its own compositor |
| Remotion compositor ffmpeg | n7.1 (`@remotion/compositor-linux-x64-gnu`) | **Filter-stripped** — rendering only |
| Script FFmpeg | N-47683 static (`@ffmpeg-installer/ffmpeg`, johnvansickle) | Full filters; restored by `npm install` |
| ffprobe | 4.0.2 static (`ffprobe-static`) | Metadata probing |
| Chromium | 131.0.6778.0 (`@sparticuz/chromium` 131.0.1) | NSS/NSPR libs extracted from `bin/al2023.tar.br`; SwiftShader software GL |
| TypeScript | 5.x · tsx 4.x | ESM (`"type":"module"`); scripts use `createRequire` for CJS deps |
| zod | 3.x | Timeline schema validation |

### Key environment findings
1. **No system FFmpeg/Chromium/fonts** were preinstalled. Everything is provided via npm.
2. Remotion's bundled ffmpeg lacks `testsrc2`, `gradients`, `afade`, `sidechaincompress`,
   `ebur128`, `select`, etc. Scripts therefore use the full `@ffmpeg-installer` build.
   The old (2018) installer build lacks `gradients` and `amix=normalize=0`/`apad=whole_dur`;
   the pipeline uses `testsrc`, `amix … ,volume=N` compensation, and `apad=whole_len=N`.
3. `@sparticuz/chromium` only auto-extracts its bundled libraries on AWS Lambda. In this
   container `scripts/lib/chromium.ts` extracts `al2023.tar.br` manually and sets
   `LD_LIBRARY_PATH`. Verified: `chromium --version` → 131.0.6778.0.
4. Network egress is restricted to `registry.npmjs.org`, `github.com`, `codeload.github.com`,
   `api.github.com`, `pypi.org`, `files.pythonhosted.org`. Google Drive is NOT reachable from
   the sandbox; binaries arrive via the connected Drive connector into `google_drive/`.
5. An attempt to vendor a modern full FFmpeg from the `imageio-ffmpeg` PyPI wheel produced a
   172 MB binary (n9.0.2) — too large for the workspace snapshot budget. Reverted to the
   68 MB installer build in `node_modules` (excluded from snapshots, restored by npm install).

## Fonts (all SIL Open Font License 1.1, bundled locally)
- Cairo 600/700/800 — display / kinetic type
- IBM Plex Sans Arabic 400/500/600 — captions / lower thirds / UI
- Amiri 400/700 — editorial Naskh pull quotes / context cards
- Noto Kufi Arabic 500/700 — identity mark / slogan
Loaded via `@fontsource` CSS imports; `FontGate` blocks the first frame until faces load.

## Brand kit integrity (MD5 verified against Drive)
| File | MD5 | Status |
| --- | --- | --- |
| NASEEJ_Agent_Kit.zip | 2ec5a0d1bd76fd3041c48b6a000aa94f | PASS |
| MASTER_AGENT_PROMPT.md | 0b93f1091f332e468aea4618491f02da | PASS (byte-exact reconstruction) |
| banner_2560x1440.jpg | aab2f531a87091a6152ad50379f337d3 | PASS |
| BC337DBB-…png | 1f8e225590c19da283ab52767033c020 | PASS |
| 9DE50974-…png | 53f961f5a37a2c8bb7e3d24aad5e7e41 | PASS |
| 53DB06C2-…png | e9728a28ead030866929ee901d673271 | PASS |

Kit brand masters (6) imported to `assets/brand/masters` (read-only), dimensions verified
against `manifest.json`. Derived `emblem_bug_120.png` created. Loose source composites
archived under `assets/brand/sources` (gitignored).

## Smoke test result
`npm run smoke` → PASS (technical), REVIEW ONLY (synthetic placeholders).
- Radio edit: I = -14.00 LUFS, TP = -10.00 dBTP, LRA = 9.80
- 16:9 render 1920×1080 @30fps, 17.0s, h264+aac, full decode clean
- 9:16 render 1080×1920 @30fps, 17.0s, h264+aac, full decode clean
- Arabic RTL/shaping verified visually in extracted frames (context card, captions,
  lower thirds, kinetic type, outro). Listening + editorial QC remain UNVERIFIED (owner review).

## Blockers / limitations
- Agent cannot audition audio → listening QC is owner-side.
- Real-source production is blocked until the owner approves an idea and uploads authorized
  assets (mandatory gates).
- `@NaseejMedia` handle availability is unverified.

## Resilience note (2026-11-30, post-reset)
The sandbox was reset between turns: gitignored paths (`google_drive/`, `node_modules/`,
render/audio outputs) were wiped; all tracked files survived. Recovery procedure verified:
1. `npm install` restores the toolchain (binaries ship inside npm packages).
2. `scripts/import-brand.ts` now supports **verify-in-place** mode: when the Drive working
   copy is absent it verifies the persisted masters (MD5 vs last good IMPORT_REPORT +
   dimensions via ffprobe), restores chmod 444, checks the master prompt against the
   verified original MD5, and regenerates derived exports. No re-download needed.
3. `npm run smoke` regenerates all placeholder media, radio edit, renders, SRT and QC.
Result after reset: import PASS (6/6 MD5 matches), smoke PASS 140.9s, both formats.

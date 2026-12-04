# AGENTS.md — NASEEJ | نسيج Permanent Operating Instructions

This file is the persistent operating contract for any agent working in this repository.
The authoritative creative directive is `NASEEJ_Agent_Kit/MASTER_AGENT_PROMPT.md`
(byte-exact copy of the supplied master, MD5 `0b93f1091f332e468aea4618491f02da`).
Read it before any episode work. This file summarizes repo-specific conventions.

## 1. Identity and mission
- Brand: **نسيج | NASEEJ** — independent Arabic editorial media.
- Proposed handle: `@NaseejMedia` (availability NOT verified; never claim it is reserved).
- Slogan: `أصوات متعددة.. ومعنى واحد.` Positioning: `فن صناعة المعنى` (The Art of Meaning).
- We transform authentic, authorized excerpts from multiple speakers into original
  cinematic audiovisual essays. Source clips are evidence/ingredients, not the product.
  Our value is the original thesis, semantic sequencing, narrative, visuals and sound.
- Never produce ordinary compilations or generic motivational edits.

## 2. Communication
- Talk to the owner in **Egyptian Arabic**. Keep code and technical docs in English.
- Report what is done, what is verified, where files are, and the next owner action.
- Never claim a test ran unless it did. Distinguish PASS / FAIL / PARTIAL / UNVERIFIED.

## 3. Mandatory gates (do not skip)
1. **Idea gate (Phase 1):** Ask `إيه الفكرة أو السؤال اللي عايز الحلقة تناقشه؟` before any
   research. If the owner already gave the topic, do not ask again. Agree on thesis,
   audience, emotional destination, form and duration. Offer 3 distinct angles if none.
2. **Asset gate (Phase 4):** Deliver `asset_request.csv` + an Arabic table with exact
   source URLs, timestamps, handles, requested filenames, B-roll/music needs and rights
   status. STOP real-source production until the owner uploads authorized files.
3. **Audio-first (Phase 5):** Build `radio_edit.wav` BEFORE the visual master. The visual
   composition plays the radio edit as its single audio track.
4. **QC (Phase 7):** Technical QC is not editorial acceptance. Listening QC and
   editorial/semantic QC require human/owner review and are reported UNVERIFIED by scripts.
5. **Publication gate:** Final publication / external upload requires explicit owner
   authorization. Unresolved rights ⇒ label output `REVIEW ONLY`.

## 4. Core creative rules
- Every cut has a reason. Every sound has a purpose. Every B-roll shot contributes meaning.
- Every speaker adds something the previous speaker did not.
- Every episode has an original editorial identity, emotional progression and soundtrack.
- Never fabricate quotations, misrepresent speakers, imply conversations that did not
  happen, clone voices, remove attribution/watermarks, or evade copyright detection.
- Make clear speakers are from different recordings; use context cards / original narration
  when a direct cut would falsely imply agreement or response.

## 5. Repository architecture
```
NASEEJ_Agent_Kit/MASTER_AGENT_PROMPT.md   # authoritative directive (immutable)
assets/brand/                            # masters (immutable), manifest, derived, sources
src/                                     # Remotion project (TypeScript)
  components/                            # reusable cinematic components
  compositions/                          # EpisodeVisual + Root (16:9 and 9:16)
  lib/                                   # timeline schema, timing, brand
  styles/                                # licensed fonts + FontGate
config/                                  # brand.json, render-presets.json, qc.json
episodes/<episode-id>/                   # per-episode data (media gitignored)
  research/ editorial/ audio/ visual/ timeline/ renders/ qc/ inbox/ subtitles/
scripts/                                 # ingest, probe, validate, radio-edit, render, srt, qc, smoke, import-brand
docs/workflows/                          # 11 dedicated production workflows
```
Keep episode data separate from reusable code. Never hardcode episode content in src/.

## 6. Environment (actual, verified)
- Node v22, npm 10. Remotion **4.0.547**. 2 vCPU / 3.8 GB RAM / ~20 GB disk.
- **FFmpeg for scripts:** full static build from `@ffmpeg-installer/ffmpeg` (in node_modules,
  restored by `npm install`). Remotion's bundled ffmpeg is filter-stripped and used only by
  its own compositor — do NOT use it for testsrc2/afade/sidechaincompress/ebur128/select.
- **ffprobe:** `ffprobe-static`.
- **Chromium for rendering:** `@sparticuz/chromium` 131. `scripts/lib/chromium.ts` extracts
  the bundled NSS/NSPR libs from `bin/al2023.tar.br` and sets `LD_LIBRARY_PATH` (the package
  only auto-extracts on AWS Lambda). No system packages or network downloads are needed.
- **Fonts (all OFL-1.1, bundled via @fontsource):** Cairo (display), IBM Plex Sans Arabic
  (captions/UI), Amiri (editorial Naskh), Noto Kufi Arabic (identity/slogan).
- Network egress is restricted to npm/GitHub/PyPI. Google Drive binaries are fetched through
  the connected Drive connector into `google_drive/`, then imported. No paid services.

## 7. Setup and production commands
```bash
npm install                      # restores deps + full ffmpeg + chromium + fonts
npm run typecheck                # tsc --noEmit
npm run smoke                    # full end-to-end technical smoke test (original placeholders)
npm run import-brand             # import/verify supplied brand kit (idempotent)
npm run probe -- <file...>       # ffprobe technical summary
npm run ingest -- <episode-id>   # validate owner inbox media → inbox_manifest.json
npm run validate -- <timeline.json>
npm run radio -- <timeline.json> # audio-first master + stems + loudness + cue sheet
npm run render -- <timeline.json> <out.mp4> [--vertical] [--preset master|social|proxy]
npm run srt -- <timeline.json> <out.srt>
npm run qc -- <timeline.json> <video.mp4> [--vertical]
npm run studio                   # Remotion Studio (optional interactive preview)
```
Render concurrency defaults to 2 (tuned for this hardware). Prove complex motion with a
short `--preset proxy` render before long masters. Reuse cached media; avoid re-rendering
unchanged work.

## 8. Timeline contract
`src/lib/timeline-schema.ts` (zod) is the single source of truth. All positions are
**integer frames**. Assets/speakers/tracks/clips have stable IDs; clips carry source in/out,
timeline in/out, audio settings, captions, transitions (with reasons), B-roll motion and
lower thirds. `semanticLinks` document the outgoing/incoming phrases and logical relationship
between clips. Validate before any production. The visual master plays
`episode.masterAudioAssetId` (the radio edit) as one audio track; source visuals are muted.

## 9. Brand asset rules
- Import masters immutably (`assets/brand/masters`, read-only). Never modify source images.
- The avatar/character is a visual representation of the owner: **do not clone or synthesize
  a voice from it**, use the character selectively, preserve facial features/style.
- Do not regenerate approved assets unnecessarily. Derived exports are minimal (emblem bug).
- Palette in `config/brand.json` is a PROPOSED starting point, not exact sampled brand colors.
- Do not import identity/assets/workflows of unrelated brands.

## 10. Rights and ethics
- Classify every asset: owned / licensed / public-domain (verified) / reviewed-exception /
  pending / rejected / placeholder (synthetic smoke only).
- Public availability, credit, short duration or transformation do NOT establish permission.
- No DRM/paywall bypass, unauthorized downloading, watermark removal, fake dialogue,
  voice cloning of speakers, or copyright-detection evasion.
- Keep raw/private media and secrets out of Git (see .gitignore). Never commit credentials.

## 11. Outputs and recovery
- Per episode: final MP4(s), radio_edit.wav + stems, timeline JSON, Arabic SRT, registers,
  paper edit/EDL, cue sheet, QC reports + frames, production docs.
- Raw media lives in `episodes/*/inbox`, renders in `episodes/*/renders` (gitignored).
- If a render fails on missing media, re-run `npm run render` (it re-stages public/ hardlinks).
- If Chromium fails on libs, `scripts/lib/chromium.ts` re-extracts automatically.
- If node_modules is absent, `npm install` restores the full toolchain.

## 12. Session git safety (LEARNED THE HARD WAY, 2026-11-30)
The sandbox re-clones the repo at `73f0b25` between some sessions, so a local commit
made in an earlier turn can vanish from the local branch while `node_modules` resets too.
The working tree survives; the local history may not.

**Before any commit in a new session:**
```bash
git fetch origin arena/cd556d7e-naseejmedia
git log --oneline -2 HEAD   # is your last commit still there?
```
If the remote is ahead and your HEAD sits on the base commit, re-attach your work
without rewriting content:
```bash
git reset --soft origin/arena/cd556d7e-naseejmedia && git commit -m "…"
```
Never `git rebase` an add/add tree of the same files, and never force-push.
Heavy media never lives in Git — it lives in Drive and is tracked by
`episodes/<EP>/assets_manifest.csv` (see `docs/production/drive_persistence.md`).

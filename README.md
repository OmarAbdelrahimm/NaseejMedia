# NaseejMedia
لكل فكرة أكثر من صوت، ولكل حكاية أكثر من زاوية.

**نسيج | NASEEJ** — أصوات متعددة.. ومعنى واحد. · فن صناعة المعنى (The Art of Meaning)

An independent Arabic editorial media brand and a reusable, frame-accurate cinematic
production system. NASEEJ turns carefully researched, authentic excerpts from multiple
speakers into original audiovisual essays — not compilations.

> Authoritative operating directive: [`NASEEJ_Agent_Kit/MASTER_AGENT_PROMPT.md`](NASEEJ_Agent_Kit/MASTER_AGENT_PROMPT.md)
> Persistent agent instructions: [`AGENTS.md`](AGENTS.md)

## What is in this repository
- **Remotion production system** (TypeScript): reusable brand components, a schema-validated
  frame-accurate timeline contract, and one template that renders both 16:9 masters and
  purpose-built 9:16 social extracts.
- **FFmpeg pipeline**: source probing/ingest, audio-first Radio Edit (stems, ducking,
  two-pass loudness normalization), Arabic SRT export, and technical QC with frame extraction.
- **Brand kit**: supplied immutable masters + manifest under `assets/brand/`.
- **Workflows**: 11 dedicated production workflows in `docs/workflows/`.
- **Episode workspace**: `episodes/<id>/` keeps research, editorial, audio, visual, timeline,
  renders and QC separate from reusable code. Raw media is gitignored.

## Requirements
- Node.js ≥ 20 (tested on v22), npm.
- ~2 vCPU / 4 GB RAM is sufficient (render concurrency defaults to 2).
- No paid services, no system FFmpeg/Chromium install, no network at render time.

## Setup
```bash
npm install
npm run typecheck
```
`npm install` restores everything: Remotion, the full static FFmpeg (`@ffmpeg-installer/ffmpeg`),
ffprobe (`ffprobe-static`), headless Chromium (`@sparticuz/chromium`, libs auto-extracted at
render time), and OFL-licensed Arabic fonts (`@fontsource`).

## Quick start — technical smoke test
```bash
npm run smoke
```
Runs the entire pipeline on **original, locally synthesized placeholders** (no real quotes):
brand import → placeholder generation → Radio Edit → timeline validation → 16:9 render →
9:16 render → Arabic SRT → technical QC + frame extraction. Results land in
`episodes/SMOKE-000/` (see `smoke_report.md`, `qc/`, `renders/`).

## Producing an episode (after the idea and asset gates)
```bash
npm run ingest   -- EP-001                      # validate owner-provided inbox media
npm run validate -- episodes/EP-001/timeline/ep.json
npm run radio    -- episodes/EP-001/timeline/ep.json   # audio-first master + stems
npm run render   -- episodes/EP-001/timeline/ep.json episodes/EP-001/renders/master.mp4
npm run render   -- episodes/EP-001/timeline/ep.json episodes/EP-001/renders/social.mp4 --vertical
npm run srt      -- episodes/EP-001/timeline/ep.json episodes/EP-001/subtitles/ar.srt
npm run qc       -- episodes/EP-001/timeline/ep.json episodes/EP-001/renders/master.mp4
```
The visual master plays the approved `radio_edit.wav` as its single audio track; all source
visuals are muted and aligned to integer frames. See `AGENTS.md` for the mandatory gates.

## Render presets
`config/render-presets.json`: `master` (1920×1080, CRF 18), `social` (1080×1920, CRF 20),
`proxy` (960×540, CRF 28, ultrafast) for cheap motion proofs. H.264 + AAC delivery.

## Output locations
| Artifact | Path |
| --- | --- |
| Rendered masters | `episodes/<id>/renders/*.mp4` |
| Radio edit + stems | `episodes/<id>/audio/radio_edit.wav`, `audio/stems/` |
| Loudness / cue sheet | `episodes/<id>/audio/loudness_report.json`, `music_cue_sheet.csv` |
| Timeline | `episodes/<id>/timeline/*.json` |
| Arabic subtitles | `episodes/<id>/subtitles/*.srt` |
| QC reports + frames | `episodes/<id>/qc/` |
| Brand masters / manifest | `assets/brand/masters/`, `assets/brand/manifest.json` |

## Recovery
- Missing media at render → re-run `npm run render` (re-stages `public/` hardlinks).
- Chromium library errors → handled automatically by `scripts/lib/chromium.ts`.
- Fresh sandbox / missing `node_modules` → `npm install`.
- Remotion's bundled FFmpeg is filter-stripped; scripts use the full installer build instead.

## Brand and rights
Supplied masters are immutable. The avatar is the owner's likeness — never clone/synthesize
a voice from it. `@NaseejMedia` is a proposed handle (availability unverified). Palette tokens
are a proposed starting point. All fonts are SIL OFL-1.1. Raw/private media and secrets are
kept out of Git. Publication requires explicit owner authorization; unresolved rights ⇒
`REVIEW ONLY`.

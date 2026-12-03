# NASEEJ Smoke Test — SMOKE-000

Completed: 2026-11-30T11:39:47.589Z in 140.9s

Original synthetic placeholders only. NOT a real episode. REVIEW ONLY.

## Pipeline steps executed
1. import-brand.ts — brand masters imported + verified
2. placeholder generation (FFmpeg lavfi, original)
3. radio-edit.ts — audio-first master + stems + loudness
4. validate-timeline.ts — schema + asset + frame checks
5. render.ts — NaseejEpisode 1920x1080
6. render.ts — NaseejVertical 1080x1920
7. srt.ts — Arabic subtitles
8. qc.ts — technical QC + frame extraction (both formats)

## Measured results
- Radio edit loudness: I=-14.00 LUFS, TP=-10.00 dBTP
- QC horizontal: UNVERIFIED
- QC vertical: UNVERIFIED

## Outputs
- episodes/SMOKE-000/renders/smoke_h.mp4
- episodes/SMOKE-000/renders/smoke_v.mp4
- episodes/SMOKE-000/audio/radio_edit.wav
- episodes/SMOKE-000/subtitles/smoke_ar.srt
- episodes/SMOKE-000/qc/frames/ (visual inspection)

## Unverified (require owner/human review)
- Listening QC (agent cannot audition audio)
- Editorial/semantic QC (not applicable to synthetic placeholders)

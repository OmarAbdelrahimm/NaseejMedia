# Workflow 06 — Sound Design & Sonic Identity

Design a FRESH sonic identity per episode (no reused generic motivational bed).

## Elements
- Original or properly licensed instrumental score; motivated musical changes.
- Moments of silence, ambience, foley, synchronized sound cues.
- Emotional arc: curiosity → tension/reflection → resolution (not continuous loud music).
- Ducking beneath dialogue; clean audio bridges.

## Timeline expression
- Music clips: `kind:'music'`, `audio.gainDb`, fades, `duckUnderTrackId`, `duckAmountDb`.
- SFX clips: `kind:'sfx'`, precise `timelineInFrames` synced to motion/cuts.
- `musicCues[]`: id, assetId, start/end frames, `intentAr`, gain → exported to
  `audio/music_cue_sheet.csv`.

## Rules
- Every sound has a purpose. Synchronize foley/SFX with motion; never bury dialogue under
  whooshes. Use silence deliberately.
- Music/SFX must be owned or licensed; record rights in `rights_register.csv`.
- Avoid mismatched generic stock beds.

## Outputs
- music/SFX stems in `audio/stems/`, `audio/music_cue_sheet.csv`, loudness report.

# Workflow 05 — Audio-First Radio Edit (Phase 5, mandatory)

Build the audio-only edit BEFORE the visual master.

```bash
npm run radio -- episodes/<id>/timeline/<base>.json
```

## What the script does (`scripts/radio-edit.ts`)
1. Selects audio-bearing clips by kind: `a-roll`/`vo` (dialogue), `music`, `sfx`.
   `b-roll` is muted (dialogue continues underneath from the dialogue stem).
2. Per clip: source trim (`atrim`), resample 48 kHz stereo, gain, fades, `adelay` to its
   integer-frame timeline position. Builds dialogue / music / SFX stems.
3. Ducks music under dialogue (`sidechaincompress`).
4. Mixes stems → premaster, then **two-pass loudnorm** to the internal target.
5. Outputs `audio/radio_edit.wav`, listening `radio_edit_preview.mp3`, `audio/stems/`,
   `audio/music_cue_sheet.csv`, `audio/loudness_report.json`.

## Targets (internal mix goals, not universal platform rules)
- Integrated ≈ **-14 LUFS**, true peak ≤ **-1 dBTP**, LRA ≈ 11. Adjust with justified need.

## Editorial audio rules
- Trim dead air / distracting repetition without altering meaning; preserve natural breaths,
  emphasis and purposeful pauses.
- Conservative noise reduction, de-essing, EQ, compression, loudness matching, room tone,
  fades/crossfades. Reject irreparable segments; do not fake intelligibility or reconstruct speech.
- Respect voices; no pitch-shifting to evade detection or imitate speakers.
- Original narration only in the owner's authorized voice or a licensed distinct narrator,
  and only when it adds editorial value. Never fabricate spoken words in speakers' voices.

## Review
- Listening QC is owner-side (agent cannot audition). Present a preview/full radio edit for
  approval before expensive final rendering. Report listening QC as UNVERIFIED.

## After radio edit
Add the master audio asset to the timeline (`episode.masterAudioAssetId`) → final timeline →
validate → render. The visual master plays this single track.

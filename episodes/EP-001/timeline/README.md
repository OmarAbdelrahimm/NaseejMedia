# Timeline — <episode-id>

Two-stage timeline flow:

1. `<base>.json` — editorial timeline WITHOUT `masterAudioAssetId`. Used by `npm run radio`
   to assemble the audio-first master from source assets.
2. `<final>.json` — base + a `master` audio asset pointing to `audio/radio_edit.wav`, and
   `episode.masterAudioAssetId = "master"`. Used by `npm run validate`, `render`, `srt`, `qc`.

All positions are integer frames at `episode.fps`. Validate against
`src/lib/timeline-schema.ts` before production. See `episodes/SMOKE-000/timeline/` for a
working example.

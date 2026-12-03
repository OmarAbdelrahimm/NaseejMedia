# Episode folder template

Copy this folder to `episodes/<episode-id>/` to start a new episode (after the idea gate).

```
research/    source_registry.csv · quote_bank.csv · rights_register.csv · research_brief.md
editorial/   paper_edit.md · quote_links.csv · asset_request.csv · decision_log.md
inbox/       owner-provided authorized source media (gitignored)
audio/       radio_edit.wav · stems/ · music_cue_sheet.csv · loudness_report.json
visual/      shot_plan.md · provenance.csv · raw B-roll (gitignored)
timeline/    <base>.json → <final>.json (see timeline/README.md)
renders/     masters + social extracts (gitignored)
subtitles/   Arabic SRT
qc/          reports + extracted frames
```

Naming convention for inbox media: `S01_Speaker_Topic.mp4`, `B01_Station.mp4`, `M01_Score.wav`,
`SFX01_Whoosh.wav`, `VO01_Narration.wav`. Request 5–10s handles around cuts where available.

Mandatory gates: idea approval → research/verification → paper edit → asset request → owner
upload → ingest/validate → radio edit → render → QC → owner publication authorization.

# Workflow 11 — Quality Control & Acceptance (Phase 7)

```bash
npm run qc -- <timeline.json> <video.mp4> [--vertical]
```

## Technical checks (automated, `scripts/qc.ts`)
- ffprobe: dimensions, frame rate, duration, video codec (h264), audio track (aac).
- Full decode (`ffmpeg -v error -f null`) → corrupt/missing frame detection.
- Loudness / true peak (`ebur128=peak=true`) vs internal targets.
- Rights status → `REVIEW ONLY` if pending/rejected.
- Caption presence; representative **mid-clip** frame extraction for visual inspection.
- Writes `qc/qc_horizontal|vertical.json` + `.md` with PASS/FAIL/PARTIAL/UNVERIFIED.

## Visual inspection (agent)
Read extracted frames: Arabic shaping/RTL, line breaks, safe areas, framing, attribution,
lower-third/caption separation, identity mark, transitions, end frame.

## Editorial / semantic QC (human + agent review — NOT automated)
Semantic continuity, accuracy, fairness, genuine original contribution, natural pacing,
musical arc, B-roll relevance, lip sync, sound cue sync. A successful render is NOT editorial
acceptance.

## Listening QC (owner)
Agent cannot audition audio → reported UNVERIFIED; owner reviews the radio edit / master.

## Acceptance rules
- Fix issues, rerun checks, document evidence. Never claim a test ran unless it did.
- Do not release a publication-ready master with unresolved rights or misleading context;
  label `REVIEW ONLY` and supply replacements/blockers.
- Final publication / external upload requires explicit owner authorization.

## Outputs
- `qc/qc_*.json`, `qc/qc_*.md`, `qc/frames/{horizontal,vertical}/`.

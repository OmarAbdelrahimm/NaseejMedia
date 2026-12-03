# Workflow 07 — Remotion Cinematic Edit (Phase 6)

Drive the video from the approved audio and the frame-accurate timeline.

```bash
npm run render -- episodes/<id>/timeline/<final>.json episodes/<id>/renders/master.mp4
npm run render -- ... social.mp4 --vertical
```

## Principles
- Do not add movement merely to appear cinematic. Use speakers' actual visual material where
  editorially necessary and authorized.
- For each beat define: source clip + precise trims, A-roll/B-roll, framing/crop, on-screen
  attribution, subtitle text, motion direction, transition type + rationale, sound cue frame
  and intended emotion.
- Transitions: J-cuts, L-cuts, match cuts, motivated hard cuts, graphic matches, selective
  dissolves, audio bridges, occasional purposeful speed changes for non-speech footage.
  Every `transitionIn` carries a `reason`. No indiscriminate effects.
- Ensure audio continues appropriately across B-roll (radio edit is the single master track).
- Consistent color grade without destroying natural skin tones. Preserve aspect ratio; avoid
  cropping faces/important details. Do not disguise original branding or remove attribution.

## Components (`src/components/`)
`DialogueClip` (A-roll), `BRoll`, `SplitScreen` (debate), `SourceLowerThird`, `CaptionLayer`,
`KineticType`, `ContextCard`, `IdentityMark`, `Outro`. One template (`EpisodeVisual`) renders
16:9 and purpose-built 9:16.

## Identity
Use the NASEEJ mark sparingly (small corner bug). No full-frame logo, no long opening sting
that delays the hook.

## Proof before long renders
Render a short `--preset proxy` proof of complex motion / problematic footage first. Reuse
cached media; concurrency tuned to hardware (default 2).

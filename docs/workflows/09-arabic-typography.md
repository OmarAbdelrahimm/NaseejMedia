# Workflow 09 — Arabic Typography & Captions

## Fonts (OFL-1.1, bundled via @fontsource; configurable in config/brand.json)
- **Cairo** — display, headlines, kinetic type, speaker names.
- **IBM Plex Sans Arabic** — captions, lower thirds, UI.
- **Amiri** — editorial Naskh pull quotes / context cards.
- **Noto Kufi Arabic** — identity mark, slogan, geometric accents.

## RTL / shaping rules
- All Arabic text uses `RTLText` (`dir="rtl"`, `lang="ar"`, `unicode-bidi: isolate`).
- Latin handles/URLs inside RTL must be LTR-isolated (`<span dir="ltr">`) so `@` stays left.
- `FontGate` blocks the first frame until all faces load (no fallback shaping).
- Readable size, contrast, safe areas (default 5%), max 2 caption lines, manual line breaks.
- Captions are manually corrected — never raw ASR output.

## Captions
- Timeline `captions[]` with integer `startFrame`/`endFrame`, `textAr`, optional `speakerId`.
- `CaptionLayer` renders the active cue (bottom band, gold right border, dark pill).
- Lower thirds sit ABOVE the caption band to avoid overlap.
- Export Arabic SRT: `npm run srt -- <timeline.json> <out.srt>`.
- Prefer clean master + optional captions and a social-captioned variant.

## Kinetic type
- Subtle, only for important terms (`KineticType`). Restrained spring; never decorative motion.

## Verification
Extract frames (`npm run qc`) and visually inspect shaping, direction, line breaks, safe areas.

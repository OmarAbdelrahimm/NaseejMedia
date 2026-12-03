# Workflow 08 — B-roll Strategy

B-roll must contribute meaning — never mismatched generic stock.

## Functions (label in shot plan)
- **Illustrative** — shows what the speaker describes.
- **Contextual** — establishes place/time/source context.
- **Metaphorical** — visual analogy for an abstract idea.
- **Evidentiary** — supports a factual claim.

Label reconstructions or AI-generated illustrations when needed to avoid confusion.

## Timeline expression
- `kind:'b-roll'`, muted visual; dialogue audio continues from the radio-edit master.
- `motion`: restrained ken-burns/pan with a `reason` (default scale 1.0→1.06).
- `transitionIn`: motivated dissolve/cut with reason; dissolves need source handles.
- Shot plan + provenance in `visual/` (asset IDs, source, license, purpose).

## Rules
- Preserve aspect ratio; avoid cropping faces/important source details.
- Do not disguise original branding or remove source attribution.
- Every B-roll shot answers: what does this add that the A-roll alone does not?

## Outputs
- `visual/shot_plan.md`, `visual/provenance.csv`, B-roll assets (raw gitignored).

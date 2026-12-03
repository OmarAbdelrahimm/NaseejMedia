# Workflow 04 — Narrative Architecture & Semantic Sequencing (Phase 3)

Build the editorial spine BEFORE opening the visual timeline.

## Arc (adjustable, serves the idea)
cold open → central tension → explanation → counterpoint/human example → turning point →
synthesis → memorable ending.

## Semantic chain
The outgoing thought of clip A must motivate clip B. Allowed relationships (timeline
`semanticLinks.relationship`): `completes` · `explains` · `challenges` · `evidence` ·
`illustrates` · `reframes`. Avoid repetitive agreement or arbitrary cuts to add speakers.

## For every join, document
- outgoing phrase, incoming phrase
- exact logical relationship and why it works in context
- proposed sound bridge / transition
- risk of misleading juxtaposition

Use original connecting narration or a discreet context card (`ContextCard`) when a direct cut
would falsely imply a conversation or agreement. Make clear speakers are from different
recordings; never imply they responded to each other when they did not. The editorial voice
adds genuine interpretation, not introductory labels.

## Opening
Establish a real question within the first few seconds; curiosity without clickbait. Identify
what the audience learns that no single source provides. Include a strong alternative hook.

## Outputs
- `editorial/paper_edit.md` (beats, quote IDs, estimated durations, original analysis)
- `editorial/quote_links.csv`
- timeline `semanticLinks` entries (validated by `src/lib/timeline-schema.ts`)

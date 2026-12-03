# Workflow 03 — Quote Selection & Scoring

## Quote bank
Record each excerpt in `research/quote_bank.csv` with a stable quote ID:
`quote_id, source_id, speaker, verbatim_ar (limited to necessary), timecode_in, timecode_out,
duration, surrounding_context, semantic_function, intended_meaning, verified_status,
technical_quality, score, rights_status, notes`.

Explicitly separate: authentic quotation / paraphrase / original narrator text.

## Scoring (/100)
| Criterion | Weight |
| --- | --- |
| Meaning | 25 |
| Semantic linkage | 25 |
| Emotional impact | 15 |
| Intellectual depth | 15 |
| Delivery | 10 |
| Audio/video quality | 5 |
| Audience relevance | 5 |

- Context integrity and legal suitability are **independent gates**, not scoring bonuses.
- Do not prefer a famous weak quote over a less famous strong one.
- Keep rejected alternatives with reasons.

## Rules
- Preserve meaning, qualifications and attribution. Do not reconstruct words to create a new
  claim. Verbatim text is limited to what is necessary.
- A quote must add something the previous speaker did not (core creative rule).

## Outputs
- `research/quote_bank.csv`

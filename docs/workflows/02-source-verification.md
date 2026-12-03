# Workflow 02 — Source Verification & Rights Gate

## Verification
For each candidate source:
1. Confirm it exists and is accessible; record original URL, title, publisher, speaker, date,
   transcript status, relevant timecodes and the original argument.
2. Review surrounding context — at least 30–60 seconds on either side (more if needed).
3. If a source cannot be played or its excerpt verified, mark it `UNVERIFIED`, explain why,
   and request access or a copy. Never fabricate access.
4. Do not present third-party assertions as established facts without independent verification
   where appropriate.

## Rights classification (independent gate, not a scoring bonus)
Classify each asset in `research/rights_register.csv`:
`owned` · `licensed` (explicit permission) · `public-domain` (verified jurisdiction/terms) ·
`reviewed-exception` (case-specific legal review) · `pending` · `rejected`.

- Public availability, source credit, short duration, transformation, or absence of automated
  copyright claims do NOT by themselves establish permission or monetization eligibility.
- Record evidence, scope, territory and monetization restrictions; review current platform
  policies/licenses.
- If unclear: request permission, or replace with a licensed alternative / original analysis.
- No DRM/paywall bypass, unauthorized downloading, watermark removal, fake dialogue,
  voice cloning of speakers, or copyright-detection evasion.
- Review publication eligibility separately from copyright; never guarantee monetization.

## Outputs
- `research/source_registry.csv` (verified status, timecodes)
- `research/rights_register.csv`

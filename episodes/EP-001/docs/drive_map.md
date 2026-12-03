# EP-001 — Google Drive map (owner account)

Created 2026-11-30 via google_drive connector. All items are **private to the owner**
(no public sharing). Status of deliverables: REVIEW ONLY until explicit publication authorization.

## Folder tree

| Path | Folder ID |
| --- | --- |
| NASEEJ | `13i2YftC8jSEjc871MSxxenD-jSh9cXLW` |
| NASEEJ/Episodes | `1m5pzIiGTNZ4_XzbL8JfMkv2oGpD8mCDE` |
| NASEEJ/Episodes/EP-001 | `1SdthqdPJSKi0CjatGC1kCMwXKCRtRp_M` |
| NASEEJ/Episodes/EP-001/Review | `1eNnTSoSrW0AunpKp2dFUvPP8tuVP8JcW` |
| NASEEJ/Episodes/EP-001/Inbox | `1rhySlzdOGoF1YRnY6fV506w7uoRj5diY` |

- **Review/** = outgoing review copies for the owner.
- **Inbox/** = where the owner drops authorized third-party source files (per master directive).

## Uploaded deliverables

| File | Drive ID | Size | MD5 (Drive = local) | Link |
| --- | --- | --- | --- | --- |
| NASEEJ_EP-001_AltCut_NarrationFull_v5.mp3 (was RadioEdit_v5_REVIEW; renamed 2026-11-30 after owner structural correction) | `11kBuxKjfCJHHLpbLTveGcY9ESmD0-tK-` | 8,591,661 B | `dccc355939bebaaa50a7e98b6e7add67` | https://drive.google.com/file/d/11kBuxKjfCJHHLpbLTveGcY9ESmD0-tK-/view |

Local source: `episodes/EP-001/audio/radio_edit_preview.mp3` (Radio Edit 5:58, narration v5 voice-00 + original score M01, I=−13.60 LUFS / TP=−1.00 dBTP).

## Incoming reference (owner → us)

| File | Drive ID | Notes |
| --- | --- | --- |
| icuSAC4BBSyDDs7t4tXZ4Jaa_S4AkSVn4jRzyLQHiXA.mp3 | `1m6_a6RWgclQYDttPs6Rcw5OsqUIMfomM` | Voice reference sample (VREF01 in rights_register.csv); metadata inspected only. |

## Inbox check log (source assets for the speaker-led cut)

| Checked (UTC) | Query | Result |
| --- | --- | --- |
| 2026-11-30, after owner said the assets were uploaded | `'1rhySlzdOGoF1YRnY6fV506w7uoRj5diY' in parents` (Inbox listing) | **0 files** |
| same | `name contains` any of: الدحيح / دحيح / دوباميكافين / فنجان / وعد / أفلاطون / فيثاغورث / البريدي / التفكير الواضح / Da7ee7 / Dupami — whole account, all drives | 1 hit, unrelated: «الدحيح ¦ الاكتئاب (128kbit_AAC).m4a» (created 2026-11-14, My Drive root, **not** an EP-001 asset) |
| same | `mimeType contains 'video' and createdTime > 2026-11-29` | 12 files, all unrelated (Blender/Hans/Kyoto/EP01 V4 renders) |
| same | `mimeType contains 'audio' and createdTime > 2026-11-29` | 2 files: هانز_.mp3 (unrelated) + our AltCut mp3 |
| same | `mimeType = folder and createdTime > 2026-11-30` | NASEEJ tree + unrelated folders; no new upload folder |
| same | `trashed = true and createdTime > 2026-11-29` | 0 files (nothing uploaded-then-trashed) |
| same | children of NASEEJ and EP-001 | only `Episodes` / `{Review, Inbox}` |

**Conclusion:** as of this check the connector account sees **no** EP-001 source uploads anywhere.
Waiting on the owner to confirm the destination folder / account, or to finish the upload.

## Owner-supplied source files (received via Drive links)

| Asset | Drive file (name as owner uploaded) | File ID | Size | Duration / res | Status |
| --- | --- | --- | --- | --- | --- |
| **A13 / S12** | «فن التأثير والإقناع _ دوباميكافين _.mp4» | `1b1b1Ks8dHnWkpLq_UxSwHhwWGvZNONKr` | 185,937,566 B (**186 MB**) | 1323.759 s (22:03.7), 1920×1080, md5 `7b280db52e287944412795beb8baddbc` | **BLOCKED — exceeds the 100 MiB per-file transfer limit.** Identity matches A13 (HgiKr0LmoS0, 22:04). Needs audio-only file or ≤95 MB segments/split. |

Owner account that uploaded: omarabdelrahim88@gmail.com (created 2026-11-30T18:00Z).
Lessons for the request list: at ~1.1 Mbps a 1080p episode passes 100 MB at ~12 minutes, so **every full episode longer than ~12 min must be sent as audio-only or split**.

## Style proof delivery (2026-11-30)

| File | Drive ID | Size | MD5 (Drive = local) |
| --- | --- | --- | --- |
| NASEEJ_EP001_StyleProof_v1_REVIEW.mp4 (28.42 s, 1080p30, I=−13.85 LUFS / TP=−0.95 dBTP) | `1rQIErtobACicgHmiLaXWqDHwb-jkmmwz` | 9,502,142 B | `f823b0a761f3544abcec82b76925430c` |

Link: https://drive.google.com/file/d/1rQIErtobACicgHmiLaXWqDHwb-jkmmwz/view — folder `Review/`, private, REVIEW ONLY.

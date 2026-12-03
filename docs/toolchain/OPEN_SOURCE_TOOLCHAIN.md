# Open-source toolchain — pinned, verified, reproducible

_2026-11-30 · كل أداة هنا مثبتة بإصدار، ومُختبرة على مادة المشروع نفسها. الأدلة القابلة للتشغيل
في `scripts/verify_toolchain.py` والمخرجات في `docs/toolchain/toolchain_report.json`._

## 0. الحالة
`python3 scripts/verify_toolchain.py` ⇒ **8/8 PASS** (آخر تشغيل 2026-11-30).

## 1. المحرّك الأساسي (موجود من المرحلة 0)

| الأداة | الإصدار | الترخيص | الدور |
| --- | --- | --- | --- |
| [Remotion](https://github.com/remotion-dev/remotion) | 4.0.547 | Remotion License (مجاني للفرق ≤3) | كل تركيب بصري ككود React — إعادة إنتاج مثالية |
| [FFmpeg](https://github.com/ffmpeg/ffmpeg) (@ffmpeg-installer) | N-47683 static | LGPL/GPL | القص، المزج، الـ ducking، الحبيبات، الترميز |
| [Chromium (@sparticuz)](https://github.com/Sparticuz/chromium) | 131 | MIT | رندر headless بلا شبكة |

## 2. أدوات مثبتة هذا العام (pip) — مُختبرة

| الأداة | الإصدار | الترخيص | ★ | الدور في نسيج | الاختبار الفعلي |
| --- | --- | --- | --- | --- | --- |
| [librosa](https://github.com/librosa/librosa) | 0.11.0 | ISC | 9.4k | خرائط الإيقاع: تحويل الضربات إلى إطارات 30fps لمواءمة القطع مع الموسيقى | `beat_map_M01.json`: **71.8 BPM، 209 ضربة، 228 onset** |
| [pyloudnorm](https://github.com/csteinmetz1/pyloudnorm) | 0.1.1 | MIT | 796 | قياس EBU R128 بمعيار ITU-R BS.1770-4 | M01 = **−20.81 LUFS**، ذروة −6.02 dBFS |
| [pedalboard](https://github.com/spotify/pedalboard) | 0.9.26 | GPL-3.0 | 6.5k | سلسلة معالجة السرد: HPF 85Hz + حضور 2.6kHz + ضغط 2.6:1 + بلاطة 5% | طُبقت على `PROOF_L1.wav` ⇒ `PROOF_L1_vo_chain.wav` |
| [pysubs2](https://github.com/tkarabela/pysubs2) | 1.8.1 | MIT | 460 | توليد/تعديل SRT مع RTL سليم | `subtitles/proof_rtl_sample.srt` (مقطعين) |
| [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO) | 0.18.1 | Apache-2.0 | 2.1k | تصدير الخط الزمني لمحرر خارجي (Resolve/Premiere) | `.otio` 18.5KB + `.aaf` 127KB من `ep001_radio_base.json` |
| [otio-fcpx-xml-adapter](https://pypi.org/project/otio-fcpx-xml-adapter/) | — | Apache-2.0 | — | FCPXML لـ Final Cut / Resolve | مثبت ومسجّل (يحتاج مسار فيديو) |
| [otio-cmx3600-adapter](https://pypi.org/project/otio-cmx3600-adapter/) | — | Apache-2.0 | — | EDL كلاسيكي | مثبت ومتاح |
| [otio-aaf-adapter](https://pypi.org/project/otio-aaf-adapter/) | — | Apache-2.0 | — | AAF لـ Premiere / Pro Tools | يعمل مع وسائط موجودة |

## 3. أدوات مُثبّتة كمرجع لكنها غير قابلة للتشغيل هنا

| الأداة | الحالة | السبب | البديـل المستخدم |
| --- | --- | --- | --- |
| [auto-editor](https://github.com/WyattBlue/auto-editor) | wrapper مثبت، **الثنائي لا يُحمَّل** | `release-assets.githubusercontent.com` محجوب في هذه البيئة | `ffmpeg silenceremove` — مثبت ويعمل: **8.88ث ⇒ 6.92ث** (وفّر 1.96ث صمت) |
| [whisper.cpp](https://github.com/ggerganov/whisper.cpp) | مرشح للمرحلة القادمة | يحتاج تحميل نموذج (~75MB) + بناء | مزامنة الكلمات حاليًا بتوزيع وزني من النص المعتمد |
| [rembg](https://github.com/danielgatis/rembg) | مرشح | نحتاج صورًا لقصّها، وليست لدينا (لا مادة خارجية) | — |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) / [Revideo](https://github.com/redotvideo/revideo) | بدائل لـ Remotion | لا حاجة لتبديل المحرك | Remotion |
| [MLT](https://github.com/mltframework/mlt) / [OpenShot](https://github.com/OpenShot/openshot-qt) | غير مستخدم | NLE ثقيل بلا رأس (headless) مريح | Remotion + ffmpeg |

## 4. ما بنيناه فوق الأدوات (بقلمنا)
| السكربت | الوظيفة |
| --- | --- |
| `scripts/compose_score_ep001.py` | تأليف M01 إجرائيًا (بذرة 7) — 357.93ث، إعادة إنتاج حرفية |
| `scripts/render-proof.ts` | تجميع + رندر «NaseejProof» بالمحرك والكروميوم المُضمّن |
| `scripts/mix_proof.py` | SFX إجرائي + ducking جانبي + loudnorm ممرّين + معالجة الصورة |
| `scripts/verify_toolchain.py` | 8 اختبارات وظيفية تُنتج تقرير JSON |
| `src/compositions/EditorialProof.tsx` | لغة نسيج التحريرية v1 ككود (5 مشاهد) |

## 5. إعادة الإنتاج (من صفر)
```bash
npm install --no-audit --no-fund
pip install --break-system-packages numpy librosa pyloudnorm pedalboard pysubs2 \
    opentimelineio otio-fcpx-xml-adapter otio-cmx3600-adapter otio-aaf-adapter
python3 scripts/compose_score_ep001.py          # 36ث  -> M01 score (68.7MB)
python3 scripts/verify_toolchain.py             # 7ث   -> 8/8 PASS
npx tsx scripts/render-proof.ts episodes/EP-001/video/proof_picture.mp4 --crf 17   # 65ث
python3 scripts/mix_proof.py                    # 85ث  -> proof_final (28.42ث, I=-13.85/TP=-0.95)
```

## 6. قيود البيئة المثبتة (لا تُعاد المحاولة)
- `release-assets.githubusercontent.com` و `objects.githubusercontent.com` محجوبان ⇒ أي «أداة تحمّل ثنائيتها من GitHub Releases» تفشل. الحل: PyPI فقط أو أدوات مثبتة مسبقًا.
- FFmpeg المُضمَّن قديم (2018): لا `amix normalize=`، لا `weights=`، لا `saturation_weight`، ولا `amix` بغير `volume=N`؛ ولا `apad whole_len` بل `pad_dur`.
- الحواسيب: 2 vCPU / 3.8GB ⇒ رندر 1080p ≈ 13 إطار/ثانية (28ث فيديو ≈ 65ث رندر).

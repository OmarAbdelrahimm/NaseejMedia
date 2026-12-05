#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# naseej-ingest — تقطيع أصل مصدري إلى «بالظبط اللي نحتاجه» قبل نقلِه لبيئة العمل
#
#   ./fetch_clip.sh clip  <URL> <start> <end>  <OUT>      # مقطع فيديو صغير (≤ 25 ث)
#   ./fetch_clip.sh audio <URL> <start> <end>  <OUT>      # صوت المقطع فقط (m4a)
#   ./fetch_clip.sh full  <URL>                <OUT>      # الحلقة كاملة (صوت فقط)
#   ./fetch_clip.sh subs  <URL>                <OUT>      # ملف الترجمة/النص فقط (KB)
#   ./fetch_clip.sh probe <URL>                           # يعرض العنوان/القناة/المدة بلا تنزيل
#
# أمثلة:
#   ./fetch_clip.sh clip  "https://youtu.be/5CtNTSwVSRo" 12:04 12:22 A3_Da7ee7_Plato
#   ./fetch_clip.sh audio "https://youtu.be/vpc7v3fDiTk" 6:40 7:00  A6_Pyth
#   ./fetch_clip.sh subs  "https://youtu.be/uAGhrtBIqzU"            A5_Funjan282
#
# لماذا: الملفات الكاملة 200–350 MB ولا تعبر حدود النقل، والمقطع 15 ثانية ≈ 2–4 MB.
# المتطلبات: yt-dlp + ffmpeg (كلاهما مفتوح المصدر).
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

MAX_MB="${MAX_MB:-90}"
MAX_SECONDS="${MAX_SECONDS:-25}"

die() { printf '\033[31m✗ %s\033[0m\n' "$*" >&2; exit 1; }
say() { printf '\033[36m· %s\033[0m\n' "$*"; }
ok()  { printf '\033[32m✓ %s\033[0m\n' "$*"; }

need() { command -v "$1" >/dev/null 2>&1 || die "الأداة «$1» غير مثبّتة. ثبّتها أولًا (yt-dlp: pipx install yt-dlp · ffmpeg: brew/apt)."; }
need yt-dlp

# ffmpeg: PATH أولًا، ثم حزمة imageio-ffmpeg (ثنائي ثابت بلا تثبيت نظامي)
FFMPEG_BIN="${FFMPEG_BIN:-}"
if [ -z "$FFMPEG_BIN" ]; then
  if command -v ffmpeg >/dev/null 2>&1; then FFMPEG_BIN="$(command -v ffmpeg)"
  else FFMPEG_BIN="$(python3 -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())' 2>/dev/null || true)"; fi
fi
[ -n "$FFMPEG_BIN" ] || die "ffmpeg غير موجود. ثبّته (brew install ffmpeg / apt install ffmpeg / pip install imageio-ffmpeg)."
export PATH="$(dirname "$FFMPEG_BIN"):$PATH"
FFPROBE_BIN="$(command -v ffprobe || true)"

dur_of() {
  if [ -n "$FFPROBE_BIN" ] && [ -x "$FFPROBE_BIN" ]; then
    "$FFPROBE_BIN" -v error -show_entries format=duration -of csv=p=0 "$1" 2>/dev/null
  else
    "$FFMPEG_BIN" -hide_banner -i "$1" 2>&1 | sed -n 's/.*Duration: \([0-9:.]*\).*/\1/p' | head -1
  fi
}

MODE="${1:-}"
case "$MODE" in
  clip|audio)
    [ $# -eq 5 ] || die "الاستخدام: $0 $MODE <URL> <start> <end> <OUT>"
    URL="$2"; START="$3"; END="$4"; OUT="$5" ;;
  full|subs)
    [ $# -eq 3 ] || die "الاستخدام: $0 $MODE <URL> <OUT>"
    URL="$2"; OUT="$3" ;;
  probe)
    [ $# -eq 2 ] || die "الاستخدام: $0 probe <URL>"
    URL="$2" ;;
  *) die "الوضع يجب أن يكون: clip | audio | full | subs | probe" ;;
esac

# تحويل HH:MM:SS / MM:SS / ثوان إلى ثوانٍ
to_sec() {
  local t="$1" p1 p2 p3
  [[ "$t" =~ ^([0-9]{1,2}:)?[0-9]{1,2}(:[0-9]{1,2})?$ ]] || die "توقيت غير صالح: «$t» — استخدم HH:MM:SS أو MM:SS أو ثوانٍ."
  IFS=':' read -r -a parts <<< "$t"
  case "${#parts[@]}" in
    1) echo "$((10#${parts[0]}))" ;;
    2) p1=${parts[0]}; p2=${parts[1]}; echo "$((10#$p1*60 + 10#$p2))" ;;
    3) p1=${parts[0]}; p2=${parts[1]}; p3=${parts[2]}; echo "$((10#$p1*3600 + 10#$p2*60 + 10#$p3))" ;;
    *) die "توقيت غير مفهوم: $t (استخدم HH:MM:SS أو MM:SS)" ;;
  esac
}

if [ "$MODE" = "clip" ] || [ "$MODE" = "audio" ]; then
  S=$(to_sec "$START"); E=$(to_sec "$END")
  [ "$E" -gt "$S" ] || die "النهاية ($END) يجب أن تكون بعد البداية ($START)"
  DUR=$((E - S))
  if [ "$DUR" -gt "$MAX_SECONDS" ]; then
    say "المدة $DUR ثانية > $MAX_SECONDS — الحد في دستور الإنتاج 20 ثانية للاقتباس."
    read -r -p "أكمل رغم ذلك؟ [y/N] " ans
    [ "${ans:-N}" = "y" ] || die "أُوقف. قصّر المقطع."
  fi
fi

render() {
  echo
  ok "تم: $1"
  echo "  الحجم : $(du -h "$1" | cut -f1)"
  echo "  المدة : $(dur_of "$1" || echo '—')"
  echo "  sha256: $(shasum -a 256 "$1" 2>/dev/null | cut -d' ' -f1 || sha256sum "$1" | cut -d' ' -f1)"
  echo
  echo "  ارفع هذا الملف وحده عبر صفحة الرفع (لا تقسّمه)، ثم اكتب: $1"
}

check_size() {
  local f="$1"
  local mb
  mb=$(du -m "$f" | cut -f1)
  if [ "$mb" -gt "$MAX_MB" ]; then
    die "الملف $mb MB أكبر من الحد ($MAX_MB MB) — جرّب النمط audio، أو اقسم الفترة إلى مقطعين."
  fi
}

case "$MODE" in
  clip)
    say "تنزيل المقطع $START → $END فقط (DASH، بلا تحميل الحلقة كاملة)…"
    yt-dlp -f "bv*[height<=1080][vcodec^=avc1]+ba[ext=m4a]/b[height<=1080]" \
      --download-sections "*${START}-${END}" \
      --force-keyframes-at-cuts \
      --downloader ffmpeg \
      -o "${OUT}.%(ext)s" "$URL"
    F=$(ls -t "${OUT}".* 2>/dev/null | head -1) || die "لم يُنتج ملف"
    check_size "$F"; render "$F"
    ;;
  audio)
    say "تنزيل صوت المقطع $START → $END فقط…"
    yt-dlp -f "ba[ext=m4a]/bestaudio" -x --audio-format m4a --audio-quality 5 \
      --download-sections "*${START}-${END}" \
      --downloader ffmpeg \
      -o "${OUT}.%(ext)s" "$URL"
    F=$(ls -t "${OUT}".* 2>/dev/null | head -1) || die "لم يُنتج ملف"
    check_size "$F"; render "$F"
    ;;
  full)
    say "تنزيل الحلقة كاملة — صوت فقط (m4a)…"
    yt-dlp -f "ba[ext=m4a]/bestaudio" -x --audio-format m4a --audio-quality 5 \
      -o "${OUT}.%(ext)s" "$URL"
    F=$(ls -t "${OUT}".* 2>/dev/null | head -1) || die "لم يُنتج ملف"
    check_size "$F"; render "$F"
    ;;
  subs)
    say "تنزيل النص/الترجمة فقط (لا وسائط)…"
    yt-dlp --skip-download --write-subs --write-auto-subs --sub-langs "ar.*,en.*" \
      --sub-format "srt/vtt/best" --convert-subs srt \
      -o "${OUT}.%(ext)s" "$URL" || die "فشل جلب الترجمة — إما لا توجد ترجمة، أو الشبكة تحجب المصدر (اقرأ رسالة yt-dlp أعلاه)."
    F=$(ls -t "${OUT}".srt 2>/dev/null | head -1) || die "لم يُنتج ملف ترجمة"
    ok "تم: $F ($(du -h "$F" | cut -f1))"
    echo "  ارفعه كما هو — نستخدمه للتحقق من النص الحرفي لكل اقتباس."
    ;;
  probe)
    say "جلب البيانات الوصفية فقط (بلا تنزيل)…"
    OUTP=$(yt-dlp --no-warnings --skip-download \
      --print "%(id)s|%(title)s|%(channel)s|%(duration_string)s|%(upload_date)s|%(view_count)s" \
      "$URL" 2>&1) || {
        printf '%s\n' "$OUTP" | tail -3 >&2
        die "تعذّر جلب البيانات (شبكة محجوبة أو رابط غير صالح)."
      }
    IFS='|' read -r ID TI CH DU DA VI <<< "$OUTP"
    echo
    echo "  المعرف  : $ID"
    echo "  العنوان : $TI"
    echo "  القناة  : $CH"
    echo "  المدة   : $DU"
    echo "  النشر   : $DA"
    echo "  المشاهدات: $VI"
    echo
    ok "لو هذا هو الفيديو الصحيح، شغّل نمط subs ثم clip بنفس الرابط."
    ;;
esac

cat <<'EOF'

⚠️  تذكير إلزامي (دستور الأصول):
    · لا تستخدم هذا إلا لمادة لديك حقّ اقتباسها أو بعد إذن صاحبها.
    · المادة طرف ثالث = REVIEW ONLY: لا تُنشر ولا تُرفع كاملة، وتُستخدم ≤ 20 ثانية مع نسب صريح.
    · لا تجاوز DRM ولا حماية دفع، ولا تُعِد رفع المحتوى كاملًا.

EOF

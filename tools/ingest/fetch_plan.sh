#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# fetch_plan.sh — ينفّذ خطة الأصول الناقصة بلا تنزيل أعمى
#
# لكل سطر في plan_missing.tsv:
#   1) probe  → يعرض العنوان/القناة/المدة   (تتأكد أنه الفيديو الصحيح)
#   2) subs   → ملف الترجمة (KB)             (أرخص وأهم خطوة: التحقق من النص)
#   3) clip/audio/full حسب العمود الثاني
#
# الاستخدام:  ./fetch_plan.sh [ملف-الخطة]
# ─────────────────────────────────────────────────────────────────────────────
set -uo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
PLAN="${1:-$DIR/plan_missing.tsv}"
[ -f "$PLAN" ] || { echo "لا يوجد ملف خطة: $PLAN" >&2; exit 1; }

total=0; done_n=0; skipped=0
while IFS='|' read -r ASSET MODE START END NAME URL; do
  ASSET="${ASSET// }"
  [ -z "$ASSET" ] && continue
  [[ "$ASSET" == \#* ]] && continue
  total=$((total+1))
  echo
  echo "══ $ASSET — $NAME  ($MODE)"
  if [ -z "${URL// }" ]; then
    echo "   ↷ لا رابط. أضِفه في العمود السادس ثم أعد التشغيل."; skipped=$((skipped+1)); continue
  fi

  if ! "$DIR/fetch_clip.sh" probe "$URL"; then
    echo "   ✗ تعذّر الوصول. صحّح الرابط في الخطة."; skipped=$((skipped+1)); continue
  fi
  read -r -p "   هل هذا هو الأصل الصحيح؟ [y/N] " ans
  if [ "${ans:-N}" != "y" ]; then echo "   ↷ تخطّي."; skipped=$((skipped+1)); continue; fi

  # الترجمة أولًا — صغيرة وقد تكفي وحدها
  "$DIR/fetch_clip.sh" subs "$URL" "$ASSET" || true

  case "$MODE" in
    clip)  if [ -n "${START:-}" ] && [ -n "${END:-}" ]; then
             "$DIR/fetch_clip.sh" clip "$URL" "$START" "$END" "$ASSET" || true
           else echo "   ↷ نمط clip يحتاج start/end في الخطة."; fi ;;
    audio) if [ -n "${START:-}" ] && [ -n "${END:-}" ]; then
             "$DIR/fetch_clip.sh" audio "$URL" "$START" "$END" "$ASSET" || true
           else echo "   ↷ نمط audio يحتاج start/end في الخطة."; fi ;;
    full)  "$DIR/fetch_clip.sh" full "$URL" "$ASSET" || true ;;
    *)     echo "   ↷ نمط غير معروف: $MODE" ;;
  esac
  done_n=$((done_n+1))
done < "$PLAN"

echo
echo "── انتهى: $done_n منفّذ · $skipped متخطّى · $total إجمالي"
echo "   ارفع الملفات الناتجة (كلها صغيرة) عبر صفحة الرفع، ثم أخبرني."

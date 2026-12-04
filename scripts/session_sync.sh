#!/usr/bin/env bash
# فحص أمان الجلسة: هل التزاماتي الأخيرة ما زالت موجودة، أم أن الريموت متقدّم؟
set -u
BRANCH="${1:-arena/cd556d7e-naseejmedia}"
cd "$(dirname "$0")/.." || exit 1
git fetch -q origin "$BRANCH" || { echo "[!] fetch failed (offline?)"; exit 1; }
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse "origin/$BRANCH")
echo "HEAD   : $(git log --oneline -1 "$LOCAL")"
echo "origin : $(git log --oneline -1 "$REMOTE")"
if [ "$LOCAL" = "$REMOTE" ]; then
  echo "[ok] متزامن — ابدأ العمل."
elif git merge-base --is-ancestor "$REMOTE" "$LOCAL"; then
  echo "[push] عندك التزامات غير مدفوعة — git push origin $BRANCH"
elif git merge-base --is-ancestor "$LOCAL" "$REMOTE"; then
  echo "[!] الريموت متقدّم وأنت على نسخة أقدم (جلسة أُعيد استنساخها؟)"
  echo "    إن كانت تعديلاتك في ملفات العمل فقط:"
  echo "    git reset --soft origin/$BRANCH && git commit -m \"…\" && git push origin $BRANCH"
else
  echo "[!] تاريخان متشعّبان — لا تدفع بالقوة. راجع git log --oneline --graph --all."
fi
git status --short | head -10

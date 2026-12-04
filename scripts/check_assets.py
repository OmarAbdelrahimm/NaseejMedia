#!/usr/bin/env python3
"""تحقّق من أصول الحلقة محليًا مقابل assets_manifest.csv.

الاستخدام:
    python3 scripts/check_assets.py [episode]      # الافتراضي EP-001
    python3 scripts/check_assets.py EP-001 --repair # يحدّث size_bytes/md5/status=verified

يبحث عن الملفات في `episodes/<EP>/inbox/` (أو المسار المذكور في عمود notes)،
يطابق الاسم المتوقع، يفحص الحجم والحد الأقصى، ويطبع تقرير استئناف جاهز.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAX_MB = 90


def digest(path: Path, algo: str = "md5") -> str:
    h = hashlib.new(algo)
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def md5(path: Path) -> str:
    return digest(path, "md5")


def probe(path: Path) -> dict | None:
    exe = shutil.which("ffprobe")
    if not exe:
        return None
    try:
        out = subprocess.run(
            [exe, "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)],
            capture_output=True, text=True, timeout=120, check=True,
        ).stdout
        data = json.loads(out)
        fmt = data.get("format", {})
        v = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), None)
        a = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), None)
        return {
            "duration": round(float(fmt.get("duration", 0)), 3),
            "video": f"{v['width']}x{v['height']}" if v else "—",
            "audio": "yes" if a else "no",
        }
    except Exception:
        return None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("episode", nargs="?", default="EP-001")
    ap.add_argument("--repair", action="store_true", help="حدّث الـ manifest بالنتائج")
    args = ap.parse_args()

    ep_dir = ROOT / "episodes" / args.episode
    manifest = ep_dir / "assets_manifest.csv"
    inbox = ep_dir / "inbox"
    if not manifest.exists():
        print(f"[x] no manifest: {manifest}")
        return 2

    rows = list(csv.DictReader(manifest.open(encoding="utf-8")))
    fields = list(rows[0].keys()) if rows else []

    found, missing, too_big, wrong_name = [], [], [], []
    for r in rows:
        aid = r["asset_id"]
        name = r["expected_filename"]
        candidates = list(inbox.glob(f"{aid}_*")) if inbox.exists() else []
        exact = inbox / name if inbox.exists() else None
        path = exact if (exact and exact.exists()) else (candidates[0] if candidates else None)

        if path is None:
            missing.append(aid)
            continue
        if path.name != name:
            wrong_name.append(f"{aid}: {path.name} ≠ {name}")
        size = path.stat().st_size
        mb = size / (1024 * 1024)
        info = probe(path)
        if mb > MAX_MB:
            too_big.append(f"{aid} ({mb:.1f} MB)")
        found.append((aid, r["priority"], path.name, mb, info, md5(path)))

        if args.repair:
            r["drive_file_id"] = r["drive_file_id"] or ""
            r["size_bytes"] = str(size)
            r["md5"] = md5(path)
            if "sha256" in r:
                r["sha256"] = digest(path, "sha256")
            if mb <= MAX_MB:
                r["status"] = "verified" if r["status"] in ("wanted", "uploaded") else r["status"]
            if info and info["duration"]:
                r["duration_s"] = str(info["duration"])

    print(f"== {args.episode}: {len(found)}/{len(rows)} أصل موجود ==")
    for aid, pr, name, mb, info, digest in found:
        dur = f"{info['duration']}s {info['video']}" if info else "?"
        print(f"  [✓] {pr} {aid:<3} {name:<28} {mb:6.1f} MB  {dur}  {digest[:8]}")
    if missing:
        print(f"  [ ] ناقص: {', '.join(missing)}")
    if too_big:
        print(f"  [!] أكبر من {MAX_MB} MB: {'; '.join(too_big)}")
    if wrong_name:
        print("  [!] اسم مخالف للقانون:")
        for w in wrong_name:
            print(f"      {w}")

    if args.repair:
        with manifest.open("w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=fields)
            w.writeheader()
            w.writerows(rows)
        print(f"[i] manifest updated: {manifest}")

    if missing:
        print("\nالخطوة التالية: نزّل الناقص من درايف (Assets/P1 ثم P2) وأعد التشغيل مع --repair.")
        return 1
    print("\nكل الأصول المحلية مكتملة — يُمكن بدء البناء.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

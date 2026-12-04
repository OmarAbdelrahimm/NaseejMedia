#!/usr/bin/env python3
"""استلام أصول الحلقة: يتعرّف على الملفات، يسمّيها، ويحدّث الـ manifest.

الملفات قد تصل بأي اسم وبأي ترتيب — الأداة تقرأ المدة/الأبعاد وتقارنها بالمتوقّع،
فإذا كان التطابق قاطعًا أعادت التسمية تلقائيًا؛ وإن لم يكن، عرضت المرشّحين فقط.

    python3 scripts/pickup_assets.py episodes/EP-001/inbox          # معاينة فقط
    python3 scripts/pickup_assets.py episodes/EP-001/inbox --apply  # تسمية + تحديث manifest
    python3 scripts/pickup_assets.py episodes/EP-001/inbox --map A1=home/video.mp4
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VIDEO_EXT = {".mp4", ".mov", ".mkv", ".webm"}
AUDIO_EXT = {".mp3", ".m4a", ".wav", ".aac", ".opus"}


# ---------- probing ----------
def find_ffmpeg() -> str | None:
    exe = shutil.which("ffprobe") or shutil.which("ffmpeg")
    if exe:
        return exe
    try:  # حزمة pypi تحمل ثنائيًا ثابتًا
        import imageio_ffmpeg  # type: ignore

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def probe(path: Path, exe: str | None) -> dict:
    info = {"duration": None, "width": None, "height": None, "audio": None, "video": None}
    if not exe:
        return info
    if exe.endswith("ffprobe"):
        try:
            out = subprocess.run(
                [exe, "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)],
                capture_output=True, text=True, timeout=90, check=True,
            ).stdout
            data = json.loads(out)
            info["duration"] = round(float(data.get("format", {}).get("duration", 0) or 0), 3) or None
            v = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), None)
            a = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), None)
            if v:
                info["video"] = v.get("codec_name")
                info["width"], info["height"] = v.get("width"), v.get("height")
            if a:
                info["audio"] = a.get("codec_name")
        except Exception:
            pass
        return info
    # ffmpeg فقط: نقرأ الاخطاء ونستخرج المدة
    try:
        res = subprocess.run([exe, "-i", str(path)], capture_output=True, text=True, timeout=90)
        text = res.stderr
        m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.?\d*)", text)
        if m:
            h, mi, s = m.groups()
            info["duration"] = round(int(h) * 3600 + int(mi) * 60 + float(s), 3)
        m2 = re.search(r"Video:.*?(\d{2,5})x(\d{2,5})", text)
        if m2:
            info["width"], info["height"] = int(m2.group(1)), int(m2.group(2))
        info["audio"] = "audio" if re.search(r"Audio:", text) else None
        info["video"] = "video" if re.search(r"Video:", text) else None
    except Exception:
        pass
    return info


def digest(path: Path, algo: str) -> str:
    h = hashlib.new(algo)
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def hms(sec: float | None) -> str:
    if not sec:
        return "—"
    s = int(round(sec))
    return f"{s // 3600:d}:{(s % 3600) // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60:d}:{s % 60:02d}"


# ---------- matching ----------
def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", help="مجلد الملفات الواصلة (أو مسار الحلقة)")
    ap.add_argument("--episode", default=None)
    ap.add_argument("--apply", action="store_true", help="أعد التسمية وحدّث manifest")
    ap.add_argument("--map", action="append", default=[], help="تثبيت يدوي: A1=path")
    ap.add_argument("--tolerance", type=float, default=0.04, help="نسبة تسامح المدة (افتراضي 4%%)")
    args = ap.parse_args()

    folder = Path(args.folder)
    if args.episode:
        ep_dir = ROOT / "episodes" / args.episode
    elif folder.name in {"inbox", "assets", "Assets"} and folder.is_dir():
        ep_dir = folder.parent
    else:
        ep_dir = folder
        folder = ep_dir / "inbox"

    manifest = ep_dir / "assets_manifest.csv"
    if not manifest.exists():
        print(f"[x] لا يوجد manifest: {manifest}")
        return 2
    rows = list(csv.DictReader(manifest.open(encoding="utf-8")))
    fields = list(rows[0].keys())
    if "expected_duration_s" not in fields:
        fields.append("expected_duration_s")
        for r in rows:
            r.setdefault("expected_duration_s", "")
    folder.mkdir(parents=True, exist_ok=True)

    files = [p for p in sorted(folder.iterdir()) if p.is_file() and not p.name.startswith(".")]
    if not files:
        print(f"[i] المجلد فاضي: {folder}")
        return 1

    exe = find_ffmpeg()
    if not exe:
        print("[!] لا ffprobe/ffmpeg — سأتعرّف على الملفات بالاسم والحجم فقط")
    probe_info = {p: probe(p, exe) for p in files}

    by_name = {r["expected_filename"]: r for r in rows}
    manual: dict[str, Path] = {}
    for m in args.map:
        aid, _, rel = m.partition("=")
        p = Path(rel)
        if not p.is_absolute():
            p = (Path.cwd() / rel).resolve()
        manual[aid] = p

    assigned: dict[str, Path] = {}
    used: set[Path] = set()
    unresolved: list[Path] = []

    # 1) تثبيت يدوي
    for aid, p in manual.items():
        row = next((r for r in rows if r["asset_id"] == aid), None)
        if row and p.exists():
            assigned[aid] = p
            used.add(p)

    # 2) تطابق بالاسم القانوني
    for p in files:
        if p in used:
            continue
        if p.name in by_name:
            assigned[by_name[p.name]["asset_id"]] = p
            used.add(p)

    # 3) تطابق بالمدة (± التسامح) — للملفات التي لم تُسمَّ بعد
    remaining = [p for p in files if p not in used]
    for p in remaining:
        dur = probe_info[p]["duration"]
        if not dur:
            unresolved.append(p)
            continue
        candidates = []
        for r in rows:
            if r["asset_id"] in assigned:
                continue
            exp = r.get("expected_duration_s") or ""
            if not exp:
                continue
            expf = float(exp)
            if expf and abs(dur - expf) / expf <= args.tolerance:
                candidates.append((abs(dur - expf) / expf, r))
        candidates.sort(key=lambda t: t[0])
        if len(candidates) == 1:
            assigned[candidates[0][1]["asset_id"]] = p
            used.add(p)
        else:
            unresolved.append(p)

    # ---------- report ----------
    print(f"\n== {ep_dir.name}: {len(files)} ملف في {folder.name} ==")
    for p in files:
        i = probe_info[p]
        mark = "→ " + next((a for a, q in assigned.items() if q == p), "?")
        print(f"  {p.name:<34} {p.stat().st_size / 1048576:6.1f} MB  {hms(i['duration']):>7}  {mark}")
    if unresolved:
        print("\n  [!] غير معرّفة (تحتاج تأكيدًا مني):")
        for p in unresolved:
            i = probe_info[p]
            near = sorted(
                ((abs((i["duration"] or 0) - float(r["expected_duration_s"])), r["asset_id"])
                 for r in rows if r.get("expected_duration_s")),
            )[:2]
            hint = " · أقرب: " + ", ".join(f"{a} ({hms(float(next(r['expected_duration_s'] for r in rows if r['asset_id']==a)))} )" for _, a in near) if near else ""
            print(f"      {p.name} — {hms(i['duration'])}{hint}")

    if not args.apply:
        print("\n[i] معاينة فقط. للتطبيق: --apply")
        return 0

    # ---------- apply ----------
    for r in rows:
        aid = r["asset_id"]
        if aid not in assigned:
            continue
        src = assigned[aid]
        target = folder / r["expected_filename"]
        if src != target:
            if src.suffix.lower() != target.suffix.lower():
                print(f"  [!] امتداد مختلف ({src.suffix} ≠ {target.suffix}) — تُرك الاسم كما هو: {src.name}")
                target = src
            elif target.exists():
                print(f"  [!] الهدف موجود مسبقًا: {target.name} — تخطّي {src.name}")
            else:
                src.rename(target)
                print(f"  ✓ {src.name} → {target.name}")
        size = target.stat().st_size
        r["size_bytes"] = str(size)
        r["md5"] = digest(target, "md5")
        r["sha256"] = digest(target, "sha256")
        i = probe_info.get(src) or probe(target, exe)
        if i.get("duration"):
            r["duration_s"] = str(i["duration"])
        r["status"] = "verified" if r["status"] in ("wanted", "uploaded", "") else r["status"]

    with manifest.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)
    done = sum(1 for r in rows if r["status"] == "verified")
    print(f"\n[i] manifest محدَّث: {done}/{len(rows)} حالة verified → {manifest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

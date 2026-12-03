#!/usr/bin/env python3
"""Mix and grade the Editorial Language v1 proof.

Chain
  1. procedural SFX (numpy, seeded)      -> stems/SFX_proof.wav
  2. score ducked under narration (ffmpeg sidechaincompress) + VO + SFX -> audio/proof_mix.wav
  3. two-pass EBU R128 loudnorm (-14 LUFS / -1 dBTP, brand invariant)
  4. film look (grain, vignette, gentle grade) + final H.264 encode -> video/proof_final.mp4

No external media is used: score and SFX are generated in-house, narration is the
owner-locked voice-00 performance of owner-authored text.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
EP = ROOT / "episodes" / "EP-001"
STEMS = EP / "audio" / "stems"
VIDEO = EP / "video"
FFMPEG = ROOT / "node_modules" / "@ffmpeg-installer" / "linux-x64" / "ffmpeg"

FPS = 30
SCENES = {"title": 0, "document": 78, "narr1": 270, "narr2": 480, "end": 762, "total": 852}
VO = {"l1_start": 282, "l2_start": 488}
SR = 48000


def sfx_track(duration: float) -> Path:
    """Three motivated sounds: emblem landing, paper sheet put down, end-card tick."""
    n = int(SR * duration)
    buf = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(11)

    def place(start_s: float, sig: np.ndarray, gain: float = 1.0) -> None:
        i = int(start_s * SR)
        m = min(len(sig), n - i)
        buf[i : i + m] += sig[:m] * gain

    # 1. soft low thud (emblem lands) at 0.9 s
    t = np.arange(int(SR * 0.55)) / SR
    thud = np.sin(2 * np.pi * 58 * t) * np.exp(-t * 11) * 0.55
    thud += rng.normal(0, 1, len(t)) * np.exp(-t * 90) * 0.05
    place(0.9, thud.astype(np.float32), 0.9)

    # 2. paper rustle (document slides in) at 2.55 s — band-limited noise, two swells
    t2 = np.arange(int(SR * 0.9)) / SR
    noise = rng.normal(0, 1, len(t2))
    # crude band-pass 1.5–6 kHz via difference of moving averages
    k1, k2 = 4, 24
    lo = np.convolve(noise, np.ones(k2) / k2, mode="same")
    hi = np.convolve(noise, np.ones(k1) / k1, mode="same")
    band = hi - lo
    env = np.exp(-((t2 - 0.10) ** 2) / 0.004) + 0.7 * np.exp(-((t2 - 0.34) ** 2) / 0.010)
    place(2.55, (band * env * 0.22).astype(np.float32))

    # 3. end-card tick at 25.4 s (accent + tiny bell)
    t3 = np.arange(int(SR * 0.5)) / SR
    tick = np.sin(2 * np.pi * 1480 * t3) * np.exp(-t3 * 42) * 0.18
    tick += np.sin(2 * np.pi * 2200 * t3) * np.exp(-t3 * 70) * 0.08
    place(25.4, tick.astype(np.float32))

    out = STEMS / "SFX_proof.wav"
    sf.write(str(out), np.clip(buf, -1, 1), SR, subtype="PCM_24")
    return out


def run(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True)


def mix_audio(score: Path, sfx: Path, duration: float) -> Path:
    l1 = STEMS / "PROOF_L1.wav"
    l2 = STEMS / "PROOF_L2.wav"
    out = EP / "audio" / "proof_mix.wav"

    # inputs: 0 score, 1 L1, 2 L2, 3 sfx
    filt = (
        # score: trim to the proof length, sit it under the voice
        f"[0:a]aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:{duration},volume=-17dB,"
        f"afade=t=out:st={duration - 1.4}:d=1.4[score];"
        # narration placement
        f"[1:a]aformat=sample_fmts=fltp:channel_layouts=stereo,aresample={SR},adelay={int(VO['l1_start'] / FPS * 1000)}|{int(VO['l1_start'] / FPS * 1000)}[v1];"
        f"[2:a]aformat=sample_fmts=fltp:channel_layouts=stereo,aresample={SR},adelay={int(VO['l2_start'] / FPS * 1000)}|{int(VO['l2_start'] / FPS * 1000)}[v2];"
        f"[v1][v2]amix=inputs=2:duration=longest,volume=2,"
        f"highpass=f=85,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160[voMix];"
        f"[voMix]aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=2[voKey][voAud];"
        # music ducks under the voice (real sidechain, not a static offset)
        f"[score][voKey]sidechaincompress=threshold=0.04:ratio=4:attack=25:release=420:makeup=1[ducked];"
        f"[3:a]aformat=sample_fmts=fltp:channel_layouts=stereo,aresample={SR},volume=-2dB[sfx];"
        f"[ducked][sfx][voAud]amix=inputs=3:duration=longest,volume=3,alimiter=limit=0.92[out]"
    )
    cmd = [
        str(FFMPEG), "-y", "-loglevel", "error",
        "-i", str(score), "-i", str(l1), "-i", str(l2), "-i", str(sfx),
        "-filter_complex", filt,
        "-map", "[out]", "-ar", str(SR), "-ac", "2", str(out),
    ]
    proc = run(cmd)
    if proc.returncode != 0:
        print(proc.stderr[-1500:])
        raise SystemExit("audio mix failed")
    return out


def measure(audio: Path) -> dict:
    proc = run([
        str(FFMPEG), "-hide_banner", "-nostats", "-i", str(audio),
        "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-",
    ])
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", proc.stderr, re.S)
    if not m:
        raise SystemExit("loudness parse failed")
    return json.loads(m.group(0))


def encode(picture: Path, audio: Path, measured: dict, out: Path) -> None:
    loudnorm = (
        f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={measured['input_i']}:"
        f"measured_TP={measured['input_tp']}:measured_LRA={measured['input_lra']}:"
        f"measured_thresh={measured['input_thresh']}:offset={measured['target_offset']}:linear=true"
    )
    # Film look: gentle grade, fine temporal grain (~35% strength), soft vignette.
    video = (
        "eq=contrast=1.045:saturation=1.06,"
        "colorbalance=rs=-0.015:bs=0.02:rm=0.008:bm=-0.008,"
        "noise=alls=6:allf=t+u,"
        "vignette=PI/5.2,"
        "scale=1920:1080:flags=lanczos,format=yuv420p"
    )
    cmd = [
        str(FFMPEG), "-y", "-loglevel", "error", "-stats",
        "-i", str(picture), "-i", str(audio),
        "-filter_complex", f"[0:v]{video}[v];[1:a]{loudnorm}[a]",
        "-map", "[v]", "-map", "[a]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-profile:v", "high",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-movflags", "+faststart", "-shortest", str(out),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        print(proc.stderr[-1500:])
        raise SystemExit("encode failed")


def main() -> int:
    picture = VIDEO / "proof_picture.mp4"
    score = STEMS / "M01_Certainty_Score.wav"
    for f in (picture, score, STEMS / "PROOF_L1.wav", STEMS / "PROOF_L2.wav"):
        if not f.exists():
            print(f"missing {f}")
            return 2

    duration = SCENES["total"] / FPS
    sfx = sfx_track(duration)
    print(f"SFX written: {sfx.relative_to(ROOT)}")
    mixed = mix_audio(score, sfx, duration)
    print(f"mix written: {mixed.relative_to(ROOT)}")
    measured = measure(mixed)
    print(f"measured I={measured['input_i']} LUFS TP={measured['input_tp']} dBTP LRA={measured['input_lra']}")

    out = VIDEO / "NASEEJ_EP001_StyleProof_v1.mp4"
    encode(picture, mixed, measured, out)
    print(f"final: {out.relative_to(ROOT)}")

    probe = run([
        str(FFMPEG).replace("ffmpeg", "ffprobe") if False else str(FFMPEG), "-hide_banner",
        "-i", str(out), "-f", "null", "-",
    ])
    final_measure = measure(out)
    report = {
        "output": str(out.relative_to(ROOT)),
        "durationSec": round(duration, 2),
        "fps": FPS,
        "mixLoudness": {k: measured[k] for k in ("input_i", "input_tp", "input_lra")},
        "finalLoudness": {k: final_measure[k] for k in ("input_i", "input_tp", "input_lra")},
        "videoFilters": ["eq", "colorbalance", "noise(allf=t+u, alls=6)", "vignette(PI/5.2)"],
        "audioChain": ["score -17dB", "sidechaincompress 4:1", "VO comp 2.5:1", "loudnorm -14/-1"],
        "sizeBytes": out.stat().st_size,
    }
    (VIDEO / "proof_mix.report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
    print(json.dumps(report, ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())

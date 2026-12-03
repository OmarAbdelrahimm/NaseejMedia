#!/usr/bin/env python3
"""M01 «ثمن اليقين» — original procedural score for EP-001 (owned; no external assets).

Three movements aligned to the radio-edit map (30 fps, 10738 frames = 357.93 s):
  I   Curiosity / warmth    0.00 – 128.80 s : Hijaz-tinged D-minor pads, sparse plucks
  II  Tension / the lock  128.80 – 260.37 s : low drone, pulse ostinato, dissonant swells
  III Reassurance         260.37 – 357.93 s : warm resolution, gentle arpeggios, fade

48 kHz stereo int16 WAV. Fixed seed → reproducible. Synthesis: additive pads with
detune/vibrato, exponential-decay plucks, FFT-convolution reverb (synthesized IR).
"""
import numpy as np
import wave

SR = 48000
FRAMES = 10738
FPS = 30
DUR = FRAMES / FPS
N = int(SR * DUR)
rng = np.random.default_rng(7)
out = np.zeros((N, 2), dtype=np.float32)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(buf, start, sig, pan=0.0):
    i = int(start * SR)
    n = min(len(sig), N - i)
    if n <= 0:
        return
    l = np.cos((pan + 1) * np.pi / 4)
    r = np.sin((pan + 1) * np.pi / 4)
    buf[i:i + n, 0] += sig[:n] * l
    buf[i:i + n, 1] += sig[:n] * r


def smooth_env(n, attack, release):
    e = np.ones(n, dtype=np.float32)
    a = min(int(attack * SR), n)
    r = min(int(release * SR), n)
    if a > 0:
        e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if r > 0:
        e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e


def pad(freqs, start, dur, amp, attack=2.5, release=3.5, detune=0.12, vib=0.08):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    sig = np.zeros(n, dtype=np.float32)
    for k, f in enumerate(freqs):
        for d in (-detune, detune):
            ph = rng.uniform(0, 2 * np.pi)
            vibr = 1 + vib * 0.01 * np.sin(2 * np.pi * 0.13 * tt + ph)
            sig += np.sin(2 * np.pi * (f + d) * tt * vibr + ph).astype(np.float32)
    sig /= max(1, len(freqs) * 2)
    sig *= smooth_env(n, attack, release) * amp
    add(out, start, sig, pan=rng.uniform(-0.35, 0.35))


def pluck(freq, start, amp, decay=1.4, pan=0.0):
    n = int(decay * 4 * SR)
    tt = np.arange(n) / SR
    sig = (np.sin(2 * np.pi * freq * tt)
           + 0.45 * np.sin(2 * np.pi * freq * 2 * tt)
           + 0.2 * np.sin(2 * np.pi * freq * 3.01 * tt))
    sig *= np.exp(-tt / decay)
    a = int(0.005 * SR)
    sig[:a] *= np.linspace(0, 1, a)
    add(out, start, (sig * amp).astype(np.float32), pan)


def thump(start, amp):
    n = int(0.30 * SR)
    tt = np.arange(n) / SR
    sig = np.sin(2 * np.pi * 55 * tt * (1 - 0.4 * tt)) * np.exp(-tt / 0.09)
    add(out, start, (sig * amp).astype(np.float32), pan=0.0)


def swell(start, dur, amp, f):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    sig = (np.sin(2 * np.pi * f * tt) + np.sin(2 * np.pi * (f + 0.6) * tt)) * 0.5
    sig *= smooth_env(n, dur * 0.45, dur * 0.45) * amp
    add(out, start, sig.astype(np.float32), pan=rng.uniform(-0.5, 0.5))


# ---------------- Movement I — curiosity / warmth (0 – 128.80 s) ----------------
M1_END = 3864 / FPS
chords_I = [
    [50, 57, 62, 65, 69],   # Dm add9 (D3 A3 D4 F4 A4)
    [50, 57, 62, 65, 69],
    [46, 53, 58, 62, 65],   # Bb
    [43, 50, 55, 58, 62],   # Gm
    [50, 57, 62, 65, 69],
    [46, 53, 58, 62, 65],
    [43, 50, 55, 58, 62],
    [45, 52, 57, 61, 64],   # A (with C# leading back)
]
seg = M1_END / len(chords_I)
for i, ch in enumerate(chords_I):
    pad([midi(m) for m in ch], i * seg, seg + 1.5, 0.16, attack=3.0, release=4.0)
hijaz = [62, 63, 66, 67, 69, 70, 72, 74]  # D Eb F# G A Bb C D
tt = 3.0
while tt < M1_END - 4:
    pluck(midi(int(rng.choice(hijaz))), tt, 0.10, decay=1.6, pan=rng.uniform(-0.7, 0.7))
    tt += rng.uniform(3.5, 7.0)

# ---------------- Movement II — tension / the lock (128.80 – 260.37 s) ----------------
M2_START = M1_END
M2_END = 7811 / FPS
pad([midi(38), midi(45)], M2_START, M2_END - M2_START + 2, 0.11, attack=4, release=5, detune=0.08)
swell(M2_START + 18, 26, 0.075, midi(51))   # Eb against D drone
swell(M2_START + 78, 30, 0.085, midi(51))
swell(M2_START + 40, 20, 0.045, midi(61))   # Db high unease
p = M2_START + 10
while p < M2_END - 6:
    prog = (p - M2_START) / (M2_END - M2_START)
    amp = 0.05 + 0.07 * np.sin(np.pi * min(1.0, prog * 1.15))
    thump(p, float(amp))
    p += 60 / 72  # 72 bpm
p = M2_START + 30
k = 0
while p < M2_END - 12:
    pluck(midi(57 if k % 2 == 0 else 58), p, 0.05, decay=0.5, pan=(-0.4 if k % 2 else 0.4))
    p += 2 * 60 / 72
    k += 1

# ---------------- Movement III — reassurance (260.37 – 357.93 s) ----------------
M3_START = M2_END
chords_III = [
    ([41, 48, 53, 57, 60], 22.0),   # F
    ([46, 53, 58, 62, 65], 21.0),   # Bb
    ([50, 57, 62, 65, 69], 22.0),   # Dm
    ([50, 57, 62, 66, 69], DUR - M3_START - 65.0),  # D major (picardy) — resolve
]
s = M3_START
for ch, d in chords_III:
    pad([midi(m) for m in ch], s, d + 2.0, 0.15, attack=3.0, release=5.0)
    a = s + 2.0
    while a < s + d - 2:
        pluck(midi(int(rng.choice(ch)) + 12), a, 0.06, decay=1.8, pan=rng.uniform(-0.6, 0.6))
        a += rng.uniform(1.0, 2.2)
    s += d
pluck(midi(74), DUR - 18, 0.11, decay=5.0, pan=0.0)  # final D5 bell

# ---------------- global fades, reverb, normalize ----------------
out[:int(2 * SR)] *= np.linspace(0, 1, int(2 * SR))[:, None]
out[-int(6 * SR):] *= np.linspace(1, 0, int(6 * SR))[:, None] ** 1.5

ir_n = int(1.6 * SR)
ir = rng.standard_normal((ir_n, 2)).astype(np.float32)
ir *= np.exp(-np.arange(ir_n)[:, None] / (0.45 * SR))
ir[:int(0.02 * SR)] = 0  # pre-delay
wet = 0.22
nfft = N + ir_n
for c in range(2):
    X = np.fft.rfft(out[:, c], n=nfft)
    H = np.fft.rfft(ir[:, c], n=nfft)
    y = np.fft.irfft(X * H, n=nfft)[:N].astype(np.float32)
    out[:, c] += wet * y / (np.max(np.abs(y)) + 1e-9) * 0.5

out = np.tanh(out * 1.1)
peak = np.max(np.abs(out))
out *= 0.5 / peak  # -6 dBFS peak pre-mix

pcm = (out * 32767).astype('<i2')
path = 'episodes/EP-001/audio/stems/M01_Certainty_Score.wav'
with wave.open(path, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('SCORE OK', path, f'{DUR:.2f}s peak=-6dBFS')

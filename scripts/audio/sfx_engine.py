"""Mesin DSP, penyelarasan kata Whisper, pustaka SFX sintetis, dan generator musik latar.
Dipakai bersama oleh seluruh skrip mastering audio video Shorts di `scripts/audio/build_*.py`.
"""
import re
import subprocess
import wave

import numpy as np
from scipy import signal

SR = 44100


# ---------------------------------------------------------------------------
# Penyelarasan kata & pembacaan WAV/MP3
# ---------------------------------------------------------------------------
def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def align_script(text: str, wsec, dur: float):
    """Kata naskah (ejaan benar) diberi waktu dari transkrip whisper lewat posisi huruf proporsional."""
    script = text.split()
    if not wsec:
        n = max(1, len(script))
        return [(w, dur * i / n, dur * (i + 1) / n) for i, w in enumerate(script)]
    marks = []
    tot = sum(max(1, len(norm_word(w))) for w, _, _ in wsec)
    acc = 0
    for w, a, b in wsec:
        L = max(1, len(norm_word(w)))
        marks.append((acc / tot, a))
        acc += L
        marks.append((acc / tot, b))
    xs = [m[0] for m in marks]
    ts = [m[1] for m in marks]
    stot = sum(max(1, len(norm_word(w))) for w in script)
    out = []
    acc = 0
    for w in script:
        L = max(1, len(norm_word(w)))
        a = float(np.interp(acc / stot, xs, ts))
        acc += L
        b = float(np.interp(acc / stot, xs, ts))
        out.append((w, a, b))
    return out


def load_wav(path) -> np.ndarray:
    with wave.open(str(path)) as wf:
        sr = wf.getframerate()
        x = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32767.0
    if sr != SR:
        x = signal.resample_poly(x, SR, sr).astype(np.float32)
    return x


def load_mp3(path, rate: float = 1.0) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(int(SR / rate)), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, np.float32).copy()


# ---------------------------------------------------------------------------
# Helper DSP & Mixing Stereo
# ---------------------------------------------------------------------------
def _sos(kind: str, f, order: int = 4):
    return signal.butter(order, f, btype=kind, fs=SR, output="sos")


def lp(x: np.ndarray, f: float) -> np.ndarray:
    return signal.sosfilt(_sos("low", f), x).astype(np.float32)


def hp(x: np.ndarray, f: float) -> np.ndarray:
    return signal.sosfilt(_sos("high", f), x).astype(np.float32)


def bp(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    return signal.sosfilt(_sos("band", [lo, hi]), x).astype(np.float32)


def nz(n: int, seed: int) -> np.ndarray:
    return np.random.default_rng(seed).standard_normal(n).astype(np.float32)


def norm(x: np.ndarray, peak: float = 0.9) -> np.ndarray:
    return (x / (np.max(np.abs(x)) + 1e-9) * peak).astype(np.float32)


def put(out: np.ndarray, clip: np.ndarray, t: float, gain: float = 1.0, pan: float = 0.0):
    """Menempatkan klip mono ke buffer stereo `out` pada detik `t` dengan pan (-1..+1)."""
    i0 = int(round(t * SR))
    if i0 >= len(out) or len(clip) == 0:
        return
    if i0 < 0:
        clip = clip[-i0:]
        i0 = 0
    n = min(len(clip), len(out) - i0)
    l = np.sqrt(0.5 * (1 - pan))
    r = np.sqrt(0.5 * (1 + pan))
    out[i0 : i0 + n, 0] += clip[:n] * gain * l * 1.414
    out[i0 : i0 + n, 1] += clip[:n] * gain * r * 1.414


def bed(out: np.ndarray, clip: np.ndarray, t0: float, t1: float, gain: float, fade: float = 0.8, pan: float = 0.0):
    """Lapisan suasana berulang dari t0..t1 dengan fade-in & fade-out halus."""
    if t1 <= t0:
        return
    n = int((t1 - t0) * SR)
    c = np.resize(clip, n).astype(np.float32)
    tt = np.arange(n) / SR
    env = np.minimum(1.0, tt / max(fade, 1e-3)) * np.minimum(1.0, (t1 - t0 - tt) / max(fade, 1e-3))
    put(out, c * env.astype(np.float32), t0, gain, pan)


# ---------------------------------------------------------------------------
# Pustaka SFX Sintetis
# ---------------------------------------------------------------------------
def sfx_wind(dur: float, seed: int = 1) -> np.ndarray:
    n = int(SR * dur)
    x = lp(nz(n, seed), 500) * (0.6 + 0.4 * np.sin(np.linspace(0, dur * 0.9, n)) ** 2)
    return norm(x, 0.5)


def sfx_rustle(dur: float, seed: int = 2) -> np.ndarray:
    n = int(SR * dur)
    x = bp(nz(n, seed), 2500, 9000) * (0.3 + 0.7 * np.abs(np.sin(np.linspace(0, dur * 3.1, n))))
    return norm(x, 0.4)


def sfx_thump(seed: int = 3, f: float = 70) -> np.ndarray:
    n = int(SR * 0.25)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (f + 40 * np.exp(-t * 30)) * t) * np.exp(-t * 22) + lp(nz(n, seed), 600) * np.exp(-t * 40) * 0.5
    return norm(x, 0.9)


def sfx_tik(f: float = 2500, seed: int = 7, d: float = 0.04) -> np.ndarray:
    n = int(SR * d * 3)
    t = np.arange(n) / SR
    return norm(bp(nz(n, seed), f * 0.6, min(f * 1.8, 18000)) * np.exp(-t / d * 3) + np.sin(2 * np.pi * f * t) * np.exp(-t * 80) * 0.4, 0.8)


def sfx_boing(f0: float = 380, dur: float = 0.35) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f0 * (1 + 0.6 * np.exp(-t * 12) * np.sin(2 * np.pi * 14 * t))
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8), 0.7)


def sfx_door(seed: int = 8) -> np.ndarray:
    n = int(SR * 0.9)
    t = np.arange(n) / SR
    f = 420 + 180 * np.sin(2 * np.pi * 1.2 * t) + 30 * np.sin(2 * np.pi * 37 * t)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 * np.exp(-t * 2.5)
    return norm(bp(x.astype(np.float32), 300, 3000), 0.6)


def sfx_engine(dur: float, f0: float = 38.0, seed: int = 11, rev: float = 1.0) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f0 * rev * (1 + 0.05 * np.sin(2 * np.pi * 0.7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = signal.sawtooth(ph) * 0.6 + np.sin(ph * 0.5) * 0.4 + lp(nz(n, seed), 300) * 0.4
    x *= 0.75 + 0.25 * np.abs(np.sin(ph * 2))
    return norm(lp(x.astype(np.float32), 900), 0.7)


def sfx_tinkle(n: int = 6, seed: int = 15) -> np.ndarray:
    out = np.zeros(int(SR * 1.2), np.float32)
    rng = np.random.default_rng(seed)
    for _ in range(n):
        f = rng.uniform(3500, 6500)
        m = int(SR * 0.12)
        t = np.arange(m) / SR
        x = np.sin(2 * np.pi * f * t) * np.exp(-t * 40)
        j = int(rng.uniform(0, 1.0) * SR)
        out[j : j + m] += x[: len(out) - j] * rng.uniform(0.3, 0.8)
    return norm(out, 0.5)


def sfx_whiz(seed: int = 16) -> np.ndarray:
    n = int(SR * 0.35)
    t = np.arange(n) / SR
    f = 2600 * np.exp(-t * 3)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.35) * 0.4 + bp(nz(n, seed), 2000, 6000) * np.sin(np.pi * t / 0.35) * 0.3, 0.5)


def sfx_paper(seed: int = 19) -> np.ndarray:
    n = int(SR * 0.7)
    t = np.arange(n) / SR
    crk = bp(nz(n, seed), 1500, 9000) * (np.random.default_rng(seed).random(n) > 0.985) * 4
    return norm(crk * np.exp(-t * 3) + bp(nz(n, seed + 1), 800, 5000) * np.exp(-t * 5) * 0.3, 0.6)


def sfx_swoosh(dur: float = 0.35, seed: int = 20) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 400, 5000) * np.sin(np.pi * t / dur) ** 2
    return norm(x, 0.5)


def sfx_beep(f: float = 1760, dur: float = 0.12) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * f * t) * np.minimum(1, (dur - t) / 0.02) * np.minimum(1, t / 0.005), 0.4)


def sfx_hud(n: int = 2) -> np.ndarray:
    return np.concatenate([np.concatenate([sfx_beep(1568, 0.07), np.zeros(int(SR * 0.04), np.float32)]) for _ in range(n)])


def sfx_fan(dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    return norm(lp(nz(n, 31), 700) * (0.7 + 0.3 * np.sin(2 * np.pi * 4 * t)), 0.3)


def sfx_pop(f: float = 600) -> np.ndarray:
    n = int(SR * 0.12)
    t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * (f + 900 * np.exp(-t * 40)) * t) * np.exp(-t * 30), 0.7)


def sfx_squeak(dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 2200 + 500 * np.sin(2 * np.pi * 3.5 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 4.2 * t)))
    return norm(x * 0.3 + bp(nz(n, 5), 3000, 8000) * 0.2, 0.35)


def sfx_gulp() -> np.ndarray:
    n = int(SR * 0.25)
    t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * (260 - 140 * t / 0.25) * t) * np.sin(np.pi * t / 0.25), 0.6)


def sfx_room(dur: float, seed: int = 40, murmur: bool = False) -> np.ndarray:
    n = int(SR * dur)
    x = lp(nz(n, seed), 400) * 0.6
    if murmur:
        t = np.arange(n) / SR
        x += bp(nz(n, seed + 1), 300, 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * 2.3 * t) * np.sin(2 * np.pi * 0.7 * t)) * 0.8
    return norm(x, 0.35)


def sfx_drone(dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 220 * t) * 0.4 + np.sign(np.sin(2 * np.pi * 440 * t)) * 0.15 + bp(nz(n, 91), 2000, 6000) * 0.2
    x *= (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t)) * np.minimum(1, t / 0.3) * np.minimum(1, (dur - t) / 0.3)
    return norm(x.astype(np.float32), 0.4)


# ---------------------------------------------------------------------------
# Musik latar: mars jenaka (snare + tuba oom-pah + glockenspiel)
# ---------------------------------------------------------------------------
def music_bed(total: float, ip_t, ip_v, mutes) -> np.ndarray:
    N = int(SR * total) + SR
    out = np.zeros((N, 2), np.float32)
    bpm = 116.0
    beat = 60.0 / bpm
    chords = [(87.31, 130.81), (130.81, 98.0), (87.31, 130.81), (116.54, 87.31)]
    melody = [698.5, 784.0, 880.0, 698.5, 1046.5, 880.0, 784.0, 659.3, 698.5, 880.0, 784.0, 587.3, 523.3, 587.3, 659.3, 698.5]

    def muted(t):
        return any(a <= t <= b for a, b in mutes)

    def tuba(f, d):
        m = int(SR * d)
        t = np.arange(m) / SR
        ph = 2 * np.pi * f * t
        x = (np.sin(ph) + 0.35 * signal.sawtooth(ph)) * np.minimum(1, t / 0.015) * np.exp(-t * 3.5)
        return lp(x.astype(np.float32), 600)

    def snare(seed, accent=1.0):
        m = int(SR * 0.16)
        t = np.arange(m) / SR
        x = bp(nz(m, seed), 1500, 8000) * np.exp(-t * 28) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.4
        return x * accent

    def glock(f, d=0.5):
        m = int(SR * d)
        t = np.arange(m) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 8)) * np.exp(-t * 4.5)
        return x.astype(np.float32)

    k = 0
    t = 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        if not muted(t) and inten > 0.03:
            bar = k // 4
            pos = k % 4
            root, fifth = chords[bar % 4]
            if pos in (0, 2):
                put(out, tuba(root if pos == 0 else fifth, beat * 0.9) * 0.55 * inten, t, 1.0, -0.1)
            if pos in (1, 3):
                put(out, snare(k, 0.55) * inten, t, 1.0, 0.15)
                if pos == 3 and bar % 2 == 1:
                    for j in range(3):
                        put(out, snare(k * 7 + j, 0.25) * inten, t + beat * (0.5 + j / 6), 1.0, 0.15)
            if inten > 0.45:
                f = melody[(k // 2) % len(melody)]
                if k % 2 == 0:
                    put(out, glock(f) * 0.22 * inten, t, 1.0, 0.3)
        k += 1
        t += beat
    return out

"""Preset suara narator "HALUS" (profil terukur: ~150 kata/mnt, F0 ~155 Hz, bass tidak berat, desis 's' lembut).
Pakai: python3 scripts/audio/vo_halus.py <masuk.wav> <keluar.wav> [semiton=4.0] [tempo=1.09]
Mandiri (tidak bergantung sfx_engine). Bukan peniruan suara orang tertentu: hanya setelan nada, tempo, EQ, de-esser
pada suara narator milik kita sendiri.
"""
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np
from scipy import signal

SR = 44100


def load(path) -> np.ndarray:
    tmp = Path(tempfile.mkdtemp()) / "in.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), str(tmp)], check=True)
    with wave.open(str(tmp)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def save(path, y: np.ndarray):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())


def biquad(x: np.ndarray, kind: str, f0: float, gain_db: float, q: float = 0.9) -> np.ndarray:
    """EQ biquad RBJ: 'peak' | 'lowshelf' | 'hishelf'."""
    A = 10 ** (gain_db / 40.0); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / (2 * q); c = np.cos(w0); sq = 2 * np.sqrt(A) * al
    if kind == "peak":
        b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    elif kind == "lowshelf":
        b = [A * ((A + 1) - (A - 1) * c + sq), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - sq)]
        a = [(A + 1) + (A - 1) * c + sq, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - sq]
    elif kind == "hishelf":
        b = [A * ((A + 1) + (A - 1) * c + sq), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sq)]
        a = [(A + 1) - (A - 1) * c + sq, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sq]
    else:
        raise ValueError(kind)
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x).astype(np.float32)


def halus(y: np.ndarray, semitone: float = 4.0, tempo: float = 1.09, ls: float = -1.5, hs: float = -0.5, floor: float = 0.45) -> np.ndarray:
    """y mono float32 @44100 -> versi halus: nada+tempo (rubberband, formant terjaga) -> EQ -> de-esser -> kompresi lembut."""
    d = Path(tempfile.mkdtemp()); a, b = d / "a.wav", d / "b.wav"
    save(a, y)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(a), "-af", f"rubberband=pitch={2 ** (semitone / 12):.4f}:tempo={tempo:.4f}:formant=preserved", "-ar", str(SR), str(b)], check=True)
    x = load(b)
    x = signal.sosfilt(signal.butter(2, 90, "highpass", fs=SR, output="sos"), x).astype(np.float32)
    x = biquad(x, "lowshelf", 200.0, ls)
    x = biquad(x, "peak", 250.0, -2.0, 1.0)
    x = biquad(x, "peak", 3200.0, -0.5, 0.9)
    x = biquad(x, "hishelf", 5000.0, hs)
    sib = signal.sosfiltfilt(signal.butter(2, [4500, 9000], btype="band", fs=SR, output="sos"), x).astype(np.float32)
    k = int(0.006 * SR); env = np.convolve(np.abs(sib), np.ones(k) / k, mode="same")
    g = np.clip(np.percentile(env, 70) / (env + 1e-6), floor, 1.0)
    k2 = int(0.004 * SR); g = np.convolve(g, np.ones(k2) / k2, mode="same").astype(np.float32)
    x = x - sib * (1 - g)
    x = np.tanh(x * 1.15) / np.tanh(1.15)
    rms = np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2) + 1e-9)
    return np.clip(x * (10 ** (-14 / 20) / rms), -1, 1).astype(np.float32)


if __name__ == "__main__":
    st = float(sys.argv[3]) if len(sys.argv) > 3 else 4.0
    tp = float(sys.argv[4]) if len(sys.argv) > 4 else 1.09
    out = halus(load(sys.argv[1]), st, tp)
    save(sys.argv[2], out)
    print("OK", sys.argv[2], f"{len(out) / SR:.1f}s")

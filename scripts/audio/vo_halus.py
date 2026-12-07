"""Preset suara narator "HALUS" (profil terukur dari narator referensi: ~150 kata/mnt, F0 ~155 Hz, bass lebih sedikit, desis 's' sangat lembut).
Pakai: python3 scripts/audio/vo_halus.py <masuk.wav> <keluar.wav> [semiton=2.0] [tempo=1.09]
Bukan peniruan suara orang tertentu: hanya penyetelan karakter (nada, tempo, EQ, de-esser) pada suara narator milik kita sendiri.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import signal

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sfx_engine as E

SR = E.SR


def halus(y: np.ndarray, semitone: float = 4.0, tempo: float = 1.09, ls: float = -1.5, hs: float = -0.5, floor: float = 0.45) -> np.ndarray:
    """y mono float32 @44100 -> versi halus. Pitch+tempo lewat rubberband (formant terjaga), lalu EQ/de-ess/kompres."""
    import tempfile
    import wave
    tmp = Path(tempfile.mkdtemp())
    a, b = tmp / "a.wav", tmp / "b.wav"
    with wave.open(str(a), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    pitch = 2 ** (semitone / 12)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(a), "-af", f"rubberband=pitch={pitch:.4f}:tempo={tempo:.4f}:formant=preserved", str(b)], check=True)
    x = E.load_wav(b).astype(np.float32)
    x = E.hp(x, 90.0)
    x = E._biquad(x, "lowshelf", 200.0, ls)         # kurangi bobot/boom (referensi: bass 26% vs 48%)
    x = E._biquad(x, "peak", 250.0, -2.0, 1.0)
    x = E._biquad(x, "peak", 3200.0, -0.5, 0.9)       # tanpa "presence" yang menajamkan
    x = E._biquad(x, "hishelf", 5000.0, hs)         # atap frekuensi tinggi lembut
    # de-esser kuat: pita 4.5-9 kHz dipisah berfase nol, dikurangi dinamis saat energi sibilan naik
    sos = signal.butter(2, [4500, 9000], btype="band", fs=SR, output="sos")
    sib = signal.sosfiltfilt(sos, x).astype(np.float32)
    env = np.convolve(np.abs(sib), np.ones(int(0.006 * SR)) / int(0.006 * SR), mode="same")
    thr = np.percentile(env, 70)
    g = np.clip(thr / (env + 1e-6), floor, 1.0) ** 1.0
    g = np.convolve(g, np.ones(int(0.004 * SR)) / int(0.004 * SR), mode="same").astype(np.float32)
    x = x - sib * (1 - g)
    # kompresi lembut agar tenang & rata, lalu normalisasi ke -14 dBFS RMS bicara
    x = np.tanh(x * 1.15) / np.tanh(1.15)
    rms = np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2) + 1e-9)
    x = x * (10 ** (-14 / 20) / rms)
    return np.clip(x, -1, 1).astype(np.float32)


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    st = float(sys.argv[3]) if len(sys.argv) > 3 else 4.0
    tp = float(sys.argv[4]) if len(sys.argv) > 4 else 1.09
    y = E.load_wav(src)
    out = halus(y, st, tp)
    import wave
    with wave.open(dst, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
    print("OK", dst, f"{len(out)/SR:.1f}s")

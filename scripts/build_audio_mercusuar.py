"""Ambience "Mercusuar" (12 dtk): ombak, angin, camar, tanduk kabut. Hasil: public/audio/mercusuar_ambience.mp3 (stereo, -14 LUFS)."""
import subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR, DUR = 44100, 12.0
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)


def lp(x, f):
    a = np.exp(-2 * np.pi * f / SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a) * x[i] + a * s; y[i] = s
    return y


def lp_fast(x, f):  # tapis rata-rata bergulir (cepat) mendekati low-pass
    k = max(1, int(SR / f / 2)); c = np.cumsum(np.insert(x, 0, 0)); y = (c[k:] - c[:-k]) / k
    return np.pad(y, (k // 2, len(x) - len(y) - k // 2))


def white(n): return rng.standard_normal(n).astype(np.float32)


# ombak: derau berpita rendah dengan denyut ±8 dtk, makin kuat di akhir
swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 7.5 - 1.0) ** 2
ocean = lp_fast(white(N), 900) * swell * (0.6 + 0.4 * t / DUR)
ocean += 0.5 * lp_fast(white(N), 260) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 5.0))
# angin: derau pita tengah, naik turun pelan
wind = (lp_fast(white(N), 2500) - lp_fast(white(N), 500)) * (0.25 + 0.2 * np.sin(2 * np.pi * t / 6.0 + 2.0)) * (0.5 + 0.5 * t / DUR)
# camar: sapuan nada bervibrato
def gull(t0, dur=0.7, f0=1900, seed=0):
    n = int(SR * dur); tt = np.arange(n) / SR
    f = f0 + 500 * np.sin(np.pi * tt / dur) - 350 * tt / dur + 60 * np.sin(2 * np.pi * 24 * tt)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / dur) ** 0.7
    y += 0.4 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.sin(np.pi * tt / dur)
    out = np.zeros(N, np.float32); a = int(SR * t0); out[a:a + n] = (y * 0.22).astype(np.float32)[: N - a]
    return out
birds = gull(0.9, 0.7, 1900) + gull(1.25, 0.5, 2100) + gull(3.8, 0.8, 1800) + gull(7.2, 0.6, 2000)
# tanduk kabut: 98 Hz + harmonik, serang lambat, tahan, lepas
horn = np.zeros(N, np.float32); h0, hd = 8.2, 2.6
m = (t >= h0) & (t < h0 + hd); tt = t[m] - h0
env = np.minimum(1, tt / 0.35) * np.exp(-np.maximum(0, tt - 1.3) * 1.6)
horn[m] = ((np.sin(2 * np.pi * 98 * tt) + 0.55 * np.sin(2 * np.pi * 196 * tt) + 0.3 * np.sin(2 * np.pi * 294 * tt) + 0.15 * np.sin(2 * np.pi * 392 * tt)) * env * 0.35).astype(np.float32)
# dengung lampu putar: lembut, muncul setelah lampu menyala (~1,5 dtk)
hum = 0.05 * np.sin(2 * np.pi * 60 * t) * np.clip((t - 1.5) / 2.0, 0, 1)

L = ocean * 0.55 + wind * 0.6 + birds * 0.9 + horn * 0.9 + hum
R = ocean * 0.55 + np.roll(wind, 900) * 0.6 + np.roll(birds, 700) * 0.9 + horn * 0.9 + hum
mix = np.stack([L, R], 1)
mix *= np.minimum(1, t / 0.6)[:, None] * np.clip((DUR - t) / 0.9, 0, 1)[:, None]
mix = np.tanh(mix / (np.max(np.abs(mix)) + 1e-6) * 1.4) * 0.9
wav = ROOT / "public" / "audio" / "mercusuar_ambience.wav"
wav.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(wav), "wb") as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
out = wav.with_suffix(".mp3")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", "44100", "-b:a", "192k", str(out)], check=True)
wav.unlink(missing_ok=True)
print("selesai", out)

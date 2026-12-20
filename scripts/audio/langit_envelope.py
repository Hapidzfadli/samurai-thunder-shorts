"""Amplop suara narasi Langit Nusantara per frame (24 fps) untuk lip-sync tokoh.
Meniru penempatan klip vo*.mp3 di scripts/audio/langit.py (trim + atempo yang sama).
Jalankan dari root repo: python scripts/audio/langit_envelope.py"""
import json
import subprocess as sp
from pathlib import Path

import numpy as np

import importlib.util

spec = importlib.util.spec_from_file_location("langit", "scripts/audio/langit.py")
src = Path("scripts/audio/langit.py").read_text(encoding="utf-8")
# ambil daftar `lines` saja tanpa menjalankan sintesis/mix
ns: dict = {}
exec(src[src.index("lines=[") : src.index("async def get")], ns)
lines = ns["lines"]

R, FPS = 24000, 24
out = Path("out/langit")
track = np.zeros(90 * R, np.float32)


def read(p, af="anull"):
    return np.frombuffer(sp.check_output(["ffmpeg", "-loglevel", "error", "-i", str(p), "-af", af, "-f", "f32le", "-ac", "1", "-ar", str(R), "-"]), np.float32)


for i, (a, b, s) in enumerate(lines):
    p = out / f"vo{i}.mp3"
    raw = read(p)
    idx = np.where(abs(raw) > 0.008)[0]
    start = max(0, idx[0] / R - 0.04)
    end = idx[-1] / R + 0.08
    rate = max(0.89, (end - start) / (b - a))
    x = read(p, f"atrim=start={start}:end={end},asetpts=PTS-STARTPTS,atempo={rate}")[: round((b - a) * R)]
    k = round(a * R)
    n = min(len(x), len(track) - k)
    track[k : k + n] += x[:n] / max(1e-4, abs(x).max())

hop = R // FPS
rms = np.sqrt(np.convolve(track**2, np.ones(hop) / hop, "same"))[::hop][: 90 * FPS]
env = np.clip(rms / np.percentile(rms[rms > 0.01], 90), 0, 1)
env = np.round(env, 2).tolist()
Path("src/videos/langit-3d/envelope.json").write_text(json.dumps(env))
print(len(env), "frame, rata-rata", round(float(np.mean(env)), 3))

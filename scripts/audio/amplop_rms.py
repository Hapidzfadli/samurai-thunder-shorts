#!/usr/bin/env python3
"""Amplop kenyaringan suara (RMS) per frame untuk lip-sync viseme.

Pakai:
  python3 scripts/audio/amplop_rms.py voice.wav src/videos/<slug>/data/amplop.json [--fps 30] [--mulai 0.0]

Keluaran JSON {"fps": 30, "v": [0..1, ...]} — v[i] = kenyaringan frame i (detik i/fps
sejak `--mulai` di berkas suara), dinormalkan ke persentil-95 lalu dihaluskan
(naik cepat 1 frame, turun ±70 ms) supaya mulut tidak bergetar. Di kode:
  visemeAt(t, words, AMPLOP) -> { open, round }  (src/characters/faceLife.ts)
Hanya butuh ffmpeg + Python standar (tanpa numpy).
"""
import argparse, array, json, math, subprocess

ap = argparse.ArgumentParser()
ap.add_argument("masuk"); ap.add_argument("keluar")
ap.add_argument("--fps", type=float, default=30); ap.add_argument("--mulai", type=float, default=0.0)
a = ap.parse_args()

SR = 16000
raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(a.mulai), "-i", a.masuk, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                     check=True, stdout=subprocess.PIPE).stdout
x = array.array("h"); x.frombytes(raw[: len(raw) // 2 * 2])
hop = SR / a.fps
n = int(len(x) / hop)
rms = []
for i in range(n):
    s0, s1 = int(i * hop), int((i + 1) * hop)
    seg = x[s0:s1]
    rms.append(math.sqrt(sum(v * v for v in seg) / max(1, len(seg))) / 32768)
db = [20 * math.log10(max(r, 1e-5)) for r in rms]
# gerbang derau: di bawah -45 dBFS = diam
aktif = sorted(d for d in db if d > -45)
ref = aktif[int(len(aktif) * 0.95)] if aktif else -20
lo = ref - 30
v = [max(0.0, min(1.0, (d - lo) / (ref - lo))) if d > -45 else 0.0 for d in db]
# naik cepat, turun lambat
turun = math.exp(-1 / (0.07 * a.fps))
out, cur = [], 0.0
for t in v:
    cur = t if t > cur else cur * turun + t * (1 - turun)
    out.append(round(cur, 3))
json.dump({"fps": a.fps, "v": out}, open(a.keluar, "w"), separators=(",", ":"))
print(f"amplop: {len(out)} frame, ref {ref:.1f} dBFS -> {a.keluar}")

"""Audio klip uji gaya acuan (10 dtk, tanpa narasi): musik terus + SFX padat ±1/dtk tepat di frame aksi.

  python3 scripts/audio/build_uji_acuan.py   ->  public/audio/uji_acuan.wav (-14 LUFS)
Frame aksi mengikuti src/videos/uji-acuan/index.tsx (30 fps).
"""
import os
import subprocess
import sys

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402
from sfx_kit import kit  # noqa: E402

FPS = 30
TOTAL = 10.0
IMPACT, REAR_DROP = 28 / FPS, 37 / FPS
out = np.zeros((int(E.SR * TOTAL) + E.SR, 2), np.float32)

# musik terus berjalan (tanpa VO -> tidak ada ducking), sedikit naik di punchline
mus = E.music_bed(TOTAL, [0, 8.5, TOTAL], [0.7, 0.75, 0.95], [])
out[: len(mus)] += mus[: len(out)] * 0.42

# suasana & mesin
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.18, fade=0.6)
E.bed(out, kit("mesin", dur=3.0), 0, 1.4, 0.55, fade=0.3, pan=-0.1)
E.put(out, kit("logam_berderit"), 0.25, 0.45, 0.2)
# hantaman lumpur: sub + tubuh + percikan, tepat di frame IMPACT
E.put(out, kit("sub_drop"), IMPACT - 0.03, 0.8)
E.put(out, kit("gedebuk"), IMPACT, 0.95)
E.put(out, kit("cipratan_besar"), IMPACT, 1.0, 0.15)
E.put(out, kit("cipratan_kecil"), REAR_DROP, 0.7, -0.2)
E.put(out, kit("baut_lepas"), REAR_DROP + 0.15, 0.35, 0.3)
# gerak kamera cepat = whoosh
for t, pan in ((0.0, -0.4), (1.75, 0.3), (4.1, -0.3), (5.6, 0.35), (6.85, -0.2), (8.2, 0.2)):
    E.put(out, kit("swoosh"), t, 0.5, pan)
# komandan: sruput teh & gumam
E.put(out, kit("pop"), 2.0, 0.35, -0.1)
E.put(out, kit("denting"), 3.1, 0.3, -0.1)
# langkah pasukan (fase jalan 9,2 rad/dtk -> langkah tiap 0,34 dtk), mulai saat masuk frame
for i in range(4):
    t0 = (150 + i * 24) / FPS
    k = 0
    t = t0
    while t < TOTAL - 0.1:
        if t > 6.4:
            E.put(out, kit("langkah"), t, 0.32 - i * 0.04, 0.35 if k % 2 else 0.15)
        t += 3.14159 / 9.2
        k += 1
# punchline KESET
E.put(out, kit("pop"), 262 / FPS, 0.6)
E.put(out, kit("boing"), 262 / FPS + 0.05, 0.4, 0.1)

out = out[: int(E.SR * TOTAL)]
tmp = "out/uji_acuan_mentah.wav"
os.makedirs("out", exist_ok=True)
wavfile.write(tmp, E.SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = "public/audio/uji_acuan.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", dst], check=True)
print("OK", dst)

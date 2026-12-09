"""Audio klip "Pawang Hujan Motor": narasi ElevenLabs + musik terus + SFX padat -> public/audio/pawang_hujan_master.mp3 (-14 LUFS).

  python3 scripts/audio/build_pawang_hujan.py
Masukan : public/audio/pawang_hujan_motor_elevenlabs.mp3, src/videos/pawang-hujan/data/timing.json
"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402
from sfx_kit import kit  # noqa: E402

FPS = 30
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
T = json.load(open(os.path.join(ROOT, "src/videos/pawang-hujan/data/timing.json")))
LS = [s / FPS for s in T["lineStarts"]]
TOTAL = T["total"] / FPS
vo_clip = E.load_mp3(os.path.join(ROOT, "public/audio/pawang_hujan_motor_elevenlabs.mp3"))

out = np.zeros((int(E.SR * TOTAL) + E.SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(vo_clip)] = vo_clip[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo

# musik terus, ducking ringan saat narasi
mus = E.music_bed(TOTAL, [0, TOTAL * 0.85, TOTAL], [0.7, 0.75, 0.95], [])[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * E.SR)) / int(0.25 * E.SR), "same")
duck = 1.0 - 0.4 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.3 * duck[: len(mus), None])

# suasana: angin pagi; hujan menyala sesuai babak (selaras tabel RAIN di index.tsx)
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.10, fade=0.6)
E.bed(out, kit("jangkrik", dur=TOTAL), 0, LS[3], 0.06, fade=0.6)
for a, b, g in ((LS[3] + 1.0, LS[13], 0.34), (LS[20] + 1.6, LS[24] - 0.5, 0.30)):
    E.bed(out, kit("hujan", dur=b - a), a, b, g, fade=1.0)
E.bed(out, kit("keramaian", dur=6), LS[8], LS[10] + 3, 0.12, fade=0.6)

# SFX per kalimat (kamera terbang = swoosh) + gag
for i, t in enumerate(LS):
    E.put(out, kit("swoosh"), t - 0.05, 0.36, -0.4 if i % 2 else 0.4)
E.put(out, kit("pop"), LS[0] + 0.5, 0.3)
E.put(out, kit("tuang_air"), LS[1] + 0.4, 0.4)
E.put(out, kit("mesin"), LS[1] + 1.0, 0.25)
E.put(out, kit("boing"), LS[2] + 0.2, 0.35)
E.put(out, kit("petir_retak"), LS[3] + 0.7, 0.55)
E.put(out, kit("petir_gemuruh"), LS[3] + 0.8, 0.4)
E.put(out, kit("denting"), LS[4] + 1.1, 0.3)
E.put(out, kit("sub_drop"), LS[5], 0.5)
E.put(out, kit("cipratan_kecil"), LS[6] + 0.3, 0.35)
E.put(out, kit("tik"), LS[7] + 0.9, 0.3)
E.put(out, kit("pop"), LS[8] + 0.6, 0.4)
E.put(out, kit("denting"), LS[10] + 0.5, 0.4)
E.put(out, kit("gong"), LS[11] + 0.5, 0.45)
E.put(out, kit("cipratan_besar"), LS[12] + 0.5, 0.6)
E.put(out, kit("decit"), LS[12] + 1.5, 0.3)
E.put(out, kit("pasir_tuang"), LS[13] + 0.3, 0.55)
E.put(out, kit("denting"), LS[14] + 0.8, 0.45)
E.put(out, kit("boing"), LS[15] + 0.6, 0.4)
E.put(out, kit("kertas"), LS[16] + 1.0, 0.4)
E.put(out, kit("pintu"), LS[17] + 0.3, 0.4)
E.put(out, kit("bip"), LS[18] + 1.5, 0.3)
E.put(out, kit("hud"), LS[19] + 0.8, 0.35)
E.put(out, kit("gong"), LS[20] + 0.6, 0.5)
E.put(out, kit("desis"), LS[22] + 0.3, 0.35)
E.put(out, kit("pop"), LS[22] + 1.0, 0.45)
E.put(out, kit("denting"), LS[23] + 1.6, 0.4)
E.put(out, kit("boing"), LS[24] + 0.9, 0.35)

out = out[: int(E.SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/pawang_hujan_mentah.wav")
wavfile.write(tmp, E.SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/pawang_hujan_master.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", "-b:a", "192k", dst], check=True)
print("OK", dst)

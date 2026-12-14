"""Audio klip "Lubang Biopori": narasi ElevenLabs + musik terus + SFX padat -> public/audio/biopori_master.mp3 (-14 LUFS).

  python3 scripts/audio/build_biopori.py
Masukan : public/audio/biopori_elevenlabs.mp3 (jeda dirapatkan + atempo 1,03), src/videos/biopori/data/timing.json,
          src/videos/biopori/data/aksi_events.json (`bash scripts/naskah/aksi_events.sh src/videos/biopori/data`)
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
SR = E.SR
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
D = os.path.join(ROOT, "src/videos/biopori/data")
T = json.load(open(os.path.join(D, "timing.json")))
LS = [s / FPS for s in T["lineStarts"]]
TOTAL = T["total"] / FPS
WORDS = T["words"]


def wsec(i: int, k: int) -> float:
    a = T["lineStarts"][i]
    W = [w for w in WORDS if w["from"] >= a]
    return W[min(k, len(W) - 1)]["from"] / FPS


vo_clip = E.load_mp3(os.path.join(ROOT, "public/audio/biopori_elevenlabs.mp3"))
out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(vo_clip)] = vo_clip[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo

# musik terus (ceria, panduan), naik di hasil & payoff; ducking ringan saat narasi
mus = E.music_bed(TOTAL, [0, LS[4], LS[11], LS[16], LS[21], LS[26], TOTAL], [0.6, 0.55, 0.7, 0.5, 0.85, 0.95, 0.8], [])[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.4 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.3 * duck[: len(mus), None])

# suasana: hujan (selaras tabel RAIN di index.tsx), angin
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.07, fade=0.6)
E.bed(out, kit("hujan", dur=LS[5] + 1), 0, LS[4] + 1.0, 0.22, fade=1.0)
E.bed(out, kit("hujan", dur=LS[22] - LS[21] + 2), LS[21] - 0.5, LS[22] + 0.4, 0.2, fade=0.8)
E.bed(out, kit("keramaian", dur=4), LS[14], LS[16], 0.08, fade=0.5)

# swoosh tiap pergantian shot
for i, t in enumerate(LS):
    if i not in (0, 5, 13, 18, 19, 20):
        E.put(out, kit("swoosh"), t - 0.05, 0.3, -0.4 if i % 2 else 0.4)
E.put(out, kit("petir_gemuruh"), 0.3, 0.25)
E.put(out, kit("tuang_air"), wsec(0, 8), 0.4)  # air tersedot ke lubang "Bolongin"
E.put(out, kit("cipratan_kecil"), LS[1] + 0.4, 0.3)
E.put(out, kit("cipratan_besar"), wsec(3, 4), 0.5)  # "Airnya balik lagi"
E.put(out, kit("boing"), wsec(3, 6), 0.3)
E.put(out, kit("sub_drop"), LS[4] + 0.6, 0.3)
E.put(out, kit("ketuk_kayu"), wsec(4, 5), 0.45)  # padat kayak lantai: tok
E.put(out, kit("ketuk_kayu"), wsec(4, 5) + 0.18, 0.4)
E.put(out, kit("pop"), wsec(6, 4), 0.35)  # label Ø 10 cm
E.put(out, kit("hud"), wsec(7, 5), 0.3)  # penggaris 1 m
E.put(out, kit("bip"), wsec(8, 5), 0.35)  # berhenti
E.put(out, kit("pop"), wsec(9, 3), 0.3)
for k in range(1, 5):
    E.put(out, kit("pop"), (938 + (k - 1) * 20 + 4) / FPS, 0.28)
E.put(out, kit("dengung", dur=2.0), LS[11], 0.18)
E.put(out, kit("rustle", dur=0.5), wsec(13, 0), 0.25)
E.put(out, kit("rustle", dur=0.5), wsec(13, 2), 0.25)
E.put(out, kit("rustle", dur=0.5), wsec(13, 4), 0.25)
E.put(out, kit("langkah"), LS[14] + 0.1, 0.3)
E.put(out, kit("gong"), LS[16] + 0.3, 0.35)
E.put(out, kit("tik"), wsec(17, 3), 0.3)
E.put(out, kit("tik"), wsec(17, 5), 0.3)
E.put(out, kit("pasir_tuang", dur=1.2), LS[18] + 0.3, 0.2)
E.put(out, kit("denting"), wsec(19, 4), 0.4)
E.put(out, kit("tuang_air"), LS[20] + 1.2, 0.35)
E.put(out, kit("tuang_air"), LS[21] + 0.8, 0.35)
E.put(out, kit("denting"), wsec(21, 6), 0.35)
E.put(out, kit("kertas"), LS[22] + 0.2, 0.35)
E.put(out, kit("pop"), LS[25] + 0.4, 0.3)
E.put(out, kit("pop"), wsec(26, 5), 0.3)
E.put(out, kit("denting"), LS[27] + 0.2, 0.35)
E.put(out, kit("gong"), LS[28] + 1.4, 0.25)

# SFX aksi tokoh: frame kontak dari data/aksi_events.json (sumber yang sama dengan adegan)
AKSI_SFX = {
    "bor": [("pasir_tuang", 0.26, {"dur": 0.3}), ("logam_berderit", 0.12, {})],
    "sapu": [("rustle", 0.25, {"dur": 0.5}), ("cipratan_kecil", 0.25, {})],
    "isi": [("rustle", 0.25, {"dur": 0.4}), ("gedebuk", 0.12, {})],
    "cabut": [("pasir_tuang", 0.35, {"dur": 0.6}), ("pop", 0.3, {})],
}
for ev in json.load(open(os.path.join(D, "aksi_events.json"))):
    for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
        E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/biopori_mentah.wav")
wavfile.write(tmp, SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/biopori_master.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", "-b:a", "192k", dst], check=True)
print("OK", dst)

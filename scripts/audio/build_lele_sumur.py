"""Audio klip "Lele Penjaga Sumur": narasi ElevenLabs + musik misteri terus + SFX padat -> public/audio/lele_sumur_master.mp3 (-14 LUFS).

  python3 scripts/audio/build_lele_sumur.py
Masukan : public/audio/lele_sumur_elevenlabs.mp3 (sudah dirapatkan jedanya + atempo 1,07), src/videos/lele-sumur/data/timing.json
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
T = json.load(open(os.path.join(ROOT, "src/videos/lele-sumur/data/timing.json")))
LS = [s / FPS for s in T["lineStarts"]]
TOTAL = T["total"] / FPS
WORDS = T["words"]


def wsec(i: int, k: int) -> float:
    a = T["lineStarts"][i]
    W = [w for w in WORDS if w["from"] >= a]
    return W[min(k, len(W) - 1)]["from"] / FPS


vo_clip = E.load_mp3(os.path.join(ROOT, "public/audio/lele_sumur_elevenlabs.mp3"))
out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(vo_clip)] = vo_clip[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo


# ---------------------------------------------------------------- musik misteri: pad minor + denyut bas + bel pelog, intensitas per babak
def musik(total: float, ip_t, ip_v) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    bpm = 78.0
    beat = 60.0 / bpm
    prog = [(110.0, 130.81, 164.81), (87.31, 110.0, 130.81), (73.42, 87.31, 110.0), (82.41, 103.83, 123.47)]  # Am F Dm E
    bell = [440.0, 466.16, 523.25, 659.26, 698.46, 880.0, 932.33, 1046.5]  # nuansa pelog

    def pad(fs, d):
        n = int(SR * d)
        t = np.arange(n) / SR
        x = sum(np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.2 * t)) + 0.3 * np.sin(2 * np.pi * f * 2.003 * t) for f in fs)
        env = np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.2)
        return E.lp((x * env / len(fs)).astype(np.float32), 1400)

    def pulse(f):
        n = int(SR * 0.5)
        t = np.arange(n) / SR
        return (np.sin(2 * np.pi * f * t) * np.exp(-t * 7) * np.minimum(1, t / 0.008)).astype(np.float32)

    def gong_bell(f):
        n = int(SR * 2.2)
        t = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.41 * t) * np.exp(-t * 3) + 0.2 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 6)) * np.exp(-t * 1.6)
        return x.astype(np.float32)

    bar_len = beat * 4
    k = 0
    t = 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        E.put(m, pad(prog[k % 4], bar_len + 1.2) * 0.32 * (0.5 + 0.5 * inten), t, 1.0, 0.0)
        for b in range(4):
            tb = t + b * beat
            if inten > 0.25:
                E.put(m, pulse(prog[k % 4][0] / 2) * 0.5 * inten, tb, 1.0, -0.1)
            if inten > 0.5 and b in (1, 3):
                E.put(m, gong_bell(bell[(k * 3 + b * 5) % len(bell)]) * 0.10 * inten, tb + beat * 0.5, 1.0, 0.35 if b == 1 else -0.35)
        k += 1
        t += bar_len
    return m


# intensitas: tenang (hook/ritual) → naik (bahaya) → netral (sains) → hangat pelan (twist)
IP_T = [0, LS[5], LS[10], LS[14], LS[16], LS[20], LS[21], LS[27], LS[30], TOTAL]
IP_V = [0.55, 0.45, 0.5, 0.75, 0.9, 1.0, 0.4, 0.55, 0.3, 0.25]
mus = musik(TOTAL, IP_T, IP_V)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.4 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.34 * duck[: len(mus), None])

# ---------------------------------------------------------------- suasana: angin pagi, jangkrik malam
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.08, fade=0.6)
E.bed(out, kit("jangkrik", dur=LS[19] - LS[16] + 1), LS[16] - 0.5, LS[19] + 0.3, 0.16, fade=0.8)
E.bed(out, kit("jangkrik", dur=LS[33] - LS[32] + 2), LS[32] - 0.2, LS[33] + 1.5, 0.12, fade=0.6)
E.bed(out, kit("dengung", dur=LS[21] - LS[18]), LS[18], LS[21], 0.10, fade=1.0)

# ---------------------------------------------------------------- SFX per kalimat (kamera terbang = swoosh) + aksi
for i, t in enumerate(LS):
    if i not in (6, 19, 29, 30, 31):
        E.put(out, kit("swoosh"), t - 0.05, 0.3, -0.4 if i % 2 else 0.4)
for t in (8 / FPS, 30 / FPS, 52 / FPS):
    E.put(out, kit("cipratan_kecil"), t, 0.4)
E.put(out, kit("tik"), LS[1] + 0.6, 0.3)
E.put(out, kit("tik"), LS[1] + 1.7, 0.3)
E.put(out, kit("ketuk_kayu"), LS[2] + 0.35, 0.55)
E.put(out, kit("gedebuk"), LS[2] + 0.55, 0.45)
E.put(out, kit("langkah"), LS[3] + 0.4, 0.3)
E.put(out, kit("roda_putar"), LS[3] + 0.6, 0.15)
E.put(out, kit("pop"), LS[4] + 0.3, 0.3)
for k in (0, 3, 4):
    E.put(out, kit("cipratan_kecil"), wsec(6, k), 0.5)
    E.put(out, kit("denting"), wsec(6, k) + 0.05, 0.18)
E.put(out, kit("tuang_air"), LS[7] + 1.9, 0.3)
E.put(out, kit("tik"), LS[8] + 1.2, 0.25)
E.put(out, kit("sub_drop"), LS[9] + 0.2, 0.35)
E.put(out, kit("melesat"), LS[10], 0.35)
E.put(out, kit("api_berderak", dur=3.0), wsec(12, 4) - 0.2, 0.35)
E.put(out, kit("desis"), wsec(12, 4), 0.3)
E.put(out, kit("tuang_air"), LS[13] + 0.5, 0.3)
for j in range(3):
    E.put(out, kit("pintu"), LS[14] + 0.6 + j * 0.9, 0.3)
E.put(out, kit("telan"), LS[15] + 1.4, 0.35)
E.put(out, kit("burung_hantu"), LS[16] + 0.4, 0.25)
E.put(out, kit("langkah"), LS[16] + 0.9, 0.3)
E.put(out, kit("cipratan_kecil"), LS[17] + 0.8, 0.3)
E.put(out, kit("cipratan_kecil"), wsec(19, 2), 0.2)
E.put(out, kit("sub_drop"), wsec(19, 5), 0.45)
E.put(out, kit("gong"), LS[21], 0.4)
E.put(out, kit("hud"), LS[21] + 0.6, 0.3)
E.put(out, kit("pop"), LS[22] + 1.2, 0.3)
E.put(out, kit("pop"), LS[22] + 1.6, 0.3)
E.put(out, kit("telan"), LS[23] + 1.6, 0.35)
E.put(out, kit("dengung", dur=2.0), LS[24], 0.2)
E.put(out, kit("desis"), LS[25] + 0.4, 0.25)
E.put(out, kit("bip"), LS[26] + 1.6, 0.3)
E.put(out, kit("denting"), LS[26] + 2.4, 0.4)
E.put(out, kit("tuang_air"), LS[27] + 1.8, 0.4)
for k in range(3):
    E.put(out, kit("cipratan_kecil"), wsec(29, k), 0.5)
    E.put(out, kit("denting"), wsec(29, k) + 0.05, 0.22)
E.put(out, kit("telan"), LS[31] + 2.0, 0.35)
E.put(out, kit("burung_hantu"), LS[32] + 0.2, 0.2)

# ---------------------------------------------------------------- SFX aksi tokoh: frame kontak dari data/aksi_events.json
# (dihasilkan `bash scripts/naskah/aksi_events.sh src/videos/lele-sumur/data` dari daftar aksi yang sama dengan adegan)
AKSI_SFX = {
    "tusuk": [("pasir_tuang", 0.32, {"dur": 0.35}), ("gedebuk", 0.18, {})],
    "buang": [("pasir_tuang", 0.3, {"dur": 0.6})],
    "cangkul": [("pukul", 0.35, {})],
    "tarik": [("ayunan_berderit", 0.22, {})],
    "tabur": [("rustle", 0.28, {"dur": 0.6})],
    "sapu": [("rustle", 0.22, {"dur": 0.5})],
    "sreng": [("desis", 0.16, {})],
    "seret": [("pasir_tuang", 0.25, {"dur": 0.5})],
    "lempar": [("swoosh", 0.3, {})],
}
for ev in json.load(open(os.path.join(ROOT, "src/videos/lele-sumur/data/aksi_events.json"))):
    for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
        E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)
    if ev["jenis"] == "lempar":  # lele mendarat di sumur 18 frame setelah lepas
        E.put(out, kit("cipratan_besar"), (ev["frame"] + 18) / FPS, 0.5)
E.put(out, kit("denting"), wsec(33, 0) + 0.3, 0.35)
E.put(out, kit("gong"), LS[33] + 2.2, 0.3)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/lele_sumur_mentah.wav")
wavfile.write(tmp, SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/lele_sumur_master.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", "-b:a", "192k", dst], check=True)
print("OK", dst)

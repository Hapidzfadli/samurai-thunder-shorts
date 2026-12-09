"""Audio + linimasa "Kambing Pak RT Kabur" (fiksi komedi): narasi VoxCPM2 (dodi) + musik terus + SFX padat ±1/dtk.

  python3 scripts/audio/build_kambing_kabur.py
Masukan : src/videos/kambing-kabur/data/voice.json + out/voice/kambing-kabur/<scene>_0.wav (voice_vox.py, Colab GPU)
Keluaran: src/videos/kambing-kabur/data/timing.json (jangkar desain->video, kata per frame, total frame)
          public/audio/kambing_kabur.wav (-14 LUFS)

Linimasa adegan didesain dalam "frame desain" (0..300). Tiap kalimat narasi menjadi jangkar: awal kalimat
dan kata "keset" dipetakan ke frame desain tetap, lalu adegan direntangkan linear di antara jangkar, sehingga
narasi dan adegan cocok per kata (Standar Inti no. 7) apa pun panjang suaranya.
"""
import json
import os
import subprocess
import sys
import wave

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402
from sfx_kit import kit  # noqa: E402

FPS = 30
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VJ = os.path.join(ROOT, "src/videos/kambing-kabur/data/voice.json")
DESIGN_LINE_START = [6, 156, 322, 434, 546, 676, 834, 944, 1060, 1176]  # frame desain awal tiap kalimat (index.tsx L)
DESIGN_KESET, DESIGN_END = 1257, 1326  # kata punchline "duluan" (kalimat terakhir)

voice = json.load(open(VJ))
lines = [ln for sc in voice["scenes"] for ln in sc["lines"]]
assert len(lines) == 10, len(lines)

# --- penempatan kalimat: tidak lebih awal dari desain, tidak menumpuk (jeda min 4 frame)
starts, clips = [], []
prev_end = -99
for ln, d in zip(lines, DESIGN_LINE_START):
    with wave.open(os.path.join(ROOT, ln["file"])) as wf:
        sr = wf.getframerate()
        y = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32767
    if sr != E.SR:
        y = np.interp(np.linspace(0, len(y) - 1, int(len(y) * E.SR / sr)), np.arange(len(y)), y).astype(np.float32)
    s = max(d, prev_end + 4)
    starts.append(s)
    clips.append(y)
    prev_end = s + int(round(len(y) / E.SR * FPS))

def selaras(ln):
    """Ejaan selalu dari naskah, timing dari Whisper: peta per huruf (huruf ke-i naskah ~ huruf ke-i hasil dengar),
    jadi beda pemecahan kata ("mengutak atik", "dianggap") atau ejaan ("remote") tidak mengubah subtitle."""
    import re
    norm = lambda t: re.sub(r"[^a-z0-9]", "", t.lower())
    times = []  # waktu per huruf hasil dengar
    for w, a, b in ln["wordsSec"]:
        n = max(1, len(norm(w)))
        times += [a + (b - a) * (i + 0.5) / n for i in range(n)]
    naskah = ln["text"].replace("...", "… ").split()
    total = sum(len(norm(w.replace("Ł", "L").replace("ó", "o").replace("ź", "z"))) or 1 for w in naskah)
    out, pos = [], 0
    for w in naskah:
        n = len(norm(w.replace("Ł", "L").replace("ó", "o").replace("ź", "z"))) or 1
        i0 = int(pos / total * len(times))
        i1 = max(i0, int((pos + n) / total * len(times)) - 1)
        out.append([w, times[min(i0, len(times) - 1)] - 0.04, times[min(i1, len(times) - 1)] + 0.04])
        pos += n
    return out


words = []
for ln, s in zip(lines, starts):
    for w, a, b in selaras(ln):
        words.append({"w": w, "from": s + int(round(a * FPS)), "to": s + int(round(b * FPS))})
keset = next((w["from"] for w in words[::-1] if w["w"].lower().strip(".,!?…").startswith("duluan")), starts[-1] + 60)
total = min(1350, max(DESIGN_END, keset + 50, prev_end + 30))
anchors = [[0, 0]] + [[d, s] for d, s in zip(DESIGN_LINE_START[1:], starts[1:])] + [[DESIGN_KESET, keset], [DESIGN_END, total]]
# pastikan monoton
for i in range(1, len(anchors)):
    anchors[i][1] = max(anchors[i][1], anchors[i - 1][1] + 1)


def warp(design_frame: float) -> float:
    """frame desain -> detik video"""
    xs, ys = zip(*anchors)
    return float(np.interp(design_frame, xs, ys)) / FPS


json.dump({"fps": FPS, "total": total, "anchors": anchors, "lineStarts": starts, "words": words},
          open(os.path.join(ROOT, "src/videos/kambing-kabur/data/timing.json"), "w"), indent=1, ensure_ascii=False)
TOTAL = total / FPS
print(f"total {TOTAL:.2f} dtk, kalimat mulai {starts}, keset {keset}, jangkar {anchors}")

out = np.zeros((int(E.SR * TOTAL) + E.SR, 2), np.float32)
# --- narasi di tengah, sedikit lebih keras dari musik
vo = np.zeros(len(out), np.float32)
for s, y in zip(starts, clips):
    i0 = int(s / FPS * E.SR)
    vo[i0:i0 + len(y)] += y[: len(vo) - i0]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo
# --- musik terus berjalan, ducking ringan (-4,4 dB) saat narasi (gaya-sinematik.md §6)
mus = E.music_bed(TOTAL, [0, TOTAL * 0.85, TOTAL], [0.7, 0.75, 0.95], [])[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * E.SR)) / int(0.25 * E.SR), "same")
duck = 1.0 - 0.4 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.3 * duck[: len(mus), None])

# --- SFX (frame desain = frame video; jangkar ≈ identitas). Lihat index.tsx M.
import math

M = dict(splash0=20, peluit=166, tunjuk=200, lariKb=236, lompatPagar=384, tabrak=441, cucian=448, ijahKaget=521,
         masukKandang=588, ayam=592, dimasMasuk=624, keluar=639, ludah=650, nyelam=748, geser=792, mendarat=805,
         rtLari=834, pleset=880, rtNyemplung=898, kotakJatuh=915, ember=976, pulang=1013, makan=1182)


_EMBIK = []
for _k in range(1, 5):  # rekaman embik kambing asli (Wikimedia Commons "Herd of goats bleating", domain publik)
    _sr, _y = wavfile.read(os.path.join(ROOT, f"public/sfx/kambing_embik{_k}.wav"))
    _y = _y.astype(np.float32) / 32768
    if _sr != E.SR:
        _y = np.interp(np.linspace(0, len(_y) - 1, int(len(_y) * E.SR / _sr)), np.arange(len(_y)), _y).astype(np.float32)
    _EMBIK.append(_y)


def mbek(dur=0.7, f0=520.0):
    """embik kambing asli: pilih rekaman menurut f0 (variasi), potong sesuai durasi + geser nada sedikit"""
    y = _EMBIK[int(f0) % len(_EMBIK)]
    rate = 0.9 + (f0 % 100) / 500  # ±10% nada
    y = np.interp(np.arange(0, len(y) - 1, rate), np.arange(len(y)), y).astype(np.float32)
    n = min(len(y), int(E.SR * max(dur, 0.6)))
    out = y[:n].copy()
    fo = int(0.08 * E.SR)
    out[-fo:] *= np.linspace(1, 0, fo)
    return out * 0.9


def peluit(dur=0.6, f0=2900.0):
    t = np.arange(int(E.SR * dur)) / E.SR
    y = np.sin(2 * np.pi * f0 * t + 3 * np.sin(2 * np.pi * 38 * t)) * np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.08)
    return (y * 0.5).astype(np.float32)


def kotek(n=5, f0=900.0):
    """ayam berkotek panik: rentetan nada pendek naik-turun"""
    out = []
    for i in range(n):
        d = 0.09 + 0.05 * (i % 2)
        t = np.arange(int(E.SR * d)) / E.SR
        f = f0 * (1.3 if i % 3 == 2 else 1) * (1 + 0.4 * t / d)
        y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / E.SR)) * np.exp(-t * 18)
        out += [E.bp(y.astype(np.float32), 600, 3200) * 0.5, np.zeros(int(E.SR * 0.04), np.float32)]
    return np.concatenate(out)


def kunyah(dur=1.6):
    t = np.arange(int(E.SR * dur)) / E.SR
    env = (np.sin(2 * np.pi * 3.2 * t) > 0.3).astype(np.float32)
    return (E.bp(np.random.default_rng(3).standard_normal(len(t)).astype(np.float32), 800, 3500) * env * 0.25).astype(np.float32)


s = lambda d: d / FPS
E.bed(out, kit("keramaian", dur=TOTAL), 0, TOTAL, 0.07, fade=0.8)
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.07, fade=0.8)
# hook: Dimas melayang -> lumpur muncrat
E.put(out, kit("swoosh"), s(2), 0.5, -0.2)
E.put(out, kit("sub_drop"), s(M["splash0"]) - 0.03, 0.7)
E.put(out, kit("cipratan_besar"), s(M["splash0"]), 0.9)
E.put(out, kit("gedebuk"), s(M["splash0"] + 1), 0.6)
E.put(out, mbek(0.7, 560), s(60), 0.45, 0.3)
# pengumuman: peluit + tunjuk, kambing melesat lewat
E.put(out, peluit(0.55), s(M["peluit"]), 0.45, 0.3)
E.put(out, peluit(0.4, 3100), s(M["peluit"] + 20), 0.4, 0.3)
E.put(out, kit("pop"), s(M["tunjuk"]), 0.4, 0.3)
for k in range(10):
    E.put(out, kit("langkah"), s(M["lariKb"] + k * 3), 0.16, -0.4 + k * 0.08)
E.put(out, mbek(0.5, 640), s(M["lariKb"] + 6), 0.4, 0.0)
E.put(out, kit("bip"), s(290), 0.3, 0.3)  # papan LED / nasi kotak
# kejar-kejaran: langkah cepat Dimas + kambing, lompat pagar
for d in range(330, 432, 6):
    E.put(out, kit("langkah"), s(d), 0.2, -0.1 if d % 12 else 0.1)
E.put(out, kit("boing"), s(M["lompatPagar"]), 0.35, -0.2)
E.put(out, kit("swoosh"), s(M["lompatPagar"] + 2), 0.35, -0.2)
# tabrak tiang jemuran + cucian berjatuhan
E.put(out, kit("pukul"), s(M["tabrak"]), 0.9)
E.put(out, kit("logam_berderit"), s(M["tabrak"] + 2), 0.35, -0.2)
E.put(out, kit("denting"), s(M["tabrak"] + 8), 0.3, 0.3)  # bintang di kepala
for i in range(6):
    E.put(out, kit("rustle"), s(M["cucian"] + i * 4), 0.35, -0.3 + i * 0.12)
E.put(out, kit("gedebuk"), s(458), 0.5)
E.put(out, kit("pop"), s(M["ijahKaget"]), 0.45, 0.3)
# kandang ayam: kotek panik, kepak, bulu
E.put(out, kotek(7, 950), s(M["ayam"]), 0.5, -0.2)
for i, d in enumerate((594, 600, 606, 612, 618)):
    E.put(out, kit("kertas"), s(d), 0.45, -0.3 + i * 0.15)
for d in range(600, 624, 5):
    E.put(out, kit("langkah"), s(d), 0.2, 0.1)
E.put(out, kit("gedebuk"), s(M["dimasMasuk"]), 0.6)
E.put(out, kotek(6, 1100), s(M["dimasMasuk"] + 2), 0.5, 0.2)
E.put(out, kit("ketuk_kayu"), s(M["dimasMasuk"] + 6), 0.45)
E.put(out, kit("ketuk_kayu"), s(M["dimasMasuk"] + 12), 0.45)
E.put(out, kit("pop"), s(M["ludah"]), 0.4)
E.put(out, kit("rustle"), s(656), 0.35)
# terpojok -> lompat superman (lambat) -> kambing geser -> mendarat di lumpur
E.put(out, mbek(0.8, 520), s(690), 0.45, -0.2)
for d in range(706, 744, 6):
    E.put(out, kit("langkah"), s(d), 0.22, 0.1)
E.put(out, kit("swoosh"), s(M["nyelam"]), 0.55)
E.put(out, kit("melesat"), s(M["nyelam"] + 8), 0.4)
E.put(out, kit("boing"), s(M["geser"]), 0.4, -0.3)
E.put(out, kit("sub_drop"), s(M["mendarat"]) - 0.03, 0.8)
E.put(out, kit("cipratan_besar"), s(M["mendarat"]), 1.0)
E.put(out, kit("gedebuk"), s(M["mendarat"] + 1), 0.7)
# Pak RT lari -> kepleset -> nyemplung; nasi kotak terlempar
for d in range(M["rtLari"], M["pleset"], 6):
    E.put(out, kit("langkah"), s(d), 0.2, 0.3)
E.put(out, kit("boing"), s(M["pleset"]), 0.5, 0.2)
E.put(out, kit("swoosh"), s(M["pleset"] + 3), 0.4)
E.put(out, kit("cipratan_besar"), s(M["rtNyemplung"]), 0.95, 0.1)
E.put(out, kit("gedebuk"), s(M["rtNyemplung"] + 1), 0.6)
E.put(out, kit("ketuk_kayu"), s(M["kotakJatuh"]), 0.4, -0.3)
# Bu Ijah goyang ember -> kambing pulang sendiri
for d in range(944, 976, 9):
    E.put(out, kit("langkah"), s(d), 0.16, 0.2)
for d in range(M["ember"], 1050, 9):
    E.put(out, kit("denting"), s(d), 0.18, 0.2 if (d // 9) % 2 else -0.2)
E.put(out, mbek(0.6, 600), s(1005), 0.4, -0.2)
for d in range(M["pulang"], 1060, 10):
    E.put(out, kit("langkah"), s(d), 0.12, -0.2)
E.put(out, kit("hud"), s(1084), 0.3)  # papan tulisan
# payoff: kunyah + gong di "duluan"
E.bed(out, kunyah(4.0), s(M["makan"]), s(1300), 0.6, fade=0.2)
E.put(out, kit("gong"), keset / FPS, 0.45)
E.put(out, mbek(0.9, 600), s(keset + 14), 0.4, -0.3)
# whoosh di tiap potongan / gerak kamera cepat
for d in (110, 153, 318, 330, 434, 546, 676, 834, 944, 1060, 1176):
    E.put(out, kit("swoosh"), s(d), 0.36, 0.3 if d % 2 else -0.3)

out = out[: int(E.SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/kambing_kabur_mentah.wav")
wavfile.write(tmp, E.SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/kambing_kabur.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", dst], check=True)
print("OK", dst)

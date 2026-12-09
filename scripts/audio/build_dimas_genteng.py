"""Audio + linimasa "Dimas Genteng" (fiksi komedi): narasi VoxCPM2 (dodi) + musik terus + SFX padat ±1/dtk.

  python3 scripts/audio/build_dimas_genteng.py
Masukan : src/videos/dimas-genteng/data/voice.json + out/voice/dimas-genteng/<scene>_0.wav (voice_vox.py, Colab GPU)
Keluaran: src/videos/dimas-genteng/data/timing.json (jangkar desain->video, kata per frame, total frame)
          public/audio/dimas_genteng.wav (-14 LUFS)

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
VJ = os.path.join(ROOT, "src/videos/dimas-genteng/data/voice.json")
DESIGN_LINE_START = [6, 150, 260, 380, 550, 700, 860, 1050, 1212, 1350]  # frame desain awal tiap kalimat (index.tsx L)
DESIGN_KESET, DESIGN_END = 1418, 1500  # kata punchline "Genteng" (kalimat terakhir)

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
keset = next((w["from"] for w in words[::-1] if w["w"].lower().strip(".,!?…").startswith("genteng")), starts[-1] + 60)
total = min(1500, max(DESIGN_END, keset + 50, prev_end + 30))
anchors = [[0, 0]] + [[d, s] for d, s in zip(DESIGN_LINE_START[1:], starts[1:])] + [[DESIGN_KESET, keset], [DESIGN_END, total]]
# pastikan monoton
for i in range(1, len(anchors)):
    anchors[i][1] = max(anchors[i][1], anchors[i - 1][1] + 1)


def warp(design_frame: float) -> float:
    """frame desain -> detik video"""
    xs, ys = zip(*anchors)
    return float(np.interp(design_frame, xs, ys)) / FPS


json.dump({"fps": FPS, "total": total, "anchors": anchors, "lineStarts": starts, "words": words},
          open(os.path.join(ROOT, "src/videos/dimas-genteng/data/timing.json"), "w"), indent=1, ensure_ascii=False)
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

# --- SFX: diisi setelah adegan (index.tsx) — lihat bagian bawah
import math

M_LOMPAT, M_ENTER, M_GENTENG = 512, 916, 1318  # index.tsx M.lompat / M.enter / M.genteng


def mbek(dur=0.7, f0=520.0):
    """embik kambing sintetis: gigi gergaji bervibrato cepat + formant"""
    t = np.arange(int(E.SR * dur)) / E.SR
    f = f0 * (1 + 0.06 * np.sin(2 * np.pi * 9 * t)) * (1 - 0.15 * t / dur)
    ph = 2 * np.pi * np.cumsum(f) / E.SR
    y = (2 * ((ph / (2 * np.pi)) % 1) - 1) * np.minimum(1, t / 0.04) * np.minimum(1, (dur - t) / 0.15)
    return E.bp(y.astype(np.float32), 400, 2600) * 0.8


def feedback(dur=1.2, f0=2300.0):
    """dengung toa/umpan balik pengeras suara"""
    t = np.arange(int(E.SR * dur)) / E.SR
    y = np.sin(2 * np.pi * f0 * t * (1 + 0.02 * t)) * np.minimum(1, t / 0.05) * np.exp(-t * 1.2)
    return (np.tanh(y * 2) * 0.6).astype(np.float32)


# --- suasana sore kampung
E.bed(out, kit("keramaian", dur=TOTAL), 0, TOTAL, 0.07, fade=0.8)
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.07, fade=0.8)
for a, b in ((150, 299), (376, 439), (549, 613), (699, 776), (851, 930)):  # kipas PC saat kamera di kamar
    E.bed(out, kit("kipas", dur=(b - a) / FPS + 1), a / FPS, b / FPS, 0.12, fade=0.2)
# hook (frame 0): air menyembur ke Pak RT
E.bed(out, kit("hujan", dur=5), 0, 120 / FPS, 0.35, fade=0.3, pan=0.2)
E.put(out, kit("cipratan_besar"), 0.1, 0.8, 0.1)
E.put(out, kit("tuang_air"), 0.3, 0.5, 0.2)
# nama: jari "krek", pasang kacamata
for d in (170, 177, 184, 192):
    E.put(out, kit("ketuk_kayu"), d / FPS, 0.5, 0.2)
E.put(out, kit("pop"), 205 / FPS, 0.5)
E.put(out, kit("hud"), 207 / FPS, 0.3, 0.3)
E.put(out, kit("bip"), 350 / FPS, 0.3, 0.4)  # papan LED target
# percobaan 1: ketik ngebut + desis asap -> denyut kabel -> gerbang -> kambing nyebur lumpur
for i, d in enumerate(range(390, 440, 2)):
    E.put(out, kit("tik"), d / FPS, 0.35 + 0.2 * ((i * 7) % 3) / 2, 0.1 if i % 2 else -0.1)
E.bed(out, kit("desis", dur=3), 405 / FPS, 470 / FPS, 0.3, fade=0.3)
E.put(out, kit("statis_naik"), 440 / FPS, 0.45, -0.2)
E.put(out, kit("melesat"), 446 / FPS, 0.5, -0.3)
E.put(out, kit("logam_berderit"), 478 / FPS, 0.55, -0.2)
E.put(out, kit("pintu"), 480 / FPS, 0.4, -0.2)
E.put(out, mbek(0.8, 560), 470 / FPS, 0.5, -0.3)
E.put(out, mbek(0.6, 620), 500 / FPS, 0.45, -0.2)
E.put(out, kit("sub_drop"), M_LOMPAT / FPS - 0.03, 0.7)
E.put(out, kit("cipratan_besar"), M_LOMPAT / FPS, 0.9, -0.1)
E.put(out, kit("gedebuk"), (M_LOMPAT + 1) / FPS, 0.6)
E.put(out, mbek(0.9, 480), 532 / FPS, 0.4, -0.2)
# percobaan 2: wajan berdenting + gelombang sinyal -> lampu gang disko
E.put(out, kit("denting"), 556 / FPS, 0.5, 0.1)
for d in range(576, 690, 12):
    E.put(out, kit("hud"), d / FPS, 0.18, 0.2)
for i, d in enumerate(range(636, 700, 6)):
    E.put(out, kit("sengat"), d / FPS, 0.25, -0.4 + (i % 5) * 0.2)
E.put(out, kit("pop"), 642 / FPS, 0.4, -0.2)  # Bu Ijah kaget
E.put(out, kit("rustle"), 640 / FPS, 0.3, -0.3)  # jemuran berkibar
# percobaan 3: mikrofon "buka!" -> toa menggelegar + ayam beterbangan + bulu
E.put(out, feedback(0.6, 3100), 764 / FPS, 0.25, 0.0)
E.put(out, kit("swoosh"), 776 / FPS, 0.4, 0.2)
E.put(out, kit("sub_drop"), 800 / FPS - 0.03, 0.7)
E.put(out, feedback(1.4, 2300), 800 / FPS, 0.45, 0.3)
for i, d in enumerate((802, 808, 813, 820, 826)):
    E.put(out, kit("kertas"), d / FPS, 0.45, -0.3 + i * 0.15)  # kepak sayap
E.put(out, kit("boing"), 806 / FPS, 0.3, 0.2)
# percobaan 4: gebrak Enter -> getaran kabel -> pompa meraung -> air menyembur ke Pak RT
E.put(out, kit("pukul"), M_ENTER / FPS, 0.9)
E.put(out, kit("gedebuk"), (M_ENTER + 1) / FPS, 0.8)
E.put(out, kit("denting"), (M_ENTER + 4) / FPS, 0.35, 0.3)  # kaleng melompat
E.put(out, kit("statis_naik"), 930 / FPS, 0.45, 0.2)
E.put(out, kit("melesat"), 936 / FPS, 0.5, 0.3)
E.bed(out, kit("mesin", dur=4), 966 / FPS, 1045 / FPS, 0.4, fade=0.3, pan=0.2)
E.put(out, kit("logam_berderit"), 968 / FPS, 0.5, 0.2)
E.put(out, kit("cipratan_besar"), 976 / FPS, 0.9, 0.1)
E.bed(out, kit("hujan", dur=4), 978 / FPS, 1045 / FPS, 0.4, fade=0.3, pan=0.1)
# menyerah: langkah lesu (selaras ayunan kaki walk = f*0.19)
for k in range(200):
    d = (math.pi / 2 + k * math.pi) / 0.19
    if 1054 <= d < 1200:
        E.put(out, kit("langkah"), d / FPS, 0.14, -0.1 if k % 2 else 0.1)
E.put(out, kit("pop"), 1152 / FPS, 0.45)  # kertas sandi
E.put(out, kit("hud"), 1158 / FPS, 0.25, 0.2)
# mengetik bangga di papan -> salah pencet "DIMAS GENTENG"
for d in range(1240, 1305, 5):
    E.put(out, kit("tik"), d / FPS, 0.35, 0.2)
    E.put(out, kit("bip"), (d + 1) / FPS, 0.08, 0.3)
E.put(out, kit("boing"), M_GENTENG / FPS, 0.6, 0.1)
E.put(out, kit("pop"), (M_GENTENG + 2) / FPS, 0.5)
# payoff: gong di "Genteng" + kambing mengembik dari genteng
E.put(out, kit("gong"), keset / FPS, 0.45)
E.put(out, mbek(0.9, 600), (keset + 10) / FPS, 0.4, -0.3)
# whoosh di tiap potongan / gerak kamera cepat
for d in (58, 104, 148, 255, 298, 375, 438, 477, 548, 612, 698, 775, 850, 929, 967, 1048, 1148, 1210, 1348):
    E.put(out, kit("swoosh"), d / FPS, 0.36, 0.3 if d % 2 else -0.3)

out = out[: int(E.SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/dimas_genteng_mentah.wav")
wavfile.write(tmp, E.SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/dimas_genteng.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", dst], check=True)
print("OK", dst)

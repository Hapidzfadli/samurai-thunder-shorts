"""Audio + linimasa klip uji gaya acuan: narasi VoxCPM2 (dodi) + musik terus + SFX padat ±1/dtk.

  python3 scripts/audio/build_uji_acuan.py
Masukan : src/videos/uji-acuan/data/voice.json + out/voice/uji-acuan/<scene>_0.wav (voice_vox.py, Colab GPU)
Keluaran: src/videos/uji-acuan/data/timing.json (jangkar desain->video, kata per frame, total frame)
          public/audio/uji_acuan.wav (-14 LUFS)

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
VJ = os.path.join(ROOT, "src/videos/uji-acuan/data/voice.json")
DESIGN_LINE_START = [3, 58, 126, 214]  # frame desain awal tiap kalimat
DESIGN_KESET, DESIGN_END = 262, 300

voice = json.load(open(VJ))
lines = [ln for sc in voice["scenes"] for ln in sc["lines"]]
assert len(lines) == 4, len(lines)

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
    """timing dari Whisper, ejaan dari naskah: gabung token '-xxx' ke kata sebelumnya, lalu pasangkan per indeks"""
    ws = []
    for w, a, b in ln["wordsSec"]:
        if ws and w.startswith("-"):
            ws[-1] = [ws[-1][0] + w, ws[-1][1], b]
        else:
            ws.append([w, a, b])
    naskah = ln["text"].replace("...", "… ").split()
    if len(naskah) == len(ws):
        return [[t, a, b] for t, (_, a, b) in zip(naskah, ws)]
    print("  ! jumlah kata beda, pakai Whisper:", ln["text"], [w[0] for w in ws])
    return ws


words = []
for ln, s in zip(lines, starts):
    for w, a, b in selaras(ln):
        words.append({"w": w, "from": s + int(round(a * FPS)), "to": s + int(round(b * FPS))})
keset = next((w["from"] for w in words if w["w"].lower().strip(".,!?…").startswith("keset")), starts[3] + 30)
total = max(DESIGN_END, keset + 40, prev_end + 18)
anchors = [[0, 0]] + [[d, s] for d, s in zip(DESIGN_LINE_START[1:], starts[1:])] + [[DESIGN_KESET, keset], [DESIGN_END, total]]
# pastikan monoton
for i in range(1, len(anchors)):
    anchors[i][1] = max(anchors[i][1], anchors[i - 1][1] + 1)


def warp(design_frame: float) -> float:
    """frame desain -> detik video"""
    xs, ys = zip(*anchors)
    return float(np.interp(design_frame, xs, ys)) / FPS


json.dump({"fps": FPS, "total": total, "anchors": anchors, "lineStarts": starts, "words": words},
          open(os.path.join(ROOT, "src/videos/uji-acuan/data/timing.json"), "w"), indent=1, ensure_ascii=False)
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

# --- suasana & SFX pada frame desain yang dipetakan ke waktu video
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.14, fade=0.6)
E.bed(out, kit("mesin", dur=3.0), 0, warp(42), 0.45, fade=0.3, pan=-0.1)
E.put(out, kit("logam_berderit"), warp(8), 0.35, 0.2)
E.put(out, kit("sub_drop"), warp(28) - 0.03, 0.7)
E.put(out, kit("gedebuk"), warp(28), 0.85)
E.put(out, kit("cipratan_besar"), warp(28), 0.9, 0.15)
E.put(out, kit("cipratan_kecil"), warp(37), 0.6, -0.2)
E.put(out, kit("baut_lepas"), warp(41), 0.3, 0.3)
for d, pan in ((0, -0.4), (52, 0.3), (122, -0.3), (168, 0.35), (205, -0.2), (246, 0.2)):
    E.put(out, kit("swoosh"), warp(d), 0.42, pan)
E.put(out, kit("pop"), warp(60), 0.3, -0.1)
E.put(out, kit("denting"), warp(93), 0.25, -0.1)
for i in range(4):  # langkah pasukan: fase jalan 9,2 rad/dtk desain
    k, d = 0, 150 + i * 24
    while d < DESIGN_END - 3:
        if d > 192:
            E.put(out, kit("langkah"), warp(d), 0.26 - i * 0.035, 0.35 if k % 2 else 0.15)
        d += (3.14159 / 9.2) * FPS
        k += 1
E.put(out, kit("pop"), keset / FPS, 0.5)
E.put(out, kit("boing"), keset / FPS + 0.05, 0.35, 0.1)

out = out[: int(E.SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/uji_acuan_mentah.wav")
wavfile.write(tmp, E.SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/uji_acuan.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", dst], check=True)
print("OK", dst)

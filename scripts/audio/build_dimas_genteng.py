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

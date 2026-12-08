"""Audio + linimasa "Trem Łódź": narasi VoxCPM2 (dodi) + musik terus + SFX padat ±1/dtk.

  python3 scripts/audio/build_trem_lodz.py
Masukan : src/videos/trem-lodz/data/voice.json + out/voice/trem-lodz/<scene>_0.wav (voice_vox.py, Colab GPU)
Keluaran: src/videos/trem-lodz/data/timing.json (jangkar desain->video, kata per frame, total frame)
          public/audio/trem_lodz.wav (-14 LUFS)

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
VJ = os.path.join(ROOT, "src/videos/trem-lodz/data/voice.json")
DESIGN_LINE_START = [3, 80, 200, 370, 560, 680, 800, 930, 1110]  # frame desain awal tiap kalimat
DESIGN_KESET, DESIGN_END = 1222, 1260  # kata punchline "penumpang" (kalimat terakhir)

voice = json.load(open(VJ))
lines = [ln for sc in voice["scenes"] for ln in sc["lines"]]
assert len(lines) == 9, len(lines)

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
    naskah = ln["text"].replace("...", "… ").replace("Lodz", "Łódź").split()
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
keset = next((w["from"] for w in words[::-1] if w["w"].lower().strip(".,!?…").startswith("penumpang")), starts[-1] + 40)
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
          open(os.path.join(ROOT, "src/videos/trem-lodz/data/timing.json"), "w"), indent=1, ensure_ascii=False)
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

# --- suasana & SFX pada frame desain yang dipetakan ke waktu video (index.tsx: D1_DERAIL 33, KLIK 590/712, T3_DERAIL 752)
E.bed(out, kit("keramaian", dur=TOTAL), 0, TOTAL, 0.10, fade=0.8)
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.08, fade=0.8)
# hook: trem melaju, decit roda, anjlok + percikan + benturan
E.bed(out, kit("roda_putar", dur=3.0), 0, warp(60), 0.45, fade=0.3, pan=-0.2)
E.put(out, kit("denting"), warp(2), 0.35, -0.3)  # bel trem
E.put(out, kit("decit"), warp(18), 0.6, -0.1)
E.put(out, kit("percikan_gesek"), warp(30), 0.7, 0.1)
E.put(out, kit("sub_drop"), warp(33) - 0.03, 0.75)
E.put(out, kit("logam_berderit"), warp(34), 0.8, 0.2)
E.put(out, kit("gedebuk"), warp(36), 0.85)
E.put(out, kit("beton_runtuh"), warp(38), 0.55, 0.25)
# kota normal: trem lewat, bel, langkah
E.put(out, kit("denting"), warp(150), 0.12, 0.5)  # bel trem jauh (di luar layar, pelan)
# depo: gema, langkah mengendap
E.bed(out, kit("ruang", dur=6.0), warp(250), warp(370), 0.25, fade=0.4)
import math
for k in range(40):
    d = 200 + (math.pi / 2 + k * math.pi) / 0.18  # telapak menapak (index.tsx: walk = (f - l3) * 0.18)
    if 262 <= d < 368:
        E.put(out, kit("langkah"), warp(d), 0.16, -0.15 if k % 2 else 0.15)
# kamar: obeng & percikan kecil, kota mainan
E.put(out, kit("roda_putar", dur=2.0), warp(440), 0.12, 0.3)
# klik remot + bip IR + wesel bergeser
for klik in (574, 686):  # index.tsx KLIK1/KLIK2: jempol menekan tepat di kata "klik"
    E.put(out, kit("tik"), warp(klik), 0.9, 0.1)
    E.put(out, kit("bip"), warp(klik + 1), 0.3, -0.1)
    E.put(out, kit("logam_berderit"), warp(klik + 5), 0.5, -0.2)  # lidah wesel bergeser
# trem 2 salah belok: decit panjang
E.put(out, kit("decit"), warp(634), 0.55, -0.2)
E.bed(out, kit("roda_putar", dur=3.0), warp(610), warp(690), 0.35, fade=0.3, pan=-0.1)
# trem 3 anjlok
E.put(out, kit("denting"), warp(700), 0.3, 0.3)  # bel trem 3 mendekat
E.put(out, kit("percikan_gesek"), warp(748), 0.75, -0.1)
E.put(out, kit("sub_drop"), warp(752) - 0.03, 0.8)
E.put(out, kit("gedebuk"), warp(754), 0.9)
E.put(out, kit("kaca_pecah"), warp(757), 0.45, 0.2)
E.put(out, kit("beton_runtuh"), warp(758), 0.6, -0.2)
# whoosh kamera di tiap gerak cepat / pindah lokasi
for d, pan in ((78, -0.3), (148, 0.3), (198, -0.3), (368, 0.3), (468, -0.2), (558, 0.25), (576, -0.25), (611, 0.3), (678, -0.3), (696, 0.25), (798, 0.3), (928, 0.25), (1028, -0.2), (1059, 0.3), (1108, -0.3)):
    E.put(out, kit("swoosh"), warp(d), 0.38, pan)
# polisi: sirene dua nada pelan (lampu biru-merah berkedip di layar)
_t = np.arange(int(E.SR * (warp(1030) - warp(930)))) / E.SR
_f = np.where((_t * 1.6) % 1 < 0.5, 660.0, 880.0)
_sir = np.sin(2 * np.pi * np.cumsum(_f) / E.SR) * np.minimum(1, _t / 0.4) * np.minimum(1, (_t[-1] - _t) / 0.6)
_sir = E.lp(np.tanh(_sir * 1.6).astype(np.float32), 2500)
E.put(out, _sir.astype(np.float32), warp(930), 0.1, 0.4)
E.put(out, kit("pop"), keset / FPS, 0.45)
E.put(out, kit("gong"), keset / FPS + 0.3, 0.3)

out = out[: int(E.SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/trem_lodz_mentah.wav")
wavfile.write(tmp, E.SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/trem_lodz.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", dst], check=True)
print("OK", dst)

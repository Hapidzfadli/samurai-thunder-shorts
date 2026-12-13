"""Audio video panjang "Bambu di Tepi Sungai" (landscape, ±4,4 menit).

  python3 scripts/audio/build_sungai_bambu.py
Masukan : src/videos/sungai-bambu/data/voice.json + public/audio/sungai_bambu_voice.wav (narasi ElevenLabs "Revan" lewat
          scripts/audio/eleven_ke_voice.py --tempo 1.07; sebelumnya VoxCPM2 `dodi`)
Keluaran: src/videos/sungai-bambu/data/timing.json (kata naskah per frame, jeda antarbab disisipkan)
          public/audio/sungai_bambu_master.mp3 (-14 LUFS): narasi + musik per bab (ducking) + suasana sungai + SFX padat
"""
import json
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402
from sfx_kit import kit  # noqa: E402

FPS = 30
SR = E.SR
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
D = os.path.join(ROOT, "src/videos/sungai-bambu/data")
V = json.load(open(os.path.join(D, "voice.json")))
JEDA_BAB = 0.75  # jeda tambahan antarbab (rules/video-panjang.md §2: total 0,8–1,5 dtk termasuk jeda akhir adegan)
EKOR = 3.0       # musik penutup setelah kalimat terakhir

# ---------------------------------------------------------------- linimasa: sisipkan jeda antarbab, kata naskah (ejaan benar)
raw = E.load_wav(os.path.join(ROOT, "public/audio/sungai_bambu_voice.wav"))
segs, words, line_starts, scene_starts = [], [], [], []
shift = 0.0
for si, sc in enumerate(V["scenes"]):
    if si > 0:
        shift += JEDA_BAB
    a = sc["from"] / FPS
    b = V["scenes"][si + 1]["from"] / FPS if si + 1 < len(V["scenes"]) else len(raw) / SR
    segs.append((a, b, a + shift))
    scene_starts.append(round((a + shift) * FPS))
    for ln in sc["lines"]:
        t0 = ln["from"] / FPS + shift
        line_starts.append(round(t0 * FPS))
        dur = (ln["to"] - ln["from"]) / FPS
        for w, wa, wb in E.align_script(ln["text"], ln["wordsSec"], dur):
            words.append({"w": w, "from": round((t0 + wa) * FPS), "to": round((t0 + wb) * FPS)})
TOTAL = len(raw) / SR + shift + EKOR
timing = {"fps": FPS, "total": int(round(TOTAL * FPS)), "anchors": [[0, 0], [int(round(TOTAL * FPS))] * 2], "lineStarts": line_starts, "sceneStarts": scene_starts, "words": words}
json.dump(timing, open(os.path.join(D, "timing.json"), "w"), indent=0, ensure_ascii=False)
print(f"timing.json: {len(line_starts)} baris, {len(words)} kata, total {TOTAL:.1f} dtk")
if "--timing" in sys.argv:
    sys.exit(0)

LS = [s / FPS for s in line_starts]
W = words


def wsec(i: int, k: int) -> float:
    a = line_starts[i]
    ws = [w for w in W if w["from"] >= a]
    return ws[min(k, len(ws) - 1)]["from"] / FPS


out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
for a, b, t in segs:
    clip = raw[int(a * SR): int(b * SR)]
    i0 = int(t * SR)
    vo[i0: i0 + len(clip)] += clip[: len(vo) - i0]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo

# ---------------------------------------------------------------- musik: pad pelog + denyut bas + kendang lembut; suasana per bab
BAB = [0, 5, 15, 22, 36, 46, 56, 72]
SB = [LS[i] for i in BAB] + [TOTAL]


def musik(total: float, ip_t, ip_v, warna_t, warna_v) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 84.0
    minor = [(110.0, 130.81, 164.81), (87.31, 110.0, 130.81), (73.42, 87.31, 110.0), (82.41, 103.83, 123.47)]  # Am F Dm E
    mayor = [(130.81, 164.81, 196.0), (98.0, 123.47, 146.83), (110.0, 130.81, 164.81), (87.31, 110.0, 130.81)]  # C G Am F
    bell = [440.0, 466.16, 523.25, 659.26, 698.46, 880.0, 932.33, 1046.5]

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

    def kendang(seed):
        n = int(SR * 0.25)
        t = np.arange(n) / SR
        return (E.bp(E.nz(n, seed), 120, 900) * np.exp(-t * 26) * 0.6 + np.sin(2 * np.pi * 95 * t) * np.exp(-t * 18)).astype(np.float32)

    def gbell(f):
        n = int(SR * 2.2)
        t = np.arange(n) / SR
        return ((np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.41 * t) * np.exp(-t * 3)) * np.exp(-t * 1.6)).astype(np.float32)

    bar = beat * 4
    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        hangat = float(np.interp(t, warna_t, warna_v))
        prog = mayor if hangat > 0.5 else minor
        E.put(m, pad(prog[k % 4], bar + 1.2) * 0.3 * (0.45 + 0.55 * inten), t, 1.0, 0.0)
        for b in range(4):
            tb = t + b * beat
            if inten > 0.25:
                E.put(m, pulse(prog[k % 4][0] / 2) * 0.5 * inten, tb, 1.0, -0.1)
            if inten > 0.6:
                E.put(m, kendang(k * 4 + b) * 0.35 * inten, tb + beat * 0.5, 1.0, 0.2)
            if 0.35 < inten and b in (1, 3):
                E.put(m, gbell(bell[(k * 3 + b * 5) % len(bell)]) * 0.09 * inten, tb + beat * 0.5, 1.0, 0.35 if b == 1 else -0.35)
        k += 1
        t += bar
    return m


HIT = wsec(54, 7)
# intensitas: pembuka tegang → bab1 tenang → bab2 ringan → bab3 misteri → bab4 naik → bab5 puncak (hening 1 dtk sebelum hantaman) → sains sedang → penutup hangat
IP_T = [0, LS[3], SB[1], SB[2], SB[3], SB[4], LS[40], SB[5], LS[49], HIT - 1.2, HIT - 0.2, HIT + 0.3, SB[6], LS[63], LS[65], SB[7], LS[76], TOTAL]
IP_V = [0.95, 0.7, 0.35, 0.4, 0.5, 0.55, 0.75, 0.85, 1.0, 1.0, 0.05, 1.0, 0.45, 0.8, 0.45, 0.35, 0.4, 0.3]
W_T = [0, SB[1] - 0.1, SB[1], SB[3], SB[7], TOTAL]
W_V = [0, 0, 1, 0, 1, 1]  # mayor = hangat (bab 1–2 & penutup)
mus = musik(TOTAL, IP_T, IP_V, W_T, W_V)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.45 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.3 * duck[: len(mus), None])


# ---------------------------------------------------------------- suasana sungai: gemericik (normal), deras (banjir), malam
def sungai(dur: float, deras: float, seed: int) -> np.ndarray:
    n = int(SR * dur)
    x = E.bp(E.nz(n, seed), 400 + deras * 100, 3200 + deras * 2000) * (0.5 + 0.5 * np.abs(np.sin(np.arange(n) / SR * 7.3)) ** 2)
    x += E.lp(E.nz(n, seed + 1), 180 + deras * 240) * (0.6 + deras * 2.5)
    return E.norm(x.astype(np.float32), 0.9)


def bed(t0: float, t1: float, deras: float, g: float, seed: int):
    if t1 > t0:
        E.bed(out, sungai(t1 - t0 + 1.0, deras, seed), t0, t1, g, fade=0.8)


bed(0, SB[1], 1.0, 0.32, 1)
bed(SB[1], LS[34], 0.0, 0.13, 2)
bed(LS[34], LS[36], 0.3, 0.12, 3)
bed(LS[36], LS[46], 0.0, 0.08, 4)
bed(LS[46], LS[49], 0.25, 0.12, 5)
bed(LS[49], HIT, 0.6, 0.18, 6)
bed(HIT, SB[6], 1.0, 0.34, 7)
bed(SB[6], LS[62], 0.0, 0.08, 8)
bed(LS[63], LS[69], 1.0, 0.26, 9)
bed(LS[69], SB[7], 0.0, 0.1, 10)
bed(SB[7], LS[75], 0.5, 0.16, 11)
bed(LS[75], TOTAL, 0.0, 0.12, 12)
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.06, fade=0.6)
E.bed(out, kit("jangkrik", dur=LS[36] - LS[34] + 1), LS[34], LS[36], 0.16, fade=0.8)
E.bed(out, kit("keramaian", dur=LS[9] - LS[6] + 1), LS[6], LS[9], 0.08, fade=0.8)

# ---------------------------------------------------------------- SFX: whoosh tiap pergantian shot + kejadian
for i, t in enumerate(LS):
    if i in BAB:
        E.put(out, kit("gong"), t - 0.15, 0.22)
    else:
        E.put(out, kit("swoosh"), t - 0.05, 0.18, -0.4 if i % 2 else 0.4)
# pembuka: arus menghantam, bambu berderit
for k in range(5):
    E.put(out, kit("cipratan_besar"), 0.4 + k * 1.7, 0.45, (-1) ** k * 0.4)
E.put(out, kit("ayunan_berderit"), LS[1] + 0.8, 0.35)
E.put(out, kit("sub_drop"), LS[3] - 0.1, 0.4)
# bab 1
E.put(out, kit("cipratan_kecil"), wsec(7, 3), 0.4)
E.put(out, kit("tuang_air"), wsec(7, 4), 0.3)
E.put(out, kit("cipratan_kecil"), wsec(7, 8), 0.35)
E.put(out, kit("petir_gemuruh"), LS[9] + 0.4, 0.22)
E.put(out, kit("langkah"), wsec(11, 2), 0.35)
E.put(out, kit("langkah"), wsec(11, 2) + 0.4, 0.35)
E.put(out, kit("ketuk_kayu"), LS[14] + 0.65, 0.45)
E.put(out, kit("ketuk_kayu"), LS[14] + 0.95, 0.45)
# bab 2
for k in range(5):
    E.put(out, kit("langkah"), LS[15] + 0.3 + k * 0.5, 0.25)
E.put(out, kit("kamera_jepret"), wsec(16, 4), 0.35)
E.put(out, kit("bip"), wsec(16, 8), 0.25)
E.put(out, kit("boing"), wsec(19, 2), 0.25)
# bab 3
E.put(out, kit("petir_gemuruh"), LS[22] + 1.2, 0.25)
for k in range(4):
    E.put(out, kit("langkah"), LS[24] + 0.4 + k * 0.55, 0.28)
for k in range(5):
    E.put(out, kit("ketuk_kayu"), wsec(25, 1) + k * 0.8, 0.5)
E.put(out, kit("tik"), wsec(26, 1), 0.3)
E.put(out, kit("gedebuk"), wsec(28, 2), 0.3)
E.put(out, kit("bip"), wsec(29, 2), 0.3)
E.put(out, kit("pop"), wsec(29, 6), 0.3)
E.put(out, kit("desis"), wsec(31, 3), 0.25)
E.put(out, kit("burung_hantu"), LS[34] + 0.3, 0.22)
# bab 4
E.put(out, kit("petir_gemuruh"), LS[36] + 0.8, 0.32)
for k, w in enumerate((3, 5, 6)):
    E.put(out, kit("desis"), wsec(38, w), 0.28)
    E.put(out, kit("tik"), wsec(38, w) + 0.1, 0.3)
E.put(out, kit("sub_drop"), LS[39] + 0.3, 0.3)
for k in range(int((LS[46] - wsec(40, 2)) / 0.3)):
    E.put(out, kit("ketuk_kayu"), wsec(40, 2) + k * 0.3, 0.42 if LS[40] <= wsec(40, 2) + k * 0.3 < LS[41] else 0.14, 0.3)
for k in range(6):
    E.put(out, kit("cipratan_kecil"), LS[42] + 0.2 + k * 0.55, 0.2, (-1) ** k * 0.3)
E.put(out, kit("pop"), wsec(43, 3), 0.35)
E.put(out, kit("hud"), wsec(43, 8), 0.3)
# bab 5
E.put(out, kit("dengung", dur=LS[49] - LS[46]), LS[46], 0.12)
for k in range(5):
    E.put(out, kit("gedebuk"), wsec(48, 2) + k * 0.9, 0.15)
E.put(out, kit("petir_gemuruh"), wsec(49, 3), 0.5)
E.put(out, kit("truk_tiba"), wsec(49, 5), 0.35)
for k in range(6):
    E.put(out, kit("langkah"), wsec(50, 1) + k * 0.2, 0.35)
E.put(out, kit("gedebuk"), wsec(51, 1), 0.5)
E.put(out, kit("pukul"), wsec(52, 1), 0.35)
E.put(out, kit("ayunan_berderit"), wsec(53, 5), 0.35)
E.put(out, kit("sub_drop"), HIT - 0.05, 0.6)
E.put(out, kit("cipratan_besar"), HIT, 0.8)
E.put(out, kit("beton_runtuh"), HIT + 0.05, 0.4)
E.put(out, kit("cipratan_besar"), HIT + 0.5, 0.5, -0.4)
E.put(out, kit("cipratan_besar"), HIT + 1.1, 0.45, 0.4)
# bab 6
E.put(out, kit("petir_gemuruh"), LS[58] + 0.5, 0.3)
E.put(out, kit("beton_runtuh"), wsec(59, 3), 0.45)
E.put(out, kit("pasir_tuang"), wsec(59, 4), 0.35)
E.put(out, kit("tuang_air"), LS[60] + 0.6, 0.25)
E.put(out, kit("logam_berderit"), wsec(62, 4), 0.25)
E.put(out, kit("beton_runtuh"), wsec(63, 1), 0.55)
E.put(out, kit("cipratan_besar"), wsec(63, 1) + 0.2, 0.55)
E.put(out, kit("gong"), LS[64], 0.35)
E.put(out, kit("gedebuk"), LS[65] + 1.2, 0.3)
E.put(out, kit("klakson"), LS[66] + 1.4, 0.15)
for k in (4, 7, 9):
    E.put(out, kit("pop"), wsec(67, k), 0.3)
E.put(out, kit("bip"), wsec(68, 4), 0.35)
E.put(out, kit("tik"), wsec(70, 5), 0.3)
# bab 7
E.put(out, kit("telan"), LS[72] + 0.8, 0.25)
E.put(out, kit("bip"), LS[73] + 0.5, 0.25)
E.put(out, kit("hud"), wsec(74, 2), 0.35)
for k in range(4):
    E.put(out, kit("ketuk_kayu"), wsec(75, 6) + k * 0.8, 0.45)
for k in range(int((LS[80] - wsec(79, 2)) / 0.33)):
    E.put(out, kit("ketuk_kayu"), wsec(79, 2) + k * 0.33, 0.35, 0.3)

# ---------------------------------------------------------------- master
tmp = os.path.join(ROOT, "out", "sungai_bambu_mix.wav")
os.makedirs(os.path.dirname(tmp), exist_ok=True)
pk = np.abs(out).max()
from scipy.io import wavfile  # noqa: E402
wavfile.write(tmp, SR, (out / max(pk, 1e-6) * 0.95 * 32767).astype(np.int16))
dst = os.path.join(ROOT, "public/audio/sungai_bambu_master.mp3")
# loudnorm dua-pass (satu-pass pada narasi panjang meleset ±1 LU)
ukur = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(ukur[ukur.rindex("{"):])
lf = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", lf, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("master:", dst, f"{TOTAL:.1f} dtk")

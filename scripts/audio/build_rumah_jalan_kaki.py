"""Audio Short "Rumah Jalan Kaki" — mappalette bola (misteri→ketegangan→sains→emosi, ±98 dtk, 30 fps).

  python3 scripts/audio/build_rumah_jalan_kaki.py [--timing]
Masukan : src/videos/rumah-jalan-kaki/data/voice.json + public/audio/rumah_jalan_kaki_voice.wav
          (narasi ElevenLabs "Hary" APA ADANYA lewat scripts/audio/eleven_ke_voice.py)
Keluaran: src/videos/rumah-jalan-kaki/data/timing.json, public/audio/rumah_jalan_kaki_master.mp3 (-14 LUFS)
Arahan storyboard pengguna: musik terus yang menghangat → perkusi naik → HENING sebelum "ANGKAT!" → dentuman
→ ritme langkah → klimaks emosional di penutup lalu ambience sore. SFX secukupnya (tidak berlebihan).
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
D = os.path.join(ROOT, "src/videos/rumah-jalan-kaki/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 1.3

# ---------------------------------------------------------------- linimasa kata naskah (ejaan benar)
raw = E.load_wav(os.path.join(ROOT, "public/audio/rumah_jalan_kaki_voice.wav"))
words, line_starts, scene_starts = [], [], []
for sc in V["scenes"]:
    scene_starts.append(sc["from"])
    for ln in sc["lines"]:
        t0 = ln["from"] / FPS
        line_starts.append(ln["from"])
        dur = (ln["to"] - ln["from"]) / FPS
        for w, wa, wb in E.align_script(ln["text"], ln["wordsSec"], dur):
            words.append({"w": w, "from": round((t0 + wa) * FPS), "to": round((t0 + wb) * FPS)})
TOTAL = len(raw) / SR + EKOR
NF = int(round(TOTAL * FPS))
timing = {"fps": FPS, "total": NF, "anchors": [[0, 0], [NF, NF]], "lineStarts": line_starts, "sceneStarts": scene_starts, "words": words}
json.dump(timing, open(os.path.join(D, "timing.json"), "w"), indent=0, ensure_ascii=False)
print(f"timing.json: {len(line_starts)} baris, {len(words)} kata, total {TOTAL:.1f} dtk ({NF} frame)")
if "--timing" in sys.argv:
    sys.exit(0)

LS = [s / FPS for s in line_starts]


def wsec(i: int, k: int) -> float:
    a = line_starts[i]
    ws = [w for w in words if w["from"] >= a]
    return ws[min(k, len(ws) - 1)]["from"] / FPS


ANGKAT = wsec(9, 2)  # kata "ANGKAT!"
out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(raw)] = raw[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo


# ---------------------------------------------------------------- musik: petik kecapi pentatonik + bas + kendang, 92 bpm
def musik(total: float, ip_t, ip_v) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 92.0
    # pentatonik D (D E F# A B) — progresi hangat Bm G D A
    prog = [(123.47, 146.83, 185.0), (98.0, 123.47, 146.83), (146.83, 185.0, 220.0), (110.0, 138.59, 164.81)]
    mel = [0, 1, 2, 1, 0, 2, 1, 2]

    def petik(f, g=1.0):  # kecapi: petikan dengan dengung panjang
        n = int(SR * 0.9)
        t = np.arange(n) / SR
        x = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * 2.01 * t) + 0.15 * np.sin(2 * np.pi * f * 3 * t)
        return (x * np.exp(-t * 4.5) * np.minimum(1, t / 0.004) * np.minimum(1, (n / SR - t) / 0.02) * g).astype(np.float32)

    def pad(fs, dur):  # alas senar hangat
        n = int(SR * dur)
        t = np.arange(n) / SR
        x = sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t + 0.4) for f in fs) / len(fs)
        env = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.6)
        return (x * env).astype(np.float32)

    def kendang(f, d=12.0):
        n = int(SR * 0.25)
        t = np.arange(n) / SR
        return (np.sin(2 * np.pi * f * t * (1 + 0.5 * np.exp(-t * 30))) * np.exp(-t * d) * np.minimum(1, t / 0.002) * np.minimum(1, (0.25 - t) / 0.03)).astype(np.float32)

    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        ch = prog[k % 4]
        bar = beat * 4
        E.put(m, pad([c * 2 for c in ch], bar + 0.6), t, 0.10 + 0.12 * inten)
        for b in range(8):
            tb = t + b * beat / 2
            if tb >= total:
                break
            if b % 2 == 0 or inten > 0.55:
                E.put(m, petik(ch[mel[(b + k) % 8]] * 2, 0.5 + 0.5 * inten), tb, 0.18, 0.35 if b % 2 else -0.35)
            if b in (0, 4):
                E.put(m, petik(ch[0] / 2, 0.8), tb, 0.30)
            if inten > 0.45 and b in (0, 3, 4, 6):
                E.put(m, kendang(95 if b in (0, 4) else 160), tb, 0.30 * inten)
            if inten > 0.75 and b in (1, 5, 7):
                E.put(m, kendang(220, 20), tb, 0.18 * inten, 0.2)
        k += 1
        t += bar
    return m


# intensitas: misteri sedang → hangat pelan → naik di persiapan → puncak saat jalan → sains stabil → klimaks emosional
IP_T = [0, LS[2], LS[3], LS[5], LS[6], LS[8], LS[9], LS[11], LS[12], LS[13], LS[15], LS[16], LS[18], TOTAL]
IP_V = [0.55, 0.7, 0.35, 0.3, 0.55, 0.8, 0.95, 1.0, 0.85, 0.6, 0.7, 0.5, 0.9, 0.6]
mus = musik(TOTAL, IP_T, IP_V)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.35 * np.clip(env * 3, 0, 1)
# HENING sebelum "ANGKAT!" (Pak Tetua mengangkat tangan) → musik masuk lagi dengan dentuman
stop = np.ones(len(out), np.float32)
a, b = int((LS[9] - 1.0) * SR), int((LS[9] - 0.4) * SR)
stop[a:b] = np.linspace(1, 0.0, b - a)
stop[b: int((ANGKAT + 0.05) * SR)] = 0.0
c = int((ANGKAT + 0.05) * SR)
stop[c: c + int(0.3 * SR)] = np.linspace(0.3, 1, int(0.3 * SR))
# akhir memudar
fo = int((TOTAL - 2.5) * SR)
stop[fo: len(stop)] *= np.linspace(1, 0, len(stop) - fo)
out[: len(mus)] += mus * (0.27 * duck[: len(mus), None] * stop[: len(mus), None])

# ---------------------------------------------------------------- foley CC0 (Kenney) + bunyi halus buatan sendiri
from scipy.signal import butter, sosfiltfilt  # noqa: E402

FOL = os.path.join(ROOT, "public/sfx/foley")


def wav(nama: str) -> np.ndarray:
    x = E.load_wav(os.path.join(FOL, nama + ".wav"))
    x = x.mean(1) if x.ndim > 1 else x
    return (x / max(1e-6, np.abs(x).max())).astype(np.float32)


def geser_nada(x: np.ndarray, r: float) -> np.ndarray:
    """ubah nada dengan resample (r > 1 = lebih tinggi & pendek)"""
    i = np.arange(0, len(x) - 1, r)
    return np.interp(i, np.arange(len(x)), x).astype(np.float32)


def ekor(x: np.ndarray, ms: float = 25) -> np.ndarray:
    n = min(len(x), int(SR * ms / 1000))
    y = x.copy()
    y[-n:] *= np.linspace(1, 0, n)
    y[: int(SR * 0.002)] *= np.linspace(0, 1, int(SR * 0.002))
    return y


def riuh(dur: float, seed: int = 5) -> np.ndarray:
    """gumam keramaian halus: derau pita rendah 140–900 Hz, amplop lambat (tanpa gerbang → tanpa kresek)"""
    n = int(SR * dur)
    rng = np.random.default_rng(seed)
    sos = butter(4, [140, 900], "bandpass", fs=SR, output="sos")
    v = sosfiltfilt(sos, rng.standard_normal(n)).astype(np.float32)
    k = rng.standard_normal(int(dur * 3) + 4)
    amp = 0.6 + 0.4 * np.interp(np.arange(n) / SR * 3, np.arange(len(k)), np.tanh(k))
    env = np.minimum(1, np.arange(n) / SR / 0.5) * np.minimum(1, (dur - np.arange(n) / SR) / 0.8)
    x = v * amp * env
    return (x / max(1e-6, np.abs(x).max())).astype(np.float32)


def angin_halus(dur: float, seed: int = 11) -> np.ndarray:
    """angin sore tanpa sambungan loop: derau 90–600 Hz, hembusan lambat"""
    n = int(SR * dur)
    rng = np.random.default_rng(seed)
    sos = butter(2, [90, 600], "bandpass", fs=SR, output="sos")
    v = sosfiltfilt(sos, rng.standard_normal(n)).astype(np.float32)
    k = rng.standard_normal(int(dur / 2) + 4)
    amp = 0.55 + 0.45 * np.interp(np.arange(n) / SR / 2, np.arange(len(k)), np.tanh(k))
    x = v * amp
    return (x / max(1e-6, np.abs(x).max())).astype(np.float32)


def lowpass(x: np.ndarray, fc: float) -> np.ndarray:
    return sosfiltfilt(butter(4, fc, "lowpass", fs=SR, output="sos"), x).astype(np.float32)


# tapak kaki telanjang di tanah padat: redam (tanpa kresek rumput) + "dum" berat
TAPAK = ekor(lowpass(wav("footstep_grass_01")[: int(SR * 0.3)], 1100), 60)
TAPAK = TAPAK / max(1e-6, np.abs(TAPAK).max())
TAPAK_KAYU = ekor(wav("footstep_wood_01"), 30)
DERIT = ekor(wav("wood_creak"), 60)
KAYU_BERAT = ekor(wav("impact_wood_heavy"), 40)
KAIN = ekor(wav("cloth_rustle"), 60)


def dum(f: float = 62, d: float = 0.18) -> np.ndarray:
    n = int(SR * d)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 18) * np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.03)).astype(np.float32)


# ---- waktu langkah = sama dengan animasi (kamera.ts: fase 1,6 langkah/dtk, melambat di baris 13)
def sm(x):
    t = min(1.0, max(0.0, x))
    return t * t * (3 - 2 * t)


LSF = line_starts
WF = lambda i, k: wsec(i, k) * FPS  # noqa: E731
HOOK_AKHIR, JALAN_MULAI, TIBA = LSF[3], WF(11, 6), WF(16, 3)


def laju(f):
    a, b = LSF[13] - 6, LSF[14] + 6
    if a <= f < b:
        return 0.3 + 0.7 * (1 - min(sm((f - LSF[13] + 6) / 14), sm((LSF[14] + 6 - f) / 14)))
    return 1.0


langkah_t, acc = [], 0.0
for fr in range(NF + 1):
    jalan = fr < HOOK_AKHIR or JALAN_MULAI <= fr < TIBA
    nxt = acc + 1.6 / FPS * laju(fr)
    if jalan and int(nxt) > int(acc):
        langkah_t.append((fr / FPS, laju(fr)))
    acc = nxt


def langkah_serempak(t: float, lj: float, vol: float, j: int):
    """16 kaki menapak hampir bersamaan: 4 lapis tapak beda nada & jeda + dum rendah; tiap 2 langkah bambu berderit"""
    for q, (dt, r, pan) in enumerate([(0.0, 1.0, -0.3), (0.018, 0.92, 0.35), (0.034, 1.08, -0.1), (0.05, 0.86, 0.2)]):
        E.put(out, geser_nada(TAPAK, r * (0.8 if lj < 0.6 else 1.0)), t + dt / max(lj, 0.4), vol * (1.0 - 0.15 * q), pan)
    E.put(out, dum(58 if j % 2 else 66, 0.22), t, vol * 1.5)
    E.put(out, dum(110, 0.08), t + 0.005, vol * 0.35)
    if j % 2 == 0:
        E.put(out, geser_nada(DERIT, 0.75 + 0.1 * ((j // 2) % 3)), t + 0.05, vol * 0.35, 0.25 if j % 4 else -0.25)


# ---------------------------------------------------------------- suasana kampung
E.bed(out, angin_halus(TOTAL), 0, TOTAL, 0.05, fade=0.6)
E.bed(out, riuh(LS[3], 3), 0, LS[3], 0.05, fade=0.5)
E.bed(out, riuh(LS[13] - LS[8], 4), LS[8], LS[13], 0.05, fade=0.8)
E.bed(out, riuh(LS[18] + 1.0 - LS[17], 6), LS[17], LS[18] + 1.0, 0.07, fade=0.8)   # makan bersama
E.bed(out, kit("jangkrik", dur=TOTAL - LS[18]), LS[18], TOTAL, 0.045, fade=1.0)        # sore

# ---------------------------------------------------------------- swoosh kamera (tidak di saat hening / emosional)
for i, t in enumerate(LS):
    if i not in (5, 9, 11, 16, 17, 18):
        E.put(out, kit("swoosh"), t - 0.06, 0.09, -0.4 if i % 2 else 0.4)

# ---------------------------------------------------------------- langkah rombongan (sinkron dengan kaki di layar)
for j, (t, lj) in enumerate(langkah_t):
    vol = 0.30 if t < LS[3] else 0.26
    if LS[13] <= t < LS[15]:
        vol *= 0.7  # sains: lebih tenang
    langkah_serempak(t, lj, vol, j)

# 0 hook: dentuman bass + derit kayu
E.put(out, kit("hentak_bass"), 0.0, 0.28)
E.put(out, DERIT, wsec(0, 9), 0.3)
# 1 kamera mendongak: rumah utuh
E.put(out, geser_nada(DERIT, 0.7), LS[1] + 0.2, 0.25)
E.put(out, kit("hentak_bass"), wsec(1, 5), 0.24)
# 3 judul tradisi
E.put(out, kit("kilau_berhasil"), wsec(3, 1), 0.12)
# 4 sambungan kayu mengunci
E.put(out, TAPAK_KAYU, wsec(4, 3), 0.3)
E.put(out, kit("klik_kayu"), wsec(4, 5), 0.2)
# 5 ibu mengusap tiang
E.put(out, KAIN, wsec(5, 9), 0.18)
# 6 extreme wide
E.put(out, kit("sub_drop"), LS[6], 0.16)
# 7 montase: barang keluar, tali, bambu masuk
for k in range(4):
    E.put(out, geser_nada(TAPAK_KAYU, 0.9 + 0.08 * k), LS[7] + 0.15 + k * 0.32, 0.18)   # turun tangga
E.put(out, KAIN, wsec(7, 3), 0.15)
E.put(out, KAYU_BERAT, wsec(7, 6), 0.22)
E.put(out, geser_nada(KAYU_BERAT, 1.15), wsec(7, 6) + 0.25, 0.16)
# 8 warga berdatangan, ambil posisi (langkah acak, ringan)
t, j = LS[8] + 0.2, 0
while t < wsec(8, 4):
    E.put(out, geser_nada(TAPAK, 0.9 + 0.2 * ((j * 7) % 5) / 5), t, 0.16, ((j * 3) % 5 - 2) * 0.25)
    t += 0.17 + 0.09 * ((j * 5) % 3)
    j += 1
E.put(out, KAIN, wsec(8, 6), 0.16)
E.put(out, kit("kentongan"), wsec(8, 7), 0.13)
# 9 "Satu... dua... ANGKAT!": DENTUMAN kayu + derit panjang + sorak lega
E.put(out, kit("debam"), ANGKAT, 0.3)
E.put(out, KAYU_BERAT, ANGKAT, 0.45)
E.put(out, dum(48, 0.5), ANGKAT, 0.4)
E.put(out, geser_nada(DERIT, 0.6), ANGKAT + 0.12, 0.42)
E.put(out, geser_nada(DERIT, 0.8), ANGKAT + 0.7, 0.3)
E.bed(out, riuh(2.4, 9), ANGKAT + 0.35, ANGKAT + 2.6, 0.16, fade=0.4)
# 10 kayu berderit, rumah bergoyang
E.put(out, geser_nada(DERIT, 0.85), wsec(10, 0), 0.38)
E.put(out, geser_nada(DERIT, 0.7), wsec(10, 3), 0.32)
# 12 tidak kompak → miring
E.put(out, geser_nada(DERIT, 0.55), wsec(12, 13), 0.42)
E.put(out, KAYU_BERAT, wsec(12, 13) + 0.1, 0.22)
E.put(out, kit("kentongan"), wsec(12, 17), 0.17)
# 13 waktu melambat: sains
E.put(out, kit("sub_drop"), LS[13], 0.18)
E.put(out, kit("hud_hitung"), wsec(13, 6), 0.12)
# 14 beban terbagi ke banyak pundak
for j in range(5):
    E.put(out, kit("bip"), wsec(14, 6) + j * 0.12, 0.08, (j - 2) * 0.3)
# 16 rumah diturunkan di umpak batu
E.put(out, KAYU_BERAT, wsec(16, 5), 0.4)
E.put(out, dum(52, 0.4), wsec(16, 5), 0.3)
E.put(out, geser_nada(DERIT, 0.7), wsec(16, 5) + 0.1, 0.22)
# 17 makan bersama: tuang teh, piring
E.put(out, kit("tuang_air"), wsec(17, 5), 0.18)
E.put(out, kit("denting"), wsec(17, 8), 0.13)
# 18 penutup
E.put(out, kit("gong"), wsec(18, 12), 0.13)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/rumah_jalan_kaki_mentah.wav")
from scipy.io import wavfile  # noqa: E402

wavfile.write(tmp, SR, (out / max(np.abs(out).max(), 1e-6) * 0.95 * 32767).astype(np.int16))
dst = os.path.join(ROOT, "public/audio/rumah_jalan_kaki_master.mp3")
ukur = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=150:makeup=1,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(ukur[ukur.rindex("{"):])
lf = f"acompressor=threshold=-20dB:ratio=2.5:attack=8:release=150:makeup=1,loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},alimiter=limit=0.84:attack=5:release=80:level=false"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", lf, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("master:", dst, f"{TOTAL:.1f} dtk")

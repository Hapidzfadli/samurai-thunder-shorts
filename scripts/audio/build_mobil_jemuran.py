"""Audio Short "Mobil Jemuran" — balas elegan tetangga parkir depan pagar (panduan masalah→solusi, ±89 dtk, 30 fps).

  python3 scripts/audio/build_mobil_jemuran.py [--timing]
Masukan : src/videos/mobil-jemuran/data/voice.json + public/audio/mobil_jemuran_voice.wav
          (narasi ElevenLabs "Hary" APA ADANYA lewat scripts/audio/eleven_ke_voice.py)
Keluaran: src/videos/mobil-jemuran/data/timing.json, public/audio/mobil_jemuran_master.mp3 (-14 LUFS)
          narasi + musik "usil" pizzicato terus (ducking ringan) + suasana gang + SFX padat ±1/dtk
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
D = os.path.join(ROOT, "src/videos/mobil-jemuran/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 1.3

# ---------------------------------------------------------------- linimasa kata naskah (ejaan benar)
raw = E.load_wav(os.path.join(ROOT, "public/audio/mobil_jemuran_voice.wav"))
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


out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(raw)] = raw[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo


# ---------------------------------------------------------------- musik: "usil" pizzicato + bas jingkat + lonceng, 104 bpm
def musik(total: float, ip_t, ip_v, mayor_dari: float) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 104.0
    minor = [(146.83, 174.61, 220.0), (110.0, 138.59, 164.81), (146.83, 174.61, 220.0), (98.0, 116.54, 146.83)]   # Dm A Dm Gm
    mayor = [(146.83, 185.0, 220.0), (196.0, 246.94, 293.66), (110.0, 138.59, 164.81), (146.83, 185.0, 220.0)]  # D G A D
    mel = [0, 2, 1, 2, 0, 2, 1, 0]

    def pizz(f, g=1.0):  # petikan senar pendek
        n = int(SR * 0.22)
        t = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t) + 0.12 * np.sin(2 * np.pi * f * 3 * t))
        return (x * np.exp(-t * 16) * np.minimum(1, t / 0.003) * g).astype(np.float32)

    def bas(f):  # bas jingkat (tuba lembut)
        n = int(SR * 0.2)
        t = np.arange(n) / SR
        x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t)
        return (x * np.exp(-t * 11) * np.minimum(1, t / 0.01)).astype(np.float32)

    def lonceng(f):
        n = int(SR * 0.5)
        t = np.arange(n) / SR
        return ((np.sin(2 * np.pi * f * 4 * t) + 0.25 * np.sin(2 * np.pi * f * 8 * t)) * np.exp(-t * 7)).astype(np.float32)

    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        prog = mayor if t >= mayor_dari else minor
        ch = prog[k % 4]
        for b in range(8):
            tb = t + b * beat / 2
            if tb >= total:
                break
            nada = ch[mel[(b + k) % 8]] * 2
            if b % 2 == 0 or inten > 0.65:
                E.put(m, pizz(nada, 0.6 + 0.4 * inten), tb, 0.22, 0.3 if b % 2 else -0.3)
            if b in (0, 4):
                E.put(m, bas(ch[0] / 2), tb, 0.5)
            if b in (2, 6):
                E.put(m, bas(ch[2] / 2), tb, 0.32)
            if inten > 0.8 and b == 7:
                E.put(m, lonceng(ch[1]), tb, 0.08, 0.2)
        k += 1
        t += beat * 4
    return m


MAYOR = LS[22] - 0.2
IP_T = [0, LS[3], LS[7], LS[8], LS[10], LS[12], LS[15], LS[17], LS[20], LS[22], TOTAL]
IP_V = [0.6, 0.65, 0.8, 0.5, 0.75, 0.9, 0.95, 1.0, 1.0, 0.6, 0.7]
mus = musik(TOTAL, IP_T, IP_V, MAYOR)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.35 * np.clip(env * 3, 0, 1)
# rem musik singkat sebelum "Oke." (belokan) dan sebelum "Ini mobil saya!"
stop = np.ones(len(out), np.float32)
for tt in (LS[8], LS[17]):
    a, b = int((tt - 0.45) * SR), int(tt * SR)
    stop[a:b] = np.linspace(1, 0.15, b - a)
    c = int((tt + 0.5) * SR)
    stop[b:c] = np.linspace(0.15, 1, c - b)
out[: len(mus)] += mus * (0.28 * duck[: len(mus), None] * stop[: len(mus), None])

# ---------------------------------------------------------------- suasana gang perumahan
E.bed(out, kit("jangkrik", dur=LS[2] + 0.5), 0, LS[2] + 0.3, 0.10, fade=0.5)            # malam
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.05, fade=0.6)
E.bed(out, kit("keramaian", dur=LS[22] - LS[12]), LS[12], LS[22], 0.07, fade=0.8)         # warga kumpul
E.bed(out, kit("keramaian", dur=2.4), LS[20], LS[20] + 2.4, 0.22, fade=0.3)               # satu gang ketawa

# ---------------------------------------------------------------- swoosh kamera per kalimat
for i, t in enumerate(LS):
    if i not in (4, 9, 17, 19, 25):
        E.put(out, kit("swoosh"), t - 0.06, 0.22, -0.4 if i % 2 else 0.4)

# 0 mobil parkir malam: mesin mati, rem tangan, pintu
E.put(out, kit("mesin", dur=1.2), 0.0, 0.18)
E.put(out, kit("logam_berderit"), wsec(0, 4), 0.15)
E.put(out, kit("pintu"), wsec(0, 7), 0.3)
# 1 mobil baru: kilau
E.put(out, kit("tik"), wsec(1, 1), 0.25)
E.put(out, kit("boing"), wsec(1, 4), 0.2)
# 2 pagi: motor kekunci — gerbang mentok
E.put(out, kit("mesin", dur=1.0), LS[2] + 0.1, 0.18)
# motor mentok gerbang 3× (sinkron MOTOR_TABRAK di kamera.ts: wf(2,3), wf(2,4), wf(2,6)+7)
for t, g in ((wsec(2, 3), 0.3), (wsec(2, 4), 0.32), (wsec(2, 6) + 7 / FPS, 0.34)):
    E.put(out, kit("gedebuk"), t, g)
    E.put(out, kit("logam_berderit"), t + 0.02, g * 0.8)
# 3 tegur → nyengir
E.put(out, kit("pop"), wsec(3, 4), 0.2)
# 4 "Santai, Mas"
E.put(out, kit("pop"), LS[4] + 0.05, 0.25)
# 5 Perda: kertas
E.put(out, kit("kertas"), wsec(5, 3), 0.3)
E.put(out, kit("hud"), wsec(5, 4), 0.2)
# 6 ketawa: "Perda apaan?"
E.put(out, kit("boing"), wsec(6, 2), 0.25)
E.put(out, kit("kertas"), wsec(6, 3), 0.2)
# 7 tiga hari: tik-tik jam + daun
for j in range(3):
    E.put(out, kit("tik"), wsec(7, 6) + j * 0.22, 0.25)
E.put(out, kit("rustle"), wsec(7, 4), 0.15)
# 8 "Oke." belokan
E.put(out, kit("sub_drop"), LS[8], 0.25)
# 9 fasilitas umum
E.put(out, kit("pop"), wsec(9, 7), 0.25)
# 10 grup WhatsApp: notifikasi
E.put(out, kit("bip"), wsec(10, 5), 0.25)
E.put(out, kit("bip"), wsec(10, 5) + 0.14, 0.2)
# 11 pesan terkirim + balasan bertubi
for j in range(5):
    E.put(out, kit("bip"), wsec(11, 7) + 0.2 + j * 0.17, 0.14, (j % 2 - 0.5) * 0.5)
# 12 sangkar burung: logam + kicau
E.put(out, kit("logam_berderit"), wsec(12, 5), 0.2)
E.put(out, kit("kicau_burung"), wsec(12, 7), 0.25)
# 13 tampah kerupuk
E.put(out, kit("rustle"), wsec(13, 3), 0.25)
E.put(out, kit("kertas"), wsec(13, 5), 0.2)
# 14 anak-anak main kelereng
for j in range(4):
    E.put(out, kit("denting"), wsec(14, 4) + j * 0.2, 0.18, (j - 1.5) * 0.4)
# 15 tetangga keluar, pintu, buru-buru
E.put(out, kit("pintu"), wsec(15, 3), 0.35)
for j in range(5):
    E.put(out, kit("langkah"), wsec(15, 6) + j * 0.2, 0.25)
# 16 pucat
E.put(out, kit("sub_drop"), wsec(16, 1), 0.3)
E.put(out, kit("sengat"), wsec(16, 1) + 0.05, 0.15)
# 17 teriak
E.put(out, kit("pukul"), wsec(17, 2), 0.25)
# 18 "kerupuknya belum kering"
E.put(out, kit("pop"), wsec(18, 4), 0.25)
# 19 "Kan jalan milik negara."
E.put(out, kit("boing"), wsec(19, 6), 0.3)
# 20 satu gang ketawa
E.put(out, kit("pop"), LS[20] + 0.1, 0.2)
# 21 nunggu kering → kondangan bubar
for j in range(4):
    E.put(out, kit("tik"), wsec(21, 2) + j * 0.25, 0.22)
E.put(out, kit("decit"), wsec(21, 8), 0.2)
# 22 pindah garasi sewaan
E.put(out, kit("mesin", dur=1.4), LS[22] + 0.2, 0.18)
E.put(out, kit("pintu"), wsec(22, 6), 0.25)
# 23 ngopi
E.put(out, kit("tuang_air"), wsec(23, 5), 0.25)
E.put(out, kit("teguk"), wsec(23, 6) + 0.2, 0.25)
# 24-25 pesan moral
E.put(out, kit("gong"), wsec(25, 6), 0.18)
# 26 ajakan
E.put(out, kit("pop"), wsec(26, 4), 0.25)
E.put(out, kit("boing"), TOTAL - 0.6, 0.25)

# ---------------------------------------------------------------- SFX aksi tokoh: frame kontak dari data/aksi_events.json
AKSI_SFX = {
    "palu": [("ketuk_kayu", 0.3, {})],
    "sreng": [("desis", 0.15, {})],
    "mendarat": [("gedebuk", 0.3, {})],
}
evp = os.path.join(D, "aksi_events.json")
if os.path.exists(evp):
    for ev in json.load(open(evp)):
        for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
            E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/mobil_jemuran_mentah.wav")
from scipy.io import wavfile  # noqa: E402

wavfile.write(tmp, SR, (out / max(np.abs(out).max(), 1e-6) * 0.95 * 32767).astype(np.int16))
dst = os.path.join(ROOT, "public/audio/mobil_jemuran_master.mp3")
ukur = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(ukur[ukur.rindex("{"):])
lf = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},alimiter=limit=0.84:level=false"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", lf, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("master:", dst, f"{TOTAL:.1f} dtk")

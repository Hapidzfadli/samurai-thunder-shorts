"""Audio Short "Gimana kalo semua orang Indonesia lompat bareng?" (komedi eskalasi, ±86 dtk, 30 fps).

  python3 scripts/audio/build_lompat_bareng.py [--timing]
Masukan : src/videos/lompat-bareng/data/voice.json + public/audio/lompat_bareng_voice.wav
          (narasi ElevenLabs "Hary" APA ADANYA lewat scripts/audio/eleven_ke_voice.py: tanpa percepatan & tanpa merapatkan jeda)
Keluaran: src/videos/lompat-bareng/data/timing.json, public/audio/lompat_bareng_master.mp3 (-14 LUFS)
          narasi + musik komedi terus (ducking ringan) + suasana kampung + SFX padat ±1/dtk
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
D = os.path.join(ROOT, "src/videos/lompat-bareng/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 1.3  # musik penutup setelah kalimat terakhir

# ---------------------------------------------------------------- linimasa kata naskah (ejaan benar)
raw = E.load_wav(os.path.join(ROOT, "public/audio/lompat_bareng_voice.wav"))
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


# ---------------------------------------------------------------- musik komedi: petik staccato + bas bouncy + kendang ringan, mayor 116 bpm
def musik(total: float, ip_t, ip_v) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 116.0
    prog = [(261.63, 329.63, 392.0), (220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (196.0, 246.94, 293.66)]  # C Am F G
    mel = [0, 2, 1, 2, 0, 1, 2, 1]

    def petik(f, d=0.22, g=1.0):
        n = int(SR * d)
        t = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t) + 0.12 * np.sin(2 * np.pi * f * 3 * t)) * np.exp(-t * 16)
        return (x * np.minimum(1, t / 0.003) * g).astype(np.float32)

    def bas(f):
        n = int(SR * 0.28)
        t = np.arange(n) / SR
        return (np.sin(2 * np.pi * f * t) * np.exp(-t * 9) * np.minimum(1, t / 0.006)).astype(np.float32)

    def kendang(hi: bool, seed: int):
        n = int(SR * 0.16)
        t = np.arange(n) / SR
        f0 = 260 if hi else 120
        x = np.sin(2 * np.pi * (f0 + 90 * np.exp(-t * 40)) * t) * np.exp(-t * (28 if hi else 18))
        x += np.random.default_rng(seed).normal(0, 1, n) * np.exp(-t * 60) * 0.15
        return x.astype(np.float32)

    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        ch = prog[k % 4]
        for b in range(8):  # seperdelapan
            tb = t + b * beat / 2
            if tb >= total:
                break
            nada = ch[mel[(b + k) % 8]] * (2 if b % 4 == 3 else 1)
            E.put(m, petik(nada, g=0.55 + 0.45 * inten), tb, 0.22, 0.3 if b % 2 else -0.3)
            if b % 2 == 0:
                E.put(m, bas(ch[0] / 2 if b % 4 == 0 else ch[2] / 2), tb, 0.42 * (0.6 + 0.4 * inten))
            if inten > 0.35:
                E.put(m, kendang(b % 4 == 2, k * 8 + b), tb, 0.16 * inten, -0.15)
        k += 1
        t += beat * 4
    return m


# intensitas: hook ceria → naik di eskalasi → turun saat sains → naik lagi di payoff
IP_T = [0, LS[2], LS[3], LS[8], LS[12], LS[15], LS[19], LS[20], LS[24], TOTAL]
IP_V = [0.55, 0.7, 0.75, 0.85, 1.0, 0.35, 0.5, 0.6, 1.0, 0.8]
mus = musik(TOTAL, IP_T, IP_V)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.35 * np.clip(env * 3, 0, 1)
# jeda musik singkat (rem tangan) tepat sebelum "Ternyata" = jeda dramatis pembalikan
stop = np.ones(len(out), np.float32)
a, b = int((LS[22] - 0.5) * SR), int(LS[22] * SR)
stop[a:b] = np.linspace(1, 0.15, b - a)
out[: len(mus)] += mus * (0.30 * duck[: len(mus), None] * stop[: len(mus), None])

# ---------------------------------------------------------------- suasana kampung sore
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.06, fade=0.6)
E.bed(out, kit("keramaian", dur=LS[12] - LS[2]), LS[2] - 0.2, LS[12], 0.12, fade=0.8)
E.bed(out, kit("mesin", dur=LS[14] - LS[12]), LS[12] - 0.2, LS[14], 0.10, fade=0.5)  # dengung kabin pesawat
E.bed(out, kit("ruang", dur=LS[24] - LS[20]), LS[20], LS[24], 0.08, fade=0.5)

# ---------------------------------------------------------------- SFX per kalimat (swoosh kamera) + gag
for i, t in enumerate(LS):
    if i not in (5, 16, 20):
        E.put(out, kit("swoosh"), t - 0.06, 0.26, -0.4 if i % 2 else 0.4)


def lompat(t: float, g: float = 0.4, banyak: bool = False):
    """tolak (whoosh ringan) → mendarat 0,55 dtk kemudian (gedebuk)"""
    E.put(out, kit("boing"), t, g * 0.5)
    E.put(out, kit("gedebuk"), t + 0.55, g)
    if banyak:
        for j in range(5):
            E.put(out, kit("gedebuk"), t + 0.5 + j * 0.035, g * 0.45, (j - 2) * 0.3)


lompat(0.05, 0.45)                       # frame 0: Bayu sudah melayang
lompat(wsec(0, 2), 0.4)                   # "lompat sendirian"
E.put(out, kit("decit"), LS[0] + 1.2, 0.18)
lompat(wsec(1, 3), 0.5, banyak=True)      # "satu negara lompat"
E.put(out, kit("sub_drop"), wsec(1, 5), 0.3)  # "geser"
E.put(out, kit("pop"), wsec(2, 5), 0.3)
E.put(out, kit("hud"), LS[3] + 0.1, 0.3)  # angka 284 juta
E.put(out, kit("tik"), LS[3] + 0.6, 0.2)
E.put(out, kit("tik"), LS[3] + 1.0, 0.2)
E.put(out, kit("bip"), wsec(4, 2), 0.25)  # TV menyala
for k in range(3):
    E.put(out, kit("bip"), wsec(5, k), 0.35)   # tiga, dua, satu
lompat(wsec(5, 3), 0.55, banyak=True)          # lompat!
E.put(out, kit("tik"), wsec(6, 3), 0.25)       # jam dinding
E.put(out, kit("tik"), wsec(6, 4), 0.25)
E.put(out, kit("gong"), wsec(6, 5), 0.18)
lompat(LS[7] + 0.1, 0.35, banyak=True)         # Papua lompat
E.put(out, kit("denting"), wsec(7, 4), 0.3)    # sendok Jakarta sarapan
E.put(out, kit("telan"), wsec(7, 5), 0.3)
E.put(out, kit("bip"), wsec(8, 4), 0.3)        # LIVE
E.put(out, kit("statis_naik"), wsec(9, 2), 0.18)  # sinyal tersendat
E.put(out, kit("tik"), wsec(9, 5), 0.2)
E.put(out, kit("tik"), wsec(9, 5) + 0.35, 0.2)
lompat(LS[10], 0.4, banyak=True)               # separuh mendarat
E.put(out, kit("decit"), wsec(10, 4), 0.2)     # separuh jongkok
E.put(out, kit("klakson"), LS[10] + 1.6, 0.08)
E.put(out, kit("bip"), LS[11] + 2.2, 0.2)      # toa "tes"
E.put(out, kit("mesin"), LS[12], 0.18)
lompat(wsec(12, 3), 0.3)
E.put(out, kit("pukul"), wsec(13, 1) + 0.05, 0.5)   # kejedot
E.put(out, kit("denting"), wsec(13, 1) + 0.1, 0.25)
E.put(out, kit("pop"), wsec(14, 1), 0.2)
lompat(LS[14] + 0.3, 0.3, banyak=True)         # semua lompat, ayam diam
E.put(out, kit("tik"), wsec(14, 5), 0.25)
E.put(out, kit("melesat"), LS[15], 0.35)       # kamera naik tinggi
E.put(out, kit("hud"), wsec(16, 3), 0.3)       # lup proton
E.put(out, kit("denting"), wsec(16, 4), 0.25)
lompat(wsec(17, 2) - 0.75, 0.5, banyak=True)    # semua mendarat di kata "mendarat" → debu
E.put(out, kit("sub_drop"), wsec(17, 2) - 0.2, 0.35)
E.put(out, kit("pop"), wsec(18, 4), 0.2)       # angka TNT
E.put(out, kit("denting"), LS[19] + 0.4, 0.2)  # gelas bergetar
E.put(out, kit("denting"), LS[19] + 0.7, 0.15)
E.put(out, kit("denting"), wsec(19, 6), 0.18)
for j in range(4):                              # HP berdering
    E.put(out, kit("bip"), LS[20] + 0.2 + j * 0.28, 0.32)
E.put(out, kit("decit"), wsec(20, 5), 0.2)     # kaget
E.put(out, kit("telan"), LS[21] + 0.9, 0.3)  # "siap dimarahin" (gulp)
E.put(out, kit("pop"), wsec(22, 0) + 0.1, 0.3)  # "Ternyata"
E.put(out, kit("hud"), wsec(23, 2), 0.3)        # sensor
for j in range(6):
    E.put(out, kit("tik"), wsec(23, 3) + j * 0.12, 0.14)  # pena seismograf
E.put(out, kit("gong"), wsec(24, 2), 0.3)       # resmi
E.put(out, kit("pop"), wsec(24, 3), 0.3)
E.put(out, kit("pop"), wsec(24, 3) + 0.15, 0.25)
E.put(out, kit("keramaian", dur=2.5), wsec(24, 2), 0.25)  # sorak warga
E.put(out, kit("tik"), wsec(25, 2), 0.25)       # ayam masih diam
E.put(out, kit("swoosh"), LS[26] + 1.2, 0.2)
E.put(out, kit("boing"), TOTAL - 0.55, 0.35)    # ayam akhirnya lompat kecil (gag penutup)

# ---------------------------------------------------------------- SFX aksi tokoh: frame kontak dari data/aksi_events.json
AKSI_SFX = {
    "mendarat": [("gedebuk", 0.3, {})],
    "palu": [("ketuk_kayu", 0.4, {}), ("pukul", 0.2, {})],
}
evp = os.path.join(D, "aksi_events.json")
if os.path.exists(evp):
    for ev in json.load(open(evp)):
        for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
            E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/lompat_bareng_mentah.wav")
from scipy.io import wavfile  # noqa: E402

wavfile.write(tmp, SR, (out / max(np.abs(out).max(), 1e-6) * 0.95 * 32767).astype(np.int16))
dst = os.path.join(ROOT, "public/audio/lompat_bareng_master.mp3")
ukur = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(ukur[ukur.rindex("{"):])
lf = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", lf, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("master:", dst, f"{TOTAL:.1f} dtk")

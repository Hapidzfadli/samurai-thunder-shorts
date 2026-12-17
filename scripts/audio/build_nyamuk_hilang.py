"""Audio Short "Gimana kalo semua nyamuk hilang dalam 1 detik?" — Nyamuk Hilang (komedi eskalasi, ±60 dtk, 30 fps).

  python3 scripts/audio/build_nyamuk_hilang.py [--timing]
Masukan : src/videos/nyamuk-hilang/data/voice.json + public/audio/nyamuk_hilang_voice.wav
          (narasi ElevenLabs eleven_v4 APA ADANYA lewat scripts/audio/eleven_ke_voice.py)
Keluaran: src/videos/nyamuk-hilang/data/timing.json, public/audio/nyamuk_hilang_master.mp3 (-14 LUFS)
          narasi + musik komedi marimba/bas terus (ducking ringan) + suasana kampung + SFX padat ±1/dtk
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
D = os.path.join(ROOT, "src/videos/nyamuk-hilang/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 1.4

# ---------------------------------------------------------------- linimasa kata naskah (ejaan benar)
raw = E.load_wav(os.path.join(ROOT, "public/audio/nyamuk_hilang_voice.wav"))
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
timing = {
    "fps": FPS,
    "total": NF,
    "anchors": [[0, 0], [NF, NF]],
    "lineStarts": line_starts,
    "sceneStarts": scene_starts,
    "words": words,
}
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


# ---------------------------------------------------------------- SFX khusus dengung nyamuk & monster
def sfx_dengung(dur=1.2, freq=520.0, vol=0.22):
    n = int(SR * dur)
    t = np.arange(n) / SR
    vib = freq + 28.0 * np.sin(2 * np.pi * 4.5 * t)
    ph = 2 * np.pi * np.cumsum(vib) / SR
    x = (np.sin(ph) * 0.5 + np.sin(2 * ph) * 0.35 + np.sin(3 * ph) * 0.2)
    env = np.minimum(1.0, t / 0.08) * np.minimum(1.0, (dur - t) / 0.12)
    return (x * env * vol).astype(np.float32)


# ---------------------------------------------------------------- musik komedi marimba + bas pizzicato (116 bpm)
def musik(total: float, ip_t, ip_v, malam: tuple, tegang: tuple) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 116.0
    prog_cerah = [(261.63, 329.63, 392.0), (220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (196.0, 246.94, 293.66)]  # C Am F G
    prog_tegang = [(220.0, 261.63, 329.63), (196.0, 233.08, 293.66), (174.61, 220.0, 261.63), (164.81, 207.65, 246.94)]  # Am Gm F E
    mel = [0, 2, 1, 2, 0, 1, 2, 1]
    rng = np.random.default_rng(19)

    def marimba(f, d=0.22, g=1.0):
        n = int(SR * d)
        t = np.arange(n) / SR
        x = np.sin(2 * np.pi * f * t) + 0.28 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 28)
        x *= np.minimum(1, t / 0.005) * np.exp(-t * 11)
        return (x * 0.55 * g).astype(np.float32)

    def pizz(f):
        n = int(SR * 0.26)
        t = np.arange(n) / SR
        return ((np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 9) * np.minimum(1, t / 0.006)).astype(np.float32)

    def shaker(g=1.0):
        n = int(SR * 0.06)
        t = np.arange(n) / SR
        x = rng.normal(0, 1, n) * np.exp(-t * 55)
        return (E.hp(x, 4500) * 0.14 * g).astype(np.float32)

    def celesta(f):
        n = int(SR * 0.55)
        t = np.arange(n) / SR
        return ((np.sin(2 * np.pi * f * 2 * t) + 0.25 * np.sin(2 * np.pi * f * 4 * t)) * np.exp(-t * 5.5)).astype(np.float32)

    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        is_malam = malam[0] <= t < malam[1]
        is_tegang = tegang[0] <= t < tegang[1]
        ch = (prog_tegang if is_tegang else prog_cerah)[k % 4]
        for b in range(8):
            tb = t + b * beat / 2
            if tb >= total:
                break
            if is_malam:
                if b % 2 == 0:
                    E.put(m, celesta(ch[mel[(b + k) % 8]]), tb, 0.14, 0.3 if b % 4 else -0.3)
                if b == 0:
                    E.put(m, pizz(ch[0] / 2), tb, 0.28)
                continue
            nada = ch[mel[(b + k) % 8]] * (2.0 if inten > 0.85 and b % 4 == 0 else 1.0)
            if b % 2 == 0 or inten > 0.68:
                E.put(m, marimba(nada, g=0.55 + 0.45 * inten), tb, 0.24, 0.25 if b % 2 else -0.25)
            if b % 2 == 0:
                E.put(m, pizz(ch[0] / 2 if b % 4 == 0 else ch[2] / 4), tb, 0.44)
            if b in (2, 6) or (inten > 0.78 and b % 2 == 1):
                E.put(m, shaker(0.6 + 0.5 * inten), tb, 0.22, -0.2 if b % 2 else 0.2)
        k += 1
        t += beat * 4
    return m


MALAM = (LS[3] - 0.15, LS[4] - 0.15)
TEGANG = (LS[8] - 0.2, LS[18] - 0.1)
IP_T = [0, LS[2], LS[3], LS[5], LS[8], LS[13], LS[14], LS[17], LS[19], TOTAL]
IP_V = [0.7, 0.85, 0.5, 0.8, 0.6, 0.7, 0.85, 1.0, 1.0, 0.75]
mus = musik(TOTAL, IP_T, IP_V, MALAM, TEGANG)[: len(out)]

env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.34 * np.clip(env * 3, 0, 1)
# rem musik singkat sebelum "Eh, ilmuwan dateng..." (pembalikan)
stop = np.ones(len(out), np.float32)
a, b = max(0, int((LS[14] - 0.4) * SR)), int(LS[14] * SR)
if b > a:
    stop[a:b] = np.linspace(1, 0.15, b - a)
out[: len(mus)] += mus * (0.30 * duck[: len(mus), None] * stop[: len(mus), None])

# ---------------------------------------------------------------- suasana kampung & malam
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.06, fade=0.5)
E.bed(out, kit("jangkrik", dur=max(0.8, MALAM[1] - MALAM[0])), MALAM[0], MALAM[1], 0.14, fade=0.35)
E.bed(out, kit("keramaian", dur=max(1.0, LS[8] - LS[7])), LS[7], LS[8], 0.12, fade=0.3)

# ---------------------------------------------------------------- swoosh kamera per kalimat
for i, t in enumerate(LS):
    if i not in (0, 6, 12, 20):
        E.put(out, kit("swoosh"), max(0.0, t - 0.06), 0.24, -0.35 if i % 2 else 0.35)

# 0 hook: dengung nyamuk + tepuk keras + sub drop tipis
E.put(out, sfx_dengung(0.95, 560, 0.28), 0.0, 0.9, -0.3)
E.put(out, kit("pukul"), wsec(0, 1), 0.55)
E.put(out, kit("sub_drop"), wsec(0, 1), 0.25)
# 1 semua musnah: poof hilang serentak
E.put(out, kit("pop"), wsec(1, 2), 0.32)
E.put(out, kit("uap_sapu"), wsec(1, 2) + 0.08, 0.22)
# 2 gimana kalo sedetik: denting + gong ringan
E.put(out, kit("hud"), wsec(2, 4), 0.28)
E.put(out, kit("gong"), wsec(2, 5), 0.22)
# 3 malam pertama tidur nyenyak
E.put(out, kit("denting"), wsec(3, 5), 0.25)
# 4 raket lempar ke tong sampah
E.put(out, kit("melesat"), wsec(4, 3) - 0.06, 0.26)
E.put(out, kit("logam_berderit"), wsec(4, 4), 0.30)
E.put(out, kit("gedebuk"), wsec(4, 5), 0.32)
# 5 warung obat nyamuk tutup
E.put(out, kit("pintu"), wsec(5, 4), 0.35)
E.put(out, kit("boing"), wsec(5, 5), 0.25)
# 6 DBD & malaria tamat -> 7 700 ribu nyawa
E.put(out, kit("tik"), wsec(6, 4), 0.24)
E.put(out, kit("denting"), wsec(7, 3), 0.30)
E.put(out, kit("pop"), wsec(7, 4), 0.28)
# 8 kolam sepi
E.put(out, kit("tuang_air"), wsec(8, 4), 0.16)
# 9 pakan ikan & katak
E.put(out, kit("pop"), wsec(9, 4), 0.24)
E.put(out, kit("boing"), wsec(9, 6), 0.22)
# 10 burung & kelelawar kelaparan
E.put(out, kit("rustle"), wsec(10, 0), 0.26)
E.put(out, kit("decit"), wsec(10, 4), 0.20)
# 11 nyamuk jantan minum nektar
E.put(out, sfx_dengung(0.75, 480, 0.18), wsec(11, 1), 0.7, 0.25)
E.put(out, kit("denting"), wsec(11, 4), 0.24)
# 12 bunga liar kehilangan tukang kawinnya
E.put(out, kit("rustle"), wsec(12, 2), 0.24)
# 13 kamu mikir untung besar
E.put(out, kit("pop"), wsec(13, 5), 0.28)
# 14 ilmuwan dateng bawa kabar ngeselin
E.put(out, kit("langkah"), wsec(14, 1), 0.32)
E.put(out, kit("langkah"), wsec(14, 2), 0.32)
E.put(out, kit("gong"), wsec(14, 4), 0.24)
# 15 3500 jenis vs 40
E.put(out, kit("hud"), wsec(15, 2), 0.26)
E.put(out, kit("bip"), wsec(15, 9), 0.32)
# 16 serangga penggigit lain ngisi: dengung bass berat!
E.put(out, sfx_dengung(1.6, 175, 0.32), wsec(16, 4), 0.9, -0.3)
# 17 lebih gede, gigitan lebih perih: sengat + sub_drop + kaget!
E.put(out, sfx_dengung(1.1, 160, 0.35), wsec(17, 0), 0.95, 0.25)
E.put(out, kit("sengat"), wsec(17, 5), 0.45)
E.put(out, kit("pukul"), wsec(17, 5), 0.40)
E.put(out, kit("sub_drop"), wsec(17, 5), 0.35)
# 18 korek sampah cari raket lagi
E.put(out, kit("rustle"), wsec(18, 2), 0.35)
E.put(out, kit("logam_berderit"), wsec(18, 3), 0.28)
E.put(out, kit("pop"), wsec(18, 5), 0.32)
# 19 monster baru: lari kocar-kacir
E.put(out, sfx_dengung(2.0, 170, 0.28), LS[19], 0.85, 0.0)
for j in range(6):
    E.put(out, kit("langkah"), LS[19] + 0.15 + j * 0.26, 0.30, (j % 2 - 0.5) * 0.5)
E.put(out, kit("gong"), wsec(19, 5), 0.26)
# 20 penutup komentar
E.put(out, kit("pop"), wsec(20, 1), 0.24)
E.put(out, kit("pop"), wsec(20, 4), 0.24)
E.put(out, kit("denting"), TOTAL - 0.65, 0.28)

# ---------------------------------------------------------------- SFX aksi tokoh dari data/aksi_events.json
AKSI_SFX = {
    "tepuk": [("pukul", 0.35, {})],
    "lempar": [("melesat", 0.25, {})],
    "ambil": [("pop", 0.25, {})],
    "mendarat": [("gedebuk", 0.25, {})],
}
evp = os.path.join(D, "aksi_events.json")
if os.path.exists(evp):
    for ev in json.load(open(evp)):
        for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
            E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/nyamuk_hilang_mentah.wav")
from scipy.io import wavfile  # noqa: E402

wavfile.write(tmp, SR, (out / max(np.abs(out).max(), 1e-6) * 0.95 * 32767).astype(np.int16))
dst = os.path.join(ROOT, "public/audio/nyamuk_hilang_master.mp3")
ukur = subprocess.run(
    ["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
    capture_output=True,
    text=True,
).stderr
m = json.loads(ukur[ukur.rindex("{") :])
lf = (
    f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
    f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},"
    "alimiter=limit=0.84:level=false"
)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", lf, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("master:", dst, f"{TOTAL:.1f} dtk")

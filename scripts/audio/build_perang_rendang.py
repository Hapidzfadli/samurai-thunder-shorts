"""Audio Short "Gimana kalo Indonesia perang lawan Malaysia?" — Perang Rendang (komedi eskalasi, ±67 dtk, 30 fps).

  python3 scripts/audio/build_perang_rendang.py [--timing]
Masukan : src/videos/perang-rendang/data/voice.json + public/audio/perang_rendang_voice.wav
          (narasi ElevenLabs "Hary" APA ADANYA lewat scripts/audio/eleven_ke_voice.py)
Keluaran: src/videos/perang-rendang/data/timing.json, public/audio/perang_rendang_master.mp3 (-14 LUFS)
          narasi + musik mars komedi terus (ducking ringan) + suasana perbatasan + SFX padat ±1/dtk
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
D = os.path.join(ROOT, "src/videos/perang-rendang/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 1.3

# ---------------------------------------------------------------- linimasa kata naskah (ejaan benar)
raw = E.load_wav(os.path.join(ROOT, "public/audio/perang_rendang_voice.wav"))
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


# ---------------------------------------------------------------- musik: mars komedi (snare + bas oom-pah + tiup kotak), 112 bpm
def musik(total: float, ip_t, ip_v, malam: tuple) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 112.0
    prog = [(196.0, 246.94, 293.66), (261.63, 329.63, 392.0), (196.0, 246.94, 293.66), (293.66, 369.99, 440.0)]  # G C G D
    mel = [2, 1, 0, 1, 2, 2, 2, 1]
    rng = np.random.default_rng(7)

    def tiup(f, d=0.18, g=1.0):  # "terompet" kotak lembut
        n = int(SR * d)
        t = np.arange(n) / SR
        x = np.zeros(n)
        for h in (1, 3, 5, 7):
            x += np.sin(2 * np.pi * f * h * t) / h
        x *= np.minimum(1, t / 0.012) * np.exp(-t * 7)
        return (x * 0.6 * g).astype(np.float32)

    def bas(f):
        n = int(SR * 0.24)
        t = np.arange(n) / SR
        return (np.sin(2 * np.pi * f * t) * np.exp(-t * 10) * np.minimum(1, t / 0.006)).astype(np.float32)

    def snare(g=1.0):
        n = int(SR * 0.12)
        t = np.arange(n) / SR
        x = rng.normal(0, 1, n) * np.exp(-t * 38) * 0.7 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.4
        return (x * g).astype(np.float32)

    def celesta(f):  # malam: lonceng lembut
        n = int(SR * 0.6)
        t = np.arange(n) / SR
        return ((np.sin(2 * np.pi * f * 2 * t) + 0.3 * np.sin(2 * np.pi * f * 4 * t)) * np.exp(-t * 5)).astype(np.float32)

    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        is_malam = malam[0] <= t < malam[1]
        ch = prog[k % 4]
        for b in range(8):
            tb = t + b * beat / 2
            if tb >= total:
                break
            if is_malam:
                if b % 2 == 0:
                    E.put(m, celesta(ch[mel[(b + k) % 8]]), tb, 0.12, 0.3 if b % 4 else -0.3)
                if b == 0:
                    E.put(m, bas(ch[0] / 2), tb, 0.3)
                continue
            nada = ch[mel[(b + k) % 8]]
            if b % 2 == 0 or inten > 0.7:
                E.put(m, tiup(nada, g=0.5 + 0.5 * inten), tb, 0.2, 0.25 if b % 2 else -0.25)
            if b % 2 == 0:
                E.put(m, bas(ch[0] / 2 if b % 4 == 0 else ch[2] / 4), tb, 0.45)
            # snare mars: ketukan 2 & 4 + gulungan tiap akhir birama saat intens
            if b in (2, 6):
                E.put(m, snare(), tb, 0.16 * (0.5 + 0.5 * inten))
            if inten > 0.75 and b == 7:
                for r in range(4):
                    E.put(m, snare(0.6), tb + r * beat / 8, 0.1)
        k += 1
        t += beat * 4
    return m


MALAM = (LS[12] - 0.2, LS[16] - 0.3)
IP_T = [0, LS[2], LS[3], LS[4], LS[7], LS[11], LS[16], LS[18], LS[19], LS[21], TOTAL]
IP_V = [0.6, 0.7, 0.8, 1.0, 0.7, 0.85, 0.6, 0.75, 1.0, 1.0, 0.8]
mus = musik(TOTAL, IP_T, IP_V, MALAM)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.35 * np.clip(env * 3, 0, 1)
# rem musik singkat sebelum "Tapi mejanya…" (pembalikan)
stop = np.ones(len(out), np.float32)
a, b = int((LS[17] - 0.45) * SR), int(LS[17] * SR)
stop[a:b] = np.linspace(1, 0.15, b - a)
out[: len(mus)] += mus * (0.30 * duck[: len(mus), None] * stop[: len(mus), None])

# ---------------------------------------------------------------- suasana perbatasan
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.06, fade=0.6)
E.bed(out, kit("mesin", dur=LS[3] - LS[1]), LS[1] - 0.2, LS[3], 0.10, fade=0.5)            # tank idle
E.bed(out, kit("jangkrik", dur=MALAM[1] - MALAM[0]), MALAM[0], MALAM[1], 0.12, fade=0.6)
E.bed(out, kit("api_berderak", dur=LS[16] - LS[12]), LS[12], LS[16], 0.13, fade=0.5)
E.bed(out, kit("keramaian", dur=LS[13 + 1] - LS[13]), LS[13], LS[14] + 0.6, 0.12, fade=0.4)  # debat
E.bed(out, kit("keramaian", dur=TOTAL - LS[19]), LS[19], TOTAL, 0.10, fade=0.8)           # stadion

# ---------------------------------------------------------------- swoosh kamera per kalimat
for i, t in enumerate(LS):
    if i not in (5, 17, 20):
        E.put(out, kit("swoosh"), t - 0.06, 0.24, -0.4 if i % 2 else 0.4)

# 0 tetangga rebutan pagar (frame 0 sudah tarik-menarik)
E.put(out, kit("logam_berderit"), 0.05, 0.25)
E.put(out, kit("decit"), 0.6, 0.15)
E.put(out, kit("logam_berderit"), wsec(0, 5), 0.3)
E.put(out, kit("pop"), wsec(0, 6), 0.2)
# 1 tank: putar turret, tembakan asap konyol
E.put(out, kit("truk_tiba"), LS[1] + 0.1, 0.25)
E.put(out, kit("logam_berderit"), wsec(1, 3), 0.2)
E.put(out, kit("sub_drop"), wsec(1, 6), 0.4)
E.put(out, kit("pop"), wsec(1, 6) + 0.05, 0.35)
# 2 judul VS
E.put(out, kit("hud"), wsec(2, 3), 0.3)
E.put(out, kit("gong"), wsec(2, 5), 0.25)
# 3 pasukan siap: derap langkah
for j in range(6):
    E.put(out, kit("langkah"), LS[3] + 0.15 + j * 0.27, 0.3, (j % 2 - 0.5) * 0.6)
E.put(out, kit("baut_lepas"), wsec(3, 4), 0.2)  # kokang
# 4 SERBU!
E.put(out, kit("keramaian", dur=1.2), wsec(4, 2), 0.3)
E.put(out, kit("melesat"), wsec(4, 2) - 0.1, 0.3)
# 5 seberang juga ngerti → 6 "Sabar, kejap!"
E.put(out, kit("tik"), wsec(5, 4), 0.25)
E.put(out, kit("rustle"), LS[6] + 0.1, 0.2)
E.put(out, kit("pop"), wsec(6, 2), 0.3)
E.put(out, kit("boing"), wsec(6, 4), 0.3)
# 7 kode Jawa halus: kertas
E.put(out, kit("kertas"), LS[7] + 0.2, 0.3)
E.put(out, kit("pop"), wsec(7, 4), 0.2)
# 8 pasukan sendiri bingung: tanda tanya pop-pop
for j in range(4):
    E.put(out, kit("pop"), wsec(8, 3) + j * 0.14, 0.2, (j - 1.5) * 0.4)
E.put(out, kit("decit"), wsec(8, 5), 0.18)
# 9 benteng karung pasir
for j in range(3):
    E.put(out, kit("pasir_tuang"), wsec(9, 3) + j * 0.45, 0.2)
    E.put(out, kit("gedebuk"), wsec(9, 3) + j * 0.45 + 0.2, 0.35)
# 10 ngintip: teropong
E.put(out, kit("tik"), wsec(10, 1), 0.25)
E.put(out, kit("ketuk_kayu"), wsec(10, 5) - 0.2, 0.3)   # sepupu memalu
E.put(out, kit("ketuk_kayu"), wsec(10, 5) + 0.1, 0.3)
E.put(out, kit("pop"), wsec(10, 6), 0.3)
# 11 "Lebaran pulang gak?"
E.put(out, kit("pop"), wsec(11, 3), 0.3)
E.put(out, kit("boing"), wsec(11, 5), 0.25)
# 12 malam, bau rendang melayang
E.put(out, kit("uap_sapu"), wsec(12, 3), 0.3)
E.put(out, kit("sengat"), wsec(12, 5), 0.15)
# 13 debat
E.put(out, kit("pop"), wsec(13, 2), 0.25)
E.put(out, kit("pop"), wsec(13, 6), 0.25)
# 14 makin panas → api dipakai masak
E.put(out, kit("desis"), wsec(14, 2), 0.3)
E.put(out, kit("api_berderak"), wsec(14, 4), 0.35)
# 15 duduk bawa piring
for j in range(4):
    E.put(out, kit("denting"), wsec(15, 5) + j * 0.16, 0.22, (j - 1.5) * 0.4)
# 16 jenderal datang (pagi)
E.put(out, kit("truk_tiba"), LS[16], 0.3)
E.put(out, kit("pintu"), wsec(16, 4), 0.3)
E.put(out, kit("langkah"), wsec(16, 5), 0.3)
# 17 meja penuh rendang + teh tarik
E.put(out, kit("tuang_air"), wsec(17, 6), 0.35)
E.put(out, kit("denting"), wsec(17, 7) + 0.2, 0.25)
E.put(out, kit("keramaian", dur=1.5), wsec(17, 3), 0.18)
# 18 diganti cara paling adil: peluit (bip tinggi)
E.put(out, kit("bip"), wsec(18, 5), 0.35)
E.put(out, kit("bip"), wsec(18, 5) + 0.18, 0.35)
# 19 penalti disiarkan
E.put(out, kit("kamera_jepret"), wsec(19, 3), 0.3)
# 20 skor seri: papan skor berputar
for j in range(8):
    E.put(out, kit("tik"), LS[20] + 0.2 + j * 0.13, 0.18)
E.put(out, kit("gong"), wsec(20, 5), 0.18)
# 21 payoff
E.put(out, kit("gong"), wsec(21, 2), 0.3)
E.put(out, kit("pop"), wsec(21, 3), 0.3)
E.put(out, kit("pop"), wsec(21, 3) + 0.15, 0.25)
E.put(out, kit("keramaian", dur=2.5), wsec(21, 2), 0.25)
# 22 ajakan
E.put(out, kit("pop"), wsec(22, 3), 0.25)
E.put(out, kit("boing"), TOTAL - 0.6, 0.3)

# ---------------------------------------------------------------- SFX aksi tokoh: frame kontak dari data/aksi_events.json
AKSI_SFX = {
    "tendang": [("pukul", 0.5, {}), ("sub_drop", 0.2, {})],
    "sreng": [("desis", 0.18, {})],
    "mendarat": [("gedebuk", 0.3, {})],
    "palu": [("ketuk_kayu", 0.35, {})],
}
evp = os.path.join(D, "aksi_events.json")
if os.path.exists(evp):
    for ev in json.load(open(evp)):
        for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
            E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/perang_rendang_mentah.wav")
from scipy.io import wavfile  # noqa: E402

wavfile.write(tmp, SR, (out / max(np.abs(out).max(), 1e-6) * 0.95 * 32767).astype(np.int16))
dst = os.path.join(ROOT, "public/audio/perang_rendang_master.mp3")
ukur = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(ukur[ukur.rindex("{"):])
lf = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},alimiter=limit=0.84:level=false"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", lf, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("master:", dst, f"{TOTAL:.1f} dtk")

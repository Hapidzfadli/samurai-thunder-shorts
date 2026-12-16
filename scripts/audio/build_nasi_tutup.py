"""Audio Short "Aturan Aneh Kampung: Kenapa Nasi Panas Dilarang Ditutup Rapat?" (misteri -> sains, ~98 dtk, 30 fps).

  python3 scripts/audio/build_nasi_tutup.py [--timing]
Masukan : src/videos/nasi-tutup/data/voice.json + public/audio/nasi_tutup_voice.wav
          (narasi ElevenLabs eleven_v3 tanpa atempo; 3 kalimat opsional dipotong utuh agar <= 100 dtk)
Keluaran: src/videos/nasi-tutup/data/timing.json, public/audio/nasi_tutup_master.mp3 (-14 LUFS)
          narasi + musik misteri pelog/pad (ducking ringan) + suasana pagi/hujan malam + SFX padat
"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402
from sfx_kit import kit  # noqa: E402

FPS = 30
SR = E.SR
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
D = os.path.join(ROOT, "src/videos/nasi-tutup/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 0.6

raw = E.load_wav(os.path.join(ROOT, "public/audio/nasi_tutup_voice.wav"))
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
NF = min(2990, int(round(TOTAL * FPS)))
TOTAL = NF / FPS
timing = {
    "fps": FPS,
    "total": NF,
    "anchors": [[0, 0], [NF, NF]],
    "lineStarts": line_starts,
    "sceneStarts": scene_starts,
    "words": words,
}
json.dump(timing, open(os.path.join(D, "timing.json"), "w"), indent=0, ensure_ascii=False)
print(f"timing.json: {len(line_starts)} baris, {len(words)} kata, total {TOTAL:.2f} dtk ({NF} frame)")
if "--timing" in sys.argv:
    sys.exit(0)

LS = [s / FPS for s in line_starts]
N_LINES = len(LS)


def ls_s(i: int) -> float:
    return LS[min(max(0, i), N_LINES - 1)]


out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(raw)] = raw[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.86
out[:, 0] += vo
out[:, 1] += vo


# ---------------------------------------------------------------- musik misteri kampung: pad minor + bas + bel pelog
def musik(total: float, ip_t, ip_v) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 78.0
    prog = [(110.0, 130.81, 164.81), (87.31, 110.0, 130.81), (73.42, 87.31, 110.0), (82.41, 103.83, 123.47)]
    bell = [440.0, 466.16, 523.25, 659.26, 698.46, 880.0, 932.33, 1046.5]

    def pad(fs, d):
        n = int(SR * d)
        t = np.arange(n) / SR
        x = sum(np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.2 * t)) + 0.28 * np.sin(2 * np.pi * f * 2.003 * t) for f in fs)
        env = np.minimum(1, t / 1.1) * np.minimum(1, (d - t) / 1.1)
        return E.lp((x * env / len(fs)).astype(np.float32), 1400)

    def pulse(f):
        n = int(SR * 0.48)
        t = np.arange(n) / SR
        return (np.sin(2 * np.pi * f * t) * np.exp(-t * 7.2) * np.minimum(1, t / 0.008)).astype(np.float32)

    def gong_bell(f):
        n = int(SR * 2.0)
        t = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.38 * np.sin(2 * np.pi * f * 2.41 * t) * np.exp(-t * 3)) * np.exp(-t * 1.7)
        return x.astype(np.float32)

    bar = beat * 4
    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        E.put(m, pad(prog[k % 4], bar + 1.1) * 0.30 * (0.5 + 0.5 * inten), t, 1.0, 0.0)
        for b in range(4):
            tb = t + b * beat
            if inten > 0.25:
                E.put(m, pulse(prog[k % 4][0] / 2) * 0.46 * inten, tb, 1.0, -0.1)
            if inten > 0.5 and b in (1, 3):
                E.put(m, gong_bell(bell[(k * 3 + b * 5) % len(bell)]) * 0.09 * inten, tb + beat * 0.5, 1.0, 0.32 if b == 1 else -0.32)
        k += 1
        t += bar
    return m


# 31 baris (0..30): 0-1 hook, 2-3 peremeh, 4-7 ritual, 8-9 pelanggaran, 10-16 bahaya, 17-25 sains, 26-30 twist
IP_T = [0, ls_s(2), ls_s(4), ls_s(8), ls_s(10), ls_s(12), ls_s(15), ls_s(17), ls_s(22), ls_s(26), TOTAL]
IP_V = [0.62, 0.42, 0.50, 0.72, 0.48, 0.92, 0.98, 0.50, 0.78, 0.35, 0.28]
mus = musik(TOTAL, IP_T, IP_V)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.42 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.33 * duck[: len(mus), None])

# ---------------------------------------------------------------- suasana: kampung pagi/sore + hujan malam saat Raka masak
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.06, fade=0.6)
if ls_s(10) > ls_s(8):
    E.bed(out, kit("hujan", dur=ls_s(10) - ls_s(8) + 0.8), ls_s(8) - 0.2, ls_s(10) + 0.3, 0.16, fade=0.5)
    E.bed(out, kit("jangkrik", dur=ls_s(10) - ls_s(8) + 0.6), ls_s(8), ls_s(10) + 0.2, 0.10, fade=0.4)

# ---------------------------------------------------------------- SFX per kalimat + kejadian dapur & sains
for i, t in enumerate(LS):
    if i not in (6, 16, 27):
        E.put(out, kit("swoosh"), t - 0.05, 0.25, -0.35 if i % 2 else 0.35)

E.put(out, kit("desis"), 0.15, 0.26)                           # uap nasi panas mengepul di hook
E.put(out, kit("ketuk_kayu"), ls_s(1) + 0.3, 0.30)
E.put(out, kit("pop"), ls_s(2) + 1.8, 0.24)                    # Raka ketawa
E.put(out, kit("desis"), ls_s(4) + 0.4, 0.25)                  # Mbah buka bakul nasi
E.put(out, kit("rustle", dur=1.4), ls_s(5) + 0.2, 0.24)        # kipas anyaman
E.put(out, kit("ketuk_kayu"), ls_s(7) + 0.5, 0.28)             # tudung anyaman ditaruh
E.put(out, kit("sub_drop"), ls_s(8) + 0.05, 0.32)              # malam hujan
E.put(out, kit("gedebuk"), ls_s(9) + 1.6, 0.48)                # tutup logam ditekan rapat!
E.put(out, kit("logam_berderit"), ls_s(9) + 1.65, 0.24)
E.put(out, kit("pop"), ls_s(11) + 0.4, 0.24)                   # Raka makan lahap
E.put(out, kit("sub_drop"), ls_s(12) + 0.1, 0.42)              # perut melilit!
E.put(out, kit("gedebuk"), ls_s(13) + 0.8, 0.52)               # Raka ambruk di teras
E.put(out, kit("logam_berderit"), ls_s(14) + 0.7, 0.35)        # Mbah buka tutup panci
E.put(out, kit("desis"), ls_s(15) + 0.3, 0.30)                 # air embun menetes
E.put(out, kit("gong"), ls_s(17), 0.38)                        # "Ternyata bukan setan"
E.put(out, kit("hud"), ls_s(18) + 0.3, 0.28)                   # diagram kondensasi
E.put(out, kit("hud"), ls_s(20) + 0.4, 0.30)                   # zona bahaya 4-60 C
E.put(out, kit("sub_drop"), ls_s(21) + 0.2, 0.36)              # spora Bacillus cereus bangun!
E.put(out, kit("bip"), ls_s(23) + 0.4, 0.26)                   # berlipat ganda tiap 20 menit
E.put(out, kit("bip"), ls_s(23) + 1.1, 0.28)
E.put(out, kit("bip"), ls_s(23) + 1.8, 0.30)
E.put(out, kit("desis"), ls_s(24) + 0.6, 0.25)                 # dipanaskan ulang racun tetap ada
E.put(out, kit("rustle", dur=1.4), ls_s(26) + 0.4, 0.24)       # Raka mengipas nasi
E.put(out, kit("denting"), ls_s(28) + 0.4, 0.28)
E.put(out, kit("gong"), TOTAL - 1.4, 0.22)

# SFX aksi tokoh dari aksi_events.json
AKSI_SFX = {
    "sreng": [("desis", 0.20, {})],
    "seret": [("ketuk_kayu", 0.25, {})],
}
ev_path = os.path.join(D, "aksi_events.json")
if os.path.exists(ev_path):
    for ev in json.load(open(ev_path)):
        for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
            E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/nasi_tutup_mentah.wav")
wavfile.write(tmp, SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/nasi_tutup_master.mp3")

st = subprocess.run(
    ["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
    capture_output=True, text=True,
).stderr
j = json.loads(st[st.rindex("{"): st.rindex("}") + 1])
af = (
    f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
    f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=0.84:level=false"
)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", af, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("OK", dst)

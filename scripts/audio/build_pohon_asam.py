"""Audio Short "Dilarang Tidur di Bawah Pohon Asam" (misteri -> sains, ±100 dtk, 30 fps).

  python3 scripts/audio/build_pohon_asam.py [--timing]
Masukan : src/videos/pohon-asam/data/voice.json + public/audio/pohon_asam_voice.wav
          (narasi ElevenLabs "Hary" eleven_v4 APA ADANYA lewat scripts/audio/eleven_ke_voice.py; satu kalimat
           "Penunggunya mana? Nggak ada, kan?" dipotong utuh dari rekaman agar <= 100 dtk, tanpa atempo)
Keluaran: src/videos/pohon-asam/data/timing.json, public/audio/pohon_asam_master.mp3 (-14 LUFS)
          narasi + musik misteri terus (ducking ringan) + suasana sore -> malam (jangkrik, angin, gemuruh) + SFX padat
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
D = os.path.join(ROOT, "src/videos/pohon-asam/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 0.25  # batas 100 dtk (3.000 frame): narasi 99,7 dtk + ekor pendek

# ---------------------------------------------------------------- linimasa kata naskah (ejaan benar)
raw = E.load_wav(os.path.join(ROOT, "public/audio/pohon_asam_voice.wav"))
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
NF = min(3000, int(round(TOTAL * FPS)))
TOTAL = NF / FPS
timing = {"fps": FPS, "total": NF, "anchors": [[0, 0], [NF, NF]], "lineStarts": line_starts, "sceneStarts": scene_starts, "words": words}
json.dump(timing, open(os.path.join(D, "timing.json"), "w"), indent=0, ensure_ascii=False)
print(f"timing.json: {len(line_starts)} baris, {len(words)} kata, total {TOTAL:.2f} dtk ({NF} frame)")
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


# ---------------------------------------------------------------- musik misteri: pad minor + denyut bas + bel pelog (seri "aturan kampung")
def musik(total: float, ip_t, ip_v) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 76.0
    prog = [(110.0, 130.81, 164.81), (87.31, 110.0, 130.81), (73.42, 87.31, 110.0), (82.41, 103.83, 123.47)]  # Am F Dm E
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

    def gong_bell(f):
        n = int(SR * 2.2)
        t = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.41 * t) * np.exp(-t * 3) + 0.2 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 6)) * np.exp(-t * 1.6)
        return x.astype(np.float32)

    bar = beat * 4
    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        E.put(m, pad(prog[k % 4], bar + 1.2) * 0.32 * (0.5 + 0.5 * inten), t, 1.0, 0.0)
        for b in range(4):
            tb = t + b * beat
            if inten > 0.25:
                E.put(m, pulse(prog[k % 4][0] / 2) * 0.5 * inten, tb, 1.0, -0.1)
            if inten > 0.5 and b in (1, 3):
                E.put(m, gong_bell(bell[(k * 3 + b * 5) % len(bell)]) * 0.10 * inten, tb + beat * 0.5, 1.0, 0.35 if b == 1 else -0.35)
        k += 1
        t += bar
    return m


# intensitas: hook misterius → ritual tenang → malam naik → puncak dahan jatuh → sains netral → twist hangat pelan
IP_T = [0, LS[3], LS[5], LS[9], LS[11], LS[13], LS[16], LS[17], LS[18], LS[25], LS[28], TOTAL]
IP_V = [0.6, 0.45, 0.5, 0.55, 0.75, 0.95, 1.0, 0.5, 0.4, 0.5, 0.3, 0.25]
mus = musik(TOTAL, IP_T, IP_V)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.4 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.34 * duck[: len(mus), None])

# ---------------------------------------------------------------- suasana: sore (angin pelan) → malam (jangkrik, angin kencang) → sore lagi
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.07, fade=0.6)
E.bed(out, kit("jangkrik", dur=LS[18] - LS[9] + 1), LS[9] - 0.4, LS[18] + 0.4, 0.16, fade=0.8)
E.bed(out, kit("angin", dur=LS[16] - LS[11] + 1), LS[11], LS[16] + 0.6, 0.22, fade=0.5)
E.bed(out, kit("dengung", dur=LS[13] - LS[9]), LS[9], LS[13], 0.10, fade=0.8)  # nyamuk
E.bed(out, kit("dengung", dur=LS[25] - LS[24]), LS[24], LS[25], 0.12, fade=0.4)
E.bed(out, kit("jangkrik", dur=LS[30] - LS[29] + 1.5), LS[29], TOTAL, 0.08, fade=0.6)

# ---------------------------------------------------------------- SFX per kalimat (kamera terbang = swoosh) + kejadian
for i, t in enumerate(LS):
    if i not in (6, 13, 14, 26, 27):
        E.put(out, kit("swoosh"), t - 0.05, 0.28, -0.4 if i % 2 else 0.4)
E.put(out, kit("rustle", dur=1.2), 0.1, 0.3)                 # daun bergoyang di hook
E.put(out, kit("burung_hantu"), LS[1] + 0.2, 0.22)
E.put(out, kit("ketuk_kayu"), LS[2] + 0.4, 0.35)
E.put(out, kit("pop"), LS[3] + 2.6, 0.25)                   # ketawa Bagas
E.put(out, kit("melesat"), LS[4] + 1.2, 0.25)               # kalong lewat
E.put(out, kit("logam_berderit"), wsec(7, 4), 0.25)          # bunyi krek
E.put(out, kit("tik"), LS[8] + 1.0, 0.25)
E.put(out, kit("sub_drop"), LS[9] + 0.1, 0.35)               # malam jatuh
E.put(out, kit("rustle", dur=0.8), wsec(10, 1), 0.3)         # tikar digelar
E.put(out, kit("petir_gemuruh"), LS[11] + 0.6, 0.18)         # angin utara + gemuruh jauh
E.put(out, kit("logam_berderit"), wsec(13, 4), 0.4)          # krek
E.put(out, kit("logam_berderit"), LS[14], 0.5)               # krek!
E.put(out, kit("kabel_putus"), wsec(16, 3) - 0.2, 0.3)       # dahan patah
E.put(out, kit("gedebuk"), wsec(16, 3), 0.75)                # dahan jatuh di bantal
E.put(out, kit("beton_runtuh"), wsec(16, 3) + 0.05, 0.2)
E.put(out, kit("rustle", dur=1.5), wsec(16, 3) + 0.1, 0.35)
E.put(out, kit("gong"), LS[18], 0.4)                         # "Ternyata bukan setan"
E.put(out, kit("hud"), LS[19] + 0.5, 0.3)
E.put(out, kit("pop"), LS[20] + 0.8, 0.25)
E.put(out, kit("kabel_putus"), wsec(22, 2), 0.25)
E.put(out, kit("petir_retak"), wsec(23, 5), 0.35)            # sasaran petir
E.put(out, kit("petir_gemuruh"), wsec(23, 5) + 0.3, 0.25)
E.put(out, kit("bip"), wsec(23, 7), 0.25)                    # imbauan BMKG
E.put(out, kit("desis"), wsec(24, 6) + 0.2, 0.2)             # kelabang
E.put(out, kit("logam_berderit"), wsec(29, 8), 0.3)          # dahannya sudah bunyi krek
E.put(out, kit("denting"), wsec(30, 7), 0.3)
E.put(out, kit("gong"), TOTAL - 1.6, 0.25)

# ---------------------------------------------------------------- SFX aksi tokoh: frame kontak dari data/aksi_events.json
AKSI_SFX = {
    "pukul": [("ketuk_kayu", 0.45, {}), ("rustle", 0.22, {"dur": 0.5})],  # galah ke dahan: hitungan "satu, dua, tiga" = kontak aksi
    "tepuk": [("pukul", 0.22, {})],
    "sentak": [("rustle", 0.35, {"dur": 0.6}), ("pasir_tuang", 0.2, {"dur": 0.4})],
}
ev_path = os.path.join(D, "aksi_events.json")
if os.path.exists(ev_path):
    for ev in json.load(open(ev_path)):
        for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
            E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/pohon_asam_mentah.wav")
wavfile.write(tmp, SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/pohon_asam_master.mp3")
# dua lintasan loudnorm ke -14 LUFS; limiter tanpa menaikkan level
st = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(st[st.rindex("{"): st.rindex("}") + 1])
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
      f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=0.84:level=false")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", af, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("OK", dst)

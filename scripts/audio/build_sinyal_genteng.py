"""Audio Short "Sinyal di Genteng" (komedi eskalasi, ±60 dtk, 30 fps): narasi ElevenLabs + musik terus + SFX padat
-> src/videos/sinyal-genteng/data/timing.json, public/audio/sinyal_genteng_master.mp3 (-14 LUFS).

  python3 scripts/audio/build_sinyal_genteng.py [--timing]
Masukan : src/videos/sinyal-genteng/data/voice.json + public/audio/sinyal_genteng_voice.wav
          (narasi Hary eleven_v4 APA ADANYA lewat scripts/audio/eleven_ke_voice.py, tanpa atempo / pemadatan),
          src/videos/sinyal-genteng/data/aksi_events.json (opsional; `bash scripts/naskah/aksi_events.sh <data>`)
Baris naskah (indeks LS): 0-2 hook, 3-6 aturan, 7-12 eskalasi, 13-18 pembalikan, 19 penutup.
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
D = os.path.join(ROOT, "src/videos/sinyal-genteng/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 0.9  # narasi 59,6 dtk < batas bawah komedi 60 dtk: ekor musik/frame akhir, suara tidak dipanjangkan

# ---------------------------------------------------------------- linimasa kata naskah (ejaan benar)
raw = E.load_wav(os.path.join(ROOT, "public/audio/sinyal_genteng_voice.wav"))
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

# musik terus (komedi): naik di eskalasi & pembalikan, turun hangat di penutup; ducking ringan saat narasi
mus = E.music_bed(TOTAL, [0, LS[3], LS[7], LS[13], LS[15], LS[17], LS[19], TOTAL], [0.75, 0.7, 0.85, 0.9, 1.0, 0.8, 0.5, 0.45], [])[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.4 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.3 * duck[: len(mus), None])

# suasana kampung
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.05, fade=0.6)
E.bed(out, kit("keramaian", dur=4), LS[7], LS[13], 0.07, fade=0.5)   # antrean sampai ujung gang
E.bed(out, kit("keramaian", dur=4), LS[15], LS[17], 0.06, fade=0.5)  # sinyal penuh, warga ramai

# swoosh kamera tiap kalimat baru
for i, t in enumerate(LS):
    if i not in (0, 19):
        E.put(out, kit("swoosh"), t - 0.05, 0.26, -0.4 if i % 2 else 0.4)

# SFX per kalimat
E.put(out, kit("bip"), wsec(0, 2), 0.18)                # sinyal hanya di genteng
E.put(out, kit("tik"), wsec(4, 0), 0.25)                # "lima menit": hitung mundur
E.put(out, kit("tik"), wsec(4, 2), 0.25)
E.put(out, kit("logam_berderit"), wsec(6, 5), 0.5)      # genteng bunyi krek
E.put(out, kit("decit"), wsec(6, 5) + 0.05, 0.2)
E.put(out, kit("sub_drop"), LS[7] + 0.1, 0.25)          # antrean menjalar
E.put(out, kit("pop"), wsec(8, 2), 0.3)                 # calo muncul
E.put(out, kit("denting"), wsec(9, 1), 0.3)             # dua ribu
E.put(out, kit("denting"), wsec(9, 5), 0.3)             # lima ribu
E.put(out, kit("ketuk_kayu"), wsec(10, 3), 0.3)         # tangga sewaan
E.put(out, kit("bip"), wsec(11, 3), 0.28)               # tarif parkir
E.put(out, kit("klakson"), wsec(11, 3) + 0.15, 0.14)
E.put(out, kit("mesin", dur=1.8), LS[13] + 0.2, 0.14)   # mobil operator
E.put(out, kit("logam_berderit"), wsec(13, 4), 0.2)
E.put(out, kit("ketuk_kayu"), wsec(14, 2), 0.4)         # bangun menara
E.put(out, kit("logam_berderit"), wsec(14, 3), 0.25)
E.put(out, kit("hud"), wsec(15, 3), 0.35)               # sinyal penuh
E.put(out, kit("denting"), wsec(15, 3) + 0.05, 0.35)
E.put(out, kit("boing"), wsec(16, 1), 0.3)              # calo nangis
E.put(out, kit("gedebuk"), wsec(16, 3), 0.35)           # tangga nganggur
E.put(out, kit("rustle", dur=1.0), wsec(17, 5), 0.3)    # pohon mangga menutupi
E.put(out, kit("bip"), wsec(17, 5) + 0.15, 0.25)        # sinyal hilang
E.put(out, kit("sub_drop"), wsec(17, 5), 0.25)
E.put(out, kit("pop"), LS[19] + 0.05, 0.25)             # ajakan penutup

# SFX aksi tokoh: frame kontak dari data/aksi_events.json (sumber yang sama dengan adegan)
AKSI_SFX = {
    "injak": [("ketuk_kayu", 0.18, {})],
    "angkat": [("bip", 0.2, {})],
    "ketik": [("tik", 0.2, {})],
    "langkah": [("langkah", 0.14, {})],
    "palu": [("ketuk_kayu", 0.3, {})],
}
ev_path = os.path.join(D, "aksi_events.json")
if os.path.exists(ev_path):
    for ev in json.load(open(ev_path)):
        for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
            E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/sinyal_genteng_mentah.wav")
wavfile.write(tmp, SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/sinyal_genteng_master.mp3")
# dua lintasan loudnorm ke -14 LUFS (ukur lalu terapkan); limiter tanpa menaikkan level
st = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(st[st.rindex("{"): st.rindex("}") + 1])
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:"
      f"measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=0.84:level=false")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", af, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("OK", dst)

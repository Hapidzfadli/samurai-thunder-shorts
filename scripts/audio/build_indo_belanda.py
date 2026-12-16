"""Audio Short "Gimana Kalo Indonesia Menjajah Belanda?" (komedi eskalasi, ±61 dtk, 30 fps).

  python3 scripts/audio/build_indo_belanda.py [--timing]
Masukan : src/videos/indo-belanda/data/voice.json + public/audio/indo_belanda_voice.wav
          (narasi ElevenLabs eleven_v4 + tag ekspresi, tanpa atempo)
Keluaran: src/videos/indo-belanda/data/timing.json, public/audio/indo_belanda_master.mp3 (-14 LUFS)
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
D = os.path.join(ROOT, "src/videos/indo-belanda/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 1.4  # musik penutup setelah kalimat terakhir

raw = E.load_wav(os.path.join(ROOT, "public/audio/indo_belanda_voice.wav"))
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


def ls(i: int) -> float:
    return LS[min(i, len(LS) - 1)]


out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(raw)] = raw[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo


# ---------------------------------------------------------------- musik komedi maritim Nusantara: petik staccato + bas + kendang 118 bpm
def musik(total: float, ip_t, ip_v) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 118.0
    # progresi ceria C - G - Am - F dengan aksen pentatonik Nusantara
    prog = [
        (261.63, 329.63, 392.0),
        (196.0, 293.66, 392.0),
        (220.0, 261.63, 329.63),
        (174.61, 261.63, 349.23),
    ]
    mel = [0, 2, 1, 2, 0, 1, 2, 0]

    def petik(f, d=0.22, g=1.0):
        n = int(SR * d)
        t = np.arange(n) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.38 * np.sin(2 * np.pi * f * 2 * t) + 0.14 * np.sin(2 * np.pi * f * 3 * t)) * np.exp(-t * 15)
        return (x * np.minimum(1, t / 0.003) * g).astype(np.float32)

    def bas(f):
        n = int(SR * 0.28)
        t = np.arange(n) / SR
        return (np.sin(2 * np.pi * f * t) * np.exp(-t * 8.5) * np.minimum(1, t / 0.006)).astype(np.float32)

    def kendang(hi: bool, seed: int):
        n = int(SR * 0.16)
        t = np.arange(n) / SR
        f0 = 270 if hi else 115
        x = np.sin(2 * np.pi * (f0 + 95 * np.exp(-t * 40)) * t) * np.exp(-t * (26 if hi else 17))
        x += np.random.default_rng(seed).normal(0, 1, n) * np.exp(-t * 60) * 0.16
        return x.astype(np.float32)

    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        ch = prog[k % 4]
        for b in range(8):
            tb = t + b * beat / 2
            if tb >= total:
                break
            nada = ch[mel[(b + k) % 8]] * (2 if b % 4 == 3 else 1)
            E.put(m, petik(nada, g=0.55 + 0.45 * inten), tb, 0.22, 0.3 if b % 2 else -0.3)
            if b % 2 == 0:
                E.put(m, bas(ch[0] / 2), tb, 0.22 * (0.65 + 0.35 * inten), 0.0)
            if b in (0, 3, 4, 6):
                E.put(m, kendang(b in (3, 6), k * 10 + b), tb, 0.16 * (0.5 + 0.5 * inten), 0.15 if b in (3, 6) else -0.15)
        k += 1
        t += beat * 4
    return m


# ducking ringan -4 dB saat bicara
env_vo = np.abs(vo)
win = int(SR * 0.15)
smooth_vo = np.convolve(env_vo, np.ones(win, np.float32) / win, mode="same")
duck = np.where(smooth_vo > 0.025, 0.62, 1.0).astype(np.float32)

ip_t = [0.0, ls(3), ls(7), ls(10), ls(14), ls(17), TOTAL]
ip_v = [0.70, 0.95, 0.78, 0.92, 0.85, 1.0, 0.90]
mus = musik(TOTAL, ip_t, ip_v)
out[:, 0] += mus[: len(out), 0] * duck * 0.28
out[:, 1] += mus[: len(out), 1] * duck * 0.28

# suasana angin & air kanal lembut sepanjang video
rng = np.random.default_rng(42)
raw_amb = rng.normal(0, 1, int(SR * TOTAL)).astype(np.float32)
amb = np.convolve(raw_amb, np.ones(64, np.float32) / 64, mode="same") * 0.04
out[: len(amb), 0] += amb
out[: len(amb), 1] += amb

# SFX padat per babak & perpindahan kamera (pakai kunci resmi sfx_kit)
sfx_whoosh = kit("swoosh")
sfx_pop = kit("pop")
sfx_boing = kit("boing")
sfx_ding = kit("lonceng_ting")
sfx_thud = kit("gedebuk")
sfx_kentongan = kit("kentongan")
sfx_gong = kit("gong")
sfx_desis = kit("desis_panas")

for idx in [0, 3, 5, 7, 10, 12, 14, 16, 17]:
    E.put(out, sfx_whoosh, max(0.0, ls(idx) - 0.08), 0.26, 0.0)

for idx in [1, 2, 4, 6, 8, 9, 11, 13, 15, 18, 19]:
    E.put(out, sfx_pop, ls(idx) + 0.05, 0.22, -0.2 if idx % 2 else 0.2)

# dentuman kapal Jong bersandar, gong Nusantara, kentongan Pos Ronda & desis Pecel Lele!
E.put(out, sfx_thud, ls(3) + 0.35, 0.42, 0.0)
E.put(out, sfx_boing, ls(4) + 0.25, 0.30, 0.25)
E.put(out, sfx_gong, ls(5) + 0.35, 0.34, 0.0)
E.put(out, sfx_thud, ls(8) + 0.40, 0.32, -0.2)
E.put(out, sfx_kentongan, ls(10) + 0.45, 0.36, 0.2)
E.put(out, sfx_desis, ls(11) + 0.45, 0.28, -0.2)
E.put(out, sfx_boing, ls(14) + 0.30, 0.32, 0.0)
E.put(out, sfx_ding, ls(17) + 0.20, 0.38, 0.0)

# simpan WAV mentah lalu loudnorm -14 LUFS ke MP3
import wave
tmp_wav = os.path.join(ROOT, "public/audio/indo_belanda_mix_tmp.wav")
out_mp3 = os.path.join(ROOT, "public/audio/indo_belanda_master.mp3")
pcm = np.clip(out, -1.0, 1.0)
pcm16 = (pcm * 32767.0).astype(np.int16)
with wave.open(tmp_wav, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm16.tobytes())
subprocess.run(
    [
        "ffmpeg", "-y", "-loglevel", "error", "-i", tmp_wav,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=7",
        "-c:a", "libmp3lame", "-b:a", "192k", out_mp3,
    ],
    check=True,
)
os.remove(tmp_wav)
print(f"OK: {out_mp3}")

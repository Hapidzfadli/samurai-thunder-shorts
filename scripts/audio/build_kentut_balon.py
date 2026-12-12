"""Audio klip "Gimana Kalo Kentut Disimpan?": narasi ElevenLabs + musik terus + SFX padat
-> public/audio/kentut_balon_master.mp3 (-14 LUFS).

  python3 scripts/audio/build_kentut_balon.py
Masukan : public/audio/kentut_balon_elevenlabs.mp3 (jeda dirapatkan ke 0,28 dtk + atempo 1,05),
          src/videos/kentut-balon/data/timing.json,
          src/videos/kentut-balon/data/aksi_events.json (`bash scripts/naskah/aksi_events.sh src/videos/kentut-balon/data`)
SFX kentut disintesis di sini (dengung pulsa 70–140 Hz bergetar + desis), tanpa rekaman pihak lain.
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
D = os.path.join(ROOT, "src/videos/kentut-balon/data")
T = json.load(open(os.path.join(D, "timing.json")))
LS = [s / FPS for s in T["lineStarts"]]
TOTAL = T["total"] / FPS
WORDS = T["words"]


def wsec(i: int, k: int) -> float:
    a = T["lineStarts"][i]
    W = [w for w in WORDS if w["from"] >= a]
    return W[min(k, len(W) - 1)]["from"] / FPS


def sfx_kentut(dur: float = 0.55, f0: float = 110.0, seed: int = 1) -> np.ndarray:
    """dengung pulsa bergetar (bibir bergetar) dengan nada turun + sedikit desis, ujung 'pfft'"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    wob = 1 + 0.18 * np.sin(2 * np.pi * (7 + 3 * rng.random()) * t) + 0.06 * rng.standard_normal(n).cumsum() / np.sqrt(n)
    freq = f0 * (1.15 - 0.45 * t / dur) * wob
    ph = 2 * np.pi * np.cumsum(freq) / SR
    pulse = (np.sin(ph) > 0.55).astype(np.float32) - 0.25
    buzz = E.lp(pulse.astype(np.float32), 900)
    hiss = E.bp(E.nz(n, seed + 7), 700, 3000) * 0.25
    env = np.minimum(1, t / 0.02) * np.clip((dur - t) / 0.12, 0, 1)
    flutter = 0.6 + 0.4 * (np.sin(2 * np.pi * 23 * t) > 0)
    return E.norm((buzz * flutter + hiss) * env)


vo_clip = E.load_mp3(os.path.join(ROOT, "public/audio/kentut_balon_elevenlabs.mp3"))
out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(vo_clip)] = vo_clip[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo

# musik terus (komedi), naik di eskalasi & payoff, turun di sains; ducking ringan saat narasi
mus = E.music_bed(TOTAL, [0, LS[3], LS[6], LS[12], LS[17], LS[20], LS[22], TOTAL], [0.75, 0.7, 0.9, 0.55, 0.6, 0.9, 1.0, 0.8], [])[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.4 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.3 * duck[: len(mus), None])

# suasana kampung
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.06, fade=0.6)
E.bed(out, kit("keramaian", dur=4), LS[9], LS[12], 0.07, fade=0.5)

# swoosh tiap pergantian shot
for i, t in enumerate(LS):
    if i not in (0, 13, 21):
        E.put(out, kit("swoosh"), t - 0.05, 0.28, -0.4 if i % 2 else 0.4)

# kentut: hook (kamar), "tahan" (tertahan), tiap balon diisi sebelum diikat
E.put(out, sfx_kentut(0.6, 105, 3), 0.02, 0.55)
E.put(out, sfx_kentut(0.35, 150, 5), wsec(1, 3), 0.3)  # perut keroncongan tertahan
E.put(out, kit("boing"), wsec(1, 6), 0.25)
for k, ev in enumerate(json.load(open(os.path.join(D, "aksi_events.json")))):
    if ev["jenis"] == "iket" and ev["frame"] < T["lineStarts"][5]:
        E.put(out, sfx_kentut(0.28, 120 + 15 * (k % 3), 10 + k), ev["frame"] / FPS - 0.45, 0.22)
E.put(out, kit("tik"), wsec(3, 3), 0.25)  # penghitung
E.put(out, kit("tik"), wsec(3, 6), 0.25)
E.put(out, kit("hud"), LS[5] + 0.1, 0.3)  # seminggu: angka melonjak
E.put(out, kit("sub_drop"), wsec(6, 1), 0.35)  # setahun
E.put(out, kit("hud"), wsec(6, 1), 0.3)
E.put(out, kit("logam_berderit"), LS[7] + 0.3, 0.22)  # rumah meluap
E.put(out, kit("pintu"), LS[7] + 0.8, 0.3)
E.put(out, kit("decit"), wsec(9, 6), 0.25)
E.put(out, kit("pop", ), wsec(10, 3), 0.7)  # bocor
E.put(out, sfx_kentut(0.9, 85, 21), wsec(10, 3) + 0.05, 0.4)
E.put(out, kit("desis"), wsec(10, 3) + 0.1, 0.25)
E.put(out, kit("gong"), LS[11] + 0.1, 0.25)
E.put(out, kit("pop"), wsec(12, 8), 0.3)  # label bau <1%
for k in (1, 2, 4, 6):
    E.put(out, kit("pop"), wsec(13, k), 0.25)  # gas muncul satu per satu
E.put(out, kit("petir_retak"), wsec(14, 5), 0.18)  # mudah terbakar
E.put(out, kit("klakson"), LS[15] + 0.05, 0.18)
E.put(out, kit("kertas"), wsec(16, 3), 0.35)  # pita "DISITA"
E.put(out, kit("sub_drop"), LS[17] + 0.2, 0.3)
E.put(out, kit("bip"), LS[18] + 0.4, 0.3)
for k in range(4):
    E.put(out, kit("tik"), LS[18] + 0.33 + k * 0.47, 0.25)
E.put(out, kit("dengung", dur=1.6), LS[19], 0.15)
E.put(out, kit("mesin", dur=2.4), LS[19] + 0.4, 0.12)
for k in range(10):
    E.put(out, kit("pop"), wsec(20, 5) + k * 0.18, 0.12 + 0.02 * (k % 3))
E.put(out, kit("denting"), wsec(20, 5), 0.35)
E.put(out, sfx_kentut(0.45, 130, 31), wsec(21, 6) + 0.25, 0.3)  # "kentut lagi"
E.put(out, kit("denting"), LS[22], 0.4)
E.put(out, kit("pop"), wsec(22, 0) + 0.1, 0.4)  # konfeti
E.put(out, kit("gong"), LS[23] + 1.2, 0.2)

# SFX aksi tokoh: frame kontak dari data/aksi_events.json (sumber yang sama dengan adegan)
AKSI_SFX = {
    "iket": [("decit", 0.18, {}), ("tik", 0.15, {})],
    "langkah": [("langkah", 0.14, {})],
    "semprot": [("desis", 0.18, {})],
}
for ev in json.load(open(os.path.join(D, "aksi_events.json"))):
    for name, vol, kw in AKSI_SFX.get(ev["jenis"], []):
        E.put(out, kit(name, **kw), ev["frame"] / FPS, vol)

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/kentut_balon_mentah.wav")
wavfile.write(tmp, SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/kentut_balon_master.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false", "-ar", "44100", "-b:a", "192k", dst], check=True)
print("OK", dst)

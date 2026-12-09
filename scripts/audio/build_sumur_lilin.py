"""Audio "Sumur Lilin": VO pengguna (public/audio/sumur_lilin_vo.mp3, utuh 99 dtk) + musik tegang prosedural
(drone, petikan minor, detak jantung) + SFX ±1/dtk, master -14 LUFS.

  python3 scripts/audio/build_sumur_lilin.py
Keluaran: public/audio/sumur_lilin.wav. Frame momen = src/videos/sumur-lilin/index.tsx (M), 30 fps.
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
T = json.load(open(os.path.join(ROOT, "src/videos/sumur-lilin/data/timing.json")))
TOTAL = T["total"] / FPS
N = int(SR * TOTAL)
s = lambda f: f / FPS  # noqa: E731

M = dict(ditutup=276, tigaHari=287, raka=353, tertawa=412, pagi=507, menurunkan=543, m2=598, m4=658, miring=692, m6=730,
         mengecil=767, m7=826, padam=848, karso=863, menutup=905, tapi=1001, uang=1118, sore=1143, membuka=1205, udara=1257,
         terlaluDiam=1321, dasar=1361, kodok=1399, rakaTurun=1468, satuM=1486, duaM=1514, kepala=1546, dariAtas=1626,
         lilinTurun=1663, padamHidung=1748, yang=1816, setan=1864, karbon=1894, menumpuk=2006, api=2104, ditarik=2187,
         terbatuk=2216, berkata=2250, mati=2394, tigaHariKemudian=2453, menurunkanRaka=2511, r2=2556, r5=2594, r7=2685,
         kembaliMengecil=2716, ternyata=2755, sudahTurun=2813)

# ---------------------------------------------------------------- VO pengguna (apa adanya)
vo = E.load_mp3(os.path.join(ROOT, "public/audio/sumur_lilin_vo.mp3"))
if vo.ndim == 2:
    vo = vo.mean(axis=1)
vo = vo[:N].astype(np.float32)
vo = np.pad(vo, (0, max(0, N - len(vo))))

out = np.zeros((N + SR, 2), np.float32)
out[:N, 0] += vo
out[:N, 1] += vo


# ---------------------------------------------------------------- musik tegang prosedural
def env_at(t, pts):
    xs, ys = zip(*pts)
    return float(np.interp(t, xs, ys))


# intensitas musik (0..1) & detak jantung per babak; hening total saat lilin padam di depan hidung
INT = [(0, 0.55), (s(M["raka"]), 0.35), (s(M["pagi"]), 0.5), (s(M["m6"]), 0.8), (s(M["padam"]), 0.9), (s(M["karso"]), 0.45),
       (s(M["sore"]), 0.4), (s(M["udara"]), 0.6), (s(M["kepala"]), 0.85), (s(M["padamHidung"]) - 0.05, 1.0),
       (s(M["padamHidung"]), 0.0), (s(M["padamHidung"]) + 1.6, 0.0), (s(M["yang"]), 0.5), (s(M["ditarik"]), 0.7),
       (s(M["berkata"]), 0.35), (s(M["tigaHariKemudian"]), 0.45), (s(M["r7"]), 0.8), (s(M["ternyata"]), 0.95), (TOTAL - 2.5, 0.7), (TOTAL, 0.0)]
JANTUNG = [(0, 0), (s(M["m4"]), 0), (s(M["m6"]), 0.5), (s(M["karso"]), 0), (s(M["terlaluDiam"]), 0.6), (s(M["kepala"]), 1.0),
           (s(M["padamHidung"]) - 0.05, 1.0), (s(M["padamHidung"]), 0), (s(M["ditarik"]), 0), (s(M["r7"]), 0.4), (s(M["ternyata"]), 0.9), (TOTAL - 3, 0.6), (TOTAL, 0)]

t = np.arange(N) / SR
inten = np.interp(t, *zip(*INT)).astype(np.float32)
# drone: dua nada rendah (D2 + A2) bergeser pelan + sub, sedikit bergetar
drone = (np.sin(2 * np.pi * 73.4 * t + 0.3 * np.sin(2 * np.pi * 0.07 * t)) * 0.5 + np.sin(2 * np.pi * 110.0 * t) * 0.22
         + np.sin(2 * np.pi * 36.7 * t) * 0.35 + np.sin(2 * np.pi * 146.8 * t * (1 + 0.002 * np.sin(2 * np.pi * 0.3 * t))) * 0.08)
drone = E.lp(drone.astype(np.float32), 900) * (0.25 + 0.75 * inten) * 0.32
out[:N, 0] += drone
out[:N, 1] += drone * 0.96


def petik(f, d=1.6, seed=0):
    """petikan senar (Karplus-Strong sederhana) — nuansa kecapi"""
    n = int(SR * d)
    per = max(2, int(SR / f))
    buf = np.random.default_rng(seed).uniform(-1, 1, per).astype(np.float32)
    y = np.zeros(n, np.float32)
    for i in range(n):
        y[i] = buf[i % per]
        buf[i % per] = 0.5 * (buf[i % per] + buf[(i + 1) % per]) * 0.996
    return E.lp(y, 3500)


SKALA = [293.7, 349.2, 392.0, 440.0, 523.3, 587.3, 466.2]  # D minor + nada ke-6 rendah
_petik = {}
beat = 60 / 64
k, tt = 0, 0.6
while tt < TOTAL - 2:
    a = env_at(tt, INT)
    if a > 0.08 and k % 2 == 0:
        f = SKALA[(k * 5 + (k // 8) * 3) % len(SKALA)] * (0.5 if k % 6 == 0 else 1)
        key = round(f, 1)
        if key not in _petik:
            _petik[key] = petik(f, 1.8, seed=int(f))
        E.put(out, _petik[key] * 0.16 * a, tt, 1.0, 0.25 if k % 4 else -0.25)
    k += 1
    tt += beat


def detak():
    n = int(SR * 0.32)
    x = np.arange(n) / SR
    y = np.sin(2 * np.pi * 52 * x) * np.exp(-x * 22) + 0.6 * np.sin(2 * np.pi * 48 * np.maximum(0, x - 0.17)) * np.exp(-np.maximum(0, x - 0.17) * 24) * (x > 0.17)
    return E.lp(y.astype(np.float32), 200)


DETAK = detak()
tt = 0.0
while tt < TOTAL:
    a = env_at(tt, JANTUNG)
    if a > 0.05:
        E.put(out, DETAK * 0.9 * a, tt, 1.0)
    tt += 60 / (72 + 40 * a)

# ducking ringan musik saat VO bicara (VO sudah di out: kurangi bed lewat amplop)
env = np.convolve((np.abs(vo) > 0.03).astype(np.float32), np.ones(int(0.3 * SR)) / int(0.3 * SR), "same")


# ---------------------------------------------------------------- SFX
def batuk(n=4, seed=5):
    parts = []
    rng = np.random.default_rng(seed)
    for i in range(n):
        d = 0.16 + rng.uniform(0, 0.08)
        x = np.arange(int(SR * d)) / SR
        y = E.bp(rng.standard_normal(len(x)).astype(np.float32), 300, 2400) * np.exp(-x * 9) * (1 - np.exp(-x * 300))
        parts += [y * 0.8, np.zeros(int(SR * (0.07 + rng.uniform(0, 0.1))), np.float32)]
    return np.concatenate(parts)


def kicau(n=5, seed=3):
    rng = np.random.default_rng(seed)
    parts = []
    for i in range(n):
        d = 0.06 + rng.uniform(0, 0.06)
        x = np.arange(int(SR * d)) / SR
        f0 = rng.uniform(2800, 4200)
        y = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.5 * np.sin(np.pi * x / d))) / SR) * np.sin(np.pi * x / d)
        parts += [y.astype(np.float32) * 0.4, np.zeros(int(SR * rng.uniform(0.04, 0.2)), np.float32)]
    return np.concatenate(parts)


def foley(n):
    sr, y = wavfile.read(os.path.join(ROOT, f"public/sfx/foley/{n}.wav"))
    y = y.astype(np.float32) / (32768 if y.dtype == np.int16 else 1)
    if y.ndim == 2:
        y = y.mean(axis=1)
    if sr != SR:
        y = np.interp(np.linspace(0, len(y) - 1, int(len(y) * SR / sr)), np.arange(len(y)), y).astype(np.float32)
    return y


def gema(y, d=0.11, g=0.45, n=4):
    """gema dalam sumur"""
    out_ = np.zeros(len(y) + int(SR * d * n), np.float32)
    for i in range(n):
        o = int(SR * d * i)
        out_[o:o + len(y)] += y * (g ** i)
    return E.lp(out_, 2600)


TIK = gema(kit("tik"))
KAYU = foley("impact_wood_heavy")
DERIT = foley("wood_creak")
padam = lambda: E.hp(kit("desis"), 1200)[: int(SR * 0.45)]  # noqa: E731

E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.06, fade=1.0)
E.bed(out, kit("jangkrik", dur=s(M["tigaHariKemudian"]) - s(M["sore"])), s(M["sore"]), s(M["tigaHariKemudian"]), 0.07, fade=1.5)
# hook: tetes air bergema + tali berderit, lilin turun
for d in (8, 52, 104, 140):
    E.put(out, TIK, s(d), 0.35, -0.1)
E.put(out, DERIT * 0.6, s(2), 0.5, -0.3)
E.put(out, DERIT * 0.5, s(158), 0.45, -0.3)
E.put(out, kit("swoosh"), s(226), 0.3)
# aturan: lilin ditiup padam, papan dibanting, tulisan kapur
E.put(out, padam(), s(245), 0.5)
for i in range(5):
    E.put(out, KAYU, s(M["ditutup"] + 3 + i * 4), 0.55 - i * 0.05, -0.2 + i * 0.1)
E.put(out, kit("kertas"), s(M["tigaHari"]), 0.35)
E.put(out, kit("swoosh"), s(M["raka"] - 4), 0.3)
# Raka datang & tertawa (langkah di tanah)
for d in range(M["raka"] + 4, M["tertawa"] - 4, 9):
    E.put(out, foley("footstep_grass_01"), s(d), 0.25, 0.2)
E.put(out, kit("pop"), s(M["tertawa"]), 0.25, 0.2)
# uji pagi: kicau, tali berderit, tanda meter, api mengecil & padam
E.put(out, kicau(6), s(M["pagi"] + 4), 0.18, 0.5)
E.put(out, DERIT * 0.6, s(M["menurunkan"]), 0.45, -0.3)
for d in (M["m2"], M["m4"], M["m6"], M["m7"]):
    E.put(out, TIK, s(d), 0.4)
E.put(out, kit("desis")[: int(SR * 0.8)] * 0.4, s(M["mengecil"]), 0.25)
E.put(out, padam(), s(M["padam"] - 6), 0.55)
E.put(out, kit("sub_drop"), s(M["padam"] - 4), 0.4)
E.put(out, kit("swoosh"), s(M["karso"] + 6), 0.4)
for i in range(5):
    E.put(out, KAYU, s(M["menutup"] + 3 + i * 5), 0.5 - i * 0.04, -0.2 + i * 0.1)
# tanpa uang
E.put(out, kit("boing", f0=180, dur=0.45), s(M["uang"]), 0.3)
# sore: Pak Karso pulang, papan dibuka sendiri
for d in range(M["sore"] + 10, M["membuka"], 12):
    E.put(out, foley("footstep_grass_01"), s(d), 0.15, -0.4)
E.put(out, DERIT, s(M["membuka"]), 0.5)
for i, d in enumerate((M["membuka"] + 16, M["membuka"] + 26, M["membuka"] + 36)):
    E.put(out, KAYU, s(d), 0.35, 0.3 - i * 0.2)
# sunyi: hanya tetes bergema
for d in (M["udara"] + 20, M["terlaluDiam"] + 26, M["dasar"] + 10, M["kodok"] + 6):
    E.put(out, TIK, s(d), 0.3)
# Raka turun: tali berderit, kain bergesek
for d in (M["rakaTurun"], M["satuM"], M["duaM"]):
    E.put(out, DERIT * 0.5, s(d), 0.35)
    E.put(out, foley("cloth_rustle"), s(d + 4), 0.3)
# lilin turun di samping wajah → padam di depan hidung (lalu hening)
E.put(out, DERIT * 0.45, s(M["lilinTurun"]), 0.35, -0.2)
E.put(out, padam(), s(M["padamHidung"]), 0.6)
E.put(out, kit("sub_drop"), s(M["padamHidung"] + 2), 0.55)
# penjelasan: bukan setan (pop), CO₂ (statis naik), menumpuk seperti air, api padam
E.put(out, kit("pop"), s(M["setan"]), 0.35)
E.put(out, kit("statis_naik"), s(M["karbon"]), 0.25)
E.put(out, kit("tuang_air"), s(M["menumpuk"]), 0.3)
E.put(out, padam(), s(M["api"]), 0.5)
# ditarik keluar + batuk
E.put(out, DERIT, s(M["ditarik"]), 0.6, -0.2)
E.put(out, kit("swoosh"), s(M["ditarik"] + 18), 0.45)
E.put(out, kit("gedebuk"), s(M["ditarik"] + 24), 0.5)
E.put(out, batuk(5, 7), s(M["terbatuk"]), 0.5, 0.2)
E.put(out, batuk(3, 9), s(M["terbatuk"] + 40), 0.35, 0.2)
# "yang mati menggantikan kamu": asap lilin + gong rendah pelan
E.put(out, kit("gong"), s(M["mati"]), 0.18)
# tiga hari kemudian: pagi, kicau, tali, hitung ulang
E.put(out, kicau(7, 11), s(M["tigaHariKemudian"] + 6), 0.2, 0.4)
E.put(out, DERIT * 0.6, s(M["menurunkanRaka"]), 0.45, -0.3)
for d in (M["r2"], M["r5"], M["r7"]):
    E.put(out, TIK, s(d), 0.4)
E.put(out, kit("desis")[: int(SR * 0.8)] * 0.4, s(M["kembaliMengecil"]), 0.25)
# twist
E.put(out, kit("sub_drop"), s(M["ternyata"]), 0.5)
E.put(out, kit("swoosh"), s(M["sudahTurun"] - 4), 0.35)
E.put(out, kit("gong"), s(M["sudahTurun"] + 2), 0.3)

# ---------------------------------------------------------------- master: musik/SFX di bawah VO, -14 LUFS
bed = out[:N].copy()
bed[:, 0] -= vo
bed[:, 1] -= vo
duck = (1.0 - 0.35 * np.clip(env * 3, 0, 1))[:, None]
mix = bed * duck * 0.5
mix[:, 0] += vo
mix[:, 1] += vo
mix /= max(1.0, np.abs(mix).max() / 0.95)
tmp = os.path.join(ROOT, "out/sumur_lilin_raw.wav")
os.makedirs(os.path.dirname(tmp), exist_ok=True)
wavfile.write(tmp, SR, (mix * 32767).astype(np.int16))
dst = os.path.join(ROOT, "public/audio/sumur_lilin.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "44100", dst], check=True)
print("selesai", dst, f"{TOTAL:.2f} dtk")

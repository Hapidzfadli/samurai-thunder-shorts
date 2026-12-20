"""Audio Short "Perang Khatulistiwa: Langit Nusantara" — fiksi sejarah alternatif (±80 dtk, 30 fps).

  python3 scripts/audio/build_perang_khatulistiwa.py [--timing]
Masukan : src/videos/perang-khatulistiwa/data/voice.json + public/audio/perang_khatulistiwa_voice.wav
Keluaran: src/videos/perang-khatulistiwa/data/timing.json, public/audio/perang_khatulistiwa_master.mp3 (-14 LUFS)
Peta audio storyboard: sub-bass + angin + sirene → radio statis & hitung mundur, dentuman setelah "menolak" →
mesin menyala, musik heroik saat Garuda-X keluar → perkusi cepat, petir, alarm, ledakan → meriam, ombak, hujan,
listrik padam → nada rendah panjang Titan, detak jantung → musik naik setelah "rumah" → SEMUA DIPOTONG saat
Arunika menyala: nada tunggal, angin, denyut penutup. Baris radio (5, 9, 15) difilter seperti radio kokpit.
"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfiltfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402
from sfx_kit import kit  # noqa: E402

FPS = 30
SR = E.SR
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
D = os.path.join(ROOT, "src/videos/perang-khatulistiwa/data")
V = json.load(open(os.path.join(D, "voice.json")))
EKOR = 2.2

raw = E.load_wav(os.path.join(ROOT, "public/audio/perang_khatulistiwa_voice.wav"))
words, line_starts, line_ends, scene_starts = [], [], [], []
for sc in V["scenes"]:
    scene_starts.append(sc["from"])
    for ln in sc["lines"]:
        t0 = ln["from"] / FPS
        line_starts.append(ln["from"]); line_ends.append(ln["to"])
        dur = (ln["to"] - ln["from"]) / FPS
        for w, wa, wb in E.align_script(ln["text"], ln["wordsSec"], dur):
            words.append({"w": w, "from": round((t0 + wa) * FPS), "to": round((t0 + wb) * FPS)})
TOTAL = len(raw) / SR + EKOR
NF = int(round(TOTAL * FPS))
timing = {"fps": FPS, "total": NF, "anchors": [[0, 0], [NF, NF]], "lineStarts": line_starts, "lineEnds": line_ends, "sceneStarts": scene_starts, "words": words}
json.dump(timing, open(os.path.join(D, "timing.json"), "w"), indent=0, ensure_ascii=False)
print(f"timing.json: {len(line_starts)} baris, {len(words)} kata, total {TOTAL:.1f} dtk ({NF} frame)")
if "--timing" in sys.argv:
    sys.exit(0)

LS = [s / FPS for s in line_starts]
LE = [s / FPS for s in line_ends]


def wsec(i: int, k: int) -> float:
    a = line_starts[i]
    ws = [w for w in words if w["from"] >= a]
    return ws[min(k, len(ws) - 1)]["from"] / FPS


def bp(x, lo, hi, o=4):
    return sosfiltfilt(butter(o, [lo, hi], "bandpass", fs=SR, output="sos"), x).astype(np.float32)


def lp(x, fc, o=4):
    return sosfiltfilt(butter(o, fc, "lowpass", fs=SR, output="sos"), x).astype(np.float32)


out = np.zeros((int(SR * TOTAL) + SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
vo[: len(raw)] = raw[: len(vo)]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
# baris radio: pita 320–3200 Hz + saturasi ringan + desis statis
RADIO = (5, 9, 15)
for i in RADIO:
    a, b = int((LS[i] - 0.05) * SR), int((LE[i] + 0.15) * SR)
    seg = vo[a:b]
    r = bp(seg, 320, 3200)
    r = np.tanh(r * 2.2) / np.tanh(2.2)
    r *= 0.95 * np.abs(seg).max() / max(1e-6, np.abs(r).max())
    n = len(r); fade = np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (0.02 * SR))
    vo[a:b] = r * fade + seg * (1 - fade)
    rng = np.random.default_rng(i)
    st = bp(rng.standard_normal(b - a + int(0.3 * SR)).astype(np.float32), 1500, 6000) * 0.03
    E.put(out, st, LS[i] - 0.15, 1.0)
    E.put(out, kit("bip"), LS[i] - 0.18, 0.06)
    E.put(out, kit("bip"), LE[i] + 0.12, 0.05)
out[:, 0] += vo
out[:, 1] += vo


# ---------------------------------------------------------------- musik sinematik: D minor, 104 bpm
def musik(total: float, ip_t, ip_v) -> np.ndarray:
    N = int(SR * total) + SR
    m = np.zeros((N, 2), np.float32)
    beat = 60.0 / 104.0
    prog = [(73.42, 87.31, 110.0), (58.27, 73.42, 87.31), (87.31, 110.0, 130.81), (65.41, 82.41, 98.0)]  # Dm Bb F C

    def pad(fs, dur, bright=0.5):
        n = int(SR * dur); t = np.arange(n) / SR
        x = np.zeros(n, np.float32)
        for f in fs:
            for h in range(1, 7):  # gergaji teredam = senar/brass hangat
                x += (np.sin(2 * np.pi * f * h * t * (1 + 0.002 * h)) / h * (bright ** (h - 1))).astype(np.float32)
        env = np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.5)
        return (x / len(fs) * env).astype(np.float32)

    def ostinato(f, d=0.14):
        n = int(SR * d); t = np.arange(n) / SR
        x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2 * t) + 0.25 * np.sin(2 * np.pi * f * 3 * t)
        return (x * np.exp(-t * 14) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.02)).astype(np.float32)

    def taiko(f=55, d=0.6, seed=0):
        n = int(SR * d); t = np.arange(n) / SR
        rng = np.random.default_rng(seed)
        body = np.sin(2 * np.pi * f * t * (1 + 0.6 * np.exp(-t * 25))) * np.exp(-t * 6)
        slap = lp(rng.standard_normal(n).astype(np.float32), 1800) * np.exp(-t * 40) * 0.5
        return ((body + slap) * np.minimum(1, t / 0.002) * np.minimum(1, (d - t) / 0.05)).astype(np.float32)

    def brass(fs, d):
        n = int(SR * d); t = np.arange(n) / SR
        x = sum(sum(np.sin(2 * np.pi * f * h * t) / h ** 0.8 for h in range(1, 9)) for f in fs) / len(fs)
        env = np.minimum(1, t / 0.06) * np.exp(-t * 1.2) * np.minimum(1, (d - t) / 0.1)
        return lp((x * env).astype(np.float32), 2600)

    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        ch = prog[k % 4]
        bar = beat * 4
        E.put(m, pad([c * 2 for c in ch], bar + 0.5, 0.35 + 0.3 * inten), t, 0.10 + 0.08 * inten)
        E.put(m, pad([ch[0]], bar + 0.5, 0.3), t, 0.18)
        if inten > 0.75:
            E.put(m, brass([c * 4 for c in ch], bar * 0.9), t, 0.06 * inten)
        for s in range(16):
            ts = t + s * beat / 4
            if ts >= total:
                break
            if inten > 0.45:
                E.put(m, ostinato(ch[s % 3] * 4), ts, 0.07 * inten, -0.3 if s % 2 else 0.3)
            if inten > 0.3 and s in (0, 8):
                E.put(m, taiko(52, 0.7, s + k), ts, 0.30 * inten)
            if inten > 0.6 and s in (6, 10, 14):
                E.put(m, taiko(80, 0.35, s), ts, 0.18 * inten, 0.25)
            if inten > 0.85 and s in (3, 11, 13, 15):
                E.put(m, taiko(130, 0.2, s), ts, 0.12 * inten, -0.25)
        k += 1
        t += bar
    return m


IP_T = [0, LS[2], LS[4], LS[6] - 0.3, LS[6], LS[7], LS[10], LS[13], LS[16], LS[17], wsec(17, 13), LS[18]]
IP_V = [0.15, 0.25, 0.3, 0.2, 0.75, 0.95, 0.8, 0.35, 0.2, 0.3, 0.95, 0.9]
mus = musik(TOTAL, IP_T, IP_V)[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1.0 - 0.38 * np.clip(env * 3, 0, 1)
g = np.ones(len(out), np.float32)


def bisu(a, b, masuk=0.25, keluar=0.25):
    ia, ib = int(a * SR), int(b * SR)
    na, nb = int(masuk * SR), int(keluar * SR)
    g[max(0, ia - na): ia] *= np.linspace(1, 0, min(na, ia))
    g[ia:ib] = 0
    g[ib: ib + nb] *= np.linspace(0, 1, nb)


bisu(LE[3] + 0.02, LE[3] + 0.5, 0.1, 0.05)            # hening sepersekian detik setelah "Indonesia menolak" → dentuman
bisu(LS[6] - 0.9, LS[6] - 0.15, 0.4, 0.05)             # hening sebelum Garuda-X meluncur
bisu(wsec(11, 1), wsec(11, 1) + 0.9, 0.05, 0.3)        # "Jakarta padam": musik terpotong sesaat
ia = int((LS[18] - 0.4) * SR)                          # Arunika: musik dipotong total sampai habis
g[ia - int(0.6 * SR): ia] *= np.linspace(1, 0, int(0.6 * SR)); g[ia:] = 0
out[: len(mus)] += mus * (0.30 * duck[: len(mus), None] * g[: len(mus), None])


# ---------------------------------------------------------------- bunyi buatan
def nada(f, d, a=0.01, r=0.3):
    n = int(SR * d); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * np.minimum(1, t / a) * np.minimum(1, (d - t) / r)).astype(np.float32)


def sirene(d=6.0):
    n = int(SR * d); t = np.arange(n) / SR
    f = 520 + 260 * np.sin(2 * np.pi * t / 3.2 - np.pi / 2)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    x = lp(x.astype(np.float32), 1600) * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 1.2)
    return x.astype(np.float32)


def jet(d=2.4, f0=180, seed=1):
    """deru jet lewat: derau berpita + nada turbin, Doppler turun"""
    n = int(SR * d); t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    roar = bp(rng.standard_normal(n).astype(np.float32), 200, 3500)
    dop = f0 * 4 * (1.18 - 0.36 / (1 + np.exp(-(t - d * 0.45) * 5)))
    whine = 0.35 * np.sin(2 * np.pi * np.cumsum(dop) / SR)
    env = np.exp(-((t - d * 0.45) / (d * 0.22)) ** 2)
    return ((roar + whine) * env).astype(np.float32)


def turun_daya(d=1.6, f0=420):
    n = int(SR * d); t = np.arange(n) / SR
    f = f0 * np.exp(-t * 2.2) + 30
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.5) * np.minimum(1, t / 0.01)).astype(np.float32)


def detak(d=0.9):
    x = np.zeros(int(SR * d), np.float32)
    for dt, a in ((0.0, 1.0), (0.22, 0.7)):
        y = nada(48, 0.16, 0.003, 0.08) * np.exp(-np.arange(int(SR * 0.16)) / SR * 18)
        i = int(dt * SR); x[i: i + len(y)] += y * a
    return x


def arunika(d=6.0):
    """nada tunggal purba: A rendah + kuint berkilau perlahan"""
    n = int(SR * d); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 110 * t) + 0.5 * np.sin(2 * np.pi * 165 * t + np.sin(t * 2)) + 0.18 * np.sin(2 * np.pi * 440 * t) * (0.5 + 0.5 * np.sin(t * 5))
    return (x * np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.5)).astype(np.float32)


def subdrone(d, f=36):
    n = int(SR * d); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 1.5 * t + 0.3) + 0.2 * np.sin(2 * np.pi * f * 2 * t)
    return (x * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 1.0)).astype(np.float32)


# ---------------------------------------------------------------- 0–LS2 hook: sub-bass, angin, sirene jauh, bayangan pesawat
E.bed(out, kit("angin_kencang", dur=LS[2] + 1), 0, LS[2] + 1, 0.06, fade=0.8)
E.bed(out, kit("ombak", dur=LS[1] + 1), 0, LS[1] + 1, 0.05, fade=0.6)
E.put(out, kit("hentak_bass"), 0.0, 0.3)
E.put(out, subdrone(LS[2] + 0.5, 34), 0.0, 0.16)
E.put(out, sirene(LS[2] + 1.2), 0.6, 0.05, -0.3)
for k, t in enumerate([0.5, 1.3, wsec(1, 6), wsec(1, 9), wsec(1, 12)]):
    E.put(out, jet(2.6, 150 + 20 * k, k), t, 0.16 + 0.03 * k, -0.5 + 0.25 * k)
# ultimatum: radio statis, hologram, hitung mundur
E.put(out, kit("statis_naik"), LS[2] - 0.2, 0.12)
E.put(out, kit("hud"), wsec(2, 1), 0.12)
for j in range(6):
    E.put(out, kit("hud_hitung"), wsec(2, 6) + j * 0.5, 0.06)
E.put(out, kit("alarm_salah"), wsec(2, 12), 0.07)
E.put(out, kit("tik"), LE[3] - 0.05, 0.2)             # transmisi ditutup
E.put(out, kit("debam"), LE[3] + 0.5, 0.42)            # dentuman setelah hening
E.put(out, kit("sub_drop"), LE[3] + 0.5, 0.25)
# Garuda: tebing terbelah, pintu hanggar, mesin menyala satu-satu
E.put(out, kit("beton_runtuh"), wsec(4, 5), 0.22)
E.put(out, kit("logam_mengerang"), wsec(4, 6), 0.2)
E.bed(out, kit("ombak", dur=3), wsec(4, 6), wsec(4, 6) + 3, 0.05, fade=0.5)   # air terjun
for j in range(3):
    E.put(out, lp(kit("mesin_ngebut"), 1400), LS[5] + 0.1 + j * 0.45, 0.10 + 0.03 * j, -0.4 + 0.4 * j)
E.put(out, kit("lesat"), LS[6] + 0.05, 0.3)
E.put(out, jet(2.0, 220, 9), LS[6] + 0.1, 0.3, 0.3)
E.put(out, jet(2.4, 200, 10), wsec(6, 5), 0.24, -0.3)
E.put(out, kit("desir_cepat"), wsec(6, 6), 0.2)
# duel di badai: petir, alarm kokpit, tembakan, ledakan
E.bed(out, kit("hujan_deras", dur=LS[13] - LS[7] + 1), LS[7], LS[13] + 1, 0.07, fade=0.8)
E.put(out, kit("guntur"), LS[7] + 0.1, 0.32)
E.put(out, kit("petir_retak"), wsec(8, 0), 0.32)
E.put(out, kit("ledakan"), wsec(7, 5), 0.24, -0.3)
for j, t in enumerate(np.arange(wsec(8, 2), LS[9] - 0.2, 0.32)):
    E.put(out, kit("pop"), t, 0.07, 0.3 if j % 2 else -0.3)  # tembakan futuristis kecil
E.put(out, kit("ledakan"), wsec(8, 3), 0.26, 0.4)
for j in range(4):
    E.put(out, kit("bip"), wsec(8, 7) + j * 0.16, 0.07)   # alarm kunci sasaran
E.put(out, jet(2.0, 240, 11), wsec(8, 8), 0.24, 0.2)
E.put(out, kit("desir_cepat"), LS[9] - 0.4, 0.2)        # masuk awan
E.put(out, kit("guntur"), LE[9] - 0.2, 0.22)
E.put(out, kit("ledakan"), LE[9] + 0.05, 0.2, -0.4)
# tiga front: kapal, ombak, Jakarta padam, pasukan
E.bed(out, kit("ombak", dur=LS[11] - LS[10] + 0.5), LS[10], LS[11] + 0.5, 0.12, fade=0.3)
E.put(out, kit("ledakan"), wsec(10, 3), 0.28)
E.put(out, kit("logam_bentur"), wsec(10, 6), 0.18)
E.put(out, turun_daya(1.8, 380), wsec(11, 1) - 0.05, 0.3)
E.put(out, kit("listrik_sengat"), wsec(11, 1), 0.12)
E.put(out, kit("baling_kipas"), LS[12] + 0.2, 0.14, -0.3)
E.put(out, kit("kaca_pecah"), wsec(12, 4), 0.18, 0.3)
for j, t in enumerate(np.arange(LS[12] + 0.6, LE[12], 0.55)):
    E.put(out, kit("pop"), t, 0.06, (-1) ** j * 0.4)
# Titan: nada rendah panjang, perkusi berkurang, layar padam, alarm berlapis, detak jantung
E.put(out, subdrone(LS[17] - LS[13] + 1.0, 32), LS[13] - 0.3, 0.3)
E.put(out, kit("sub_drop"), LS[13], 0.3)
E.put(out, kit("logam_mengerang"), wsec(13, 3), 0.16)
for j in range(4):
    E.put(out, kit("tik"), wsec(14, 2) + j * 0.35, 0.16)            # layar padam satu per satu
E.put(out, kit("alarm_salah"), wsec(14, 1), 0.08)
E.put(out, kit("alarm_salah"), wsec(14, 4), 0.07)
for j, t in enumerate(np.arange(LS[16] - 0.2, LS[17] + 1.6, 0.85)):
    E.put(out, detak(), t, 0.36 - 0.03 * j)
# "rumah" → musik naik, formasi Garuda kembali (tanpa ledakan di atas dialog)
E.put(out, kit("lesat"), LE[17] + 0.05, 0.22)
E.put(out, jet(2.2, 210, 21), LE[17] + 0.1, 0.18, -0.2)
# Arunika: semua audio tersedot, nada tunggal, angin, mesin mati, denyut penutup
E.put(out, kit("sub_drop"), wsec(18, 4), 0.3)
E.put(out, arunika(TOTAL - wsec(18, 4)), wsec(18, 4) - 0.2, 0.2)
E.bed(out, kit("angin", dur=TOTAL - LS[18] + 0.5), LS[18], TOTAL, 0.06, fade=1.0)
for j in range(4):
    E.put(out, turun_daya(1.4, 300 + 40 * j), wsec(19, 0) + j * 0.22, 0.12, (j - 1.5) * 0.3)
for j, t in enumerate([wsec(20, 5), wsec(20, 5) + 1.0, wsec(20, 5) + 2.0]):
    E.put(out, nada(40, 0.7, 0.01, 0.5) * np.exp(-np.arange(int(SR * 0.7)) / SR * 4), t, 0.4 - 0.08 * j)
fo = int((TOTAL - 0.8) * SR)
out[fo: len(out)] *= np.linspace(1, 0, len(out) - fo)[:, None]

out = out[: int(SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/perang_khatulistiwa_mentah.wav")
from scipy.io import wavfile  # noqa: E402

wavfile.write(tmp, SR, (out / max(np.abs(out).max(), 1e-6) * 0.95 * 32767).astype(np.int16))
dst = os.path.join(ROOT, "public/audio/perang_khatulistiwa_master.mp3")
ukur = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=150:makeup=1,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(ukur[ukur.rindex("{"):])
lf = f"acompressor=threshold=-20dB:ratio=2.5:attack=8:release=150:makeup=1,loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},alimiter=limit=0.84:attack=5:release=80:level=false"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", lf, "-ar", "44100", "-b:a", "192k", dst], check=True)
print("master:", dst, f"{TOTAL:.1f} dtk")

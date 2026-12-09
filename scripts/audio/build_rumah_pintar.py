"""Audio + linimasa "Rumah Pintar" (hacker Dimas, fiksi): narasi VoxCPM2 dodi + musik terus + dangdut + SFX padat.

  python3 scripts/audio/build_rumah_pintar.py
Masukan : src/videos/rumah-pintar/data/voice.json + klip out/voice/rumah_pintar/*.wav (voice_vox.py, Colab GPU)
Keluaran: src/videos/rumah-pintar/data/timing.json  {fps, total, lineStarts, words[{w, from, to, line}]}
          public/audio/rumah_pintar.wav (-14 LUFS)

Linimasa adegan dikunci langsung ke kata narasi (src/videos/rumah-pintar/linimasa.ts membaca timing.json),
jadi SFX di sini juga ditaruh pada frame kata yang sama -> gambar, suara, dan narasi cocok per kata.
"""
import json
import os
import re
import subprocess
import sys
import wave

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_engine as E  # noqa: E402
from sfx_kit import kit  # noqa: E402

FPS = 30
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATA = os.path.join(ROOT, "src/videos/rumah-pintar/data")
SFX = os.path.join(ROOT, "public/sfx")
LEAD = 6          # frame sebelum kalimat pertama (frame 0 sudah aksi + SFX)
GAP = (4, 3, 4, 3, 3, 4, 8, 3)   # jeda (frame) sebelum kalimat ke-i (i>0); jeda 8 = napas sebelum payoff
TAIL = 26         # ekor setelah kata terakhir

voice = json.load(open(os.path.join(DATA, "voice.json")))
lines = [ln for sc in voice["scenes"] for ln in sc["lines"]]
assert len(lines) == 8, len(lines)


def baca(path):
    with wave.open(os.path.join(ROOT, path)) as wf:
        sr = wf.getframerate()
        y = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32767
    if sr != E.SR:
        y = np.interp(np.linspace(0, len(y) - 1, int(len(y) * E.SR / sr)), np.arange(len(y)), y).astype(np.float32)
    return y


def selaras(ln):
    """timing dari Whisper, ejaan dari naskah (token '-xxx' digabung ke kata sebelumnya)."""
    ws = []
    for w, a, b in ln["wordsSec"]:
        if ws and w.startswith("-"):
            ws[-1] = [ws[-1][0] + w, ws[-1][1], b]
        else:
            ws.append([w, a, b])
    naskah = ln["text"].replace("...", "… ").replace("…", "… ").split()
    naskah = [w for w in naskah if w != "…"]
    if len(naskah) == len(ws):
        return [[t, a, b] for t, (_, a, b) in zip(naskah, ws)]
    # jumlah kata beda (mis. "dikunci" -> "di kunci"): ejaan naskah, waktu dari posisi huruf proporsional
    print("  ~ selaras proporsional:", ln["text"])
    return [list(x) for x in E.align_script(" ".join(naskah), ws, ws[-1][2] if ws else 1.0)]


# --- kalimat dirangkai rapat (gaya acuan: nyaris tanpa jeda)
starts, clips = [], []
t = LEAD
for i, ln in enumerate(lines):
    y = baca(ln["file"])
    # potong hening di awal/akhir klip agar jeda benar-benar rapat
    env = np.abs(y) > 0.015
    a = max(0, int(np.argmax(env)) - int(0.03 * E.SR))
    b = min(len(y), len(y) - int(np.argmax(env[::-1])) + int(0.06 * E.SR))
    off = a / E.SR
    y = y[a:b]
    if i:
        t += GAP[i]
    starts.append(t)
    clips.append((y, off))
    t += int(round(len(y) / E.SR * FPS))

words = []
for li, (ln, s, (y, off)) in enumerate(zip(lines, starts, clips)):
    for w, a, b in selaras(ln):
        words.append({"w": w, "from": s + int(round((a - off) * FPS)), "to": s + int(round((b - off) * FPS)), "line": li})
for w in words:
    w["from"] = max(0, w["from"])
total = max(t + TAIL, words[-1]["to"] + TAIL)
assert total <= 1500, f"durasi {total / FPS:.1f} dtk > 50 dtk: pangkas naskah"
json.dump({"fps": FPS, "total": total, "lineStarts": starts, "words": words},
          open(os.path.join(DATA, "timing.json"), "w"), indent=1, ensure_ascii=False)
TOTAL = total / FPS
print(f"total {TOTAL:.2f} dtk ({total} frame), kalimat mulai {starts}")


def kata(li, awal, ke=0):
    """detik awal kata (baris li) yang diawali `awal` (huruf kecil, tanpa tanda baca)."""
    c = [w for w in words if w["line"] == li and re.sub(r"[^a-z0-9]", "", w["w"].lower()).startswith(awal)]
    return c[min(ke, len(c) - 1)]["from"] / FPS


def kata_akhir(li, awal):
    c = [w for w in words if w["line"] == li and re.sub(r"[^a-z0-9]", "", w["w"].lower()).startswith(awal)]
    return c[0]["to"] / FPS


def foley(rel):
    return E.norm(E.load_wav(os.path.join(SFX, rel)), 0.9)


L = lambda i: starts[i] / FPS  # noqa: E731

# ------------------------------------------------------------------ dangdut prosedural (kendang + suling)
def dangdut(dur, seed=5):
    """Pola kendang dangdut 'dung-tak' ±132 bpm + suling pentatonik; mono."""
    bpm = 132.0
    beat = 60 / bpm
    n = int(E.SR * dur) + E.SR
    out = np.zeros(n, np.float32)

    def dung(f0=120, f1=62, d=0.32):
        m = int(E.SR * d)
        tt = np.arange(m) / E.SR
        f = f1 + (f0 - f1) * np.exp(-tt * 18)
        return (np.sin(2 * np.pi * np.cumsum(f) / E.SR) * np.exp(-tt * 9)).astype(np.float32)

    def tak(k):
        m = int(E.SR * 0.09)
        tt = np.arange(m) / E.SR
        x = E.bp(E.nz(m, seed + k), 900, 5000) * np.exp(-tt * 55) + np.sin(2 * np.pi * 420 * tt) * np.exp(-tt * 40) * 0.5
        return x.astype(np.float32)

    def suling(f, d):
        m = int(E.SR * d)
        tt = np.arange(m) / E.SR
        vib = 1 + 0.012 * np.sin(2 * np.pi * 5.5 * tt)
        x = np.sin(2 * np.pi * np.cumsum(f * vib) / E.SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(f * vib) / E.SR)
        x += E.lp(E.nz(m, seed + int(f)), 3000) * 0.08
        return (x * np.minimum(1, tt / 0.04) * np.minimum(1, (d - tt) / 0.06)).astype(np.float32)

    def put(clip, tsec, g):
        i0 = int(tsec * E.SR)
        if i0 >= n:
            return
        seg = clip[: n - i0]
        out[i0:i0 + len(seg)] += seg * g

    # pola per 2 ketuk (8 langkah 1/8): dung . tak dung . tak . tak
    pola = ["D", "", "T", "D", "", "T", "", "T"]
    mel = [587.3, 659.3, 698.5, 880.0, 784.0, 698.5, 659.3, 587.3, 523.3, 587.3, 659.3, 587.3]
    k, tt = 0, 0.0
    while tt < dur:
        p = pola[k % 8]
        if p == "D":
            put(dung(), tt, 0.9)
        elif p == "T":
            put(tak(k), tt, 0.55)
        if k % 4 == 0:
            put(suling(mel[(k // 4) % len(mel)], beat * 1.8), tt, 0.32)
        if k % 2 == 0:  # bas
            m = int(E.SR * beat * 0.45)
            ts = np.arange(m) / E.SR
            put((np.sin(2 * np.pi * [98, 98, 110, 87.3][(k // 8) % 4] * ts) * np.exp(-ts * 6)).astype(np.float32), tt, 0.45)
        k += 1
        tt += beat / 2
    return E.norm(out[: int(E.SR * dur)], 0.9)


# ------------------------------------------------------------------ mix
out = np.zeros((int(E.SR * TOTAL) + E.SR, 2), np.float32)
vo = np.zeros(len(out), np.float32)
for s, (y, _) in zip(starts, clips):
    y = E.vo_polish(y)
    i0 = int(s / FPS * E.SR)
    vo[i0:i0 + len(y)] += y[: len(vo) - i0]
vo = vo / max(1e-6, np.abs(vo).max()) * 0.85
out[:, 0] += vo
out[:, 1] += vo

# musik terus, naik di eskalasi, ducking ringan (-4 dB) di bawah narasi
t_esk, t_pay = L(4), L(6)
mus = E.music_bed(TOTAL, [0, t_esk, L(5), t_pay, TOTAL], [0.6, 0.75, 0.95, 0.7, 0.8], [])[: len(out)]
env = np.convolve((np.abs(vo) > 0.02).astype(np.float32), np.ones(int(0.25 * E.SR)) / int(0.25 * E.SR), "same")
duck = 1.0 - 0.37 * np.clip(env * 3, 0, 1)
out[: len(mus)] += mus * (0.26 * duck[: len(mus), None])

# suasana kompleks sore
E.bed(out, kit("angin", dur=TOTAL), 0, TOTAL, 0.08, fade=0.6)
E.bed(out, kit("kicau_burung"), 0.3, 1.2, 0.12, fade=0.1, pan=0.5)

# dangdut tetangga: teredam (low-pass) saat di kamar / jauh, penuh saat speaker rumah Dimas ikut memutar
dd = dangdut(TOTAL)
t_dd0, t_dd1 = kata(1, "tetangganya"), L(3)
E.bed(out, E.lp(dd[: int((t_dd1 - t_dd0 + 0.6) * E.SR)], 1800), t_dd0, t_dd1 + 0.4, 0.34, fade=0.25, pan=0.35)
t_dd = kata(5, "dangdut")
E.bed(out, dd[: int((TOTAL - t_dd) * E.SR)], t_dd - 0.05, TOTAL, 0.5, fade=0.15, pan=-0.1)
E.bed(out, E.lp(dd[: int((TOTAL - L(6)) * E.SR)], 2500), L(6), TOTAL, 0.18, fade=0.4, pan=0.4)  # tetangga datang membawa dangdutnya

# --- 1 hook: pintu dibanting tepat 0,4 dtk, kunci, layar kulkas
E.put(out, kit("desir_cepat"), 0.0, 0.4, -0.3)
E.put(out, kit("pintu_banting"), 0.40, 0.95)
E.put(out, kit("hentak_bass"), 0.38, 0.55)
E.put(out, foley("foley/impact_punch.wav"), 0.43, 0.35, 0.1)
E.put(out, kit("bip", dur=0.12), 0.75, 0.3, 0.2)
E.put(out, kit("teguk"), 0.95, 0.3, 0.0)
E.put(out, kit("desir_cepat"), kata(0, "oleh") - 0.15, 0.45, 0.5)
E.put(out, kit("alarm_salah"), kata(0, "kulkasnya"), 0.5, 0.4)
# --- 2 kenapa: terbang masuk jendela kamar, keluar ke rumah tetangga, kaca bergetar
E.put(out, kit("desir_cepat"), L(1) - 0.1, 0.45, -0.4)
E.put(out, foley("foley/ui_click.wav"), kata(1, "hacker"), 0.3)
E.put(out, kit("desir_cepat"), kata(1, "tetangganya") - 0.12, 0.5, 0.5)
for k in range(5):
    E.put(out, foley("foley/impact_glass.wav"), kata(1, "kaca") + k * 0.18, 0.12, 0.6 - k * 0.1)
# --- 3 rencana: klik klik klik ENTER
E.put(out, kit("desir_cepat"), L(2) - 0.1, 0.45, 0.4)
for k, w in enumerate(("tiga", "klik", "satu")):
    E.put(out, foley("foley/ui_click.wav"), kata(2, w) + 0.05, 0.55, 0.1 * k)
E.put(out, foley("foley/impact_wood_heavy.wav"), kata(2, "enter"), 0.6)
E.put(out, kit("hentak_bass"), kata(2, "enter"), 0.4)
E.put(out, kit("kilau_berhasil"), kata(2, "beres"), 0.4, 0.2)
# --- 4 salah: angka 2 merah, koneksi ke rumah sendiri
E.put(out, kit("hud_hitung"), kata(3, "salah"), 0.35)
E.put(out, kit("alarm_salah"), kata(3, "angka"), 0.4)
E.put(out, kit("teguk"), kata(3, "yang"), 0.4)
E.put(out, kit("desir_cepat"), kata(3, "rumahnya") - 0.2, 0.55, -0.3)
E.put(out, kit("hentak_bass"), kata(3, "sendiri"), 0.5)
# --- 5 kacau: kunci, penyiram, robot vakum
E.put(out, foley("foley/impact_metal_light.wav"), kata(4, "terkunci"), 0.7)
E.put(out, kit("bip", dur=0.25), kata(4, "terkunci") + 0.12, 0.35)
E.put(out, foley("foley/door_close.wav"), kata(4, "pintu") + 0.05, 0.4, 0.1)
E.put(out, kit("uap_semprot"), kata(4, "penyiram"), 0.55, -0.2)
E.bed(out, E.hp(kit("hujan", dur=3.0), 900), kata(4, "penyiram"), kata(4, "robot") + 0.8, 0.28, fade=0.2, pan=-0.2)
E.put(out, kit("teguk"), kata(4, "mukanya"), 0.45)
E.bed(out, kit("baling_kipas", dur=4.0), kata(4, "robot"), L(5) + 0.6, 0.25, fade=0.2, pan=0.3)
E.put(out, kit("lesat"), kata(4, "mengejarnya"), 0.5, 0.4)
E.put(out, foley("foley/impact_soft.wav"), kata(4, "keliling"), 0.6)
E.put(out, kit("pantul_komik"), kata(4, "keliling") + 0.05, 0.35)
for k in range(3):
    E.put(out, foley("foley/footstep_grass_01.wav"), kata(4, "mengejarnya") + k * 0.22, 0.3, -0.3 + k * 0.3)
# --- 6 eskalasi: lampu berkedip, garasi naik-turun, speaker rumah Dimas
E.put(out, kit("desir_cepat"), L(5) - 0.12, 0.5, 0.0)
for k in range(4):
    E.put(out, kit("listrik_sengat"), kata(5, "lampu") + k * 0.2, 0.18, -0.4 + k * 0.25)
for k in range(3):
    E.put(out, foley("foley/impact_metal_heavy.wav"), kata(5, "garasi") + 0.35 + k * 0.55, 0.32, 0.5)
E.put(out, kit("logam_mengerang"), kata(5, "naik"), 0.22, 0.5)
E.put(out, kit("hentak_bass"), kata(5, "dangdut"), 0.65)
# --- 7 payoff: tetangga joget, pintu terbuka
E.put(out, kit("desir_cepat"), L(6) - 0.15, 0.45, 0.4)
E.put(out, kit("langkah_kaki"), L(6) + 0.2, 0.3, 0.3)
E.put(out, foley("foley/ui_switch.wav"), kata(6, "tetangganya"), 0.4)
E.put(out, foley("foley/door_open.wav"), kata(6, "tetangganya") + 0.15, 0.55)
E.put(out, kit("pantul_komik"), kata(6, "joget"), 0.4)
# --- 8 callback: layar kulkas ganti pemilik
E.put(out, kit("desir_cepat"), L(7) - 0.12, 0.45, -0.3)
E.put(out, kit("pop"), kata(7, "kulkasnya"), 0.45)
E.put(out, kit("kilau_berhasil"), kata(7, "oleh"), 0.4, 0.3)
E.put(out, kit("teguk"), kata(7, "tetangga") + 0.35, 0.5)

out = out[: int(E.SR * TOTAL)]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
tmp = os.path.join(ROOT, "out/rumah_pintar_mentah.wav")
wavfile.write(tmp, E.SR, (out / max(1e-6, np.abs(out).max()) * 0.9).astype(np.float32))
dst = os.path.join(ROOT, "public/audio/rumah_pintar.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false", "-ar", "44100", dst], check=True)
print("OK", dst)

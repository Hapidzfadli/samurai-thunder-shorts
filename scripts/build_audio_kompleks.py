"""Audio video satu-shot "Kompleks" (UjiKompleks, 1530 frame = 51 dtk): musik + efek suara, tanpa narasi.
Disinkronkan dengan jalur kamera & aksi di src/KompleksKotak.tsx (frame → detik = f/30).
Keluaran: public/audio/kompleks_master.mp3 (-14 LUFS).
"""
import importlib.util
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent


def _load(name, rel):
    spec = importlib.util.spec_from_file_location(name, ROOT / rel)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


E = _load("emu_audio", "scripts/build_audio_emu.py")
K = _load("kel_audio", "scripts/build_audio_kelompok.py")
AWAN = _load("awan_audio", "scripts/build_audio_awan.py")
SR = E.SR
put, norm, nz, bp, lp = E.put, E.norm, E.nz, E.bp, E.lp
OUT = ROOT / "public" / "audio" / "kompleks_master.mp3"
VOICE_JSON = ROOT / "src" / "kotak_voice.json"
TIMING_JSON = ROOT / "src" / "kompleks_timing.json"
# detik mulai tiap kalimat (mengikuti titik berhenti kamera); (adegan, indeks) -> (detik, pan)
STARTS = {
    ("s01_hook", 0): (0.10, 0.0), ("s02_kenapa", 0): (3.55, 0.0), ("s03_tukang", 0): (6.70, 0.0),
    ("s04_loket", 0): (11.85, 0.3), ("s04_loket", 1): (13.10, 0.0), ("s05_rencana", 0): (13.90, 0.0),
    ("s06_salah", 0): (17.60, 0.0), ("s07_kotak", 0): (23.90, 0.0), ("s07_kotak", 1): (27.80, 0.0),
    ("s08a_pindai", 0): (34.80, 0.0), ("s08b_layar", 0): (38.30, 0.0), ("s08c_congkel", 0): (40.40, 0.0),
    ("s08_ketahuan", 1): (42.00, -0.2), ("s08_ketahuan", 0): (44.00, 0.0), ("s08_ketahuan", 2): (46.00, 0.2),
    ("s09_twist", 0): (48.20, 0.0),
}
FPS = 30
TOTAL = 1560 / FPS


def R(fo):
    return fo / 1.2 if fo < 440 else fo - 73


def T(f):
    return R(f) / FPS


def bed(out, clip, t0, t1, gain, fade=0.8, pan=0.0):
    """lapisan suasana: ulang `clip` sepanjang t0..t1 dengan fade in/out"""
    n = int((t1 - t0) * SR)
    c = np.resize(clip, n).astype(np.float32)
    tt = np.arange(n) / SR
    env = np.minimum(1.0, tt / max(fade, 1e-3)) * np.minimum(1.0, (t1 - t0 - tt) / max(fade, 1e-3))
    put(out, c * env.astype(np.float32), t0, gain, pan)


def stab(freqs=(293.7, 349.2, 440.0), dur=0.35):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = sum(np.sign(np.sin(2 * np.pi * f * t)) * 0.3 + np.sin(2 * np.pi * f * t) * 0.4 for f in freqs) * np.exp(-t * 7)
    return norm(lp(x.astype(np.float32), 3500), 0.7)


def _env(n, k):
    return np.exp(-np.arange(n) / SR * k).astype(np.float32)


def crate_slam(seed=1):
    """tutup/peti menghantam kayu: dentuman rendah + 'blok' kayu + serpihan"""
    r = np.random.default_rng(seed)
    n = int(SR * 0.55)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * (95 - 30 * t) * t) * _env(n, 9) * 1.0
    wood = lp(r.standard_normal(n).astype(np.float32), 1800) * _env(n, 22) * 0.9
    clack = np.sin(2 * np.pi * 620 * t) * _env(n, 60) * 0.5
    return norm((body + wood + clack).astype(np.float32), 0.95)


def nail_hit(seed=2):
    """palu menghantam paku: 'tak' logam tinggi + 'dok' kayu"""
    r = np.random.default_rng(seed)
    n = int(SR * 0.22)
    t = np.arange(n) / SR
    metal = (np.sin(2 * np.pi * 2900 * t) + 0.6 * np.sin(2 * np.pi * 4300 * t)) * _env(n, 55) * 0.8
    dok = np.sin(2 * np.pi * 210 * t) * _env(n, 30) * 0.9
    tick = bp(r.standard_normal(n).astype(np.float32), 3200, 1500) * _env(n, 90) * 0.4 if False else lp(r.standard_normal(n).astype(np.float32), 5000) * _env(n, 120) * 0.4
    return norm((metal + dok + tick).astype(np.float32), 0.95)


def wood_knock(seed=3):
    n = int(SR * 0.3)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 175 * t) + 0.5 * np.sin(2 * np.pi * 330 * t)) * _env(n, 26)
    return norm(x.astype(np.float32), 0.9)


def creak(dur=0.6, f0=420, f1=900, seed=4):
    """paku/papan berderit ditarik: nada saw menyapu naik + getar"""
    r = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * (t / dur) ** 1.4 + 25 * np.sin(2 * np.pi * 23 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sign(np.sin(ph)) * 0.35 + np.sin(ph) * 0.5 + 0.12 * r.standard_normal(n)) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    return norm(lp(x.astype(np.float32), 3800), 0.8)


def wood_crack(seed=5):
    """kayu retak/tutup terlepas: retakan tajam berlapis + dentum"""
    r = np.random.default_rng(seed)
    n = int(SR * 0.7)
    out = np.zeros(n, np.float32)
    for k, (t0, g) in enumerate([(0.0, 1.0), (0.05, 0.7), (0.11, 0.55), (0.2, 0.35)]):
        m = int(SR * 0.09)
        c = r.standard_normal(m).astype(np.float32) * _env(m, 45) * g
        out[int(t0 * SR): int(t0 * SR) + m] += c
    cs = crate_slam(seed)
    out[: len(cs)] += cs * 0.7
    return norm(out, 0.95)


def scrape(dur=0.45, seed=6):
    r = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = lp(r.standard_normal(n).astype(np.float32), 1400) * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * t)) * np.sin(np.pi * np.clip(t / dur, 0, 1))
    return norm(x.astype(np.float32), 0.6)


def gull(seed=1):
    n = int(SR * 0.7)
    t = np.arange(n) / SR
    f = 1500 + 700 * np.sin(2 * np.pi * 3.0 * t) * np.exp(-t * 2) + 400 * np.exp(-t * 4)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.clip(t / 0.7, 0, 1)) ** 1.5
    return norm(x.astype(np.float32), 0.5)


def main():
    N = int(SR * TOTAL)
    sfx = np.zeros((N + SR, 2), np.float32)

    # ------------------------------------------------------------ A. GUDANG (f0-340): aksi sesuai narasi (v6)
    bed(sfx, K.sfx_room(7.0, 41), 0.0, T(345), 0.28, 0.4)
    for f in (6, 16, 28, 42):
        put(sfx, E.sfx_thump(f, 70)[: int(SR * 0.10)], T(f), 0.18, -0.2)         # langkah Bryn
    for k, f in enumerate((15, 23, 29)):
        put(sfx, E.sfx_rustle(0.28, 30 + k), T(f), 0.42, -0.15)                  # bekal dilempar masuk peti
    put(sfx, creak(0.45, 380, 700, 7), T(54), 0.85, -0.2)                        # Bryn memanjat masuk peti
    put(sfx, scrape(0.4, 8), T(84), 0.8)                                         # Dara mendorong tutup
    put(sfx, crate_slam(11), T(96), 1.25)                                        # TUTUP PETI MENUTUP (dentum)
    for k, f in enumerate((102, 113, 124, 135, 146)):                            # Seamus memalu 5 paku cepat (terlihat semua!)
        put(sfx, nail_hit(20 + k), T(f), 1.15, 0.15)
    put(sfx, E.sfx_paper(19), T(156), 0.35)                                      # insert foto/tiket (real f=130)
    put(sfx, crate_slam(12)[: int(SR * 0.3)], T(211), 0.7)                       # stempel TERLALU MAHAL (real f=176)
    put(sfx, creak(0.35, 300, 520, 9), T(254), 0.75)                             # peti diangkat bersama
    for f in range(274, 394, 22):
        put(sfx, E.sfx_thump(f, 80)[: int(SR * 0.10)], T(f), 0.22, 0.1)          # langkah tukang membawa peti
    put(sfx, K.sfx_squeak(0.3), T(295), 0.22, -0.2)
    put(sfx, E.sfx_swoosh(0.8, 22), T(342), 0.3)                                 # lewat pintu hangar
    put(sfx, crate_slam(13), T(412), 0.9)                                        # peti diletakkan di apron

    # ------------------------------------------------------------ C. APRON (f330-620)
    bed(sfx, E.sfx_wind(16.0, 3), T(335), T(800), 0.30, 1.0)
    bed(sfx, E.sfx_engine(10.0, 55.0, 5), T(345), T(660), 0.10, 1.5, 0.4)      # pesawat di kejauhan
    bed(sfx, E.sfx_engine(10.0, 38.0, 6), T(345), T(560), 0.16, 1.2, -0.5)     # forklift melaju & mengangkat peti
    put(sfx, E.sfx_paper(23), T(425), 0.22, 0.4)
    put(sfx, K.sfx_squeak(0.28), T(452), 0.45, 0.0)                            # peti bergoyang halus saat ditanya Marla
    put(sfx, crate_slam(14)[: int(SR * 0.25)], T(494), 0.45, 0.4)              # Bu Marla menstempel clipboard
    bed(sfx, E.sfx_fan(4.4), T(470), T(585), 0.32, 0.4)                        # forklift/ramp naik ke palka
    for k in range(16):
        put(sfx, E.sfx_tik(1800, 80 + k, 0.03), T(472 + 6 * k), 0.07)
    put(sfx, E.sfx_thump(7, 80), T(556), 0.55)                                 # peti menggeser masuk palka
    put(sfx, E.sfx_rustle(0.6, 9), T(552), 0.25)

    # ------------------------------------------------------------ D. PALKA (f595-760): teredam, dingin
    bed(sfx, AWAN.sfx_drone(8.0), T(598), T(790), 0.20, 1.0)
    bed(sfx, E.sfx_engine(9.0, 30.0, 11), T(598), T(790), 0.26, 1.0)
    put(sfx, E.sfx_tik(1400, 3, 0.03), T(610), 0.55)                           # senter klik
    put(sfx, K.sfx_gulp(), T(650), 0.4)
    for f in (690, 735):
        put(sfx, E.sfx_thump(f, 48), T(f), 0.45)                               # turbulensi
        put(sfx, K.sfx_squeak(0.3), T(f + 2), 0.15, 0.3)
    put(sfx, E.sfx_swoosh(1.1, 25), T(764), 0.4)                               # mundur keluar pesawat

    # ------------------------------------------------------------ E. TERBANG (f780-1075)
    put(sfx, E.sfx_swoosh(1.8, 26), T(805), 0.5)                               # crane naik
    bed(sfx, E.sfx_wind(10.0, 17), T(815), T(1085), 0.55, 1.6)                  # angin kencang di atas awan
    for i, f in enumerate((905, 945, 990, 1022, 1052)):
        put(sfx, E.sfx_whiz(f), T(f), 0.28, -0.6 if i % 2 else 0.6)            # awan melintas
    put(sfx, E.sfx_hud(2), T(1066), 0.35)                                       # "ding" tiba
    put(sfx, E.sfx_beep(1175, 0.35), T(1066), 0.3)
    for f, p in ((1075, -0.5), (1100, 0.5)):
        put(sfx, gull(f), T(f), 0.18, p)

    # ------------------------------------------------------------ F. BEA CUKAI LA (fo 1062-1450): pindai, alarm, congkel, blitz
    bed(sfx, K.sfx_room(12.0, 43, murmur=True), T(1070), T(1460), 0.30, 1.2)
    bed(sfx, E.sfx_fan(11.0), T(1090), T(1460), 0.10, 1.0, 0.3)                 # dengung neon
    bed(sfx, E.sfx_fan(3.2), T(1125), T(1255), 0.34, 0.3, -0.1)                 # ban berjalan + pemindai
    put(sfx, E.sfx_swoosh(0.5, 28), T(1135), 0.3, 0.3)                           # tuas pemindai ditarik
    put(sfx, E.sfx_hud(3), T(1165), 0.3)                                         # dengung sinar-X
    for k, f in enumerate(range(1170, 1262, 10)):
        put(sfx, E.sfx_beep(1500 if k % 2 == 0 else 1100, 0.12), T(f), 0.30)     # alarm berkedip
    put(sfx, stab(), T(1214), 0.40)                                              # siluet orang muncul
    for k, f in enumerate((1278, 1286, 1294)):
        put(sfx, wood_knock(30 + k), T(f), 1.0, 0.2)                              # agen mengetuk peti (tuk-tuk-tuk)
    for k, f in enumerate((1280, 1294, 1308)):
        put(sfx, creak(0.55, 420 + 40 * k, 950, 40 + k), T(f), 0.95, 0.1)         # linggis mencongkel: paku berderit
        put(sfx, nail_hit(50 + k)[: int(SR * 0.12)], T(f + 12), 0.5, 0.1)
    put(sfx, wood_crack(60), T(1318), 1.3)                                       # TUTUP TERLEPAS (krak!)
    put(sfx, crate_slam(61), T(1330), 0.7)                                       # tutup jatuh ke belakang
    put(sfx, K.sfx_pop(500), T(1324), 0.4, -0.3)                                 # Pak Hank terkejut
    for f in (1348, 1360, 1378, 1396):
        put(sfx, E.sfx_boing(620 if f % 2 else 520, 0.25), T(f), 0.22)           # Bryn melambai
    for f in (1360, 1378, 1396):
        put(sfx, E.sfx_tik(2600, f, 0.02), T(f), 0.45)                           # blitz kamera
        put(sfx, E.sfx_tinkle(3, f), T(f), 0.18, 0.3)
    for k in range(14):
        put(sfx, E.sfx_tik(1900 + 40 * (k % 3), 90 + k, 0.03), T(1440 + 4 * k), 0.12, 0.4)   # telex mengetik
    put(sfx, E.sfx_door(9), T(1495), 0.3, 0.3)                                   # pintu samping ke kabin
    put(sfx, E.sfx_swoosh(0.9, 27), T(1499), 0.35)

    # ------------------------------------------------------------ G. KABIN (fo 1500-1633)
    bed(sfx, E.sfx_engine(6.0, 45.0, 13), T(1495), TOTAL, 0.20, 0.8)
    bed(sfx, K.sfx_room(6.0, 44), T(1495), TOTAL, 0.18, 0.8)
    put(sfx, E.sfx_beep(1319, 0.28), T(1525), 0.3)                              # chime kabin
    put(sfx, E.sfx_beep(1047, 0.36), T(1525) + 0.3, 0.3)
    put(sfx, E.sfx_boing(700, 0.22), T(1560), 0.25)                              # Bryn tertawa kecil
    put(sfx, E.sfx_tinkle(3, 33), T(1590), 0.3, 0.3)                             # denting gelas

    # ------------------------------------------------------------ musik (march jenaka, intensitas mengikuti cerita)
    ip_t = [0, 3.3, 6.5, 10, 12.8, 17.0, 18.0, 23.5, 25.0, 30, 36, 40, 45, 48.5, TOTAL]
    ip_v = [0.45, 0.45, 0.6, 0.6, 0.65, 0.6, 0.2, 0.2, 0.9, 1.0, 0.8, 0.7, 0.7, 0.55, 0.4]
    mutes = [(17.8, 22.9), (T(1212), T(1218))]
    mus = E.music_bed(TOTAL, ip_t, ip_v, mutes)
    # ------------------------------------------------------------ voiceover (dodi + ara) + timing subtitle
    V = json.loads(VOICE_JSON.read_text())
    voice_full = None
    vo = np.zeros((N + SR, 2), np.float32)
    lines = []
    for sc in V["scenes"]:
        for i, ln in enumerate(sc["lines"]):
            t0, pan = STARTS[(sc["scene"], i)]
            fp = ROOT / ln["file"]
            if fp.exists():
                y = E.load_wav(fp)
            else:
                if voice_full is None:
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "kotak_voice.wav")
                a = int(round((ln["from"] / V["fps"]) * SR))
                b = int(round((ln["to"] / V["fps"]) * SR))
                y = voice_full[a:b]
            put(vo, y, t0, 1.0, pan)
            d = len(y) / SR
            words = [{"w": w, "from": int(round((t0 + a) * FPS)), "to": int(round((t0 + b) * FPS))} for w, a, b in E.align_script(ln["text"], ln["wordsSec"], d)]
            lines.append({"scene": sc["scene"], "text": ln["text"], "from": int(round(t0 * FPS)), "to": int(round((t0 + d) * FPS)), "words": words})
    TIMING_JSON.write_text(json.dumps({"fps": FPS, "total": 1560, "lines": lines}, ensure_ascii=False, indent=1))
    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.08 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = mus[:N] * 0.50 * (1.0 / (1.0 + 7.0 * env))[:, None] + sfx[:N] * (1.0 / (1.0 + 1.2 * env))[:, None] + vo * 1.15
    tt = np.arange(N) / SR
    master *= (np.minimum(1.0, tt / 0.02) * np.clip((TOTAL - tt) / 1.0, 0.0, 1.0))[:, None]
    master = np.tanh(master / (np.max(np.abs(master)) + 1e-6) * 1.4) / np.tanh(1.4) * 0.92
    wav = OUT.with_suffix(".wav")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(master, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", "44100", "-b:a", "192k", str(OUT)], check=True)
    wav.unlink(missing_ok=True)
    print("Selesai:", OUT)


if __name__ == "__main__":
    main()

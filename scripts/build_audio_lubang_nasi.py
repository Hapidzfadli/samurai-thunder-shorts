"""Audio master untuk video Shorts 3D Retro:
"KABUR LEWAT LUBANG 15 CM" (Choi Gap-bok, Korea Selatan 2012).
Membaca src/lubang_nasi_voice.json (hasil VoxCPM2 dodi + ara), menyusun jadwal adegan
dengan jeda aksi penuh, menghasilkan SFX sinkron frame-by-frame + musik ducking (-14 LUFS),
dan menulis public/audio/lubang_nasi_master.mp3 + src/lubang_nasi_timing.json.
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
SR = E.SR
put, norm, nz, lp = E.put, E.norm, E.nz, E.lp

FPS = 30
VOICE_JSON = ROOT / "src" / "lubang_nasi_voice.json"
OUT = ROOT / "public" / "audio" / "lubang_nasi_master.mp3"
TIMING_JSON = ROOT / "src" / "lubang_nasi_timing.json"

# Jeda aksi ekstra (detik): (sebelum baris pertama adegan, antarbaris dalam adegan, sesudah baris terakhir)
SCENE_PAD = {
    "s01_hook":    (0.05, 0.20, 0.45),  # langsung mulai di detik 0!
    "s02_profil":  (0.30, 0.20, 0.45),  # peregangan yoga
    "s03_salep":   (0.35, 0.28, 0.55),  # garuk -> serah tube -> senyum licik
    "s04_tidur":   (0.55, 0.20, 0.65),  # truck ke meja jaga 05:00 + dengkuran
    "s05_umpan":   (0.55, 0.20, 0.80),  # truck balik sel -> 2 bantal -> selimut -> oles salep
    "s06_merayap": (0.40, 0.20, 0.50),  # cutaway 00:00 -> 00:18 kepala & bahu
    "s07_lolos":   (0.20, 0.20, 0.70),  # 00:19 -> 00:34 nyangkut -> lepas celana -> POP!
    "s08_jinjit":  (0.45, 0.20, 0.60),  # jinjit lewat 3 polisi -> kabur jendela
    "s09_geger":   (0.50, 0.25, 0.65),  # sirine pagi -> buka selimut -> kaget
    "s10_buru":    (0.55, 0.20, 0.75),  # crane naik langit Miryang -> helikopter 6 hari
    "s11_ramen":   (0.55, 0.30, 0.70),  # gubuk Pak Lee -> 2 ramen -> robek kalender -> surat
    "s12_atap":    (0.55, 0.25, 0.65),  # atap apartemen -> kardus diangkat -> angkat tangan
    "s13_epilog":  (0.55, 0.32, 0.90),  # sel khusus 11 cm + 3 polisi melotot minum kopi
}

PAN_MAP = {
    ("s03_salep", 1): -0.20,
    ("s03_salep", 2):  0.25,
    ("s09_geger", 0): -0.20,
    ("s09_geger", 1):  0.25,
    ("s11_ramen", 1): -0.15,
    ("s12_atap",  1): -0.20,
}


def _env(n, k):
    return np.exp(-np.arange(n) / SR * k).astype(np.float32)


def bed(out, clip, t0, t1, gain, fade=0.6, pan=0.0):
    if t1 <= t0:
        return
    n = int((t1 - t0) * SR)
    c = np.resize(clip, n).astype(np.float32)
    tt = np.arange(n) / SR
    env = np.minimum(1.0, tt / max(fade, 1e-3)) * np.minimum(1.0, (t1 - t0 - tt) / max(fade, 1e-3))
    put(out, c * env.astype(np.float32), t0, gain, pan)


def sfx_squish(dur=0.28, seed=1):
    """bunyi salep licin / meremas tube / meluncur"""
    r = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 280 + 520 * np.sin(np.pi * t / dur) + 90 * np.sin(2 * np.pi * 24 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) * 0.55 + lp(r.standard_normal(n).astype(np.float32), 1600) * 0.45) * np.sin(np.pi * t / dur) ** 0.7
    return norm(lp(x.astype(np.float32), 2400), 0.85)


def sfx_snore(dur=0.95, seed=2):
    """dengkuran polisi tidur yang lembut & komikal"""
    r = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 95 + 22 * np.sin(np.pi * t / dur)
    buzz = np.sin(2 * np.pi * f * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * t))
    breath = lp(r.standard_normal(n).astype(np.float32), 700) * 0.35
    x = (buzz * 0.65 + breath) * np.sin(np.pi * t / dur) ** 1.3
    return norm(lp(x.astype(np.float32), 1200), 0.7)


def sfx_siren(dur=2.4):
    """sirine polisi pendek saat pagi geger"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 720 + 260 * np.sin(2 * np.pi * 1.4 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) * 0.7 + np.sign(np.sin(ph)) * 0.15) * np.minimum(1.0, t / 0.15) * np.minimum(1.0, (dur - t) / 0.3)
    return norm(lp(x.astype(np.float32), 2600), 0.7)


def sfx_heli(dur=6.0, seed=5):
    """deru baling-baling helikopter polisi"""
    r = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    chop = 0.55 + 0.45 * np.sin(2 * np.pi * 11.5 * t) ** 4
    low = np.sin(2 * np.pi * 62 * t) * 0.5 + np.sin(2 * np.pi * 124 * t) * 0.25
    air = lp(r.standard_normal(n).astype(np.float32), 950) * 0.75
    x = (low + air) * chop
    return norm(lp(x.astype(np.float32), 1400), 0.85)


def sfx_boil(dur=4.0, seed=7):
    """air ramen mendidih + gelembung panci"""
    r = np.random.default_rng(seed)
    n = int(SR * dur)
    x = lp(r.standard_normal(n).astype(np.float32), 1800) * 0.25
    for k in range(int(dur * 9)):
        pos = int(r.uniform(0.05, dur - 0.1) * SR)
        m = int(0.045 * SR)
        tt = np.arange(m) / SR
        f0 = r.uniform(420, 920)
        b = np.sin(2 * np.pi * (f0 + 400 * tt) * tt) * np.exp(-tt * 55) * 0.5
        x[pos: pos + m] += b[: max(0, min(m, n - pos))]
    return norm(x.astype(np.float32), 0.75)


def sfx_metal_clang(seed=9):
    """pintu baja sel khusus 11 cm menutup mantap"""
    r = np.random.default_rng(seed)
    n = int(SR * 0.6)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * (110 - 35 * t) * t) * _env(n, 8)
    ring = (np.sin(2 * np.pi * 780 * t) * 0.5 + np.sin(2 * np.pi * 1340 * t) * 0.35 + np.sin(2 * np.pi * 2120 * t) * 0.2) * _env(n, 16)
    hit = lp(r.standard_normal(n).astype(np.float32), 3200) * _env(n, 42) * 0.6
    return norm((thud + ring + hit).astype(np.float32), 0.95)


def sfx_mug_clink(seed=11):
    """denting gelas kopi polisi"""
    n = int(SR * 0.22)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 1950 * t) + 0.5 * np.sin(2 * np.pi * 3420 * t)) * _env(n, 38)
    return norm(x.astype(np.float32), 0.7)


def main():
    V = json.loads(VOICE_JSON.read_text())
    voice_full = None

    # 1. Hitung jadwal pasti setiap adegan & baris dari panjang klip VoxCPM2 asli
    cur = 0.0
    scenes_meta = {}
    placed_lines = []
    for sc in V["scenes"]:
        sname = sc["scene"]
        pre, mid, post = SCENE_PAD.get(sname, (0.35, 0.22, 0.50))
        sc_start = cur
        cur += pre
        for li, ln in enumerate(sc["lines"]):
            fp = ROOT / ln["file"]
            if fp.exists():
                y = E.load_wav(fp)
            else:
                if voice_full is None:
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "lubang_nasi_voice.wav")
                a = int(round((ln["from"] / V["fps"]) * SR))
                b = int(round((ln["to"] / V["fps"]) * SR))
                y = voice_full[a:b]
            dur = len(y) / SR
            t0 = cur
            pan = PAN_MAP.get((sname, li), 0.0)
            words = [
                {"w": w, "from": int(round((t0 + a) * FPS)), "to": int(round((t0 + b) * FPS))}
                for w, a, b in E.align_script(ln["text"], ln["wordsSec"], dur)
            ]
            placed_lines.append({
                "scene": sname,
                "idx": li,
                "voice": ln.get("voice", "dodi"),
                "text": ln["text"],
                "t0": t0,
                "dur": dur,
                "pan": pan,
                "y": y,
                "from": int(round(t0 * FPS)),
                "to": int(round((t0 + dur) * FPS)),
                "words": words,
            })
            cur += dur + (mid if li < len(sc["lines"]) - 1 else 0.0)
        cur += post
        scenes_meta[sname] = {
            "from": int(round(sc_start * FPS)),
            "to": int(round(cur * FPS)),
            "t0": round(sc_start, 3),
            "t1": round(cur, 3),
        }

    total_frames = int(round(cur * FPS)) + 12
    TOTAL = total_frames / FPS
    N = int(SR * TOTAL)
    print(f"Total durasi: {TOTAL:.2f}s ({total_frames} frame @ {FPS}fps)")
    for k, v in scenes_meta.items():
        print(f"  {k:12s}: f{v['from']:4d}..{v['to']:4d} ({v['t0']:5.2f}s..{v['t1']:5.2f}s)")

    # 2. Susun trek suara VO
    vo = np.zeros((N + SR, 2), np.float32)
    for pl in placed_lines:
        put(vo, pl["y"], pl["t0"], 1.0, pl["pan"])

    # 3. Susun SFX sinkron per adegan
    sfx = np.zeros((N + SR, 2), np.float32)
    S = lambda name: (scenes_meta[name]["t0"], scenes_meta[name]["t1"])

    # Suasana malam kantor polisi (s01..s08)
    t_night0, _ = S("s01_hook")
    _, t_night1 = S("s08_jinjit")
    bed(sfx, K.sfx_room(8.0, 41), t_night0, t_night1, 0.22, 0.4)

    # s01_hook: bunyi lubang + salep licin di awal
    a, b = S("s01_hook")
    put(sfx, E.sfx_swoosh(0.35, 11), a + 0.05, 0.45)
    put(sfx, sfx_squish(0.28, 12), a + 0.45, 0.50)

    # s02_profil: peregangan yoga
    a, b = S("s02_profil")
    for k in range(3):
        put(sfx, E.sfx_rustle(0.30, 20 + k), a + 0.6 + k * 1.4, 0.30)

    # s03_salep: garuk + langkah polisi + serah tube salep
    a, b = S("s03_salep")
    put(sfx, E.sfx_rustle(0.35, 25), a + 0.4, 0.38, -0.15)
    for k in range(4):
        put(sfx, E.sfx_thump(30 + k, 80)[: int(SR * 0.10)], a + 1.1 + k * 0.32, 0.24, 0.25)
    put(sfx, sfx_squish(0.22, 31), b - 1.15, 0.42, 0.1)

    # s04_tidur: truck meja jaga + dengkuran 3 polisi + detik jam
    a, b = S("s04_tidur")
    put(sfx, E.sfx_swoosh(0.55, 35), a + 0.05, 0.28)
    for k in range(3):
        put(sfx, sfx_snore(0.95, 40 + k), a + 0.55 + k * 1.35, 0.45, (-0.35, 0.0, 0.35)[k])
    for k in range(int((b - a) * 2)):
        put(sfx, E.sfx_tik(1500, 50 + k, 0.025), a + 0.3 + k * 0.5, 0.12, -0.3)

    # s05_umpan: 2 bantal + selimut + oles salep 3x
    a, b = S("s05_umpan")
    put(sfx, E.sfx_swoosh(0.55, 55), a + 0.05, 0.28)
    put(sfx, E.sfx_rustle(0.32, 56), a + 0.7, 0.45, -0.25)
    put(sfx, E.sfx_rustle(0.32, 57), a + 1.4, 0.45, -0.20)
    put(sfx, E.sfx_rustle(0.55, 58), a + 2.2, 0.48, -0.15)
    for k in range(4):
        put(sfx, sfx_squish(0.28, 60 + k), a + 3.2 + k * 0.65, 0.55, 0.15)

    # s06_merayap & s07_lolos: stopwatch tik-tok + licin + nyangkut + lepas celana + POP!
    a6, b6 = S("s06_merayap")
    a7, b7 = S("s07_lolos")
    put(sfx, E.sfx_beep(1250, 0.14), a6 + 0.25, 0.35)  # stopwatch mulai
    t_tick = a6 + 0.6
    idx = 0
    while t_tick < b7 - 0.55:
        put(sfx, E.sfx_tik(1700 if idx % 2 == 0 else 1350, 70 + idx, 0.025), t_tick, 0.18)
        t_tick += 0.42
        idx += 1
    for k in range(3):
        put(sfx, sfx_squish(0.30, 80 + k), a6 + 1.0 + k * 1.4, 0.55, 0.05)
    put(sfx, K.sfx_squeak(0.35), a7 + 0.5, 0.50, -0.1)     # pinggul nyangkut
    put(sfx, E.sfx_rustle(0.42, 88), a7 + 2.2, 0.55, -0.2) # lepas celana
    put(sfx, K.sfx_pop(540), b7 - 1.15, 0.80, 0.15)        # POP! lolos!
    put(sfx, sfx_squish(0.34, 89), b7 - 1.05, 0.65, 0.25)  # meluncur keluar
    put(sfx, E.sfx_beep(1480, 0.22), b7 - 0.65, 0.35)      # stopwatch 00:34 berhenti

    # s08_jinjit: langkah berjinjit + dengkuran + kabur jendela
    a, b = S("s08_jinjit")
    for k in range(8):
        put(sfx, E.sfx_tik(680 + (k % 2) * 140, 100 + k, 0.03), a + 0.4 + k * 0.42, 0.28, -0.35 + 0.1 * k)
    put(sfx, sfx_snore(0.9, 110), a + 1.1, 0.38, -0.2)
    put(sfx, sfx_snore(0.9, 111), a + 2.6, 0.38, 0.2)
    put(sfx, E.sfx_swoosh(0.45, 112), b - 0.85, 0.55, 0.4)

    # s09_geger: sirine pagi + singkap selimut + kaget
    a, b = S("s09_geger")
    put(sfx, E.sfx_rustle(0.45, 120), a + 0.35, 0.60, -0.2)
    put(sfx, K.sfx_pop(460), a + 0.75, 0.55, -0.1)
    put(sfx, sfx_siren(min(3.5, b - a - 0.2)), a + 0.25, 0.34, 0.0)

    # s10_buru: crane ke langit + helikopter + angin Miryang
    a, b = S("s10_buru")
    put(sfx, E.sfx_swoosh(0.85, 130), a + 0.05, 0.45)
    bed(sfx, E.sfx_wind(8.0, 131), a, b, 0.32, 0.7)
    bed(sfx, sfx_heli(6.0, 132), a + 0.2, b, 0.42, 0.6)

    # s11_ramen: gubuk kayu + panci ramen mendidih + robek kalender + tulis surat
    a, b = S("s11_ramen")
    bed(sfx, K.sfx_room(8.0, 140), a, b, 0.22, 0.5)
    bed(sfx, sfx_boil(6.0, 141), a + 0.4, b - 0.4, 0.32, 0.5, -0.25)
    put(sfx, E.sfx_paper(142), a + 2.5, 0.55, -0.15)  # buka bungkus ramen / robek kalender
    put(sfx, E.sfx_paper(143), a + 4.4, 0.55, 0.05)   # surat maaf ditaruh

    # s12_atap: angin atap + helikopter jauh + kardus bergetar + angkat kardus
    a, b = S("s12_atap")
    bed(sfx, E.sfx_wind(8.0, 150), a, b, 0.30, 0.6)
    bed(sfx, sfx_heli(6.0, 151), a, b, 0.18, 0.6, 0.35)
    put(sfx, E.sfx_rustle(0.45, 152), a + 1.0, 0.48)
    put(sfx, E.sfx_swoosh(0.50, 153), a + 2.6, 0.60)  # kardus diangkat!
    put(sfx, K.sfx_pop(520), a + 2.85, 0.55)          # Choi ketahuan!

    # s13_epilog: pintu baja 11 cm menutup + dengung neon + denting kopi
    a, b = S("s13_epilog")
    bed(sfx, E.sfx_fan(8.0), a, TOTAL, 0.14, 0.5)
    put(sfx, sfx_metal_clang(160), a + 0.55, 0.65)
    put(sfx, sfx_mug_clink(161), b - 2.3, 0.42, -0.3)
    put(sfx, sfx_mug_clink(162), b - 1.5, 0.42, 0.0)
    put(sfx, sfx_mug_clink(163), b - 0.9, 0.42, 0.3)

    # 4. Musik latar jenaka-tegang mengikuti intensitas cerita
    ip_t = [
        0.0,
        S("s03_salep")[0],
        S("s04_tidur")[0],
        S("s06_merayap")[0],
        S("s08_jinjit")[0],
        S("s09_geger")[0],
        S("s10_buru")[0],
        S("s11_ramen")[0],
        S("s12_atap")[0],
        S("s13_epilog")[0],
        TOTAL,
    ]
    ip_v = [0.50, 0.45, 0.25, 0.72, 0.32, 0.88, 0.92, 0.52, 0.80, 0.55, 0.40]
    mutes = [(S("s07_lolos")[1] - 1.25, S("s07_lolos")[1] - 0.85)]
    mus = E.music_bed(TOTAL, ip_t, ip_v, mutes)

    # 5. Mix dengan ducking otomatis di bawah suara + loudness -14 LUFS
    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.08 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = (
        mus[:N] * 0.44 * (1.0 / (1.0 + 7.5 * env))[:, None]
        + sfx[:N] * (1.0 / (1.0 + 1.4 * env))[:, None]
        + vo * 1.18
    )
    tt = np.arange(N) / SR
    master *= (np.minimum(1.0, tt / 0.02) * np.clip((TOTAL - tt) / 0.8, 0.0, 1.0))[:, None]
    master = np.tanh(master / (np.max(np.abs(master)) + 1e-6) * 1.4) / np.tanh(1.4) * 0.92

    wav = OUT.with_suffix(".wav")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(master, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", "44100", "-b:a", "192k", str(OUT)],
        check=True,
    )
    wav.unlink(missing_ok=True)

    # 6. Simpan jadwal lengkap ke src/lubang_nasi_timing.json
    timing_out = {
        "fps": FPS,
        "total": total_frames,
        "scenes": scenes_meta,
        "lines": [
            {
                "scene": pl["scene"],
                "idx": pl["idx"],
                "voice": pl["voice"],
                "text": pl["text"],
                "from": pl["from"],
                "to": pl["to"],
                "words": pl["words"],
            }
            for pl in placed_lines
        ],
    }
    TIMING_JSON.write_text(json.dumps(timing_out, ensure_ascii=False, indent=1))
    print("Selesai:", OUT, "&", TIMING_JSON)


if __name__ == "__main__":
    main()

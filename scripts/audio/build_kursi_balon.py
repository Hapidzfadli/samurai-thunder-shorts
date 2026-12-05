"""Audio master untuk video Shorts 3D Retro (target ketat <= 60 detik):
"TERBANG 4.900 M PAKAI KURSI TAMAN" (Lawnchair Larry, California 1982).

Membaca src/videos/kursi-balon/data/voice.json (VoxCPM2 dodi + ara),
menempatkan SFX fisik sinkron frame-by-frame (potong tali, roket angin,
jet doppler, radio CB, 7x tembak + ledakan balon, senapan jatuh, korslet
kabel listrik + mati lampu, sirine polisi, blitz museum), musik ducking
(-14 LUFS), dan menulis:
  - public/audio/kursi_balon_master.mp3
  - src/videos/kursi-balon/data/timing.json
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import sfx_engine as E

SR = E.SR
put, bed, norm, nz, lp, bp = E.put, E.bed, E.norm, E.nz, E.lp, E.bp

FPS = 30
MAX_TARGET_SEC = 57.5
VOICE_JSON = ROOT / "src" / "videos" / "kursi-balon" / "data" / "voice.json"
OUT = ROOT / "public" / "audio" / "kursi_balon_master.mp3"
TIMING_JSON = ROOT / "src" / "videos" / "kursi-balon" / "data" / "timing.json"

# Jeda aksi gesit (detik): (pre, mid, post)
SCENE_PAD = {
    "s01_hook":    (0.04, 0.14, 0.24),
    "s02_putus":   (0.18, 0.16, 0.28),
    "s03_naik":    (0.22, 0.14, 0.28),
    "s04_pesawat": (0.20, 0.16, 0.28),
    "s05_radio":   (0.18, 0.14, 0.24),
    "s06_tembak":  (0.18, 0.14, 0.36),
    "s07_jatuh":   (0.16, 0.14, 0.28),
    "s08_kabel":   (0.22, 0.16, 0.30),
    "s09_polisi":  (0.20, 0.14, 0.28),
    "s10_museum":  (0.22, 0.16, 0.45),
}

PAN_MAP = {
    ("s02_putus", 1):  0.28,
    ("s03_naik",  1): -0.10,
    ("s04_pesawat", 1): 0.26,
    ("s05_radio", 0): -0.12,
    ("s07_jatuh", 1): -0.10,
    ("s09_polisi", 0): -0.22,
    ("s09_polisi", 1):  0.24,
    ("s09_polisi", 2): -0.14,
}


def _env(n: int, k: float) -> np.ndarray:
    return np.exp(-np.arange(n) / SR * k).astype(np.float32)


def sfx_rope_snap(seed: int = 1) -> np.ndarray:
    """Suara tali tegang dipotong -> JEPRET!"""
    n = int(SR * 0.32)
    t = np.arange(n) / SR
    twang = np.sin(2 * np.pi * (160 + 280 * np.exp(-t * 22)) * t) * _env(n, 14)
    snap = bp(nz(n, seed), 1800, 8000) * _env(n, 55) * 1.1
    return norm((twang * 0.7 + snap).astype(np.float32), 0.95)


def sfx_rocket_whoosh(dur: float = 1.6, seed: int = 2) -> np.ndarray:
    """Angin melesat naik cepat menembus atap & palem."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 240 + 950 * (t / dur) ** 1.2
    whine = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.22
    air = bp(nz(n, seed), 350, 3600) * (0.35 + 0.65 * np.sin(np.pi * t / dur) ** 0.7)
    return norm((whine + air).astype(np.float32), 0.85)


def sfx_jet_pass(dur: float = 2.6, seed: int = 3) -> np.ndarray:
    """Deru jet komersial doppler melintas dekat (naik lalu turun)."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    bell = np.sin(np.pi * t / dur) ** 1.4
    doppler = 1.25 - 0.55 * (t / dur)
    turb = np.sin(2 * np.pi * np.cumsum(140 * doppler) / SR) * 0.45
    roar = lp(nz(n, seed), 1900) * 0.85
    return norm(((turb + roar) * bell).astype(np.float32), 0.90)


def sfx_radio_squelch(seed: int = 4) -> np.ndarray:
    """Klik & desis radio CB / menara ATC."""
    n = int(SR * 0.22)
    t = np.arange(n) / SR
    beep = np.sin(2 * np.pi * 1450 * t) * (t < 0.05) * 0.55
    stat = bp(nz(n, seed), 900, 3800) * _env(n, 24) * 0.65
    return norm((beep + stat).astype(np.float32), 0.75)


def sfx_bb_pop(seed: int = 5) -> np.ndarray:
    """Tembakan senapan angin (PFF-TAK) + 70ms kemudian balon meledak (POP!)."""
    n = int(SR * 0.30)
    t = np.arange(n) / SR
    shot = bp(nz(n, seed), 1200, 6500) * _env(n, 85) * 0.75
    pop_t = np.maximum(0.0, t - 0.065)
    pop_mask = (t >= 0.065).astype(np.float32)
    pop = (
        np.sin(2 * np.pi * (420 * np.exp(-pop_t * 38) + 90) * pop_t) * np.exp(-pop_t * 36) * 0.9
        + bp(nz(n, seed + 100), 900, 7500) * np.exp(-pop_t * 62) * 1.15
    ) * pop_mask
    return norm((shot + pop).astype(np.float32), 0.95)


def sfx_drop_whistle(dur: float = 0.85) -> np.ndarray:
    """Siulan turun saat senapan angin terlepas jatuh."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 1350 * np.exp(-t * 1.85)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 0.6
    return norm(x.astype(np.float32), 0.65)


def sfx_zap_blackout(dur: float = 1.15, seed: int = 7) -> np.ndarray:
    """Percikan korslet kabel listrik (BZZZT!) + dengung padam turun ke 15 Hz."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    buzz = np.sign(np.sin(2 * np.pi * 120 * t)) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 27 * t))) * _env(n, 4.5)
    crackle = bp(nz(n, seed), 2200, 9500) * _env(n, 9.0) * 1.1
    f_down = 85 * np.exp(-t * 2.4)
    power_down = np.sin(2 * np.pi * np.cumsum(f_down) / SR) * np.minimum(1.0, t / 0.12) * _env(n, 2.2) * 0.95
    return norm((buzz * 0.55 + crackle + power_down).astype(np.float32), 0.96)


def sfx_siren_yelp(dur: float = 1.6) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 740 + 310 * np.sin(2 * np.pi * 2.2 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.25)
    return norm(lp(x.astype(np.float32), 2400), 0.65)


def sfx_museum_chime() -> np.ndarray:
    """Akor gemerlap hangat saat kursi tampil di podium Museum Smithsonian."""
    n = int(SR * 1.25)
    t = np.arange(n) / SR
    x = np.zeros(n, np.float32)
    for idx, f in enumerate([523.25, 659.25, 783.99, 1046.50]):
        st = int(idx * 0.07 * SR)
        tt = np.arange(n - st) / SR
        x[st:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 3.2) * 0.45
    return norm(x, 0.72)


def main():
    V = json.loads(VOICE_JSON.read_text())
    voice_full = None

    # 1. Susun jadwal awal dari durasi klip VoxCPM2 asli
    cur = 0.0
    scenes_meta = {}
    placed_lines = []
    for sc in V["scenes"]:
        sname = sc["scene"]
        pre, mid, post = SCENE_PAD.get(sname, (0.18, 0.14, 0.28))
        sc_start = cur
        cur += pre
        for li, ln in enumerate(sc["lines"]):
            fp = ROOT / ln["file"]
            if fp.exists():
                y = E.load_wav(fp)
            else:
                if voice_full is None:
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "kursi_balon_voice.wav")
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

    raw_total = cur + 0.35
    total_frames = int(round(raw_total * FPS))
    TOTAL = total_frames / FPS
    N = int(SR * TOTAL)
    print(f"Raw durasi sebelum atempo check: {TOTAL:.2f}s ({total_frames} frame)")

    # 2. Trek VO
    vo = np.zeros((N + SR, 2), np.float32)
    for pl in placed_lines:
        put(vo, pl["y"], pl["t0"], 1.0, pl["pan"])

    # 3. Trek SFX sinkron frame-by-frame
    sfx = np.zeros((N + SR, 2), np.float32)
    S = lambda name: (scenes_meta[name]["t0"], scenes_meta[name]["t1"])

    # s01_hook: decit balon karet + angin halaman California
    a, b = S("s01_hook")
    bed(sfx, E.sfx_wind(8.0, 11), a, b, 0.22, 0.3)
    for k in range(3):
        put(sfx, E.sfx_squeak(0.24), a + 0.35 + k * 1.15, 0.34, -0.15 + 0.15 * k)

    # s02_putus: tali dipotong JEPRET! (tepat p=0.18) + roket angin naik vertikal!
    a, b = S("s02_putus")
    put(sfx, sfx_rope_snap(15), a + (b - a) * 0.18, 0.95, 0.0)
    put(sfx, sfx_rocket_whoosh(min(2.4, (b - a) * 0.78), 16), a + (b - a) * 0.20, 0.78, 0.0)

    # s03_naik: angin tinggi + klik kaleng soda
    a, b = S("s03_naik")
    bed(sfx, E.sfx_wind(10.0, 21), a, S("s07_jatuh")[1], 0.44, 0.6)
    put(sfx, E.sfx_swoosh(0.55, 22), a + 0.3, 0.45)
    put(sfx, E.sfx_tik(2600, 23, 0.03), b - 1.2, 0.45, 0.1)

    # s04_pesawat: jet komersial melintas + klik radio pilot!
    a, b = S("s04_pesawat")
    put(sfx, sfx_jet_pass(2.8, 31), a + (b - a) * 0.08, 0.90, 0.15)
    put(sfx, sfx_radio_squelch(32), a + (b - a) * 0.48, 0.55, 0.25)

    # s05_radio: klik radio CB + bip radar mengunci
    a, b = S("s05_radio")
    put(sfx, sfx_radio_squelch(41), a + 0.10, 0.52, -0.15)
    for k in range(4):
        put(sfx, E.sfx_beep(1480, 0.09), a + 0.55 + k * 0.65, 0.32, 0.25)

    # s06_tembak: 7 tembakan senapan angin + balon meledak POP! (tepat shotFrac = 0.10 + (k/6)*0.78)
    a, b = S("s06_tembak")
    for k in range(7):
        shot_t = a + (b - a) * (0.10 + (k / 6.0) * 0.78)
        put(sfx, sfx_bb_pop(50 + k), shot_t, 0.78, -0.25 + (k % 3) * 0.25)

    # s07_jatuh: senapan jatuh berputar (p=0.18) + jeriken air dilepas (p=0.66)
    a, b = S("s07_jatuh")
    put(sfx, sfx_drop_whistle(0.95), a + (b - a) * 0.18, 0.65, -0.15)
    put(sfx, E.sfx_swoosh(0.75, 62), a + (b - a) * 0.66, 0.55)

    # s08_kabel: BZZZT! korslet kabel listrik (p=0.22) + mati lampu + lompat turun ke aspal (p=0.72)
    a, b = S("s08_kabel")
    put(sfx, sfx_zap_blackout(1.25, 71), a + (b - a) * 0.22, 0.95, 0.0)
    put(sfx, E.sfx_thump(72, 75), a + (b - a) * 0.72, 0.70, 0.0)

    # s09_polisi: sirine polisi + kertas buku aturan + blitz kamera wartawan
    a, b = S("s09_polisi")
    bed(sfx, E.sfx_room(8.0, 80, murmur=True), a, b, 0.22, 0.4)
    put(sfx, sfx_siren_yelp(1.5), a + 0.05, 0.42, -0.35)
    put(sfx, E.sfx_paper(82), a + 0.85, 0.45, -0.2)
    for k in range(3):
        put(sfx, E.sfx_tik(2800, 85 + k, 0.025), b - 1.5 + k * 0.48, 0.48, 0.25)

    # s10_museum: ruang galeri megah + akor Smithsonian + blitz pengunjung
    a, b = S("s10_museum")
    bed(sfx, E.sfx_room(8.0, 90), a, TOTAL, 0.20, 0.5)
    put(sfx, sfx_museum_chime(), a + 0.45, 0.65, 0.0)
    for k in range(3):
        put(sfx, E.sfx_tik(2900, 95 + k, 0.025), a + 1.4 + k * 0.95, 0.42, -0.2 + 0.2 * k)

    # 4. Musik latar enerjik-jenaka dengan ducking
    ip_t = [0.0, S("s02_putus")[0], S("s04_pesawat")[0], S("s06_tembak")[0], S("s08_kabel")[0], S("s09_polisi")[0], S("s10_museum")[0], TOTAL]
    ip_v = [0.52, 0.82, 0.90, 0.78, 0.88, 0.58, 0.68, 0.42]
    mutes = [(S("s08_kabel")[0] + 0.45, S("s08_kabel")[0] + 1.20)]
    mus = E.music_bed(TOTAL, ip_t, ip_v, mutes)

    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.08 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = (
        mus[:N] * 0.42 * (1.0 / (1.0 + 7.5 * env))[:, None]
        + sfx[:N] * (1.0 / (1.0 + 1.35 * env))[:, None]
        + vo * 1.18
    )
    tt = np.arange(N) / SR
    master *= (np.minimum(1.0, tt / 0.02) * np.clip((TOTAL - tt) / 0.6, 0.0, 1.0))[:, None]
    master = np.tanh(master / (np.max(np.abs(master)) + 1e-6) * 1.4) / np.tanh(1.4) * 0.92

    wav = OUT.with_suffix(".wav")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(master, -1, 1) * 32767).astype(np.int16).tobytes())

    # 5. Jaga durasi FINAL ketat <= 58 detik (atempo halus bila melebihi 57.5s)
    speed = 1.0
    if TOTAL > MAX_TARGET_SEC:
        speed = min(1.32, TOTAL / 56.0)
        print(f"Menyesuaikan tempo gesit x{speed:.3f} agar durasi <= 58 dtk...")

    af = f"atempo={speed:.4f},loudnorm=I=-14:TP=-1.0:LRA=11" if speed > 1.001 else "loudnorm=I=-14:TP=-1.0:LRA=11"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", af, "-ar", "44100", "-b:a", "192k", str(OUT)],
        check=True,
    )
    wav.unlink(missing_ok=True)

    # Skalakan timing JSON secara presisi bila speed > 1.0
    def sc_f(fr: int) -> int:
        return int(round(fr / speed))

    def sc_t(sec: float) -> float:
        return round(sec / speed, 3)

    final_total = sc_f(total_frames)
    scaled_scenes = {
        k: {"from": sc_f(v["from"]), "to": sc_f(v["to"]), "t0": sc_t(v["t0"]), "t1": sc_t(v["t1"])}
        for k, v in scenes_meta.items()
    }
    scaled_lines = [
        {
            "scene": pl["scene"],
            "idx": pl["idx"],
            "voice": pl["voice"],
            "text": pl["text"],
            "from": sc_f(pl["from"]),
            "to": sc_f(pl["to"]),
            "words": [{"w": w["w"], "from": sc_f(w["from"]), "to": sc_f(w["to"])} for w in pl["words"]],
        }
        for pl in placed_lines
    ]

    TIMING_JSON.parent.mkdir(parents=True, exist_ok=True)
    TIMING_JSON.write_text(
        json.dumps({"fps": FPS, "total": final_total, "scenes": scaled_scenes, "lines": scaled_lines}, ensure_ascii=False, indent=1)
    )
    print(f"SELESAI: {OUT} ({final_total / FPS:.2f}s / {final_total}f) & {TIMING_JSON}")
    for k, v in scaled_scenes.items():
        print(f"  {k:12s}: f{v['from']:4d}..{v['to']:4d} ({v['t0']:5.2f}s..{v['t1']:5.2f}s)")


if __name__ == "__main__":
    main()

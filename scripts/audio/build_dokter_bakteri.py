"""Audio master 60 fps untuk "DOKTER MINUM BAKTERI?" (Dr. Barry Marshall, 1984 -> Nobel 2005).
Dua mode:
  - Ada `voice.json` (hasil voice_vox.py di Colab GPU): poles setiap klip VO dengan vo_polish(),
    mix 3-lapis spatial stereo (sfx_engine + sfx_kit + foley CC0 + musik ducking) -> MP3 -14 LUFS + timing.json.
  - Belum ada `voice.json`: mode SEMENTARA menulis `timing.json` perkiraan (~0,275 dtk/kata)
    dan menghasilkan MP3 pratinjau SFX 3-lapis + musik `-14 LUFS` agar preview lokal & struktur timeline siap.
Jeda bedah: 0,45 dtk sebelum analogi hujan asam (`s07_analogi`) & 0,42 dtk sebelum callback punchline (`s10_nobel`).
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
from sfx_kit import kit

SR = E.SR
FPS = 60
MAX_TARGET_SEC = 57.5
NASKAH = ROOT / "scripts" / "naskah" / "dokter_bakteri.json"
VOICE_JSON = ROOT / "src" / "videos" / "dokter-bakteri" / "data" / "voice.json"
OUT = ROOT / "public" / "audio" / "dokter_bakteri_master.mp3"
TIMING_JSON = ROOT / "src" / "videos" / "dokter-bakteri" / "data" / "timing.json"
FOLEY = ROOT / "public" / "sfx" / "foley"

# (jeda awal, jeda antarbaris, jeda akhir) dtk
SCENE_PAD = {
    "s01_minum":  (0.02, 0.04, 0.06),
    "s02_ditolak": (0.04, 0.04, 0.06),
    "s03_dogma":  (0.04, 0.04, 0.06),
    "s04_hari1":  (0.04, 0.04, 0.06),
    "s05_hari5":  (0.04, 0.04, 0.06),
    "s06_hari10": (0.04, 0.05, 0.06),
    "s07_analogi": (0.42, 0.04, 0.06),   # jeda bedah sebelum pattern-interrupt analogi
    "s08_fisika": (0.04, 0.04, 0.06),
    "s09_sembuh": (0.04, 0.04, 0.06),
    "s10_nobel":  (0.06, 0.40, 0.68),    # jeda bedah 0,40 dtk tepat sebelum callback botol antasida
}


def lines_from_naskah():
    data = json.loads(NASKAH.read_text())
    scenes = []
    for sc in data:
        lines = []
        for ln in sc["lines"]:
            words = ln[1].split()
            dur = max(0.95, 0.275 * len(words))
            lines.append({
                "voice": ln[2] if len(ln) > 2 else "dodi",
                "text": ln[1],
                "dur": dur,
                "wordsSec": None,
                "y": None,
            })
        scenes.append({"scene": sc["scene"], "lines": lines})
    return scenes


def lines_from_voice():
    V = json.loads(VOICE_JSON.read_text())
    voice_full = None
    scenes = []
    for sc in V["scenes"]:
        lines = []
        for ln in sc["lines"]:
            fp = ROOT / ln["file"]
            if fp.exists():
                y = E.load_wav(fp)
            else:
                if voice_full is None:
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "dokter_bakteri_voice.wav")
                y = voice_full[int(round(ln["from"] / V["fps"] * SR)): int(round(ln["to"] / V["fps"] * SR))]
            if ln.get("score", 1.0) < 0.95:
                print(f"PERINGATAN skor Whisper {ln['score']:.2f} < 0.95: {ln['text']}")
            # Poles vokal sesuai rules/audio-voice.md (HPF 80Hz + de-mud + presence + de-ess + kompresi)
            y_pol = E.vo_polish(y, SR, amount=1.0)
            nz = np.where(np.abs(y_pol) > 0.012)[0]
            wsec = ln.get("wordsSec")
            if len(nz) > 0:
                i0 = max(0, int(nz[0]) - int(0.020 * SR))
                i1 = min(len(y_pol), int(nz[-1]) + int(0.035 * SR))
                if i1 > i0:
                    y_pol = y_pol[i0:i1]
                    fade = min(int(0.010 * SR), len(y_pol) // 4)
                    if fade > 0:
                        y_pol = y_pol.copy()
                        y_pol[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
                        y_pol[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
                    t_trim = i0 / SR
                    if wsec:
                        wsec = [[w, max(0.0, a - t_trim), max(0.0, b - t_trim)] for w, a, b in wsec]
            lines.append({
                "voice": ln.get("voice", "dodi"),
                "text": ln["text"],
                "dur": len(y_pol) / SR,
                "wordsSec": wsec,
                "y": y_pol,
            })
        scenes.append({"scene": sc["scene"], "lines": lines})
    return scenes


def safe_foley(fname: str, fallback_fn) -> np.ndarray:
    p = FOLEY / fname
    if p.exists():
        return E.load_wav(p)
    return fallback_fn()


def main():
    provisional = not VOICE_JSON.exists()
    scenes_in = lines_from_naskah() if provisional else lines_from_voice()

    cur = 0.0
    scenes_meta, placed = {}, []
    for sc in scenes_in:
        pre, mid, post = SCENE_PAD.get(sc["scene"], (0.10, 0.08, 0.14))
        sc_start = cur
        cur += pre
        for li, ln in enumerate(sc["lines"]):
            dur, t0 = ln["dur"], cur
            if ln["wordsSec"] is not None:
                ws = E.align_script(ln["text"], ln["wordsSec"], dur)
            else:
                toks = ln["text"].split()
                ws = [(w, dur * i / len(toks), dur * (i + 1) / len(toks)) for i, w in enumerate(toks)]
            placed.append({
                "scene": sc["scene"],
                "idx": li,
                "voice": ln["voice"],
                "text": ln["text"],
                "t0": t0,
                "dur": dur,
                "y": ln["y"],
                "from": int(round(t0 * FPS)),
                "to": int(round((t0 + dur) * FPS)),
                "words": [{"w": w, "from": int(round((t0 + a) * FPS)), "to": int(round((t0 + b) * FPS))} for w, a, b in ws],
            })
            cur += dur + (mid if li < len(sc["lines"]) - 1 else 0.0)
        cur += post
        scenes_meta[sc["scene"]] = {
            "from": int(round(sc_start * FPS)),
            "to": int(round(cur * FPS)),
            "t0": round(sc_start, 3),
            "t1": round(cur, 3),
        }

    total_frames = int(round((cur + 0.12) * FPS))
    TOTAL = total_frames / FPS
    speed = min(1.27, TOTAL / 56.0) if TOTAL > MAX_TARGET_SEC else 1.0

    N = int(SR * TOTAL)
    vo = np.zeros((N + SR, 2), np.float32)
    if not provisional:
        for pl in placed:
            if pl["y"] is not None:
                E.put(vo, pl["y"], pl["t0"], 1.0, 0.0)

    sfx = np.zeros((N + SR, 2), np.float32)
    S = lambda k: (scenes_meta[k]["t0"], scenes_meta[k]["t1"])

    # --- Lapis 3-dimensi SFX (Sub-bass + Foley langkah/gestur sinkron + Air/Stereo) ---
    # s01_minum (Hook 0.0s): Sub-bass punch + gelas kaca + teguk + dengung lab steril stereo
    a1, b1 = S("s01_minum")
    E.put(sfx, kit("hentak_bass"), 0.0, 0.92, 0.0)
    E.put(sfx, safe_foley("impact_glass.wav", lambda: kit("pop")), 0.08, 0.38, 0.25)
    E.put(sfx, kit("teguk"), 0.55, 0.85, 0.05)
    E.put(sfx, kit("teguk"), 1.35, 0.72, -0.05)
    E.put(sfx, safe_foley("cloth_rustle.wav", lambda: kit("desir_cepat")), 1.85, 0.36, -0.2)
    E.bed_stereo(sfx, kit("ruang", dur=6.0, seed=41), kit("ruang", dur=6.0, seed=42), a1, b1, 0.22, 0.4)

    # s02_ditolak: SteamWipe masuk + langkah kaki jalan masuk (pace=1.45) + gestur kertas + tolak
    a2, b2 = S("s02_ditolak")
    E.put_sweep(sfx, kit("uap_semprot"), a2, 0.78, -0.75, 0.75)
    for k in range(3):
        E.put(sfx, safe_foley("footstep_wood_01.wav", lambda: kit("klik_kayu")), a2 + k / (2 * 1.45), 0.36, -0.45 + k * 0.12)
    E.put(sfx, safe_foley("cloth_rustle.wav", lambda: kit("desir_cepat")), a2 + 1.08, 0.42, -0.25)
    E.put(sfx, safe_foley("page_flip.wav", lambda: kit("kertas_robek")), a2 + 1.15, 0.68, -0.25)
    E.put(sfx, kit("alarm_salah"), a2 + (b2 - a2) * 0.42, 0.60, 0.15)
    E.bed_stereo(sfx, kit("ruang_ramai", dur=6.0, seed=51), kit("ruang_ramai", dur=6.0, seed=52), a2, S("s03_dogma")[1], 0.24, 0.5)

    # s03_dogma: botol antasida pop + gestur Rival + gelembung asam X-Ray
    a3, b3 = S("s03_dogma")
    E.put(sfx, safe_foley("ui_click.wav", lambda: kit("pop")), a3 + 0.45, 0.65, 0.35)
    E.put_sweep(sfx, kit("desir_cepat"), a3 + 0.20, 0.38, 0.4, -0.1)
    E.put(sfx, kit("desis_panas"), a3 + (b3 - a3) * 0.52, 0.55, 0.0)

    # s04_hari1: Transisi SteamWipe ke klinik + langkah kaki jalan masuk (pace=1.35) + HUD beep
    a4, b4 = S("s04_hari1")
    E.put_sweep(sfx, kit("uap_semprot"), a4, 0.80, 0.75, -0.75)
    for k in range(3):
        E.put(sfx, safe_foley("footstep_wood_01.wav", lambda: kit("klik_kayu")), a4 + k / (2 * 1.35), 0.38, -0.35 + k * 0.10)
    E.put(sfx, kit("hud_hitung"), a4 + 0.65, 0.55, 0.0)
    E.put(sfx, safe_foley("cloth_rustle.wav", lambda: kit("desir_cepat")), a4 + 1.15, 0.36, -0.15)

    # s05_hari5: HUD naik + perut bergemuruh sub-bass + desis bakteri menggerogoti
    a5, b5 = S("s05_hari5")
    E.put(sfx, kit("hud_hitung"), a5 + 0.12, 0.62, 0.0)
    E.put(sfx, kit("hentak_bass"), a5 + 0.45, 0.75, 0.0)
    E.put(sfx, safe_foley("cloth_rustle.wav", lambda: kit("desir_cepat")), a5 + 0.25, 0.40, -0.2)
    E.put(sfx, kit("serangga_dengung", dur=2.2), a5 + (b5 - a5) * 0.45, 0.38, -0.25)

    # s06_hari10: HUD memerah + langkah cepat Ara masuk (pace=1.75) + mikroskop + ledakan kejut biopsi!
    a6, b6 = S("s06_hari10")
    E.put(sfx, kit("hud_hitung"), a6 + 0.10, 0.72, 0.0)
    for k in range(2):
        fn = "footstep_concrete_01.wav" if k % 2 == 0 else "footstep_concrete_02.wav"
        E.put(sfx, safe_foley(fn, lambda: kit("klik_kayu")), a6 + k / (2 * 1.75), 0.46, 0.55 - k * 0.25)
    E.put(sfx, kit("kamera_jepret"), a6 + (b6 - a6) * 0.25, 0.72, -0.2)
    E.put(sfx, safe_foley("impact_metal_light.wav", lambda: kit("ledakan")), a6 + (b6 - a6) * 0.55, 0.85, 0.0)
    E.put(sfx, kit("bip"), b6 - 1.15, 0.45, 0.25)

    # s07_analogi: Jeda bedah -> pop cerah + hujan asam stereo + payung terbuka & lambaian
    a7, b7 = S("s07_analogi")
    E.put(sfx, kit("pop"), a7 + 0.10, 0.65, 0.0)
    E.bed_stereo(sfx, kit("hujan", dur=5.0, seed=101), kit("hujan", dur=5.0, seed=102), a7 + 0.55, b7, 0.34, 0.5)
    E.put_sweep(sfx, kit("desir_cepat"), a7 + (b7 - a7) * 0.48, 0.70, -0.5, 0.5)
    E.put(sfx, safe_foley("cloth_rustle.wav", lambda: kit("desir_cepat")), a7 + (b7 - a7) * 0.58, 0.38, 0.0)

    # s08_fisika: Sub-bass masuk macro + dengung perisai + desir selaput lendir
    a8, b8 = S("s08_fisika")
    E.put(sfx, kit("hentak_bass"), a8 + 0.05, 0.80, 0.0)
    E.put(sfx, kit("listrik_dengung", dur=2.2), a8 + 0.35, 0.30, 0.0)
    E.put_sweep(sfx, kit("gemerisik", dur=1.2), a8 + (b8 - a8) * 0.52, 0.42, -0.4, 0.4)

    # s09_sembuh: SteamWipe + telan kapsul + kilau kesembuhan + cheer + lonceng ting
    a9, b9 = S("s09_sembuh")
    E.put_sweep(sfx, kit("uap_semprot"), a9, 0.80, -0.75, 0.75)
    E.put(sfx, kit("teguk"), a9 + (b9 - a9) * 0.38, 0.68, -0.1)
    E.put_sweep(sfx, kit("kilau_berhasil"), a9 + (b9 - a9) * 0.58, 0.85, -0.6, 0.6)
    E.put(sfx, kit("lonceng_ting"), a9 + (b9 - a9) * 0.72, 0.65, 0.2)

    # s10_nobel: Fanfare + langkah kaki masuk panggung (pace=1.35) + jeda bedah -> swoosh & pop antasida!
    a10, b10 = S("s10_nobel")
    E.put_sweep(sfx, kit("uap_semprot"), a10, 0.84, 0.75, -0.75)
    for k in range(2):
        E.put(sfx, safe_foley("footstep_wood_01.wav", lambda: kit("klik_kayu")), a10 + k / (2 * 1.35), 0.38, -0.25 + k * 0.1)
    E.put(sfx, kit("hentak_bass"), a10 + 0.35, 0.90, 0.0)
    E.put(sfx, kit("kilau_berhasil"), a10 + 1.45, 0.82, 0.0)
    E.put(sfx, kit("kamera_jepret"), a10 + 2.1, 0.65, -0.35)
    E.put(sfx, kit("kamera_jepret"), a10 + 2.45, 0.60, 0.35)
    E.put(sfx, safe_foley("cloth_rustle.wav", lambda: kit("desir_cepat")), b10 - 2.40, 0.42, 0.1)
    E.put(sfx, kit("pop"), b10 - 2.35, 0.72, 0.20)
    E.put(sfx, safe_foley("ui_switch.wav", lambda: kit("pantul_komik")), b10 - 1.35, 0.70, 0.0)

    # Musik latar dinamis mengikuti 5 babak dengan mute bersih saat jeda bedah
    ip_t = [0.0, a3, a5, a6, a7, a8, a9, a10, TOTAL]
    ip_v = [0.65, 0.45, 0.76, 0.86, 0.36, 0.78, 0.72, 0.90, 0.42]
    mutes = [(a7 - 0.15, a7 + 0.35), (b10 - 3.6, b10 - 3.15)]
    mus = E.music_bed(TOTAL, ip_t, ip_v, mutes)

    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.06 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")

    mus_gain = 0.28 if provisional else 0.32
    sfx_gain = 0.85 if provisional else 1.0
    master = (
        mus[:N] * mus_gain * (1.0 / (1.0 + 8.0 * env))[:, None]
        + sfx[:N] * sfx_gain * (1.0 / (1.0 + 1.25 * env))[:, None]
        + vo * 1.20
    )
    tt = np.arange(N) / SR
    master *= (np.minimum(1.0, tt / 0.015) * np.clip((TOTAL - tt) / 0.45, 0.0, 1.0))[:, None]
    master = np.tanh(master / (np.max(np.abs(master)) + 1e-6) * 1.45) / np.tanh(1.45) * 0.93

    wav = OUT.with_suffix(".wav")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(master, -1, 1) * 32767).astype(np.int16).tobytes())

    af = f"atempo={speed:.4f},loudnorm=I=-14:TP=-1.0:LRA=11" if speed > 1.001 else "loudnorm=I=-14:TP=-1.0:LRA=11"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", af, "-ar", "44100", "-b:a", "192k", str(OUT)], check=True)
    wav.unlink(missing_ok=True)

    sc_f = lambda fr: int(round(fr / speed))
    sc_t = lambda s: round(s / speed, 3)
    final_total = sc_f(total_frames)
    TIMING_JSON.parent.mkdir(parents=True, exist_ok=True)
    TIMING_JSON.write_text(json.dumps({
        "fps": FPS,
        "total": final_total,
        "provisional": provisional,
        "scenes": {
            k: {"from": sc_f(v["from"]), "to": sc_f(v["to"]), "t0": sc_t(v["t0"]), "t1": sc_t(v["t1"])}
            for k, v in scenes_meta.items()
        },
        "lines": [
            {
                "scene": p["scene"],
                "idx": p["idx"],
                "voice": p["voice"],
                "text": p["text"],
                "from": sc_f(p["from"]),
                "to": sc_f(p["to"]),
                "words": [{"w": w["w"], "from": sc_f(w["from"]), "to": sc_f(w["to"])} for w in p["words"]],
            }
            for p in placed
        ],
    }, ensure_ascii=False, indent=1))

    tag = "TIMING SEMENTARA + PREVIEW SFX (-14 LUFS)" if provisional else "MASTER VO_POLISH + SFX (-14 LUFS)"
    print(f"{tag}: {final_total / FPS:.2f}s / {final_total}f -> {OUT.relative_to(ROOT)} & {TIMING_JSON.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

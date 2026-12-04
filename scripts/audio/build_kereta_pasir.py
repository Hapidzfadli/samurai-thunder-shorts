"""Audio master 60 fps untuk "KENAPA KERETA BAWA PASIR?" (Upgrade 3-Lapis & Stereo Spasial).
Memakai sfx_engine.py: sub-bass hook detik 0.0, sapuan stereo kereta (put_sweep),
hujan stereo lebar (bed_stereo), percikan roda selip, uap transisi (SteamWipe),
dan 2 jeda dramatis 0.45 dtk sebelum analogi dapur & callback kucing.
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
FPS = 60
MAX_TARGET_SEC = 58.0
VOICE_JSON = ROOT / "src" / "videos" / "kereta-pasir" / "data" / "voice.json"
OUT = ROOT / "public" / "audio" / "kereta_pasir_master.mp3"
TIMING_JSON = ROOT / "src" / "videos" / "kereta-pasir" / "data" / "timing.json"

# Jeda rapat (median ~0.0s) dengan 2 jeda bedah: s08_dapur (0.45s) & sebelum punchline kucing (0.45s)
SCENE_PAD = {
    "s01_tuang":  (0.02, 0.06, 0.14),
    "s02_gratis": (0.10, 0.08, 0.16),
    "s03_ejek":   (0.12, 0.14, 0.16),
    "s04_panas":  (0.14, 0.08, 0.18),
    "s05_bukit1": (0.14, 0.10, 0.16),
    "s06_bukit2": (0.14, 0.10, 0.16),
    "s07_bukit3": (0.14, 0.08, 0.10),
    "s08_dapur":  (0.45, 0.10, 0.16),
    "s09_fisika": (0.12, 0.08, 0.16),
    "s10_menang": (0.14, 0.10, 0.42),
}


def main():
    V = json.loads(VOICE_JSON.read_text())
    voice_full = None
    cur = 0.0
    scenes_meta = {}
    placed = []
    for sc in V["scenes"]:
        sname = sc["scene"]
        pre, mid, post = SCENE_PAD.get(sname, (0.12, 0.08, 0.16))
        sc_start = cur
        cur += pre
        for li, ln in enumerate(sc["lines"]):
            # Jeda bedah 0.45s tepat sebelum callback terakhir "Maaf, pasirnya buat kucing."
            if sname == "s10_menang" and li == 3:
                cur += 0.35
            fp = ROOT / ln["file"]
            if fp.exists():
                y = E.load_wav(fp)
            else:
                if voice_full is None:
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "kereta_pasir_voice.wav")
                a = int(round((ln["from"] / V["fps"]) * SR))
                b = int(round((ln["to"] / V["fps"]) * SR))
                y = voice_full[a:b]
            dur = len(y) / SR
            t0 = cur
            words = [
                {"w": w, "from": int(round((t0 + a) * FPS)), "to": int(round((t0 + b) * FPS))}
                for w, a, b in E.align_script(ln["text"], ln["wordsSec"], dur)
            ]
            placed.append({
                "scene": sname, "idx": li, "voice": ln.get("voice", "dodi"),
                "text": ln["text"], "t0": t0, "dur": dur, "y": y,
                "from": int(round(t0 * FPS)), "to": int(round((t0 + dur) * FPS)), "words": words,
            })
            cur += dur + (mid if li < len(sc["lines"]) - 1 else 0.0)
        cur += post
        scenes_meta[sname] = {"from": int(round(sc_start * FPS)), "to": int(round(cur * FPS)), "t0": round(sc_start, 3), "t1": round(cur, 3)}

    total_frames = int(round((cur + 0.25) * FPS))
    TOTAL = total_frames / FPS
    N = int(SR * TOTAL)
    vo = np.zeros((N + SR, 2), np.float32)
    for pl in placed:
        E.put(vo, pl["y"], pl["t0"], 1.0, 0.0)

    sfx = np.zeros((N + SR, 2), np.float32)
    S = lambda k: (scenes_meta[k]["t0"], scenes_meta[k]["t1"])

    # Hook detik 0.0: Sub-bass punch + pasir dituang ke kubah logam
    E.put(sfx, E.sfx_sub_drop(0.65, 92, 32), 0.0, 0.92, 0.0)
    E.put_sweep(sfx, E.sfx_sand_pour(2.3, 11), 0.15, 0.72, -0.35, 0.35)
    E.bed_stereo(sfx, E.sfx_wind(8.0, 12), E.sfx_wind(8.0, 13), S("s01_tuang")[0], S("s04_panas")[1], 0.24, 0.5)

    # s03_ejek: Kereta merah raksasa masuk dari kanan -> tengah
    a, b = S("s03_ejek")
    E.put_sweep(sfx, E.sfx_train_pass(2.5, 21), a + 0.05, 0.85, 0.85, 0.10)

    # s04_panas: SteamWipe + kereta merah melesat kencang kiri -> kanan!
    a, b = S("s04_panas")
    E.put_sweep(sfx, E.sfx_steam_wipe(0.55, 31), a + (b - a) * 0.30, 0.88, -0.75, 0.75)
    E.put_sweep(sfx, E.sfx_train_pass(2.8, 32), a + (b - a) * 0.36, 0.96, -0.92, 0.92)

    # s05_bukit1: SteamWipe masuk musim gugur + 2 kereta menanjak
    a, b = S("s05_bukit1")
    E.put_sweep(sfx, E.sfx_steam_wipe(0.55, 41), a, 0.86, 0.75, -0.75)
    E.put_sweep(sfx, E.sfx_train_pass(2.4, 42), a + (b - a) * 0.45, 0.85, -0.70, 0.70)

    # s06_bukit2 & s07_bukit3: Hujan stereo lebar + decit percikan roda selip!
    a6, b6 = S("s06_bukit2")
    a7, b7 = S("s07_bukit3")
    E.put_sweep(sfx, E.sfx_steam_wipe(0.50, 51), a6, 0.82, -0.7, 0.7)
    rain_l = E.hp(E.nz(int(SR * 8.0), 61), 2200) * 0.55 + E.bp(E.nz(int(SR * 8.0), 62), 600, 2200) * 0.35
    rain_r = E.hp(E.nz(int(SR * 8.0), 63), 2200) * 0.55 + E.bp(E.nz(int(SR * 8.0), 64), 600, 2200) * 0.35
    E.bed_stereo(sfx, E.norm(rain_l, 0.55), E.norm(rain_r, 0.55), a6 + 0.3, S("s10_menang")[1], 0.36, 0.6)
    E.put_sweep(sfx, E.sfx_sparks_screech(2.2, 55), a6 + (b6 - a6) * 0.28, 0.78, -0.4, 0.5)
    E.put_sweep(sfx, E.sfx_steam_wipe(0.50, 66), a7, 0.84, 0.7, -0.7)
    E.put_sweep(sfx, E.sfx_sparks_screech(2.8, 67), a7 + (b7 - a7) * 0.32, 0.92, -0.5, 0.5)

    # s08_dapur: Pop bersih + slip kaus kaki lucu
    a8, b8 = S("s08_dapur")
    E.put(sfx, E.sfx_pop(620), a8 + 0.05, 0.65, 0.0)
    E.put(sfx, E.sfx_squeak(0.65), a8 + (b8 - a8) * 0.45, 0.58, 0.15)

    # s09_fisika: Kembali ke macro roda baja + sub-bass & percikan ganas
    a9, b9 = S("s09_fisika")
    E.put(sfx, E.sfx_sub_drop(0.55, 88, 30), a9, 0.88, 0.0)
    E.put_sweep(sfx, E.sfx_sparks_screech(2.6, 89), a9 + 0.1, 0.92, -0.6, 0.6)

    # s10_menang: Tarik tuas + aliran pasir + kereta biru gagah menanjak + sub-bass klimaks
    a10, b10 = S("s10_menang")
    E.put(sfx, E.sfx_tik(1400, 91, 0.05), a10 + (b10 - a10) * 0.16, 0.75, -0.2)
    E.put_sweep(sfx, E.sfx_sand_pour(2.0, 92), a10 + (b10 - a10) * 0.22, 0.82, -0.4, 0.4)
    E.put(sfx, E.sfx_sub_drop(0.75, 90, 28), a10 + (b10 - a10) * 0.36, 0.95, 0.0)
    E.put_sweep(sfx, E.sfx_train_pass(3.2, 93), a10 + (b10 - a10) * 0.36, 0.92, -0.85, 0.85)

    ip_t = [0.0, a6, a8, a9, a10, TOTAL]
    ip_v = [0.55, 0.82, 0.38, 0.86, 0.88, 0.40]
    mutes = [(a8 - 0.15, a8 + 0.40), (b10 - 2.1, b10 - 1.55)]
    mus = E.music_bed(TOTAL, ip_t, ip_v, mutes)

    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.06 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = mus[:N] * 0.34 * (1.0 / (1.0 + 8.0 * env))[:, None] + sfx[:N] * (1.0 / (1.0 + 1.25 * env))[:, None] + vo * 1.20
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

    speed = min(1.26, TOTAL / 56.0) if TOTAL > MAX_TARGET_SEC else 1.0
    af = f"atempo={speed:.4f},loudnorm=I=-14:TP=-1.0:LRA=11" if speed > 1.001 else "loudnorm=I=-14:TP=-1.0:LRA=11"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", af, "-ar", "44100", "-b:a", "192k", str(OUT)], check=True)
    wav.unlink(missing_ok=True)

    sc_f = lambda fr: int(round(fr / speed))
    sc_t = lambda s: round(s / speed, 3)
    final_total = sc_f(total_frames)
    TIMING_JSON.write_text(json.dumps({
        "fps": FPS,
        "total": final_total,
        "scenes": {k: {"from": sc_f(v["from"]), "to": sc_f(v["to"]), "t0": sc_t(v["t0"]), "t1": sc_t(v["t1"])} for k, v in scenes_meta.items()},
        "lines": [{"scene": p["scene"], "idx": p["idx"], "voice": p["voice"], "text": p["text"], "from": sc_f(p["from"]), "to": sc_f(p["to"]), "words": [{"w": w["w"], "from": sc_f(w["from"]), "to": sc_f(w["to"])} for w in p["words"]]} for p in placed],
    }, ensure_ascii=False, indent=1))
    print(f"SELESAI 60fps: {OUT} ({final_total / FPS:.2f}s / {final_total}f)")


if __name__ == "__main__":
    main()

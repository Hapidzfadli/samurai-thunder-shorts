"""Audio master 60 fps untuk "SAWAH INI DIRAMPOK TIAP MALAM" (fiksi).
Dua mode:
  - Ada `voice.json` (hasil voice_vox.py di Colab GPU): mix penuh (suara + SFX 3 lapis stereo + musik) -> MP3 -14 LUFS + timing.json.
  - Tidak ada `voice.json`: mode SEMENTARA, hanya menulis timing.json perkiraan dari naskah (0,34 dtk/kata) agar kamera/adegan bisa dipratinjau.
Jeda bedah 0,45 dtk sebelum analogi toko kue & 0,40 dtk sebelum punchline burung hantu bertopi.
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
NASKAH = ROOT / "scripts" / "naskah" / "sawah_tikus.json"
VOICE_JSON = ROOT / "src" / "videos" / "sawah-tikus" / "data" / "voice.json"
OUT = ROOT / "public" / "audio" / "sawah_tikus_master.mp3"
TIMING_JSON = ROOT / "src" / "videos" / "sawah-tikus" / "data" / "timing.json"

# (jeda awal, jeda antarbaris, jeda akhir) dtk
SCENE_PAD = {
    "s01_hook":         (0.02, 0.06, 0.12),
    "s02_konflik":      (0.10, 0.10, 0.14),
    "s03_jebakan":      (0.10, 0.10, 0.14),
    "s04_orangorangan": (0.10, 0.10, 0.14),
    "s05_kentongan":    (0.10, 0.10, 0.14),
    "s06_analogi":      (0.45, 0.10, 0.12),   # jeda bedah sebelum analogi
    "s07_rubuha":       (0.10, 0.10, 0.14),
    "s08_klimaks":      (0.10, 0.12, 0.14),
    "s09_panen":        (0.10, 0.08, 0.30),
    "s10_topi":         (0.30, 0.10, 1.40),   # jeda bedah sebelum punchline
}


def lines_from_naskah():
    """Mode sementara: pecah baris naskah jadi kata dengan durasi perkiraan."""
    data = json.loads(NASKAH.read_text())
    scenes = []
    for sc in data:
        lines = []
        for li, ln in enumerate(sc["lines"]):
            words = ln[1].split()
            dur = max(0.8, 0.34 * len(words))
            lines.append({"voice": ln[2] if len(ln) > 2 else "dodi", "text": ln[1], "dur": dur, "wordsSec": None, "y": None})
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
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "sawah_tikus_voice.wav")
                y = voice_full[int(round(ln["from"] / V["fps"] * SR)): int(round(ln["to"] / V["fps"] * SR))]
            if ln.get("score", 1.0) < 0.95:
                print(f"PERINGATAN skor Whisper {ln['score']:.2f} < 0.95: {ln['text']}")
            lines.append({"voice": ln.get("voice", "dodi"), "text": ln["text"], "dur": len(y) / SR, "wordsSec": ln.get("wordsSec"), "y": y})
        scenes.append({"scene": sc["scene"], "lines": lines})
    return scenes


def main():
    provisional = not VOICE_JSON.exists()
    scenes_in = lines_from_naskah() if provisional else lines_from_voice()
    cur = 0.0
    scenes_meta, placed = {}, []
    for sc in scenes_in:
        pre, mid, post = SCENE_PAD.get(sc["scene"], (0.12, 0.08, 0.16))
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
                "scene": sc["scene"], "idx": li, "voice": ln["voice"], "text": ln["text"], "t0": t0, "dur": dur, "y": ln["y"],
                "from": int(round(t0 * FPS)), "to": int(round((t0 + dur) * FPS)),
                "words": [{"w": w, "from": int(round((t0 + a) * FPS)), "to": int(round((t0 + b) * FPS))} for w, a, b in ws],
            })
            cur += dur + (mid if li < len(sc["lines"]) - 1 else 0.0)
        cur += post
        scenes_meta[sc["scene"]] = {"from": int(round(sc_start * FPS)), "to": int(round(cur * FPS)), "t0": round(sc_start, 3), "t1": round(cur, 3)}

    total_frames = int(round((cur + 0.25) * FPS))
    TOTAL = total_frames / FPS
    speed = min(1.26, TOTAL / 56.0) if TOTAL > MAX_TARGET_SEC else 1.0
    sc_f = lambda fr: int(round(fr / speed))
    sc_t = lambda s: round(s / speed, 3)

    def write_timing(final_total, tag):
        TIMING_JSON.parent.mkdir(parents=True, exist_ok=True)
        TIMING_JSON.write_text(json.dumps({
            "fps": FPS, "total": final_total, "provisional": provisional,
            "scenes": {k: {"from": sc_f(v["from"]), "to": sc_f(v["to"]), "t0": sc_t(v["t0"]), "t1": sc_t(v["t1"])} for k, v in scenes_meta.items()},
            "lines": [{"scene": p["scene"], "idx": p["idx"], "voice": p["voice"], "text": p["text"], "from": sc_f(p["from"]), "to": sc_f(p["to"]),
                       "words": [{"w": w["w"], "from": sc_f(w["from"]), "to": sc_f(w["to"])} for w in p["words"]]} for p in placed],
        }, ensure_ascii=False, indent=1))
        print(f"{tag}: {final_total / FPS:.2f}s / {final_total}f -> {TIMING_JSON.relative_to(ROOT)}")

    if provisional:
        write_timing(sc_f(total_frames), "TIMING SEMENTARA (belum ada suara)")
        return

    N = int(SR * TOTAL)
    vo = np.zeros((N + SR, 2), np.float32)
    for pl in placed:
        E.put(vo, pl["y"], pl["t0"], 1.0, 0.0)
    sfx = np.zeros((N + SR, 2), np.float32)
    S = lambda k: (scenes_meta[k]["t0"], scenes_meta[k]["t1"])

    # Hook detik 0.0: sub-bass + jangkrik + rumput berdesir + tikus berdecit
    E.put(sfx, E.sfx_sub_drop(0.65, 92, 32), 0.0, 0.92, 0.0)
    E.bed_stereo(sfx, E.sfx_crickets(9.0, 61), E.sfx_crickets(9.0, 62), 0.0, S("s01_hook")[1], 0.30, 0.4)
    E.bed_stereo(sfx, E.sfx_rustle(9.0, 71), E.sfx_rustle(9.0, 72), 0.0, S("s01_hook")[1], 0.35, 0.4)
    for k, fr in enumerate([0.15, 0.4, 0.62, 0.85]):
        a, b = S("s01_hook")
        E.put(sfx, E.sfx_squeak(0.18), a + (b - a) * fr, 0.4, -0.6 + 0.4 * k)
    # s02: pagi, burung, orang-orangan
    a, b = S("s02_konflik")
    E.bed_stereo(sfx, E.sfx_wind(8.0, 5), E.sfx_wind(8.0, 6), a, b, 0.18, 0.5)
    E.put(sfx, E.sfx_hud(2), b - 1.6, 0.35, 0.0)
    # s03: jebakan jepit
    a, b = S("s03_jebakan")
    E.put(sfx, E.sfx_tik(1800, 11, 0.06), a + (b - a) * 0.35, 0.6, -0.2)
    E.put(sfx, E.sfx_squeak(0.2), a + (b - a) * 0.6, 0.4, 0.4)
    # s04: orang-orangan, topi dicuri
    a, b = S("s04_orangorangan")
    E.put(sfx, E.sfx_swoosh(0.3, 21), a + (b - a) * 0.55, 0.5, 0.3)
    E.put(sfx, E.sfx_pop(560), a + (b - a) * 0.75, 0.5, 0.0)
    # s05: kentongan + malam gelap
    a, b = S("s05_kentongan")
    E.put(sfx, E.sfx_wood_knock(5, 0.15), a + (b - a) * 0.2, 0.85, 0.0)
    E.bed_stereo(sfx, E.sfx_rustle(8.0, 73), E.sfx_rustle(8.0, 74), a, b, 0.5, 0.4)
    E.put(sfx, E.sfx_sub_drop(0.6, 80, 30), a + (b - a) * 0.7, 0.8, 0.0)
    # s06: analogi cerah, jingle toko kue
    a, b = S("s06_analogi")
    E.put(sfx, E.sfx_tinkle(5, 15), a + 0.5, 0.5, 0.2)
    # s07: hoot + rubuha dipasang
    a, b = S("s07_rubuha")
    E.put(sfx, E.sfx_hoot(0.9), a + 1.0, 0.45, 0.4)
    E.put(sfx, E.sfx_thump(3, 70), b - 1.3, 0.55, -0.2)
    E.put(sfx, E.sfx_thump(4, 80), b - 1.0, 0.55, -0.2)
    # s08: malam, burung hantu datang, tikus kabur
    a, b = S("s08_klimaks")
    E.bed_stereo(sfx, E.sfx_crickets(9.0, 63), E.sfx_crickets(9.0, 64), a, b, 0.25, 0.4)
    E.put_sweep(sfx, E.sfx_swoosh(0.6, 31), a + (b - a) * 0.45, 0.8, -0.8, 0.8)
    E.put(sfx, E.sfx_hoot(0.9), a + (b - a) * 0.5, 0.7, 0.0)
    for k, fr in enumerate([0.55, 0.62, 0.7, 0.78]):
        E.put(sfx, E.sfx_squeak(0.16), a + (b - a) * fr, 0.4, -0.7 + 0.45 * k)
    # s09: panen, angin lembut
    a, b = S("s09_panen")
    E.bed_stereo(sfx, E.sfx_wind(5.0, 8), E.sfx_wind(5.0, 9), a, b, 0.25, 0.5)
    # s10: topi, tik kecil
    a, b = S("s10_topi")
    E.put(sfx, E.sfx_pop(520), a + (b - a) * 0.55, 0.5, 0.2)
    E.put(sfx, E.sfx_hoot(0.9), b - 1.3, 0.55, 0.0)

    ip_t = [0.0, S("s02_konflik")[0], S("s05_kentongan")[0], S("s06_analogi")[0], S("s07_rubuha")[0], S("s08_klimaks")[0], S("s09_panen")[0], TOTAL]
    ip_v = [0.50, 0.36, 0.70, 0.28, 0.46, 0.80, 0.34, 0.30]
    a7 = S("s06_analogi")[0]
    a10 = S("s10_topi")[0]
    mutes = [(a7 - 0.1, a7 + 0.45), (a10 - 0.1, a10 + 0.40)]
    mus = E.music_bed(TOTAL, ip_t, ip_v, mutes)

    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.06 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = mus[:N] * 0.30 * (1.0 / (1.0 + 8.0 * env))[:, None] + sfx[:N] * (1.0 / (1.0 + 1.25 * env))[:, None] + vo * 1.20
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
    write_timing(sc_f(total_frames), "SELESAI 60fps")


if __name__ == "__main__":
    main()

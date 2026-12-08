"""Audio master 60 fps untuk "DIA TERSAMBAR PETIR 7 KALI" (Roy Sullivan).
Dua mode:
  - Ada `voice.json` (hasil voice_vox.py di Colab GPU): mix penuh (suara + SFX 3 lapis stereo + musik) -> MP3 -14 LUFS + timing.json.
  - Tidak ada `voice.json`: mode SEMENTARA, hanya menulis timing.json perkiraan dari naskah (0,34 dtk/kata) agar kamera/adegan bisa dipratinjau.
Jeda bedah 0,45 dtk sebelum analogi lotre & 0,35 dtk sebelum punchline beruang.

Alur dua tahap setelah voice.json ada:
  1) python3 scripts/audio/build_roy.py --timing      -> timing.json final (tanpa mix)
  2) npx tsx scripts/audio/roy_events.ts               -> events.json (frame sambaran/beat dari world.tsx)
  3) python3 scripts/audio/build_roy.py                -> mix penuh public/audio/roy_master.mp3 (-14 LUFS)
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
PUNCH_PAUSE = 0.35  # jeda bedah sebelum baris punchline (baris terakhir s05)
NASKAH = ROOT / "scripts" / "naskah" / "roy_sullivan.json"
VOICE_JSON = ROOT / "src" / "videos" / "roy-sullivan" / "data" / "voice.json"
OUT = ROOT / "public" / "audio" / "roy_master.mp3"
TIMING_JSON = ROOT / "src" / "videos" / "roy-sullivan" / "data" / "timing.json"
EVENTS_JSON = ROOT / "src" / "videos" / "roy-sullivan" / "data" / "events.json"

# (jeda awal, jeda antarbaris, jeda akhir) dtk
SCENE_PAD = {
    "s01_hook":     (0.02, 0.08, 0.14),
    "s02_awal":     (0.10, 0.10, 0.14),
    "s03_eskalasi": (0.10, 0.10, 0.14),
    "s04_analogi":  (0.45, 0.10, 0.12),   # jeda bedah sebelum analogi
    "s05_klimaks":  (0.10, 0.12, 0.12),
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
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "roy_voice.wav")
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
            cur += dur + (mid if li < len(sc["lines"]) - 1 else 0.0) + (PUNCH_PAUSE if sc["scene"] == "s05_klimaks" and li == len(sc["lines"]) - 2 else 0.0)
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

    write_timing(sc_f(total_frames), "TIMING FINAL (dari suara)")
    if "--timing" in sys.argv:
        return
    if not EVENTS_JSON.exists() or EVENTS_JSON.stat().st_mtime < TIMING_JSON.stat().st_mtime - 1:
        raise SystemExit("events.json belum ada / lebih tua dari timing.json: jalankan `npx tsx scripts/audio/roy_events.ts` dulu.")
    mix_full(placed, TOTAL, speed, total_frames, sc_f)


def _rnd(a, b):
    import math
    x = math.sin(a * 12.9898 + b * 78.233) * 43758.5453
    return x - math.floor(x)


def mix_full(placed, TOTAL, speed, total_frames, sc_f):
    """Mix 3 lapis (suara + SFX stereo + musik) -> MP3 -14 LUFS. Waktu SFX dari events.json (frame video akhir) dikonversi ke detik mix (sebelum atempo)."""
    EV = json.loads(EVENTS_JSON.read_text())
    tf = lambda f: max(0.0, f / FPS * speed)
    N = int(SR * TOTAL)
    vo = np.zeros((N + SR, 2), np.float32)
    for pl in placed:
        E.put(vo, pl["y"], pl["t0"], 1.0, 0.0)
    sfx = np.zeros((N + SR, 2), np.float32)

    beats = EV["beats"]
    B = {}
    for i, b in enumerate(beats):
        a = tf(b["a"])
        e = tf(beats[i + 1]["a"]) if i + 1 < len(beats) else TOTAL
        B[b["b"]] = (a, e, b["set"])
    mid = lambda name, k: B[name][0] + (B[name][1] - B[name][0]) * k

    # ---- 1) suasana hujan & angin: span berurutan luar ruangan / dalam pos / (lotre tanpa hujan)
    spans, cur = [], None
    for b in beats:
        kind = "in" if b["set"] == "pos" else ("none" if b["set"] == "lotre" else "out")
        a, e, _ = B[b["b"]]
        if cur and cur[0] == kind:
            cur[2] = e
        else:
            cur = [kind, a, e]
            spans.append(cur)
    for k, (kind, a, e) in enumerate(spans):
        if kind == "none":
            continue
        muf = kind == "in"
        E.bed_stereo(sfx, E.sfx_rain(9, 201 + k, muf), E.sfx_rain(9, 301 + k, muf), a, e, 0.30 if not muf else 0.26, 0.5)
        if not muf:
            E.bed_stereo(sfx, E.sfx_wind(9, 401 + k), E.sfx_wind(9, 501 + k), a, e, 0.16, 0.6)
            if B["mancing"][0] <= a:
                pass
    # ---- 2) gemuruh guntur jauh (sinkron kilat cakrawala PetirJauh tiap 3 bolt)
    in_storm = lambda t: any(kd != "none" and a <= t <= e for kd, a, e in spans)
    k = 0
    while True:
        st = k * 72 + int(_rnd(k, 7) * 30)
        t = tf(st)
        if t > TOTAL - 0.5:
            break
        if k % 3 == 0 and in_storm(t) and t > 1.0:
            g = 0.20 + 0.12 * _rnd(k, 3)
            E.put(sfx, E.sfx_thunder_roll(3.2, 700 + k), t + 0.55, g, (_rnd(k, 4) - 0.5) * 1.4)
        k += 1
    # ---- 3) sambaran: dentuman + gemuruh + sub; di dalam pos diredam
    for i, s in enumerate(EV["strikes"]):
        t = tf(s["f"])
        indoor = s["set"] == "pos"
        crack = E.sfx_thunder_crack(1.7, 1101 + i)
        if indoor:
            crack = E.lp(crack, 1600) * 0.9
        roy = s["n"] > 0
        pan = (-0.35, 0.3, -0.15, 0.4)[i % 4]
        E.put(sfx, crack, t, 0.95 if roy else 0.78, pan)
        E.put(sfx, E.sfx_thunder_roll(4.2, 1111 + i), t + 0.12, 0.42, -pan)
        if roy:
            E.put(sfx, E.sfx_sub_drop(0.7, 90, 30), t, 0.55, 0.0)
        if s["set"] == "menara" and not roy:
            E.put(sfx, E.sfx_cable_twang(1.1, 210), t + 0.05, 0.30, 0.2)
    # ---- 4) listrik: antisipasi statis, sengatan di tubuh, HUD ⚡
    for z in EV["zaps"]:
        tz = tf(z)
        if z > 0:
            E.put(sfx, E.sfx_static_rise(0.45, 1141 + z), tf(z - EV["pre"]), 0.55, 0.0)
        E.put(sfx, E.sfx_zap(0.75, 1131 + z), tz, 0.75, 0.0)
        E.put(sfx, E.sfx_sizzle(1.2, 1161 + z), tz + 0.35, 0.40, 0.0)
    for f, n in EV["countAt"]:
        E.put(sfx, E.sfx_hud(2), tf(f) + 0.05, 0.32, 0.0)
    # ---- 5) api & asap: derak api sepanjang efek api di kepala/kaki
    hook_end = min(B["hook"][1], tf(280))
    fire_spans = [(0.0, hook_end, 0.30), (tf(EV["zaps"][1] + 4), tf(EV["zaps"][1] + 110), 0.22), (tf(EV["zaps"][2]), tf(EV["zaps"][2] + 210), 0.26),
                  (tf(EV["zaps"][3]), tf(EV["zaps"][3] + 70), 0.20), (tf(EV["zaps"][4]), B["pos"][1], 0.28), (tf(EV["zaps"][5]), B["awan"][1], 0.28),
                  (B["siram"][0], B["siram"][0] + (B["siram"][1] - B["siram"][0]) * 0.7, 0.26), (tf(EV["zaps"][6]), TOTAL, 0.26)]
    for j, (a, e, g) in enumerate(fire_spans):
        if e > a:
            E.bed(sfx, E.sfx_fire_crackle(6, 1151 + j), a, e, g, 0.25, 0.0)
    # ---- 6) air & kaleng
    for (a, dur) in ((0.35, 1.9), (B["siram"][0] + 0.5, 1.6)):
        E.put(sfx, E.sfx_water_pour(dur, 1171 + int(a)), a, 0.42, 0.1)
        E.put(sfx, E.sfx_sizzle(1.0, 1160 + int(a)), a + 0.9, 0.40, 0.0)
    wp = mid("pos", 0.55)
    E.put(sfx, E.sfx_water_pour(2.0, 1190), wp, 0.38, 0.5)
    E.put(sfx, E.sfx_sizzle(1.2, 1191), wp + 0.9, 0.34, 0.2)
    # ---- 7) per beat
    a, e, _ = B["hook"]
    E.put(sfx, E.sfx_sub_drop(0.65, 95, 30), 0.0, 0.95, 0.0)
    E.bed(sfx, E.sfx_engine(6, 32, 5, 0.9), 0.0, min(e, 6.0), 0.12, 0.5, -0.5)  # truk idle di belakang
    a, e, _ = B["menara"]
    E.put(sfx, E.sfx_steps(max(2, int((e - a) / 0.26)), 0.26, 95, 1301), a + 0.2, 0.36, -0.1)
    a, e, _ = B["sepatu"]
    E.put(sfx, E.sfx_bolt_pop(921), tf(EV["zaps"][1]) + 0.05, 0.55, 0.3)
    a, e, _ = B["truk"]
    E.put_sweep(sfx, E.sfx_truck_arrive(max(2.0, e - a), 1231), a, 0.55, -0.7, -0.05)
    E.bed(sfx, E.sfx_engine(8, 34, 9, 1.0), B["alis"][0], B["alis"][1], 0.15, 0.4, -0.3)
    E.put(sfx, E.sfx_glass(0.9, 1181), tf(EV["zaps"][2]) + 0.04, 0.55, -0.2)
    a, e, _ = B["rumah"]
    t3 = tf(EV["zaps"][3])
    E.put(sfx, E.sfx_bolt_pop(922), t3 - 0.05, 0.6, 0.5)
    E.put(sfx, E.sfx_cable_twang(0.9, 230), t3 - 0.1, 0.25, 0.5)
    a, e, _ = B["kaleng"]
    E.put(sfx, E.sfx_steps(max(2, int((e - a) / 0.55)), 0.55, 100, 1311), a, 0.34, 0.0)
    E.put(sfx, E.sfx_tinkle(4, 17), a + 0.3, 0.25, 0.3)
    a, e, _ = B["lotre"]
    E.put(sfx, E.sfx_wheel_spin(min(3.4, (e - a) * 0.8), 1241), a + 0.1, 0.6, 0.0)
    E.bed_stereo(sfx, E.sfx_crowd(5.0, 1251), E.sfx_crowd(5.0, 1261), a, e, 0.22, 0.5)
    ts = mid("lotre", 0.62)
    E.put(sfx, E.sfx_hud(3), ts, 0.45, 0.0)
    E.put(sfx, E.sfx_boing(300, 0.4), ts + 0.15, 0.5, 0.0)
    E.put(sfx, E.sfx_sub_drop(0.5, 80, 30), ts + 0.3, 0.5, 0.0)
    a, e, _ = B["atasan"]
    E.put(sfx, E.sfx_swoosh(0.3, 21), a + 0.5, 0.40, 0.2)
    E.put_sweep(sfx, E.sfx_steps(10, 0.2, 110, 1321), a + 0.9, 0.38, 0.0, 0.8)
    a, e, _ = B["awan"]
    E.put(sfx, E.sfx_thunder_roll(min(5.0, e - a), 1331), a, 0.6, 0.0)
    a, e, _ = B["mancing"]
    E.bed_stereo(sfx, E.sfx_waves(9, 941), E.sfx_waves(9, 942), a, TOTAL, 0.20, 0.8)
    a, e, _ = B["beruang"]
    n_st = max(3, int((e - a) * 0.8 / 0.55))
    E.put_sweep(sfx, E.sfx_steps(n_st, 0.55, 80, 1341), a, 0.55, 0.9, 0.2)
    E.put(sfx, E.sfx_bear_growl(1.1, 1191), a + (e - a) * 0.45, 0.60, 0.4)
    E.put(sfx, E.sfx_splash_small(0.55, 1221), a + (e - a) * 0.82, 0.45, 0.3)
    a, e, _ = B["pukul"]
    E.put(sfx, E.sfx_whack(1211), a + 0.2, 0.75, -0.2)
    E.put(sfx, E.sfx_whack(1212), a + 0.85, 0.75, -0.2)
    E.put(sfx, E.sfx_bear_growl(0.7, 1195), a + 0.3, 0.55, 0.5)
    E.put_sweep(sfx, E.sfx_steps(8, 0.2, 85, 1351), a + (e - a) * 0.35, 0.5, 0.3, 0.95)
    tp = tf(EV["punchFrom"])
    E.put(sfx, E.sfx_gong(2.2), tp, 0.55, 0.0)
    E.put(sfx, E.sfx_boing(420, 0.35), tp, 0.4, 0.0)
    E.put(sfx, E.sfx_sub_drop(0.6, 85, 30), tp, 0.55, 0.0)

    # ---- 8) musik: badai (gelap-jenaka) + versi cerah hanya saat lotre; ducking terhadap suara
    la, le = B["lotre"][0], B["lotre"][1]
    sc_t = [0.0, mid("menara", 0.0), B["truk"][0], B["rumah"][0], B["kaleng"][0], le, B["awan"][0], B["mancing"][0], B["pukul"][0], TOTAL]
    sc_v = [0.62, 0.40, 0.62, 0.68, 0.46, 0.50, 0.72, 0.36, 0.70, 0.40]
    storm = E.music_storm(TOTAL, sc_t, sc_v, [(la - 0.05, le + 0.05)])
    bright = E.music_bed(TOTAL, [0, la, le, TOTAL], [0.0, 0.8, 0.8, 0.0], [(0, la - 0.05), (le + 0.05, TOTAL)])
    mus = storm[: N + SR] + bright[: N + SR] * 1.0

    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.06 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = mus[:N] * 0.30 * (1.0 / (1.0 + 8.0 * env))[:, None] + sfx[:N] * (1.0 / (1.0 + 1.1 * env))[:, None] + vo * 1.20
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
    print(f"SELESAI 60fps: {sc_f(total_frames) / FPS:.2f}s -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

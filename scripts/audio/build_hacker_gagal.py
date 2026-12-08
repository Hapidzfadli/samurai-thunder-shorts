"""Audio master 60 fps untuk "HACKER INI GAGAL 47 KALI" (Dimas & Bu Tini, fiksi komedi).
Dua mode:
  - Ada `voice.json` (hasil voice_vox.py di Colab GPU): mix penuh (suara + SFX 3 lapis stereo + musik) -> MP3 -14 LUFS + timing.json.
  - Tidak ada `voice.json`: mode SEMENTARA, hanya menulis timing.json perkiraan dari naskah (0,34 dtk/kata) agar kamera/adegan bisa dipratinjau.
Jeda bedah 0,45 dtk sebelum analogi pagar & 0,35 dtk sebelum punchline (baris terakhir).

Alur dua tahap setelah voice.json ada:
  1) python3 scripts/audio/build_hacker_gagal.py --timing      -> timing.json final (tanpa mix)
  2) npx tsx scripts/audio/hacker_gagal_events.ts               -> events.json (frame sambaran/beat dari world.tsx)
  3) python3 scripts/audio/build_hacker_gagal.py                -> mix penuh public/audio/hacker_gagal_master.mp3 (-14 LUFS)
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
NASKAH = ROOT / "scripts" / "naskah" / "hacker_gagal.json"
VOICE_JSON = ROOT / "src" / "videos" / "hacker-gagal" / "data" / "voice.json"
OUT = ROOT / "public" / "audio" / "hacker_gagal_master.mp3"
TIMING_JSON = ROOT / "src" / "videos" / "hacker-gagal" / "data" / "timing.json"
EVENTS_JSON = ROOT / "src" / "videos" / "hacker-gagal" / "data" / "events.json"

# (jeda awal, jeda antarbaris, jeda akhir) dtk
SCENE_PAD = {
    "s01_hook":     (0.02, 0.08, 0.14),
    "s02_konflik":  (0.10, 0.10, 0.14),
    "s03_eskalasi": (0.10, 0.10, 0.14),
    "s04_analogi":  (0.45, 0.10, 0.12),   # jeda bedah sebelum analogi pagar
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
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "hacker_gagal_voice.wav")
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
    if not EVENTS_JSON.exists() or json.loads(EVENTS_JSON.read_text()).get("total") != json.loads(TIMING_JSON.read_text())["total"]:
        raise SystemExit("events.json belum ada / lebih tua dari timing.json: jalankan `npx tsx scripts/audio/hacker_gagal_events.ts` dulu.")
    mix_full(placed, TOTAL, speed, total_frames, sc_f)


def mix_full(placed, TOTAL, speed, total_frames, sc_f):
    """Mix 3 lapis (suara + SFX stereo + musik) -> MP3 -14 LUFS. Waktu SFX dari events.json (frame video akhir)."""
    from sfx_kit import kit
    EV = json.loads(EVENTS_JSON.read_text())
    tf = lambda f: max(0.0, f / FPS * speed)
    N = int(SR * TOTAL)
    vo = np.zeros((N + SR, 2), np.float32)
    for pl in placed:
        E.put(vo, E.vo_polish(pl["y"]) if pl["y"] is not None else pl["y"], pl["t0"], 1.0, 0.0)
    sfx = np.zeros((N + SR, 2), np.float32)
    # suasana: kamar = dengung kipas + desis ruang; gang malam = jangkrik; siang = angin lembut
    for seg in EV["segments"]:
        a, e = tf(seg["a"]), tf(seg["b"])
        st = seg["set"]
        if st == "kamar":
            E.bed(sfx, kit("kipas"), a, e, 0.10, 0.4, -0.3)
            E.bed(sfx, kit("ruang"), a, e, 0.10, 0.4, 0.2)
        elif st == "gang":
            E.bed(sfx, kit("jangkrik"), a, e, 0.16, 0.5, 0.0)
        elif st == "teras":
            E.bed(sfx, kit("angin"), a, e, 0.08, 0.6, 0.0)
        else:
            E.bed(sfx, kit("ruang"), a, e, 0.08, 0.5, 0.0)
    # hook: sub-bass detik 0 + buzzer penolakan; setiap penolakan = bip merah + tik
    E.put(sfx, kit("sub_drop"), 0.0, 0.95, 0.0)
    for k, f in enumerate(EV["denied"]):
        t = tf(f)
        E.put(sfx, kit("bip", f=220), t, 0.40, (-0.3, 0.3)[k % 2])
        E.put(sfx, kit("pukul"), t + 0.02, 0.22, 0.0)
    # mengetik: satu "tik" per karakter yang muncul di layar; enter = klik; ditolak = bip merah + pukulan
    for j, f in enumerate(EV["keys"]):
        E.put(sfx, kit("tik", f=1700 + 500 * ((j * 7) % 5)), tf(f), 0.22, -0.15 + 0.3 * ((j * 3) % 2))
    for f in EV["enters"]:
        E.put(sfx, kit("bip", f=900), tf(f), 0.28, 0.0)
    # beat penting
    for f in EV["wa"]:
        E.put(sfx, kit("pop"), tf(f), 0.5, 0.4)
        E.put(sfx, kit("bip", f=1320), tf(f) + 0.12, 0.35, 0.4)
    t = tf(EV["blackout"])
    E.put(sfx, kit("sub_drop"), t, 0.8, 0.0)
    E.put(sfx, kit("kabel_putus"), t - 0.05, 0.5, 0.0)
    E.put(sfx, kit("statis_naik"), t - 0.45, 0.45, 0.0)
    E.put(sfx, kit("gedebuk"), tf(EV["jatuh"]), 0.7, 0.0)
    E.put(sfx, kit("boing"), tf(EV["banting"]), 0.4, 0.0)
    E.put(sfx, kit("pintu"), tf(EV["pagar"]), 0.4, -0.3)
    for f in EV["cuts"]:
        E.put(sfx, kit("swoosh"), tf(f) - 0.04, 0.22, ((f // 7) % 3 - 1) * 0.5)
    for f in EV["hud"]:
        E.put(sfx, kit("hud"), tf(f), 0.22, 0.0)
    E.put(sfx, kit("gong"), tf(EV["berhasil"]), 0.55, 0.0)
    E.put(sfx, kit("boing"), tf(EV["berhasil"]), 0.4, 0.0)
    E.put(sfx, kit("keramaian"), tf(EV["berhasil"]) + 0.6, 0.0, 0.0)
    # musik: arpeggio pentatonik minor 120 BPM; berhenti saat mati lampu, cerah mayor di s04+
    mus = E.music_bed(TOTAL, [0, TOTAL * 0.5, TOTAL], [0.7, 0.8, 0.6], [(tf(EV["blackout"]) - 0.05, tf(EV["blackout"]) + 1.2)])
    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.06 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = mus[:N] * 0.26 * (1.0 / (1.0 + 8.0 * env))[:, None] + sfx[:N] * (1.0 / (1.0 + 1.1 * env))[:, None] + vo * 1.20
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

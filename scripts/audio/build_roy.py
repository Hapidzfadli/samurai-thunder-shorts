"""Audio master 60 fps untuk "DIA TERSAMBAR PETIR 7 KALI" (Roy Sullivan).
Dua mode:
  - Ada `voice.json` (hasil voice_vox.py di Colab GPU): mix penuh (suara + SFX 3 lapis stereo + musik) -> MP3 -14 LUFS + timing.json.
  - Tidak ada `voice.json`: mode SEMENTARA, hanya menulis timing.json perkiraan dari naskah (0,34 dtk/kata) agar kamera/adegan bisa dipratinjau.
Jeda bedah 0,45 dtk sebelum analogi lotre & 0,35 dtk sebelum punchline beruang.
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

    raise SystemExit("Mix penuh Roy (SFX petir/hujan/api/beruang) ditulis di tahap suara; voice.json sudah ada tetapi mixer belum diimplementasi.")


if __name__ == "__main__":
    main()

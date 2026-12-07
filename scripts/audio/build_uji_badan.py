"""Data sinkron + audio uji badan hidup (Marshall, 12 dtk @60 fps).
Suara = 2 baris narasi Roy (sebagai contoh lip-sync dari timestamp Whisper); SFX dari kit (langkah, swoosh, ruang).
Hasil: src/videos/marshall/data/uji-vo.json (kata, gestur, langkah) + out/marshall/uji_badan.mp3
Jalankan: python3 scripts/audio/build_uji_badan.py
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
import sfx_engine as E
from sfx_kit import kit

ROOT = Path(__file__).resolve().parents[2]
FPS = 60
WALK_FROM, WALK_TO, PACE = 20, 150, 0.85     # harus sama dengan uji.tsx
VOICE = json.loads((ROOT / "src/videos/roy-sullivan/data/voice.json").read_text())["scenes"][0]["lines"]
CLIPS = [ROOT / "out/voice/roy_sullivan/s01_hook_0.wav", ROOT / "out/voice/roy_sullivan/s01_hook_1.wav"]

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]).decode())

lines, start = [], 192
for i, clip in enumerate(CLIPS):
    d = dur(clip)
    words = [{"w": w, "s": round(s, 3), "e": round(e, 3)} for w, s, e in VOICE[i]["wordsSec"]]
    lines.append({"start": start, "dur": round(d, 3), "text": VOICE[i]["text"], "clip": str(clip.relative_to(ROOT)), "words": words})
    start += int(np.ceil(d * FPS)) + 26
total = int(np.ceil((start + 70) / 30) * 30)
emph = [l["start"] + int(w["s"] * FPS) for l in lines for w in l["words"] if len(w["w"]) >= 7]
steps = [WALK_FROM + int(k / (2 * PACE) * FPS) for k in range(1, 12) if WALK_FROM + k / (2 * PACE) * FPS <= WALK_TO]
data = {"fps": FPS, "total": total, "walk": [WALK_FROM, WALK_TO, PACE], "lines": lines, "emph": emph, "steps": steps}
(ROOT / "src/videos/marshall/data/uji-vo.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
print("total", total, "f =", total / FPS, "dtk | emph", emph, "| langkah", steps)

# ---------------- audio
SR = E.SR
T = total / FPS
out = np.zeros((int(T * SR) + SR, 2), np.float32)
E.bed(out, kit("ruang"), 0, T, 0.05)
rng = np.random.default_rng(5)
for k, f in enumerate(steps + [WALK_TO]):
    last = f == WALK_TO
    E.put(out, kit("gedebuk"), f / FPS, (0.55 if last else 0.30) * float(rng.uniform(0.85, 1.1)), pan=-0.1 if k % 2 else 0.1)
for f in emph:
    E.put(out, kit("swoosh"), f / FPS - 0.05, 0.10, pan=0.25)
for l, clip in zip(lines, CLIPS):
    E.put(out, E.load_wav(clip), l["start"] / FPS, 1.0)
raw = ROOT / "out/marshall/uji_badan_raw.wav"; raw.parent.mkdir(parents=True, exist_ok=True)
import wave
pk = np.abs(out).max(); out = out / max(1, pk / 0.9)
with wave.open(str(raw), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out[: int(T * SR)], -1, 1) * 32767).astype(np.int16).tobytes())
mp3 = ROOT / "out/marshall/uji_badan.mp3"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "192k", str(mp3)], check=True)
print("audio ->", mp3.relative_to(ROOT))

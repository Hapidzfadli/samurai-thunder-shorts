"""Mesin suara standar: VoxCPM2 (OpenBMB, Apache-2.0) dengan referensi suara bersih.
Lihat aturan lengkap di `rules/audio-voice.md`.

Pakai (dengan .venv/bin/python):
    python3 scripts/audio/voice_vox.py scripts/naskah/<slug>.json <slug>

naskah.json: [{"scene": "s01_hook", "lines": [["narasi", "Kalimat utuh."], ["tegang", "Kalimat utuh!", "ara"]]}, ...]
emosi: narasi | santai | tegang | tegas | bisik
suara (opsional, kolom ke-3 tiap baris atau "voice" per adegan): kunci di voices/pengisi_suara.json
    (dodi | ara | nadia | nadia_ceria | butini). Default: dodi.

Hasil:
  - out/voice/<slug>/<scene>_<idx>.wav (cache per kalimat)
  - public/audio/<slug>_voice.wav (+ .mp3)
  - src/videos/<slug>/data/voice.json (bila folder video ada) atau out/voice/<slug>_voice.json
"""
import difflib
import json
import os
import re
import subprocess
import sys
import time
import wave
from pathlib import Path
import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[2]
FPS = int(os.environ.get("VOX_FPS", "30"))
STEPS = int(os.environ.get("VOX_STEPS", "20"))
WORK = ROOT / "out" / "voice"
WORK.mkdir(parents=True, exist_ok=True)
CAST = json.loads((ROOT / "voices" / "pengisi_suara.json").read_text())
DEFAULT_VOICE = CAST["default"]
STYLE = {
    "narasi": "lively storyteller, warm, flowing",
    "santai": "casual, amused, relaxed",
    "tegang": "tense, dramatic, suspenseful",
    "tegas": "commanding, firm, loud",
    "bisik": "whispering, sly, quiet",
    "halus": "soft-spoken, calm, gentle, smooth, warm intimate storyteller, relaxed pace, soft consonants",
}
_NUM = r"\b(?:ke)?(se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|seratus|seribu|setengah|koma|belas|puluh|ratus|ribu|juta|nol)\b"


def letters(x: str) -> str:
    s = re.sub(r"\bdr\.?\b", "dokter", x.lower())
    s = re.sub(r"\bkm\b", "kilometer", s)
    s = re.sub(r"\bke[\s-]*\d+\b", " ", s)
    return re.sub(r"[^a-z]", "", re.sub(_NUM, " ", s))


class Voice:
    def __init__(self, use_style_tags: bool = True):
        from voxcpm import VoxCPM
        from faster_whisper import WhisperModel

        torch.set_num_threads(min(4, os.cpu_count() or 2))
        self.cast = {}
        for k, v in CAST["voices"].items():
            if not (ROOT / v["file"]).exists():  # suara pribadi tidak ada di repo publik: lewati bila berkasnya tak ada
                continue
            self.cast[k] = WORK / f"cast_{k}.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", str(ROOT / v["file"]), "-ar", "24000", "-ac", "1", str(self.cast[k])],
                check=True,
            )
        dev = os.environ.get("VOX_DEVICE", "cpu")  # Colab GPU: VOX_DEVICE=cuda
        self.tts = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False, device=dev)
        self.sr = self.tts.tts_model.sample_rate
        asr_dev = os.environ.get("VOX_ASR_DEVICE", "cuda" if dev == "cuda" else "cpu")
        asr_ct = os.environ.get("VOX_ASR_COMPUTE", "float16" if asr_dev == "cuda" else "int8")
        try:
            self.asr = WhisperModel("small", device=asr_dev, compute_type=asr_ct)
            if asr_dev == "cuda":
                list(self.asr.transcribe(np.zeros(4000, np.float32), language="id", beam_size=1)[0])
        except Exception as exc:
            print(f"[ASR] Fallback ke CPU int8 ({asr_dev}/{asr_ct} gagal: {exc})", flush=True)
            asr_dev, asr_ct = "cpu", "int8"
            self.asr = WhisperModel("small", device="cpu", compute_type="int8")
        print(f"[ASR] Whisper small aktif ({asr_dev}/{asr_ct})", flush=True)
        self.use_style_tags = use_style_tags

    def hear(self, y: np.ndarray, sr: int):
        from scipy import signal

        a16 = signal.resample(y, int(len(y) * 16000 / sr)).astype(np.float32)
        segs, _ = self.asr.transcribe(a16, language="id", beam_size=5, word_timestamps=True)
        words = [(w.word.strip(), float(w.start), float(w.end)) for s in segs for w in s.words]
        return " ".join(w[0] for w in words), words

    def line(self, text: str, style: str = "narasi", n: int = 3, steps: int = STEPS, voice: str = DEFAULT_VOICE):
        tag = STYLE.get(style, style)
        full = (f"({tag})" if (tag and self.use_style_tags) else "") + text
        if voice in self.cast:
            ref = self.cast[voice]
        else:
            raise SystemExit(f"Suara '{voice}' tidak ada di voices/pengisi_suara.json (pilihan: {', '.join(self.cast)})")
        best = None
        for i in range(n):
            y = np.asarray(self.tts.generate(text=full, reference_wav_path=str(ref), inference_timesteps=steps, cfg_value=2.0), np.float32)
            idx = np.where(np.abs(y) > 0.008)[0]
            y = y[max(0, idx[0] - int(0.04 * self.sr)) : idx[-1] + int(0.08 * self.sr)]
            heard, words = self.hear(y, self.sr)
            score = difflib.SequenceMatcher(None, letters(text), letters(heard)).ratio()
            print(f"    take {i + 1}/{n}: {score:.2f} <- {heard}", flush=True)
            if best is None or score > best[0]:
                best = (score, y, words)
            if score >= 0.96:
                break
        return best


def build(script_path: Path, name: str):
    script = json.loads(Path(script_path).read_text())
    v = Voice()
    sr = v.sr
    fade = int(0.025 * sr)
    chunks = [np.zeros(int(0.25 * sr), np.float32)]
    cur = 0.25
    scenes = []
    for sc in script:
        sc_from = cur
        lines = []
        for li, ln in enumerate(sc["lines"]):
            style, text = ln[0], ln[1]
            # elemen tambahan: string = nama suara (override); objek {"tokoh","aksi","kata"} = kolom aksi (diabaikan di sini)
            voice = next((x for x in ln[2:] if isinstance(x, str)), sc.get("voice", DEFAULT_VOICE))
            t0 = time.time()
            print(f"[{sc['scene']} | {style} | {voice}] {text}", flush=True)
            cached = WORK / name / f"{sc['scene']}_{li}.wav"
            if cached.exists():
                with wave.open(str(cached)) as wf:
                    y = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32767
                heard, words = v.hear(y, sr)
                score = difflib.SequenceMatcher(None, letters(text), letters(heard)).ratio()
                print(f"    (cache) {score:.2f} <- {heard}", flush=True)
            else:
                score, y, words = v.line(text, style, n=sc.get("takes", 3), steps=sc.get("steps", STEPS), voice=voice)
            y = y.copy()
            y[:fade] *= np.linspace(0, 1, fade)
            y[-fade:] *= np.linspace(1, 0, fade)
            clip_dir = WORK / name
            clip_dir.mkdir(parents=True, exist_ok=True)
            clip_path = clip_dir / f"{sc['scene']}_{li}.wav"
            with wave.open(str(clip_path), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(sr)
                wf.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
            lines.append({
                "style": style,
                "voice": voice,
                "text": text,
                "score": round(score, 3),
                "file": str(clip_path.relative_to(ROOT)),
                "wordsSec": [[w, round(a, 3), round(b, 3)] for w, a, b in words],
                "from": int(round(cur * FPS)),
                "to": int(round((cur + len(y) / sr) * FPS)),
                "words": [{"w": w, "from": int(round((cur + a) * FPS)), "to": int(round((cur + b) * FPS))} for w, a, b in words],
            })
            last = li == len(sc["lines"]) - 1
            gap = 0.45 if last else (0.14 if text.rstrip().endswith((",", "...")) else 0.26)
            chunks += [y, np.zeros(int(gap * sr), np.float32)]
            cur += len(y) / sr + gap
            print(f"    -> {len(y)/sr:.1f}s ({time.time()-t0:.0f}s)", flush=True)
        scenes.append({"scene": sc["scene"], "from": int(round(sc_from * FPS)), "to": int(round(cur * FPS)), "lines": lines})
    mix = np.concatenate(chunks)
    raw = WORK / f"{name}_raw.wav"
    with wave.open(str(raw), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    out = ROOT / "public" / "audio" / f"{name}_voice.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", str(out)], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(out), "-b:a", "192k", str(out.with_suffix(".mp3"))], check=True)
    timing = {"fps": FPS, "totalFrames": int(round(cur * FPS)) + 8, "scenes": scenes}
    slug_dir = ROOT / "src" / "videos" / name.replace("_", "-") / "data"
    voice_json = slug_dir / "voice.json" if slug_dir.parent.exists() else WORK / f"{name}_voice.json"
    voice_json.parent.mkdir(parents=True, exist_ok=True)
    voice_json.write_text(json.dumps(timing, indent=1, ensure_ascii=False))
    print(f"Saved: {out} ({cur:.1f}s) & {voice_json.relative_to(ROOT)}")


if __name__ == "__main__":
    build(Path(sys.argv[1]), sys.argv[2])

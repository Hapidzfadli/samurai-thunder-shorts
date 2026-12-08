"""Tambah pengisi suara PRIBADI (suara milik user sendiri, dengan izin) untuk klon VoxCPM2.

  python3 scripts/audio/tambah_suara.py <rekaman.(wav|mp3|m4a|ogg|mp4)> <nama> [--dry]
Langkah: mono 48 kHz -> denoise ringan + highpass -> pilih jendela ±10 dtk paling bersih & paling banyak bicara -> loudnorm
-> voices/id_prompts/pribadi_<nama>_clean.wav -> daftar di voices/pengisi_suara.json (kunci = <nama>).
Berkas suara pribadi TIDAK di-commit (repo publik): pola `voices/id_prompts/pribadi_*` ada di .gitignore.
Rekaman ideal: 30-60 dtk, ruang sepi, mic dekat (±15 cm), bicara natural nada narator, tanpa musik/gema.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
WIN = 10.0


def main():
    src, nama = sys.argv[1], sys.argv[2]
    dry = "--dry" in sys.argv
    tmp = ROOT / "out" / "voice" / f"pribadi_{nama}_raw.wav"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", "48000", "-af", "highpass=f=70,afftdn=nr=12:nf=-45", str(tmp)], check=True)
    with wave.open(str(tmp)) as w:
        sr = w.getframerate()
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    dur = len(a) / sr
    if dur < 8:
        sys.exit(f"rekaman terlalu pendek ({dur:.1f} dtk): butuh minimal 8 dtk, ideal 30-60 dtk")
    hop = int(0.5 * sr)
    n = int(min(WIN, dur) * sr)
    fr = int(0.03 * sr)
    best, bs = 0, -1e9
    for st in range(0, max(1, len(a) - n + 1), hop):
        seg = a[st:st + n]
        e = np.array([np.sqrt(np.mean(seg[i:i + fr] ** 2) + 1e-12) for i in range(0, len(seg) - fr, fr)])
        db = 20 * np.log10(e + 1e-9)
        speech = db > (np.percentile(db, 95) - 25)
        clip = np.mean(np.abs(seg) > 0.98)
        noise = np.percentile(db, 5)
        score = speech.mean() * 3 - clip * 50 - max(0, noise + 55) * 0.05  # banyak bicara, tanpa clipping, lantai derau rendah
        if score > bs:
            best, bs = st, score
    seg = a[best:best + n]
    out = ROOT / "voices" / "id_prompts" / f"pribadi_{nama}_clean.wav"
    print(f"durasi rekaman {dur:.1f}s; jendela terpilih {best/sr:.1f}-{best/sr+len(seg)/sr:.1f}s")
    if dry:
        return
    raw = ROOT / "out" / "voice" / f"pribadi_{nama}_seg.wav"
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(seg, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", "loudnorm=I=-20:TP=-2:LRA=7", "-ar", "48000", str(out)], check=True)
    cf = ROOT / "voices" / "pengisi_suara.json"
    c = json.loads(cf.read_text())
    c["voices"][nama] = {"file": f"voices/id_prompts/pribadi_{nama}_clean.wav", "gender": "-", "peran": "Suara pribadi user (klon dengan izin), lokal saja"}
    cf.write_text(json.dumps(c, indent=2, ensure_ascii=False) + "\n")
    print("OK ->", out.relative_to(ROOT), "| kunci naskah:", nama)


if __name__ == "__main__":
    main()

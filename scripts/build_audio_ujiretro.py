"""Audio video uji gaya retro (tanpa narasi): musik + SFX.
Keluaran: public/audio/ujiretro_master.mp3 (15,5 dtk, -14 LUFS).
Potongan shot (detik): 0 | 3 | 5,5 | 8,5 | 11 | 13,5 | 15,5 (sama dengan CUTS di src/VideoUjiRetro.tsx).
"""
import importlib.util
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent


def _load(name, rel):
    spec = importlib.util.spec_from_file_location(name, ROOT / rel)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


E = _load("emu_audio", "scripts/build_audio_emu.py")
K = _load("kel_audio", "scripts/build_audio_kelompok.py")
AWAN = _load("awan_audio", "scripts/build_audio_awan.py")
SR = E.SR
put, norm, nz, bp = E.put, E.norm, E.nz, E.bp
OUT = ROOT / "public" / "audio" / "ujiretro_master.mp3"
TOTAL = 465 / 30


def main():
    N = int(SR * TOTAL)
    sfx = np.zeros((N + SR, 2), np.float32)
    # luar: angin gurun + langkah Joni (0-8,4 dtk) + mobil lewat
    put(sfx, E.sfx_wind(8.5, 3) * 0.5, 0.0, 0.35)
    t = 0.2
    while t < 8.3:
        put(sfx, AWAN.sfx_steps(1, 0.3, int(t * 100))[: int(SR * 0.25)], t, 0.45, 0.1 * np.sin(t))
        t += 0.36
    put(sfx, E.sfx_engine(2.6, 40.0, 5), 0.8, 0.30, -0.3)
    for i in range(3):
        put(sfx, E.sfx_tik(3200 + 300 * i, 30 + i, 0.05), 1.5 + i * 0.22, 0.12, 0.4)  # kicau kecil
    # masuk bank: pintu + lonceng
    put(sfx, E.sfx_door(8), 8.25, 0.55)
    put(sfx, E.sfx_tinkle(5, 15), 8.35, 0.35)
    # dalam kantor: dengung ruangan + detak jam
    put(sfx, K.sfx_room(7.0, 40, murmur=False), 8.5, 0.35)
    put(sfx, E.sfx_tick_clock(7.0), 8.5, 0.18)
    put(sfx, E.sfx_paper(19), 11.15, 0.5)
    put(sfx, E.sfx_swoosh(0.35, 20), 11.4, 0.55)
    put(sfx, E.sfx_tinkle(6, 21), 14.2, 0.45)  # seringai berkilau
    put(sfx, E.sfx_boing(520, 0.3), 14.75, 0.35)  # keringat

    ip_t = [0, 3.0, 8.2, 8.6, 11.0, 13.5, TOTAL]
    ip_v = [0.85, 0.8, 0.75, 0.35, 0.6, 0.75, 0.7]
    mus = E.music_bed(TOTAL, ip_t, ip_v, [(8.25, 8.55)])
    master = mus[:N] * 0.55 + sfx[:N]
    tt = np.arange(N) / SR
    master *= (np.minimum(1.0, tt / 0.02) * np.clip((TOTAL - tt) / 0.3, 0.0, 1.0))[:, None]
    master = np.tanh(master / (np.max(np.abs(master)) + 1e-6) * 1.4) / np.tanh(1.4) * 0.92
    wav = OUT.with_suffix(".wav")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(master, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", "44100", "-b:a", "192k", str(OUT)], check=True)
    wav.unlink(missing_ok=True)
    print("Selesai:", OUT)


if __name__ == "__main__":
    main()

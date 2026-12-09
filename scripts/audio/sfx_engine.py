"""Mesin DSP, penyelarasan kata Whisper, pustaka SFX sintetis, dan generator musik latar.
Dipakai bersama oleh seluruh skrip mastering audio video Shorts di `scripts/audio/build_*.py`.
"""
import re
import subprocess
import wave

import numpy as np
from scipy import signal

SR = 44100


# ---------------------------------------------------------------------------
# Penyelarasan kata & pembacaan WAV/MP3
# ---------------------------------------------------------------------------
def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def align_script(text: str, wsec, dur: float):
    """Kata naskah (ejaan benar) diberi waktu dari transkrip whisper lewat posisi huruf proporsional."""
    script = text.split()
    if not wsec:
        n = max(1, len(script))
        return [(w, dur * i / n, dur * (i + 1) / n) for i, w in enumerate(script)]
    marks = []
    tot = sum(max(1, len(norm_word(w))) for w, _, _ in wsec)
    acc = 0
    for w, a, b in wsec:
        L = max(1, len(norm_word(w)))
        marks.append((acc / tot, a))
        acc += L
        marks.append((acc / tot, b))
    xs = [m[0] for m in marks]
    ts = [m[1] for m in marks]
    stot = sum(max(1, len(norm_word(w))) for w in script)
    out = []
    acc = 0
    for w in script:
        L = max(1, len(norm_word(w)))
        a = float(np.interp(acc / stot, xs, ts))
        acc += L
        b = float(np.interp(acc / stot, xs, ts))
        out.append((w, a, b))
    return out


def load_wav(path) -> np.ndarray:
    with wave.open(str(path)) as wf:
        sr = wf.getframerate()
        x = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32767.0
    if sr != SR:
        x = signal.resample_poly(x, SR, sr).astype(np.float32)
    return x


def load_mp3(path, rate: float = 1.0) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(int(SR / rate)), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, np.float32).copy()


# ---------------------------------------------------------------------------
# Helper DSP & Mixing Stereo
# ---------------------------------------------------------------------------
def _sos(kind: str, f, order: int = 4):
    return signal.butter(order, f, btype=kind, fs=SR, output="sos")


def lp(x: np.ndarray, f: float) -> np.ndarray:
    return signal.sosfilt(_sos("low", f), x).astype(np.float32)


def hp(x: np.ndarray, f: float) -> np.ndarray:
    return signal.sosfilt(_sos("high", f), x).astype(np.float32)


def bp(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    return signal.sosfilt(_sos("band", [lo, hi]), x).astype(np.float32)


def nz(n: int, seed: int) -> np.ndarray:
    return np.random.default_rng(seed).standard_normal(n).astype(np.float32)


def norm(x: np.ndarray, peak: float = 0.9) -> np.ndarray:
    return (x / (np.max(np.abs(x)) + 1e-9) * peak).astype(np.float32)


def put(out: np.ndarray, clip: np.ndarray, t: float, gain: float = 1.0, pan: float = 0.0):
    """Menempatkan klip mono ke buffer stereo `out` pada detik `t` dengan pan (-1..+1)."""
    i0 = int(round(t * SR))
    if i0 >= len(out) or len(clip) == 0:
        return
    if i0 < 0:
        clip = clip[-i0:]
        i0 = 0
    n = min(len(clip), len(out) - i0)
    l = np.sqrt(0.5 * (1 - pan))
    r = np.sqrt(0.5 * (1 + pan))
    out[i0 : i0 + n, 0] += clip[:n] * gain * l * 1.414
    out[i0 : i0 + n, 1] += clip[:n] * gain * r * 1.414


def bed(out: np.ndarray, clip: np.ndarray, t0: float, t1: float, gain: float, fade: float = 0.8, pan: float = 0.0):
    """Lapisan suasana berulang dari t0..t1 dengan fade-in & fade-out halus."""
    if t1 <= t0:
        return
    n = int((t1 - t0) * SR)
    c = np.resize(clip, n).astype(np.float32)
    tt = np.arange(n) / SR
    env = np.minimum(1.0, tt / max(fade, 1e-3)) * np.minimum(1.0, (t1 - t0 - tt) / max(fade, 1e-3))
    put(out, c * env.astype(np.float32), t0, gain, pan)


def put_sweep(out: np.ndarray, clip: np.ndarray, t: float, gain: float = 1.0, pan_from: float = -0.85, pan_to: float = 0.85):
    """Menempatkan klip dengan sapuan stereo dinamis (mis. kereta/pesawat melintas kiri -> kanan)."""
    i0 = int(round(t * SR))
    if i0 >= len(out) or len(clip) == 0:
        return
    if i0 < 0:
        clip = clip[-i0:]
        i0 = 0
    n = min(len(clip), len(out) - i0)
    pan = np.linspace(pan_from, pan_to, n, dtype=np.float32)
    l = np.sqrt(0.5 * (1.0 - pan)) * 1.414
    r = np.sqrt(0.5 * (1.0 + pan)) * 1.414
    out[i0 : i0 + n, 0] += clip[:n] * gain * l
    out[i0 : i0 + n, 1] += clip[:n] * gain * r


def bed_stereo(out: np.ndarray, clip_l: np.ndarray, clip_r: np.ndarray, t0: float, t1: float, gain: float, fade: float = 0.8):
    """Suasana stereo lebar sejati (dua kanal dekorelasi untuk hujan, angin, uap, keramaian)."""
    if t1 <= t0:
        return
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    env = (np.minimum(1.0, tt / max(fade, 1e-3)) * np.minimum(1.0, (t1 - t0 - tt) / max(fade, 1e-3))).astype(np.float32)
    cl = np.resize(clip_l, n).astype(np.float32) * env * gain
    cr = np.resize(clip_r, n).astype(np.float32) * env * gain
    i0 = max(0, int(round(t0 * SR)))
    m = min(n, len(out) - i0)
    if m > 0:
        out[i0 : i0 + m, 0] += cl[:m]
        out[i0 : i0 + m, 1] += cr[:m]


def sfx_sub_drop(dur: float = 0.65, f0: float = 95.0, f1: float = 30.0) -> np.ndarray:
    """Hantaman sub-bass sinematik (25–95 Hz) untuk hook frame 0, freeze, atau klimaks."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 8.0)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1.0, t / 0.008) * np.exp(-t * 3.8)
    punch = lp(nz(n, 701), 220) * np.exp(-t * 28.0) * 0.45
    return norm((sub + punch).astype(np.float32), 0.96)


def sfx_train_pass(dur: float = 2.8, seed: int = 801) -> np.ndarray:
    """Kereta uap melintas 3 lapis: sub-bass gemuruh rel + deru chug Doppler + desis uap 8-16 kHz."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    bell = np.sin(np.pi * t / dur) ** 1.25
    dopp = 1.22 - 0.44 * (t / dur)
    sub_rumble = lp(nz(n, seed), 110) * 1.35 + np.sin(2 * np.pi * np.cumsum(52 * dopp) / SR) * 0.55
    chug_rate = 6.5 * dopp
    chug_env = 0.45 + 0.55 * (np.sin(2 * np.pi * np.cumsum(chug_rate) / SR) > 0).astype(np.float32)
    body = bp(nz(n, seed + 1), 260, 2200) * chug_env * 0.8
    steam_air = hp(nz(n, seed + 2), 4500) * (0.4 + 0.6 * chug_env) * 0.55
    return norm(((sub_rumble + body + steam_air) * bell).astype(np.float32), 0.94)


def sfx_sparks_screech(dur: float = 1.6, seed: int = 811) -> np.ndarray:
    """Roda baja selip + percikan api: decit logam melengking + letupan api renyah 6-15 kHz."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    env = np.minimum(1.0, t / 0.08) * np.minimum(1.0, (dur - t) / 0.18)
    screech = (
        np.sin(2 * np.pi * (2450 + 280 * np.sin(2 * np.pi * 4.5 * t)) * t) * 0.35
        + np.sin(2 * np.pi * (3820 + 190 * np.sin(2 * np.pi * 6.2 * t)) * t) * 0.25
    )
    grit = bp(nz(n, seed), 3200, 12000) * (0.35 + 0.65 * (np.abs(nz(n, seed + 1)) > 1.35)) * 0.95
    low_grind = bp(nz(n, seed + 2), 90, 420) * 0.55
    return norm(((screech + grit + low_grind) * env).astype(np.float32), 0.92)


def sfx_sand_pour(dur: float = 1.8, seed: int = 821) -> np.ndarray:
    """Pasir halus dituang ke tangki logam: tekstur butiran tinggi 3.5-15 kHz."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    env = np.minimum(1.0, t / 0.12) * np.minimum(1.0, (dur - t) / 0.25)
    grit = bp(nz(n, seed), 3000, 14500) * (0.7 + 0.3 * np.sin(2 * np.pi * 11 * t))
    ting = bp(nz(n, seed + 1), 800, 2200) * 0.22
    return norm(((grit + ting) * env).astype(np.float32), 0.78)


def sfx_steam_wipe(dur: float = 0.55, seed: int = 831) -> np.ndarray:
    """Semburan uap tekan tinggi untuk transisi SteamWipe antar babak."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    bell = np.sin(np.pi * t / dur) ** 0.85
    body = bp(nz(n, seed), 500, 3500) * 0.75
    air = hp(nz(n, seed + 1), 5000) * 0.9
    sub = lp(nz(n, seed + 2), 140) * 0.55
    return norm(((body + air + sub) * bell).astype(np.float32), 0.90)


# ---------------------------------------------------------------------------
# Pustaka SFX Sintetis
# ---------------------------------------------------------------------------
def sfx_wind(dur: float, seed: int = 1) -> np.ndarray:
    n = int(SR * dur)
    x = lp(nz(n, seed), 500) * (0.6 + 0.4 * np.sin(np.linspace(0, dur * 0.9, n)) ** 2)
    return norm(x, 0.5)


def sfx_rustle(dur: float, seed: int = 2) -> np.ndarray:
    n = int(SR * dur)
    x = bp(nz(n, seed), 2500, 9000) * (0.3 + 0.7 * np.abs(np.sin(np.linspace(0, dur * 3.1, n))))
    return norm(x, 0.4)


def sfx_thump(seed: int = 3, f: float = 70) -> np.ndarray:
    n = int(SR * 0.25)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (f + 40 * np.exp(-t * 30)) * t) * np.exp(-t * 22) + lp(nz(n, seed), 600) * np.exp(-t * 40) * 0.5
    return norm(x, 0.9)


def sfx_tik(f: float = 2500, seed: int = 7, d: float = 0.04) -> np.ndarray:
    n = int(SR * d * 3)
    t = np.arange(n) / SR
    return norm(bp(nz(n, seed), f * 0.6, min(f * 1.8, 18000)) * np.exp(-t / d * 3) + np.sin(2 * np.pi * f * t) * np.exp(-t * 80) * 0.4, 0.8)


def sfx_boing(f0: float = 380, dur: float = 0.35) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f0 * (1 + 0.6 * np.exp(-t * 12) * np.sin(2 * np.pi * 14 * t))
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8), 0.7)


def sfx_door(seed: int = 8) -> np.ndarray:
    n = int(SR * 0.9)
    t = np.arange(n) / SR
    f = 420 + 180 * np.sin(2 * np.pi * 1.2 * t) + 30 * np.sin(2 * np.pi * 37 * t)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 * np.exp(-t * 2.5)
    return norm(bp(x.astype(np.float32), 300, 3000), 0.6)


def sfx_engine(dur: float, f0: float = 38.0, seed: int = 11, rev: float = 1.0) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f0 * rev * (1 + 0.05 * np.sin(2 * np.pi * 0.7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = signal.sawtooth(ph) * 0.6 + np.sin(ph * 0.5) * 0.4 + lp(nz(n, seed), 300) * 0.4
    x *= 0.75 + 0.25 * np.abs(np.sin(ph * 2))
    return norm(lp(x.astype(np.float32), 900), 0.7)


def sfx_tinkle(n: int = 6, seed: int = 15) -> np.ndarray:
    out = np.zeros(int(SR * 1.2), np.float32)
    rng = np.random.default_rng(seed)
    for _ in range(n):
        f = rng.uniform(3500, 6500)
        m = int(SR * 0.12)
        t = np.arange(m) / SR
        x = np.sin(2 * np.pi * f * t) * np.exp(-t * 40)
        j = int(rng.uniform(0, 1.0) * SR)
        out[j : j + m] += x[: len(out) - j] * rng.uniform(0.3, 0.8)
    return norm(out, 0.5)


def sfx_whiz(seed: int = 16) -> np.ndarray:
    n = int(SR * 0.35)
    t = np.arange(n) / SR
    f = 2600 * np.exp(-t * 3)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.35) * 0.4 + bp(nz(n, seed), 2000, 6000) * np.sin(np.pi * t / 0.35) * 0.3, 0.5)


def sfx_paper(seed: int = 19) -> np.ndarray:
    n = int(SR * 0.7)
    t = np.arange(n) / SR
    crk = bp(nz(n, seed), 1500, 9000) * (np.random.default_rng(seed).random(n) > 0.985) * 4
    return norm(crk * np.exp(-t * 3) + bp(nz(n, seed + 1), 800, 5000) * np.exp(-t * 5) * 0.3, 0.6)


def sfx_swoosh(dur: float = 0.35, seed: int = 20) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 400, 5000) * np.sin(np.pi * t / dur) ** 2
    return norm(x, 0.5)


def sfx_beep(f: float = 1760, dur: float = 0.12) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * f * t) * np.minimum(1, (dur - t) / 0.02) * np.minimum(1, t / 0.005), 0.4)


def sfx_hud(n: int = 2) -> np.ndarray:
    return np.concatenate([np.concatenate([sfx_beep(1568, 0.07), np.zeros(int(SR * 0.04), np.float32)]) for _ in range(n)])


def sfx_fan(dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    return norm(lp(nz(n, 31), 700) * (0.7 + 0.3 * np.sin(2 * np.pi * 4 * t)), 0.3)


def sfx_pop(f: float = 600) -> np.ndarray:
    n = int(SR * 0.12)
    t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * (f + 900 * np.exp(-t * 40)) * t) * np.exp(-t * 30), 0.7)


def sfx_squeak(dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 2200 + 500 * np.sin(2 * np.pi * 3.5 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 4.2 * t)))
    return norm(x * 0.3 + bp(nz(n, 5), 3000, 8000) * 0.2, 0.35)


def sfx_gulp() -> np.ndarray:
    n = int(SR * 0.25)
    t = np.arange(n) / SR
    return norm(np.sin(2 * np.pi * (260 - 140 * t / 0.25) * t) * np.sin(np.pi * t / 0.25), 0.6)


def sfx_room(dur: float, seed: int = 40, murmur: bool = False) -> np.ndarray:
    n = int(SR * dur)
    x = lp(nz(n, seed), 400) * 0.6
    if murmur:
        t = np.arange(n) / SR
        x += bp(nz(n, seed + 1), 300, 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * 2.3 * t) * np.sin(2 * np.pi * 0.7 * t)) * 0.8
    return norm(x, 0.35)


def sfx_drone(dur: float) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 220 * t) * 0.4 + np.sign(np.sin(2 * np.pi * 440 * t)) * 0.15 + bp(nz(n, 91), 2000, 6000) * 0.2
    x *= (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t)) * np.minimum(1, t / 0.3) * np.minimum(1, (dur - t) / 0.3)
    return norm(x.astype(np.float32), 0.4)


# ---------------------------------------------------------------------------
# Musik latar: mars jenaka (snare + tuba oom-pah + glockenspiel)
# ---------------------------------------------------------------------------
# ---------------------------------------------------------------------------
# SFX khusus "JEMBATAN INI MENARI SAMPAI RUNTUH" (Tacoma)
# ---------------------------------------------------------------------------
def sfx_metal_groan(dur: float = 2.2, seed: int = 901) -> np.ndarray:
    """Derit rangka baja: dua nada rendah meluncur + gesekan."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 70 + 38 * np.sin(2 * np.pi * 0.55 * t) + 30 * t / dur
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)
    scrape = bp(nz(n, seed), 400, 2200) * (0.3 + 0.7 * np.abs(np.sin(2 * np.pi * 1.7 * t)))
    env = np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.4)
    return norm(((tone * 0.6 + scrape * 0.45) * env).astype(np.float32), 0.8)


def sfx_cable_twang(dur: float = 1.3, f0: float = 190.0) -> np.ndarray:
    """Kabel baja putus: denting tajam + dengung menurun."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f0 * (1 - 0.18 * (1 - np.exp(-t * 3))) * t) * np.exp(-t * 4.2)
    x += 0.5 * np.sin(2 * np.pi * f0 * 2.76 * t) * np.exp(-t * 7.0)
    crack = hp(nz(n, 911), 3000) * np.exp(-t * 90) * 0.9
    return norm((x + crack).astype(np.float32), 0.9)


def sfx_bolt_pop(seed: int = 921) -> np.ndarray:
    n = int(SR * 0.22)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 1800, 7000) * np.exp(-t * 55) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60) * 0.5
    return norm(x.astype(np.float32), 0.85)


def sfx_concrete_crash(dur: float = 1.6, seed: int = 931) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    rumble = lp(nz(n, seed), 260) * np.exp(-t * 2.2)
    grit = bp(nz(n, seed + 1), 600, 4500) * np.exp(-t * 3.6)
    hits = np.zeros(n, np.float32)
    rng = np.random.default_rng(seed + 2)
    for k in range(18):
        i = int(rng.uniform(0, 0.8) * SR)
        m = min(int(0.08 * SR), n - i)
        if m > 0:
            hits[i:i + m] += (rng.standard_normal(m) * np.exp(-np.arange(m) / SR * 60) * rng.uniform(0.3, 1.0)).astype(np.float32)
    return norm((rumble * 1.2 + grit * 0.5 + hits * 0.7).astype(np.float32), 0.95)


def sfx_waves(dur: float, seed: int = 941) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = lp(nz(n, seed), 900) * (0.55 + 0.45 * np.sin(2 * np.pi * t / 5.0 + 1.0) ** 2)
    return norm(x.astype(np.float32), 0.45)


def sfx_big_splash(dur: float = 2.4, seed: int = 951) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    body = bp(nz(n, seed), 120, 2400) * np.exp(-t * 2.4) * np.minimum(1.0, t / 0.03)
    boom = np.sin(2 * np.pi * (52 + 40 * np.exp(-t * 6)) * t) * np.exp(-t * 3.2)
    spray = hp(nz(n, seed + 1), 4000) * np.exp(-t * 3.0) * 0.4
    return norm((body + boom * 0.9 + spray).astype(np.float32), 0.97)


def sfx_camera_snap(seed: int = 961) -> np.ndarray:
    """Jepret kamera pers + kilat sinkron."""
    n = int(SR * 0.45)
    t = np.arange(n) / SR
    click = bp(nz(n, seed), 1500, 6000) * np.exp(-t * 70)
    flash = hp(nz(n, seed + 1), 2500) * np.exp(-(t - 0.06) ** 2 * 1800) * (t > 0.05) * 0.8
    return norm((click + flash).astype(np.float32), 0.8)


def sfx_swing_creak(dur: float = 1.4) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 520 + 90 * np.sin(2 * np.pi * 1.4 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 1.4 * t)))
    return norm((lp(x.astype(np.float32), 1800) * np.minimum(1.0, (dur - t) / 0.2)), 0.4)


def sfx_car_horn(dur: float = 0.6) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 420 * t) + np.sin(2 * np.pi * 530 * t) * 0.8) * np.minimum(1.0, t / 0.01) * np.minimum(1.0, (dur - t) / 0.05)
    return norm(x.astype(np.float32), 0.6)


def sfx_hoot(dur: float = 0.9) -> np.ndarray:
    """Hu-huu burung hantu: dua nada rendah bernapas."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    env = np.exp(-((t - 0.18) / 0.10) ** 2) * 0.7 + np.exp(-((t - 0.52) / 0.16) ** 2)
    f = 330 - 40 * t
    x = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * env
    return norm(lp(x.astype(np.float32), 1200), 0.5)


def sfx_wood_knock(n_hits: int = 4, gap: float = 0.16) -> np.ndarray:
    """Kentongan bambu: ketukan kayu berongga beruntun."""
    total = int(SR * (n_hits * gap + 0.4))
    out = np.zeros(total, np.float32)
    for i in range(n_hits):
        m = int(SR * 0.28)
        t = np.arange(m) / SR
        x = (np.sin(2 * np.pi * 420 * t) + 0.5 * np.sin(2 * np.pi * 780 * t)) * np.exp(-t * 22)
        a = int(SR * gap * i)
        out[a:a + m] += x.astype(np.float32)
    return norm(out, 0.7)


def sfx_crickets(dur: float, seed: int = 61) -> np.ndarray:
    """Jangkrik malam: denyut nada tinggi 4,6 kHz."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    gate = (np.sin(2 * np.pi * 14 * t) > 0.3) * (np.sin(2 * np.pi * 1.7 * t + seed) > -0.2)
    x = np.sin(2 * np.pi * 4600 * t) * gate
    return norm(bp(x.astype(np.float32), 3800, 5400), 0.3)


def music_bed(total: float, ip_t, ip_v, mutes) -> np.ndarray:
    N = int(SR * total) + SR
    out = np.zeros((N, 2), np.float32)
    bpm = 116.0
    beat = 60.0 / bpm
    chords = [(87.31, 130.81), (130.81, 98.0), (87.31, 130.81), (116.54, 87.31)]
    melody = [698.5, 784.0, 880.0, 698.5, 1046.5, 880.0, 784.0, 659.3, 698.5, 880.0, 784.0, 587.3, 523.3, 587.3, 659.3, 698.5]

    def muted(t):
        return any(a <= t <= b for a, b in mutes)

    def tuba(f, d):
        m = int(SR * d)
        t = np.arange(m) / SR
        ph = 2 * np.pi * f * t
        x = (np.sin(ph) + 0.35 * signal.sawtooth(ph)) * np.minimum(1, t / 0.015) * np.exp(-t * 3.5)
        return lp(x.astype(np.float32), 600)

    def snare(seed, accent=1.0):
        m = int(SR * 0.16)
        t = np.arange(m) / SR
        x = bp(nz(m, seed), 1500, 8000) * np.exp(-t * 28) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.4
        return x * accent

    def glock(f, d=0.5):
        m = int(SR * d)
        t = np.arange(m) / SR
        x = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 8)) * np.exp(-t * 4.5)
        return x.astype(np.float32)

    k = 0
    t = 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        if not muted(t) and inten > 0.03:
            bar = k // 4
            pos = k % 4
            root, fifth = chords[bar % 4]
            if pos in (0, 2):
                put(out, tuba(root if pos == 0 else fifth, beat * 0.9) * 0.55 * inten, t, 1.0, -0.1)
            if pos in (1, 3):
                put(out, snare(k, 0.55) * inten, t, 1.0, 0.15)
                if pos == 3 and bar % 2 == 1:
                    for j in range(3):
                        put(out, snare(k * 7 + j, 0.25) * inten, t + beat * (0.5 + j / 6), 1.0, 0.15)
            if inten > 0.45:
                f = melody[(k // 2) % len(melody)]
                if k % 2 == 0:
                    put(out, glock(f) * 0.22 * inten, t, 1.0, 0.3)
        k += 1
        t += beat
    return out


# ---------------------------------------------------------------------------
# Pustaka SFX badai & petir (video Roy Sullivan; semua sintetis & deterministik)
# ---------------------------------------------------------------------------
def _env_exp(n: int, k: float) -> np.ndarray:
    return np.exp(-np.arange(n) / SR * k).astype(np.float32)


def sfx_thunder_crack(dur: float = 1.6, seed: int = 1101) -> np.ndarray:
    """Dentuman petir dekat: retakan tajam lalu gemuruh berat."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    crack = bp(nz(n, seed), 700, 9000) * np.exp(-t * 26) * np.minimum(1.0, t / 0.002)
    snap = hp(nz(n, seed + 1), 3500) * np.exp(-t * 70) * 0.6
    boom = lp(nz(n, seed + 2), 170) * np.exp(-t * 2.4) * np.minimum(1.0, t / 0.012) * 2.0
    sub = np.sin(2 * np.pi * (70 - 38 * (1 - np.exp(-t * 5))) * t) * np.exp(-t * 3.0) * 0.9
    return norm((crack * 1.1 + snap + boom + sub).astype(np.float32), 0.97)


def sfx_thunder_roll(dur: float = 4.0, seed: int = 1111) -> np.ndarray:
    """Gemuruh guntur jauh: berombak, memudar lambat."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    bumps = np.zeros(n, np.float32)
    for _ in range(int(dur * 2.2)):
        c = rng.uniform(0.0, dur * 0.8)
        bumps += (np.exp(-((t - c) / rng.uniform(0.18, 0.5)) ** 2) * rng.uniform(0.3, 1.0)).astype(np.float32)
    x = lp(nz(n, seed + 1), 140) * (0.25 + bumps) * np.minimum(1.0, t / 0.25) * np.exp(-t / (dur * 0.55))
    return norm(x.astype(np.float32), 0.8)


def sfx_rain(dur: float, seed: int = 1121, muffled: bool = False) -> np.ndarray:
    """Hujan lebat (derau berwarna + tetes acak); muffled = terdengar dari dalam ruangan."""
    n = int(SR * dur)
    base = bp(nz(n, seed), 1200, 9000) * 0.5 + hp(nz(n, seed + 1), 5000) * 0.18
    t = np.arange(n) / SR
    base *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.35 * t + seed)
    if muffled:
        base = lp(base, 1400) * 0.9 + lp(nz(n, seed + 2), 220) * 0.25
    return norm(base.astype(np.float32), 0.5)


def sfx_zap(dur: float = 0.75, seed: int = 1131) -> np.ndarray:
    """Sengatan listrik: dengung 100 Hz + derak acak + kerlip."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    gate = (rng.random(n // 220 + 1) > 0.38).astype(np.float32)
    gate = np.repeat(gate, 220)[:n]
    buzz = signal.sawtooth(2 * np.pi * np.cumsum(100 + 15 * np.sin(2 * np.pi * 31 * t)) / SR) * 0.4
    crackle = bp(nz(n, seed + 1), 1800, 9000) * gate * 0.9
    hum = np.sin(2 * np.pi * 50 * t) * 0.35
    env = np.minimum(1.0, t / 0.004) * np.where(t < dur * 0.55, 1.0, np.exp(-(t - dur * 0.55) * 7))
    return norm(((buzz + crackle + hum) * env).astype(np.float32), 0.9)


def sfx_static_rise(dur: float = 0.45, seed: int = 1141) -> np.ndarray:
    """Antisipasi sambaran: desis listrik statis naik + nada tinggi merayap."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    k = (t / dur) ** 2
    x = hp(nz(n, seed), 3000) * k * 0.6 + np.sin(2 * np.pi * np.cumsum(1500 + 3200 * k) / SR) * k * 0.35
    return norm(x.astype(np.float32), 0.6)


def sfx_fire_crackle(dur: float, seed: int = 1151) -> np.ndarray:
    """Api berderak: gemuruh rendah + letupan kecil acak."""
    n = int(SR * dur)
    rng = np.random.default_rng(seed)
    x = lp(nz(n, seed + 1), 420) * 0.35 * (0.7 + 0.3 * np.sin(np.linspace(0, dur * 7, n)))
    for _ in range(int(dur * 14)):
        i = int(rng.uniform(0, max(1, dur - 0.05)) * SR)
        m = min(int(rng.uniform(0.004, 0.02) * SR), n - i)
        if m > 0:
            x[i:i + m] += (rng.standard_normal(m) * np.exp(-np.arange(m) / SR * rng.uniform(150, 400)) * rng.uniform(0.3, 1.0)).astype(np.float32)
    return norm(x, 0.55)


def sfx_sizzle(dur: float = 1.2, seed: int = 1161) -> np.ndarray:
    """Desis air kena api/gosong."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = hp(nz(n, seed), 4000) * np.exp(-t * 1.8) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 23 * t))) + lp(nz(n, seed + 1), 600) * np.exp(-t * 5) * 0.3
    return norm(x.astype(np.float32), 0.6)


def sfx_water_pour(dur: float = 1.5, seed: int = 1171) -> np.ndarray:
    """Air dituang dari kaleng: aliran + gelembung."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    flow = bp(nz(n, seed), 500, 3800) * (0.75 + 0.25 * np.sin(2 * np.pi * 9 * t))
    bub = np.sin(2 * np.pi * np.cumsum(500 + 600 * np.abs(np.sin(2 * np.pi * 6.5 * t))) / SR) * 0.08 * (np.sin(2 * np.pi * 11 * t) > 0.4)
    env = np.minimum(1.0, t / 0.08) * np.minimum(1.0, (dur - t) / 0.2)
    return norm(((flow + bub) * env).astype(np.float32), 0.6)


def sfx_glass(dur: float = 0.9, seed: int = 1181) -> np.ndarray:
    """Kaca jendela pecah + serpihan berdenting."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    x = hp(nz(n, seed), 2500) * np.exp(-t * 18)
    for _ in range(26):
        i = int(rng.uniform(0.02, dur * 0.8) * SR)
        m = min(int(0.12 * SR), n - i)
        f = rng.uniform(2800, 7800)
        if m > 0:
            x[i:i + m] += (np.sin(2 * np.pi * f * np.arange(m) / SR) * np.exp(-np.arange(m) / SR * 40) * rng.uniform(0.1, 0.5)).astype(np.float32)
    return norm(x.astype(np.float32), 0.8)


def sfx_bear_growl(dur: float = 1.1, seed: int = 1191) -> np.ndarray:
    """Geraman beruang: pita rendah bergetar + desah napas."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 78 + 14 * np.sin(2 * np.pi * 3.2 * t) - 12 * t / dur
    saw = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (0.55 + 0.45 * np.sin(2 * np.pi * 26 * t) ** 2)
    form = bp(saw.astype(np.float32), 180, 900) + bp(nz(n, seed), 400, 1400) * 0.25
    env = np.minimum(1.0, t / 0.12) * np.exp(-np.maximum(0, t - dur * 0.6) * 4)
    return norm((form * env).astype(np.float32), 0.85)


def sfx_steps(n_steps: int = 4, gap: float = 0.28, f: float = 90.0, seed: int = 1201) -> np.ndarray:
    """Langkah berat (beruang) atau sepatu di tanah basah."""
    L = int((n_steps * gap + 0.3) * SR)
    x = np.zeros(L, np.float32)
    for k in range(n_steps):
        s = sfx_thump(seed + k, f * (0.9 + 0.2 * ((k * 37) % 5) / 5)) * (0.7 + 0.3 * (k % 2))
        i = int(k * gap * SR)
        m = min(len(s), L - i)
        if m > 0:
            x[i:i + m] += s[:m]
    return norm(x, 0.8)


def sfx_whack(seed: int = 1211) -> np.ndarray:
    """Pukulan ranting: ayunan + hantaman kayu."""
    n = int(SR * 0.4)
    t = np.arange(n) / SR
    sw = bp(nz(n, seed), 800, 5000) * np.exp(-((t - 0.07) / 0.05) ** 2) * 0.5
    hit = np.sin(2 * np.pi * 210 * t) * np.exp(-t * 28) * (t > 0.1) + bp(nz(n, seed + 1), 500, 3000) * np.exp(-np.maximum(0, t - 0.1) * 60) * (t > 0.1)
    return norm((sw + hit).astype(np.float32), 0.85)


def sfx_splash_small(dur: float = 0.55, seed: int = 1221) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 300, 6000) * np.exp(-t * 7) + np.sin(2 * np.pi * (180 + 60 * np.exp(-t * 14)) * t) * np.exp(-t * 14) * 0.5
    return norm(x.astype(np.float32), 0.7)


def sfx_truck_arrive(dur: float = 4.0, seed: int = 1231) -> np.ndarray:
    """Truk mendekat di jalan basah (mesin naik + desis ban) lalu mengerem pelan."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    rev = 1.0 + 0.55 * np.minimum(1.0, t / (dur * 0.7)) - 0.4 * np.clip((t - dur * 0.75) / (dur * 0.25), 0, 1)
    eng = sfx_engine(dur, 34.0, seed, 1.0)
    f = 34.0 * rev
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (signal.sawtooth(ph) * 0.5 + np.sin(ph * 0.5) * 0.4)
    x = lp(x.astype(np.float32), 800) * 0.7 + eng[:n] * 0.25
    road = hp(lp(nz(n, seed + 1), 4500), 700) * 0.35 * np.minimum(1.0, t / 1.0) * (1 - 0.7 * np.clip((t - dur * 0.8) / (dur * 0.2), 0, 1))
    swell = np.minimum(1.0, t / 0.8) ** 1.5 * np.minimum(1.0, (dur - t) / 0.4)
    return norm(((x + road) * swell).astype(np.float32), 0.8)


def sfx_wheel_spin(dur: float = 3.2, seed: int = 1241) -> np.ndarray:
    """Roda undian: klik-klik makin melambat."""
    n = int(SR * dur)
    x = np.zeros(n, np.float32)
    tk = sfx_tik(2400, seed, 0.02)
    t = 0.0
    gap = 0.045
    while t < dur - 0.05:
        i = int(t * SR)
        m = min(len(tk), n - i)
        x[i:i + m] += tk[:m] * (0.5 + 0.5 * (1 - t / dur))
        gap *= 1.045
        t += gap
    return norm(x, 0.7)


def sfx_crowd(dur: float = 2.5, seed: int = 1251) -> np.ndarray:
    """Sorak-sorai penonton + tepuk tangan."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    voices = bp(nz(n, seed), 350, 2800) * (0.5 + 0.5 * np.sin(2 * np.pi * 3.3 * t + 1) ** 2)
    claps = hp(nz(n, seed + 1), 2000) * (np.random.default_rng(seed + 2).random(n // 900 + 1) > 0.55).astype(np.float32).repeat(900)[:n] * 0.5
    env = np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.7)
    return norm(((voices + claps) * env).astype(np.float32), 0.7)


def sfx_gong(dur: float = 2.2) -> np.ndarray:
    """Gong komik untuk punchline."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t + i) * a for i, (f, a) in enumerate([(98, 1.0), (147, 0.6), (233, 0.5), (391, 0.35), (587, 0.2)])) * np.exp(-t * 1.8)
    return norm((x * np.minimum(1.0, t / 0.004)).astype(np.float32), 0.8)


def music_storm(total: float, ip_t, ip_v, mutes) -> np.ndarray:
    """Musik latar badai: drone minor + denyut sub + ostinato petik (gelap-jenaka)."""
    N = int(SR * total) + SR
    out = np.zeros((N, 2), np.float32)
    bpm = 104.0
    beat = 60.0 / bpm
    roots = [55.0, 55.0, 43.65, 49.0]
    ost = [220.0, 261.63, 329.63, 261.63, 293.66, 261.63, 220.0, 196.0]

    def muted(t):
        return any(a <= t <= b for a, b in mutes)

    def pluck(f, d=0.28):
        m = int(SR * d)
        t = np.arange(m) / SR
        return lp((signal.sawtooth(2 * np.pi * f * t) * 0.5 + np.sin(2 * np.pi * f * t)).astype(np.float32) * np.exp(-t * 11), 2600)

    def kick(d=0.3):
        m = int(SR * d)
        t = np.arange(m) / SR
        return (np.sin(2 * np.pi * (46 + 60 * np.exp(-t * 24)) * t) * np.exp(-t * 11)).astype(np.float32)

    def hat(seed):
        m = int(SR * 0.05)
        return (hp(nz(m, seed), 6500) * np.exp(-np.arange(m) / SR * 80)).astype(np.float32)

    k, t = 0, 0.0
    while t < total:
        inten = float(np.interp(t, ip_t, ip_v))
        if not muted(t) and inten > 0.03:
            bar, pos = k // 4, k % 4
            root = roots[bar % 4]
            if pos == 0:
                m = int(SR * beat * 4)
                tt = np.arange(m) / SR
                d = (np.sin(2 * np.pi * root * tt) + 0.5 * np.sin(2 * np.pi * root * 1.5 * tt) + 0.25 * np.sin(2 * np.pi * root * 2 * tt)) * np.minimum(1.0, tt / 0.3) * np.minimum(1.0, (beat * 4 - tt) / 0.3)
                put(out, d.astype(np.float32) * 0.28 * inten, t, 1.0, 0.0)
            if pos in (0, 2):
                put(out, kick() * 0.7 * inten, t, 1.0, 0.0)
            put(out, hat(k) * 0.25 * inten, t + beat * 0.5, 1.0, 0.25)
            if inten > 0.3:
                f = ost[(k + bar) % len(ost)]
                put(out, pluck(f) * 0.28 * inten, t, 1.0, -0.25)
                put(out, pluck(f * 1.5) * 0.14 * inten, t + beat * 0.5, 1.0, 0.3)
        k += 1
        t += beat
    return out


# ---------------------------------------------------------------- polish suara narator
def _biquad(x: np.ndarray, kind: str, f0: float, gain_db: float, q: float = 0.9) -> np.ndarray:
    """EQ biquad RBJ ('peak', 'lowshelf', 'hishelf') — standar studio, tanpa trik pengurangan berfase."""
    A = 10 ** (gain_db / 40.0); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / (2 * q); c = np.cos(w0)
    if kind == "peak":
        b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    elif kind == "lowshelf":
        sq = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) - (A - 1) * c + sq), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - sq)]
        a = [(A + 1) + (A - 1) * c + sq, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - sq]
    elif kind == "hishelf":
        sq = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) + (A - 1) * c + sq), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sq)]
        a = [(A + 1) - (A - 1) * c + sq, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sq]
    else:
        raise ValueError(f"jenis EQ tidak dikenal: {kind} (peak | lowshelf | hishelf)")
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x).astype(np.float32)


def vo_polish(y: np.ndarray, sr: int = SR, amount: float = 1.0) -> np.ndarray:
    """Rantai penghalus VO ala studio: highpass -> EQ -> de-esser -> kompresor -> reverb tipis.
    y mono float32 pada `sr` (44100 bawaan). amount 0..1 mengatur kekuatan (1 = penuh)."""
    x = np.asarray(y, dtype=np.float32)
    if sr != SR:
        x = signal.resample(x, int(len(x) * SR / sr)).astype(np.float32)
    x = hp(x, 80.0)
    x = _biquad(x, "peak", 250.0, -3.5 * amount, 1.0)    # kurangi lumpur/boxy
    x = _biquad(x, "peak", 3200.0, 3.0 * amount, 0.9)    # presence: kejelasan konsonan
    x = _biquad(x, "hishelf", 10000.0, 2.5 * amount)     # air
    # de-esser: pita 5-9 kHz dipisah berfase nol (sosfiltfilt) sehingga pengurangan tepat
    sos = signal.butter(2, [5000, 9000], btype="band", fs=SR, output="sos")
    sib = signal.sosfiltfilt(sos, x).astype(np.float32)
    win = int(0.006 * SR)
    env = np.sqrt(np.convolve(sib ** 2, np.ones(win, np.float32) / win, mode="same") + 1e-12)
    thr = np.percentile(env, 70)
    red = np.clip(thr / (env + 1e-12), 0.25, 1.0).astype(np.float32)
    red = np.convolve(red, np.ones(win, np.float32) / win, mode="same")
    x = x - sib * (1 - red) * amount
    # kompresor rasio 3:1, serangan 8 ms, lepas 120 ms
    lvl = np.abs(x)
    a_att, a_rel = np.exp(-1 / (0.008 * SR)), np.exp(-1 / (0.12 * SR))
    e = np.zeros_like(lvl); c = 0.0
    for i, v in enumerate(lvl):
        c = a_att * c + (1 - a_att) * v if v > c else a_rel * c + (1 - a_rel) * v
        e[i] = c
    thr_c = 0.05
    gain = np.where(e > thr_c, (thr_c + (e - thr_c) / 3.0) / (e + 1e-9), 1.0).astype(np.float32)
    x = x * (1 - amount + amount * gain)
    x = x * (0.9 / (np.abs(x).max() + 1e-9))
    # reverb ruang kecil (~0,2 dtk), campuran basah rendah
    n = int(0.22 * SR)
    ir = lp(nz(n, 4242) * np.exp(-np.linspace(0, 7, n)).astype(np.float32), 5000.0)
    wet = signal.fftconvolve(x, ir / (np.abs(ir).sum() + 1e-9) * 6.0)[: len(x)].astype(np.float32)
    x = x + 0.05 * amount * wet
    return norm(x, 0.9).astype(np.float32)

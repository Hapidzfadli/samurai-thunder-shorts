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
# Polish VO & Pengukuran Kualitas Pita/Dinamika
# ---------------------------------------------------------------------------
def _rbj_peaking(fc: float, gain_db: float, q: float, sr: int):
    """Koefisien biquad RBJ peaking EQ (b, a)."""
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * np.pi * fc / sr
    alpha = np.sin(w0) / (2.0 * q)
    cw = np.cos(w0)
    b0 = 1.0 + alpha * A
    b1 = -2.0 * cw
    b2 = 1.0 - alpha * A
    a0 = 1.0 + alpha / A
    a1 = -2.0 * cw
    a2 = 1.0 - alpha / A
    return np.array([b0 / a0, b1 / a0, b2 / a0], np.float64), np.array([1.0, a1 / a0, a2 / a0], np.float64)


def _rbj_highshelf(fc: float, gain_db: float, slope: float, sr: int):
    """Koefisien biquad RBJ high-shelf EQ (b, a)."""
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * np.pi * fc / sr
    cw = np.cos(w0)
    sw = np.sin(w0)
    alpha = sw / 2.0 * np.sqrt((A + 1.0 / A) * (1.0 / slope - 1.0) + 2.0)
    sqA = 2.0 * np.sqrt(A) * alpha
    b0 = A * ((A + 1.0) + (A - 1.0) * cw + sqA)
    b1 = -2.0 * A * ((A - 1.0) + (A + 1.0) * cw)
    b2 = A * ((A + 1.0) + (A - 1.0) * cw - sqA)
    a0 = (A + 1.0) - (A - 1.0) * cw + sqA
    a1 = 2.0 * ((A - 1.0) - (A + 1.0) * cw)
    a2 = (A + 1.0) - (A - 1.0) * cw - sqA
    return np.array([b0 / a0, b1 / a0, b2 / a0], np.float64), np.array([1.0, a1 / a0, a2 / a0], np.float64)


def _smooth_env(abs_sig: np.ndarray, att_ms: float, rel_ms: float, sr: int) -> np.ndarray:
    """Detektor amplop peak/RMS cepat untuk de-esser & kompresor."""
    att = float(np.exp(-1.0 / max(1.0, sr * att_ms * 1e-3)))
    rel = float(np.exp(-1.0 / max(1.0, sr * rel_ms * 1e-3)))
    env = np.empty_like(abs_sig, dtype=np.float32)
    cur = 0.0
    for i, v in enumerate(abs_sig):
        vf = float(v)
        c = att if vf > cur else rel
        cur = c * cur + (1.0 - c) * vf
        env[i] = cur
    return env


def measure_vo_stats(y: np.ndarray, sr: int = SR) -> dict:
    """Mengukur statistik level, rentang dinamika, dan energi pita suara VO untuk QA."""
    x = np.asarray(y, dtype=np.float32)
    if x.ndim > 1:
        x = np.mean(x, axis=1)
    if len(x) < 64:
        return {"peak_db": -99.0, "rms_db": -99.0, "crest_db": 0.0, "dr_db": 0.0, "bands_db": {}}
    peak = float(np.max(np.abs(x)) + 1e-9)
    rms = float(np.sqrt(np.mean(x ** 2)) + 1e-9)
    hop = max(1, int(sr * 0.04))
    n_blk = max(1, len(x) // hop)
    blk = np.sqrt(np.mean(x[: n_blk * hop].reshape(n_blk, hop) ** 2, axis=1) + 1e-12)
    active = blk[blk > rms * 0.15]
    if len(active) >= 4:
        p95 = 20.0 * np.log10(float(np.percentile(active, 95)) + 1e-9)
        p20 = 20.0 * np.log10(float(np.percentile(active, 20)) + 1e-9)
        dr = float(max(0.0, p95 - p20))
    else:
        dr = 0.0

    def band_db(kind, f):
        sos = signal.butter(4, f, btype=kind, fs=sr, output="sos")
        b = signal.sosfilt(sos, x)
        return round(float(20.0 * np.log10(np.sqrt(np.mean(b ** 2)) + 1e-9)), 2)

    return {
        "peak_db": round(float(20.0 * np.log10(peak)), 2),
        "rms_db": round(float(20.0 * np.log10(rms)), 2),
        "crest_db": round(float(20.0 * np.log10(peak / rms)), 2),
        "dr_db": round(dr, 2),
        "bands_db": {
            "sub_lt80": band_db("low", 80.0),
            "mud_180_350": band_db("band", [180.0, 350.0]),
            "presence_2k_5k": band_db("band", [2000.0, 5000.0]),
            "sibilance_5k_9k": band_db("band", [5000.0, 9000.0]),
            "air_gt9k": band_db("high", 9000.0),
        },
    }


def vo_polish(y: np.ndarray, sr: int = SR, amount: float = 1.0) -> np.ndarray:
    """Memoles klip VO: highpass 80 Hz -> EQ biquad (-3.5 dB @250 Hz, +3 dB @3.2 kHz, shelf +2.5 dB @10 kHz)
    -> de-esser berfase nol 5-9 kHz -> kompresor 3:1 -> reverb kamar +-5%.
    """
    dry = np.asarray(y, dtype=np.float32)
    if dry.size < 64 or amount <= 0.0:
        return dry.copy()
    if dry.ndim > 1:
        return np.stack([vo_polish(dry[:, c], sr, amount) for c in range(dry.shape[1])], axis=1).astype(np.float32)

    x = dry.astype(np.float64)
    orig_rms = float(np.sqrt(np.mean(x ** 2)) + 1e-9)
    # 1. Highpass 80 Hz (bersihkan gemuruh rendah / plosif)
    sos_hp = signal.butter(4, 80.0, btype="high", fs=sr, output="sos")
    x = signal.sosfiltfilt(sos_hp, x) if len(x) > 48 else signal.sosfilt(sos_hp, x)

    # 2. Rantai EQ biquad: -3.5 dB @250 Hz, +3.0 dB @3200 Hz, shelf +2.5 dB @10 kHz
    for b, a in (
        _rbj_peaking(250.0, -3.5, 1.2, sr),
        _rbj_peaking(3200.0, 3.0, 1.1, sr),
        _rbj_highshelf(10000.0, 2.5, 0.7, sr),
    ):
        x = signal.lfilter(b, a, x)

    # 3. De-esser berfase nol 5-9 kHz (split-band tanpa geser fase)
    sos_sib = signal.butter(4, [5000.0, 9000.0], btype="band", fs=sr, output="sos")
    sib = signal.sosfiltfilt(sos_sib, x) if len(x) > 64 else signal.sosfilt(sos_sib, x)
    sib_env = _smooth_env(np.abs(sib).astype(np.float32), 3.0, 35.0, sr).astype(np.float64)
    nz_sib = sib_env[sib_env > 1e-4]
    sib_thr = float(np.percentile(nz_sib, 78)) * 1.05 if len(nz_sib) > 16 else 0.05
    over_sib = np.maximum(0.0, sib_env - max(sib_thr, 1e-4))
    sib_gain = 1.0 / (1.0 + (over_sib / max(sib_thr, 1e-4)) * 2.8)
    x = (x - sib) + sib * sib_gain

    # 4. Kompresor 3:1 (soft-knee) untuk konsistensi vokal
    env = _smooth_env(np.abs(x).astype(np.float32), 8.0, 80.0, sr).astype(np.float64)
    in_rms = float(np.sqrt(np.mean(x ** 2)) + 1e-9)
    thr_lin = max(1e-4, in_rms * 0.65)
    ratio = 3.0
    env_safe = np.maximum(env, 1e-9)
    gain_comp = np.where(env_safe > thr_lin, (thr_lin / env_safe) ** (1.0 - 1.0 / ratio), 1.0)
    x = x * gain_comp
    # Samakan tingkat kenyaringan terhadap RMS asal (+0.5 dB presence) dengan batas puncak aman
    out_rms = float(np.sqrt(np.mean(x ** 2)) + 1e-9)
    x *= min(2.4, (orig_rms * 1.05) / out_rms)

    # 5. Reverb kamar ringan +-5%
    ir_len = min(int(sr * 0.22), max(64, len(x)))
    t_ir = np.arange(ir_len, dtype=np.float64) / sr
    rng = np.random.default_rng(404)
    ir = rng.standard_normal(ir_len) * np.exp(-t_ir * 22.0)
    for ms, g in ((7.0, 0.55), (13.0, 0.42), (21.0, 0.30), (31.0, 0.20)):
        idx = int(sr * ms * 1e-3)
        if idx < ir_len:
            ir[idx] += g
    sos_ir = signal.butter(2, [300.0, 5500.0], btype="band", fs=sr, output="sos")
    ir = signal.sosfilt(sos_ir, ir)
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    wet = signal.fftconvolve(x, ir, mode="full")[: len(x)]
    x = 0.95 * x + 0.05 * wet

    # Soft limiter berambang (hanya menekan puncak > 0.86 agar RMS vokal tetap penuh)
    ceil_thr = 0.86
    ceil_head = 0.08
    ax = np.abs(x)
    over = np.maximum(0.0, ax - ceil_thr)
    x = np.where(ax > ceil_thr, np.sign(x) * (ceil_thr + ceil_head * np.tanh(over / ceil_head)), x)

    amt = float(np.clip(amount, 0.0, 1.0))
    res = (1.0 - amt) * dry + amt * x.astype(np.float32)
    return np.clip(res, -0.99, 0.99).astype(np.float32)


# ---------------------------------------------------------------------------
# Generator SFX Tambahan untuk Kit Efek Suara (`scripts/audio/sfx_kit.py`)
# ---------------------------------------------------------------------------
def make_loopable(x: np.ndarray, xf_sec: float = 0.25) -> np.ndarray:
    """Cross-fade equal-power antara ekor dan kepala klip agar looping mulus tanpa klik."""
    n_xf = min(int(SR * xf_sec), len(x) // 4)
    if n_xf < 16:
        return x.astype(np.float32)
    head = x[:n_xf].astype(np.float32)
    tail = x[-n_xf:].astype(np.float32)
    body = x[n_xf:-n_xf].astype(np.float32)
    th = np.linspace(0.0, np.pi * 0.5, n_xf, dtype=np.float32)
    seam = tail * np.cos(th) + head * np.sin(th)
    return np.concatenate([seam, body]).astype(np.float32)


def sfx_rain(dur: float = 6.0, heavy: bool = False, seed: int = 101) -> np.ndarray:
    n = int(SR * dur)
    base = hp(nz(n, seed), 2200) * (0.65 if heavy else 0.45) + bp(nz(n, seed + 1), 650, 2400) * (0.45 if heavy else 0.28)
    if heavy:
        t = np.arange(n) / SR
        base *= 0.88 + 0.12 * np.sin(2 * np.pi * 0.45 * t)
    return norm(make_loopable(base.astype(np.float32)), 0.72 if heavy else 0.56)


def sfx_wind_howl(dur: float = 5.0, seed: int = 105) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 240 + 130 * np.sin(2 * np.pi * 0.35 * t) + 45 * np.sin(2 * np.pi * 0.9 * t)
    howl = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.22 + bp(nz(n, seed), 180, 900) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.4 * t) ** 2)
    return norm(make_loopable(howl.astype(np.float32)), 0.72)


def sfx_thunder_crack(dur: float = 2.4, seed: int = 111) -> np.ndarray:
    """Petir retak tajam + guntur menggema rendah."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    crack = hp(nz(n, seed), 900) * np.exp(-t * 28.0) * 1.15
    snap = bp(nz(n, seed + 1), 320, 3200) * np.exp(-t * 11.0) * 0.85
    rumble = lp(nz(n, seed + 2), 160) * np.minimum(1.0, t / 0.04) * np.exp(-t * 1.45) * 1.3
    sub = np.sin(2 * np.pi * (46 - 18 * np.minimum(1.0, t)) * t) * np.exp(-t * 2.8) * 0.55
    return norm((crack + snap + rumble + sub).astype(np.float32), 0.95)


def sfx_thunder_rumble(dur: float = 3.2, seed: int = 115) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    mod = 0.65 + 0.35 * np.sin(2 * np.pi * 2.7 * t) * np.exp(-t * 0.5)
    rumble = lp(nz(n, seed), 180) * mod * np.minimum(1.0, t / 0.18) * np.exp(-t * 0.95)
    return norm(rumble.astype(np.float32), 0.88)


def sfx_fire_crackle(dur: float = 5.0, seed: int = 121) -> np.ndarray:
    n = int(SR * dur)
    rng = np.random.default_rng(seed)
    roar = bp(nz(n, seed), 120, 950) * 0.42
    pops = np.zeros(n, np.float32)
    for _ in range(int(dur * 18)):
        i = int(rng.uniform(0, dur - 0.05) * SR)
        m = min(int(0.035 * SR), n - i)
        t = np.arange(m) / SR
        pops[i:i + m] += bp(rng.standard_normal(m).astype(np.float32), 2200, 9500) * np.exp(-t * 110) * rng.uniform(0.4, 1.2)
    return norm(make_loopable((roar + pops * 0.7).astype(np.float32)), 0.75)


def sfx_explosion(dur: float = 1.9, seed: int = 125) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (85 * np.exp(-t * 5.0) + 28) * t) * np.exp(-t * 2.5)
    blast = lp(nz(n, seed), 450) * np.exp(-t * 3.2) * 1.1 + bp(nz(n, seed + 1), 600, 4800) * np.exp(-t * 5.5) * 0.75
    return norm((boom + blast).astype(np.float32), 0.96)


def sfx_electric_hum(dur: float = 4.0, f0: float = 100.0, seed: int = 131) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    hum = (np.sin(2 * np.pi * f0 * t) * 0.55 + np.sin(2 * np.pi * f0 * 2 * t) * 0.3 + np.sin(2 * np.pi * f0 * 3 * t) * 0.18)
    buzz = bp(nz(n, seed), 1800, 5200) * (0.2 + 0.15 * np.sin(2 * np.pi * 17 * t))
    return norm(make_loopable((hum + buzz * 0.35).astype(np.float32)), 0.58)


def sfx_zap(dur: float = 0.42, seed: int = 135) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 420 + 1800 * np.exp(-t * 14.0)
    arc = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * 0.45 + bp(nz(n, seed), 2500, 11000) * 0.75
    env = np.minimum(1.0, t / 0.005) * np.exp(-t * 8.5)
    return norm((arc * env).astype(np.float32), 0.90)


def sfx_sizzle(dur: float = 1.6, seed: int = 139) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    env = np.minimum(1.0, t / 0.06) * np.minimum(1.0, (dur - t) / 0.2)
    x = hp(nz(n, seed), 3200) * (0.7 + 0.3 * np.sin(2 * np.pi * 19 * t))
    return norm((x * env).astype(np.float32), 0.75)


def sfx_door_slam(seed: int = 141) -> np.ndarray:
    n = int(SR * 0.55)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * (95 * np.exp(-t * 18) + 42) * t) * np.exp(-t * 14)
    crack = lp(nz(n, seed), 1400) * np.exp(-t * 24) * 0.85
    return norm((thud + crack).astype(np.float32), 0.94)


def sfx_glass_break(dur: float = 0.85, seed: int = 145) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    crash = hp(nz(n, seed), 2800) * np.exp(-t * 12) * 0.7
    shards = np.zeros(n, np.float32)
    for _ in range(18):
        i = int(rng.uniform(0.02, 0.45) * SR)
        m = min(int(0.14 * SR), n - i)
        tt = np.arange(m) / SR
        f = rng.uniform(3200, 8800)
        shards[i:i + m] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 38) * rng.uniform(0.25, 0.8)
    return norm((crash + shards * 0.65).astype(np.float32), 0.90)


def sfx_metal_clang(dur: float = 0.9, f0: float = 520.0, seed: int = 149) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    ratios = (1.0, 1.56, 2.38, 3.17, 4.42)
    ring = sum(np.sin(2 * np.pi * f0 * r * t) * np.exp(-t * (4.5 + k * 2.2)) / (k + 1) for k, r in enumerate(ratios))
    hit = bp(nz(n, seed), 1400, 6500) * np.exp(-t * 55) * 0.6
    return norm((ring + hit).astype(np.float32), 0.92)


def sfx_footsteps(n_steps: int = 4, gap: float = 0.36, seed: int = 155) -> np.ndarray:
    total = int(SR * (n_steps * gap + 0.25))
    out = np.zeros(total, np.float32)
    for i in range(n_steps):
        m = int(SR * 0.14)
        t = np.arange(m) / SR
        step = lp(nz(m, seed + i), 900) * np.exp(-t * 36) + np.sin(2 * np.pi * (110 + (i % 2) * 14) * t) * np.exp(-t * 42) * 0.55
        a = int(i * gap * SR)
        out[a:a + m] += step.astype(np.float32)
    return norm(out, 0.82)


def sfx_bell_ding(dur: float = 1.1, f0: float = 1320.0) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f0 * t) + 0.4 * np.sin(2 * np.pi * f0 * 2.0 * t) * np.exp(-t * 4) + 0.2 * np.sin(2 * np.pi * f0 * 3.01 * t) * np.exp(-t * 7)) * np.exp(-t * 3.6)
    return norm(x.astype(np.float32), 0.82)


def sfx_sparkle_chime(dur: float = 0.85) -> np.ndarray:
    n = int(SR * dur)
    out = np.zeros(n, np.float32)
    notes = (1046.5, 1318.5, 1568.0, 2093.0)
    for k, f in enumerate(notes):
        i = int(k * 0.08 * SR)
        m = n - i
        t = np.arange(m) / SR
        out[i:] += (np.sin(2 * np.pi * f * t) * np.exp(-t * 6.5) * 0.45).astype(np.float32)
    return norm(out, 0.80)


def sfx_error_buzz(dur: float = 0.42) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = (signal.sawtooth(2 * np.pi * 165 * t) * 0.5 + signal.sawtooth(2 * np.pi * 173 * t) * 0.4) * np.minimum(1.0, t / 0.01) * np.minimum(1.0, (dur - t) / 0.05)
    return norm(lp(x.astype(np.float32), 1800), 0.72)


def sfx_brake_screech(dur: float = 1.2, seed: int = 165) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 1950 - 380 * (t / dur) + 45 * np.sin(2 * np.pi * 18 * t)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + np.sin(2 * np.pi * np.cumsum(f * 1.48) / SR) * 0.3
    grit = bp(nz(n, seed), 1800, 6200) * 0.35
    env = np.minimum(1.0, t / 0.05) * np.minimum(1.0, (dur - t) / 0.14)
    return norm(((tone + grit) * env).astype(np.float32), 0.82)


def sfx_bird_chirp(dur: float = 0.9, seed: int = 171) -> np.ndarray:
    n = int(SR * dur)
    out = np.zeros(n, np.float32)
    rng = np.random.default_rng(seed)
    for k, off in enumerate((0.04, 0.26, 0.52)):
        i = int(off * SR)
        m = min(int(0.14 * SR), n - i)
        t = np.arange(m) / SR
        f0 = 2600 + k * 350 + rng.uniform(-120, 120)
        f = f0 + 950 * np.sin(np.pi * t / (m / SR))
        env = np.sin(np.pi * t / (m / SR)) ** 1.3
        out[i:i + m] += (np.sin(2 * np.pi * np.cumsum(f) / SR) * env).astype(np.float32)
    return norm(out, 0.72)


def sfx_buzz_insect(dur: float = 3.5, seed: int = 175) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 190 + 25 * np.sin(2 * np.pi * 2.2 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (signal.sawtooth(ph) * 0.4 + bp(nz(n, seed), 500, 2200) * 0.25) * (0.65 + 0.35 * np.sin(2 * np.pi * 1.3 * t))
    return norm(make_loopable(lp(x.astype(np.float32), 2600)), 0.52)


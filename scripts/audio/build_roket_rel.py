"""Audio master 60 fps untuk "ROKET REL 1.017 KM/JAM" (Kolonel John Stapp, Holloman AFB 1954).
Dual-mode:
  - Jika `src/videos/roket-rel/data/voice.json` belum ada: buat timing sementara 60 fps
    (~0,275 dtk/kata) + preview SFX 3-lapis spatial stereo + musik -14 LUFS.
  - Jika `voice.json` sudah ada (dari Colab VoxCPM2 GPU): poles vokal `vo_polish()`,
    align kata Whisper -> `timing.json`, mix 3-lapis stereo & ducking -> `-14 LUFS`.
Jeda bedah: 0,45 dtk sebelum analogi telur (`s07_analogi`) & 0,42 dtk sebelum callback sabuk (`s10_sabuk[1]`).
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
from sfx_kit import kit

SR = E.SR
FPS = 60
MAX_TARGET_SEC = 57.5
NASKAH = ROOT / "scripts" / "naskah" / "roket_rel.json"
VOICE_JSON = ROOT / "src" / "videos" / "roket-rel" / "data" / "voice.json"
OUT = ROOT / "public" / "audio" / "roket_rel_master.mp3"
TIMING_JSON = ROOT / "src" / "videos" / "roket-rel" / "data" / "timing.json"
FOLEY = ROOT / "public" / "sfx" / "foley"

SCENE_PAD = {
    "s01_hook":      (0.02, 0.02, 0.04),
    "s02_tantangan": (0.02, 0.02, 0.04),
    "s03_boneka":    (0.02, 0.02, 0.04),
    "s04_uji1":      (0.02, 0.02, 0.04),
    "s05_uji2":      (0.02, 0.02, 0.04),
    "s06_uji3":      (0.02, 0.02, 0.04),
    "s07_analogi":   (0.42, 0.02, 0.04),   # jeda bedah 0,42 dtk sebelum set studio terang
    "s08_fisika":    (0.02, 0.02, 0.04),
    "s09_selamat":   (0.02, 0.02, 0.04),
    "s10_sabuk":     (0.04, 0.40, 0.50),   # jeda bedah 0,40 dtk sebelum callback 3 sabuk pengaman
}


def lines_from_naskah():
    data = json.loads(NASKAH.read_text())
    scenes = []
    for sc in data:
        lines = []
        for ln in sc["lines"]:
            words = ln[1].split()
            dur = max(0.95, 0.275 * len(words))
            lines.append({
                "voice": ln[2] if len(ln) > 2 else "dodi",
                "text": ln[1],
                "dur": dur,
                "wordsSec": None,
                "y": None,
            })
        scenes.append({"scene": sc["scene"], "lines": lines})
    return scenes


def compress_internal_pauses(
    y: np.ndarray,
    wsec,
    sr: int,
    max_gap: float = 0.11,
    min_gap: float = 0.15,
    rms_thresh: float = 0.045,
):
    if not wsec or len(wsec) < 2:
        return y, wsec
    wsec = [[w, float(a), float(b)] for w, a, b in wsec]
    xf = int(0.015 * sr)
    for k in range(len(wsec) - 1, 0, -1):
        prev_end = wsec[k - 1][2]
        next_start = wsec[k][1]
        gap = next_start - prev_end
        if gap < min_gap:
            continue
        mid = y[int(round((prev_end + 0.035) * sr)): int(round((next_start - 0.035) * sr))]
        if len(mid) == 0 or float(np.sqrt(np.mean(mid ** 2))) >= rms_thresh:
            continue
        keep_half = max_gap * 0.5
        cut_start = int(round((prev_end + keep_half) * sr))
        cut_end = int(round((next_start - keep_half) * sr))
        if cut_end - cut_start <= xf * 2 or cut_start <= xf or cut_end >= len(y) - xf:
            continue
        fade_out = np.linspace(1.0, 0.0, xf, dtype=np.float32)
        fade_in = np.linspace(0.0, 1.0, xf, dtype=np.float32)
        y = np.concatenate([
            y[:cut_start],
            y[cut_start:cut_start + xf] * fade_out + y[cut_end - xf:cut_end] * fade_in,
            y[cut_end:],
        ])
        removed = (cut_end - cut_start) - xf
        dt = removed / sr
        for j in range(k, len(wsec)):
            wsec[j][1] = max(0.0, wsec[j][1] - dt)
            wsec[j][2] = max(0.0, wsec[j][2] - dt)
    return y, wsec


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
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "roket_rel_voice.wav")
                y = voice_full[int(round(ln["from"] / V["fps"] * SR)): int(round(ln["to"] / V["fps"] * SR))]
            if ln.get("score", 1.0) < 0.95:
                print(f"PERINGATAN skor Whisper {ln['score']:.2f} < 0.95: {ln['text']}")
            y_pol = E.vo_polish(y, SR, amount=1.0)
            nz = np.where(np.abs(y_pol) > 0.012)[0]
            wsec = ln.get("wordsSec")
            if len(nz) > 0:
                i0 = max(0, int(nz[0]) - int(0.020 * SR))
                i1 = min(len(y_pol), int(nz[-1]) + int(0.035 * SR))
                if i1 > i0:
                    y_pol = y_pol[i0:i1]
                    fade = min(int(0.010 * SR), len(y_pol) // 4)
                    if fade > 0:
                        y_pol = y_pol.copy()
                        y_pol[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
                        y_pol[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
                    t_trim = i0 / SR
                    if wsec:
                        wsec = [[w, max(0.0, a - t_trim), max(0.0, b - t_trim)] for w, a, b in wsec]
            if wsec:
                cap_end = int(round((wsec[-1][2] + 0.075) * SR))
                if 0 < cap_end < len(y_pol):
                    y_pol = y_pol[:cap_end].copy()
                    f_out = min(int(0.012 * SR), len(y_pol) // 4)
                    if f_out > 0:
                        y_pol[-f_out:] *= np.linspace(1, 0, f_out, dtype=np.float32)
            y_pol, wsec = compress_internal_pauses(y_pol, wsec, SR)
            lines.append({
                "voice": ln.get("voice", "dodi"),
                "text": ln["text"],
                "dur": len(y_pol) / SR,
                "wordsSec": wsec,
                "y": y_pol,
            })
        scenes.append({"scene": sc["scene"], "lines": lines})
    return scenes


def safe_foley(fname: str, fallback_fn) -> np.ndarray:
    p = FOLEY / fname
    if p.exists():
        return E.load_wav(p)
    return fallback_fn()


def main():
    provisional = not VOICE_JSON.exists()
    scenes_in = lines_from_naskah() if provisional else lines_from_voice()

    cur = 0.0
    scenes_meta, placed = {}, []
    for sc in scenes_in:
        pre, mid, post = SCENE_PAD.get(sc["scene"], (0.04, 0.04, 0.06))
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
                "scene": sc["scene"],
                "idx": li,
                "voice": ln["voice"],
                "text": ln["text"],
                "t0": t0,
                "dur": dur,
                "y": ln["y"],
                "from": int(round(t0 * FPS)),
                "to": int(round((t0 + dur) * FPS)),
                "words": [{"w": w, "from": int(round((t0 + a) * FPS)), "to": int(round((t0 + b) * FPS))} for w, a, b in ws],
            })
            cur += dur + (mid if li < len(sc["lines"]) - 1 else 0.0)
        cur += post
        scenes_meta[sc["scene"]] = {
            "from": int(round(sc_start * FPS)),
            "to": int(round(cur * FPS)),
            "t0": round(sc_start, 3),
            "t1": round(cur, 3),
        }

    total_frames = int(round((cur + 0.12) * FPS))
    TOTAL = total_frames / FPS
    speed = min(1.36, TOTAL / 56.5) if TOTAL > MAX_TARGET_SEC else 1.0

    N = int(SR * TOTAL)
    vo = np.zeros((N + SR, 2), np.float32)
    if not provisional:
        for pl in placed:
            if pl["y"] is not None:
                E.put(vo, pl["y"], pl["t0"], 1.0, 0.0)

    sfx = np.zeros((N + SR, 2), np.float32)
    S = lambda k: (scenes_meta[k]["t0"], scenes_meta[k]["t1"])
    line_t0 = lambda sc, idx: next(p["t0"] for p in placed if p["scene"] == sc and p["idx"] == idx)

    # --- Lapis 3-dimensi SFX (Sub-bass + Foley langkah/tuas/bentur + Air/Stereo) ---
    # s01_hook (0.0s): Sub-bass punch + gesper mengunci + tuas + 9 roket menyala + hempasan air
    a1, b1 = S("s01_hook")
    E.put(sfx, kit("hentak_bass"), 0.0, 0.96, 0.0)
    E.put(sfx, safe_foley("ui_switch.wav", lambda: kit("klik_kayu")), 0.35, 0.65, -0.2)
    E.put(sfx, safe_foley("impact_metal_heavy.wav", lambda: kit("ledakan")), 1.15, 0.85, 0.0)
    E.put_sweep(sfx, kit("mesin_ngebut"), 1.30, 0.78, -0.7, 0.7)
    E.put(sfx, kit("ombak", dur=1.6), b1 - 1.65, 0.72, 0.2)
    E.bed_stereo(sfx, kit("angin", dur=5.0, seed=11), kit("angin", dur=5.0, seed=12), a1, b1, 0.24, 0.45)

    # s02_tantangan: SteamWipe masuk + langkah Rival + boneka uji tabrak hancur berkeping
    a2, b2 = S("s02_tantangan")
    E.put_sweep(sfx, kit("uap_semprot"), a2, 0.76, -0.7, 0.7)
    for k in range(3):
        fn = "footstep_concrete_01.wav" if k % 2 == 0 else "footstep_concrete_02.wav"
        E.put(sfx, safe_foley(fn, lambda: kit("klik_kayu")), a2 + k * 0.36, 0.42, -0.45 + k * 0.15)
    E.put(sfx, safe_foley("page_flip.wav", lambda: kit("kertas_robek")), a2 + 1.0, 0.55, 0.3)
    d2_t = line_t0("s02_tantangan", 1) + 0.35
    E.put(sfx, safe_foley("impact_metal_heavy.wav", lambda: kit("logam_bentur")), d2_t, 0.88, -0.1)
    E.put(sfx, kit("kaca_pecah"), d2_t + 0.06, 0.55, 0.2)
    E.bed_stereo(sfx, kit("angin", dur=6.0, seed=21), kit("angin", dur=6.0, seed=22), a2, S("s03_boneka")[1], 0.20, 0.4)

    # s03_boneka: Stapp merentangkan sabuk 9-tali + bunyi klik pengunci beruntun + X-Ray ping
    a3, b3 = S("s03_boneka")
    E.put(sfx, safe_foley("cloth_rustle.wav", lambda: kit("desir_cepat")), a3 + 0.25, 0.48, -0.2)
    for k in range(3):
        E.put(sfx, safe_foley("ui_click.wav", lambda: kit("klik_kayu")), a3 + 1.1 + k * 0.22, 0.62, -0.2 + k * 0.2)
    E.put(sfx, kit("lonceng_ting"), line_t0("s03_boneka", 1) + 0.3, 0.52, 0.0)

    # s04_uji1 (12 G): HUD beep + gerbang palang turun + ledakan 3 roket + kereta melintas Doppler + percik api
    a4, b4 = S("s04_uji1")
    E.put(sfx, kit("hud_hitung"), a4 + 0.08, 0.65, 0.0)
    E.put(sfx, safe_foley("impact_metal_light.wav", lambda: kit("klik_kayu")), a4 + 0.45, 0.58, -0.3)
    E.put(sfx, kit("ledakan"), a4 + 1.05, 0.78, -0.3)
    E.put_sweep(sfx, kit("mesin_ngebut"), a4 + 1.15, 0.84, -0.8, 0.8)
    E.put(sfx, kit("api_percik"), line_t0("s04_uji1", 1) + 0.2, 0.52, 0.2)

    # s05_uji2 (25 G, badai debu): angin kencang stereo + HUD naik + 6 roket + helm retak!
    a5, b5 = S("s05_uji2")
    E.put_sweep(sfx, kit("uap_semprot"), a5, 0.72, 0.7, -0.7)
    E.put(sfx, kit("hud_hitung"), a5 + 0.10, 0.68, 0.0)
    E.bed_stereo(sfx, kit("angin_kencang", dur=5.0, seed=31), kit("angin_kencang", dur=5.0, seed=32), a5, b5, 0.36, 0.55)
    E.put_sweep(sfx, kit("mesin_ngebut"), a5 + 0.55, 0.86, -0.8, 0.8)
    E.put(sfx, kit("kaca_pecah"), line_t0("s05_uji2", 0) + 1.85, 0.85, 0.0)
    E.put(sfx, kit("hentak_bass"), line_t0("s05_uji2", 0) + 1.90, 0.82, 0.0)

    # s06_uji3 (46,2 G KLIMAKS): HUD merah + 9 roket full burn + rem palung air menggelegar!
    a6, b6 = S("s06_uji3")
    E.put(sfx, kit("hud_hitung"), a6 + 0.08, 0.75, 0.0)
    E.put(sfx, safe_foley("ui_switch.wav", lambda: kit("klik_kayu")), a6 + 0.28, 0.72, -0.25)
    E.put(sfx, kit("ledakan"), a6 + 0.55, 0.96, 0.0)
    E.put_sweep(sfx, kit("mesin_ngebut"), a6 + 0.70, 0.96, -0.9, 0.9)
    t_brake = line_t0("s06_uji3", 1) + 0.25
    E.put(sfx, kit("hentak_bass"), t_brake, 1.0, 0.0)
    E.put(sfx, kit("ombak", dur=2.2), t_brake, 0.92, 0.0)
    E.put(sfx, kit("rem_decit"), t_brake + 0.08, 0.78, 0.0)

    # s07_analogi: Jeda bedah 0,45s -> pop set studio terang -> telur pecah vs pantul utuh
    a7, b7 = S("s07_analogi")
    E.put(sfx, kit("pop"), a7 + 0.45, 0.65, 0.0)
    t_egg = line_t0("s07_analogi", 1) + 0.45
    E.put(sfx, kit("kaca_pecah"), t_egg, 0.68, -0.45)
    E.put(sfx, kit("pantul_komik"), t_egg + 0.95, 0.78, 0.45)
    E.put(sfx, kit("lonceng_ting"), t_egg + 1.15, 0.60, 0.45)

    # s08_fisika: Sub-bass masuk macro bilah air + aliran cepat + klik penyebar sabuk
    a8, b8 = S("s08_fisika")
    E.put(sfx, kit("hentak_bass"), a8 + 0.05, 0.78, 0.0)
    E.put_sweep(sfx, kit("ombak", dur=2.0), a8 + 0.25, 0.68, -0.6, 0.6)
    E.put_sweep(sfx, kit("desir_cepat"), line_t0("s08_fisika", 1) + 0.2, 0.55, -0.3, 0.3)

    # s09_selamat: SteamWipe -> klik lepas sabuk -> lompat turun -> kilau heroik + kamera jepret
    a9, b9 = S("s09_selamat")
    E.put_sweep(sfx, kit("uap_semprot"), a9, 0.80, -0.75, 0.75)
    E.put(sfx, safe_foley("ui_switch.wav", lambda: kit("klik_kayu")), a9 + 0.42, 0.66, -0.1)
    E.put(sfx, safe_foley("impact_soft.wav", lambda: kit("debam")), a9 + 1.15, 0.68, 0.0)
    E.put_sweep(sfx, kit("kilau_berhasil"), line_t0("s09_selamat", 1) + 0.15, 0.88, -0.6, 0.6)
    E.put(sfx, kit("kamera_jepret"), line_t0("s09_selamat", 1) + 0.65, 0.65, -0.3)

    # s10_sabuk: Mobil 1954 + klakson + jeda bedah 0,42s -> tiga klik sabuk cepat!
    a10, b10 = S("s10_sabuk")
    E.put_sweep(sfx, kit("uap_semprot"), a10, 0.72, 0.75, -0.75)
    E.put(sfx, kit("klakson"), a10 + 0.35, 0.68, 0.25)
    t_cb = line_t0("s10_sabuk", 1)
    for k in range(3):
        E.put(sfx, safe_foley("ui_click.wav", lambda: kit("klik_kayu")), t_cb + 0.35 + k * 0.20, 0.78, 0.2)
    E.put(sfx, kit("pantul_komik"), t_cb + 1.05, 0.70, 0.0)

    # Musik latar dinamis 5 babak dengan mute bersih saat 2 jeda bedah
    t_cb = line_t0("s10_sabuk", 1)
    ip_t = [0.0, a3, a5, a6, a7, a8, a9, a10, TOTAL]
    ip_v = [0.68, 0.55, 0.80, 0.94, 0.36, 0.76, 0.82, 0.78, 0.42]
    mutes = [(a7 - 0.12, a7 + 0.42), (t_cb - 0.42, t_cb + 0.02)]
    mus = E.music_bed(TOTAL, ip_t, ip_v, mutes)

    vo = vo[:N]
    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.06 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")

    mus_gain = 0.28 if provisional else 0.32
    sfx_gain = 0.86 if provisional else 1.0
    master = (
        mus[:N] * mus_gain * (1.0 / (1.0 + 8.0 * env))[:, None]
        + sfx[:N] * sfx_gain * (1.0 / (1.0 + 1.25 * env))[:, None]
        + vo * 1.20
    )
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

    sc_f = lambda fr: int(round(fr / speed))
    sc_t = lambda s: round(s / speed, 3)
    final_total = sc_f(total_frames)
    if final_total / FPS > 59.5:
        raise RuntimeError(f"Durasi final {final_total / FPS:.2f}s melebihi batas Shorts 60s!")
    TIMING_JSON.parent.mkdir(parents=True, exist_ok=True)
    TIMING_JSON.write_text(json.dumps({
        "fps": FPS,
        "total": final_total,
        "provisional": provisional,
        "scenes": {
            k: {"from": sc_f(v["from"]), "to": sc_f(v["to"]), "t0": sc_t(v["t0"]), "t1": sc_t(v["t1"])}
            for k, v in scenes_meta.items()
        },
        "lines": [
            {
                "scene": p["scene"],
                "idx": p["idx"],
                "voice": p["voice"],
                "text": p["text"],
                "from": sc_f(p["from"]),
                "to": sc_f(p["to"]),
                "words": [{"w": w["w"], "from": sc_f(w["from"]), "to": sc_f(w["to"])} for w in p["words"]],
            }
            for p in placed
        ],
    }, ensure_ascii=False, indent=1))

    tag = "TIMING SEMENTARA + PREVIEW SFX (-14 LUFS)" if provisional else "MASTER VO_POLISH + SFX (-14 LUFS)"
    print(f"{tag}: {final_total / FPS:.2f}s / {final_total}f (raw={TOTAL:.2f}s speed={speed:.3f}x) -> {OUT.relative_to(ROOT)} & {TIMING_JSON.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

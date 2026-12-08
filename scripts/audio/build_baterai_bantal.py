"""Audio master 60 fps untuk "BOM DI BAWAH BANTAL" (Rahasia Baterai Hape Kembung & Api 900°C).
Dual-mode:
  - Jika `src/videos/baterai-bantal/data/voice.json` belum ada: buat timing sementara 60 fps
    (~0,36 dtk/kata) + preview SFX 3-lapis spatial stereo + musik -14 LUFS.
  - Jika `voice.json` sudah ada (dari Colab VoxCPM2 GPU): poles vokal `vo_polish()`,
    align kata Whisper -> `timing.json`, mix 3-lapis stereo & ducking -> `-14 LUFS`.
Jeda bedah: 0,45 dtk sebelum analogi keripik (`s07_analogi`) & 0,40 dtk sebelum callback jempol (`s09_callback`).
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
MAX_TARGET_SEC = 58.0
NASKAH = ROOT / "scripts" / "naskah" / "baterai_bantal.json"
VOICE_JSON = ROOT / "src" / "videos" / "baterai-bantal" / "data" / "voice.json"
OUT = ROOT / "public" / "audio" / "baterai_bantal_master.mp3"
TIMING_JSON = ROOT / "src" / "videos" / "baterai-bantal" / "data" / "timing.json"
FOLEY = ROOT / "public" / "sfx" / "foley"

SCENE_PAD = {
    "s01_hook":     (0.02, 0.04, 0.06),
    "s02_xray":     (0.02, 0.04, 0.06),
    "s03_mabar":    (0.02, 0.04, 0.06),
    "s04_tahap1":   (0.02, 0.04, 0.06),
    "s05_tahap2":   (0.02, 0.04, 0.06),
    "s06_tahap3":   (0.02, 0.06, 0.08),
    "s07_analogi":  (0.45, 0.05, 0.06),   # jeda bedah 0,45 dtk sebelum studio analogi keripik
    "s08_bms":      (0.03, 0.04, 0.05),
    "s09_callback": (0.40, 0.02, 0.45),   # jeda bedah 0,40 dtk sebelum punchline powerbank kembung
}


def lines_from_naskah():
    data = json.loads(NASKAH.read_text())
    scenes = []
    for sc in data:
        lines = []
        for ln in sc["lines"]:
            words = ln[1].split()
            dur = max(1.40, 0.36 * len(words))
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
                    voice_full = E.load_wav(ROOT / "public" / "audio" / "baterai_bantal_voice.wav")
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
    speed = min(1.36, TOTAL / 57.0) if TOTAL > MAX_TARGET_SEC else 1.0

    N = int(SR * TOTAL)
    vo = np.zeros((N + SR, 2), np.float32)
    if not provisional:
        for pl in placed:
            if pl["y"] is not None:
                E.put(vo, pl["y"], pl["t0"], 1.0, 0.0)

    sfx = np.zeros((N + SR, 2), np.float32)
    S = lambda k: (scenes_meta[k]["t0"], scenes_meta[k]["t1"])
    line_t0 = lambda sc, idx: next(p["t0"] for p in placed if p["scene"] == sc and p["idx"] == idx)

    # --- Lapis 3-dimensi SFX ---
    # s01_hook (0.0s): Sub-bass punch + bantal bergetar + desis uap/asap + ledakan sembur api & percikan
    a1, b1 = S("s01_hook")
    E.put(sfx, kit("hentak_bass"), 0.0, 0.96, 0.0)
    E.put(sfx, kit("listrik_dengung", dur=2.6), 0.15, 0.35, -0.2)
    E.put(sfx, kit("desis_panas"), line_t0("s01_hook", 1) - 0.15, 0.65, 0.1)
    E.put(sfx, kit("ledakan"), line_t0("s01_hook", 1) + 0.45, 0.78, 0.0)
    E.put(sfx, kit("api_percik"), line_t0("s01_hook", 1) + 0.55, 0.72, -0.25)
    E.bed_stereo(sfx, kit("ruang", dur=4.5, seed=11), kit("ruang", dur=4.5, seed=12), a1, b1, 0.18, 0.35)

    # s02_xray: SteamWipe masuk ke sel baterai + dengung listrik mikro + bip digital separator 20 um
    a2, b2 = S("s02_xray")
    E.put_sweep(sfx, kit("uap_semprot"), a2, 0.78, -0.75, 0.75)
    E.bed_stereo(sfx, kit("listrik_dengung", dur=5.0, seed=21), kit("listrik_dengung", dur=5.0, seed=22), a2, b2, 0.24, 0.42)
    E.put(sfx, kit("lonceng_ting"), line_t0("s02_xray", 1) + 0.25, 0.56, 0.15)

    # s03_mabar: Ketukan jari main game cepat + percik charger KW bergetar + sengatan listrik
    a3, b3 = S("s03_mabar")
    E.put_sweep(sfx, kit("desir_cepat"), a3, 0.65, 0.6, -0.6)
    for k in range(5):
        E.put(sfx, safe_foley("ui_click.wav", lambda: kit("klik_kayu")), a3 + 0.28 + k * 0.24, 0.52, -0.35 + (k % 2) * 0.25)
    E.put(sfx, kit("listrik_sengat"), a3 + 1.05, 0.74, 0.45)
    E.put(sfx, kit("api_percik"), a3 + 1.15, 0.48, 0.45)

    # s04_tahap1 (55 C): HUD beep + bantal jatuh menindih hape + cairan mendidih & desis panas
    a4, b4 = S("s04_tahap1")
    E.put(sfx, kit("hud_hitung"), a4 + 0.08, 0.68, 0.0)
    E.put(sfx, safe_foley("impact_soft.wav", lambda: kit("debam")), a4 + 0.45, 0.85, 0.0)
    E.put(sfx, kit("gemerisik"), a4 + 0.55, 0.45, -0.2)
    E.put(sfx, kit("desis_panas"), line_t0("s04_tahap1", 1) + 0.15, 0.78, 0.0)
    E.put(sfx, kit("bip"), line_t0("s04_tahap1", 1) + 0.85, 0.58, 0.25)

    # s05_tahap2 (85 C kembung): HUD + logam mengerang memuai + kaca layar retak KREK! + pantul kaget
    a5, b5 = S("s05_tahap2")
    E.put(sfx, kit("hud_hitung"), a5 + 0.08, 0.68, 0.0)
    E.put(sfx, kit("logam_mengerang"), a5 + 0.35, 0.72, 0.0)
    E.put(sfx, safe_foley("impact_glass.wav", lambda: kit("kaca_pecah")), a5 + 1.25, 0.88, 0.0)
    E.put(sfx, kit("uap_semprot"), line_t0("s05_tahap2", 1) + 0.15, 0.62, -0.25)
    E.put(sfx, kit("pantul_komik"), line_t0("s05_tahap2", 1) + 1.45, 0.72, 0.3)

    # s06_tahap3 (900 C LEDAKAN THERMAL RUNAWAY): HUD merah + jarum menusuk + petir korslet + LEDAKAN + sembur api + APAR!
    a6, b6 = S("s06_tahap3")
    E.put(sfx, kit("hud_hitung"), a6 + 0.06, 0.74, 0.0)
    E.put(sfx, kit("kabel_tegang"), a6 + 0.50, 0.62, -0.2)
    t_exp = line_t0("s06_tahap3", 1) + 0.05
    E.put(sfx, kit("listrik_sengat"), t_exp - 0.18, 0.90, -0.25)
    E.put(sfx, kit("hentak_bass"), t_exp, 1.0, 0.0)
    E.put(sfx, kit("ledakan"), t_exp, 1.0, 0.0)
    E.put(sfx, kit("petir_retak"), t_exp + 0.05, 0.78, 0.2)
    E.put(sfx, kit("api_unggun", dur=3.0), t_exp + 0.15, 0.78, 0.0)
    E.put_sweep(sfx, kit("uap_semprot"), b6 - 0.95, 0.86, 0.65, -0.35)

    # s07_analogi (jeda bedah 0.45s -> POP bungkus keripik + remah kaca/kertas + api beroksigen tetap menyala)
    a7, b7 = S("s07_analogi")
    E.put_sweep(sfx, kit("uap_semprot"), a7 + 0.44, 0.72, -0.7, 0.7)
    E.put(sfx, kit("desis_panas"), a7 + 0.65, 0.56, 0.0)
    t_pop = a7 + 1.95
    E.put(sfx, kit("pop"), t_pop, 0.96, 0.0)
    E.put(sfx, kit("kertas_robek"), t_pop + 0.05, 0.85, 0.1)
    t_o2 = line_t0("s07_analogi", 1)
    E.put(sfx, safe_foley("impact_metal_light.wav", lambda: kit("logam_bentur")), t_o2 + 0.25, 0.58, 0.0)
    E.put(sfx, kit("api_unggun", dur=2.5), t_o2 + 0.35, 0.76, 0.0)

    # s08_bms: Payoff cerah -> klik saklar BMS mengunci + pori tertutup + kilau berhasil + letak meja aman
    a8, b8 = S("s08_bms")
    E.put_sweep(sfx, kit("desir_cepat"), a8, 0.64, 0.7, -0.7)
    E.put(sfx, safe_foley("ui_switch.wav", lambda: kit("klik_kayu")), a8 + 1.15, 0.88, 0.0)
    E.put(sfx, kit("listrik_sengat"), a8 + 1.20, 0.48, 0.3)
    E.put(sfx, safe_foley("door_close.wav", lambda: kit("logam_bentur")), line_t0("s08_bms", 1) + 0.85, 0.62, 0.0)
    E.put_sweep(sfx, kit("kilau_berhasil"), line_t0("s08_bms", 2) + 0.10, 0.84, -0.6, 0.6)
    E.put(sfx, kit("kicau_burung"), line_t0("s08_bms", 2) + 0.55, 0.42, 0.4)

    # s09_callback (jeda bedah 0.40s -> powerbank gendut berdenyut + Riko pencet -> semburan APAR Bima!)
    a9, b9 = S("s09_callback")
    E.put(sfx, kit("pantul_komik"), a9 + 0.45, 0.78, -0.3)
    E.put(sfx, kit("cit_tikus"), a9 + 0.75, 0.52, -0.2)
    E.put(sfx, kit("alarm_salah"), a9 + 1.25, 0.58, 0.2)
    E.put_sweep(sfx, kit("uap_semprot"), b9 - 0.85, 0.84, 0.75, -0.75)

    # Musik latar dinamis dengan mute bersih saat 2 jeda bedah
    t_cb = line_t0("s09_callback", 0)
    ip_t = [0.0, a2, a4, a6, a7 + 0.45, a8, t_cb, TOTAL]
    ip_v = [0.70, 0.58, 0.76, 0.96, 0.44, 0.78, 0.66, 0.38]
    mutes = [(a7 - 0.08, a7 + 0.43), (t_cb - 0.38, t_cb + 0.02)]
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

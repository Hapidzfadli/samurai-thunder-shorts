"""Mix audio + jadwal adegan "3.000 Tarantula di Kaus Kaki" (Dodi = narator/Pak Luis, Ara = Rosa).
Mode --estimasi: buat src/tarantula_timing.json dari panjang teks (tanpa suara) agar adegan bisa dirakit lebih dulu.

Pola: build_audio_bandung.py (SCENE_CFG + EVENTS + caption 1-2 kata), musik mars komedi dari
build_audio_emu.music_bed, SFX dari emu/kelompok/awan/sby/mie/horor + SFX baru (ketapel, api unggun, desis, burung hantu, derap).

Masukan : src/tarantula_voice.json + out/voice/eureka/*.wav (scripts/voice_vox.py)
Keluaran: public/audio/tarantula_master.mp3 dan src/tarantula_timing.json
"""
import importlib.util
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent


def _load_mod(name: str, rel: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / rel)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


E = _load_mod("emu_audio", "scripts/build_audio_emu.py")
K = _load_mod("kel_audio", "scripts/build_audio_kelompok.py")
SBY = _load_mod("sby_audio", "scripts/build_audio_sby.py")
AWAN = _load_mod("awan_audio", "scripts/build_audio_awan.py")
MIE = _load_mod("mie_audio", "scripts/build_audio_mie.py")
HOR = _load_mod("horor_audio", "scripts/build_audio_horor.py")

SR, FPS = E.SR, E.FPS
put, norm, nz, bp, lp = E.put, E.norm, E.nz, E.bp, E.lp

VOICE_JSON = ROOT / "src" / "tarantula_voice.json"
TIMING_JSON = ROOT / "src" / "tarantula_timing.json"
OUT_MP3 = ROOT / "public" / "audio" / "tarantula_master.mp3"

# retensi: hook mulai di detik 0 (pre=0), jeda rapat, akhir tanpa ekor panjang
SCENE_CFG = {
    "hook": dict(pre=0.00, post=0.30, gaps=[0.0]),
    "antrean": dict(pre=0.15, post=0.25, gaps=[0.0, 0.25, 0.25]),
    "xray": dict(pre=0.20, post=0.30, gaps=[0.0, 0.20, 0.25]),
    "inspeksi": dict(pre=0.45, post=0.30, gaps=[0.0, 0.30, 0.25, 0.10]),
    "ledakan": dict(pre=0.10, post=0.45, gaps=[0.0, 0.25, 0.25]),
    "tangkap": dict(pre=0.15, post=0.30, gaps=[0.0, 0.25, 0.25]),
    "twist": dict(pre=0.20, post=0.60, gaps=[0.0, 0.35]),
}

# (adegan, indeks baris, kata, offset frame)
EVENTS = {
    "hook.kaus": ("hook", 0, "kaus", -2),
    "hook.koper": ("hook", 0, "koper", -2),
    "hook.bergerak": ("hook", 0, "bergerak", -3),
    "ant.tiga": ("antrean", 0, "tiga", -2),
    "ant.santai": ("antrean", 0, "santai", -2),
    "ant.terlalu": ("antrean", 0, "terlalu", -2),
    "xr.layar": ("xray", 0, "layar", -2),
    "xr.ratusan": ("xray", 0, "ratusan", -2),
    "xr.aneh": ("xray", 0, "aneh", -2),
    "ant.koper": ("antrean", 1, "koper", -2),
    "ant.kaus": ("antrean", 1, "kaus", -2),
    "xr.pak": ("xray", 1, "pak", -2),
    "xr.jalan": ("xray", 2, "jalan", -2),
    "ins.penumpang": ("inspeksi", 1, "penumpang", -2),
    "led.pak": ("ledakan", 2, "pak", -2),
    "led.kebun": ("ledakan", 1, "kebun", -2),
    "ant.dingin": ("antrean", 2, "dingin", -2),
    "ins.pegang": ("inspeksi", 2, "pegang", -2),
    "ins.saya": ("inspeksi", 3, "kenapa", -2),
    "tk.bukan": ("tangkap", 2, "bukan", -2),
    "tk.sendiri": ("tangkap", 2, "sendiri", -2),
    "tw.hitung": ("twist", 0, "menghitung", -2),
    "tw.satu": ("twist", 0, "satu", -2),
    "led.celana": ("ledakan", 2, "celana", -2),
    "xr.dibuka": ("xray", 1, "dibuka", -2),
    "ins.kenapa": ("inspeksi", 0, "kenapa", -2),
    "ins.berbulu": ("inspeksi", 0, "berbulu", -3),
    "led.isinya": ("ledakan", 0, "isinya", -2),
    "led.ribu": ("ledakan", 0, "ribu", -2),
    "led.tarantula": ("ledakan", 0, "tarantula", -2),
    "tk.kalian": ("tangkap", 0, "kalian", -2),
    "tk.ikut": ("tangkap", 0, "ikut", -2),
    "tk.diduga": ("tangkap", 1, "diduga", -2),
    "tk.satwa": ("tangkap", 1, "satwa", -2),
    "tw.dan": ("twist", 1, "dan", -2),
    "tw.belum": ("twist", 1, "belum", -2),
    "tw.ilmuwan": ("twist", 1, "ilmuwan", -2),
}

HIGHLIGHTS = {"kaus", "bergerak", "tiga", "santai", "terlalu", "ratusan", "aneh", "dibuka", "berbulu", "ribu", "tarantula", "hidup", "ikut", "diduga", "satwa", "dilindungi", "belum", "ilmuwan", "berat", "jalan", "penumpang", "gelap", "celana", "dingin", "kebun", "binatang", "saya", "bukan", "satu"}


# ------------------------------------------------------------------ SFX khusus cerita ini
def sfx_scuttle(dur, dens=60, seed=1):
    """kaki laba-laba berderap: ribuan ketukan kecil kering."""
    n = int(SR * dur)
    r = np.random.default_rng(seed)
    x = np.zeros(n, np.float32)
    k = np.arange(160) / SR
    for _ in range(int(dur * dens)):
        i = r.integers(0, max(1, n - 160))
        x[i:i + 160] += r.uniform(0.3, 1.0) * np.sin(2 * np.pi * r.uniform(2500, 6000) * k) * np.exp(-k * 900)
    x += 0.15 * bp(nz(n, seed), 3000, 9000)
    t = np.arange(n) / SR
    x *= np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2 + 1e-3)
    return norm(x.astype(np.float32), 0.6)


def sfx_conveyor(dur, seed=2):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = 0.5 * np.sin(2 * np.pi * 55 * t) + 0.3 * np.sin(2 * np.pi * 110 * t) + 0.4 * lp(nz(n, seed), 300)
    x *= 1 + 0.3 * np.sin(2 * np.pi * 3.2 * t)
    return norm(x.astype(np.float32), 0.4)


def sfx_zip(seed=3):
    n = int(SR * 0.45)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 1500, 7000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (60 + 120 * t) * t)))
    return norm((x * np.exp(-((t - 0.22) ** 2) / 0.02)).astype(np.float32), 0.5)


def sfx_alarm(dur=1.2):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = np.where((t * 4) % 1 < 0.5, 880, 660)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5
    return norm(lp(x.astype(np.float32), 3000), 0.45)


# ------------------------------------------------------------------ caption
def build_captions(words_global: list[dict]) -> list[dict]:
    cues = []
    i = 0
    while i < len(words_global):
        w1 = words_global[i]
        if (
            i + 1 < len(words_global)
            and words_global[i + 1]["from"] - w1["to"] <= 6
            and len(w1["w"]) + len(words_global[i + 1]["w"]) <= 11
            and not w1["w"].endswith((".", "!", "?", ","))
            and words_global[i + 1]["voice"] == w1["voice"]
        ):
            w2 = words_global[i + 1]
            txt = f"{w1['w']} {w2['w']}"
            sf, ef = w1["from"], max(w1["from"] + 2, w2["to"])
            i += 2
        else:
            txt = w1["w"]
            sf, ef = w1["from"], max(w1["from"] + 2, w1["to"])
            i += 1
        clean = txt.lower().strip(".,?!;:\"'")
        cues.append({
            "text": txt,
            "startFrame": sf,
            "endFrame": ef,
            "highlight": any(hw in clean for hw in HIGHLIGHTS),
            "voice": w1["voice"],
        })
    # tahan caption sampai caption berikutnya bila jeda pendek (tidak berkedip)
    for a, b in zip(cues, cues[1:]):
        if b["startFrame"] - a["endFrame"] <= 8:
            a["endFrame"] = b["startFrame"]
    return cues




def estimasi():
    """jadwal sementara dari panjang teks: 0,12 dtk + 0,065 dtk/huruf per kata"""
    import re
    N = json.loads((ROOT / "scripts" / "naskah" / "tarantula.json").read_text())
    scenes = []
    for sc in N:
        lines = []
        for style, text, voice in sc["lines"]:
            words = text.split()
            t = 0.0
            ws = []
            for w in words:
                d = 0.12 + 0.065 * len(re.sub(r"[^\w]", "", w))
                ws.append([w, t, t + d * 0.92])
                t += d + (0.18 if w.endswith((",", ".", "?", "!")) else 0.0)
            lines.append({"style": style, "text": text, "voice": voice, "file": None, "wordsSec": ws, "dur": t})
        scenes.append({"scene": sc["scene"], "lines": lines})
    return {"scenes": scenes}


def main():
    V = estimasi() if "--estimasi" in sys.argv else json.loads(VOICE_JSON.read_text())
    order = [s["scene"] for s in V["scenes"]]
    scenes_meta, lines_by_scene = {}, {}
    all_words_global, clips = [], []
    cur = 0.0

    for sc in V["scenes"]:
        name = sc["scene"]
        cfg = SCENE_CFG[name]
        start = cur
        t = cfg["pre"]
        sc_lines = []
        for i, ln in enumerate(sc["lines"]):
            t += cfg["gaps"][i] if i < len(cfg["gaps"]) else 0.25
            if ln.get("file"):
                y = E.load_wav(ROOT / ln["file"])
                d = len(y) / SR
                aligned = E.align_script(ln["text"], ln["wordsSec"], d)
            else:
                d = ln["dur"]
                y = np.zeros(int(SR * d), np.float32)
                aligned = [(w, a, b) for w, a, b in ln["wordsSec"]]
            voice = ln.get("voice", "dodi")
            words_local = [{"w": w, "from": int(round((t + a) * FPS)), "to": int(round((t + b) * FPS))} for w, a, b in aligned]
            all_words_global.extend(
                {"w": w, "voice": voice, "from": int(round((start + t + a) * FPS)), "to": int(round((start + t + b) * FPS))} for w, a, b in aligned
            )
            sc_lines.append({
                "voice": voice,
                "style": ln["style"],
                "text": ln["text"],
                "from": int(round(t * FPS)),
                "to": int(round((t + d) * FPS)),
                "words": words_local,
            })
            clips.append((start + t, y, voice))
            t += d
        t += cfg["post"]
        dur_f = int(round(t * FPS))
        scenes_meta[name] = {"startFrame": int(round(start * FPS)), "durationInFrames": dur_f}
        lines_by_scene[name] = sc_lines
        cur = start + dur_f / FPS

    total = cur
    total_frames = int(round(total * FPS))

    def ev_frame(scene, li, word, off):
        ln = lines_by_scene[scene][li]
        if word == "START":
            return max(0, ln["from"] + off)
        if word == "END":
            return max(0, ln["to"] + off)
        key = E.norm_word(word)
        for w in ln["words"]:
            if E.norm_word(w["w"]).startswith(key):
                return max(0, w["from"] + off)
        print(f"  ! kata '{word}' tidak ditemukan di {scene}[{li}]: {ln['text']}")
        return max(0, ln["from"] + off)

    events_local = {k: ev_frame(*v) for k, v in EVENTS.items()}
    timing = {
        "fps": FPS,
        "totalDurationSec": round(total, 3),
        "totalFrames": total_frames,
        "order": order,
        "scenes": scenes_meta,
        "lines": lines_by_scene,
        "events": events_local,
        "captions": build_captions(all_words_global),
    }
    TIMING_JSON.write_text(json.dumps(timing, indent=1, ensure_ascii=False))

    if "--estimasi" in sys.argv:
        print(f"ESTIMASI total {total:.2f}s ({total_frames} frames) -> {TIMING_JSON}")
        for k in order:
            print(f"  {k:8s} {scenes_meta[k]['durationInFrames']:4d}f")
        return
    S = {k: v["startFrame"] / FPS for k, v in scenes_meta.items()}
    END = {k: S[k] + v["durationInFrames"] / FPS for k, v in scenes_meta.items()}
    EV = {k: S[EVENTS[k][0]] + v / FPS for k, v in events_local.items()}
    print(f"Total {total:.2f}s ({total_frames} frames)")
    for k in order:
        print(f"  {k:8s} {scenes_meta[k]['durationInFrames']:4d}f  mulai {S[k]:6.2f}s")

    N = int(SR * total) + SR
    vo = np.zeros((N, 2), np.float32)
    sfx = np.zeros((N, 2), np.float32)
    for t0, y, voice in clips:  # Dodi sedikit kiri, Ara sedikit kanan (sesuai posisi di layar)
        put(vo, y, t0, 1.0, -0.12 if voice == "dodi" else 0.12)

    # transisi antar-adegan
    for k in order[1:]:
        put(sfx, E.sfx_swoosh(0.30, abs(hash(k)) % 50 + 1), max(0.0, S[k] - 0.18), 0.22)

    # suasana bandara (pengumuman samar + kerumunan) di adegan dalam terminal
    for k in ("antrean", "tangkap", "twist"):
        put(sfx, K.sfx_room(END[k] - S[k], 21 + len(k), murmur=True), S[k], 0.10)

    # 1 HOOK: dengung konveyor sejak frame 0, derap kecil di "bergerak", bip X-ray
    put(sfx, sfx_conveyor(END["hook"] + 0.2), 0.0, 0.30)
    put(sfx, sfx_scuttle(1.2, 30, 11), EV["hook.bergerak"] - 0.1, 0.45)
    put(sfx, E.sfx_beep(1760, 0.12), EV["hook.koper"], 0.25)
    put(sfx, HOR.sfx_record_scratch(12), EV["hook.bergerak"] + 0.6, 0.30)

    # 2 ANTREAN: langkah, siulan santai, kilau
    put(sfx, AWAN.sfx_steps(4, 0.32, 21), S["antrean"] + 0.1, 0.25)
    put(sfx, E.sfx_tinkle(4, 22), EV["ant.santai"] + 0.1, 0.30)
    put(sfx, E.sfx_boing(300, 0.3), EV["ant.terlalu"] + 0.4, 0.22)
    put(sfx, E.sfx_thump(23) if hasattr(E, "sfx_thump") else E.sfx_slam(23), EV["ant.koper"], 0.30)

    # 3 X-RAY: pindai, bip bertubi, langkah petugas
    put(sfx, E.sfx_xray(), EV["xr.layar"] - 0.1, 0.40)
    for i in range(4):
        put(sfx, E.sfx_beep(1320 + 220 * i, 0.08), EV["xr.ratusan"] + 0.12 * i, 0.22)
    put(sfx, sfx_alarm(0.9), EV["xr.aneh"] + 0.2, 0.18)
    put(sfx, AWAN.sfx_steps(5, 0.24, 31), EV["xr.pak"] - 0.2, 0.32)
    put(sfx, E.sfx_boing(260, 0.4), EV["xr.jalan"] + 0.3, 0.22)

    # 4 INSPEKSI: klik kunci, ritsleting, kain ditarik, derap halus
    put(sfx, SBY.sfx_click_lock(), S["inspeksi"] + 0.05, 0.40)
    put(sfx, sfx_zip(41), S["inspeksi"] + 0.30, 0.45)
    put(sfx, E.sfx_rustle(0.8, 42), EV["ins.kenapa"] + 0.1, 0.35)
    put(sfx, sfx_scuttle(1.0, 40, 43), EV["ins.berbulu"] + 0.2, 0.45)
    put(sfx, sfx_scuttle(1.6, 90, 44), EV["ins.penumpang"], 0.40)
    put(sfx, E.sfx_boing(340, 0.35), EV["ins.saya"] + 0.1, 0.30)

    # 5 LEDAKAN: hentakan, ribuan kaki, teriakan, boing lompat
    put(sfx, SBY.boom(51, 0.30), EV["led.isinya"] - 0.05, 0.30)
    put(sfx, sfx_scuttle(END["ledakan"] - EV["led.ribu"] + 0.3, 260, 52), EV["led.ribu"] - 0.1, 0.55)
    put(sfx, SBY.crowd_shout(53), EV["led.tarantula"] + 0.2, 0.35)
    put(sfx, E.sfx_boing(520, 0.4), EV["led.tarantula"] + 0.35, 0.30)
    put(sfx, E.sfx_whiz(54), EV["led.celana"] - 0.1, 0.30)
    put(sfx, E.sfx_herd(2.0, 14, 55) if hasattr(E, "sfx_herd") else sfx_scuttle(2.0, 200, 55), EV["led.kebun"] - 0.3, 0.25)
    put(sfx, E.sfx_boing(700, 0.5), EV["led.celana"] + 0.4, 0.35)

    # 6 TANGKAP: peluit/hentak, borgol klik, cap
    put(sfx, E.sfx_slam(61), EV["tk.kalian"] - 0.05, 0.30)
    put(sfx, SBY.sfx_click_lock(), EV["tk.ikut"] + 0.4, 0.45)
    put(sfx, SBY.sfx_click_lock(), EV["tk.ikut"] + 0.65, 0.45)
    put(sfx, E.sfx_stamp(62), EV["tk.diduga"] - 0.05, 0.30)
    put(sfx, E.sfx_boing(440, 0.4), EV["tk.sendiri"] + 0.3, 0.25)
    put(sfx, E.sfx_wahwah(), EV["tk.sendiri"] + 0.8, 0.18)

    # 7 TWIST: pesawat lewat, derap satu tarantula mendekat lensa
    put(sfx, SBY.plane(END["twist"] - S["twist"], 71), S["twist"], 0.18)
    for i in range(6):
        put(sfx, E.sfx_tik(2200 + 150 * i, 70 + i), EV["tw.hitung"] + 0.25 * i, 0.25)
    put(sfx, sfx_scuttle(END["twist"] - EV["tw.belum"], 22, 72), EV["tw.belum"], 0.40)

    # musik tegang-jenaka: jalan di detik 0, naik di ledakan, hening sesaat di "berbulu" & twist
    ip_t = [0, S["antrean"], S["xray"], S["inspeksi"], S["ledakan"], S["tangkap"], S["twist"], total]
    ip_v = [0.75, 0.55, 0.65, 0.40, 1.0, 0.70, 0.45, 0.60]
    mutes = [
        (EV["ins.berbulu"] - 0.1, EV["ins.berbulu"] + 0.7),
        (EV["tw.dan"] - 0.2, EV["tw.ilmuwan"]),
    ]
    mus = E.music_bed(total, ip_t, ip_v, mutes)

    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.08 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = mus[:N] * 0.50 * (1.0 / (1.0 + 7.0 * env))[:, None] + sfx * (1.0 / (1.0 + 1.2 * env))[:, None] + vo * 1.15
    tt = np.arange(N) / SR
    master *= (np.minimum(1.0, tt / 0.02) * np.clip((total - tt) / 0.25, 0.0, 1.0))[:, None]
    master = np.tanh(master / (np.max(np.abs(master)) + 1e-6) * 1.5) / np.tanh(1.5) * 0.92
    master = master[: int(SR * total)]

    wav = OUT_MP3.with_suffix(".wav")
    OUT_MP3.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(master, -1.0, 1.0) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", "44100", "-b:a", "192k", str(OUT_MP3)], check=True)
    wav.unlink(missing_ok=True)
    print(f"Selesai: {OUT_MP3} & {TIMING_JSON}")


if __name__ == "__main__":
    main()

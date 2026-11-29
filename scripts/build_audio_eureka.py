"""Mix audio + jadwal adegan "EUREKA!" (Archimedes & mahkota Hieron; Dodi = narator/Archimedes/Raja, Ara = Dafne).
Mode --estimasi: buat src/eureka_timing.json dari panjang teks (tanpa suara) agar adegan bisa dirakit lebih dulu.

Pola: build_audio_bandung.py (SCENE_CFG + EVENTS + caption 1-2 kata), musik mars komedi dari
build_audio_emu.music_bed, SFX dari emu/kelompok/awan/sby/mie/horor + SFX baru (ketapel, api unggun, desis, burung hantu, derap).

Masukan : src/eureka_voice.json + out/voice/eureka/*.wav (scripts/voice_vox.py)
Keluaran: public/audio/eureka_master.mp3 dan src/eureka_timing.json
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

VOICE_JSON = ROOT / "src" / "eureka_voice.json"
TIMING_JSON = ROOT / "src" / "eureka_timing.json"
OUT_MP3 = ROOT / "public" / "audio" / "eureka_master.mp3"

# retensi: hook mulai di detik 0 (pre=0), jeda rapat, akhir tanpa ekor panjang
SCENE_CFG = {
    "hook": dict(pre=0.00, post=0.30, gaps=[0.0]),
    "pesanan": dict(pre=0.20, post=0.30, gaps=[0.0]),
    "curang": dict(pre=0.25, post=0.35, gaps=[0.0]),
    "masalah": dict(pre=0.20, post=0.30, gaps=[0.0, 0.35]),
    "bak": dict(pre=0.35, post=0.55, gaps=[0.0, 0.25]),
    "eureka": dict(pre=0.15, post=0.45, gaps=[0.0, 0.20]),
    "uji": dict(pre=0.30, post=0.90, gaps=[0.0, 0.45]),
}

# (adegan, indeks baris, kata, offset frame)
EVENTS = {
    "hook.jenius": ("hook", 0, "jenius", -2),
    "hook.telanjang": ("hook", 0, "telanjang", -2),
    "hook.kota": ("hook", 0, "kota", -2),
    "pes.mahkota": ("pesanan", 0, "mahkota", -2),
    "pes.licik": ("pesanan", 0, "licik", -2),
    "cur.ditukar": ("curang", 0, "ditukar", -2),
    "cur.perak": ("curang", 0, "perak", -2),
    "cur.sama": ("curang", 0, "sama", -2),
    "mas.archimedes": ("masalah", 0, "archimedes", -2),
    "mas.buktikan": ("masalah", 0, "buktikan", -2),
    "mas.merusak": ("masalah", 0, "merusak", -2),
    "mas.buntu": ("masalah", 1, "buntu", -2),
    "mas.dilebur": ("masalah", 1, "dilebur", -2),
    "bak.penuh": ("bak", 0, "penuh", -2),
    "bak.masuk": ("bak", 1, "masuk", -2),
    "bak.tumpah": ("bak", 1, "tumpah", -3),
    "eur.tumpah": ("eureka", 0, "tumpah", -2),
    "eur.tubuhku": ("eureka", 0, "tubuhku", -2),
    "eur.eureka": ("eureka", 0, "eureka", -3),
    "eur.handuk": ("eureka", 1, "handuknya", -2),
    "uji.emas": ("uji", 0, "emas", -2),
    "uji.sedikit": ("uji", 0, "sedikit", -2),
    "uji.mahkotanya": ("uji", 0, "mahkotanya", -2),
    "uji.banyak": ("uji", 0, "banyak", -2),
    "uji.perak": ("uji", 0, "peraknya", -2),
    "uji.ditangkap": ("uji", 1, "ditangkap", -2),
    "uji.archimedes": ("uji", 1, "archimedes", -2),
    "uji.baju": ("uji", 1, "baju", -3),
}

HIGHLIGHTS = {"jenius", "telanjang", "mahkota", "emas", "licik", "perak", "sama", "buktikan", "curang", "buntu", "penuh", "tumpah", "tubuhku",
              "eureka", "handuknya", "sedikit", "banyak", "peraknya", "ditangkap", "baju"}


# ------------------------------------------------------------------ SFX khusus cerita ini
def sfx_clink(seed=1):
    """palu kecil memukul logam mulia."""
    n = int(SR * 0.6)
    t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for a, f, d in ((1.0, 2350, 9), (0.6, 3720, 12), (0.4, 5210, 16)))
    x += 0.3 * bp(nz(n, seed), 2000, 8000) * np.exp(-t * 60)
    return norm(x.astype(np.float32), 0.6)


def sfx_fire(dur, seed=1):
    n = int(SR * dur)
    r = np.random.default_rng(seed)
    x = 0.25 * lp(nz(n, seed), 900)
    for _ in range(int(dur * 7)):
        i = r.integers(0, max(1, n - 800))
        k = np.arange(600)
        x[i:i + 600] += r.uniform(0.3, 1.0) * np.exp(-k / 60) * r.standard_normal(600)
    return norm(bp(x.astype(np.float32), 200, 6000), 0.5)


def sfx_pour(dur=1.6, seed=3):
    """air dituang dari kendi: gemericik bernada naik."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    r = np.random.default_rng(seed)
    x = 0.4 * bp(nz(n, seed), 400, 3000)
    for _ in range(int(dur * 40)):
        i = r.integers(0, max(1, n - 1200))
        f = r.uniform(500, 1400) * (1 + 0.5 * i / n)
        k = np.arange(1200) / SR
        x[i:i + 1200] += 0.5 * np.sin(2 * np.pi * f * k * (1 + 3 * k)) * np.exp(-k * 40)
    x *= np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2)
    return norm(x.astype(np.float32), 0.55)


def sfx_splash(big=1.0, seed=4):
    """cebur/ air tumpah: hantaman rendah + semburan + tetes."""
    dur = 0.9 + 0.8 * big
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = big * 0.8 * lp(nz(n, seed), 600) * np.exp(-t * 6) + 0.6 * bp(nz(n, seed + 1), 1500, 7000) * np.exp(-t * (5 / big))
    r = np.random.default_rng(seed)
    for _ in range(int(10 * big)):
        i = r.integers(int(0.2 * SR), max(int(0.21 * SR), n - 900))
        k = np.arange(900) / SR
        x[i:i + 900] += 0.3 * np.sin(2 * np.pi * r.uniform(900, 2000) * k * (1 + 6 * k)) * np.exp(-k * 50)
    return norm(x.astype(np.float32), 0.75)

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
    N = json.loads((ROOT / "scripts" / "naskah" / "eureka.json").read_text())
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

    # 1 HOOK: langkah lari tergesa sejak frame 0, gores piringan di "telanjang"
    put(sfx, AWAN.sfx_steps(9, 0.13, 11), 0.0, 0.40)
    put(sfx, HOR.sfx_record_scratch(12), EV["hook.telanjang"] - 0.1, 0.40)
    put(sfx, E.sfx_boing(420, 0.35), EV["hook.kota"] + 0.2, 0.25)

    # 2 PESANAN: gemerincing emas, ruangan aula
    put(sfx, K.sfx_room(END["pesanan"] - S["pesanan"], 21, murmur=False), S["pesanan"], 0.08)
    put(sfx, AWAN.sfx_coin(), EV["pes.mahkota"] - 0.1, 0.40)
    put(sfx, AWAN.sfx_kaching(), EV["pes.licik"] + 0.15, 0.30)

    # 3 CURANG: tungku, denting palu, "ssst"
    put(sfx, sfx_fire(END["curang"] - S["curang"], 31), S["curang"], 0.25)
    for i in range(3):
        put(sfx, sfx_clink(32 + i), EV["cur.perak"] + 0.25 + i * 0.32, 0.38, 0.1)

    # 4 MASALAH: hentakan titah raja, malam: jangkrik + coretan pasir
    put(sfx, SBY.boom(41, 0.35), EV["mas.buktikan"] - 0.05, 0.30)
    put(sfx, AWAN.sfx_crickets(END["masalah"] - EV["mas.buntu"] + 0.6), EV["mas.buntu"] - 0.6, 0.14)
    put(sfx, E.sfx_scribble(1.0, 42), EV["mas.buntu"] + 0.1, 0.35)
    put(sfx, E.sfx_wahwah(), EV["mas.dilebur"] + 0.3, 0.20)

    # 5 BAK: tuang kendi, masuk air, tumpah besar
    put(sfx, sfx_pour(1.4, 51), EV["bak.penuh"] - 0.4, 0.40, 0.15)
    put(sfx, sfx_splash(0.5, 52), EV["bak.masuk"], 0.40)
    put(sfx, sfx_splash(1.3, 53), EV["bak.tumpah"] + 0.05, 0.55)

    # 6 EUREKA: ding ide, cebur keluar bak, lari, desah kaget warga
    put(sfx, E.sfx_tinkle(5, 61), EV["eur.tubuhku"] - 0.2, 0.35)
    put(sfx, sfx_splash(0.9, 62), EV["eur.eureka"] - 0.1, 0.45)
    put(sfx, AWAN.sfx_steps(12, 0.12, 63), EV["eur.eureka"] + 0.4, 0.40)
    put(sfx, E.sfx_whiz(64), EV["eur.handuk"] - 0.2, 0.30)

    # 7 UJI: plup kecil, cebur besar, sting perak, punchline
    put(sfx, sfx_splash(0.3, 71), EV["uji.sedikit"] - 0.2, 0.35)
    put(sfx, sfx_splash(1.0, 72), EV["uji.banyak"] - 0.25, 0.45)
    put(sfx, HOR.sfx_record_scratch(73), EV["uji.perak"] + 0.35, 0.35)
    put(sfx, E.sfx_stamp(74), EV["uji.ditangkap"] + 0.3, 0.30)
    put(sfx, AWAN.sfx_steps(8, 0.13, 75), EV["uji.baju"] + 0.1, 0.35)

    # musik jenaka: langsung jalan di detik 0, naik saat kekacauan, mati di jeda komedi
    ip_t = [0, S["pesanan"], S["curang"], S["masalah"], S["bak"], S["eureka"], S["uji"], EV["uji.archimedes"], total]
    ip_v = [0.75, 0.55, 0.50, 0.45, 0.55, 0.95, 0.60, 0.80, 0.85]
    mutes = [
        (EV["hook.telanjang"] - 0.1, EV["hook.telanjang"] + 0.5),
        (EV["bak.tumpah"] + 0.1, EV["bak.tumpah"] + 0.8),
        (EV["uji.perak"] + 0.3, EV["uji.perak"] + 0.9),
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

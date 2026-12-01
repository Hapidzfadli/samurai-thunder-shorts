"""Mix audio + jadwal adegan "Kurir Paket Terakhir" (cerita orisinal). Dodi = narator & tokoh pria, Ara = Bu Haji & Bu Tina.
Mode --estimasi: buat src/kurir_timing.json dari panjang teks (tanpa suara) agar adegan bisa dirakit lebih dulu.

Pola: build_audio_bandung.py (SCENE_CFG + EVENTS + caption 1-2 kata), musik mars komedi dari
build_audio_emu.music_bed, SFX dari emu/kelompok/awan/sby/mie/horor + SFX baru (ketapel, api unggun, desis, burung hantu, derap).

Masukan : src/kurir_voice.json + out/voice/kurir/*.wav (scripts/voice_vox.py)
Keluaran: public/audio/kurir_master.mp3 dan src/kurir_timing.json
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

VOICE_JSON = ROOT / "src" / "kurir_voice.json"
TIMING_JSON = ROOT / "src" / "kurir_timing.json"
OUT_MP3 = ROOT / "public" / "audio" / "kurir_master.mp3"

# retensi: hook mulai di detik 0 (pre=0), jeda rapat, akhir tanpa ekor panjang
SCENE_CFG = {
    "hook": dict(pre=0.00, post=0.20, gaps=[0.0, 0.20, 0.20]),
    "gang": dict(pre=0.10, post=0.20, gaps=[0.0, 0.20, 0.20, 0.15]),
    "pasar": dict(pre=0.10, post=0.20, gaps=[0.0, 0.20, 0.20, 0.20]),
    "kolam": dict(pre=0.10, post=0.20, gaps=[0.0, 0.20, 0.20, 0.15]),
    "teras": dict(pre=0.10, post=0.25, gaps=[0.0, 0.20, 0.20, 0.25]),
    "twist": dict(pre=0.10, post=0.50, gaps=[0.0, 0.25]),
}

# (adegan, indeks baris, kata, offset frame)
EVENTS = {
    "hook.kurir": ("hook", 0, "kurir", -2),
    "hook.kabur": ("hook", 0, "kabur", -3),
    "hook.paket": ("hook", 1, "paket", -2),
    "hook.dua": ("hook", 2, "dua", -2),
    "hook.nol": ("hook", 2, "nol", -2),
    "gang.gelinding": ("gang", 0, "menggelinding", -2),
    "gang.anjing": ("gang", 0, "anjing", -2),
    "gang.tersinggung": ("gang", 0, "anjingnya", -2),
    "gang.maaf": ("gang", 1, "maaf", -2),
    "gang.lari": ("gang", 2, "lari", -2),
    "gang.celana": ("gang", 2, "celananya", -2),
    "gang.itu": ("gang", 3, "itu", -2),
    "pas.menabrak": ("pasar", 0, "menabrak", -2),
    "pas.karung": ("pasar", 0, "karung", -2),
    "pas.heh": ("pasar", 1, "heh", -2),
    "pas.berasku": ("pasar", 1, "berasku", -2),
    "pas.sapu": ("pasar", 2, "sapu", -2),
    "pas.maaf": ("pasar", 3, "maaf", -2),
    "kol.kolam": ("kolam", 0, "kolam", -2),
    "kol.menyelam": ("kolam", 0, "menyelam", -2),
    "kol.lele": ("kolam", 0, "lele", -2),
    "kol.jangan": ("kolam", 1, "jangan", -2),
    "kol.anjing": ("kolam", 2, "anjing", -2),
    "kol.panjat": ("kolam", 2, "panjat", -2),
    "kol.kenapa": ("kolam", 3, "kenapa", -2),
    "ter.akhirnya": ("teras", 0, "akhirnya", -2),
    "ter.kerupuk": ("teras", 1, "kerupuknya", -2),
    "ter.nasi": ("teras", 1, "nasi", -2),
    "ter.bintang": ("teras", 2, "bintang", -2),
    "ter.ternyata": ("teras", 3, "ternyata", -2),
    "tw.dan": ("twist", 0, "dan", -2),
    "tw.tangga": ("twist", 0, "tangga", -2),
    "tw.satu": ("twist", 1, "satu", -2),
}

HIGHLIGHTS = {"kabur", "satu", "terakhir", "paket", "tersinggung", "anjing", "celananya", "korban", "menabrak", "karung", "berasku", "sapu", "kolam", "lele", "kaget", "jangan", "dimakan", "tiang", "listrik", "compang-camping", "basah", "kuyup", "kerupuk", "remuk", "bintang", "lima", "lagi", "menggelinding", "dua", "belas", "nol"}


# ------------------------------------------------------------------ SFX khusus cerita ini
def sfx_bark(seed=5):
    n = int(SR * 0.28)
    t = np.arange(n) / SR
    f = 520 - 700 * t
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + 0.6 * bp(nz(n, seed), 400, 2200) * np.exp(-t * 11)
    return norm(x.astype(np.float32), 0.75)


def sfx_growl(dur=1.0, seed=6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = lp(nz(n, seed), 400) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * t)) + 0.3 * np.sin(2 * np.pi * (70 + 6 * np.sin(2 * np.pi * 3 * t)) * t)
    x *= np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2 + 1e-3)
    return norm(x.astype(np.float32), 0.6)


def sfx_splash(seed=7):
    n = int(SR * 1.0)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 300, 6000) * np.exp(-t * 4.5) + 0.3 * lp(nz(n, seed + 1), 900) * np.exp(-t * 2.5)
    return norm(x.astype(np.float32), 0.75)


def sfx_rip(seed=8):
    n = int(SR * 0.55)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 1500, 7000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (90 + 160 * t) * t))) * np.minimum(1, t / 0.05) * np.exp(-((t - 0.28) ** 2) / 0.04)
    return norm(x.astype(np.float32), 0.6)


def sfx_bounce(n_hits=7, gap=0.16, seed=9):
    dur = n_hits * gap + 0.3
    y = np.zeros(int(SR * dur), np.float32)
    for i in range(n_hits):
        k = np.arange(int(SR * 0.12)) / SR
        h = (np.sin(2 * np.pi * (170 - 8 * i) * k) * np.exp(-k * 38) + 0.4 * bp(nz(len(k), seed + i), 600, 3000) * np.exp(-k * 70)) * (1.0 - 0.07 * i)
        a = int(SR * gap * i)
        y[a:a + len(h)] += h.astype(np.float32)
    return norm(y, 0.55)


def sfx_hollow(seed=10):
    n = int(SR * 0.5)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 140 * t) * np.exp(-t * 14) + 0.3 * bp(nz(n, seed), 200, 900) * np.exp(-t * 20)
    return norm(x.astype(np.float32), 0.7)


def sfx_rice(dur=1.0, seed=11):
    n = int(SR * dur)
    r = np.random.default_rng(seed)
    t = np.arange(n) / SR
    x = np.zeros(n, np.float32)
    k = np.arange(100) / SR
    for _ in range(int(dur * 220)):
        i = r.integers(0, max(1, n - 100))
        x[i:i + 100] += r.uniform(0.2, 0.8) * np.sin(2 * np.pi * r.uniform(3000, 7000) * k) * np.exp(-k * 1400)
    x *= np.exp(-t * 1.6)
    return norm(x.astype(np.float32), 0.5)


def sfx_scooter(dur=1.2, seed=12):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (120 + 40 * np.sin(2 * np.pi * 9 * t)) * t) * 0.5 + 0.3 * lp(nz(n, seed), 800)
    return norm((x * np.minimum(1, t / 0.1)).astype(np.float32), 0.35)


def sfx_paper(dur=0.6, seed=11):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 1500, 6000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t))) * np.exp(-t * 3)
    return norm(x.astype(np.float32), 0.4)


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
    N = json.loads((ROOT / "scripts" / "naskah" / "kurir.json").read_text())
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

    # 1 HOOK: paket menuruni tangga (pantulan beruntun) dari frame 0, jatuh, teriak, langkah
    put(sfx, E.sfx_boing(420, 0.30), 0.55, 0.30)
    put(sfx, sfx_bounce(9, 0.17, 3), EV["hook.kabur"] - 0.05, 0.45)
    put(sfx, E.sfx_slam(4), EV["hook.paket"] - 0.7, 0.35)
    put(sfx, AWAN.sfx_steps(6, 0.20, 5), EV["hook.paket"] + 0.4, 0.28)
    put(sfx, E.sfx_boing(330, 0.30), EV["hook.nol"] + 0.1, 0.25)
    # 2 GANG: paket menggelinding, gonggongan, lari, celana robek
    put(sfx, sfx_bounce(5, 0.18, 12), S["gang"] + 0.05, 0.30)
    put(sfx, sfx_growl(1.4, 13), EV["gang.anjing"] - 0.1, 0.40)
    put(sfx, sfx_bark(14), EV["gang.tersinggung"] + 0.25, 0.50)
    put(sfx, sfx_bark(15), EV["gang.tersinggung"] + 0.65, 0.50)
    put(sfx, E.sfx_boing(480, 0.30), EV["gang.maaf"] + 0.05, 0.25)
    put(sfx, AWAN.sfx_steps(9, 0.17, 16), EV["gang.lari"] - 0.1, 0.30)
    put(sfx, sfx_bark(17), EV["gang.lari"] + 0.5, 0.45)
    put(sfx, sfx_rip(18), EV["gang.celana"] + 0.1, 0.55)
    put(sfx, E.sfx_boing(660, 0.35), EV["gang.itu"] + 0.05, 0.25)
    # 3 PASAR: keramaian, tabrakan galon, karung pecah, beras, sapu
    put(sfx, K.sfx_room(END["pasar"] - S["pasar"], 31, murmur=True), S["pasar"], 0.12)
    put(sfx, sfx_hollow(32), EV["pas.menabrak"] + 0.05, 0.55)
    put(sfx, sfx_hollow(33), EV["pas.menabrak"] + 0.30, 0.45)
    put(sfx, E.sfx_slam(34), EV["pas.karung"] + 0.1, 0.35)
    put(sfx, sfx_rice(1.4, 35), EV["pas.karung"] + 0.1, 0.45)
    put(sfx, E.sfx_whiz(36), EV["pas.sapu"] - 0.05, 0.40)
    put(sfx, E.sfx_boing(300, 0.35), EV["pas.maaf"] + 0.05, 0.25)
    # 4 KOLAM: percikan, gelembung, menyalak, panjat
    put(sfx, sfx_splash(41), EV["kol.menyelam"] - 0.2, 0.60)
    put(sfx, E.sfx_tinkle(4, 42), EV["kol.lele"] + 0.1, 0.30)
    put(sfx, E.sfx_boing(520, 0.35), EV["kol.jangan"] + 0.05, 0.25)
    put(sfx, sfx_bark(43), EV["kol.anjing"] + 0.2, 0.50)
    put(sfx, sfx_bark(44), EV["kol.anjing"] + 0.6, 0.50)
    put(sfx, sfx_bark(45), EV["kol.panjat"] + 0.3, 0.45)
    put(sfx, E.sfx_boing(360, 0.40), EV["kol.kenapa"] + 0.05, 0.25)
    # 5 TERAS: langkah lesu, kardus dibuka, kerupuk, sorak
    put(sfx, AWAN.sfx_steps(5, 0.32, 51), S["teras"] + 0.1, 0.22)
    put(sfx, sfx_paper(0.6, 52), EV["ter.kerupuk"] - 0.6, 0.35)
    put(sfx, E.sfx_tinkle(5, 53), EV["ter.kerupuk"] + 0.1, 0.28)
    put(sfx, E.sfx_stamp(54), EV["ter.bintang"] + 0.3, 0.30)
    put(sfx, E.sfx_tinkle(6, 55), EV["ter.bintang"] + 0.2, 0.30)
    # 6 TWIST: paket kembali menggelinding di tangga
    put(sfx, sfx_bounce(10, 0.18, 61), S["twist"] + 0.05, 0.40)
    put(sfx, E.sfx_boing(700, 0.40), EV["tw.satu"] + 0.05, 0.30)
    put(sfx, E.sfx_wahwah(), EV["tw.satu"] + 0.8, 0.18)

    # musik tegang-jenaka: jalan di detik 0, naik di ledakan, hening sesaat di "berbulu" & twist
    ip_t = [0, S["gang"], S["pasar"], S["kolam"], S["teras"], S["twist"], total]
    ip_v = [0.85, 0.80, 0.95, 0.85, 0.55, 0.70, 0.60]
    mutes = [(EV["ter.kerupuk"] - 0.2, EV["ter.nasi"] + 0.4)]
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

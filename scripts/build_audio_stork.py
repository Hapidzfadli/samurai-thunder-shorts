"""Mix audio + jadwal adegan "Lomba Punya Anak" (Stork Derby, Toronto 1926-1936). Dodi = narator & tokoh pria, Ara = ibu-ibu.
Mode --estimasi: buat src/stork_timing.json dari panjang teks (tanpa suara) agar adegan bisa dirakit lebih dulu.

Pola: build_audio_bandung.py (SCENE_CFG + EVENTS + caption 1-2 kata), musik mars komedi dari
build_audio_emu.music_bed, SFX dari emu/kelompok/awan/sby/mie/horor + SFX baru (ketapel, api unggun, desis, burung hantu, derap).

Masukan : src/stork_voice.json + out/voice/stork/*.wav (scripts/voice_vox.py)
Keluaran: public/audio/stork_master.mp3 dan src/stork_timing.json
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

VOICE_JSON = ROOT / "src" / "stork_voice.json"
TIMING_JSON = ROOT / "src" / "stork_timing.json"
OUT_MP3 = ROOT / "public" / "audio" / "stork_master.mp3"

# retensi: hook mulai di detik 0 (pre=0), jeda rapat, akhir tanpa ekor panjang
SCENE_CFG = {
    "hook": dict(pre=0.00, post=0.25, gaps=[0.0, 0.25]),
    "wasiat": dict(pre=0.10, post=0.25, gaps=[0.0, 0.25, 0.25, 0.25]),
    "lomba": dict(pre=0.10, post=0.25, gaps=[0.0, 0.25, 0.25, 0.20]),
    "sidang": dict(pre=0.10, post=0.25, gaps=[0.0, 0.20, 0.25, 0.25]),
    "hasil": dict(pre=0.10, post=0.30, gaps=[0.0, 0.25]),
    "twist": dict(pre=0.15, post=0.55, gaps=[0.0, 0.35]),
}

# (adegan, indeks baris, kata, offset frame)
EVENTS = {
    "hook.pengacara": ("hook", 0, "pengacara", -2),
    "hook.anak": ("hook", 0, "anak", -2),
    "hook.sepuluh": ("hook", 1, "sepuluh", -2),
    "was.lelucon": ("wasiat", 0, "lelucon", -2),
    "was.saham": ("wasiat", 1, "saham", -2),
    "was.benci": ("wasiat", 1, "benci", -2),
    "was.rumah": ("wasiat", 2, "rumah", -2),
    "was.serumah": ("wasiat", 2, "serumah", -2),
    "was.tidakmau": ("wasiat", 3, "saya", -2),
    "lom.heboh": ("lomba", 0, "heboh", -2),
    "lom.gerobak": ("lomba", 0, "gerobak", -2),
    "lom.sebelas": ("lomba", 1, "sebelas", -2),
    "lom.kedelapan": ("lomba", 2, "kedelapan", -2),
    "lom.kesembilan": ("lomba", 2, "kesembilan", -2),
    "sid.hakim": ("sidang", 0, "hakim", -2),
    "sid.gugur": ("sidang", 0, "gugur", -2),
    "sid.luar": ("sidang", 1, "luar", -2),
    "sid.sepuluh": ("sidang", 2, "sepuluh", -2),
    "has.pemenang": ("hasil", 0, "pemenangnya", -2),
    "has.seri": ("hasil", 0, "seri", -2),
    "has.sembilan": ("hasil", 0, "sembilan", -2),
    "has.hadiah": ("hasil", 1, "hadiahnya", -2),
    "has.ratus": ("hasil", 1, "seratus", -2),
    "tw.dan": ("twist", 0, "dan", -2),
    "tw.meninggal": ("twist", 0, "meninggal", -2),
    "tw.mungkin": ("twist", 1, "mungkin", -2),
    "tw.tertawa": ("twist", 1, "tertawa", -2),
    "tw.kubur": ("twist", 1, "kubur", -2),
}

HIGHLIGHTS = {"anak", "sepuluh", "pengacara", "lelucon", "benci", "membenci", "serumah", "heboh", "sebelas", "kedelapan", "kesembilan", "gugur", "hakim", "seri", "sembilan", "seratus", "ribu", "dolar", "meninggal", "tertawa", "kubur", "pemenangnya", "dihitung", "gerobak", "tidak", "mewariskan"}


# ------------------------------------------------------------------ SFX khusus cerita ini
def sfx_gavel(seed=5):
    """ketukan palu kayu: tok kering + gema ruangan."""
    n = int(SR * 0.7)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 180 * t) * np.exp(-t * 28) + 0.5 * bp(nz(n, seed), 800, 4000) * np.exp(-t * 60))
    x += 0.25 * np.roll(x, int(0.09 * SR)) * np.exp(-t * 6)
    return norm(x.astype(np.float32), 0.8)


def sfx_baby(dur=1.2, seed=7):
    """tangis bayi sintetis: nada tinggi naik-turun bervibrato."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 520 + 160 * np.sin(2 * np.pi * 2.2 * t) + 60 * np.sin(2 * np.pi * 7 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    x *= (0.5 + 0.5 * np.sin(2 * np.pi * 1.6 * t)) * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.15 + 1e-3)
    return norm(x.astype(np.float32), 0.5)


def sfx_wax_crack(seed=9):
    n = int(SR * 0.35)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 2500, 9000) * np.exp(-t * 35) + 0.4 * np.sin(2 * np.pi * 1200 * t) * np.exp(-t * 90)
    return norm(x.astype(np.float32), 0.6)


def sfx_paper(dur=0.6, seed=11):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 1500, 6000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t))) * np.exp(-t * 3)
    return norm(x.astype(np.float32), 0.4)


def sfx_cheer(dur=1.6, seed=13):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = sum(bp(nz(n, seed + i), 500 + 120 * i, 2200 + 200 * i) for i in range(5))
    x *= np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.4 + 1e-3) * (0.7 + 0.3 * np.sin(2 * np.pi * 4 * t))
    return norm(x.astype(np.float32), 0.45)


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
    N = json.loads((ROOT / "scripts" / "naskah" / "stork.json").read_text())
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

    # 1 HOOK: gesekan kertas wasiat dari frame 0, ketukan jam, tik kalender
    put(sfx, sfx_paper(0.8, 3), 0.0, 0.30)
    put(sfx, E.sfx_beep(880, 0.10), EV["hook.anak"] + 0.05, 0.20)
    for i in range(10):
        put(sfx, E.sfx_tik(2000 + 60 * i, 5 + i), EV["hook.sepuluh"] + 0.07 * i, 0.18)
    # 2 WASIAT: segel pecah, kertas, boing protes
    put(sfx, sfx_wax_crack(), S["wasiat"] + 0.05, 0.45)
    put(sfx, sfx_paper(0.7, 12), EV["was.lelucon"] + 0.1, 0.30)
    put(sfx, E.sfx_stamp(14), EV["was.saham"] + 0.7, 0.25)
    put(sfx, E.sfx_boing(300, 0.35), EV["was.tidakmau"] + 0.05, 0.28)
    # 3 LOMBA: kota riuh, roda gerobak, bayi menangis, tawa
    put(sfx, K.sfx_room(END["lomba"] - S["lomba"], 31, murmur=True), S["lomba"], 0.12)
    put(sfx, AWAN.sfx_steps(6, 0.28, 32), EV["lom.gerobak"] - 0.2, 0.22)
    put(sfx, sfx_baby(1.0, 33), EV["lom.sebelas"] + 0.4, 0.22)
    put(sfx, E.sfx_boing(480, 0.4), EV["lom.kedelapan"] + 0.05, 0.28)
    put(sfx, sfx_cheer(1.2, 34), EV["lom.kesembilan"] + 0.1, 0.25)
    # 4 SIDANG: ketukan palu, stempel DITOLAK x2, protes
    put(sfx, sfx_gavel(41), EV["sid.hakim"] - 0.15, 0.55)
    put(sfx, E.sfx_stamp(42), EV["sid.gugur"] + 0.15, 0.40)
    put(sfx, E.sfx_stamp(43), EV["sid.gugur"] + 0.55, 0.40)
    put(sfx, E.sfx_stamp(44), EV["sid.luar"] + 0.1, 0.35)
    put(sfx, E.sfx_boing(260, 0.4), EV["sid.sepuluh"] + 0.1, 0.25)
    put(sfx, sfx_gavel(45), EV["sid.sepuluh"] + 1.7, 0.45)
    # 5 HASIL: sorak, uang, amplop
    put(sfx, sfx_cheer(1.8, 51), EV["has.seri"] - 0.1, 0.40)
    put(sfx, E.sfx_tinkle(5, 52), EV["has.hadiah"] + 0.2, 0.30)
    put(sfx, sfx_paper(0.5, 53), EV["has.ratus"] + 0.1, 0.25)
    # 6 TWIST: angin senja, burung, tawa dari kubur
    put(sfx, SBY.plane(END["twist"] - S["twist"], 61), S["twist"], 0.10)
    put(sfx, E.sfx_wahwah(), EV["tw.tertawa"] + 0.15, 0.22)
    put(sfx, E.sfx_tinkle(3, 62), EV["tw.kubur"] + 0.2, 0.25)

    # musik tegang-jenaka: jalan di detik 0, naik di ledakan, hening sesaat di "berbulu" & twist
    ip_t = [0, S["wasiat"], S["lomba"], S["sidang"], S["hasil"], S["twist"], total]
    ip_v = [0.75, 0.55, 0.85, 0.55, 0.95, 0.40, 0.55]
    mutes = [(EV["tw.mungkin"] - 0.2, EV["tw.kubur"] + 0.3)]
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

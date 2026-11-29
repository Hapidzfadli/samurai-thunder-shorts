"""Mix audio + jadwal adegan "Tebusan Kepala Suku Merah" (adaptasi O. Henry 1910; Dodi = Sam/Bill/Dorset, Ara = Johnny).
Mode --estimasi: buat src/redchief_timing.json dari panjang teks (tanpa suara) agar adegan bisa dirakit lebih dulu.

Pola: build_audio_bandung.py (SCENE_CFG + EVENTS + caption 1-2 kata), musik mars komedi dari
build_audio_emu.music_bed, SFX dari emu/kelompok/awan/sby/mie/horor + SFX baru (ketapel, api unggun, desis, burung hantu, derap).

Masukan : src/redchief_voice.json + out/voice/redchief/*.wav (scripts/voice_vox.py)
Keluaran: public/audio/redchief_master.mp3 dan src/redchief_timing.json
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

VOICE_JSON = ROOT / "src" / "redchief_voice.json"
TIMING_JSON = ROOT / "src" / "redchief_timing.json"
OUT_MP3 = ROOT / "public" / "audio" / "redchief_master.mp3"

# jeda rapat untuk tektokan, lebih panjang sebelum punchline
SCENE_CFG = {
    "hook": dict(pre=0.60, post=0.60, gaps=[0.0]),
    "rencana": dict(pre=0.40, post=0.45, gaps=[0.0, 0.30, 0.30]),
    "culik": dict(pre=0.50, post=0.60, gaps=[0.0, 0.30, 0.70]),
    "gua": dict(pre=0.60, post=0.50, gaps=[0.0, 0.35, 0.55]),
    "subuh": dict(pre=0.60, post=0.55, gaps=[0.0, 0.70, 0.25]),
    "kuda": dict(pre=0.50, post=0.50, gaps=[0.0, 0.45]),
    "surat": dict(pre=0.45, post=0.45, gaps=[0.0, 0.40]),
    "balasan": dict(pre=0.45, post=0.40, gaps=[0.0, 0.40, 0.45]),
    "akhir": dict(pre=0.45, post=1.60, gaps=[0.0, 0.40, 0.70]),
}

# (adegan, indeks baris, kata, offset frame)
EVENTS = {
    "hook.membayar": ("hook", 0, "membayar", -2),
    "hook.pulang": ("hook", 0, "pulang", -2),
    "ren.namaku": ("rencana", 0, "namaku", -2),
    "ren.dolar": ("rencana", 0, "dolar", -2),
    "ren.kaya": ("rencana", 0, "kaya", -2),
    "ren.culik": ("rencana", 1, "culik", -2),
    "ren.yakin": ("rencana", 1, "yakin", -2),
    "ren.permen": ("rencana", 2, "permen", -2),
    "ren.beres": ("rencana", 2, "beres", -2),
    "cul.permen": ("culik", 0, "permen", -2),
    "cul.mau": ("culik", 1, "mau", -3),
    "cul.makasih": ("culik", 1, "makasih", -2),
    "cul.bata": ("culik", 2, "bata", -2),
    "cul.mata": ("culik", 2, "mata", -3),
    "gua.kepala": ("gua", 0, "kepala", -2),
    "gua.pemburu": ("gua", 0, "pemburu", -2),
    "gua.ular": ("gua", 0, "ular", -2),
    "gua.pulang": ("gua", 1, "pulang", -2),
    "gua.seru": ("gua", 1, "seru", -2),
    "gua.sam": ("gua", 2, "sam", -2),
    "sub.kuliti": ("subuh", 0, "kuliti", -2),
    "sub.ular": ("subuh", 0, "ular", -2),
    "sub.kentang": ("subuh", 1, "kentang", -2),
    "sub.punggung": ("subuh", 1, "punggungnya", -2),
    "sub.panas": ("subuh", 2, "panas", -3),
    "kuda.ayo": ("kuda", 0, "ayo", -2),
    "kuda.cepat": ("kuda", 0, "cepat", -2),
    "kuda.kuda": ("kuda", 1, "kuda", -2),
    "kuda.mil": ("kuda", 1, "mil", -2),
    "srt.surat": ("surat", 0, "surat", -2),
    "srt.dua": ("surat", 0, "dua", -2),
    "srt.turunkan": ("surat", 1, "turunkan", -3),
    "srt.sepadan": ("surat", 1, "sepadan", -2),
    "bls.balasan": ("balasan", 0, "balasan", -2),
    "bls.bawa": ("balasan", 1, "bawa", -2),
    "bls.bayar": ("balasan", 1, "bayar", -2),
    "bls.dolar": ("balasan", 1, "dolar", -2),
    "bls.bayar2": ("balasan", 2, "bayar", -3),
    "akh.membayar": ("akhir", 0, "membayar", -2),
    "akh.menangis": ("akhir", 0, "menangis", -2),
    "akh.sepuluh": ("akhir", 1, "sepuluh", -2),
    "akh.lari": ("akhir", 2, "lari", -3),
}

HIGHLIGHTS = {"membayar", "pulang", "dolar", "kaya", "culik", "permen", "bata", "kepala", "suku", "merah", "seru", "kuliti", "kentang", "panas",
              "kuda", "mil", "tebusan", "turunkan", "sepadan", "balasan", "bayar", "lima", "sepuluh", "lari"}


# ------------------------------------------------------------------ SFX khusus cerita ini
def sfx_twang():
    """karet ketapel dilepas."""
    n = int(SR * 0.45)
    t = np.arange(n) / SR
    f = 230 * np.exp(-t * 2.5) + 90
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + 0.25 * bp(nz(n, 7), 800, 3000) * np.exp(-t * 30)
    return norm(x.astype(np.float32), 0.7)


def sfx_bonk():
    """batu/bata kena kepala: tok kayu + dengung."""
    n = int(SR * 0.5)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 520 * t) + 0.5 * np.sin(2 * np.pi * 1210 * t)) * np.exp(-t * 18) + 0.4 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 6)
    return norm(x.astype(np.float32), 0.8)


def sfx_fire(dur, seed=1):
    """api unggun: desis rendah + letupan kayu acak."""
    n = int(SR * dur)
    r = np.random.default_rng(seed)
    x = 0.25 * lp(nz(n, seed), 900)
    for _ in range(int(dur * 7)):
        i = r.integers(0, max(1, n - 800))
        k = np.arange(600)
        x[i:i + 600] += r.uniform(0.3, 1.0) * np.exp(-k / 60) * r.standard_normal(600)
    return norm(bp(x.astype(np.float32), 200, 6000), 0.5)


def sfx_sizzle(dur=1.0, seed=2):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = bp(nz(n, seed), 3000, 9000) * np.minimum(1, t / 0.03) * np.exp(-t * 2)
    return norm(x.astype(np.float32), 0.5)


def sfx_owl():
    out = []
    for f0, d in ((420, 0.35), (380, 0.55)):
        n = int(SR * d)
        t = np.arange(n) / SR
        out.append(np.sin(2 * np.pi * f0 * t) * np.sin(np.pi * t / d) ** 2 * 0.8)
        out.append(np.zeros(int(SR * 0.15)))
    return norm(np.concatenate(out).astype(np.float32), 0.5)


def sfx_gallop(dur, seed=3):
    """derap 'kuda' (lutut Bill) tiga ketukan berulang."""
    n = int(SR * dur)
    x = np.zeros(n, np.float32)
    k = np.arange(1200)
    hit = (np.sin(2 * np.pi * 110 * k / SR) * np.exp(-k / 260)).astype(np.float32)
    t = 0.0
    while t < dur - 0.1:
        for dt in (0.0, 0.11, 0.22):
            i = int((t + dt) * SR)
            if i + 1200 < n:
                x[i:i + 1200] += hit
        t += 0.55
    return norm(lp(x, 2000), 0.7)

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
    N = json.loads((ROOT / "scripts" / "naskah" / "redchief.json").read_text())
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
        put(sfx, E.sfx_swoosh(0.38, abs(hash(k)) % 50 + 1), max(0.0, S[k] - 0.22), 0.24)

    # 1 HOOK: koin dihitung, sting "membayar"
    put(sfx, AWAN.sfx_coin(), S["hook"] + 0.3, 0.35)
    put(sfx, HOR.sfx_record_scratch(11), EV["hook.membayar"] - 0.12, 0.40)
    put(sfx, SBY.boom(12, 0.4), EV["hook.pulang"] + 0.1, 0.30)

    # 2 RENCANA: kota siang, ayam, kuda meringkik pelan, koran
    put(sfx, K.sfx_room(END["rencana"] - S["rencana"], 21, murmur=True), S["rencana"], 0.10)
    put(sfx, E.sfx_paper(22), EV["ren.namaku"] - 0.3, 0.40)
    put(sfx, AWAN.sfx_kaching(), EV["ren.kaya"] + 0.1, 0.30)
    put(sfx, E.sfx_boing(300, 0.3), EV["ren.yakin"] + 0.1, 0.22)

    # 3 CULIK: permen 'pop', lempar bata + bonk, bintang (tinkle)
    put(sfx, K.sfx_pop(650), EV["cul.mau"] + 0.25, 0.40, 0.15)
    put(sfx, E.sfx_whiz(31), EV["cul.bata"] - 0.2, 0.40)
    put(sfx, sfx_bonk(), EV["cul.mata"] + 0.05, 0.60, -0.1)
    put(sfx, E.sfx_tinkle(4, 32), EV["cul.mata"] + 0.3, 0.30)
    put(sfx, AWAN.sfx_steps(6, 0.22, 33), END["culik"] - 1.6, 0.25)

    # 4 GUA: api unggun, jangkrik, tepuk-tepuk tarian
    put(sfx, sfx_fire(END["gua"] - S["gua"], 41), S["gua"], 0.30)
    put(sfx, AWAN.sfx_crickets(END["gua"] - S["gua"]), S["gua"], 0.10)
    for i in range(4):
        put(sfx, E.sfx_thump(42 + i, 90), EV["gua.kepala"] + i * 0.35, 0.25)
    put(sfx, E.sfx_wahwah(), EV["gua.sam"] + 0.4, 0.28)

    # 5 SUBUH: burung hantu, desis kentang, teriakan + lompat
    put(sfx, sfx_fire(END["subuh"] - S["subuh"], 51), S["subuh"], 0.18)
    put(sfx, sfx_owl(), S["subuh"] + 0.1, 0.30)
    put(sfx, sfx_sizzle(1.2, 52), EV["sub.punggung"] - 0.1, 0.45)
    put(sfx, E.sfx_boing(500, 0.4), EV["sub.panas"], 0.35)
    put(sfx, E.sfx_thump(53, 70), EV["sub.panas"] + 0.9, 0.40)

    # 6 KUDA: derap, ketapel twang + bonk
    put(sfx, sfx_gallop(END["kuda"] - S["kuda"], 61), S["kuda"], 0.35)
    put(sfx, sfx_twang(), EV["kuda.cepat"] + 0.15, 0.45, 0.2)
    put(sfx, sfx_bonk(), EV["kuda.cepat"] + 0.45, 0.45, -0.1)

    # 7 SURAT: pena menulis, coretan angka
    put(sfx, E.sfx_scribble(1.2, 71), EV["srt.surat"], 0.40)
    put(sfx, E.sfx_scribble(0.5, 72), EV["srt.turunkan"] + 0.1, 0.45)
    put(sfx, E.sfx_stamp(73), EV["srt.sepadan"] + 0.3, 0.30)

    # 8 BALASAN: kertas dibuka, jam berdetak, sting "dua ratus lima puluh"
    put(sfx, E.sfx_paper(81), EV["bls.balasan"] + 0.2, 0.45)
    put(sfx, E.sfx_tick_clock(END["balasan"] - S["balasan"]), S["balasan"], 0.10)
    put(sfx, HOR.sfx_record_scratch(82), EV["bls.dolar"] + 0.3, 0.40)

    # 9 AKHIR: jangkrik malam, amplop, tangis, lari menjauh, fanfare
    put(sfx, AWAN.sfx_crickets(END["akhir"] - S["akhir"]), S["akhir"], 0.16)
    put(sfx, E.sfx_paper(91), EV["akh.membayar"] + 0.1, 0.35)
    put(sfx, AWAN.sfx_steps(10, 0.16, 92), EV["akh.lari"] - 0.1, 0.35, 0.2)
    put(sfx, E.sfx_whiz(93), EV["akh.lari"], 0.30)
    put(sfx, E.sfx_fanfare(), END["akhir"] - 1.4, 0.30)

    # musik: ringan-jenaka, naik di kekacauan, mati di jeda komedi
    ip_t = [0, S["rencana"], S["culik"], S["gua"], S["subuh"], S["kuda"], S["surat"], S["balasan"], S["akhir"], EV["akh.lari"], total]
    ip_v = [0.55, 0.50, 0.65, 0.55, 0.60, 0.80, 0.55, 0.50, 0.55, 0.95, 0.70]
    mutes = [
        (EV["hook.membayar"] - 0.2, EV["hook.membayar"] + 0.8),
        (EV["gua.sam"] - 0.2, EV["gua.sam"] + 1.0),
        (EV["bls.dolar"] + 0.2, EV["bls.dolar"] + 1.0),
    ]
    mus = E.music_bed(total, ip_t, ip_v, mutes)

    env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
    win = int(0.08 * SR)
    env = np.convolve(env, np.ones(win, np.float32) / win, mode="same")
    master = mus[:N] * 0.50 * (1.0 / (1.0 + 7.0 * env))[:, None] + sfx * (1.0 / (1.0 + 1.2 * env))[:, None] + vo * 1.15
    tt = np.arange(N) / SR
    master *= (np.minimum(1.0, tt / 0.08) * np.clip((total - tt) / 0.6, 0.0, 1.0))[:, None]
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

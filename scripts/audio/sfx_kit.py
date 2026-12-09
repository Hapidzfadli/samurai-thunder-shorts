"""Kit efek suara siap pakai (CC0 — dibuat prosedural dari sfx_engine.py, tanpa sampel pihak ketiga).

Pakai:
  python3 scripts/audio/sfx_kit.py list                 # daftar katalog
  python3 scripts/audio/sfx_kit.py render [nama ...]    # tulis public/sfx/<kategori>/<nama>.wav + manifest.json
  python3 scripts/audio/sfx_kit.py play-sheet           # satu WAV demo berurutan (cek telinga)
Di skrip build_<slug>.py:
  from sfx_kit import kit
  put(out, kit("petir_retak"), t, 0.9)          # array mono float32, SR 44100
  put(out, kit("hujan", dur=8), t0)             # parameter bisa ditimpa
Di Remotion: <Audio src={staticFile("sfx/cuaca/petir_retak.wav")} /> (lihat public/sfx/manifest.json).
Loop = bisa diulang mulus (ujung dicross-fade); one-shot = sekali bunyi.
"""
from __future__ import annotations
import json, sys, wave
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
import sfx_engine as E

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "sfx"
SR = E.SR

# nama: (fungsi, kwargs bawaan, kategori, loop?, deskripsi)
_R = {}
def _r(name, fn, cat, desc, loop=False, **kw):
    _R[name] = (fn, kw, cat, loop, desc)

# --- cuaca
_r("petir_retak", E.sfx_thunder_crack, "cuaca", "Retak petir tajam dekat")
_r("petir_gemuruh", E.sfx_thunder_roll, "cuaca", "Gemuruh petir panjang menjauh")
_r("hujan", E.sfx_rain, "cuaca", "Hujan deras", loop=True, dur=6.0)
_r("hujan_teredam", E.sfx_rain, "cuaca", "Hujan dari dalam ruangan", loop=True, dur=6.0, muffled=True)
_r("angin", E.sfx_wind, "cuaca", "Angin berdesir", loop=True, dur=6.0)
_r("gelombang", E.sfx_waves, "cuaca", "Ombak pantai", loop=True, dur=6.0)
_r("jangkrik", E.sfx_crickets, "cuaca", "Jangkrik malam", loop=True, dur=6.0)
# --- listrik & api
_r("sengat", E.sfx_zap, "listrik_api", "Sengatan/sambaran listrik")
_r("statis_naik", E.sfx_static_rise, "listrik_api", "Listrik statis menegang sebelum sambaran")
_r("api_berderak", E.sfx_fire_crackle, "listrik_api", "Api berderak", loop=True, dur=5.0)
_r("desis", E.sfx_sizzle, "listrik_api", "Desis uap/api padam")
_r("percikan_gesek", E.sfx_sparks_screech, "listrik_api", "Percikan logam bergesek")
# --- air & benda
_r("tuang_air", E.sfx_water_pour, "benda", "Air dituang")
_r("cipratan_kecil", E.sfx_splash_small, "benda", "Cipratan kecil")
_r("cipratan_besar", E.sfx_big_splash, "benda", "Cipratan/jatuh ke air besar")
_r("kaca_pecah", E.sfx_glass, "benda", "Kaca pecah")
_r("beton_runtuh", E.sfx_concrete_crash, "benda", "Beton runtuh")
_r("logam_berderit", E.sfx_metal_groan, "benda", "Logam berderit tertekan")
_r("kabel_putus", E.sfx_cable_twang, "benda", "Kabel menegang lalu putus")
_r("baut_lepas", E.sfx_bolt_pop, "benda", "Baut/pen terlepas")
_r("pasir_tuang", E.sfx_sand_pour, "benda", "Pasir dituang")
_r("kertas", E.sfx_paper, "benda", "Kertas/lembar digeser")
_r("ketuk_kayu", E.sfx_wood_knock, "benda", "Ketukan kayu beruntun")
_r("pintu", E.sfx_door, "benda", "Pintu menutup")
_r("ayunan_berderit", E.sfx_swing_creak, "benda", "Rantai/ayunan berderit")
_r("denting", E.sfx_tinkle, "benda", "Denting benda kecil jatuh")
# --- gerak & tubuh
_r("pukul", E.sfx_whack, "gerak", "Pukulan/tampar tumpul")
_r("langkah", E.sfx_steps, "gerak", "Langkah kaki berurutan")
_r("gedebuk", E.sfx_thump, "gerak", "Jatuh/benturan berat")
_r("telan", E.sfx_gulp, "gerak", "Menelan ludah")
_r("swoosh", E.sfx_swoosh, "gerak", "Sapuan cepat (transisi/ayunan)")
_r("melesat", E.sfx_whiz, "gerak", "Benda melesat lewat")
_r("pop", E.sfx_pop, "gerak", "Letupan kecil lucu")
_r("boing", E.sfx_boing, "gerak", "Memantul pegas")
_r("decit", E.sfx_squeak, "gerak", "Decit karet/sepatu", dur=0.4)
_r("kamera_jepret", E.sfx_camera_snap, "gerak", "Jepretan kamera")
# --- UI & penekanan
_r("tik", E.sfx_tik, "ui", "Tik jam/HUD halus")
_r("bip", E.sfx_beep, "ui", "Bip tinggi")
_r("hud", E.sfx_hud, "ui", "Penanda progres HUD naik")
_r("gong", E.sfx_gong, "ui", "Gong punchline")
_r("sub_drop", E.sfx_sub_drop, "ui", "Sub-bass punch hook detik 0")
_r("uap_sapu", E.sfx_steam_wipe, "ui", "Uap menyapu (transisi)")
# --- kendaraan & mesin
_r("klakson", E.sfx_car_horn, "kendaraan", "Klakson mobil")
_r("mesin", E.sfx_engine, "kendaraan", "Mesin menderu", loop=True, dur=4.0)
_r("truk_tiba", E.sfx_truck_arrive, "kendaraan", "Truk mendekat & berhenti")
_r("kereta_lewat", E.sfx_train_pass, "kendaraan", "Kereta lewat")
_r("kipas", E.sfx_fan, "kendaraan", "Kipas/baling berputar", loop=True, dur=4.0)
_r("roda_putar", E.sfx_wheel_spin, "kendaraan", "Roda keberuntungan berputar melambat")
# --- makhluk & suasana
_r("beruang_geram", E.sfx_bear_growl, "makhluk", "Geraman beruang")
_r("burung_hantu", E.sfx_hoot, "makhluk", "Hu-hu burung hantu")
_r("keramaian", E.sfx_crowd, "suasana", "Penonton riuh/tepuk")
_r("ruang", E.sfx_room, "suasana", "Desis ruangan (room tone)", loop=True, dur=6.0)
_r("dengung", E.sfx_drone, "suasana", "Dengung tegang", loop=True, dur=6.0)
_r("rustle", E.sfx_rustle, "suasana", "Gesekan daun/kain", dur=1.2)


def names(cat: str | None = None):
    return [n for n, v in _R.items() if cat is None or v[2] == cat]


def _loopify(x: np.ndarray, fade: float = 0.25) -> np.ndarray:
    """Cross-fade ujung ke awal supaya mulus saat diulang."""
    n = int(fade * SR)
    if len(x) <= 3 * n:
        return x
    head, tail = x[:n].copy(), x[-n:].copy()
    w = np.linspace(0, 1, n, dtype=np.float32)
    y = x[:-n].copy()
    y[:n] = head * w + tail * (1 - w)
    return y


def kit(name: str, **override) -> np.ndarray:
    """Array mono float32 ber-peak 0.9 (SR 44100). Parameter bisa ditimpa, mis. kit('hujan', dur=8)."""
    if name not in _R:
        # kit B (efek gaya main: desir_cepat, debam, hud_hitung, ...) — dipakai skrip video dari branch main
        import sfx_kit_b
        if name in sfx_kit_b.REGISTRY:
            return sfx_kit_b.kit(name, **override)
        raise KeyError(f"SFX '{name}' tidak ada. Pilihan: {', '.join(_R)} + {', '.join(sfx_kit_b.REGISTRY)}")
    fn, kw, _, loop, _ = _R[name]
    y = np.asarray(fn(**{**kw, **override}), dtype=np.float32)
    if y.ndim == 2:
        y = y.mean(axis=1)
    y = E.norm(y, 0.9).astype(np.float32)
    return _loopify(y) if loop else y


def _write(path: Path, y: np.ndarray):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())


def render(only=None):
    man = []
    for n, (fn, kw, cat, loop, desc) in _R.items():
        if only and n not in only:
            continue
        y = kit(n)
        p = OUT / cat / f"{n}.wav"
        _write(p, y)
        man.append({"nama": n, "kategori": cat, "file": f"sfx/{cat}/{n}.wav",
                    "durasi": round(len(y) / SR, 2), "loop": loop, "deskripsi": desc})
    if not only:
        (OUT / "manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1))
        lines = ["# Katalog Kit Efek Suara (CC0, prosedural)\n"]
        for cat in dict.fromkeys(m["kategori"] for m in man):
            lines += [f"\n## {cat}\n", "| nama | durasi | loop | keterangan |", "|---|---|---|---|"]
            lines += [f"| `{m['nama']}` | {m['durasi']} dtk | {'ya' if m['loop'] else ''} | {m['deskripsi']} |"
                      for m in man if m["kategori"] == cat]
        (OUT / "KATALOG.md").write_text("\n".join(lines) + "\n")
    print(f"{len(man)} SFX -> {OUT.relative_to(ROOT)}")
    return man


def demo():
    parts = []
    for n in _R:
        y = kit(n)
        parts += [y[: int(3.5 * SR)], np.zeros(int(0.35 * SR), np.float32)]
    _write(OUT / "_demo.wav", np.concatenate(parts))
    print("demo ->", (OUT / "_demo.wav").relative_to(ROOT))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "list"
    if cmd == "list":
        for c in dict.fromkeys(v[2] for v in _R.values()):
            print(f"[{c}]")
            for n in names(c):
                print(f"  {n:18s}{'(loop) ' if _R[n][3] else '       '}{_R[n][4]}")
    elif cmd == "render":
        render(sys.argv[2:] or None)
    elif cmd == "play-sheet":
        demo()

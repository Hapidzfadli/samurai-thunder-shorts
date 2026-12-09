"""Kit 54 Efek Suara CC0 Prosedural Siap Pakai (`scripts/audio/sfx_kit.py` -> `public/sfx/`).

Pemakaian di skrip mixer Python (`build_<slug>.py`):
    from sfx_kit import kit
    put(out, kit("petir_retak"), t, 0.9)
    bed(out, kit("hujan", dur=8), t0, t1, 0.35)

CLI:
    python3 scripts/audio/sfx_kit.py list
    python3 scripts/audio/sfx_kit.py render
    python3 scripts/audio/sfx_kit.py info petir_retak
"""
import argparse
import json
import sys
import wave
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Dict

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import sfx_engine_b as E  # mesin kit B (dari main) — nama efek gaya main

SFX_DIR = ROOT / "public" / "sfx"
SR = E.SR


@dataclass(frozen=True)
class SfxEntry:
    name: str
    category: str
    fn: Callable[..., np.ndarray]
    loop: bool
    desc: str
    defaults: Dict[str, Any]


REGISTRY: Dict[str, SfxEntry] = {}


def _r(name: str, category: str, fn: Callable[..., np.ndarray], loop: bool = False, desc: str = "", **defaults: Any) -> None:
    REGISTRY[name] = SfxEntry(name=name, category=category, fn=fn, loop=loop, desc=desc, defaults=defaults)


# ---------------------------------------------------------------------------
# 54 Efek Prosedural CC0 (8 kategori: cuaca, listrik_api, benda, gerak, ui, kendaraan, makhluk, suasana)
# ---------------------------------------------------------------------------

# 1. cuaca (7)
_r("hujan", "cuaca", E.sfx_rain, loop=True, desc="Hujan sedang berulang halus", dur=6.0, heavy=False, seed=101)
_r("hujan_deras", "cuaca", E.sfx_rain, loop=True, desc="Hujan badai deras berulang", dur=6.0, heavy=True, seed=103)
_r("angin", "cuaca", lambda dur=6.0, seed=1: E.norm(E.make_loopable(E.sfx_wind(dur, seed)), 0.9), loop=True, desc="Embusan angin luar ruangan", dur=6.0, seed=1)
_r("angin_kencang", "cuaca", E.sfx_wind_howl, loop=True, desc="Angin kencang menderu", dur=5.0, seed=105)
_r("petir_retak", "cuaca", E.sfx_thunder_crack, loop=False, desc="Sambaran petir retak tajam + gema", dur=2.4, seed=111)
_r("guntur", "cuaca", E.sfx_thunder_rumble, loop=False, desc="Guntur jauh menggema", dur=3.2, seed=115)
_r("ombak", "cuaca", lambda dur=6.0, seed=941: E.norm(E.make_loopable(E.sfx_waves(dur, seed)), 0.9), loop=True, desc="Deburan ombak laut berulang", dur=6.0, seed=941)

# 2. listrik_api (7)
_r("api_percik", "listrik_api", E.sfx_sparks_screech, loop=False, desc="Percikan api & gesekan logam", dur=1.4, seed=811)
_r("api_unggun", "listrik_api", E.sfx_fire_crackle, loop=True, desc="Kobaran & letupan kayu bakar", dur=5.0, seed=121)
_r("ledakan", "listrik_api", E.sfx_explosion, loop=False, desc="Ledakan berat sub-bass + blast", dur=1.9, seed=125)
_r("listrik_dengung", "listrik_api", E.sfx_electric_hum, loop=True, desc="Dengung transformator/tegangan tinggi", dur=4.0, f0=100.0, seed=131)
_r("listrik_sengat", "listrik_api", E.sfx_zap, loop=False, desc="Sengatan busur listrik singkat", dur=0.42, seed=135)
_r("uap_semprot", "listrik_api", E.sfx_steam_wipe, loop=False, desc="Semburan uap tekanan tinggi (SteamWipe)", dur=0.55, seed=831)
_r("desis_panas", "listrik_api", E.sfx_sizzle, loop=False, desc="Desis penggorengan/logam panas", dur=1.6, seed=139)

# 3. benda (9)
_r("hentak_bass", "benda", E.sfx_sub_drop, loop=False, desc="Hantaman sub-bass sinematik hook/klimaks", dur=0.65, f0=95.0, f1=30.0)
_r("debam", "benda", E.sfx_thump, loop=False, desc="Benda jatuh/terbentur tumpul", seed=3, f=70.0)
_r("klik_kayu", "benda", E.sfx_tik, loop=False, desc="Ketukan kayu/mekanik singkat", f=2200.0, seed=7, d=0.04)
_r("kentongan", "benda", E.sfx_wood_knock, loop=False, desc="Kentongan bambu beruntun", n_hits=4, gap=0.16)
_r("pintu_derit", "benda", E.sfx_door, loop=False, desc="Derit engsel pintu tua", seed=8)
_r("pintu_banting", "benda", E.sfx_door_slam, loop=False, desc="Pintu terbanting keras", seed=141)
_r("kaca_pecah", "benda", E.sfx_glass_break, loop=False, desc="Kaca pecah berhamburan", dur=0.85, seed=145)
_r("logam_bentur", "benda", E.sfx_metal_clang, loop=False, desc="Benturan besi/logam nyaring", dur=0.9, f0=520.0, seed=149)
_r("kertas_robek", "benda", E.sfx_paper, loop=False, desc="Kertas diremas/dilempar", seed=19)

# 4. gerak (7)
_r("langkah_kaki", "gerak", E.sfx_footsteps, loop=False, desc="Langkah kaki 4 ketuk ritmis", n_steps=4, gap=0.34, seed=155)
_r("desir_cepat", "gerak", E.sfx_swoosh, loop=False, desc="Swoosh gerakan cepat / transisi kamera", dur=0.35, seed=20)
_r("lesat", "gerak", E.sfx_whiz, loop=False, desc="Benda kecil melesat cepat", seed=16)
_r("pantul_komik", "gerak", E.sfx_boing, loop=False, desc="Efek pegas/komik memantul", f0=380.0, dur=0.35)
_r("teguk", "gerak", E.sfx_gulp, loop=False, desc="Menelan/kaget komik")
_r("pasir_tuang", "gerak", E.sfx_sand_pour, loop=False, desc="Butiran pasir/beras dituang", dur=1.8, seed=821)
_r("gemerisik", "gerak", E.sfx_rustle, loop=False, desc="Gemerisik dedaunan/pakaian", dur=1.2, seed=2)

# 5. ui (7)
_r("pop", "ui", E.sfx_pop, loop=False, desc="Pop gelembung/callout muncul", f=600.0)
_r("bip", "ui", E.sfx_beep, loop=False, desc="Bip digital bersih", f=1760.0, dur=0.12)
_r("hud_hitung", "ui", E.sfx_hud, loop=False, desc="Bunyi HUD progres/tahap", n=2)
_r("kamera_jepret", "ui", E.sfx_camera_snap, loop=False, desc="Jepret kamera + kilat", seed=961)
_r("lonceng_ting", "ui", E.sfx_bell_ding, loop=False, desc="Ting lonceng ide/jawaban benar", dur=1.1, f0=1320.0)
_r("kilau_berhasil", "ui", E.sfx_sparkle_chime, loop=False, desc="Arpeggio kilau sukses/payoff", dur=0.85)
_r("alarm_salah", "ui", E.sfx_error_buzz, loop=False, desc="Buzz peringatan gagal/salah", dur=0.42)

# 6. kendaraan (7)
_r("kereta_lewat", "kendaraan", E.sfx_train_pass, loop=False, desc="Kereta uap melintas Doppler 3 lapis", dur=2.6, seed=801)
_r("mesin", "kendaraan", lambda dur=5.0, f0=38.0, seed=11, rev=1.0: E.norm(E.make_loopable(E.sfx_engine(dur, f0, seed, rev)), 0.9), loop=True, desc="Mesin kendaraan/lokomotif idle berulang", dur=5.0, f0=38.0, seed=11, rev=1.0)
_r("mesin_ngebut", "kendaraan", lambda dur=2.5, f0=42.0, seed=12, rev=1.65: E.sfx_engine(dur, f0, seed, rev), loop=False, desc="Mesin akselerasi putaran tinggi", dur=2.5, f0=42.0, seed=12, rev=1.65)
_r("klakson", "kendaraan", E.sfx_car_horn, loop=False, desc="Klakson mobil klasik dua nada", dur=0.55)
_r("rem_decit", "kendaraan", E.sfx_brake_screech, loop=False, desc="Decit rem mendadak/ban selip", dur=1.2, seed=165)
_r("baling_kipas", "kendaraan", lambda dur=4.0: E.norm(E.make_loopable(E.sfx_fan(dur)), 0.9), loop=True, desc="Putaran kipas/baling-baling", dur=4.0)
_r("drone_dengung", "kendaraan", lambda dur=4.0: E.norm(E.make_loopable(E.sfx_drone(dur)), 0.9), loop=True, desc="Dengung baling-baling drone", dur=4.0)

# 7. makhluk (5)
_r("burung_hantu", "makhluk", E.sfx_hoot, loop=False, desc="Suara hu-huu burung hantu malam", dur=0.9)
_r("jangkrik", "makhluk", lambda dur=5.0, seed=61: E.norm(E.make_loopable(E.sfx_crickets(dur, seed)), 0.9), loop=True, desc="Jangkrik malam berulang", dur=5.0, seed=61)
_r("cit_tikus", "makhluk", E.sfx_squeak, loop=False, desc="Cicit tikus/hewan kecil", dur=0.7)
_r("kicau_burung", "makhluk", E.sfx_bird_chirp, loop=False, desc="Kicau burung pagi 3 nada", dur=0.9, seed=171)
_r("serangga_dengung", "makhluk", E.sfx_buzz_insect, loop=True, desc="Dengung lebah/serangga terbang", dur=3.5, seed=175)

# 8. suasana (5)
_r("ruang", "suasana", lambda dur=5.0, seed=40: E.norm(E.make_loopable(E.sfx_room(dur, seed, murmur=False)), 0.9), loop=True, desc="Ambience ruangan hening", dur=5.0, seed=40)
_r("ruang_ramai", "suasana", lambda dur=5.0, seed=42: E.norm(E.make_loopable(E.sfx_room(dur, seed, murmur=True)), 0.9), loop=True, desc="Suasana ruangan dengan gumaman pelan", dur=5.0, seed=42)
_r("kabel_tegang", "suasana", E.sfx_cable_twang, loop=False, desc="Kabel baja putus/denting tegang", dur=1.3, f0=190.0)
_r("logam_mengerang", "suasana", E.sfx_metal_groan, loop=False, desc="Derit rangka besi menahan beban", dur=2.2, seed=901)
_r("beton_runtuh", "suasana", E.sfx_concrete_crash, loop=False, desc="Runtuhan batu/beton keras", dur=1.6, seed=931)


def kit(name: str, **overrides: Any) -> np.ndarray:
    """Bangkitkan klip SFX mono 44.1 kHz puncak 0.9 berdasar nama terdaftar (parameter bisa ditimpa)."""
    if name not in REGISTRY:
        raise KeyError(f"SFX '{name}' tidak ada di kit. Gunakan sfx_kit.py list untuk melihat {len(REGISTRY)} efek.")
    entry = REGISTRY[name]
    params = {**entry.defaults, **overrides}
    req_dur = float(params["dur"]) if (entry.loop and "dur" in params) else None
    if req_dur is not None:
        # Tambah sedikit panjang sebelum cross-fade agar panjang hasil persis req_dur
        params["dur"] = req_dur + 0.25
    y = entry.fn(**params).astype(np.float32)
    if req_dur is not None:
        target = int(round(req_dur * SR))
        if len(y) > target:
            y = y[:target]
    return E.norm(y, 0.9)


def _write_wav(path: Path, y: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(np.round(y * 32767.0), -32767, 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def render_all() -> None:
    manifest: Dict[str, Any] = {
        "license": "CC0 1.0 (Procedural DSP — scripts/audio/sfx_engine.py)",
        "sampleRate": SR,
        "channels": 1,
        "peakNorm": 0.9,
        "count": len(REGISTRY),
        "effects": {},
    }
    by_cat: Dict[str, list] = {}
    for entry in REGISTRY.values():
        y = kit(entry.name)
        rel = f"{entry.category}/{entry.name}.wav"
        out_path = SFX_DIR / rel
        _write_wav(out_path, y)
        dur = round(len(y) / SR, 3)
        peak = round(float(np.max(np.abs(y))), 4)
        info = {
            "category": entry.category,
            "path": f"sfx/{rel}",
            "durationSec": dur,
            "loop": entry.loop,
            "peak": peak,
            "bytes": out_path.stat().st_size,
            "defaults": entry.defaults,
            "description": entry.desc,
        }
        manifest["effects"][entry.name] = info
        by_cat.setdefault(entry.category, []).append((entry.name, info))

    SFX_DIR.mkdir(parents=True, exist_ok=True)
    (SFX_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False))

    lines = [
        "# Katalog Kit Efek Suara CC0 (PZClip)",
        "",
        f"Total: **{len(REGISTRY)} efek** prosedural CC0 (`44,1 kHz`, mono, puncak `0,9`), tersebar di **{len(by_cat)} kategori**.",
        "",
        "- Pemakaian Python: `from sfx_kit import kit` -> `put(out, kit(\"petir_retak\"), t, 0.9)` atau `bed(out, kit(\"hujan\", dur=8), t0, t1, 0.35)`",
        "- Pemakaian Remotion: `<Audio src={staticFile(\"sfx/cuaca/petir_retak.wav\")} />`",
        "",
    ]
    for cat, items in by_cat.items():
        lines.append(f"## Kategori `{cat}` ({len(items)})")
        lines.append("")
        lines.append("| Nama | Durasi | Loop | File | Deskripsi |")
        lines.append("|---|---:|:---:|---|---|")
        for nm, info in items:
            lp = "Ya" if info["loop"] else "Tidak"
            lines.append(f"| `{nm}` | {info['durationSec']:.2f} dtk | {lp} | `{info['path']}` | {info['description']} |")
        lines.append("")
    (SFX_DIR / "KATALOG.md").write_text("\n".join(lines))
    print(f"Selesai merender {len(REGISTRY)} efek WAV ke {SFX_DIR} + manifest.json + KATALOG.md")


def main() -> None:
    ap = argparse.ArgumentParser(description="Kit Efek Suara Prosedural CC0 PZClip")
    ap.add_argument("cmd", choices=["list", "render", "info"], nargs="?", default="list")
    ap.add_argument("name", nargs="?", help="Nama efek (khusus perintah info)")
    args = ap.parse_args()

    if args.cmd == "render":
        render_all()
        return

    if args.cmd == "info":
        if not args.name or args.name not in REGISTRY:
            print("Nama efek tidak ditemukan:", args.name)
            sys.exit(1)
        e = REGISTRY[args.name]
        print(json.dumps({"name": e.name, "category": e.category, "loop": e.loop, "desc": e.desc, "defaults": e.defaults}, indent=2, ensure_ascii=False))
        return

    print(f"Total {len(REGISTRY)} efek prosedural CC0:")
    for e in REGISTRY.values():
        tag = "LOOP" if e.loop else "1-SH"
        print(f"  [{e.category:<11}] {e.name:<18} ({tag})  {e.desc}")


if __name__ == "__main__":
    main()

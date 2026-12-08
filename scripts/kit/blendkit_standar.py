#!/usr/bin/env python3
"""Standar aset Blendkit (BlenderKit) untuk semua video baru: cari yang TRENDING -> unduh -> standarkan di Blender -> katalog.

  python3 scripts/kit/blendkit_standar.py kandidat [kategori]      # daftar peringkat (score tertinggi) tanpa mengunduh
  python3 scripts/kit/blendkit_standar.py bangun [kategori ...]    # unduh + standarkan (tanpa argumen = semua kategori)
  python3 scripts/kit/blendkit_standar.py katalog                  # tulis ulang KATALOG.md dari KATALOG.json

Hasil: public/models/kit/blendkit/<kategori>/<slug>.glb (model) | tekstur/<slug>/{albedo,rough,normal}.jpg | langit/<slug>.jpg
       + KATALOG.json / KATALOG.md / CREDITS.json. Mentah di out/bk/raw (tidak di-commit).
API key: env BLENDKIT_API_KEY atau /root/.blendkit_key (JANGAN di repo). Aturan lengkap: rules/asset-blendkit.md
"""
import json
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request
import uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blendkit_get as B  # noqa: E402

ROOT = B.ROOT
OUT = os.path.join(ROOT, "public", "models", "kit", "blendkit")
RAW = os.path.join(ROOT, "out", "bk", "raw")
NORM = os.path.join(ROOT, "blender", "common", "standarkan_aset.py")
LISENSI_OK = {"cc_zero", "royalty_free"}

# tipe: model | material | hdr. ukuran = skala nyata (meter) -> panjang/lebar/tinggi. tris = batas segitiga.
KATEGORI = {
    "mobil": dict(tipe="model", q=["car", "sedan", "hatchback", "pickup truck", "van"], blok=["rover", "concept", "wheel", "tire", "engine", "interior", "snow", "toy", "mars", "robot", "vans", "shoe", "skool", "hat", "bag", "volvo", "pourche", "porsche"], n=4, tris=25000, mb=14, ukuran={"panjang": 4.5}, rentang=[3.2, 6.5], long_z=True),
    "bangunan": dict(tipe="model", q=["house", "shop building", "apartment", "warehouse", "office building"], blok=["interior", "kitchen", "chair", "scan", "ruin", "abandoned", "airduct", "modular", "plant", "sconce", "lamp", "light", "barber", "tower crane", "basket", "straw", "european", "forklift", "truck", "crane", "brutalist"], n=4, tris=20000, mb=14, ukuran={"lebar": 9.0}, rentang=[5.0, 40.0]),
    "rel-kereta": dict(tipe="model", q=["steam locomotive", "locomotive", "train carriage", "freight wagon", "railway track"], blok=["toy", "robot", "light", "lamp", "oil can", "hat", "shoe", "punk", "bag", "sd70", "c62", "c58"], n=3, tris=45000, mb=22, ukuran={"panjang": 16.0}, rentang=[7.0, 26.0], long_z=True),
    "rel": dict(tipe="model", q=["train tracks", "rail track", "railroad track", "railway"], wajib=["rail", "track"], blok=["locomotive", "oil can", "light", "warning", "wall", "station", "toy", "hat", "tie ", "robot", "series", "railmeister", "class"], n=3, tris=15000, mb=14, long_z=True),
    "jalan": dict(tipe="model", q=["street lamp", "traffic cone", "bench", "road sign", "bollard", "fence"], blok=["scan", "photoscan", "road", "highway"], n=5, tris=8000, mb=8),
    "alam": dict(tipe="model", q=["tree", "pine tree", "bush", "rock", "palm tree"], blok=["christmas", "decorated", "grass", "supplies", "coastal", "sd70", "locomotive", "train", "class", "tank"], n=5, tris=15000, mb=12),
    "properti": dict(tipe="model", q=["barrel", "crate", "wooden box", "trash can", "mailbox"], blok=["kitchen", "sci-fi", "scan", "set"], n=4, tris=8000, mb=8),
    "kambing": dict(tipe="model", q=["goat", "cartoon goat", "low poly goat", "stylized goat"], wajib=["goat"], blok=["skull", "scan", "head", "horn", "cheese", "statue", "toy"], n=3, tris=40000, mb=25, ukuran={"tinggi": 0.85}, rentang=[0.4, 2.0]),
    "ayam": dict(tipe="model", q=["rooster", "cartoon chicken"], wajib=["rooster"], blok=["leg", "wing", "fried", "roast", "egg", "nugget", "drumstick", "meat", "skull", "scan", "toy"], n=1, tris=30000, mb=25, ukuran={"tinggi": 0.45}, rentang=[0.2, 1.2]),
    "tekstur": dict(tipe="material", q=["asphalt", "concrete", "wood planks", "rust metal", "grass", "brick", "dirt ground", "gravel", "sand", "tiles"], blok=["procedural", "glass"], n=8, tex=1024),
    "langit": dict(tipe="hdr", q=["sky", "sunset", "night sky", "cloudy sky"], blok=[], n=3, tex=2048),
}


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:40] or "aset"


def s(query: str, n: int = 30) -> list:
    return B.get(f"{B.API}/search/?query={urllib.parse.quote(query)}&page_size={n}").get("results", [])


def kandidat(kat: str) -> list:
    c = KATEGORI[kat]
    ft = {"model": ("gltf", "glb"), "material": ("resolution_1K",), "hdr": ("resolution_1K",)}[c["tipe"]]
    seen = {}
    for q in c["q"]:
        try:
            rs = s(f"asset_type:{c['tipe']} is_free:true {q}")
        except Exception as e:  # noqa: BLE001
            print("  gagal cari", q, e)
            continue
        for r in rs:
            f = next((f for f in r["files"] if f["fileType"] in ft), None)
            if not f or r.get("license") not in LISENSI_OK:
                continue
            nm = r["name"].lower()
            if any(w in nm for w in c["blok"]) or (c.get("wajib") and not any(w in nm for w in c["wajib"])):
                continue
            mb = (f.get("fileUploadSize") or 0) / 1e6
            if c["tipe"] == "model" and mb > c.get("mb", 12):
                continue
            seen[r["assetBaseId"]] = dict(id=r["assetBaseId"], nama=r["name"], score=r.get("score") or 0, lisensi=r["license"], pembuat=(r.get("author") or {}).get("fullName"), mb=round(mb, 1), q=q, f=f, thumb=r.get("thumbnailSmallUrl"), kat=r.get("category"))
    out, kunci = [], set()
    for x in sorted(seen.values(), key=lambda x: (-x["score"], x["lisensi"] != "cc_zero")):
        k = x["nama"].lower().split()[0]
        if k in kunci:
            continue
        kunci.add(k)
        out.append(x)
    return out[: c["n"] + 3]


def unduh(x: dict, dst: str) -> None:
    if os.path.exists(dst) and os.path.getsize(dst) > 1000:
        return
    d = B.get(f"{x['f']['downloadUrl']}?scene_uuid={uuid.uuid4()}", auth=True)
    urls = [p["url"] for p in d.get("filePaths", [])] or [d["filePath"]]
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(urls[0], headers={"User-Agent": "pzclip-kit/1.0"}), timeout=300) as r, open(dst, "wb") as o:
        o.write(r.read())


def jalankan(mode: str, a: str, b: str, opt: dict) -> dict:
    r = subprocess.run([sys.executable, NORM, mode, a, b, json.dumps(opt)], capture_output=True, text=True, timeout=900)
    if r.returncode != 0:
        raise RuntimeError((r.stderr or r.stdout)[-400:])
    return json.loads([l for l in r.stdout.splitlines() if l.startswith("{")][-1])


def muat_katalog() -> dict:
    p = os.path.join(OUT, "KATALOG.json")
    return json.load(open(p)) if os.path.exists(p) else {}


def simpan_katalog(k: dict) -> None:
    os.makedirs(OUT, exist_ok=True)
    json.dump(k, open(os.path.join(OUT, "KATALOG.json"), "w"), indent=1, ensure_ascii=False)
    cred = {nm: {"judul": v["judul"], "pembuat": v["pembuat"], "lisensi": v["lisensi"], "assetBaseId": v["id"]} for nm, v in k.items()}
    json.dump(cred, open(os.path.join(OUT, "CREDITS.json"), "w"), indent=1, ensure_ascii=False)
    baris = ["# Katalog aset Blendkit (standar PZClip)", "", "Dibuat oleh `scripts/kit/blendkit_standar.py`. Nama pakai: `blendkit/<kategori>/<slug>` di `Kit3DProvider urls`.", "", "| Nama pakai | Judul | Pembuat | Lisensi | Ukuran (m) | Segitiga | KB |", "|---|---|---|---|---|---|---|"]
    for nm, v in sorted(k.items()):
        dim = "x".join(str(i) for i in v.get("dim", [])) or "-"
        baris.append(f"| `blendkit/{nm}` | {v['judul']} | {v['pembuat']} | {v['lisensi']} | {dim} | {v.get('tris', '-')} | {v.get('kb', '-')} |")
    open(os.path.join(OUT, "KATALOG.md"), "w").write("\n".join(baris) + "\n")
    # repo PUBLIK: aset royalty_free tidak boleh dibagikan ulang -> jangan di-commit (dibuat ulang lokal lewat `bangun`); cc_zero & buatan sendiri aman
    ign = ["# dibuat otomatis oleh blendkit_standar.py: aset berlisensi royalty_free tidak di-commit"]
    for nm, v in sorted(k.items()):
        if v.get("lisensi") == "royalty_free":
            ign.append(f"/{nm}/" if nm.startswith("tekstur/") else (f"/{nm}.jpg" if nm.startswith("langit/") else f"/{nm}.glb"))
    open(os.path.join(OUT, ".gitignore"), "w").write("\n".join(ign) + "\n")


def bangun(kats: list) -> None:
    kat_all = muat_katalog()
    for kat in kats:
        c = KATEGORI[kat]
        print(f"== {kat} ({c['tipe']})")
        ok = 0
        for x in kandidat(kat):
            if ok >= c["n"]:
                break
            sg = slug(x["nama"])
            nama = f"{kat}/{sg}"
            if nama in kat_all:
                ok += 1
                continue
            try:
                if c["tipe"] == "model":
                    raw = os.path.join(RAW, kat, f"{sg}.glb")
                    unduh(x, raw)
                    tmp = raw + ".open.glb"  # buka kompresi Draco agar terbaca bpy & GLTFLoader tanpa DRACOLoader
                    if subprocess.run(["npx", "-y", "@gltf-transform/cli@4", "copy", raw, tmp], capture_output=True).returncode == 0:
                        os.replace(tmp, raw)
                    dst = os.path.join(OUT, kat, f"{sg}.glb")
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                    info = jalankan("model", raw, dst, {k: c[k] for k in ("tris", "ukuran", "rentang", "long_z") if k in c} | {"tex": 1024})
                elif c["tipe"] == "material":
                    raw = os.path.join(RAW, kat, f"{sg}.blend")
                    unduh(x, raw)
                    info = jalankan("tekstur", raw, os.path.join(OUT, kat, sg), {"tex": c["tex"]})
                else:
                    raw = os.path.join(RAW, kat, f"{sg}.exr")
                    unduh(x, raw)
                    info = jalankan("langit", raw, os.path.join(OUT, kat, f"{sg}.jpg"), {"w": c["tex"]})
            except Exception as e:  # noqa: BLE001
                print(f"  X {x['nama']}: {str(e)[:160]}")
                continue
            kat_all[nama] = dict(judul=x["nama"], pembuat=x["pembuat"], lisensi=x["lisensi"], id=x["id"], score=x["score"], kategori=kat, **info)
            simpan_katalog(kat_all)
            ok += 1
            print(f"  OK {nama}  score={x['score']:.0f}  {info}")
    simpan_katalog(kat_all)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "kandidat"
    arg = sys.argv[2:] or list(KATEGORI)
    if cmd == "kandidat":
        for k in arg:
            print("==", k)
            for x in kandidat(k):
                print(f"  {x['score']:>7.0f} {x['nama'][:44]:44} {x['lisensi']:13} {x['mb']:>5} MB  {x['pembuat']}")
    elif cmd == "bangun":
        bangun(arg)
    elif cmd == "katalog":
        simpan_katalog(muat_katalog())
    else:
        sys.exit(__doc__)

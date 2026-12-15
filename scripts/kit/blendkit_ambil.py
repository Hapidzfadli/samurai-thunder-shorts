#!/usr/bin/env python3
"""Ambil SATU aset Blendkit tertentu (berdasarkan assetBaseId) -> standarkan di Blender -> katalog.

  python3 scripts/kit/blendkit_ambil.py <kategori/slug> <assetBaseId> ['{"ukuran": {"panjang": 4.9}, "tris": 25000, "long_z": true}']

Pelengkap `blendkit_standar.py bangun` (yang memilih otomatis dari trending): dipakai bila video butuh
benda spesifik (sangkar burung, kursi plastik, skuter matic, …). Hasil & aturan lisensi sama:
public/models/kit/blendkit/<kategori>/<slug>.glb + KATALOG/CREDITS; aset royalty_free otomatis di-.gitignore.
API key: env BLENDKIT_API_KEY atau /root/.blendkit_key (JANGAN di repo). Aturan: rules/asset-blendkit.md
"""
import json
import os
import subprocess
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blendkit_get as B  # noqa: E402
import blendkit_standar as S  # noqa: E402


def cari_id(aid: str) -> dict:
    r = B.get(f"{B.API}/search/?query={urllib.parse.quote('asset_base_id:' + aid)}")["results"]
    if not r:
        sys.exit(f"aset {aid} tidak ditemukan")
    x = r[0]
    f = next((f for f in x["files"] if f["fileType"] in ("gltf", "glb")), None)
    if not f:
        sys.exit(f"{x['name']}: tidak ada versi glTF")
    if x.get("license") not in S.LISENSI_OK:
        sys.exit(f"{x['name']}: lisensi {x.get('license')} tidak diizinkan")
    return dict(id=x["assetBaseId"], nama=x["name"], score=x.get("score") or 0, lisensi=x["license"], pembuat=(x.get("author") or {}).get("fullName"), f=f)


def main() -> None:
    nama, aid = sys.argv[1], sys.argv[2]
    opt = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}
    opt.setdefault("tris", 12000)
    opt.setdefault("tex", 1024)
    x = cari_id(aid)
    raw = os.path.join(S.RAW, f"{nama}.glb")
    S.unduh(x, raw)
    tmp = raw + ".open.glb"  # buka kompresi Draco/Meshopt agar terbaca bpy
    if subprocess.run(["npx", "-y", "@gltf-transform/cli@4", "copy", raw, tmp], capture_output=True).returncode == 0:
        os.replace(tmp, raw)
    dst = os.path.join(S.OUT, f"{nama}.glb")
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    info = S.jalankan("model", raw, dst, opt)
    k = S.muat_katalog()
    k[nama] = dict(judul=x["nama"], pembuat=x["pembuat"], lisensi=x["lisensi"], id=x["id"], score=x["score"], kategori=nama.split("/")[0], **info)
    S.simpan_katalog(k)
    print(f"OK blendkit/{nama}  {x['nama']} ({x['lisensi']})  {info}")


if __name__ == "__main__":
    main()

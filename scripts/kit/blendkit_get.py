#!/usr/bin/env python3
"""Cari & unduh model 3D dari Blendkit (BlenderKit) sebagai .glb.

Contoh:
  python3 scripts/kit/blendkit_get.py cari "cartoon airplane"
  python3 scripts/kit/blendkit_get.py unduh "Cartoon Airplane" pesawat-kartun

API key dibaca dari env BLENDKIT_API_KEY atau file /root/.blendkit_key
(JANGAN simpan key di repo). Hasil: public/models/kit/blendkit/<nama>.glb
+ catatan lisensi/pembuat di public/models/kit/blendkit/CREDITS.json.
"""
import json
import os
import sys
import urllib.parse
import urllib.request
import uuid

API = "https://www.blendkit.com/api/v1"
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.environ.get("BK_OUT") or os.path.join(ROOT, "public", "models", "kit", "blendkit")


def key() -> str:
    k = os.environ.get("BLENDKIT_API_KEY")
    if not k and os.path.exists("/root/.blendkit_key"):
        k = open("/root/.blendkit_key").read().strip()
    return k or ""


def get(url: str, auth: bool = False) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "pzclip-kit/1.0"})
    if auth and key():
        req.add_header("Authorization", f"Bearer {key()}")
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def search(q: str, n: int = 12, free: bool = True) -> list:
    query = f"asset_type:model {'is_free:true ' if free else ''}{q}"
    d = get(f"{API}/search/?query={urllib.parse.quote(query)}&page_size={n}")
    return d.get("results", [])


def glb_url(r: dict) -> str | None:
    f = next((f for f in r["files"] if f["fileType"] in ("gltf", "glb")), None)
    if not f:
        return None
    d = get(f"{f['downloadUrl']}?scene_uuid={uuid.uuid4()}", auth=True)
    urls = [p["url"] for p in d.get("filePaths", [])] or [d["filePath"]]
    return urls[0]


def cmd_cari(q: str) -> None:
    for r in search(q):
        has = any(f["fileType"] in ("gltf", "glb") for f in r["files"])
        print(f"- {r['name']} | {'glb' if has else 'hanya .blend'} | {r.get('author', {}).get('fullName', '?')}")


def cmd_unduh(q: str, nama: str) -> None:
    res = search(q, 20)
    r = next((x for x in res if x["name"].lower() == q.lower()), res[0] if res else None)
    if not r:
        sys.exit("tidak ditemukan")
    url = glb_url(r)
    if not url:
        sys.exit(f"{r['name']}: tidak ada versi glTF (hanya .blend)")
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, f"{nama}.glb")
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "pzclip-kit/1.0"}), timeout=300) as s, open(dst, "wb") as o:
        o.write(s.read())
    # Blendkit sering memakai kompresi Draco: buka agar bisa dibaca Blender (bpy) & GLTFLoader tanpa DRACOLoader
    import subprocess
    tmp = dst + ".tmp.glb"
    if subprocess.run(["npx", "-y", "@gltf-transform/cli@4", "copy", dst, tmp], capture_output=True).returncode == 0:
        os.replace(tmp, dst)
    cred_p = os.path.join(OUT, "CREDITS.json")
    cred = json.load(open(cred_p)) if os.path.exists(cred_p) else {}
    cred[nama] = {"judul": r["name"], "pembuat": r.get("author", {}).get("fullName"), "lisensi": r.get("license"), "assetBaseId": r["assetBaseId"]}
    json.dump(cred, open(cred_p, "w"), indent=2, ensure_ascii=False)
    print(f"OK {dst} ({os.path.getsize(dst) / 1e6:.1f} MB) — {r['name']}")


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "cari":
        cmd_cari(" ".join(sys.argv[2:]))
    elif len(sys.argv) == 4 and sys.argv[1] == "unduh":
        cmd_unduh(sys.argv[2], sys.argv[3])
    else:
        print(__doc__)

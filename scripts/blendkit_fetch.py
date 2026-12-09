#!/usr/bin/env python3
"""CLI untuk mencari dan mengunduh aset 3D GLB dari Blendkit (blendkit.com),
lalu menormalisasi skala, tekstur, dan kompresi via blender/common/normalize_glb.py.
"""

import argparse
import json
import os
import shutil
import struct
import subprocess
import sys
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

API_BASE = "https://www.blendkit.com/api/v1"
USER_AGENT = "BlendkitClient/3.21"
REPO_ROOT = Path(__file__).resolve().parent.parent


def find_gltf_transform() -> str:
    found = shutil.which("gltf-transform")
    if found:
        return found
    fallback = Path("/tmp/kit-tools/node_modules/.bin/gltf-transform")
    if fallback.is_file():
        return str(fallback)
    raise SystemExit("ERROR: gltf-transform tidak ditemukan di PATH maupun /tmp/kit-tools/.")


def sanitize_glb_textures(glb_path: Path) -> None:
    raw = glb_path.read_bytes()
    if len(raw) < 28 or raw[:4] != b"glTF":
        return
    jlen, jtype = struct.unpack_from("<II", raw, 12)
    if jtype != 0x4E4F534A:
        return
    doc = json.loads(raw[20 : 20 + jlen].decode("utf-8"))
    textures = doc.get("textures")
    images = doc.get("images")
    if not isinstance(textures, list) or not images:
        return
    changed = False
    for tex in textures:
        if not isinstance(tex, dict):
            continue
        webp_src = (tex.get("extensions") or {}).get("EXT_texture_webp", {}).get("source")
        if tex.get("source") is None and webp_src is None:
            tex["source"] = 0
            changed = True
    if not changed:
        return
    new_json = json.dumps(doc, separators=(",", ":")).encode("utf-8")
    pad = (-len(new_json)) % 4
    new_json += b" " * pad
    tail = raw[20 + jlen :]
    total_len = 12 + 8 + len(new_json) + len(tail)
    header = struct.pack("<IIIIII", 0x46546C67, 2, total_len, len(new_json), 0x4E4F534A, 0)[:20]
    out = header[:12] + struct.pack("<II", len(new_json), 0x4E4F534A) + new_json + tail
    glb_path.write_bytes(out)


def load_api_key() -> str:
    env_key = os.environ.get("BLENDKIT_API_KEY", "").strip()
    if env_key:
        return env_key
    key_file = Path.home() / ".config" / "blendkit" / "api_key"
    if key_file.is_file():
        val = key_file.read_text(encoding="utf-8").strip()
        if val:
            return val
    raise SystemExit(
        "ERROR: Blendkit API key tidak ditemukan. Set BLENDKIT_API_KEY atau simpan di ~/.config/blendkit/api_key."
    )


def api_headers(key: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {key}",
        "Accept": "application/json",
        "User-Agent": USER_AGENT,
    }


def cmd_search(args, key: str) -> None:
    query = args.query
    if "asset_type:" not in query:
        query = f"{query} asset_type:model"
    if args.free and "is_free:" not in query:
        query = f"{query} is_free:true"
    qs = urllib.parse.urlencode({"query": query, "page_size": args.limit})
    req = urllib.request.Request(f"{API_BASE}/search/?{qs}", headers=api_headers(key))
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read())
    print(f"Total ditemukan: {data.get('count', 0)}")
    for item in data.get("results", []):
        dp = item.get("dictParameters") or {}
        has_glb = any(f.get("fileType") == "gltf" for f in item.get("files", []))
        dims = f"({dp.get('dimensionX', 0):.2f}, {dp.get('dimensionY', 0):.2f}, {dp.get('dimensionZ', 0):.2f})"
        print(
            f"- {item['id']} | {item['name']} | canDownload={item.get('canDownload')} "
            f"| lic={item.get('license')} | glb={has_glb} | faces={dp.get('faceCount')} | dim={dims}"
        )


def download_presigned_glb(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=120) as r:
        with open(dest, "wb") as f:
            while True:
                chunk = r.read(65536)
                if not chunk:
                    break
                f.write(chunk)


def update_manifest(manifest_path: Path, entry: dict) -> None:
    data = {"assets": []}
    if manifest_path.is_file():
        try:
            loaded = json.loads(manifest_path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict) and isinstance(loaded.get("assets"), list):
                data = loaded
        except Exception:
            pass
    assets = [a for a in data["assets"] if a.get("slug") != entry["slug"]]
    assets.append(entry)
    assets.sort(key=lambda a: a.get("slug", ""))
    manifest_path.write_text(json.dumps({"assets": assets}, indent=2) + "\n", encoding="utf-8")


def cmd_fetch(args, key: str) -> None:
    hdrs = api_headers(key)
    req = urllib.request.Request(f"{API_BASE}/assets/{args.asset_id}/", headers=hdrs)
    with urllib.request.urlopen(req, timeout=20) as r:
        asset = json.loads(r.read())

    fobj = next((f for f in asset.get("files", []) if f.get("fileType") == "gltf"), None)
    if not fobj or not fobj.get("downloadUrl"):
        raise SystemExit(f"ERROR: Aset {args.asset_id} tidak memiliki berkas glTF/GLB.")

    dl_url = fobj["downloadUrl"]
    sep = "&" if "?" in dl_url else "?"
    resolve_req = urllib.request.Request(f"{dl_url}{sep}scene_uuid={uuid.uuid4()}", headers=hdrs)
    with urllib.request.urlopen(resolve_req, timeout=20) as r:
        resolved = json.loads(r.read())

    file_url = resolved.get("filePath")
    if not file_url:
        raise SystemExit(f"ERROR: Gagal mendapatkan URL unduhan untuk {args.asset_id} ({asset.get('name')}).")

    out_dir = Path(args.out_dir)
    if not out_dir.is_absolute():
        out_dir = REPO_ROOT / out_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    out_glb = out_dir / f"{args.slug}.glb"
    tmp_raw = Path(f"/tmp/bk_raw_{args.slug}.glb")
    tmp_plain = Path(f"/tmp/bk_plain_{args.slug}.glb")
    tmp_bl = Path(f"/tmp/bk_bl_{args.slug}.glb")
    norm_script = REPO_ROOT / "blender" / "common" / "normalize_glb.py"
    gt = find_gltf_transform()

    try:
        download_presigned_glb(file_url, tmp_raw)
        sanitize_glb_textures(tmp_raw)
        dec_proc = subprocess.run([gt, "copy", str(tmp_raw), str(tmp_plain)], capture_output=True, text=True)
        if dec_proc.returncode != 0:
            raise SystemExit(
                f"ERROR gltf-transform copy gagal pada {args.slug} (rc={dec_proc.returncode}):\n{dec_proc.stdout}\n{dec_proc.stderr}"
            )
        cmd = [
            "blender",
            "--background",
            "--python-exit-code",
            "1",
            "--python",
            str(norm_script),
            "--",
            str(tmp_plain),
            str(tmp_bl),
            "--max-tex",
            str(args.max_tex),
            "--max-tris",
            str(args.max_tris),
            "--target-height",
            str(args.target_height),
            "--target-max-dim",
            str(args.target_max_dim),
        ]
        norm_env = {k: v for k, v in os.environ.items() if not k.startswith("PYENV_")}
        norm_env["PATH"] = ":".join(
            p for p in norm_env.get("PATH", "").split(":") if "/pyenv/" not in p
        )
        proc = subprocess.run(cmd, capture_output=True, text=True, env=norm_env)
        if proc.returncode != 0:
            raise SystemExit(
                f"ERROR Blender gagal memproses {args.slug} (rc={proc.returncode}):\n{proc.stdout}\n{proc.stderr}"
            )
        norm_line = next((ln for ln in proc.stdout.splitlines() if ln.startswith("NORM_JSON:")), None)
        if not norm_line:
            raise SystemExit(f"ERROR Output NORM_JSON tidak ditemukan untuk {args.slug}:\n{proc.stdout}")
        norm = json.loads(norm_line.split("NORM_JSON:", 1)[1])

        enc_proc = subprocess.run([gt, "draco", str(tmp_bl), str(out_glb)], capture_output=True, text=True)
        if enc_proc.returncode != 0:
            raise SystemExit(
                f"ERROR gltf-transform draco gagal pada {args.slug} (rc={enc_proc.returncode}):\n{enc_proc.stdout}\n{enc_proc.stderr}"
            )
        final_bytes = out_glb.stat().st_size
    finally:
        for tp in (tmp_raw, tmp_plain, tmp_bl):
            if tp.exists():
                tp.unlink()

    rel_path = os.path.relpath(out_glb, REPO_ROOT / "public").replace("\\", "/")
    entry = {
        "slug": args.slug,
        "id": asset["id"],
        "name": asset["name"],
        "license": asset.get("license", "royalty_free"),
        "dimensions_three_m": norm["dimensions_three_m"],
        "triangles": norm["triangles"],
        "size_kb": round(final_bytes / 1024.0, 1),
        "path": rel_path,
    }
    update_manifest(out_dir / "manifest.json", entry)
    print(f"OK {args.slug}: {entry['size_kb']} KB, {entry['triangles']} tris, dim={entry['dimensions_three_m']} -> {rel_path}")


def main() -> None:
    p = argparse.ArgumentParser(description="Blendkit CLI searcher & GLB fetcher/normalizer.")
    sub = p.add_subparsers(dest="cmd", required=True)

    ps = sub.add_parser("search", help="Cari aset di Blendkit")
    ps.add_argument("query")
    ps.add_argument("--limit", type=int, default=10)
    ps.add_argument("--free", action="store_true")

    pf = sub.add_parser("fetch", help="Unduh dan normalisasi satu aset GLB ke public/models/blendkit/")
    pf.add_argument("asset_id")
    pf.add_argument("--slug", required=True)
    pf.add_argument("--out-dir", default="public/models/blendkit")
    pf.add_argument("--max-tex", type=int, default=512)
    pf.add_argument("--max-tris", type=int, default=8000)
    pf.add_argument("--target-height", type=float, default=0.0)
    pf.add_argument("--target-max-dim", type=float, default=0.0)

    args = p.parse_args()
    key = load_api_key()
    if args.cmd == "search":
        cmd_search(args, key)
    elif args.cmd == "fetch":
        cmd_fetch(args, key)


if __name__ == "__main__":
    main()

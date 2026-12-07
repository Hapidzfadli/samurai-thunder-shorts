"""Standarkan aset Blendkit (BlenderKit) dengan Blender (bpy) -> aset siap pakai Remotion/Three.js.

Dipanggil per aset oleh scripts/kit/blendkit_standar.py (satu proses bpy per aset):
  python3 blender/common/standarkan_aset.py model   <in.glb>   <out.glb> '<json opsi>'
  python3 blender/common/standarkan_aset.py tekstur <in.blend> <out_dir> '<json opsi>'
  python3 blender/common/standarkan_aset.py langit  <in.blend> <out.jpg> '<json opsi>'

STANDAR MODEL (lihat rules/asset-blendkit.md): satuan meter, sumbu-Y ke atas, titik dasar di tengah-bawah,
sumbu terpanjang kendaraan/rel sejajar Z, segitiga <= batas kategori, tekstur <= 1024 px, tanpa Draco,
ekstensi material rusak (clearcoat/ior/specular) dibuang agar bodi tidak putih cermin.
"""
import json
import os
import struct
import sys

import bpy
import mathutils


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def meshes():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def bbox(objs=None):
    bpy.context.view_layer.update()
    mn = mathutils.Vector((1e9,) * 3)
    mx = -mn
    for o in objs or meshes():
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            mn = mathutils.Vector(map(min, mn, w))
            mx = mathutils.Vector(map(max, mx, w))
    return mn, mx


def tris():
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes())


def _dec_pass(target):
    tot = tris()
    r = max(0.01, target / tot)
    for o in meshes():
        if o.data.users > 1:
            o.data = o.data.copy()
        m = o.modifiers.new("dec", "DECIMATE")
        m.ratio = r
        m.use_collapse_triangulate = True
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
            bpy.ops.object.modifier_apply(modifier="dec")


def decimate(target):
    """Decimate multi-pass: mesh dengan banyak sisi terpisah (jendela, panel) berhenti jauh dari target pada satu pass."""
    for _ in range(5):
        if tris() <= target * 1.1:
            return
        _dec_pass(target)
    if tris() > target * 1.6:
        raise SystemExit(f"segitiga {tris()} masih > 1,6x batas {target}: aset ditolak")


def shrink_images(mx):
    for im in bpy.data.images:
        if im.size[0] > mx or im.size[1] > mx:
            k = mx / max(im.size)
            im.scale(max(1, int(im.size[0] * k)), max(1, int(im.size[1] * k)))
            im.pack()


def strip_extensions(path):
    """buang ekstensi material glTF yang sering rusak pada aset Blendkit"""
    data = open(path, "rb").read()
    jl = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + jl])
    rest = data[20 + jl:]
    for m in js.get("materials", []):
        # gaya ilustrasi tanpa IBL kuat: metalness penuh tampil hitam di Three.js -> batasi (standar PZClip)
        pb = m.setdefault("pbrMetallicRoughness", {})
        pb["metallicFactor"] = min(pb.get("metallicFactor", 1.0), 0.45)
        # kaca "transmission" tampil hitam di Three.js tanpa pass transmisi: ganti jadi kaca transparan biasa
        if "KHR_materials_transmission" in m.get("extensions", {}):
            m["alphaMode"] = "BLEND"
            bc = pb.get("baseColorFactor", [1, 1, 1, 1])
            pb["baseColorFactor"] = [bc[0], bc[1], bc[2], 0.35]
            pb["metallicFactor"] = 0.0
            pb["roughnessFactor"] = 0.05
        for ext in ("KHR_materials_clearcoat", "KHR_materials_ior", "KHR_materials_specular", "KHR_materials_sheen", "KHR_materials_transmission", "KHR_materials_volume"):
            m.get("extensions", {}).pop(ext, None)
        if not m.get("extensions"):
            m.pop("extensions", None)
    js["extensionsUsed"] = [e for e in js.get("extensionsUsed", []) if e not in ("KHR_materials_clearcoat", "KHR_materials_ior", "KHR_materials_specular", "KHR_materials_sheen", "KHR_materials_transmission", "KHR_materials_volume")]
    jb = json.dumps(js, separators=(",", ":")).encode()
    jb += b" " * ((4 - len(jb) % 4) % 4)
    open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(jb) + len(rest)) + struct.pack("<II", len(jb), 0x4E4F534A) + jb + rest)


def model(src, dst, o):
    reset()
    bpy.ops.import_scene.gltf(filepath=src)
    for ob in list(bpy.context.scene.objects):  # buang kamera/lampu bawaan aset
        if ob.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(ob)
    nm = len([m for m in bpy.data.materials if m.users])
    if nm > o.get("mat", 60):  # terlalu banyak material = terlalu banyak draw call untuk 60 fps
        raise SystemExit(f"{nm} material > batas {o.get('mat', 60)}: aset ditolak")
    decimate(o.get("tris", 20000))
    shrink_images(o.get("tex", 1024))
    root = bpy.data.objects.new("root", None)
    bpy.context.scene.collection.objects.link(root)
    for ob in bpy.context.scene.objects:
        if ob.parent is None and ob is not root:
            ob.parent = root
    mn, mx = bbox()
    d = mx - mn
    # orientasi: sumbu terpanjang (horizontal) sejajar Z-glTF = -Y Blender
    if o.get("long_z") and d.x > d.y:
        root.rotation_euler.z = 1.5707963
        mn, mx = bbox()
        d = mx - mn
    # skala ke ukuran nyata: pertahankan ukuran asli bila masuk rentang wajar kategori (aset Blendkit umumnya sudah meter),
    # selain itu normalkan ke ukuran nominal
    k = 1.0
    asli = None
    sp = o.get("ukuran")  # {"panjang": 4.5} | {"lebar": 9} | {"tinggi": 3}
    if sp:
        kind, val = next(iter(sp.items()))
        ref = {"panjang": max(d.x, d.y), "lebar": max(d.x, d.y), "tinggi": d.z}[kind]
        rg = o.get("rentang")
        asli = round(ref, 2)
        if rg and rg[0] <= ref <= rg[1]:
            k = 1.0
        else:
            k = val / ref if ref > 1e-6 else 1.0
            if k > 8 or k < 0.12:  # ukuran asli jauh dari wajar untuk kategori ini: kemungkinan salah kategori / skala rusak
                raise SystemExit(f"ukuran asli {ref:.2f} m tidak wajar untuk kategori (butuh skala {k:.2f}x): aset ditolak")
    root.scale = (k, k, k)
    mn, mx = bbox()
    ctr = (mn + mx) / 2
    root.location = (root.location.x - ctr.x, root.location.y - ctr.y, root.location.z - mn.z)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_image_format="JPEG", export_jpeg_quality=85, export_apply=True, export_yup=True)
    strip_extensions(dst)
    mn, mx = bbox()
    g = mx - mn  # Blender: x lebar, y panjang(Z-gltf), z tinggi
    print(json.dumps({"tris": tris(), "dim": [round(g.x, 2), round(g.z, 2), round(g.y, 2)], "kb": os.path.getsize(dst) // 1024, "ukuran_asli": asli, "skala": round(k, 3)}))


CLASS = (("albedo", "albedo"), ("diffuse", "albedo"), ("diff", "albedo"), ("basecolor", "albedo"), ("color", "albedo"), ("rough", "rough"), ("nor_gl", "normal"), ("normal", "normal"), ("_nor", "normal"), ("metal", "metal"), ("displace", "disp"), ("disp", "disp"), ("height", "disp"), ("_ao", "ao"))


def tekstur(src, outdir, o):
    bpy.ops.wm.open_mainfile(filepath=src)
    os.makedirs(outdir, exist_ok=True)
    px = o.get("tex", 1024)
    done = {}
    for im in bpy.data.images:
        n = im.name.lower()
        kind = next((v for k, v in CLASS if k in n), None)
        if not kind or kind in done or im.size[0] == 0:
            continue
        if kind == "ao":
            continue
        if max(im.size) > px:
            k = px / max(im.size)
            im.scale(int(im.size[0] * k), int(im.size[1] * k))
        im.file_format = "JPEG"
        p = os.path.join(outdir, f"{kind}.jpg")
        sc = bpy.context.scene
        sc.render.image_settings.file_format = "JPEG"
        sc.render.image_settings.quality = 88
        sc.view_settings.view_transform = "Standard"
        im.save_render(p, scene=sc)
        done[kind] = f"{kind}.jpg"
    print(json.dumps({"maps": done, "px": px}))


def langit(src, dst, o):
    """HDRI Blendkit = berkas OpenEXR equirectangular -> panorama JPG sRGB (AgX) untuk kubah langit"""
    reset()
    p = src
    if not src.lower().endswith(".exr"):
        import shutil
        p = src + ".exr"
        shutil.copy(src, p)
    im = bpy.data.images.load(p)
    w = o.get("w", 2048)
    im.scale(w, w // 2)
    sc = bpy.context.scene
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 90
    sc.view_settings.view_transform = "AgX"
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save_render(dst, scene=sc)
    print(json.dumps({"px": [w, w // 2], "kb": os.path.getsize(dst) // 1024}))


if __name__ == "__main__":
    mode, a, b = sys.argv[1], sys.argv[2], sys.argv[3]
    opt = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
    {"model": model, "tekstur": tekstur, "langit": langit}[mode](a, b, opt)

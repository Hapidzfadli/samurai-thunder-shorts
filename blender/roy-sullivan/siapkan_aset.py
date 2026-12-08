"""Siapkan aset "DIA TERSAMBAR PETIR 7 KALI" (Roy Sullivan) dari BlenderKit + buatan sendiri.

Jalankan (bpy sebagai modul Python):
  BK_OUT=/tmp/bk/cand python3 scripts/kit/blendkit_get.py unduh "<judul>" <nama>   # unduh mentah dulu
  python3 blender/roy-sullivan/siapkan_aset.py /tmp/bk/cand

Untuk tiap aset: kurangi poligon (decimate), kecilkan tekstur, ubah warna sesuai cerita,
taruh titik dasar di tengah-bawah, skala ke ukuran nyata (meter), ekspor .glb tanpa Draco
ke public/models/kit/roy/. Menara pengawas & trafo dibuat prosedural (tak ada versi gratis yang pas).
"""
import math
import os
import sys

import bpy
import mathutils
import numpy as np

SRC = sys.argv[-1] if len(sys.argv) > 1 and os.path.isdir(sys.argv[-1]) else "/tmp/bk/cand"
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "public", "models", "kit", "roy")
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load(name):
    reset()
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, f"{name}.glb"))


def meshes():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def bbox(objs=None):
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


def decimate(target, only=None):
    """kurangi segitiga total ke ±target (proporsional per objek)"""
    obs = [o for o in meshes() if only is None or only(o)]
    tot = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)
    if tot <= target:
        return
    r = max(0.02, target / tot)
    for o in obs:
        if o.data.users > 1:
            o.data = o.data.copy()
        m = o.modifiers.new("dec", "DECIMATE")
        m.ratio = r
        m.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = o
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
            bpy.ops.object.modifier_apply(modifier="dec")


def shrink_images(mx=1024):
    for im in bpy.data.images:
        if im.size[0] > mx or im.size[1] > mx:
            k = mx / max(im.size)
            im.scale(max(1, int(im.size[0] * k)), max(1, int(im.size[1] * k)))
            im.pack()


def tint_image(im, rgb, light_only=0.55):
    """warnai ulang piksel terang & tak jenuh (cat putih) ke `rgb`, jaga gelap-terangnya"""
    px = np.array(im.pixels[:], dtype=np.float32).reshape(-1, 4)
    c = px[:, :3]
    lum = c @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    sat = c.max(1) - c.min(1)
    m = (lum > light_only) & (sat < 0.12)
    k = (lum[m] / max(1e-3, float(np.median(lum[m])) if m.any() else 1))[:, None]
    c[m] = np.clip(np.array(rgb, dtype=np.float32)[None] * k, 0, 1)
    px[:, :3] = c
    # tulis ke PNG baru lalu pasang ulang (pixel hasil edit pada gambar yang sudah "packed" tidak ikut terekspor)
    tmp = bpy.data.images.new(im.name + "_tint", im.size[0], im.size[1], alpha=True)
    tmp.pixels[:] = px.ravel()
    path = os.path.join("/tmp", f"{bpy.path.clean_name(im.name)}_tint.png")
    tmp.filepath_raw = path
    tmp.file_format = "PNG"
    tmp.save()
    new = bpy.data.images.load(path)
    new.pack()
    for m in bpy.data.materials:
        if m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image == im:
                    n.image = new


def base_color(mat, rgb):
    if not mat or not mat.use_nodes:
        return
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            n.inputs["Base Color"].default_value = (*rgb, 1)
            for l in list(n.inputs["Base Color"].links):
                mat.node_tree.links.remove(l)


def normalize(height=None, length=None, axis_len=1):
    """titik dasar di tengah-bawah, skala ke tinggi/panjang nyata (m)"""
    root = bpy.data.objects.new("root", None)
    bpy.context.scene.collection.objects.link(root)
    for o in bpy.context.scene.objects:
        if o.parent is None and o is not root:
            o.parent = root
    mn, mx = bbox()
    d = mx - mn
    k = 1.0
    if height:
        k = height / d.z
    elif length:
        k = length / d[axis_len]
    ctr = (mn + mx) / 2
    root.scale = (k, k, k)
    root.location = (-ctr.x * k, -ctr.y * k, -mn.z * k)


def export(name):
    dst = os.path.join(OUT, f"{name}.glb")
    bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_image_format="AUTO", export_apply=True, export_yup=True)
    glb_material(name, "*")
    mn, mx = bbox()
    print(f"OK {name}: {tris() // 1000}k segitiga, {os.path.getsize(dst) / 1e6:.1f} MB, ukuran {(mx - mn).x:.1f}x{(mx - mn).y:.1f}x{(mx - mn).z:.1f} m")


def glb_material(name, prefix, rgb=None, metal=None, rough=None):
    """ubah faktor material glTF langsung di file .glb (baseColorFactor dikalikan tekstur)"""
    import json
    import struct
    path = os.path.join(OUT, f"{name}.glb")
    data = open(path, "rb").read()
    jl = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + jl])
    rest = data[20 + jl:]
    for m in js.get("materials", []):
        if m.get("name", "").startswith(prefix):
            pb = m.setdefault("pbrMetallicRoughness", {})
            if rgb is not None:
                pb["baseColorFactor"] = [*rgb, 1.0]
            if metal is not None:
                pb["metallicFactor"] = metal
            if rough is not None:
                pb["roughnessFactor"] = rough
        if m.get("name", "").startswith(prefix) or prefix == "*":
            # ekstensi bawaan beberapa aset BlenderKit rusak (IOR 0, specular tint 2 → bodi putih cermin)
            for ext in ("KHR_materials_clearcoat", "KHR_materials_ior", "KHR_materials_specular"):
                m.get("extensions", {}).pop(ext, None)
    jb = json.dumps(js, separators=(",", ":")).encode()
    jb += b" " * ((4 - len(jb) % 4) % 4)
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(jb) + len(rest)) + struct.pack("<II", len(jb), 0x4E4F534A) + jb + rest
    open(path, "wb").write(out)


def mat(name, rgb, rough=0.8, metal=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    return m


def box(name, size, loc, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    o.data.materials.append(m)
    bpy.ops.object.transform_apply(scale=True)
    return o


def srgb(h):
    h = h.lstrip("#")
    return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))


# ------------------------------------------------------------------ aset BlenderKit
def beruang():
    load("beruang")
    for o in meshes():
        for s in o.material_slots:
            if s.material and s.material.name.startswith(("BearBrown", "BearRed", "BearBlack_unique")):
                base_color(s.material, srgb("#2b2522"))   # beruang hitam Virginia
            if s.material and s.material.name.startswith("BearBlack") and "unique" not in s.material.name:
                base_color(s.material, srgb("#a08a6e"))   # moncong cokelat muda
    normalize(height=1.15)
    export("beruang")


def truk():
    load("truk-ramcharger")
    shrink_images(1024)
    decimate(60000)
    normalize(length=4.6)
    export("truk")
    glb_material("truk", "Body", rgb=srgb("#5d7d50"), metal=0.15, rough=0.55)  # hijau dinas taman nasional, cat tidak mengilap cermin


def kabin():
    load("kabin-hutan")
    shrink_images(512)
    decimate(45000)
    normalize(height=7.0)
    export("rumah")


def pinus():
    load("pinus")
    shrink_images(1024)
    decimate(9000, only=lambda o: any(s.material and s.material.name.startswith("pine_bark") for s in o.material_slots))
    normalize(height=18)
    export("pinus")


def tiang():
    load("tiang-listrik")
    for o in list(meshes()):  # buang kabel panjang
        mn, mx = bbox([o])
        d = mx - mn
        if max(d.x, d.y) > 5.5:
            bpy.data.objects.remove(o)
    shrink_images(512)
    decimate(20000)
    mn, mx = bbox()
    # trafo tabung abu-abu + tutup (tambahan sendiri)
    g = mat("trafo", srgb("#8b9196"), 0.45, 0.6)
    top = mx.z
    bpy.ops.mesh.primitive_cylinder_add(radius=0.38, depth=1.1, location=((mn.x + mx.x) / 2 + 0.55, (mn.y + mx.y) / 2, top * 0.72))
    t = bpy.context.object
    t.data.materials.append(g)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.42, depth=0.08, location=(t.location.x, t.location.y, t.location.z + 0.58))
    bpy.context.object.data.materials.append(g)
    normalize(height=11)
    export("tiang-trafo")


def kaleng():
    load("kaleng")
    shrink_images(1024)
    normalize(height=0.34)
    export("kaleng")


def pancing():
    load("pancing")
    shrink_images(512)
    normalize(length=2.3)
    export("pancing")


def batu():
    load("batu")
    shrink_images(1024)
    decimate(15000)
    normalize()
    export("batu")


# ------------------------------------------------------------------ buatan sendiri (CC0 / milik sendiri)
KENNEY = os.path.join(ROOT, "public", "models", "kit", "kenney")


def truk_kenney():
    """pikap Kenney Car Kit (CC0) → truk ranger: skala nyata, sedikit digelapkan ke hijau zaitun"""
    reset()
    bpy.ops.import_scene.gltf(filepath=os.path.join(KENNEY, "car-kit", "truck.glb"))
    normalize(length=4.8)
    export("truk")
    glb_material("truk", "", rgb=(0.62, 0.78, 0.55))


def ellip(name, loc, scale, m, sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    o.data.materials.append(m)
    bpy.ops.object.shade_flat()
    return o


def beruang_low():
    """beruang hitam low-poly (dibuat dari primitif): kepala ke -Y Blender (= +Z three)"""
    reset()
    bulu = mat("bulu", srgb("#2b2522"), 0.95)
    moncong = mat("moncong", srgb("#a08a6e"), 0.9)
    hitam = mat("mata", srgb("#0c0a0a"), 0.3)
    ellip("badan", (0, 0.1, 0.72), (0.42, 0.78, 0.42), bulu)
    ellip("punuk", (0, 0.35, 0.95), (0.36, 0.42, 0.28), bulu)
    ellip("pantat", (0, 0.62, 0.7), (0.38, 0.32, 0.36), bulu)
    ellip("kepala", (0, -0.72, 0.92), (0.27, 0.3, 0.25), bulu)
    ellip("moncong", (0, -1.0, 0.86), (0.13, 0.14, 0.1), moncong)
    ellip("hidung", (0, -1.13, 0.9), (0.05, 0.04, 0.035), hitam, 1)
    for sx in (-1, 1):
        ellip("telinga", (sx * 0.17, -0.66, 1.15), (0.08, 0.05, 0.08), bulu, 1)
        ellip("mata", (sx * 0.11, -0.93, 0.99), (0.03, 0.02, 0.03), hitam, 1)
        for sy in (-0.42, 0.55):
            bpy.ops.mesh.primitive_cylinder_add(vertices=7, radius=0.12, depth=0.62, location=(sx * 0.22, sy, 0.33))
            o = bpy.context.object
            o.data.materials.append(bulu)
            bpy.ops.object.shade_flat()
            ellip("kaki", (sx * 0.22, sy - 0.05, 0.05), (0.13, 0.17, 0.06), bulu, 1)
    normalize(height=1.1)
    export("beruang")


def tiang_kayu():
    """tiang listrik kayu + palang + isolator + trafo (sisi -X, setinggi ±7,8 m)"""
    reset()
    kayu = mat("kayu_tiang", srgb("#6a5038"), 0.9)
    besi = mat("trafo", srgb("#8b9196"), 0.45, 0.6)
    kaca = mat("isolator", srgb("#5c8a6a"), 0.3)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.15, depth=11, location=(0, 0, 5.5))
    bpy.context.object.data.materials.append(kayu)
    box("palang", (2.6, 0.14, 0.14), (0, 0, 10.2), kayu)
    for x in (-1.15, -0.4, 0.4, 1.15):
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.06, depth=0.2, location=(x, 0, 10.37))
        bpy.context.object.data.materials.append(kaca)
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.36, depth=1.0, location=(-0.55, 0, 7.8))
    bpy.context.object.data.materials.append(besi)
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.4, depth=0.07, location=(-0.55, 0, 8.33))
    bpy.context.object.data.materials.append(besi)
    box("braket", (0.4, 0.1, 0.1), (-0.25, 0, 7.6), besi)
    normalize()
    export("tiang-trafo")


def pancing_low():
    """joran pancing meruncing + gulungan + pegangan gabus (panjang 2,3 m sepanjang Y)"""
    reset()
    joran = mat("joran", srgb("#2a4a8a"), 0.4, 0.2)
    gabus = mat("gabus", srgb("#b08a5a"), 0.9)
    besi = mat("gulungan", srgb("#b8bcc4"), 0.35, 0.8)
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.022, radius2=0.004, depth=1.9, location=(0, 0.2, 0), rotation=(-math.pi / 2, 0, 0))
    bpy.context.object.data.materials.append(joran)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.028, depth=0.42, location=(0, -0.95, 0), rotation=(math.pi / 2, 0, 0))
    bpy.context.object.data.materials.append(gabus)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.06, depth=0.05, location=(0, -0.62, -0.07), rotation=(0, math.pi / 2, 0))
    bpy.context.object.data.materials.append(besi)
    normalize(length=2.3)
    export("pancing")

def menara():
    """menara pengawas kebakaran kayu (gaya 1940-an): 4 kaki miring, palang silang, kabin berjendela, atap limas"""
    reset()
    kayu = mat("kayu", srgb("#7a5634"), 0.85)
    kayu2 = mat("kayu_gelap", srgb("#5a3d24"), 0.9)
    kaca = mat("kaca", srgb("#9cc4d8"), 0.15, 0.0)
    atap = mat("atap", srgb("#4a4f57"), 0.6, 0.3)
    H, b, t = 11.0, 2.6, 1.6

    def beam(p0, p1, r, m):
        p0, p1 = mathutils.Vector(p0), mathutils.Vector(p1)
        d = p1 - p0
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=r, depth=d.length, location=(p0 + p1) / 2, rotation=d.to_track_quat("Z", "Y").to_euler())
        bpy.context.object.data.materials.append(m)

    corner = lambda sx, sy, z: (sx * (b + (t - b) * z / H), sy * (b + (t - b) * z / H), z)
    C = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for sx, sy in C:
        beam(corner(sx, sy, 0), corner(sx, sy, H), 0.13, kayu)
    lv = [0.3, 3.0, 5.7, 8.4, H - 0.1]
    for k in range(4):
        (ax, ay), (bx, by) = C[k], C[(k + 1) % 4]
        for z in lv[1:]:
            beam(corner(ax, ay, z), corner(bx, by, z), 0.08, kayu2)
        for z0, z1 in zip(lv[:-1], lv[1:]):
            beam(corner(ax, ay, z0), corner(bx, by, z1), 0.05, kayu2)
            beam(corner(bx, by, z0), corner(ax, ay, z1), 0.05, kayu2)
    # lantai + kabin
    box("lantai", (4.4, 4.4, 0.25), (0, 0, H), kayu2)
    box("dinding_bawah", (4.0, 4.0, 1.1), (0, 0, H + 0.68), kayu)
    for ang in range(4):
        r = ang * math.pi / 2
        box("kaca", (0.06, 3.7, 1.25), (math.cos(r) * 1.97, math.sin(r) * 1.97, H + 1.85), kaca, rot=(0, 0, r))
        for k in (-1.85, -0.62, 0.62, 1.85):
            box("tiang_jendela", (0.12, 0.12, 1.3), (math.cos(r) * 2.0 - math.sin(r) * k, math.sin(r) * 2.0 + math.cos(r) * k, H + 1.85), kayu)
    box("plafon", (4.2, 4.2, 0.15), (0, 0, H + 2.55), kayu2)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=3.6, radius2=0.1, depth=1.6, location=(0, 0, H + 3.4), rotation=(0, 0, math.pi / 4))
    bpy.context.object.data.materials.append(atap)
    normalize()
    export("menara")


if __name__ == "__main__":
    only = os.environ.get("ONLY")
    # aset BlenderKit "royalty_free" (beruang, truk, pinus, tiang, pancing) TIDAK dipakai: repo publik → diganti CC0/buatan sendiri
    for fn in (menara, beruang_low, truk_kenney, kabin, tiang_kayu, kaleng, pancing_low, batu):
        if only and fn.__name__ not in only.split(","):
            continue
        try:
            fn()
        except Exception as e:  # lanjutkan aset lain
            print(f"GAGAL {fn.__name__}: {e}")

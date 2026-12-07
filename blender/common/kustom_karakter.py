"""Kustomisasi karakter Blendkit di Blender (bpy): warnai ulang pakaian lewat tekstur + tambah aksesori (kacamata, headphone, topi).

  python3 blender/common/kustom_karakter.py <in.glb> <out.glb> '<json resep>'
Resep: {"tris": 30000, "tex": 1024, "baju": [r,g,b] | null, "aksesori": ["kacamata","headphone"]}

BATAS (karakter hasil scan/foto seperti "Andrew"): satu mesh + satu tekstur -> pakaian hanya bisa diwarnai ulang, bukan diganti bentuk;
tanpa kerangka -> pose statis (cocok sebagai figuran/pejalan). Untuk tokoh beranimasi pakai karakter ber-rig atau karakter 2D kita.
"""
import json
import math
import sys

import bpy
import mathutils
import numpy as np

sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
import standarkan_aset as A  # noqa: E402


def tint_light_pixels(im, rgb, lum_min=0.5, sat_max=0.07):
    """warnai ulang piksel terang & tak jenuh (kain putih/abu) ke `rgb`, jaga gelap-terang (lipatan)"""
    px = np.array(im.pixels[:], dtype=np.float32).reshape(-1, 4)
    c = px[:, :3]
    lum = c @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    sat = c.max(1) - c.min(1)
    warm = (c[:, 0] - c[:, 2]) > 0.05  # kulit = hangat (R jauh di atas B): jangan diwarnai
    m = (lum > lum_min) & (sat < sat_max) & ~warm
    med = float(np.median(lum[m])) if m.any() else 1.0
    k = np.clip(lum[m] / max(1e-3, med), 0.35, 1.4)[:, None]
    c[m] = np.clip(np.array(rgb, dtype=np.float32)[None] * k, 0, 1)
    px[:, :3] = c
    im.pixels[:] = px.ravel()
    im.pack()
    return int(m.sum()), len(m)


def mat(name, rgb, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


def head_info():
    """kepala = 13% teratas badan: pusat (x,y), setengah-lebar, tinggi dasar"""
    mn, mx = A.bbox()
    h = mx.z - mn.z
    pts = []
    for o in A.meshes():
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            if w.z > mx.z - 0.13 * h:
                pts.append((w.x, w.y, w.z))
    p = np.array(pts)
    return dict(cx=float(np.median(p[:, 0])), cy=float(np.median(p[:, 1])), top=float(mx.z), hw=float((np.percentile(p[:, 0], 95) - np.percentile(p[:, 0], 5)) / 2), hd=float((np.percentile(p[:, 1], 95) - np.percentile(p[:, 1], 5)) / 2), h=float(h))


def torus(name, loc, major, minor, rot, m):
    bpy.ops.mesh.primitive_torus_add(location=loc, rotation=rot, major_radius=major, minor_radius=minor, major_segments=24, minor_segments=8)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(m)
    return o


def cyl(name, loc, r, depth, rot, m):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, radius=r, depth=depth, rotation=rot, vertices=16)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(m)
    return o


def kacamata(hi, front_sign):
    m = mat("bingkai", (0.02, 0.02, 0.025), 0.4)
    ez = hi["top"] - 0.105 * hi["h"] * 0.9  # tinggi mata ≈ 10% di bawah puncak kepala
    fy = hi["cy"] + front_sign * (hi["hd"] * 0.95)
    r = hi["hw"] * 0.36
    for s in (-1, 1):
        torus(f"lensa{s}", (hi["cx"] + s * hi["hw"] * 0.42, fy, ez), r, r * 0.09, (math.pi / 2, 0, 0), m)
        cyl(f"gagang{s}", (hi["cx"] + s * hi["hw"] * 0.98, fy - front_sign * hi["hd"] * 0.9, ez), r * 0.07, hi["hd"] * 1.8, (math.pi / 2, 0, 0), m)
    cyl("jembatan", (hi["cx"], fy, ez), r * 0.08, hi["hw"] * 0.34, (0, math.pi / 2, 0), m)


def headphone(hi, front_sign):
    m = mat("headphone", (0.05, 0.05, 0.06), 0.35, 0.2)
    zc = hi["top"] - 0.6 * hi["hd"]
    # busur di atas kepala
    torus("busur", (hi["cx"], hi["cy"], zc), hi["hw"] * 1.12, hi["hw"] * 0.07, (0, math.pi / 2, math.pi / 2), m)
    for s in (-1, 1):
        cyl(f"cup{s}", (hi["cx"] + s * hi["hw"] * 1.12, hi["cy"], zc - hi["hw"] * 0.5), hi["hw"] * 0.42, hi["hw"] * 0.34, (0, math.pi / 2, 0), m)


def topi(hi, front_sign):
    m = mat("topi", (0.06, 0.06, 0.07), 0.8)
    cyl("topi", (hi["cx"], hi["cy"], hi["top"] - hi["hw"] * 0.22), hi["hw"] * 1.12, hi["hw"] * 0.7, (0, 0, 0), m)
    cyl("lidah", (hi["cx"], hi["cy"] + front_sign * hi["hd"] * 1.1, hi["top"] - hi["hw"] * 0.5), hi["hw"] * 0.7, hi["hw"] * 0.08, (0, 0, 0), m)


def kustom(src, dst, rc):
    A.reset()
    bpy.ops.import_scene.gltf(filepath=src)
    for ob in list(bpy.context.scene.objects):
        if ob.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(ob)
    A.decimate(rc.get("tris", 30000))
    A.shrink_images(rc.get("tex", 1024))
    info = {}
    if rc.get("baju"):
        for im in bpy.data.images:
            if "albedo" in im.name.lower() and "phone" not in im.name.lower():
                info["piksel_baju"] = tint_light_pixels(im, rc["baju"])
                im.colorspace_settings.name = "sRGB"
                break
    hi = head_info()
    fs = rc.get("depan", -1)  # glTF menghadap +Z = -Y Blender
    for a in rc.get("aksesori", []):
        {"kacamata": kacamata, "headphone": headphone, "topi": topi}[a](hi, fs)
    # gabung aksesori ke akar & ekspor via normalizer (skala asli, alas di y=0)
    tmp = dst + ".tmp.glb"
    bpy.ops.export_scene.gltf(filepath=tmp, export_format="GLB", export_image_format="JPEG", export_jpeg_quality=85, export_apply=True, export_yup=True)
    A.strip_extensions(tmp)
    import os
    os.replace(tmp, dst)
    mn, mx = A.bbox()
    g = mx - mn
    print(json.dumps({"tris": A.tris(), "dim": [round(g.x, 2), round(g.z, 2), round(g.y, 2)], "kb": os.path.getsize(dst) // 1024, **info}))


if __name__ == "__main__":
    kustom(sys.argv[1], sys.argv[2], json.loads(sys.argv[3]) if len(sys.argv) > 3 else {})

"""Jalur rel kereta prosedural (buatan sendiri, CC0) sesuai STANDAR PZClip: meter, sumbu-Y atas, alas di y=0, panjang sejajar Z.
Gauge standar 1,435 m, bantalan 2,6 m tiap 0,6 m, balas batu trapesium. Hasil:
  public/models/kit/blendkit/rel/jalur-lurus-10m.glb      (10 m lurus)
  public/models/kit/blendkit/rel/jalur-lengkung-r40.glb   (belok 30 derajat, jari-jari 40 m)
Jalankan: python3 blender/common/rel_prosedural.py
"""
import json
import math
import os
import sys

import bpy
import mathutils

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "public", "models", "kit", "blendkit", "rel")
GAUGE, SLEEPER_L, SLEEPER_STEP = 1.435, 2.6, 0.6


def mat(name, rgb, rough=0.8, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


def box(name, size, loc, rot_z, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot_z))
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    return o


def build(path_fn, length):
    """path_fn(t) -> (x, y, heading) pada jarak t (m) di bidang lantai; Blender: X kanan, Y maju, Z atas."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    steel, wood, stone = mat("baja", (0.34, 0.34, 0.37), 0.45, 0.9), mat("bantalan", (0.22, 0.14, 0.09), 0.9), mat("balas", (0.38, 0.37, 0.36), 1.0)
    n = int(length / SLEEPER_STEP)
    seg = 40
    for i in range(seg):  # balas per potongan kecil agar mengikuti lengkung
        t0, t1 = length * i / seg, length * (i + 1) / seg
        (x0, y0, h0), (x1, y1, h1) = path_fn(t0), path_fn(t1)
        cx, cy, h = (x0 + x1) / 2, (y0 + y1) / 2, (h0 + h1) / 2
        box(f"balas{i}", (3.6, (t1 - t0) * 1.04, 0.3), (cx, cy, 0.15), h, stone)
    for i in range(n + 1):
        t = i * SLEEPER_STEP
        x, y, h = path_fn(min(t, length))
        box(f"bantalan{i}", (SLEEPER_L, 0.26, 0.15), (x, y, 0.375), h, wood)
    for side in (-1, 1):
        for i in range(seg):
            t0, t1 = length * i / seg, length * (i + 1) / seg
            (x0, y0, h0), (x1, y1, h1) = path_fn(t0), path_fn(t1)
            hm = (h0 + h1) / 2
            ox, oy = -math.sin(hm - math.pi / 2) * 0, 0
            nx, ny = math.cos(hm), math.sin(hm)  # arah melintang (kanan) untuk heading hm
            cx, cy = (x0 + x1) / 2 + side * GAUGE / 2 * nx, (y0 + y1) / 2 + side * GAUGE / 2 * ny
            box(f"rel{side}_{i}", (0.07, (t1 - t0) * 1.02, 0.17), (cx, cy, 0.54), hm, steel)
            box(f"kepala{side}_{i}", (0.1, (t1 - t0) * 1.02, 0.04), (cx, cy, 0.64), hm, steel)


def export(name):
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, name + ".glb")
    # Blender: Y maju -> glTF -Z; alas di z=0. Yaw 180 agar "maju" = +Z glTF
    bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_apply=True, export_yup=True)
    mn = mathutils.Vector((1e9,) * 3)
    mx = -mn
    for o in bpy.context.scene.objects:
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            mn = mathutils.Vector(map(min, mn, w))
            mx = mathutils.Vector(map(max, mx, w))
    d = mx - mn
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH")
    return {"tris": tris, "dim": [round(d.x, 2), round(d.z, 2), round(d.y, 2)], "kb": os.path.getsize(dst) // 1024}


if __name__ == "__main__":
    res = {}
    build(lambda t: (0.0, t, math.pi / 2 * 0 + 0.0), 10.0)  # heading 0 = sumbu Y
    res["rel/jalur-lurus-10m"] = export("jalur-lurus-10m")
    R, ang = 40.0, math.radians(30)

    def arc(t):
        a = t / R
        return (R * (1 - math.cos(a)), R * math.sin(a), -a)  # belok kanan; heading = rotasi Z (negatif = ke kanan)
    build(arc, R * ang)
    res["rel/jalur-lengkung-r40"] = export("jalur-lengkung-r40")
    print(json.dumps(res))

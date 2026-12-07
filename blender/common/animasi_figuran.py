"""Rig sederhana buatan sendiri untuk karakter satu-mesh (mis. Andrew dari Blendkit) + delapan gerakan uji, dirender Workbench per frame.

  python3 blender/common/animasi_figuran.py <karakter.glb> <out_dir>
Kerangka: root, spine (pinggul->leher), head, paha+betis kiri/kanan. Bobot kulit dihitung dari tinggi & sisi (tanpa auto-weight, tahan mesh scan).
Tidak ada tulang lengan: lengan ikut badan (pose memegang ponsel tetap).
"""
import math
import os
import sys

import bpy
import mathutils
import numpy as np

V = mathutils.Vector
M4 = mathutils.Matrix


def T(p):
    return M4.Translation(V(p))


def R(e):
    return mathutils.Euler(e, "XYZ").to_matrix().to_4x4()


def rot_about(p, e):
    return T(p) @ R(e) @ T(-V(p))


def scl_about(p, s):
    return T(p) @ M4.Diagonal((*s, 1.0)) @ T(-V(p))


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def prepare(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    ms = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in ms:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
    bpy.ops.object.select_all(action="DESELECT")
    for o in ms:
        o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    bpy.ops.object.join()
    body = bpy.context.view_layer.objects.active
    for im in bpy.data.images:  # tekstur warna dipakai ganda -> impor menandai Non-Color: paksa sRGB agar pratinjau tidak gelap
        if "albedo" in im.name.lower() and "normal" not in im.name.lower():
            im.colorspace_settings.name = "sRGB"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for m in bpy.data.materials:  # scan: tekstur warna dipakai ganda -> sambungkan langsung ke Base Color agar kulit tidak gelap di pratinjau
        if not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "albedo" in n.image.name.lower() and "phone" not in n.image.name.lower()), None)
        if bsdf and tex:
            for l in list(bsdf.inputs["Base Color"].links):
                nt.links.remove(l)
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
            bsdf.inputs["Roughness"].default_value = 0.8
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    return body


def build_rig(body):
    zs = np.array([(body.matrix_world @ v.co).z for v in body.data.vertices])
    xs = np.array([(body.matrix_world @ v.co).x for v in body.data.vertices])
    ys = np.array([(body.matrix_world @ v.co).y for v in body.data.vertices])
    H = float(zs.max())
    cx, cy = float(np.median(xs)), float(np.median(ys))
    hip, knee, ankle, neck = 0.52 * H, 0.28 * H, 0.04 * H, 0.83 * H
    lx = 0.085 * H / 1.82
    P = dict(cx=cx, cy=cy, H=H, hip=hip, knee=knee, neck=neck, lx=lx)
    ad = bpy.data.armatures.new("rig")
    arm = bpy.data.objects.new("rig", ad)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")

    def bone(n, h, t, parent=None):
        b = ad.edit_bones.new(n)
        b.head, b.tail = V(h), V(t)
        if parent:
            b.parent = ad.edit_bones[parent]
        return b
    bone("root", (cx, cy, 0), (cx, cy, 0.1 * H))
    bone("spine", (cx, cy, hip), (cx, cy, neck), "root")
    bone("head", (cx, cy, neck), (cx, cy, H), "spine")
    for s, n in ((-1, "L"), (1, "R")):
        bone("thigh" + n, (cx + s * lx, cy, hip), (cx + s * lx, cy, knee), "root")
        bone("calf" + n, (cx + s * lx, cy, knee), (cx + s * lx, cy, ankle), "thigh" + n)
    bpy.ops.object.mode_set(mode="OBJECT")
    # bobot kulit
    t = zs / H
    w_head = smooth(0.80, 0.86, t)
    w_leg = 1 - smooth(0.50, 0.56, t)
    w_spine = np.clip(1 - w_head - w_leg, 0, 1)
    side = smooth(-0.02, 0.02, xs - cx)  # 0=kiri 1=kanan
    w_calf = 1 - smooth(0.26, 0.30, t)
    groups = {"spine": w_spine, "head": w_head, "thighL": w_leg * (1 - w_calf) * (1 - side), "thighR": w_leg * (1 - w_calf) * side, "calfL": w_leg * w_calf * (1 - side), "calfR": w_leg * w_calf * side}
    for n, w in groups.items():
        vg = body.vertex_groups.new(name=n)
        for i in np.nonzero(w > 0.003)[0]:
            vg.add([int(i)], float(w[i]), "REPLACE")
    mod = body.modifiers.new("rig", "ARMATURE")
    mod.object = arm
    body.parent = arm
    return arm, P


def pose(arm, P, root=(0, 0, 0), yaw=0.0, spine=(0, 0, 0), sz=1.0, head=(0, 0, 0), th=(0, 0), ca=(0, 0)):
    """th/ca = (kiri, kanan) sudut paha/betis (rad, sumbu X dunia). semua rotasi pada pivot sendiri"""
    cx, cy, hip, knee, neck, lx = P["cx"], P["cy"], P["hip"], P["knee"], P["neck"], P["lx"]
    pb = arm.pose.bones
    rest = {b.name: b.bone.matrix_local.copy() for b in pb}
    Mr = T(root) @ rot_about((cx, cy, 0), (0, 0, yaw))
    Ms = Mr @ rot_about((cx, cy, hip), spine) @ scl_about((cx, cy, hip), (1, 1, sz))
    Mh = Ms @ rot_about((cx, cy, neck), head)
    ms = {"root": Mr, "spine": Ms, "head": Mh}
    for i, (s, n) in enumerate(((-1, "L"), (1, "R"))):
        Mt = Mr @ rot_about((cx + s * lx, cy, hip), (th[i], 0, 0))
        Mc = Mt @ rot_about((cx + s * lx, cy, knee), (ca[i], 0, 0))
        ms["thigh" + n], ms["calf" + n] = Mt, Mc
    for name in ("root", "spine", "head", "thighL", "calfL", "thighR", "calfR"):
        pb[name].matrix = ms[name] @ rest[name]
        bpy.context.view_layer.update()


def setup_render(P, out_w=480, out_h=640):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"  # Workbench/EEVEE butuh OpenGL (tidak ada di mesin headless); Cycles CPU sampel rendah
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.environ.get("ANIM_SAMPLES", "14"))
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = out_w, out_h
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.56, 0.63, 0.74, 1)
    bg.inputs["Strength"].default_value = 1.3
    sc.world = w
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 4.5
    so = bpy.data.objects.new("sun", sun)
    sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
    bpy.ops.mesh.primitive_plane_add(size=6, location=(P["cx"], P["cy"], -0.005))
    fl = bpy.context.object
    m = bpy.data.materials.new("lantai")
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.42, 0.40, 0.44, 1)
    fl.data.materials.append(m)
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = 2.5
    co = bpy.data.objects.new("cam", cam)
    sc.collection.objects.link(co)
    a = math.radians(28)
    co.location = (P["cx"] + 6 * math.sin(a), P["cy"] - 6 * math.cos(a), P["H"] * 0.52)
    co.rotation_euler = (math.radians(90), 0, a)
    sc.camera = co
    return sc


CLIPS = {}


def clip(name, n):
    def deco(f):
        CLIPS[name] = (n, f)
        return f
    return deco


def walk_phase(ph):
    s = math.sin(ph)
    return (0.55 * s, -0.55 * s), (max(0, -s) * 0.9, max(0, s) * 0.9)


@clip("1 Napas + goyang (idle)", 48)
def c1(k, n):
    p = 2 * math.pi * k / n
    return dict(spine=(0.02 * math.sin(p), 0, 0.03 * math.sin(p)), sz=1 + 0.012 * math.sin(p), head=(0.03 * math.sin(p + 0.8), 0.04 * math.sin(p), 0), root=(0.02 * math.sin(p), 0, 0))


@clip("2 Mengangguk (iya)", 36)
def c2(k, n):
    p = 2 * math.pi * k / n
    return dict(head=(0.38 * math.sin(2 * p) ** 2 * 1.0, 0, 0), spine=(0.06 * math.sin(2 * p) ** 2, 0, 0))


@clip("3 Menggeleng (tidak)", 36)
def c3(k, n):
    p = 2 * math.pi * k / n
    return dict(head=(0, 0, 0.7 * math.sin(2 * p)), spine=(0, 0, 0.05 * math.sin(2 * p)))


@clip("4 Fokus mengetik (membungkuk)", 48)
def c4(k, n):
    p = 2 * math.pi * k / n
    e = math.sin(min(1, k / 12) * math.pi / 2)
    return dict(spine=(0.32 * e, 0, 0), head=(0.28 * e + 0.03 * math.sin(p * 3), 0, 0), th=(-0.18 * e, -0.18 * e), ca=(0.3 * e, 0.3 * e), root=(0, -0.05 * e, -0.02 * e))


@clip("5 Jalan di tempat", 48)
def c5(k, n):
    ph = 2 * math.pi * k / n * 2
    th, ca = walk_phase(ph)
    return dict(th=th, ca=ca, root=(0, 0, 0.025 * abs(math.sin(ph))), spine=(0.03, 0.06 * math.sin(ph), 0), head=(0, -0.05 * math.sin(ph), 0))


@clip("6 Lompat girang", 36)
def c6(k, n):
    u = k / n
    up = max(0, math.sin(min(1, u / 0.8) * math.pi)) * 0.35
    crouch = max(0, math.sin(min(1, u / 0.2) * math.pi / 2) if u < 0.2 else (1 - (u - 0.2) / 0.1 if u < 0.3 else 0))
    land = max(0, 1 - abs(u - 0.9) / 0.1) if u > 0.8 else 0
    c = max(crouch, land)
    return dict(root=(0, 0, up - 0.07 * c), sz=1 + 0.03 * math.sin(min(1, u / 0.8) * math.pi) - 0.04 * c, th=(-0.5 * c, -0.5 * c), ca=(0.9 * c, 0.9 * c), spine=(0.12 * c, 0, 0), head=(-0.12 * (up > 0.1), 0, 0))


@clip("7 Berputar 360", 48)
def c7(k, n):
    e = k / n
    e = e * e * (3 - 2 * e)
    return dict(yaw=2 * math.pi * e, spine=(0.04, 0, 0))


@clip("8 Kaget (mundur)", 36)
def c8(k, n):
    u = k / n
    e = math.sin(min(1, u / 0.25) * math.pi / 2)
    r = 1 - smooth(0.5, 1.0, u) * 0.6
    return dict(root=(0, 0.16 * e * r, 0.07 * math.sin(min(1, u / 0.3) * math.pi)), spine=(-0.3 * e * r, 0, 0), head=(-0.25 * e * r, 0.0, 0.1 * math.sin(u * 40) * (1 - u)), th=(0.25 * e * r, 0.25 * e * r), sz=1 + 0.02 * e)


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    body = prepare(src)
    arm, P = build_rig(body)
    sc = setup_render(P)
    only = os.environ.get("ANIM_ONLY")
    for name, (n, f) in CLIPS.items():
        if only and not name.startswith(only):
            continue
        d = os.path.join(out, name.split()[0])
        os.makedirs(d, exist_ok=True)
        for k in range(int(os.environ.get("ANIM_N", n))):
            pose(arm, P, **f(k, n))
            sc.render.filepath = os.path.join(d, f"f{k:03d}.png")
            bpy.ops.render.render(write_still=True)
        print("OK", name, n, flush=True)

#!/usr/bin/env python3
"""
====================================================================
UPGRADE V2 — FULL 60.4 DETIK (1811 FRAME @ 30FPS) FULL 3D BLENDER 5.3.1
CYCLES OPTIX GPU + GPU OPENIMAGEDENOISE + AgX
"GIMANA KALO SEMUA NYAMUK HILANG DALAM 1 DETIK?"

UPGRADE BESAR V2 (Anti-Kaku & 100% Sinkron Narasi):
1. Articulated Rig Lengkap: pelvis (sway/tilt/twist), 2-segmen spine
   (spine1 -> chest), clavicle/shoulder, elbow, wrist + grip_R dengan
   Blender Child-Of Constraint (raket/labu benar-benar digenggam & dilepas
   mulus saat dilempar/diambil dari tong sampah!), ankle foot-plant.
2. Audio-Driven Lip-Sync + Micro-Expressions: membaca audio_lipsync.json
   (amplitudo RMS + viseme vokal A/I/U/E/O per frame), kedipan mata
   otomatis tiap ~3 detik, lirikan pupil (eye gaze), alis independen
   (tinggi + sudut emosi), serta selimut 3D Shape-Key berlipat organik.
3. Sistem Key-Pose Elastis + Overlapping Action (12 Prinsip Animasi):
   anticipation -> snap -> overshoot -> settle, delay berantai
   (pinggul -> dada -> kepala/tangan), weight shift, walk/sprint cycle asli.
4. Multi-Shot Kamera Terkunci ke Stempel Kata timing.json:
   wide/medium/close-up reaksi wajah, procedural camera shake saat
   PLAK! & kepakan monster, rack-focus DoF, dutch angle saat panik.
5. Aset GLB Repo Realistis Lengkap: Koi.glb, pancing.glb, bk_microscope.glb,
   bk_lab_flask.glb, pos_ronda.glb, jemuran.glb, tiang_lampu.glb +
   partikel percikan listrik & kepulan debu lari 3D.
====================================================================
"""
import bpy
import bmesh
import json
import math
import os
import sys
import argparse
from mathutils import Vector

# ------------------------------------------------------------------ CLI
def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["preview", "full", "build_blend"], default="preview")
    p.add_argument("--outdir", default="/tmp/nh_full_3d_v2")
    p.add_argument("--texdir", default="/tmp/nh3d_tex")
    p.add_argument("--lipsync", default="")
    p.add_argument("--repo", default=os.getcwd())
    p.add_argument("--blendout", default="/tmp/nh_v2.blend")
    p.add_argument("--samples", type=int, default=18)
    p.add_argument("--scale", type=int, default=100)
    p.add_argument("--start", type=int, default=1)
    p.add_argument("--end", type=int, default=1811)
    p.add_argument("--frames", default="10,28,58,140,275,360,445,530,695,935,1100,1180,1385,1465,1545,1625,1745")
    return p.parse_args(argv)


# ------------------------------------------------------------------ Easing & Key-Pose Engine
def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def lerp(a, b, t):
    return a + (b - a) * t


def lerp3(a, b, t):
    return (lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t))


def ease_io(x):
    t = clamp01(x)
    return t * t * (3.0 - 2.0 * t)


def ease_out_back(x, s=1.55):
    t = clamp01(x) - 1.0
    return 1.0 + (s + 1.0) * (t ** 3) + s * (t ** 2)


def ease_in_back(x, s=1.4):
    t = clamp01(x)
    return (s + 1.0) * (t ** 3) - s * (t ** 2)


def ease_out_cubic(x):
    t = 1.0 - clamp01(x)
    return 1.0 - t * t * t


def ease_in_cubic(x):
    t = clamp01(x)
    return t * t * t


def pulse(f, f_start, f_peak, f_end):
    """Smooth anticipation/impact bell curve peaking at 1.0 on f_peak."""
    if f <= f_start or f >= f_end:
        return 0.0
    if f <= f_peak:
        return ease_io((f - f_start) / max(1.0, f_peak - f_start))
    return 1.0 - ease_io((f - f_peak) / max(1.0, f_end - f_peak))


def ramp(f, f0, f1, fn=ease_io):
    return fn((f - f0) / max(1.0, f1 - f0))


def blink_curve(f, seed=0):
    """Natural 4-frame eye blink every ~85-105 frames (returns 0=open .. 1=closed)."""
    period = 92 + (seed * 17) % 23
    phase = (f + seed * 31) % period
    if phase == 0 or phase == 3:
        return 0.55
    if phase == 1 or phase == 2:
        return 1.0
    return 0.0


# ------------------------------------------------------------------ Scene & Geometry Primitives
def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = loc
    e.rotation_euler = rot
    if parent:
        e.parent = parent
    return e


def _link_mesh(name, bm, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), parent=None, smooth_shade=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth_shade:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = scale
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def prim_sphere(name, radius=1.0, seg=20, ring=12, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=radius)
    return _link_mesh(name, bm, mat, loc, rot, scale, parent, True)


def prim_cyl(name, r1=0.1, r2=0.1, depth=1.0, seg=18, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
    return _link_mesh(name, bm, mat, loc, rot, scale, parent, True)


def prim_cyl_z0(name, r1=0.1, r2=0.1, depth=1.0, seg=16, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None):
    """Cylinder extending DOWNWARD from Z=0 to Z=-depth."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r2, radius2=r1, depth=depth)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, -depth * 0.5))
    return _link_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, True)


def prim_cyl_zup(name, r1=0.1, r2=0.1, depth=1.0, seg=16, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None):
    """Cylinder extending UPWARD from Z=0 to Z=+depth."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, depth * 0.5))
    return _link_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, True)


def prim_capsule(name, radius=0.1, length=0.3, seg=16, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=12, radius=radius)
    half = length * 0.5
    for v in bm.verts:
        v.co.z += half if v.co.z > 0 else -half
    return _link_mesh(name, bm, mat, loc, rot, scale, parent, True)


def prim_box(name, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    return _link_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, bevel > 0.0)


def prim_plane(name, w=1.0, h=1.0, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None):
    bm = bmesh.new()
    v0 = bm.verts.new((-w * 0.5, -h * 0.5, 0))
    v1 = bm.verts.new((w * 0.5, -h * 0.5, 0))
    v2 = bm.verts.new((w * 0.5, h * 0.5, 0))
    v3 = bm.verts.new((-w * 0.5, h * 0.5, 0))
    f = bm.faces.new((v0, v1, v2, v3))
    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for loop, uv in zip(f.loops, uvs):
        loop[uv_layer].uv = uv
    return _link_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, False)


def make_cloth_blanket(name, mat_main, mat_fold, loc=(0, 0, 0)):
    """Organic subdivided 3D blanket mesh with 2 Shape Keys: 'Tucked' (basis) & 'PushedAside' (organic crumpled drape!)."""
    bm = bmesh.new()
    nx, ny = 22, 18
    w, d = 1.48, 1.24
    verts = []
    for iy in range(ny + 1):
        row = []
        v = iy / ny
        y = (v - 0.5) * d
        for ix in range(nx + 1):
            u = ix / nx
            x = (u - 0.5) * w
            # Organic dome hugging body tucked underneath + soft edge drape down to mattress!
            body_arch = math.sin(u * math.pi) ** 0.7 * math.cos((v - 0.5) * math.pi) ** 1.4
            drape_y = -0.14 * max(0.0, abs(v - 0.5) * 2.0 - 0.55) ** 1.5
            wrinkle = 0.014 * math.sin(u * 14.0 + v * 6.0) * math.sin(v * math.pi)
            z = 0.04 + 0.16 * body_arch + drape_y + wrinkle
            row.append(bm.verts.new((x, y, z)))
        verts.append(row)
    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((verts[iy][ix], verts[iy][ix + 1], verts[iy + 1][ix + 1], verts[iy + 1][ix]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.data.materials.append(mat_main)
    sol = obj.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = 0.032
    sol.offset = 0.0

    # Basis Shape Key (sleeping tucked)
    sk_basis = obj.shape_key_add(name="Basis", from_mix=False)
    # Shape Key 1: PushedAside (crumpled & bunched toward foot of bed when Kamu jumps up!)
    sk_push = obj.shape_key_add(name="PushedAside", from_mix=False)
    for i, co in enumerate(sk_basis.data):
        x, y, z = co.co.x, co.co.y, co.co.z
        u = (x / w) + 0.5
        v = (y / d) + 0.5
        # Bunch left half over toward right with realistic folds!
        nx_p = 0.18 + u * 0.58 + 0.08 * math.sin(v * 9.0)
        ny_p = y * 0.92 + 0.10 * (1.0 - u)
        nz_p = 0.04 + 0.14 * abs(math.sin(u * 9.5 + v * 4.0)) * (1.0 - 0.35 * v)
        sk_push.data[i].co = Vector((nx_p, ny_p, nz_p))

    # Add soft white cuff edge parented to blanket
    cuff = prim_box("BlanketCuff", size=(0.18, 1.18, 0.07), loc=(-0.62, 0, 0.14), mat=mat_fold, parent=obj, bevel=0.025)
    return obj, sk_push, cuff


# ------------------------------------------------------------------ PBR & Procedural Materials
def make_pbr_mat(name, color, rough=0.5, metal=0.0, coat=0.0, sss=0.0, sheen=0.0,
                 transmission=0.0, emission=None, emit_str=0.0, bump_scale=0.0, bump_str=0.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if coat > 0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if sss > 0 and "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        if "Subsurface Scale" in bsdf.inputs:
            bsdf.inputs["Subsurface Scale"].default_value = 0.03
    if sheen > 0 and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    if transmission > 0 and "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if emission and emit_str > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str

    if bump_scale > 0 and bump_str > 0:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 6.0
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_str
        bump.inputs["Distance"].default_value = 0.02
        nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_image_mat(name, img_path, rough=0.55, emit_str=0.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Roughness"].default_value = rough
    if os.path.exists(img_path):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(img_path, check_existing=True)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if emit_str > 0:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emit_str
    return mat


def make_asphalt_mat():
    mat = bpy.data.materials.new("MatAsphaltReal")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 0.35
    n1.inputs["Detail"].default_value = 7.0
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 34.0
    n2.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.25
    cr.color_ramp.elements[0].color = (0.028, 0.03, 0.035, 1.0)
    cr.color_ramp.elements[1].position = 0.78
    cr.color_ramp.elements[1].color = (0.075, 0.078, 0.085, 1.0)
    nt.links.new(n1.outputs["Fac"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Base Color"])
    crr = nt.nodes.new("ShaderNodeValToRGB")
    crr.color_ramp.elements[0].position = 0.28
    crr.color_ramp.elements[0].color = (0.24, 0.24, 0.24, 1.0)
    crr.color_ramp.elements[1].position = 0.75
    crr.color_ramp.elements[1].color = (0.76, 0.76, 0.76, 1.0)
    nt.links.new(n1.outputs["Fac"], crr.inputs["Fac"])
    nt.links.new(crr.outputs["Color"], bsdf.inputs["Roughness"])
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.32
    bmp.inputs["Distance"].default_value = 0.015
    nt.links.new(n2.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_grass_mat():
    mat = bpy.data.materials.new("MatGrassReal")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 0.45
    n1.inputs["Detail"].default_value = 7.0
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 26.0
    n2.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.25
    cr.color_ramp.elements[0].color = (0.042, 0.112, 0.026, 1.0)
    cr.color_ramp.elements[1].position = 0.78
    cr.color_ramp.elements[1].color = (0.135, 0.235, 0.052, 1.0)
    nt.links.new(n1.outputs["Fac"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.86
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.45
    bmp.inputs["Distance"].default_value = 0.04
    nt.links.new(n2.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_water_mat():
    return make_pbr_mat("MatPondWater", (0.06, 0.28, 0.34), rough=0.05, coat=1.0, transmission=0.68,
                        bump_scale=4.5, bump_str=0.14)


def make_compound_eye_mat():
    mat = bpy.data.materials.new("MatMonsterEyeReal")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 65.0
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.12
    cr.color_ramp.elements[0].color = (0.35, 0.01, 0.005, 1.0)
    cr.color_ramp.elements[1].position = 0.65
    cr.color_ramp.elements[1].color = (1.0, 0.14, 0.03, 1.0)
    nt.links.new(vor.outputs["Distance"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 3.2
    bsdf.inputs["Roughness"].default_value = 0.08
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.45
    bmp.inputs["Distance"].default_value = 0.015
    nt.links.new(vor.outputs["Distance"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_wing_mat():
    mat = bpy.data.materials.new("MatWingIridescent")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = (0.78, 0.90, 1.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.12
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = 0.72
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Alpha"].default_value = 0.42
    return mat


def import_glb(filepath, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), name_prefix="Asset", parent=None):
    if not os.path.exists(filepath):
        print(f"[WARN] missing GLB: {filepath}")
        return None
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=filepath)
    added = [o for o in bpy.data.objects if o not in before]
    root = make_empty(name_prefix, loc=loc, rot=rot, parent=parent)
    root.scale = scale
    for o in added:
        if o.parent is None:
            o.parent = root
    return root


# ------------------------------------------------------------------ UPGRADED V2 ARTICULATED 3D CHARACTER RIG
def build_human_3d_v2(prefix, shirt_col, pants_col, skin_col=(0.80, 0.52, 0.37), hair_col=(0.025, 0.02, 0.018),
                      build_scale=1.0, logo_mat=None, apron_col=None, labcoat=False, hijab_col=None,
                      caping=False, glasses=False, mustache=False, rod_glb=None, flask_glb=None):
    """Upgraded V2 Rig: pelvis -> spine1 -> chest -> neck -> head + eye_gaze + blinks + angled brows + lip-sync mouth + clavicles + wrists + grip sockets + ankle foot-plant!"""
    m_skin = make_pbr_mat(f"{prefix}_Skin", skin_col, rough=0.44, sss=0.24, bump_scale=85.0, bump_str=0.025)
    m_hair = make_pbr_mat(f"{prefix}_Hair", hair_col, rough=0.4, sheen=0.45)
    m_shirt = make_pbr_mat(f"{prefix}_Shirt", shirt_col, rough=0.82, sheen=0.55, bump_scale=65.0, bump_str=0.12)
    m_pants = make_pbr_mat(f"{prefix}_Pants", pants_col, rough=0.85, sheen=0.3, bump_scale=55.0, bump_str=0.14)
    m_belt = make_pbr_mat(f"{prefix}_Belt", (0.14, 0.07, 0.03), rough=0.38, coat=0.25)
    m_buckle = make_pbr_mat(f"{prefix}_Buckle", (0.82, 0.74, 0.42), rough=0.22, metal=0.92)
    m_shoe = make_pbr_mat(f"{prefix}_Shoe", (0.11, 0.24, 0.54), rough=0.45, coat=0.22)
    m_sole = make_pbr_mat(f"{prefix}_Sole", (0.92, 0.91, 0.88), rough=0.65)
    m_sclera = make_pbr_mat(f"{prefix}_Sclera", (0.96, 0.96, 0.95), rough=0.06, coat=1.0)
    m_iris = make_pbr_mat(f"{prefix}_Iris", (0.12, 0.06, 0.025), rough=0.04, coat=1.0)
    m_pupil = make_pbr_mat(f"{prefix}_Pupil", (0.008, 0.008, 0.008), rough=0.02, coat=1.0)
    m_mouth_in = make_pbr_mat(f"{prefix}_Mouth", (0.14, 0.022, 0.028), rough=0.4)
    m_teeth = make_pbr_mat(f"{prefix}_Teeth", (0.96, 0.95, 0.92), rough=0.18, coat=0.6)
    m_tongue = make_pbr_mat(f"{prefix}_Tongue", (0.68, 0.22, 0.24), rough=0.35)

    root = make_empty(f"{prefix}_Root")
    pelvis = make_empty(f"{prefix}_Pelvis", loc=(0, 0, 0.86), parent=root)

    prim_sphere(f"{prefix}_Hips", radius=0.155 * build_scale, loc=(0, 0, -0.01), scale=(1.12, 0.84, 0.85), mat=m_pants, parent=pelvis)
    prim_cyl(f"{prefix}_BeltM", r1=0.168 * build_scale, r2=0.168 * build_scale, depth=0.048, loc=(0, 0, 0.055), scale=(1.08, 0.82, 1.0), mat=m_belt, parent=pelvis)
    prim_box(f"{prefix}_BuckleM", size=(0.06, 0.022, 0.054), loc=(0, 0.138 * build_scale, 0.055), mat=m_buckle, parent=pelvis, bevel=0.006)

    # 2-Segment Articulated Spine (spine1 -> chest) for natural bends, weight shift & follow-through!
    spine1 = make_empty(f"{prefix}_Spine1", loc=(0, 0, 0.07), parent=pelvis)
    prim_cyl(f"{prefix}_WaistM", r1=0.155 * build_scale, r2=0.168 * build_scale, depth=0.17, loc=(0, 0, 0.08),
             scale=(1.08, 0.80, 1.0), mat=m_shirt, parent=spine1)

    chest = make_empty(f"{prefix}_Chest", loc=(0, 0, 0.16), parent=spine1)
    prim_capsule(f"{prefix}_ChestM", radius=0.176 * build_scale, length=0.18, loc=(0, 0, 0.12),
                 scale=(1.12, 0.80, 1.0), mat=m_shirt, parent=chest)
    prim_cyl(f"{prefix}_Collar", r1=0.105, r2=0.095, depth=0.055, loc=(0, 0, 0.29), mat=m_shirt, parent=chest)

    if logo_mat:
        prim_plane(f"{prefix}_Logo", w=0.20, h=0.105, loc=(0, 0.146 * build_scale, 0.12),
                   rot=(math.pi / 2, 0, math.pi), mat=logo_mat, parent=chest)

    if apron_col:
        m_ap = make_pbr_mat(f"{prefix}_Apron", apron_col, rough=0.85, sheen=0.4)
        prim_box(f"{prefix}_ApronFront", size=(0.28 * build_scale, 0.03, 0.42), loc=(0, 0.145 * build_scale, -0.02),
                 mat=m_ap, parent=chest, bevel=0.01)

    if labcoat:
        m_lab = make_pbr_mat(f"{prefix}_LabCoat", (0.94, 0.95, 0.97), rough=0.78, sheen=0.5)
        prim_cyl(f"{prefix}_CoatSkirt", r1=0.21, r2=0.18, depth=0.38, loc=(0, -0.01, -0.10),
                 scale=(1.08, 0.84, 1.0), mat=m_lab, parent=spine1)

    neck = make_empty(f"{prefix}_Neck", loc=(0, 0, 0.30), parent=chest)
    prim_cyl(f"{prefix}_NeckM", r1=0.066, r2=0.06, depth=0.12, loc=(0, 0, 0.05), mat=m_skin, parent=neck)

    head = make_empty(f"{prefix}_Head", loc=(0, 0, 0.12), parent=neck)
    prim_sphere(f"{prefix}_Cranium", radius=0.165, loc=(0, 0, 0.155), scale=(0.95, 1.02, 1.08), mat=m_skin, parent=head, seg=24, ring=16)
    prim_sphere(f"{prefix}_JawBase", radius=0.122, loc=(0, 0.028, 0.078), scale=(0.94, 0.88, 0.82), mat=m_skin, parent=head)
    prim_sphere(f"{prefix}_Nose", radius=0.026, loc=(0, 0.164, 0.138), scale=(0.82, 1.18, 0.8), mat=m_skin, parent=head)
    for s in [-1, 1]:
        prim_sphere(f"{prefix}_Ear_{s}", radius=0.036, loc=(s * 0.154, -0.005, 0.145), scale=(0.45, 0.85, 1.15), mat=m_skin, parent=head)

    # Expressive 3D Eyes with Independent Pupil Gaze Rig + Eyelids (blinks/squints/sleep) + Rotatable Brows!
    brows, lids, eyes = {}, {}, {}
    for s, side in [(-1, "L"), (1, "R")]:
        ex, ey, ez = s * 0.058, 0.132, 0.172
        eye_piv = make_empty(f"{prefix}_EyePiv_{side}", loc=(ex, ey, ez), parent=head)
        prim_sphere(f"{prefix}_EyeW_{side}", radius=0.039, loc=(0, 0, 0), scale=(0.96, 0.78, 1.08), mat=m_sclera, parent=eye_piv)
        prim_sphere(f"{prefix}_EyeI_{side}", radius=0.025, loc=(0, 0.022, 0), scale=(0.96, 0.5, 1.02), mat=m_iris, parent=eye_piv)
        prim_sphere(f"{prefix}_EyeP_{side}", radius=0.015, loc=(0, 0.030, 0), scale=(0.96, 0.35, 1.0), mat=m_pupil, parent=eye_piv)
        eyes[side] = eye_piv

        lid = prim_sphere(f"{prefix}_Lid_{side}", radius=0.043, loc=(ex, ey + 0.004, ez + 0.004),
                          scale=(1.03, 0.94, 0.01), mat=m_skin, parent=head)
        lids[side] = lid

        br = make_empty(f"{prefix}_Brow_{side}", loc=(ex, ey + 0.028, ez + 0.052), parent=head)
        prim_capsule(f"{prefix}_BrowM_{side}", radius=0.011, length=0.052, loc=(0, 0, 0),
                     rot=(0, math.pi / 2, 0), mat=m_hair, parent=br)
        brows[side] = br

    # Lip-Sync Mouth (scales X for width A/O/U/I/E and Z for jaw open, + tongue & teeth!)
    mouth = make_empty(f"{prefix}_Mouth", loc=(0, 0.148, 0.072), parent=head)
    prim_sphere(f"{prefix}_MouthCav", radius=0.042, loc=(0, -0.004, 0), scale=(1.15, 0.48, 0.85), mat=m_mouth_in, parent=mouth)
    prim_box(f"{prefix}_TeethM", size=(0.068, 0.016, 0.017), loc=(0, 0.011, 0.018), mat=m_teeth, parent=mouth, bevel=0.004)
    prim_sphere(f"{prefix}_TongueM", radius=0.022, loc=(0, 0.006, -0.016), scale=(1.1, 0.65, 0.55), mat=m_tongue, parent=mouth)

    if mustache:
        prim_capsule(f"{prefix}_Mustache", radius=0.016, length=0.085, loc=(0, 0.156, 0.104), rot=(0, math.pi / 2, 0), mat=m_hair, parent=head)

    if glasses:
        m_gl = make_pbr_mat(f"{prefix}_GlassFrame", (0.06, 0.06, 0.08), rough=0.2, metal=0.8)
        for s in [-1, 1]:
            bpy.ops.mesh.primitive_torus_add(major_radius=0.044, minor_radius=0.005,
                                             location=(s * 0.058, 0.168, 0.172), rotation=(math.pi / 2, 0, 0))
            g = bpy.context.active_object
            g.name = f"{prefix}_Gl_{s}"
            g.data.materials.append(m_gl)
            g.parent = head
        prim_box(f"{prefix}_GlBridge", size=(0.03, 0.008, 0.008), loc=(0, 0.17, 0.175), mat=m_gl, parent=head)

    if hijab_col:
        m_hj = make_pbr_mat(f"{prefix}_Hijab", hijab_col, rough=0.82, sheen=0.6)
        prim_sphere(f"{prefix}_HijabCap", radius=0.184, loc=(0, -0.025, 0.175), scale=(1.04, 1.08, 1.06), mat=m_hj, parent=head)
        prim_cyl(f"{prefix}_HijabDrape", r1=0.19, r2=0.135, depth=0.22, loc=(0, -0.01, 0.02), mat=m_hj, parent=head)
    else:
        prim_sphere(f"{prefix}_HairCap", radius=0.176, loc=(0, -0.025, 0.215), scale=(1.01, 1.03, 0.88), mat=m_hair, parent=head)
        for i, (tx, ty, tz, trot, tsc) in enumerate([
            (-0.088, 0.115, 0.285, (0.32, 0.25, 0.3), (0.052, 0.046, 0.078)),
            (-0.025, 0.135, 0.298, (0.35, 0.1, 0.15), (0.062, 0.048, 0.082)),
            (0.048, 0.130, 0.292, (0.4, -0.2, -0.2), (0.064, 0.048, 0.082)),
            (0.105, 0.100, 0.272, (0.32, -0.35, -0.35), (0.052, 0.045, 0.075)),
            (0.0, 0.03, 0.342, (-0.2, 0.15, 0.0), (0.125, 0.115, 0.058)),
        ]):
            prim_sphere(f"{prefix}_Tuft_{i}", radius=1.0, loc=(tx, ty, tz), rot=trot, scale=tsc, mat=m_hair, parent=head, seg=12, ring=8)

    if caping:
        m_cap = make_pbr_mat(f"{prefix}_Caping", (0.76, 0.60, 0.32), rough=0.85, bump_scale=40.0, bump_str=0.25)
        prim_cyl(f"{prefix}_CapingHat", r1=0.36, r2=0.02, depth=0.22, loc=(0, -0.01, 0.35), mat=m_cap, parent=head)

    joints = {
        "root": root, "pelvis": pelvis, "spine1": spine1, "chest": chest,
        "neck": neck, "head": head, "mouth": mouth,
        "brows": brows, "lids": lids, "eyes": eyes,
    }

    # Arms with Clavicle -> Shoulder -> Elbow -> Wrist + Grip Socket!
    for s, side in [(-1, "L"), (1, "R")]:
        clav = make_empty(f"{prefix}_Clav_{side}", loc=(s * 0.10 * build_scale, 0, 0.225), parent=chest)
        sh = make_empty(f"{prefix}_Sh_{side}", loc=(s * 0.115 * build_scale, 0, -0.01), parent=clav)
        prim_sphere(f"{prefix}_ShCap_{side}", radius=0.076, loc=(0, 0, -0.01), mat=m_shirt, parent=sh)
        prim_cyl(f"{prefix}_Slv_{side}", r1=0.064, r2=0.074, depth=0.16, loc=(0, 0, -0.075), mat=m_shirt, parent=sh)
        prim_capsule(f"{prefix}_UArm_{side}", radius=0.047, length=0.20, loc=(0, 0, -0.16), mat=m_skin, parent=sh)
        el = make_empty(f"{prefix}_El_{side}", loc=(0, 0, -0.265), parent=sh)
        prim_sphere(f"{prefix}_ElJ_{side}", radius=0.046, loc=(0, 0, 0), mat=m_skin, parent=el)
        prim_capsule(f"{prefix}_FArm_{side}", radius=0.041, length=0.19, loc=(0, 0, -0.115), mat=m_skin, parent=el)
        wrist = make_empty(f"{prefix}_Wrist_{side}", loc=(0, 0, -0.235), parent=el)
        prim_sphere(f"{prefix}_Palm_{side}", radius=0.047, loc=(0, 0.008, -0.03), scale=(0.86, 1.05, 1.15), mat=m_skin, parent=wrist)
        # Thumb for clearer expressive hand silhouettes!
        prim_capsule(f"{prefix}_Thumb_{side}", radius=0.014, length=0.032, loc=(-s * 0.038, 0.024, -0.025),
                     rot=(0.4, s * 0.5, 0), mat=m_skin, parent=wrist)
        grip = make_empty(f"{prefix}_Grip_{side}", loc=(0, 0.04, -0.045), rot=(math.pi / 2, 0, 0), parent=wrist)
        joints[f"clav_{side}"] = clav
        joints[f"sh_{side}"] = sh
        joints[f"el_{side}"] = el
        joints[f"wrist_{side}"] = wrist
        joints[f"grip_{side}"] = grip

    # Real Repo GLB Fishing Rod held in Pemancing's right hand!
    if rod_glb and os.path.exists(rod_glb):
        import_glb(rod_glb, loc=(0, 1.05, 0.0), rot=(0, 0, 0), scale=(1.0, 1.0, 1.0),
                   name_prefix=f"{prefix}_RealRod", parent=joints["grip_R"])
    elif rod_glb:
        m_rod = make_pbr_mat(f"{prefix}_Rod", (0.28, 0.18, 0.08), rough=0.6)
        prim_cyl_zup(f"{prefix}_RodStick", r1=0.015, r2=0.005, depth=2.3, loc=(0, 0.04, -0.02),
                     rot=(math.radians(65), 0, 0), mat=m_rod, parent=joints["wrist_R"])

    # Real BlenderKit Lab Flask held in Ilmuwan's right hand!
    if flask_glb and os.path.exists(flask_glb):
        import_glb(flask_glb, loc=(0, 0.02, -0.06), rot=(-math.pi / 2, 0, 0), scale=(0.72, 0.72, 0.72),
                   name_prefix=f"{prefix}_RealFlask", parent=joints["grip_R"])

    # Legs with Hip -> Knee -> Ankle Foot-Plant
    for s, side in [(-1, "L"), (1, "R")]:
        hip = make_empty(f"{prefix}_Hip_{side}", loc=(s * 0.098 * build_scale, 0, -0.03), parent=pelvis)
        prim_sphere(f"{prefix}_HipJ_{side}", radius=0.076, loc=(0, 0, 0), mat=m_pants, parent=hip)
        prim_cyl_z0(f"{prefix}_Thigh_{side}", r1=0.076, r2=0.062, depth=0.40, loc=(0, 0, 0), mat=m_pants, parent=hip)
        knee = make_empty(f"{prefix}_Knee_{side}", loc=(0, 0, -0.395), parent=hip)
        prim_sphere(f"{prefix}_KneeJ_{side}", radius=0.062, loc=(0, 0, 0), mat=m_pants, parent=knee)
        prim_cyl_z0(f"{prefix}_Shin_{side}", r1=0.062, r2=0.050, depth=0.39, loc=(0, 0, 0), mat=m_pants, parent=knee)
        foot = make_empty(f"{prefix}_Foot_{side}", loc=(0, 0, -0.385), parent=knee)
        prim_sphere(f"{prefix}_Ankle_{side}", radius=0.046, loc=(0, 0, 0.01), mat=m_shoe, parent=foot)
        prim_box(f"{prefix}_ShoeU_{side}", size=(0.11, 0.25, 0.08), loc=(0, 0.046, -0.01), mat=m_shoe, parent=foot, bevel=0.025)
        prim_box(f"{prefix}_ShoeS_{side}", size=(0.116, 0.26, 0.026), loc=(0, 0.046, -0.052), mat=m_sole, parent=foot, bevel=0.01)
        joints[f"hip_{side}"] = hip
        joints[f"knee_{side}"] = knee
        joints[f"foot_{side}"] = foot

    return joints


# ------------------------------------------------------------------ Standalone 3D Racket + Child-Of Hand Grip!
def build_racket_3d(grip_target):
    m_red = make_pbr_mat("MatRacketRed", (0.85, 0.11, 0.07), rough=0.22, coat=0.75)
    m_yel = make_pbr_mat("MatRacketYel", (0.98, 0.82, 0.12), rough=0.26)
    m_dark = make_pbr_mat("MatRacketDark", (0.07, 0.08, 0.10), rough=0.38)
    m_wire = make_pbr_mat("MatRacketWire", (0.8, 0.84, 0.88), rough=0.2, metal=0.94)
    m_leaf = make_pbr_mat("MatTrashLeaf", (0.16, 0.48, 0.12), rough=0.75)
    m_spark = make_pbr_mat("MatElectricSpark", (0.35, 0.86, 1.0), rough=0.1, emission=(0.25, 0.82, 1.0), emit_str=18.0)

    rk = make_empty("RacketWorldRoot")
    prim_cyl("RkHandle", r1=0.022, r2=0.026, depth=0.24, loc=(0, 0, 0.08), mat=m_red, parent=rk)
    prim_box("RkBtn", size=(0.024, 0.018, 0.048), loc=(0, 0.022, 0.11), mat=m_yel, parent=rk, bevel=0.004)
    prim_cyl("RkNeck", r1=0.016, r2=0.02, depth=0.08, loc=(0, 0, 0.23), mat=m_dark, parent=rk)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.145, minor_radius=0.014, major_segments=26, minor_segments=10, location=(0, 0, 0.42))
    ring = bpy.context.active_object
    ring.name = "RkFrame"
    ring.rotation_euler = (math.pi / 2, 0, 0)
    ring.scale = (0.86, 1.15, 1.0)
    ring.data.materials.append(m_red)
    ring.parent = rk
    for i in range(-4, 5):
        prim_cyl(f"RkV_{i}", r1=0.0022, r2=0.0022, depth=0.29, loc=(i * 0.024, 0, 0.42), mat=m_wire, parent=rk)
    for j in range(-5, 6):
        prim_cyl(f"RkH_{j}", r1=0.0022, r2=0.0022, depth=0.22, loc=(0, 0, 0.42 + j * 0.024),
                 rot=(0, math.pi / 2, 0), mat=m_wire, parent=rk)
    leaf = prim_sphere("RkTrashLeaf", radius=0.06, loc=(0.07, 0.02, 0.46), scale=(1.5, 0.4, 0.7), mat=m_leaf, parent=rk)
    leaf.scale = (0.001, 0.001, 0.001)

    # Multi-bolt 3D Electric Spark Burst (looks awesome on PLAK! & chase!)
    spark_root = make_empty("RkSparkBurst", loc=(0, 0, 0.42), parent=rk)
    prim_sphere("RkSparkCore", radius=0.085, mat=m_spark, parent=spark_root, seg=10, ring=8)
    for k in range(6):
        ang = (k / 6.0) * math.pi * 2
        prim_cyl(f"RkBolt_{k}", r1=0.014, r2=0.003, depth=0.28,
                 loc=(math.cos(ang) * 0.14, 0.02, math.sin(ang) * 0.14),
                 rot=(0, math.pi / 2 - ang, 0), mat=m_spark, parent=spark_root)
    spark_root.scale = (0.001, 0.001, 0.001)

    # Blender Copy-Transforms Constraint: 100% exact lock inside Kamu's right hand grip socket when held!
    con = rk.constraints.new("COPY_TRANSFORMS")
    con.target = grip_target
    con.influence = 0.0

    return {"root": rk, "leaf": leaf, "spark": spark_root, "grip_con": con}


# ------------------------------------------------------------------ 3D Small Mosquito & Giant Chitin Monsters
def build_mosquito_3d(prefix, jantan=False, sc=1.0):
    m_body = make_pbr_mat(f"{prefix}_Body", (0.14, 0.11, 0.09) if not jantan else (0.12, 0.24, 0.16), rough=0.35, coat=0.4)
    m_stripe = make_pbr_mat(f"{prefix}_Stripe", (0.90, 0.88, 0.82), rough=0.4)
    m_eye = make_pbr_mat(f"{prefix}_Eye", (0.95, 0.18, 0.06) if not jantan else (0.2, 0.85, 0.35),
                         emission=(0.95, 0.18, 0.06) if not jantan else (0.2, 0.85, 0.35), emit_str=2.0)
    m_wing = make_wing_mat()
    r = make_empty(f"{prefix}_Root")
    r.scale = (sc, sc, sc)
    prim_sphere(f"{prefix}_Thorax", radius=0.045, loc=(0, 0, 0), scale=(1.1, 0.85, 0.9), mat=m_body, parent=r)
    prim_sphere(f"{prefix}_Head", radius=0.032, loc=(0.065, 0, 0.008), mat=m_body, parent=r)
    for s in [-1, 1]:
        prim_sphere(f"{prefix}_Eye_{s}", radius=0.015, loc=(0.08, s * 0.02, 0.015), mat=m_eye, parent=r)
    prim_cyl_zup(f"{prefix}_Prob", r1=0.005, r2=0.001, depth=0.09, loc=(0.092, 0, 0.004), rot=(0, math.radians(102), 0), mat=m_body, parent=r)
    for k in range(5):
        prim_sphere(f"{prefix}_Ab_{k}", radius=0.032 * (1.0 - k * 0.12), loc=(-0.055 - k * 0.036, 0, -0.01 - k * 0.004),
                    scale=(1.2, 0.78, 0.78), mat=m_stripe if k % 2 else m_body, parent=r)
    wings = {}
    for s, side in [(-1, "L"), (1, "R")]:
        wp = make_empty(f"{prefix}_W_{side}", loc=(0.0, s * 0.035, 0.04), parent=r)
        prim_sphere(f"{prefix}_WM_{side}", radius=0.055, loc=(-0.03, s * 0.09, 0.0), scale=(0.65, 2.2, 0.06), mat=m_wing, parent=wp)
        wings[side] = wp
    return {"root": r, "wings": wings}


def build_giant_monster_3d(prefix="MonBoss", sc=1.0, with_light=True):
    m_chitin = make_pbr_mat(f"{prefix}_Chitin", (0.045, 0.042, 0.058), rough=0.22, metal=0.18, coat=0.95, bump_scale=28.0, bump_str=0.2)
    m_warn = make_pbr_mat(f"{prefix}_Warn", (0.96, 0.36, 0.03), rough=0.26, coat=0.75, emission=(0.95, 0.25, 0.02), emit_str=0.45)
    m_red = make_pbr_mat(f"{prefix}_Red", (0.82, 0.05, 0.02), rough=0.24, coat=0.8)
    m_steel = make_pbr_mat(f"{prefix}_Steel", (0.58, 0.62, 0.68), rough=0.14, metal=0.94, coat=0.5)
    m_eye = make_compound_eye_mat()
    m_wing = make_wing_mat()

    root = make_empty(f"{prefix}_Root")
    root.scale = (sc, sc, sc)

    prim_sphere(f"{prefix}_Thorax", radius=0.68, loc=(0, 0, 0), scale=(1.35, 0.92, 0.96), mat=m_chitin, parent=root, seg=24, ring=16)
    for k in range(3):
        prim_cyl(f"{prefix}_Spine_{k}", r1=0.075, r2=0.012, depth=0.34,
                 loc=(0.24 - k * 0.26, 0, 0.62 - k * 0.04), rot=(0, -0.35, 0), mat=m_red, parent=root)

    head = make_empty(f"{prefix}_Head", loc=(0.94, 0, -0.10), parent=root)
    prim_sphere(f"{prefix}_HeadMesh", radius=0.44, scale=(1.06, 0.96, 0.92), mat=m_chitin, parent=head)
    for s in [-1, 1]:
        prim_sphere(f"{prefix}_Eye_{s}", radius=0.25, loc=(0.18, s * 0.26, 0.08), scale=(1.1, 0.85, 1.25), mat=m_eye, parent=head, seg=20, ring=14)
        a_base = make_empty(f"{prefix}_AntB_{s}", loc=(0.30, s * 0.14, 0.26), rot=(s * 0.35, 0.62, s * 0.2), parent=head)
        prim_cyl_zup(f"{prefix}_Ant1_{s}", r1=0.03, r2=0.02, depth=0.48, mat=m_chitin, parent=a_base)
        a_tip = make_empty(f"{prefix}_AntT_{s}", loc=(0, 0, 0.48), rot=(s * 0.25, 0.48, 0), parent=a_base)
        prim_cyl_zup(f"{prefix}_Ant2_{s}", r1=0.02, r2=0.006, depth=0.46, mat=m_warn, parent=a_tip)
        prim_cyl_zup(f"{prefix}_Mand_{s}", r1=0.05, r2=0.012, depth=0.34, loc=(0.24, s * 0.14, -0.22),
                     rot=(s * 0.4, math.radians(118), 0), mat=m_steel, parent=head)
    prim_cyl_zup(f"{prefix}_Prob", r1=0.05, r2=0.008, depth=0.92, loc=(0.36, 0, -0.14), rot=(0, math.radians(104), 0), mat=m_steel, parent=head)

    ab_x, ab_z = -0.82, -0.06
    for i in range(6):
        rad = 0.50 * (1.0 - i * 0.105)
        prim_sphere(f"{prefix}_Ab_{i}", radius=rad, loc=(ab_x, 0, ab_z), scale=(1.12, 0.88, 0.9),
                    mat=m_warn if i % 2 == 1 else m_chitin, parent=root)
        ab_x -= rad * 1.18
        ab_z -= 0.065 + i * 0.016
    prim_cyl_zup(f"{prefix}_Stinger", r1=0.075, r2=0.008, depth=0.52, loc=(ab_x + 0.08, 0, ab_z + 0.04),
                 rot=(0, math.radians(-116), 0), mat=m_steel, parent=root)

    wings = {}
    for s, side in [(-1, "L"), (1, "R")]:
        wp = make_empty(f"{prefix}_W_{side}", loc=(0.1, s * 0.46, 0.44), parent=root)
        prim_sphere(f"{prefix}_WM_{side}", radius=1.0, loc=(-0.48, s * 1.12, 0.04), rot=(0, 0, s * -0.18),
                    scale=(0.56, 1.38, 0.022), mat=m_wing, parent=wp, seg=18, ring=10)
        prim_cyl(f"{prefix}_WV_{side}", r1=0.03, r2=0.008, depth=2.35, loc=(-0.22, s * 1.10, 0.05),
                 rot=(math.pi / 2, 0, s * -0.16), mat=m_chitin, parent=wp)
        wings[side] = wp

    legs = []
    for l_i, lx in enumerate([0.38, 0.0, -0.38]):
        for s, side in [(-1, "L"), (1, "R")]:
            coxa = make_empty(f"{prefix}_Coxa_{l_i}_{side}", loc=(lx, s * 0.44, -0.28), parent=root)
            prim_sphere(f"{prefix}_LegB_{l_i}_{side}", radius=0.065, mat=m_chitin, parent=coxa)
            prim_cyl_z0(f"{prefix}_Fem_{l_i}_{side}", r1=0.052, r2=0.036, depth=0.72, mat=m_chitin, parent=coxa)
            knee = make_empty(f"{prefix}_Knee_{l_i}_{side}", loc=(0, 0, -0.72), parent=coxa)
            prim_sphere(f"{prefix}_KneeJ_{l_i}_{side}", radius=0.044, mat=m_warn, parent=knee)
            prim_cyl_z0(f"{prefix}_Tib_{l_i}_{side}", r1=0.034, r2=0.014, depth=0.86, mat=m_chitin, parent=knee)
            legs.append((coxa, knee, l_i, s))

    if with_light:
        ldata = bpy.data.lights.new(f"{prefix}_EyeGlow", type="POINT")
        ldata.energy = 110.0
        ldata.color = (1.0, 0.20, 0.05)
        ldata.shadow_soft_size = 0.45
        lobj = bpy.data.objects.new(f"{prefix}_EyeGlow", ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.parent = head
        lobj.location = (0.4, 0, -0.1)

    return {"root": root, "head": head, "wings": wings, "legs": legs}


# ------------------------------------------------------------------ UPGRADED FULL 3D WORLD (With Extra Repo GLBs + Particles!)
def build_full_world_v2(repo_dir, tex_dir):
    scene = bpy.context.scene

    # 1. Golden Hour HDRI + Sun Light
    world = bpy.data.worlds.new("WorldFull3DV2")
    scene.world = world
    nt = world.node_tree
    nt.nodes.clear()
    wout = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.85
    nt.links.new(bg.outputs["Background"], wout.inputs["Surface"])
    hdr = os.path.join(repo_dir, "public/hdri/senja.hdr")
    if os.path.exists(hdr):
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(hdr)
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Rotation"].default_value = (0, 0, math.radians(52))
        nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    else:
        bg.inputs["Color"].default_value = (0.95, 0.56, 0.30, 1.0)

    sun = bpy.data.lights.new("GoldenSun", type="SUN")
    sun.energy = 4.5
    sun.color = (1.0, 0.84, 0.62)
    sun.angle = math.radians(1.8)
    sun_o = bpy.data.objects.new("GoldenSun", sun)
    bpy.context.collection.objects.link(sun_o)
    sun_o.rotation_euler = (math.radians(66), math.radians(12), math.radians(-145))

    # 2. Ground, Road, Sidewalk, Mountains
    m_grass = make_grass_mat()
    m_asphalt = make_asphalt_mat()
    m_curb = make_pbr_mat("MatCurb", (0.76, 0.74, 0.70), rough=0.82, bump_scale=24.0, bump_str=0.14)
    m_stripe = make_pbr_mat("MatRoadStripe", (0.94, 0.92, 0.84), rough=0.65)
    m_mtn = make_pbr_mat("MatMountain", (0.16, 0.25, 0.22), rough=0.95, bump_scale=2.2, bump_str=0.35)

    prim_plane("GroundMain", w=260, h=220, loc=(15, 10, -0.02), mat=m_grass)
    prim_box("AsphaltRoad", size=(130, 7.6, 0.10), loc=(15, 0.0, 0.0), mat=m_asphalt, bevel=0.02)
    prim_box("SidewalkN", size=(130, 1.85, 0.18), loc=(15, 4.72, 0.04), mat=m_curb, bevel=0.02)
    prim_box("SidewalkS", size=(130, 1.85, 0.18), loc=(15, -4.72, 0.04), mat=m_curb, bevel=0.02)
    for sx in range(-28, 66, 6):
        prim_box(f"RoadStripe_{sx}", size=(2.6, 0.18, 0.015), loc=(sx, 0.0, 0.055), mat=m_stripe)

    for i, (mx, my, rx, ry, rz) in enumerate([
        (-28, 78, 34, 22, 16), (14, 90, 44, 25, 22), (56, 82, 38, 22, 19), (92, 74, 32, 20, 14)
    ]):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=1.0)
        for v in bm.verts:
            if v.co.z < 0:
                v.co.z = 0
            else:
                v.co.z *= 1.0 + 0.24 * math.sin(v.co.x * 5.0 + i) * math.cos(v.co.y * 4.0)
        _link_mesh(f"Mountain_{i}", bm, m_mtn, loc=(mx, my, -0.2), scale=(rx, ry, rz))

    # 3. ZONA A: REAL BLENDERKIT BEDROOM INTERIOR (X=-50, Y=0) + Shape-Key Cloth Blanket!
    K0 = (-50.0, 0.0, 0.0)
    k_root = make_empty("KamarRoot", loc=K0)
    m_wall = make_pbr_mat("MatKamarWall", (0.86, 0.78, 0.66), rough=0.84, bump_scale=40.0, bump_str=0.04)
    m_floor = make_pbr_mat("MatKamarFloor", (0.28, 0.17, 0.10), rough=0.58, bump_scale=24.0, bump_str=0.08)
    m_rug = make_pbr_mat("MatKamarRug", (0.16, 0.28, 0.34), rough=0.92, sheen=0.6)
    m_wood = make_pbr_mat("MatWoodDark", (0.22, 0.13, 0.07), rough=0.45, coat=0.2)
    m_blanket = make_pbr_mat("MatBlanket", (0.16, 0.44, 0.56), rough=0.88, sheen=0.65, bump_scale=50.0, bump_str=0.06)
    m_blanket_w = make_pbr_mat("MatBlanketFold", (0.92, 0.90, 0.85), rough=0.86, sheen=0.5)

    prim_box("KamarFloor", size=(6.4, 6.0, 0.12), loc=(0, 0, -0.06), mat=m_floor, parent=k_root)
    prim_box("KamarCeil", size=(6.4, 6.0, 0.12), loc=(0, 0, 3.45), mat=m_wall, parent=k_root)
    prim_box("KamarWallB", size=(6.4, 0.2, 3.5), loc=(0, 2.8, 1.75), mat=m_wall, parent=k_root)
    prim_box("KamarWallL", size=(0.2, 6.0, 3.5), loc=(-3.1, 0, 1.75), mat=m_wall, parent=k_root)
    prim_box("KamarWallR", size=(0.2, 6.0, 3.5), loc=(3.1, 0, 1.75), mat=m_wall, parent=k_root)
    prim_box("KamarWallF", size=(6.4, 0.2, 3.5), loc=(0, -3.5, 1.75), mat=m_wall, parent=k_root)
    prim_box("KamarRug", size=(2.6, 1.8, 0.022), loc=(-0.2, -0.1, 0.011), mat=m_rug, parent=k_root, bevel=0.01)

    prim_box("WinFrame", size=(1.88, 0.12, 1.36), loc=(0.65, 2.68, 1.98), mat=m_wood, parent=k_root, bevel=0.02)
    m_win = make_image_mat("MatNightWin", os.path.join(tex_dir, "jendela_malam.png"), rough=0.1, emit_str=0.85)
    prim_plane("WinGlass", w=1.7, h=1.18, loc=(0.65, 2.59, 1.98), rot=(math.pi / 2, 0, 0), mat=m_win, parent=k_root)
    prim_box("PosterFrame", size=(0.76, 0.04, 0.96), loc=(-1.35, 2.69, 2.02), mat=m_wood, parent=k_root, bevel=0.01)
    m_pos = make_image_mat("MatBedPoster", os.path.join(tex_dir, "poster_kamar.png"), rough=0.55)
    prim_plane("PosterArt", w=0.68, h=0.88, loc=(-1.35, 2.65, 2.02), rot=(math.pi / 2, 0, 0), mat=m_pos, parent=k_root)

    mb = os.path.join(repo_dir, "public/models/blendkit")
    import_glb(f"{mb}/bk_modern_bed.glb", loc=(K0[0] - 0.35, K0[1] + 1.45, 0.0), rot=(0, 0, 0), scale=(1.0, 1.15, 1.0), name_prefix="BedReal")
    import_glb(f"{mb}/bk_pillow.glb", loc=(K0[0] - 1.15, K0[1] + 1.45, 0.48), rot=(0, 0, math.pi / 2), scale=(0.68, 0.68, 0.68), name_prefix="PillowReal")
    import_glb(f"{mb}/bk_nightstand.glb", loc=(K0[0] + 1.45, K0[1] + 2.1, 0.0), rot=(0, 0, 0), scale=(1.0, 1.0, 1.0), name_prefix="NightstandReal")
    import_glb(f"{mb}/bk_desk_lamp.glb", loc=(K0[0] + 1.45, K0[1] + 2.1, 0.58), rot=(0, 0, -0.6), scale=(1.1, 1.1, 1.1), name_prefix="DeskLampReal")

    # Organic Shape-Key 3D Blanket (smooth tucked drape -> crumpled thrown-aside folds!)
    blanket, blanket_sk, blanket_cuff = make_cloth_blanket("BedBlanketCloth", m_blanket, m_blanket_w,
                                                           loc=(K0[0] + 0.14, K0[1] + 1.45, 0.45))

    lp1 = bpy.data.lights.new("BedLampWarm", type="POINT")
    lp1.energy = 88.0
    lp1.color = (1.0, 0.72, 0.38)
    lp1.shadow_soft_size = 0.28
    lp1_o = bpy.data.objects.new("BedLampWarm", lp1)
    bpy.context.collection.objects.link(lp1_o)
    lp1_o.location = (K0[0] + 1.25, K0[1] + 1.85, 1.18)

    lp2 = bpy.data.lights.new("BedMoonFill", type="AREA")
    lp2.energy = 42.0
    lp2.color = (0.48, 0.68, 1.0)
    lp2.size = 1.6
    lp2_o = bpy.data.objects.new("BedMoonFill", lp2)
    bpy.context.collection.objects.link(lp2_o)
    lp2_o.location = (K0[0] + 0.6, K0[1] + 2.35, 2.0)
    lp2_o.rotation_euler = (math.radians(70), 0, 0)
    lp2_o.visible_camera = False

    # 4. RICH KAMPUNG MODERN + EXTRA REPO GLBS (pos_ronda, jemuran, tiang_lampu, Mustang, trees!)
    mk = os.path.join(repo_dir, "public/models/kit/kampung")
    ma = os.path.join(repo_dir, "public/models/kit/blendkit/alam")

    import_glb(f"{mk}/rumah_dimas.glb", loc=(-6.5, 10.2, 0.0), scale=(0.95, 0.95, 0.95), name_prefix="RumahHero")
    import_glb(f"{mk}/rumah_a.glb", loc=(3.2, 10.6, 0.0), scale=(0.95, 0.95, 0.95), name_prefix="RumahA")
    import_glb(f"{mk}/rumah_b.glb", loc=(18.5, 10.8, 0.0), scale=(0.95, 0.95, 0.95), name_prefix="RumahB")
    import_glb(f"{mk}/rumah_rt.glb", loc=(30.0, 12.0, 0.0), scale=(0.95, 0.95, 0.95), name_prefix="RumahRT")
    import_glb(f"{mk}/rumah_b.glb", loc=(-5.0, -12.0, 0.0), rot=(0, 0, math.pi), scale=(0.92, 0.92, 0.92), name_prefix="RumahS1")
    import_glb(f"{mk}/rumah_a.glb", loc=(12.0, -12.0, 0.0), rot=(0, 0, math.pi), scale=(0.92, 0.92, 0.92), name_prefix="RumahS2")
    import_glb(f"{mk}/rumah_dimas.glb", loc=(28.0, -12.0, 0.0), rot=(0, 0, math.pi), scale=(0.92, 0.92, 0.92), name_prefix="RumahS3")
    import_glb(f"{mb}/bk_mustang_cabrio.glb", loc=(-12.5, 2.1, 0.02), rot=(0, 0, math.pi / 2), scale=(0.92, 0.92, 0.92), name_prefix="CarParked")

    # Extra Indonesian Kampung Realism GLBs!
    import_glb(f"{mk}/pos_ronda.glb", loc=(15.2, 7.6, 0.0), rot=(0, 0, 0.1), scale=(0.82, 0.82, 0.82), name_prefix="PosRonda")
    import_glb(f"{mk}/jemuran.glb", loc=(-2.2, 9.2, 0.0), rot=(0, 0, 0.25), scale=(0.88, 0.88, 0.88), name_prefix="JemuranHero")
    for lx in [-8.5, 6.8, 21.5]:
        import_glb(f"{mk}/tiang_lampu.glb", loc=(lx, 5.5, 0.0), rot=(0, 0, -math.pi / 2), scale=(0.95, 0.95, 0.95), name_prefix=f"Lamp_{lx}")
    for px in [-14.0, 16.5, 36.0]:
        import_glb(f"{mk}/tiang_listrik.glb", loc=(px, 5.6, 0.0), name_prefix=f"Tiang_{px}")

    for idx, (fp, loc, rz, sc) in enumerate([
        (f"{ma}/kelapa-bengkok.glb", (-1.5, 8.2, 0.0), 0.4, 0.92),
        (f"{ma}/pohon-tropis.glb", (7.4, 8.5, -0.15), 1.1, 1.35),
        (f"{ma}/kelapa-bengkok.glb", (15.0, 9.8, 0.0), 2.3, 0.95),
        (f"{ma}/pohon-tropis.glb", (22.5, 10.2, -0.15), 0.7, 1.35),
        (f"{ma}/kelapa-bengkok.glb", (34.5, 9.5, 0.0), 1.6, 1.0),
        (f"{ma}/pohon-tropis.glb", (40.5, 8.0, -0.15), 2.0, 1.4),
        (f"{ma}/kelapa-bengkok.glb", (4.0, -9.8, 0.0), 3.1, 0.9),
    ]):
        import_glb(fp, loc=loc, rot=(0, 0, rz), scale=(sc, sc, sc), name_prefix=f"Tree_{idx}")

    grass_glb = f"{ma}/rumput-rumpun.glb"
    if os.path.exists(grass_glb):
        for gx in [-4.5, -1.8, 0.8, 6.2, 13.8, 19.5, 25.5, 32.0]:
            import_glb(grass_glb, loc=(gx, 5.4, 0.0), rot=(0, 0, gx * 0.7), scale=(1.1, 1.1, 1.1), name_prefix=f"Tuft_{gx}")

    # Trash Bin (X=-0.8, Y=5.4) with animated root so it wobbles when racket lands inside!
    bin_root = make_empty("TrashBinRoot", loc=(-0.8, 5.4, 0.0))
    m_bin = make_pbr_mat("MatBinBlue", (0.1, 0.36, 0.78), rough=0.36, coat=0.3)
    prim_box("TrashBin", size=(0.56, 0.52, 0.92), loc=(0, 0, 0.52), mat=m_bin, parent=bin_root, bevel=0.04)
    prim_box("TrashRim", size=(0.62, 0.58, 0.08), loc=(0, 0, 0.98), mat=m_bin, parent=bin_root, bevel=0.025)

    # Ilmuwan Field Table + Real BlenderKit Microscope (visible L14-L16!)
    lab_tbl = make_empty("LabTableRoot", loc=(4.2, 4.2, 0.0))
    prim_box("LabTblTop", size=(0.82, 0.52, 0.05), loc=(0, 0, 0.82), mat=m_wood, parent=lab_tbl, bevel=0.015)
    for lx in [-0.34, 0.34]:
        for ly in [-0.20, 0.20]:
            prim_box(f"LabLeg_{lx}_{ly}", size=(0.05, 0.05, 0.82), loc=(lx, ly, 0.41), mat=m_wood, parent=lab_tbl)
    import_glb(f"{mb}/bk_microscope.glb", loc=(0.0, 0.0, 0.85), rot=(0, 0, -2.4), scale=(0.95, 0.95, 0.95),
               name_prefix="RealMicroscope", parent=lab_tbl)

    # 5. ZONA B: WARUNG OBAT NYAMUK 3D (X=10.8, Y=7.8) + Swappable Banners + Held Box!
    w_root = make_empty("WarungRoot", loc=(10.8, 7.8, 0.0))
    m_w_wall = make_pbr_mat("MatWarungWall", (0.92, 0.89, 0.82), rough=0.8)
    m_w_green = make_pbr_mat("MatWarungGreen", (0.11, 0.48, 0.28), rough=0.5)
    m_w_cnt = make_pbr_mat("MatWarungCnt", (0.48, 0.30, 0.16), rough=0.65)
    m_box = make_pbr_mat("MatCardboard", (0.64, 0.44, 0.24), rough=0.88, bump_scale=30.0, bump_str=0.1)
    prim_box("WarungBody", size=(3.8, 2.4, 2.95), loc=(0, 0, 1.475), mat=m_w_wall, parent=w_root, bevel=0.04)
    prim_box("WarungCounter", size=(3.9, 0.55, 1.0), loc=(0, -1.3, 0.5), mat=m_w_cnt, parent=w_root, bevel=0.03)
    prim_box("WarungAwning", size=(4.2, 1.35, 0.14), loc=(0, -1.5, 2.92), rot=(0.24, 0, 0), mat=m_w_green, parent=w_root, bevel=0.03)
    prim_box("Kardus1", size=(0.56, 0.46, 0.44), loc=(-2.35, -1.1, 0.22), mat=m_box, parent=w_root, bevel=0.02)
    prim_box("Kardus2", size=(0.52, 0.44, 0.40), loc=(-2.3, -1.05, 0.64), rot=(0, 0, 0.15), mat=m_box, parent=w_root, bevel=0.02)
    # Loose cardboard box that Pedagang drops onto counter at "tutup total"!
    ped_box = prim_box("PedagangBox", size=(0.44, 0.34, 0.32), loc=(10.8, 5.1, 1.05), mat=m_box, bevel=0.02)

    m_sp_tutup = make_image_mat("MatSpTutup", os.path.join(tex_dir, "spanduk_tutup.png"), rough=0.7)
    m_sp_buka = make_image_mat("MatSpBuka", os.path.join(tex_dir, "spanduk_buka.png"), rough=0.7)
    sp_tutup = prim_plane("SpandukTutup", w=3.1, h=1.0, loc=(0, -1.95, 2.30), rot=(math.pi / 2, 0, 0), mat=m_sp_tutup, parent=w_root)
    sp_buka = prim_plane("SpandukBuka", w=3.1, h=1.0, loc=(0, -1.95, 2.30), rot=(math.pi / 2, 0, 0), mat=m_sp_buka, parent=w_root)

    # 6. DIEGETIC 3D SIGNS
    def make_sign_3d(name, tex_file, loc):
        sr = make_empty(name, loc=loc)
        m_post = make_pbr_mat(f"{name}_Post", (0.28, 0.18, 0.1), rough=0.8)
        m_face = make_image_mat(f"{name}_Face", os.path.join(tex_dir, tex_file), rough=0.6)
        prim_box(f"{name}_Board", size=(2.5, 0.1, 1.3), loc=(0, 0, 1.75), mat=m_post, parent=sr, bevel=0.025)
        prim_plane(f"{name}_Art", w=2.36, h=1.18, loc=(0, -0.056, 1.75), rot=(math.pi / 2, 0, 0), mat=m_face, parent=sr)
        prim_box(f"{name}_PL", size=(0.1, 0.1, 1.25), loc=(-0.95, 0, 0.62), mat=m_post, parent=sr, bevel=0.015)
        prim_box(f"{name}_PR", size=(0.1, 0.1, 1.25), loc=(0.95, 0, 0.62), mat=m_post, parent=sr, bevel=0.015)
        return sr

    sign_dbd = make_sign_3d("SignDBD", "papan_dbd.png", (5.4, 6.2, 0.0))
    sign_data = make_sign_3d("SignData", "papan_data.png", (2.0, 6.0, 0.0))
    sign_lowong = make_sign_3d("SignLowong", "papan_lowong.png", (2.0, 6.0, 0.0))
    make_sign_3d("SignKolam", "papan_kolam.png", (27.6, 9.6, 0.0))

    # 7. ZONA C: FISH POND WITH REAL Koi.glb + ANIMATED FROG + WATER RIPPLES!
    p_root = make_empty("PondRoot", loc=(26.5, 6.8, 0.0))
    m_mud = make_pbr_mat("MatPondMud", (0.18, 0.14, 0.09), rough=0.95)
    m_wat = make_water_mat()
    m_rock = make_pbr_mat("MatPondRock", (0.36, 0.35, 0.33), rough=0.84, bump_scale=12.0, bump_str=0.35)
    m_frog = make_pbr_mat("MatFrog", (0.18, 0.48, 0.12), rough=0.36, coat=0.5)
    prim_cyl("PondBase", r1=2.4, r2=2.4, depth=0.04, loc=(0, 0, 0.02), scale=(1.2, 0.9, 1.0), mat=m_mud, parent=p_root)
    prim_cyl("PondWater", r1=2.35, r2=2.35, depth=0.08, loc=(0, 0, 0.12), scale=(1.18, 0.88, 1.0), mat=m_wat, parent=p_root)
    for i in range(18):
        a = (i / 18.0) * math.pi * 2
        prim_sphere(f"PondRock_{i}", radius=0.34, loc=(math.cos(a) * 2.75, math.sin(a) * 2.05, 0.16),
                    scale=(1.1, 0.95, 0.65), mat=m_rock, parent=p_root, seg=12, ring=8)

    koi_glb = os.path.join(repo_dir, "public/models/kit/animals/Koi.glb")
    koi_list = []
    for i, (kx, ky, sc_k) in enumerate([(-0.9, 0.3, 0.155), (0.2, -0.4, 0.145), (1.0, 0.5, 0.15)]):
        kr = make_empty(f"Koi_{i}", loc=(kx, ky, 0.21), parent=p_root)
        if os.path.exists(koi_glb):
            import_glb(koi_glb, loc=(0, 0, 0), rot=(0, 0, 0), scale=(sc_k, sc_k, sc_k), name_prefix=f"RealKoi_{i}", parent=kr)
        else:
            m_koi = make_pbr_mat(f"MatKoi_{i}", (0.95, 0.36, 0.06), rough=0.22, coat=0.8)
            prim_sphere(f"KoiB_{i}", radius=0.14, scale=(1.6, 0.65, 0.8), mat=m_koi, parent=kr)
        koi_list.append(kr)

    frog = prim_sphere("PondFrog", radius=0.19, loc=(2.15, -1.25, 0.36), scale=(1.15, 1.0, 0.82), mat=m_frog, parent=p_root)
    prim_box("FishBenchTop", size=(1.15, 0.45, 0.08), loc=(-3.25, -0.5, 0.46), mat=m_wood, parent=p_root, bevel=0.02)
    prim_box("FishBenchL", size=(0.1, 0.38, 0.46), loc=(-3.7, -0.5, 0.23), mat=m_wood, parent=p_root)
    prim_box("FishBenchR", size=(0.1, 0.38, 0.46), loc=(-2.8, -0.5, 0.23), mat=m_wood, parent=p_root)

    # 8. ANIMATED BIRDS & UPSIDE-DOWN BATS ON PERCH (X=24.5, Y=10.4)
    b_root = make_empty("BirdsRoot", loc=(24.5, 10.4, 0.0))
    prim_cyl("PerchPost", r1=0.08, r2=0.065, depth=2.8, loc=(0, 0, 1.4), mat=m_wood, parent=b_root)
    prim_cyl("PerchBar", r1=0.042, r2=0.042, depth=2.6, loc=(0, 0, 2.65), rot=(0, math.pi / 2, 0), mat=m_wood, parent=b_root)
    m_beak = make_pbr_mat("MatBeak", (0.94, 0.68, 0.14), rough=0.35)
    m_bat = make_pbr_mat("MatBatDark", (0.06, 0.05, 0.08), rough=0.65)
    m_bat_eye = make_pbr_mat("MatBatEye", (1.0, 0.88, 0.22), emission=(1.0, 0.88, 0.22), emit_str=3.0)
    bird_cols = [(0.22, 0.42, 0.72), (0.82, 0.42, 0.16), (0.28, 0.32, 0.38)]
    birds_piv, bats_piv = [], []
    for i, bx in enumerate([-0.85, 0.0, 0.85]):
        bp = make_empty(f"BirdPiv_{i}", loc=(bx, 0, 2.68), parent=b_root)
        mbc = make_pbr_mat(f"MatBird_{i}", bird_cols[i], rough=0.65)
        prim_sphere(f"BirdB_{i}", radius=0.16, loc=(0, 0, 0.14), scale=(0.95, 0.95, 1.18), mat=mbc, parent=bp)
        bh = make_empty(f"BirdHeadPiv_{i}", loc=(0, -0.02, 0.28), parent=bp)
        prim_sphere(f"BirdH_{i}", radius=0.11, loc=(0, -0.02, 0.04), mat=mbc, parent=bh)
        prim_cyl(f"BirdBk_{i}", r1=0.036, r2=0.005, depth=0.1, loc=(0, -0.14, 0.02), rot=(math.pi / 2, 0, 0), mat=m_beak, parent=bh)
        birds_piv.append((bp, bh))
    for i, bx in enumerate([-0.44, 0.44]):
        batp = make_empty(f"BatPiv_{i}", loc=(bx, -0.02, 2.63), parent=b_root)
        prim_sphere(f"BatB_{i}", radius=0.14, loc=(0, 0, -0.21), scale=(0.76, 0.68, 1.25), mat=m_bat, parent=batp)
        for ex in [-0.036, 0.036]:
            prim_sphere(f"BatEye_{i}_{ex}", radius=0.018, loc=(ex, -0.08, -0.29), mat=m_bat_eye, parent=batp)
        bats_piv.append(batp)

    # 9. WILDFLOWERS CLUSTER (X=33.0, Y=5.8)
    fl_root = make_empty("FlowersRoot", loc=(33.0, 5.8, 0.0))
    m_stem = make_pbr_mat("MatStem", (0.14, 0.46, 0.12), rough=0.72)
    m_pollen = make_pbr_mat("MatPollen", (0.96, 0.76, 0.14), rough=0.45)
    flower_pivots = []
    fl_specs = [
        (-0.55, 0.1, (0.92, 0.28, 0.62), 0.76),
        (0.0, -0.15, (0.88, 0.48, 0.92), 0.90),
        (0.52, 0.18, (0.98, 0.78, 0.18), 0.72),
        (-0.25, 0.42, (0.64, 0.34, 0.88), 0.66),
        (0.34, -0.36, (0.98, 0.42, 0.24), 0.80),
    ]
    for i, (fx, fy, col, h) in enumerate(fl_specs):
        fp = make_empty(f"Flower_{i}", loc=(fx, fy, 0.0), parent=fl_root)
        prim_cyl_zup(f"FlStem_{i}", r1=0.026, r2=0.016, depth=h, mat=m_stem, parent=fp)
        m_pet = make_pbr_mat(f"MatPet_{i}", col, rough=0.48, sss=0.2)
        prim_sphere(f"FlCtr_{i}", radius=0.07, loc=(0, 0, h), mat=m_pollen, parent=fp)
        for k in range(5):
            ang = (k / 5.0) * math.pi * 2
            prim_sphere(f"FlP_{i}_{k}", radius=0.075, loc=(math.cos(ang) * 0.12, math.sin(ang) * 0.12, h),
                        scale=(1.25, 0.9, 0.35), mat=m_pet, parent=fp, seg=10, ring=8)
        flower_pivots.append(fp)

    # 10. 3D DUST PUFF PARTICLES (for sprint footsteps & trash-bin impact!)
    m_dust = make_pbr_mat("MatDustPuff", (0.86, 0.82, 0.74), rough=0.95)
    dust_puffs = [prim_sphere(f"DustPuff_{i}", radius=0.14, loc=(0, 0, -30), mat=m_dust, seg=10, ring=8) for i in range(6)]

    return {
        "K0": K0, "blanket": blanket, "blanket_sk": blanket_sk, "blanket_cuff": blanket_cuff,
        "sp_tutup": sp_tutup, "sp_buka": sp_buka, "ped_box": ped_box,
        "sign_dbd": sign_dbd, "sign_data": sign_data, "sign_lowong": sign_lowong,
        "bin_root": bin_root, "lab_tbl": lab_tbl,
        "koi": koi_list, "frog": frog, "birds": birds_piv, "bats": bats_piv,
        "flowers": flower_pivots, "dust": dust_puffs,
    }


# ------------------------------------------------------------------ UPGRADED V2 WORD-LOCKED ANIMATION & MULTI-SHOT CAMERA
def animate_full_story_v2(timing, lipsync, env, cast, racket, mosqs, monsters):
    scene = bpy.context.scene
    ls = timing["lineStarts"]
    TOTAL = timing["total"]
    visemes = lipsync["visemes"]
    rms = lipsync["rms"]
    scene.frame_start = 1
    scene.frame_end = TOTAL
    scene.render.fps = 30

    def kf_loc(o, f, v):
        o.location = v
        o.keyframe_insert("location", frame=f)

    def kf_rot(o, f, v):
        o.rotation_euler = v
        o.keyframe_insert("rotation_euler", frame=f)

    def kf_sc(o, f, v):
        o.scale = v
        o.keyframe_insert("scale", frame=f)

    def set_vis(o, f, vis):
        o.hide_render = not vis
        o.keyframe_insert("hide_render", frame=f)
        for ch in o.children_recursive:
            ch.hide_render = not vis
            ch.keyframe_insert("hide_render", frame=f)

    # Camera + Track Target + Optical DoF (with Rack Focus!)
    cam_data = bpy.data.cameras.new("MainCam")
    cam_data.lens = 35.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 420.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 2.8
    cam_obj = bpy.data.objects.new("MainCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    cam_target = make_empty("CamTarget", loc=(-50, 1.4, 0.9))
    focus_empty = make_empty("CamFocusObj", loc=(-50, 1.4, 0.9))
    cns = cam_obj.constraints.new("TRACK_TO")
    cns.target = cam_target
    cns.track_axis = "TRACK_NEGATIVE_Z"
    cns.up_axis = "UP_Y"
    cam_data.dof.focus_object = focus_empty

    K0 = env["K0"]
    kamu = cast["kamu"]
    pedagang = cast["pedagang"]
    pemancing = cast["pemancing"]
    ilmuwan = cast["ilmuwan"]

    def line_of(f0):
        idx = 0
        for i in range(len(ls)):
            if f0 >= ls[i]:
                idx = i
        return idx

    # Helper to apply full articulated character state (with overlapping follow-through & blinking & eye gaze!)
    def apply_human(ch, f, f0, st, seed=0, speaking=False):
        t = f0 / 30.0
        kf_loc(ch["root"], f, st["loc"])
        kf_rot(ch["root"], f, st["rot"])

        # Pelvis bounce + hip sway + hip roll/twist
        breath = math.sin(t * 2.6 + seed) * 0.010
        kf_loc(ch["pelvis"], f, (st.get("hip_sway", 0.0), 0.0, 0.86 + st.get("bob", breath)))
        kf_rot(ch["pelvis"], f, (st.get("pelvis_p", 0.0), st.get("pelvis_r", 0.0), st.get("pelvis_y", 0.0)))

        # 2-segment spine (spine1 leads, chest adds twist & breathing!)
        kf_rot(ch["spine1"], f, (st.get("spine_p", 0.0), st.get("spine_r", 0.0), st.get("spine_y", 0.0)))
        kf_rot(ch["chest"], f, (st.get("chest_p", 0.0) + math.sin(t * 2.6 + seed - 0.3) * 0.015,
                                st.get("chest_r", 0.0), st.get("chest_y", 0.0)))

        # Neck + Head (nods subtly on accented audio peaks when speaking!)
        amp = rms[min(TOTAL - 1, f0)] if speaking else 0.0
        nod_acc = amp * 0.08 * math.sin(t * 11.0 + seed) if speaking else 0.0
        kf_rot(ch["neck"], f, (st.get("neck_p", 0.0) + nod_acc * 0.4, 0.0, st.get("neck_y", 0.0)))
        kf_rot(ch["head"], f, (st.get("head_p", 0.03) + nod_acc, st.get("head_r", 0.0), st.get("head_y", 0.0)))

        # Lip-Sync Mouth (combining real audio viseme + emotion override!)
        mo_base, mw_base, _ = visemes[min(TOTAL - 1, f0)]
        if "mouth_override" in st and st["mouth_override"] is not None:
            mo, mw = st["mouth_override"]
        elif speaking:
            mo = max(0.14, mo_base * 1.12)
            mw = mw_base
        else:
            mo, mw = st.get("mouth_idle", (0.20, 1.05))
        kf_sc(ch["mouth"], f, (mw, 1.0, mo))

        # Eyes: Natural Blinks + Eye Saccades / Gaze + Angled Emotional Brows!
        sleeping = st.get("sleeping", False)
        blink = 1.05 if sleeping else max(st.get("lid_close", 0.0), blink_curve(f0, seed))
        lid_z = max(0.01, blink)
        gaze_x, gaze_z = st.get("gaze", (0.0, 0.0))
        brow_dz = st.get("brow_dz", 0.0)
        brow_ang = st.get("brow_ang", 0.0)  # + = angry V, - = worried/sad
        for s_s, side in [(-1, "L"), (1, "R")]:
            kf_sc(ch["lids"][side], f, (1.03, 0.94, lid_z))
            kf_rot(ch["eyes"][side], f, (gaze_z, 0.0, gaze_x))
            kf_loc(ch["brows"][side], f, (s_s * 0.058, 0.160, 0.224 + brow_dz))
            kf_rot(ch["brows"][side], f, (0.0, s_s * brow_ang, 0.0))

        # Clavicles + Shoulders + Elbows + Wrists
        for side in ("L", "R"):
            kf_rot(ch[f"clav_{side}"], f, st.get(f"clav_{side}", (0.0, 0.0, 0.0)))
            kf_rot(ch[f"sh_{side}"], f, st.get(f"sh_{side}", (0.12, 0.12 if side == "L" else -0.12, 0.0)))
            kf_rot(ch[f"el_{side}"], f, st.get(f"el_{side}", (0.25, 0.0, 0.0)))
            kf_rot(ch[f"wrist_{side}"], f, st.get(f"wrist_{side}", (0.0, 0.0, 0.0)))

        # Legs with automatic Ankle Counter-Pitch (feet stay planted flat on ground!)
        for side in ("L", "R"):
            hx_a, hy_a, hz_a = st.get(f"hip_{side}", (0.0, 0.0, 0.0))
            kx_a = st.get(f"knee_{side}", 0.0)
            fx_a = st.get(f"foot_{side}", -(hx_a + kx_a) * 0.85)
            kf_rot(ch[f"hip_{side}"], f, (hx_a, hy_a, hz_a))
            kf_rot(ch[f"knee_{side}"], f, (kx_a, 0.0, 0.0))
            kf_rot(ch[f"foot_{side}"], f, (fx_a, 0.0, 0.0))

    # Helper for natural walking / running cycle!
    def gait_pose(phase, sprint=False):
        amp_h = 0.82 if sprint else 0.44
        amp_k = 1.15 if sprint else 0.58
        amp_arm = 0.92 if sprint else 0.45
        hl = math.sin(phase) * amp_h
        hr = -hl
        kl = -max(0.0, -math.cos(phase)) * amp_k - (0.14 if sprint else 0.06)
        kr = -max(0.0, math.cos(phase)) * amp_k - (0.14 if sprint else 0.06)
        bob = abs(math.sin(phase)) * (0.11 if sprint else 0.045) - (0.04 if sprint else 0.015)
        return {
            "bob": bob,
            "pelvis_y": math.sin(phase) * (0.16 if sprint else 0.08),
            "pelvis_r": math.cos(phase) * (0.07 if sprint else 0.04),
            "chest_y": -math.sin(phase) * (0.22 if sprint else 0.10),
            "hip_L": (hl, 0, 0), "hip_R": (hr, 0, 0),
            "knee_L": kl, "knee_R": kr,
            "sh_L": (-math.sin(phase) * amp_arm, 0.16, 0),
            "sh_R": (math.sin(phase) * amp_arm, -0.16, 0),
            "el_L": (1.05 if sprint else 0.48, 0, 0),
            "el_R": (1.05 if sprint else 0.48, 0, 0),
        }

    # Main 1811-frame animation loop
    for f in range(1, TOTAL + 1):
        f0 = f - 1
        t = f0 / 30.0
        li = line_of(f0)
        l_start = ls[li]
        l_end = ls[li + 1] if li + 1 < len(ls) else TOTAL
        u = clamp01((f0 - l_start) / max(1, l_end - l_start))
        amp = rms[min(TOTAL - 1, f0)]

        # ---- VISIBILITY OF SWAPPABLE SIGNS, BANNERS & LAB TABLE ----
        set_vis(env["sp_tutup"], f, li < 19)
        set_vis(env["sp_buka"], f, li >= 19)
        set_vis(env["sign_dbd"], f, li < 14)
        set_vis(env["sign_data"], f, 14 <= li < 16)
        set_vis(env["sign_lowong"], f, 16 <= li < 19)
        set_vis(env["lab_tbl"], f, 14 <= li <= 16)

        # ---- DEFAULT STATES FOR ALL 4 ACTORS ----
        kamu_st = {"loc": (-3.6, 5.2, 0.0), "rot": (0, 0, math.pi), "sleeping": False}
        ped_st = {
            "loc": (10.8, 5.4, 0.0), "rot": (0, 0, math.pi),
            "sh_L": (0.2, 0.15, 0), "sh_R": (0.2, -0.15, 0),
            "el_L": (0.35, 0, 0), "el_R": (0.35, 0, 0),
        }
        pem_st = {
            "loc": (23.35, 6.25, -0.35), "rot": (0, 0, -math.pi / 2),
            "hip_L": (1.35, 0, 0), "hip_R": (1.35, 0, 0),
            "knee_L": -1.35, "knee_R": -1.35, "foot_L": 0.0, "foot_R": 0.0,
            "sh_R": (0.85, -0.15, 0), "el_R": (0.55, 0, 0),
            "sh_L": (0.45, 0.2, 0), "el_L": (0.65, 0, 0),
        }
        ilm_st = {"loc": (3.1, 3.6, -30.0), "rot": (0, 0, math.pi + 0.4)}

        kamu_speaking = False
        ilm_speaking = False
        ped_speaking = False

        # Defaults for props & effects
        rk_held = 0.0  # 1.0 = locked inside Kamu's right hand via Child-Of!
        rk_world_loc = (-0.75, 5.4, 0.65)
        rk_world_rot = (0.3, 0.5, 0.6)
        rk_leaf = 0.001
        rk_spark = 0.001
        bin_rot = (0.0, 0.0, 0.0)
        ped_box_loc = (10.8, 6.3, 1.18)
        ped_box_rot = (0.0, 0.0, 0.1)
        cam_shake = 0.0
        cam_roll = 0.0
        focus_loc = None

        # Blanket Shape Key: 0.0 = tucked cleanly on mattress, 1.0 = crumpled pushed aside!
        sleeping_now = (li == 0 and f0 < 24) or (li == 3)
        bl_val = 0.0 if sleeping_now else (ramp(f0, 22, 30, ease_out_cubic) if li == 0 else 1.0)
        env["blanket_sk"].value = bl_val
        env["blanket_sk"].keyframe_insert("value", frame=f)
        kf_loc(env["blanket"], f, (K0[0] + 0.14, K0[1] + 1.45, 0.45 + (math.sin(t * 2.2) * 0.008 if sleeping_now else 0.0)))
        env["blanket_cuff"].hide_render = (bl_val > 0.35)
        env["blanket_cuff"].keyframe_insert("hide_render", frame=f)

        # Hide dust puffs by default
        dust_states = [(0, 0, -30, 0.01) for _ in range(6)]

        # =====================================================================
        # SCENE-BY-SCENE WORD-LOCKED ACTING & MULTI-SHOT CAMERA CHOREOGRAPHY
        # =====================================================================

        if li == 0:
            # L00 [0-71]: Satu(0-11) nyamuk(11-20) aja(20-36) bikin(36-49) tidur(49-56) rusak.(56-71)
            if f0 < 24:
                # 0-23: Sleeping peacefully, ear/brow twitches when mosquito buzzes by at f16!
                twitch = pulse(f0, 15, 19, 24)
                kamu_st.update({
                    "loc": (K0[0] + 0.36, K0[1] + 1.45, 0.44),
                    "rot": (0.38, math.pi / 2.0, math.pi),
                    "sleeping": (f0 < 20),
                    "lid_close": 0.0 if f0 >= 20 else 1.05,
                    "brow_dz": -0.008 * twitch,
                    "brow_ang": 0.35 * twitch,
                    "head_p": 0.04 - 0.14 * twitch,
                    "mouth_idle": (0.16, 1.0),
                    "sh_R": (0.08, -0.1, 0), "sh_L": (0.08, 0.1, 0),
                })
                rk_held = 0.0
                rk_world_loc = (K0[0] + 1.18, K0[1] + 1.85, 0.68)
                rk_world_rot = (0.35, 0.3, 0.8)
                c_loc = (K0[0] + 0.15, K0[1] - 2.80 + u * 0.25, 1.72)
                t_loc = (K0[0] - 0.22, K0[1] + 1.38, 0.82)
                lens = 30.0
            else:
                # 24-71: Jumps awake beside bed -> ANTICIPATION wind-up (36-54) -> EXPLOSIVE PLAK! (56-71)
                rk_held = 1.0
                jump_in = ramp(f0, 24, 32, ease_out_back)
                antic = ramp(f0, 36, 53, ease_io)
                swat = ramp(f0, 54, 60, ease_out_back)
                settle = ramp(f0, 61, 70, ease_io)

                # Arm wind-up BACK during "bikin tidur" (36-53), then SNAPS across on "rusak." (56!)
                sh_rx = lerp(1.25, 2.35, antic) - swat * 1.45 + settle * 0.25
                sh_ry = lerp(-0.25, -0.75, antic) + swat * 1.15
                chest_y = lerp(0.0, -0.42, antic) + swat * 0.88 - settle * 0.2
                knee_b = -0.25 * pulse(f0, 24, 30, 36) - 0.28 * antic + 0.18 * swat
                kamu_st.update({
                    "loc": (K0[0] + 0.44, K0[1] + 0.34, 0.0),
                    "rot": (0, 0, math.pi - 0.20),
                    "bob": -0.06 * antic + 0.08 * pulse(f0, 54, 57, 62),
                    "spine_p": 0.08 + 0.14 * swat,
                    "chest_y": chest_y,
                    "head_y": -chest_y * 0.55,
                    "head_p": 0.10 - 0.08 * swat,
                    "gaze": (-0.28 * (1.0 - swat), 0.18 * (1.0 - swat)),
                    "brow_dz": -0.014,
                    "brow_ang": 0.42,
                    "mouth_override": (1.28 if 54 <= f0 <= 66 else 0.72, 1.18),
                    "sh_R": (sh_rx, sh_ry, 0), "el_R": (0.45 + 0.4 * antic - 0.25 * swat, 0, 0),
                    "wrist_R": (0.35 * swat, 0, 0.4 * swat),
                    "sh_L": (0.55 + 0.3 * swat, 0.45, 0), "el_L": (0.85, 0, 0),
                    "hip_L": (-knee_b * 0.5, 0, 0), "hip_R": (-knee_b * 0.5, 0, 0),
                    "knee_L": knee_b, "knee_R": knee_b,
                })
                # BIG Electric Spark + Camera Punch & Impact Shake right on "rusak." (f56)!
                rk_spark = 1.65 * pulse(f0, 54, 57, 65) + 0.001
                cam_shake = 0.10 * pulse(f0, 55, 57, 64)
                punch = ramp(f0, 54, 59, ease_out_cubic)
                c_loc = (K0[0] + 0.22, K0[1] - lerp(2.75, 2.25, punch), lerp(1.70, 1.56, punch))
                t_loc = (K0[0] + 0.18, K0[1] + 0.55, 1.24)
                lens = lerp(29.0, 35.0, punch)

        elif li == 1:
            # L01 [71-167]: Kalo(81) semua(88) musnah,(96-110) harusnya(110-133) hidup(133-140) damai.(140-154)
            rk_held = 1.0
            kamu_speaking = True
            if f0 < 110:
                # Shot 1A (71-109): Walks 2 lively steps forward onto sidewalk, swings racket proudly at "musnah"!
                walk_u = ramp(f0, 71, 95, ease_io)
                gp = gait_pose((f0 - 71) * 0.38, sprint=False) if f0 < 96 else {}
                musnah = ramp(f0, 94, 106, ease_out_back)
                kamu_st.update(gp)
                kamu_st.update({
                    "loc": (lerp(-4.3, -3.5, walk_u), lerp(5.8, 5.1, walk_u), 0.0),
                    "rot": (0, 0, math.pi - 0.18),
                    "chest_p": -0.05 * musnah,
                    "head_y": 0.12 * math.sin(t * 3.0),
                    "sh_R": (lerp(0.45, 1.75, musnah), -0.32, 0),
                    "el_R": (lerp(0.65, 0.35, musnah), 0, 0),
                    "sh_L": (0.35 + amp * 0.35, 0.28, 0),
                    "el_L": (0.65, 0, 0),
                })
                c_loc = (-2.7, -0.8, 1.62)
                t_loc = (-3.6, 5.2, 1.22)
                lens = 34.0
            else:
                # Shot 1B (110-166): CLOSE-UP HERO SHOT — peaceful blissful grin & open relaxed arms on "harusnya hidup damai."!
                bliss = ramp(f0, 126, 146, ease_out_back)
                kamu_st.update({
                    "loc": (-3.5, 5.1, 0.0),
                    "rot": (0, 0, math.pi - 0.08),
                    "hip_sway": math.sin(t * 2.2) * 0.03,
                    "chest_p": -0.08 * bliss,
                    "head_p": 0.10 * bliss,
                    "head_r": 0.10 * bliss,
                    "lid_close": 0.42 * bliss,
                    "brow_dz": 0.012 * bliss,
                    "brow_ang": -0.15 * bliss,
                    "sh_R": (0.28 + 0.18 * bliss, -0.35 - 0.72 * bliss, 0),
                    "el_R": (0.35, 0, 0),
                    "sh_L": (0.28 + 0.18 * bliss, 0.35 + 0.72 * bliss, 0),
                    "el_L": (0.35, 0, 0),
                })
                c_loc = (-3.2, 1.45, 1.46)
                t_loc = (-3.5, 5.1, 1.38)
                lens = 48.0

        elif li == 2:
            # L02 [167-233]: Gimana kalo semua nyamuk hilang sedetik? — Sweeping Drone Establishing Crane!
            rk_held = 1.0
            kamu_st.update({
                "loc": (-3.5, 5.1, 0.0), "rot": (0, 0, math.pi),
                "sh_R": (1.1 + math.sin(t * 4) * 0.2, -0.3, 0), "el_R": (0.5, 0, 0),
            })
            c_loc = (lerp(-2.5, 5.2, ease_io(u)), lerp(-8.5, -10.8, u), lerp(4.8, 6.6, ease_io(u)))
            t_loc = (lerp(0.5, 5.0, u), 5.5, 1.7)
            lens = 28.0

        elif li == 3:
            # L03 [233-318]: Malam pertama, kamu tidur paling nyenyak. — Cozy Sleep with Gentle Dolly!
            kamu_st.update({
                "loc": (K0[0] + 0.36, K0[1] + 1.45, 0.44),
                "rot": (0.38, math.pi / 2.0, math.pi),
                "sleeping": True,
                "bob": 0.0,
                "brow_dz": 0.008,
                "brow_ang": -0.12,
                "mouth_override": (0.26, 1.25),  # blissful peaceful sleep smile!
                "sh_R": (0.12, -0.1, 0), "sh_L": (0.12, 0.1, 0),
            })
            rk_held = 0.0
            rk_world_loc = (0, 0, -30)
            c_loc = (K0[0] + 0.22 - u * 0.32, K0[1] - 2.65 + u * 0.38, 1.70 - u * 0.08)
            t_loc = (K0[0] - 0.38, K0[1] + 1.45, 0.72)
            lens = lerp(30.0, 34.0, u)

        elif li == 4:
            # L04 [318-396]: Raket(318) nyamuk(329) langsung(341-358) masuk(358-365) tempat(365-373) sampah.(373-383)
            # Word-locked Pixar Throw: inspect (318-340) -> BIG wind-up (341-357) -> SNAP RELEASE (358) -> bin wobble (373)!
            kamu_speaking = (f0 < 358)
            antic = ramp(f0, 340, 356, ease_in_back)
            throw_rel = ramp(f0, 357, 366, ease_out_back)
            wipe = ramp(f0, 375, 394, ease_io)

            if f0 < 358:
                rk_held = 1.0
                sh_rx = lerp(0.95, 2.55, antic)
                sh_ry = lerp(-0.2, -0.55, antic)
                chest_y = lerp(0.15, -0.62, antic)
                spine_p = -0.16 * antic
            else:
                rk_held = 0.0
                fly_t = clamp01((f0 - 358) / 16.0)
                if f0 < 374:
                    rk_world_loc = (
                        lerp(-2.65, -0.80, fly_t),
                        lerp(5.15, 5.40, fly_t),
                        lerp(1.48, 0.92, fly_t) + math.sin(fly_t * math.pi) * 1.42
                    )
                    rk_world_rot = (fly_t * 6.5, fly_t * 8.2, 0.3)
                else:
                    rk_world_loc = (-0.78, 5.40, 0.68)
                    rk_world_rot = (0.3, 0.5, 0.6)
                sh_rx = lerp(2.55, 0.55, throw_rel) + math.sin(wipe * math.pi * 4) * 0.15 * wipe
                sh_ry = lerp(-0.55, 0.35, throw_rel)
                chest_y = lerp(-0.62, 0.45, throw_rel) * (1.0 - wipe)
                spine_p = lerp(-0.16, 0.22, throw_rel) * (1.0 - wipe)

            # Bin recoils & wobbles on impact at f373 ("sampah.")!
            if 373 <= f0 <= 388:
                wob = math.sin((f0 - 373) * 1.2) * math.exp(-(f0 - 373) * 0.2)
                bin_rot = (0.0, wob * 0.24, 0.0)
                cam_shake = 0.04 * pulse(f0, 372, 374, 380)
                for di in range(3):
                    du = (f0 - 373) / 14.0
                    ang = di * 2.1
                    dust_states[di] = (-0.8 + math.cos(ang) * 0.4 * du, 5.4 + math.sin(ang) * 0.4 * du,
                                       1.02 + 0.45 * du, max(0.01, (1.0 - du) * 1.1))

            kamu_st.update({
                "loc": (-3.05, 5.2, 0.0),
                "rot": (0, 0, -math.pi / 2.0 + 0.18),
                "spine_p": spine_p,
                "chest_y": chest_y,
                "head_y": -chest_y * 0.4,
                "gaze": (0.2, 0.08 if f0 < 373 else 0.0),
                "sh_R": (sh_rx, sh_ry, 0), "el_R": (0.45 + 0.35 * wipe, 0, 0),
                "sh_L": (0.75 * antic + 0.55 * wipe, 0.35, 0), "el_L": (0.55 + 0.4 * wipe, 0, 0),
                "hip_L": (0.18 * antic, 0, 0), "knee_L": -0.22 * antic,
            })
            c_loc = (lerp(-1.95, -1.65, u), -2.1, 1.72)
            t_loc = (lerp(-2.1, -1.35, ramp(f0, 356, 374)), 5.3, 1.15)
            lens = 31.0

        elif li == 5:
            # L05 [396-458]: Warung(396) obat(402) nyamuk(409) langsung(422-437) tutup(437-446) total.(446-458)
            # Pedagang holds cardboard box -> slumps & drops box onto counter right at "tutup total." (f437)!
            kamu_st["loc"] = (-3.1, 5.2, -30.0)
            ped_speaking = True
            slump = ramp(f0, 434, 448, ease_out_back)
            ped_st.update({
                "loc": (10.8, 5.5, 0.0),
                "rot": (0, 0, math.pi),
                "spine_p": 0.24 * slump,
                "head_p": -0.32 * slump + math.sin(t * 4.5) * 0.08 * (1.0 - slump),
                "head_y": math.sin(t * 5.0) * 0.28 * (1.0 - slump),
                "brow_dz": -0.012 * slump,
                "brow_ang": -0.35 * slump,
                "lid_close": 0.35 * slump,
                "sh_L": (lerp(0.95, 0.15, slump), 0.35, 0),
                "sh_R": (lerp(0.95, 0.15, slump), -0.35, 0),
                "el_L": (lerp(1.15, 0.35, slump), 0, 0),
                "el_R": (lerp(1.15, 0.35, slump), 0, 0),
            })
            # Box drops cleanly onto counter beside Pedagang at f437!
            ped_box_loc = (lerp(10.8, 9.95, slump), lerp(5.15, 6.42, slump), lerp(1.06, 1.18, slump) + math.sin(slump * math.pi) * 0.16)
            ped_box_rot = (0.0, 0.0, 0.18 * slump)
            c_loc = (10.8 + u * 0.25, lerp(-2.7, -1.9, ramp(f0, 434, 456)), 1.80)
            t_loc = (10.8, 6.8, 1.68)
            lens = lerp(30.0, 34.0, ramp(f0, 434, 456))

        elif li == 6:
            # L06 [458-556]: DBD(473) dan(483) malaria(506) ikut(516-535) tamat.(535-544)
            # Points proudly at DBD sign -> BIG CELEBRATION JUMP V-CHEER right on "ikut tamat." (f518-544)!
            kamu_speaking = True
            pt_dbd = ramp(f0, 468, 484, ease_out_back)
            crouch = pulse(f0, 512, 519, 524)
            jump = pulse(f0, 522, 533, 546)
            land = pulse(f0, 544, 548, 555)
            kamu_st.update({
                "loc": (3.8, 5.2, 0.42 * jump),
                "rot": (0, 0, math.pi - 0.18 * (1.0 - jump)),
                "bob": -0.14 * crouch - 0.08 * land,
                "spine_p": 0.20 * crouch - 0.12 * jump,
                "head_p": 0.16 * jump,
                "brow_dz": 0.018 * jump,
                "mouth_override": (1.05, 1.28) if jump > 0.2 else None,
                "sh_L": (lerp(0.35, 1.35, pt_dbd) + 1.32 * jump, 0.38 + 0.48 * jump, 0),
                "el_L": (0.28 - 0.18 * jump, 0, 0),
                "sh_R": (0.35 + 2.32 * jump - 0.4 * crouch, -0.35 - 0.48 * jump, 0),
                "el_R": (0.38 - 0.28 * jump, 0, 0),
                "hip_L": (0.42 * crouch - 0.25 * jump + 0.25 * land, 0, 0),
                "hip_R": (0.42 * crouch + 0.35 * jump + 0.25 * land, 0, 0),
                "knee_L": -0.72 * crouch - 0.55 * jump - 0.45 * land,
                "knee_R": -0.72 * crouch - 0.85 * jump - 0.45 * land,
            })
            c_loc = (4.7, lerp(-1.7, -1.1, ramp(f0, 515, 545)), 1.68 + 0.12 * jump)
            t_loc = (4.65, 6.0, 1.48 + 0.18 * jump)
            lens = 32.0

        elif li == 7:
            # L07 [556-631]: Tujuh ratus ribu nyawa selamat per tahun. — Heroic Golden-Hour Crane!
            kamu_st.update({
                "loc": (3.8, 5.2, 0.0), "rot": (0, 0, math.pi),
                "sh_L": (2.35 + math.sin(t * 7) * 0.22, 0.55, 0),
                "sh_R": (2.35 - math.sin(t * 7) * 0.22, -0.55, 0),
                "el_L": (0.15, 0, 0), "el_R": (0.15, 0, 0),
                "mouth_override": (0.75, 1.25),
            })
            c_loc = (lerp(4.0, 11.2, ease_io(u)), -7.4, 4.1)
            t_loc = (lerp(4.8, 11.2, u), 5.6, 1.55)
            lens = 28.0

        elif li in (8, 9):
            # L08 [631-740]: Tapi dua minggu kemudian, kolam sepi.
            # L09 [740-818]: Jentik nyamuk itu pakan ikan dan katak.
            kamu_st["loc"] = (0, 0, -30.0)
            sepi = ramp(f0, 682, 706, ease_io)
            # Pemancing sighs, drops rod tip & scratches head at "kolam sepi." (f686)!
            pem_st.update({
                "spine_p": 0.14 * sepi,
                "head_p": -0.26 * sepi + math.sin(t * 2.0) * 0.06,
                "head_y": math.sin(t * 1.4) * 0.22 * sepi,
                "sh_R": (lerp(0.95, 0.45, sepi) + math.sin(t * 2.5) * 0.06, -0.15, 0),
                "el_R": (lerp(0.55, 0.35, sepi), 0, 0),
                "sh_L": (lerp(0.45, 1.85, pulse(f0, 692, 712, 738)), 0.35, 0),
                "el_L": (lerp(0.65, 1.35, pulse(f0, 692, 712, 738)), 0, 0),
                "brow_ang": -0.3 * sepi,
            })
            # Real Koi.glb swimming visibly near water surface, then diving deeper as pond empties!
            for i, kr in enumerate(env["koi"]):
                ang = t * 0.65 + i * 2.1
                r_swim = 0.85 + 0.18 * i
                kz = 0.22 - 0.14 * sepi if i == 0 else 0.21 - 0.06 * sepi
                kf_loc(kr, f, (math.cos(ang) * r_swim, math.sin(ang) * r_swim * 0.72, kz))
                kf_rot(kr, f, (0.0, 0.0, ang + math.pi / 2 + math.sin(t * 7.5 + i) * 0.14))
            # Frog breathes/croaks hungrily on rock!
            fr_sc = 1.0 + 0.14 * abs(math.sin(t * 4.5))
            kf_sc(env["frog"], f, (1.15 * fr_sc, 1.0 * fr_sc, 0.82))

            if li == 8:
                if f0 < 686:
                    c_loc = (24.4, -2.5, 3.6)
                    t_loc = (25.2, 6.8, 0.84)
                    lens = 28.0
                else:
                    # Punch-in on disappointed Pemancing + empty pond right at "kolam sepi."!
                    c_loc = (24.6, 0.2, 2.35)
                    t_loc = (24.8, 6.6, 0.92)
                    lens = 34.0
            else:
                # L09: Low water-level close-up across real Koi & Frog!
                c_loc = (lerp(25.2, 27.6, u), lerp(1.5, 2.2, u), 1.35)
                t_loc = (26.8, 6.6, 0.35)
                lens = 38.0

        elif li == 10:
            # L10 [818-871]: Burung dan kelelawar ikut kelaparan.
            kamu_st["loc"] = (0, 0, -30.0)
            droop_b = ramp(f0, 845, 868, ease_io)
            for i, (bp, bh) in enumerate(env["birds"]):
                kf_rot(bp, f, (0.22 * droop_b, 0.0, math.sin(t * 2.0 + i) * 0.18))
                kf_rot(bh, f, (-0.38 * droop_b + math.sin(t * 4.0 + i) * 0.12, 0.0, math.sin(t * 3.0 + i) * 0.35))
            for i, batp in enumerate(env["bats"]):
                kf_rot(batp, f, (math.sin(t * 2.8 + i) * 0.12, math.sin(t * 1.9 + i) * 0.15, 0.0))
            c_loc = (24.5, lerp(4.6, 5.5, u), 2.72)
            t_loc = (24.5, 10.4, 2.68)
            lens = 38.0

        elif li in (11, 12):
            # L11 [871-976]: Ternyata nyamuk jantan minum nektar, bukan darah.
            # L12 [976-1055]: Jadi bunga liar kehilangan tukang kawinnya.
            kamu_st["loc"] = (0, 0, -30.0)
            for i, fp in enumerate(env["flowers"]):
                # Cascading staggered wilt during L12 ("kehilangan tukang kawinnya")!
                dr = 0.0 if li == 11 else ramp(f0, 985 + i * 8, 1025 + i * 8, ease_out_cubic) * 1.02
                kf_rot(fp, f, (dr + math.sin(t * 2.2 + i) * 0.04, 0, 0))
            if li == 11:
                c_loc = (lerp(32.3, 32.85, u), lerp(2.5, 3.3, u), 1.28)
                t_loc = (33.0, 5.75, 0.88)
                lens = 42.0
            else:
                c_loc = (lerp(32.85, 33.9, u), lerp(3.3, 2.1, u), 1.48)
                t_loc = (33.0, 5.8, 0.52)
                lens = 36.0

        elif li == 13:
            # L13 [1055-1129]: Kamu(1055) mikir:(1063-1081) ah,(1081-1087) masih(1087) untung(1099) besar.(1106-1116)
            # CLOSE-UP EXPRESSIVE COMEDIC ACTING: chin-think -> smug shrug -> proud hands-on-hips!
            kamu_speaking = True
            shrug = pulse(f0, 1078, 1086, 1098)
            smug = ramp(f0, 1094, 1112, ease_out_back)
            kamu_st.update({
                "loc": (0.8, 3.6, 0.0),
                "rot": (0, 0, math.pi - 0.10),
                "hip_sway": 0.045 * smug,
                "chest_p": -0.10 * smug,
                "head_p": 0.08 * smug - 0.06 * (1.0 - smug),
                "head_r": 0.14 * smug - 0.08 * (1.0 - smug),
                "gaze": (0.28 * (1.0 - smug), 0.15 * (1.0 - smug)),
                "lid_close": 0.36 * smug,  # cocky half-lidded eyes!
                "brow_dz": 0.015 * shrug + 0.010 * smug,
                "clav_L": (0, 0, -0.22 * shrug), "clav_R": (0, 0, 0.22 * shrug),
                "sh_R": (0.16 + 0.25 * shrug, -0.22 - 0.56 * smug, 0),
                "el_R": (0.25, 1.15 * smug, 0),
                "sh_L": (0.16 + 0.25 * shrug, 0.22 + 0.56 * smug, 0),
                "el_L": (0.25, -1.15 * smug, 0),
            })
            c_loc = (0.88, -0.4 + u * 0.35, 1.46)
            t_loc = (0.8, 3.6, 1.32)
            lens = 45.0

        elif li == 14:
            # L14 [1129-1201]: Eh,(1129) ilmuwan(1140) dateng(1152) bawa(1164) kabar(1169) ngeselin.(1177-1190)
            # Ilmuwan brisk walk-in -> taps/points at Kamu -> Kamu's smug face drops to annoyed frown!
            walk_i = ramp(f0, 1129, 1164, ease_io)
            igp = gait_pose((f0 - 1129) * 0.42, sprint=False) if f0 < 1164 else {}
            kabar = ramp(f0, 1164, 1185, ease_out_back)
            ilm_speaking = (f0 >= 1164)
            ilm_st.update(igp)
            ilm_st.update({
                "loc": (lerp(5.8, 3.05, walk_i), 3.6, 0.0),
                "rot": (0, 0, math.pi + 0.45),
                "head_y": 0.25,
                "sh_L": (lerp(0.35, 1.35, kabar) + amp * 0.25, 0.35, 0),
                "el_L": (0.45, 0, 0),
                "sh_R": (0.85, -0.25, 0), "el_R": (0.95, 0, 0),  # holding real lab flask!
            })
            annoy = ramp(f0, 1166, 1182, ease_out_back)
            kamu_st.update({
                "loc": (0.8, 3.6, 0.0),
                "rot": (0, 0, math.pi - 0.38 * ramp(f0, 1142, 1164)),
                "head_y": -0.35 * ramp(f0, 1140, 1160),
                "head_r": -0.14 * annoy,
                "gaze": (-0.32, 0.0),
                "brow_dz": -0.012 * annoy,
                "brow_ang": 0.30 * annoy,
                "mouth_override": (0.14, 0.85),
                "sh_L": (0.35, 0.2, 0), "sh_R": (0.35, -0.2, 0),
            })
            c_loc = (1.95, -4.3 + u * 0.35, 1.72)
            t_loc = (1.95, 4.4, 1.36)
            lens = 32.0

        elif li == 15:
            # L15 [1201-1295]: Dari(1201) tiga ribu lima ratus jenis,(1205-1259) yang berbahaya cuma empat puluh.(1262-1296)
            ilm_speaking = True
            big_g = pulse(f0, 1204, 1232, 1258)
            small_g = ramp(f0, 1266, 1284, ease_out_back)
            ilm_st.update({
                "loc": (3.05, 3.6, 0.0), "rot": (0, 0, math.pi + 0.38),
                "chest_y": 0.15 * big_g - 0.1 * small_g,
                "head_y": 0.22,
                "sh_L": (1.55 * big_g + 0.95 * small_g + amp * 0.2, 0.65 * big_g + 0.15 * small_g, 0),
                "el_L": (0.35 + 0.65 * small_g, 0, 0),
                "sh_R": (0.95, -0.25, 0), "el_R": (0.95, 0, 0),
            })
            kamu_st.update({
                "loc": (0.8, 3.6, 0.0), "rot": (0, 0, math.pi - 0.38),
                "head_p": math.sin(t * 5.0) * 0.08,
                "head_y": -0.35, "gaze": (-0.30, 0.08 * big_g),
                "brow_dz": 0.014 * small_g,
                "mouth_override": (0.32 * small_g + 0.14, 0.85),
            })
            c_loc = (1.95, -3.9 + u * 0.25, 1.68)
            t_loc = (1.95, 4.5, 1.38)
            lens = 34.0

        elif li == 16:
            # L16 [1295-1411]: Kalo(1312) kursi alam kosong,(1318-1350) serangga penggigit lain ngisi.(1350-1398)
            # DRAMATIC REVEAL + RACK FOCUS DoF from Kamu/Ilmuwan to Giant Monster descending!
            ilm_speaking = (f0 < 1375)
            dread = ramp(f0, 1348, 1392, ease_out_back)
            ilm_st.update({
                "loc": (3.05, 3.6, 0.0), "rot": (0, 0, math.pi + 0.35),
                "head_p": 0.38 * dread,
                "sh_L": (1.95 * ramp(f0, 1315, 1345), 0.3, 0), "el_L": (0.25, 0, 0),
                "sh_R": (0.95, -0.25, 0), "el_R": (0.95, 0, 0),
            })
            kamu_st.update({
                "loc": (0.8, 3.6, 0.0), "rot": (0, 0, math.pi - 0.25),
                "spine_p": -0.18 * dread,
                "head_p": 0.52 * dread,
                "head_y": -0.22 * dread,
                "gaze": (-0.15, 0.35 * dread),
                "brow_dz": 0.024 * dread,
                "brow_ang": -0.32 * dread,
                "mouth_override": (0.2 + 1.15 * dread, 0.72),  # jaw drops in O-shock!
                "sh_L": (0.35 + 0.75 * dread, 0.35, 0), "el_L": (0.4 + 0.7 * dread, 0, 0),
                "sh_R": (0.35 + 0.75 * dread, -0.35, 0), "el_R": (0.4 + 0.7 * dread, 0, 0),
            })
            cam_shake = 0.035 * dread
            c_loc = (1.8, -5.6 - u * 0.8, 1.52)
            t_loc = (1.8, 4.8, 1.72 + dread * 0.65)
            # Rack Focus shifts smoothly to Monster at f1365!
            focus_loc = lerp3((1.8, 3.6, 1.35), (2.2, 4.4, 3.5), ramp(f0, 1358, 1388))
            lens = 30.0

        elif li == 17:
            # L17 [1411-1506]: Bisa(1411) lebih gede,(1421-1445) gigitannya(1445) lebih perih.(1458-1482)
            # 2-Shot Horror-Comedy: Monster swoops low -> Kamu leaps backward in sheer terror (face 100% clear)!
            flinch = ramp(f0, 1448, 1468, ease_out_back)
            hop = pulse(f0, 1446, 1456, 1470)
            kamu_st.update({
                "loc": (0.8 - 0.65 * flinch, 3.3 - 0.7 * flinch, 0.24 * hop),
                "rot": (0, 0, math.pi - 0.35),
                "spine_p": -0.24 * flinch,
                "head_p": 0.56,
                "brow_dz": 0.026, "brow_ang": -0.40,
                "mouth_override": (1.42, 0.82),
                "sh_L": (1.85 + 0.35 * flinch, 0.78, 0), "el_L": (0.55, 0, 0),
                "sh_R": (1.85 + 0.35 * flinch, -0.78, 0), "el_R": (0.55, 0, 0),
                "hip_L": (0.28 * hop, 0, 0), "knee_L": -0.55 * hop,
                "hip_R": (-0.2 * hop, 0, 0), "knee_R": -0.35 * hop,
            })
            cam_shake = 0.065 + 0.075 * pulse(f0, 1452, 1460, 1475)
            cam_roll = math.radians(5.5 * flinch)
            c_loc = (-0.7 + u * 0.45, lerp(-5.8, -4.6, flinch), 1.35)
            t_loc = (1.15 - 0.25 * flinch, 3.8, 2.15)
            lens = lerp(28.0, 32.0, flinch)

        elif li == 18:
            # L18 [1506-1585]: Ujungnya(1506) kamu(1520) korek(1525) sampah,(1534) cari(1550) raket(1555) lagi.(1564-1574)
            # Frantic 3-step run -> dives head-first rummaging in bin -> YANKS RACKET OUT (Child-Of=1.0 at f1554!)
            run_u = ramp(f0, 1506, 1525, ease_io)
            dig = pulse(f0, 1524, 1540, 1556)
            yank = ramp(f0, 1554, 1568, ease_out_back)

            if f0 < 1525:
                gp = gait_pose((f0 - 1506) * 0.55, sprint=True)
                kamu_st.update(gp)
            if f0 < 1554:
                rk_held = 0.0
                rk_world_loc = (-0.78, 5.40, 0.68)
                rk_world_rot = (0.3, 0.5, 0.6)
            else:
                rk_held = 1.0
                rk_leaf = 1.0

            kamu_st.update({
                "loc": (lerp(0.35, -1.52, run_u), lerp(2.8, 5.2, run_u), 0.0),
                "rot": (0, 0, -math.pi / 2.0 + 0.18 + yank * 0.55),
                "spine_p": 0.68 * dig - 0.12 * yank,
                "chest_p": 0.35 * dig,
                "head_p": -0.25 * dig + 0.35 * yank,
                "head_y": 0.65 * yank,
                "brow_dz": 0.022, "brow_ang": -0.35,
                "mouth_override": (1.18, 0.9),
                "sh_R": (1.65 * dig + math.sin(f0 * 1.4) * 0.45 * dig + 1.85 * yank, -0.25, 0),
                "el_R": (0.35 + 0.45 * yank, 0, 0),
                "sh_L": (1.55 * dig - math.sin(f0 * 1.4) * 0.45 * dig + 0.65 * yank, 0.25, 0),
                "el_L": (0.45, 0, 0),
            })
            if 1528 <= f0 <= 1554:
                bin_rot = (0.0, math.sin(f0 * 1.6) * 0.12, 0.0)
            c_loc = (-0.55, -3.5, 1.72)
            t_loc = (-0.45, 5.2, 1.62)
            lens = 28.0

        elif li == 19:
            # L19 [1585-1669]: Selamat, kamu tuker nyamuk sama monster baru. — HIGH-OCTANE 3-MONSTER CHASE!
            rk_held = 1.0
            rk_leaf = 1.0
            rk_spark = 1.45 if (f % 5 < 2) else 0.001
            hx = lerp(-1.2, 10.6, u)
            hy = 1.2 + math.sin(u * math.pi * 2) * 0.35
            cyc = (f0 - ls[19]) * 0.52
            gp = gait_pose(cyc, sprint=True)
            kamu_st.update(gp)
            kamu_st.update({
                "loc": (hx, hy, 0.0),
                "rot": (0, 0, -math.pi / 2.0 - 0.18),
                "spine_p": 0.26,
                "head_p": 0.14,
                "head_y": 0.95 + math.sin(t * 8.0) * 0.18,  # terrified glances back at monsters!
                "gaze": (0.32, 0.15),
                "brow_dz": 0.024, "brow_ang": -0.40,
                "mouth_override": (1.42, 0.85),
                "sh_R": (1.35 + math.sin(cyc) * 0.35, -0.52, 0),
                "el_R": (0.48, 0, 0),
                "wrist_R": (0.3 * math.sin(cyc * 1.5), 0, 0.4),
            })
            # 3D Footstep Dust Puffs behind sprinting Kamu!
            for di in range(6):
                age = ((f0 - ls[19]) + di * 5) % 24
                du = age / 24.0
                dust_states[di] = (hx - 0.5 - du * 2.2, hy + ((di % 2) * 0.35 - 0.17),
                                   0.12 + du * 0.55, max(0.01, (1.0 - du) * 1.25))
            cam_shake = 0.075
            cam_roll = math.radians(-3.5)
            c_loc = (hx + 1.55, -7.4, 1.62)
            t_loc = (hx - 1.35, hy + 0.5, 1.92)
            lens = 26.0

        else:
            # L20 [1669-1811]: Tim(1669) musnahin(1676) nyamuk,(1688) atau(1700) biarin(1713) hidup?(1725) Tulis(1735) komentar.(1750)
            # Interactive Finale Debate! Left gesture on "musnahin", Right gesture on "biarin", Point AT camera on "Tulis komentar"!
            rk_held = 1.0
            rk_leaf = 1.0
            kamu_speaking = True
            skid = ramp(f0, 1669, 1678, ease_out_back)
            g_left = pulse(f0, 1674, 1688, 1706)
            g_right = pulse(f0, 1708, 1722, 1736)
            g_point = ramp(f0, 1734, 1748, ease_out_back)

            kamu_st.update({
                "loc": (lerp(8.6, 9.4, skid), 2.8, 0.0),
                "rot": (0, 0, math.pi),
                "hip_sway": -0.05 * g_left + 0.05 * g_right,
                "chest_y": -0.18 * g_left + 0.18 * g_right,
                "head_r": -0.10 * g_left + 0.10 * g_right,
                "brow_dz": 0.014 * (g_left + g_right + g_point),
                "sh_L": (0.45 + 1.15 * g_left + 1.25 * g_point, 0.35 + 0.45 * g_left, 0),
                "el_L": (0.55 - 0.35 * g_point, 0, 0),
                "sh_R": (0.55 + 1.15 * g_right + 0.35 * g_point, -0.35 - 0.45 * g_right, 0),
                "el_R": (0.45, 0, 0),
            })
            # Pedagang cheering wildly under BUKA LAGI banner!
            ped_st.update({
                "loc": (10.8, 5.4, abs(math.sin(t * 7.0)) * 0.12),
                "rot": (0, 0, math.pi),
                "sh_L": (2.35 + math.sin(t * 8) * 0.25, 0.25, 0),
                "sh_R": (2.35 - math.sin(t * 8) * 0.25, -0.25, 0),
                "el_L": (0.25, 0, 0), "el_R": (0.25, 0, 0),
                "mouth_override": (0.95, 1.25),
            })
            c_loc = (10.05, lerp(-6.1, -5.3, u), 1.82)
            t_loc = (10.05, 4.3, 1.82)
            lens = 28.0

        # ---- APPLY ALL 4 ACTORS ----
        apply_human(kamu, f, f0, kamu_st, seed=1, speaking=kamu_speaking)
        apply_human(pedagang, f, f0, ped_st, seed=2, speaking=ped_speaking)
        apply_human(pemancing, f, f0, pem_st, seed=3, speaking=False)
        apply_human(ilmuwan, f, f0, ilm_st, seed=4, speaking=ilm_speaking)

        # ---- APPLY RACKET (Child-Of Hand Grip vs Free World Physics!) ----
        racket["grip_con"].influence = rk_held
        racket["grip_con"].keyframe_insert("influence", frame=f)
        if rk_held > 0.5:
            kf_loc(racket["root"], f, (0.0, 0.0, 0.0))
            kf_rot(racket["root"], f, (0.0, 0.0, 0.0))
        else:
            kf_loc(racket["root"], f, rk_world_loc)
            kf_rot(racket["root"], f, rk_world_rot)
        kf_sc(racket["leaf"], f, (rk_leaf, rk_leaf, rk_leaf))
        kf_sc(racket["spark"], f, (rk_spark, rk_spark, rk_spark))

        # ---- APPLY TRASH BIN, PEDAGANG BOX & DUST PUFFS ----
        kf_rot(env["bin_root"], f, bin_rot)
        kf_loc(env["ped_box"], f, ped_box_loc)
        kf_rot(env["ped_box"], f, ped_box_rot)
        for dp, (dx, dy, dz, ds) in zip(env["dust"], dust_states):
            kf_loc(dp, f, (dx, dy, dz))
            kf_sc(dp, f, (ds, ds, ds))

        # ---- SMALL MOSQUITOES (Hook L00 + Male Nectar L11) ----
        m_hook, m_male = mosqs["hook"], mosqs["male"]
        if li == 0:
            if f0 < 57:
                # Zooms right past sleeping Kamu's ear at f14-22, then hovers tauntingly until PLAK at f57!
                swoop = pulse(f0, 8, 17, 25)
                mx = lerp(K0[0] - 0.55, K0[0] - 0.72, swoop) + math.sin(t * 7.5) * 0.22
                my = lerp(K0[1] + 1.05, K0[1] + 1.38, swoop) + math.cos(t * 6.0) * 0.16
                mz = lerp(1.28, 0.76, swoop) + math.sin(t * 10.0) * 0.10
                kf_loc(m_hook["root"], f, (mx, my, mz))
                kf_rot(m_hook["root"], f, (0, 0, t * 3.2))
            else:
                # Knocked flying away after PLAK!!
                fly_m = (f0 - 57) / 12.0
                kf_loc(m_hook["root"], f, (K0[0] - 0.6 - fly_m * 2.5, K0[1] + 0.8 + fly_m * 1.2, 1.2 - fly_m * 1.1))
                kf_rot(m_hook["root"], f, (fly_m * 10.0, fly_m * 8.0, 0))
        else:
            kf_loc(m_hook["root"], f, (0, 0, -30))

        if li == 11:
            sip = pulse(f0, 920, 935, 952)
            shake_no = math.sin((f0 - 950) * 0.85) * 0.55 if f0 >= 950 else 0.0
            kf_loc(m_male["root"], f, (33.0 + math.sin(t * 2.8) * 0.12, 5.65, 1.02 - 0.11 * sip + math.sin(t * 5.0) * 0.04))
            kf_rot(m_male["root"], f, (0, 0.25 + 0.35 * sip, shake_no))
        else:
            kf_loc(m_male["root"], f, (0, 0, -30))

        for mq in (m_hook, m_male):
            fl = math.sin(f * 2.5) * 0.78
            kf_rot(mq["wings"]["L"], f, (fl, 0, 0))
            kf_rot(mq["wings"]["R"], f, (-fl, 0, 0))

        # ---- 3 GIANT CHITIN MONSTERS ----
        for idx, mon in enumerate(monsters):
            if li == 16 and idx == 0:
                d_u = ramp(f0, 1345, 1405, ease_out_cubic)
                mloc = (lerp(5.4, 2.1, d_u), lerp(6.4, 4.3, d_u), lerp(8.2, 3.5, d_u))
                mrot = (0.0, 0.24, math.pi + 0.2)
            elif li == 17 and idx == 0:
                lunge = pulse(f0, 1448, 1460, 1480)
                mloc = (lerp(2.3, 1.7, u) - 0.55 * lunge, lerp(4.3, 3.5, u) - 0.45 * lunge,
                        lerp(3.3, 2.75, u) - 0.42 * lunge + math.sin(t * 4.5) * 0.14)
                mrot = (math.sin(t * 3.5) * 0.08, 0.22 + 0.28 * lunge, math.pi + 0.18)
            elif li == 18 and idx == 0:
                mloc = (lerp(1.4, 0.35, u), 5.2, 3.20 + math.sin(t * 4.0) * 0.14)
                mrot = (0.0, 0.25, math.pi)
            elif li == 19:
                offs = [(-3.2, 0.85, 2.70), (-5.1, 2.2, 4.05), (-4.5, -0.55, 2.10)]
                ox, oy, oz = offs[idx]
                mloc = (kamu_st["loc"][0] + ox, kamu_st["loc"][1] + oy + math.sin(t * 3.8 + idx) * 0.22,
                        oz + math.sin(t * 5.2 + idx) * 0.18)
                mrot = (math.sin(t * 4.8 + idx) * 0.09, 0.20, -0.06)
            elif li == 20 and idx == 0:
                mloc = (10.05, 5.2, 3.42 + math.sin(t * 3.2) * 0.12)
                mrot = (0.0, 0.20, -math.pi / 2.0 + 0.22)
            else:
                mloc = (0, 0, -40)
                mrot = (0, 0, 0)

            kf_loc(mon["root"], f, mloc)
            kf_rot(mon["root"], f, mrot)
            if mloc[2] > -10:
                fl = math.sin(f * 1.9 + idx * 1.4) * 0.78
                kf_rot(mon["wings"]["L"], f, (fl, 0, 0))
                kf_rot(mon["wings"]["R"], f, (-fl, 0, 0))
                for coxa, knee, l_i, s in mon["legs"]:
                    w = math.sin(f * 0.4 + l_i * 1.6 + s) * 0.16
                    kf_rot(coxa, f, (s * (-0.58 + w), 0.16 * (l_i - 1) + w * 0.4, 0))
                    kf_rot(knee, f, (s * (0.72 - w * 1.1), -0.22 + l_i * 0.12, 0))

        # ---- APPLY CAMERA + PROCEDURAL SHAKE + RACK FOCUS ----
        if cam_shake > 0.0:
            sx = math.sin(f * 3.7) * cam_shake
            sz = math.cos(f * 4.9) * cam_shake
            t_loc = (t_loc[0] + sx, t_loc[1], t_loc[2] + sz)
        kf_loc(cam_obj, f, c_loc)
        kf_loc(cam_target, f, t_loc)
        kf_loc(focus_empty, f, focus_loc if focus_loc else t_loc)
        cam_data.lens = lens
        cam_data.keyframe_insert("lens", frame=f)
        if cam_roll != 0.0:
            # Subtle dutch-angle shift via camera shift_x
            cam_data.shift_x = cam_roll * 0.08
            cam_data.keyframe_insert("shift_x", frame=f)
        else:
            cam_data.shift_x = 0.0
            cam_data.keyframe_insert("shift_x", frame=f)


# ------------------------------------------------------------------ Cycles 5.3 GPU Setup
def configure_cycles(samples=18, scale=100):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = scale
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.36
    scene.render.use_persistent_data = True
    scene.render.use_overwrite = False

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = 0.18

    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.04
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 2
    scene.cycles.transparent_max_bounces = 4

    prefs = bpy.context.preferences.addons["cycles"].preferences
    gpu_found = False
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == backend]
            if gpus:
                for d in prefs.devices:
                    d.use = (d.type == backend)
                scene.cycles.device = "GPU"
                try:
                    scene.cycles.denoiser = "OPENIMAGEDENOISE"
                    scene.cycles.denoising_use_gpu = True
                except Exception:
                    pass
                print(f"[CYCLES] GPU backend: {backend} ({[d.name for d in gpus]}) + GPU OIDN", flush=True)
                gpu_found = True
                break
        except Exception:
            continue
    if not gpu_found:
        scene.cycles.device = "CPU"
        print("[CYCLES] CPU + OIDN", flush=True)


def main():
    args = parse_args()
    os.makedirs(args.outdir, exist_ok=True)
    timing = json.load(open(os.path.join(args.repo, "src/videos/nyamuk-hilang/data/timing.json")))
    ls_path = args.lipsync if args.lipsync else os.path.join(args.texdir, "audio_lipsync.json")
    lipsync = json.load(open(ls_path))

    clear_scene()
    env = build_full_world_v2(args.repo, args.texdir)

    logo_mat = make_image_mat("MatTimTidurLogo", os.path.join(args.texdir, "tim_tidur_logo.png"), rough=0.8)
    rod_glb = os.path.join(args.repo, "public/models/kit/roy/pancing.glb")
    flask_glb = os.path.join(args.repo, "public/models/blendkit/bk_lab_flask.glb")

    cast = {
        "kamu": build_human_3d_v2("Kamu", (0.09, 0.36, 0.50), (0.08, 0.10, 0.15), logo_mat=logo_mat),
        "pedagang": build_human_3d_v2("Pedagang", (0.88, 0.86, 0.82), (0.16, 0.14, 0.12), build_scale=1.12,
                                      apron_col=(0.74, 0.34, 0.08), mustache=True),
        "pemancing": build_human_3d_v2("Pemancing", (0.18, 0.42, 0.22), (0.24, 0.20, 0.14), build_scale=1.06,
                                       caping=True, glasses=True, mustache=True, rod_glb=rod_glb),
        "ilmuwan": build_human_3d_v2("Ilmuwan", (0.94, 0.95, 0.97), (0.14, 0.18, 0.28), build_scale=0.94,
                                     labcoat=True, hijab_col=(0.14, 0.28, 0.48), glasses=True, flask_glb=flask_glb),
    }
    racket = build_racket_3d(cast["kamu"]["grip_R"])
    mosqs = {
        "hook": build_mosquito_3d("MosqHook", jantan=False, sc=1.55),
        "male": build_mosquito_3d("MosqMale", jantan=True, sc=1.95),
    }
    monsters = [
        build_giant_monster_3d("MonBoss", sc=1.0, with_light=True),
        build_giant_monster_3d("MonSub1", sc=0.55, with_light=False),
        build_giant_monster_3d("MonSub2", sc=0.50, with_light=False),
    ]

    animate_full_story_v2(timing, lipsync, env, cast, racket, mosqs, monsters)
    configure_cycles(samples=args.samples, scale=args.scale)

    scene = bpy.context.scene
    if args.mode == "build_blend":
        try:
            bpy.ops.file.pack_all()
        except Exception as e:
            print(f"[WARN] pack_all: {e}", flush=True)
        bpy.ops.wm.save_as_mainfile(filepath=args.blendout)
        print(f"BLEND_SAVED: {args.blendout}", flush=True)
    elif args.mode == "preview":
        scene.render.use_overwrite = True
        scene.render.image_settings.file_format = "JPEG"
        scene.render.image_settings.quality = 90
        for fs in args.frames.split(","):
            f = int(fs.strip())
            scene.frame_set(f)
            out_p = os.path.join(args.outdir, f"prev_{f:04d}.jpg")
            scene.render.filepath = out_p
            bpy.ops.render.render(write_still=True)
            print(f"[PREVIEW_OK] {out_p}", flush=True)
    else:
        scene.frame_start = args.start
        scene.frame_end = args.end
        scene.render.image_settings.file_format = "JPEG"
        scene.render.image_settings.quality = 90
        scene.render.filepath = os.path.join(args.outdir, "frame_")
        bpy.ops.render.render(animation=True)
        print("BATCH_RENDER_OK", flush=True)


if __name__ == "__main__":
    main()

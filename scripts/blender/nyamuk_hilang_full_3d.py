#!/usr/bin/env python3
"""
====================================================================
FULL 60.4 DETIK (1811 FRAME @ 30FPS) ANIMASI FULL 3D REALISTIS
BLENDER 5.3.1 CYCLES OPTIX GPU + GPU OPENIMAGEDENOISE + AgX
"GIMANA KALO SEMUA NYAMUK HILANG DALAM 1 DETIK?"
100% sinkron dengan audio asli public/audio/nyamuk_hilang_master.mp3
dan src/videos/nyamuk-hilang/data/timing.json (21 baris, 5 babak).

Semua tokoh 3D penuh (Kamu, Pedagang, Pemancing, Ilmuwan),
Interior Kamar Tidur malam BlenderKit (aktor benar-benar berbaring
tidur berselimut!), Kampung Modern Golden Hour + pohon BlenderKit,
Warung Berkah, Kolam Ikan & Katak, Burung & Kelelawar, Bunga Liar +
Nyamuk Jantan, hingga 3 Monster Serangga Raksasa 3D (4,6 m)!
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
    p.add_argument("--mode", choices=["preview", "full"], default="preview")
    p.add_argument("--outdir", default="/tmp/nh_full_3d")
    p.add_argument("--texdir", default="/tmp/nh3d_tex")
    p.add_argument("--repo", default=os.getcwd())
    p.add_argument("--samples", type=int, default=18)
    p.add_argument("--scale", type=int, default=100)
    p.add_argument("--start", type=int, default=1)
    p.add_argument("--end", type=int, default=1811)
    p.add_argument("--frames", default="10,45,120,275,355,430,515,700,845,930,1180,1465,1550,1640,1740")
    return p.parse_args(argv)


# ------------------------------------------------------------------ Math helpers
def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def smooth(x):
    t = clamp01(x)
    return t * t * (3.0 - 2.0 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def lerp3(a, b, t):
    return (lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t))


# ------------------------------------------------------------------ Mesh primitives
def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj):
    if obj.type != "MESH" or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()


def add_bevel(obj, width=0.02, segments=2):
    m = obj.modifiers.new("Bevel", "BEVEL")
    m.width = width
    m.segments = segments
    m.limit_method = "ANGLE"
    return m


def make_empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = loc
    e.rotation_euler = rot
    if parent:
        e.parent = parent
    return e


def link_mesh(name, mesh, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None, smooth_shade=True):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = scale
    if mat:
        if len(obj.data.materials):
            obj.data.materials[0] = mat
        else:
            obj.data.materials.append(mat)
    if smooth_shade:
        set_smooth(obj)
    if parent:
        obj.parent = parent
    return obj


def prim_sphere(name, radius=0.5, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None, seg=20, ring=14):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=radius)
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, scale, mat, parent)


def prim_capsule(name, radius=0.1, length=0.4, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None, seg=18):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=12, radius=radius)
    half = max(0.001, length * 0.5)
    for v in bm.verts:
        if v.co.z > 0:
            v.co.z += half
        elif v.co.z < 0:
            v.co.z -= half
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, scale, mat, parent)


def prim_cyl(name, r1=0.1, r2=0.1, depth=0.5, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None, seg=18):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, scale, mat, parent)


def prim_cyl_z0(name, r1=0.1, r2=0.1, depth=0.5, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, seg=16):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r2, radius2=r1, depth=depth)
    for v in bm.verts:
        v.co.z -= depth * 0.5
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, (1, 1, 1), mat, parent)


def prim_cyl_zup(name, r1=0.1, r2=0.1, depth=0.5, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, seg=14):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
    for v in bm.verts:
        v.co.z += depth * 0.5
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, (1, 1, 1), mat, parent)


def prim_box(name, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, bevel=0.0):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    bm.to_mesh(me)
    bm.free()
    obj = link_mesh(name, me, loc, rot, (1, 1, 1), mat, parent, smooth_shade=(bevel > 0))
    if bevel > 0:
        add_bevel(obj, bevel, 2)
    return obj


def prim_plane(name, w=1.0, h=1.0, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (w, h, 1.0)
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


# ------------------------------------------------------------------ Materials (PBR Cycles 5.3)
def make_pbr_mat(name, color, rough=0.5, metal=0.0, coat=0.0, sss=0.0, emission=None, emit_str=0.0,
                 bump_scale=0.0, bump_str=0.0, alpha=1.0, transmission=0.0, sheen=0.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = (*color[:3], 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if sss > 0 and "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        if "Subsurface Scale" in bsdf.inputs:
            bsdf.inputs["Subsurface Scale"].default_value = 0.018
    if sheen > 0 and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    if transmission > 0 and "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission and emit_str > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str

    if bump_scale > 0 and bump_str > 0:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        ns = nt.nodes.new("ShaderNodeTexNoise")
        ns.inputs["Scale"].default_value = bump_scale
        ns.inputs["Detail"].default_value = 5.0
        ns.inputs["Roughness"].default_value = 0.6
        bmp = nt.nodes.new("ShaderNodeBump")
        bmp.inputs["Strength"].default_value = bump_str
        bmp.inputs["Distance"].default_value = 0.02
        nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
        nt.links.new(ns.outputs["Fac"], bmp.inputs["Height"])
        nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_image_mat(name, img_path, rough=0.65, emit_str=0.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = rough
    if os.path.exists(img_path):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(img_path)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if emit_str > 0:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emit_str
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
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
    mat = make_pbr_mat("MatPondWater", (0.06, 0.28, 0.34), rough=0.06, coat=1.0, transmission=0.65,
                       bump_scale=4.5, bump_str=0.14)
    return mat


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
    cr.color_ramp.elements[0].position = 0.18
    cr.color_ramp.elements[0].color = (0.28, 0.004, 0.002, 1.0)
    cr.color_ramp.elements[1].position = 0.78
    cr.color_ramp.elements[1].color = (0.78, 0.015, 0.006, 1.0)
    nt.links.new(vor.outputs["Distance"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.05
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Emission Color"].default_value = (0.85, 0.015, 0.004, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.82
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.4
    bmp.inputs["Distance"].default_value = 0.008
    nt.links.new(vor.outputs["Distance"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_wing_mat():
    mat = bpy.data.materials.new("MatMonsterWingReal")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.35
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].color = (0.76, 0.86, 0.94, 1.0)
    cr.color_ramp.elements[1].color = (1.0, 0.72, 0.38, 1.0)
    nt.links.new(lw.outputs["Fresnel"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.08
    bsdf.inputs["IOR"].default_value = 1.48
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = 0.78
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Alpha"].default_value = 0.42
    return mat


def import_glb(filepath, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), name_prefix="Asset"):
    if not os.path.exists(filepath):
        print(f"[WARN] missing GLB: {filepath}")
        return None
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=filepath)
    added = [o for o in bpy.data.objects if o not in before]
    root = make_empty(name_prefix, loc=loc, rot=rot)
    root.scale = scale
    for o in added:
        if o.parent is None:
            o.parent = root
    return root


# ------------------------------------------------------------------ Modular 3D Character Builder (4 Distinct Cast!)
def build_human_3d(prefix, shirt_col, pants_col, skin_col=(0.80, 0.52, 0.37), hair_col=(0.025, 0.02, 0.018),
                   build_scale=1.0, logo_mat=None, apron_col=None, labcoat=False, hijab_col=None,
                   caping=False, glasses=False, mustache=False, with_rod=False):
    m_skin = make_pbr_mat(f"{prefix}_Skin", skin_col, rough=0.44, sss=0.22, bump_scale=85.0, bump_str=0.025)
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

    root = make_empty(f"{prefix}_Root")
    pelvis = make_empty(f"{prefix}_Pelvis", loc=(0, 0, 0.86), parent=root)

    prim_sphere(f"{prefix}_Hips", radius=0.155 * build_scale, loc=(0, 0, -0.01), scale=(1.12, 0.84, 0.85), mat=m_pants, parent=pelvis)
    prim_cyl(f"{prefix}_BeltM", r1=0.168 * build_scale, r2=0.168 * build_scale, depth=0.048, loc=(0, 0, 0.055), scale=(1.08, 0.82, 1.0), mat=m_belt, parent=pelvis)
    prim_box(f"{prefix}_BuckleM", size=(0.06, 0.022, 0.054), loc=(0, 0.138 * build_scale, 0.055), mat=m_buckle, parent=pelvis, bevel=0.006)

    torso = make_empty(f"{prefix}_Torso", loc=(0, 0, 0.07), parent=pelvis)
    prim_capsule(f"{prefix}_Chest", radius=0.178 * build_scale, length=0.27, loc=(0, 0, 0.22), scale=(1.12, 0.8, 1.0), mat=m_shirt, parent=torso)
    prim_cyl(f"{prefix}_Collar", r1=0.105, r2=0.095, depth=0.055, loc=(0, 0, 0.45), mat=m_shirt, parent=torso)

    if logo_mat:
        prim_plane(f"{prefix}_Logo", w=0.20, h=0.105, loc=(0, 0.146 * build_scale, 0.27), rot=(math.pi / 2, 0, math.pi), mat=logo_mat, parent=torso)

    if apron_col:
        m_ap = make_pbr_mat(f"{prefix}_Apron", apron_col, rough=0.85, sheen=0.4)
        prim_box(f"{prefix}_ApronFront", size=(0.28 * build_scale, 0.03, 0.44), loc=(0, 0.145 * build_scale, 0.14), mat=m_ap, parent=torso, bevel=0.01)

    if labcoat:
        m_lab = make_pbr_mat(f"{prefix}_LabCoat", (0.94, 0.95, 0.97), rough=0.78, sheen=0.5)
        prim_cyl(f"{prefix}_CoatSkirt", r1=0.21, r2=0.18, depth=0.38, loc=(0, -0.01, -0.10), scale=(1.08, 0.84, 1.0), mat=m_lab, parent=torso)

    neck = make_empty(f"{prefix}_Neck", loc=(0, 0, 0.46), parent=torso)
    prim_cyl(f"{prefix}_NeckM", r1=0.066, r2=0.06, depth=0.12, loc=(0, 0, 0.05), mat=m_skin, parent=neck)

    head = make_empty(f"{prefix}_Head", loc=(0, 0, 0.12), parent=neck)
    prim_sphere(f"{prefix}_Cranium", radius=0.165, loc=(0, 0, 0.155), scale=(0.95, 1.02, 1.08), mat=m_skin, parent=head, seg=24, ring=16)
    prim_sphere(f"{prefix}_JawBase", radius=0.122, loc=(0, 0.028, 0.078), scale=(0.94, 0.88, 0.82), mat=m_skin, parent=head)
    prim_sphere(f"{prefix}_Nose", radius=0.026, loc=(0, 0.164, 0.138), scale=(0.82, 1.18, 0.8), mat=m_skin, parent=head)
    for s in [-1, 1]:
        prim_sphere(f"{prefix}_Ear_{s}", radius=0.036, loc=(s * 0.154, -0.005, 0.145), scale=(0.45, 0.85, 1.15), mat=m_skin, parent=head)

    # 3D Eyes + Animated Eyelids (so actor REALLY closes eyes while sleeping!) + Brows
    brows, lids = {}, {}
    for s, side in [(-1, "L"), (1, "R")]:
        ex, ey, ez = s * 0.058, 0.132, 0.172
        prim_sphere(f"{prefix}_EyeW_{side}", radius=0.039, loc=(ex, ey, ez), scale=(0.96, 0.78, 1.08), mat=m_sclera, parent=head)
        prim_sphere(f"{prefix}_EyeI_{side}", radius=0.025, loc=(ex, ey + 0.022, ez), scale=(0.96, 0.5, 1.02), mat=m_iris, parent=head)
        prim_sphere(f"{prefix}_EyeP_{side}", radius=0.015, loc=(ex, ey + 0.03, ez), scale=(0.96, 0.35, 1.0), mat=m_pupil, parent=head)
        # Eyelid dome that scales Z down over eye when sleeping!
        lid = prim_sphere(f"{prefix}_Lid_{side}", radius=0.042, loc=(ex, ey + 0.004, ez + 0.002), scale=(1.02, 0.92, 0.01), mat=m_skin, parent=head)
        lids[side] = lid
        br = make_empty(f"{prefix}_Brow_{side}", loc=(ex, ey + 0.026, ez + 0.052), parent=head)
        prim_capsule(f"{prefix}_BrowM_{side}", radius=0.011, length=0.05, loc=(0, 0, 0), rot=(0, math.pi / 2, 0), mat=m_hair, parent=br)
        brows[side] = br

    mouth = make_empty(f"{prefix}_Mouth", loc=(0, 0.148, 0.072), parent=head)
    prim_sphere(f"{prefix}_MouthCav", radius=0.042, loc=(0, -0.004, 0), scale=(1.15, 0.48, 0.85), mat=m_mouth_in, parent=mouth)
    prim_box(f"{prefix}_TeethM", size=(0.068, 0.016, 0.018), loc=(0, 0.01, 0.018), mat=m_teeth, parent=mouth, bevel=0.004)

    if mustache:
        prim_capsule(f"{prefix}_Mustache", radius=0.016, length=0.085, loc=(0, 0.156, 0.104), rot=(0, math.pi / 2, 0), mat=m_hair, parent=head)

    if glasses:
        m_gl = make_pbr_mat(f"{prefix}_GlassFrame", (0.06, 0.06, 0.08), rough=0.2, metal=0.8)
        for s in [-1, 1]:
            bpy.ops.mesh.primitive_torus_add(major_radius=0.044, minor_radius=0.005, location=(s * 0.058, 0.168, 0.172), rotation=(math.pi / 2, 0, 0))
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

    joints = {"root": root, "pelvis": pelvis, "torso": torso, "neck": neck, "head": head,
              "mouth": mouth, "brows": brows, "lids": lids}
    for s, side in [(-1, "L"), (1, "R")]:
        sh = make_empty(f"{prefix}_Sh_{side}", loc=(s * 0.215 * build_scale, 0, 0.375), parent=torso)
        prim_sphere(f"{prefix}_ShCap_{side}", radius=0.076, loc=(0, 0, -0.01), mat=m_shirt, parent=sh)
        prim_cyl(f"{prefix}_Slv_{side}", r1=0.064, r2=0.074, depth=0.16, loc=(0, 0, -0.075), mat=m_shirt, parent=sh)
        prim_capsule(f"{prefix}_UArm_{side}", radius=0.047, length=0.20, loc=(0, 0, -0.16), mat=m_skin, parent=sh)
        el = make_empty(f"{prefix}_El_{side}", loc=(0, 0, -0.265), parent=sh)
        prim_sphere(f"{prefix}_ElJ_{side}", radius=0.046, loc=(0, 0, 0), mat=m_skin, parent=el)
        prim_capsule(f"{prefix}_FArm_{side}", radius=0.041, length=0.19, loc=(0, 0, -0.115), mat=m_skin, parent=el)
        hand = make_empty(f"{prefix}_Hand_{side}", loc=(0, 0, -0.235), parent=el)
        prim_sphere(f"{prefix}_Palm_{side}", radius=0.047, loc=(0, 0.008, -0.03), scale=(0.86, 1.05, 1.15), mat=m_skin, parent=hand)
        joints[f"sh_{side}"] = sh
        joints[f"el_{side}"] = el
        joints[f"hand_{side}"] = hand

    if with_rod:
        m_rod = make_pbr_mat(f"{prefix}_Rod", (0.28, 0.18, 0.08), rough=0.6)
        prim_cyl_zup(f"{prefix}_RodStick", r1=0.015, r2=0.005, depth=2.3, loc=(0, 0.04, -0.02),
                     rot=(math.radians(65), 0, 0), mat=m_rod, parent=joints["hand_R"])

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


# ------------------------------------------------------------------ Standalone 3D Racket (can fly into trash & be picked up!)
def build_racket_3d():
    m_red = make_pbr_mat("MatRacketRed", (0.85, 0.11, 0.07), rough=0.22, coat=0.75)
    m_yel = make_pbr_mat("MatRacketYel", (0.98, 0.82, 0.12), rough=0.26)
    m_dark = make_pbr_mat("MatRacketDark", (0.07, 0.08, 0.10), rough=0.38)
    m_wire = make_pbr_mat("MatRacketWire", (0.8, 0.84, 0.88), rough=0.2, metal=0.94)
    m_leaf = make_pbr_mat("MatTrashLeaf", (0.16, 0.48, 0.12), rough=0.75)
    m_spark = make_pbr_mat("MatElectricSpark", (0.35, 0.82, 1.0), rough=0.1, emission=(0.25, 0.78, 1.0), emit_str=14.0)

    rk = make_empty("RacketWorldRoot")
    prim_cyl("RkHandle", r1=0.022, r2=0.026, depth=0.24, loc=(0, 0, 0.08), mat=m_red, parent=rk)
    prim_box("RkBtn", size=(0.024, 0.018, 0.048), loc=(0, 0.022, 0.11), mat=m_yel, parent=rk, bevel=0.004)
    prim_cyl("RkNeck", r1=0.016, r2=0.02, depth=0.08, loc=(0, 0, 0.23), mat=m_dark, parent=rk)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.145, minor_radius=0.014, major_segments=26, minor_segments=10, location=(0, 0, 0.42))
    ring = bpy.context.active_object
    ring.name = "RkFrame"
    ring.rotation_euler = (math.pi / 2, 0, 0)
    ring.scale = (0.82, 1.05, 1.0)
    ring.data.materials.append(m_red)
    set_smooth(ring)
    ring.parent = rk
    for wx in [-0.08, -0.04, 0.0, 0.04, 0.08]:
        h_w = 2.0 * math.sqrt(max(0.001, 1.0 - (wx / 0.118) ** 2)) * 0.145
        prim_cyl(f"RkWV_{wx}", r1=0.0024, r2=0.0024, depth=h_w, loc=(wx, 0, 0.42), mat=m_wire, parent=rk, seg=6)
    for wz in [0.33, 0.375, 0.42, 0.465, 0.51]:
        w_w = 2.0 * math.sqrt(max(0.001, 1.0 - ((wz - 0.42) / 0.148) ** 2)) * 0.115
        prim_cyl(f"RkWH_{wz}", r1=0.0024, r2=0.0024, depth=w_w, loc=(0, 0, wz), rot=(0, math.pi / 2, 0), mat=m_wire, parent=rk, seg=6)
    leaf = prim_sphere("RkTrashLeaf", radius=0.06, loc=(0.08, 0.018, 0.51), rot=(0.2, 0.4, -0.5), scale=(1.5, 0.2, 0.75), mat=m_leaf, parent=rk)
    spark = prim_sphere("RkZapSpark", radius=0.055, loc=(0.02, 0.01, 0.43), scale=(1.2, 0.4, 1.2), mat=m_spark, parent=rk)
    return {"root": rk, "leaf": leaf, "spark": spark}


# ------------------------------------------------------------------ Small Mosquito 3D (Hook & Male Nectar!)
def build_mosquito_3d(name, jantan=False, sc=1.0):
    m_body = make_pbr_mat(f"{name}_B", (0.14, 0.22, 0.08) if jantan else (0.04, 0.035, 0.045), rough=0.35, coat=0.6)
    m_prob = make_pbr_mat(f"{name}_P", (0.85, 0.68, 0.18) if jantan else (0.65, 0.06, 0.05), rough=0.3)
    m_wing = make_wing_mat()
    root = make_empty(name)
    root.scale = (sc, sc, sc)
    prim_capsule(f"{name}_Abd", radius=0.035, length=0.14, loc=(-0.03, 0, 0), rot=(0, math.pi / 2 + 0.15, 0), mat=m_body, parent=root)
    prim_sphere(f"{name}_Head", radius=0.04, loc=(0.10, 0, 0.02), mat=m_body, parent=root)
    prim_cyl(f"{name}_Prob", r1=0.009, r2=0.002, depth=0.12, loc=(0.18, 0, 0.0), rot=(0, math.pi / 2 + 0.25, 0), mat=m_prob, parent=root)
    wings = {}
    for s, side in [(-1, "R"), (1, "L")]:
        wp = make_empty(f"{name}_WP_{side}", loc=(0.02, s * 0.03, 0.045), parent=root)
        prim_sphere(f"{name}_W_{side}", radius=0.075, loc=(-0.02, s * 0.08, 0), scale=(1.5, 0.75, 0.06), mat=m_wing, parent=wp, seg=12, ring=8)
        wings[side] = wp
    return {"root": root, "wings": wings}


# ------------------------------------------------------------------ Giant Monster 3D (4.6m, Connected Joints!)
def build_giant_monster_3d(prefix, sc=1.0, with_light=False):
    m_chitin = make_pbr_mat(f"{prefix}_Chitin", (0.018, 0.017, 0.025), rough=0.22, metal=0.22, coat=0.9, bump_scale=32.0, bump_str=0.16)
    m_org = make_pbr_mat(f"{prefix}_Org", (0.95, 0.32, 0.02), rough=0.25, coat=0.85, emission=(0.95, 0.32, 0.02), emit_str=0.14)
    m_red = make_pbr_mat(f"{prefix}_Red", (0.85, 0.06, 0.02), rough=0.25, coat=0.85, emission=(0.85, 0.06, 0.02), emit_str=0.14)
    m_eye = make_compound_eye_mat()
    m_metal = make_pbr_mat(f"{prefix}_Metal", (0.06, 0.06, 0.08), rough=0.16, metal=0.9)
    m_fang = make_pbr_mat(f"{prefix}_Fang", (0.88, 0.84, 0.72), rough=0.28, coat=0.4)
    m_wing = make_wing_mat()

    root = make_empty(f"{prefix}_Root", loc=(0, 0, -30))
    root.scale = (sc, sc, sc)
    body = make_empty(f"{prefix}_Body", parent=root)

    for i, (sx, sy, sz, ss, mt) in enumerate([
        (-0.55, 0, -0.08, (0.48, 0.42, 0.40), m_chitin),
        (-0.98, 0, -0.22, (0.46, 0.41, 0.39), m_org),
        (-1.42, 0, -0.38, (0.44, 0.38, 0.36), m_chitin),
        (-1.82, 0, -0.54, (0.38, 0.33, 0.31), m_red),
        (-2.16, 0, -0.68, (0.30, 0.25, 0.24), m_chitin),
    ]):
        prim_sphere(f"{prefix}_Abd_{i}", radius=1.0, loc=(sx, sy, sz), rot=(0, 0.32, 0), scale=ss, mat=mt, parent=body)
    prim_cyl(f"{prefix}_Sting", r1=0.14, r2=0.01, depth=0.68, loc=(-2.55, 0, -0.84), rot=(0, -math.pi / 2 + 0.38, 0), mat=m_metal, parent=body)
    prim_sphere(f"{prefix}_Thorax", radius=0.62, loc=(0.15, 0, 0.14), scale=(1.18, 0.92, 0.96), mat=m_chitin, parent=body)
    for k, dx in enumerate([-0.15, 0.18, 0.46]):
        prim_cyl(f"{prefix}_Spk_{k}", r1=0.13 - k * 0.02, r2=0.01, depth=0.38, loc=(dx, 0, 0.72), rot=(0, 0.25, 0), mat=m_red, parent=body)

    head = make_empty(f"{prefix}_Head", loc=(0.95, 0, 0.14), parent=body)
    prim_sphere(f"{prefix}_Cran", radius=0.44, loc=(0, 0, 0), scale=(1.05, 0.96, 0.95), mat=m_chitin, parent=head)
    for s in [-1, 1]:
        prim_sphere(f"{prefix}_Eye_{s}", radius=0.25, loc=(0.24, s * 0.27, 0.1), scale=(0.92, 0.85, 1.05), mat=m_eye, parent=head)
        prim_box(f"{prefix}_Brw_{s}", size=(0.38, 0.17, 0.095), loc=(0.26, s * 0.26, 0.34), rot=(s * -0.25, 0.35, 0), mat=m_chitin, parent=head, bevel=0.02)
        ab = make_empty(f"{prefix}_AntB_{s}", loc=(0.18, s * 0.12, 0.36), rot=(s * -0.35, 0.42, 0), parent=head)
        prim_sphere(f"{prefix}_AntS_{s}", radius=0.042, mat=m_chitin, parent=ab)
        prim_cyl_zup(f"{prefix}_Ant1_{s}", r1=0.032, r2=0.022, depth=0.44, mat=m_chitin, parent=ab)
        am = make_empty(f"{prefix}_AntM_{s}", loc=(0, 0, 0.44), rot=(s * -0.15, 0.65, 0), parent=ab)
        prim_sphere(f"{prefix}_AntJ_{s}", radius=0.026, mat=m_chitin, parent=am)
        prim_cyl_zup(f"{prefix}_Ant2_{s}", r1=0.022, r2=0.008, depth=0.40, mat=m_chitin, parent=am)
        prim_cyl(f"{prefix}_Fng_{s}", r1=0.062, r2=0.008, depth=0.38, loc=(0.45, s * 0.19, -0.22), rot=(s * -0.22, math.pi / 2 + 0.52, 0), mat=m_fang, parent=head)
    prim_cyl(f"{prefix}_Prob", r1=0.11, r2=0.012, depth=1.25, loc=(0.92, 0, -0.24), rot=(0, math.pi / 2 + 0.34, 0), mat=m_metal, parent=head)

    legs = []
    for idx, lx in enumerate([-0.26, 0.14, 0.52]):
        for s in [-1, 1]:
            coxa = make_empty(f"{prefix}_LC_{idx}_{s}", loc=(lx, s * 0.42, -0.14), rot=(s * -0.58, 0.16 * (idx - 1), 0), parent=body)
            prim_sphere(f"{prefix}_LB_{idx}_{s}", radius=0.088, mat=m_chitin, parent=coxa)
            prim_cyl_z0(f"{prefix}_LF_{idx}_{s}", r1=0.072, r2=0.052, depth=0.88, mat=m_chitin, parent=coxa)
            knee = make_empty(f"{prefix}_LK_{idx}_{s}", loc=(0, 0, -0.88), rot=(s * 0.72, -0.22 + idx * 0.12, 0), parent=coxa)
            prim_sphere(f"{prefix}_LKB_{idx}_{s}", radius=0.058, mat=m_chitin, parent=knee)
            prim_cyl_z0(f"{prefix}_LT_{idx}_{s}", r1=0.050, r2=0.026, depth=0.96, mat=m_chitin, parent=knee)
            ank = make_empty(f"{prefix}_LA_{idx}_{s}", loc=(0, 0, -0.96), rot=(s * 0.38, 0.35, 0), parent=knee)
            prim_cyl_z0(f"{prefix}_LCl_{idx}_{s}", r1=0.026, r2=0.006, depth=0.34, mat=m_metal, parent=ank)
            legs.append((coxa, knee, idx, s))

    wings = {}
    for s, side in [(-1, "R"), (1, "L")]:
        wp = make_empty(f"{prefix}_WP_{side}", loc=(0.1, s * 0.36, 0.56), parent=body)
        prim_sphere(f"{prefix}_WM_{side}", radius=1.0, loc=(-0.38, s * 1.42, 0), rot=(0, 0, s * -0.22), scale=(0.82, 1.58, 0.022), mat=m_wing, parent=wp, seg=18, ring=10)
        prim_sphere(f"{prefix}_WS_{side}", radius=1.0, loc=(-0.98, s * 0.88, -0.03), rot=(0, 0, s * -0.42), scale=(0.52, 0.94, 0.018), mat=m_wing, parent=wp, seg=14, ring=8)
        prim_cyl(f"{prefix}_Sp0_{side}", r1=0.04, r2=0.014, depth=2.7, loc=(0.08, s * 1.28, 0.02), rot=(math.pi / 2, 0, s * -0.22), mat=m_chitin, parent=wp, seg=8)
        prim_cyl(f"{prefix}_Sp1_{side}", r1=0.026, r2=0.008, depth=2.35, loc=(-0.22, s * 1.18, 0.02), rot=(math.pi / 2, 0, s * -0.35), mat=m_chitin, parent=wp, seg=8)
        wings[side] = wp

    if with_light:
        el = bpy.data.lights.new(f"{prefix}_Glow", type="POINT")
        el.energy = 110.0
        el.color = (1.0, 0.1, 0.04)
        el.shadow_soft_size = 0.6
        elo = bpy.data.objects.new(f"{prefix}_Glow", el)
        bpy.context.collection.objects.link(elo)
        elo.location = (1.35, 0, 0.1)
        elo.parent = body

    return {"root": root, "body": body, "wings": wings, "legs": legs}


# ------------------------------------------------------------------ Build Full 5-Zone Realistic 3D World + Bedroom!
def build_full_world(repo_dir, tex_dir):
    # 1. Golden Hour HDRI World + Sun + Cool Sky Fill
    world = bpy.data.worlds.new("SenjaRealWorld")
    bpy.context.scene.world = world
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.25
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    hdri_path = os.path.join(repo_dir, "public/hdri/senja.hdr")
    if os.path.exists(hdri_path):
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Rotation"].default_value = (0, 0, math.radians(150))
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(hdri_path)
        nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])

    sun = bpy.data.lights.new("SunGolden", type="SUN")
    sun.energy = 5.4
    sun.color = (1.0, 0.72, 0.42)
    sun.angle = math.radians(2.0)
    sun_o = bpy.data.objects.new("SunGolden", sun)
    bpy.context.collection.objects.link(sun_o)
    sun_o.rotation_euler = (math.radians(77), math.radians(14), math.radians(146))

    fill = bpy.data.lights.new("SkyFill", type="AREA")
    fill.energy = 210.0
    fill.color = (0.58, 0.76, 1.0)
    fill.size = 24.0
    fill_o = bpy.data.objects.new("SkyFill", fill)
    bpy.context.collection.objects.link(fill_o)
    fill_o.location = (12.0, -14.0, 10.0)
    fill_o.rotation_euler = (math.radians(52), 0, 0)

    # 2. Ground, Asphalt Road, Sidewalks, Displaced Mountains
    m_asph = make_asphalt_mat()
    m_conc = make_pbr_mat("MatConcrete", (0.46, 0.45, 0.42), rough=0.82, bump_scale=22.0, bump_str=0.25)
    m_mark = make_pbr_mat("MatRoadMark", (0.86, 0.84, 0.78), rough=0.65)
    m_grass = make_grass_mat()

    prim_box("GrassTerrain", size=(180, 140, 0.2), loc=(16, 0, -0.1), mat=m_grass)
    prim_box("MainRoad", size=(140, 6.4, 0.08), loc=(16, 0, -0.02), mat=m_asph)
    for x in range(-28, 68, 5):
        prim_box(f"Mark_{x}", size=(2.2, 0.14, 0.01), loc=(x, 0.0, 0.022), mat=m_mark)
    for s, sy in [("N", 4.1), ("S", -4.1)]:
        prim_box(f"Sidewalk_{s}", size=(140, 1.8, 0.14), loc=(16, sy, 0.07), mat=m_conc, bevel=0.025)

    m_mtn = make_pbr_mat("MatMountain", (0.12, 0.19, 0.16), rough=0.95, bump_scale=0.12, bump_str=0.7)
    tex_mtn = bpy.data.textures.new("MtnDisplaceTex", type="CLOUDS")
    tex_mtn.noise_scale = 0.45
    for idx, (mx, my, sx, sy, sz) in enumerate([
        (-20, 62, 32, 20, 18), (16, 68, 44, 24, 24), (56, 60, 36, 22, 20), (88, 36, 28, 24, 16)
    ]):
        mt = prim_sphere(f"Mountain_{idx}", radius=1.0, loc=(mx, my, -3.0), scale=(sx, sy, sz), mat=m_mtn, seg=36, ring=18)
        dm = mt.modifiers.new("Displace", "DISPLACE")
        dm.texture = tex_mtn
        dm.strength = 0.42

    # 3. INTERIOR BEDROOM SET (X = -50, Y = 0, Z = 0) — BlenderKit real furniture!
    K0 = (-50.0, 0.0, 0.0)
    mb = os.path.join(repo_dir, "public/models/blendkit")
    m_wall = make_pbr_mat("MatBedWall", (0.76, 0.68, 0.56), rough=0.88, bump_scale=25.0, bump_str=0.08)
    m_floor = make_pbr_mat("MatBedFloor", (0.34, 0.21, 0.11), rough=0.58, coat=0.25, bump_scale=18.0, bump_str=0.12)
    m_rug = make_pbr_mat("MatBedRug", (0.16, 0.28, 0.42), rough=0.92, sheen=0.7)
    m_blanket = make_pbr_mat("MatBlanketBlue", (0.12, 0.28, 0.52), rough=0.86, sheen=0.75, bump_scale=30.0, bump_str=0.14)
    m_blanket_w = make_pbr_mat("MatBlanketWhite", (0.92, 0.94, 0.96), rough=0.86, sheen=0.6)
    m_wood = make_pbr_mat("MatBedWood", (0.28, 0.16, 0.08), rough=0.62)

    k_root = make_empty("BedroomRoot", loc=K0)
    # Closed dark ceiling + 4 walls (Camera stays inside room at y=-2.6..+2.8 so zero daylight leaks in!)
    prim_box("BedFloor", size=(7.2, 7.2, 0.12), loc=(0, 0, -0.06), mat=m_floor, parent=k_root)
    prim_box("BedCeiling", size=(7.2, 7.2, 0.15), loc=(0, 0, 3.35), mat=m_wall, parent=k_root)
    prim_box("BedWallBack", size=(7.2, 0.18, 3.5), loc=(0, 2.8, 1.7), mat=m_wall, parent=k_root)
    prim_box("BedWallFront", size=(7.2, 0.18, 3.5), loc=(0, -3.5, 1.7), mat=m_wall, parent=k_root)
    prim_box("BedWallL", size=(0.18, 7.2, 3.5), loc=(-3.5, 0, 1.7), mat=m_wall, parent=k_root)
    prim_box("BedWallR", size=(0.18, 7.2, 3.5), loc=(3.5, 0, 1.7), mat=m_wall, parent=k_root)
    prim_box("BedRug", size=(2.6, 1.6, 0.03), loc=(0.0, 0.1, 0.015), mat=m_rug, parent=k_root, bevel=0.01)

    # Night starry window + Bedroom poster on back wall (y = 2.68 facing -Y)
    prim_box("WinFrame", size=(1.9, 0.08, 1.35), loc=(0.65, 2.68, 1.98), mat=m_wood, parent=k_root, bevel=0.02)
    m_win = make_image_mat("MatNightWin", os.path.join(tex_dir, "jendela_malam.png"), rough=0.1, emit_str=0.85)
    prim_plane("WinGlass", w=1.7, h=1.18, loc=(0.65, 2.63, 1.98), rot=(math.pi / 2, 0, 0), mat=m_win, parent=k_root)
    prim_box("PosterFrame", size=(0.76, 0.04, 0.96), loc=(-1.35, 2.69, 2.02), mat=m_wood, parent=k_root, bevel=0.01)
    m_pos = make_image_mat("MatBedPoster", os.path.join(tex_dir, "poster_kamar.png"), rough=0.55)
    prim_plane("PosterArt", w=0.68, h=0.88, loc=(-1.35, 2.66, 2.02), rot=(math.pi / 2, 0, 0), mat=m_pos, parent=k_root)

    # Real BlenderKit Modern Bed, Nightstand, Desk Lamp, Pillow!
    import_glb(f"{mb}/bk_modern_bed.glb", loc=(K0[0] - 0.35, K0[1] + 1.45, 0.0), rot=(0, 0, 0), scale=(1.0, 1.15, 1.0), name_prefix="BedReal")
    import_glb(f"{mb}/bk_pillow.glb", loc=(K0[0] - 1.15, K0[1] + 1.45, 0.48), rot=(0, 0, math.pi / 2), scale=(0.68, 0.68, 0.68), name_prefix="PillowReal")
    import_glb(f"{mb}/bk_nightstand.glb", loc=(K0[0] + 1.45, K0[1] + 2.1, 0.0), rot=(0, 0, 0), scale=(1.0, 1.0, 1.0), name_prefix="NightstandReal")
    import_glb(f"{mb}/bk_desk_lamp.glb", loc=(K0[0] + 1.45, K0[1] + 2.1, 0.58), rot=(0, 0, -0.6), scale=(1.1, 1.1, 1.1), name_prefix="DeskLampReal")

    # Animated 3D Blanket (covers torso/legs during sleep, pushed aside when waking up!)
    blanket = make_empty("BedBlanketRoot", loc=(K0[0] + 0.14, K0[1] + 1.45, 0.56))
    prim_box("BlanketMain", size=(1.42, 1.18, 0.22), loc=(0, 0, 0), mat=m_blanket, parent=blanket, bevel=0.08)
    prim_box("BlanketFold", size=(0.24, 1.2, 0.24), loc=(-0.64, 0, 0.01), mat=m_blanket_w, parent=blanket, bevel=0.06)

    # Warm bedside lamp light + subtle cool moonlight from window!
    lp1 = bpy.data.lights.new("BedLampWarm", type="POINT")
    lp1.energy = 85.0
    lp1.color = (1.0, 0.72, 0.38)
    lp1.shadow_soft_size = 0.28
    lp1_o = bpy.data.objects.new("BedLampWarm", lp1)
    bpy.context.collection.objects.link(lp1_o)
    lp1_o.location = (K0[0] + 1.25, K0[1] + 1.85, 1.18)

    lp2 = bpy.data.lights.new("BedMoonFill", type="AREA")
    lp2.energy = 38.0
    lp2.color = (0.48, 0.68, 1.0)
    lp2.size = 1.6
    lp2_o = bpy.data.objects.new("BedMoonFill", lp2)
    bpy.context.collection.objects.link(lp2_o)
    lp2_o.location = (K0[0] + 0.6, K0[1] + 2.35, 2.0)
    lp2_o.rotation_euler = (math.radians(70), 0, 0)

    # 4. KAMPUNG MODERN HOUSES, TREES, CAR, POLES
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
    for px in [-14.0, 15.5, 36.0]:
        import_glb(f"{mk}/tiang_listrik.glb", loc=(px, 5.4, 0.0), name_prefix=f"Tiang_{px}")

    for idx, (fp, loc, rz, sc) in enumerate([
        (f"{ma}/kelapa-bengkok.glb", (-1.5, 8.2, 0.0), 0.4, 0.92),
        (f"{ma}/pohon-tropis.glb", (7.4, 8.5, -0.15), 1.1, 1.35),
        (f"{ma}/kelapa-bengkok.glb", (15.0, 9.2, 0.0), 2.3, 0.95),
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

    # Trash Bin (X = -0.8, Y = 5.4) — running gag!
    m_bin = make_pbr_mat("MatBinBlue", (0.1, 0.36, 0.78), rough=0.36, coat=0.3)
    prim_box("TrashBin", size=(0.56, 0.52, 0.92), loc=(-0.8, 5.4, 0.58), mat=m_bin, bevel=0.04)
    prim_box("TrashRim", size=(0.62, 0.58, 0.08), loc=(-0.8, 5.4, 1.04), mat=m_bin, bevel=0.025)

    # 5. ZONA B: WARUNG OBAT NYAMUK 3D (X = 10.8, Y = 7.8) + Kardus + Swappable Banners!
    w_root = make_empty("WarungRoot", loc=(10.8, 7.8, 0.0))
    m_w_wall = make_pbr_mat("MatWarungWall", (0.92, 0.89, 0.82), rough=0.8)
    m_w_green = make_pbr_mat("MatWarungGreen", (0.11, 0.48, 0.28), rough=0.5)
    m_w_cnt = make_pbr_mat("MatWarungCnt", (0.48, 0.30, 0.16), rough=0.65)
    m_box = make_pbr_mat("MatCardboard", (0.64, 0.44, 0.24), rough=0.88, bump_scale=30.0, bump_str=0.1)
    prim_box("WarungBody", size=(3.8, 2.4, 2.95), loc=(0, 0, 1.475), mat=m_w_wall, parent=w_root, bevel=0.04)
    prim_box("WarungCounter", size=(3.9, 0.55, 1.0), loc=(0, -1.3, 0.5), mat=m_w_cnt, parent=w_root, bevel=0.03)
    prim_box("WarungAwning", size=(4.2, 1.35, 0.14), loc=(0, -1.5, 2.92), rot=(0.24, 0, 0), mat=m_w_green, parent=w_root, bevel=0.03)
    # Cardboard boxes stacked beside warung
    prim_box("Kardus1", size=(0.56, 0.46, 0.44), loc=(-2.35, -1.1, 0.22), mat=m_box, parent=w_root, bevel=0.02)
    prim_box("Kardus2", size=(0.52, 0.44, 0.40), loc=(-2.3, -1.05, 0.64), rot=(0, 0, 0.15), mat=m_box, parent=w_root, bevel=0.02)
    # Swappable Banners (clean clearance below awning & above Pedagang's head!)
    m_sp_tutup = make_image_mat("MatSpTutup", os.path.join(tex_dir, "spanduk_tutup.png"), rough=0.7)
    m_sp_buka = make_image_mat("MatSpBuka", os.path.join(tex_dir, "spanduk_buka.png"), rough=0.7)
    sp_tutup = prim_plane("SpandukTutup", w=3.1, h=1.0, loc=(0, -1.95, 2.30), rot=(math.pi / 2, 0, 0), mat=m_sp_tutup, parent=w_root)
    sp_buka = prim_plane("SpandukBuka", w=3.1, h=1.0, loc=(0, -1.95, 2.30), rot=(math.pi / 2, 0, 0), mat=m_sp_buka, parent=w_root)

    # 6. DIEGETIC 3D SIGNS (DBD, Data 3500 vs 40, Lowongan Alam, Kantin Ikan)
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

    # 7. ZONA C: REALISTIC 3D FISH POND + KOI + FROG + BENCH (X = 26.5, Y = 6.8)
    p_root = make_empty("PondRoot", loc=(26.5, 6.8, 0.0))
    m_mud = make_pbr_mat("MatPondMud", (0.18, 0.14, 0.09), rough=0.95)
    m_wat = make_water_mat()
    m_rock = make_pbr_mat("MatPondRock", (0.36, 0.35, 0.33), rough=0.84, bump_scale=12.0, bump_str=0.35)
    m_koi = make_pbr_mat("MatKoi", (0.95, 0.36, 0.06), rough=0.22, coat=0.8)
    m_frog = make_pbr_mat("MatFrog", (0.18, 0.48, 0.12), rough=0.36, coat=0.5)
    prim_cyl("PondBase", r1=2.4, r2=2.4, depth=0.04, loc=(0, 0, 0.02), scale=(1.2, 0.9, 1.0), mat=m_mud, parent=p_root)
    prim_cyl("PondWater", r1=2.35, r2=2.35, depth=0.08, loc=(0, 0, 0.12), scale=(1.18, 0.88, 1.0), mat=m_wat, parent=p_root)
    for i in range(18):
        a = (i / 18.0) * math.pi * 2
        prim_sphere(f"PondRock_{i}", radius=0.34, loc=(math.cos(a) * 2.75, math.sin(a) * 2.05, 0.16),
                    scale=(1.1, 0.95, 0.65), mat=m_rock, parent=p_root, seg=12, ring=8)
    koi_list = []
    for i, (kx, ky) in enumerate([(-0.9, 0.3), (0.2, -0.4), (1.0, 0.5)]):
        kr = make_empty(f"Koi_{i}", loc=(kx, ky, 0.15), parent=p_root)
        prim_sphere(f"KoiB_{i}", radius=0.14, scale=(1.6, 0.65, 0.8), mat=m_koi, parent=kr)
        prim_cyl(f"KoiT_{i}", r1=0.09, r2=0.01, depth=0.16, loc=(-0.24, 0, 0), rot=(0, math.pi / 2, 0), mat=m_koi, parent=kr)
        koi_list.append(kr)
    # Frog on rock
    prim_sphere("PondFrog", radius=0.19, loc=(2.15, -1.25, 0.36), scale=(1.15, 1.0, 0.82), mat=m_frog, parent=p_root)
    # Wooden bench for fisherman
    prim_box("FishBenchTop", size=(1.15, 0.45, 0.08), loc=(-3.25, -0.5, 0.46), mat=m_wood, parent=p_root, bevel=0.02)
    prim_box("FishBenchL", size=(0.1, 0.38, 0.46), loc=(-3.7, -0.5, 0.23), mat=m_wood, parent=p_root)
    prim_box("FishBenchR", size=(0.1, 0.38, 0.46), loc=(-2.8, -0.5, 0.23), mat=m_wood, parent=p_root)

    # 8. BIRDS & UPSIDE-DOWN BATS ON PERCH (X = 24.5, Y = 10.4)
    b_root = make_empty("BirdsRoot", loc=(24.5, 10.4, 0.0))
    prim_cyl("PerchPost", r1=0.08, r2=0.065, depth=2.8, loc=(0, 0, 1.4), mat=m_wood, parent=b_root)
    prim_cyl("PerchBar", r1=0.042, r2=0.042, depth=2.6, loc=(0, 0, 2.65), rot=(0, math.pi / 2, 0), mat=m_wood, parent=b_root)
    m_beak = make_pbr_mat("MatBeak", (0.94, 0.68, 0.14), rough=0.35)
    m_bat = make_pbr_mat("MatBatDark", (0.06, 0.05, 0.08), rough=0.65)
    m_bat_eye = make_pbr_mat("MatBatEye", (1.0, 0.88, 0.22), emission=(1.0, 0.88, 0.22), emit_str=3.0)
    bird_cols = [(0.22, 0.42, 0.72), (0.82, 0.42, 0.16), (0.28, 0.32, 0.38)]
    for i, bx in enumerate([-0.85, 0.0, 0.85]):
        mbc = make_pbr_mat(f"MatBird_{i}", bird_cols[i], rough=0.65)
        prim_sphere(f"BirdB_{i}", radius=0.16, loc=(bx, 0, 2.82), scale=(0.95, 0.95, 1.18), mat=mbc, parent=b_root)
        prim_sphere(f"BirdH_{i}", radius=0.11, loc=(bx, -0.04, 3.0), mat=mbc, parent=b_root)
        prim_cyl(f"BirdBk_{i}", r1=0.036, r2=0.005, depth=0.1, loc=(bx, -0.16, 2.98), rot=(math.pi / 2, 0, 0), mat=m_beak, parent=b_root)
    for i, bx in enumerate([-0.44, 0.44]):
        prim_sphere(f"BatB_{i}", radius=0.14, loc=(bx, -0.02, 2.42), scale=(0.76, 0.68, 1.25), mat=m_bat, parent=b_root)
        for ex in [-0.036, 0.036]:
            prim_sphere(f"BatEye_{i}_{ex}", radius=0.018, loc=(bx + ex, -0.10, 2.34), mat=m_bat_eye, parent=b_root)

    # 9. WILDFLOWERS CLUSTER (X = 33.0, Y = 5.8) — droops cleanly during L12!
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

    return {
        "K0": K0, "blanket": blanket,
        "sp_tutup": sp_tutup, "sp_buka": sp_buka,
        "sign_dbd": sign_dbd, "sign_data": sign_data, "sign_lowong": sign_lowong,
        "koi": koi_list, "flowers": flower_pivots,
    }


# ------------------------------------------------------------------ Animate FULL 1811 Frames (21 Lines!)
def animate_full_story(timing, env, cast, racket, mosqs, monsters):
    scene = bpy.context.scene
    ls = timing["lineStarts"]
    TOTAL = timing["total"]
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

    # Camera + Target with Optical DoF
    cam_data = bpy.data.cameras.new("MainCam")
    cam_data.lens = 35.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 420.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 3.2
    cam_obj = bpy.data.objects.new("MainCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    cam_target = make_empty("CamTarget", loc=(-50, 1.4, 0.9))
    cns = cam_obj.constraints.new("TRACK_TO")
    cns.target = cam_target
    cns.track_axis = "TRACK_NEGATIVE_Z"
    cns.up_axis = "UP_Y"
    cam_data.dof.focus_object = cam_target

    K0 = env["K0"]
    kamu = cast["kamu"]
    pedagang = cast["pedagang"]
    pemancing = cast["pemancing"]
    ilmuwan = cast["ilmuwan"]

    # Helper to find current line index 0..20
    def line_of(f0):
        idx = 0
        for i in range(len(ls)):
            if f0 >= ls[i]:
                idx = i
        return idx

    # Static placement for Pedagang & Pemancing
    kf_loc(pedagang["root"], 1, (10.8, 5.4, 0.0))
    kf_rot(pedagang["root"], 1, (0, 0, math.pi))
    kf_loc(pemancing["root"], 1, (23.35, 6.25, -0.35))
    kf_rot(pemancing["root"], 1, (0, 0, -math.pi / 2))
    # Sitting pose for Pemancing
    kf_rot(pemancing["hip_L"], 1, (1.35, 0, 0))
    kf_rot(pemancing["hip_R"], 1, (1.35, 0, 0))
    kf_rot(pemancing["knee_L"], 1, (-1.35, 0, 0))
    kf_rot(pemancing["knee_R"], 1, (-1.35, 0, 0))
    kf_rot(pemancing["sh_R"], 1, (0.85, -0.15, 0))
    kf_rot(pemancing["el_R"], 1, (0.55, 0, 0))

    for f in range(1, TOTAL + 1):
        f0 = f - 1
        t = f0 / 30.0
        li = line_of(f0)
        l_start = ls[li]
        l_end = ls[li + 1] if li + 1 < len(ls) else TOTAL
        u = clamp01((f0 - l_start) / max(1, l_end - l_start))

        # ---- VISIBILITY OF SWAPPABLE SIGNS & BANNERS (recursive!) ----
        set_vis(env["sp_tutup"], f, li < 19)
        set_vis(env["sp_buka"], f, li >= 19)
        set_vis(env["sign_dbd"], f, li < 14)
        set_vis(env["sign_data"], f, 14 <= li < 16)
        set_vis(env["sign_lowong"], f, 16 <= li < 19)

        # ---- DEFAULT POSE PARAMS FOR KAMU ----
        sleeping = (li == 0 and f0 < 22) or (li == 3)
        hx, hy, hz = -3.6, 5.2, 0.0
        hrot = (0.0, 0.0, math.pi)
        bob = math.sin(t * 2.5) * 0.015
        torso_p = 0.0
        head_p, head_y = 0.04, 0.0
        mouth_o = 0.25
        brow_dz = 0.0
        lid_sc = 1.05 if sleeping else 0.01
        sh_rx, sh_ry, el_rx = 0.45, -0.2, 0.65
        sh_lx, sh_ly, el_lx = 0.15, 0.2, 0.25
        hip_lx = hip_rx = knee_lx = knee_rx = 0.0

        # Blanket position (rests solidly on mattress, tucks torso & legs cleanly INSIDE blanket while sleeping!)
        if sleeping:
            kf_loc(env["blanket"], f, (K0[0] + 0.14, K0[1] + 1.45, 0.55 + math.sin(t * 2.2) * 0.01))
            kf_rot(env["blanket"], f, (0.0, 0.0, 0.0))
        else:
            kf_loc(env["blanket"], f, (K0[0] + 0.24, K0[1] + 1.54, 0.50))
            kf_rot(env["blanket"], f, (0.05, -0.06, -0.22))

        # ---- SCENE-BY-SCENE STAGING (L00 .. L20) ----
        rk_loc = (-3.2, 5.1, 1.05)
        rk_rot = (0.2, 0.0, 0.0)
        rk_leaf = 0.001
        rk_spark = 0.001

        if li == 0:
            if sleeping:
                # Lying HORIZONTALLY on mattress (hz=0.44 rests solidly on mattress, tucked INSIDE blanket at z=0.55, head on pillow!)
                hx, hy, hz = K0[0] + 0.36, K0[1] + 1.45, 0.44
                hrot = (0.38, math.pi / 2.0, math.pi)
                bob = 0.0
                mouth_o = 0.18
                sh_rx = sh_lx = 0.08
                rk_loc = (K0[0] + 1.15, K0[1] + 1.85, 0.72)
                rk_rot = (0.4, 0.3, 0.8)
            else:
                # Jumps awake beside bed cleanly inside frame swatting mosquito!
                hx, hy, hz = K0[0] + 0.45, K0[1] + 0.32, 0.0
                hrot = (0.0, 0.0, math.pi - 0.25)
                swat = math.sin((f0 - 22) * 0.55)
                sh_rx = 1.65 + swat * 0.65
                el_rx = 0.45
                mouth_o = 1.2
                brow_dz = -0.012
                rk_loc = (hx - 0.35, hy - 0.35, 1.38 + swat * 0.18)
                rk_rot = (0.3 + swat * 0.6, 0.2, 0.1)
                rk_spark = 1.4 if (25 <= f0 <= 38) else 0.001
            c_loc = (K0[0] + 0.15, K0[1] - 2.85, 1.75)
            t_loc = (K0[0] - 0.1, K0[1] + 1.25, 0.84 if sleeping else 1.18)
            lens = 28.0

        elif li == 1:
            hx, hy, hz = -3.6, 5.2, 0.0
            hrot = (0.0, 0.0, math.pi - 0.18)
            sh_rx = 0.75 + math.sin(t * 3.5) * 0.15
            mouth_o = 0.55
            rk_loc = (hx - 0.25, hy - 0.35, 1.08)
            rk_rot = (0.25, 0.1, 0.0)
            c_loc = (-2.6 + u * 0.6, -0.6 - u * 0.4, 1.65)
            t_loc = (-3.6, 5.2, 1.18)
            lens = 34.0

        elif li == 2:
            hx, hy, hz = -3.6, 5.2, 0.0
            hrot = (0.0, 0.0, math.pi)
            rk_loc = (hx - 0.25, hy - 0.35, 1.05)
            c_loc = (lerp(-1.5, 4.0, u), lerp(-8.5, -10.5, u), lerp(5.2, 6.8, u))
            t_loc = (lerp(1.0, 4.5, u), 5.5, 1.8)
            lens = 28.0

        elif li == 3:
            # L03: SLEEPING PEACEFULLY IN BEDROOM UNDER BLANKET!
            hx, hy, hz = K0[0] + 0.36, K0[1] + 1.45, 0.44
            hrot = (0.38, math.pi / 2.0, math.pi)
            bob = 0.0
            mouth_o = 0.22
            sh_rx = sh_lx = 0.08
            rk_loc = (0, 0, -30)
            c_loc = (K0[0] + 0.18 - u * 0.25, K0[1] - 2.65 + u * 0.2, 1.72)
            t_loc = (K0[0] - 0.38, K0[1] + 1.45, 0.72)
            lens = 30.0

        elif li == 4:
            hx, hy, hz = -3.1, 5.2, 0.0
            hrot = (0.0, 0.0, -math.pi / 2.0 + 0.15)
            throw_t = clamp01((u - 0.22) / 0.45)
            sh_rx = 0.6 + math.sin(min(1.0, throw_t * 1.4) * math.pi) * 1.35
            el_rx = 0.4
            if u < 0.22:
                rk_loc = (hx + 0.38, hy - 0.08, 1.15)
                rk_rot = (0.2, 0.0, -0.3)
            elif u < 0.72:
                rk_loc = (lerp(hx + 0.38, -0.8, throw_t), lerp(hy - 0.08, 5.4, throw_t),
                          lerp(1.18, 0.88, throw_t) + math.sin(throw_t * math.pi) * 1.45)
                rk_rot = (throw_t * 5.0, throw_t * 6.5, 0.3)
            else:
                rk_loc = (-0.75, 5.4, 0.65)
                rk_rot = (0.3, 0.5, 0.6)
            c_loc = (-1.9, -1.8, 1.75)
            t_loc = (-1.9, 5.3, 1.12)
            lens = 32.0

        elif li == 5:
            hx, hy, hz = -3.1, 5.2, -30.0
            rk_loc = (-0.75, 5.4, 0.65)
            kf_rot(pedagang["sh_L"], f, (0.85 + math.sin(t * 4) * 0.15, 0.45, 0))
            kf_rot(pedagang["sh_R"], f, (0.85 + math.sin(t * 4) * 0.15, -0.45, 0))
            kf_rot(pedagang["el_L"], f, (1.1, 0, 0))
            kf_rot(pedagang["el_R"], f, (1.1, 0, 0))
            c_loc = (10.8 + u * 0.3, -2.8 + u * 0.4, 1.85)
            t_loc = (10.8, 6.8, 1.72)
            lens = 30.0

        elif li == 6:
            hx, hy, hz = 3.8, 5.2, 0.0
            hrot = (0.0, 0.0, math.pi)
            sh_rx = 2.4 + math.sin(t * 9.0) * 0.25
            sh_lx = 2.4 - math.sin(t * 9.0) * 0.25
            hz = abs(math.sin(t * 6.0)) * 0.12
            mouth_o = 0.85
            rk_loc = (-0.75, 5.4, 0.65)
            c_loc = (4.8, -1.6 + u * 0.4, 1.72)
            t_loc = (4.8, 6.0, 1.48)
            lens = 32.0

        elif li == 7:
            hx, hy, hz = 3.8, 5.2, 0.0
            sh_rx = 2.3; sh_lx = 2.3
            rk_loc = (-0.75, 5.4, 0.65)
            c_loc = (lerp(4.0, 10.5, u), -7.5, 4.2)
            t_loc = (lerp(5.0, 11.0, u), 5.5, 1.5)
            lens = 28.0

        elif li in (8, 9):
            # L08-L09: Balanced wide 3/4 showing Pemancing (left) + Pond + Koi + Frog + Sign!
            hx, hy, hz = 0, 0, -30.0
            rk_loc = (-0.75, 5.4, 0.65)
            for i, kr in enumerate(env["koi"]):
                kf_rot(kr, f, (0, 0, t * 0.5 + i * 2.1))
            kf_rot(pemancing["head"], f, (-0.18 + math.sin(t * 1.5) * 0.08, 0, 0))
            if li == 8:
                c_loc = (lerp(24.5, 25.0, u), lerp(-2.6, -1.2, u), lerp(3.8, 3.1, u))
                t_loc = (25.2, 6.8, 0.82)
            else:
                c_loc = (lerp(25.0, 25.4, u), lerp(-1.2, 0.0, u), lerp(3.1, 2.4, u))
                t_loc = (25.5, 6.8, 0.62)
            lens = 28.0

        elif li == 10:
            hx, hy, hz = 0, 0, -30.0
            rk_loc = (-0.75, 5.4, 0.65)
            c_loc = (24.5, 4.4 + u * 0.5, 2.75)
            t_loc = (24.5, 10.4, 2.72)
            lens = 36.0

        elif li in (11, 12):
            hx, hy, hz = 0, 0, -30.0
            rk_loc = (-0.75, 5.4, 0.65)
            droop = 0.0 if li == 11 else smooth(u) * 0.95
            for i, fp in enumerate(env["flowers"]):
                kf_rot(fp, f, (droop + math.sin(t * 2.0 + i) * 0.04, 0, 0))
            if li == 11:
                c_loc = (lerp(32.2, 32.8, u), lerp(2.2, 2.8, u), 1.35)
                t_loc = (33.0, 5.8, 0.78)
                lens = 38.0
            else:
                c_loc = (lerp(32.8, 33.8, u), lerp(2.8, 2.2, u), 1.45)
                t_loc = (33.0, 5.8, 0.55)
                lens = 36.0

        elif li == 13:
            hx, hy, hz = 0.8, 3.6, 0.0
            hrot = (0.0, 0.0, math.pi - 0.12)
            sh_rx = 1.25; el_rx = 0.85
            mouth_o = 0.65
            rk_loc = (-0.75, 5.4, 0.65)
            c_loc = (0.9, -1.6 + u * 0.4, 1.48)
            t_loc = (0.8, 3.6, 1.22)
            lens = 38.0

        elif li in (14, 15):
            hx, hy, hz = 0.8, 3.6, 0.0
            hrot = (0.0, 0.0, math.pi - 0.35)
            head_y = -0.35
            mouth_o = 0.25 if li == 14 else 0.75
            rk_loc = (-0.75, 5.4, 0.65)
            ix = lerp(5.2, 3.1, smooth(u * 1.5)) if li == 14 else 3.1
            kf_loc(ilmuwan["root"], f, (ix, 3.6, 0.0))
            kf_rot(ilmuwan["root"], f, (0, 0, math.pi + 0.42))
            kf_rot(ilmuwan["sh_L"], f, (1.45 if li == 15 else 0.7, 0.35, 0))
            kf_rot(ilmuwan["el_L"], f, (0.35, 0, 0))
            c_loc = (1.95, -4.4 + u * 0.4, 1.75)
            t_loc = (1.95, 4.5, 1.38)
            lens = 32.0

        elif li == 16:
            hx, hy, hz = 0.8, 3.6, 0.0
            hrot = (0.0, 0.0, math.pi - 0.2)
            head_p = 0.45 * smooth(u)
            mouth_o = 0.4 + smooth(u) * 1.0
            brow_dz = smooth(u) * 0.022
            rk_loc = (-0.75, 5.4, 0.65)
            kf_loc(ilmuwan["root"], f, (3.1, 3.6, 0.0))
            c_loc = (1.8, -5.6 - u * 0.8, 1.55)
            t_loc = (1.8, 4.8, 1.75 + u * 0.5)
            lens = 30.0

        elif li == 17:
            hx = 0.8 - math.sin(min(1.0, u * 1.6) * math.pi) * 0.5
            hy = 3.2 - u * 0.6
            hz = abs(math.sin(min(1.0, u * 2.0) * math.pi)) * 0.16 if u < 0.5 else 0.0
            hrot = (0.0, 0.0, math.pi - 0.35)
            head_p = 0.58; mouth_o = 1.5; brow_dz = 0.024
            sh_rx = 1.45; sh_lx = 1.35; el_rx = 0.7; el_lx = 0.75
            rk_loc = (-0.75, 5.4, 0.65)
            kf_loc(ilmuwan["root"], f, (3.1, 3.6, -30.0))
            shk = math.sin(f * 2.6) * 0.05 * u
            c_loc = (-0.8 + u * 0.5, -5.8, 1.38)
            t_loc = (1.3, 4.0, 2.25 + shk)
            lens = 28.0

        elif li == 18:
            # L18: Ujungnya kamu korek sampah, cari raket lagi! (Monster looming right behind!)
            hx = lerp(0.5, -1.5, smooth(u * 1.4))
            hy = lerp(3.0, 5.2, smooth(u * 1.4))
            hz = 0.0
            hrot = (0.0, 0.0, -math.pi / 2.0 + 0.2)
            torso_p = 0.38 if u < 0.65 else 0.1
            sh_rx = 1.25; el_rx = 0.55; mouth_o = 1.15
            pick_t = smooth((u - 0.35) / 0.45)
            rk_loc = (lerp(-0.75, hx + 0.42, pick_t), lerp(5.4, hy - 0.1, pick_t), lerp(0.65, 1.25, pick_t))
            rk_rot = (0.2, lerp(0.5, -0.3, pick_t), 0.1)
            rk_leaf = 1.0 if u >= 0.35 else 0.001
            c_loc = (-0.6, -3.4, 1.75)
            t_loc = (-0.4, 5.2, 1.65)
            lens = 28.0

        elif li == 19:
            # L19: EPIC CHASE — Selamat, kamu tuker nyamuk sama monster baru!
            hx = lerp(-1.0, 10.5, u)
            hy = 1.2 + math.sin(u * math.pi * 2) * 0.35
            cyc = (f0 - ls[19]) * 0.46
            hz = abs(math.sin(cyc)) * 0.12
            hrot = (0.0, 0.0, -math.pi / 2.0 - 0.22)
            torso_p = 0.22; head_p = 0.12; head_y = 1.02; mouth_o = 1.45; brow_dz = 0.022
            hip_lx = math.sin(cyc) * 0.78; hip_rx = -hip_lx
            knee_lx = -max(0.0, -math.cos(cyc)) * 1.05 - 0.12
            knee_rx = -max(0.0, math.cos(cyc)) * 1.05 - 0.12
            sh_lx = -math.sin(cyc) * 0.85; el_lx = 1.05
            sh_rx = 1.15 + math.sin(cyc) * 0.3; sh_ry = -0.58; el_rx = 0.5
            rk_loc = (hx + 0.48, hy - 0.25, 1.22 + math.sin(cyc) * 0.12)
            rk_rot = (0.5, 0.3 + math.sin(cyc) * 0.4, 0.0)
            rk_leaf = 1.0
            rk_spark = 1.35 if (f % 5 < 2) else 0.001
            c_loc = (hx + 1.5, -7.8, 1.72)
            t_loc = (hx - 1.5, hy + 0.5, 2.0)
            lens = 26.0

        else:
            # L20: ENDING DEBATE — Tim musnahin nyamuk atau biarin hidup? (Kamu + Warung Buka Lagi + Giant Monster looming behind!)
            hx, hy, hz = 9.4, 2.8, 0.0
            hrot = (0.0, 0.0, math.pi)
            sh_rx = 1.25; el_rx = 0.45
            sh_lx = 1.15; el_lx = 0.45
            mouth_o = 0.65 + math.sin(t * 6.0) * 0.25
            rk_loc = (hx - 0.32, hy - 0.38, 1.22)
            rk_rot = (0.25, 0.15, 0.0)
            rk_leaf = 1.0
            kf_rot(pedagang["sh_L"], f, (2.2 + math.sin(t * 7) * 0.2, 0.2, 0))
            kf_rot(pedagang["sh_R"], f, (2.2 - math.sin(t * 7) * 0.2, -0.2, 0))
            c_loc = (10.1, -6.2 + u * 0.5, 1.85)
            t_loc = (10.1, 4.4, 1.85)
            lens = 28.0

        # Hide Ilmuwan outside L14..L16
        if li < 14 or li > 16:
            kf_loc(ilmuwan["root"], f, (3.1, 3.6, -30.0))

        # Apply Kamu keyframes
        kf_loc(kamu["root"], f, (hx, hy, hz))
        kf_rot(kamu["root"], f, hrot)
        kf_loc(kamu["pelvis"], f, (0, 0, 0.86 + bob))
        kf_rot(kamu["torso"], f, (torso_p, 0, 0))
        kf_rot(kamu["head"], f, (head_p, 0, head_y))
        kf_sc(kamu["mouth"], f, (1.0, 1.0, mouth_o))
        for side in ["L", "R"]:
            s_s = -1 if side == "L" else 1
            kf_loc(kamu["brows"][side], f, (s_s * 0.058, 0.158, 0.224 + brow_dz))
            kf_sc(kamu["lids"][side], f, (1.02, 0.92, lid_sc))
        kf_rot(kamu["sh_R"], f, (sh_rx, sh_ry, 0))
        kf_rot(kamu["el_R"], f, (el_rx, 0, 0))
        kf_rot(kamu["sh_L"], f, (sh_lx, sh_ly, 0))
        kf_rot(kamu["el_L"], f, (el_lx, 0, 0))
        kf_rot(kamu["hip_L"], f, (hip_lx, 0, 0))
        kf_rot(kamu["knee_L"], f, (knee_lx, 0, 0))
        kf_rot(kamu["hip_R"], f, (hip_rx, 0, 0))
        kf_rot(kamu["knee_R"], f, (knee_rx, 0, 0))

        # Apply Racket keyframes
        kf_loc(racket["root"], f, rk_loc)
        kf_rot(racket["root"], f, rk_rot)
        kf_sc(racket["leaf"], f, (rk_leaf, rk_leaf, rk_leaf))
        kf_sc(racket["spark"], f, (rk_spark, rk_spark, rk_spark))

        # Small Mosquitoes (Hook bedroom L00 + Male Nectar L11)
        m_hook = mosqs["hook"]
        m_male = mosqs["male"]
        if li == 0:
            kf_loc(m_hook["root"], f, (K0[0] - 0.65 + math.sin(t * 7.0) * 0.25, K0[1] + 1.05 + math.cos(t * 5.0) * 0.2, 1.28 + math.sin(t * 9.0) * 0.12))
            kf_rot(m_hook["root"], f, (0, 0, t * 2.5))
        else:
            kf_loc(m_hook["root"], f, (0, 0, -30))
        if li == 11:
            kf_loc(m_male["root"], f, (33.0 + math.sin(t * 3.0) * 0.15, 5.65, 1.02 + math.sin(t * 5.0) * 0.05))
            kf_rot(m_male["root"], f, (0, 0.2, math.sin(t * 1.5) * 0.4))
        else:
            kf_loc(m_male["root"], f, (0, 0, -30))
        for mq in (m_hook, m_male):
            fl = math.sin(f * 2.4) * 0.75
            kf_rot(mq["wings"]["L"], f, (fl, 0, 0))
            kf_rot(mq["wings"]["R"], f, (-fl, 0, 0))

        # 3 GIANT MONSTERS (L16 descending -> L17 swooping -> L18 looming -> L19 3-monster chase -> L20 ending!)
        for idx, mon in enumerate(monsters):
            if li == 16 and idx == 0:
                mloc = (lerp(5.2, 2.2, smooth(u)), lerp(6.2, 4.4, smooth(u)), lerp(7.8, 3.6, smooth(u)))
                mrot = (0.0, 0.24, math.pi + 0.2)
            elif li == 17 and idx == 0:
                mloc = (lerp(2.4, 1.8, u), lerp(4.4, 3.6, u), lerp(3.4, 2.85, u) + math.sin(t * 4.5) * 0.15)
                mrot = (math.sin(t * 3.2) * 0.08, 0.22, math.pi + 0.18)
            elif li == 18 and idx == 0:
                mloc = (lerp(1.4, 0.4, u), 5.2, 3.25 + math.sin(t * 4.0) * 0.14)
                mrot = (0.0, 0.22, math.pi)
            elif li == 19:
                offs = [(-3.3, 0.85, 2.75), (-5.2, 2.2, 4.1), (-4.6, -0.6, 2.1)]
                ox, oy, oz = offs[idx]
                mloc = (hx + ox, hy + oy + math.sin(t * 3.5 + idx) * 0.22, oz + math.sin(t * 5.0 + idx) * 0.18)
                mrot = (math.sin(t * 4.5 + idx) * 0.09, 0.18, -0.06)
            elif li == 20 and idx == 0:
                mloc = (10.1, 5.2, 3.45 + math.sin(t * 3.2) * 0.12)
                mrot = (0.0, 0.18, -math.pi / 2.0 + 0.25)
            else:
                mloc = (0, 0, -40)
                mrot = (0, 0, 0)

            kf_loc(mon["root"], f, mloc)
            kf_rot(mon["root"], f, mrot)
            if mloc[2] > -10:
                fl = math.sin(f * 1.85 + idx * 1.4) * 0.76
                kf_rot(mon["wings"]["L"], f, (fl, 0, 0))
                kf_rot(mon["wings"]["R"], f, (-fl, 0, 0))
                for coxa, knee, l_i, s in mon["legs"]:
                    w = math.sin(f * 0.35 + l_i * 1.6 + s) * 0.14
                    kf_rot(coxa, f, (s * (-0.58 + w), 0.16 * (l_i - 1) + w * 0.4, 0))
                    kf_rot(knee, f, (s * (0.72 - w * 1.1), -0.22 + l_i * 0.12, 0))

        # Apply Camera keyframes
        kf_loc(cam_obj, f, c_loc)
        kf_loc(cam_target, f, t_loc)
        cam_data.lens = lens
        cam_data.keyframe_insert("lens", frame=f)


# ------------------------------------------------------------------ Cycles 5.3 GPU Engine Setup
def configure_cycles(samples=18, scale=100):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = scale
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.38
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

    clear_scene()
    env = build_full_world(args.repo, args.texdir)

    logo_mat = make_image_mat("MatTimTidurLogo", os.path.join(args.texdir, "tim_tidur_logo.png"), rough=0.8)
    cast = {
        "kamu": build_human_3d("Kamu", (0.09, 0.36, 0.50), (0.08, 0.10, 0.15), logo_mat=logo_mat),
        "pedagang": build_human_3d("Pedagang", (0.88, 0.86, 0.82), (0.16, 0.14, 0.12), build_scale=1.12,
                                   apron_col=(0.74, 0.34, 0.08), mustache=True),
        "pemancing": build_human_3d("Pemancing", (0.18, 0.42, 0.22), (0.24, 0.20, 0.14), build_scale=1.06,
                                    caping=True, glasses=True, mustache=True, with_rod=True),
        "ilmuwan": build_human_3d("Ilmuwan", (0.94, 0.95, 0.97), (0.14, 0.18, 0.28), build_scale=0.94,
                                  labcoat=True, hijab_col=(0.14, 0.28, 0.48), glasses=True),
    }
    racket = build_racket_3d()
    mosqs = {
        "hook": build_mosquito_3d("MosqHook", jantan=False, sc=1.55),
        "male": build_mosquito_3d("MosqMale", jantan=True, sc=1.95),
    }
    monsters = [
        build_giant_monster_3d("MonBoss", sc=1.0, with_light=True),
        build_giant_monster_3d("MonSub1", sc=0.55, with_light=False),
        build_giant_monster_3d("MonSub2", sc=0.50, with_light=False),
    ]

    animate_full_story(timing, env, cast, racket, mosqs, monsters)
    configure_cycles(samples=args.samples, scale=args.scale)

    scene = bpy.context.scene
    if args.mode == "preview":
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

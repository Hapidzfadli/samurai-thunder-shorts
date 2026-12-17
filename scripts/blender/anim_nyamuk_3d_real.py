#!/usr/bin/env python3
"""
====================================================================
ANIMASI FULL 3D REALISTIS BLENDER 5.3.1 (CYCLES + GI + AgX + OIDN)
"NYAMUK HILANG? MUNCUL MONSTER!" — Pilot 12 detik (360 frame @ 30fps)
1080x1920 Portrait YouTube Shorts (Revisi v2 Studio-Grade Polish)

Perbaikan pasca-pratinjau pertama:
  - Sendi kaki & antena Monster 100% hierarkis bersambung (zero gap!)
  - Mata majemuk Monster merah ruby gelap mengilap (anti-pucat di AgX!)
  - Sendi bahu/siku/pinggul/lutut Karakter menyatu mulus + sabuk kulit +
    tekstur kaos "TIM TIDUR" asli + rambut terangkat menampakkan alis & mata!
  - Gunung ber-Displace procedural alami + rumpun rumput 3D + lampu jalan!
  - Framing Shot 3 wide lega: seluruh monster + wajah panik karakter terlihat!
====================================================================
"""
import bpy
import bmesh
import math
import os
import sys
import argparse
from mathutils import Vector, Euler

# ------------------------------------------------------------------ CLI args
def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["preview", "full", "save"], default="preview")
    p.add_argument("--outdir", default="/tmp/b3d_out")
    p.add_argument("--samples", type=int, default=32)
    p.add_argument("--scale", type=int, default=100)
    p.add_argument("--start", type=int, default=1)
    p.add_argument("--end", type=int, default=360)
    p.add_argument("--frames", default="45,165,285")
    p.add_argument("--blend", default="")
    p.add_argument("--repo", default=os.getcwd())
    return p.parse_args(argv)


# ------------------------------------------------------------------ Helpers
def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj):
    if obj.type != "MESH" or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()


def add_subsurf(obj, levels=2):
    m = obj.modifiers.new("Subsurf", "SUBSURF")
    m.levels = levels
    m.render_levels = levels
    return m


def add_bevel(obj, width=0.02, segments=3):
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


def link_mesh(name, mesh, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None, smooth=True):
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
    if smooth:
        set_smooth(obj)
    if parent:
        obj.parent = parent
    return obj


def prim_sphere(name, radius=0.5, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None, seg=24, ring=16):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=radius)
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, scale, mat, parent)


def prim_capsule(name, radius=0.1, length=0.4, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None, seg=20):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=14, radius=radius)
    half = max(0.001, length * 0.5)
    for v in bm.verts:
        if v.co.z > 0:
            v.co.z += half
        elif v.co.z < 0:
            v.co.z -= half
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, scale, mat, parent)


def prim_cyl(name, r1=0.1, r2=0.1, depth=0.5, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None, parent=None, seg=20):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, scale, mat, parent)


def prim_cyl_z0(name, r1=0.1, r2=0.1, depth=0.5, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, seg=18):
    """Cylinder starting at local z=0 and extending to z=-depth (ideal for articulated downward legs!)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r2, radius2=r1, depth=depth)
    for v in bm.verts:
        v.co.z -= depth * 0.5
    bm.to_mesh(me)
    bm.free()
    return link_mesh(name, me, loc, rot, (1, 1, 1), mat, parent)


def prim_cyl_zup(name, r1=0.1, r2=0.1, depth=0.5, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, seg=16):
    """Cylinder starting at local z=0 and extending to z=+depth (ideal for articulated antennae!)."""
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
    obj = link_mesh(name, me, loc, rot, (1, 1, 1), mat, parent, smooth=(bevel > 0))
    if bevel > 0:
        add_bevel(obj, bevel, 3)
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
        ns.inputs["Detail"].default_value = 6.0
        ns.inputs["Roughness"].default_value = 0.6
        bmp = nt.nodes.new("ShaderNodeBump")
        bmp.inputs["Strength"].default_value = bump_str
        bmp.inputs["Distance"].default_value = 0.02
        nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
        nt.links.new(ns.outputs["Fac"], bmp.inputs["Height"])
        nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_asphalt_mat():
    mat = bpy.data.materials.new("MatAsphaltReal")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    n_macro = nt.nodes.new("ShaderNodeTexNoise")
    n_macro.inputs["Scale"].default_value = 0.35
    n_macro.inputs["Detail"].default_value = 8.0
    n_macro.inputs["Roughness"].default_value = 0.65
    nt.links.new(tc.outputs["Object"], n_macro.inputs["Vector"])

    n_fine = nt.nodes.new("ShaderNodeTexNoise")
    n_fine.inputs["Scale"].default_value = 36.0
    n_fine.inputs["Detail"].default_value = 10.0
    nt.links.new(tc.outputs["Object"], n_fine.inputs["Vector"])

    cr_col = nt.nodes.new("ShaderNodeValToRGB")
    cr_col.color_ramp.elements[0].position = 0.25
    cr_col.color_ramp.elements[0].color = (0.028, 0.03, 0.035, 1.0)
    cr_col.color_ramp.elements[1].position = 0.78
    cr_col.color_ramp.elements[1].color = (0.075, 0.078, 0.085, 1.0)
    nt.links.new(n_macro.outputs["Fac"], cr_col.inputs["Fac"])
    nt.links.new(cr_col.outputs["Color"], bsdf.inputs["Base Color"])

    cr_r = nt.nodes.new("ShaderNodeValToRGB")
    cr_r.color_ramp.elements[0].position = 0.28
    cr_r.color_ramp.elements[0].color = (0.24, 0.24, 0.24, 1.0)
    cr_r.color_ramp.elements[1].position = 0.75
    cr_r.color_ramp.elements[1].color = (0.76, 0.76, 0.76, 1.0)
    nt.links.new(n_macro.outputs["Fac"], cr_r.inputs["Fac"])
    nt.links.new(cr_r.outputs["Color"], bsdf.inputs["Roughness"])

    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.35
    bmp.inputs["Distance"].default_value = 0.015
    nt.links.new(n_fine.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_grass_ground_mat():
    mat = bpy.data.materials.new("MatGrassReal")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 0.45
    n1.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])

    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 28.0
    n2.inputs["Detail"].default_value = 10.0
    nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])

    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.25
    cr.color_ramp.elements[0].color = (0.04, 0.11, 0.025, 1.0)
    cr.color_ramp.elements[1].position = 0.78
    cr.color_ramp.elements[1].color = (0.13, 0.23, 0.048, 1.0)
    nt.links.new(n1.outputs["Fac"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.86

    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.48
    bmp.inputs["Distance"].default_value = 0.04
    nt.links.new(n2.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_compound_eye_mat():
    """Deep ruby-crimson compound eye calibrated for AgX (stays saturated blood-red instead of washing to pink!)."""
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
        bsdf.inputs["Coat Roughness"].default_value = 0.02
    # Calibrated emission for AgX: rich deep crimson glow without pink desaturation!
    bsdf.inputs["Emission Color"].default_value = (0.85, 0.015, 0.004, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.82

    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.42
    bmp.inputs["Distance"].default_value = 0.008
    nt.links.new(vor.outputs["Distance"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_chitin_mat(name, base_col=(0.018, 0.017, 0.024), stripe_col=None):
    mat = make_pbr_mat(name, base_col, rough=0.22, metal=0.22, coat=0.9, bump_scale=32.0, bump_str=0.16)
    if stripe_col:
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (*stripe_col, 1.0)
        bsdf.inputs["Emission Color"].default_value = (*stripe_col, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 0.14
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


def make_shirt_logo_mat(repo_dir):
    """Loads crisp pre-rendered 'TIM TIDUR' cloth logo PNG into Principled BSDF."""
    mat = bpy.data.materials.new("MatShirtLogo")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.82
    logo_path = os.path.join(repo_dir, "tim_tidur_logo.png")
    if os.path.exists(logo_path):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(logo_path)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (0.98, 0.82, 0.14, 1.0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


# ------------------------------------------------------------------ Import realistic GLBs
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


# ------------------------------------------------------------------ Build Realistic World
def build_world(repo_dir):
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
        mp.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(150))
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(hdri_path)
        nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    else:
        sky = nt.nodes.new("ShaderNodeTexSky")
        sky.sky_type = "NISHITA"
        sky.sun_elevation = math.radians(12)
        sky.sun_rotation = math.radians(135)
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])

    # Warm Rich Golden-Hour Sun Light (low angle for long shadows & gorgeous warm rim!)
    sun_data = bpy.data.lights.new("SunGoldenHour", type="SUN")
    sun_data.energy = 5.6
    sun_data.color = (1.0, 0.72, 0.42)
    sun_data.angle = math.radians(2.0)
    sun_obj = bpy.data.objects.new("SunGoldenHour", sun_data)
    bpy.context.collection.objects.link(sun_obj)
    sun_obj.rotation_euler = (math.radians(77), math.radians(14), math.radians(146))

    # Cool sky bounce fill for cinematic warm-key / cool-shadow contrast!
    fill_data = bpy.data.lights.new("SkyFill", type="AREA")
    fill_data.energy = 210.0
    fill_data.color = (0.58, 0.76, 1.0)
    fill_data.size = 20.0
    fill_obj = bpy.data.objects.new("SkyFill", fill_data)
    bpy.context.collection.objects.link(fill_obj)
    fill_obj.location = (5.0, -13.0, 9.5)
    fill_obj.rotation_euler = (math.radians(52), 0.0, 0.0)

    # Ground: Asphalt Road + Curbs + Sidewalks + Lush Grass
    m_asphalt = make_asphalt_mat()
    m_concrete = make_pbr_mat("MatConcrete", (0.46, 0.45, 0.42), rough=0.82, bump_scale=22.0, bump_str=0.25)
    m_mark = make_pbr_mat("MatRoadMark", (0.86, 0.84, 0.78), rough=0.65, bump_scale=24.0, bump_str=0.1)
    m_grass = make_grass_ground_mat()

    prim_box("GrassTerrain", size=(150, 130, 0.2), loc=(10, 0, -0.1), mat=m_grass)
    prim_box("MainRoad", size=(130, 6.4, 0.08), loc=(10, 0, -0.02), mat=m_asphalt)
    for x in range(-28, 56, 5):
        prim_box(f"Mark_{x}", size=(2.2, 0.14, 0.01), loc=(x, 0.0, 0.022), mat=m_mark)
    for s, sy in [("N", 4.1), ("S", -4.1)]:
        prim_box(f"Sidewalk_{s}", size=(130, 1.8, 0.14), loc=(10, sy, 0.07), mat=m_concrete, bevel=0.025)

    # Realistic Displaced Mountain Range in distant horizon (no smooth egg hills!)
    m_mtn = make_pbr_mat("MatMountain", (0.12, 0.19, 0.16), rough=0.95, bump_scale=0.12, bump_str=0.7)
    tex_mtn = bpy.data.textures.new("MtnDisplaceTex", type="CLOUDS")
    tex_mtn.noise_scale = 0.45
    tex_mtn.noise_depth = 4
    for idx, (mx, my, sx, sy, sz) in enumerate([
        (-24, 62, 32, 20, 18), (12, 68, 42, 24, 24), (50, 58, 34, 22, 20), (76, 36, 26, 24, 16)
    ]):
        mt = prim_sphere(f"Mountain_{idx}", radius=1.0, loc=(mx, my, -3.0), scale=(sx, sy, sz), mat=m_mtn, seg=40, ring=20)
        dm = mt.modifiers.new("Displace", "DISPLACE")
        dm.texture = tex_mtn
        dm.strength = 0.42

    # Import REAL BlenderKit & Kampung Modern 3D Models
    mk = os.path.join(repo_dir, "public/models/kit/kampung")
    ma = os.path.join(repo_dir, "public/models/kit/blendkit/alam")
    mb = os.path.join(repo_dir, "public/models/blendkit")

    import_glb(f"{mk}/rumah_dimas.glb", loc=(-6.5, 9.6, 0.0), rot=(0, 0, 0), scale=(0.95, 0.95, 0.95), name_prefix="RumahDimas")
    import_glb(f"{mk}/rumah_a.glb", loc=(3.2, 10.2, 0.0), rot=(0, 0, 0), scale=(0.95, 0.95, 0.95), name_prefix="RumahA")
    import_glb(f"{mk}/pos_ronda.glb", loc=(11.2, 7.6, 0.0), rot=(0, 0, 0), scale=(0.9, 0.9, 0.9), name_prefix="PosRonda")
    import_glb(f"{mk}/rumah_b.glb", loc=(19.5, 10.0, 0.0), rot=(0, 0, 0), scale=(0.95, 0.95, 0.95), name_prefix="RumahB")
    import_glb(f"{mk}/rumah_rt.glb", loc=(29.0, 10.2, 0.0), rot=(0, 0, 0), scale=(0.95, 0.95, 0.95), name_prefix="RumahRT")

    import_glb(f"{mk}/rumah_b.glb", loc=(-5.0, -11.5, 0.0), rot=(0, 0, math.pi), scale=(0.92, 0.92, 0.92), name_prefix="RumahS1")
    import_glb(f"{mk}/rumah_a.glb", loc=(12.0, -11.5, 0.0), rot=(0, 0, math.pi), scale=(0.92, 0.92, 0.92), name_prefix="RumahS2")
    import_glb(f"{mk}/rumah_dimas.glb", loc=(25.0, -11.5, 0.0), rot=(0, 0, math.pi), scale=(0.9, 0.9, 0.9), name_prefix="RumahS3")

    # Realistic parked BlenderKit Mustang car visible along the street + utility poles
    import_glb(f"{mb}/bk_mustang_cabrio.glb", loc=(15.5, 2.35, 0.02), rot=(0, 0, math.pi / 2), scale=(0.92, 0.92, 0.92), name_prefix="CarParked")
    for px in [-13.5, 8.2, 24.0]:
        import_glb(f"{mk}/tiang_listrik.glb", loc=(px, 5.2, 0.0), rot=(0, 0, 0), scale=(1, 1, 1), name_prefix=f"Tiang_{px}")

    # Lush BlenderKit tropical & coconut trees (roots firmly planted!)
    trees = [
        (f"{ma}/kelapa-bengkok.glb", (-1.5, 7.6, 0.0), 0.4, 0.92),
        (f"{ma}/pohon-tropis.glb", (7.8, 7.8, -0.15), 1.1, 1.35),
        (f"{ma}/kelapa-bengkok.glb", (15.5, 8.2, 0.0), 2.3, 0.95),
        (f"{ma}/pohon-tropis.glb", (24.5, 8.2, -0.15), 0.7, 1.45),
        (f"{ma}/kelapa-bengkok.glb", (-14.5, 8.5, 0.0), 1.6, 1.0),
        (f"{ma}/pohon-tropis.glb", (33.5, 6.8, -0.15), 2.0, 1.4),
        (f"{ma}/kelapa-bengkok.glb", (4.0, -9.2, 0.0), 3.1, 0.9),
        (f"{ma}/pohon-tropis.glb", (19.0, -9.0, -0.15), 0.5, 1.3),
    ]
    for idx, (fp, loc, rz, sc) in enumerate(trees):
        import_glb(fp, loc=loc, rot=(0, 0, rz), scale=(sc, sc, sc), name_prefix=f"Tree_{idx}")

    # 3D grass tufts along sidewalk edge for grounded realism!
    grass_glb = f"{ma}/rumput-rumpun.glb"
    if os.path.exists(grass_glb):
        for gx in [-4.5, -1.8, 0.5, 5.2, 9.5, 13.8, 18.2, 22.5]:
            import_glb(grass_glb, loc=(gx, 5.35, 0.0), rot=(0, 0, gx * 0.7), scale=(1.1, 1.1, 1.1), name_prefix=f"Tuft_{gx}")

    # Blue street trash bin near RumahDimas
    m_bin = make_pbr_mat("MatBinBlue", (0.1, 0.35, 0.75), rough=0.36, coat=0.3)
    prim_box("TrashBin", size=(0.52, 0.48, 0.88), loc=(-2.6, 4.75, 0.58), mat=m_bin, bevel=0.04)
    prim_box("TrashLid", size=(0.58, 0.54, 0.1), loc=(-2.6, 4.75, 1.05), mat=m_bin, bevel=0.03)


# ------------------------------------------------------------------ Build Full 3D Character (Seamless Organic Joints!)
def build_character_3d(repo_dir):
    m_skin = make_pbr_mat("MatSkinReal", (0.80, 0.52, 0.37), rough=0.44, sss=0.22, bump_scale=85.0, bump_str=0.025)
    m_hair = make_pbr_mat("MatHairReal", (0.025, 0.02, 0.018), rough=0.4, sheen=0.45, bump_scale=45.0, bump_str=0.12)
    m_shirt = make_pbr_mat("MatShirtTeal", (0.09, 0.36, 0.50), rough=0.82, sheen=0.6, bump_scale=65.0, bump_str=0.12)
    m_shirt_logo = make_shirt_logo_mat(repo_dir)
    m_pants = make_pbr_mat("MatPantsDark", (0.08, 0.10, 0.15), rough=0.85, sheen=0.3, bump_scale=55.0, bump_str=0.14)
    m_belt = make_pbr_mat("MatBeltLeather", (0.14, 0.07, 0.03), rough=0.38, coat=0.25)
    m_buckle = make_pbr_mat("MatBeltBuckle", (0.82, 0.74, 0.42), rough=0.22, metal=0.92)
    m_shoe = make_pbr_mat("MatShoeBlue", (0.11, 0.24, 0.56), rough=0.45, coat=0.22)
    m_sole = make_pbr_mat("MatShoeSole", (0.92, 0.91, 0.88), rough=0.65)
    m_sclera = make_pbr_mat("MatEyeWhite", (0.96, 0.96, 0.95), rough=0.06, coat=1.0)
    m_iris = make_pbr_mat("MatEyeIris", (0.12, 0.06, 0.025), rough=0.04, coat=1.0)
    m_pupil = make_pbr_mat("MatEyePupil", (0.008, 0.008, 0.008), rough=0.02, coat=1.0)
    m_mouth_in = make_pbr_mat("MatMouthDark", (0.14, 0.022, 0.028), rough=0.4)
    m_teeth = make_pbr_mat("MatTeeth", (0.96, 0.95, 0.92), rough=0.18, coat=0.6)
    m_racket_red = make_pbr_mat("MatRacketRed", (0.85, 0.11, 0.07), rough=0.22, coat=0.75)
    m_racket_yel = make_pbr_mat("MatRacketYel", (0.98, 0.82, 0.12), rough=0.26)
    m_racket_dark = make_pbr_mat("MatRacketDark", (0.07, 0.08, 0.10), rough=0.38)
    m_wire = make_pbr_mat("MatRacketWire", (0.8, 0.84, 0.88), rough=0.2, metal=0.94)
    m_spark = make_pbr_mat("MatElectricSpark", (0.35, 0.82, 1.0), rough=0.1, emission=(0.25, 0.78, 1.0), emit_str=14.0)

    root = make_empty("HeroRoot", loc=(0, 0, 0))
    pelvis = make_empty("HeroPelvis", loc=(0, 0, 0.86), parent=root)

    # Streamlined pelvis + leather belt & gold buckle
    prim_sphere("HeroHips", radius=0.155, loc=(0, 0, -0.01), scale=(1.12, 0.84, 0.85), mat=m_pants, parent=pelvis)
    prim_cyl("HeroBelt", r1=0.168, r2=0.168, depth=0.048, loc=(0, 0, 0.055), scale=(1.08, 0.82, 1.0), mat=m_belt, parent=pelvis)
    prim_box("HeroBuckle", size=(0.06, 0.022, 0.054), loc=(0, 0.138, 0.055), mat=m_buckle, parent=pelvis, bevel=0.006)

    # Torso & Textured "TIM TIDUR" T-Shirt
    torso = make_empty("HeroTorso", loc=(0, 0, 0.07), parent=pelvis)
    chest = prim_capsule("HeroChest", radius=0.178, length=0.27, loc=(0, 0, 0.22), scale=(1.12, 0.8, 1.0), mat=m_shirt, parent=torso)
    add_subsurf(chest, 1)
    prim_cyl("HeroCollar", r1=0.105, r2=0.095, depth=0.055, loc=(0, 0, 0.45), mat=m_shirt, parent=torso)

    # Crisp UV-mapped "TIM TIDUR" decal plane curved slightly on front of chest!
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 0.146, 0.27), rotation=(math.pi / 2, 0, 0))
    logo_pl = bpy.context.active_object
    logo_pl.name = "HeroChestLogo"
    logo_pl.scale = (0.20, 0.105, 1.0)
    logo_pl.data.materials.append(m_shirt_logo)
    logo_pl.parent = torso

    # Neck & Organic 3D Head
    neck = make_empty("HeroNeck", loc=(0, 0, 0.46), parent=torso)
    prim_cyl("HeroNeckMesh", r1=0.066, r2=0.06, depth=0.12, loc=(0, 0, 0.05), mat=m_skin, parent=neck)

    head = make_empty("HeroHead", loc=(0, 0, 0.12), parent=neck)
    cranium = prim_sphere("HeroCranium", radius=0.165, loc=(0, 0.0, 0.155), scale=(0.95, 1.02, 1.08), mat=m_skin, parent=head, seg=32, ring=20)
    add_subsurf(cranium, 1)
    prim_sphere("HeroJawBase", radius=0.122, loc=(0, 0.028, 0.078), scale=(0.94, 0.88, 0.82), mat=m_skin, parent=head, seg=24, ring=16)
    prim_sphere("HeroNose", radius=0.026, loc=(0, 0.164, 0.138), scale=(0.82, 1.18, 0.8), mat=m_skin, parent=head)
    for s in [-1, 1]:
        prim_sphere(f"HeroEar_{s}", radius=0.036, loc=(s * 0.154, -0.005, 0.145), scale=(0.45, 0.85, 1.15), mat=m_skin, parent=head)

    # 3D Realistic Glossy Eyes (bigger, clearer, well below raised hair bangs!)
    brows = {}
    for s, side in [(-1, "L"), (1, "R")]:
        ex = s * 0.058
        ey = 0.132
        ez = 0.172
        prim_sphere(f"EyeWhite_{side}", radius=0.039, loc=(ex, ey, ez), scale=(0.96, 0.78, 1.08), mat=m_sclera, parent=head)
        prim_sphere(f"EyeIris_{side}", radius=0.025, loc=(ex, ey + 0.022, ez), scale=(0.96, 0.5, 1.02), mat=m_iris, parent=head)
        prim_sphere(f"EyePupil_{side}", radius=0.015, loc=(ex, ey + 0.03, ez), scale=(0.96, 0.35, 1.0), mat=m_pupil, parent=head)
        br = make_empty(f"Brow_{side}", loc=(ex, ey + 0.026, ez + 0.052), parent=head)
        prim_capsule(f"BrowMesh_{side}", radius=0.011, length=0.05, loc=(0, 0, 0), rot=(0, math.pi / 2, 0), mat=m_hair, parent=br)
        brows[side] = br

    mouth = make_empty("HeroMouth", loc=(0, 0.148, 0.072), parent=head)
    prim_sphere("MouthCavity", radius=0.042, loc=(0, -0.004, 0), scale=(1.15, 0.48, 0.85), mat=m_mouth_in, parent=mouth)
    prim_box("UpperTeeth", size=(0.068, 0.016, 0.018), loc=(0, 0.01, 0.018), mat=m_teeth, parent=mouth, bevel=0.004)

    # Raised Sculpted 3D Hair (leaves forehead, brows, and eyes 100% clear & expressive!)
    prim_sphere("HeroHairCap", radius=0.176, loc=(0, -0.025, 0.215), scale=(1.01, 1.03, 0.88), mat=m_hair, parent=head, seg=28, ring=18)
    tufts = [
        (-0.088, 0.115, 0.285, (0.32, 0.25, 0.3), (0.052, 0.046, 0.078)),
        (-0.025, 0.135, 0.298, (0.35, 0.1, 0.15), (0.062, 0.048, 0.082)),
        (0.048, 0.130, 0.292, (0.4, -0.2, -0.2), (0.064, 0.048, 0.082)),
        (0.105, 0.100, 0.272, (0.32, -0.35, -0.35), (0.052, 0.045, 0.075)),
        (0.0, 0.03, 0.342, (-0.2, 0.15, 0.0), (0.125, 0.115, 0.058)),
        (-0.145, -0.02, 0.215, (0.0, 0.2, 0.0), (0.044, 0.095, 0.095)),
        (0.145, -0.02, 0.215, (0.0, -0.2, 0.0), (0.044, 0.095, 0.095)),
    ]
    for i, (tx, ty, tz, trot, tsc) in enumerate(tufts):
        prim_sphere(f"HairTuft_{i}", radius=1.0, loc=(tx, ty, tz), rot=trot, scale=tsc, mat=m_hair, parent=head, seg=14, ring=10)

    # Seamless Articulated Arms (with rounded shoulder & elbow balls so zero gaps!)
    joints = {"root": root, "pelvis": pelvis, "torso": torso, "neck": neck, "head": head, "mouth": mouth, "brows": brows}
    for s, side in [(-1, "L"), (1, "R")]:
        sh = make_empty(f"Shoulder_{side}", loc=(s * 0.215, 0, 0.375), parent=torso)
        prim_sphere(f"ShoulderCap_{side}", radius=0.078, loc=(0, 0, -0.01), mat=m_shirt, parent=sh)
        prim_cyl(f"Sleeve_{side}", r1=0.066, r2=0.076, depth=0.16, loc=(0, 0, -0.075), mat=m_shirt, parent=sh)
        prim_capsule(f"UpperArm_{side}", radius=0.048, length=0.20, loc=(0, 0, -0.16), mat=m_skin, parent=sh)
        el = make_empty(f"Elbow_{side}", loc=(0, 0, -0.265), parent=sh)
        prim_sphere(f"ElbowJoint_{side}", radius=0.047, loc=(0, 0, 0), mat=m_skin, parent=el)
        prim_capsule(f"ForeArm_{side}", radius=0.042, length=0.19, loc=(0, 0, -0.115), mat=m_skin, parent=el)
        hand = make_empty(f"Hand_{side}", loc=(0, 0, -0.235), parent=el)
        prim_sphere(f"Palm_{side}", radius=0.048, loc=(0, 0.008, -0.03), scale=(0.86, 1.05, 1.15), mat=m_skin, parent=hand)
        prim_capsule(f"Thumb_{side}", radius=0.015, length=0.035, loc=(-s * 0.038, 0.025, -0.025), rot=(0.4, s * 0.5, 0), mat=m_skin, parent=hand)
        joints[f"sh_{side}"] = sh
        joints[f"el_{side}"] = el
        joints[f"hand_{side}"] = hand

    # 3D Realistic Electric Mosquito Racket in RIGHT HAND
    rk = make_empty("Racket3D", loc=(0.0, 0.04, -0.04), rot=(math.radians(78), 0.0, 0.0), parent=joints["hand_R"])
    prim_cyl("RkHandle", r1=0.022, r2=0.026, depth=0.24, loc=(0, 0, 0.08), mat=m_racket_red, parent=rk)
    prim_box("RkBtn", size=(0.024, 0.018, 0.048), loc=(0, 0.022, 0.11), mat=m_racket_yel, parent=rk, bevel=0.004)
    prim_cyl("RkNeck", r1=0.016, r2=0.02, depth=0.08, loc=(0, 0, 0.23), mat=m_racket_dark, parent=rk)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.145, minor_radius=0.014, major_segments=28, minor_segments=12, location=(0, 0, 0.42))
    ring_obj = bpy.context.active_object
    ring_obj.name = "RkFrame"
    ring_obj.rotation_euler = (math.pi / 2, 0, 0)
    ring_obj.scale = (0.82, 1.05, 1.0)
    ring_obj.data.materials.append(m_racket_red)
    set_smooth(ring_obj)
    ring_obj.parent = rk
    for wx in [-0.08, -0.04, 0.0, 0.04, 0.08]:
        h_wire = 2.0 * math.sqrt(max(0.001, 1.0 - (wx / 0.118) ** 2)) * 0.145
        prim_cyl(f"RkWireV_{wx}", r1=0.0022, r2=0.0022, depth=h_wire, loc=(wx, 0, 0.42), mat=m_wire, parent=rk, seg=6)
    for wz in [0.33, 0.375, 0.42, 0.465, 0.51]:
        w_wire = 2.0 * math.sqrt(max(0.001, 1.0 - ((wz - 0.42) / 0.148) ** 2)) * 0.115
        prim_cyl(f"RkWireH_{wz}", r1=0.0022, r2=0.0022, depth=w_wire, loc=(0, 0, wz), rot=(0, math.pi / 2, 0), mat=m_wire, parent=rk, seg=6)
    spark = prim_sphere("RkZapSpark", radius=0.055, loc=(0.02, 0.01, 0.43), scale=(1.2, 0.4, 1.2), mat=m_spark, parent=rk)
    joints["spark"] = spark

    # Seamless Articulated Legs (Hip ball + overlapping Thigh + Knee ball + Shin + Ankle + Sneakers!)
    for s, side in [(-1, "L"), (1, "R")]:
        hip = make_empty(f"Hip_{side}", loc=(s * 0.098, 0, -0.03), parent=pelvis)
        prim_sphere(f"HipJoint_{side}", radius=0.078, loc=(0, 0, 0), mat=m_pants, parent=hip)
        prim_cyl_z0(f"Thigh_{side}", r1=0.078, r2=0.064, depth=0.40, loc=(0, 0, 0), mat=m_pants, parent=hip)
        knee = make_empty(f"Knee_{side}", loc=(0, 0, -0.395), parent=hip)
        prim_sphere(f"KneeJoint_{side}", radius=0.064, loc=(0, 0, 0), mat=m_pants, parent=knee)
        prim_cyl_z0(f"Shin_{side}", r1=0.064, r2=0.052, depth=0.39, loc=(0, 0, 0), mat=m_pants, parent=knee)
        foot = make_empty(f"Foot_{side}", loc=(0, 0, -0.385), parent=knee)
        prim_sphere(f"Ankle_{side}", radius=0.048, loc=(0, 0, 0.01), mat=m_shoe, parent=foot)
        prim_box(f"ShoeUpper_{side}", size=(0.112, 0.255, 0.082), loc=(0, 0.048, -0.01), mat=m_shoe, parent=foot, bevel=0.03)
        prim_box(f"ShoeSole_{side}", size=(0.118, 0.265, 0.028), loc=(0, 0.048, -0.052), mat=m_sole, parent=foot, bevel=0.01)
        joints[f"hip_{side}"] = hip
        joints[f"knee_{side}"] = knee
        joints[f"foot_{side}"] = foot

    return joints


# ------------------------------------------------------------------ Build Photorealistic Giant 3D Monster (ZERO GAPS!)
def build_giant_monster_3d():
    """
    4.6m-long Giant Mosquito/Hornet Monster with 100% HIERARCHICAL connected joints
    (coxa -> femur -> knee ball -> tibia -> ankle -> claw; antenna base -> seg1 -> joint -> seg2)
    and deep ruby glowing Voronoi compound eyes calibrated for AgX!
    """
    m_chitin = make_chitin_mat("MatMonsterChitin", (0.018, 0.017, 0.025))
    m_stripe_org = make_chitin_mat("MatMonsterOrange", (0.95, 0.32, 0.02), stripe_col=(0.95, 0.32, 0.02))
    m_stripe_red = make_chitin_mat("MatMonsterRedStripe", (0.85, 0.06, 0.02), stripe_col=(0.85, 0.06, 0.02))
    m_eye = make_compound_eye_mat()
    m_metal = make_pbr_mat("MatMonsterMetal", (0.06, 0.06, 0.08), rough=0.16, metal=0.9)
    m_fang = make_pbr_mat("MatMonsterFang", (0.88, 0.84, 0.72), rough=0.28, coat=0.4)
    m_wing = make_wing_mat()

    root = make_empty("MonsterRoot", loc=(0, 0, 5.0))
    body = make_empty("MonsterBody", loc=(0, 0, 0), parent=root)

    # Segmented curved abdomen
    segs = [
        (-0.55, 0.0, -0.08, (0.48, 0.42, 0.40), m_chitin),
        (-0.98, 0.0, -0.22, (0.46, 0.41, 0.39), m_stripe_org),
        (-1.42, 0.0, -0.38, (0.44, 0.38, 0.36), m_chitin),
        (-1.82, 0.0, -0.54, (0.38, 0.33, 0.31), m_stripe_red),
        (-2.16, 0.0, -0.68, (0.30, 0.25, 0.24), m_chitin),
    ]
    for i, (sx, sy, sz, sc, mt) in enumerate(segs):
        prim_sphere(f"MonAbd_{i}", radius=1.0, loc=(sx, sy, sz), rot=(0, 0.32, 0), scale=sc, mat=mt, parent=body, seg=24, ring=16)
    prim_cyl("MonStinger", r1=0.14, r2=0.01, depth=0.68, loc=(-2.55, 0, -0.84), rot=(0, -math.pi / 2 + 0.38, 0), mat=m_metal, parent=body)

    # Thorax + Dorsal Ridge Spikes
    prim_sphere("MonThorax", radius=0.62, loc=(0.15, 0, 0.14), scale=(1.18, 0.92, 0.96), mat=m_chitin, parent=body, seg=28, ring=18)
    for k, dx in enumerate([-0.15, 0.18, 0.46]):
        prim_cyl(f"MonSpike_{k}", r1=0.13 - k * 0.02, r2=0.01, depth=0.38, loc=(dx, 0, 0.72), rot=(0, 0.25, 0), mat=m_stripe_red, parent=body)

    # Head + Deep Ruby Compound Eyes + Connected Hierarchical Antennae + Proboscis
    head = make_empty("MonHead", loc=(0.95, 0, 0.14), parent=body)
    prim_sphere("MonCranium", radius=0.44, loc=(0, 0, 0), scale=(1.05, 0.96, 0.95), mat=m_chitin, parent=head, seg=24, ring=16)

    for s in [-1, 1]:
        prim_sphere(f"MonEye_{s}", radius=0.25, loc=(0.24, s * 0.27, 0.1), scale=(0.92, 0.85, 1.05), mat=m_eye, parent=head, seg=28, ring=18)
        prim_box(f"MonBrow_{s}", size=(0.38, 0.17, 0.095), loc=(0.26, s * 0.26, 0.34), rot=(s * -0.25, 0.35, 0), mat=m_chitin, parent=head, bevel=0.02)
        # Connected 2-segment Antenna (ZERO floating!)
        ant_base = make_empty(f"MonAntBase_{s}", loc=(0.18, s * 0.12, 0.36), rot=(s * -0.35, 0.42, 0), parent=head)
        prim_sphere(f"MonAntSock_{s}", radius=0.042, loc=(0, 0, 0), mat=m_chitin, parent=ant_base)
        prim_cyl_zup(f"MonAntSeg1_{s}", r1=0.032, r2=0.022, depth=0.44, loc=(0, 0, 0), mat=m_chitin, parent=ant_base)
        ant_mid = make_empty(f"MonAntMid_{s}", loc=(0, 0, 0.44), rot=(s * -0.15, 0.65, 0), parent=ant_base)
        prim_sphere(f"MonAntJoint_{s}", radius=0.026, loc=(0, 0, 0), mat=m_chitin, parent=ant_mid)
        prim_cyl_zup(f"MonAntSeg2_{s}", r1=0.022, r2=0.008, depth=0.40, loc=(0, 0, 0), mat=m_chitin, parent=ant_mid)
        # Ivory fangs
        prim_cyl(f"MonFang_{s}", r1=0.062, r2=0.008, depth=0.38, loc=(0.45, s * 0.19, -0.22), rot=(s * -0.22, math.pi / 2 + 0.52, 0), mat=m_fang, parent=head)

    prim_cyl("MonProboscis", r1=0.11, r2=0.012, depth=1.25, loc=(0.92, 0, -0.24), rot=(0, math.pi / 2 + 0.34, 0), mat=m_metal, parent=head)

    # 6 CONNECTED Hierarchical Jointed Legs (coxa -> femur -> knee ball -> tibia -> ankle ball -> claw!)
    legs = []
    for idx, lx in enumerate([-0.26, 0.14, 0.52]):
        for s in [-1, 1]:
            # Coxa socket attached solidly to thorax
            coxa = make_empty(f"MonLegCoxa_{idx}_{s}", loc=(lx, s * 0.42, -0.14),
                              rot=(s * -0.58, 0.16 * (idx - 1), 0), parent=body)
            prim_sphere(f"CoxaBall_{idx}_{s}", radius=0.088, loc=(0, 0, 0), mat=m_chitin, parent=coxa)
            prim_cyl_z0(f"LegFemur_{idx}_{s}", r1=0.072, r2=0.052, depth=0.88, loc=(0, 0, 0), mat=m_chitin, parent=coxa)

            # Knee joint attached EXACTLY at tip of femur (0, 0, -0.88)!
            knee = make_empty(f"MonLegKnee_{idx}_{s}", loc=(0, 0, -0.88),
                              rot=(s * 0.72, -0.22 + idx * 0.12, 0), parent=coxa)
            prim_sphere(f"KneeBall_{idx}_{s}", radius=0.058, loc=(0, 0, 0), mat=m_chitin, parent=knee)
            prim_cyl_z0(f"LegTibia_{idx}_{s}", r1=0.050, r2=0.026, depth=0.96, loc=(0, 0, 0), mat=m_chitin, parent=knee)

            # Claw joint attached EXACTLY at tip of tibia (0, 0, -0.96)!
            ankle = make_empty(f"MonLegAnkle_{idx}_{s}", loc=(0, 0, -0.96),
                               rot=(s * 0.38, 0.35, 0), parent=knee)
            prim_sphere(f"AnkleBall_{idx}_{s}", radius=0.03, loc=(0, 0, 0), mat=m_metal, parent=ankle)
            prim_cyl_z0(f"LegClaw_{idx}_{s}", r1=0.026, r2=0.006, depth=0.34, loc=(0, 0, 0), mat=m_metal, parent=ankle)
            legs.append((coxa, knee, idx, s))

    # Huge Iridescent Translucent Veined Wings
    wings = {}
    for s, side in [(-1, "R"), (1, "L")]:
        wp = make_empty(f"MonWingPivot_{side}", loc=(0.1, s * 0.36, 0.56), parent=body)
        prim_sphere(f"WingMemMain_{side}", radius=1.0, loc=(-0.38, s * 1.42, 0.0), rot=(0, 0, s * -0.22),
                    scale=(0.82, 1.58, 0.022), mat=m_wing, parent=wp, seg=24, ring=12)
        prim_sphere(f"WingMemSub_{side}", radius=1.0, loc=(-0.98, s * 0.88, -0.03), rot=(0, 0, s * -0.42),
                    scale=(0.52, 0.94, 0.018), mat=m_wing, parent=wp, seg=18, ring=10)
        prim_cyl(f"WingSpar0_{side}", r1=0.04, r2=0.014, depth=2.7, loc=(0.08, s * 1.28, 0.02),
                 rot=(math.pi / 2, 0, s * -0.22), mat=m_chitin, parent=wp, seg=8)
        prim_cyl(f"WingSpar1_{side}", r1=0.026, r2=0.008, depth=2.35, loc=(-0.22, s * 1.18, 0.02),
                 rot=(math.pi / 2, 0, s * -0.35), mat=m_chitin, parent=wp, seg=8)
        prim_cyl(f"WingSpar2_{side}", r1=0.022, r2=0.007, depth=1.85, loc=(-0.55, s * 0.94, 0.01),
                 rot=(math.pi / 2, 0, s * -0.52), mat=m_chitin, parent=wp, seg=8)
        wings[side] = wp

    el = bpy.data.lights.new("MonsterEyeGlow", type="POINT")
    el.energy = 110.0
    el.color = (1.0, 0.1, 0.04)
    el.shadow_soft_size = 0.6
    el_obj = bpy.data.objects.new("MonsterEyeGlow", el)
    bpy.context.collection.objects.link(el_obj)
    el_obj.location = (1.35, 0.0, 0.1)
    el_obj.parent = body

    return {"root": root, "body": body, "head": head, "wings": wings, "legs": legs}


# ------------------------------------------------------------------ Animate 360 Frames (12s @ 30fps)
def animate_scene(hero, mon):
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 360
    scene.render.fps = 30

    def kf_loc(obj, f, loc):
        obj.location = loc
        obj.keyframe_insert("location", frame=f)

    def kf_rot(obj, f, rot):
        obj.rotation_euler = rot
        obj.keyframe_insert("rotation_euler", frame=f)

    def kf_scale(obj, f, sc):
        obj.scale = sc
        obj.keyframe_insert("scale", frame=f)

    cam_data = bpy.data.cameras.new("MainCam")
    cam_data.lens = 35.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 400.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 2.8
    cam_obj = bpy.data.objects.new("MainCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    cam_target = make_empty("CamTarget", loc=(0, 1.8, 1.3))
    cns = cam_obj.constraints.new("TRACK_TO")
    cns.target = cam_target
    cns.track_axis = "TRACK_NEGATIVE_Z"
    cns.up_axis = "UP_Y"
    cam_data.dof.focus_object = cam_target

    for f in range(1, 361):
        t = (f - 1) / 30.0

        # -------- HERO MOTION & POSE --------
        if f <= 105:
            hx, hy, hz = -1.2, 2.2, 0.0
            hrot_z = math.pi - 0.15
            bob = math.sin(t * 2.5) * 0.015
            shock = max(0.0, min(1.0, (f - 58) / 18.0))
            head_pitch = 0.04 + shock * 0.52
            head_yaw = math.sin(t * 1.4) * 0.1 * (1 - shock) + shock * (-0.2)
            mouth_open = 0.2 + shock * 1.25
            brow_dz = shock * 0.02
            sh_r_x = 0.58 + math.sin(t * 4.5) * 0.16 * (1 - shock) + shock * 0.72
            sh_r_y = -0.22 - shock * 0.18
            sh_l_x = 0.12 + shock * 0.85
            sh_l_y = 0.22 + shock * 0.15
            el_r_x = 0.85 + shock * 0.3
            el_l_x = 0.25 + shock * 0.65
            hip_l_x = hip_r_x = knee_l_x = knee_r_x = 0.0
            torso_pitch = -0.05 * shock
            spark_sc = 0.001

        elif f <= 210:
            u = (f - 106) / 104.0
            hx = -1.2 - math.sin(min(1.0, u * 1.8) * math.pi) * 0.45 + max(0.0, (u - 0.72) / 0.28) * 1.1
            hy = 1.9 - u * 0.55
            hz = abs(math.sin(min(1.0, u * 2.2) * math.pi)) * 0.16 if u < 0.45 else 0.0
            hrot_z = math.pi - 0.32 - u * 1.2
            bob = math.sin(t * 8.0) * 0.02
            head_pitch = 0.55 * (1 - u * 0.35)
            head_yaw = -0.25
            mouth_open = 1.45
            brow_dz = 0.022
            sh_r_x = 1.25 + math.sin(t * 14.0) * 0.22
            sh_r_y = -0.45
            sh_l_x = 1.15 + math.cos(t * 14.0) * 0.22
            sh_l_y = 0.38
            el_r_x = 0.72
            el_l_x = 0.78
            hip_l_x = 0.25 * math.sin(t * 10.0)
            hip_r_x = -hip_l_x
            knee_l_x = -0.35 * max(0, -math.sin(t * 10.0))
            knee_r_x = -0.35 * max(0, math.sin(t * 10.0))
            torso_pitch = -0.12 + u * 0.24
            spark_sc = 1.1 if (f % 7 < 3) else 0.001

        else:
            # Shot 3: FULL SPRINT RIGHT (+X) with face clearly visible glancing back in terror!
            u = (f - 211) / 149.0
            hx = 0.2 + u * 16.0
            hy = 0.35 + math.sin(u * math.pi * 2.0) * 0.3
            cycle = (f - 211) * 0.44
            hz = abs(math.sin(cycle)) * 0.11
            bob = math.sin(cycle * 2.0) * 0.022
            hrot_z = -math.pi / 2.0 - 0.22  # slightly angled toward camera so chest & face read clearly!
            torso_pitch = 0.22
            head_pitch = 0.14
            # Glances back & toward camera so wide-eyed terror is unmistakable!
            head_yaw = 1.05 + math.sin(t * 4.5) * 0.14
            mouth_open = 1.4
            brow_dz = 0.022
            hip_l_x = math.sin(cycle) * 0.78
            hip_r_x = -hip_l_x
            # Natural backward knee flexion only!
            knee_l_x = -max(0.0, -math.cos(cycle)) * 1.05 - 0.12
            knee_r_x = -max(0.0, math.cos(cycle)) * 1.05 - 0.12
            sh_l_x = -math.sin(cycle) * 0.85
            sh_l_y = 0.28
            el_l_x = 1.05
            # Right arm holds electric racket out to side/front WITHOUT blocking face!
            sh_r_x = 1.12 + math.sin(cycle) * 0.3
            sh_r_y = -0.58
            el_r_x = 0.55
            spark_sc = 1.35 if (f % 5 < 2) else 0.001

        kf_loc(hero["root"], f, (hx, hy, hz))
        kf_rot(hero["root"], f, (0.0, 0.0, hrot_z))
        kf_loc(hero["pelvis"], f, (0.0, 0.0, 0.86 + bob))
        kf_rot(hero["torso"], f, (torso_pitch, 0.0, 0.0))
        kf_rot(hero["head"], f, (head_pitch, 0.0, head_yaw))
        kf_scale(hero["mouth"], f, (1.0, 1.0, mouth_open))
        for side in ["L", "R"]:
            s_sign = -1 if side == "L" else 1
            kf_loc(hero["brows"][side], f, (s_sign * 0.058, 0.158, 0.224 + brow_dz))
        kf_rot(hero["sh_R"], f, (sh_r_x, sh_r_y, 0.0))
        kf_rot(hero["el_R"], f, (el_r_x, 0.0, 0.0))
        kf_rot(hero["sh_L"], f, (sh_l_x, sh_l_y, 0.0))
        kf_rot(hero["el_L"], f, (el_l_x, 0.0, 0.0))
        kf_rot(hero["hip_L"], f, (hip_l_x, 0.0, 0.0))
        kf_rot(hero["knee_L"], f, (knee_l_x, 0.0, 0.0))
        kf_rot(hero["hip_R"], f, (hip_r_x, 0.0, 0.0))
        kf_rot(hero["knee_R"], f, (knee_r_x, 0.0, 0.0))
        kf_scale(hero["spark"], f, (spark_sc, spark_sc, spark_sc))

        # -------- GIANT MONSTER MOTION --------
        if f <= 105:
            u = (f - 1) / 104.0
            mx = -12.0 + u * 11.5
            my = 4.2
            mz = 9.5 - u * 4.2
            mrot = (0.0, 0.22, -0.18)
        elif f <= 210:
            u = (f - 106) / 104.0
            mx = 1.6 - u * 2.2
            my = 4.4 - u * 1.35
            mz = 5.3 - math.sin(min(1.0, u * 1.35) * math.pi * 0.5) * 2.1 + math.sin(t * 4.2) * 0.16
            mrot = (math.sin(t * 3.0) * 0.08, 0.24, math.pi + 0.35 - u * 0.45)
        else:
            u = (f - 211) / 149.0
            mx = hx - 3.3 + u * 0.55
            my = hy + 0.75 + math.sin(t * 3.2) * 0.25
            mz = 2.75 + math.sin(t * 5.0) * 0.22 - u * 0.2
            mrot = (math.sin(t * 4.5) * 0.09, 0.16 + u * 0.08, -0.06)

        kf_loc(mon["root"], f, (mx, my, mz))
        kf_rot(mon["root"], f, mrot)

        flap = math.sin(f * 1.85) * 0.78
        kf_rot(mon["wings"]["L"], f, (flap, 0.0, 0.0))
        kf_rot(mon["wings"]["R"], f, (-flap, 0.0, 0.0))
        for coxa, knee, idx, s in mon["legs"]:
            w = math.sin(f * 0.35 + idx * 1.6 + s) * 0.14
            kf_rot(coxa, f, (s * (-0.58 + w), 0.16 * (idx - 1) + w * 0.4, 0.0))
            kf_rot(knee, f, (s * (0.72 - w * 1.1), -0.22 + idx * 0.12, 0.0))

        # -------- CINEMATIC 3-SHOT CAMERA (WIDE & UNCLIPPED!) --------
        if f <= 105:
            u = (f - 1) / 104.0
            c_loc = (-1.65 + u * 0.35, -2.6 + u * 0.5, 1.48 - u * 0.16)
            t_loc = (hx, hy, 1.32 + u * 0.2)
            lens = 40.0
        elif f <= 210:
            u = (f - 106) / 104.0
            c_loc = (-3.7 + u * 0.7, -5.4 - u * 0.7, 1.2 + u * 0.22)
            shk = math.sin(f * 2.7) * 0.04 * u
            t_loc = (mx * 0.62 + hx * 0.38, my * 0.55 + hy * 0.45, 2.25 + shk)
            lens = 28.0
        else:
            # Shot 3: Wide dynamic chase tracking (ENTIRE 4.6m monster + sprinting hero fit cleanly!)
            u = (f - 211) / 149.0
            shk_x = math.sin(f * 1.9) * 0.03
            shk_z = math.cos(f * 2.5) * 0.03
            c_loc = (hx + 1.8 - u * 0.6 + shk_x, -7.8 + u * 0.6, 1.65 + shk_z)
            t_loc = (hx - 1.55, hy + 0.45, 1.95)
            lens = 26.0 + u * 3.0

        kf_loc(cam_obj, f, c_loc)
        kf_loc(cam_target, f, t_loc)
        cam_data.lens = lens
        cam_data.keyframe_insert("lens", frame=f)


# ------------------------------------------------------------------ Render Config
def configure_cycles(samples=36, scale=100):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = scale
    scene.render.image_settings.file_format = "PNG"
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.40

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = 0.18

    scene.render.use_persistent_data = True
    scene.render.use_overwrite = False
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 3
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
                print(f"[CYCLES] Using GPU backend: {backend} ({[d.name for d in gpus]})")
                gpu_found = True
                break
        except Exception:
            continue
    if not gpu_found:
        scene.cycles.device = "CPU"
        print("[CYCLES] Using CPU + OpenImageDenoiser")


# ------------------------------------------------------------------ Main
def main():
    args = parse_args()
    os.makedirs(args.outdir, exist_ok=True)
    clear_scene()
    build_world(args.repo)
    hero = build_character_3d(args.repo)
    mon = build_giant_monster_3d()
    animate_scene(hero, mon)
    configure_cycles(samples=args.samples, scale=args.scale)

    if args.blend:
        bpy.ops.wm.save_as_mainfile(filepath=args.blend)
        print(f"[SAVED] {args.blend}")

    scene = bpy.context.scene
    if args.mode == "preview":
        for fs in args.frames.split(","):
            f = int(fs.strip())
            scene.frame_set(f)
            out_p = os.path.join(args.outdir, f"prev_{f:04d}.png")
            scene.render.filepath = out_p
            bpy.ops.render.render(write_still=True)
            print(f"[PREVIEW_OK] {out_p}")
    elif args.mode == "full":
        scene.frame_start = args.start
        scene.frame_end = args.end
        scene.render.image_settings.file_format = "JPEG"
        scene.render.image_settings.quality = 92
        scene.render.filepath = os.path.join(args.outdir, "frame_")
        bpy.ops.render.render(animation=True)
        print("FULL_RENDER_OK")


if __name__ == "__main__":
    main()

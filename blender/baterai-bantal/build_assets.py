"""Bangun 7 aset 3D PBR beranimasi keyframe 60 fps di Blender 4.0.2 -> `public/models/baterai_bantal/*.glb`.
Seluruh mekanisme memakai Empty pivot + kurva BEZIER (AUTO_CLAMPED) + anticipation/recoil/overshoot:
  1. smartphone_swell_rig.glb  (180f: hape mabar bergetar -> baterai internal mengembang 4.2x -> layar terangkat melengkung retak!)
  2. pillow_trap_rig.glb       (120f: bantal jatuh memantul -> berdenyut menahan panas -> terpental berputar saat ledakan!)
  3. battery_cutaway_rig.glb   (180f: f=0..118 cutaway anoda/katoda/separator 20um + 5 dendrit menusuk; f=120..180 shutdown pori menutup!)
  4. charger_spark_rig.glb     (120f: charger KW bergetar memercik di samping charger GaN aman ber-LED hijau)
  5. studio_snack_burner.glb   (120f: kompor memanas -> bungkus keripik menggelembung tegang -> meletup POP! segel terbuka)
  6. bms_gate_rig.glb          (120f: PCB CHIP BMS memantau suhu naik -> tuas pemutus arus menjepret KLIK! mengunci listrik)
  7. powerbank_puffy_rig.glb   (90f:  powerbank kembung setebal roti bantal berdenyut komedi untuk running gag & callback!)
"""
import json
import math
import os
import struct
import sys

import bpy
import bmesh
from mathutils import Euler

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "common"))
from helpers import MaterialLib, box3, cyl3, make_col, p3, s3, sph3

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEX_DIR = os.path.join(os.path.dirname(__file__), "tex_bb")
OUT_DIR = os.path.join(ROOT, "public", "models", "baterai_bantal")


def reset_scene(end_frame: int):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = 60
    sc.frame_start = 0
    sc.frame_end = end_frame
    sc.frame_set(0)
    return sc


def make_pivot(name: str, pos_three, col, parent=None):
    emp = bpy.data.objects.new(name, None)
    emp.empty_display_type = "PLAIN_AXES"
    emp.empty_display_size = 0.08
    col.objects.link(emp)
    if parent is not None:
        emp.parent = parent
    emp.location = p3(*pos_three)
    return emp


def attach_box(name, local_three, size_three, mat, col, parent=None, rot_three=(0, 0, 0), bevel=0.012):
    o = box3(name, local_three, size_three, mat, col, rot=rot_three, bevel=bevel)
    if parent is not None:
        o.parent = parent
        o.location = p3(*local_three)
    return o


def attach_cyl(name, local_three, r1, r2, h, mat, col, parent=None, segs=16, rot_three=(0, 0, 0)):
    o = cyl3(name, local_three, r1, r2, h, mat, col, segs=segs, rot=rot_three)
    if parent is not None:
        o.parent = parent
        o.location = p3(*local_three)
    return o


def attach_sph(name, local_three, r, mat, col, parent=None, scale_three=(1, 1, 1), sub=2):
    o = sph3(name, local_three, r, mat, col, scale=scale_three, sub=sub)
    if parent is not None:
        o.parent = parent
        o.location = p3(*local_three)
    return o


def attach_quad_up(name, local_three, w, h, mat, col, parent=None, v_range=(0.0, 1.0)):
    """Bidang UV menghadap +Y Three.js (+Z Blender) agar layar hape/PCB 100% terbaca."""
    v0, v1 = v_range
    verts = [
        (-w / 2, -h / 2, 0.0),
        (w / 2, -h / 2, 0.0),
        (w / 2, h / 2, 0.0),
        (-w / 2, h / 2, 0.0),
    ]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv = bm.loops.layers.uv.verify()
    uvs = [(0.0, v0), (1.0, v0), (1.0, v1), (0.0, v1)]
    for f in bm.faces:
        for i, l in enumerate(f.loops):
            l[uv].uv = uvs[i]
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    obj.location = p3(*local_three)
    obj.data.materials.append(mat)
    return obj


def attach_quad_front(name, local_three, w, h, mat, col, parent=None):
    """Bidang UV menghadap +Z Three.js (-Y Blender)."""
    verts = [
        (-w / 2, 0.0, -h / 2),
        (w / 2, 0.0, -h / 2),
        (w / 2, 0.0, h / 2),
        (-w / 2, 0.0, h / 2),
    ]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv = bm.loops.layers.uv.verify()
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for f in bm.faces:
        for i, l in enumerate(f.loops):
            l[uv].uv = uvs[i]
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    obj.location = p3(*local_three)
    obj.data.materials.append(mat)
    return obj


def key_rot(obj, frame: int, rx=0.0, ry=0.0, rz=0.0):
    obj.rotation_euler = Euler((rx, -rz, ry), "XYZ")
    obj.keyframe_insert(data_path="rotation_euler", frame=frame)


def key_loc(obj, frame: int, x=0.0, y=0.0, z=0.0):
    obj.location = p3(x, y, z)
    obj.keyframe_insert(data_path="location", frame=frame)


def key_scale(obj, frame: int, sx=1.0, sy=1.0, sz=1.0):
    obj.scale = s3(sx, sy, sz)
    obj.keyframe_insert(data_path="scale", frame=frame)


def apply_bezier_auto_clamped():
    for act in bpy.data.actions:
        for fc in act.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"


def export_glb(filename: str):
    apply_bezier_auto_clamped()
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=False,
        export_animations=True,
        export_animation_mode="SCENE",
        export_anim_scene_split_object=False,
        export_bake_animation=True,
        export_anim_slide_to_zero=True,
    )
    raw = open(path, "rb").read()
    clen = struct.unpack("<I", raw[12:16])[0]
    gltf = json.loads(raw[20: 20 + clen])
    anims = gltf.get("animations", [])
    chans = sum(len(a.get("channels", [])) for a in anims)
    print(f"Exported {filename}: {os.path.getsize(path) // 1024} KB | anims={len(anims)} | channels={chans}")
    assert len(anims) == 1, f"Expected 1 unified clip in {filename}, got {len(anims)}"
    return path


# ==============================================================================
# 1. SMARTPHONE SWELL RIG (180f)
# ==============================================================================
def build_smartphone_swell_rig():
    reset_scene(180)
    M = MaterialLib(TEX_DIR)
    col = make_col("SmartphoneSwell")

    m_alu = M.solid("sp_alu", "#1e293b", rough=0.22, metal=0.88)
    m_dark = M.solid("sp_dark", "#0f172a", rough=0.35, metal=0.65)
    m_foil = M.textured("sp_foil", "battery_pouch_foil.png", (1.0, 1.0), rough=0.28, metal=0.72)
    m_magma = M.solid("sp_magma", "#9a3412", rough=0.35, emit="#ea580c", emit_s=0.85)
    m_scr = M.textured("sp_game", "phone_screen_game.png", (1.0, 1.0), rough=0.12, emit_s=0.55)
    m_crack = M.textured("sp_crack", "phone_screen_crack.png", (1.0, 1.0), rough=0.14, emit_s=0.75)
    m_gold = M.solid("sp_gold", "#cbd5e1", rough=0.18, metal=0.92)

    root = make_pivot("Phone_Root", (0.0, 0.04, 0.0), col)
    # Rangka bak bawah & bingkai samping
    attach_box("Phone_Back", (0, 0.0, 0), (0.44, 0.024, 0.88), m_alu, col, root, bevel=0.014)
    attach_box("Phone_WallL", (-0.21, 0.022, 0), (0.024, 0.042, 0.88), m_alu, col, root, bevel=0.006)
    attach_box("Phone_WallR", (0.21, 0.022, 0), (0.024, 0.042, 0.88), m_alu, col, root, bevel=0.006)
    attach_box("Phone_WallT", (0, 0.022, -0.43), (0.44, 0.042, 0.024), m_alu, col, root, bevel=0.006)
    attach_box("Phone_WallB", (0, 0.022, 0.43), (0.44, 0.042, 0.024), m_alu, col, root, bevel=0.006)
    # Port USB-C & modul kamera
    attach_box("Phone_USBC", (0, 0.02, 0.445), (0.075, 0.024, 0.024), m_gold, col, root, bevel=0.004)
    attach_box("Phone_BtnPow", (0.226, 0.024, -0.10), (0.014, 0.016, 0.095), m_gold, col, root, bevel=0.003)
    attach_box("Phone_HotSeam", (0, 0.012, 0), (0.345, 0.008, 0.66), m_magma, col, root, bevel=0.003)

    # Kantong baterai internal (tumbuh menggelembung 4.4x dan mendorong layar!)
    pouch = make_pivot("Phone_BatteryPouchPivot", (0.0, 0.022, 0.0), col, root)
    attach_sph("Phone_PouchBulge", (0, 0.030, 0), 0.16, m_foil, col, pouch, scale_three=(1.15, 0.22, 2.05), sub=2)
    attach_box("Phone_PouchFoil", (0, 0.024, 0), (0.34, 0.045, 0.66), m_foil, col, pouch, bevel=0.015)

    # Layar terbelah 2 engsel (kembung mendorong bagian tengah layar terangkat & melengkung terbuka!)
    top_piv = make_pivot("Phone_ScreenTopPivot", (0.0, 0.046, -0.42), col, root)
    bot_piv = make_pivot("Phone_ScreenBotPivot", (0.0, 0.046, 0.42), col, root)
    attach_box("Phone_DispTop", (0, 0.0, 0.21), (0.41, 0.018, 0.418), m_dark, col, top_piv, bevel=0.006)
    attach_box("Phone_DispBot", (0, 0.0, -0.21), (0.41, 0.018, 0.418), m_dark, col, bot_piv, bevel=0.006)
    scr_top_ok = attach_quad_up("Phone_GameTop", (0, 0.012, 0.21), 0.37, 0.39, m_scr, col, top_piv, v_range=(0.5, 1.0))
    scr_bot_ok = attach_quad_up("Phone_GameBot", (0, 0.012, -0.21), 0.37, 0.39, m_scr, col, bot_piv, v_range=(0.0, 0.5))
    scr_top_crk = attach_quad_up("Phone_CrackTop", (0, 0.014, 0.21), 0.37, 0.39, m_crack, col, top_piv, v_range=(0.5, 1.0))
    scr_bot_crk = attach_quad_up("Phone_CrackBot", (0, 0.014, -0.21), 0.37, 0.39, m_crack, col, bot_piv, v_range=(0.0, 0.5))

    # Animasi 0..48 (datar bergetar mabar), 48..120 (menggelembung mengangkat layar!), 120..180 (overpressure retak!)
    key_scale(pouch, 0, 1.0, 1.0, 1.0)
    key_scale(pouch, 48, 1.0, 1.04, 1.0)
    key_scale(pouch, 85, 1.06, 2.6, 1.02)
    key_scale(pouch, 120, 1.14, 4.3, 1.04)
    key_scale(pouch, 150, 1.18, 4.7, 1.06)
    key_scale(pouch, 180, 1.20, 4.9, 1.07)

    # Engsel layar terangkat di tengah membentuk tenda + retak!
    for fr, ang in [(0, 0.0), (48, 0.0), (72, 0.14), (96, 0.30), (120, 0.44), (150, 0.50), (180, 0.54)]:
        key_rot(top_piv, fr, rx=-ang)
        key_rot(bot_piv, fr, rx=ang)

    # Swap visual layer game -> retak merah di f=78
    for o_ok, o_crk in [(scr_top_ok, scr_top_crk), (scr_bot_ok, scr_bot_crk)]:
        key_scale(o_ok, 0, 1, 1, 1)
        key_scale(o_ok, 76, 1, 1, 1)
        key_scale(o_ok, 80, 0.001, 0.001, 0.001)
        key_scale(o_ok, 180, 0.001, 0.001, 0.001)
        key_scale(o_crk, 0, 0.001, 0.001, 0.001)
        key_scale(o_crk, 76, 0.001, 0.001, 0.001)
        key_scale(o_crk, 80, 1, 1, 1)
        key_scale(o_crk, 180, 1, 1, 1)

    # Getaran fisik root hape (f=48..180)
    for fr in range(0, 181, 6):
        amp = 0.004 if fr < 60 else 0.018 if fr < 120 else 0.032
        wob = math.sin(fr * 0.9) * amp
        tilt = math.cos(fr * 1.15) * (0.015 if fr < 70 else 0.065)
        key_loc(root, fr, wob * 0.6, 0.04 + abs(wob), 0.0)
        key_rot(root, fr, rx=wob * 0.5, rz=tilt)

    return export_glb("smartphone_swell_rig.glb")


# ==============================================================================
# 2. PILLOW TRAP RIG (120f)
# ==============================================================================
def build_pillow_trap_rig():
    reset_scene(120)
    M = MaterialLib(TEX_DIR)
    col = make_col("PillowTrap")

    m_fabric = M.solid("pl_fabric", "#f1f5f9", rough=0.88)
    m_piping = M.solid("pl_pipe", "#94a3b8", rough=0.72)
    m_scorch = M.solid("pl_scorch", "#292524", rough=0.95, emit="#9a3412", emit_s=0.25)

    piv = make_pivot("Pillow_Pivot", (0.0, 0.14, 0.0), col)
    attach_box("Pillow_Core", (0, 0.0, 0), (0.68, 0.14, 0.44), m_fabric, col, piv, bevel=0.058)
    attach_sph("Pillow_Loft", (0, 0.01, 0), 0.30, m_fabric, col, piv, scale_three=(1.02, 0.28, 0.66), sub=3)
    attach_box("Pillow_Welt", (0, 0.0, 0), (0.70, 0.014, 0.46), m_piping, col, piv, bevel=0.006)
    attach_sph("Pillow_UnderScorch", (0, -0.072, 0), 0.17, m_scorch, col, piv, scale_three=(0.82, 0.08, 0.52), sub=2)

    # f=0..24 jatuh menghantam kasur dengan squash, f=24..86 terangkat-hempas oleh gas, f=86..120 terpental berputar!
    key_loc(piv, 0, 0, 0.85, -0.25)
    key_scale(piv, 0, 0.94, 1.12, 0.94)
    key_rot(piv, 0, rx=0.28, rz=-0.12)

    key_loc(piv, 18, 0, 0.12, 0.0)
    key_scale(piv, 18, 1.18, 0.72, 1.15)
    key_rot(piv, 18, rx=0.0, rz=0.0)

    key_loc(piv, 26, 0, 0.18, 0.0)
    key_scale(piv, 26, 0.96, 1.08, 0.96)

    for idx, fr in enumerate(range(32, 87, 9)):
        lift = 0.06 + 0.08 * (idx % 2)
        key_loc(piv, fr, 0.02 * math.sin(fr), 0.14 + lift, 0.0)
        key_scale(piv, fr, 1.04 + 0.04 * (idx % 2), 1.05 + 0.14 * (idx % 2), 1.04)
        key_rot(piv, fr, rx=-0.06 - 0.12 * (idx % 2), rz=0.09 * math.sin(idx * 1.7))

    # f=86..120 ledakan meniup bantal ke belakang-atas!
    key_loc(piv, 96, -0.18, 1.25, -0.65)
    key_rot(piv, 96, rx=-1.55, ry=0.45, rz=0.85)
    key_scale(piv, 96, 1.08, 0.95, 1.08)

    key_loc(piv, 120, -0.35, 0.34, -1.15)
    key_rot(piv, 120, rx=-2.75, ry=0.85, rz=1.45)
    key_scale(piv, 120, 1.0, 1.0, 1.0)

    return export_glb("pillow_trap_rig.glb")


# ==============================================================================
# 3. BATTERY CUTAWAY RIG (180f: 0..118 breach dendrit, 120..180 pore shutdown!)
# ==============================================================================
def build_battery_cutaway_rig():
    reset_scene(180)
    M = MaterialLib(TEX_DIR)
    col = make_col("BatteryCutaway")

    m_case = M.solid("bc_case", "#475569", rough=0.28, metal=0.86)
    m_anode = M.textured("bc_anode", "anode_graphite.jpg", (2.0, 2.0), rough=0.55, metal=0.28)
    m_cathode = M.textured("bc_cathode", "cathode_cobalt.jpg", (2.0, 2.0), rough=0.35, metal=0.62)
    m_copper = M.solid("bc_copper", "#b45309", rough=0.24, metal=0.90)
    m_sep = M.solid("bc_sep", "#7dd3fc", rough=0.22, metal=0.10, emit="#0284c7", emit_s=0.38)
    m_pore = M.solid("bc_pore", "#fef08a", rough=0.2, metal=0.35, emit="#22d3ee", emit_s=1.1)
    m_dend = M.solid("bc_dend", "#e2e8f0", rough=0.14, metal=0.96, emit="#fde047", emit_s=0.45)
    m_hair = M.solid("bc_hair", "#1c1917", rough=0.26, metal=0.08)

    root = make_pivot("Cutaway_Root", (0.0, 0.56, 0.0), col)
    # Rangka sel baterai U-channel terbuka ke kamera (+Z)
    attach_box("Cut_Floor", (0, -0.52, -0.04), (2.06, 0.08, 0.58), m_case, col, root)
    attach_box("Cut_Ceiling", (0, 0.52, -0.04), (2.06, 0.08, 0.58), m_case, col, root)
    attach_box("Cut_BackWall", (0, 0.0, -0.32), (2.06, 1.08, 0.06), m_case, col, root)
    attach_box("Cut_LeftWall", (-1.01, 0.0, -0.04), (0.07, 1.08, 0.58), m_case, col, root)
    attach_box("Cut_RightWall", (1.01, 0.0, -0.04), (0.07, 1.08, 0.58), m_case, col, root)
    # Terminal atas (- / +)
    attach_box("Cut_TabNeg", (-0.68, 0.66, -0.02), (0.28, 0.22, 0.08), m_copper, col, root)
    attach_box("Cut_TabPos", (0.68, 0.66, -0.02), (0.28, 0.22, 0.08), m_case, col, root)

    # Tumpukan Anoda (-) kiri & Katoda (+) kanan beranimasi napas tipis
    anode_piv = make_pivot("Anode_Stack", (-0.64, 0.0, 0.0), col, root)
    cathode_piv = make_pivot("Cathode_Stack", (0.64, 0.0, 0.0), col, root)
    for k, dz in enumerate((-0.14, 0.0, 0.14)):
        attach_box(f"Anode_Plate_{k}", (0, 0, dz), (0.50, 0.86, 0.09), m_anode, col, anode_piv, bevel=0.01)
        attach_box(f"Cathode_Plate_{k}", (0, 0, dz), (0.50, 0.86, 0.09), m_cathode, col, cathode_piv, bevel=0.01)
    attach_box("Anode_Bus", (-0.28, 0, 0), (0.05, 0.90, 0.44), m_copper, col, anode_piv)
    attach_box("Cathode_Bus", (0.28, 0, 0), (0.05, 0.90, 0.44), m_case, col, cathode_piv)

    # Skala rambut manusia (80 um = 4x separator 20 um, diameter 0.112 vs 0.028) tepat di samping separator!
    hair_piv = make_pivot("Hair_ScalePivot", (-0.24, 0.0, 0.22), col, root)
    attach_cyl("HumanHair_80um", (0, 0, 0), 0.056, 0.056, 0.92, m_hair, col, hair_piv, segs=18)

    # Membran Separator 20 um tengah + 16 cincin mikropori beranimasi!
    sep_piv = make_pivot("Separator_Wall", (0.0, 0.0, 0.0), col, root)
    attach_box("Separator_Membrane", (0, 0, 0), (0.028, 0.92, 0.44), m_sep, col, sep_piv, bevel=0.004)
    pores = []
    for iy in range(4):
        for iz in range(3):
            py = -0.30 + iy * 0.20
            pz = -0.14 + iz * 0.14
            pp = make_pivot(f"Pore_{iy}_{iz}", (0.0, py, pz), col, sep_piv)
            # Cincin pori menghadap X (sumbu aliran ion)
            attach_cyl(f"PoreRing_{iy}_{iz}", (0, 0, 0), 0.052, 0.052, 0.055, m_pore, col, pp, segs=12, rot_three=(0, 0, math.pi / 2))
            pores.append(pp)

    # Penjepit keramik anti-dendrit di atas/bawah separator (untuk f=120..180)
    clamp_t = make_pivot("Clamp_Top", (0.0, 0.44, 0.0), col, root)
    clamp_b = make_pivot("Clamp_Bot", (0.0, -0.44, 0.0), col, root)
    attach_box("Clamp_TBar", (0, 0, 0), (0.14, 0.09, 0.48), m_case, col, clamp_t)
    attach_box("Clamp_BBar", (0, 0, 0), (0.14, 0.09, 0.48), m_case, col, clamp_b)

    # 5 jarum DENDRIT logam tumbuh menusuk dari Anoda ke Katoda!
    dendrites = []
    d_specs = [
        (-0.36, 0.24, 0.08, 0.06, -0.05),
        (-0.36, 0.06, -0.04, 0.09, 0.03),
        (-0.36, -0.12, 0.10, -0.08, -0.04),
        (-0.36, -0.28, -0.06, 0.05, 0.08),
        (-0.36, 0.16, -0.12, -0.04, 0.06),
    ]
    for idx, (dx, dy, dz, ry, rz) in enumerate(d_specs):
        dp = make_pivot(f"Dendrite_{idx}", (dx, dy, dz), col, root)
        # Kerucut lancip mengarah +X (rot Z = -90 deg)
        attach_cyl(f"DendMain_{idx}", (0.38, 0, 0), 0.048, 0.004, 0.78, m_dend, col, dp, segs=8, rot_three=(0, 0, -math.pi / 2))
        attach_cyl(f"DendSpur_{idx}", (0.30, 0.06, 0.03), 0.028, 0.002, 0.34, m_dend, col, dp, segs=6, rot_three=(0, ry * 2.5, -math.pi / 2 + 0.42))
        dendrites.append((dp, dx, dy, dz, ry, rz))

    # Animasi 0..54 (stabil), 54..118 (dendrit tumbuh menembus separator f=102 -> sentuh katoda f=114), 120..180 (shutdown menutup!)
    for dp, dx, dy, dz, ry, rz in dendrites:
        key_scale(dp, 0, 0.001, 0.001, 0.001)
        key_scale(dp, 54, 0.001, 0.001, 0.001)
        key_scale(dp, 82, 0.58, 0.92, 0.92)
        key_scale(dp, 102, 0.96, 1.05, 1.05)   # Menusuk tepat menembus separator!
        key_scale(dp, 114, 1.24, 1.12, 1.12)   # Menghujam katoda -> KORSLET!
        key_scale(dp, 118, 1.24, 1.12, 1.12)
        # Segment shutdown (120..180): dendrit tertahan mundur di belakang selaput
        key_scale(dp, 120, 0.25, 0.65, 0.65)
        key_scale(dp, 150, 0.12, 0.40, 0.40)
        key_scale(dp, 180, 0.10, 0.35, 0.35)
        key_rot(dp, 0, ry=ry, rz=rz)
        key_rot(dp, 114, ry=ry * 1.4, rz=rz * 1.4)
        key_rot(dp, 180, ry=0, rz=0)

    # Denyut separator & bukaan 12 pori (f=102 meledak lebar, f=124..160 menutup rapat!)
    for idx, pp in enumerate(pores):
        key_scale(pp, 0, 1.0, 1.0, 1.0)
        key_scale(pp, 54, 1.0, 1.08, 1.08)
        key_scale(pp, 106, 1.0, 1.55, 1.55)    # Sobek terbuka saat ditusuk dendrit
        key_scale(pp, 118, 1.0, 1.60, 1.60)
        # Segment shutdown f=120..180 -> menyusut mengunci total!
        key_scale(pp, 122, 1.0, 1.0, 1.0)
        key_scale(pp, 152, 1.0, 0.16, 0.16)
        key_scale(pp, 165, 1.0, 0.22, 0.22)
        key_scale(pp, 180, 1.0, 0.18, 0.18)

    key_loc(sep_piv, 0, 0, 0, 0)
    key_rot(sep_piv, 0, rz=0.0)
    key_rot(sep_piv, 104, rz=0.10)
    key_rot(sep_piv, 118, rz=0.14)
    key_rot(sep_piv, 122, rz=0.0)
    key_rot(sep_piv, 180, rz=0.0)

    # Penjepit shutdown menutup dari f=124..160
    key_loc(clamp_t, 0, 0, 0.46, 0)
    key_loc(clamp_b, 0, 0, -0.46, 0)
    key_loc(clamp_t, 122, 0, 0.46, 0)
    key_loc(clamp_b, 122, 0, -0.46, 0)
    key_loc(clamp_t, 156, 0, 0.26, 0)
    key_loc(clamp_b, 156, 0, -0.26, 0)
    key_loc(clamp_t, 180, 0, 0.26, 0)
    key_loc(clamp_b, 180, 0, -0.26, 0)

    for fr in (0, 60, 114, 150, 180):
        s = 1.04 if fr == 114 else 1.0
        key_scale(anode_piv, fr, s, 1.0, 1.0)
        key_scale(cathode_piv, fr, s, 1.0, 1.0)
    key_rot(hair_piv, 0, rx=0.0, rz=0.06)
    key_rot(hair_piv, 90, rx=0.0, rz=-0.06)
    key_rot(hair_piv, 180, rx=0.0, rz=0.06)

    return export_glb("battery_cutaway_rig.glb")


# ==============================================================================
# 4. CHARGER SPARK RIG (120f)
# ==============================================================================
def build_charger_spark_rig():
    reset_scene(120)
    M = MaterialLib(TEX_DIR)
    col = make_col("ChargerSpark")

    m_bad = M.solid("chg_bad", "#1f2937", rough=0.65, metal=0.18)
    m_hot = M.solid("chg_hot", "#ef4444", rough=0.30, emit="#dc2626", emit_s=1.8)
    m_good = M.solid("chg_good", "#f8fafc", rough=0.24, metal=0.15)
    m_led = M.solid("chg_led", "#22c55e", rough=0.20, emit="#4ade80", emit_s=1.6)
    m_prong = M.solid("chg_prong", "#cbd5e1", rough=0.20, metal=0.92)

    root = make_pivot("Charger_Root", (0.0, 0.14, 0.0), col)
    # Charger KW murah (kiri, X=-0.34): bergetar hebat + pangkal kabel membara merah!
    bad = make_pivot("Bad_Adapter", (-0.34, 0.0, 0.0), col, root)
    attach_box("Bad_Brick", (0, 0, 0), (0.22, 0.24, 0.18), m_bad, col, bad, bevel=0.014)
    attach_cyl("Bad_ProngL", (-0.05, -0.15, 0), 0.014, 0.014, 0.10, m_prong, col, bad)
    attach_cyl("Bad_ProngR", (0.05, -0.15, 0), 0.014, 0.014, 0.10, m_prong, col, bad, rot_three=(0, 0, 0.14))
    attach_box("Bad_HotCollar", (0, 0.13, 0), (0.07, 0.06, 0.07), m_hot, col, bad)
    bad_cable = make_pivot("Bad_Cable", (0.0, 0.16, 0.0), col, bad)
    attach_cyl("Bad_CordSeg1", (0.0, 0.14, 0.10), 0.018, 0.018, 0.34, m_bad, col, bad_cable, rot_three=(0.55, 0, 0.12))
    attach_cyl("Bad_CordSeg2", (0.06, 0.22, 0.34), 0.018, 0.016, 0.36, m_bad, col, bad_cable, rot_three=(1.15, 0.2, -0.1))

    # Charger Resmi Bersertifikat (kanan, X=+0.34): tegak rapi & LED hijau tenang!
    good = make_pivot("Good_Adapter", (0.34, 0.0, 0.0), col, root)
    attach_box("Good_Brick", (0, 0, 0), (0.22, 0.26, 0.18), m_good, col, good, bevel=0.025)
    attach_cyl("Good_ProngL", (-0.05, -0.16, 0), 0.015, 0.015, 0.10, m_prong, col, good)
    attach_cyl("Good_ProngR", (0.05, -0.16, 0), 0.015, 0.015, 0.10, m_prong, col, good)
    attach_box("Good_SafeLed", (0, 0.08, 0.095), (0.06, 0.022, 0.015), m_led, col, good, bevel=0.002)
    attach_cyl("Good_Cord", (0.0, 0.22, 0.10), 0.016, 0.016, 0.38, m_good, col, good, rot_three=(0.65, 0, 0))

    # Animasi Charger KW bergetar & melompat-lompat liar
    for fr in range(0, 121, 5):
        jit = math.sin(fr * 1.4) * 0.14
        bounce = abs(math.cos(fr * 0.7)) * 0.035
        key_loc(bad, fr, -0.34 + math.sin(fr) * 0.015, bounce, math.cos(fr * 1.1) * 0.015)
        key_rot(bad, fr, rx=jit * 0.5, rz=jit)
        key_rot(bad_cable, fr, rx=math.sin(fr * 0.8) * 0.25, rz=math.cos(fr * 0.9) * 0.28)
        key_scale(good, fr, 1.0, 1.0, 1.0)

    return export_glb("charger_spark_rig.glb")


# ==============================================================================
# 5. STUDIO SNACK BURNER (120f: kompor memanas -> keripik menggelembung -> POP!)
# ==============================================================================
def build_studio_snack_burner():
    reset_scene(120)
    M = MaterialLib(TEX_DIR)
    col = make_col("StudioSnackBurner")

    m_steel = M.solid("sb_steel", "#e2e8f0", rough=0.22, metal=0.85)
    m_dark = M.solid("sb_dark", "#1e293b", rough=0.38, metal=0.45)
    m_coil = M.solid("sb_coil", "#ef4444", rough=0.25, emit="#f97316", emit_s=2.4)
    m_knob = M.solid("sb_knob", "#dc2626", rough=0.30, metal=0.15)
    m_bag = M.textured("sb_bag", "snack_bag_foil.png", (1.0, 1.0), rough=0.22, metal=0.55)
    m_foil = M.solid("sb_foil", "#cbd5e1", rough=0.18, metal=0.88)

    root = make_pivot("Burner_Root", (0.0, 0.0, 0.0), col)
    attach_box("Stove_Body", (0, 0.10, 0), (0.86, 0.18, 0.80), m_steel, col, root, bevel=0.02)
    attach_box("Stove_Panel", (0, 0.10, 0.41), (0.82, 0.14, 0.04), m_dark, col, root, bevel=0.008)
    knob = make_pivot("Stove_KnobPivot", (0.24, 0.10, 0.44), col, root)
    attach_cyl("Stove_Knob", (0, 0, 0), 0.055, 0.055, 0.05, m_knob, col, knob, rot_three=(math.pi / 2, 0, 0))
    attach_box("Stove_KnobPointer", (0, 0.025, 0.028), (0.014, 0.04, 0.015), m_steel, col, knob)

    coil_piv = make_pivot("Burner_Coils", (0.0, 0.205, -0.02), col, root)
    for r in (0.11, 0.20, 0.29):
        attach_cyl(f"Coil_{r}", (0, 0, 0), r, r - 0.012, 0.024, m_coil, col, coil_piv, segs=24)

    # Bungkus keripik foil di atas kompor dengan engsel segel yang meledak terbuka!
    bag = make_pivot("Snack_BagPivot", (0.0, 0.29, -0.02), col, root)
    attach_sph("Snack_Belly", (0, 0.0, 0), 0.19, m_bag, col, bag, scale_three=(1.22, 0.55, 1.55), sub=2)
    attach_quad_up("Snack_FrontArt", (0, 0.108, 0), 0.36, 0.48, m_bag, col, bag)
    attach_box("Snack_BottomSeam", (0, -0.01, 0.29), (0.42, 0.02, 0.055), m_foil, col, bag, bevel=0.004)
    flapL = make_pivot("Snack_TopFlapL", (0.0, 0.03, -0.26), col, bag)
    flapR = make_pivot("Snack_TopFlapR", (0.0, 0.03, -0.26), col, bag)
    attach_box("Snack_TearL", (-0.10, 0.0, -0.03), (0.21, 0.018, 0.06), m_foil, col, flapL, bevel=0.004)
    attach_box("Snack_TearR", (0.10, 0.0, -0.03), (0.21, 0.018, 0.06), m_foil, col, flapR, bevel=0.004)

    # Animasi knob berputar -> coil naik -> pouch menggembung tegang (0..62) -> meletup POP! (64..120)
    key_rot(knob, 0, rz=0.0)
    key_rot(knob, 30, rz=-2.2)
    key_rot(knob, 64, rz=-3.6)
    key_rot(knob, 120, rz=-3.6)

    key_scale(coil_piv, 0, 0.85, 1.0, 0.85)
    key_scale(coil_piv, 50, 1.08, 1.4, 1.08)
    key_scale(coil_piv, 120, 1.04, 1.2, 1.04)

    key_scale(bag, 0, 1.0, 0.85, 1.0)
    key_loc(bag, 0, 0, 0.28, -0.02)
    key_rot(bag, 0, rx=0, rz=0)

    for fr in range(10, 63, 6):
        t = (fr - 10) / 52.0
        sh = 0.018 * t * math.sin(fr * 1.9)
        key_scale(bag, fr, 1.0 + 0.25 * t, 0.85 + 2.15 * t, 1.0 + 0.14 * t)
        key_loc(bag, fr, sh, 0.28 + 0.08 * t, -0.02)
        key_rot(bag, fr, rx=0.05 * math.sin(fr), rz=sh * 2.5)

    # POP! f=64..92
    key_loc(bag, 74, 0.04, 0.86, -0.04)
    key_scale(bag, 68, 1.32, 3.15, 1.18)
    key_scale(bag, 78, 0.92, 0.65, 0.92)
    key_rot(bag, 74, rx=-0.35, ry=0.22, rz=0.28)
    key_loc(bag, 94, 0.02, 0.26, 0.0)
    key_rot(bag, 94, rx=0.06, ry=0.14, rz=-0.06)
    key_scale(bag, 94, 0.95, 0.60, 0.95)
    key_scale(bag, 120, 0.95, 0.60, 0.95)

    for fp, ang in [(flapL, -1.25), (flapR, 1.25)]:
        key_rot(fp, 0, rz=0.0, ry=0.0)
        key_rot(fp, 62, rz=0.0, ry=0.0)
        key_rot(fp, 70, rx=-0.55, ry=ang * 0.45, rz=ang)
        key_rot(fp, 120, rx=-0.45, ry=ang * 0.4, rz=ang * 0.9)

    return export_glb("studio_snack_burner.glb")


# ==============================================================================
# 6. BMS GATE RIG (120f: sensor naik -> tuas breaker jepret KLIK!)
# ==============================================================================
def build_bms_gate_rig():
    reset_scene(120)
    M = MaterialLib(TEX_DIR)
    col = make_col("BmsGate")

    m_pcb = M.textured("bms_pcb", "pcb_bms_board.png", (1.0, 1.0), rough=0.28, metal=0.25)
    m_pcb_side = M.solid("bms_side", "#065f46", rough=0.35)
    m_ic = M.solid("bms_ic", "#0f172a", rough=0.24, metal=0.4)
    m_copper = M.solid("bms_copper", "#eab308", rough=0.18, metal=0.92)
    m_hot = M.solid("bms_hot", "#ef4444", rough=0.20, emit="#dc2626", emit_s=1.8)
    m_ok = M.solid("bms_ok", "#22c55e", rough=0.20, emit="#4ade80", emit_s=1.8)

    root = make_pivot("Bms_Root", (0.0, 0.14, 0.0), col)
    attach_box("Bms_Base", (0, 0, 0), (1.36, 0.09, 0.88), m_pcb_side, col, root, bevel=0.014)
    attach_quad_up("Bms_TopSilk", (0, 0.048, 0), 1.32, 0.84, m_pcb, col, root)

    # Chip IC tengah + pin perak
    attach_box("Bms_ChipIC", (-0.18, 0.10, 0.0), (0.42, 0.10, 0.36), m_ic, col, root, bevel=0.01)
    for k in range(5):
        px = -0.34 + k * 0.08
        attach_box(f"PinT_{k}", (px, 0.07, -0.21), (0.035, 0.04, 0.08), m_copper, col, root, bevel=0.002)
        attach_box(f"PinB_{k}", (px, 0.07, 0.21), (0.035, 0.04, 0.08), m_copper, col, root, bevel=0.002)

    # 5 batang LED monitor suhu naik
    bars = []
    for k in range(5):
        bp = make_pivot(f"TempBar_{k}", (-0.54, 0.06, 0.24 - k * 0.12), col, root)
        attach_box(f"TempBarMesh_{k}", (0, 0.08, 0), (0.07, 0.16, 0.07), m_hot if k >= 3 else m_copper, col, bp, bevel=0.004)
        bars.append(bp)

    # LED status AMAN hijau
    safe_led = make_pivot("Safe_LedPivot", (-0.18, 0.16, 0.0), col, root)
    attach_cyl("Safe_LedBeacon", (0, 0.04, 0), 0.07, 0.06, 0.08, m_ok, col, safe_led, segs=16)

    # Saklar pemutus arus tembaga berengsel (kanan: X=+0.35)
    attach_box("Contact_FixedA", (0.20, 0.09, 0.0), (0.14, 0.09, 0.24), m_copper, col, root)
    attach_box("Contact_FixedB", (0.54, 0.09, 0.0), (0.14, 0.09, 0.24), m_hot, col, root)
    arm_piv = make_pivot("Breaker_ArmPivot", (0.20, 0.15, 0.0), col, root)
    attach_box("Breaker_Blade", (0.18, 0.02, 0.0), (0.38, 0.05, 0.14), m_copper, col, arm_piv, bevel=0.008)
    attach_box("Breaker_Handle", (0.36, 0.06, 0.0), (0.09, 0.09, 0.20), m_hot, col, arm_piv, bevel=0.01)

    # Animasi: suhu naik f=0..42 -> tuas siap (-0.12 rad) -> tuas menjepret terbuka f=44..66 (+1.12 rad) + safe LED menyala!
    for k, bp in enumerate(bars):
        t0 = k * 7
        key_scale(bp, 0, 1.0, 0.12, 1.0)
        key_scale(bp, t0, 1.0, 0.15, 1.0)
        key_scale(bp, t0 + 10, 1.0, 1.0, 1.0)
        key_scale(bp, 58, 1.0, 1.0, 1.0)
        key_scale(bp, 85, 1.0, 0.28, 1.0)
        key_scale(bp, 120, 1.0, 0.28, 1.0)

    key_rot(arm_piv, 0, rz=0.0)
    key_rot(arm_piv, 36, rz=-0.10)      # anticipation mundur tipis
    key_rot(arm_piv, 48, rz=1.18)       # jepret terbuka cepat!
    key_rot(arm_piv, 56, rz=1.02)       # pantulan balik
    key_rot(arm_piv, 64, rz=1.10)       # terkunci terbuka!
    key_rot(arm_piv, 120, rz=1.10)

    key_scale(safe_led, 0, 0.1, 0.1, 0.1)
    key_scale(safe_led, 46, 0.1, 0.1, 0.1)
    key_scale(safe_led, 56, 1.35, 1.35, 1.35)
    key_scale(safe_led, 72, 1.0, 1.0, 1.0)
    key_scale(safe_led, 120, 1.08, 1.08, 1.08)

    return export_glb("bms_gate_rig.glb")


# ==============================================================================
# 7. POWERBANK PUFFY RIG (90f: komedi kembung setebal roti bantal berdenyut!)
# ==============================================================================
def build_powerbank_puffy_rig():
    reset_scene(90)
    M = MaterialLib(TEX_DIR)
    col = make_col("PowerbankPuffy")

    m_shell = M.solid("pb_shell", "#1e293b", rough=0.32, metal=0.35)
    m_foil = M.textured("pb_foil", "battery_pouch_foil.png", (1.0, 1.0), rough=0.25, metal=0.72)
    m_red = M.solid("pb_led", "#ef4444", rough=0.2, emit="#ef4444", emit_s=2.0)

    root = make_pivot("Powerbank_Root", (0.0, 0.08, 0.0), col)
    attach_box("PB_Bottom", (0, -0.02, 0), (0.34, 0.04, 0.56), m_shell, col, root, bevel=0.012)
    belly = make_pivot("PB_BellyPivot", (0, 0.02, 0), col, root)
    attach_sph("PB_SpicyPillow", (0, 0.04, 0), 0.145, m_foil, col, belly, scale_three=(1.12, 0.55, 1.75), sub=2)
    lid = make_pivot("PB_TopLidPivot", (0, 0.04, -0.26), col, root)
    attach_box("PB_Top", (0, 0.04, 0.26), (0.34, 0.04, 0.56), m_shell, col, lid, bevel=0.012)
    for k in range(4):
        attach_cyl(f"PB_Led_{k}", (-0.08 + k * 0.053, 0.062, 0.44), 0.014, 0.014, 0.012, m_red, col, lid)

    for fr in range(0, 91, 15):
        pulse = 0.5 + 0.5 * math.sin((fr / 90.0) * math.tau * 2.0)
        key_scale(belly, fr, 1.0 + 0.16 * pulse, 1.15 + 0.78 * pulse, 1.0 + 0.08 * pulse)
        key_rot(lid, fr, rx=-(0.20 + 0.24 * pulse))
        key_rot(root, fr, rz=0.07 * math.sin((fr / 90.0) * math.tau * 2.0))

    return export_glb("powerbank_puffy_rig.glb")


def main():
    build_smartphone_swell_rig()
    build_pillow_trap_rig()
    build_battery_cutaway_rig()
    build_charger_spark_rig()
    build_studio_snack_burner()
    build_bms_gate_rig()
    build_powerbank_puffy_rig()
    print("Semua 7 aset Blender beranimasi selesai dibangun di:", OUT_DIR)


if __name__ == "__main__":
    main()

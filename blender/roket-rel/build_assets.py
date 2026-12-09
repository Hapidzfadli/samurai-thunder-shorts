"""Bangun 7 aset 3D PBR beranimasi keyframe 60 fps di Blender 4.0.2 -> `public/models/roket_rel/*.glb`.
Seluruh mekanisme memakai Empty pivot tepat + kurva BEZIER (AUTO_CLAMPED) + anticipation/recoil/overshoot:
  1. sonic_wind_sled.glb    (120f: 9 nozel roket getar, jarum kecepatan, pengunci sabuk, & 2 bilah rem air turun 58° di f=60..118)
  2. launch_tower.glb       (120f: sirene 360°, anemometer berputar, papan hitung mundur flip, 2 lengan kabel umbilikal memantul)
  3. blast_gate.glb         (90f:  palang rel turun dengan 2 pantulan, lonceng peringatan berayun, lampu kuning berputar)
  4. lever_console.glb      (90f:  tuas merah ditarik dengan recoil, jarum G-force loncat ke 46 G, 2 gulungan pita berputar, sakelar naik)
  5. crash_dummy_rig.glb    (90f:  kereta uji menghantam stopper f=22 -> kepala, dada, lengan & baut boneka terpental berputar ke rel)
  6. analogy_egg_rig.glb    (120f: pendulum kembar menghantam 2 telur serentak -> kiri pecah berantakan, kanan dijaring aman memantul utuh)
  7. vintage_car_1954.glb   (120f: coupe 1954 roda berputar, suspensi memantul, pintu terbuka, & 3 sabuk pengaman merah mengunci!)
"""
import json
import math
import os
import struct
import sys

import bpy
from mathutils import Euler

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "common"))
from helpers import MaterialLib, box3, cyl3, make_col, p3, s3, sign3, sph3

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEX_DIR = os.path.join(os.path.dirname(__file__), "tex_rr")
OUT_DIR = os.path.join(ROOT, "public", "models", "roket_rel")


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
    emp.empty_display_size = 0.12
    col.objects.link(emp)
    if parent is not None:
        emp.parent = parent
    emp.location = p3(*pos_three)
    return emp


def attach_box(name, local_three, size_three, mat, col, parent=None, rot_three=(0, 0, 0), bevel=0.014):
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


def attach_sign(name, local_three, w, h, mat, col, frame_mat, parent=None, face="+Z", depth=0.03):
    o = sign3(name, local_three, w, h, mat, col, frame_mat, face=face, depth=depth)
    frame_obj = bpy.data.objects.get(name + "_frame")
    if parent is not None:
        o.parent = parent
        o.location = p3(*local_three)
        if frame_obj is not None:
            frame_obj.parent = parent
            frame_obj.location = p3(*local_three)
    return o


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
    # Cek header & jumlah animasi
    raw = open(path, "rb").read()
    clen = struct.unpack("<I", raw[12:16])[0]
    gltf = json.loads(raw[20: 20 + clen])
    anims = gltf.get("animations", [])
    chans = sum(len(a.get("channels", [])) for a in anims)
    print(f"Exported {filename}: {os.path.getsize(path) // 1024} KB | anims={len(anims)} | channels={chans}")
    assert len(anims) == 1, f"Expected 1 unified animation clip in {filename}, got {len(anims)}"
    return path


# ==============================================================================
# 1. SONIC WIND #1 ROCKET SLED (120f: 0..58 siklus jalan/roket, 60..118 rem air!)
# ==============================================================================
def build_sonic_wind_sled():
    reset_scene(120)
    M = MaterialLib(TEX_DIR)
    col = make_col("SonicWindSled")

    m_red = M.solid("sled_red", "#dc2626", rough=0.28, metal=0.35)
    m_white = M.solid("sled_white", "#f8fafc", rough=0.30, metal=0.25)
    m_yellow = M.solid("sled_yellow", "#facc15", rough=0.32, metal=0.30)
    m_steel = M.solid("sled_steel", "#94a3b8", rough=0.20, metal=0.88)
    m_dark = M.solid("sled_dark", "#1e293b", rough=0.35, metal=0.72)
    m_copper = M.solid("sled_nozzle", "#b45309", rough=0.22, metal=0.90)
    m_strap = M.solid("sled_strap", "#e2e8f0", rough=0.58)
    m_gauge = M.textured("gauge_speed", "gauge_speed.png", (1.0, 1.0), rough=0.25, emit_s=0.3)
    m_sign = M.textured("sign_sonic", "sign_sonic.png", (1.0, 1.0), rough=0.28, emit_s=0.2)

    chassis = make_pivot("Sled_ChassisPivot", (0.0, 0.34, 0.0), col)
    # 4 sepatu rel (slipper shoes) duduk di rel Z=±0.62, Y=0.21 (-0.13 dari chassis 0.34)
    for sx in (-1.10, 1.10):
        for sz in (-0.62, 0.62):
            attach_box(f"Shoe_{sx}_{sz}", (sx, -0.13, sz), (0.38, 0.14, 0.16), m_dark, col, chassis, bevel=0.01)

    # Rangka utama panjang 3.35 m
    attach_box("Sled_FrameBeamL", (0.0, -0.02, -0.58), (3.30, 0.14, 0.12), m_steel, col, chassis)
    attach_box("Sled_FrameBeamR", (0.0, -0.02, 0.58), (3.30, 0.14, 0.12), m_steel, col, chassis)
    for cx in (-1.35, -0.45, 0.45, 1.35):
        attach_box(f"Sled_Cross_{cx}", (cx, -0.02, 0.0), (0.14, 0.12, 1.24), m_steel, col, chassis)

    # Bodi aerodinamis depan & kokpit kursi bucket (sekitar X = +0.55)
    attach_box("Sled_NoseCone", (1.38, 0.22, 0.0), (0.76, 0.36, 0.86), m_red, col, chassis, rot_three=(0, 0, -0.22), bevel=0.05)
    attach_box("Sled_CockpitFloor", (0.52, 0.08, 0.0), (1.15, 0.10, 0.92), m_white, col, chassis)
    attach_box("Sled_SeatBack", (0.12, 0.44, 0.0), (0.16, 0.68, 0.62), m_dark, col, chassis, rot_three=(0, 0, 0.12))
    attach_box("Sled_SideSkirtS", (0.48, 0.22, 0.52), (1.45, 0.26, 0.08), m_white, col, chassis)
    attach_box("Sled_SideSkirtN", (0.48, 0.22, -0.52), (1.45, 0.26, 0.08), m_white, col, chassis)
    attach_sign("Sled_BadgeS", (0.50, 0.22, 0.57), 1.02, 0.24, m_sign, col, m_dark, chassis, face="+Z")

    # Pipa sangkar rollbar pelindung di belakang kursi
    attach_cyl("Rollbar_L", (0.06, 0.52, -0.42), 0.04, 0.04, 0.82, m_yellow, col, chassis, segs=10)
    attach_cyl("Rollbar_R", (0.06, 0.52, 0.42), 0.04, 0.04, 0.82, m_yellow, col, chassis, segs=10)
    attach_box("Rollbar_Top", (0.06, 0.92, 0.0), (0.10, 0.08, 0.90), m_yellow, col, chassis)

    # Pengait sabuk 9-tali beranimasi (kiri & kanan depan dada)
    buckleL = make_pivot("Harness_LatchL", (0.45, 0.54, -0.22), col, chassis)
    buckleR = make_pivot("Harness_LatchR", (0.45, 0.54, 0.22), col, chassis)
    attach_box("Strap_L", (0.0, -0.10, 0.04), (0.10, 0.34, 0.09), m_strap, col, buckleL, rot_three=(0.18, 0, 0.25))
    attach_box("Strap_R", (0.0, -0.10, -0.04), (0.10, 0.34, 0.09), m_strap, col, buckleR, rot_three=(-0.18, 0, 0.25))
    attach_box("Buckle_Center", (0.0, -0.22, 0.0), (0.08, 0.10, 0.14), m_yellow, col, buckleR)

    # Panel Speedometer Analog berjarum putar
    attach_sign("Speed_Dial", (0.98, 0.50, 0.0), 0.34, 0.34, m_gauge, col, m_dark, chassis, face="+Z")
    needle = make_pivot("Speed_Needle", (0.98, 0.50, 0.04), col, chassis)
    attach_box("Needle_Arm", (0.0, 0.06, 0.0), (0.025, 0.13, 0.018), m_red, col, needle, bevel=0.004)

    # 9 Tabung Roket (3 baris x 3 kolom di buritan X = -0.85..-1.55) bergetar & nozel kuningan
    rockets_grp = make_pivot("Rocket_Bank9", (-1.02, 0.34, 0.0), col, chassis)
    attach_box("Rocket_Cradle", (0.0, 0.0, 0.0), (1.12, 0.64, 0.78), m_dark, col, rockets_grp)
    for r in range(3):
        for c in range(3):
            ry = (r - 1) * 0.20
            rz = (c - 1) * 0.22
            attach_cyl(f"Rocket_Tube_{r}_{c}", (0.04, ry, rz), 0.082, 0.082, 1.18, m_yellow if (r + c) % 2 == 0 else m_red, col, rockets_grp, segs=12, rot_three=(0, 0, math.pi / 2))
            attach_cyl(f"Rocket_Noz_{r}_{c}", (-0.64, ry, rz), 0.06, 0.095, 0.20, m_copper, col, rockets_grp, segs=12, rot_three=(0, 0, math.pi / 2))

    # 2 Sirip Stabilisator bergetar di belakang atas
    finL = make_pivot("Fin_L", (-1.35, 0.68, -0.44), col, chassis)
    finR = make_pivot("Fin_R", (-1.35, 0.68, 0.44), col, chassis)
    attach_box("Fin_BladeL", (-0.12, 0.24, 0.0), (0.48, 0.48, 0.05), m_red, col, finL, rot_three=(0, 0, 0.25))
    attach_box("Fin_BladeR", (-0.12, 0.24, 0.0), (0.48, 0.48, 0.05), m_red, col, finR, rot_three=(0, 0, 0.25))

    # 2 Bilah Rem Air (Water Scoop Blades) berengsel di kolong tengah-depan (X = 0.25, Y = -0.06, Z = ±0.20)
    scoopL = make_pivot("Scoop_BladeL", (0.25, -0.05, -0.18), col, chassis)
    scoopR = make_pivot("Scoop_BladeR", (0.25, -0.05, 0.18), col, chassis)
    attach_box("Scoop_ArmL", (-0.28, -0.04, 0.0), (0.58, 0.08, 0.14), m_steel, col, scoopL)
    attach_box("Scoop_TipL", (-0.54, -0.10, 0.0), (0.14, 0.16, 0.16), m_yellow, col, scoopL, rot_three=(0, 0, -0.35))
    attach_box("Scoop_ArmR", (-0.28, -0.04, 0.0), (0.58, 0.08, 0.14), m_steel, col, scoopR)
    attach_box("Scoop_TipR", (-0.54, -0.10, 0.0), (0.14, 0.16, 0.16), m_yellow, col, scoopR, rot_three=(0, 0, -0.35))

    # --- ANIMASI FASE 1 (f = 0..58): Mesin bergetar, jarum kecepatan menyapu, pengait menutup ---
    for fr in range(0, 60, 6):
        vib = 0.008 * math.sin(fr * 1.4)
        key_loc(rockets_grp, fr, -1.02 + vib, 0.34 + abs(vib) * 0.5, 0.0)
        key_rot(finL, fr, rx=0.04 * math.sin(fr * 1.2))
        key_rot(finR, fr, rx=-0.04 * math.sin(fr * 1.2))

    key_rot(needle, 0, rz=2.1)
    key_rot(needle, 28, rz=-0.4)
    key_rot(needle, 56, rz=-2.0)

    key_rot(buckleL, 0, rx=-0.35)
    key_rot(buckleL, 20, rx=0.04)
    key_rot(buckleL, 30, rx=0.0)
    key_rot(buckleL, 58, rx=0.0)
    key_rot(buckleR, 0, rx=0.35)
    key_rot(buckleR, 20, rx=-0.04)
    key_rot(buckleR, 30, rx=0.0)
    key_rot(buckleR, 58, rx=0.0)

    # Bilah rem terlipat rata di Fase 1 (0..64), lalu ANTISIPASI + MENGHUJAM KE AIR (65..118)!
    key_rot(scoopL, 0, rz=0.0)
    key_rot(scoopL, 62, rz=0.0)
    key_rot(scoopL, 70, rz=-0.12)   # anticipation naik sedikit sebelum menghujam
    key_rot(scoopL, 84, rz=1.08)    # overshoot terjun 62° ke air!
    key_rot(scoopL, 96, rz=0.96)    # recoil bertahan di posisi optimal 55°
    key_rot(scoopL, 120, rz=0.98)

    key_rot(scoopR, 0, rz=0.0)
    key_rot(scoopR, 62, rz=0.0)
    key_rot(scoopR, 70, rz=-0.12)
    key_rot(scoopR, 84, rz=1.08)
    key_rot(scoopR, 96, rz=0.96)
    key_rot(scoopR, 120, rz=0.98)

    # Chassis menukik depan akibat gaya rem 46G pada f = 76..120!
    key_loc(chassis, 0, 0.0, 0.34, 0.0)
    key_rot(chassis, 0, rz=0.0)
    key_loc(chassis, 64, 0.0, 0.34, 0.0)
    key_rot(chassis, 64, rz=0.015)
    key_rot(chassis, 82, rz=-0.095)  # nose dive tajam saat menabrak palung air!
    key_rot(chassis, 98, rz=-0.045)  # follow-through recoil
    key_rot(chassis, 120, rz=-0.05)

    # Jarum speedometer jatuh tajam 1017 -> 0 km/j saat rem air
    key_rot(needle, 64, rz=-2.0)
    key_rot(needle, 92, rz=2.2)
    key_rot(needle, 120, rz=2.1)

    return export_glb("sonic_wind_sled.glb")


# ==============================================================================
# 2. LAUNCH TOWER GANTRY (120f: sirene 360°, anemometer putar, papan flip, lengan kabel ayun)
# ==============================================================================
def build_launch_tower():
    reset_scene(120)
    M = MaterialLib(TEX_DIR)
    col = make_col("LaunchTower")

    m_yel = M.solid("twr_yel", "#eab308", rough=0.34, metal=0.45)
    m_dark = M.solid("twr_dark", "#1e293b", rough=0.4, metal=0.72)
    m_red = M.solid("twr_red", "#ef4444", rough=0.22, emit="#f87171", emit_s=1.2)
    m_cup = M.solid("twr_cup", "#e2e8f0", rough=0.2, metal=0.9)
    m_cable = M.solid("twr_cable", "#0f172a", rough=0.6)
    m_sign = M.textured("sign_sonic", "sign_sonic.png", (1.0, 1.0), rough=0.3, emit_s=0.25)

    base = make_pivot("Tower_Root", (0, 0, 0), col)
    attach_box("Tower_Foot", (0, 0.14, 0), (1.35, 0.28, 1.35), m_dark, col, base)
    for px in (-0.42, 0.42):
        for pz in (-0.42, 0.42):
            attach_cyl(f"Tower_Leg_{px}_{pz}", (px, 2.25, pz), 0.06, 0.05, 4.3, m_yel, col, base, segs=8)
    for y_ring in (1.2, 2.4, 3.6, 4.3):
        attach_box(f"Tower_Ring_{y_ring}", (0, y_ring, 0), (1.05, 0.10, 1.05), m_yel, col, base)

    # Sirene berputar 360° di puncak
    siren = make_pivot("Tower_SirenPivot", (0, 4.55, 0), col, base)
    attach_cyl("Siren_Post", (0, 0.08, 0), 0.14, 0.12, 0.22, m_dark, col, siren, segs=12)
    attach_box("Siren_LampL", (-0.12, 0.24, 0), (0.18, 0.18, 0.18), m_red, col, siren)
    attach_box("Siren_LampR", (0.12, 0.24, 0), (0.18, 0.18, 0.18), m_red, col, siren)

    # Anemometer 3-mangkok berputar kencang di kanan puncak
    anemo = make_pivot("Tower_AnemoPivot", (0.58, 4.45, 0.35), col, base)
    attach_cyl("Anemo_Hub", (0, 0, 0), 0.04, 0.04, 0.16, m_dark, col, anemo, segs=8)
    for k in range(3):
        ang = k * (math.tau / 3.0)
        cx, cz = math.cos(ang) * 0.28, math.sin(ang) * 0.28
        attach_box(f"Anemo_Arm_{k}", (cx * 0.5, 0.04, cz * 0.5), (0.28, 0.025, 0.025), m_cup, col, anemo, rot_three=(0, -ang, 0))
        attach_sph(f"Anemo_Cup_{k}", (cx, 0.04, cz), 0.075, m_cup, col, anemo, sub=1)

    # Papan flip countdown di tengah menara
    flip_board = make_pivot("Tower_FlipBoard", (0, 2.95, 0.56), col, base)
    attach_sign("Flip_Panel", (0, 0, 0), 1.05, 0.52, m_sign, col, m_dark, flip_board, face="+Z")

    # 2 Lengan Kabel Umbilikal mengayun menjauh & memantul ke depan/kanan
    armU = make_pivot("Umbilical_Upper", (0, 2.15, 0.45), col, base)
    attach_box("Umbil_BoomU", (0, -0.05, 0.55), (0.12, 0.12, 1.15), m_cable, col, armU)
    attach_box("Umbil_ClampU", (0, -0.05, 1.12), (0.24, 0.20, 0.18), m_red, col, armU)

    armL = make_pivot("Umbilical_Lower", (0, 1.35, 0.45), col, base)
    attach_box("Umbil_BoomL", (0, -0.05, 0.50), (0.11, 0.11, 1.05), m_cable, col, armL)
    attach_box("Umbil_ClampL", (0, -0.05, 1.02), (0.22, 0.18, 0.16), m_yel, col, armL)

    # Animasi 0..120f
    key_rot(siren, 0, ry=0.0)
    key_rot(siren, 60, ry=math.pi)
    key_rot(siren, 120, ry=math.tau)

    key_rot(anemo, 0, ry=0.0)
    key_rot(anemo, 60, ry=math.tau)
    key_rot(anemo, 120, ry=2 * math.tau)

    key_rot(flip_board, 0, rx=0.0)
    key_rot(flip_board, 24, rx=-0.35)
    key_rot(flip_board, 48, rx=0.25)
    key_rot(flip_board, 72, rx=-0.12)
    key_rot(flip_board, 120, rx=0.0)

    for (arm, shift) in ((armU, 0), (armL, 6)):
        key_rot(arm, 0, ry=0.0)
        key_rot(arm, 22 + shift, ry=-0.18)    # anticipation tarik sedikit
        key_rot(arm, 52 + shift, ry=1.18)     # lepas mengayun jauh!
        key_rot(arm, 76 + shift, ry=0.92)     # recoil memantul
        key_rot(arm, 102 + shift, ry=0.20)
        key_rot(arm, 120, ry=0.0)

    return export_glb("launch_tower.glb")


# ==============================================================================
# 3. BLAST GATE REL (90f: palang rel turun memantul + lonceng + lampu kuning)
# ==============================================================================
def build_blast_gate():
    reset_scene(90)
    M = MaterialLib(TEX_DIR)
    col = make_col("BlastGate")

    m_post = M.solid("gate_post", "#334155", rough=0.35, metal=0.78)
    m_haz = M.textured("hazard_stripe", "hazard_stripe.png", (3.0, 1.0), rough=0.45)
    m_brass = M.solid("gate_brass", "#f59e0b", rough=0.18, metal=0.92)
    m_amber = M.solid("gate_amber", "#fbbf24", rough=0.2, emit="#f59e0b", emit_s=1.3)

    root = make_pivot("Gate_Root", (0, 0, 0), col)
    attach_box("Gate_Base", (0, 0.14, 0), (0.48, 0.28, 0.48), m_post, col, root)
    attach_cyl("Gate_Column", (0, 1.15, 0), 0.10, 0.08, 2.05, m_post, col, root, segs=12)

    # Palang bergaris hitam-kuning berengsel Z -> mengayun turun menutup rel along Z
    arm = make_pivot("Gate_ArmPivot", (0, 1.05, 0.08), col, root)
    attach_box("Gate_Counterweight", (0, 0.0, -0.35), (0.14, 0.22, 0.45), m_post, col, arm)
    attach_box("Gate_Beam", (0, 0.0, 1.05), (0.08, 0.14, 2.15), m_haz, col, arm)

    # Lonceng peringatan di puncak
    attach_cyl("Bell_Dome", (0, 2.28, 0), 0.16, 0.06, 0.18, m_brass, col, root, segs=14)
    clapper = make_pivot("Bell_Clapper", (0, 2.22, 0), col, root)
    attach_sph("Bell_Ball", (0, -0.14, 0.06), 0.055, m_brass, col, clapper, sub=1)

    # Lampu kuning putar & roda gigi penggerak palang
    beacon = make_pivot("Gate_Beacon", (0, 2.46, 0), col, root)
    attach_box("Beacon_Bulb", (0.08, 0.0, 0), (0.15, 0.18, 0.15), m_amber, col, beacon)
    gear = make_pivot("Gate_Gear", (0.12, 1.05, 0.08), col, root)
    attach_cyl("Gear_Hub", (0, 0, 0), 0.16, 0.16, 0.06, m_brass, col, gear, segs=12, rot_three=(0, 0, math.pi / 2))
    attach_box("Gear_Cross1", (0.02, 0, 0), (0.04, 0.36, 0.06), m_post, col, gear, bevel=0.0)
    attach_box("Gear_Cross2", (0.02, 0, 0), (0.04, 0.06, 0.36), m_post, col, gear, bevel=0.0)

    # Palang turun 72° -> 0° dengan 2 pantulan
    key_rot(arm, 0, rx=-1.26)
    key_rot(arm, 10, rx=-1.32)   # anticipation naik sedikit
    key_rot(arm, 32, rx=0.05)    # menghantam dasar sedikit lewat
    key_rot(arm, 46, rx=-0.16)   # pantul 1
    key_rot(arm, 60, rx=0.02)
    key_rot(arm, 72, rx=-0.06)   # pantul 2
    key_rot(arm, 90, rx=0.0)

    key_rot(gear, 0, rx=0.0)
    key_rot(gear, 32, rx=-3.2)
    key_rot(gear, 60, rx=-2.9)
    key_rot(gear, 90, rx=-3.1)

    # Clapper bergetar cepat & beacon berputar
    for fr in range(0, 91, 9):
        key_rot(clapper, fr, rz=0.55 if (fr // 9) % 2 == 0 else -0.55)
    key_rot(beacon, 0, ry=0.0)
    key_rot(beacon, 45, ry=math.pi)
    key_rot(beacon, 90, ry=math.tau)

    return export_glb("blast_gate.glb")


# ==============================================================================
# 4. LEVER CONSOLE (90f: tuas ditarik + jarum G-force ke 46G + gulungan pita + sakelar)
# ==============================================================================
def build_lever_console():
    reset_scene(90)
    M = MaterialLib(TEX_DIR)
    col = make_col("LeverConsole")

    m_desk = M.solid("con_desk", "#334155", rough=0.45, metal=0.55)
    m_top = M.solid("con_top", "#475569", rough=0.35, metal=0.65)
    m_red = M.solid("con_red", "#dc2626", rough=0.28)
    m_chrome = M.solid("con_chr", "#e2e8f0", rough=0.16, metal=0.92)
    m_dark = M.solid("con_dark", "#0f172a", rough=0.4)
    m_reel = M.solid("con_reel", "#94a3b8", rough=0.25, metal=0.82)
    m_g = M.textured("gauge_gforce", "gauge_gforce.png", (1.0, 1.0), rough=0.25, emit_s=0.35)

    root = make_pivot("Console_Root", (0, 0, 0), col)
    attach_box("Console_Body", (0, 0.44, 0), (1.42, 0.88, 0.78), m_desk, col, root)
    attach_box("Console_Slant", (0, 0.96, -0.10), (1.36, 0.24, 0.52), m_top, col, root, rot_three=(0.32, 0, 0))

    # Tuas merah besar
    lever = make_pivot("Ignition_Lever", (-0.36, 0.95, 0.16), col, root)
    attach_cyl("Lever_Stick", (0, 0.24, 0), 0.032, 0.032, 0.48, m_chrome, col, lever, segs=10)
    attach_sph("Lever_Knob", (0, 0.48, 0), 0.085, m_red, col, lever, sub=2)

    # Meteran G-Force berjarum putar
    attach_sign("GForce_Dial", (0.28, 1.18, -0.20), 0.48, 0.48, m_g, col, m_dark, root, face="+Z")
    g_needle = make_pivot("GForce_Needle", (0.28, 1.18, -0.14), col, root)
    attach_box("GNeedle_Bar", (0, 0.08, 0), (0.025, 0.17, 0.02), m_red, col, g_needle, bevel=0.004)

    # 2 Gulungan pita telemetri & 3 sakelar kecil
    reelL = make_pivot("Tape_ReelL", (-0.08, 1.08, -0.22), col, root)
    reelR = make_pivot("Tape_ReelR", (-0.08, 1.08, 0.08), col, root)
    attach_cyl("Reel_DiscL", (0, 0, 0), 0.13, 0.13, 0.05, m_reel, col, reelL, segs=14, rot_three=(math.pi / 2, 0, 0))
    attach_box("Reel_BarL", (0, 0, 0.03), (0.22, 0.03, 0.02), m_dark, col, reelL, bevel=0.0)
    attach_cyl("Reel_DiscR", (0, 0, 0), 0.13, 0.13, 0.05, m_reel, col, reelR, segs=14, rot_three=(math.pi / 2, 0, 0))
    attach_box("Reel_BarR", (0, 0, 0.03), (0.22, 0.03, 0.02), m_dark, col, reelR, bevel=0.0)

    switches = []
    for i in range(3):
        sw = make_pivot(f"Toggle_{i}", (0.04 + i * 0.14, 0.94, 0.18), col, root)
        attach_cyl(f"Sw_Rod_{i}", (0, 0.05, 0), 0.015, 0.015, 0.10, m_chrome, col, sw, segs=8)
        switches.append(sw)

    # Animasi 0..90f: sakelar naik -> tuas merah ditarik keras -> jarum G melonjak ke 46 G!
    for i, sw in enumerate(switches):
        key_rot(sw, 0, rx=-0.55)
        key_rot(sw, 8 + i * 5, rx=-0.55)
        key_rot(sw, 15 + i * 5, rx=0.55)
        key_rot(sw, 90, rx=0.55)

    key_rot(lever, 0, rx=-0.72)
    key_rot(lever, 20, rx=-0.82)   # anticipation tarik ke belakang
    key_rot(lever, 34, rx=0.88)    # hentak ke depan melewati target
    key_rot(lever, 46, rx=0.72)    # recoil mantap
    key_rot(lever, 90, rx=0.74)

    key_rot(g_needle, 0, rz=2.1)
    key_rot(g_needle, 28, rz=1.9)
    key_rot(g_needle, 50, rz=-2.25)  # tembus zona merah 46 G!
    key_rot(g_needle, 62, rz=-1.95)
    key_rot(g_needle, 90, rz=-2.10)

    for r in (reelL, reelR):
        key_rot(r, 0, rz=0.0)
        key_rot(r, 45, rz=math.pi)
        key_rot(r, 90, rz=math.tau)

    return export_glb("lever_console.glb")


# ==============================================================================
# 5. CRASH DUMMY RIG (90f: kereta mini menabrak stopper -> boneka uji hancur terpental!)
# ==============================================================================
def build_crash_dummy_rig():
    reset_scene(90)
    M = MaterialLib(TEX_DIR)
    col = make_col("CrashDummyRig")

    m_metal = M.solid("cd_metal", "#475569", rough=0.35, metal=0.78)
    m_red = M.solid("cd_stop", "#dc2626", rough=0.35)
    m_yel = M.solid("cd_yel", "#facc15", rough=0.35)
    m_blk = M.solid("cd_blk", "#18181b", rough=0.45)
    m_torso = M.textured("dummy_torso", "dummy_torso.png", (1.0, 1.0), rough=0.4)

    root = make_pivot("DummyRig_Root", (0, 0, 0), col)
    # Penahan rel statis (Stopper) di X = +0.95
    attach_box("Stopper_Block", (0.95, 0.42, 0.0), (0.36, 0.65, 1.38), m_red, col, root, bevel=0.03)
    attach_box("Mini_Track", (0.0, 0.14, 0.0), (2.6, 0.10, 0.92), m_metal, col, root)

    # Kereta mini bergerak dari X = -0.85 -> menabrak X = +0.42 di f = 22!
    mini_sled = make_pivot("Mini_Sled", (-0.85, 0.28, 0.0), col, root)
    attach_box("Mini_Deck", (0, 0, 0), (0.76, 0.16, 0.72), m_metal, col, mini_sled)
    attach_box("Mini_Seat", (-0.15, 0.34, 0), (0.14, 0.52, 0.46), m_blk, col, mini_sled)

    # Bagian boneka uji yang ikut duduk di f=0..22 lalu terpental bercerai-berai f=22..84!
    pelvis = make_pivot("Dummy_Pelvis", (0.05, 0.22, 0), col, mini_sled)
    attach_box("Dummy_Waist", (0, 0, 0), (0.24, 0.18, 0.30), m_blk, col, pelvis)

    torso = make_pivot("Dummy_Torso", (0.05, 0.48, 0), col, mini_sled)
    attach_box("Dummy_Chest", (0, 0, 0), (0.26, 0.42, 0.36), m_yel, col, torso)
    attach_sign("Dummy_TargetFront", (0.14, 0, 0), 0.32, 0.32, m_torso, col, m_blk, torso, face="+X")

    head = make_pivot("Dummy_Head", (0.06, 0.86, 0), col, mini_sled)
    attach_sph("Dummy_Skull", (0, 0, 0), 0.17, m_yel, col, head, sub=2)
    attach_box("Dummy_HeadBand", (0, 0.02, 0), (0.35, 0.06, 0.35), m_blk, col, head, bevel=0.0)

    armL = make_pivot("Dummy_ArmL", (0.06, 0.56, -0.24), col, mini_sled)
    attach_box("Dummy_LimbL", (0.18, -0.12, 0), (0.42, 0.11, 0.11), m_yel, col, armL, rot_three=(0, 0, -0.45))

    armR = make_pivot("Dummy_ArmR", (0.06, 0.56, 0.24), col, mini_sled)
    attach_box("Dummy_LimbR", (0.18, -0.12, 0), (0.42, 0.11, 0.11), m_yel, col, armR, rot_three=(0, 0, -0.45))

    # Animasi kereta melaju & menabrak
    key_loc(mini_sled, 0, -0.85, 0.28, 0.0)
    key_loc(mini_sled, 22, 0.42, 0.28, 0.0)    # BENTURAN!
    key_loc(mini_sled, 30, 0.32, 0.28, 0.0)    # sled memantul mundur
    key_loc(mini_sled, 90, 0.34, 0.28, 0.0)

    # Boneka utuh sampai f=21 -> bercerai-berai & memantul di f=22..84!
    parts = [
        (head,   (0.06, 0.86, 0.0),  (0.75, 1.35, -0.18), (1.35, -0.02, -0.35), (2.4, 1.8, 5.2)),
        (torso,  (0.05, 0.48, 0.0),  (0.60, 0.95, 0.05),  (1.05, 0.04, 0.12),  (-1.8, 0.6, 3.6)),
        (armL,   (0.06, 0.56, -0.24),(0.72, 1.15, -0.58), (1.18, -0.12, -0.85), (3.5, -2.1, 4.0)),
        (armR,   (0.06, 0.56, 0.24), (0.68, 1.08, 0.55),  (1.12, -0.10, 0.82),  (-3.0, 2.4, 4.2)),
        (pelvis, (0.05, 0.22, 0.0),  (0.42, 0.52, 0.0),   (0.68, -0.04, 0.04),  (0.8, 0.4, 2.0)),
    ]
    for obj, p0, p_arc, p_land, r_end in parts:
        key_loc(obj, 0, *p0)
        key_rot(obj, 0, 0, 0, 0)
        key_loc(obj, 21, *p0)
        key_rot(obj, 21, 0, 0, 0)
        key_loc(obj, 36, *p_arc)
        key_rot(obj, 36, r_end[0] * 0.45, r_end[1] * 0.45, r_end[2] * 0.45)
        key_loc(obj, 54, *p_land)
        key_rot(obj, 54, *r_end)
        # Pantul kecil kedua di rel lalu diam
        key_loc(obj, 64, p_land[0] + 0.08, p_land[1] + 0.14, p_land[2] * 1.06)
        key_loc(obj, 76, p_land[0] + 0.14, p_land[1], p_land[2] * 1.10)
        key_loc(obj, 90, p_land[0] + 0.14, p_land[1], p_land[2] * 1.10)
        key_rot(obj, 90, *r_end)

    return export_glb("crash_dummy_rig.glb")


# ==============================================================================
# 6. ANALOGY EGG RIG (120f: pendulum ganda -> kiri pecah belah, kanan dibungkus sabuk utuh!)
# ==============================================================================
def build_analogy_egg_rig():
    reset_scene(120)
    M = MaterialLib(TEX_DIR)
    col = make_col("AnalogyEggRig")

    m_steel = M.solid("egg_steel", "#334155", rough=0.28, metal=0.82)
    m_hammer = M.solid("egg_ham", "#ef4444", rough=0.30, metal=0.45)
    m_egg_l = M.solid("egg_shell_l", "#fef3c7", rough=0.38)
    m_egg_r = M.solid("egg_shell_r", "#fde68a", rough=0.34)
    m_yolk = M.solid("egg_yolk", "#f59e0b", rough=0.14, emit="#fbbf24", emit_s=0.35)
    m_web = M.solid("egg_webbing", "#0284c7", rough=0.42)
    m_ok = M.solid("egg_ok", "#22c55e", rough=0.25, emit="#4ade80", emit_s=0.45)

    root = make_pivot("EggRig_Root", (0, 0, 0), col)
    # Rangka baja test bench (duduk di atas meja y = 0)
    attach_box("Egg_BasePlate", (0, 0.04, 0), (2.20, 0.08, 0.86), m_steel, col, root)
    attach_cyl("Egg_PostL", (-0.98, 0.56, 0), 0.045, 0.045, 1.04, m_steel, col, root, segs=10)
    attach_cyl("Egg_PostM", (0.0, 0.56, 0), 0.045, 0.045, 1.04, m_steel, col, root, segs=10)
    attach_cyl("Egg_PostR", (0.98, 0.56, 0), 0.045, 0.045, 1.04, m_steel, col, root, segs=10)
    attach_box("Egg_TopBeam", (0, 1.08, 0), (2.06, 0.09, 0.14), m_steel, col, root)

    # Palu pendulum KIRI & KANAN berayun menghantam bersamaan di f=34
    hamL = make_pivot("Pendulum_HammerL", (-0.54, 1.05, 0.0), col, root)
    attach_cyl("Ham_RodL", (0, -0.34, 0), 0.025, 0.025, 0.68, m_steel, col, hamL, segs=8)
    attach_box("Ham_HeadL", (0, -0.72, 0), (0.18, 0.22, 0.22), m_hammer, col, hamL, bevel=0.02)

    hamR = make_pivot("Pendulum_HammerR", (0.54, 1.05, 0.0), col, root)
    attach_cyl("Ham_RodR", (0, -0.34, 0), 0.025, 0.025, 0.68, m_steel, col, hamR, segs=8)
    attach_box("Ham_HeadR", (0, -0.72, 0), (0.18, 0.22, 0.22), m_hammer, col, hamR, bevel=0.02)

    # SISI KIRI (TANPA SABUK): Telur kiri X = -0.46 terbelah jadi 2 cangkang + kuning telur meleleh!
    attach_box("Stand_L", (-0.46, 0.12, 0), (0.28, 0.08, 0.28), m_steel, col, root)
    shellL_bot = make_pivot("EggL_BottomHalf", (-0.46, 0.30, 0.0), col, root)
    attach_sph("Shell_L_A", (0, -0.04, 0), 0.15, m_egg_l, col, shellL_bot, scale_three=(0.95, 0.85, 0.95), sub=2)
    shellL_top = make_pivot("EggL_TopHalf", (-0.46, 0.42, 0.0), col, root)
    attach_sph("Shell_L_B", (0, 0.04, 0), 0.14, m_egg_l, col, shellL_top, scale_three=(0.92, 0.85, 0.92), sub=2)
    yolkL = make_pivot("EggL_YolkSplat", (-0.46, 0.16, 0.08), col, root)
    attach_sph("Yolk_Blob", (0, 0, 0), 0.13, m_yolk, col, yolkL, scale_three=(1.35, 0.25, 1.25), sub=2)

    # SISI KANAN (DIBUNGKUS JARING SABUK BIRU): Telur kanan X = +0.46 menyerap benturan & memantul UTUH!
    attach_box("Stand_R", (0.46, 0.12, 0), (0.28, 0.08, 0.28), m_ok, col, root)
    eggR_grp = make_pivot("EggR_WebbedAssembly", (0.46, 0.36, 0.0), col, root)
    attach_sph("Egg_R_Whole", (0, 0, 0), 0.16, m_egg_r, col, eggR_grp, scale_three=(0.95, 1.28, 0.95), sub=2)
    # 3 tali jaring sabuk biru silang menyelimuti telur kanan
    attach_box("Web_Band1", (0, 0.02, 0), (0.34, 0.05, 0.34), m_web, col, eggR_grp, rot_three=(0.35, 0, 0.45), bevel=0.01)
    attach_box("Web_Band2", (0, 0.02, 0), (0.34, 0.05, 0.34), m_web, col, eggR_grp, rot_three=(-0.35, 0, -0.45), bevel=0.01)
    attach_box("Web_Belt", (0, -0.05, 0), (0.35, 0.055, 0.35), m_web, col, eggR_grp, bevel=0.01)

    # Ayunan palu kembar (di sumbu X -> ayun ke samping? Agar menghantam dari belakang/depan atau ke dalam, ayun sepanjang Z atau X: mari ayun along Z / rx!)
    for h in (hamL, hamR):
        key_rot(h, 0, rx=0.0)
        key_rot(h, 18, rx=-1.18)   # anticipation angkat jauh ke belakang (-Z)
        key_rot(h, 34, rx=0.02)    # HANTAM TELUR bersamaan di f = 34!
        key_rot(h, 46, rx=-0.38)   # memantul balik
        key_rot(h, 64, rx=-0.12)
        key_rot(h, 120, rx=-0.08)

    # Kiri pecah saat f=34! Yolk membesar di dasar f=34..60
    key_loc(shellL_bot, 0, -0.46, 0.30, 0.0)
    key_loc(shellL_bot, 33, -0.46, 0.30, 0.0)
    key_loc(shellL_bot, 52, -0.68, 0.16, 0.16)
    key_rot(shellL_bot, 52, rx=0.5, rz=1.1)
    key_loc(shellL_bot, 120, -0.70, 0.16, 0.18)

    key_loc(shellL_top, 0, -0.46, 0.42, 0.0)
    key_loc(shellL_top, 33, -0.46, 0.42, 0.0)
    key_loc(shellL_top, 56, -0.26, 0.18, 0.24)
    key_rot(shellL_top, 56, rx=-0.8, rz=-1.4)
    key_loc(shellL_top, 120, -0.25, 0.18, 0.26)

    key_scale(yolkL, 0, 0.05, 0.05, 0.05)
    key_scale(yolkL, 33, 0.05, 0.05, 0.05)
    key_scale(yolkL, 48, 1.35, 1.0, 1.35)
    key_scale(yolkL, 120, 1.45, 1.0, 1.45)

    # Kanan ditahan jaring biru: memegas ke depan +Z sedikit lalu memantul utuh gembira!
    key_loc(eggR_grp, 0, 0.46, 0.36, 0.0)
    key_rot(eggR_grp, 0, rx=0.0)
    key_scale(eggR_grp, 0, 1.0, 1.0, 1.0)

    key_loc(eggR_grp, 33, 0.46, 0.36, 0.0)
    key_loc(eggR_grp, 40, 0.46, 0.34, 0.14)    # terdorong elastis ditahan tali
    key_rot(eggR_grp, 40, rx=0.22)
    key_scale(eggR_grp, 40, 1.12, 0.88, 1.12)  # squash sedikit saat menahan hentakan

    key_loc(eggR_grp, 54, 0.46, 0.46, -0.02)   # memantul naik utuh!
    key_rot(eggR_grp, 54, rx=-0.12)
    key_scale(eggR_grp, 54, 0.94, 1.08, 0.94)

    key_loc(eggR_grp, 70, 0.46, 0.36, 0.0)
    key_rot(eggR_grp, 70, rx=0.0)
    key_scale(eggR_grp, 70, 1.0, 1.0, 1.0)
    key_loc(eggR_grp, 120, 0.46, 0.36, 0.0)

    return export_glb("analogy_egg_rig.glb")


# ==============================================================================
# 7. VINTAGE CAR 1954 (120f: roda putar, bodi memantul, pintu buka, 3 sabuk merah mengunci!)
# ==============================================================================
def build_vintage_car_1954():
    reset_scene(120)
    M = MaterialLib(TEX_DIR)
    col = make_col("VintageCar1954")

    m_teal = M.solid("car_teal", "#0d9488", rough=0.24, metal=0.42)
    m_cream = M.solid("car_cream", "#fef3c7", rough=0.32, metal=0.18)
    m_chr = M.solid("car_chr", "#e2e8f0", rough=0.14, metal=0.94)
    m_tire = M.solid("car_tire", "#18181b", rough=0.82)
    m_seat = M.solid("car_seat", "#9a3412", rough=0.65)
    m_belt = M.solid("car_belt3", "#ef4444", rough=0.38, emit="#dc2626", emit_s=0.35)
    m_head = M.solid("car_headlamp", "#fef08a", rough=0.15, emit="#fef08a", emit_s=1.4)

    root = make_pivot("Car_Root", (0, 0, 0), col)
    body = make_pivot("Car_BodyPivot", (0, 0.56, 0), col, root)

    # Sasis coupe 1954 terbuka atap sebagian agar tokoh & 3 sabuk pengaman terlihat jelas!
    attach_box("Car_Lower", (0.0, 0.06, 0.0), (3.55, 0.52, 1.48), m_teal, col, body, bevel=0.06)
    attach_box("Car_Hood", (1.05, 0.34, 0.0), (1.35, 0.24, 1.42), m_cream, col, body, bevel=0.05)
    attach_box("Car_Trunk", (-1.15, 0.34, 0.0), (1.05, 0.24, 1.42), m_cream, col, body, bevel=0.05)
    attach_box("Car_BumperF", (1.82, -0.06, 0.0), (0.16, 0.16, 1.56), m_chr, col, body, bevel=0.03)
    attach_box("Car_BumperR", (-1.82, -0.06, 0.0), (0.16, 0.16, 1.56), m_chr, col, body, bevel=0.03)
    attach_box("Car_Windshield", (0.48, 0.64, 0.0), (0.10, 0.42, 1.38), m_chr, col, body, rot_three=(0, 0, 0.22))
    attach_box("Car_SeatBack", (-0.42, 0.48, 0.0), (0.20, 0.56, 1.18), m_seat, col, body)
    attach_cyl("Car_HeadL", (1.76, 0.14, -0.52), 0.11, 0.11, 0.08, m_head, col, body, segs=12, rot_three=(0, 0, math.pi / 2))
    attach_cyl("Car_HeadR", (1.76, 0.14, 0.52), 0.11, 0.11, 0.08, m_head, col, body, segs=12, rot_three=(0, 0, math.pi / 2))

    # Setir beranimasi
    steer = make_pivot("Car_Steering", (0.26, 0.56, 0.32), col, body)
    attach_cyl("Steer_Rim", (0, 0, 0), 0.18, 0.18, 0.04, m_cream, col, steer, segs=14, rot_three=(0, 0, 0.95))

    # Pintu sisi depan (+Z) berengsel di X=+0.38 sehingga ayun terbuka keluar!
    door = make_pivot("Car_DoorFront", (0.38, 0.10, 0.74), col, body)
    attach_box("Door_Panel", (-0.42, 0.0, 0.0), (0.84, 0.48, 0.09), m_teal, col, door)

    # 3 SABUK PENGAMAN MERAH TEBAL yang memanjang mengunci driver di kabin (-0.12..+0.25)!
    belts = []
    for k, (by, rot_z) in enumerate(((0.46, 0.28), (0.36, -0.28), (0.26, 0.0))):
        bp = make_pivot(f"Seatbelt_{k}", (-0.18, by, 0.0), col, body)
        attach_box(f"BeltStrap_{k}", (0.14, 0.0, 0.24), (0.08, 0.09, 0.68), m_belt, col, bp, rot_three=(0, 0, rot_z))
        attach_box(f"BeltBuckle_{k}", (0.16, 0.0, 0.26), (0.11, 0.12, 0.12), m_chr, col, bp)
        belts.append(bp)

    # 4 Roda ban + velg krom
    wheels = []
    for wx in (-1.12, 1.12):
        for wz in (-0.78, 0.78):
            wp = make_pivot(f"Wheel_{wx}_{wz}", (wx, 0.34, wz), col, root)
            attach_cyl(f"Tire_{wx}_{wz}", (0, 0, 0), 0.34, 0.34, 0.20, m_tire, col, wp, segs=16, rot_three=(math.pi / 2, 0, 0))
            attach_cyl(f"Hub_{wx}_{wz}", (0, 0, 0.02 if wz > 0 else -0.02), 0.18, 0.18, 0.21, m_chr, col, wp, segs=12, rot_three=(math.pi / 2, 0, 0))
            attach_box(f"Spoke_{wx}_{wz}", (0, 0, 0.04 if wz > 0 else -0.04), (0.28, 0.05, 0.19), m_teal, col, wp, bevel=0.0)
            wheels.append(wp)

    # Animasi 0..120f
    for w in wheels:
        key_rot(w, 0, rz=0.0)
        key_rot(w, 25, rz=-math.pi)
        key_rot(w, 50, rz=-math.tau)
        key_rot(w, 120, rz=-math.tau)

    # Suspensi memantul saat berhenti f=45 dan saat Rival melompat masuk f=72
    key_loc(body, 0, 0, 0.56, 0)
    key_rot(body, 0, rz=0.0)
    key_loc(body, 45, 0, 0.52, 0)
    key_rot(body, 45, rz=-0.045)
    key_loc(body, 58, 0, 0.58, 0)
    key_rot(body, 58, rz=0.015)
    key_loc(body, 74, 0, 0.49, 0)    # terhentak turun saat orang melompat duduk!
    key_rot(body, 74, rx=0.04, rz=-0.02)
    key_loc(body, 90, 0, 0.56, 0)
    key_rot(body, 90, rx=0.0, rz=0.0)
    key_loc(body, 120, 0, 0.56, 0)

    # Pintu terbuka lebar lalu menutup saat 3 sabuk mengunci!
    key_rot(door, 0, ry=0.0)
    key_rot(door, 28, ry=0.0)
    key_rot(door, 48, ry=-1.15)
    key_rot(door, 72, ry=-1.15)
    key_rot(door, 88, ry=0.0)
    key_rot(door, 120, ry=0.0)

    # 3 sabuk merah tersembunyi -> melesat mengunci satu per satu di f=78..112!
    for k, bp in enumerate(belts):
        t_on = 76 + k * 9
        key_scale(bp, 0, 0.05, 0.05, 0.05)
        key_scale(bp, t_on, 0.05, 0.05, 0.05)
        key_scale(bp, t_on + 8, 1.12, 1.12, 1.12)   # overshoot pop!
        key_scale(bp, t_on + 14, 1.0, 1.0, 1.0)
        key_scale(bp, 120, 1.0, 1.0, 1.0)

    for fr in (0, 74, 86, 102, 120):
        key_rot(steer, fr, rx=0.08 * math.sin(fr))

    return export_glb("vintage_car_1954.glb")


def main():
    build_sonic_wind_sled()
    build_launch_tower()
    build_blast_gate()
    build_lever_console()
    build_crash_dummy_rig()
    build_analogy_egg_rig()
    build_vintage_car_1954()
    print("Semua 7 aset Blender 60 fps beranimasi selesai dibuat di:", OUT_DIR)


if __name__ == "__main__":
    main()

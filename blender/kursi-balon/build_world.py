"""Membangun dunia 3D vertikal-horizontal terhubung penuh di Blender 4.x -> GLB:
"TERBANG 4.900 M PAKAI KURSI TAMAN" (Lawnchair Larry, California 1982).

Arsitektur 1 Dunia Menerus (nol skip-skip):
  1) Halaman Belakang San Pedro, California (X: -8..+10, Y: 0):
     Rumah bungalow California, pagar kayu, pohon palem 8m, Jeep retro + bumper jangkar,
     tabung helium, meja piknik, papan "HELIUM CUACA".
  2) Koridor Langit & 2 Lapisan Awan 3D (X: -6..+52, Y: 17..48):
     Gumpalan awan 3D bergaya Retro mengapit jalur terbang naik-turun.
  3) Jalan Perumahan Long Beach & Tiang Listrik (X: 28..56, Y: 0):
     Aspal + marka kuning, 3 rumah retro (jendela & lampu jalan bernama `LB_Light_*`
     agar bisa langsung padam serentak saat kabel listrik kesangkut!),
     2 tiang listrik kayu + 3 kabel tegangan tinggi, mobil polisi California.
  4) Museum Dirgantara Smithsonian di Ujung Jalan (X: 58..75, Y: 0):
     Fasad kaca (`MuseumFront_*` untuk dissolve mulus saat kamera masuk),
     lantai teraso krem, pesawat bersejarah tergantung di langit-langit,
     podium kaca bersorot emas + tiang beludru + plakat "INSPIRATION I · 1982".

Pakai:
  python3 blender/kursi-balon/textures.py
  blender -b -noaudio --python blender/kursi-balon/build_world.py -- public/models/kursi_balon_world.glb
"""
import math
import os
import sys
import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "blender"))

from common.helpers import (
    MaterialLib,
    bool_cut,
    box3,
    cyl3,
    make_col,
    sign3,
    sph3,
)

TEX_DIR = os.path.join(ROOT, "blender", "tex_kursi_balon")
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_GLB = ARGS[0] if ARGS else os.path.join(ROOT, "public", "models", "kursi_balon_world.glb")
os.makedirs(os.path.dirname(os.path.abspath(OUT_GLB)), exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

_mats = MaterialLib(TEX_DIR)
mat_solid = _mats.solid
mat_tex = _mats.textured

# ---------------------------------------------------------------------------
# Material standar Retro hangat
# ---------------------------------------------------------------------------
M_GRASS = mat_tex("Grass", "rumput.png", (0.32, 0.32), rough=0.92)
M_FENCE = mat_tex("Fence", "pagar_kayu.png", (0.55, 0.55), rough=0.86)
M_STUCCO = mat_tex("Stucco", "stucco.png", (0.4, 0.4), rough=0.88)
M_ASPHALT = mat_tex("Asphalt", "aspal.png", (0.35, 0.35), rough=0.90)
M_TERRAZZO = mat_tex("Terrazzo", "teraso_museum.png", (0.42, 0.42), rough=0.45)

M_SIGN_HELIUM = mat_tex("Sign_Helium", "papan_helium.png", (1, 1), rough=0.55)
M_SIGN_LB = mat_tex("Sign_LB", "papan_jalan_lb.png", (1, 1), rough=0.55)
M_SIGN_MUSEUM = mat_tex("Sign_Museum", "papan_museum.png", (1, 1), rough=0.45)
M_PLAKAT = mat_tex("Sign_Plakat", "plakat_kursi.png", (1, 1), rough=0.40)

M_CONCRETE = mat_solid("Concrete", "#c8c0b4", rough=0.88)
M_ROOF_TERRA = mat_solid("Roof_Terra", "#b8563a", rough=0.82)
M_ROOF_SLATE = mat_solid("Roof_Slate", "#4e5662", rough=0.82)
M_WOOD_DARK = mat_solid("Wood_Dark", "#5e3c24", rough=0.82)
M_WOOD_MID = mat_solid("Wood_Mid", "#8e5a34", rough=0.80)
M_PALM_TRUNK = mat_solid("Palm_Trunk", "#7a5838", rough=0.90)
M_PALM_LEAF = mat_solid("Palm_Leaf", "#3d8242", rough=0.78)
M_BUSH = mat_solid("Bush", "#4a9248", rough=0.84)

M_JEEP_BODY = mat_solid("Jeep_Body", "#4a6c56", rough=0.48, metal=0.25)
M_JEEP_TRIM = mat_solid("Jeep_Trim", "#24282c", rough=0.55, metal=0.4)
M_TIRE = mat_solid("Tire", "#1c1e22", rough=0.92)
M_CHROME = mat_solid("Chrome", "#d8e0e8", rough=0.18, metal=0.88)
M_HELIUM_YEL = mat_solid("Helium_Yellow", "#e2b234", rough=0.35, metal=0.55)
M_HELIUM_TEAL = mat_solid("Helium_Teal", "#2f8c8a", rough=0.35, metal=0.55)
M_GLASS_BLUE = mat_solid("Glass_Blue", "#88c4e4", rough=0.14, metal=0.12)
M_GLASS_WIN = mat_solid("Glass_Win", "#a8d6f0", rough=0.12, metal=0.15)
M_ROAD_YEL = mat_solid("Road_Yellow", "#ecc242", rough=0.80)
M_WIRE = mat_solid("Wire_Black", "#1c1e24", rough=0.50, metal=0.55)
M_STEEL_DARK = mat_solid("Steel_Dark", "#2d3440", rough=0.42, metal=0.65)
M_GOLD = mat_solid("Gold_Brass", "#dfb040", rough=0.25, metal=0.85)
M_VELVET_RED = mat_solid("Velvet_Red", "#b82a2a", rough=0.75)

# Jendela & lampu perumahan Long Beach yang bisa dipadamkan saat kabel korslet!
M_LB_GLOW = mat_solid("LB_Glow", "#ffe28a", rough=0.2, emit="#ffd66b", emit_s=2.2)

# Awan Retro lembut
M_CLOUD_TOP = mat_solid("Cloud_Top", "#fff8ee", rough=0.95)
M_CLOUD_SHADE = mat_solid("Cloud_Shade", "#dce6f4", rough=0.95)

# Mobil Polisi & Museum
M_POL_BLACK = mat_solid("Pol_Black", "#1d222c", rough=0.32, metal=0.35)
M_POL_WHITE = mat_solid("Pol_White", "#f0f2f6", rough=0.32, metal=0.20)
M_SIREN_RED = mat_solid("Siren_Red", "#e83428", rough=0.2, emit="#ff3a28", emit_s=1.8)
M_SIREN_BLUE = mat_solid("Siren_Blue", "#2a7aff", rough=0.2, emit="#3084ff", emit_s=1.8)
M_MUSEUM_WALL = mat_solid("Museum_Wall", "#ece4d4", rough=0.80)
M_MUSEUM_NAVY = mat_solid("Museum_Navy", "#243652", rough=0.70)
M_PODIUM_MARBLE = mat_solid("Podium_Marble", "#f4efe4", rough=0.30, metal=0.08)
M_PLANE_RED = mat_solid("Plane_Red", "#cc3b2e", rough=0.40, metal=0.30)
M_PLANE_CREAM = mat_solid("Plane_Cream", "#f2e6cc", rough=0.45, metal=0.20)


# ---------------------------------------------------------------------------
# Helper objek arsitektur khusus
# ---------------------------------------------------------------------------
def add_palm(name, x, z, h, col):
    segs = 5
    sh = h / segs
    for i in range(segs):
        bend = math.sin((i / segs) * 1.1) * 0.45
        cyl3(f"{name}_t{i}", (x + bend, i * sh + sh / 2, z), 0.22 - i * 0.025, 0.20 - i * 0.025, sh + 0.06, M_PALM_TRUNK, col, segs=10)
    top_x = x + math.sin(1.1) * 0.45
    top_y = h
    for k in range(7):
        ang = (k / 7.0) * math.pi * 2
        fx = top_x + math.cos(ang) * 1.15
        fz = z + math.sin(ang) * 1.15
        box3(f"{name}_f{k}", (fx, top_y - 0.12, fz), (2.2, 0.08, 0.55), M_PALM_LEAF, col, rot=(0.0, -ang, -0.32), bevel=0.02)


def add_cloud(name, x, y, z, scale, col):
    offs = [
        (0.0, 0.0, 0.0, 1.55),
        (-1.45, -0.18, 0.25, 1.15),
        (1.45, -0.15, -0.18, 1.20),
        (-0.65, 0.55, -0.20, 1.05),
        (0.70, 0.48, 0.25, 1.00),
    ]
    for i, (dx, dy, dz, r) in enumerate(offs):
        mat = M_CLOUD_TOP if dy >= 0 else M_CLOUD_SHADE
        sph3(f"{name}_{i}", (x + dx * scale, y + dy * scale, z + dz * scale), r * scale, mat, col, scale=(1.15, 0.72, 0.95), sub=2)


def add_jeep(name, x, z, col):
    """Jeep 1980-an parkir menghadap +X dengan bumper depan di x + 1.65."""
    # Roda
    for idx, (dx, dz) in enumerate([(-1.05, -0.82), (1.05, -0.82), (-1.05, 0.82), (1.05, 0.82)]):
        cyl3(f"{name}_w{idx}", (x + dx, 0.40, z + dz), 0.40, 0.40, 0.28, M_TIRE, col, segs=16, rot=(math.pi / 2, 0, 0))
        cyl3(f"{name}_hub{idx}", (x + dx, 0.40, z + dz + (0.04 if dz > 0 else -0.04)), 0.18, 0.18, 0.24, M_CHROME, col, segs=12, rot=(math.pi / 2, 0, 0))
    # Bodi bawah + kap mesin + kabin
    box3(f"{name}_base", (x, 0.78, z), (3.1, 0.68, 1.58), M_JEEP_BODY, col, bevel=0.04)
    box3(f"{name}_hood", (x + 0.85, 1.08, z), (1.25, 0.36, 1.48), M_JEEP_BODY, col, bevel=0.04)
    box3(f"{name}_cab", (x - 0.55, 1.50, z), (1.65, 0.82, 1.50), M_JEEP_TRIM, col, bevel=0.04)
    box3(f"{name}_wind", (x + 0.28, 1.48, z), (0.08, 0.58, 1.32), M_GLASS_BLUE, col, rot=(0, 0, 0.18), bevel=0.01)
    # Bumper depan + gulungan winch tambang tempat tali jangkar diikat (x + 1.66)
    box3(f"{name}_bumper", (x + 1.66, 0.56, z), (0.18, 0.22, 1.66), M_CHROME, col, bevel=0.02)
    box3(f"{name}_winch_base", (x + 1.66, 0.70, z), (0.24, 0.08, 0.44), M_STEEL_DARK, col, bevel=0.01)
    cyl3(f"{name}_winch_spool", (x + 1.66, 0.80, z), 0.12, 0.12, 0.30, mat_solid("Rope_Spool", "#c85a1c", rough=0.78), col, segs=14, rot=(math.pi / 2, 0, 0))
    # Lampu depan
    for s in (-0.48, 0.48):
        cyl3(f"{name}_hl{s}", (x + 1.56, 0.96, z + s), 0.12, 0.12, 0.08, M_LB_GLOW, col, segs=12, rot=(0, 0, math.pi / 2))


def add_police_car(name, x, z, col, yaw=0.22):
    """Mobil polisi California 1982 hitam-putih dengan lightbar atap."""
    cy, sy = math.cos(yaw), math.sin(yaw)

    def loc(dx, dy, dz):
        return (x + dx * cy + dz * sy, dy, z - dx * sy + dz * cy)

    box3(f"{name}_body", loc(0, 0.62, 0), (3.8, 0.58, 1.65), M_POL_BLACK, col, rot=(0, yaw, 0), bevel=0.05)
    box3(f"{name}_door", loc(-0.05, 0.63, 0), (1.55, 0.59, 1.68), M_POL_WHITE, col, rot=(0, yaw, 0), bevel=0.03)
    box3(f"{name}_cab", loc(-0.15, 1.14, 0), (1.85, 0.56, 1.48), M_POL_WHITE, col, rot=(0, yaw, 0), bevel=0.05)
    box3(f"{name}_glass", loc(-0.15, 1.15, 0), (1.72, 0.40, 1.52), M_GLASS_BLUE, col, rot=(0, yaw, 0), bevel=0.02)
    box3(f"{name}_lbar_r", loc(-0.15, 1.49, -0.34), (0.24, 0.14, 0.48), M_SIREN_RED, col, rot=(0, yaw, 0), bevel=0.02)
    box3(f"{name}_lbar_b", loc(-0.15, 1.49, 0.34), (0.24, 0.14, 0.48), M_SIREN_BLUE, col, rot=(0, yaw, 0), bevel=0.02)
    for idx, (dx, dz) in enumerate([(-1.18, -0.82), (1.18, -0.82), (-1.18, 0.82), (1.18, 0.82)]):
        cyl3(f"{name}_w{idx}", loc(dx, 0.34, dz), 0.34, 0.34, 0.24, M_TIRE, col, segs=14, rot=(math.pi / 2, yaw, 0))


def join_collection_by_material(col, prefix: str):
    """Gabungkan ratusan objek statis per material menjadi sedikit mesh agar render GPU super cepat."""
    buckets = {}
    for obj in list(col.objects):
        if obj.type != "MESH" or not obj.data.materials:
            continue
        mname = obj.data.materials[0].name
        buckets.setdefault(mname, []).append(obj)
    for mname, objs in buckets.items():
        if len(objs) <= 1:
            if objs:
                objs[0].name = f"{prefix}_{mname}"
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].name = f"{prefix}_{mname}"


# ===========================================================================
# 1. ZONA SAN PEDRO — HALAMAN BELAKANG CALIFORNIA 1982 (X: -10..+24)
# ===========================================================================
c_yard = make_col("Z1_SanPedroYard")

# Tanah rumput menyambung dari San Pedro sampai Long Beach (X: -14..+60)
box3("Floor_GroundLawn", (23.0, -0.15, -2.0), (76.0, 0.30, 32.0), M_GRASS, c_yard, bevel=0.0, uv=0.35)
# Teras beton belakang rumah Larry
box3("Floor_Patio", (1.2, 0.02, -3.6), (8.2, 0.06, 5.4), M_CONCRETE, c_yard, bevel=0.01)

# Pagar kayu belakang & kiri halaman
box3("Fence_Back", (1.5, 1.05, -8.5), (16.5, 2.1, 0.18), M_FENCE, c_yard, bevel=0.02)
box3("Fence_Left", (-6.6, 1.05, -2.5), (0.18, 2.1, 12.2), M_FENCE, c_yard, bevel=0.02)
sign3("Sign_Helium", (3.15, 2.05, -8.36), 1.85, 0.68, M_SIGN_HELIUM, c_yard, M_WOOD_DARK, face="+Z")

# Rumah California Larry di belakang-kiri
box3("HouseSP_Body", (-4.2, 1.85, -6.4), (5.2, 3.7, 4.4), M_STUCCO, c_yard, bevel=0.03)
box3("HouseSP_Roof", (-4.2, 4.05, -6.4), (5.8, 0.72, 5.0), M_ROOF_TERRA, c_yard, bevel=0.06)
box3("HouseSP_Win1", (-2.6, 2.05, -4.16), (1.35, 1.05, 0.12), M_GLASS_WIN, c_yard, bevel=0.02)
box3("HouseSP_Win2", (-5.2, 2.05, -4.16), (1.15, 1.05, 0.12), M_GLASS_WIN, c_yard, bevel=0.02)
box3("HouseSP_Awning", (-2.6, 2.75, -3.72), (1.8, 0.12, 0.85), M_ROOF_TERRA, c_yard, rot=(0.3, 0, 0), bevel=0.02)

# Jeep parkir menghadap +X -> bumper winch di X = -0.84, Y = 0.80, Z = -2.8
add_jeep("Jeep_Larry", -2.50, -2.80, c_yard)

# Meja piknik kayu & 3 tabung gas helium
box3("Picnic_Top", (3.85, 0.76, -4.8), (1.75, 0.10, 0.95), M_WOOD_MID, c_yard, bevel=0.02)
box3("Picnic_LegL", (3.25, 0.38, -4.8), (0.14, 0.76, 0.78), M_WOOD_DARK, c_yard, bevel=0.01)
box3("Picnic_LegR", (4.45, 0.38, -4.8), (0.14, 0.76, 0.78), M_WOOD_DARK, c_yard, bevel=0.01)
for idx, (tx, tz, mat) in enumerate([(2.55, -5.6, M_HELIUM_YEL), (3.05, -5.85, M_HELIUM_TEAL), (3.52, -5.65, M_HELIUM_YEL)]):
    cyl3(f"HeliumTank_{idx}", (tx, 0.72, tz), 0.18, 0.18, 1.35, mat, c_yard, segs=16)
    sph3(f"HeliumCap_{idx}", (tx, 1.40, tz), 0.18, mat, c_yard, sub=2)
    cyl3(f"HeliumValve_{idx}", (tx, 1.62, tz), 0.05, 0.05, 0.16, M_CHROME, c_yard, segs=10)

# Pohon palem California tinggi (7.5..9.5m) untuk paralaks vertikal roket!
add_palm("Palm_SP1", -5.2, -1.6, 8.2, c_yard)
add_palm("Palm_SP2", 5.6, -6.6, 9.4, c_yard)
add_palm("Palm_SP3", 8.8, -3.2, 7.6, c_yard)
# Semak taman
for idx, (bx, bz) in enumerate([(-1.2, -7.8), (3.8, -7.9), (6.2, -7.7), (-5.8, -0.2)]):
    sph3(f"Bush_SP{idx}", (bx, 0.42, bz), 0.62, M_BUSH, c_yard, scale=(1.3, 0.85, 1.0), sub=2)


# ===========================================================================
# 2. KORIDOR LANGIT & AWAN 3D BERLAPIS (Y: 14..58, Z: -7..-65)
# ===========================================================================
c_sky = make_col("Z2_SkyClouds")

low_clouds = [
    (-5.5, 18.5, -9.5, 1.6),
    (5.8, 19.5, -10.5, 1.8),
    (-3.2, 22.0, -16.5, 2.1),
    (9.5, 21.0, -9.0, 1.7),
    (16.5, 20.0, -14.0, 2.2),
    (25.0, 19.5, -13.5, 2.0),
    (34.0, 20.5, -11.5, 1.8),
    (46.5, 19.0, -10.8, 1.9),
    (39.0, 22.5, -18.5, 2.3),
    (-8.0, 16.0, -32.0, 3.0),
    (12.0, 17.5, -36.0, 3.2),
    (32.0, 16.5, -34.0, 3.1),
    (52.0, 18.0, -38.0, 3.3),
]
for i, (cx, cy, cz, sc) in enumerate(low_clouds):
    add_cloud(f"CloudLow_{i}", cx, cy, cz, sc, c_sky)

high_clouds = [
    (-2.0, 40.0, -16.0, 2.3),
    (7.5, 42.0, -15.5, 2.2),
    (16.0, 44.5, -22.5, 2.8),
    (24.5, 43.0, -18.0, 2.5),
    (33.5, 41.5, -19.0, 2.6),
    (42.0, 43.5, -17.5, 2.3),
    (-12.0, 34.0, -44.0, 3.6),
    (8.0, 36.0, -48.0, 3.8),
    (28.0, 35.0, -46.0, 3.6),
    (48.0, 37.0, -50.0, 3.8),
    (68.0, 36.0, -48.0, 3.5),
]
for i, (cx, cy, cz, sc) in enumerate(high_clouds):
    add_cloud(f"CloudHigh_{i}", cx, cy, cz, sc, c_sky)

join_collection_by_material(c_sky, "Cloud")


# ===========================================================================
# 3. ZONA LONG BEACH — JALAN PERUMAHAN & TIANG LISTRIK (X: 26..58)
# ===========================================================================
c_lb = make_col("Z3_LongBeach")

# Jalan aspal menerus sampai pintu Museum Smithsonian (X: 26..62)
box3("Floor_RoadLB", (44.0, 0.02, -0.4), (36.0, 0.06, 6.2), M_ASPHALT, c_lb, bevel=0.0, uv=0.32)
box3("Floor_SidewalkBack", (44.0, 0.06, -4.1), (36.0, 0.12, 1.4), M_CONCRETE, c_lb, bevel=0.01)
for i in range(11):
    box3(f"RoadDash_{i}", (28.5 + i * 3.0, 0.06, -0.4), (1.5, 0.01, 0.16), M_ROAD_YEL, c_lb, bevel=0.0)

# 3 Rumah Retro Long Beach di sisi utara jalan (Z = -7.8)
M_STUCCO_PEACH = mat_solid("Stucco_Peach", "#e6b898", rough=0.88)
M_STUCCO_MINT = mat_solid("Stucco_Mint", "#c4d8c8", rough=0.88)
lb_houses = [
    (32.5, M_STUCCO, M_ROOF_TERRA),
    (42.0, M_STUCCO_PEACH, M_ROOF_SLATE),
    (51.2, M_STUCCO_MINT, M_ROOF_TERRA),
]
for idx, (hx, wmat, rmat) in enumerate(lb_houses):
    box3(f"HouseLB_{idx}_Body", (hx, 1.85, -7.8), (6.4, 3.7, 4.4), wmat, c_lb, bevel=0.03)
    box3(f"HouseLB_{idx}_Roof", (hx, 4.05, -7.8), (7.0, 0.72, 5.0), rmat, c_lb, bevel=0.06)
    box3(f"HouseLB_{idx}_Door", (hx, 1.10, -5.56), (1.05, 2.2, 0.12), M_WOOD_DARK, c_lb, bevel=0.02)
    # Jendela menyala (`LB_Light_*` -> padam serentak saat korslet!)
    box3(f"LB_Light_Win_{idx}L", (hx - 1.85, 2.05, -5.55), (1.35, 1.08, 0.12), M_LB_GLOW, c_lb, bevel=0.02)
    box3(f"LB_Light_Win_{idx}R", (hx + 1.85, 2.05, -5.55), (1.35, 1.08, 0.12), M_LB_GLOW, c_lb, bevel=0.02)
    # Bingkai jendela luar
    box3(f"HouseLB_{idx}_FrL", (hx - 1.85, 1.48, -5.48), (1.50, 0.10, 0.14), M_WOOD_DARK, c_lb, bevel=0.01)
    box3(f"HouseLB_{idx}_FrR", (hx + 1.85, 1.48, -5.48), (1.50, 0.10, 0.14), M_WOOD_DARK, c_lb, bevel=0.01)

# 2 Tiang Listrik Kayu + Palang + Isolator + Lampu Jalan + 3 Kabel Melintang
pole_xs = [36.2, 47.8]
pole_z = -3.85
for idx, px in enumerate(pole_xs):
    cyl3(f"Pole_{idx}", (px, 3.8, pole_z), 0.16, 0.13, 7.6, M_WOOD_DARK, c_lb, segs=12)
    box3(f"PoleArm_{idx}", (px, 6.75, pole_z), (0.16, 0.16, 1.95), M_WOOD_MID, c_lb, bevel=0.015)
    for j, dz in enumerate((-0.72, 0.0, 0.72)):
        cyl3(f"PoleIns_{idx}_{j}", (px, 6.92, pole_z + dz), 0.06, 0.05, 0.18, M_GLASS_BLUE, c_lb, segs=10)
    if idx == 0:
        cyl3("Pole_Transformer", (px + 0.34, 5.75, pole_z), 0.26, 0.26, 0.78, M_STEEL_DARK, c_lb, segs=14)
    box3(f"LampArm_{idx}", (px, 5.45, pole_z + 0.65), (0.08, 0.08, 1.35), M_STEEL_DARK, c_lb, bevel=0.01)
    sph3(f"LB_Light_Street_{idx}", (px, 5.32, pole_z + 1.25), 0.18, M_LB_GLOW, c_lb, sub=2)

# 3 Kabel Listrik Tegang Melintang antara X=36.2..47.8 (tepat tempat Larry nyangkut di X=42!)
span_len = pole_xs[1] - pole_xs[0]
for j, dz in enumerate((-0.72, 0.0, 0.72)):
    segs = 6
    for s in range(segs):
        u0 = s / segs
        u1 = (s + 1) / segs
        x0 = pole_xs[0] + u0 * span_len
        x1 = pole_xs[0] + u1 * span_len
        y0 = 6.92 - 0.55 * math.sin(math.pi * u0)
        y1 = 6.92 - 0.55 * math.sin(math.pi * u1)
        dx, dy = x1 - x0, y1 - y0
        seg_l = math.hypot(dx, dy)
        ang = math.atan2(dy, dx)
        box3(f"PowerWire_{j}_{s}", ((x0 + x1) / 2, (y0 + y1) / 2, pole_z + dz), (seg_l + 0.04, 0.055, 0.055), M_WIRE, c_lb, rot=(0, 0, ang), bevel=0.0)

# Rambu jalan "LONG BEACH · 44TH WAY" & palem tepi jalan
cyl3("SignLB_Post", (37.8, 1.45, -4.55), 0.05, 0.05, 2.9, M_STEEL_DARK, c_lb, segs=10)
sign3("Sign_LB", (37.8, 2.75, -4.50), 1.45, 0.48, M_SIGN_LB, c_lb, M_STEEL_DARK, face="+Z")
add_palm("Palm_LB1", 28.5, -5.2, 7.2, c_lb)
add_palm("Palm_LB2", 55.2, -5.2, 7.6, c_lb)

# Mobil Polisi Long Beach terparkir dekat lokasi pendaratan
add_police_car("PoliceCar_LB", 47.4, -1.5, c_lb, yaw=0.25)


# ===========================================================================
# 4. ZONA MUSEUM DIRGANTARA SMITHSONIAN (X: 59..75, Y: 0)
# ===========================================================================
c_mus = make_col("Z4_SmithsonianMuseum")
XM = 67.0  # Pusat galeri museum

# Lantai teraso krem + dinding belakang + dinding kanan + plafon balok
box3("Floor_Museum", (XM, 0.03, -3.5), (16.2, 0.08, 13.0), M_TERRAZZO, c_mus, bevel=0.0, uv=0.45)
box3("Museum_WallBack", (XM, 3.3, -9.8), (16.2, 6.6, 0.28), M_MUSEUM_WALL, c_mus, bevel=0.02)
box3("Museum_TrimBack", (XM, 0.65, -9.62), (16.0, 1.3, 0.08), M_MUSEUM_NAVY, c_mus, bevel=0.01)
box3("Museum_WallRight", (XM + 8.0, 3.3, -3.5), (0.28, 6.6, 13.0), M_MUSEUM_WALL, c_mus, bevel=0.02)
box3("Ceiling_Museum", (XM, 6.65, -3.5), (16.4, 0.20, 13.2), M_MUSEUM_NAVY, c_mus, bevel=0.0)
for bx in (XM - 4.5, XM, XM + 4.5):
    box3(f"Museum_Beam_{bx}", (bx, 6.38, -3.5), (0.35, 0.40, 12.8), M_STEEL_DARK, c_mus, bevel=0.02)

# Fasad kaca & pintu masuk kiri (`MuseumFront_*` -> dissolve halus saat kamera masuk dari jalan!)
facade = box3("MuseumFront_WallLeft", (XM - 8.0, 3.3, -3.5), (0.26, 6.6, 13.0), M_MUSEUM_WALL, c_mus, bevel=0.0)
bool_cut(facade, (XM - 8.0, 1.9, -2.5), (1.0, 3.8, 5.2))
box3("MuseumFront_FrameTop", (XM - 8.0, 3.85, -2.5), (0.34, 0.16, 5.4), M_GOLD, c_mus, bevel=0.02)
box3("MuseumFront_Glass", (XM - 8.0, 1.9, -2.5), (0.06, 3.7, 5.1), M_GLASS_WIN, c_mus, bevel=0.01)

# Spanduk besar dinding belakang "MUSEUM DIRGANTARA SMITHSONIAN"
sign3("Sign_Museum", (XM, 4.45, -9.58), 5.6, 1.52, M_SIGN_MUSEUM, c_mus, M_GOLD, face="+Z")

# Podium Kaca & Marmer Bersorot Emas untuk Kursi Taman Larry (di X=67.0, Z=-4.2)
box3("Podium_Base", (XM, 0.18, -4.2), (2.4, 0.36, 2.0), M_MUSEUM_NAVY, c_mus, bevel=0.03)
box3("Podium_Top", (XM, 0.56, -4.2), (1.95, 0.42, 1.6), M_PODIUM_MARBLE, c_mus, bevel=0.03)
box3("Podium_GoldRim", (XM, 0.78, -4.2), (2.02, 0.05, 1.66), M_GOLD, c_mus, bevel=0.01)
sign3("Sign_Plakat", (XM, 0.54, -3.36), 1.48, 0.36, M_PLAKAT, c_mus, M_GOLD, face="+Z", depth=0.04)

# Tiang pembatas tali beludru merah di depan podium
for idx, sx in enumerate([XM - 1.55, XM - 0.55, XM + 0.55, XM + 1.55]):
    cyl3(f"Stanchion_{idx}", (sx, 0.48, -2.55), 0.032, 0.032, 0.96, M_GOLD, c_mus, segs=12)
    cyl3(f"StanchionBase_{idx}", (sx, 0.04, -2.55), 0.16, 0.18, 0.08, M_GOLD, c_mus, segs=14)
    sph3(f"StanchionTop_{idx}", (sx, 0.98, -2.55), 0.055, M_GOLD, c_mus, sub=2)
for idx, rx in enumerate([XM - 1.05, XM, XM + 1.05]):
    box3(f"VelvetRope_{idx}", (rx, 0.84, -2.55), (0.98, 0.055, 0.055), M_VELVET_RED, c_mus, bevel=0.01)

# Pesawat biplane bersejarah tergantung megah di langit-langit belakang podium
px_p, py_p, pz_p = XM - 2.6, 4.85, -7.2
cyl3("HistPlane_Fuse", (px_p, py_p, pz_p), 0.34, 0.16, 3.4, M_PLANE_RED, c_mus, segs=14, rot=(0, 0.25, math.pi / 2))
box3("HistPlane_WingTop", (px_p + 0.3, py_p + 0.55, pz_p), (0.85, 0.08, 4.2), M_PLANE_CREAM, c_mus, rot=(0, 0.25, 0), bevel=0.02)
box3("HistPlane_WingBot", (px_p + 0.3, py_p - 0.15, pz_p), (0.80, 0.08, 3.8), M_PLANE_CREAM, c_mus, rot=(0, 0.25, 0), bevel=0.02)
box3("HistPlane_Tail", (px_p - 1.4, py_p + 0.28, pz_p), (0.55, 0.65, 0.08), M_PLANE_RED, c_mus, rot=(0, 0.25, 0), bevel=0.02)
cyl3("HistPlane_Wire1", (px_p + 0.3, py_p + 1.15, pz_p), 0.015, 0.015, 1.3, M_STEEL_DARK, c_mus, segs=6)


# ===========================================================================
# 5. PANORAMA UDARA KOTA CALIFORNIA, PELABUHAN SAN PEDRO & LAUT PASIFIK
#    (Membentang X: -75..+135, Z: -10..-185 agar tampilan bawah dari udara
#     penuh rumah, kolam renang, jalan tol, mobil, pelabuhan, gedung & bukit!)
# ===========================================================================
import random

c_vista = make_col("Z5_CaliforniaVista")
rng = random.Random(19820702)

M_TOWER_TEX = mat_tex("City_TowerTex", "gedung_kota.png", (0.28, 0.22), rough=0.68)
M_OCEAN = mat_solid("Ocean_Blue", "#2c82c9", rough=0.25, metal=0.10)
M_SAND = mat_solid("Beach_Sand", "#ebd29b", rough=0.90)
M_SURF = mat_solid("Surf_Foam", "#f5fbff", rough=0.85)
M_POOL = mat_solid("Pool_Cyan", "#3cc8e8", rough=0.18)
M_STUCCO_YEL = mat_solid("Stucco_Butter", "#f2de9e", rough=0.88)
M_STUCCO_BLUE = mat_solid("Stucco_Sky", "#bdd6ea", rough=0.88)
M_ROOF_TEAL = mat_solid("Roof_Teal", "#2f7d7a", rough=0.82)
M_CRANE_ORANGE = mat_solid("Crane_Orange", "#e04f2e", rough=0.45, metal=0.35)
M_SHIP_HULL = mat_solid("Ship_Hull", "#25364a", rough=0.55, metal=0.30)
M_MTN_NEAR = mat_solid("Mtn_Near", "#6e8f66", rough=0.92)
M_MTN_MID = mat_solid("Mtn_Mid", "#8ca09c", rough=0.94)
M_MTN_FAR = mat_solid("Mtn_Far", "#9aa8cc", rough=0.95)

# 5A. Hamparan daratan kota, pasir pantai, buih ombak & Teluk Pasifik luas
box3("V_LandWide", (30.0, -0.22, -39.0), (220.0, 0.25, 62.0), M_GRASS, c_vista, bevel=0.0, uv=0.18)
box3("V_BeachSand", (30.0, -0.16, -71.5), (220.0, 0.22, 6.5), M_SAND, c_vista, bevel=0.0)
box3("V_SurfLine", (30.0, -0.10, -74.8), (220.0, 0.14, 1.4), M_SURF, c_vista, bevel=0.0)
box3("V_PacificBay", (30.0, -0.25, -132.0), (260.0, 0.20, 116.0), M_OCEAN, c_vista, bevel=0.0)

# 5B. Grid Jalan Raya Boulevard, Jalan Lingkungan & Jembatan Tol California Freeway
boulevard_zs = [-14.5, -26.5, -40.5, -54.5, -66.0]
for idx, rz in enumerate(boulevard_zs):
    w_z = 4.6 if idx == 2 else 3.4
    box3(f"V_RoadEW_{idx}", (28.0, -0.05, rz), (185.0, 0.08, w_z), M_ASPHALT, c_vista, bevel=0.0, uv=0.25)
    for d in range(28):
        box3(f"V_DashEW_{idx}_{d}", (-52.0 + d * 6.0, 0.01, rz), (2.4, 0.02, 0.18), M_ROAD_YEL, c_vista, bevel=0.0)

ave_xs = [-38.0, -22.0, -6.0, 10.0, 26.0, 42.0, 58.0, 74.0, 90.0]
for idx, rx in enumerate(ave_xs):
    box3(f"V_RoadNS_{idx}", (rx, -0.04, -40.0), (3.2, 0.08, 56.0), M_ASPHALT, c_vista, bevel=0.0, uv=0.25)

# Jembatan layang Freeway 405 melintang di Z = -33.5 lengkap dengan pilar beton
box3("V_FreewayDeck", (28.0, 2.35, -33.5), (185.0, 0.35, 5.4), M_CONCRETE, c_vista, bevel=0.0)
box3("V_FreewayTop", (28.0, 2.55, -33.5), (185.0, 0.06, 4.8), M_ASPHALT, c_vista, bevel=0.0, uv=0.25)
box3("V_FreewayMed", (28.0, 2.72, -33.5), (185.0, 0.28, 0.24), M_ROAD_YEL, c_vista, bevel=0.0)
for p_i in range(15):
    cyl3(f"V_FreewayPier_{p_i}", (-48.0 + p_i * 11.0, 1.15, -33.5), 0.42, 0.48, 2.3, M_CONCRETE, c_vista, segs=8)

# 5C. Blok Perumahan California Padat (70+ rumah warna-warni, kolam renang biru, & pepohonan!)
wall_mats = [M_STUCCO, M_STUCCO_PEACH, M_STUCCO_MINT, M_STUCCO_YEL, M_STUCCO_BLUE]
roof_mats = [M_ROOF_TERRA, M_ROOF_SLATE, M_ROOF_TEAL, M_WOOD_DARK]
block_zs = [(-20.5, 3.4), (-47.5, 3.8), (-60.2, 3.6)]
h_id = 0
for bz, depth_z in block_zs:
    for i in range(len(ave_xs) - 1):
        x_left = ave_xs[i] + 2.8
        x_right = ave_xs[i + 1] - 2.8
        # 2 rumah + taman + kolam renang di setiap blok!
        for sub in range(2):
            hx = x_left + (sub + 0.5) * ((x_right - x_left) / 2.0)
            hz = bz + rng.uniform(-1.1, 1.1)
            hw = rng.uniform(4.2, 5.4)
            hh = rng.uniform(2.6, 4.2)
            hd = rng.uniform(3.2, 4.2)
            wm = wall_mats[(h_id + sub) % len(wall_mats)]
            rm = roof_mats[(h_id * 3 + sub) % len(roof_mats)]
            box3(f"V_HouseB_{h_id}", (hx, hh * 0.5, hz), (hw, hh, hd), wm, c_vista, bevel=0.0)
            box3(f"V_HouseR_{h_id}", (hx, hh + 0.34, hz), (hw + 0.5, 0.68, hd + 0.5), rm, c_vista, bevel=0.0)
            # Kolam renang halaman belakang biru cerah pada sebagian rumah California!
            if h_id % 3 == 0:
                box3(f"V_PoolRim_{h_id}", (hx, 0.03, hz - 3.1), (3.0, 0.08, 1.9), M_PODIUM_MARBLE, c_vista, bevel=0.0)
                box3(f"V_PoolWat_{h_id}", (hx, 0.06, hz - 3.1), (2.5, 0.06, 1.45), M_POOL, c_vista, bevel=0.0)
            # Pohon taman bundar / cemara di tiap halaman
            tx = hx + (2.6 if sub == 0 else -2.6)
            cyl3(f"V_Trk_{h_id}", (tx, 1.1, hz + 1.4), 0.16, 0.20, 2.2, M_PALM_TRUNK, c_vista, segs=6)
            sph3(f"V_Crn_{h_id}", (tx, 2.7, hz + 1.4), rng.uniform(1.05, 1.45), M_PALM_LEAF if h_id % 2 == 0 else M_BUSH, c_vista, sub=1)
            h_id += 1

# Taman Bisbol California & Menara Air Kota di tengah kota bawah (X=18, Z=-21)
box3("V_ParkField", (18.0, 0.02, -20.5), (11.5, 0.06, 8.5), M_BUSH, c_vista, bevel=0.0)
box3("V_BaseballDirt", (18.0, 0.05, -20.5), (5.2, 0.05, 5.2), M_SAND, c_vista, rot=(0, math.pi / 4, 0), bevel=0.0)
for leg_dx, leg_dz in [(-1.1, -1.1), (1.1, -1.1), (-1.1, 1.1), (1.1, 1.1)]:
    cyl3(f"V_WTLeg_{leg_dx}_{leg_dz}", (-14.0 + leg_dx, 4.5, -21.0 + leg_dz), 0.14, 0.18, 9.0, M_STEEL_DARK, c_vista, segs=6)
sph3("V_WTTank", (-14.0, 9.8, -21.0), 2.1, M_POL_WHITE, c_vista, scale=(1.1, 0.88, 1.1), sub=2)
cyl3("V_WTStripe", (-14.0, 9.8, -21.0), 2.34, 2.34, 0.55, M_CRANE_ORANGE, c_vista, segs=14)

# Puluhan mobil mungil warna-warni di jalan raya & jembatan tol
car_mats = [M_CRANE_ORANGE, M_HELIUM_YEL, M_HELIUM_TEAL, M_POL_WHITE, M_MUSEUM_NAVY]
for c_i in range(44):
    cz = rng.choice([-14.5, -26.5, -33.5, -40.5, -54.5])
    cy_car = 2.82 if cz == -33.5 else 0.28
    cx_car = -46.0 + c_i * 3.3 + rng.uniform(-0.8, 0.8)
    cm = car_mats[c_i % len(car_mats)]
    box3(f"V_CarB_{c_i}", (cx_car, cy_car, cz + (0.85 if c_i % 2 else -0.85)), (1.9, 0.52, 0.95), cm, c_vista, bevel=0.0)
    box3(f"V_CarT_{c_i}", (cx_car, cy_car + 0.36, cz + (0.85 if c_i % 2 else -0.85)), (1.05, 0.38, 0.82), M_PODIUM_MARBLE, c_vista, bevel=0.0)

# 5D. Pelabuhan San Pedro (Port of LA): Dermaga Beton, 4 Crane Raksasa, Tumpukan Kontainer & 3 Kapal Kargo!
box3("V_PierMain", (-16.0, 0.35, -86.0), (46.0, 0.9, 18.0), M_CONCRETE, c_vista, bevel=0.0)
for cr_i, cr_x in enumerate([-32.0, -21.0, -10.0, 1.0]):
    # Kaki & lengan Gantry Crane Pelabuhan San Pedro
    box3(f"V_CraneTower_{cr_i}", (cr_x, 6.5, -83.0), (1.8, 13.0, 2.8), M_CRANE_ORANGE, c_vista, bevel=0.0)
    box3(f"V_CraneBoom_{cr_i}", (cr_x, 12.2, -89.5), (1.4, 1.1, 19.5), M_CRANE_ORANGE, c_vista, bevel=0.0)
    box3(f"V_CraneCab_{cr_i}", (cr_x, 11.2, -85.0), (2.2, 1.4, 2.2), M_POL_WHITE, c_vista, bevel=0.0)
    # Tumpukan kontainer warna-warni di dermaga
    for st in range(3):
        box3(f"V_DockCont_{cr_i}_{st}", (cr_x + 4.2, 1.4 + st * 1.3, -81.5), (3.8, 1.25, 1.8), car_mats[(cr_i + st) % len(car_mats)], c_vista, bevel=0.0)

# 3 Kapal Kargo Kontainer berlayar di Teluk Pasifik + buih air putih
ships = [(-26.0, -106.0, 22.0), (12.0, -118.0, 25.0), (54.0, -112.0, 20.0)]
for s_i, (sx, sz, slen) in enumerate(ships):
    box3(f"V_ShipHull_{s_i}", (sx, 1.1, sz), (slen, 2.6, 5.2), M_SHIP_HULL, c_vista, bevel=0.0)
    box3(f"V_ShipDeck_{s_i}", (sx, 2.5, sz), (slen * 0.92, 0.4, 4.8), M_CRANE_ORANGE, c_vista, bevel=0.0)
    box3(f"V_ShipBridge_{s_i}", (sx + slen * 0.34, 4.8, sz), (3.6, 4.4, 4.2), M_POL_WHITE, c_vista, bevel=0.0)
    box3(f"V_ShipWake_{s_i}", (sx + slen * 0.62, 0.02, sz), (9.5, 0.08, 2.8), M_SURF, c_vista, bevel=0.0)
    for c_k in range(4):
        for c_h in range(2):
            box3(
                f"V_ShipCont_{s_i}_{c_k}_{c_h}",
                (sx - slen * 0.30 + c_k * 3.8, 3.35 + c_h * 1.35, sz),
                (3.4, 1.3, 3.8),
                car_mats[(s_i + c_k + c_h) % len(car_mats)],
                c_vista,
                bevel=0.0,
            )

# 6 Perahu layar putih di teluk
for b_i, (bx, bz) in enumerate([(-4.0, -96.0), (26.0, -98.0), (38.0, -104.0), (68.0, -96.0), (-42.0, -102.0), (82.0, -108.0)]):
    box3(f"V_BoatH_{b_i}", (bx, 0.25, bz), (2.4, 0.5, 0.9), M_POL_WHITE, c_vista, bevel=0.0)
    box3(f"V_BoatS_{b_i}", (bx, 1.85, bz), (1.4, 2.8, 0.12), M_SURF, c_vista, bevel=0.0)

# 5E. Skyline Gedung Tinggi Downtown Long Beach (20 menara perkantoran & hotel 1980-an!)
towers = [
    (16.0, -61.0, 5.8, 12.0, 5.2),
    (23.5, -63.0, 6.4, 18.5, 5.8),
    (31.0, -60.5, 5.6, 14.5, 5.2),
    (38.5, -64.5, 7.2, 26.0, 6.4),
    (46.5, -61.5, 6.2, 21.0, 5.6),
    (54.5, -65.0, 7.4, 29.5, 6.6),
    (63.0, -62.0, 6.2, 19.0, 5.6),
    (71.5, -64.0, 6.8, 24.0, 6.0),
    (80.0, -61.5, 5.8, 15.5, 5.4),
    (20.0, -78.0, 7.0, 22.0, 6.2),
    (29.5, -81.0, 7.8, 31.0, 6.8),
    (40.0, -79.0, 6.8, 24.5, 6.2),
    (50.0, -82.0, 8.2, 33.5, 7.0),
    (60.5, -79.5, 7.2, 27.0, 6.4),
    (70.5, -82.5, 7.6, 28.5, 6.6),
    (81.0, -79.0, 6.6, 20.0, 6.0),
]
for t_i, (tx, tz, tw, th, td) in enumerate(towers):
    box3(f"V_Tower_{t_i}", (tx, th * 0.5, tz), (tw, th, td), M_TOWER_TEX, c_vista, bevel=0.0, uv=0.22)
    cap_mat = M_MUSEUM_NAVY if t_i % 2 == 0 else M_ROOF_SLATE
    box3(f"V_TowerCap_{t_i}", (tx, th + 0.55, tz), (tw * 0.82, 1.1, td * 0.82), cap_mat, c_vista, bevel=0.0)
    if t_i % 3 == 0:
        cyl3(f"V_TowerSpire_{t_i}", (tx, th + 2.8, tz), 0.08, 0.14, 3.6, M_CHROME, c_vista, segs=6)

# 5F. Pegunungan Berlapis California (San Gabriel & Palos Verdes Hills) menutup seluruh cakrawala!
for m_i in range(16):
    mx = -95.0 + m_i * 17.5
    mh1 = 19.0 + (m_i % 4) * 5.5 + math.sin(m_i * 1.3) * 4.0
    cyl3(f"V_HillNear_{m_i}", (mx, mh1 * 0.5 - 1.0, -134.0 - (m_i % 2) * 6.0), 19.5, 1.5, mh1, M_MTN_NEAR if m_i % 2 == 0 else M_MTN_MID, c_vista, segs=7)
    mh2 = 38.0 + ((m_i + 2) % 5) * 6.5 + math.cos(m_i * 0.9) * 5.0
    cyl3(f"V_MtnFar_{m_i}", (mx + 7.5, mh2 * 0.5 - 1.0, -162.0 - (m_i % 3) * 6.0), 28.0, 2.2, mh2, M_MTN_FAR, c_vista, segs=7)

join_collection_by_material(c_vista, "Vista")

# ---------------------------------------------------------------------------
# Ekspor GLB (tekstur sudah ter-pack ke dalam file)
# ---------------------------------------------------------------------------
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    export_apply=True,
    export_materials="EXPORT",
    export_texcoords=True,
    export_normals=True,
)
print(f"GLB selesai diekspor: {OUT_GLB} ({os.path.getsize(OUT_GLB) / 1024:.1f} KB)")

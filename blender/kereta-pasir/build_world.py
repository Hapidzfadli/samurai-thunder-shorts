"""Bangun dunia 3D Hybrid PBR kalibrasi Segment-Zero untuk video 60 fps "KENAPA KERETA BAWA PASIR?"
Ekspor ke `public/models/kereta_pasir_world.glb`.

Upgrade kalibrasi visual:
  - Ballast abu-abu dingin biru-ungu (#50515C-#605E67) berbutir tajam + daun gugur rapat
  - Hutan hijau zaitun (#606556, #6B7667, pucuk #8F9571) bertingkat di lereng bukit belakang stasiun
  - Stasiun papan kayu detail, atap gelap, papan nama proporsional, menara air
  - Lintasan musim panas: rumpun rumput tepi rel, kabel telegraf nyata, pegunungan berkabut biru
  - Pohon musim gugur: gugusan daun berlapis 6-7 gumpal bertingkat + bayangan (bukan balon oranye polos!)
"""
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "common"))
from helpers import MaterialLib, box3, cyl3, make_col, sign3, sph3

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEX_DIR = os.path.join(os.path.dirname(__file__), "tex_kp")
OUT_GLB = os.path.join(ROOT, "public", "models", "kereta_pasir_world.glb")

Z_BLUE = 0.0
Z_RED = -3.4
GAUGE = 1.20
SLOPE_X0 = 115.0
SLOPE = 0.075


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_box(name, pos, size, mat, col):
    return box3(name, pos, size, mat, col, bevel=0.0)


def add_cyl(name, pos, r_bot, r_top, h, mat, col, segs=12):
    return cyl3(name, pos, r_bot, r_top, h, mat, col, segs=segs)


def add_plane(name, pos, size, _rot, mat, col, frame_mat=None):
    return sign3(name, pos, size[0], size[1], mat, col, frame_mat or mat, face="+Z")


def track_y(x: float) -> float:
    return max(0.0, (x - SLOPE_X0) * SLOPE)


def add_angled_box(name, pos, size, rot_three, mat, col):
    """Box di koordinat Three.js — box3 sudah mengonversi rotasi (rx, ry, rz) Three.js -> Blender."""
    return box3(name, pos, size, mat, col, rot=rot_three, bevel=0.0)


def build_track_segment(col, M, x0, x1, y0, pitch, wet=False, tag="t"):
    length = (x1 - x0) / math.cos(pitch)
    xc = 0.5 * (x0 + x1)
    yc = y0 + 0.5 * (x1 - x0) * math.tan(pitch)
    m_ballast = M.textured(
        f"ballast_{'w' if wet else 'd'}",
        "gravel_wet_leaves.jpg" if wet else "gravel_dry.jpg",
        (length / 2.6, 2.8),
        rough=0.52 if wet else 0.90,
        metal=0.06 if wet else 0.0,
    )
    m_rail = M.solid(f"rail_{'w' if wet else 'd'}", "#b8c2d2" if wet else "#a2abb8", rough=0.14 if wet else 0.26, metal=0.92)
    m_tie = M.solid("sleeper", "#46362b" if not wet else "#2d241f", rough=0.76 if wet else 0.92)

    # Bantalan kerikil ganda (menutup Z_RED sampai Z_BLUE)
    add_angled_box(f"{tag}_bal", (xc, yc - 0.14, -1.7), (length + 0.4, 0.28, 7.6), (0, 0, pitch), m_ballast, col)

    # Rel baja berkilau untuk kedua jalur
    for zc, rname in ((Z_BLUE, "b"), (Z_RED, "r")):
        for off in (-GAUGE * 0.5, GAUGE * 0.5):
            add_angled_box(f"{tag}_rail_{rname}_{off:.1f}", (xc, yc + 0.08, zc + off), (length + 0.2, 0.12, 0.09), (0, 0, pitch), m_rail, col)

    # Bantalan kayu (sleepers) rapat
    step = 0.72
    n_ties = int((x1 - x0) / step)
    for i in range(n_ties):
        tx = x0 + (i + 0.5) * step
        ty = y0 + (tx - x0) * math.tan(pitch)
        for zc, rname in ((Z_BLUE, "b"), (Z_RED, "r")):
            add_angled_box(f"{tag}_tie_{rname}_{i}", (tx, ty + 0.01, zc), (0.20, 0.08, 1.88), (0, 0, pitch), m_tie, col)


def add_pine_tree(col, M, x, y, z, scale=1.0, rng=None):
    """Pohon pinus hutan hijau zaitun & kusam (#606556, #6B7667) dengan pucuk terang (#8F9571)."""
    rng = rng or random.Random(1)
    m_trunk = M.solid("trunk_p", "#4a3628", rough=0.92)
    add_cyl(f"tr_{x:.1f}_{z:.1f}", (x, y + 1.0 * scale, z), 0.18 * scale, 0.11 * scale, 2.0 * scale, m_trunk, col, segs=7)
    # 4 lapis tajuk bervariasi warna gelap di bawah ke pucuk terang di atas
    palette = rng.choice([
        ["#465042", "#586352", "#6B7667", "#8F9571"],
        ["#3e4a3b", "#606556", "#747e67", "#959b78"],
        ["#4a5443", "#5c6855", "#6e7a63", "#8c9470"],
    ])
    for k in range(4):
        m = M.solid(f"pine_{palette[k]}", palette[k], rough=0.86)
        r_bot = (1.38 - k * 0.27) * scale
        add_cyl(f"pn_{x:.1f}_{z:.1f}_{k}", (x, y + (1.75 + k * 0.92) * scale, z), r_bot, 0.10 * scale, 1.35 * scale, m, col, segs=8)


def add_autumn_tree(col, M, x, y, z, scale=1.0, rng=None):
    """Pohon musim gugur dengan gugusan 6 gumpal daun berlapis & bayangan bawah (bukan balon oranye tunggal!)."""
    rng = rng or random.Random(2)
    m_trunk = M.solid("trunk_a", "#3d2c22", rough=0.92)
    add_cyl(f"atr_{x:.1f}_{z:.1f}", (x, y + 1.2 * scale, z), 0.21 * scale, 0.12 * scale, 2.4 * scale, m_trunk, col, segs=7)
    # Palet gugur kaya: bayangan cokelat-merah di bawah + merah tua/jingga/emas di atas
    base_pal = rng.choice([
        ["#6a2216", "#9c2d19", "#c2441b", "#d96c1f", "#e3a628"],
        ["#5e2c18", "#8f3a18", "#bd5c1c", "#d88a22", "#e8be38"],
        ["#581d18", "#8c221b", "#b5321e", "#cf5822", "#de8a2a"],
    ])
    offsets = [
        (0.0, 2.35, 0.0, 0.85, 0),
        (-0.55, 2.55, 0.35, 0.72, 1),
        (0.58, 2.60, -0.28, 0.75, 2),
        (-0.22, 3.05, -0.35, 0.70, 2),
        (0.32, 3.15, 0.32, 0.68, 3),
        (0.0, 3.55, 0.0, 0.62, 4),
    ]
    for oi, (ox, oy, oz, rad, ci) in enumerate(offsets):
        m = M.solid(f"aut_{base_pal[ci]}", base_pal[ci], rough=0.84)
        sph3(
            f"af_{x:.1f}_{z:.1f}_{oi}",
            (x + ox * scale, y + oy * scale, z + oz * scale),
            rad * scale,
            m,
            col,
            scale=(1.15, 0.82, 1.05),
            sub=1,
        )


def add_grass_tuft(col, M, x, y, z, scale=1.0, rng=None):
    rng = rng or random.Random(3)
    c = rng.choice(["#606556", "#6B7667", "#7e8762", "#8F9571"])
    m = M.solid(f"tuft_{c}", c, rough=0.90)
    for k in range(3):
        ang = (k - 1) * 0.32 + rng.uniform(-0.1, 0.1)
        add_angled_box(
            f"gt_{x:.1f}_{z:.1f}_{k}",
            (x + (k - 1) * 0.08 * scale, y + 0.18 * scale, z + rng.uniform(-0.08, 0.08)),
            (0.09 * scale, 0.42 * scale, 0.09 * scale),
            (rng.uniform(-0.25, 0.25), rng.uniform(0, 1.5), ang),
            m,
            col,
        )


def main():
    clear_scene()
    M = MaterialLib(TEX_DIR)

    # ================================================================
    # ZONA 1: DEPOT STASIUN PASIR (X = -18 .. 36, Golden Hour)
    # ================================================================
    c_depot = make_col("Depot")
    m_grass = M.textured("grass_sum", "grass_summer.jpg", (18.0, 14.0), rough=0.92)
    m_wood = M.textured("wood_st", "wood_station.jpg", (3.2, 2.0), rough=0.84)
    m_wdark = M.textured("wood_dk", "wood_dark.jpg", (2.4, 1.8), rough=0.86)
    m_roof = M.solid("roof_slate", "#272d3b", rough=0.72, metal=0.14)
    m_win = M.solid("win_warm", "#ffe2a8", rough=0.25, emit="#ffc66d", emit_s=1.5)
    m_sign = M.textured("sign_st", "sign_stasiun.jpg", (1.0, 1.0), rough=0.68)
    m_crate = M.solid("crate", "#a87a46", rough=0.86)
    m_sand = M.solid("sand_pile", "#e5c06b", rough=0.94)
    m_mtn_g = M.solid("mtn_olive", "#556151", rough=0.95)
    m_slope_g = M.solid("slope_olive", "#4e5949", rough=0.94)

    add_box("depot_ground", (9, -0.35, -2.0), (62, 0.5, 62), m_grass, c_depot)
    build_track_segment(c_depot, M, -18, 36, 0.0, 0.0, wet=False, tag="z1")

    # Bangunan Stasiun Pasir detail kayu + atap gelap + papan nama proporsional (Z = -9.8)
    add_box("st_plat", (4.8, 0.14, -7.2), (12.0, 0.32, 3.0), m_wdark, c_depot)
    add_box("st_body", (4.8, 1.9, -9.8), (9.8, 3.5, 4.2), m_wood, c_depot)
    add_angled_box("st_roof_f", (4.8, 4.25, -8.35), (10.8, 0.22, 3.5), (0.48, 0, 0), m_roof, c_depot)
    add_angled_box("st_roof_b", (4.8, 4.25, -11.25), (10.8, 0.22, 3.5), (-0.48, 0, 0), m_roof, c_depot)
    add_box("st_canopy", (4.8, 2.95, -6.95), (10.4, 0.16, 2.4), m_roof, c_depot)
    for px in (0.2, 3.3, 6.3, 9.4):
        add_box(f"st_post_{px}", (px, 1.5, -5.95), (0.16, 2.8, 0.16), m_wdark, c_depot)
    for wx in (1.7, 4.8, 7.9):
        add_box(f"st_win_{wx}", (wx, 1.95, -7.66), (1.25, 1.15, 0.08), m_win, c_depot)
        add_box(f"st_wfr_{wx}", (wx, 1.95, -7.62), (1.36, 0.08, 0.10), m_wdark, c_depot)
    # Papan nama STASIUN PASIR lebih kecil & elegan menghadap kamera (+Z)
    add_plane("st_sign", (5.8, 3.25, -5.72), (2.75, 0.78), (math.pi / 2, 0, 0), m_sign, c_depot, frame_mat=m_wdark)

    # Menara Air Kayu (Water Tower) di X = -6.2, Z = -11.2
    for lx in (-7.2, -5.2):
        for lz in (-12.2, -10.2):
            add_box(f"wt_leg_{lx}_{lz}", (lx, 2.0, lz), (0.24, 4.0, 0.24), m_wdark, c_depot)
    add_cyl("wt_tank", (-6.2, 5.1, -11.2), 1.55, 1.55, 2.6, m_wood, c_depot, segs=16)
    add_cyl("wt_roof", (-6.2, 6.95, -11.2), 1.85, 0.1, 1.2, m_roof, c_depot, segs=16)

    # Peti, tong kayu & tumpukan pasir di peron depot
    for cx, cz in ((1.8, -6.6), (2.4, -6.4), (7.6, -6.5), (8.3, -6.7)):
        add_box(f"crate_{cx}_{cz}", (cx, 0.45, cz), (0.68, 0.68, 0.68), m_crate, c_depot)
    add_cyl("depot_sand", (11.5, 0.50, -7.4), 1.4, 0.35, 1.0, m_sand, c_depot, segs=12)

    # Lereng bukit berhutan pinus lebat di belakang stasiun (Panel 1 & 3!)
    add_angled_box("depot_hill_slope", (6, 4.5, -26.0), (76, 1.0, 26), (-0.42, 0, 0), m_slope_g, c_depot)
    rng1 = random.Random(101)
    for row_z, base_y in ((-14.5, 0.0), (-18.5, 1.4), (-23.0, 3.3), (-28.0, 5.4)):
        for x in range(-18, 36, 3):
            add_pine_tree(c_depot, M, x + rng1.uniform(-1.1, 1.1), base_y, row_z + rng1.uniform(-1.2, 1.2), rng1.uniform(0.85, 1.55), rng1)
    for mx, mz, mr, mh in ((-14, -44, 18, 16), (8, -48, 22, 19), (30, -44, 19, 17)):
        add_cyl(f"d_mtn_{mx}", (mx, mh * 0.42, mz), mr, 2.5, mh, m_mtn_g, c_depot, segs=10)

    # ================================================================
    # ZONA 2: LINTASAN MUSIM PANAS (X = 42 .. 98, Panel 4!)
    # ================================================================
    c_sum = make_col("Summer")
    m_wire = M.solid("tele_wire", "#252a32", rough=0.65, metal=0.4)
    m_mtn_far = M.solid("mtn_blue_far", "#7fa0be", rough=0.96)
    m_mtn_mid = M.solid("mtn_blue_mid", "#64839e", rough=0.96)

    add_box("sum_ground", (70, -0.35, -2.0), (62, 0.5, 68), m_grass, c_sum)
    build_track_segment(c_sum, M, 42, 98, 0.0, 0.0, wet=False, tag="z2")

    rng2 = random.Random(202)
    # Rumpun rumput lebat di sepanjang tepi rel (kiri & kanan ballast!)
    for gx in range(44, 96, 2):
        add_grass_tuft(c_sum, M, gx + rng2.uniform(-0.7, 0.7), 0.0, rng2.uniform(2.3, 4.6), rng2.uniform(0.8, 1.5), rng2)
        add_grass_tuft(c_sum, M, gx + rng2.uniform(-0.7, 0.7), 0.0, rng2.uniform(-6.0, -8.5), rng2.uniform(0.8, 1.4), rng2)

    # Tiang telegraf + KABEL TELEGRAF melintang di atas sepanjang lintasan!
    pole_xs = list(range(46, 98, 8))
    for px in pole_xs:
        add_cyl(f"pole_{px}", (px, 2.9, -6.2), 0.11, 0.08, 5.8, m_wdark, c_sum, segs=8)
        add_box(f"cross_{px}", (px, 5.2, -6.2), (0.14, 0.14, 1.4), m_wdark, c_sum)
    # 2 kabel paralel menyambung dari X=46 ke X=94
    for wz in (-6.65, -5.75):
        add_box(f"wire_top_{wz}", (70.0, 5.22, wz), (52.0, 0.025, 0.025), m_wire, c_sum)
    # Kabel ekstra sisi depan (+Z) agar tampak melintas dramatis di atas kamera rendah Panel 4!
    for px in range(50, 96, 10):
        add_cyl(f"polef_{px}", (px, 3.1, 5.6), 0.10, 0.07, 6.2, m_wdark, c_sum, segs=8)
        add_box(f"crossf_{px}", (px, 5.6, 5.6), (0.14, 0.14, 1.2), m_wdark, c_sum)
    add_box("wire_front_a", (72.0, 5.58, 5.2), (48.0, 0.024, 0.024), m_wire, c_sum)
    add_box("wire_front_b", (72.0, 5.58, 6.0), (48.0, 0.024, 0.024), m_wire, c_sum)

    # Pohon pinus zaitun di kejauhan + pegunungan berlapis kabut biru!
    for x in range(44, 96, 5):
        add_pine_tree(c_sum, M, x + rng2.uniform(-1, 1), 0.0, rng2.uniform(-13, -24), rng2.uniform(0.9, 1.45), rng2)
    for mx, mz, mr, mh, mat in (
        (52, -38, 22, 16, m_mtn_mid),
        (74, -44, 26, 20, m_mtn_far),
        (94, -38, 20, 15, m_mtn_mid),
        (36, -28, 16, 15, m_mtn_far),  # pegunungan jauh di belakang rel (bebas dari Depot X=-18..20!)
        (34, 24, 15, 13, m_mtn_far),
    ):
        add_cyl(f"s_mtn_{mx}_{mz}", (mx, mh * 0.42, mz), mr, 3.5, mh, mat, c_sum, segs=12)

    # ================================================================
    # ZONA 3: TIGA BUKIT MUSIM GUGUR & HUJAN (X = 104 .. 186)
    # ================================================================
    c_aut = make_col("AutumnHills")
    m_aut_g = M.textured("aut_ground", "ground_autumn.jpg", (20.0, 14.0), rough=0.88)
    m_mtn_aut = M.solid("mtn_aut", "#4c576b", rough=0.96)

    add_box("aut_flat", (109.5, -0.35, -2.0), (14, 0.5, 64), m_aut_g, c_aut)
    build_track_segment(c_aut, M, 104, 115, 0.0, 0.0, wet=False, tag="z3a")

    pitch = math.atan(SLOPE)
    len_hill = (186.0 - 115.0) / math.cos(pitch)
    yc_hill = 0.5 * (186.0 - 115.0) * SLOPE
    add_angled_box("aut_slope_ground", (150.5, yc_hill - 0.35, -2.0), (len_hill + 2.0, 0.5, 68), (0, 0, pitch), m_aut_g, c_aut)
    build_track_segment(c_aut, M, 115, 138, track_y(115), pitch, wet=False, tag="z3b")
    build_track_segment(c_aut, M, 138, 186, track_y(138), pitch, wet=True, tag="z3c")

    # Hutan musim gugur gugusan daun berlapis kaya bayangan (bukan bola oranye polos!)
    rng3 = random.Random(303)
    for x in range(106, 186, 4):
        ty = track_y(x)
        for z_off in (-8.5, -13.5, -19.5):
            add_autumn_tree(c_aut, M, x + rng3.uniform(-1.3, 1.3), ty, z_off + rng3.uniform(-1.5, 1.5), rng3.uniform(0.95, 1.55), rng3)
        if x % 8 == 2:
            add_autumn_tree(c_aut, M, x + rng3.uniform(-1.2, 1.2), ty, rng3.uniform(8.5, 15.0), rng3.uniform(0.95, 1.4), rng3)

    for mx, mz, mr, mh in ((118, -42, 24, 21), (150, -45, 26, 24), (182, -42, 24, 22)):
        add_cyl(f"a_mtn_{mx}", (mx, track_y(mx) + mh * 0.42, mz), mr, 2.5, mh, m_mtn_aut, c_aut, segs=10)

    # ================================================================
    # ZONA 4: ANALOGI DAPUR KAUS KAKI (X = 210, Cerah Putih-Toska!)
    # ================================================================
    c_kit = make_col("Kitchen")
    KX = 210.0
    m_tiles = M.textured("kit_tiles", "kitchen_tiles.jpg", (4.0, 3.5), rough=0.22, metal=0.04)
    m_wall = M.solid("kit_wall", "#e6ddc4", rough=0.88)
    m_cab = M.solid("kit_cab", "#d8ccb0", rough=0.50)
    m_top = M.solid("kit_top", "#a8703b", rough=0.52)
    m_curt = M.solid("kit_curt", "#e5a81c", rough=0.78)
    m_win_day = M.solid("kit_win", "#9ad8f5", rough=0.15, emit="#bfeaff", emit_s=0.55)
    m_red = M.solid("kit_kettle", "#d93b2b", rough=0.22, metal=0.65)
    m_stove = M.solid("kit_stove", "#b8c2cc", rough=0.35, metal=0.45)

    add_box("kit_floor", (KX, -0.1, 0.0), (8.4, 0.2, 7.6), m_tiles, c_kit)
    add_box("kit_wall_b", (KX, 2.2, -3.4), (8.4, 4.6, 0.25), m_wall, c_kit)
    add_box("kit_wall_l", (KX - 4.1, 2.2, 0.0), (0.25, 4.6, 7.6), m_wall, c_kit)
    add_box("kit_wall_r", (KX + 4.1, 2.2, 0.0), (0.25, 4.6, 7.6), m_wall, c_kit)
    add_box("kit_ceil", (KX, 4.5, 0.0), (8.4, 0.2, 7.6), m_wall, c_kit)

    add_box("kit_cab_l", (KX - 2.3, 0.48, -2.85), (2.4, 0.96, 0.85), m_cab, c_kit)
    add_box("kit_top_l", (KX - 2.3, 0.99, -2.85), (2.45, 0.08, 0.9), m_top, c_kit)
    add_box("kit_stove", (KX - 0.55, 0.50, -2.85), (0.95, 1.0, 0.85), m_stove, c_kit)
    add_cyl("kit_kettle", (KX - 0.55, 1.15, -2.85), 0.16, 0.12, 0.24, m_red, c_kit, segs=14)
    add_box("kit_cab_r", (KX + 1.5, 0.48, -2.85), (3.0, 0.96, 0.85), m_cab, c_kit)
    add_box("kit_top_r", (KX + 1.5, 0.99, -2.85), (3.05, 0.08, 0.9), m_top, c_kit)
    add_box("kit_upper", (KX - 2.1, 2.35, -3.05), (2.2, 0.9, 0.45), m_cab, c_kit)
    add_box("kit_win_bg", (KX + 1.3, 2.25, -3.26), (1.9, 1.35, 0.06), m_win_day, c_kit)
    add_box("kit_curt_l", (KX + 0.35, 2.25, -3.18), (0.36, 1.5, 0.12), m_curt, c_kit)
    add_box("kit_curt_r", (KX + 2.25, 2.25, -3.18), (0.36, 1.5, 0.12), m_curt, c_kit)
    add_box("kit_tbl", (KX + 2.5, 0.82, -0.8), (1.35, 0.08, 1.05), m_top, c_kit)
    for tx in (KX + 1.95, KX + 3.05):
        for tz in (-1.22, -0.38):
            add_box(f"kit_tl_{tx:.1f}_{tz:.1f}", (tx, 0.41, tz), (0.08, 0.82, 0.08), m_top, c_kit)

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_apply=True)
    print(f"Exported {OUT_GLB} ({os.path.getsize(OUT_GLB) // 1024} KB)")


if __name__ == "__main__":
    main()

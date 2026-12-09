"""Bangun elemen 3D kustom cerita untuk "ROKET REL 1.017 KM/JAM" (Holloman AFB 1954).
Ekspor ke `public/models/roket_rel_world.glb` agar berpadu mulus dengan
Kit CC0 (`public/models/kit/`), tekstur PBR 4-peta Poly Haven, dan langit HDRI 360°:
  - Palung Rem Air cekung nyata (`X = 112..158`) pas di antara rel CC0 `RailwayTrack_Straight`
  - Blast Deflector, Bunker Observasi berlubang Boolean nyata, Papan Holloman AFB 1954
  - Gerbang Finish Arch (`X = 156`), Tenda Medis Lapangan, Papan Sabuk Pengaman Wajib
  - Ruangan Studio Analogi tertutup di `X = 210` (terisolasi dari HDRI luar).
"""
import os
import sys

import bpy

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "common"))
from helpers import MaterialLib, bool_cut, box3, cyl3, make_col, sign3

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEX_DIR = os.path.join(os.path.dirname(__file__), "tex_rr")
OUT_GLB = os.path.join(ROOT, "public", "models", "roket_rel_world.glb")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_water_trough(M):
    """Palung Rem Air nyata (X = 112..158) tepat di antara rel CC0 gauge 1.26m."""
    col = make_col("TrackAndTrough")
    m_trough_wall = M.solid("trough_concrete", "#475569", rough=0.82, metal=0.15)
    m_water = M.textured("water_trough", "water_trough.jpg", (18.0, 1.0), rough=0.10, metal=0.18)

    box3("Trough_Wall_N", (135.0, 0.10, -0.38), (46.0, 0.14, 0.08), m_trough_wall, col, bevel=0.01)
    box3("Trough_Wall_S", (135.0, 0.10, 0.38), (46.0, 0.14, 0.08), m_trough_wall, col, bevel=0.01)
    box3("Trough_Floor", (135.0, 0.05, 0.0), (46.0, 0.04, 0.68), m_trough_wall, col, bevel=0.0)
    box3("Trough_WaterSurface", (135.0, 0.12, 0.0), (45.8, 0.03, 0.64), m_water, col, bevel=0.0)


def build_launchpad_and_bunker(M):
    col = make_col("LaunchPad")
    m_haz = M.textured("hazard_stripe", "hazard_stripe.png", (4.0, 1.0), rough=0.55)
    m_bunker = M.solid("bunker_wall", "#9ca3af", rough=0.86)
    m_dark_steel = M.solid("dark_steel", "#334155", rough=0.35, metal=0.72)
    m_wood = M.solid("crate_wood", "#a16207", rough=0.78)
    m_frame = M.solid("sign_frame", "#1e293b", rough=0.35, metal=0.5)
    m_sign_h = M.textured("sign_holloman", "sign_holloman.png", (1.0, 1.0), rough=0.3, emit_s=0.18)
    m_glass = M.solid("bunker_glass", "#0ea5e9", rough=0.15, metal=0.2, emit="#38bdf8", emit_s=0.25)

    # Garis pengaman zona peluncuran
    box3("Launch_HazardTrim", (4.0, 0.045, -1.65), (16.0, 0.04, 0.42), m_haz, col, bevel=0.0)

    # Tembok deflektor semburan roket (Blast Deflector) di belakang kereta (X = -6.8)
    box3("Blast_Deflector", (-6.8, 1.25, 0.0), (1.1, 2.5, 4.4), m_bunker, col, rot=(0, 0, -0.22), bevel=0.04)
    box3("Blast_HazBand", (-6.2, 0.35, 0.0), (0.3, 0.7, 4.35), m_haz, col, bevel=0.02)

    # Bunker observasi beton dengan lubang jendela Boolean nyata (X = 6.2, Z = -4.8)
    bunker = box3("Observation_Bunker", (6.2, 1.35, -5.2), (5.2, 2.7, 3.2), m_bunker, col, bevel=0.04)
    bool_cut(bunker, (6.2, 1.55, -3.7), (3.4, 0.95, 1.2))
    box3("Bunker_Roof", (6.2, 2.78, -5.0), (5.8, 0.24, 3.8), m_dark_steel, col, bevel=0.03)
    box3("Bunker_WindowBar", (6.2, 1.55, -3.72), (0.08, 0.95, 0.08), m_dark_steel, col, bevel=0.0)
    box3("Bunker_InnerPanel", (6.2, 1.45, -5.6), (3.2, 0.85, 0.08), m_glass, col, bevel=0.0)

    # Peti peralatan roket di landasan
    box3("Fuel_Crate_1", (1.6, 0.34, -3.4), (0.95, 0.68, 0.65), m_wood, col, bevel=0.02)
    box3("Fuel_Crate_2", (2.6, 0.28, -3.5), (0.75, 0.56, 0.56), m_wood, col, bevel=0.02)

    # Papan HOLLOMAN AFB 1954
    sign3("Sign_Holloman", (0.2, 3.35, -4.6), 2.9, 0.85, m_sign_h, col, m_frame, face="+Z")
    cyl3("Sign_H_LegL", (-1.0, 1.7, -4.64), 0.06, 0.06, 3.3, m_dark_steel, col, segs=8)
    cyl3("Sign_H_LegR", (1.4, 1.7, -4.64), 0.06, 0.06, 3.3, m_dark_steel, col, segs=8)


def build_finish_zone(M):
    col = make_col("FinishZone")
    m_haz = M.textured("hazard_stripe", "hazard_stripe.png", (3.0, 1.0), rough=0.55)
    m_steel = M.solid("finish_steel", "#334155", rough=0.32, metal=0.78)
    m_tent = M.solid("med_tent", "#4d6b53", rough=0.85)
    m_white = M.solid("tent_cross", "#f8fafc", rough=0.45)
    m_red = M.solid("cross_red", "#dc2626", rough=0.35)
    m_frame = M.solid("sign_frame", "#1e293b", rough=0.35, metal=0.5)
    m_sign_sb = M.textured("sign_seatbelt", "sign_seatbelt.png", (1.0, 1.0), rough=0.3, emit_s=0.18)

    # Gerbang Arch Finish (X = 156) melengkungi rel
    box3("Arch_Pillar_N", (156.0, 2.0, -2.2), (0.42, 4.0, 0.42), m_steel, col, bevel=0.02)
    box3("Arch_Pillar_S", (156.0, 2.0, 2.2), (0.42, 4.0, 0.42), m_steel, col, bevel=0.02)
    box3("Arch_Beam", (156.0, 3.85, 0.0), (0.55, 0.55, 5.0), m_haz, col, bevel=0.02)

    # Tenda Medis Lapangan di utara apron (X = 159.5, Z = -6.4)
    box3("Med_Tent_Body", (159.5, 1.45, -6.4), (5.2, 2.9, 3.8), m_tent, col, bevel=0.05)
    box3("Med_Tent_Ridge", (159.5, 3.05, -6.4), (5.4, 0.45, 2.4), m_tent, col, bevel=0.04)
    box3("Med_Cross_Bg", (159.5, 2.0, -4.46), (0.95, 0.95, 0.06), m_white, col, bevel=0.01)
    box3("Med_Cross_H", (159.5, 2.0, -4.42), (0.62, 0.20, 0.06), m_red, col, bevel=0.0)
    box3("Med_Cross_V", (159.5, 2.0, -4.42), (0.20, 0.62, 0.06), m_red, col, bevel=0.0)

    # Papan SABUK PENGAMAN WAJIB di belakang area mobil uji (X = 167.5)
    sign3("Sign_Seatbelt", (167.5, 3.10, -5.2), 2.8, 0.84, m_sign_sb, col, m_frame, face="+Z")
    cyl3("Sign_SB_LegL", (166.3, 1.55, -5.24), 0.06, 0.06, 3.1, m_steel, col, segs=8)
    cyl3("Sign_SB_LegR", (168.7, 1.55, -5.24), 0.06, 0.06, 3.1, m_steel, col, segs=8)


def build_studio_analogy(M):
    """Set Studio Terang Terisolasi penuh untuk Babak 4 Analogi Telur (X = 210)."""
    col = make_col("StudioAnalogy")
    SX = 210.0
    m_wall = M.solid("studio_wall", "#e0f2fe", rough=0.72)
    m_accent = M.solid("studio_accent", "#0284c7", rough=0.45)
    m_steel = M.solid("studio_steel", "#334155", rough=0.25, metal=0.85)
    m_lamp = M.solid("studio_lamp", "#ffffff", rough=0.2, emit="#fffbeb", emit_s=1.4)

    # Ruangan tertutup penuh 360° agar orbit kamera tetap di dalam lab cerah (lantai & meja PBR ditangani Remotion)
    box3("Studio_Back", (SX, 3.8, -5.5), (16.0, 7.8, 0.3), m_wall, col, bevel=0.0)
    box3("Studio_Front", (SX, 3.8, 7.2), (16.0, 7.8, 0.3), m_wall, col, bevel=0.0)
    box3("Studio_WallL", (SX - 7.8, 3.8, 0.8), (0.3, 7.8, 14.0), m_wall, col, bevel=0.0)
    box3("Studio_WallR", (SX + 7.8, 3.8, 0.8), (0.3, 7.8, 14.0), m_wall, col, bevel=0.0)
    box3("Studio_Ceiling", (SX, 7.6, 0.8), (16.0, 0.3, 14.0), m_wall, col, bevel=0.0)
    box3("Studio_Stripe", (SX, 2.35, -5.32), (14.5, 0.24, 0.08), m_accent, col, bevel=0.0)
    box3("Studio_LightBar", (SX, 6.8, -0.4), (5.5, 0.16, 0.45), m_lamp, col, bevel=0.02)

    # Kaki baja penyangga meja uji kayu (bagian papan meja digambar memakai Poly Haven wood_planks PBR!)
    for lx in (-1.45, 1.45):
        for lz in (-0.98, 0.08):
            box3(f"Studio_Leg_{lx}_{lz}", (SX + lx, 0.42, lz), (0.12, 0.84, 0.12), m_steel, col, bevel=0.01)


def main():
    clear_scene()
    M = MaterialLib(TEX_DIR)
    build_water_trough(M)
    build_launchpad_and_bunker(M)
    build_finish_zone(M)
    build_studio_analogy(M)

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_apply=True)
    print(f"Exported {OUT_GLB} ({os.path.getsize(OUT_GLB) // 1024} KB)")


if __name__ == "__main__":
    main()

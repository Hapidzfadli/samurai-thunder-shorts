"""Bangun & bake 4 aset hero Gaya Utama "Tank Doormat" untuk video indo-belanda:
  - public/models/indo-belanda/kapal_jong.glb
  - public/models/indo-belanda/kapal_belanda.glb
  - public/models/indo-belanda/kincir_angin.glb
  - public/models/indo-belanda/rumah_amsterdam.glb

Jalankan:
  blender --background --python blender/indo_belanda_aset.py
"""
import math
import os
import sys

import bpy
import bmesh
import mathutils

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(ROOT, "blender", "common"))
import gaya_acuan as G  # noqa: E402

OUT_DIR = os.path.join(ROOT, "public", "models", "indo-belanda")
os.makedirs(OUT_DIR, exist_ok=True)


def bake_multi_and_export(parts_with_mats, name, out_path, res=512):
    """Bake setiap kelompok material dengan gaya_acuan.mat_lukis, lalu join & ekspor ke satu GLB."""
    baked = []
    for idx, (objs, mat) in enumerate(parts_with_mats):
        merged = G.join(objs, f"{name}_p{idx}")
        G.setmat(merged, mat)
        G.bake_albedo(merged, res=res)
        baked.append(merged)
    # Ekspor semua bagian bersama dalam satu GLB (titik asal tengah-bawah grup)
    bpy.context.view_layer.update()
    all_ws = []
    for o in baked:
        all_ws.extend([o.matrix_world @ v.co for v in o.data.vertices])
    cx = (min(w.x for w in all_ws) + max(w.x for w in all_ws)) / 2
    cy = (min(w.y for w in all_ws) + max(w.y for w in all_ws)) / 2
    zmin = min(w.z for w in all_ws)
    shift = mathutils.Vector((cx, cy, zmin))
    for o in baked:
        o.data.transform(mathutils.Matrix.Translation(-shift))
        o.location = (0, 0, 0)
        o.rotation_euler = (0, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    for o in baked:
        o.select_set(True)
    bpy.context.view_layer.objects.active = baked[0]
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        use_selection=True,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_image_format="JPEG",
        export_jpeg_quality=88,
    )
    print(f"EXPORTED: {out_path} ({os.path.getsize(out_path) // 1024} KB)")


def make_curved_hull(name, length, width, height, bow_lift=0.65, stern_lift=0.55):
    """Bangun lambung kapal melengkung halus (bmesh lofted ribs, bukan kotak kaku!)."""
    mesh = bpy.data.meshes.new(name + "_m")
    bm = bmesh.new()
    n_x = 12
    n_sec = 7  # penampang U dari kiri atas -> lunas -> kanan atas
    rings = []
    for i in range(n_x + 1):
        u = i / n_x  # 0 = buritan (-X), 1 = haluan (+X)
        x = (u - 0.5) * length
        # lebar mengecil ke haluan (tajam) dan buritan (sedikit tumpul)
        w_fac = math.sin(u * math.pi) ** 0.58
        if u < 0.18:
            w_fac = max(w_fac, 0.42 * (0.5 + u * 2.8))
        hw = (width * 0.5) * max(0.06, w_fac)
        # sheer curve: haluan dan buritan melengkung naik elegan
        sheer = (max(0, (u - 0.55) / 0.45) ** 2) * bow_lift + (max(0, (0.4 - u) / 0.4) ** 2) * stern_lift
        keel_z = (max(0, (u - 0.72) / 0.28) ** 2) * (height * 0.55) + (max(0, (0.22 - u) / 0.22) ** 2) * (height * 0.35)
        ring = []
        for j in range(n_sec):
            v = (j / (n_sec - 1)) * 2 - 1  # -1..1
            y = v * hw
            # profil penampang U
            z = keel_z + (height + sheer - keel_z) * (abs(v) ** 1.65)
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)

    # sisi luar lambung
    for i in range(n_x):
        for j in range(n_sec - 1):
            bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]))
    # tutup geladak atas
    for i in range(n_x):
        bm.faces.new((rings[i][0], rings[i][n_sec - 1], rings[i + 1][n_sec - 1], rings[i + 1][0]))
    # tutup buritan & haluan
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    G.bevel(o, width=0.03, seg=2)
    return o


def make_curved_sail(name, w, h, loc, tilt_y=-0.16, belly=0.38):
    """Layar kain melengkung tertiup angin (smooth curved cloth mesh)."""
    mesh = bpy.data.meshes.new(name + "_m")
    bm = bmesh.new()
    nx, nz = 6, 8
    grid = []
    for iz in range(nz + 1):
        vz = iz / nz
        row = []
        for ix in range(nx + 1):
            vx = ix / nx - 0.5
            x = vx * w
            z = (vz - 0.5) * h
            # menggembung ke depan (+Y / ke arah angin)
            bulge = math.sin(vz * math.pi) * math.cos(vx * math.pi) * belly
            row.append(bm.verts.new((x, bulge, z)))
        grid.append(row)
    for iz in range(nz):
        for ix in range(nx):
            bm.faces.new((grid[iz][ix], grid[iz][ix + 1], grid[iz + 1][ix + 1], grid[iz + 1][ix]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (0, tilt_y, 0)
    solid = o.modifiers.new("solid", "SOLIDIFY")
    solid.thickness = 0.045
    for p in o.data.polygons:
        p.use_smooth = True
    return o


# ==============================================================================
# 1. KAPAL JONG JAWA RAKSASA (Majapahit / Demak abad 16)
# ==============================================================================
def build_kapal_jong():
    G.reset()
    m_jati = G.mat_lukis("jong_jati", "#7a4624", wear="#b98656", dirt="#2e180c", noise=0.18, scale=3.5, rough=0.78)
    m_geladak = G.mat_lukis("jong_geladak", "#a66d3c", wear="#d8a872", dirt="#4a2e16", noise=0.15, scale=4.0, rough=0.80)
    m_merah = G.mat_lukis("jong_merah", "#a8241e", wear="#d96452", dirt="#4a100c", noise=0.12, scale=3.0, rough=0.68)
    m_emas = G.mat_lukis("jong_emas", "#d9a432", wear="#ffe082", dirt="#6a4810", noise=0.10, scale=4.0, rough=0.42, metal=0.25)
    m_layar = G.mat_lukis("jong_layar", "#f2e1be", wear="#fff6e0", dirt="#b09568", noise=0.14, scale=2.5, rough=0.86)

    hull = [make_curved_hull("hull_jong", 9.6, 2.8, 1.75, bow_lift=0.85, stern_lift=0.75)]
    # Pagar tepi geladak & lunas ukiran
    deck = [
        G.box("rail_l", (7.4, 0.12, 0.34), (0.2, 1.25, 1.88), bev=0.02),
        G.box("rail_r", (7.4, 0.12, 0.34), (0.2, -1.25, 1.88), bev=0.02),
        # Kabin buritan bertingkat khas Jong Jawa
        G.box("kabin1", (2.6, 2.25, 1.15), (-3.1, 0, 2.38), bev=0.04),
        G.box("kabin2", (1.8, 1.75, 0.78), (-3.3, 0, 3.25), bev=0.04),
        # 3 Tiang layar kayu jati + palang bambu (yard)
        G.cyl("tiang1", 0.11, 5.2, (-1.4, 0, 4.2), seg=16, bev=0.01),
        G.cyl("tiang2", 0.14, 6.4, (0.9, 0, 4.8), seg=16, bev=0.01),
        G.cyl("tiang3", 0.10, 4.6, (3.1, 0, 3.9), seg=16, bev=0.01),
        G.cyl("bowsp", 0.08, 2.4, (5.2, 0, 2.6), rot=(0, 1.15, 0), seg=12, bev=0.01),
    ]
    # Ornamen atap merah & bendera merah putih
    merah = [
        G.box("atap_k1", (2.85, 2.52, 0.22), (-3.1, 0, 3.02), bev=0.04),
        G.box("atap_k2", (2.05, 1.98, 0.24), (-3.3, 0, 3.74), bev=0.04),
        # Pita merah pada 3 layar tanja
        G.box("pita1", (2.15, 0.18, 0.28), (-1.4, 0.28, 4.55), rot=(0, -0.15, 0), bev=0.015),
        G.box("pita2", (2.68, 0.22, 0.34), (0.9, 0.34, 5.25), rot=(0, -0.15, 0), bev=0.015),
        G.box("pita3", (1.85, 0.18, 0.24), (3.1, 0.26, 4.25), rot=(0, -0.15, 0), bev=0.015),
        # Bendera merah puncak tiang utama
        G.box("bendera_m", (1.25, 0.06, 0.32), (1.55, 0, 7.82), bev=0.01),
    ]
    # List emas ukiran lambung & puncak atap
    emas = [
        G.box("trim_l", (8.2, 0.10, 0.16), (0.1, 1.38, 1.55), bev=0.02),
        G.box("trim_r", (8.2, 0.10, 0.16), (0.1, -1.38, 1.55), bev=0.02),
        G.box("puncak_emas", (0.38, 0.38, 0.42), (-3.3, 0, 4.02), bev=0.04),
        G.box("haluan_emas", (0.45, 0.45, 0.65), (4.7, 0, 2.55), rot=(0, 0.35, 0), bev=0.05),
    ]
    # 3 Layar Tanja melengkung tertiup angin + bagian putih bendera
    layar = [
        make_curved_sail("layar1", 2.2, 2.5, (-1.4, 0.22, 4.45), tilt_y=-0.15, belly=0.35),
        make_curved_sail("layar2", 2.75, 3.1, (0.9, 0.26, 5.15), tilt_y=-0.15, belly=0.45),
        make_curved_sail("layar3", 1.9, 2.2, (3.1, 0.20, 4.15), tilt_y=-0.15, belly=0.32),
        G.box("bendera_p", (1.25, 0.06, 0.32), (1.55, 0, 7.50), bev=0.01),
    ]

    bake_multi_and_export(
        [(hull, m_jati), (deck, m_geladak), (merah, m_merah), (emas, m_emas), (layar, m_layar)],
        "kapal_jong",
        os.path.join(OUT_DIR, "kapal_jong.glb"),
        res=512,
    )


# ==============================================================================
# 2. KAPAL BELANDA KECIL (setengah ukuran Jong Jawa — pembanding skala!)
# ==============================================================================
def build_kapal_belanda():
    G.reset()
    m_kayu = G.mat_lukis("nl_kayu", "#8a603e", wear="#c49c72", dirt="#3b2412", noise=0.16, scale=4.0, rough=0.80)
    m_layar = G.mat_lukis("nl_layar", "#eae3d2", wear="#ffffff", dirt="#a89e8c", noise=0.12, scale=3.0, rough=0.86)
    m_oranye = G.mat_lukis("nl_oranye", "#e66a1e", wear="#ff9d5c", dirt="#7a320a", noise=0.10, scale=3.0, rough=0.72)

    hull = [
        make_curved_hull("hull_nl", 3.6, 1.35, 0.85, bow_lift=0.32, stern_lift=0.38),
        G.cyl("tiang_nl", 0.06, 3.1, (0.1, 0, 2.2), seg=12, bev=0.008),
        G.cyl("palang_nl", 0.04, 1.75, (0.1, 0.06, 2.75), rot=(0, math.pi / 2, 0), seg=10, bev=0.006),
    ]
    layar = [
        make_curved_sail("layar_nl", 1.55, 1.45, (0.1, 0.14, 2.15), tilt_y=0.0, belly=0.26),
    ]
    bendera = [
        G.box("flag_nl", (0.72, 0.04, 0.24), (0.48, 0, 3.65), bev=0.008),
    ]
    bake_multi_and_export(
        [(hull, m_kayu), (layar, m_layar), (bendera, m_oranye)],
        "kapal_belanda",
        os.path.join(OUT_DIR, "kapal_belanda.glb"),
        res=512,
    )


# ==============================================================================
# 3. KINCIR ANGIN BELANDA (Oktagonal Bata + Galeri Kayu + Kubah Hijau Tua)
# ==============================================================================
def build_kincir_angin():
    G.reset()
    m_bata = G.mat_lukis("kincir_bata", "#9c4a36", wear="#cf7c62", dirt="#4a241a", noise=0.18, scale=4.5, rough=0.85)
    m_batu = G.mat_lukis("kincir_batu", "#8e887d", wear="#c4beb2", dirt="#454038", noise=0.16, scale=3.5, rough=0.88)
    m_atap = G.mat_lukis("kincir_atap", "#354a3e", wear="#5c7866", dirt="#1b2620", noise=0.16, scale=4.0, rough=0.78)
    m_kayu = G.mat_lukis("kincir_kayu", "#f2ece0", wear="#ffffff", dirt="#9e9688", noise=0.10, scale=4.0, rough=0.72)

    # Dasar batu oktagonal
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=2.1, radius2=1.9, depth=1.2, location=(0, 0, 0.6))
    base = bpy.context.object
    G.bevel(base, 0.03, 2)

    # Menara bata oktagonal meruncing elegan
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=1.82, radius2=1.18, depth=4.4, location=(0, 0, 3.4))
    tower = bpy.context.object
    G.bevel(tower, 0.03, 2)

    # Kubah atap
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=1.35, radius2=0.15, depth=1.35, location=(0, 0, 6.22))
    cap = bpy.context.object
    G.bevel(cap, 0.03, 2)

    # Galeri kayu melingkar + pintu + jendela berbingkai putih
    kayu = [
        G.cyl("galeri_deck", 2.15, 0.14, (0, 0, 2.25), seg=8, bev=0.02),
        G.box("pintu_frame", (0.86, 0.22, 1.42), (0, -1.85, 0.78), bev=0.02),
        G.box("jen1", (0.62, 0.22, 0.78), (0, -1.48, 3.6), bev=0.02),
        G.box("jen2", (0.62, 0.22, 0.78), (1.42, 0, 3.6), rot=(0, 0, math.pi / 2), bev=0.02),
        G.box("jen3", (0.62, 0.22, 0.78), (-1.42, 0, 3.6), rot=(0, 0, math.pi / 2), bev=0.02),
    ]
    for k in range(8):
        ang = k * math.pi / 4
        kayu.append(G.cyl(f"tiang_g{k}", 0.055, 0.85, (math.cos(ang) * 2.02, math.sin(ang) * 2.02, 2.7), seg=8, bev=0.008))

    bake_multi_and_export(
        [([base], m_batu), ([tower], m_bata), ([cap], m_atap), (kayu, m_kayu)],
        "kincir_angin",
        os.path.join(OUT_DIR, "kincir_angin.glb"),
        res=512,
    )


# ==============================================================================
# 4. RUMAH KANAL AMSTERDAM (Stepped Gable + Kusen Putih + Kaca Gelap + Katrol)
# ==============================================================================
def build_rumah_amsterdam(variant, color_hex, out_name):
    G.reset()
    m_bata = G.mat_lukis("amst_bata", color_hex, wear="#d8b89a", dirt="#3a241a", noise=0.18, scale=4.0, rough=0.84)
    m_kusen = G.mat_lukis("amst_kusen", "#f4efe6", wear="#ffffff", dirt="#a89e90", noise=0.08, scale=4.0, rough=0.65)
    m_kaca = G.mat_lukis("amst_kaca", "#283e54", wear="#6a92b8", dirt="#162230", noise=0.08, scale=3.0, rough=0.18, metal=0.2)
    m_atap = G.mat_lukis("amst_atap", "#3a383c", wear="#6a6870", dirt="#1e1c20", noise=0.14, scale=4.0, rough=0.82)

    h = 6.2 + variant * 0.55
    bata = [
        G.box("badan", (3.2, 3.6, h), (0, 0, h / 2), bev=0.04),
        # Atap tangga khas Amsterdam (stepped gable)
        G.box("gable1", (2.3, 0.35, 0.72), (0, -1.68, h + 0.34), bev=0.03),
        G.box("gable2", (1.45, 0.35, 0.68), (0, -1.68, h + 0.98), bev=0.03),
        G.box("gable3", (0.72, 0.35, 0.45), (0, -1.68, h + 1.48), bev=0.03),
    ]
    atap = [
        G.box("roof_back", (3.0, 3.2, 1.35), (0, 0.15, h + 0.52), bev=0.04),
        # Balok katrol pengangkat barang khas Amsterdam di puncak gable
        G.box("katrol", (0.14, 0.75, 0.14), (0, -2.05, h + 1.42), bev=0.02),
    ]
    kusen = [
        # Lis batu putih di puncak tangga
        G.box("lis0", (3.32, 0.42, 0.12), (0, -1.68, h + 0.02), bev=0.02),
        G.box("lis1", (2.42, 0.42, 0.10), (0, -1.68, h + 0.72), bev=0.02),
        G.box("lis2", (1.56, 0.42, 0.10), (0, -1.68, h + 1.34), bev=0.02),
        G.box("lis3", (0.82, 0.42, 0.10), (0, -1.68, h + 1.72), bev=0.02),
        # Pintu + tangga depan
        G.box("pintu_f", (0.95, 0.18, 1.85), (-0.85, -1.80, 1.05), bev=0.02),
        G.box("tangga", (1.15, 0.55, 0.25), (-0.85, -2.05, 0.12), bev=0.02),
    ]
    kaca = [
        G.box("pintu_daun", (0.75, 0.12, 1.68), (-0.85, -1.84, 1.02), bev=0.015),
    ]
    # Jendela 3 lantai dengan bingkai putih & kaca gelap reflektif
    for floor_z in [1.35, 3.25, 5.10]:
        if floor_z > h - 0.5:
            continue
        xs = [0.75] if floor_z < 2.0 else [-0.82, 0.82]
        for wx in xs:
            kusen.append(G.box("jf", (0.92, 0.16, 1.25), (wx, -1.80, floor_z), bev=0.02))
            kusen.append(G.box("jsill", (1.04, 0.24, 0.10), (wx, -1.84, floor_z - 0.64), bev=0.015))
            kaca.append(G.box("jk", (0.74, 0.10, 1.08), (wx, -1.85, floor_z), bev=0.01))
            # Palang tengah jendela
            kusen.append(G.box("jm1", (0.76, 0.12, 0.06), (wx, -1.88, floor_z), bev=0.005))
            kusen.append(G.box("jm2", (0.06, 0.12, 1.10), (wx, -1.88, floor_z), bev=0.005))

    bake_multi_and_export(
        [(bata, m_bata), (atap, m_atap), (kusen, m_kusen), (kaca, m_kaca)],
        f"rumah_amsterdam_{variant}",
        os.path.join(OUT_DIR, out_name),
        res=512,
    )


if __name__ == "__main__":
    build_kapal_jong()
    build_kapal_belanda()
    build_kincir_angin()
    build_rumah_amsterdam(0, "#8f3b2e", "rumah_amsterdam_a.glb")
    build_rumah_amsterdam(1, "#2f4e64", "rumah_amsterdam_b.glb")
    build_rumah_amsterdam(2, "#b57432", "rumah_amsterdam_c.glb")
    print("ALL_INDO_BELANDA_GLBS_DONE")

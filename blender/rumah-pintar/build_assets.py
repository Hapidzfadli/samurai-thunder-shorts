"""Aset "Rumah Pintar" bergaya acuan (stylized ber-bevel, tekstur lukis di-bake), skala nyata (manusia 1,75 m).

  python3 blender/rumah-pintar/build_assets.py <out_dir> [pratinjau_dir] [nama_aset ...]

Sumbu: Blender X = kanan, -Y = depan rumah, Z = atas  ->  Three.js X kanan, +Z depan, Y atas.
Tiap .glb berisi satu mesh per material (nama material = kunci PARTS) sehingga warna dinding bisa di-tint di Three.js.
Aset:
  rumah         rumah 1 lantai 8 x 6,5 m + garasi 3,6 m, jendela kamar terbuka (kamera bisa masuk), plafon, sekat kamar
  pintu         daun pintu depan 0,98 x 2,12 m (titik asal tengah-bawah; engsel di x = -0,49)
  pintu_garasi  panel garasi 2,96 x 2,36 m (bergerak naik-turun)
  kulkas        kulkas pintar 0,8 x 0,7 x 1,86 m tanpa pintu atas (rongga + rak)
  kulkas_pintu  pintu atas kulkas berengsel (layar wajah ditempel di Three.js)
  robot_vakum   robot vakum r 0,17 m
  speaker       speaker pesta 0,56 x 0,46 x 1,12 m
  laptop        laptop terbuka (layar ditempel di Three.js)
  kotak_surat   tiang + kotak surat 1,15 m (nomor ditempel di Three.js)
  lampu_taman   lampu taman 0,85 m
  penyiram      kepala penyiram rumput
  pagar         segmen pagar kayu 2 m
"""
import math
import os
import sys

import bpy
import mathutils

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "common"))
import gaya_acuan as g  # noqa: E402

PARTS: dict = {}


def add(kind, o):
    PARTS.setdefault(kind, []).append(o)
    return o


def wall_x(kind, x0, x1, y, t, h, holes=(), z0=0.0, bev=0.012):
    """Dinding sejajar X (depan/belakang) dengan lubang [(hx0, hx1, hz0, hz1)] yang tidak tumpang-tindih di X."""
    xs = sorted({x0, x1, *[v for hl in holes for v in hl[:2]]})
    for a, b in zip(xs, xs[1:]):
        cov = [hl for hl in holes if hl[0] <= a + 1e-6 and hl[1] >= b - 1e-6]
        zs = [(z0, h)]
        for hl in cov:
            nz = []
            for za, zb in zs:
                if hl[2] > za:
                    nz.append((za, min(zb, hl[2])))
                if hl[3] < zb:
                    nz.append((max(za, hl[3]), zb))
            zs = nz
        for za, zb in zs:
            if zb - za > 0.01:
                add(kind, g.box("dinding", (b - a, t, zb - za), ((a + b) / 2, y, (za + zb) / 2), bev=bev))


def wall_y(kind, y0, y1, x, t, h, z0=0.0, bev=0.012):
    add(kind, g.box("dinding_samping", (t, y1 - y0, h - z0), (x, (y0 + y1) / 2, (z0 + h) / 2), bev=bev))


def gable(kind, x0, x1, y0, y1, z_eave, z_ridge, over=0.35, thick=0.14):
    """Atap pelana bubungan sejajar X: dua pelat miring + ujung segitiga (gevel) ikut dinding."""
    yc = (y0 + y1) / 2
    half = (y1 - y0) / 2 + over
    rise = z_ridge - z_eave
    ang = math.atan2(rise, (y1 - y0) / 2)
    ln = half / math.cos(ang) + 0.05
    for s in (-1, 1):
        cy = yc + s * half / 2
        cz = z_eave + rise / 2 - over * math.tan(ang) / 2 + thick / 2
        add(kind, g.box("atap", (x1 - x0 + 2 * over * 0.7, ln, thick), (((x0 + x1) / 2), cy, cz),
                        rot=(-s * ang, 0, 0), bev=0.03))
    # genteng: rusuk horizontal tipis agar terbaca bertekstur
    for s in (-1, 1):
        for i in range(1, 6):
            d = half * i / 6
            zz = z_ridge - d * math.tan(ang) + thick / math.cos(ang) + 0.01
            add(kind, g.box("rusuk", (x1 - x0 + 2 * over * 0.7, 0.05, 0.035), ((x0 + x1) / 2, yc + s * d, zz),
                            rot=(-s * ang, 0, 0), bev=0.01))
    add(kind, g.box("bubungan", (x1 - x0 + 2 * over * 0.7 + 0.04, 0.26, 0.16), ((x0 + x1) / 2, yc, z_ridge + thick + 0.02), bev=0.04))
    return ang


def gevel(kind, x, y0, y1, z_eave, z_ridge, t=0.2):
    """Dinding segitiga di ujung atap pelana."""
    me = bpy.data.meshes.new("gevel")
    import bmesh
    bm = bmesh.new()
    prof = [(y0, z_eave), (y1, z_eave), ((y0 + y1) / 2, z_ridge)]
    a = [bm.verts.new((x - t / 2, yy, zz)) for yy, zz in prof]
    b = [bm.verts.new((x + t / 2, yy, zz)) for yy, zz in prof]
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("gevel", me)
    bpy.context.scene.collection.objects.link(o)
    g.bevel(o, 0.012)
    return add(kind, o)


def bingkai(kind, x0, x1, y, z0, z1, w=0.09, d=0.12, ambang=True):
    """List jendela/pintu putih menonjol keluar dari dinding depan."""
    add(kind, g.box("list_atas", (x1 - x0 + 2 * w, d, w), ((x0 + x1) / 2, y, z1 + w / 2), bev=0.015))
    add(kind, g.box("list_kiri", (w, d, z1 - z0), (x0 - w / 2, y, (z0 + z1) / 2), bev=0.015))
    add(kind, g.box("list_kanan", (w, d, z1 - z0), (x1 + w / 2, y, (z0 + z1) / 2), bev=0.015))
    if ambang:
        add(kind, g.box("ambang", (x1 - x0 + 2 * w + 0.1, d + 0.08, 0.07), ((x0 + x1) / 2, y - 0.04, z0 - 0.035), bev=0.015))


# ====================================================================== aset
def rumah():
    T, H = 0.2, 3.0
    X0, X1, Y0, Y1 = -4.0, 4.0, -3.25, 3.25
    yf = Y0 + T / 2
    # lubang depan: jendela kamar (terbuka), pintu, jendela dapur
    win_k = (-3.3, -1.3, 0.9, 2.35)
    door = (0.2, 1.2, 0.0, 2.15)
    win_d = (2.0, 3.4, 1.0, 2.25)
    wall_x("dinding", X0, X1, yf, T, H, holes=(win_k, door, win_d))
    wall_x("dinding", X0, X1, Y1 - T / 2, T, H, holes=((-2.6, -1.4, 1.0, 2.1), (1.6, 2.8, 1.0, 2.1)))
    wall_y("dinding", Y0, Y1, X0 + T / 2, T, H)
    # sekat kamar (x = -0,6) dan sekat dapur-ruang tamu (x = 1,7) dengan pintu dalam
    wall_y("dinding", Y0 + T, -0.2, -0.6, 0.12, H)
    wall_y("dinding", 0.8, Y1 - T, -0.6, 0.12, H)
    add("dinding", g.box("ambang_dalam", (0.12, 1.0, H - 2.1), (-0.6, 0.3, 2.1 + (H - 2.1) / 2), bev=0.01))
    # gevel kiri & kanan rumah utama
    gevel("dinding", X0 + T / 2, Y0, Y1, H, 4.55)
    # garasi (x 4..7,6) dinding sedikit lebih rendah, bukaan 3 m
    GX1, GH = 7.6, 2.8
    wall_x("dinding", X1, GX1, yf, T, GH, holes=((4.3, 7.3, 0.0, 2.42),))
    wall_x("dinding", X1, GX1, Y1 - T / 2, T, GH)
    wall_y("dinding", Y0, Y1, GX1 - T / 2, T, GH)
    wall_y("dinding", Y0, Y1, X1 - T / 2 + 0.2, T, H)  # dinding rumah sisi garasi
    gevel("dinding", GX1 - T / 2, Y0, Y1, GH, 4.05)
    gevel("dinding", X1 + 0.1, Y0, Y1, H, 4.55)
    # atap
    gable("atap", X0, X1, Y0, Y1, H, 4.55)
    gable("atap", X1 + 0.25, GX1, Y0, Y1, GH, 4.05, over=0.3)
    # plafon & lantai dalam
    add("beton", g.box("plafon", (X1 - X0 - 0.2, Y1 - Y0 - 0.2, 0.08), (0, 0, H - 0.04), bev=0))
    add("lantai", g.box("lantai", (X1 - X0 - 0.2, Y1 - Y0 - 0.2, 0.06), (0, 0, 0.12), bev=0))
    add("beton", g.box("lantai_garasi", (GX1 - X1 - 0.2, Y1 - Y0 - 0.2, 0.06), ((X1 + GX1) / 2, 0, 0.04), bev=0))
    # fondasi batu di bawah dinding depan
    add("batu", g.box("fondasi", (X1 - X0 + 0.12, 0.1, 0.32), (0, Y0 - 0.02, 0.16), bev=0.02))
    # list putih: jendela, pintu, lis atap
    bingkai("list", *win_k[:2], Y0 - 0.02, *win_k[2:])
    bingkai("list", *win_d[:2], Y0 - 0.02, *win_d[2:])
    bingkai("list", *door[:2], Y0 - 0.02, 0.15, door[3], ambang=False)
    add("list", g.box("lis_atap", (X1 - X0 + 0.5, 0.12, 0.16), (0, Y0 - 0.02, H + 0.02), bev=0.02))
    add("list", g.box("lis_garasi", (GX1 - X1 + 0.3, 0.12, 0.16), ((X1 + GX1) / 2, Y0 - 0.02, GH + 0.02), bev=0.02))
    bingkai("list", 4.3, 7.3, Y0 - 0.02, 0.0, 2.42, w=0.12, ambang=False)
    # kusen + palang jendela dapur (kaca ditempel di Three.js), daun jendela kamar terbuka ke luar
    add("list", g.box("palang_d", (0.05, 0.06, 1.25), (2.7, Y0 + 0.08, 1.625), bev=0.008))
    for s, xh in ((-1, win_k[0]), (1, win_k[1])):
        add("list", g.box("daun_jendela", (0.9, 0.05, 1.42), (xh + s * 0.04, Y0 - 0.45, 1.625),
                          rot=(0, 0, s * math.radians(-62)), bev=0.012))
    # teras: pelat + 2 anak tangga + kanopi + 2 tiang
    add("beton", g.box("teras", (2.6, 1.5, 0.15), (0.7, Y0 - 0.75, 0.075), bev=0.025))
    add("beton", g.box("tangga1", (1.4, 0.35, 0.1), (0.7, Y0 - 1.67, 0.05), bev=0.02))
    add("atap", g.box("kanopi", (2.9, 1.7, 0.1), (0.7, Y0 - 0.75, 2.62), rot=(math.radians(-8), 0, 0), bev=0.03))
    for x in (-0.45, 1.85):
        add("list", g.cyl("tiang_teras", 0.07, 2.5, (x, Y0 - 1.38, 1.3), seg=16, bev=0.01))
    # talang & pipa
    add("logam", g.cyl("pipa_talang", 0.045, H, (X0 + 0.12, Y0 - 0.06, H / 2), seg=12, bev=0.005))
    # lampu dinding samping pintu
    add("logam", g.box("lampu_dinding", (0.14, 0.12, 0.24), (1.45, Y0 - 0.08, 1.9), bev=0.02))


def pintu():
    add("kayu", g.box("daun", (0.98, 0.05, 2.12), (0, 0, 1.06), bev=0.015))
    for z in (0.55, 1.15):
        add("kayu", g.box("panel", (0.66, 0.03, 0.45), (0, -0.035, z), bev=0.015))
    add("kayu", g.box("bingkai_kaca", (0.5, 0.035, 0.42), (0, -0.03, 1.72), bev=0.012))
    add("kaca", g.box("kaca", (0.4, 0.04, 0.32), (0, -0.032, 1.72), bev=0.005))
    add("logam", g.cyl("gagang", 0.03, 0.08, (0.36, -0.07, 1.0), rot=(math.pi / 2, 0, 0), seg=16, bev=0.006))
    add("logam", g.box("kunci_pintar", (0.09, 0.03, 0.17), (0.36, -0.045, 1.18), bev=0.01))


def pintu_garasi():
    for i in range(6):
        add("panel", g.box("bilah", (2.96, 0.06, 0.39), (0, 0, 0.2 + i * 0.393), bev=0.02))
    add("logam", g.box("pegangan", (0.3, 0.05, 0.05), (0, -0.05, 0.45), bev=0.012))


def kulkas():
    """badan + pintu bawah; pintu atas terpisah (kulkas_pintu) agar bisa dibuka di adegan."""
    add("body", g.box("badan", (0.8, 0.7, 1.86), (0, 0, 0.93), bev=0.06))
    add("dalam", g.box("rongga", (0.68, 0.02, 1.02), (0, -0.351, 1.24), bev=0.01))
    for z in (0.95, 1.25, 1.55):
        add("dalam", g.box("rak", (0.66, 0.3, 0.015), (0, -0.2, z), bev=0.004))
    add("body", g.box("pintu_bawah", (0.78, 0.04, 0.6), (0, -0.37, 0.33), bev=0.03))
    add("logam", g.box("gagang", (0.04, 0.06, 0.35), (0.31, -0.42, 0.38), bev=0.015))
    add("gelap", g.box("kaki", (0.74, 0.62, 0.05), (0, 0, 0.025), bev=0.01))


def kulkas_pintu():
    """pintu atas kulkas 0,78 x 1,18 m (titik asal tengah-bawah = x 0, z 0,65 di kulkas; engsel x = -0,39)."""
    add("body", g.box("pintu_atas", (0.78, 0.04, 1.18), (0, -0.37, 1.24), bev=0.03))
    add("logam", g.box("gagang", (0.04, 0.06, 0.75), (0.31, -0.42, 1.24), bev=0.015))
    add("gelap", g.box("bingkai_layar", (0.42, 0.02, 0.32), (-0.08, -0.395, 1.42), bev=0.02))


def robot_vakum():
    add("body", g.cyl("badan", 0.17, 0.07, (0, 0, 0.045), seg=40, bev=0.02))
    add("gelap", g.cyl("bemper", 0.172, 0.035, (0, 0, 0.03), seg=40, bev=0.01))
    add("gelap", g.cyl("sensor", 0.045, 0.03, (0, 0.05, 0.09), seg=24, bev=0.01))
    add("logam", g.cyl("tombol", 0.02, 0.012, (0, -0.06, 0.082), seg=16, bev=0.004))


def speaker():
    add("body", g.box("kabinet", (0.56, 0.46, 1.12), (0, 0, 0.56), bev=0.04))
    for z, r in ((0.36, 0.19), (0.82, 0.12)):
        add("logam", g.cyl("cincin", r + 0.03, 0.03, (0, -0.235, z), rot=(math.pi / 2, 0, 0), seg=36, bev=0.008))
        add("gelap", g.cyl("woofer", r, 0.04, (0, -0.225, z), rot=(math.pi / 2, 0, 0), seg=36, bev=0.012))
    add("logam", g.cyl("tweeter", 0.04, 0.03, (0, -0.24, 1.02), rot=(math.pi / 2, 0, 0), seg=20, bev=0.006))
    add("gelap", g.box("pegangan", (0.3, 0.05, 0.04), (0, 0, 1.14), bev=0.012))
    for x in (-0.24, 0.24):
        add("gelap", g.cyl("roda", 0.04, 0.04, (x, 0.18, 0.02), rot=(0, math.pi / 2, 0), seg=16, bev=0.006))


def laptop():
    add("body", g.box("alas", (0.34, 0.24, 0.018), (0, 0, 0.009), bev=0.006))
    add("gelap", g.box("keyboard", (0.29, 0.12, 0.003), (0, 0.02, 0.019), bev=0))
    a = math.radians(105 - 90)
    add("body", g.box("tutup", (0.34, 0.012, 0.23), (0, 0.12 + 0.115 * math.sin(a), 0.018 + 0.115 * math.cos(a)), rot=(-a, 0, 0), bev=0.006))
    add("gelap", g.box("stiker", (0.07, 0.003, 0.07), (0.06, 0.128 + 0.115 * math.sin(a), 0.14), rot=(-a, 0, 0), bev=0))


def kotak_surat():
    add("kayu", g.box("tiang", (0.09, 0.09, 1.0), (0, 0, 0.5), bev=0.012))
    add("body", g.box("kotak", (0.26, 0.48, 0.2), (0, 0, 1.06), bev=0.03))
    add("body", g.cyl("atap_kotak", 0.13, 0.48, (0, 0, 1.16), rot=(math.pi / 2, 0, 0), seg=24, bev=0.015))
    add("merah", g.box("bendera", (0.02, 0.04, 0.16), (0.14, 0.12, 1.12), bev=0.006))


def lampu_taman():
    add("logam", g.cyl("tiang", 0.035, 0.7, (0, 0, 0.35), seg=16, bev=0.008))
    add("logam", g.cyl("alas", 0.08, 0.05, (0, 0, 0.025), seg=20, bev=0.01))
    add("kaca", g.cyl("kap", 0.07, 0.12, (0, 0, 0.76), seg=20, bev=0.01))
    add("logam", g.cyl("topi", 0.1, 0.03, (0, 0, 0.835), seg=20, bev=0.01))


def penyiram():
    add("gelap", g.cyl("alas", 0.06, 0.03, (0, 0, 0.015), seg=20, bev=0.008))
    add("logam", g.cyl("leher", 0.018, 0.12, (0, 0, 0.09), seg=12, bev=0.004))
    add("logam", g.box("kepala", (0.09, 0.04, 0.035), (0, 0, 0.16), bev=0.008))


def pagar():
    for x in (-1.0, 1.0):
        add("kayu", g.box("tiang", (0.1, 0.1, 1.0), (x, 0, 0.5), bev=0.015))
    for z in (0.28, 0.72):
        add("kayu", g.box("palang", (2.0, 0.05, 0.08), (0, 0.06, z), bev=0.01))
    for i in range(10):
        x = -0.9 + i * 0.2
        add("kayu", g.box("bilah", (0.09, 0.03, 0.88), (x, 0.1, 0.44), bev=0.01))
        add("kayu", g.box("ujung", (0.064, 0.03, 0.064), (x, 0.1, 0.89), rot=(0, math.radians(45), 0), bev=0.006))


ASET = {
    "rumah": (rumah, {
        "dinding": ("#efe2c6", "#fff7e6", "#6b5a44", 0.9, 0.0, 0.1, 0.25, 0.18, 0.7, 2048),
        "atap": ("#b65a3c", "#e39a72", "#4a2a1c", 0.75, 0.0, 0.14, 0.35, 0.0, 1.6, 2048),
        "list": ("#f7f3ea", "#ffffff", "#8a7e6a", 0.6, 0.0, 0.05, 0.3, 0.1, 3, 1024),
        "beton": ("#b9b2a5", "#e1dccf", "#5e574b", 0.9, 0.0, 0.12, 0.4, 0.3, 2, 1024),
        "lantai": ("#a8794e", "#d0a271", "#5e4128", 0.5, 0.0, 0.12, 0.2, 0.0, 3, 1024),
        "batu": ("#8f8576", "#c8bda9", "#4a4236", 0.95, 0.0, 0.2, 0.5, 0.4, 5, 512),
        "logam": ("#3c3a38", "#8c8780", "#2a241c", 0.4, 0.4, 0.06, 0.4, 0.0, 4, 256),
    }),
    "pintu": (pintu, {
        "kayu": ("#7b4a2c", "#c2875a", "#3a2214", 0.6, 0.0, 0.14, 0.4, 0.2, 4, 512),
        "kaca": ("#2a3a4a", "#9fb7c8", "#1a2028", 0.1, 0.0, 0.05, 0.2, 0.0, 3, 128),
        "logam": ("#c9a65a", "#fff1c0", "#5a4a22", 0.3, 0.6, 0.05, 0.5, 0.0, 4, 128),
    }),
    "pintu_garasi": (pintu_garasi, {
        "panel": ("#e9e4da", "#ffffff", "#7a7262", 0.6, 0.1, 0.06, 0.35, 0.25, 2, 1024),
        "logam": ("#4a4744", "#9a958d", "#2a241c", 0.4, 0.4, 0.05, 0.4, 0.0, 4, 128),
    }),
    "kulkas": (kulkas, {
        "body": ("#e8ecef", "#ffffff", "#8a8f94", 0.35, 0.15, 0.05, 0.4, 0.12, 2, 1024),
        "logam": ("#9aa1a8", "#eef2f5", "#4a4f54", 0.25, 0.7, 0.05, 0.5, 0.0, 4, 256),
        "gelap": ("#1c1f24", "#4a5058", "#0c0d10", 0.3, 0.1, 0.05, 0.3, 0.0, 4, 256),
        "dalam": ("#dfe8ee", "#ffffff", "#9aa6ae", 0.4, 0.0, 0.04, 0.2, 0.0, 3, 256),
    }),
    "kulkas_pintu": (kulkas_pintu, {
        "body": ("#e8ecef", "#ffffff", "#8a8f94", 0.35, 0.15, 0.05, 0.4, 0.12, 2, 512),
        "logam": ("#9aa1a8", "#eef2f5", "#4a4f54", 0.25, 0.7, 0.05, 0.5, 0.0, 4, 128),
        "gelap": ("#1c1f24", "#4a5058", "#0c0d10", 0.3, 0.1, 0.05, 0.3, 0.0, 4, 128),
    }),
    "robot_vakum": (robot_vakum, {
        "body": ("#f2f2f0", "#ffffff", "#8a8a88", 0.35, 0.05, 0.05, 0.4, 0.2, 3, 512),
        "gelap": ("#24262a", "#5a5e66", "#101114", 0.4, 0.1, 0.05, 0.3, 0.0, 4, 256),
        "logam": ("#3fb8e0", "#b8ecff", "#1a5a70", 0.3, 0.2, 0.05, 0.3, 0.0, 4, 64),
    }),
    "speaker": (speaker, {
        "body": ("#2a2a2e", "#6a6a72", "#121214", 0.6, 0.0, 0.08, 0.5, 0.2, 3, 1024),
        "logam": ("#9a9ea4", "#e8ecf0", "#4a4e54", 0.3, 0.6, 0.05, 0.5, 0.0, 4, 256),
        "gelap": ("#141416", "#3a3a40", "#08080a", 0.5, 0.0, 0.05, 0.3, 0.0, 4, 256),
    }),
    "laptop": (laptop, {
        "body": ("#b8bcc2", "#eef0f2", "#5a5e64", 0.35, 0.5, 0.04, 0.5, 0.0, 4, 512),
        "gelap": ("#1e2024", "#4a4e56", "#0c0d10", 0.5, 0.0, 0.05, 0.3, 0.0, 6, 256),
    }),
    "kotak_surat": (kotak_surat, {
        "kayu": ("#7a5a3a", "#b88c60", "#3a2816", 0.8, 0.0, 0.16, 0.4, 0.3, 5, 256),
        "body": ("#3a6a8a", "#8cc0dc", "#1a3040", 0.5, 0.3, 0.08, 0.5, 0.2, 3, 512),
        "merah": ("#d6402e", "#ff9a7a", "#6a1a10", 0.5, 0.0, 0.05, 0.3, 0.0, 4, 64),
    }),
    "lampu_taman": (lampu_taman, {
        "logam": ("#2e3034", "#7a7e86", "#141518", 0.45, 0.4, 0.05, 0.5, 0.2, 4, 256),
        "kaca": ("#fff2c8", "#ffffff", "#c8b070", 0.2, 0.0, 0.05, 0.2, 0.0, 3, 128),
    }),
    "penyiram": (penyiram, {
        "gelap": ("#2a5a34", "#6aa078", "#142a18", 0.5, 0.0, 0.05, 0.3, 0.2, 4, 128),
        "logam": ("#9aa0a6", "#e6eaee", "#4a4e54", 0.3, 0.6, 0.05, 0.5, 0.0, 4, 128),
    }),
    "pagar": (pagar, {
        "kayu": ("#f1ece0", "#ffffff", "#8a806c", 0.75, 0.0, 0.08, 0.45, 0.35, 4, 1024),
    }),
}


def bangun(nama):
    g.reset()
    PARTS.clear()
    fn, mats = ASET[nama]
    fn()
    objs = []
    for k, ps in PARTS.items():
        base, wear, dirt, rough, metal, noise, wear_amt, dirt_h, scale, res = mats[k]
        o = g.join(ps, f"{nama}_{k}")
        for p in o.data.polygons:
            p.use_smooth = True
        m = g.mat_lukis(k, base, wear=wear, dirt=dirt, rough=rough, metal=metal, noise=noise,
                        wear_amt=wear_amt, dirt_h=dirt_h, scale=scale)
        g.setmat(o, m)
        o["_res"] = res
        objs.append(o)
    return objs


def ekspor_banyak(objs, path, asal=None):
    """Titik asal gabungan di tengah-bawah (atau `asal` tetap), satu .glb berisi satu mesh per material."""
    bpy.context.view_layer.update()
    ws = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    base = mathutils.Vector(asal) if asal is not None else mathutils.Vector(((min(w.x for w in ws) + max(w.x for w in ws)) / 2,
                             (min(w.y for w in ws) + max(w.y for w in ws)) / 2, min(w.z for w in ws)))
    for o in objs:
        o.data.transform(o.matrix_world)
        o.matrix_world = mathutils.Matrix.Translation(-base)
        o.data.transform(o.matrix_world)
        o.matrix_world = mathutils.Matrix.Identity(4)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_yup=True,
                              export_apply=True, export_image_format="JPEG", export_jpeg_quality=88)
    mn = [min(w[i] for w in ws) for i in range(3)]
    mx = [max(w[i] for w in ws) for i in range(3)]
    tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)
    print("%-13s pusat-bawah (%.2f, %.2f, %.2f)  ukuran %.2f x %.2f x %.2f m  segitiga %d" % (
        os.path.basename(path), base.x, base.y, base.z, mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2], tri), flush=True)


def main():
    out = sys.argv[1]
    prev = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "-" else None
    pilih = sys.argv[3:] or list(ASET)
    os.makedirs(out, exist_ok=True)
    for nama in pilih:
        objs = bangun(nama)
        if not os.environ.get("TANPA_BAKE"):
            for o in objs:
                g.bake_albedo(o, int(o["_res"]))
        # rumah: titik asal = pusat rumah utama di lantai (tanpa garasi) agar koordinat adegan mudah dibaca
        ekspor_banyak(objs, os.path.join(out, nama + ".glb"), (0, 0, 0) if nama == "rumah" else None)
        if prev and nama in ("rumah", "kulkas"):
            os.makedirs(prev, exist_ok=True)
            g.cahaya_acuan()
            if nama == "rumah":
                g.kamera((7.5, -16, 4.5), (1.8, 0, 1.6), 30)
            else:
                g.kamera((1.6, -2.6, 1.3), (0, 0, 0.9), 45)
            g.render(os.path.join(prev, f"{nama}.png"), int(os.environ.get("PRATINJAU_W", 1080)), int(os.environ.get("PRATINJAU_H", 1350)))


if __name__ == "__main__":
    main()

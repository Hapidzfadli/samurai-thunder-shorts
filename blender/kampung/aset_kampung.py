"""Aset gaya acuan untuk video fiksi "Dimas Genteng": kampung Indonesia saat golden hour.

  python3 blender/kampung/aset_kampung.py <out_dir>          (ASET=nama1,nama2 untuk sebagian)

Resep rules/gaya-sinematik.md §8: stylized ber-bevel, detail besar dimodelkan (genteng berbaris, kusen, teralis,
rangka menara, papan bale), material lukis prosedural di-bake ke albedo (blender/common/gaya_acuan.py).
Muka bangunan menghadap -Y Blender (= +Z Three.js setelah ekspor Y-up: z_three = -y_blender); titik asal tengah-bawah.
Layar (monitor, papan LED) & teks dibuat di Three.js (kanvas) agar bisa beranimasi.
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "common"))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kota"))
import gaya_acuan as g  # noqa: E402
from aset_lodz import Kit, ekspor, prisma  # noqa: E402

# ------------------------------------------------------------------ palet material
def M():
    return {
        "tembok": lambda c: g.mat_lukis("tembok_" + c[1:], c, wear="#fff8e8", dirt="#6a5a44", rough=0.92, noise=0.12, wear_amt=0.35, dirt_h=0.55, scale=1.6, edge=0.05),
        "genteng": g.mat_lukis("genteng", "#b8502e", wear="#e8946a", dirt="#4a2a1a", rough=0.75, noise=0.16, wear_amt=0.5, dirt_h=0.2, scale=3, edge=0.03),
        "kayu": g.mat_lukis("kayu", "#7a4a2a", wear="#c08a5a", dirt="#3a2414", rough=0.8, noise=0.18, wear_amt=0.45, scale=5),
        "kusen": lambda c: g.mat_lukis("kusen_" + c[1:], c, wear="#f4f0e0", dirt="#2a2a22", rough=0.55, noise=0.08, wear_amt=0.55, scale=4, edge=0.02),
        "kaca": g.mat_lukis("kaca", "#2c4050", wear="#a8c8d8", dirt="#2c4050", rough=0.1, noise=0.05, wear_amt=0.2, dirt_h=0.0),
        "dasar": g.mat_lukis("dasar", "#8a8478", wear="#c8c0b0", dirt="#4a4438", rough=0.95, noise=0.15, scale=2.5),
        "seng": g.mat_lukis("seng", "#9aa4a8", wear="#e0e8ec", dirt="#6a5038", rough=0.45, metal=0.5, noise=0.14, wear_amt=0.4, dirt_h=0.4, scale=2),
        "besi": g.mat_lukis("besi", "#4e5458", wear="#a0a8ac", dirt="#5a3a22", rough=0.5, metal=0.6, noise=0.12, wear_amt=0.5, scale=3),
    }


def genteng_atap(k, key, W, D, top, rise, over=0.6, x_over=0.35, step=0.34):
    """atap pelana genteng: prisma + baris genteng menonjol di kedua sisi + bubungan + lisplang"""
    half = D / 2 + over
    k.add(key, prisma("atap", [(-half, top), (0, top + rise), (half, top)], -W / 2 - x_over, W / 2 + x_over, bev=0.05))
    a = math.atan2(rise, half)
    L = math.hypot(half, rise)
    for s in (-1, 1):
        t = step * 0.5
        while t < L - 0.05:
            y = s * (half - t * math.cos(a))
            z = top + t * math.sin(a) + 0.045
            k.add(key, g.box("baris_genteng", (W + 2 * x_over + 0.04, 0.16, 0.06), (0, y, z), rot=(s * a, 0, 0), bev=0.025))
            t += step
    k.add(key, g.cyl("bubungan", 0.13, W + 2 * x_over + 0.1, (0, 0, top + rise + 0.04), rot=(0, math.pi / 2, 0), seg=16, bev=0.02))
    return a


def jendela(k, kunci_kusen, x, y, z, w=1.1, h=1.2, terbuka=False):
    """kusen kayu + kaca + teralis tipis + ambang; muka di bidang y (−Y = depan)"""
    if not terbuka:
        k.add("kaca", g.box("kaca", (w - 0.12, 0.05, h - 0.12), (x, y - 0.01, z), bev=0.01))
    t = 0.08
    for dz in (-h / 2, h / 2):
        k.add(kunci_kusen, g.box("kusen_h", (w + 0.06, 0.1, t), (x, y - 0.03, z + dz), bev=0.015))
    for dx in (-w / 2, w / 2):
        k.add(kunci_kusen, g.box("kusen_v", (t, 0.1, h + 0.06), (x + dx, y - 0.03, z), bev=0.015))
    if not terbuka:
        k.add(kunci_kusen, g.box("mullion", (0.05, 0.08, h), (x, y - 0.04, z), bev=0.01))
        for dz in (-h * 0.18, h * 0.18):
            k.add(kunci_kusen, g.box("palang", (w, 0.08, 0.04), (x, y - 0.04, z + dz), bev=0.01))
    k.add("dasar", g.box("ambang", (w + 0.22, 0.2, 0.08), (x, y - 0.08, z - h / 2 - 0.08), bev=0.02))
    k.add("tembok_aksen", g.box("lis_atas", (w + 0.3, 0.14, 0.12), (x, y - 0.05, z + h / 2 + 0.14), bev=0.03))


def rumah(nama, dinding, kusen, W=7.0, D=7.5, H=3.0, teras=True, parabola=False, aksen=None):
    m = M()
    k = Kit(nama, {"tembok": m["tembok"](dinding), "tembok_aksen": m["tembok"](aksen or "#f4ece0"), "genteng": m["genteng"], "kayu": m["kayu"],
                   "kusen": m["kusen"](kusen), "kaca": m["kaca"], "dasar": m["dasar"], "besi": m["besi"]})
    z0 = 0.35
    k.add("dasar", g.box("pondasi", (W + 0.12, D + 0.12, z0), (0, 0, z0 / 2), bev=0.04))
    k.add("tembok", g.box("dinding", (W, D, H), (0, 0, z0 + H / 2), bev=0.06))
    k.add("tembok_aksen", g.box("lis_bawah", (W + 0.06, D + 0.06, 0.3), (0, 0, z0 + 0.15), bev=0.03))
    k.add("tembok_aksen", g.box("ring_balok", (W + 0.08, D + 0.08, 0.22), (0, 0, z0 + H - 0.05), bev=0.04))
    yf = -D / 2
    # pintu panel kayu + kusen + gagang
    k.add("kayu", g.box("pintu", (0.95, 0.08, 2.1), (-W * 0.22, yf - 0.02, z0 + 1.05), bev=0.02))
    for dz in (0.5, 1.5):
        k.add("kayu", g.box("panel", (0.7, 0.04, 0.6), (-W * 0.22, yf - 0.07, z0 + dz), bev=0.015))
    k.add("kusen", g.box("kusen_pintu", (1.15, 0.12, 2.25), (-W * 0.22, yf - 0.01, z0 + 1.12), bev=0.02))
    k.add("besi", g.cyl("gagang", 0.03, 0.12, (-W * 0.22 + 0.35, yf - 0.12, z0 + 1.05), rot=(math.pi / 2, 0, 0), seg=10, bev=0))
    jendela(k, "kusen", W * 0.18, yf, z0 + 1.6)
    jendela(k, "kusen", W * 0.38, yf, z0 + 1.6, w=0.8)
    for x in (-W * 0.4, W * 0.4):  # jendela samping/belakang sederhana
        jendela(k, "kusen", x, -yf + 0.08, z0 + 1.6)
    # lubang angin (roster) di atas pintu
    for i in range(3):
        k.add("tembok_aksen", g.box("roster", (0.22, 0.06, 0.22), (-W * 0.22 - 0.26 + i * 0.26, yf - 0.03, z0 + 2.55), bev=0.02))
    a = genteng_atap(k, "genteng", W, D, z0 + H + 0.06, 2.0)
    # lisplang (papan tepi atap) depan-belakang
    for s in (-1, 1):
        k.add("kayu", g.box("lisplang", (W + 0.8, 0.05, 0.22), (0, s * (D / 2 + 0.62), z0 + H + 0.02), bev=0.015))
    # talang + pipa turun
    k.add("besi", g.cyl("pipa", 0.05, z0 + H, (W / 2 + 0.08, yf + 0.25, (z0 + H) / 2), seg=10, bev=0))
    if teras:
        k.add("dasar", g.box("lantai_teras", (W * 0.8, 1.8, 0.3), (0, yf - 0.9, 0.15), bev=0.04))
        for x in (-W * 0.38, W * 0.38):
            k.add("kayu", g.box("tiang_teras", (0.18, 0.18, H - 0.2), (x, yf - 1.65, 0.3 + (H - 0.2) / 2), bev=0.03))
        # atap teras genteng miring
        pa = math.atan2(0.5, 1.9)
        k.add("genteng", g.box("atap_teras", (W * 0.86, 2.0, 0.12), (0, yf - 0.95, z0 + H - 0.1), rot=(pa, 0, 0), bev=0.04))
        for i in range(5):
            k.add("genteng", g.box("baris_teras", (W * 0.86, 0.14, 0.05), (0, yf - 0.2 - i * 0.37, z0 + H - 0.1 - (i * 0.37 - 0.75) * math.tan(pa) + 0.07), rot=(pa, 0, 0), bev=0.02))
        k.add("kayu", g.box("balok_teras", (W * 0.8, 0.14, 0.16), (0, yf - 1.65, z0 + H - 0.42), bev=0.02))
    if parabola:
        k.add("besi", g.cyl("tiang_parabola", 0.04, 0.9, (W * 0.3, 0.8, z0 + H + 1.6), seg=10, bev=0))
        k.add("besi", g.cyl("piring", 0.55, 0.06, (W * 0.3, 0.7, z0 + H + 2.1), rot=(1.1, 0, 0.3), seg=32, bev=0.02))
    return k


def rumah_dimas():
    """rumah 2 lantai; kamar Dimas di lantai 2 depan: dinding berlubang jendela besar (kamera terbang masuk),
    daun jendela terbuka. Ruang dalam kamar (x ±2.85, y −3.15..0, z 3.55..6.25) diisi di Three.js."""
    m = M()
    W, D, H1, H2, z0 = 6.4, 7.0, 3.0, 2.9, 0.35
    k = Kit("rumah_dimas", {"tembok": m["tembok"]("#7fb8ae"), "tembok_aksen": m["tembok"]("#f2ece0"), "genteng": m["genteng"], "kayu": m["kayu"],
                            "kusen": m["kusen"]("#f2efe6"), "kaca": m["kaca"], "dasar": m["dasar"], "besi": m["besi"]})
    k.add("dasar", g.box("pondasi", (W + 0.12, D + 0.12, z0), (0, 0, z0 / 2), bev=0.04))
    k.add("tembok", g.box("lantai1", (W, D, H1), (0, 0, z0 + H1 / 2), bev=0.06))
    k.add("tembok_aksen", g.box("lis_bawah", (W + 0.06, D + 0.06, 0.3), (0, 0, z0 + 0.15), bev=0.03))
    k.add("tembok_aksen", g.box("plat_lantai2", (W + 0.3, D + 0.3, 0.22), (0, 0, z0 + H1 + 0.05), bev=0.05))
    yf = -D / 2
    k.add("kayu", g.box("pintu", (0.95, 0.08, 2.1), (-W * 0.25, yf - 0.02, z0 + 1.05), bev=0.02))
    k.add("kusen", g.box("kusen_pintu", (1.15, 0.12, 2.25), (-W * 0.25, yf - 0.01, z0 + 1.12), bev=0.02))
    jendela(k, "kusen", W * 0.2, yf, z0 + 1.6, w=1.4)
    # lantai 2 = cangkang: dinding tipis berlubang jendela kamar
    zb = z0 + H1 + 0.16
    t = 0.18
    wx0, wx1, wz0, wz1 = -0.95, 0.95, zb + 0.85, zb + 2.25  # lubang jendela kamar (lebar 1.9, tinggi 1.4)
    k.add("tembok", g.box("d2_kiri", ((wx0 + W / 2), t, H2), ((-W / 2 + wx0) / 2, yf + t / 2, zb + H2 / 2), bev=0.04))
    k.add("tembok", g.box("d2_kanan", ((W / 2 - wx1), t, H2), ((W / 2 + wx1) / 2, yf + t / 2, zb + H2 / 2), bev=0.04))
    k.add("tembok", g.box("d2_bawah", (wx1 - wx0, t, wz0 - zb), (0, yf + t / 2, (zb + wz0) / 2), bev=0.02))
    k.add("tembok", g.box("d2_atas", (wx1 - wx0, t, zb + H2 - wz1), (0, yf + t / 2, (wz1 + zb + H2) / 2), bev=0.02))
    k.add("tembok", g.box("d2_belakang", (W, t, H2), (0, -yf - t / 2, zb + H2 / 2), bev=0.04))
    for s in (-1, 1):
        k.add("tembok", g.box("d2_sisi", (t, D, H2), (s * (W / 2 - t / 2), 0, zb + H2 / 2), bev=0.04))
    k.add("tembok_aksen", g.box("plafon", (W, D, 0.14), (0, 0, zb + H2 + 0.05), bev=0.03))
    # kusen jendela kamar + daun jendela terbuka keluar (engsel di sisi)
    jendela(k, "kusen", 0, yf, (wz0 + wz1) / 2, w=wx1 - wx0, h=wz1 - wz0, terbuka=True)
    for s in (-1, 1):
        x = s * (wx1 + 0.02)
        k.add("kusen", g.box("daun", (0.06, 0.48, wz1 - wz0 - 0.06), (x + s * 0.03, yf - 0.26, (wz0 + wz1) / 2), rot=(0, 0, -s * 0.35), bev=0.015))
        k.add("kaca", g.box("daun_kaca", (0.02, 0.36, wz1 - wz0 - 0.3), (x + s * 0.06, yf - 0.26, (wz0 + wz1) / 2), rot=(0, 0, -s * 0.35), bev=0.005))
    # jendela samping lantai 2 (biasa)
    jendela(k, "kusen", W * 0.36, yf, zb + 1.5, w=0.9)
    jendela(k, "kusen", -W * 0.36, yf, zb + 1.5, w=0.9)
    # balkon kecil: plat + pagar besi tempa
    k.add("dasar", g.box("balkon", (2.6, 0.7, 0.14), (0, yf - 0.35, zb - 0.02), bev=0.03))
    for i in range(9):
        k.add("besi", g.cyl("jeruji", 0.018, 0.8, (-1.25 + i * 0.3125, yf - 0.68, zb + 0.45), seg=8, bev=0))
    k.add("besi", g.box("pegangan", (2.6, 0.06, 0.05), (0, yf - 0.68, zb + 0.86), bev=0.01))
    genteng_atap(k, "genteng", W, D, zb + H2 + 0.12, 2.1)
    for s in (-1, 1):
        k.add("kayu", g.box("lisplang", (W + 0.8, 0.05, 0.22), (0, s * (D / 2 + 0.62), zb + H2 + 0.08), bev=0.015))
    # antena TV tua di atap (detail kampung)
    k.add("besi", g.cyl("tiang_antena", 0.025, 2.2, (-W * 0.3, 0.6, zb + H2 + 2.6), seg=8, bev=0))
    for i, L in enumerate((1.2, 1.0, 0.8, 0.6)):
        k.add("besi", g.cyl("batang_antena", 0.012, L, (-W * 0.3, 0.6, zb + H2 + 3.1 + i * 0.16), rot=(0, math.pi / 2, 0.3), seg=6, bev=0))
    k.add("besi", g.cyl("pipa", 0.05, zb + H2, (W / 2 + 0.08, yf + 0.25, (zb + H2) / 2), seg=10, bev=0))
    return k


def menara_air():
    m = M()
    k = Kit("menara_air", {"besi": m["besi"], "tandon": g.mat_lukis("tandon", "#2a74c8", wear="#9ac8f0", dirt="#2a3a4a", rough=0.35, noise=0.06, wear_amt=0.35, dirt_h=0.3, scale=3),
                           "pompa": g.mat_lukis("pompa", "#2f8a4a", wear="#9ad8a8", dirt="#2a3a22", rough=0.5, metal=0.3, noise=0.08, wear_amt=0.5, scale=4),
                           "dasar": m["dasar"], "kayu": m["kayu"]})
    Hm, s0, s1 = 5.6, 1.35, 1.0
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.add("dasar", g.box("umpak", (0.45, 0.45, 0.3), (sx * s0, sy * s0, 0.15), bev=0.04))
            ang = math.atan2(s0 - s1, Hm)
            k.add("besi", g.cyl("kaki", 0.07, Hm + 0.1, (sx * (s0 + s1) / 2, sy * (s0 + s1) / 2, 0.3 + Hm / 2), rot=(-sy * ang, sx * ang, 0), seg=12, bev=0.01))
    for lv in range(3):  # bresing silang tiap sisi
        z0 = 0.6 + lv * 1.75
        z1 = z0 + 1.6
        r0 = s0 - (s0 - s1) * (z0 - 0.3) / Hm
        r1 = s0 - (s0 - s1) * (z1 - 0.3) / Hm
        for side in range(4):
            for d in (-1, 1):
                L = math.hypot(r0 + r1, z1 - z0)
                an = math.atan2(r0 + r1, z1 - z0) * d
                if side < 2:
                    y = (1 if side == 0 else -1) * (r0 + r1) / 2
                    k.add("besi", g.box("bresing", (0.05, 0.05, L), (0, y, (z0 + z1) / 2), rot=(0, an, 0), bev=0.01))
                else:
                    x = (1 if side == 2 else -1) * (r0 + r1) / 2
                    k.add("besi", g.box("bresing", (0.05, 0.05, L), (x, 0, (z0 + z1) / 2), rot=(an, 0, 0), bev=0.01))
        k.add("besi", g.box("ring_h", (2 * r1 + 0.1, 0.06, 0.06), (0, r1, z1), bev=0.01))
        k.add("besi", g.box("ring_h", (2 * r1 + 0.1, 0.06, 0.06), (0, -r1, z1), bev=0.01))
    zt = 0.3 + Hm
    k.add("kayu", g.box("platform", (2.6, 2.6, 0.16), (0, 0, zt), bev=0.03))
    for i in range(8):
        k.add("kayu", g.box("papan_platform", (2.6, 0.3, 0.04), (0, -1.15 + i * 0.33, zt + 0.1), bev=0.012))
    # tandon plastik biru bergaris + tutup
    k.add("tandon", g.cyl("tandon", 0.95, 1.9, (0, 0, zt + 1.12), seg=48, bev=0.08))
    for i in range(5):
        k.add("tandon", g.cyl("rusuk", 0.985, 0.09, (0, 0, zt + 0.42 + i * 0.36), seg=48, bev=0.03))
    k.add("tandon", g.cyl("tutup", 0.42, 0.18, (0, 0, zt + 2.12), seg=32, bev=0.05))
    # pipa keluar (tempat air menyembur) + pipa turun ke pompa
    k.add("besi", g.cyl("pipa_samping", 0.07, 0.8, (0, -1.2, zt + 0.5), rot=(math.pi / 2, 0, 0), seg=12, bev=0))
    k.add("besi", g.cyl("pipa_turun", 0.06, zt + 0.5, (0.9, -1.0, (zt + 0.5) / 2), seg=12, bev=0))
    k.add("pompa", g.box("pompa", (0.7, 0.5, 0.55), (0.9, -1.55, 0.58), bev=0.06))
    k.add("pompa", g.cyl("motor", 0.2, 0.5, (0.9, -1.85, 0.58), rot=(math.pi / 2, 0, 0), seg=20, bev=0.03))
    k.add("besi", g.cyl("roda_katup", 0.16, 0.04, (0.9, -1.0, 1.3), rot=(math.pi / 2, 0, 0), seg=16, bev=0.01))
    k.add("dasar", g.box("alas_pompa", (1.0, 0.9, 0.3), (0.9, -1.55, 0.15), bev=0.04))
    # tangga
    for sx in (-0.22, 0.22):
        k.add("besi", g.cyl("rel_tangga", 0.025, zt, (-1.2 + sx, -1.25, zt / 2), rot=(0.12, 0, 0), seg=8, bev=0))
    for i in range(int(zt / 0.35)):
        k.add("besi", g.cyl("anak_tangga", 0.018, 0.46, (-1.2, -1.25 + (zt / 2 - (0.3 + i * 0.35)) * math.tan(0.12), 0.3 + i * 0.35), rot=(0, math.pi / 2, 0), seg=6, bev=0))
    return k


def pos_ronda():
    m = M()
    k = Kit("pos_ronda", {"kayu": m["kayu"], "genteng": m["genteng"], "dasar": m["dasar"], "besi": m["besi"],
                          "cat": g.mat_lukis("cat_pos", "#e8b830", wear="#fff0b0", dirt="#5a4a20", rough=0.6, noise=0.1, wear_amt=0.5, scale=3),
                          "toa": g.mat_lukis("toa", "#c8ccd0", wear="#ffffff", dirt="#5a5a50", rough=0.4, metal=0.4, noise=0.06, wear_amt=0.3, scale=4)})
    W, D = 3.0, 2.4
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.add("dasar", g.box("umpak", (0.3, 0.3, 0.25), (sx * (W / 2 - 0.2), sy * (D / 2 - 0.2), 0.125), bev=0.03))
            k.add("kayu", g.box("tiang", (0.14, 0.14, 2.7), (sx * (W / 2 - 0.2), sy * (D / 2 - 0.2), 0.25 + 1.35), bev=0.02))
    # bale-bale papan
    k.add("kayu", g.box("rangka_bale", (W - 0.2, D - 0.2, 0.12), (0, 0, 0.62), bev=0.02))
    for i in range(9):
        k.add("kayu", g.box("papan_bale", (W - 0.15, 0.22, 0.05), (0, -D / 2 + 0.2 + i * 0.25, 0.71), bev=0.015))
    # pagar setengah di belakang & samping (bambu dicat kuning)
    for i in range(10):
        k.add("cat", g.cyl("bambu", 0.04, 0.6, (-W / 2 + 0.25 + i * 0.28, D / 2 - 0.2, 1.05), seg=10, bev=0.008))
    k.add("cat", g.cyl("bambu_h", 0.045, W - 0.3, (0, D / 2 - 0.2, 1.32), rot=(0, math.pi / 2, 0), seg=10, bev=0.008))
    # atap genteng kecil
    genteng_atap(k, "genteng", W - 0.2, D - 0.2, 2.95, 1.1, over=0.45, x_over=0.3, step=0.3)
    # kentongan menggantung
    k.add("kayu", g.cyl("kentongan", 0.12, 0.7, (W / 2 - 0.2, -D / 2 + 0.2 - 0.18, 1.9), seg=16, bev=0.03))
    k.add("besi", g.cyl("tali", 0.01, 0.3, (W / 2 - 0.2, -D / 2 + 0.2 - 0.18, 2.4), seg=6, bev=0))
    # tiang toa di atap + 2 corong pengeras suara
    k.add("besi", g.cyl("tiang_toa", 0.04, 1.6, (-W / 2 + 0.4, 0, 4.4), seg=10, bev=0))
    for s in (-1, 1):
        k.add("toa", g.cyl("corong", 0.08, 0.5, (-W / 2 + 0.4, s * 0.25, 5.05), rot=(s * 1.25, 0, 0), seg=20, bev=0.01))
        import bpy
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.26, radius2=0.08, depth=0.4, location=(-W / 2 + 0.4, s * 0.55, 5.15), rotation=(s * -1.9, 0, 0))
        c = bpy.context.object
        g.bevel(c, 0.01)
        k.add("toa", c)
    return k


def papan_led():
    """papan pengumuman digital RT: rangka hitam + bingkai kuning + 2 kaki + atap kecil; layar = bidang Three.js
    (lebar 2.4, tinggi 1.1, pusat z 2.05, muka y = -0.13)"""
    m = M()
    k = Kit("papan_led", {"besi": m["besi"], "bingkai": g.mat_lukis("bingkai_led", "#e8b830", wear="#fff0b0", dirt="#5a4a20", rough=0.5, noise=0.08, scale=3),
                          "hitam": g.mat_lukis("hitam_led", "#1c1e22", wear="#5a5e66", dirt="#1c1e22", rough=0.4, noise=0.05, scale=4), "dasar": m["dasar"],
                          "kotak": g.mat_lukis("kotak_panel", "#c8ccd0", wear="#ffffff", dirt="#6a6a60", rough=0.5, metal=0.3, noise=0.06, scale=4)})
    k.add("hitam", g.box("panel", (2.6, 0.22, 1.3), (0, 0, 2.05), bev=0.05))
    for dz in (-0.68, 0.68):
        k.add("bingkai", g.box("bingkai_h", (2.72, 0.28, 0.1), (0, -0.02, 2.05 + dz), bev=0.03))
    for dx in (-1.33, 1.33):
        k.add("bingkai", g.box("bingkai_v", (0.1, 0.28, 1.46), (dx, -0.02, 2.05), bev=0.03))
    for dx in (-1.0, 1.0):
        k.add("besi", g.box("kaki", (0.12, 0.12, 1.45), (dx, 0.05, 0.72), bev=0.02))
        k.add("dasar", g.box("umpak", (0.35, 0.35, 0.2), (dx, 0.05, 0.1), bev=0.03))
    k.add("hitam", g.box("atap_papan", (2.9, 0.5, 0.08), (0, -0.05, 2.8), rot=(-0.15, 0, 0), bev=0.03))
    k.add("kotak", g.box("kotak_kendali", (0.42, 0.18, 0.55), (1.0, -0.12, 0.95), bev=0.03))  # kotak kendali (kertas sandi ditempel di Three.js)
    k.add("besi", g.cyl("kabel", 0.02, 0.6, (1.0, 0.0, 1.45), seg=6, bev=0))
    return k


def kandang():
    m = M()
    k = Kit("kandang", {"kayu": m["kayu"], "seng": m["seng"], "dasar": m["dasar"],
                        "jerami": g.mat_lukis("jerami", "#d8b048", wear="#f8e098", dirt="#7a5a20", rough=0.95, noise=0.25, scale=6),
                        "cat": g.mat_lukis("cat_kandang", "#c84a2a", wear="#f0a080", dirt="#4a2a1a", rough=0.7, noise=0.12, wear_amt=0.55, scale=3)})
    W, D = 4.4, 3.2
    posts = [(-W / 2, -D / 2), (-W / 2 + 1.1, -D / 2), (W / 2 - 1.6, -D / 2), (W / 2, -D / 2), (-W / 2, 0), (W / 2, 0), (-W / 2, D / 2), (0, D / 2), (W / 2, D / 2)]
    for x, y in posts:
        k.add("kayu", g.box("tiang", (0.13, 0.13, 1.35), (x, y, 0.67), bev=0.02))
    for z in (0.35, 0.75, 1.15):  # papan horizontal: belakang, kiri, kanan, depan (sisakan bukaan gerbang 1.1 m)
        k.add("kayu", g.box("papan_b", (W, 0.05, 0.16), (0, D / 2, z), bev=0.015))
        for s in (-1, 1):
            k.add("kayu", g.box("papan_s", (0.05, D, 0.16), (s * W / 2, 0, z), bev=0.015))
        k.add("kayu", g.box("papan_d1", (1.1, 0.05, 0.16), (-W / 2 + 0.55, -D / 2, z), bev=0.015))
        k.add("kayu", g.box("papan_d2", (1.6, 0.05, 0.16), (W / 2 - 0.8, -D / 2, z), bev=0.015))
    # gubuk beratap seng di belakang
    for x in (-W / 2 + 0.1, W / 2 - 0.1):
        k.add("kayu", g.box("tiang_gubuk", (0.12, 0.12, 2.0), (x, D / 2 - 0.1, 1.0), bev=0.02))
        k.add("kayu", g.box("tiang_gubuk2", (0.12, 0.12, 1.6), (x, 0.2, 0.8), bev=0.02))
    k.add("seng", g.box("atap_seng", (W + 0.4, 1.9, 0.05), (0, D / 2 - 0.8, 1.85), rot=(-0.2, 0, 0), bev=0.01))
    for i in range(16):
        k.add("seng", g.cyl("gelombang", 0.04, 1.9, (-W / 2 - 0.1 + i * 0.3, D / 2 - 0.8, 1.89), rot=(math.pi / 2 - 0.2, 0, 0), seg=8, bev=0))
    k.add("jerami", g.blob("jerami", 0.6, (W / 2 - 0.9, D / 2 - 0.6, 0.25), scale=(1.4, 1.0, 0.55), amt=0.3, seed=3, flat=0.5))
    k.add("cat", g.box("palung", (1.2, 0.35, 0.3), (-W / 2 + 0.8, D / 2 - 0.4, 0.15), bev=0.04))
    # papan nama "KAMBING" dibuat di Three.js; tempat gantungnya:
    k.add("kayu", g.box("papan_nama", (0.9, 0.04, 0.32), (W / 2 - 0.8, -D / 2 - 0.04, 1.55), bev=0.015))
    return k


def gerbang_kandang():
    """daun pagar kandang (engsel di x=0, membuka berputar sumbu Z); lebar 1.1 m"""
    m = M()
    k = Kit("gerbang_kandang", {"cat": g.mat_lukis("cat_gerbang", "#c84a2a", wear="#f0a080", dirt="#4a2a1a", rough=0.7, noise=0.12, wear_amt=0.55, scale=3), "besi": m["besi"]})
    for x in (0.05, 1.05):
        k.add("cat", g.box("rangka_v", (0.08, 0.06, 1.2), (x, 0, 0.65), bev=0.015))
    for z in (0.15, 0.65, 1.2):
        k.add("cat", g.box("rangka_h", (1.06, 0.06, 0.08), (0.55, 0, z), bev=0.015))
    L = math.hypot(1.0, 1.05)
    k.add("cat", g.box("diagonal", (0.07, 0.05, L), (0.55, 0, 0.68), rot=(0, math.atan2(1.0, 1.05), 0), bev=0.012))
    k.add("besi", g.box("gerendel", (0.14, 0.08, 0.05), (1.07, -0.04, 0.8), bev=0.01))
    return k


def tiang_listrik():
    """tiang beton + palang + isolator (kabel sinyal/listrik digambar di Three.js antar ujung isolator, z ≈ 6.55)"""
    k = Kit("tiang_listrik", {"beton": g.mat_lukis("beton", "#b8b4a8", wear="#e8e4d8", dirt="#5a5448", rough=0.9, noise=0.12, dirt_h=0.4, scale=3),
                              "besi": M()["besi"], "iso": g.mat_lukis("isolator", "#e8e0c8", wear="#ffffff", dirt="#7a7060", rough=0.3, noise=0.04, scale=6)})
    k.add("beton", g.cyl("tiang", 0.12, 7.0, (0, 0, 3.5), seg=16, bev=0.02))
    k.add("beton", g.cyl("pangkal", 0.17, 0.6, (0, 0, 0.3), seg=16, bev=0.03))
    k.add("besi", g.box("palang", (1.6, 0.1, 0.1), (0, 0, 6.4), bev=0.015))
    for x in (-0.7, 0.0, 0.7):
        k.add("iso", g.cyl("isolator", 0.05, 0.15, (x, 0, 6.52), seg=12, bev=0.01))
    k.add("besi", g.box("kotak_trafo", (0.5, 0.35, 0.6), (0, 0.3, 4.6), bev=0.03))
    return k


def tiang_lampu():
    """tiang lampu gang + kap; bohlam = Three.js (emissive, berkedip). Bohlam di (0.85, ?, 4.35) Blender."""
    k = Kit("tiang_lampu", {"besi": M()["besi"], "cat": g.mat_lukis("cat_tiang", "#2f6a5a", wear="#8ac8b0", dirt="#2a2a22", rough=0.5, metal=0.4, noise=0.08, wear_amt=0.5, scale=3)})
    k.add("cat", g.cyl("tiang", 0.06, 4.6, (0, 0, 2.3), seg=12, bev=0.01))
    k.add("cat", g.cyl("dasar", 0.12, 0.4, (0, 0, 0.2), seg=12, bev=0.02))
    k.add("cat", g.cyl("lengan", 0.035, 0.9, (0.42, 0, 4.5), rot=(0, math.pi / 2 - 0.15, 0), seg=8, bev=0))
    import bpy
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.24, radius2=0.08, depth=0.2, location=(0.85, 0, 4.5))
    c = bpy.context.object
    g.bevel(c, 0.01)
    k.add("besi", c)
    return k


def jemuran():
    """dua tiang T + kawat (baju = kain Three.js)"""
    k = Kit("jemuran", {"besi": M()["besi"], "kayu": M()["kayu"]})
    for x in (-1.6, 1.6):
        k.add("kayu", g.box("tiang", (0.09, 0.09, 1.9), (x, 0, 0.95), bev=0.015))
        k.add("kayu", g.box("palang", (0.08, 0.7, 0.08), (x, 0, 1.85), bev=0.015))
    for y in (-0.3, 0.3):
        k.add("besi", g.cyl("kawat", 0.008, 3.2, (0, y, 1.86), rot=(0, math.pi / 2, 0), seg=6, bev=0))
    return k


# ------------------------------------------------------------------ properti kamar Dimas
def meja_dimas():
    """meja kerja panjang + rak monitor; 3 layar = bidang Three.js; permukaan meja z = 0.76"""
    k = Kit("meja_dimas", {"kayu": g.mat_lukis("meja", "#3a3a44", wear="#8a8a98", dirt="#22222a", rough=0.5, noise=0.06, wear_amt=0.45, scale=4),
                           "besi": M()["besi"],
                           "monitor": g.mat_lukis("monitor", "#18181c", wear="#4a4a54", dirt="#18181c", rough=0.35, noise=0.04, scale=6)})
    k.add("kayu", g.box("daun_meja", (2.4, 0.8, 0.05), (0, 0, 0.735), bev=0.02))
    for x in (-1.1, 1.1):
        k.add("besi", g.box("kaki", (0.06, 0.7, 0.7), (x, 0, 0.36), bev=0.01))
    k.add("kayu", g.box("rak", (2.2, 0.25, 0.04), (0, 0.22, 0.88), bev=0.01))
    for i, (x, rz) in enumerate(((-0.78, 0.32), (0, 0), (0.78, -0.32))):
        k.add("monitor", g.box("bezel", (0.74, 0.05, 0.46), (x, 0.24, 1.18), rot=(0, 0, rz), bev=0.015))
        k.add("monitor", g.box("leher", (0.06, 0.04, 0.2), (x, 0.28, 0.98), rot=(0, 0, rz), bev=0.005))
    return k


def keyboard():
    """keyboard mekanik 0.45 x 0.15 m; tuts sebagai kotak kecil ber-bevel (asap & cahaya RGB di Three.js)"""
    k = Kit("keyboard", {"badan": g.mat_lukis("kb_badan", "#202028", wear="#6a6a78", dirt="#202028", rough=0.45, noise=0.04, scale=8),
                         "tuts": g.mat_lukis("kb_tuts", "#e8e4dc", wear="#ffffff", dirt="#8a8478", rough=0.5, noise=0.05, scale=10),
                         "aksen": g.mat_lukis("kb_aksen", "#e8402a", wear="#ff9a80", dirt="#6a2010", rough=0.5, noise=0.05, scale=10)})
    k.add("badan", g.box("badan", (0.46, 0.16, 0.03), (0, 0, 0.015), bev=0.006))
    for r in range(5):
        for c in range(15):
            key = "aksen" if (r == 4 and c in (6, 7, 8)) or (r == 2 and c == 14) else "tuts"
            k.add(key, g.box("tuts", (0.024, 0.024, 0.014), (-0.2 + c * 0.0285, -0.057 + r * 0.0285, 0.035), bev=0.004))
    return k


def kursi_gaming():
    k = Kit("kursi_gaming", {"jok": g.mat_lukis("jok", "#2a2a32", wear="#6a6a78", dirt="#1a1a20", rough=0.6, noise=0.06, scale=4),
                             "aksen": g.mat_lukis("jok_aksen", "#9cff57", wear="#e0ffc0", dirt="#3a6a20", rough=0.5, noise=0.05, scale=4), "besi": M()["besi"]})
    k.add("jok", g.box("dudukan", (0.55, 0.52, 0.12), (0, 0, 0.5), bev=0.05))
    k.add("jok", g.box("sandaran", (0.52, 0.12, 0.85), (0, 0.28, 0.98), rot=(-0.12, 0, 0), bev=0.06))
    for s in (-1, 1):
        k.add("aksen", g.box("strip", (0.08, 0.13, 0.8), (s * 0.15, 0.27, 0.98), rot=(-0.12, 0, 0), bev=0.02))
        k.add("besi", g.box("lengan", (0.06, 0.4, 0.05), (s * 0.3, 0.02, 0.72), bev=0.01))
    k.add("besi", g.cyl("tiang", 0.04, 0.32, (0, 0, 0.28), seg=12, bev=0))
    for i in range(5):
        a = i * 2 * math.pi / 5
        k.add("besi", g.box("kaki", (0.04, 0.3, 0.04), (math.sin(a) * 0.15, math.cos(a) * 0.15, 0.08), rot=(0, 0, -a), bev=0.008))
        k.add("jok", g.cyl("roda", 0.03, 0.03, (math.sin(a) * 0.3, math.cos(a) * 0.3, 0.03), rot=(0, math.pi / 2, 0), seg=10, bev=0))
    return k


def cpu():
    k = Kit("cpu", {"badan": g.mat_lukis("cpu", "#1c1c24", wear="#5a5a68", dirt="#1c1c24", rough=0.4, noise=0.04, scale=6),
                    "kaca": g.mat_lukis("cpu_kaca", "#30283e", wear="#8a7aa8", dirt="#30283e", rough=0.08, noise=0.03, scale=6)})
    k.add("badan", g.box("badan", (0.22, 0.46, 0.48), (0, 0, 0.24), bev=0.02))
    k.add("kaca", g.box("kaca", (0.01, 0.4, 0.4), (-0.115, 0, 0.26), bev=0.004))
    for i in range(3):
        k.add("badan", g.cyl("kipas", 0.055, 0.01, (0, -0.235, 0.12 + i * 0.13), rot=(math.pi / 2, 0, 0), seg=20, bev=0.003))
    return k


ASET = [
    ("rumah_dimas", rumah_dimas),
    ("rumah_rt", lambda: rumah("rumah_rt", "#f2dca8", "#2e6a5a", parabola=True, aksen="#c86a3a")),
    ("rumah_a", lambda: rumah("rumah_a", "#e8a8a0", "#f2efe6", W=6.2, D=7.0, aksen="#f6ece0")),
    ("rumah_b", lambda: rumah("rumah_b", "#c8d890", "#6a3a22", W=6.6, D=7.2, teras=False, aksen="#f2ece0")),
    ("rumah_c", lambda: rumah("rumah_c", "#a8c8e8", "#f2efe6", W=5.8, D=6.8, aksen="#f6ece0")),
    ("menara_air", menara_air),
    ("pos_ronda", pos_ronda),
    ("papan_led", papan_led),
    ("kandang", kandang),
    ("gerbang_kandang", gerbang_kandang),
    ("tiang_listrik", tiang_listrik),
    ("tiang_lampu", tiang_lampu),
    ("jemuran", jemuran),
    ("meja_dimas", meja_dimas),
    ("keyboard", keyboard),
    ("kursi_gaming", kursi_gaming),
    ("cpu", cpu),
]


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    pilih = os.environ.get("ASET")
    for nama, fn in ASET:
        if pilih and nama not in pilih.split(","):
            continue
        g.reset()
        kit = fn()
        objs = kit.build()
        if not os.environ.get("TANPA_BAKE"):
            for o in objs:
                besar = nama.startswith("rumah") and o.name.endswith(("tembok", "genteng"))
                g.bake_albedo(o, 2048 if besar else 1024)
        ekspor(objs, os.path.join(out, f"{nama}.glb"))


if __name__ == "__main__":
    main()

"""Aset gaya acuan untuk video "Trem Łódź": trem, gedung apartemen tua (3 varian), halte, kios, remot TV rakitan.

  python3 blender/kota/aset_lodz.py <out_dir> [pratinjau.png]

Resep rules/gaya-sinematik.md §8: stylized ber-bevel, detail besar dimodelkan, material lukis prosedural
yang di-bake per material ke albedo (blender/common/gaya_acuan.py). Desain sendiri (bukan tiruan model nyata).
Sumbu panjang kendaraan = Y Blender (depan = -Y) -> Z Three.js; muka gedung menghadap -Y; titik asal tengah-bawah.
Lebar rel trem kota Łódź = 1.000 mm (rel meteran).
"""
import math
import os
import sys

import bpy
import mathutils

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "common"))
import gaya_acuan as g  # noqa: E402

GAUGE = 1.0


class Kit:
    """Kumpulan bagian per kunci material; tiap kunci di-join, di-bake, lalu diekspor jadi satu .glb."""

    def __init__(self, name, mats):
        self.name, self.mats, self.parts = name, mats, {k: [] for k in mats}

    def add(self, k, o):
        self.parts[k].append(o)
        return o

    def build(self, res=1024):
        objs = []
        for k, ps in self.parts.items():
            if not ps:
                continue
            o = g.join(ps, f"{self.name}_{k}")
            g.setmat(o, self.mats[k])
            objs.append(o)
        self.objs = objs
        return objs


def ekspor(objs, path):
    bpy.context.view_layer.update()
    ws = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    base = mathutils.Vector(((min(w.x for w in ws) + max(w.x for w in ws)) / 2,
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
                              export_apply=True, export_image_format="JPEG", export_jpeg_quality=90)
    mn = [min(w[i] for w in ws) for i in range(3)]
    mx = [max(w[i] for w in ws) for i in range(3)]
    tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)
    print(f"{os.path.basename(path)}: {mx[0]-mn[0]:.2f} x {mx[1]-mn[1]:.2f} x {mx[2]-mn[2]:.2f} m, {tri} segitiga")
    return base


def geser(objs, d):
    for o in objs:
        o.location = mathutils.Vector(o.location) + mathutils.Vector(d)


def prisma(name, prof, x0, x1, bev=0.06):
    """prisma dari profil (y, z) diekstrusi sepanjang X (atap pelana tertutup)"""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    a = [bm.verts.new((x0, y, z)) for y, z in prof]
    b = [bm.verts.new((x1, y, z)) for y, z in prof]
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    for i in range(len(prof)):
        j = (i + 1) % len(prof)
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    g.bevel(o, bev)
    return o


# ------------------------------------------------------------------ trem
def trem():
    L, W = 13.6, 2.35
    k = Kit("trem", {
        "krem": g.mat_lukis("cat_krem", "#e9d9b0", wear="#fff6e0", dirt="#6b5a40", rough=0.45, metal=0.1, noise=0.08, wear_amt=0.3, dirt_h=0.25, scale=1.5, edge=0.04),
        "merah": g.mat_lukis("cat_merah", "#b8402e", wear="#e28a70", dirt="#4a2a1c", rough=0.45, metal=0.1, noise=0.1, wear_amt=0.45, dirt_h=0.45, scale=1.5, edge=0.04),
        "gelap": g.mat_lukis("logam_gelap", "#3c3a36", wear="#8c877e", dirt="#4a3a28", rough=0.55, metal=0.35, noise=0.1, wear_amt=0.5, dirt_h=0.5, scale=3),
        "kaca": g.mat_lukis("kaca_trem", "#2c3e4a", wear="#9ab4c0", dirt="#2c3e4a", rough=0.12, noise=0.05, wear_amt=0.15, dirt_h=0.0),
        "lampu": g.mat_lukis("lampu_trem", "#f4ecc8", wear="#ffffff", dirt="#f4ecc8", rough=0.2, noise=0.03, wear_amt=0.1, dirt_h=0.0),
    })
    # badan: bawah merah, atas krem, atap krem melengkung
    k.add("merah", g.box("bawah", (W, L, 0.95), (0, 0, 1.2), bev=0.1))
    k.add("krem", g.box("atas", (W - 0.02, L - 0.02, 1.4), (0, 0, 2.35), bev=0.12))
    k.add("krem", g.box("atap", (W - 0.25, L - 0.5, 0.28), (0, 0, 3.1), bev=0.13))
    k.add("merah", g.box("lis", (W + 0.03, L + 0.03, 0.1), (0, 0, 1.68), bev=0.03))
    # jendela samping & pintu (sisi kanan +X berpintu, kiri berjendela penuh)
    for s in (-1, 1):
        y = -L / 2 + 1.6
        while y < L / 2 - 1.4:
            pintu = s > 0 and any(abs(y - d) < 0.7 for d in (-4.4, 0.0, 4.4))
            if not pintu:
                k.add("kaca", g.box("jendela", (0.04, 1.05, 0.85), (s * (W / 2 + 0.01), y, 2.3), bev=0.03))
                k.add("gelap", g.box("bingkai", (0.05, 1.12, 0.05), (s * (W / 2 + 0.015), y, 2.75), bev=0.01))
            y += 1.3
    for d in (-4.4, 0.0, 4.4):
        k.add("kaca", g.box("pintu", (0.04, 1.2, 1.95), (W / 2 + 0.01, d, 1.85), bev=0.03))
        k.add("gelap", g.box("garis_pintu", (0.05, 0.04, 1.95), (W / 2 + 0.02, d, 1.85), bev=0))
        k.add("gelap", g.box("anak_tangga", (0.3, 1.2, 0.08), (W / 2 - 0.05, d, 0.8), bev=0.01))
    # muka depan (-Y) & belakang: kaca besar, papan tujuan, lampu, bemper
    for e in (-1, 1):
        ye = e * (L / 2 + 0.01)
        k.add("kaca", g.box("kaca_muka", (W - 0.35, 0.04, 1.05), (0, ye, 2.25), bev=0.04))
        k.add("gelap", g.box("papan_tujuan", (1.3, 0.05, 0.3), (0, ye, 2.95), bev=0.02))
        k.add("lampu", g.box("teks_tujuan", (1.1, 0.06, 0.18), (0, ye + e * 0.005, 2.95), bev=0.01))
        k.add("gelap", g.box("bemper", (W - 0.1, 0.2, 0.18), (0, ye + e * 0.06, 0.82), bev=0.05))
        for x in (-0.8, 0.8):
            k.add("gelap", g.cyl("rumah_lampu", 0.13, 0.08, (x, ye, 1.35), rot=(math.pi / 2, 0, 0), seg=24, bev=0.01))
            k.add("lampu", g.cyl("lampu", 0.1, 0.05, (x, ye + e * 0.03, 1.35), rot=(math.pi / 2, 0, 0), seg=24, bev=0.008))
        k.add("gelap", g.box("wiper", (0.04, 0.03, 0.6), (0.3, ye + e * 0.02, 2.0), rot=(0, 0.5, 0), bev=0))
    # rok & bogie: roda rel meteran terlihat di bawah
    k.add("gelap", g.box("rok", (W - 0.15, L - 0.8, 0.3), (0, 0, 0.62), bev=0.04))
    for yb in (-4.0, 4.0):
        k.add("gelap", g.box("bogie", (1.6, 2.6, 0.35), (0, yb, 0.42), bev=0.06))
        for yw in (yb - 0.85, yb + 0.85):
            for x in (-GAUGE / 2, GAUGE / 2):
                k.add("gelap", g.cyl("roda", 0.33, 0.12, (x, yw, 0.33), rot=(0, math.pi / 2, 0), seg=28, bev=0.015))
    # pantograf & kotak peralatan atap
    k.add("gelap", g.box("dudukan_panto", (1.2, 1.4, 0.15), (0, -2.2, 3.3), bev=0.03))
    for sgn in (-1, 1):
        k.add("gelap", g.cyl("lengan1", 0.03, 1.1, (0, -2.2 + sgn * 0.3, 3.75), rot=(sgn * 0.75, 0, 0), seg=10, bev=0.005))
        k.add("gelap", g.cyl("lengan2", 0.03, 1.1, (0, -2.2 + sgn * 0.3, 4.4), rot=(-sgn * 0.75, 0, 0), seg=10, bev=0.005))
    k.add("gelap", g.box("sepatu_panto", (1.3, 0.12, 0.06), (0, -2.2, 4.85), bev=0.02))
    for y in (1.2, 3.4):
        k.add("krem", g.box("kotak_atap", (1.3, 1.6, 0.35), (0, y, 3.35), bev=0.06))
    return k


# ------------------------------------------------------------------ gedung apartemen tua (kamienica)
def gedung(nama, warna, bays=5, floors=4, atap="pelana", balkon=False, toko=None):
    bw, fh, D = 2.6, 3.2, 10.0
    Wd = bays * bw + 1.0
    H = 4.2 + floors * fh
    k = Kit(nama, {
        "plester": g.mat_lukis(f"plester_{nama}", warna, wear="#f4ead4", dirt="#5a4a38", rough=0.9, noise=0.16, wear_amt=0.3, dirt_h=0.2, scale=0.35, edge=0.05),
        "lis": g.mat_lukis(f"lis_{nama}", "#efe6d0", wear="#ffffff", dirt="#6a5a46", rough=0.85, noise=0.08, wear_amt=0.2, scale=1.2),
        "kaca": g.mat_lukis(f"kaca_{nama}", "#33475a", wear="#a8c0d0", dirt="#33475a", rough=0.1, noise=0.06, wear_amt=0.2, dirt_h=0),
        "kayu": g.mat_lukis(f"kayu_{nama}", "#6e4a30", wear="#a97b52", dirt="#3a2818", rough=0.8, noise=0.12, scale=4),
        "atap": g.mat_lukis(f"atap_{nama}", "#8a4a36", wear="#b8725a", dirt="#4a2a20", rough=0.9, noise=0.18, wear_amt=0.3, scale=1.0),
        "toko": g.mat_lukis(f"toko_{nama}", toko or "#2f5a46", wear="#e8e0c8", dirt="#2a2018", rough=0.6, noise=0.1, wear_amt=0.35, scale=2),
    })
    k.add("plester", g.box("badan", (Wd, D, H), (0, D / 2, H / 2), bev=0.08))
    # lantai dasar: toko berkaca besar + pintu + kanopi
    for i in range(bays):
        x = -Wd / 2 + 0.5 + bw * (i + 0.5)
        if i == bays // 2:
            k.add("kayu", g.box("pintu", (1.3, 0.12, 2.6), (x, -0.03, 1.3), bev=0.03))
            k.add("lis", g.box("ambang", (1.6, 0.18, 0.25), (x, -0.05, 2.75), bev=0.03))
        else:
            k.add("kaca", g.box("etalase", (bw - 0.6, 0.08, 2.3), (x, -0.02, 1.55), bev=0.03))
            k.add("toko", g.box("kusen_toko", (bw - 0.4, 0.12, 0.18), (x, -0.04, 2.8), bev=0.02))
    if toko:
        k.add("toko", g.box("papan_toko", (Wd * 0.6, 0.15, 0.55), (0, -0.08, 3.45), bev=0.04))
        k.add("toko", g.box("kanopi", (Wd * 0.7, 1.1, 0.08), (0, -0.55, 3.0), rot=(0.25, 0, 0), bev=0.03))
    k.add("lis", g.box("lis_dasar", (Wd + 0.2, 0.3, 0.25), (0, -0.1, 4.1), bev=0.06))
    # lantai atas: jendela berbingkai + ambang + kusen, lis per lantai
    for fl in range(floors):
        z = 4.2 + fl * fh + 1.55
        for i in range(bays):
            x = -Wd / 2 + 0.5 + bw * (i + 0.5)
            k.add("kaca", g.box("jendela", (1.15, 0.08, 1.75), (x, -0.02, z), bev=0.02))
            k.add("kayu", g.box("kusen_v", (0.07, 0.1, 1.75), (x, -0.05, z), bev=0))
            k.add("kayu", g.box("kusen_h", (1.15, 0.1, 0.07), (x, -0.05, z + 0.3), bev=0))
            k.add("lis", g.box("bingkai", (1.45, 0.14, 0.16), (x, -0.06, z + 1.02), bev=0.03))
            k.add("lis", g.box("ambang", (1.4, 0.25, 0.1), (x, -0.1, z - 0.95), bev=0.03))
            if balkon and fl in (0, 2) and i % 2 == 1:
                k.add("lis", g.box("lantai_balkon", (1.9, 0.9, 0.14), (x, -0.45, z - 0.98), bev=0.04))
                for t in range(9):
                    k.add("kayu", g.box("jeruji", (0.03, 0.03, 0.8), (x - 0.85 + t * 0.21, -0.85, z - 0.5), bev=0))
                k.add("kayu", g.box("pegangan", (1.9, 0.06, 0.06), (x, -0.85, z - 0.08), bev=0.01))
        k.add("lis", g.box("lis_lantai", (Wd + 0.1, 0.2, 0.14), (0, -0.06, 4.2 + (fl + 1) * fh - 0.05), bev=0.04))
    k.add("lis", g.box("cornice", (Wd + 0.5, 0.6, 0.45), (0, -0.15, H - 0.1), bev=0.08))
    # atap: pelana genteng atau datar berpagar
    if atap == "pelana":
        k.add("atap", prisma("atap", [(-0.45, H - 0.15), (D / 2, H + 3.2), (D + 0.3, H - 0.15)], -Wd / 2 - 0.2, Wd / 2 + 0.2))
        k.add("plester", g.box("cerobong", (0.7, 0.7, 2.2), (Wd * 0.3, D * 0.5, H + 1.6), bev=0.05))
        k.add("atap", g.box("tutup_cerobong", (0.9, 0.9, 0.15), (Wd * 0.3, D * 0.5, H + 2.75), bev=0.03))
    else:
        k.add("lis", g.box("parapet", (Wd + 0.3, 0.35, 0.8), (0, 0.05, H + 0.45), bev=0.05))
    return k


def halte():
    k = Kit("halte", {
        "logam": g.mat_lukis("logam_halte", "#3f5a4e", wear="#9ab0a0", dirt="#2a2a22", rough=0.5, metal=0.3, wear_amt=0.5, scale=3),
        "kaca": g.mat_lukis("kaca_halte", "#9ab8c4", wear="#e8f4f8", dirt="#6a7a70", rough=0.1, noise=0.05, wear_amt=0.2, dirt_h=0.3),
        "kayu": g.mat_lukis("kayu_halte", "#8a5e3a", wear="#c49468", dirt="#3a2818", noise=0.15, scale=5),
        "papan": g.mat_lukis("papan_halte", "#f2c63a", wear="#fff2b0", dirt="#6a5a2a", rough=0.5, noise=0.06, wear_amt=0.3),
    })
    k.add("logam", g.box("atap", (3.6, 1.7, 0.12), (0, 0, 2.55), rot=(0.06, 0, 0), bev=0.04))
    for x in (-1.7, 1.7):
        k.add("logam", g.cyl("tiang", 0.05, 2.5, (x, 0.6, 1.25), seg=12, bev=0.01))
    k.add("kaca", g.box("dinding_kaca", (3.3, 0.04, 1.7), (0, 0.65, 1.35), bev=0.02))
    k.add("kaca", g.box("sisi_kaca", (0.04, 1.1, 1.7), (-1.7, 0.1, 1.35), bev=0.02))
    k.add("kayu", g.box("bangku", (2.2, 0.4, 0.07), (0.2, 0.35, 0.46), bev=0.02))
    k.add("logam", g.box("kaki_bangku", (2.0, 0.08, 0.45), (0.2, 0.4, 0.23), bev=0.01))
    k.add("logam", g.cyl("tiang_rambu", 0.04, 2.8, (2.2, -0.4, 1.4), seg=12, bev=0.01))
    k.add("papan", g.box("rambu", (0.5, 0.05, 0.5), (2.2, -0.4, 2.6), bev=0.03))
    return k


def kios():
    k = Kit("kios", {
        "cat": g.mat_lukis("cat_kios", "#3a6e8c", wear="#a8c8d8", dirt="#2a3a40", rough=0.6, wear_amt=0.45, scale=2),
        "tenda": g.mat_lukis("tenda_kios", "#d8a23a", wear="#f8e0a0", dirt="#6a4a20", rough=0.8, noise=0.1, scale=3),
        "kaca": g.mat_lukis("kaca_kios", "#33475a", wear="#a8c0d0", dirt="#33475a", rough=0.1, noise=0.05, dirt_h=0),
    })
    k.add("cat", g.box("badan", (2.2, 1.8, 2.4), (0, 0, 1.2), bev=0.08))
    k.add("kaca", g.box("jendela", (1.6, 0.05, 1.0), (0, -0.92, 1.5), bev=0.03))
    k.add("cat", g.box("meja", (2.0, 0.4, 0.08), (0, -1.05, 0.98), bev=0.02))
    k.add("tenda", g.box("tenda", (2.5, 1.0, 0.06), (0, -1.25, 2.35), rot=(0.35, 0, 0), bev=0.02))
    k.add("cat", g.box("atap", (2.4, 2.0, 0.15), (0, 0, 2.47), bev=0.05))
    return k


def remot():
    """Remot TV rakitan (properti lucu, bukan petunjuk teknis): badan + tombol + selotip + kabel."""
    k = Kit("remot", {
        "badan": g.mat_lukis("remot_badan", "#2e2e32", wear="#8a8a90", dirt="#1a1a1c", rough=0.45, noise=0.06, wear_amt=0.5, scale=40, edge=0.004),
        "tombol": g.mat_lukis("remot_tombol", "#c8463a", wear="#f0a090", dirt="#5a2a20", rough=0.4, noise=0.05, scale=40, edge=0.003),
        "selotip": g.mat_lukis("remot_selotip", "#d8d0b0", wear="#ffffff", dirt="#8a8060", rough=0.6, noise=0.12, scale=30, edge=0.003),
        "kabel": g.mat_lukis("remot_kabel", "#2a7a4a", wear="#8ad0a0", dirt="#1a3a20", rough=0.5, noise=0.05, scale=40, edge=0.003),
    })
    k.add("badan", g.box("badan", (0.055, 0.2, 0.025), (0, 0, 0.0125), bev=0.008))
    for r in range(4):
        for c in range(3):
            k.add("tombol" if (r, c) == (0, 1) else "badan", g.cyl("tombol", 0.006, 0.008, (-0.016 + c * 0.016, -0.06 + r * 0.022, 0.026), seg=10, bev=0.001))
    k.add("selotip", g.box("selotip", (0.06, 0.03, 0.028), (0, 0.06, 0.013), bev=0.003))
    k.add("kabel", g.cyl("kabel", 0.0025, 0.07, (0.02, 0.08, 0.03), rot=(1.2, 0, 0.4), seg=8, bev=0))
    k.add("tombol", g.cyl("lampu_ir", 0.006, 0.012, (0, -0.1, 0.013), rot=(math.pi / 2, 0, 0), seg=12, bev=0.001))
    return k


ASET = [
    ("trem", trem),
    ("gedung_a", lambda: gedung("gedung_a", "#d8a85a", bays=5, floors=4, atap="pelana", toko="#2f5a46")),
    ("gedung_b", lambda: gedung("gedung_b", "#e6d6b4", bays=6, floors=5, atap="datar", balkon=True)),
    ("gedung_c", lambda: gedung("gedung_c", "#8fa4b0", bays=4, floors=4, atap="pelana", toko="#8a2e2a")),
    ("gedung_d", lambda: gedung("gedung_d", "#d6a49a", bays=5, floors=5, atap="datar", balkon=True, toko="#3a4a6e")),
    ("halte", halte),
    ("kios", kios),
    ("remot", remot),
]


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    pilih = os.environ.get("ASET")
    for nama, fn in ASET:
        if pilih and nama not in pilih.split(","):
            continue
        g.reset()
        k = fn()
        objs = k.build()
        if not os.environ.get("TANPA_BAKE"):
            for o in objs:
                g.bake_albedo(o, 2048 if nama.startswith(("trem", "gedung")) and o.name.endswith(("krem", "merah", "plester")) else 1024)
        ekspor(objs, os.path.join(out, f"{nama}.glb"))


if __name__ == "__main__":
    main()

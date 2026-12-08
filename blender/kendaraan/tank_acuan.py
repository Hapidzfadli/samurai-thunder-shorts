"""Tank berat bergaya acuan "Tank Doormat" (desain PZClip sendiri, skala nyata ±7,4 × 3,3 × 2,7 m).

  python3 blender/kendaraan/tank_acuan.py <out.glb> [pratinjau_dir]

Resep: rules/gaya-sinematik.md §8 — bentuk stylized ber-bevel, detail besar dimodelkan (panel, baut, rantai, perkakas),
material lukis prosedural (aus tepi, kotoran bawah, gelap celah) di-bake per material ke albedo, ekspor .glb.
Sumbu panjang tank = sumbu Y Blender (depan = -Y) -> sumbu Z Three.js; titik asal di tengah-bawah.
"""
import math
import os
import sys

import bpy
import bmesh
import mathutils

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "common"))
import gaya_acuan as g  # noqa: E402

PARTS = {"cat": [], "rantai": [], "kayu": [], "kaca": []}


def add(kind, o):
    PARTS[kind].append(o)
    return o


def prism_yz(name, prof, x0, x1, bev=0.04):
    """Prisma dari profil samping (y, z) yang diekstrusi sepanjang X (badan, sirip)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    a = [bm.verts.new((x0, y, z)) for y, z in prof]
    b = [bm.verts.new((x1, y, z)) for y, z in prof]
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if bev:
        g.bevel(o, bev)
    return o


def loft(name, bot, top, z0, z1, bev=0.05):
    """Turret: alas poligon (x, y) di z0 menyempit ke poligon atas di z1."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    a = [bm.verts.new((x, y, z0)) for x, y in bot]
    b = [bm.verts.new((x, y, z1)) for x, y in top]
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    n = len(bot)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    g.bevel(o, bev)
    return o


def chaikin(pts, n=3):
    for _ in range(n):
        q = []
        for i in range(len(pts)):
            p0, p1 = pts[i], pts[(i + 1) % len(pts)]
            q += [(0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]),
                  (0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1])]
        pts = q
    return pts


def sample(pts, step):
    """Titik berjarak sama sepanjang lintasan tertutup + sudut garis singgung."""
    seg = []
    for i in range(len(pts)):
        p0, p1 = pts[i], pts[(i + 1) % len(pts)]
        seg.append((p0, p1, math.dist(p0, p1)))
    total = sum(s[2] for s in seg)
    n = int(total / step)
    step = total / n
    out, d, k, acc = [], 0.0, 0, 0.0
    for i in range(n):
        d = i * step
        while acc + seg[k][2] < d:
            acc += seg[k][2]
            k += 1
        p0, p1, ln = seg[k]
        t = (d - acc) / ln
        out.append(((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t),
                    math.atan2(p1[1] - p0[1], p1[0] - p0[0])))
    return out


# lintasan rantai (tampak samping y, z): lari atas panjang, depan naik tinggi seperti tank berat lama
TRACK = chaikin([(-3.62, 1.42), (3.35, 1.42), (3.62, 1.05), (3.15, 0.04), (-2.95, 0.04), (-3.6, 0.62)], 3)


def rantai(xc):
    links = []
    for (y, z), ang in sample(TRACK, 0.215):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(xc, y, z), rotation=(ang, 0, 0))
        o = bpy.context.object
        o.scale = (0.6, 0.19, 0.055)
        links.append(o)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(xc, y, z), rotation=(ang, 0, 0))
        r = bpy.context.object  # sirip cengkeram di tengah mata rantai
        r.scale = (0.5, 0.05, 0.1)
        links.append(r)
    for o in links:
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            bpy.ops.object.transform_apply(scale=True)
        g.bevel(o, 0.012, seg=2)
    return add("rantai", g.join(links, "rantai"))


def baut_baris(x, ys, z, r=0.028, axis="X"):
    out = []
    for y in ys:
        rot = (0, math.pi / 2, 0) if axis == "X" else (0, 0, 0)
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=r, depth=0.03, location=(x, y, z), rotation=rot)
        o = bpy.context.object
        for p in o.data.polygons:
            p.use_smooth = True
        out.append(add("cat", o))
    return out


def bangun():
    g.reset()
    W = 1.62  # setengah lebar total
    # --- rangka rantai kiri-kanan (menutupi roda, khas tank berat lama)
    frame = [(-3.38, 1.32), (3.2, 1.32), (3.38, 1.0), (3.0, 0.38), (-2.85, 0.38), (-3.4, 0.82)]
    for s in (-1, 1):
        xc = s * 1.33
        add("cat", prism_yz(f"rangka{s}", frame, xc - 0.27, xc + 0.27, bev=0.05))
        rantai(xc)
        # panel samping + pintu darurat + baut
        for y0 in (-2.2, -0.9, 0.4, 1.7):
            add("cat", g.box("panel", (0.04, 1.15, 0.62), (s * (W - 0.03), y0 + 0.55, 0.86), bev=0.015))
        add("cat", g.box("pintu", (0.06, 0.62, 0.5), (s * (W - 0.01), -0.25, 0.84), bev=0.02))
        baut_baris(s * (W + 0.005), [i * 0.45 - 3.0 for i in range(14)], 1.25)
        baut_baris(s * (W + 0.005), [i * 0.45 - 2.8 for i in range(13)], 0.47)
        # spatbor di atas rantai
        add("cat", g.box("spatbor", (0.66, 6.9, 0.035), (s * 1.33, 0.1, 1.53), bev=0.012))
        # roda gigi penggerak belakang (terlihat di ujung)
        add("rantai", g.cyl("sproket", 0.36, 0.3, (s * 1.33, 3.12, 0.72), rot=(0, math.pi / 2, 0), seg=24, bev=0.02))
        add("rantai", g.cyl("idler", 0.3, 0.3, (s * 1.33, -3.2, 0.95), rot=(0, math.pi / 2, 0), seg=24, bev=0.02))
    # --- badan tengah (profil samping: hidung tegak, belakang miring)
    hull = [(-3.32, 0.55), (-3.32, 1.55), (-2.95, 1.9), (2.9, 1.92), (3.25, 1.6), (3.1, 0.55)]
    add("cat", prism_yz("badan", hull, -1.06, 1.06, bev=0.06))
    add("cat", g.box("atap_badan", (2.3, 5.6, 0.06), (0, 0.1, 1.94), bev=0.02))
    # pelat depan + mata rantai cadangan + lampu + kait derek
    add("cat", g.box("pelat_depan", (2.0, 0.08, 0.95), (0, -3.36, 1.25), bev=0.025))
    for i in range(5):
        add("rantai", g.box("rantai_cad", (0.55, 0.06, 0.17), (-0.55 + (i % 2) * 1.1, -3.42, 0.95 + (i // 2) * 0.2), bev=0.01))
    for s in (-1, 1):
        add("cat", g.cyl("rumah_lampu", 0.13, 0.16, (s * 0.72, -3.43, 1.66), rot=(math.pi / 2, 0, 0), seg=24))
        add("kaca", g.cyl("lampu", 0.1, 0.04, (s * 0.72, -3.52, 1.66), rot=(math.pi / 2, 0, 0), seg=24, bev=0.008))
        add("cat", g.box("kait", (0.12, 0.25, 0.12), (s * 0.55, -3.5, 0.66), bev=0.02))
        add("cat", g.cyl("pipa_buang", 0.08, 0.6, (s * 0.7, 3.2, 1.62), rot=(math.pi / 2, 0, 0), seg=16))
    # dudukan senapan mesin bola di pelat depan + celah pengemudi
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.16, location=(0.45, -3.38, 1.55))
    sb = bpy.context.object
    for p in sb.data.polygons:
        p.use_smooth = True
    add("cat", sb)
    add("rantai", g.cyl("smg", 0.03, 0.45, (0.45, -3.6, 1.55), rot=(math.pi / 2, 0, 0), seg=12, bev=0.005))
    add("kaca", g.box("celah", (0.42, 0.04, 0.07), (-0.4, -3.41, 1.72), bev=0.01))
    # palka badan + baut atap
    for x in (-0.55, 0.55):
        add("cat", g.cyl("palka", 0.3, 0.07, (x, -2.35, 1.98), seg=28, bev=0.015))
    for y in (1.2, 2.2):
        add("cat", g.box("kisi_mesin", (1.6, 0.7, 0.05), (0, y, 1.97), bev=0.01))
        for i in range(7):
            add("rantai", g.box("kisi", (1.5, 0.04, 0.03), (0, y - 0.3 + i * 0.1, 2.0), bev=0))
    # --- turret menara bersudut (alas lebih besar dari atas)
    tb = [(-0.95, -1.05), (0.95, -1.05), (1.05, -0.6), (1.05, 0.75), (0.85, 1.0), (-0.85, 1.0), (-1.05, 0.75), (-1.05, -0.6)]
    tt = [(x * 0.88, y * 0.9) for x, y in tb]
    zt = 1.97
    add("cat", loft("turret", [(x, y - 0.4) for x, y in tb], [(x, y - 0.4) for x, y in tt], zt, zt + 0.82, bev=0.06))
    add("cat", g.box("mantlet", (0.9, 0.3, 0.5), (0, -1.5, zt + 0.4), bev=0.06))
    add("cat", g.cyl("laras", 0.075, 2.5, (0, -2.85, zt + 0.42), rot=(math.pi / 2, 0, 0), seg=24, bev=0.01))
    add("cat", g.cyl("moncong", 0.1, 0.22, (0, -4.0, zt + 0.42), rot=(math.pi / 2, 0, 0), seg=24, bev=0.015))
    add("cat", g.cyl("kubah", 0.32, 0.22, (0.4, -0.15, zt + 0.92), seg=28, bev=0.02))
    add("cat", g.cyl("tutup_kubah", 0.3, 0.06, (0.4, -0.15, zt + 1.06), seg=28, bev=0.012))
    add("cat", g.cyl("palka_turret", 0.26, 0.06, (-0.42, -0.2, zt + 0.84), seg=28, bev=0.012))
    for a in range(6):
        t = a / 6 * math.tau
        add("kaca", g.box("periskop", (0.08, 0.05, 0.06), (0.4 + 0.33 * math.cos(t), -0.15 + 0.33 * math.sin(t), zt + 1.0),
                          rot=(0, 0, t + math.pi / 2), bev=0.008))
    add("rantai", g.cyl("antena", 0.012, 1.5, (-0.75, 0.35, zt + 1.55), rot=(0.12, 0, 0), seg=8, bev=0))
    baut_baris(1.05 * 0.96, [i * 0.3 - 1.3 for i in range(6)], zt + 0.15)
    baut_baris(-1.05 * 0.96, [i * 0.3 - 1.3 for i in range(6)], zt + 0.15)
    # kotak perkakas turret belakang
    add("cat", g.box("kotak_turret", (1.5, 0.45, 0.42), (0, 0.85, zt + 0.32), bev=0.03))
    # --- perkakas: sekop & linggis di spatbor, jeriken & peti di belakang
    for s in (-1, 1):
        add("kayu", g.cyl("gagang_sekop", 0.025, 1.1, (s * 1.33, -1.8, 1.6), rot=(math.pi / 2, 0, 0), seg=10, bev=0.004))
        add("rantai", g.box("mata_sekop", (0.2, 0.28, 0.025), (s * 1.33, -2.45, 1.6), bev=0.008))
        add("kayu", g.box("peti_amunisi", (0.5, 0.75, 0.3), (s * 1.33, 1.6, 1.7), bev=0.02))
    for i, x in enumerate((-0.5, 0.0, 0.5)):
        add("cat", g.box("jeriken", (0.17, 0.35, 0.47), (x, 3.32, 1.2), bev=0.03))
        add("cat", g.box("pegangan", (0.04, 0.2, 0.05), (x, 3.32, 1.47), bev=0.01))

    mats = {
        "cat": g.mat_lukis("cat_tank", "#5e6a41", wear="#aaa585", dirt="#4a3a26", rough=0.62, metal=0.15,
                           noise=0.2, wear_amt=0.6, dirt_h=0.32, scale=1.2, edge=0.04),
        "rantai": g.mat_lukis("baja_rantai", "#4b4741", wear="#97908a", dirt="#5a4630", rough=0.55, metal=0.35,
                              noise=0.12, wear_amt=0.6, dirt_h=0.45, scale=3),
        "kayu": g.mat_lukis("kayu_perkakas", "#9b7248", wear="#d1ad7d", dirt="#4a3320", noise=0.18, scale=5),
        "kaca": g.mat_lukis("kaca_lampu", "#d9d2a8", wear="#ffffff", dirt="#6a6040", rough=0.2, noise=0.05,
                            wear_amt=0.2, dirt_h=0.0),
    }
    objs = []
    for k, ps in PARTS.items():
        o = g.join(ps, "tank_" + k)
        for p in o.data.polygons:
            p.use_smooth = True
        g.setmat(o, mats[k])
        objs.append(o)
    return objs


def ekspor_banyak(objs, path):
    """Titik asal gabungan di tengah-bawah, satu .glb berisi satu mesh per material."""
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
    print("UKURAN (m) lebar %.2f panjang %.2f tinggi %.2f" % (mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]))
    print("SEGITIGA", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs))


def main():
    out = sys.argv[1]
    prev = sys.argv[2] if len(sys.argv) > 2 else None
    objs = bangun()
    if not os.environ.get("TANPA_BAKE"):
        for o in objs:
            g.bake_albedo(o, 2048 if o.name == "tank_cat" else 1024)
    ekspor_banyak(objs, out)
    if prev:
        os.makedirs(prev, exist_ok=True)
        g.cahaya_acuan()
        for nama, loc, look, lens in (("hero", (-6.2, -7.4, 1.6), (0, -0.6, 1.2), 32),
                                      ("samping", (-11.5, 0.6, 2.2), (0, 0.2, 1.1), 40),
                                      ("atas", (4.8, 6.5, 6.5), (0, 0, 1.0), 32)):
            g.kamera(loc, look, lens)
            g.render(os.path.join(prev, f"tank_{nama}.png"), 1080, 1350)


if __name__ == "__main__":
    main()

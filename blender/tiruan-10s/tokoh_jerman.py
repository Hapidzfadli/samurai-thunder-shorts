"""Tokoh kartun garis tebal 3D -> public/models/tiruan/{jerman,inggris}.glb
Jalankan: python tokoh_jerman.py <jerman|inggris> <keluaran.glb>     (modul bpy)
Ukuran mengikuti src/videos/tiruan-10s/SPEK.md §3 (satuan du; tinggi total 292 du = 2,0 m).
Sendi (node berinduk, bisa diputar di Three.js): torso, kepala, lenganL/R(bahu) > sikuL/R > tanganL/R > (kapak|lampu), kakiL/R.
Wajah: mataL/R, pupilL/R, kelopakL/R, alisL/R, hidung, mulut_{garis,senyum,gigi,miring,o} (grup, tampil/sembunyi lewat visible).
Garis tepi = cangkang terbalik satu lapis (nama *_garis), material hitam.
"""
import sys, math
import bpy, bmesh
from mathutils import Vector

TIPE = sys.argv[-2] if len(sys.argv) >= 3 and sys.argv[-2] in ("jerman", "inggris") else "jerman"
OUT = sys.argv[-1] if sys.argv[-1].endswith(".glb") else TIPE + ".glb"
K = 2.0 / 292.0
TEBAL = 1.7
INGGRIS = TIPE == "inggris"

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c] + [1]

_mats = {}
def mat(hexc, rough=0.9):
    if hexc in _mats: return _mats[hexc]
    m = bpy.data.materials.new("m" + hexc[1:]); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = lin(hexc); b.inputs["Roughness"].default_value = rough
    _mats[hexc] = m; return m

def W(x, yd, z=0.0):
    """du (x kanan, yd turun dari puncak topi, z ke depan) -> dunia Blender (Z atas, depan = -Y)"""
    return Vector((x * K, -z * K, (292 - yd) * K))

bpy.ops.wm.read_factory_settings(use_empty=True)
ROOT = bpy.data.objects.new(TIPE, None); bpy.context.collection.objects.link(ROOT)

def sendi(nama, pos, induk=ROOT):
    e = bpy.data.objects.new(nama, None); bpy.context.collection.objects.link(e)
    e.parent = induk; e.location = pos - (induk.matrix_world.translation if induk != ROOT else Vector())
    bpy.context.view_layer.update(); return e

def outline(o, tebal=TEBAL):
    d = o.copy(); d.data = o.data.copy(); d.name = o.name + "_garis"; bpy.context.collection.objects.link(d)
    d.parent = o.parent; d.matrix_parent_inverse = o.matrix_parent_inverse.copy(); d.location = o.location.copy(); d.rotation_euler = o.rotation_euler.copy(); d.scale = o.scale.copy()
    sx, sy, sz = o.scale
    bm = bmesh.new(); bm.from_mesh(d.data); bm.normal_update(); t = tebal * K
    for v in bm.verts:
        n = Vector((v.normal.x / sx, v.normal.y / sy, v.normal.z / sz)); n.normalize(); n *= t
        v.co += Vector((n.x / sx, n.y / sy, n.z / sz))
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(d.data); bm.free()
    d.data.materials.clear(); d.data.materials.append(mat("#1a1210")); d.data.materials[0].use_backface_culling = True
    return d

def prim(nama, kind, pos, skala, warna, induk=ROOT, garis=True, rot=(0, 0, 0), bevel=0.0):
    """skala = (lebar, tinggi, dalam) du"""
    if kind == "sphere": bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=24)
    elif kind == "cyl": bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=2, vertices=40)
    else: bpy.ops.mesh.primitive_cube_add(size=2)
    o = bpy.context.object; o.name = nama
    o.scale = (skala[0] * K, skala[2] * K, skala[1] * K); o.rotation_euler = rot
    o.data.materials.append(mat(warna))
    if bevel > 0:   # persegi membulat: subdivisi dulu lalu bevel (tebal bevel dalam du, dikompensasi skala)
        bpy.ops.object.transform_apply(scale=True)
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel * K; b.segments = 8; b.limit_method = "NONE"
        bpy.ops.object.modifier_apply(modifier="b")
        o.scale = (1, 1, 1)
    bpy.ops.object.shade_smooth()
    o.parent = induk; o.matrix_world.translation = pos
    bpy.context.view_layer.update()
    if garis:
        if bevel > 0: outline_tf(o)
        else: outline(o)
    return o

def outline_tf(o, tebal=TEBAL):
    """untuk objek yang skalanya sudah di-apply (skala 1)"""
    return outline(o, tebal)

def batang(nama, a, b, r, warna, induk, garis=True):
    v = b - a; L = v.length
    bpy.ops.mesh.primitive_cylinder_add(radius=r * K, depth=L, vertices=20)
    o = bpy.context.object; o.name = nama; o.data.materials.append(mat(warna))
    o.rotation_euler = v.to_track_quat("Z", "Y").to_euler(); o.parent = induk
    o.matrix_world.translation = (a + b) / 2; bpy.ops.object.shade_smooth()
    bpy.context.view_layer.update()
    for p in (a, b): prim(nama + "_ujung", "sphere", p, (r, r, r), warna, induk, garis=False)
    if garis: outline(o, 1.5)
    return o

# ---------------------------------------------------------------- warna per tipe
C = dict(
    badan="#b39a3c" if INGGRIS else "#8a847e", badan2="#43291c" if INGGRIS else "#2c1915",
    topi="#8b7b49" if INGGRIS else "#7b7a74", topi2="#74713f" if INGGRIS else "#6a6862",
)
BODY_Y = 126

# ---------------------------------------------------------------- kaki (sendi di pinggul)
for sgn, nm in ((-1, "kakiL"), (1, "kakiR")):
    pinggul = W(sgn * 12, 168, 0); j = sendi(nm, pinggul)
    batang(nm + "_batang", pinggul, W(sgn * 12, 290, 0), 2.6, "#1d1411", j)

# ---------------------------------------------------------------- torso (sendi di pinggang)
torso = sendi("torso", W(0, 165, 0))
prim("badan", "cube", W(0, BODY_Y, 0), (34.5, 44, 27), C["badan"], torso, bevel=22)
if INGGRIS:
    for x in (-22, 6): prim("saku", "cube", W(x + 8, 108, 26.5), (8, 10, 1.4), "#9c853a", torso, garis=False)
    for i in range(4): prim("kancing%d" % i, "sphere", W(-1, 104 + i * 14, 27.5), (2.1, 2.1, 1.3), "#43291c", torso, garis=False)
    prim("ikat_pinggang", "cyl", W(0, 134, 0), (34.8, 2.0, 28.2), "#43291c", torso, garis=False)
    for i in range(5): prim("kantong%d" % i, "cube", W(-25 + i * 12.5, 138, 26), (4.6, 6.5, 2.4), "#5a3a22", torso, garis=False)
    prim("kerah", "cyl", W(0, 84, 0), (20, 3, 17), "#9c853a", torso, garis=False)
else:
    prim("ikat_pinggang", "cyl", W(0, 124, 0), (34.2, 2.6, 28.0), "#2c1915", torso, garis=False)
    for x in (-12, 12): prim("kantong", "cube", W(x, 124, 27), (5.6, 7, 2.2), "#2c1915", torso, garis=False)
    prim("gesper", "cube", W(0, 124, 28.5), (3, 2.6, 1.2), "#b9a35a", torso, garis=False)
    for i in range(3): prim("kancing%d" % i, "sphere", W(0, 98 + i * 9, 27.5), (1.8, 1.8, 1.2), "#2c1915", torso, garis=False)
    for sg in (-1, 1): prim("jahit%d" % sg, "cube", W(sg * 18, 96, 25), (0.8, 10, 1), "#2c1915", torso, garis=False)

# ---------------------------------------------------------------- lengan: bahu > siku > tangan > alat
for sgn, nm in ((-1, "L"), (1, "R")):
    S = W(sgn * 35, 98, 0); E = W(sgn * 35, 124, 0); H = W(sgn * 35, 150, 0)
    bahu = sendi("lengan" + nm, S, torso)
    batang("lengan%s_atas" % nm, S, E, 2.3, "#1d1411", bahu)
    siku = sendi("siku" + nm, E, bahu)
    batang("lengan%s_bawah" % nm, E, H, 2.3, "#1d1411", siku)
    tangan = sendi("tangan" + nm, H, siku)
    prim("tangan%s_bola" % nm, "sphere", H, (5.2, 5.2, 5.2), "#1d1411", tangan, garis=False)
    if nm == "R":    # kapak (hanya Inggris yang memakai): gagang sepanjang +Z dari -26 .. +86 du, kepala baja di ujung
        kap = sendi("kapak", H, tangan)
        batang("kapak_gagang", H + Vector((0, 0, -26 * K)), H + Vector((0, 0, 86 * K)), 2.6, "#a07a3c", kap, garis=False)
        prim("kapak_kepala", "cube", H + Vector((-12 * K, 0, 80 * K)), (12, 18, 5), "#4a4d57", kap, garis=True)
        prim("kapak_mata", "cube", H + Vector((-23 * K, 0, 80 * K)), (1.6, 18, 4), "#c2c8d4", kap, garis=False)
        kap.hide_set(False)
    else:            # lampu minyak
        lam = sendi("lampu", H, tangan)
        prim("lampu_badan", "cyl", H + Vector((0, 0, -16 * K)), (7, 11, 7), "#ffd96a", lam, garis=True)
        prim("lampu_tutup", "cyl", H + Vector((0, 0, -4 * K)), (7.6, 1.8, 7.6), "#3b2a1a", lam, garis=False)

# ---------------------------------------------------------------- kepala (sendi di leher)
kp = sendi("kepala", W(0, 90, 0), torso)
prim("kepala_bola", "sphere", W(0, 58, 0), (40, 36, 38), "#fffbe4", kp)
prim("telinga_L", "sphere", W(-39, 60, 2), (4, 8, 6), "#fffbe4", kp)
prim("telinga_R", "sphere", W(39, 60, 2), (4, 8, 6), "#fffbe4", kp)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=24); h = bpy.context.object; h.name = "topi"
bm = bmesh.new(); bm.from_mesh(h.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.05], context="VERTS"); bm.to_mesh(h.data); bm.free()
if INGGRIS: h.scale = (38 * K, 38 * K, 22 * K)
else: h.scale = (47 * K, 49 * K, 30 * K)
h.data.materials.append(mat(C["topi"])); bpy.ops.object.shade_smooth()
h.parent = kp; h.matrix_world.translation = W(0, 36 if INGGRIS else 38, 0); bpy.context.view_layer.update(); outline(h)
if INGGRIS:
    prim("topi_tepi", "cyl", W(0, 34, 0), (53, 3.2, 50), C["topi2"], kp)
    prim("lencana", "sphere", W(10, 24, 36), (4, 4, 1.6), "#d4b860", kp, garis=False)
else:
    prim("topi_tepi", "cyl", W(0, 38, 0), (51, 3.2, 52), C["topi2"], kp)
    prim("topi_jambul", "cube", W(0, 12, 0), (3, 3, 12), "#4c4a46", kp, garis=False)

# wajah dari geometri
for sgn, nm in ((-1, "L"), (1, "R")):
    x = sgn * 14
    prim("mata" + nm, "sphere", W(x, 59, 37.0), (5.8, 6.2, 2.6), "#ffffff", kp, garis=False)
    prim("pupil" + nm, "sphere", W(x, 61, 39.6), (2.7, 2.9, 1.2), "#2a1f18", kp, garis=False)
    prim("kelopak" + nm, "sphere", W(x, 52.5, 38.6), (7.0, 6.2, 2.8), "#fffbe4", kp, garis=False)
    prim("alis" + nm, "cube", W(x, 47, 38.6), (9, 2.2, 1.2), "#2a1f18", kp, garis=False)
prim("hidung", "cube", W(2, 70, 37.8), (1.6, 4.2, 1.4), "#2a1f18", kp, garis=False)
Y0 = 80.0; Zm = 34.0
def grup_mulut(nama, bagian):
    g = sendi(nama, W(0, Y0, Zm), kp)
    for i, (a, b) in enumerate(bagian):
        batang("%s_%d" % (nama, i), W(a[0], Y0 + a[1], Zm), W(b[0], Y0 + b[1], Zm), 1.5, "#2a1f18", g, garis=False)
    return g
grup_mulut("mulut_garis", [((-8, 0), (8, 1))])
grup_mulut("mulut_miring", [((-9, 2), (0, 4)), ((0, 4), (14, -5))])
grup_mulut("mulut_senyum", [((-14, -3), (-7, 5)), ((-7, 5), (0, 7)), ((0, 7), (7, 5)), ((7, 5), (14, -3))])
go = sendi("mulut_o", W(0, Y0, Zm), kp); prim("mulut_o_bola", "sphere", W(0, Y0 + 1, Zm + 1), (4.5, 5.5, 1.2), "#2a1f18", go, garis=False)
gg = sendi("mulut_gigi", W(0, Y0, Zm), kp)
prim("gigi_latar", "cube", W(0, Y0, Zm + 1.2), (15.5, 8.5, 0.8), "#2a1f18", gg, garis=False)
prim("gigi_putih", "cube", W(0, Y0, Zm + 1.8), (14, 7, 0.8), "#ffffff", gg, garis=False)
for i in (-1, 0, 1): prim("gigi_s%d" % i, "cube", W(i * 7, Y0, Zm + 2.4), (0.45, 7, 0.4), "#2a1f18", gg, garis=False)
prim("gigi_h", "cube", W(0, Y0, Zm + 2.4), (14, 0.45, 0.4), "#2a1f18", gg, garis=False)

bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True, export_apply=True)
print("OK", OUT)

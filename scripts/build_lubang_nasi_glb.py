"""Membangun dunia 3D arsitektur terhubung penuh di Blender 4.x -> GLB untuk Remotion:
"KABUR LEWAT LUBANG 15 CM" (Choi Gap-bok, Korea Selatan 2012).

Kunci arsitektur:
- Sel 04 Daegu (X: -3.6..1.45) & Koridor/Pos Jaga Daegu (X: 1.45..10.5) berada di SATU
  bangunan kantor polisi yang benar-benar tersambung (lantai ubin menerus, plafon + balok
  menerus, pilar lorong + APAR merah + papan pengumuman + partisi pintu 15 CM nyata)
  sehingga gerak kamera dari sel -> lorong -> meja jaga 100% mulus tanpa ruang kosong!
- Dilanjutkan mulus ke Bukit Miryang (X: 22), Gubuk Pak Lee (X: 36), Atap Apartemen Miryang
  (X: 49), dan Sel Khusus Anti-Gurita 11 CM (X: 62) dalam satu file GLB terpadu.

Pakai:
  python3 scripts/tex_lubang_nasi.py
  blender -b -noaudio --python scripts/build_lubang_nasi_glb.py -- public/models/lubang_nasi_world.glb
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_DIR = os.path.join(ROOT, "blender", "tex_lubang_nasi")
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_GLB = ARGS[0] if ARGS else os.path.join(ROOT, "public", "models", "lubang_nasi_world.glb")
os.makedirs(os.path.dirname(os.path.abspath(OUT_GLB)), exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------------------------------------------------------------------
# Konversi koordinat Three.js (x, y_up, z_front) -> Blender (x, -z, y_up)
# ---------------------------------------------------------------------------
def p3(x, y, z):
    return (x, -z, y)


def s3(sx, sy, sz):
    return (sx, sz, sy)


def lin(hex_col: str):
    h = hex_col.lstrip("#")
    return tuple((int(h[i:i + 2], 16) / 255.0) ** 2.2 for i in (0, 2, 4))


# ---------------------------------------------------------------------------
# Material & tekstur (di-pack ke GLB)
# ---------------------------------------------------------------------------
MATS = {}


def load_tex(filename: str):
    im = bpy.data.images.load(os.path.join(TEX_DIR, filename), check_existing=True)
    im.pack()
    return im


def mat_solid(name, hex_col, rough=0.78, metal=0.0, emit=None, emit_s=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*lin(hex_col), 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.28
    if emit and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*lin(emit), 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_s
    MATS[name] = m
    return m


def mat_tex(name, filename, uv_scale=(1.0, 1.0), rough=0.82, metal=0.0, emit_s=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = load_tex(filename)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tx.inputs["Vector"])
    nt.links.new(tx.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.22
    if emit_s > 0 and "Emission Color" in bsdf.inputs:
        nt.links.new(tx.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emit_s
    MATS[name] = m
    return m


def make_col(name: str):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


def link_obj(obj, col):
    col.objects.link(obj)
    return obj


def set_box_uv(mesh, scale=0.45):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            v = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv].uv = (v.x * scale, v.y * scale)
            elif ay >= ax:
                loop[uv].uv = (v.x * scale, v.z * scale)
            else:
                loop[uv].uv = (v.y * scale, v.z * scale)
    bm.to_mesh(mesh)
    bm.free()


def box3(name, center, size, mat, col, rot=(0, 0, 0), bevel=0.018, uv=0.45):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = s3(*size)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(sx, sy, sz) * 0.22), segments=2, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    set_box_uv(mesh, uv)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = p3(*center)
    # rot in Three.js (rx, ry_yaw, rz) -> Blender (rx, -rz, ry)
    obj.rotation_euler = Euler((rot[0], -rot[2], rot[1]), "XYZ")
    obj.data.materials.append(mat)
    return link_obj(obj, col)


def cyl3(name, center, r1, r2, h, mat, col, segs=18, rot=(0, 0, 0)):
    """Silinder tegak di sumbu Y Three.js (Z Blender)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=h)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    set_box_uv(mesh, 0.5)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = p3(*center)
    obj.rotation_euler = Euler((rot[0], -rot[2], rot[1]), "XYZ")
    obj.data.materials.append(mat)
    return link_obj(obj, col)


def sph3(name, center, r, mat, col, scale=(1, 1, 1), sub=2, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    sx, sy, sz = s3(*scale)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    set_box_uv(mesh, 0.5)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = p3(*center)
    obj.data.materials.append(mat)
    return link_obj(obj, col)


def sign3(name, center, w, h, mat, col, frame_mat, face="+Z", depth=0.05):
    """Papan nama/layar datar berbingkai 3D dengan UV tepat 0..1 menghadap +Z atau +X."""
    if face == "+Z":
        box3(name + "_frame", center, (w + 0.08, h + 0.08, depth), frame_mat, col, bevel=0.012)
        verts = [(-w / 2, -depth / 2 - 0.008, -h / 2), (w / 2, -depth / 2 - 0.008, -h / 2),
                 (w / 2, -depth / 2 - 0.008, h / 2), (-w / 2, -depth / 2 - 0.008, h / 2)]
    else:  # menghadap +X
        box3(name + "_frame", center, (depth, h + 0.08, w + 0.08), frame_mat, col, bevel=0.012)
        verts = [(depth / 2 + 0.008, w / 2, -h / 2), (depth / 2 + 0.008, -w / 2, -h / 2),
                 (depth / 2 + 0.008, -w / 2, h / 2), (depth / 2 + 0.008, w / 2, h / 2)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv = bm.loops.layers.uv.verify()
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for f in bm.faces:
        for i, l in enumerate(f.loops):
            l[uv].uv = uvs[i]
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = p3(*center)
    obj.data.materials.append(mat)
    return link_obj(obj, col)


def bool_cut(target, cut_center, cut_size):
    """Potong lubang jendela/pintu nyata dengan Boolean DIFFERENCE."""
    mesh = bpy.data.meshes.new("_cut")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = s3(*cut_size)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    bm.to_mesh(mesh)
    bm.free()
    cutter = bpy.data.objects.new("_cut", mesh)
    cutter.location = p3(*cut_center)
    bpy.context.scene.collection.objects.link(cutter)
    mod = target.modifiers.new("Bool", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    bpy.data.meshes.remove(mesh)


def add_mug(name, pos, col, ceramic_mat):
    x, y, z = pos
    cyl3(name + "_b", (x, y + 0.06, z), 0.052, 0.048, 0.12, ceramic_mat, col, segs=16)
    box3(name + "_h", (x + 0.056, y + 0.06, z), (0.036, 0.068, 0.018), ceramic_mat, col, bevel=0.006)


def add_pendant_lamp(name, pos, col, shade_mat, bulb_mat, metal_mat):
    x, y, z = pos
    cyl3(name + "_cord", (x, y + 0.34, z), 0.012, 0.012, 0.68, metal_mat, col, segs=10)
    cyl3(name + "_shade", (x, y, z), 0.28, 0.09, 0.17, shade_mat, col, segs=20)
    sph3(name + "_bulb", (x, y - 0.08, z), 0.075, bulb_mat, col, sub=2)


# ---------------------------------------------------------------------------
# Inisialisasi semua material
# ---------------------------------------------------------------------------
M_BETON_SEL = mat_tex("Beton_Sel", "beton_sel.png", (0.55, 0.55), rough=0.88)
M_UBIN = mat_tex("Ubin_Polisi", "ubin_polisi.png", (0.65, 0.65), rough=0.58)
M_JAGA = mat_tex("Dinding_Jaga", "dinding_jaga.png", (0.32, 0.27), rough=0.86)
M_KAYU_PAPAN = mat_tex("Papan_Kayu", "papan_kayu.png", (0.55, 0.55), rough=0.84)
M_ATAP = mat_tex("Beton_Atap", "beton_atap.png", (0.45, 0.45), rough=0.90)

M_SIGN_SEL04 = mat_tex("Sign_Sel04", "papan_sel04.png", (1, 1), rough=0.5)
M_SIGN_JAGA = mat_tex("Sign_PosJaga", "papan_posjaga.png", (1, 1), rough=0.5)
M_SIGN_GUBUK = mat_tex("Sign_Gubuk", "papan_gubuk.png", (1, 1), rough=0.6)
M_SIGN_SEL11 = mat_tex("Sign_Sel11", "papan_sel11.png", (1, 1), rough=0.45)
M_SIGN_15CM = mat_tex("Sign_15CM", "papan_15cm.png", (1, 1), rough=0.45)
M_SIGN_11CM = mat_tex("Sign_11CM", "papan_11cm.png", (1, 1), rough=0.45)
M_CLOCK = mat_tex("Jam_05", "jam_05.png", (1, 1), rough=0.55)
M_CCTV = mat_tex("CCTV_Screen", "cctv_screen.png", (1, 1), rough=0.25, emit_s=1.4)
M_BULLETIN = mat_tex("Bulletin_Board", "papan_pengumuman.png", (1, 1), rough=0.85)
M_KALENDER = mat_tex("Kalender_2012", "kalender_2012.png", (1, 1), rough=0.82)

M_STEEL_DARK = mat_solid("Steel_Dark", "#2b323d", rough=0.42, metal=0.68)
M_STEEL_MID = mat_solid("Steel_Mid", "#4a5464", rough=0.48, metal=0.58)
M_STEEL_LIGHT = mat_solid("Steel_Light", "#8c96a4", rough=0.35, metal=0.72)
M_CHROME = mat_solid("Chrome", "#d8dee6", rough=0.16, metal=0.92)
M_YELLOW_HAZ = mat_solid("Yellow_Hazard", "#e8b838", rough=0.45, metal=0.2)
M_CONCRETE_BEAM = mat_solid("Concrete_Beam", "#565e6c", rough=0.88)
M_CEIL_DARK = mat_solid("Ceil_Dark", "#4a5260", rough=0.9)
M_CEIL_BRIGHT = mat_solid("Ceil_Bright", "#cfd6e2", rough=0.85)
M_WOOD_OAK = mat_solid("Wood_Oak", "#785030", rough=0.68)
M_WOOD_TOP = mat_solid("Wood_Top", "#9b6c42", rough=0.58)
M_WOOD_TIMBER = mat_solid("Wood_Timber", "#5a3a20", rough=0.85)
M_WOOD_CABIN = mat_solid("Wood_Cabin", "#8a5a32", rough=0.78)
M_RED_APAR = mat_solid("Red_Apar", "#c82c24", rough=0.35, metal=0.25)
M_GREEN_LAMP = mat_solid("Green_Lamp", "#267848", rough=0.32)
M_BLUE_BUCKET = mat_solid("Blue_Bucket", "#3c6ea8", rough=0.45)
M_CERAMIC = mat_solid("Ceramic_White", "#ebe7dc", rough=0.24)
M_MATTRESS = mat_solid("Mattress", "#dcd8cc", rough=0.92)
M_BULB_WARM = mat_solid("Bulb_Warm", "#fff0cc", rough=0.2, emit="#ffd488", emit_s=3.5)
M_NEON_WHITE = mat_solid("Neon_White", "#f6fcff", rough=0.15, emit="#eef8ff", emit_s=4.0)
M_NIGHT_GLASS = mat_solid("Night_Glass", "#2c4c8a", rough=0.15, emit="#406ec4", emit_s=1.4)
M_SHADE_ENAMEL = mat_solid("Shade_Enamel", "#683e22", rough=0.35, metal=0.3)
M_HILL_A = mat_solid("Hill_A", "#528e48", rough=0.95)
M_HILL_B = mat_solid("Hill_B", "#64a056", rough=0.95)
M_PINE = mat_solid("Pine_Leaf", "#2e6434", rough=0.92)
M_ONGI = mat_solid("Onggi_Jar", "#7c3c24", rough=0.32)
M_SACK = mat_solid("Rice_Sack", "#c8a870", rough=0.96)
M_DISP_WHITE = mat_solid("Dispenser_White", "#e8edf2", rough=0.32)
M_DISP_BLUE = mat_solid("Dispenser_Blue", "#76c0ee", rough=0.15)
M_TOWER_A = mat_solid("Tower_A", "#c8b8a4", rough=0.88)
M_TOWER_B = mat_solid("Tower_B", "#9eb2c4", rough=0.88)
M_TOWER_WIN = mat_solid("Tower_Win", "#3a4c64", rough=0.25)
M_AC_BODY = mat_solid("AC_Body", "#d2d6dc", rough=0.55)
M_PAPER = mat_solid("Paper_Stack", "#f6f0dc", rough=0.92)
M_PHONE = mat_solid("Phone_Dark", "#22262e", rough=0.38)
M_BLUE_CHAIR = mat_solid("Chair_Blue", "#344864", rough=0.78)


# ===========================================================================
# BANGUNAN 1: KANTOR POLISI DAEGU TERHUBUNG PENUH (X: -3.8 .. 10.6)
# ===========================================================================
def build_daegu_wing():
    col_main = make_col("Daegu_Wing")
    col_front = make_col("Daegu_FrontDoor")  # bisa disembunyikan saat kamera dolly ke dalam sel!

    # Lantai ubin menerus dari Sel 04 -> Lorong -> Pos Jaga (NOL celah!)
    box3("Daegu_Floor", (3.4, -0.08, -1.3), (14.8, 0.16, 9.0), M_UBIN, col_main, bevel=0.0, uv=0.55)
    # Plafon menerus + 4 balok beton + pipa kabel galvanis
    box3("Daegu_Ceiling", (3.4, 3.74, -1.3), (14.8, 0.14, 9.0), M_CEIL_DARK, col_main, bevel=0.0)
    for bx in (-3.5, 1.45, 5.8, 10.35):
        box3(f"Daegu_Beam_{bx}", (bx, 3.55, -1.3), (0.28, 0.28, 8.8), M_CONCRETE_BEAM, col_main, bevel=0.02)
    cyl3("Daegu_Conduit_Top", (3.4, 3.38, -5.28), 0.032, 0.032, 14.0, M_STEEL_LIGHT, col_main, segs=12, rot=(0, 0, math.pi / 2))

    # Dinding kiri (ujung Sel 04)
    box3("Daegu_LeftWall", (-3.7, 1.85, -1.3), (0.24, 3.8, 9.0), M_BETON_SEL, col_main, bevel=0.01, uv=0.45)

    # Dinding belakang bagian SEL 04 (X: -3.7 .. 1.55) dengan JENDELA BOOLEAN NYATA!
    sel_bk = box3("Daegu_SelBackWall", (-1.05, 1.85, -5.55), (5.3, 3.8, 0.36), M_BETON_SEL, col_main, bevel=0.0, uv=0.45)
    bool_cut(sel_bk, (-1.75, 2.48, -5.55), (1.06, 0.72, 0.8))
    # Kusen jendela sel, ambang beton tebal, 3 jeruji besi, kaca malam
    box3("Sel_WinSill", (-1.75, 2.09, -5.44), (1.16, 0.08, 0.44), M_CONCRETE_BEAM, col_main, bevel=0.015)
    box3("Sel_WinTop", (-1.75, 2.86, -5.44), (1.16, 0.08, 0.44), M_CONCRETE_BEAM, col_main, bevel=0.015)
    box3("Sel_WinGlass", (-1.75, 2.48, -5.66), (1.04, 0.70, 0.04), M_NIGHT_GLASS, col_main, bevel=0.0)
    for gx in (-2.05, -1.75, -1.45):
        cyl3(f"Sel_WinBar_{gx}", (gx, 2.48, -5.50), 0.022, 0.022, 0.72, M_STEEL_DARK, col_main, segs=12)
    sign3("Sel_Plaque", (0.18, 2.66, -5.33), 1.62, 0.38, M_SIGN_SEL04, col_main, M_STEEL_DARK)
    # Pipa air vertikal sudut sel
    cyl3("Sel_Pipe", (-3.38, 1.8, -5.18), 0.042, 0.042, 3.55, M_STEEL_MID, col_main, segs=12)

    # PILAR PENGHUBUNG LORONG (X: 1.55 .. 3.15) — APAR MERAH + PAPAN PENGUMUMAN + KOTAK LISTRIK!
    box3("Hall_Wall", (2.35, 1.85, -5.55), (1.65, 3.8, 0.36), M_BETON_SEL, col_main, bevel=0.0, uv=0.45)
    box3("Hall_Pillar", (1.62, 1.85, -5.25), (0.34, 3.7, 0.34), M_CONCRETE_BEAM, col_main, bevel=0.025)
    # Papan pengumuman gabus berbingkai kayu di lorong
    sign3("Hall_Bulletin", (2.48, 2.02, -5.32), 1.18, 0.78, M_BULLETIN, col_main, M_WOOD_TIMBER)
    # Tabung APAR merah detail di dinding lorong!
    cyl3("Hall_AparBody", (1.92, 1.10, -5.20), 0.095, 0.095, 0.44, M_RED_APAR, col_main, segs=18)
    sph3("Hall_AparTop", (1.92, 1.32, -5.20), 0.092, M_RED_APAR, col_main, scale=(1, 0.55, 1))
    cyl3("Hall_AparNeck", (1.92, 1.40, -5.20), 0.024, 0.024, 0.10, M_CHROME, col_main, segs=12)
    box3("Hall_AparHandle", (1.98, 1.44, -5.20), (0.14, 0.026, 0.022), M_STEEL_DARK, col_main, bevel=0.005)
    cyl3("Hall_AparHose", (1.81, 1.18, -5.18), 0.014, 0.014, 0.36, M_PHONE, col_main, segs=10)
    # Kotak panel listrik abu-abu
    box3("Hall_Breaker", (2.96, 1.15, -5.30), (0.34, 0.46, 0.12), M_STEEL_LIGHT, col_main, bevel=0.012)

    # Dinding belakang bagian POS JAGA (X: 3.15 .. 10.65) dengan JENDELA BOOLEAN NYATA!
    jaga_bk = box3("Daegu_JagaBackWall", (6.9, 1.85, -5.55), (7.5, 3.8, 0.36), M_JAGA, col_main, bevel=0.0, uv=0.28)
    # Wainscoting 3D nyata di bagian bawah dinding Pos Jaga (Y = 0 .. 1.02m) + lis kayu atas
    box3("Jaga_Wainscot", (6.9, 0.50, -5.35), (7.45, 1.00, 0.05), M_STEEL_MID, col_main, bevel=0.01)
    box3("Jaga_WainRail", (6.9, 1.02, -5.33), (7.48, 0.06, 0.08), M_STEEL_DARK, col_main, bevel=0.012)
    # Jendela keluar koridor terbuka lebar (tempat Choi memanjat & kabur di s08_jinjit!)
    bool_cut(jaga_bk, (8.35, 2.02, -5.55), (1.30, 1.36, 0.8))
    box3("Jaga_WinSill", (8.35, 1.31, -5.44), (1.42, 0.08, 0.44), M_CONCRETE_BEAM, col_main, bevel=0.015)
    box3("Jaga_WinTop", (8.35, 2.73, -5.44), (1.42, 0.08, 0.44), M_CONCRETE_BEAM, col_main, bevel=0.015)
    # Daun jendela terbuka keluar ke kiri & kanan
    box3("Jaga_CasementL", (7.66, 2.02, -5.85), (0.06, 1.30, 0.56), M_WOOD_TIMBER, col_main, rot=(0, 0.35, 0), bevel=0.01)
    box3("Jaga_CasementR", (9.04, 2.02, -5.85), (0.06, 1.30, 0.56), M_WOOD_TIMBER, col_main, rot=(0, -0.35, 0), bevel=0.01)
    # Latar langit malam + bulan purnama di luar jendela terbuka
    box3("Jaga_NightSkyOut", (8.35, 2.15, -6.95), (3.8, 3.2, 0.08), M_NIGHT_GLASS, col_main, bevel=0.0)
    sph3("Jaga_MoonOut", (8.68, 2.42, -6.78), 0.24, M_BULB_WARM, col_main, sub=2)
    # Bangku pendek di bawah jendela (dipijak Choi saat memanjat keluar!)
    box3("Jaga_StepTop", (8.35, 0.46, -5.05), (0.95, 0.07, 0.44), M_WOOD_TOP, col_main, bevel=0.012)
    for sx in (7.96, 8.74):
        box3(f"Jaga_StepLeg_{sx}", (sx, 0.23, -5.05), (0.07, 0.46, 0.36), M_WOOD_TIMBER, col_main, bevel=0.008)
    # Papan nama, jam dinding 05:00, 2 monitor CRT CCTV hijau, lemari arsip baja!
    sign3("Jaga_Plaque", (5.95, 3.04, -5.33), 2.15, 0.40, M_SIGN_JAGA, col_main, M_STEEL_DARK)
    cyl3("Jaga_ClockFrame", (4.35, 2.38, -5.32), 0.30, 0.30, 0.08, M_WOOD_TIMBER, col_main, segs=28, rot=(math.pi / 2, 0, 0))
    sign3("Jaga_ClockFace", (4.35, 2.38, -5.27), 0.48, 0.48, M_CLOCK, col_main, M_WOOD_TIMBER, depth=0.02)
    for idx, mx in enumerate((5.45, 6.40)):
        box3(f"CCTV_Box_{idx}", (mx, 2.36, -5.18), (0.68, 0.50, 0.34), M_STEEL_DARK, col_main, bevel=0.024)
        sign3(f"CCTV_Scr_{idx}", (mx, 2.36, -4.99), 0.54, 0.38, M_CCTV, col_main, M_STEEL_MID, depth=0.02)
        cyl3(f"CCTV_Mount_{idx}", (mx, 2.74, -5.24), 0.025, 0.025, 0.32, M_STEEL_MID, col_main, segs=10)
    # Lemari arsip 4 laci di ujung kanan Pos Jaga
    box3("Jaga_Cabinet", (9.55, 0.72, -4.95), (0.64, 1.44, 0.62), M_STEEL_MID, col_main, bevel=0.02)
    for dy in (0.24, 0.56, 0.88, 1.20):
        box3(f"Cab_Drw_{dy}", (9.55, dy, -4.62), (0.56, 0.26, 0.04), M_STEEL_LIGHT, col_main, bevel=0.008)
        box3(f"Cab_Hdl_{dy}", (9.55, dy + 0.02, -4.58), (0.14, 0.03, 0.03), M_CHROME, col_main, bevel=0.005)
    # Dinding kanan kantor polisi dengan jendela keluar ke Miryang
    r_wall = box3("Daegu_RightWall", (10.55, 1.85, -1.3), (0.28, 3.8, 9.0), M_JAGA, col_main, bevel=0.0, uv=0.35)
    bool_cut(r_wall, (10.55, 1.65, -2.2), (0.8, 1.35, 1.35))

    # --- PARTISI SAMPING SEL 04 (X = 1.45, Z: -5.4 .. -2.1) DENGAN LUBANG 15 CM NYATA! ---
    # Memisahkan Sel 04 (kiri) dari Lorong & Pos Jaga (kanan) secara fisik!
    # Bawah pintu (slot 15 cm terbuka pada Z = -3.35 .. -2.75, Y = 0.12 .. 0.44)
    box3("SideDoor_Base", (1.45, 0.06, -3.75), (0.16, 0.12, 3.3), M_STEEL_MID, col_main, bevel=0.01)
    box3("SideDoor_BotBack", (1.45, 0.44, -4.40), (0.16, 0.88, 2.02), M_STEEL_MID, col_main, bevel=0.012)
    box3("SideDoor_BotFront", (1.45, 0.44, -2.42), (0.16, 0.88, 0.64), M_STEEL_MID, col_main, bevel=0.012)
    box3("SideDoor_AboveSlot", (1.45, 0.66, -3.05), (0.16, 0.44, 0.66), M_STEEL_MID, col_main, bevel=0.012)
    # Bingkai kuning mencolok di sekeliling lubang 15 CM samping + penutup flap terbuka!
    box3("SideSlot_TopTrim", (1.45, 0.44, -3.05), (0.20, 0.045, 0.68), M_YELLOW_HAZ, col_main, bevel=0.008)
    box3("SideSlot_BotTrim", (1.45, 0.12, -3.05), (0.20, 0.045, 0.68), M_YELLOW_HAZ, col_main, bevel=0.008)
    box3("SideSlot_Flap", (1.64, 0.10, -3.05), (0.30, 0.035, 0.62), M_STEEL_LIGHT, col_main, bevel=0.006)
    # Tiang baja & jeruji bagian atas partisi samping (tembus pandang ke Pos Jaga!)
    box3("SideDoor_TopRail", (1.45, 2.52, -3.75), (0.18, 0.14, 3.3), M_STEEL_DARK, col_main, bevel=0.015)
    box3("SideDoor_MidRail", (1.45, 1.68, -3.75), (0.14, 0.08, 3.3), M_STEEL_DARK, col_main, bevel=0.01)
    box3("SideDoor_PillarF", (1.45, 1.32, -2.10), (0.20, 2.64, 0.20), M_STEEL_DARK, col_main, bevel=0.018)
    for gz in (-5.05, -4.65, -4.25, -3.85, -3.45, -3.05, -2.65, -2.35):
        cyl3(f"SideBar_{gz}", (1.45, 1.70, gz), 0.024, 0.024, 1.64, M_STEEL_DARK, col_main, segs=12)

    # --- PINTU DEPAN SEL 04 (Z = -2.1, X: -2.0 .. 0.0) DI KOLEKSI TERPISAH Daegu_FrontDoor ---
    # Dinding baja samping pintu depan (kiri -3.6..-1.9, kanan 0.0..1.45)
    box3("FrontCell_Left", (-2.75, 1.32, -2.10), (1.7, 2.64, 0.18), M_STEEL_MID, col_front, bevel=0.015)
    box3("FrontCell_Right", (0.72, 1.32, -2.10), (1.46, 2.64, 0.18), M_STEEL_MID, col_front, bevel=0.015)
    box3("FrontDoor_PostL", (-1.82, 1.32, -2.10), (0.16, 2.64, 0.18), M_STEEL_DARK, col_front, bevel=0.016)
    box3("FrontDoor_PostR", (-0.18, 1.32, -2.10), (0.16, 2.64, 0.18), M_STEEL_DARK, col_front, bevel=0.016)
    box3("FrontDoor_Header", (-1.00, 2.54, -2.10), (1.82, 0.16, 0.18), M_STEEL_DARK, col_front, bevel=0.016)
    # Pelat bawah dengan lubang 15 CM terbuka (X = -1.31..-0.69, Y = 0.12..0.42)
    box3("FrontDoor_BotL", (-1.54, 0.44, -2.10), (0.44, 0.88, 0.14), M_STEEL_MID, col_front, bevel=0.01)
    box3("FrontDoor_BotR", (-0.46, 0.44, -2.10), (0.44, 0.88, 0.14), M_STEEL_MID, col_front, bevel=0.01)
    box3("FrontDoor_Sill", (-1.00, 0.06, -2.10), (0.64, 0.12, 0.14), M_STEEL_MID, col_front, bevel=0.008)
    box3("FrontDoor_AboveSlot", (-1.00, 0.65, -2.10), (0.64, 0.46, 0.14), M_STEEL_MID, col_front, bevel=0.01)
    box3("FrontSlot_Top", (-1.00, 0.42, -2.09), (0.66, 0.045, 0.18), M_YELLOW_HAZ, col_front, bevel=0.006)
    box3("FrontSlot_Bot", (-1.00, 0.12, -2.09), (0.66, 0.045, 0.18), M_YELLOW_HAZ, col_front, bevel=0.006)
    box3("FrontSlot_Flap", (-1.00, 0.10, -1.92), (0.62, 0.038, 0.30), M_STEEL_LIGHT, col_front, bevel=0.006)
    sign3("FrontSlot_Plaque", (-1.00, 0.66, -2.00), 0.72, 0.22, M_SIGN_15CM, col_front, M_STEEL_DARK, depth=0.03)
    for gx in (-1.56, -1.34, -1.12, -0.88, -0.66, -0.44):
        cyl3(f"FrontBar_{gx}", (gx, 1.70, -2.10), 0.025, 0.025, 1.62, M_STEEL_DARK, col_front, segs=12)
    box3("FrontDoor_Crossbar", (-1.00, 1.68, -2.10), (1.56, 0.08, 0.10), M_STEEL_DARK, col_front, bevel=0.01)
    # Kotak kunci gembok baja
    box3("FrontDoor_Lock", (-0.26, 1.18, -2.02), (0.14, 0.22, 0.08), M_STEEL_LIGHT, col_front, bevel=0.01)

    # --- PROPERTI DETAIL DI DALAM SEL 04 ---
    # Rangka ranjang besi + kasur (bantal & selimut animasi tetap di Remotion!)
    box3("Cot_Frame", (-2.15, 0.24, -4.45), (1.68, 0.10, 0.88), M_STEEL_DARK, col_main, bevel=0.015)
    for lx, lz in ((-2.92, -4.82), (-1.38, -4.82), (-2.92, -4.08), (-1.38, -4.08)):
        box3(f"Cot_Leg_{lx}_{lz}", (lx, 0.12, lz), (0.07, 0.24, 0.07), M_STEEL_DARK, col_main, bevel=0.008)
    box3("Cot_Mattress", (-2.15, 0.36, -4.45), (1.60, 0.15, 0.80), M_MATTRESS, col_main, bevel=0.035)
    # Kloset keramik detail + tangki + tuas krom + ember biru
    cyl3("Toilet_Bowl", (0.55, 0.22, -4.75), 0.23, 0.16, 0.44, M_CERAMIC, col_main, segs=20)
    box3("Toilet_Tank", (0.55, 0.62, -5.02), (0.44, 0.48, 0.22), M_CERAMIC, col_main, bevel=0.03)
    box3("Toilet_Lid", (0.55, 0.88, -5.02), (0.47, 0.05, 0.25), M_CERAMIC, col_main, bevel=0.012)
    box3("Toilet_Lever", (0.80, 0.78, -4.96), (0.09, 0.025, 0.025), M_CHROME, col_main, bevel=0.005)
    cyl3("Cell_Bucket", (-0.15, 0.16, -4.80), 0.17, 0.13, 0.32, M_BLUE_BUCKET, col_main, segs=18)

    # --- MEJA JAGA DETAIL DI POS JAGA (X = 6.0, Z = -3.5) ---
    box3("Desk_Base", (6.0, 0.42, -3.50), (4.5, 0.84, 0.94), M_WOOD_OAK, col_main, bevel=0.02)
    box3("Desk_Top", (6.0, 0.87, -3.50), (4.68, 0.08, 1.08), M_WOOD_TOP, col_main, bevel=0.02)
    for px in (4.5, 6.0, 7.5):
        box3(f"Desk_Panel_{px}", (px, 0.44, -3.02), (1.28, 0.62, 0.04), M_WOOD_TIMBER, col_main, bevel=0.012)
    # Lampu meja banker hijau
    cyl3("Lamp_Base", (4.35, 0.94, -3.35), 0.11, 0.12, 0.05, M_YELLOW_HAZ, col_main, segs=16)
    cyl3("Lamp_Stem", (4.35, 1.15, -3.35), 0.018, 0.018, 0.38, M_YELLOW_HAZ, col_main, segs=12)
    box3("Lamp_Shade", (4.35, 1.36, -3.35), (0.28, 0.12, 0.18), M_GREEN_LAMP, col_main, bevel=0.03)
    # 3 Kursi kantor polisi di belakang meja
    for cx in (4.92, 6.0, 7.08):
        cyl3(f"Chair_Ped_{cx}", (cx, 0.24, -4.35), 0.035, 0.035, 0.46, M_STEEL_DARK, col_main, segs=12)
        cyl3(f"Chair_Foot_{cx}", (cx, 0.04, -4.35), 0.24, 0.24, 0.04, M_STEEL_DARK, col_main, segs=14)
        box3(f"Chair_Seat_{cx}", (cx, 0.48, -4.35), (0.50, 0.09, 0.48), M_BLUE_CHAIR, col_main, bevel=0.025)
        box3(f"Chair_Back_{cx}", (cx, 0.88, -4.56), (0.48, 0.68, 0.09), M_BLUE_CHAIR, col_main, bevel=0.025)
    # Telepon meja, tumpukan kertas & cangkir kopi
    box3("Desk_Phone", (7.45, 0.96, -3.35), (0.22, 0.09, 0.20), M_PHONE, col_main, bevel=0.018)
    box3("Desk_Handset", (7.45, 1.03, -3.35), (0.26, 0.05, 0.06), M_PHONE, col_main, bevel=0.018)
    box3("Desk_Paper1", (5.75, 0.94, -3.28), (0.34, 0.06, 0.26), M_PAPER, col_main, rot=(0, 0.12, 0), bevel=0.005)
    add_mug("Jaga_Mug1", (5.05, 0.91, -3.18), col_main, M_CERAMIC)
    add_mug("Jaga_Mug2", (6.52, 0.91, -3.18), col_main, M_CERAMIC)

    # 3 Lampu gantung sel -> lorong -> meja jaga
    add_pendant_lamp("Daegu_Lamp1", (-1.0, 3.16, -3.4), col_main, M_SHADE_ENAMEL, M_BULB_WARM, M_STEEL_DARK)
    add_pendant_lamp("Daegu_Lamp2", (2.35, 3.16, -3.4), col_main, M_SHADE_ENAMEL, M_BULB_WARM, M_STEEL_DARK)
    add_pendant_lamp("Daegu_Lamp3", (6.0, 3.24, -3.4), col_main, M_SHADE_ENAMEL, M_BULB_WARM, M_STEEL_DARK)


# ===========================================================================
# ZONA 2: LEMBAH & BUKIT MIRYANG (X: 22.0)
# ===========================================================================
def build_miryang_hills():
    col = make_col("Miryang_Hills")
    cx = 22.0
    hills = [
        (cx - 10, 1.5, -26, 15, 6.2, 8, M_HILL_A),
        (cx + 3, 2.5, -30, 19, 8.2, 9, M_HILL_B),
        (cx + 15, 1.8, -24, 15, 6.6, 8, M_HILL_A),
        (cx - 1, 0.6, -18, 13, 4.6, 7, M_HILL_B),
    ]
    for i, (x, y, z, sx, sy, sz, m) in enumerate(hills):
        sph3(f"Hill_{i}", (x, y, z), 1.0, m, col, scale=(sx, sy, sz), sub=3, smooth=True)
    # Pohon pinus bergaya di lereng bukit Miryang
    trees = [(cx - 5.2, 4.2, -16.2), (cx - 3.6, 4.5, -16.8), (cx + 2.4, 4.6, -17.0), (cx + 4.8, 4.0, -16.5), (cx + 6.5, 4.4, -17.5)]
    for i, (tx, ty, tz) in enumerate(trees):
        cyl3(f"Pine_Trunk_{i}", (tx, ty, tz), 0.14, 0.10, 1.1, M_WOOD_TIMBER, col, segs=8)
        cyl3(f"Pine_Cone1_{i}", (tx, ty + 0.9, tz), 0.72, 0.08, 1.3, M_PINE, col, segs=10)
        cyl3(f"Pine_Cone2_{i}", (tx, ty + 1.6, tz), 0.52, 0.04, 1.1, M_PINE, col, segs=10)


# ===========================================================================
# ZONA 3: GUBUK PETANI PAK LEE (X = 36.0)
# ===========================================================================
def build_gubuk_lee():
    col = make_col("Gubuk_Lee")
    ox = 36.0
    box3("Gubuk_Floor", (ox, -0.06, -2.5), (7.6, 0.12, 6.6), M_KAYU_PAPAN, col, bevel=0.0, uv=0.5)
    box3("Gubuk_Back", (ox, 1.85, -5.05), (7.6, 3.7, 0.24), M_KAYU_PAPAN, col, bevel=0.0, uv=0.5)
    box3("Gubuk_Left", (ox - 3.4, 1.85, -2.5), (0.24, 3.7, 6.6), M_KAYU_PAPAN, col, bevel=0.0, uv=0.5)
    box3("Gubuk_Right", (ox + 3.4, 1.85, -2.5), (0.24, 3.7, 6.6), M_KAYU_PAPAN, col, bevel=0.0, uv=0.5)
    box3("Gubuk_Ceil", (ox, 3.65, -2.5), (7.6, 0.16, 6.6), M_WOOD_TIMBER, col, bevel=0.0)
    # Balok kayu & tiang sudut rustic
    for tx in (ox - 3.2, ox - 1.0, ox + 1.2, ox + 3.2):
        box3(f"Gubuk_Rafter_{tx}", (tx, 3.48, -2.5), (0.18, 0.20, 6.4), M_WOOD_TIMBER, col, bevel=0.02)
    for px in (ox - 3.2, ox + 3.2):
        box3(f"Gubuk_Post_{px}", (px, 1.8, -4.85), (0.22, 3.6, 0.22), M_WOOD_TIMBER, col, bevel=0.02)
    # Papan nama & rak guci kimchi (onggi)
    sign3("Gubuk_Plaque", (ox + 0.55, 2.66, -4.90), 2.15, 0.40, M_SIGN_GUBUK, col, M_WOOD_TIMBER)
    box3("Gubuk_Shelf", (ox + 1.55, 1.85, -4.76), (1.35, 0.08, 0.34), M_WOOD_TIMBER, col, bevel=0.015)
    for jx, jr in ((ox + 1.12, 0.13), (ox + 1.52, 0.16), (ox + 1.94, 0.12)):
        sph3(f"Onggi_{jx}", (jx, 2.04, -4.74), jr, M_ONGI, col, scale=(1.0, 1.25, 1.0))
        cyl3(f"Onggi_Lip_{jx}", (jx, 2.20, -4.74), jr * 0.65, jr * 0.65, 0.06, M_WOOD_TIMBER, col, segs=12)
    # Meja dapur kayu + kompor gas Korea 2 tungku detail
    box3("Gubuk_Counter", (ox - 0.35, 0.40, -3.20), (2.25, 0.80, 0.94), M_WOOD_CABIN, col, bevel=0.02)
    box3("Gubuk_CounterTop", (ox - 0.35, 0.82, -3.20), (2.40, 0.08, 1.04), M_WOOD_TOP, col, bevel=0.02)
    box3("Stove_Body", (ox - 0.85, 0.91, -3.15), (0.66, 0.12, 0.48), M_STEEL_MID, col, bevel=0.018)
    for kx in (ox - 1.02, ox - 0.68):
        cyl3(f"Stove_Knob_{kx}", (kx, 0.91, -2.90), 0.028, 0.028, 0.035, M_STEEL_DARK, col, segs=12, rot=(math.pi / 2, 0, 0))
    # Karung beras petani di kiri & kanan
    sph3("Sack_L", (ox - 2.30, 0.40, -4.25), 0.42, M_SACK, col, scale=(1.1, 0.95, 0.95))
    sph3("Sack_R", (ox + 2.25, 0.35, -4.25), 0.38, M_SACK, col, scale=(1.0, 0.92, 0.95))
    add_pendant_lamp("Gubuk_Lamp", (ox, 3.16, -3.2), col, M_SHADE_ENAMEL, M_BULB_WARM, M_STEEL_DARK)


# ===========================================================================
# ZONA 4: ATAP APARTEMEN MIRYANG (X = 49.0)
# ===========================================================================
def build_atap_miryang():
    col = make_col("Atap_Miryang")
    ox = 49.0
    box3("Atap_Deck", (ox, -0.08, -4.0), (14.5, 0.16, 12.0), M_ATAP, col, bevel=0.0, uv=0.45)
    # Tembok parapet beton + batu penutup atas + railing besi pengaman
    box3("Atap_Parapet", (ox, 0.54, -7.2), (13.0, 1.08, 0.24), M_CONCRETE_BEAM, col, bevel=0.02)
    box3("Atap_Coping", (ox, 1.12, -7.2), (13.2, 0.10, 0.34), M_STEEL_MID, col, bevel=0.015)
    cyl3("Atap_RailTop", (ox, 1.38, -7.2), 0.022, 0.022, 12.6, M_STEEL_LIGHT, col, segs=10, rot=(0, 0, math.pi / 2))
    for rx in range(-6, 7, 2):
        cyl3(f"Atap_RailPost_{rx}", (ox + rx, 1.24, -7.2), 0.02, 0.02, 0.28, M_STEEL_LIGHT, col, segs=8)
    # 2 Unit outdoor AC apartemen dengan kisi kipas + pipa tembaga
    for ix, ax in enumerate((ox + 2.35, ox + 3.25)):
        box3(f"AC_Unit_{ix}", (ax, 0.42, -5.9), (0.76, 0.80, 0.38), M_AC_BODY, col, bevel=0.025)
        cyl3(f"AC_Fan_{ix}", (ax - 0.08, 0.42, -5.70), 0.24, 0.24, 0.04, M_STEEL_DARK, col, segs=18, rot=(math.pi / 2, 0, 0))
    # Dispenser air galon biru detail (tempat Choi bersembunyi di baliknya!)
    box3("Disp_Body", (ox - 1.48, 0.53, -4.40), (0.56, 1.06, 0.52), M_DISP_WHITE, col, bevel=0.025)
    box3("Disp_Recess", (ox - 1.48, 0.68, -4.14), (0.38, 0.26, 0.06), M_STEEL_LIGHT, col, bevel=0.01)
    box3("Disp_TapRed", (ox - 1.56, 0.72, -4.10), (0.055, 0.08, 0.07), M_RED_APAR, col, bevel=0.008)
    box3("Disp_TapBlue", (ox - 1.40, 0.72, -4.10), (0.055, 0.08, 0.07), M_BLUE_BUCKET, col, bevel=0.008)
    cyl3("Disp_Jug", (ox - 1.48, 1.32, -4.40), 0.21, 0.22, 0.52, M_DISP_BLUE, col, segs=20)
    cyl3("Disp_Neck", (ox - 1.48, 1.62, -4.40), 0.09, 0.18, 0.12, M_DISP_BLUE, col, segs=16)
    # 6 Gedung apartemen Korea di cakrawala dengan jendela berbaris
    towers = [
        (ox - 5.2, -14.5, 2.5, 7.2, M_TOWER_A),
        (ox - 2.1, -16.5, 2.8, 9.0, M_TOWER_B),
        (ox + 1.3, -15.5, 2.6, 8.2, M_TOWER_A),
        (ox + 4.4, -14.8, 2.7, 6.8, M_TOWER_B),
        (ox + 7.2, -16.0, 2.5, 7.8, M_TOWER_A),
    ]
    for i, (tx, tz, tw, th, tm) in enumerate(towers):
        box3(f"Tower_{i}", (tx, th / 2 - 2.2, tz), (tw, th, 2.2), tm, col, bevel=0.04)
        for wy in range(1, int(th) - 2, 2):
            for wx in (-0.55, 0.55):
                box3(f"TWin_{i}_{wy}_{wx}", (tx + wx, wy - 1.0, tz + 1.12), (0.58, 0.78, 0.06), M_TOWER_WIN, col, bevel=0.01)


# ===========================================================================
# ZONA 5: SEL KHUSUS ANTI-GURITA 11 CM (X = 62.0)
# ===========================================================================
def build_sel_11cm():
    col = make_col("Sel_11cm")
    ox = 62.0
    box3("S11_Floor", (ox, -0.08, -3.0), (8.6, 0.16, 7.8), M_UBIN, col, bevel=0.0, uv=0.55)
    box3("S11_Back", (ox, 1.9, -5.85), (8.6, 3.8, 0.32), M_BETON_SEL, col, bevel=0.0, uv=0.45)
    box3("S11_Left", (ox - 4.2, 1.9, -3.0), (0.28, 3.8, 7.8), M_BETON_SEL, col, bevel=0.0, uv=0.45)
    box3("S11_Right", (ox + 4.2, 1.9, -3.0), (0.28, 3.8, 7.8), M_BETON_SEL, col, bevel=0.0, uv=0.45)
    box3("S11_Ceil", (ox, 3.82, -3.0), (8.6, 0.16, 7.8), M_CEIL_BRIGHT, col, bevel=0.0)
    # Lampu neon putih panjang dalam rumah reflektor baja
    box3("S11_NeonHousing", (ox, 3.70, -3.35), (3.4, 0.08, 0.34), M_STEEL_LIGHT, col, bevel=0.015)
    box3("S11_NeonTube", (ox, 3.63, -3.35), (3.2, 0.06, 0.20), M_NEON_WHITE, col, bevel=0.015)
    sign3("S11_Plaque", (ox, 3.04, -5.64), 2.20, 0.40, M_SIGN_SEL11, col, M_STEEL_DARK)
    # Pintu baja tebal tanpa jeruji dengan JENDELA INTIP BOOLEAN + plakat 11 CM!
    box3("S11_DoorFrameL", (ox - 0.80, 1.28, -4.65), (0.16, 2.56, 0.22), M_STEEL_DARK, col, bevel=0.018)
    box3("S11_DoorFrameR", (ox + 0.80, 1.28, -4.65), (0.16, 2.56, 0.22), M_STEEL_DARK, col, bevel=0.018)
    box3("S11_DoorFrameT", (ox, 2.50, -4.65), (1.76, 0.16, 0.22), M_STEEL_DARK, col, bevel=0.018)
    door_slab = box3("S11_DoorSlab", (ox, 1.24, -4.65), (1.44, 2.48, 0.16), M_STEEL_MID, col, bevel=0.014)
    bool_cut(door_slab, (ox, 1.84, -4.65), (0.64, 0.42, 0.5))
    # Bingkai baja tebal jendela intip + slot 11 CM bawah tertutup rapat
    box3("S11_PeekTop", (ox, 2.06, -4.64), (0.70, 0.05, 0.20), M_STEEL_DARK, col, bevel=0.008)
    box3("S11_PeekBot", (ox, 1.62, -4.64), (0.70, 0.05, 0.20), M_STEEL_DARK, col, bevel=0.008)
    sign3("S11_SlotPlaque", (ox, 1.38, -4.54), 0.76, 0.22, M_SIGN_11CM, col, M_STEEL_DARK, depth=0.03)
    # Meja jaga depan + 6 cangkir kopi + termos merah!
    box3("S11_DeskBase", (ox, 0.35, -2.05), (4.0, 0.70, 0.74), M_WOOD_OAK, col, bevel=0.02)
    box3("S11_DeskTop", (ox, 0.73, -2.05), (4.16, 0.08, 0.84), M_WOOD_TOP, col, bevel=0.02)
    for ix, mx in enumerate((-1.32, -0.82, -0.32, 0.28, 0.82, 1.24)):
        add_mug(f"S11_Mug_{ix}", (ox + mx, 0.77, -1.92), col, M_CERAMIC)
    cyl3("S11_Thermos", (ox + 1.56, 0.94, -2.06), 0.085, 0.085, 0.34, M_RED_APAR, col, segs=18)
    cyl3("S11_ThermosCap", (ox + 1.56, 1.13, -2.06), 0.072, 0.068, 0.07, M_CHROME, col, segs=16)


# ===========================================================================
# BANGUN SEMUA ZONA & EKSPOR GLB
# ===========================================================================
build_daegu_wing()
build_miryang_hills()
build_gubuk_lee()
build_atap_miryang()
build_sel_11cm()

bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    export_yup=True,
    export_materials="EXPORT",
    export_texcoords=True,
    export_normals=True,
    export_apply=True,
)
print(f"GLB selesai: {OUT_GLB} ({os.path.getsize(OUT_GLB) // 1024} KB)")

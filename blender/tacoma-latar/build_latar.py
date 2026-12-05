"""Latar jembatan Tacoma bergaya ilustrasi (Blender headless, bpy).
Pakai:  python build_latar.py <state> <out.png> [lebar] [tinggi] [sampel]
state: utuh | goyang | runtuh
Satu komposisi kamera yang sama untuk ketiga kondisi (mengikuti gambar acuan).
"""
import bpy, sys, math, random
from mathutils import Vector

STATE = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else (sys.argv[1] if len(sys.argv) > 1 else "utuh")
args = sys.argv[sys.argv.index("--") + 2:] if "--" in sys.argv else sys.argv[2:]
OUT = args[0] if len(args) > 0 else f"/tmp/latar_{STATE}.png"
W = int(args[1]) if len(args) > 1 else 540
H = int(args[2]) if len(args) > 2 else 960
SAMPLES = int(args[3]) if len(args) > 3 else 24
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = bpy.context.collection

def mat(name, color, rough=0.8, emit=None, strength=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = strength
    return m

def hexc(h):
    h = h.lstrip("#"); return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
def lin(c): return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c)
def M(name, h, rough=0.8, **k): return mat(name, lin(hexc(h)), rough, **k)

GREEN = M("steel", "#5f7d6c", 0.55)
GREEN_D = M("steelD", "#486354", 0.6)
ROAD = M("road", "#4a4b4e", 0.9)
CONC = M("conc", "#b9b6aa", 0.9)
LINE = M("line", "#e8c93a", 0.8)
CABLE = M("cable", "#52695c", 0.5)
WHITE = M("white", "#f6f8f8", 0.9)
GRASS = M("grass", "#5f9a3c", 0.95)
GRASS2 = M("grass2", "#3f7a34", 0.95)
ROCK = M("rock", "#9a6e4c", 0.95)
TREE = M("tree", "#3c7a3a", 0.9)
DUST = M("dust", "#d9c7a8", 1.0)

def link(o): col.objects.link(o); return o
def box(name, loc, scale, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name; o.scale = scale; o.data.materials.append(m); return o
def sph(name, loc, r, m, scale=(1, 1, 1), seg=16):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.active_object; o.name = name; o.scale = scale; o.data.materials.append(m)
    bpy.ops.object.shade_smooth(); return o
def cyl(name, loc, r, d, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=loc, rotation=rot, vertices=12)
    o = bpy.context.active_object; o.name = name; o.data.materials.append(m); return o
def cone(name, loc, r, d, m):
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=0, depth=d, location=loc, vertices=10)
    o = bpy.context.active_object; o.name = name; o.data.materials.append(m); return o

def poly_curve(name, splines, bevel, m):
    cd = bpy.data.curves.new(name, "CURVE"); cd.dimensions = "3D"; cd.bevel_depth = bevel; cd.bevel_resolution = 1; cd.use_fill_caps = True
    for pts in splines:
        s = cd.splines.new("POLY"); s.points.add(len(pts) - 1)
        for i, p in enumerate(pts): s.points[i].co = (*p, 1)
    o = bpy.data.objects.new(name, cd); cd.materials.append(m); link(o); return o

# ------------------------------------------------------------------ parameter jembatan
WATER = -42.0
L = 300.0            # jarak antar menara (bentang utama)
TX0, TX1 = 0.0, L    # menara dekat & jauh
TH = 78.0            # tinggi puncak menara dari dek (z dek = 0)
YC = 5.4             # jarak kabel dari sumbu
HALFW = 4.6
SEGS = 100
X_L, X_R = -130.0, L + 130.0  # ujung dek (bentang samping)

def deck_z(x, t):
    """tinggi dek (goyang/memuntir) pada x untuk kondisi"""
    if STATE == "goyang":
        return 5.5 * math.sin(x * 0.045 + 0.6) * min(1, abs(x - 80) / 60 + 0.25) * 1.0
    return 0.0
def deck_roll(x):
    if STATE == "goyang":
        return 0.20 * math.sin(math.pi * (x - X_L) / (X_R - X_L) * 2) * (1 if x < L / 2 else -1) * 1.0
    return 0.0

BREAK0, BREAK1 = 70.0, 215.0    # bagian dek runtuh
def seg_xform(x):
    """(dx,dz,rotx,roty,rotz,visible) tambahan untuk runtuh"""
    if STATE != "runtuh" or not (BREAK0 < x < BREAK1): return (0, 0, 0, 0, 0, True)
    k = (x - BREAK0) / (BREAK1 - BREAK0)
    mid = abs(k - 0.5) * 2         # 0 di tengah, 1 di tepi retakan
    fall = (1 - mid) ** 0.6
    if fall > 0.75: return (0, 0, 0, 0, 0, False)      # jatuh ke air / hilang
    drop = 38 * fall ** 1.2
    tilt = (0.55 + 0.7 * fall) * (1 if k < 0.5 else -1)
    return (random.uniform(-2, 2), -drop, random.uniform(-0.3, 0.3), tilt, random.uniform(-0.2, 0.2), True)

# ------------------------------------------------------------------ dek bersegmen
dx = (X_R - X_L) / SEGS
for i in range(SEGS):
    x = X_L + dx * (i + 0.5)
    (ddx, ddz, rx, ry, rz, vis) = seg_xform(x)
    if not vis: continue
    z = deck_z(x, 0) + ddz; roll = deck_roll(x) + rx
    base = (x + ddx, 0, z)
    rot = (roll, ry, rz)
    box("road", base, (dx * 1.01, 2 * HALFW, 0.7), ROAD, rot)
    # trotoar tepi + pagar
    for sy in (-1, 1):
        o = box("walk", base, (dx * 1.01, 1.1, 0.8), CONC, rot); o.location = Vector(base) + Vector((0, sy * (HALFW + 0.4), 0.15))
        o.location = Vector(base) + Vector((0, sy * (HALFW + 0.5) * math.cos(roll), sy * (HALFW + 0.5) * math.sin(roll) + 0.15))
        r = box("rail", base, (dx * 1.01, 0.18, 0.18), CABLE, rot)
        r.location = Vector(base) + Vector((0, sy * (HALFW + 0.5) * math.cos(roll), sy * (HALFW + 0.5) * math.sin(roll) + 1.5))
    # rangka batang di bawah dek (truss) – balok miring bergantian
    for sy in (-1, 1):
        yy = sy * (HALFW + 0.3)
        t = box("truss", base, (dx * 1.05, 0.35, 5.4), GREEN, rot)
        t.location = Vector(base) + Vector((0, yy * math.cos(roll), yy * math.sin(roll) - 3.0))
        if i % 2 == 0:
            for sgn in (-1, 1):
                d = box("diag", base, (0.3, 0.3, 6.2), GREEN_D, (roll, ry + sgn * 0.62, rz))
                d.location = Vector(base) + Vector((sgn * dx * 0.25, yy * math.cos(roll), yy * math.sin(roll) - 3.0))
    if i % 4 == 0:
        box("dash", base, (dx * 0.9, 0.25, 0.06), LINE, rot).location = Vector(base) + Vector((0, 0, 0.4))

# ------------------------------------------------------------------ menara Art Deco
def tower(x0, scale=1.0, dim=0):
    h = TH * scale
    for sy in (-1, 1):
        y0 = sy * (YC + 0.5)
        # kaki menara (sedikit meruncing)
        box("leg", (x0, y0, (h - 4 - (WATER)) / 2 + WATER + 0), (4.2 * scale, 3.4 * scale, h - 4 - WATER), GREEN)
        box("legcap", (x0, y0, h + 1.2), (5.0 * scale, 4.2 * scale, 2.6 * scale), GREEN_D)
        box("legtop", (x0, y0, h + 3.4), (3.6 * scale, 3.0 * scale, 2.2 * scale), GREEN)
        box("finial", (x0, y0, h + 5.4), (1.0 * scale, 1.0 * scale, 2.6 * scale), GREEN_D)
        # pita hias vertikal
        for k in range(6):
            box("band", (x0 + 2.25 * scale, y0, 8 + k * h / 6.5), (0.4 * scale, 3.0 * scale, 1.2 * scale), GREEN_D)
    # palang melintang dengan lengkung (balok + tiang penegak)
    for k, zz in enumerate((h - 12, h * 0.62, h * 0.30, 2.0)):
        box("strut", (x0, 0, zz), (3.6 * scale, 2 * (YC + 0.5) - 2.0, 6.0 * scale), GREEN)
        box("strutband", (x0, 0, zz + 3.4 * scale), (4.4 * scale, 2 * (YC + 0.5) + 1.0, 1.0 * scale), GREEN_D)
    for sgn in (-1, 1):  # penopang X di bawah dek
        for sy in (-1, 1):
            box("xbrace", (x0, sy * (YC * 0.5), -22), (1.0, 1.0, 60), GREEN_D, (sgn * 0.0, 0, 0))
    # pier beton + dasar
    box("pier", (x0, 0, WATER + 3), (12, 24, 12), CONC)
    box("pierbase", (x0, 0, WATER + 0.5), (17, 30, 3), CONC)

tower(TX0)
tower(TX1, 0.97)

# menara samping jauh kiri (kecil, seperti di acuan)
tower(-135, 0.55)

# ------------------------------------------------------------------ kabel utama + penggantung
def cable_pts(xa, za, xb, zb, sag, n=40):
    pts = []
    for i in range(n + 1):
        t = i / n; x = xa + (xb - xa) * t
        z = za + (zb - za) * t - sag * 4 * t * (1 - t)
        pts.append((x, z))
    return pts

main = []; susp = []
TOP = TH + 0.5
for sy in (-1, 1):
    y = sy * YC
    segs = [(TX0, TOP, TX1, TOP, TOP - 9.0), (X_L, 8, TX0, TOP, 6.0), (TX1, TOP, X_R, 8, 6.0)]
    for (xa, za, xb, zb, sag) in segs:
        pts = cable_pts(xa, za, xb, zb, sag)
        broken = STATE != "utuh"
        if STATE == "runtuh" and xa == TX0 and xb == TX1:
            # kabel tengah putus: dua ujung menjuntai
            half = [(x, z) for (x, z) in pts if x < 110]
            half2 = [(x, z) for (x, z) in pts if x > 195]
            main.append([(x, y, z - (max(0, x - 70) * 0.30 if x > 70 else 0)) for (x, z) in half])
            main.append([(x, y + sy * 1.5, z - (max(0, 230 - x) * 0.45 if x < 230 else 0)) for (x, z) in half2])
            continue
        main.append([(x, y, z) for (x, z) in pts])
    # penggantung vertikal
    xs = [TX0 + 6 + j * 6.0 for j in range(int((TX1 - TX0 - 12) / 6.0))]
    for x in xs:
        t = (x - TX0) / (TX1 - TX0)
        zc = TOP - (TOP - 9.0) * 4 * t * (1 - t)
        zd = deck_z(x, 0) + 1.5
        if STATE == "runtuh" and BREAK0 < x < BREAK1:
            k = (x - BREAK0) / (BREAK1 - BREAK0); hang = 6 + random.uniform(0, 10) * (1 - abs(k - 0.5) * 2)
            susp.append([(x, y, zc), (x + random.uniform(-1.5, 1.5), y + random.uniform(-1, 1), zc - hang)]); continue
        if STATE == "goyang" and random.random() < 0.10:
            susp.append([(x, y, zc), (x + 0.4, y, zc - random.uniform(10, 24))]); continue
        susp.append([(x, y, zc), (x, y, zd)])
    # penggantung bentang samping
    for x0, x1, xa2, za2, zb2 in ((X_L, TX0, X_L, 8, TOP), (TX1, X_R, TX1, TOP, 8)):
        for j in range(1, 20):
            x = x0 + (x1 - x0) * j / 20; t = (x - x0) / (x1 - x0)
            za = za2 + (zb2 - za2) * t; zc = (za2 + (zb2 - za2) * t) - 6.0 * 4 * t * (1 - t)
            susp.append([(x, y, zc), (x, y, deck_z(x, 0) + 1.5)])
poly_curve("maincable", main, 0.55, CABLE)
poly_curve("suspenders", susp, 0.10, CABLE)

# ------------------------------------------------------------------ air
bpy.ops.mesh.primitive_grid_add(x_subdivisions=220, y_subdivisions=220, size=1200, location=(150, 150, WATER))
water = bpy.context.active_object; water.name = "water"
wm = bpy.data.materials.new("water"); wm.use_nodes = True
nt = wm.node_tree; nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial"); bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
tc = nt.nodes.new("ShaderNodeTexCoord"); noise = nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 0.05; noise.inputs["Detail"].default_value = 5
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (*lin(hexc("#1f78b4")), 1); ramp.color_ramp.elements[1].color = (*lin(hexc("#3fc0c8")), 1)
nt.links.new(tc.outputs["Object"], noise.inputs["Vector"]); nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"]); bsdf.inputs["Roughness"].default_value = 0.18; bsdf.inputs["Metallic"].default_value = 0.0
bump = nt.nodes.new("ShaderNodeBump"); n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 0.6; n2.inputs["Detail"].default_value = 4
nt.links.new(tc.outputs["Object"], n2.inputs["Vector"]); nt.links.new(n2.outputs["Fac"], bump.inputs["Height"]); bump.inputs["Strength"].default_value = 0.35
nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"]); nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
water.data.materials.append(wm)
# gelombang geometri
mod = water.modifiers.new("disp", "DISPLACE"); tex = bpy.data.textures.new("wv", "CLOUDS"); tex.noise_scale = 18; mod.texture = tex; mod.strength = 1.4 if STATE != "runtuh" else 2.4

# buih di dasar pier
for x0 in (TX0, TX1):
    for k in range(26):
        a = random.uniform(0, 6.28); r = random.uniform(11, 20)
        sph("foam", (x0 + math.cos(a) * r * 0.9, math.sin(a) * r * 1.1, WATER + 0.2), random.uniform(0.9, 2.2), WHITE, (1.4, 1, 0.35), 8)

# ------------------------------------------------------------------ daratan (bukit hijau kiri-depan + seberang)
def hill(name, loc, size, strength, noise_scale, m, subs=120):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=subs, y_subdivisions=subs, size=size, location=loc)
    o = bpy.context.active_object; o.name = name; o.data.materials.append(m)
    t = bpy.data.textures.new(name, "CLOUDS"); t.noise_scale = noise_scale
    d = o.modifiers.new("d", "DISPLACE"); d.texture = t; d.strength = strength; d.mid_level = 0.35
    return o
fg = hill("fg", (-175, -105, -12), 210, 30, 55, GRASS)
bpy.ops.mesh.primitive_cube_add(size=1, location=(-95, -62, WATER + 8)); c = bpy.context.active_object; c.scale = (46, 34, 18); c.data.materials.append(ROCK); c.name = "cliff"
far = hill("far", (300 + 130 + 40, 40, WATER + 14), 260, 30, 70, GRASS2)
bg1 = hill("bg1", (250, 700, WATER + 8), 700, 60, 150, M("bghill", "#6f9279", 1.0), 100)
bg2 = hill("bg2", (330, 1050, WATER + 20), 900, 100, 220, M("bghill2", "#9bb6b4", 1.0), 90)
# pohon
for i in range(46):
    x = random.uniform(-190, -95); y = random.uniform(-150, -70); z = -6
    sph("tree", (x, y, z + 6), random.uniform(3.5, 6.5), TREE, (1, 1, 1.25), 10)
for i in range(25):
    x = random.uniform(330, 410); y = random.uniform(10, 70)
    sph("tree", (x, y, WATER + 24), random.uniform(3, 5.5), TREE, (1, 1, 1.2), 10)

# ------------------------------------------------------------------ awan
def cloud(cx, cy, cz, s, n=11):
    for i in range(n):
        a = i / (n - 1) - 0.5
        sph("cloud", (cx + a * s * 3.2, cy + random.uniform(-s * .3, s * .3), cz + (1 - abs(a) * 1.6) * s * random.uniform(.45, .8)),
            s * (0.55 + (1 - abs(a)) * 0.55), WHITE, (1, 0.8, 0.85), 14)
CAMP = Vector((-130, -100, 26)); AZ0 = math.atan2(108, 185)
def cloud_at(az_off_deg, elev_deg, dist, size, n=11):
    az = AZ0 + math.radians(az_off_deg); el = math.radians(elev_deg)
    cloud(CAMP.x + dist * math.cos(el) * math.cos(az), CAMP.y + dist * math.cos(el) * math.sin(az), CAMP.z + dist * math.sin(el), size, n)
cloud_at(-13, 21, 900, 42, 12); cloud_at(9, 13, 1000, 55, 14); cloud_at(-2, 31, 850, 32, 10); cloud_at(14, 26, 900, 38, 11); cloud_at(-15, 11, 1050, 45, 12)
if STATE == "runtuh":  # debu & percikan di titik jatuh
    for i in range(46):
        sph("dust", (random.uniform(95, 200), random.uniform(-14, 14), random.uniform(-30, 12)), random.uniform(4, 11), DUST, (1, 1, 0.9), 12)
    for i in range(34):
        a = random.uniform(-0.6, 0.6); sph("splash", (random.uniform(110, 190), random.uniform(-12, 12), WATER + random.uniform(2, 26)), random.uniform(1.0, 3.5), WHITE, (0.7, 0.7, 1.6), 8)

# ------------------------------------------------------------------ dunia, cahaya, kamera
world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
wn = world.node_tree.nodes; wn.clear()
tcw = wn.new("ShaderNodeTexCoord"); sep = wn.new("ShaderNodeSeparateXYZ"); rp = wn.new("ShaderNodeValToRGB"); bg = wn.new("ShaderNodeBackground"); wo = wn.new("ShaderNodeOutputWorld")
rp.color_ramp.elements[0].position = 0.0; rp.color_ramp.elements[0].color = (*lin(hexc("#cfe4f2")), 1)
rp.color_ramp.elements[1].position = 1.0; rp.color_ramp.elements[1].color = (*lin(hexc("#1b64c8")), 1)
mp = wn.new("ShaderNodeMapRange"); mp.inputs["From Min"].default_value = 0.0; mp.inputs["From Max"].default_value = -0.42
world.node_tree.links.new(tcw.outputs["Generated"] if False else tcw.outputs["Window"], sep.inputs[0]) if False else None
nrm = wn.new("ShaderNodeNewGeometry")
world.node_tree.links.new(nrm.outputs["Incoming"], sep.inputs[0])
world.node_tree.links.new(sep.outputs["Z"], mp.inputs["Value"]); world.node_tree.links.new(mp.outputs["Result"], rp.inputs["Fac"])
bg.inputs["Strength"].default_value = 1.0
world.node_tree.links.new(rp.outputs["Color"], bg.inputs["Color"]); world.node_tree.links.new(bg.outputs[0], wo.inputs[0])
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 5.0; sun.angle = math.radians(2.5); sun.color = (1.0, 0.95, 0.85)
so = bpy.data.objects.new("sun", sun); link(so); so.rotation_euler = (math.radians(52), math.radians(8), math.radians(-35))

cam = bpy.data.cameras.new("cam"); cam.lens = 20; cam.sensor_fit = "VERTICAL"; cam.sensor_width = 36; cam.sensor_height = 36 * H / W if False else 24
co = bpy.data.objects.new("cam", cam); link(co); sc.camera = co
co.location = (-130, -100, 26)
tgt = Vector((55, 8, 22)); d = tgt - co.location
co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 3
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.filepath = OUT
# outline tinta (Freestyle)
sc.render.use_freestyle = True; sc.render.line_thickness_mode = "ABSOLUTE"; sc.render.line_thickness = max(1.0, 2.2 * W / 1080)
vl = bpy.context.view_layer; vl.use_freestyle = True
ls = vl.freestyle_settings.linesets.new("ink"); ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True
ls.linestyle.color = (0.07, 0.10, 0.16); ls.linestyle.thickness = 1.6; ls.linestyle.alpha = 1.0
bpy.ops.render.render(write_still=True)
print("SELESAI", OUT)

"""Animasi uji Blender: Roy tersambar petir (3 dtk @ 60 fps = 180 frame), semua aset CC0/buatan sendiri.

Jalankan (bpy sebagai modul, headless):
  RT_ENGINE=CYCLES RT_W=1080 RT_H=1920 RT_SAMPLES=64 RT_FRAMES=1-180 RT_OUT=out/blender/petir \
  python3 blender/roy-sullivan/anim_petir.py
Env: RT_ENGINE (CYCLES|EEVEE), RT_W, RT_H, RT_SAMPLES, RT_FRAMES ("a-b" atau "1,96,100"),
     RT_OUT, RT_DEVICE (CPU|GPU), RT_ASSETS (folder glb, bawaan public/models/kit).
Hasil: <RT_OUT>/f_####.png + timings.json (detik per frame).
Seluruh pose dihitung prosedural di pose(f), jadi frame boleh dirender urut/acak (tanpa simulasi/cache).
"""
import json, math, os, random, sys, time
from pathlib import Path
import bpy
from mathutils import Euler, Vector

ROOT = Path(__file__).resolve().parents[2]
ENGINE = os.environ.get("RT_ENGINE", "CYCLES").upper()
W, H = int(os.environ.get("RT_W", "1080")), int(os.environ.get("RT_H", "1920"))
SAMPLES = int(os.environ.get("RT_SAMPLES", "64"))
DEVICE = os.environ.get("RT_DEVICE", "CPU").upper()
OUT = Path(os.environ.get("RT_OUT", str(ROOT / "out/blender/petir")))
ASSETS = Path(os.environ.get("RT_ASSETS", str(ROOT / "public/models/kit")))
FPS, F0, F1 = 60, 1, 180
STRIKE = 96


def frames_arg():
    s = os.environ.get("RT_FRAMES", f"{F0}-{F1}")
    if "-" in s and "," not in s:
        a, b = s.split("-"); return list(range(int(a), int(b) + 1))
    return [int(x) for x in s.split(",")]


def ease(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)


def lerp(a, b, t): return a + (b - a) * t


# ------------------------------------------------------------------ scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = F0, F1
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.render.image_settings.file_format = "PNG"
sc.view_settings.view_transform = "AgX" if "AgX" in [v.identifier for v in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
sc.view_settings.look = "None"


def mat(name, color, rough=0.5, emit=None, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    if emit is not None:
        e = nt.nodes.new("ShaderNodeEmission"); e.inputs["Color"].default_value = (*color, 1); e.inputs["Strength"].default_value = emit
        nt.links.new(e.outputs[0], out.inputs[0]); return m, None
    p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    p.inputs["Base Color"].default_value = (*color, 1); p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal
    nt.links.new(p.outputs[0], out.inputs[0]); return m, p


XRAY_NODES, BODY_MATS = [], []


def body_mat(name, color, rough=0.6):
    """Material tubuh Roy dengan faktor transparansi 'xray' (efek tembus ke tulang)."""
    m, p = mat(name, color, rough)
    nt = m.node_tree; out = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0]
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mix = nt.nodes.new("ShaderNodeMixShader")
    fac = nt.nodes.new("ShaderNodeValue"); fac.outputs[0].default_value = 0.0
    for l in list(out.inputs[0].links): nt.links.remove(l)
    nt.links.new(fac.outputs[0], mix.inputs[0]); nt.links.new(p.outputs[0], mix.inputs[1]); nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    XRAY_NODES.append(fac); BODY_MATS.append((p, color)); return m


def add_obj(mesh_op, name, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), parent=None, **kw):
    mesh_op(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    for poly in o.data.polygons: poly.use_smooth = True
    return o


def sph(name, m, r, loc, scale=(1, 1, 1), parent=None):
    return add_obj(bpy.ops.mesh.primitive_uv_sphere_add, name, m, loc, scale=scale, parent=parent, radius=r, segments=32, ring_count=16)


def cyl(name, m, r, h, loc, rot=(0, 0, 0), parent=None):
    return add_obj(bpy.ops.mesh.primitive_cylinder_add, name, m, loc, rot, parent=parent, radius=r, depth=h, vertices=24)


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); e.location = loc
    if parent: e.parent = parent
    return e


# ------------------------------------------------------------------ dunia: jalan, pohon, aset CC0
asph, ap = mat("aspal", (0.035, 0.037, 0.045), 0.22)
grass, _ = mat("rumput", (0.05, 0.11, 0.045), 0.9)
yel, _ = mat("garis", (0.9, 0.7, 0.1), 0.5)
add_obj(bpy.ops.mesh.primitive_plane_add, "tanah", grass, (0, 0, -0.02), scale=(60, 60, 1), size=2)
add_obj(bpy.ops.mesh.primitive_plane_add, "jalan", asph, (0, 0, 0), scale=(60, 3.2, 1), size=2)
for i in range(-14, 15):
    add_obj(bpy.ops.mesh.primitive_plane_add, f"garis{i}", yel, (i * 2.0, 0.0, 0.004), scale=(0.55, 0.07, 1), size=2)


def import_glb(path, height, loc, yaw=0.0, tint=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    new = [o for o in bpy.data.objects if o not in before]
    root = empty(Path(path).stem + "_root")
    for o in new:
        if o.parent is None or o.parent not in new: o.parent = root
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
    zmin, zmax = min(p.z for p in pts), max(p.z for p in pts)
    s = height / max(zmax - zmin, 1e-3)
    root.scale = (s, s, s); root.rotation_euler = (0, 0, yaw)
    root.location = (loc[0], loc[1], loc[2] - zmin * s)
    return root


rnd = random.Random(7)
pine = ASSETS / "kenney/nature-kit/tree_pineRoundA.glb"
pine2 = ASSETS / "kenney/nature-kit/tree_pineDefaultA.glb"
for i in range(16):
    x = -9 + i * 1.3 + rnd.uniform(-0.4, 0.4)
    for side, (y0, y1) in enumerate([(3.0, 5.0), (-5.2, -4.0)]):
        if side == 1 and i % 2: continue
        import_glb(pine if (i + side) % 2 else pine2, rnd.uniform(3.2, 5.2), (x, rnd.uniform(y0, y1) + side * 0.5, 0), rnd.uniform(0, 6.28))
import_glb(ASSETS / "roy/truk.glb", 1.9, (-1.8, 5.3, 0), yaw=math.radians(8))
import_glb(ASSETS / "roy/tiang-trafo.glb", 6.5, (3.2, 2.6, 0))
import_glb(ASSETS / "roy/rumah.glb", 4.2, (-6.5, 7.5, 0), yaw=math.radians(-12))
import_glb(ASSETS / "roy/menara.glb", 9.0, (8.0, 8.5, 0))

# ------------------------------------------------------------------ Roy (bean 3D prosedural)
seragam = body_mat("seragam", (0.17, 0.26, 0.10)); kulit = body_mat("kulit", (0.95, 0.80, 0.68), 0.7)
topi = body_mat("topi", (0.45, 0.33, 0.15)); sepatu = body_mat("sepatu", (0.02, 0.02, 0.02), 0.4)
mata_m, _ = mat("mata", (0.01, 0.01, 0.01), 0.3)
roy = empty("Roy")
torso = sph("torso", seragam, 1.0, (0, 0, 1.15), (0.30, 0.24, 0.55), roy)
head = empty("kepala", (0, 0, 1.85), roy)
sph("wajah", kulit, 0.27, (0, 0, 0), (1, 0.95, 1), head)
cyl("brim", topi, 0.42, 0.035, (0, 0, 0.19), parent=head)
cyl("crown", topi, 0.21, 0.24, (0, 0, 0.31), parent=head)
for sx in (-1, 1):
    sph("mata", mata_m, 0.045, (sx * 0.1, -0.235, 0.04), parent=head)
legs, arms = [], []
for sx in (-1, 1):
    lp = empty("pangkal_kaki", (sx * 0.12, 0, 0.85), roy); legs.append(lp)
    cyl("kaki", sepatu, 0.06, 0.78, (0, 0, -0.39), parent=lp); sph("sepatu", sepatu, 0.09, (0, -0.05, -0.80), (1, 1.4, 0.7), lp)
    ap_ = empty("bahu", (sx * 0.30, 0, 1.45), roy); arms.append(ap_)
    cyl("lengan", seragam, 0.055, 0.62, (0, 0, -0.31), parent=ap_); sph("tangan", kulit, 0.075, (0, 0, -0.65), parent=ap_)

# tulang (terlihat saat tersetrum)
tul, _ = mat("tulang", (0.85, 0.95, 1.0), emit=7.0)
bones = []
bones.append(cyl("tulang_tulang_belakang", tul, 0.03, 0.85, (0, 0, 1.28), parent=roy))
for z in (1.28, 1.40, 1.52):
    bones.append(cyl("tulang_rusuk", tul, 0.014, 0.42, (0, 0, z), rot=(0, math.pi / 2, 0), parent=roy))
bones.append(cyl("tulang_panggul", tul, 0.03, 0.30, (0, 0, 0.88), rot=(0, math.pi / 2, 0), parent=roy))
bones.append(sph("tulang_tengkorak", tul, 0.22, (0, 0, 0), parent=head))
for lp_ in legs: bones.append(cyl("tulang_kaki", tul, 0.028, 0.76, (0, 0, -0.38), parent=lp_))
for ap_ in arms: bones.append(cyl("tulang_lengan", tul, 0.024, 0.60, (0, 0, -0.30), parent=ap_))

# ------------------------------------------------------------------ petir, gelombang kejut, hujan
bolt_m, _ = mat("petir", (0.7, 0.85, 1.0), emit=80.0)


def make_bolt(name, p0, p1, seed, thick):
    r = random.Random(seed); pts = []
    n = 14
    for i in range(n + 1):
        t = i / n; base = Vector(p0).lerp(Vector(p1), t)
        j = (1 - t) * 0.9 if 0 < i < n else 0
        pts.append((base.x + r.uniform(-j, j), base.y + r.uniform(-j, j) * 0.3, base.z))
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = thick; cu.bevel_resolution = 2
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts): p.co = (*c, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(bolt_m); return o


HEADTOP = (0.0, 0.0, 2.2)
bolts = [make_bolt("petir_utama", (0.6, 0.2, 16), HEADTOP, 11, 0.045), make_bolt("petir_cabang1", (-0.2, 0.1, 9), (-2.2, 0.3, 4.5), 23, 0.02),
         make_bolt("petir_cabang2", (0.3, 0.1, 6), (2.4, -0.2, 3.0), 31, 0.018),
         make_bolt("petir_kedua", (-3.5, 3.0, 15), (-1.0, 2.0, 0.0), 57, 0.04)]
ring_m, _ = mat("cincin", (0.6, 0.8, 1.0), emit=6.0)
ring = add_obj(bpy.ops.mesh.primitive_torus_add, "gelombang", ring_m, (0, 0, 0.05), major_radius=1.0, minor_radius=0.03, major_segments=64, minor_segments=8)

rain_m, _ = mat("hujan", (0.75, 0.85, 1.0), emit=0.9)
_nt = rain_m.node_tree; _o = [n for n in _nt.nodes if n.type == "OUTPUT_MATERIAL"][0]; _e = [n for n in _nt.nodes if n.type == "EMISSION"][0]
_t = _nt.nodes.new("ShaderNodeBsdfTransparent"); _mx = _nt.nodes.new("ShaderNodeMixShader"); _mx.inputs[0].default_value = 0.62
_nt.links.new(_t.outputs[0], _mx.inputs[1]); _nt.links.new(_e.outputs[0], _mx.inputs[2]); _nt.links.new(_mx.outputs[0], _o.inputs[0])
RAIN_H = 12.0
import bmesh
rr = random.Random(3)
bm = bmesh.new()
for _ in range(2200):
    x, y, z = rr.uniform(-5, 5), rr.uniform(-1.2, 5), rr.uniform(0, RAIN_H); L = rr.uniform(0.3, 0.55); w = 0.006
    v = [bm.verts.new(c) for c in ((x - w, y, z), (x + w, y, z), (x + w, y, z + L), (x - w, y, z + L))]
    bm.faces.new(v)
rmesh = bpy.data.meshes.new("hujan"); bm.to_mesh(rmesh); bm.free(); rmesh.materials.append(rain_m)
rain = [bpy.data.objects.new(f"hujan{i}", rmesh) for i in range(2)]
for r in rain: bpy.context.collection.objects.link(r)

# ------------------------------------------------------------------ cahaya, dunia, kamera
world = bpy.data.worlds.new("langit"); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]; bg.inputs["Color"].default_value = (0.020, 0.035, 0.075, 1)
sun = bpy.data.lights.new("bulan", "SUN"); sun.energy = 0.55; sun.color = (0.55, 0.7, 1.0); sun.angle = math.radians(4)
so = bpy.data.objects.new("bulan", sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(55), 0, math.radians(30))
key = bpy.data.lights.new("kunci", "AREA"); key.energy = 450; key.color = (1.0, 0.62, 0.32); key.size = 2.5
ko = bpy.data.objects.new("kunci", key); bpy.context.collection.objects.link(ko)
rim = bpy.data.lights.new("rim", "AREA"); rim.energy = 650; rim.color = (0.45, 0.65, 1.0); rim.size = 3.0
ro = bpy.data.objects.new("rim", rim); bpy.context.collection.objects.link(ro)
flash = bpy.data.lights.new("kilat", "POINT"); flash.energy = 0; flash.color = (0.7, 0.85, 1.0); flash.shadow_soft_size = 0.5
fo = bpy.data.objects.new("kilat", flash); bpy.context.collection.objects.link(fo)

cam_d = bpy.data.cameras.new("kamera"); cam_d.lens = 50; cam_d.sensor_fit = "HORIZONTAL"; cam_d.sensor_width = 36
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 2.4
cam = bpy.data.objects.new("kamera", cam_d); bpy.context.collection.objects.link(cam); sc.camera = cam
look = empty("target"); cam_d.dof.focus_object = look
tc = cam.constraints.new("TRACK_TO"); tc.target = look; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"

# ------------------------------------------------------------------ pose(f): semuanya prosedural
SOOT = (0.03, 0.03, 0.03)


def roy_x(f): return lerp(-2.6, 0.0, ease((f - 1) / 69.0)) if f < 70 else 0.0


def pose(f):
    t = f / FPS
    x = roy_x(f)
    walking = f < 70
    yaw = math.radians(90) if walking else lerp(math.radians(90), 0, ease((f - 70) / 12.0))
    zap = STRIKE <= f < STRIKE + 24
    after = f >= STRIKE + 24
    ph = f * 0.26
    jr = random.Random(f * 7 + 1)
    roy.location = (x, 0, abs(math.sin(ph)) * 0.04 if walking else 0)
    roy.rotation_euler = (0, 0, yaw)
    swing = 0.55 * math.sin(ph) if walking else 0.0
    for i, lg in enumerate(legs): lg.rotation_euler = (swing * (1 if i else -1), 0, 0)
    for i, ar in enumerate(arms): ar.rotation_euler = (-swing * 0.8 * (1 if i else -1), 0, (0.08 if i else -0.08))
    head.rotation_euler = (0, 0, 0)
    # antisipasi: menengok ke langit, lengan naik
    if 70 <= f < STRIKE:
        k = ease((f - 74) / 18.0)
        head.rotation_euler = (-0.55 * k, 0, 0.05 * math.sin(f * 0.8) * k)
        for i, ar in enumerate(arms): ar.rotation_euler = (-1.1 * k, 0, (0.35 if i else -0.35) * k)
        roy.location.z = 0.03 * math.sin(f * 1.9) * k
    xr = 0.0
    if zap:
        zt = (f - STRIKE) / 24.0; amp = 0.14 * (1 - 0.5 * zt)
        roy.rotation_euler = (jr.uniform(-amp, amp), jr.uniform(-amp, amp), yaw + jr.uniform(-amp, amp))
        roy.location = (x + jr.uniform(-0.04, 0.04), 0, jr.uniform(0, 0.08))
        for i, ar in enumerate(arms): ar.rotation_euler = (jr.uniform(-1.6, -0.8), 0, (1.25 if i else -1.25) + jr.uniform(-0.2, 0.2))
        for lg in legs: lg.rotation_euler = (jr.uniform(-0.25, 0.25), 0, jr.uniform(-0.2, 0.2))
        head.rotation_euler = (jr.uniform(-0.3, 0.3), 0, jr.uniform(-0.3, 0.3))
        xr = 0.9 if (f % 2 == 0) else 0.0
    if after:
        k = (f - STRIKE - 24) / 60.0
        roy.rotation_euler = (0, 0, math.radians(7) * math.sin(f * 0.22) * math.exp(-k * 1.2))
        for i, ar in enumerate(arms): ar.rotation_euler = (lerp(-0.9, 0, ease(k * 1.5)), 0, (0.5 if i else -0.5) * (1 - ease(k)))
        head.rotation_euler = (0.1 * math.sin(f * 0.3), 0, 0.12 * math.sin(f * 0.22))
    for fac in XRAY_NODES: fac.outputs[0].default_value = xr
    for b in bones: b.hide_render = xr < 0.1
    soot = ease((f - STRIKE) / 10.0) * 0.85 if f >= STRIKE else 0.0
    for p, c in BODY_MATS:
        if p.inputs["Base Color"].default_value[0] is not None and c in ((0.17, 0.26, 0.10), (0.95, 0.80, 0.68), (0.45, 0.33, 0.15)):
            p.inputs["Base Color"].default_value = (*[lerp(c[i], SOOT[i], soot) for i in range(3)], 1)
    # petir
    on = {STRIKE: [0, 1, 2], STRIKE + 1: [0, 1], STRIKE + 3: [0, 2], STRIKE + 5: [0], STRIKE + 8: [0, 1], STRIKE + 12: [0]}
    show = on.get(f, [])
    for i, b in enumerate(bolts[:3]): b.hide_render = i not in show
    bolts[3].hide_render = f not in (30, 31, 33)  # petir jauh pembuka
    # kilat & cahaya
    fl = math.exp(-(f - STRIKE) / 5.0) if f >= STRIKE else 0.0
    fl2 = 0.35 * math.exp(-(f - 30) / 3.0) if 30 <= f < 44 else 0.0
    bg.inputs["Strength"].default_value = 0.30 + 2.2 * fl + 1.0 * fl2
    flash.energy = 1800 * fl + 900 * fl2 + (500 if f in (STRIKE, STRIKE + 3) else 0)
    fo.location = (x + 0.3, -0.8, 2.2)
    ko.location = (x + 2.6, -2.6, 1.0); ko.rotation_euler = (math.radians(80), 0, math.radians(35))
    ro.location = (x - 1.6, 2.2, 2.6); ro.rotation_euler = (math.radians(105), 0, math.radians(-140))
    # gelombang kejut
    rk = (f - STRIKE) / 18.0
    ring.hide_render = not (0 <= rk < 1)
    if not ring.hide_render:
        s = lerp(0.3, 3.6, ease(rk)); ring.scale = (s, s, s); ring.location = (x, 0, 0.05)
    # hujan (periodik): dua salinan bergeser turun & terulang
    off = (f * 0.42) % RAIN_H
    for i, r in enumerate(rain): r.location = (x, 0, -off + i * RAIN_H)
    # kamera: pelacakan samping -> menjauh -> dorong saat sambar
    dist = lerp(2.1, 3.6, ease(f / 80.0)) if f < STRIKE else lerp(3.6, 3.1, ease((f - STRIKE) / 20.0))
    cx = x + 0.55 * (1 if f < 70 else 0.55)
    cz = lerp(1.15, 1.45, ease(f / 80.0))
    sh = 0.0
    if STRIKE <= f < STRIKE + 20: sh = 0.07 * (1 - (f - STRIKE) / 20.0)
    sh *= 1.0; cam.location = (cx + jr.uniform(-sh, sh), -dist + jr.uniform(-sh, sh), cz + jr.uniform(-sh, sh) + 0.02 * math.sin(t * 1.3))
    look.location = (x, 0, lerp(1.25, 1.75, ease((f - 70) / 26.0)) if f >= 70 else 1.25)
    cam_d.dof.focus_object = look


# ------------------------------------------------------------------ mesin render
if ENGINE.startswith("EEVEE"):
    for name in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try: sc.render.engine = name; break
        except TypeError: continue
else:
    sc.render.engine = "CYCLES"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = os.environ.get("RT_DENOISE", "1") == "1"; sc.cycles.max_bounces = 4
    sc.cycles.use_adaptive_sampling = True
    if DEVICE == "GPU":
        cp = bpy.context.preferences.addons["cycles"].preferences
        for kind in ("OPTIX", "CUDA"):
            try:
                cp.compute_device_type = kind; cp.get_devices()
                if any(d.type == kind for d in cp.devices): break
            except Exception: continue
        for d in cp.devices: d.use = d.type != "CPU"
        sc.cycles.device = "GPU"; sc.cycles.denoiser = os.environ.get("RT_DENOISER", "OPENIMAGEDENOISE")  # OptiX gagal dibuat di Colab T4
        print("GPU:", cp.compute_device_type, [(d.name, d.use) for d in cp.devices])
    else:
        sc.cycles.device = "CPU"; sc.cycles.denoiser = "OPENIMAGEDENOISE"

OUT.mkdir(parents=True, exist_ok=True)
times = {}
for f in frames_arg():
    sc.frame_set(f); pose(f)
    bpy.context.view_layer.update()
    sc.render.filepath = str(OUT / f"f_{f:04d}.png")
    t0 = time.time(); bpy.ops.render.render(write_still=True); times[f] = round(time.time() - t0, 2)
    print(f"frame {f}: {times[f]} s", flush=True)
vals = list(times.values())
(OUT / "timings.json").write_text(json.dumps({"engine": ENGINE, "samples": SAMPLES, "res": [W, H], "device": DEVICE,
                                               "detik_per_frame": times, "rata2": round(sum(vals) / len(vals), 2)}, indent=1))
print("RATA-RATA", round(sum(vals) / len(vals), 2), "dtk/frame")

"""Mercusuar di lautan — dibuat di BLENDER (Eevee) secara prosedural, untuk dibandingkan dengan versi Remotion/three.js.
Isi: laut (modifier Ocean: gelombang + buih nyata), langit Nishita senja→malam + bintang + bulan, pulau karang (displace),
mercusuar bergaris (material prosedural), lampu putar dua berkas + kabut volumetrik, bloom, kamera beranimasi.
Pakai:
  blender -b -noaudio --python scripts/build_mercusuar_blender.py -- still out/bl 1,140,250 [persen_resolusi]
  blender -b -noaudio --python scripts/build_mercusuar_blender.py -- anim  out/bl 1 360 [persen_resolusi]
Koordinat: Z naik; mercusuar di (0,0); kamera mulai di (-46,-58,3.4) menghadap +Y."""
import bpy, math, random, sys
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
MODE, OUT = ARGS[0], ARGS[1]
FRAMES = int(360)
PCT = int(ARGS[-1]) if ARGS[-1].isdigit() and int(ARGS[-1]) > 10 and MODE == "anim" and len(ARGS) > 4 else (int(ARGS[3]) if MODE == "still" and len(ARGS) > 3 else 100)
PI = math.pi
R = random.Random(5)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, FRAMES
sc.render.fps = 30
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.resolution_percentage = PCT
sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee
ee.taa_render_samples = 24
ee.use_bloom = True; ee.bloom_threshold = 0.9; ee.bloom_intensity = 0.3; ee.bloom_radius = 6.5; ee.bloom_knee = 0.5
ee.use_gtao = True; ee.gtao_distance = 2.0
ee.use_ssr = True; ee.use_ssr_refraction = False
ee.use_soft_shadows = True
ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
ee.volumetric_start = 0.5; ee.volumetric_end = 260; ee.volumetric_tile_size = "8"; ee.volumetric_samples = 64
ee.use_volumetric_lights = True; ee.volumetric_sample_distribution = 0.8
sc.view_settings.view_transform = "Filmic"
sc.view_settings.look = "Medium High Contrast"
sc.view_settings.exposure = 0.0

# -------------------------------------------------------------- bahan
def mat(name, color=(0.5, 0.5, 0.5, 1), rough=0.6, metal=0.0, emit=None, emit_s=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color; b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = emit; b.inputs["Emission Strength"].default_value = emit_s
    return m


def obj_add(o, name, m=None, smooth=True, collection=None):
    o.name = name
    if m: o.data.materials.append(m)
    if smooth and o.type == "MESH":
        for p in o.data.polygons: p.use_smooth = True
    return o


def cyl(name, loc, r, d, m, verts=48, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=loc, rotation=rot)
    return obj_add(bpy.context.object, name, m)


def cone(name, loc, r1, r2, d, m, verts=48):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d, location=loc)
    return obj_add(bpy.context.object, name, m)


def box(name, loc, size, m):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object; o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    return obj_add(o, name, m, smooth=False)


def sphere(name, loc, r, m, seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    return obj_add(bpy.context.object, name, m)

# -------------------------------------------------------------- langit (Nishita) + bintang + kabut
w = bpy.data.worlds.new("Langit"); sc.world = w; w.use_nodes = True
nt = w.node_tree; nt.nodes.clear()
sky = nt.nodes.new("ShaderNodeTexSky"); sky.sky_type = "NISHITA"; sky.sun_disc = True; sky.sun_size = math.radians(1.2); sky.sun_intensity = 1.0
sky.sun_rotation = math.radians(150); sky.altitude = 5; sky.air_density = 2.2; sky.dust_density = 4.5; sky.ozone_density = 1.0
bg = nt.nodes.new("ShaderNodeBackground"); out = nt.nodes.new("ShaderNodeOutputWorld")
tc = nt.nodes.new("ShaderNodeTexCoord")
vor = nt.nodes.new("ShaderNodeTexVoronoi"); vor.feature = "DISTANCE_TO_EDGE" if False else "F1"; vor.inputs["Scale"].default_value = 900.0; vor.distance = "EUCLIDEAN"
ramp = nt.nodes.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (1, 1, 1, 1); ramp.color_ramp.elements[1].position = 0.035; ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
starK = nt.nodes.new("ShaderNodeValue"); starK.name = "NightK"
mul = nt.nodes.new("ShaderNodeMixRGB"); mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1.0
mul.inputs[2].default_value = (1, 1, 1, 1)
sm = nt.nodes.new("ShaderNodeMath"); sm.operation = "MULTIPLY"; sm.inputs[1].default_value = 6.0
add = nt.nodes.new("ShaderNodeMixRGB"); add.blend_type = "ADD"; add.inputs[0].default_value = 1.0
nt.links.new(tc.outputs["Generated"], vor.inputs["Vector"])
nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], mul.inputs[1])
nt.links.new(starK.outputs[0], sm.inputs[0])
nt.links.new(sm.outputs[0], mul.inputs[2]) if False else None
sep = nt.nodes.new("ShaderNodeMath"); sep.operation = "MULTIPLY"
nt.links.new(ramp.outputs["Color"], add.inputs[1]) if False else None
# bintang = ramp * NightK ; langit + bintang
mix2 = nt.nodes.new("ShaderNodeMixRGB"); mix2.blend_type = "MULTIPLY"; mix2.inputs[0].default_value = 1.0
nt.links.new(ramp.outputs["Color"], mix2.inputs[1])
kk = nt.nodes.new("ShaderNodeCombineColor")
for i in range(3): nt.links.new(sm.outputs[0], kk.inputs[i])
nt.links.new(kk.outputs[0], mix2.inputs[2])
nt.links.new(sky.outputs[0], add.inputs[1]); nt.links.new(mix2.outputs[0], add.inputs[2])
nt.links.new(add.outputs[0], bg.inputs["Color"]); nt.links.new(bg.outputs[0], out.inputs["Surface"])
vs = nt.nodes.new("ShaderNodeVolumeScatter"); vs.inputs["Density"].default_value = 0.0015; vs.inputs["Anisotropy"].default_value = 0.4
nt.links.new(vs.outputs[0], out.inputs["Volume"])

# -------------------------------------------------------------- laut (modifier Ocean)
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 0))
sea = bpy.context.object; sea.name = "Laut"
om = sea.modifiers.new("Ocean", "OCEAN")
om.geometry_mode = "GENERATE"; om.resolution = 13; om.spatial_size = 200; om.repeat_x = 3; om.repeat_y = 3
om.wave_scale = 0.9; om.choppiness = 1.3; om.wind_velocity = 7.0; om.wave_alignment = 0.4; om.damping = 0.3; om.depth = 200
om.use_foam = True; om.foam_layer_name = "foam"; om.foam_coverage = 0.15
om.time = 0.0; om.keyframe_insert("time", frame=1)
om.time = 12.0; om.keyframe_insert("time", frame=FRAMES)
for fc in sea.animation_data.action.fcurves: 
    for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
sm_ = bpy.data.materials.new("Air"); sm_.use_nodes = True
n = sm_.node_tree.nodes; l = sm_.node_tree.links
pb = n["Principled BSDF"]; pb.inputs["Base Color"].default_value = (0.004, 0.03, 0.055, 1); pb.inputs["Roughness"].default_value = 0.05
pb.inputs["Metallic"].default_value = 0.0; pb.inputs["Specular IOR Level"].default_value = 0.9 if "Specular IOR Level" in pb.inputs else 0.9
at = n.new("ShaderNodeAttribute"); at.attribute_name = "foam"
cr = n.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].position = 0.35; cr.color_ramp.elements[1].position = 0.9
l.new(at.outputs["Fac"], cr.inputs["Fac"])
mixc = n.new("ShaderNodeMixRGB"); mixc.inputs[1].default_value = (0.004, 0.03, 0.055, 1); mixc.inputs[2].default_value = (0.9, 0.95, 1.0, 1)
l.new(cr.outputs["Color"], mixc.inputs[0]); l.new(mixc.outputs[0], pb.inputs["Base Color"])
rmix = n.new("ShaderNodeMath"); rmix.operation = "MAXIMUM"; rmix.inputs[1].default_value = 0.06
rr = n.new("ShaderNodeMath"); rr.operation = "MULTIPLY"; rr.inputs[1].default_value = 0.6
l.new(cr.outputs["Color"], rr.inputs[0]) if False else None
sea.data.materials.append(sm_)
for p in sea.data.polygons: p.use_smooth = True

# -------------------------------------------------------------- pulau karang
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=7.6, location=(0, 0, 0.1)); rock = bpy.context.object; rock.name = "Karang"
rock.scale = (1.0, 1.0, 0.6)
tex = bpy.data.textures.new("RockTex", "CLOUDS"); tex.noise_scale = 1.8; tex.noise_depth = 4
dm = rock.modifiers.new("Displace", "DISPLACE"); dm.texture = tex; dm.strength = 3.2; dm.mid_level = 0.45
rm = bpy.data.materials.new("Batu"); rm.use_nodes = True
rb = rm.node_tree.nodes["Principled BSDF"]; rb.inputs["Base Color"].default_value = (0.09, 0.09, 0.1, 1); rb.inputs["Roughness"].default_value = 0.95
nz = rm.node_tree.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 6.0; nz.inputs["Detail"].default_value = 10.0
bump = rm.node_tree.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.8
rm.node_tree.links.new(nz.outputs["Fac"], bump.inputs["Height"]); rm.node_tree.links.new(bump.outputs[0], rb.inputs["Normal"])
rock.data.materials.append(rm)
for p in rock.data.polygons: p.use_smooth = True
grass_m = mat("Rumput", (0.08, 0.2, 0.06, 1), 1.0)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=4.4, location=(0, 0, 2.7)); g = bpy.context.object; g.scale = (1, 1, 0.42); obj_add(g, "Rumput", grass_m)
for i in range(9):
    a, rr_, s = R.random() * 6.28, 9.5 + R.random() * 8, 0.8 + R.random() * 1.6
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=(math.cos(a) * rr_, math.sin(a) * rr_, 0.1)); o = bpy.context.object; o.scale = (s, s, s * 0.7)
    obj_add(o, f"BatuKecil{i}", rm)

# -------------------------------------------------------------- mercusuar
Z0 = 2.4
stripe = bpy.data.materials.new("Garis"); stripe.use_nodes = True
sn = stripe.node_tree.nodes; sl = stripe.node_tree.links
sb = sn["Principled BSDF"]; sb.inputs["Roughness"].default_value = 0.65
tcg = sn.new("ShaderNodeTexCoord"); sep = sn.new("ShaderNodeSeparateXYZ"); sl.new(tcg.outputs["Generated"], sep.inputs[0])
m1 = sn.new("ShaderNodeMath"); m1.operation = "MULTIPLY"; m1.inputs[1].default_value = 8.0; sl.new(sep.outputs["Z"], m1.inputs[0])
m2 = sn.new("ShaderNodeMath"); m2.operation = "FLOOR"; sl.new(m1.outputs[0], m2.inputs[0])
m3 = sn.new("ShaderNodeMath"); m3.operation = "MODULO"; m3.inputs[1].default_value = 2.0; sl.new(m2.outputs[0], m3.inputs[0])
mc = sn.new("ShaderNodeMixRGB"); mc.inputs[1].default_value = (0.72, 0.08, 0.06, 1); mc.inputs[2].default_value = (0.82, 0.79, 0.72, 1)
sl.new(m3.outputs[0], mc.inputs[0]); sl.new(mc.outputs[0], sb.inputs["Base Color"])
tower = cone("Menara", (0, 0, Z0 + 8.5), 2.7, 1.75, 17, stripe, 64)
dark = mat("LogamGelap", (0.03, 0.03, 0.035, 1), 0.5, 0.6)
cyl("Balkon", (0, 0, Z0 + 17.2), 2.7, 0.5, dark, 64)
bpy.ops.mesh.primitive_torus_add(major_radius=2.62, minor_radius=0.07, location=(0, 0, Z0 + 18.6), major_segments=64, minor_segments=8); obj_add(bpy.context.object, "Pagar", dark)
for i in range(20):
    a = i / 20 * 2 * PI
    cyl(f"TiangPagar{i}", (math.cos(a) * 2.62, math.sin(a) * 2.62, Z0 + 18.1), 0.05, 1.0, dark, 8)
glass = bpy.data.materials.new("Kaca"); glass.use_nodes = True; glass.blend_method = "BLEND"
gb = glass.node_tree.nodes["Principled BSDF"]; gb.inputs["Base Color"].default_value = (0.7, 0.85, 1.0, 1); gb.inputs["Alpha"].default_value = 0.14; gb.inputs["Roughness"].default_value = 0.05
cyl("Lentera", (0, 0, Z0 + 19.8), 1.25, 2.4, glass, 32)
for i in range(8):
    a = i / 8 * 2 * PI
    cyl(f"BesiLentera{i}", (math.cos(a) * 1.25, math.sin(a) * 1.25, Z0 + 19.8), 0.05, 2.4, dark, 8)
lamp_m = mat("Lampu", (1, 0.8, 0.45, 1), 0.3, 0, (1.0, 0.72, 0.32, 1), 22.0)
sphere("InginLampu", (0, 0, Z0 + 19.8), 0.62, lamp_m)
roof = mat("Atap", (0.55, 0.05, 0.04, 1), 0.45)
cone("AtapLentera", (0, 0, Z0 + 21.7), 1.7, 0.0, 1.6, roof)
sphere("BolaEmas", (0, 0, Z0 + 22.7), 0.22, mat("Emas", (0.8, 0.6, 0.15, 1), 0.3, 1.0), 16)
win_m = mat("Jendela", (0.05, 0.04, 0.03, 1), 0.4, 0, (1.0, 0.65, 0.28, 1), 18.0)
box("Pintu", (0, -2.5, Z0 + 2.1), (1.0, 0.3, 1.9), mat("Kayu", (0.17, 0.1, 0.05, 1), 0.8))
for i, z in enumerate((7.2, 11.2, 14.4)):
    box(f"JendelaM{i}", (0, -2.05 + 0.1 * i, Z0 + z), (0.5, 0.2, 0.8), win_m)
house = mat("Rumah", (0.7, 0.66, 0.56, 1), 0.9)
box("RumahBadan", (-6.8, -4.2, 1.2 + 1.5), (5.2, 4.0, 3.0), house)
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=3.9, radius2=0.1, depth=1.8, location=(-6.8, -4.2, 1.2 + 3.9), rotation=(0, 0, PI / 4)); obj_add(bpy.context.object, "RumahAtap", mat("AtapRumah", (0.3, 0.14, 0.1, 1), 0.8), smooth=False)
for i, x in enumerate((-1.2, 1.2)):
    box(f"JendelaR{i}", (-6.8 + x, -6.25, 1.2 + 1.6), (0.9, 0.12, 0.9), win_m)
box("PintuR", (-6.8, -6.25, 1.2 + 0.9), (0.8, 0.1, 1.6), mat("KayuR", (0.17, 0.1, 0.05, 1), 0.8))

# -------------------------------------------------------------- lampu putar + berkas
bpy.ops.object.empty_add(location=(0, 0, Z0 + 19.8)); pivot = bpy.context.object; pivot.name = "PutarLampu"
pivot.rotation_euler = (0, 0, 0.4); pivot.keyframe_insert("rotation_euler", frame=1)
pivot.rotation_euler = (0, 0, 0.4 + 0.055 * FRAMES); pivot.keyframe_insert("rotation_euler", frame=FRAMES)
for fc in pivot.animation_data.action.fcurves:
    for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
spots = []
for k, rz in enumerate((0, PI)):
    ld = bpy.data.lights.new(f"Berkas{k}", "SPOT"); ld.energy = 1100000; ld.spot_size = math.radians(11); ld.spot_blend = 1.0
    ld.color = (1.0, 0.84, 0.55); ld.shadow_soft_size = 0.4; ld.volume_factor = 1.0; ld.use_shadow = False
    lo = bpy.data.objects.new(f"Berkas{k}", ld); bpy.context.collection.objects.link(lo)
    lo.parent = pivot; lo.rotation_euler = (math.radians(87), 0, rz); spots.append(lo)
pl = bpy.data.lights.new("Pijar", "POINT"); pl.energy = 300; pl.color = (1.0, 0.75, 0.4); pl.shadow_soft_size = 0.3; pl.volume_factor = 0.0
po = bpy.data.objects.new("Pijar", pl); bpy.context.collection.objects.link(po); po.location = (0, 0, Z0 + 19.8)

# matahari (senja) + bulan
sun = bpy.data.lights.new("Matahari", "SUN"); sun.energy = 3.0; sun.color = (1.0, 0.55, 0.28); sun.angle = math.radians(2)
so = bpy.data.objects.new("Matahari", sun); bpy.context.collection.objects.link(so)
moon = bpy.data.lights.new("Bulan", "SUN"); moon.energy = 0.0; moon.color = (0.6, 0.72, 1.0); moon.angle = math.radians(1)
mo = bpy.data.objects.new("Bulan", moon); bpy.context.collection.objects.link(mo)

MOON_POS = Vector((520, 950, 560))
_d = (-MOON_POS).normalized()
MOON_ROT = _d.to_track_quat("-Z", "Y").to_euler()
moon_mat = mat("BulanM", (1, 0.98, 0.9, 1), 0.5, 0, (1.0, 0.97, 0.88, 1), 0.0)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=46, location=tuple(MOON_POS))
moon_o = bpy.context.object; moon_o.name = "BulanBola"; moon_o.data.materials.append(moon_mat)
fill = bpy.data.lights.new("Pengisi", "SUN"); fill.energy = 0.0; fill.color = (0.55, 0.68, 1.0); fill.angle = math.radians(20)
fo = bpy.data.objects.new("Pengisi", fill); bpy.context.collection.objects.link(fo); fo.rotation_euler = (math.radians(62), 0, math.radians(8))
# -------------------------------------------------------------- kamera (spline lewat keyframe)
cams = bpy.data.cameras.new("Kamera"); cams.sensor_fit = "VERTICAL"; cams.sensor_height = 36; cams.clip_end = 3000
co = bpy.data.objects.new("Kamera", cams); bpy.context.collection.objects.link(co); sc.camera = co
bpy.ops.object.empty_add(location=(0, 0, 9)); look = bpy.context.object; look.name = "Bidik"
tt = co.constraints.new("TRACK_TO"); tt.target = look; tt.track_axis = "TRACK_NEGATIVE_Z"; tt.up_axis = "UP_Y"
P3 = [(-46, 3.4, 58), (-30, 6, 44), (-12, 11, 30), (12, 15, 22), (20, 14, 12), (9, 11, 11)]
L3 = [9, 11, 13, 16, 19, 24]
FOV = (54, 64)
KF = [1, 72, 144, 216, 288, FRAMES]
for f, p, lz in zip(KF, P3, L3):
    co.location = (p[0], -p[2], p[1]); co.keyframe_insert("location", frame=f)
    look.location = (0, 0, lz); look.keyframe_insert("location", frame=f)
    u = (f - 1) / (FRAMES - 1); fv = FOV[0] + (FOV[1] - FOV[0]) * u
    cams.lens = 18 / math.tan(math.radians(fv) / 2); cams.keyframe_insert("lens", frame=f)
for ob in (co, look):
    for fc in ob.animation_data.action.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = "BEZIER"
for fc in cams.animation_data.action.fcurves:
    for kp in fc.keyframe_points: kp.interpolation = "BEZIER"

# -------------------------------------------------------------- senja → malam (animasi nilai dunia & cahaya)
def keyframes_world():
    # fase 0..1 mengikuti Remotion (ease sin); malam mulai ±5%, penuh ±60%
    for f in range(1, FRAMES + 1, 12):
        ph = (f - 1) / (FRAMES - 1)
        ph = 0.5 - 0.5 * math.cos(PI * ph)
        night = min(1.0, max(0.0, (ph - 0.05) / 0.55))
        elev = math.radians(2.0 - 14.0 * (night ** 1.6))  # matahari terbenam lalu di bawah horizon
        sky.sun_elevation = elev; sky.keyframe_insert("sun_elevation", frame=f)
        starK.outputs[0].default_value = max(0.0, (night - 0.35) / 0.55); starK.outputs[0].keyframe_insert("default_value", frame=f)
        sun.energy = 2.4 * (1 - night); sun.keyframe_insert("energy", frame=f)
        so.rotation_euler = (PI / 2 - max(elev, math.radians(1.0)), 0, math.radians(150) + PI); so.keyframe_insert("rotation_euler", frame=f)
        moon.energy = 2.2 * min(1.0, night * 1.4); moon.keyframe_insert("energy", frame=f)
        mo.rotation_euler = MOON_ROT; mo.keyframe_insert("rotation_euler", frame=f)
        fill.energy = 0.9 * min(1.0, night * 1.4); fill.keyframe_insert("energy", frame=f)
        moon_mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 7.0 * min(1.0, max(0.0, (night - 0.25) / 0.5)); moon_mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
        lamp_on = min(1.0, max(0.0, (f - 30) / 40))
        for s in spots:
            s.data.energy = 1100000 * lamp_on * (0.45 + 0.55 * night); s.data.keyframe_insert("energy", frame=f)
        lamp_m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 22.0 * (0.15 + 0.85 * lamp_on)
        lamp_m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
keyframes_world()

# -------------------------------------------------------------- render
bpy.context.scene.render.image_settings.file_format = "PNG"
if MODE == "still":
    for fs in ARGS[2].split(","):
        sc.frame_set(int(fs)); sc.render.filepath = f"{OUT}_f{int(fs):04d}.png"
        bpy.ops.render.render(write_still=True); print("RENDER", fs, flush=True)
else:
    a, b = int(ARGS[2]), int(ARGS[3])
    sc.frame_start, sc.frame_end = a, b
    sc.render.filepath = f"{OUT}_"
    bpy.ops.render.render(animation=True); print("ANIM_SELESAI", flush=True)

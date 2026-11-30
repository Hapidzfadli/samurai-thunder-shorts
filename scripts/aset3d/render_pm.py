import bpy, sys, math, glob, os
from mathutils import Vector
args = sys.argv[sys.argv.index("--") + 1:]
OUT, REPO = args[0], args[1]
names = args[2].split(",")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
cols = 9
for i, nm in enumerate(names):
    f = glob.glob(f"{REPO}/100Avatars_{nm.split('_')[0]}/100Avatars_{nm}.fbx")
    if not f:
        print("TIDAK ADA", nm); continue
    before = set(bpy.data.objects)
    try:
        bpy.ops.import_scene.fbx(filepath=f[0])
    except Exception as e:
        print("GAGAL", nm, e); continue
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    if not meshes: continue
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    zmin = min(p.z for p in pts); zmax = max(p.z for p in pts)
    cxm = sum(p.x for p in pts) / len(pts); cym = sum(p.y for p in pts) / len(pts)
    s = 1.8 / max(0.01, zmax - zmin)
    roots = [o for o in new if o.parent is None]
    col, row = i % cols, i // cols
    for r in roots:
        r.scale = (r.scale[0] * s, r.scale[1] * s, r.scale[2] * s)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    zmin = min(p.z for p in pts); cxm = sum(p.x for p in pts) / len(pts); cym = sum(p.y for p in pts) / len(pts)
    for r in roots:
        r.location = (r.location.x - cxm + col * 1.6, r.location.y - cym, r.location.z - zmin - row * 2.6)
    bpy.ops.object.text_add(location=(col * 1.6 - 0.7, -0.6, -row * 2.6 - 0.35))
    t = bpy.context.object; t.data.body = nm.split("_", 1)[1]; t.data.size = 0.22
    t.rotation_euler = (math.radians(90), 0, 0)
    for o in meshes:
        for sl in o.material_slots:
            if sl.material and sl.material.use_nodes:
                for n in sl.material.node_tree.nodes:
                    if n.type == "BSDF_PRINCIPLED":
                        n.inputs["Roughness"].default_value = 0.7
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.92, 0.95, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.2
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-25))); bpy.context.object.data.energy = 3
rows = (len(names) + cols - 1) // cols
bpy.ops.object.camera_add(location=((cols - 1) * 0.8, -12, -(rows - 1) * 1.3 + 0.9), rotation=(math.radians(90), 0, 0))
cam = bpy.context.object; cam.data.type = "ORTHO"; cam.data.ortho_scale = cols * 1.6 + 0.4; sc.camera = cam
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 12; sc.cycles.use_denoising = False
sc.render.resolution_x = 2700; sc.render.resolution_y = int(2700 * (rows * 2.6) / (cols * 1.6 + 0.4)); sc.render.filepath = OUT
bpy.ops.render.render(write_still=True); print("SELESAI")

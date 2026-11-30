"""Pratinjau paket KayKit (CC0): deretan tokoh dengan pose animasi berbeda + 1 tokoh yang diedit jadi petugas bea cukai.
blender -b -noaudio --python preview_kaykit.py -- <out.png> <kaykit_dir> <skeletons_dir>"""
import bpy, sys, os, math
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
OUT, KK, SK = args[0], args[1], args[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

CAST = [
    (f"{KK}/Knight.glb", "Idle", 10, None, "Knight · Idle"),
    (f"{KK}/Barbarian.glb", "Cheer", 18, None, "Barbarian · Cheer"),
    (f"{KK}/Mage.glb", "Running_A", 6, None, "Mage · Running"),
    (f"{KK}/Rogue.glb", "Sit_Chair_Pose", 1, None, "Rogue · Sit"),
    (f"{KK}/Rogue_Hooded.glb", "Interact", 14, None, "Rogue Hooded · Interact"),
    (f"{SK}/Skeleton_Warrior.glb", "Walking_A", 12, None, "Skeleton · Walk"),
    (f"{SK}/Skeleton_Minion.glb", "Hit_A", 8, None, "Skeleton · Hit"),
    (f"{KK}/Knight.glb", "Walking_A", 8, (0.12, 0.17, 0.32), "EDIT: Knight → petugas (biru tua)"),
]

x = 0.0
for i, (path, anim, fr, tint, label) in enumerate(CAST):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    roots = [o for o in new if o.parent is None]
    arm = next((o for o in new if o.type == "ARMATURE"), None)
    for r in roots:
        r.location = (x, 0, 0)
        r.rotation_euler = (0, 0, math.radians(-15 if i % 2 else 15))
    # pasang animasi
    act = next((a for a in bpy.data.actions if a.name.split(".")[0] in (anim + "_Rig", anim)), None)
    if arm and arm.animation_data:
        for t in arm.animation_data.nla_tracks:
            t.mute = True
    if arm and act:
        arm.animation_data_create()
        arm.animation_data.action = act
        if hasattr(act, "slots") and len(act.slots) and hasattr(arm.animation_data, "action_slot"):
            arm.animation_data.action_slot = act.slots[0]
        # tahan pose pada frame tertentu: gunakan NLA-free evaluasi via frame_set nanti
        arm["_frame"] = fr
    if tint:
        for o in new:
            if o.type == "MESH":
                for slot in o.material_slots:
                    if not slot.material:
                        continue
                    m = slot.material.copy()
                    slot.material = m
                    nt = m.node_tree
                    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
                    tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE"), None)
                    if bsdf and tex:
                        mix = nt.nodes.new("ShaderNodeMix")
                        mix.data_type = "RGBA"
                        mix.blend_type = "MULTIPLY"
                        mix.inputs[0].default_value = 0.85
                        mix.inputs[7].default_value = (*tint, 1)
                        nt.links.new(tex.outputs["Color"], mix.inputs[6])
                        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    x += 2.3

# tiap armature: pasang action, lompat ke frame-nya, simpan pose, lepas action (pose tetap)
for o in bpy.data.objects:
    if o.type == "ARMATURE" and o.animation_data and o.animation_data.action:
        act = o.animation_data.action
        fr = int(o.get("_frame", 1))
        if hasattr(act, "slots") and len(act.slots) and hasattr(o.animation_data, "action_slot"):
            o.animation_data.action_slot = act.slots[0]
        sc.frame_set(int(act.frame_range[0]) + fr)
        bpy.context.view_layer.update()
        saved = {pb.name: pb.matrix_basis.copy() for pb in o.pose.bones}
        o.animation_data.action = None
        for pb in o.pose.bones:
            pb.matrix_basis = saved[pb.name]

# lantai, latar, cahaya, kamera
bpy.ops.mesh.primitive_plane_add(size=60, location=(x / 2 - 1.15, 0, 0))
fl = bpy.context.object
mf = bpy.data.materials.new("Lantai")
mf.use_nodes = True
mf.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.75, 0.74, 0.72, 1)
fl.data.materials.append(mf)
bpy.ops.mesh.primitive_plane_add(size=60, location=(x / 2 - 1.15, 6, 10), rotation=(math.radians(90), 0, 0))
bg = bpy.context.object
mb = bpy.data.materials.new("Latar")
mb.use_nodes = True
mb.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.45, 0.6, 0.8, 1)
bg.data.materials.append(mb)
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), math.radians(10), math.radians(-30)))
bpy.context.object.data.energy = 3.5
bpy.ops.object.light_add(type="AREA", location=(x / 2, -6, 5))
bpy.context.object.data.energy = 1500
bpy.context.object.data.size = 10
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
cx = x / 2 - 1.15
bpy.ops.object.camera_add(location=(cx, -19, 3.4))
cam = bpy.context.object
cam.data.lens = 32
d = Vector((cx, 0, 1.1)) - cam.location
cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
sc.camera = cam

sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 24
sc.cycles.use_denoising = False
sc.render.resolution_x = 2400
sc.render.resolution_y = 900
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("SELESAI", OUT)

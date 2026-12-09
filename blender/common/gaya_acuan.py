"""Gaya aset acuan "Tank Doormat": stylized low-mid poly, tepi ber-bevel, tekstur bergaya lukis.

Pemakaian (bpy 5.x, tanpa GUI):
  python3 blender/common/gaya_acuan.py contoh  <out_dir>            # bangun 6 properti contoh, bake, ekspor .glb + render pratinjau
  python3 blender/common/gaya_acuan.py restyle <in.glb> <out.glb>   # ubah aset Blendkit/foto-scan ke gaya acuan

Resep (rules/gaya-sinematik.md §8):
  bentuk  : primitif proporsional nyata, bevel 2-3 segmen di semua tepi tajam, Weighted Normal, detail besar dimodelkan
  material: warna dasar rata + variasi noise besar, kotoran gelap di bagian bawah, aus terang di tepi (pointiness),
            gelap di celah (AO), roughness kering 0,85 / basah 0,2, metallic <= 0,3
  bake    : semua node prosedural di-bake Cycles ke albedo 1024 px -> .glb biasa untuk Three.js
"""
import math
import os
import sys

import bpy
import bmesh
import mathutils


# ---------------------------------------------------------------- dasar
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def hexrgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*c, a)


def apply_all(o):
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)


def bevel(o, width=0.02, seg=3, angle=35):
    """Tepi membulat: sorot cahaya di sudut seperti aset acuan."""
    m = o.modifiers.new("bevel", "BEVEL")
    m.width = width
    m.segments = seg
    m.limit_method = "ANGLE"
    m.angle_limit = math.radians(angle)
    m.harden_normals = False
    w = o.modifiers.new("wn", "WEIGHTED_NORMAL")
    w.keep_sharp = True
    for p in o.data.polygons:
        p.use_smooth = True


def join(objs, name):
    for o in objs:
        apply_all(o)
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs):
        bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


def box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bev=0.015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bev:
        bevel(o, bev)
    return o


def cyl(name, r, h, loc=(0, 0, 0), rot=(0, 0, 0), seg=32, bev=0.012):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    if bev:
        bevel(o, bev)
    return o


def blob(name, r, loc, scale=(1, 1, 1), sub=3, amt=0.12, seed=0, flat=0.0):
    """Batu/karung bulat halus: icosphere + displacement noise besar + smooth."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    tex = bpy.data.textures.new(name + "_n", "CLOUDS")
    tex.noise_scale = r * 1.2
    tex.noise_depth = 1
    d = o.modifiers.new("disp", "DISPLACE")
    d.texture = tex
    d.strength = r * amt
    d.texture_coords = "OBJECT"
    if flat:
        bm = bmesh.new()
        apply_all(o)
        bm.from_mesh(o.data)
        zmin = min(v.co.z for v in bm.verts)
        for v in bm.verts:
            if v.co.z < zmin + flat * r:
                v.co.z = zmin + flat * r * 0.6 + (v.co.z - zmin) * 0.4
        bm.to_mesh(o.data)
        bm.free()
    s = o.modifiers.new("sm", "SMOOTH")
    s.factor = 0.5
    s.iterations = 2
    for p in o.data.polygons:
        p.use_smooth = True
    return o


# ---------------------------------------------------------------- material lukis
def mat_lukis(name, base, wear="#ffffff", dirt="#3b2a1a", rough=0.85, metal=0.0,
              noise=0.12, wear_amt=0.35, dirt_h=0.35, scale=2.5, edge=0.03):
    """Albedo bergaya lukis: warna rata + noise besar + aus tepi + kotoran bawah + gelap celah."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    bsdf = n["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal

    tc = n.new("ShaderNodeTexCoord")
    nz = n.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 1.0
    l.new(tc.outputs["Object"], nz.inputs["Vector"])
    # variasi nilai warna besar & lembut
    var = n.new("ShaderNodeMapRange")
    var.inputs["To Min"].default_value = 1 - noise
    var.inputs["To Max"].default_value = 1 + noise
    l.new(nz.outputs["Fac"], var.inputs["Value"])
    c0 = n.new("ShaderNodeMix")
    c0.data_type = "RGBA"
    c0.blend_type = "MULTIPLY"
    c0.inputs["Factor"].default_value = 1.0
    c0.inputs["A"].default_value = hexrgb(base)
    l.new(var.outputs["Result"], c0.inputs["B"])
    # aus di tepi (pointiness)
    # tepi = beda normal Bevel-shader vs normal asli (tidak butuh mesh rapat seperti pointiness), diberi noise
    geo = n.new("ShaderNodeNewGeometry")
    bvn = n.new("ShaderNodeBevel")
    bvn.samples = 8
    bvn.inputs["Radius"].default_value = edge
    dot = n.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    l.new(bvn.outputs["Normal"], dot.inputs[0])
    l.new(geo.outputs["Normal"], dot.inputs[1])
    en = n.new("ShaderNodeMath")
    en.operation = "SUBTRACT"
    l.new(dot.outputs["Value"], en.inputs[0])
    nz2 = n.new("ShaderNodeTexNoise")
    nz2.inputs["Scale"].default_value = scale * 6
    l.new(tc.outputs["Object"], nz2.inputs["Vector"])
    nm2 = n.new("ShaderNodeMath")
    nm2.operation = "MULTIPLY"
    nm2.inputs[1].default_value = 0.012
    l.new(nz2.outputs["Fac"], nm2.inputs[0])
    l.new(nm2.outputs["Value"], en.inputs[1])
    cr = n.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.975
    cr.color_ramp.elements[0].color = (1, 1, 1, 1)
    cr.color_ramp.elements[1].position = 0.992
    cr.color_ramp.elements[1].color = (0, 0, 0, 1)
    l.new(en.outputs["Value"], cr.inputs["Fac"])
    wf = n.new("ShaderNodeMath")
    wf.operation = "MULTIPLY"
    wf.inputs[1].default_value = wear_amt
    l.new(cr.outputs["Color"], wf.inputs[0])
    c1 = n.new("ShaderNodeMix")
    c1.data_type = "RGBA"
    c1.blend_type = "MIX"
    l.new(wf.outputs["Value"], c1.inputs["Factor"])
    l.new(c0.outputs["Result"], c1.inputs["A"])
    c1.inputs["B"].default_value = hexrgb(wear)
    # kotoran di bawah (koordinat Generated Z) diberi noise agar tepinya tidak lurus
    sep = n.new("ShaderNodeSeparateXYZ")
    l.new(tc.outputs["Generated"], sep.inputs["Vector"])
    dz = n.new("ShaderNodeMath")
    dz.operation = "ADD"
    l.new(sep.outputs["Z"], dz.inputs[0])
    nm = n.new("ShaderNodeMath")
    nm.operation = "MULTIPLY"
    nm.inputs[1].default_value = 0.15
    l.new(nz.outputs["Fac"], nm.inputs[0])
    l.new(nm.outputs["Value"], dz.inputs[1])
    dr = n.new("ShaderNodeMapRange")
    dr.inputs["From Min"].default_value = dirt_h + 0.05
    dr.inputs["From Max"].default_value = 0.05
    dr.inputs["To Max"].default_value = 0.7
    l.new(dz.outputs["Value"], dr.inputs["Value"])
    c2 = n.new("ShaderNodeMix")
    c2.data_type = "RGBA"
    c2.blend_type = "MIX"
    l.new(dr.outputs["Result"], c2.inputs["Factor"])
    l.new(c1.outputs["Result"], c2.inputs["A"])
    c2.inputs["B"].default_value = hexrgb(dirt)
    # gelap di celah (AO lokal)
    ao = n.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = 0.15
    ar = n.new("ShaderNodeMapRange")
    ar.inputs["To Min"].default_value = 0.55
    l.new(ao.outputs["AO"], ar.inputs["Value"])
    c3 = n.new("ShaderNodeMix")
    c3.data_type = "RGBA"
    c3.blend_type = "MULTIPLY"
    c3.inputs["Factor"].default_value = 1.0
    l.new(c2.outputs["Result"], c3.inputs["A"])
    l.new(ar.outputs["Result"], c3.inputs["B"])
    l.new(c3.outputs["Result"], bsdf.inputs["Base Color"])
    return m


def setmat(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


# ---------------------------------------------------------------- properti contoh
def peti_kayu(x):
    m = mat_lukis("kayu_peti", "#b38652", wear="#e2c08f", dirt="#4a3320", noise=0.16, scale=4)
    parts = []
    for i in range(4):  # papan sisi panjang, celah kecil antar papan
        z = 0.08 + i * 0.145
        parts += [box("p", (1.0, 0.03, 0.13), (x, -0.3, z)), box("p", (1.0, 0.03, 0.13), (x, 0.3, z)),
                  box("p", (0.03, 0.57, 0.13), (x - 0.485, 0, z)), box("p", (0.03, 0.57, 0.13), (x + 0.485, 0, z))]
    parts.append(box("tutup", (1.02, 0.64, 0.04), (x, 0, 0.63)))
    for dx in (-0.42, 0, 0.42):  # bilah penguat
        parts += [box("b", (0.07, 0.66, 0.05), (x + dx, 0, 0.665)), box("b", (0.07, 0.04, 0.6), (x + dx, -0.325, 0.32)),
                  box("b", (0.07, 0.04, 0.6), (x + dx, 0.325, 0.32))]
    return setmat(join(parts, "peti_kayu"), m)


def drum(x):
    m = mat_lukis("drum_hijau", "#5d6a3c", wear="#b7b49a", dirt="#3a2c1c", rough=0.6, metal=0.25, wear_amt=0.5)
    parts = [cyl("d", 0.29, 0.88, (x, 0, 0.44), seg=40)]
    for z in (0.3, 0.58):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.293, minor_radius=0.014, location=(x, 0, z),
                                         major_segments=48, minor_segments=8)
        parts.append(bpy.context.object)
    for z in (0.01, 0.87):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.285, minor_radius=0.018, location=(x, 0, z),
                                         major_segments=48, minor_segments=8)
        parts.append(bpy.context.object)
    parts.append(cyl("tutup", 0.03, 0.02, (x + 0.15, 0.05, 0.885), seg=16, bev=0.004))
    for p in parts:
        for f in p.data.polygons:
            f.use_smooth = True
    return setmat(join(parts, "drum"), m)


def karung(name, loc, rot=0.0):
    """Karung pasir: kotak membulat berat (bevel lebar) + kembung lembut, bukan telur."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot))
    o = bpy.context.object
    o.name = name
    o.scale = (0.58, 0.34, 0.16)
    bpy.ops.object.transform_apply(scale=True)
    bv = o.modifiers.new("bv", "BEVEL")
    bv.width = 0.065
    bv.segments = 5
    sd = o.modifiers.new("sd", "SUBSURF")
    sd.levels = 2
    tex = bpy.data.textures.new(name + "_n", "CLOUDS")
    tex.noise_scale = 0.18
    d = o.modifiers.new("disp", "DISPLACE")
    d.texture = tex
    d.strength = 0.025
    d.texture_coords = "OBJECT"
    apply_all(o)
    for v in o.data.vertices:  # kembung di tengah, kempis di ujung ikatan
        ux = abs(v.co.x - loc[0]) / 0.29
        v.co.z = loc[2] + (v.co.z - loc[2]) * (1.12 - 0.35 * ux ** 3)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def karung_pasir(x):
    m = mat_lukis("karung", "#c9ae74", wear="#e8d6a6", dirt="#6d5434", noise=0.16, wear_amt=0.25, scale=7)
    parts = []
    k = 0
    for row, n_ in ((0, 3), (1, 2), (2, 1)):
        for i in range(n_):
            px = x + (i - (n_ - 1) / 2) * 0.6
            parts.append(karung(f"k{k}", (px, (k % 2) * 0.03, 0.075 + row * 0.15), rot=0.05 * ((k * 7) % 3 - 1)))
            k += 1
    return setmat(join(parts, "karung_pasir"), m)


def batu(x):
    m = mat_lukis("batu", "#8a7457", wear="#bfa784", dirt="#4d463c", noise=0.14, wear_amt=0.45, scale=3)
    parts = [blob("b0", 0.32, (x, 0, 0.17), scale=(1.2, 1.0, 0.75), sub=2, amt=0.45, flat=0.4),
             blob("b1", 0.18, (x + 0.4, 0.12, 0.09), scale=(1.1, 0.9, 0.75), sub=2, amt=0.45, flat=0.4),
             blob("b2", 0.12, (x - 0.36, -0.15, 0.06), sub=2, amt=0.45, flat=0.4)]
    return setmat(join(parts, "batu"), m)


def kotak_amunisi(x):
    m = mat_lukis("amunisi", "#4f5a33", wear="#a9a888", dirt="#2f2616", rough=0.55, metal=0.2, wear_amt=0.55)
    parts = [box("k", (0.46, 0.2, 0.3), (x, 0, 0.15), bev=0.012), box("t", (0.47, 0.21, 0.05), (x, 0, 0.3), bev=0.01),
             box("g", (0.16, 0.03, 0.03), (x, 0, 0.345), bev=0.008)]
    parts += [box("klip", (0.03, 0.02, 0.07), (x + dx, -0.105, 0.27), bev=0.004) for dx in (-0.16, 0.16)]
    return setmat(join(parts, "kotak_amunisi"), m)


def tiang_pagar(x):
    m = mat_lukis("kayu_tiang", "#8a6a45", wear="#c8a77a", dirt="#3e2d1c", noise=0.2, scale=5)
    parts = [cyl("t0", 0.06, 1.3, (x - 0.5, 0, 0.65), seg=12, bev=0.01), cyl("t1", 0.06, 1.25, (x + 0.5, 0, 0.62), seg=12, bev=0.01),
             box("r0", (1.25, 0.06, 0.09), (x, -0.05, 0.95), rot=(0, 0.06, 0), bev=0.01),
             box("r1", (1.25, 0.06, 0.09), (x, -0.05, 0.45), rot=(0, -0.04, 0), bev=0.01)]
    return setmat(join(parts, "tiang_pagar"), m)


CONTOH = [peti_kayu, drum, karung_pasir, batu, kotak_amunisi, tiang_pagar]


# ---------------------------------------------------------------- bake & ekspor
def bake_albedo(o, res=1024):
    """Bake warna dasar prosedural (termasuk AO & pointiness) ke satu tekstur -> material glTF biasa."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    if os.environ.get("BAKE_GPU"):  # Colab T4: bake jauh lebih cepat dengan CUDA/OptiX
        pr = bpy.context.preferences.addons["cycles"].preferences
        pr.compute_device_type = os.environ.get("BAKE_GPU", "CUDA")
        pr.get_devices()
        for d in pr.devices:
            d.use = d.type != "CPU"
        sc.cycles.device = "GPU"
    sc.cycles.samples = 16
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.01)
        bpy.ops.object.mode_set(mode="OBJECT")
    m = o.data.materials[0]
    nt = m.node_tree
    img = bpy.data.images.new(o.name + "_albedo", res, res)
    tn = nt.nodes.new("ShaderNodeTexImage")
    tn.image = img
    nt.nodes.active = tn
    # bake warna: sambungkan Base Color ke Emission sementara agar AO/pointiness ikut terekam apa adanya
    bsdf = nt.nodes["Principled BSDF"]
    src = bsdf.inputs["Base Color"].links[0].from_socket
    out = nt.nodes["Material Output"]
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(src, em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    bpy.ops.object.bake(type="EMIT", margin=8)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    nt.links.new(tn.outputs["Color"], bsdf.inputs["Base Color"])
    img.pack()
    return img


def ekspor(o, path):
    """Standar aset: titik asal di tengah-bawah, posisi (0,0,0), satuan meter, Y ke atas."""
    bpy.context.view_layer.update()
    ws = [o.matrix_world @ v.co for v in o.data.vertices]
    base = mathutils.Vector(((min(w.x for w in ws) + max(w.x for w in ws)) / 2,
                             (min(w.y for w in ws) + max(w.y for w in ws)) / 2, min(w.z for w in ws)))
    o.data.transform(mathutils.Matrix.Translation(o.matrix_world.inverted() @ base).inverted())
    o.location = (0, 0, 0)
    o.rotation_euler = (0, 0, 0)
    loc0 = base
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB",
                              export_yup=True, export_apply=True, export_image_format="JPEG",
                              export_jpeg_quality=90)
    o.location = loc0


# ---------------------------------------------------------------- pratinjau (cahaya acuan)
def cahaya_acuan(target=(0, 0, 0.3)):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.environ.get("SAMPEL", 64))
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("langit")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    sky = w.node_tree.nodes.new("ShaderNodeTexGradient")
    ramp = w.node_tree.nodes.new("ShaderNodeValToRGB")
    tc = w.node_tree.nodes.new("ShaderNodeTexCoord")
    sep = w.node_tree.nodes.new("ShaderNodeSeparateXYZ")
    w.node_tree.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    w.node_tree.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    ramp.color_ramp.elements[0].color = hexrgb("#e9c9a0")
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = hexrgb("#7fb0de")
    w.node_tree.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.9
    # matahari rendah keemasan (elevasi 22°)
    sun = bpy.data.lights.new("matahari", "SUN")
    sun.energy = 4.2
    sun.color = hexrgb("#ffcf94")[:3]
    sun.angle = math.radians(2.5)
    so = bpy.data.objects.new("matahari", sun)
    sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(90 - 22), 0, math.radians(-125))
    # tanah tanah-kering bergaya lukis
    bpy.ops.mesh.primitive_plane_add(size=40)
    g = bpy.context.object
    setmat(g, mat_lukis("tanah", "#c79a5e", wear="#d9b07a", dirt="#c79a5e", noise=0.28, wear_amt=0, scale=0.9))


def kamera(loc, look, lens=55):
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    c = bpy.data.objects.new("cam", cd)
    bpy.context.scene.collection.objects.link(c)
    c.location = loc
    d = mathutils.Vector(look) - mathutils.Vector(loc)
    c.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = c


def render(path, w=1080, h=1350):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- restyle aset luar
def restyle(src, dst):
    """Aset Blendkit/foto-scan -> gaya acuan: albedo disederhanakan (blur + saturasi), roughness kering, normal map lemah."""
    import numpy as np
    reset()
    bpy.ops.import_scene.gltf(filepath=src)
    for o in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        for p in o.data.polygons:
            p.use_smooth = True
        if not any(m.type == "WEIGHTED_NORMAL" for m in o.modifiers):
            o.modifiers.new("wn", "WEIGHTED_NORMAL").keep_sharp = True
    done = set()
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not b:
            continue
        for k in ("Roughness", "Metallic"):
            for lk in list(b.inputs[k].links):
                m.node_tree.links.remove(lk)
        b.inputs["Roughness"].default_value = 0.85
        b.inputs["Metallic"].default_value = min(b.inputs["Metallic"].default_value, 0.3)
        for n in m.node_tree.nodes:
            if n.type == "NORMAL_MAP":
                n.inputs["Strength"].default_value = 0.3
        lk = b.inputs["Base Color"].links
        if lk and lk[0].from_node.type == "TEX_IMAGE":
            img = lk[0].from_node.image
            if img and img.name not in done:
                done.add(img.name)
                w, h = img.size
                a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
                k = max(2, w // 256)  # blur kotak ±0,4% lebar = hilangkan detail mikro foto
                for ax in (0, 1):
                    c = np.cumsum(np.pad(a, [(k, k) if i == ax else (0, 0) for i in range(3)], mode="edge"), axis=ax)
                    a = (np.take(c, range(2 * k, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax] - 2 * k), axis=ax)) / (2 * k)
                rgb = a[..., :3]
                lum = rgb.mean(-1, keepdims=True)
                a[..., :3] = np.clip(lum + (rgb - lum) * 1.18, 0, 1)
                img.pixels[:] = a.ravel()
                img.pack()
    bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_apply=True,
                              export_image_format="JPEG", export_jpeg_quality=90)


def main():
    mode = sys.argv[1]
    if mode == "contoh":
        out = sys.argv[2]
        os.makedirs(out, exist_ok=True)
        reset()
        objs = [fn(x) for fn, x in zip(CONTOH, (-2.6, -1.35, 0.0, 1.35, 2.45, 3.5))]
        if not os.environ.get("TANPA_BAKE"):
            for o in objs:
                bake_albedo(o)
            for o in objs:
                ekspor(o, os.path.join(out, o.name + ".glb"))
        cahaya_acuan()
        kamera((0.4, -7.2, 2.4), (0.45, 0, 0.3), lens=38)
        render(os.path.join(out, "pratinjau.png"), 1600, 900)
    elif mode == "restyle":
        restyle(sys.argv[2], sys.argv[3])
    elif mode == "banding":  # pratinjau: aset asli (kiri) vs hasil restyle (kanan) di bawah cahaya acuan
        reset()
        for path, dx in ((sys.argv[2], -1.0), (sys.argv[3], 1.0)):
            before = set(bpy.context.scene.objects)
            bpy.ops.import_scene.gltf(filepath=path)
            new = [o for o in bpy.context.scene.objects if o not in before and o.parent is None]
            for o in new:
                o.location.x += dx
        cahaya_acuan()
        kamera((0, -5.0, 1.8), (0, 0, 0.4), lens=40)
        render(sys.argv[4], 1600, 900)


if __name__ == "__main__":
    main()

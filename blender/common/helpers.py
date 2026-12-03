"""Utilitas bersama untuk membangun dunia 3D arsitektur di Blender 4.x → GLB (Remotion).

Konvensi koordinat:
  Three.js (x, y_up, z_front)  ↔  Blender (x, -z, y_up)
"""
import os
import bpy
import bmesh
from mathutils import Euler


def p3(x: float, y: float, z: float):
    """Konversi posisi Three.js (x, y_up, z_front) ke Blender (x, -z, y_up)."""
    return (x, -z, y)


def s3(sx: float, sy: float, sz: float):
    """Konversi ukuran Three.js (sx, sy, sz) ke Blender (sx, sz, sy)."""
    return (sx, sz, sy)


def lin(hex_col: str):
    """Konversi warna hex sRGB ke tuple linear RGB untuk Principled BSDF."""
    h = hex_col.lstrip("#")
    return tuple((int(h[i:i + 2], 16) / 255.0) ** 2.2 for i in (0, 2, 4))


class MaterialLib:
    """Manajer material & tekstur Blender yang ter-cache dan langsung di-pack ke GLB."""

    def __init__(self, tex_dir: str):
        self.tex_dir = tex_dir
        self._mats = {}

    def load_tex(self, filename: str):
        im = bpy.data.images.load(os.path.join(self.tex_dir, filename), check_existing=True)
        im.pack()
        return im

    def solid(self, name: str, hex_col: str, rough=0.78, metal=0.0, emit=None, emit_s=0.0):
        if name in self._mats:
            return self._mats[name]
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
        self._mats[name] = m
        return m

    def textured(self, name: str, filename: str, uv_scale=(1.0, 1.0), rough=0.82, metal=0.0, emit_s=0.0):
        if name in self._mats:
            return self._mats[name]
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        bsdf = nt.nodes["Principled BSDF"]
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
        tx = nt.nodes.new("ShaderNodeTexImage")
        tx.image = self.load_tex(filename)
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
        self._mats[name] = m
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
        verts = [
            (-w / 2, -depth / 2 - 0.008, -h / 2),
            (w / 2, -depth / 2 - 0.008, -h / 2),
            (w / 2, -depth / 2 - 0.008, h / 2),
            (-w / 2, -depth / 2 - 0.008, h / 2),
        ]
    else:
        box3(name + "_frame", center, (depth, h + 0.08, w + 0.08), frame_mat, col, bevel=0.012)
        verts = [
            (depth / 2 + 0.008, w / 2, -h / 2),
            (depth / 2 + 0.008, -w / 2, -h / 2),
            (depth / 2 + 0.008, -w / 2, h / 2),
            (depth / 2 + 0.008, w / 2, h / 2),
        ]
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

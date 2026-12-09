"""Normalisasi aset GLB dari Blendkit/kit eksternal memakai Blender 4.0.2.

Menjalankan:
  blender --background --python blender/common/normalize_glb.py -- \\
    <input_glb> <output_glb> [--max-tex 512] [--max-tris 8000] \\
    [--target-height 0] [--target-max-dim 0]
"""

import argparse
import json
import os
import sys
import bpy
from mathutils import Vector


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser(description="Normalize and compress a GLB file with Blender.")
    p.add_argument("input_glb")
    p.add_argument("output_glb")
    p.add_argument("--max-tex", type=int, default=512)
    p.add_argument("--max-tris", type=int, default=8000)
    p.add_argument("--target-height", type=float, default=0.0)
    p.add_argument("--target-max-dim", type=float, default=0.0)
    return p.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mesh_tri_count(mesh_objs):
    total = 0
    for obj in mesh_objs:
        for poly in obj.data.polygons:
            total += max(0, len(poly.vertices) - 2)
    return total


def eval_world_bounds(mesh_objs):
    bpy.context.view_layer.update()
    pts = []
    for obj in mesh_objs:
        if obj.type != "MESH" or not obj.data or len(obj.data.vertices) == 0:
            continue
        mw = obj.matrix_world
        for corner in obj.bound_box:
            pts.append(mw @ Vector(corner))
    if not pts:
        return Vector((0, 0, 0)), Vector((0, 0, 0))
    min_v = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    max_v = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return min_v, max_v


def decimate_if_needed(mesh_objs, max_tris):
    total = mesh_tri_count(mesh_objs)
    if max_tris <= 0 or total <= max_tris or total == 0:
        return total
    ratio = max(0.03, min(1.0, float(max_tris) / float(total)))
    for obj in mesh_objs:
        if obj.type != "MESH" or not obj.data or len(obj.data.polygons) < 16:
            continue
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        if obj.data.shape_keys:
            bpy.context.view_layer.objects.active = obj
            obj.shape_key_clear()
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        mod = obj.modifiers.new(name="BKDecimate", type="DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception:
            if mod.name in obj.modifiers:
                obj.modifiers.remove(mod)
    bpy.context.view_layer.update()
    return mesh_tri_count(mesh_objs)


def downscale_images(max_tex):
    if max_tex <= 0:
        return
    for img in bpy.data.images:
        w, h = img.size
        if w <= 0 or h <= 0:
            continue
        longest = max(w, h)
        if longest > max_tex:
            s = float(max_tex) / float(longest)
            nw = max(4, int(round(w * s)))
            nh = max(4, int(round(h * s)))
            try:
                img.scale(nw, nh)
                img.pack()
            except Exception as err:
                print(f"Warn: failed scaling image {img.name}: {err}", file=sys.stderr)


def main():
    args = parse_args()
    clear_scene()
    os.makedirs(os.path.dirname(os.path.abspath(args.output_glb)), exist_ok=True)

    bpy.ops.import_scene.gltf(filepath=os.path.abspath(args.input_glb))

    # Hapus kamera dan lampu bawaan dari file sumber agar pencahayaan adegan tetap bersih
    for obj in list(bpy.data.objects):
        if obj.type in {"CAMERA", "LIGHT"}:
            bpy.data.objects.remove(obj, do_unlink=True)

    mesh_objs = [o for o in bpy.data.objects if o.type == "MESH" and o.data and len(o.data.vertices) > 0]
    tris_after = decimate_if_needed(mesh_objs, args.max_tris)

    top_level = [o for o in bpy.context.scene.objects if o.parent is None]
    root = bpy.data.objects.new("BK_Root", None)
    bpy.context.scene.collection.objects.link(root)
    for o in top_level:
        o.parent = root

    min_v, max_v = eval_world_bounds(mesh_objs)
    size_bl = max_v - min_v
    scale_factor = 1.0
    if args.target_height > 0.0 and size_bl.z > 1e-6:
        scale_factor = args.target_height / size_bl.z
    elif args.target_max_dim > 0.0 and max(size_bl.x, size_bl.y, size_bl.z) > 1e-6:
        scale_factor = args.target_max_dim / max(size_bl.x, size_bl.y, size_bl.z)

    cx = (min_v.x + max_v.x) * 0.5
    cy = (min_v.y + max_v.y) * 0.5
    root.scale = (scale_factor, scale_factor, scale_factor)
    root.location = (-cx * scale_factor, -cy * scale_factor, -min_v.z * scale_factor)

    f_min, f_max = eval_world_bounds(mesh_objs)
    f_size = f_max - f_min
    downscale_images(args.max_tex)

    out_abs = os.path.abspath(args.output_glb)
    bpy.ops.export_scene.gltf(
        filepath=out_abs,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_image_format="WEBP",
        export_image_quality=80,
        export_draco_mesh_compression_enable=False,
    )

    info = {
        "dimensions_three_m": [round(float(f_size.x), 4), round(float(f_size.z), 4), round(float(f_size.y), 4)],
        "triangles": int(tris_after),
        "sizeBytes": int(os.path.getsize(out_abs)),
    }
    print("NORM_JSON:" + json.dumps(info))


if __name__ == "__main__":
    main()

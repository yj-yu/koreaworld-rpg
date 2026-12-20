"""Blender 4.3, background only. Edit placed instances without baking mesh copies."""
import hashlib
import json
import math
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
mode, x, z = sys.argv[sys.argv.index("--") + 1:]
name = f"seoul_{int(x)}_{int(z)}"
stage = ROOT / "out/pc-staging/layouts" / name
layout = json.loads((stage / "layout.json").read_text(encoding="utf8"))
if not bpy.app.background or layout["schema"] != 1 or layout["tile"] != [int(x), int(z)]:
    raise ValueError("Use background mode with a matching editor layout")


def load_glb(path, collection):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path), merge_vertices=False)
    objects = set(bpy.data.objects) - before
    if not objects:
        raise ValueError(f"No geometry in {path.name}")
    for obj in objects:
        for parent in list(obj.users_collection):
            parent.objects.unlink(obj)
        collection.objects.link(obj)


def create_scene():
    output = stage / "scene.blend"
    if bpy.data.filepath or output.exists():
        raise ValueError("Start with factory settings and keep existing scene.blend edits safe")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene["bake_revision"] = layout["revision"]
    props = bpy.data.collections.new("Placements")
    scene.collection.children.link(props)
    # Keep a single model in a collection for all its placements.
    models = json.loads((stage / "models.json").read_text(encoding="utf8"))["models"]
    shared = {}
    for asset in sorted({row["asset"] for row in layout["instances"]}):
        path = (stage / models[asset]["file"]).resolve()
        if not path.is_relative_to(stage) or hashlib.sha256(path.read_bytes()).hexdigest() != models[asset]["source"]["sha256"]:
            raise ValueError(f"Restage changed model {asset}")
        shared[asset] = template = bpy.data.collections.new(path.stem)
        template["asset"] = asset
        load_glb(path, template)
    for row in layout["instances"]:
        n, e, u = row["location"]
        sn, se, su = row["scale"]
        obj = bpy.data.objects.new(f'{row["row"]:05d} {Path(row["asset"]).name}', None)
        obj.instance_type = "COLLECTION"
        obj.instance_collection = shared[row["asset"]]
        obj["bake_row"] = row["row"]
        obj.empty_display_size = 0.15
        obj.location = (e / 100, n / 100, u / 100)
        obj.rotation_euler.z = -math.radians(row["yaw"])
        obj.lock_rotation = (True, True, False)
        obj.scale = (se, sn, su)
        props.objects.link(obj)
    terrain = ROOT / "out/pc/tiles" / (name + ".glb")
    if terrain.exists():
        ref = bpy.data.collections.new("Reference")
        scene.collection.children.link(ref)
        load_glb(terrain, ref)
        ref.hide_select = True
    bpy.ops.object.select_all(action="DESELECT")
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.clip_end = 5000
                view.region_3d.view_location = (500, -500, 30)
                view.region_3d.view_distance = 930
                view.shading.color_type = "VERTEX"
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)


def export_edits():
    scene = bpy.context.scene
    if scene.get("bake_revision") != layout["revision"]:
        raise ValueError("The source bake has changed")
    todo = {row["row"]: row for row in layout["instances"]}
    for obj in scene.collection.children["Placements"].objects:
        row = todo.pop(obj.get("bake_row"), None)
        if not row or obj.instance_type != "COLLECTION" or not obj.instance_collection or \
                obj.instance_collection.get("asset") != row["asset"]:
            raise ValueError(f"Unknown or duplicate placement {obj.name}")
        if not all(math.isfinite(v) for v in (*obj.location, *obj.scale, *obj.rotation_euler)) or \
                obj.parent or obj.constraints or obj.animation_data or obj.rotation_mode != "XYZ" or \
                obj.rotation_euler.x or obj.rotation_euler.y or obj.delta_rotation_euler[:] != (0, 0, 0) or \
                obj.delta_location.length or obj.delta_scale[:] != (1, 1, 1) or min(obj.scale) <= 0:
            raise ValueError(f"Only position, heading and positive scale are supported on {obj.name}")
        # Ignore sub-millimetre float noise so untouched rows stay exact.
        for key, point, factor, epsilon in [("location", obj.location, 100, .01), ("scale", obj.scale, 1, .000001)]:
            values = [point.y * factor, point.x * factor, point.z * factor]
            row[key] = [v if abs(v - old) > epsilon else old for old, v in zip(row[key], values)]
        yaw = -math.degrees(obj.rotation_euler.z)
        if abs(math.remainder(row["yaw"] - yaw, 360)) > .0001:
            row["yaw"] = yaw
    if todo:
        raise ValueError("Missing placements")
    content = json.dumps(layout, ensure_ascii=False, allow_nan=False)
    (stage / "edited.json").write_text(content + "\n", encoding="utf8")


if mode == "create":
    create_scene()
elif mode == "export":
    export_edits()
else:
    raise ValueError("Expected create or export, followed by tile x and z")

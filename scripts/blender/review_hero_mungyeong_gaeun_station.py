"""Check the exported Gaeun Station roof and render its trackside approach."""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
name = "mungyeong-gaeun-station"
baseline = sys.argv[-1] == "baseline"
mode = "baseline" if baseline else "revision"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / "public/models/heroes" / f"{name}.glb"))
scene = bpy.context.scene
depsgraph = bpy.context.evaluated_depsgraph_get()


def check_height(x, y, expected):
    hit, point, *_ = scene.ray_cast(depsgraph, Vector((x, y, 8)), Vector((0, 0, -1)))
    assert hit and abs(point.z - expected) < 0.002, (x, y, point, expected)


for x, y, height in ((7.99, 0, 5.50), (0, 0, 4.56), (-9, 0, 4.33), (4.5, 1.3, 5.30)):
    check_height(x, y, height)
pitch = 13.09 / 23
for y in (3.80, 4.45, 5.02):
    slope_height = 2.58 + (5.03 - y) * (0.40 / 1.80)
    for i in range(1, 23):
        x = -1.52 + i * pitch
        check_height(x, y, slope_height + (0 if baseline else 0.045))
        check_height(x + pitch / 2, y, slope_height)
print("Verified three ridges, chimney, 22 seam positions and adjacent panels at three slope depths.", flush=True)

scene.render.engine = "CYCLES"
scene.cycles.samples = 14
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 1000, 560
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 91
scene.world = bpy.data.worlds.new("Daylight")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes["Background"]
background.inputs[0].default_value = (0.75, 0.82, 0.92, 1)
background.inputs[1].default_value = 0.8
bpy.ops.object.light_add(type="SUN", rotation=(0.54, -0.52, -0.32))
bpy.context.object.data.energy = 1.8

views = [
    ("detail", (12.5, 13.5, 3.8), (5.0, 4.35, 2.75), 31),
    ("approach", (8, 33, 2.1), (0, 0, 2.6), 44),
]
for label, eye, aim, lens in views:
    bpy.ops.object.camera_add(location=eye)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.filepath = str(root / "audit/regional-landmarks" / f"{name}-canopy-{mode}-{label}.jpg")
    bpy.ops.render.render(write_still=True)

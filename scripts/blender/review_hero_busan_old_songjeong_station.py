"""Check the exported station silhouette and canopy from the two public approaches."""

from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "busan-old-songjeong-station"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT / "public/models/heroes" / f"{ASSET}.glb"))
scene = bpy.context.scene
depsgraph = bpy.context.evaluated_depsgraph_get()


def probe(origin, direction, distance):
    hit, position, *_ = scene.ray_cast(depsgraph, Vector(origin), Vector(direction),
                                       distance=distance)
    return position if hit else None


for x, y, height in ((-5, 0, 4.50), (4.85, 0, 5.03), (4.85, -3.85, 5.03),
                     (4.85, 3.85, 5.03), (4.85, -4.5, 2.95), (0.0, 5.2, 2.94)):
    position = probe((x, y, 8), (0, 0, -1), 8)
    assert position is not None and abs(position.z - height) < 0.05, (x, y, position)

for x in (-5.80, -1.22, 3.22, 7.80):
    for offset, height in ((0, 1.85), (-0.34, 2.51), (0.34, 2.51)):
        position = probe((x + offset, 6.0, height), (0, -1, 0), 0.85)
        assert position is not None and abs(position.y - 5.40) < 0.09, (x, offset, position)
    assert probe((x + 0.20, 6.0, 2.51), (0, -1, 0), 0.85) is None, x
    assert probe((x + 0.63, 6.0, 2.51), (0, -1, 0), 0.85) is None, x
print("Verified six silhouette heights and the post, paired braces and two gaps at each canopy bay.")

scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.render.resolution_x = 1100
scene.render.resolution_y = 645
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 91
scene.world = bpy.data.worlds.new("Daylight")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.78, 0.85, 0.94, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.58
bpy.ops.object.light_add(type="SUN", rotation=(0.74, -0.48, -0.41))
sun = bpy.context.object
sun.data.energy = 2.0
for label, eye, aim, lens in (
    ("street", (13.5, -26, 4.1), (0.1, -0.5, 2.54), 47),
    ("trackside", (-10.2, 27, 5), (0.1, 0.8, 2.55), 47),
    ("canopy-braces", (6.1, 11.6, 1.65), (3.18, 5.38, 2.2), 48),
):
    sun.rotation_euler = (0.62 if label == "street" else -0.48, -0.37, -0.26)
    bpy.ops.object.camera_add(location=eye)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
    bpy.ops.render.render(write_still=True)

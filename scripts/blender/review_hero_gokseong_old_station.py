"""Check the Gokseong station GLB and render the street and platform approaches."""
import sys
from pathlib import Path
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
mode = "baseline" if sys.argv[-1] == "baseline" else "revision"
name = "gokseong-old-station"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / "public/models/heroes" / f"{name}.glb"))
scene = bpy.context.scene
dg = bpy.context.evaluated_depsgraph_get()

for x, y, expected in ((0, 0, 6.055), (3.1, -5.5, 5.805), (-5.9, 6.3, 5.955), (10, 4.61, 3.281)):
    hit, loc, *_ = scene.ray_cast(dg, Vector((x, y, 10)), Vector((0, 0, -1)))
    assert hit and abs(loc.z - expected) < .018, (x, y, loc)

for x in (11.96, 8.95, 4.01, 2.43, -0.25, -2.92):
    for z, expected in ((2.56, 4.21), (2.90, 4.41), (3.08, 4.54)):
        hit, loc, *_ = scene.ray_cast(dg, Vector((x, 8, z)), Vector((0, -1, 0)), distance=3.8)
        assert hit == (mode == 'revision'), (x, z, hit)
        if hit:
            assert abs(loc.y - expected) < .06, (x, z, loc)
for x in (10.9, 7.5, 3.3, -1.45, -9.3):
    hit, *_ = scene.ray_cast(dg, Vector((x, 8, 2.90)), Vector((0, -1, 0)), distance=3.8)
    assert not hit, x
print("Verified four roof heights, 18 bracket section probes and five clear gaps.", flush=True)

scene.render.engine = "CYCLES"
scene.cycles.samples = 14
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 1000, 560
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 91
scene.world = bpy.data.worlds.new("Daylight")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.82, 0.92, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
bpy.ops.object.light_add(type="SUN", rotation=(.5, -.52, -.32))
bpy.context.object.data.energy = 1.8
for label, eye, aim, lens in (
    ("street", (24, -30, 1.85), (0, 0, 3.45), 41),
    ("platform", (11, 31, 1.85), (0, 0, 3.4), 41),
    ("platform-detail", (9, 12, 1.65), (1.5, 4.15, 2.9), 32),
):
    bpy.ops.object.camera_add(location=eye)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.filepath = str(root / "audit/regional-landmarks" / f"{name}-eaves-{mode}-{label}.jpg")
    if mode == "baseline" and label != "platform-detail":
        continue
    bpy.ops.render.render(write_still=True)

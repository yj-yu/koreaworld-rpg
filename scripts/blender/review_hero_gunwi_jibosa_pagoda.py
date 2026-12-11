"""Verify the Jibosa GLB and render matching approach and roof detail views."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
stem = "gunwi-jibosa-pagoda"
baseline = "--" in sys.argv
asset = (Path(sys.argv[sys.argv.index("--") + 1]) if baseline else
         root / "public/models/heroes" / f"{stem}.glb")
mode = "baseline" if baseline else "revision"
output = root / "audit/regional-landmarks" / f"{stem}-rim-{mode}"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(asset))
scene = bpy.context.scene
depsgraph = bpy.context.evaluated_depsgraph_get()
mesh = next(obj for obj in scene.objects if obj.type == "MESH")
points = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
assert all(abs(actual - expected) < 0.001
           for pair, target in zip(bounds, ((-1.23, 1.23), (-1.23, 1.23), (0, 4.20)))
           for actual, expected in zip(pair, target)), bounds

for base, top, body, span in ((2.69, 2.98, 0.76, 1.28),
                              (3.23, 3.51, 0.62, 1.09),
                              (3.75, 4.01, 0.52, 0.90)):
    for step in range(4):
        inner = body if step == 0 else body + 0.025 + (span * 0.83 - body - 0.025) * (step - 1) / 3
        outer = body + 0.025 + (span * 0.83 - body - 0.025) * step / 3
        expected = base + (top - base) * 0.105 * step
        hit, point, *_ = scene.ray_cast(depsgraph, Vector((0, -(inner + outer) / 4, base - 0.02)),
                                        Vector((0, 0, 1)))
        assert hit and abs(point.z - expected) < 0.001, (step, point, expected)
# Compare the inset at the documented losses to intact neighboring sections.
# Local directions correspond to east, north, west and south in the survey.
rim_probes = (
    (2.69, 2.98, 1.28, (0, -1), 0.13, 0.043),
    (2.69, 2.98, 1.28, (1, 0), 0.62, 0.069),
    (2.69, 2.98, 1.28, (-1, 0), 0.48, 0.086),
    (3.23, 3.51, 1.09, (1, 0), 0.33, 0.042),
    (3.23, 3.51, 1.09, (0, 1), 0.48, 0.031),
    (2.69, 2.98, 1.28, (0, 1), 0.48, 0),
    (3.23, 3.51, 1.09, (0, -1), 0.48, 0),
    (3.75, 4.01, 0.90, (0, -1), 0.48, 0),
)
for base, top, span, (nx, ny), fraction, maximum_loss in rim_probes:
    lift = 0.012 * abs(2 * fraction - 1) ** 4
    tangent = (fraction - 0.5) * span
    origin = Vector((nx - ny * tangent, ny + nx * tangent,
                     base + (top - base) * 0.62 + lift))
    hit, point, *_ = scene.ray_cast(depsgraph, origin, Vector((-nx, -ny, 0)))
    loss = 0 if baseline else maximum_loss * 0.89
    assert hit and abs(point.x * nx + point.y * ny - (span / 2 - loss)) < 0.0015, point

print("Verified export bounds, 12 soffit treads, and eight rim profiles.", flush=True)

scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 91
scene.world = bpy.data.worlds.new("Daylight")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.77, 0.82, 0.90, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
bpy.ops.object.light_add(type="SUN", rotation=(0.62, -0.48, -0.25))
bpy.context.object.data.energy = 1.65

views = (
    ("approach", (-0.8, -7.8, 1.55), (0, 0, 2.1), 47, (650, 900)),
    ("detail", (-1.55, -3.6, 2.45), (0, 0, 3.33), 51, (850, 740)),
)
for label, eye, aim, lens, resolution in views:
    bpy.ops.object.camera_add(location=eye)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = resolution
    scene.render.filepath = f"{output}-{label}.jpg"
    bpy.ops.render.render(write_still=True)

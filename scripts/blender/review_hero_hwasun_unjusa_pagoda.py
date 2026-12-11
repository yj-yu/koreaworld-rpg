"""Check the exported silhouette and carved soffits, then render two views."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_hwasun_unjusa_pagoda import (
    ASSET, LOWER_SOFFIT_GROOVES, SOFFIT_DEPTH, SOFFIT_HALF_GROOVE, STORIES,
    UPPER_SOFFIT_GROOVES,
)

baseline = "--" in sys.argv
asset = Path(sys.argv[sys.argv.index("--") + 1]) if baseline else ASSET
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(asset))
scene = bpy.context.scene
depsgraph = bpy.context.evaluated_depsgraph_get()


def check_up(x, y, start, height):
    hit, point, normal, *_ = scene.ray_cast(
        depsgraph, Vector((x, y, start)), Vector((0, 0, 1))
    )
    assert hit and abs(point.z - height) < 0.002 and normal.z < 0, (x, y, point, height)


for i, (eave, width, body) in enumerate(STORIES):
    seat = eave - 0.20 + i * 0.006
    rise = eave - 0.11 - seat
    half_lift = (0.095 - i * 0.004) / 2
    inner_radius = (body + 0.04) / 2
    span = width * 0.43 - inner_radius
    for face in range(4):
        direction = Vector(((0, -1), (1, 0), (0, 1), (-1, 0))[face])
        tangent = Vector((-direction.y, direction.x))
        # At the outer edge, the lower bevel should peak at the original radius.
        hit, point, *_ = scene.ray_cast(
            depsgraph, Vector((*((width / 2 + 0.05) * direction), eave - 0.044)),
            Vector((*(-direction), 0))
        )
        assert hit and abs(Vector(point[:2]).dot(direction) - width / 2) < 0.002, point

        grooves = LOWER_SOFFIT_GROOVES if i < 4 else UPPER_SOFFIT_GROOVES
        for fraction in grooves:
            for offset, depth in ((-SOFFIT_HALF_GROOVE, 0), (0, SOFFIT_DEPTH),
                                  (SOFFIT_HALF_GROOVE, 0)):
                t = fraction + offset
                mid_travel = t - 0.50 * t * (1 - t)
                middle = direction * (inner_radius + mid_travel * span)
                corner = (direction + tangent) * (inner_radius + t * span)
                for blend in ((0,) if baseline else (0, 0.5)):
                    position = middle.lerp(corner, blend)
                    height = seat + (1 - blend) * mid_travel * rise + blend * t * (rise + half_lift)
                    check_up(*position, seat - 0.10, height + (0 if baseline else depth))

# The lower body's two diamond grooves remain recessed after simplifying its mesh.
body_bottom = STORIES[0][0] + 0.22
body_top = STORIES[1][0] - 0.194
body_width = STORIES[1][2]
middle = (body_bottom + body_top) / 2
for direction in (Vector((0, -1)), Vector((1, 0)), Vector((0, 1)), Vector((-1, 0))):
    for scale, depth in ((0.95, 0.014), (0.90, 0), (0.74, 0.012)):
        z = middle + (body_top - body_bottom) * 0.46 * scale
        hit, point, normal, *_ = scene.ray_cast(
            depsgraph, Vector((direction.x, direction.y, z)),
            Vector((*(-direction), 0))
        )
        assert hit and abs(Vector(point[:2]).dot(direction) - (body_width / 2 - depth)) < 0.002
        assert Vector(normal[:2]).dot(direction) > 0

print("Verified nine roof edges, soffit profile and paired lower-body diamonds.", flush=True)

scene.render.engine = "CYCLES"
scene.cycles.samples = 24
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
    ("approach", (7, -13.5, 1.55), (0, 0, 5.0), 41, (700, 1000)),
    ("soffit", (1.65, -3.85, 1.85), (0, 0, 3.55), 39, (900, 760)),
)
for label, eye, aim, lens, resolution in views:
    bpy.ops.object.camera_add(location=eye)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = resolution
    mode = "baseline" if baseline else "revision"
    destination = ASSET.parents[3] / "audit/regional-landmarks"
    scene.render.filepath = str(destination / f"{ASSET.stem}-soffit-{mode}-{label}.jpg")
    bpy.ops.render.render(write_still=True)

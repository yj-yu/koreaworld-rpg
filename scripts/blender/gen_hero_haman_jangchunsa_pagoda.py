"""Build the standing Jangchunsa pagoda. Use -- --review to verify and render."""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_yangsan_tongdosa_pagoda import granite_material, shade_stone, square

ROOT = Path(__file__).resolve().parents[2]
NAME = "haman-jangchunsa-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 3.0
BASE_SPAN = 1.78

# Estimated proportions from the registry approach and November 2022 details.
# Body base, roof underside, body base span, body top span, eave span, course count.
STORIES = (
    (0.98, 1.40, 0.61, 0.54, 1.13, 3),
    (1.64, 1.90, 0.49, 0.43, 0.93, 3),
    (2.11, 2.36, 0.43, 0.36, 0.78, 2),
    (2.55, 2.72, 0.33, 0.27, 0.61, 2),
)


def roof_courses(start, body_top, eave, count):
    """Return the soffit ledges as (bottom, top, span)."""
    spacing = (eave * 0.79 - body_top) / count
    return [
        (start + 0.024 * course, start + 0.024 * (course + 1),
         body_top + spacing * (course + 1))
        for course in range(count)
    ]


def build():
    bpy.context.scene.unit_settings.system = "METRIC"
    material = granite_material()
    stones = []
    # A mostly buried lower pedestal with a wide assembled cap. Keep the
    # slab joints visible outside the two raised square seating steps.
    plinth = square("Exposed lower pedestal", [(0, 1.69, 0), (0.10, 1.69, 0)])
    stones.append((plinth, 0.85))
    for side in (-1, 1):
        for end in (-1, 1):
            slab = square("Lower cap slab", [
                (0.085, 0.842, 0), (0.102, 0.887, 0),
                (0.186, 0.887, 0), (0.213, 0.849, 0),
            ])
            for vertex in slab.data.vertices:
                vertex.co.x += 0.4465 * side
                vertex.co.y += 0.4465 * end
            stones.append((slab, 0.73 + 0.045 * side + 0.025 * end))
    stones.extend([
        (square("Two lower seating steps", [
            (0.212, 1.09, 0), (0.241, 1.09, 0), (0.241, 0.99, 0),
            (0.270, 0.99, 0),
        ]), 0.81),
        (square("Plain upper pedestal", [
            (0.270, 0.83, 0), (0.291, 0.87, 0), (0.868, 0.81, 0),
        ]), 0.93),
        (square("Upper pedestal cap and fillet", [
            (0.868, 0.89, 0), (0.899, 0.89, 0), (0.899, 1.15, 0),
            (0.916, 1.19, 0), (0.962, 1.19, 0), (0.98, 1.12, 0),
        ]), 0.87),
    ])
    for tier, (base, start, body_base, body_top, eave, count) in enumerate(STORIES, 1):
        stones.append((square(f"Tapered body {tier}", [
            (base, body_base - 0.015, 0), (base + 0.012, body_base, 0),
            (start, body_top, 0),
        ]), 0.96 - 0.03 * tier))
        profile = [(z, span, 0) for lo, hi, span in roof_courses(start, body_top, eave, count)
                   for z in (lo, hi)]
        next_base = STORIES[tier][0] if tier < len(STORIES) else 2.91
        ledge_top = profile[-1][0]
        stones.append((square(f"Roof {tier} with {count} courses", profile + [
            (ledge_top, eave - 0.030, 0.022),
            (ledge_top + 0.018, eave, 0.037),
            (ledge_top + 0.069, eave, 0.047),
            (ledge_top + 0.084, eave - 0.024, 0.045),
            (next_base, body_top * 0.89, 0),
        ]), 0.89 - 0.025 * tier))
    stones.append((square("Square surviving crown seat", [
        (2.91, 0.24, 0), (2.937, 0.24, 0), (2.937, 0.32, 0),
        (2.964, 0.32, 0), (2.974, 0.30, 0), (HEIGHT, 0.255, 0),
    ]), 0.92))
    for obj, tint in stones:
        shade_stone(obj, material, tint)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = plinth
    bpy.ops.object.join()
    plinth.name = NAME


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    vertices = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, expected in enumerate(((-BASE_SPAN / 2, BASE_SPAN / 2),
                                     (-BASE_SPAN / 2, BASE_SPAN / 2), (0, HEIGHT))):
        coords = [v[axis] for v in vertices]
        assert abs(min(coords) - expected[0]) < 0.001
        assert abs(max(coords) - expected[1]) < 0.001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    assert tuple(story[-1] for story in STORIES) == (3, 3, 2, 2)
    for _, start, _, body_top, eave, count in STORIES:
        for lo, hi, width in roof_courses(start, body_top, eave, count):
            z = (lo + hi) / 2
            for origin, direction, axis in [((0, -2, z), (0, 1, 0), 1),
                                             ((-2, 0, z), (1, 0, 0), 0)]:
                hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
                assert hit and abs(point[axis] + width / 2) < 0.001
        edge_top = start + count * 0.024 + 0.069
        face = [v for v in vertices if abs(v.y + eave / 2) < 0.001]
        assert any(abs(v.x) < 0.001 and abs(v.z - edge_top) < 0.001 for v in face)
        assert any(abs(abs(v.x) - eave / 2) < 0.001
                   and abs(v.z - edge_top - 0.047) < 0.001 for v in face)
    print("Verified centered ground bounds, four eaves with lifted corners, and 3/3/2/2 courses.")


def render():
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("Courtyard daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.78, 0.83, 0.92, 1)
    background.inputs[1].default_value = 0.75
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -0.003))
    ground = bpy.data.materials.new("Courtyard preview")
    ground.diffuse_color = (0.30, 0.25, 0.18, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(0.65, -0.5, -0.4))
    bpy.context.object.data.energy = 2.1
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    for view, location, target, lens in [
        ("courtyard", (2.25, -5.4, 1.47), (0, 0, 1.46), 48),
        ("soffits", (-1.75, 2.65, 0.87), (0, 0, 2.14), 48),
    ]:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x = 650
        scene.render.resolution_y = 850
        scene.render.filepath = str(AUDIT / f"{NAME}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        verify()
        render()

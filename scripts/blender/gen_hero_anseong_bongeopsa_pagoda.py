"""Build the Bongeopsa pagoda. Pass -- --review to check and render the exported GLB."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_yangsan_tongdosa_pagoda import (
    granite_material,
    pilastered_stone,
    shade_stone,
    square,
)

ROOT = Path(__file__).resolve().parents[2]
NAME = "anseong-bongeopsa-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
DEPTH_SCALE = 2.31 / 2.43  # Catalogue depth divided by estimated width.

# Estimated body height, body width, roof height and eave span in meters.
STORIES = (
    (1.29, 1.37, 0.43, 2.10),
    (0.34, 1.18, 0.43, 1.80),
    (0.29, 1.00, 0.42, 1.54),
    (0.30, 0.82, 0.34, 1.30),
    (0.24, 0.64, 0.30, 1.04),
)


def block(name, center, dimensions):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    return obj


def recess(stone, center, dimensions):
    cutter = block("Temporary cutter", center, dimensions)
    bpy.context.view_layer.objects.active = stone
    cut = stone.modifiers.new("Cut stone", "BOOLEAN")
    cut.operation = "DIFFERENCE"
    cut.object = cutter
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def roof(tier, z, body, height, span, seat):
    first = body + 0.07
    offset = (span - first) * 0.09
    rise = height * 0.085
    sections = [(z, first, 0)]
    for step in range(5):
        level = z + rise * (step + 1)
        width = first + 2 * offset * step
        sections.append((level, width, 0))
        if step < 4:
            sections.append((level, width + 2 * offset, 0))
    cap = z + height
    lift = span * 0.019
    sections.extend([
        (level + 0.016, span, lift),
        (level + 0.077, span - 0.008, lift),
        (level + 0.100, span - 0.04, lift * 0.84),
        (cap - 0.023, seat + 0.07, 0),
        (cap - 0.011, seat + 0.06, 0),
        (cap, seat, 0),
    ])
    return square(f"Roof {tier}", sections), first, offset, rise


def build():
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = granite_material()
    footing = square("Footing", [(0, 2.40, 0), (0.115, 2.40, 0), (0.15, 2.36, 0)])
    platform = pilastered_stone("Single platform", 0.15, 1.21, 2.02, 0.16, 0.008)
    recess(platform, (-1.01, 0.12, 0.68), (0.066, 0.018, 1.08))
    stones = [(footing, 0.88), (platform, 1.05)]
    for x in (-1, 1):
        for y in (-1, 1):
            cap = block("Platform cap slab", (x * 0.61, y * 0.61, 1.39), (1.21, 1.21, 0.36))
            bevel = cap.modifiers.new("Worn slab edges", "BEVEL")
            bevel.width = 0.026
            bevel.segments = 2
            bpy.ops.object.modifier_apply(modifier=bevel.name)
            stones.append((cap, 1.04 + 0.03 * x * y))

    seat = square("Platform body seat", [
        (1.57, 1.51, 0), (1.603, 1.49, 0), (1.603, 1.42, 0), (1.62, 1.40, 0),
    ])
    stones.append((seat, 1.03))
    z = 1.62
    checks = []
    for tier, (height, width, roof_height, span) in enumerate(STORIES, 1):
        body = pilastered_stone(f"Story {tier}", z, z + height, width, width * 0.11, width * 0.013)
        if tier == 1:
            # Local -Y in Blender becomes +Z in the GLB.
            recess(body, (0, -0.642, 2.28), (0.27, 0.27, 0.37))
        z += height
        next_seat = STORIES[tier][1] + 0.035 if tier < len(STORIES) else 0.40
        slab, first, offset, rise = roof(tier, z, width, roof_height, span, next_seat)
        checks.append((z, span, first, offset, rise))
        stones.extend([(body, 1.045 + 0.018 * (-1) ** tier), (slab, 0.98 + tier * 0.012)])
        z += roof_height

    for obj, tint in stones:
        shade_stone(obj, stone, tint)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.scale.y = DEPTH_SCALE
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    footing.name = NAME
    return checks


def verify(checks):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    mesh, = (obj for obj in scene.objects if obj.type == "MESH")
    coords = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, low, high in [(0, -1.215, 1.215), (1, -1.155, 1.155), (2, 0, 6)]:
        assert abs(min(v[axis] for v in coords) - low) < 0.0001
        assert abs(max(v[axis] for v in coords) - high) < 0.0001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, point, *_ = scene.ray_cast(
            depsgraph, Vector((origin[0], origin[1] * DEPTH_SCALE, origin[2])), Vector(direction)
        )
        assert found, (origin, direction)
        return point

    south_face = -1.37 / 2 + 1.37 * 0.013
    assert abs(hit((0, -2, 2.28), (0, 1, 0)).y / DEPTH_SCALE + 0.507) < 0.001
    for x, z in [(-0.22, 2.28), (0.22, 2.28), (0, 2.55), (0, 2.02)]:
        assert abs(hit((x, -2, z), (0, 1, 0)).y / DEPTH_SCALE - south_face) < 0.001
    assert abs(hit((0, 2, 2.28), (0, -1, 0)).y / DEPTH_SCALE + south_face) < 0.001

    for z, span, first, offset, rise in checks:
        band = [v for v in coords if z - 0.0001 <= v.z < z + 0.25]
        assert abs(max(abs(v.x) for v in band) * 2 - span) < 0.001
        assert abs(max(abs(v.y) for v in band) * 2 - span * DEPTH_SCALE) < 0.001
        for step in range(5):
            radius = first / 2 + (step - 0.5) * offset
            for x, y in ((radius, 0), (-radius, 0), (0, radius), (0, -radius)):
                assert abs(hit((x, y, z - 0.018), (0, 0, 1)).z - (z + step * rise)) < 0.001
    print("Verified centered bounds, five diminishing eaves, 100 soffit samples and the south niche.")


def render():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Daylight")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.72, 0.78, 0.87, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    scene.world = world
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.003))
    ground = bpy.data.materials.new("Ground preview")
    ground.diffuse_color = (0.23, 0.23, 0.21, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(0.62, -0.72, -0.34))
    bpy.context.object.data.energy = 2.4
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    views = [
        ("south", (0.2, -23, 1.7), (0, 0, 3.0), 100, (680, 850)),
        ("south-oblique", (4.7, -11, 1.35), (0, 0, 3.0), 58, (680, 900)),
    ]
    for label, location, target, lens, resolution in views:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{NAME}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    review_checks = build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        verify(review_checks)
        render()

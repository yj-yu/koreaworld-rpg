"""Build the Eunseon-ri pagoda. Use -- --review to reimport, check and render."""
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
NAME = "jeongeup-eunseonri-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 6.0  # Published by Jeongeup and the Academy of Korean Studies.

# Approximate dimensions in meters from the 2022 survey photographs.
# Each row gives body bottom and width, roof support bottom, eave span and seat span.
TIERS = (
    (1.06, 1.24, 3.12, 2.04, 1.10),
    (3.83, 0.74, 4.23, 1.63, 0.81),
    (4.88, 0.55, 5.23, 1.23, 0.65),
)
DOOR_CENTER_Z = 4.027


def block(name, center, size, bevel):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    edge = obj.modifiers.new("Worn stone arris", "BEVEL")
    edge.width = bevel
    edge.segments = 2
    bpy.ops.object.modifier_apply(modifier=edge.name)
    return obj


def roof(tier, z, body_span, span, seat):
    # A single projecting support beneath a shallow slab and straight eave.
    # The first support is slab-like. The upper supports flare into the eaves.
    support = [(z, body_span + 0.07, 0)]
    if tier == 1:
        support.append((z + 0.13, body_span + 0.07, 0))
    else:
        support.append((z + 0.13, span * 0.86, 0))
    return square(f"Roof {tier}", support + [
        (z + 0.13, span - 0.024, 0),
        (z + 0.15, span, 0),
        (z + 0.233, span, 0),
        (z + 0.252, span - 0.03, 0),
        (z + 0.38, seat, 0),
    ])


def build():
    bpy.context.scene.unit_settings.system = "METRIC"
    material = granite_material()
    footing = square("Ground stones", [(0, 2.62, 0), (0.09, 2.62, 0), (0.17, 2.53, 0)])
    stones = [(footing, 0.96)]
    # Separate corner posts and panels on one low pedestal.
    panel_z = 0.48
    for sign in (-1, 1):
        for cross in (-1, 1):
            stones.append((block("Pedestal corner post", (sign * 0.89, cross * 0.89, panel_z),
                                 (0.27, 0.27, 0.62), 0.018), 0.91))
        stones.extend([
            (block("Pedestal end panel", (0, sign * 0.89, panel_z),
                   (1.51, 0.20, 0.62), 0.012), 0.73),
            (block("Pedestal side panel", (sign * 0.89, 0, panel_z),
                   (0.20, 1.51, 0.62), 0.012), 0.78),
        ])
    stones.append((square("Pedestal cap", [
        (0.79, 2.27, 0), (0.82, 2.35, 0), (1.025, 2.35, 0), (1.06, 2.27, 0),
    ]), 0.89))

    # Tall first body with restrained relief and a visible joint on each side.
    bottom, width, top, _, _ = TIERS[0]
    stones.append((pilastered_stone("First body with corner relief", bottom, top,
                                   width - 0.018, 0.12, 0.010), 1.08))
    for side in (-1, 1):
        for part in (-1, 1):
            stones.append((block("First body side stone", (side * 0.596, part * 0.305, 2.09),
                                 (0.048, 0.601, 2.06), 0.008), 1.06 + 0.025 * part))

    for tier, (bottom, width, z, span, seat) in enumerate(TIERS, 1):
        if tier > 1:
            stones.append((pilastered_stone(f"Story {tier}", bottom, z, width,
                                           0.070, 0.012), 0.88 + 0.03 * tier))
        stones.append((roof(tier, z, width, span, seat), 0.76 + 0.025 * tier))
        # Two superposed stone pads with a shallow horizontal joint.
        pad_z = z + 0.38
        pad_top = TIERS[tier][0] if tier < 3 else 5.84
        mid = pad_z + (pad_top - pad_z) * 0.52
        for pad, (lo, hi, w) in enumerate([
            (pad_z, mid, seat - 0.015), (mid, pad_top, seat * 0.81),
        ], 1):
            stones.append((square(f"Story {tier} seating pad {pad}", [
                (lo, w - 0.02, 0), (lo + 0.014, w, 0),
                (hi - 0.018, w, 0), (hi, w - 0.035, 0),
            ]), 0.94))

    # Local Blender -Y exports to glTF +Z. Only the south face has door leaves.
    for x, tint in [(-0.128, 0.86), (0.128, 0.92)]:
        leaf = block("South niche stone leaf", (x, -0.380, DOOR_CENTER_Z),
                     (0.245, 0.092, 0.382), 0.018)
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=12, ring_count=8, radius=0.010,
            location=(x * 0.52, -0.426, DOOR_CENTER_Z - 0.012),
        )
        cutter = bpy.context.object
        bpy.context.view_layer.objects.active = leaf
        dimple = leaf.modifiers.new("Shallow surface dimple", "BOOLEAN")
        dimple.operation = "DIFFERENCE"
        dimple.object = cutter
        bpy.ops.object.modifier_apply(modifier=dimple.name)
        bpy.data.objects.remove(cutter, do_unlink=True)
        stones.append((leaf, tint))
    stones.append((square("Surviving crown stone", [
        (5.84, 0.22, 0), (5.876, 0.29, 0), (5.925, 0.275, 0),
        (5.972, 0.20, 0), (HEIGHT, 0.14, 0),
    ]), 0.86))

    for obj, tint in stones:
        shade_stone(obj, material, tint)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = NAME


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    mesh, = (obj for obj in scene.objects if obj.type == "MESH")
    vertices = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, low, high in [(0, -1.31, 1.31), (1, -1.31, 1.31), (2, 0, HEIGHT)]:
        assert abs(min(v[axis] for v in vertices) - low) < 0.001
        assert abs(max(v[axis] for v in vertices) - high) < 0.001
    for bottom, width, z, span, _ in TIERS:
        band = [v for v in vertices if z + 0.14 < v.z < z + 0.24]
        for axis in (0, 1):
            assert abs(max(abs(v[axis]) for v in band) * 2 - span) < 0.001
            eave = [v for v in band if abs(abs(v[axis]) - span / 2) < 0.001]
            assert len({round(v.z, 3) for v in eave}) == 2
        assert z - bottom > 0 and span > width

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for side in (-1, 1):
        for x in (-0.128, 0, 0.128):
            hit, point, *_ = scene.ray_cast(depsgraph, (x, 2 * side, DOOR_CENTER_Z),
                                           (0, -side, 0))
            expected = 0.426 if side == -1 and x else 0.358
            assert hit and abs(point.y - side * expected) < 0.001
    for x in (-0.128 * 0.52, 0.128 * 0.52):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -2, DOOR_CENTER_Z - 0.012), (0, 1, 0))
        assert hit and abs(point.y + 0.416) < 0.001
    print("Verified ground, height, three straight eaves, paired south leaves and dimples.")


def render():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Daylight")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.70, 0.77, 0.86, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.60
    scene.world = world
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -0.003))
    ground = bpy.data.materials.new("Ground preview")
    ground.diffuse_color = (0.22, 0.24, 0.20, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(0.68, -0.46, -0.46))
    bpy.context.object.data.energy = 2.4
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    for name, location, target, lens, frame in [
        ("south", (0, -21, 1.62), (0, 0, 3.02), 98, (650, 850)),
        ("southwest", (-8.0, -12.6, 1.58), (0, 0, 3.02), 69, (650, 850)),
        ("south-doors", (-0.25, -4.3, 3.90), (0, -0.37, DOOR_CENTER_Z), 112, (750, 500)),
    ]:
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = frame
        scene.render.filepath = str(AUDIT / f"{NAME}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        verify()
        render()

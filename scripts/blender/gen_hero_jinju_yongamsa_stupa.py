"""Build the restored Yongamsa Temple Site stupa from visible stone profiles."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_changwon_seongjusa_pagoda import Stonework

ROOT = Path(__file__).resolve().parents[2]
ID = "jinju-yongamsa-stupa"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT = 1.93
SIDES = 8


def octagon(profile, recess=None, steps=8):
    """Use the distance to a face, rather than to a corner, for each section."""
    rings = []
    for z, apothem, lift in profile:
        ring = []
        for face in range(SIDES):
            angle = face * pi / 4 - pi / 2
            for step in range(steps):
                u = 2 * step / steps - 1
                depth = recess(u, z) if recess else 0
                across = u * apothem * 0.4142135624
                ring.append(((apothem - depth) * cos(angle) - across * sin(angle),
                             (apothem - depth) * sin(angle) + across * cos(angle),
                             z + lift * abs(u) ** 4))
        rings.append(ring)
    return rings


def oval(stone, center, scales, tone, levels=10, segments=16, angle=0):
    cx, cy, cz = center
    sx, sy, sz = scales
    rings = []
    ca, sa = cos(angle), sin(angle)
    for row in range(1, levels):
        latitude = -pi / 2 + row * pi / levels
        rings.append([(cx + cos(latitude) * (ca * sx * cos(i * 2 * pi / segments)
                                               - sa * sy * sin(i * 2 * pi / segments)),
                       cy + cos(latitude) * (sa * sx * cos(i * 2 * pi / segments)
                                               + ca * sy * sin(i * 2 * pi / segments)),
                       cz + sz * sin(latitude)) for i in range(segments)])
    stone.solid(rings, tone)


def panel_recess(u, z):
    a = abs(u)
    crown = 0.427 - 0.022 * a + 0.008 * cos(6 * pi * u)
    return 0.025 * min(1, max(0, (0.75 - a) / 0.11),
                       max(0, (z - 0.237) / 0.019), max(0, (crown - z) / 0.013))


def build():
    stone = Stonework()
    stone.solid(octagon(((0, 0.625, 0), (0.018, 0.648, 0), (0.178, 0.648, 0),
                        (0.213, 0.615, 0))), 0.29)
    lower = [(0.213, 0.505, 0), (0.224, 0.512, 0)]
    lower += [(0.234 + i * 0.012, 0.512, 0) for i in range(18)]
    lower += [(0.451, 0.508, 0), (0.480, 0.477, 0), (0.500, 0.368, 0)]
    stone.solid(octagon(lower, panel_recess, steps=24), 0.255)
    # Low-relief masses suggest the seated figures within the cloud-headed panels.
    # The individual poses and carving traces are outside this reconstruction.
    for side in range(SIDES):
        angle = -pi / 2 + side * pi / 4
        for z, depth, shape in (
            (0.268, 0.486, (0.078, 0.018, 0.021)),
            (0.308, 0.487, (0.054, 0.022, 0.039)),
            (0.363, 0.487, (0.023, 0.019, 0.024)),
        ):
            oval(stone, (depth * cos(angle), depth * sin(angle), z), shape, 0.28,
                 levels=9, segments=16, angle=angle + pi / 2)
    stone.solid(octagon(((0.500, 0.354, 0), (0.512, 0.361, 0), (0.665, 0.361, 0),
                        (0.680, 0.357, 0))), 0.38)
    stone.solid(octagon(((0.680, 0.357, 0), (0.700, 0.401, 0), (0.722, 0.415, 0),
                        (0.781, 0.415, 0), (0.809, 0.390, 0), (0.845, 0.293, 0))), 0.34)
    stone.solid(octagon(((0.845, 0.277, 0), (0.858, 0.281, 0), (1.203, 0.282, 0),
                        (1.215, 0.275, 0))), 0.42)
    stone.solid(octagon(((1.215, 0.279, 0), (1.227, 0.337, 0.004),
                        (1.251, 0.410, 0.015), (1.268, 0.445, 0.025),
                        (1.316, 0.445, 0.035), (1.328, 0.443, 0.039),
                        (1.338, 0.423, 0.035), (1.352, 0.350, 0.022),
                        (1.389, 0.256, 0.016), (1.462, 0.115, 0.004),
                        (1.478, 0.101, 0)), steps=16), 0.30)

    for side in range(SIDES):
        angle = -pi / 2 + (side + 0.5) * pi / 4
        radial = Vector((cos(angle), sin(angle), 0))
        tangent = Vector((-sin(angle), cos(angle), 0))
        # A raised bud and two lower lobes mark each hip end.
        for offset, radius, z, scale in ((0, 0.442, 1.399, (0.035, 0.035, 0.060)),
                                         (-0.035, 0.442, 1.379, (0.026, 0.026, 0.029)),
                                         (0.035, 0.442, 1.379, (0.026, 0.026, 0.029))):
            center = radial * radius + tangent * offset
            oval(stone, (center.x, center.y, z), scale, 0.32, levels=7, segments=12)

    crown = ((1.478, 0.099), (1.491, 0.111), (1.513, 0.101),
             (1.528, 0.075), (1.552, 0.096), (1.595, 0.108),
             (1.641, 0.103), (1.658, 0.077), (1.668, 0.076),
             (1.678, 0.091), (1.706, 0.086), (1.734, 0.057),
             (1.749, 0.044), (1.771, 0.058), (1.796, 0.077),
             (1.813, 0.072), (1.826, 0.055), (1.873, 0.056),
             (1.904, 0.044), (1.923, 0.023), (HEIGHT, 0.005))
    stone.solid([[(radius * cos(i * pi / 20), radius * sin(i * pi / 20)
                    * (0.76 if z >= 1.826 else 1), z)
                  for i in range(40)] for z, radius in crown], 0.31)
    stone.finish()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    vertices = [obj.matrix_world @ vertex.co for obj in scene.objects
                if obj.type == "MESH" for vertex in obj.data.vertices]
    assert abs(min(v.z for v in vertices)) < 1e-5
    assert abs(max(v.z for v in vertices) - HEIGHT) < 1e-5
    graph = bpy.context.evaluated_depsgraph_get()
    for side in range(SIDES):
        face = -pi / 2 + side * pi / 4
        for angle, z, minimum, maximum in (
            (face, 0.397, 0.485, 0.490),
            (face, 1.275, 0.442, 0.448),
            (face + pi / 8, 1.440, 0.418, 0.474),
        ):
            hit, point, *_ = scene.ray_cast(
                graph, (2 * cos(angle), 2 * sin(angle), z),
                (-cos(angle), -sin(angle), 0))
            assert hit and minimum < point.xy.length < maximum, (side, z, point)
        hit, *_ = scene.ray_cast(graph, (2 * cos(face), 2 * sin(face), 1.440),
                                 (-cos(face), -sin(face), 0), distance=1.70)
        assert not hit, "Roof ornaments should leave open space between hips"
    print("Verified ground and crown height, eight recesses, eight eaves and eight raised hip ends")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Overcast sky")

    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.40, 0.45, 0.51, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.72
    sun = bpy.data.lights.new("Sun", "SUN")
    sun.energy = 1.75
    sun.angle = 0.13
    light = bpy.data.objects.new("Sun", sun)
    scene.collection.objects.link(light)
    light.rotation_euler = (0.6, -0.55, -0.5)
    camera = bpy.data.objects.new("Review camera", bpy.data.cameras.new("Review camera"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_percentage = 100
    for view, eye, target, scale, width, height in (
        ("approach", (0.55, -4.0, 1.43), (0, 0, 0.97), 2.15, 740, 860),
        ("roof-corners", (-1.7, -3.0, 2.05), (0, 0, 1.40), 1.28, 850, 650),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
        review()

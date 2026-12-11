"""Build the Gwanchoksa stone lantern in Blender from original profiles.

blender -b -t 4 -P scripts/blender/gen_hero_nonsan_gwanchoksa_stone_lantern.py
See audit/regional-landmarks/nonsan-gwanchoksa-stone-lantern.md for evidence.
"""
import math
from pathlib import Path
import random

import bpy

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/heroes/nonsan-gwanchoksa-stone-lantern.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"
vertices = []
faces = []


def stack(rings):
    """Close a series of counterclockwise horizontal sections."""
    start = len(vertices)
    count = len(rings[0])
    for ring in rings:
        vertices.extend(ring)
    faces.append(tuple(reversed(range(start, start + count))))
    for layer in range(len(rings) - 1):
        lower = start + layer * count
        for i in range(count):
            j = (i + 1) % count
            faces.append((lower + i, lower + j, lower + j + count, lower + i + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))


def square(profile, center=(0, 0), segments=1):
    corners = ((1, 1), (-1, 1), (-1, -1), (1, -1))
    rings = []
    for height, half_width, lift in profile:
        ring = []
        for side, (x, y) in enumerate(corners):
            nx, ny = corners[(side + 1) % 4]
            for step in range(segments):
                t = step / segments
                ring.append((center[0] + half_width * (x + t * (nx - x)),
                             center[1] + half_width * (y + t * (ny - y)),
                             height + lift * (2 * t - 1) ** 2))
        rings.append(ring)
    stack(rings)


def round_stone(profile, samples=48, petals=8):
    rings = []
    for height, radius, relief in profile:
        ring = []
        for step in range(samples):
            angle = math.tau * step / samples
            bulge = max(0, math.cos(petals * angle)) ** 0.7
            r = radius + relief * bulge
            ring.append((r * math.cos(angle), r * math.sin(angle), height))
        rings.append(ring)
    stack(rings)


def box(x, y, bottom, top, width):
    radius = width / 2
    square([(bottom, radius - 0.014, 0), (bottom + 0.024, radius, 0),
            (top - 0.024, radius * 0.96, 0), (top, radius * 0.90, 0)], (x, y))


def roof(z, width, rise):
    # Two projecting soffit steps and a thin swept edge under the hipped crown.
    square([(z, width * 0.63, 0), (z + 0.032, width * 0.63, 0),
            (z + 0.033, width * 0.70, 0), (z + 0.075, width * 0.70, 0)])
    square([(z + 0.072, width * 0.72, 0.014),
            (z + 0.113, width, 0.079), (z + 0.169, width, 0.100),
            (z + rise * 0.56, width * 0.74, 0.057),
            (z + rise * 0.93, width * 0.42, 0.020),
            (z + rise, width * 0.32, 0)], segments=8)
    # The three-lobed corner carvings are simplified as shaped stone projections.
    for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        for offset, height in ((-0.042, 0.082), (0, 0.17), (0.042, 0.092)):
            x = sx * (width * 0.92 + offset)
            y = sy * (width * 0.92 - offset)
            base = z + 0.163
            square([(base, 0.047, 0), (base + 0.030 + height * 0.55, 0.042, 0),
                    (base + 0.037 + height, 0.013, 0)], (x, y))


square([(0, 1.03, 0), (0.15, 1.03, 0), (0.185, 1.00, 0)])
round_stone([(0.183, 0.83, 0), (0.22, 0.86, 0.03), (0.30, 0.78, 0.13),
             (0.41, 0.62, 0.13), (0.49, 0.49, 0.035), (0.52, 0.45, 0)], samples=80)
round_stone([(0.51, 0.43, 0), (0.55, 0.46, 0), (0.585, 0.44, 0),
             (0.612, 0.46, 0), (0.65, 0.42, 0), (2.32, 0.396, 0),
             (2.36, 0.439, 0), (2.393, 0.428, 0), (2.419, 0.446, 0),
             (2.457, 0.43, 0)])
round_stone([(1.45, 0.426, 0), (1.485, 0.459, 0), (1.52, 0.444, 0),
             (1.545, 0.454, 0.015), (1.61, 0.468, 0.035),
             (1.675, 0.454, 0.015), (1.70, 0.443, 0), (1.73, 0.451, 0),
             (1.76, 0.412, 0)], petals=4)
round_stone([(2.456, 0.433, 0), (2.52, 0.49, 0.023), (2.61, 0.58, 0.135),
             (2.72, 0.70, 0.145), (2.79, 0.83, 0.02), (2.825, 0.82, 0)], samples=80)
square([(2.81, 0.86, 0), (2.88, 0.95, 0), (2.96, 0.95, 0),
        (2.99, 0.79, 0), (3.04, 0.76, 0)])

# The four lower corner posts leave both horizontal axes open through the chamber.
for x in (-0.56, 0.56):
    for y in (-0.56, 0.56):
        box(x, y, 3.04, 3.88, 0.30)
roof(3.86, 1.09, 0.53)

# Opposite faces of the solid upper chamber have blind window relief.
# Its other two faces lie flush with the jambs.
stack([
    [(x, y, z) for x, y in ((0.405, 0.4), (-0.405, 0.4), (-0.405, -0.4), (0.405, -0.4))]
    for z in (4.38, 4.80)
])
for x in (-0.30, 0.30):
    for y in (-0.405, 0.405):
        box(x, y, 4.34, 4.80, 0.21)
roof(4.78, 0.73, 0.27)
round_stone([(5.046, 0.16, 0), (5.087, 0.17, 0), (5.126, 0.12, 0),
             (5.155, 0.22, 0.014), (5.247, 0.21, 0.020),
             (5.365, 0.14, 0.020), (5.45, 0.025, 0)], 32, petals=4)

mesh = bpy.data.meshes.new("Stone lantern geometry")
mesh.from_pydata(vertices, [], faces)
mesh.update()
obj = bpy.data.objects.new("Gwanchoksa stone lantern", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)

stone = bpy.data.materials.new("Granite")
stone.use_nodes = True
nodes = stone.node_tree.nodes
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = 0.92
colors = mesh.color_attributes.new(name="Stone tint", type="BYTE_COLOR", domain="POINT")
rng = random.Random(232)
for vertex, color in zip(mesh.vertices, colors.data):
    x, y, z = vertex.co
    variation = 0.026 * math.sin(9 * z + 6 * x) * math.cos(8 * y) + rng.uniform(-0.02, 0.02)
    color.color = (0.34 + variation, 0.315 + variation, 0.266 + variation, 1)
attribute = nodes.new("ShaderNodeVertexColor")
attribute.layer_name = colors.name
stone.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
mesh.materials.append(stone)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                          export_yup=True, use_selection=True)

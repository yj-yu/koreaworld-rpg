"""Generate the Homigot Lighthouse exterior in meters, with entry toward glTF +Z.

Run from repository root:
    blender -b -P scripts/blender/gen_hero_pohang_homigot_lighthouse.py
"""
from math import cos, pi, sin, tan
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = ROOT / "public/models/heroes/pohang-homigot-lighthouse.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"

# Linear vertex colors share one material and one exported primitive.
LIME = (0.81, 0.79, 0.73, 1)
TRIM = (0.72, 0.69, 0.61, 1)
DOOR = (0.51, 0.46, 0.36, 1)
PANE = (0.055, 0.080, 0.086, 1)
LANTERN = (0.19, 0.29, 0.30, 1)
METAL = (0.074, 0.116, 0.106, 1)

vertices, faces, colors = [], [], []


def polygon(points, color):
    start = len(vertices)
    vertices.extend(points)
    faces.append(tuple(range(start, len(vertices))))
    colors.append(color)


def section(profile, color, sides=8):
    """Stack polygon rings, specified by elevation and apothem."""
    half_angle = pi / sides
    rings = [
        [(a / cos(half_angle) * cos(2 * pi * i / sides - pi / 2 - half_angle),
          a / cos(half_angle) * sin(2 * pi * i / sides - pi / 2 - half_angle), z)
         for i in range(sides)]
        for z, a in profile
    ]
    polygon(rings[0][::-1], color)
    for lower, upper in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            polygon((lower[i], lower[j], upper[j], upper[i]), color)
    polygon(rings[-1], color)


def on_face(face, x, depth, z):
    angle = face * pi / 4
    return (x * cos(angle) + depth * sin(angle),
            x * sin(angle) - depth * cos(angle), z)


def prism(face, outline, back, front, color):
    """Extrude a counterclockwise face-local outline between two depths."""
    rear = [on_face(face, x, back, z) for x, z in outline]
    outer = [on_face(face, x, front, z) for x, z in outline]
    polygon(rear[::-1], color)
    polygon(outer, color)
    for i in range(len(outline)):
        j = (i + 1) % len(outline)
        polygon((rear[i], rear[j], outer[j], outer[i]), color)


def block(face, x, z, width, height, back, front, color):
    prism(face, [(x, z), (x + width, z), (x + width, z + height), (x, z + height)],
          back, front, color)


base = 24 / (16 * tan(pi / 8))
gallery = 17 / (16 * tan(pi / 8))


def shaft(z):
    # A strongly flared foot gives way to the gently tapered upper stories.
    t = (z - 0.32) / (22.15 - 0.32)
    return 2.25 + (base - 2.25) * (0.18 * (1 - t) + 0.82 * (1 - t) ** 4)


section([(0, base + 0.12), (0.17, base + 0.12), (0.21, base + 0.04),
         (0.32, base)], TRIM)

# The entry face carries three stacked windows. Two intermediate openings
# occupy the opposite face, with their exact rear alignment provisional.
entry = (0.32, 3.48, 0.70)
windows = [(5.10, 6.55, 0.35), (12.12, 13.57, 0.33), (19.25, 20.70, 0.32)]
rear_windows = [(8.67, 10.00, 0.33), (15.72, 17.05, 0.32)]
openings = {0: [entry, *windows], 4: rear_windows}
levels = sorted({0.32, 22.15, *(0.32 + (22.15 - 0.32) * i / 28 for i in range(1, 28)),
                 *(z for items in openings.values() for low, high, _ in items for z in (low, high))})

for face in range(8):
    for low, high in zip(levels, levels[1:]):
        a, b = shaft(low), shaft(high)
        wa, wb = a * tan(pi / 8), b * tan(pi / 8)
        cut = next((w for bottom, top, w in openings.get(face, ())
                    if bottom <= (low + high) / 2 < top), None)
        spans = [(-wa, wa, -wb, wb)] if cut is None else [
            (-wa, -cut, -wb, -cut), (cut, wa, cut, wb)]
        for left, right, upper_left, upper_right in spans:
            polygon([on_face(face, left, a, low), on_face(face, right, a, low),
                     on_face(face, upper_right, b, high), on_face(face, upper_left, b, high)], LIME)


def reveal(face, low, high, half, back):
    """Line the actual opening, following the wall curve at the jambs."""
    for a, b in zip(levels, levels[1:]):
        if low <= a and b <= high:
            polygon([on_face(face, -half, back, a), on_face(face, -half, shaft(a), a),
                     on_face(face, -half, shaft(b), b), on_face(face, -half, back, b)][::-1], TRIM)
            polygon([on_face(face, half, shaft(a), a), on_face(face, half, back, a),
                     on_face(face, half, back, b), on_face(face, half, shaft(b), b)][::-1], TRIM)
    for z, order in ((low, -1), (high, 1)):
        if z == 0.32:
            continue  # The plinth and threshold close the door opening.
        points = [on_face(face, -half, back, z), on_face(face, half, back, z),
                  on_face(face, half, shaft(z), z), on_face(face, -half, shaft(z), z)]
        polygon(points[::order], TRIM)


def pediment(face, center, half, spring, rise, back, front):
    block(face, center - half, spring - 0.11, 2 * half, 0.11, back, front, TRIM)
    for inset, projection, color in ((0, 0.0, LIME), (0.075, 0.035, TRIM)):
        w = half - inset
        prism(face, [(center - w, spring), (center + w, spring),
                     (center, spring + rise - inset / 2)], back, front + projection, color)


for face, items in ((0, windows), (4, rear_windows)):
    for low, high, half in items:
        back = shaft(high) - 0.24
        reveal(face, low, high, half, back)
        block(face, -half, low, half * 2, high - low, back - 0.03, back, PANE)
        for x in (-half, -0.025, half - 0.052):
            block(face, x, low, 0.052, high - low, back, back + 0.055, DOOR)
        for i in range(5):
            block(face, -half, low + (high - low - 0.045) * i / 4,
                  2 * half, 0.045, back, back + 0.056, DOOR)
        block(face, -half - 0.12, low - 0.09, 2 * half + 0.24, 0.11,
              back, shaft(low) + 0.15, TRIM)
        pediment(face, 0, half + 0.20, high + 0.12, 0.27, back, shaft(high) + 0.23)

# Framed double leaf and radial fanlight under the larger entrance pediment.
low, high, half = entry
portal_back = shaft(high) - 0.34
portal_front = base + 0.13
reveal(0, low, high, half, portal_back)
block(0, -half, low, half * 2, 2.85 - low, portal_back - 0.03, portal_back, DOOR)
for x in (-0.61, 0.07):
    for z in (0.55, 1.31, 2.07):
        block(0, x, z, 0.53, 0.59, portal_back, portal_back + 0.045, TRIM)
block(0, -0.022, low, 0.044, 2.85 - low, portal_back, portal_back + 0.06, TRIM)

spring = 2.85
arc = [(half * cos(pi * i / 12), spring + 0.59 * sin(pi * i / 12))
       for i in range(13)]
prism(0, arc, portal_back - 0.03, portal_back + 0.01, PANE)
for (xr, zr), (xl, zl) in zip(arc, arc[1:]):
    prism(0, [(xr, zr), (xr, high), (xl, high), (xl, zl)],
          portal_back - 0.025, portal_back + 0.03, TRIM)
for x, z in arc[1:-1:2]:
    prism(0, [(-0.02, spring), (0.02, spring), (x + 0.018, z), (x - 0.018, z)],
          portal_back + 0.01, portal_back + 0.06, TRIM)
block(0, -half, spring - 0.048, half * 2, 0.056, portal_back, portal_back + 0.067, TRIM)
for x in (-1.09, 0.74):
    block(0, x, low, 0.35, 3.56, portal_back, portal_front, LIME)
    for z, height in ((low, 0.16), (0.56, 0.09), (3.68, 0.13), (3.83, 0.10)):
        block(0, x - 0.055, z, 0.46, height, portal_back, portal_front + 0.09, TRIM)
pediment(0, 0, 1.44, 4.10, 0.48, portal_back, portal_front + 0.16)
block(0, -1.26, 3.89, 2.52, 0.20, portal_back, portal_front + 0.10, LIME)
block(0, -0.99, 0.30, 1.98, 0.04, portal_back - 0.02, portal_front + 0.24, TRIM)
for i in range(3):
    block(0, -0.99, i * 0.10, 1.98, 0.10, portal_back, portal_front + 0.62 - i * 0.18, TRIM)

# The low stair cheeks sweep down and outward from the pilaster feet.
for side in (-1, 1):
    cheek = []
    for i in range(7):
        t = i / 6
        x = side * (1.025 + 0.12 * t * t)
        y = -(portal_front + 0.62 * t)
        top = 0.68 - 0.49 * sin(t * pi / 2)
        cheek.append([(x - 0.078, y, 0.07), (x + 0.078, y, 0.07),
                      (x + 0.078, y, top), (x - 0.078, y, top)])
    polygon(cheek[0][::-1], TRIM)
    for a, b in zip(cheek, cheek[1:]):
        for j in range(4):
            k = (j + 1) % 4
            polygon((a[j], a[k], b[k], b[j]), TRIM)
    polygon(cheek[-1], TRIM)

# Stepped masonry cornice, open metal balcony and octagonal lantern.
section([(22.15, 2.25), (22.28, 2.35), (22.43, 2.35), (22.62, gallery),
         (23.01, gallery), (23.07, gallery - 0.06)], LIME)
rail = gallery - 0.10
span = rail * tan(pi / 8)
for face in range(8):
    for z in (23.16, 23.99):
        block(face, -span, z, 2 * span, 0.05, rail - 0.042, rail, METAL)
    for i in range(10):
        x = -span + (i + 0.5) * 2 * span / 10
        block(face, x - 0.014, 23.07, 0.028, 0.93, rail - 0.038, rail - 0.009, METAL)

section([(23.07, 1.31), (23.92, 1.31), (24.00, 1.34)], LIME)
for face in range(8):
    w = 1.30 * tan(pi / 8)
    block(face, -w, 24.0, 2 * w, 1.18, 1.25, 1.30,
          LIME if face == 3 else LANTERN)
    for x in (-w, -0.022, w - 0.025):
        block(face, x, 23.99, 0.044, 1.20, 1.30, 1.35, TRIM)
    block(face, -w, 24.54, 2 * w, 0.038, 1.30, 1.348, TRIM)
section([(25.16, 1.43), (25.24, 1.43),
         *((25.24 + 0.80 * sin(i * pi / 18), 0.14 + 1.29 * cos(i * pi / 18))
           for i in range(1, 10))], LIME, sides=24)
section([(26.04, 0.13), (26.15, 0.25), (26.25, 0.19), (26.31, 0.09),
         (26.40, 0.035)], TRIM, sides=12)

mesh = bpy.data.meshes.new("homigot-tower")
mesh.from_pydata(vertices, [], faces)
mesh.update()
paint = mesh.color_attributes.new(name="finish", type="BYTE_COLOR", domain="CORNER")
for face, color in zip(mesh.polygons, colors):
    for i in face.loop_indices:
        paint.data[i].color = color

material = bpy.data.materials.new("painted-masonry-and-metal")
material.use_nodes = True
nodes = material.node_tree.nodes
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = 0.75
attribute = nodes.new("ShaderNodeVertexColor")
attribute.layer_name = paint.name
material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])

tower = bpy.data.objects.new("pohang-homigot-lighthouse", mesh)
bpy.context.collection.objects.link(tower)
tower.data.materials.append(material)
bpy.context.view_layer.objects.active = tower
tower.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                          use_selection=True, export_materials="EXPORT")

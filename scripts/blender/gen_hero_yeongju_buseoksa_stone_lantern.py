"""Build the Buseoksa stone lantern from original profile and chamber geometry."""

import argparse
import math
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[2]
                    / "public/models/heroes/yeongju-buseoksa-stone-lantern.glb")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.context.scene.unit_settings.system = "METRIC"

vertices = []
faces = []


def face(*indices):
    faces.append(indices)


def profile(sections, sides=8, phase=math.pi / 8, relief=None):
    """Stack rings of (height, circumradius, corner lift)."""
    start = len(vertices)
    for ring, (height, radius, lift) in enumerate(sections):
        for step in range(sides):
            angle = phase + math.tau * step / sides
            offset = relief(ring, angle) if relief else 0
            vertices.append(((radius + offset) * math.cos(angle),
                             (radius + offset) * math.sin(angle), height + lift))
    face(*reversed(range(start, start + sides)))
    for ring in range(len(sections) - 1):
        lower = start + ring * sides
        upper = lower + sides
        for step in range(sides):
            next_step = (step + 1) % sides
            face(lower + step, lower + next_step, upper + next_step, upper + step)
    face(*range(start + (len(sections) - 1) * sides, start + len(sections) * sides))


def carved_plinth():
    """Build two recessed ansang panels on each face of the square base stone."""
    lower, upper = 0.078, 0.205
    bottom_half, top_half = 0.764 / math.sqrt(2), 0.749 / math.sqrt(2)
    # Wide, low panels with flat crowns and rounded shoulders.
    outline = ((-0.221, 0.130), (-0.210, 0.156), (-0.184, 0.167),
               (0.184, 0.167),
               (0.210, 0.156), (0.221, 0.130), (0.199, 0.105),
               (0.155, 0.101), (-0.155, 0.101), (-0.199, 0.105))
    levels = ((0.055, 0.742 / math.sqrt(2)), (lower, bottom_half),
              (upper, top_half), (0.239, 0.700 / math.sqrt(2)))
    bottom_cap, top_cap = [], []
    for side in range(4):
        angle = side * math.pi / 2
        normal = Vector((math.cos(angle), math.sin(angle)))
        tangent = Vector((-normal.y, normal.x))

        def point(across, radius, height):
            vertices.append((*(normal * radius + tangent * across), height))
            return len(vertices) - 1

        rows = [[point(fraction * radius, radius, height) for fraction in (-1, 0, 1)]
                for height, radius in levels]
        bottom_cap.extend(rows[0][:2])
        top_cap.extend(rows[-1][:2])
        for col, center in enumerate((-0.267, 0.267)):
            for row in (0, 2):
                face(rows[row][col], rows[row][col + 1],
                     rows[row + 1][col + 1], rows[row + 1][col])
            rims = []
            for scale, inset in ((1, 0), (0.88, 0.013)):
                rim = []
                for offset, z in outline:
                    height = 0.134 + (z - 0.134) * scale
                    fraction = (height - lower) / (upper - lower)
                    radius = bottom_half + fraction * (top_half - bottom_half)
                    rim.append(point(center + offset * scale, radius - inset, height))
                rims.append(rim)
            lip, floor = rims
            bl, br = rows[1][col:col + 2]
            tl, tr = rows[2][col:col + 2]
            face(bl, tl, lip[0])
            right_shoulder = 5
            face(tl, tr, *reversed(lip[:right_shoulder + 1]))
            face(tr, br, lip[right_shoulder])
            face(br, bl, lip[0], *reversed(lip[right_shoulder:]))
            for index, vertex in enumerate(lip):
                following = (index + 1) % len(lip)
                face(vertex, lip[following], floor[following], floor[index])
            face(*floor)
    face(*reversed(bottom_cap))
    face(*top_cap)


def petal_relief(depths):
    return lambda ring, angle: depths[ring] * (0.5 + 0.5 * math.cos(8 * (angle - math.pi / 8))) ** 2


def chamber():
    """Build an octagonal ring with four alternating rectangular apertures."""
    width_marks = (0, 0.20, 0.80, 1)
    heights = (1.78, 1.87, 2.26, 2.34)
    for side in range(8):
        angle = math.pi / 8 + side * math.tau / 8
        ends = [Vector((math.cos(value), math.sin(value)))
                for value in (angle, angle + math.tau / 8)]
        grids = []
        for radius in (0.327, 0.248):
            grid = []
            for height in heights:
                row = []
                for fraction in width_marks:
                    point = radius * ends[0].lerp(ends[1], fraction)
                    row.append(len(vertices))
                    vertices.append((point.x, point.y, height))
                grid.append(row)
            grids.append(grid)
        outer, inner = grids
        has_window = side % 2 == 1
        for row in range(3):
            for col in range(3):
                if has_window and row == col == 1:
                    continue
                for grid in grids:
                    panel = (grid[row][col], grid[row][col + 1],
                             grid[row + 1][col + 1], grid[row + 1][col])
                    face(*(panel if grid is outer else panel[::-1]))
        for col in range(3):
            face(inner[0][col], inner[0][col + 1], outer[0][col + 1], outer[0][col])
            face(outer[3][col], outer[3][col + 1], inner[3][col + 1], inner[3][col])
        if has_window:
            perimeter = ((1, 1), (2, 1), (2, 2), (1, 2))
            for index, (row, col) in enumerate(perimeter):
                next_row, next_col = perimeter[(index + 1) % len(perimeter)]
                face(outer[next_row][next_col], outer[row][col],
                     inner[row][col], inner[next_row][next_col])
        else:
            # Shallow silhouette for the standing relief on each blind face.
            # The gesture and worn surface are approximated at game scale.
            normal = ends[0].lerp(ends[1], 0.5).normalized()
            tangent = Vector((-normal.y, normal.x))
            for height, half_width, depth in (
                (1.844, 0.056, 0.014), (1.872, 0.044, 0.020),
                (1.897, 0.026, 0.020), (1.96, 0.026, 0.024),
                (2.04, 0.031, 0.032), (2.11, 0.047, 0.034),
                (2.15, 0.021, 0.030), (2.172, 0.023, 0.033),
                (2.208, 0.025, 0.036), (2.23, 0.014, 0.025),
            ):
                for across, projection in ((-1, -0.003), (-0.68, depth * 0.75),
                                           (0, depth), (0.68, depth * 0.75), (1, -0.003)):
                    point = normal * (0.327 * math.cos(math.pi / 8) + projection)
                    point += tangent * (across * half_width)
                    vertices.append((*point, height))
            start = len(vertices) - 50
            for ring in range(9):
                for step in range(4):
                    low = start + 5 * ring + step
                    face(low, low + 1, low + 6, low + 5)


# Ground footing, square plinth and octagonal seat.
profile([(0, 0.825, 0), (0.043, 0.825, 0), (0.057, 0.79, 0)], 4, math.pi / 4)
carved_plinth()
profile([(0.237, 0.549, 0), (0.264, 0.549, 0), (0.284, 0.516, 0),
         (0.307, 0.513, 0)])
profile([(0.305, 0.505, 0), (0.329, 0.520, 0), (0.373, 0.483, 0),
         (0.433, 0.408, 0), (0.468, 0.319, 0), (0.477, 0.283, 0)],
        48, relief=petal_relief((0, 0.021, 0.038, 0.032, 0.015, 0)))
profile([(0.477, 0.278, 0), (0.493, 0.278, 0), (0.496, 0.249, 0),
         (0.513, 0.249, 0), (0.516, 0.220, 0), (0.534, 0.220, 0)])
profile([(0.534, 0.185, 0), (0.547, 0.190, 0), (1.505, 0.173, 0),
         (1.527, 0.166, 0)])

# Upturned lotus course below the chamber.
profile([(1.527, 0.229, 0), (1.553, 0.272, 0), (1.586, 0.356, 0),
         (1.639, 0.421, 0), (1.704, 0.447, 0), (1.731, 0.439, 0)],
        48, relief=petal_relief((0, 0.011, 0.023, 0.032, 0.021, 0)))
profile([(1.728, 0.450, 0), (1.754, 0.451, 0), (1.78, 0.417, 0)])
chamber()

# Faceted hip roof. Subdivide each facet so the hips lift at the eave tips
# while the mid-facet eave remains low.
roof_start = len(vertices)
for height, radius, corner_lift in (
    (2.34, 0.341, 0), (2.354, 0.444, 0.011), (2.385, 0.554, 0.020),
    (2.432, 0.599, 0.041), (2.468, 0.604, 0.051), (2.489, 0.577, 0.047),
    (2.51, 0.478, 0.035), (2.566, 0.352, 0.024), (2.646, 0.224, 0.009),
    (2.710, 0.129, 0),
):
    for side in range(8):
        angle = math.pi / 8 + side * math.tau / 8
        a, b = (Vector((math.cos(value), math.sin(value))) * radius
                for value in (angle, angle + math.tau / 8))
        for step in range(4):
            fraction = step / 4
            corner_weight = (2 * fraction - 1) ** 2
            point = a.lerp(b, fraction)
            vertices.append((*point, height + corner_lift * corner_weight))
face(*reversed(range(roof_start, roof_start + 32)))
for ring in range(9):
    lower = roof_start + ring * 32
    for step in range(32):
        next_step = (step + 1) % 32
        face(lower + step, lower + next_step, lower + next_step + 32, lower + step + 32)
face(*range(len(vertices) - 32, len(vertices)))

profile([(2.710, 0.148, 0), (2.731, 0.158, 0), (2.766, 0.130, 0),
         (2.795, 0.080, 0)], 32, relief=petal_relief((0, 0.013, 0.009, 0)))
profile([(2.795, 0.078, 0), (2.82, 0.066, 0), (2.862, 0.084, 0),
         (2.912, 0.078, 0), (2.949, 0.057, 0), (2.97, 0.032, 0)], 24)

mesh = bpy.data.meshes.new("Lantern stonework")
mesh.from_pydata(vertices, [], faces)
mesh.update()
obj = bpy.data.objects.new("Buseoksa stone lantern", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=0.00001)
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")

stone = bpy.data.materials.new("Weathered granite")
stone.use_nodes = True
nodes = stone.node_tree.nodes
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = 0.92
colors = mesh.color_attributes.new(name="Stone tint", type="BYTE_COLOR", domain="POINT")
rng = random.Random(17)
for vertex, color in zip(mesh.vertices, colors.data):
    x, y, z = vertex.co
    variation = 0.022 * math.sin(15 * z + 10 * x) * math.cos(12 * y) + rng.uniform(-0.025, 0.025)
    color.color = (0.34 + variation, 0.31 + variation, 0.265 + variation, 1)
attribute = nodes.new("ShaderNodeVertexColor")
attribute.layer_name = colors.name
stone.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
mesh.materials.append(stone)

bpy.ops.export_scene.gltf(filepath=str(args.output), export_format="GLB",
                          export_yup=True, use_selection=True)

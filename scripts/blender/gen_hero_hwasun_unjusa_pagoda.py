"""Build the Unjusa nine-story pagoda from original meter-scale geometry."""

from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/hwasun-unjusa-pagoda.glb")
# Fractions of the lower soffit span, from the body to the first roof bevel.
LOWER_SOFFIT_GROOVES = (0.23, 0.40, 0.57, 0.74)
UPPER_SOFFIT_GROOVES = (0.25, 0.49, 0.73)
SOFFIT_HALF_GROOVE = 0.024
SOFFIT_DEPTH = 0.012
# Estimated eave heights, widths and supporting body widths, lowest first.
STORIES = (
    (3.04, 2.89, 1.61), (4.24, 2.48, 1.24), (5.43, 2.13, 1.10),
    (6.45, 1.91, 1.02), (7.26, 1.73, 0.94), (8.02, 1.66, 0.87),
    (8.70, 1.55, 0.79), (9.37, 1.43, 0.73), (10.03, 1.23, 0.63),
)
OCTAGON = ((-1, -1), (0, -1), (1, -1), (1, 0),
           (1, 1), (0, 1), (-1, 1), (-1, 0))


def build():
    vertices, faces, colors = [], [], []
    soffit_faces = []

    def vertex(point, tone):
        shade = tone + 0.045 * noise.noise(Vector(point) * 13)
        vertices.append(point)
        colors.append((shade * 1.04, shade, shade * 0.92, 1))
        return len(vertices) - 1

    def connect(lower, upper):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            faces.append((lower[i], lower[j], upper[j], upper[i]))

    def solid(rings, tone):
        sections = [[vertex(point, tone) for point in ring] for ring in rings]
        faces.append(tuple(reversed(sections[0])))
        for lower, upper in zip(sections, sections[1:]):
            connect(lower, upper)
        faces.append(tuple(sections[-1]))

    def square(profile, tone):
        # Lift the four eave corners a little above the edge midpoints.
        solid([[(x * width / 2, y * width / 2, z + lift * abs(x * y))
                for x, y in OCTAGON] for z, width, lift in profile], tone)

    bedrock = ((-1.92, -1.46), (-0.66, -1.65), (0.77, -1.50), (1.94, -1.48),
               (2.09, 0.40), (1.76, 1.55), (0.28, 1.60), (-1.81, 1.51))
    solid([[(x * scale, y * scale, z + variation * sin(i * 2.1))
            for i, (x, y) in enumerate(bedrock)]
           for z, scale, variation in ((0, 0.92, 0), (0.23, 1, 0.06),
                                        (0.46, 0.97, 0.07), (0.55, 0.97, 0),
                                        (0.55, 0.63, 0))], 0.25)
    square(((0.54, 2.65, 0), (0.67, 2.65, 0), (0.67, 2.39, 0),
            (0.77, 2.39, 0), (0.77, 2.15, 0), (0.86, 2.15, 0),
            (0.86, 1.91, 0), (0.94, 1.91, 0)), 0.36)

    def on_face(side, u, radius, z):
        x, y = ((u, -radius), (radius, u), (-u, radius), (-radius, -u))[side]
        return x, y, z

    def pedestal(bottom, top, width):
        # Four recessed fields with two inner rebates frame each face.
        cuts = ((-0.5, 0), (-0.39, 0), (-0.37, 0.04), (-0.24, 0.04),
                (-0.22, 0.085), (0.22, 0.085), (0.24, 0.04),
                (0.37, 0.04), (0.39, 0))
        solid([[on_face(side, u * width, width / 2 - inset, z)
                for side in range(4) for u, inset in cuts] for z in (bottom, top)], 0.34)

    def connect_face_to_diamond(outer, inner):
        # Join each diamond edge to two segments of the eight-point rim.
        for i in range(4):
            start, end = inner[i], inner[(i + 1) % 4]
            a, b, c = (outer[(2 * i + offset) % 8] for offset in range(3))
            faces.extend(((start, b, a), (start, end, b), (end, c, b)))

    def carved_body(bottom, top, width, tone):
        middle = (bottom + top) / 2
        height = top - bottom
        for side in range(4):
            # The panel is continuous stone. Each diamond groove dips into its face.
            boundary = [(-width / 2, bottom), (-width / 2, middle), (-width / 2, top),
                        (0, top), (width / 2, top), (width / 2, middle),
                        (width / 2, bottom), (0, bottom)]
            rim = [vertex(on_face(side, u, width / 2, z), tone) for u, z in boundary]
            outer = None
            # Four tips retain the diamond outline without collinear edge samples.
            tips = ((-1, 0), (0, 1), (1, 0), (0, -1))
            for scale, depth in ((1, 0), (0.95, 0.014), (0.90, 0),
                                 (0.79, 0), (0.74, 0.012), (0.69, 0)):
                ring = [vertex(on_face(side, width * 0.39 * scale * x, width / 2 - depth,
                                       middle + height * 0.46 * scale * z), tone - depth * 3)
                        for x, z in tips]
                if outer is None:
                    connect_face_to_diamond(rim[1:] + rim[:1], ring)
                else:
                    connect(ring, outer)
                outer = ring
            # Four broad lobes retain the flower in the center at close range.
            flower = []
            for i in range(8):
                angle = (i - 3) * pi / 4
                span = 0.13 if i % 2 else 0.05
                flower.append(vertex(on_face(side, width * span * sin(angle),
                                             width / 2 + 0.006, middle + height * span * cos(angle)),
                                     tone + 0.035))
            # The flower uses eight vertices. Reverse the transition for the inner rim.
            flower_rim = list(reversed(flower))
            connect_face_to_diamond(flower_rim, [outer[i] for i in (3, 2, 1, 0)])
            faces.append(tuple(reversed(flower)))

    def roof(seat, eave, body, width, lift, top, next_width, tone, grooves):
        inner_radius = (body + 0.04) / 2
        bevel_radius = width * 0.43

        def soffit_point(fraction, depth, point):
            x, y = point
            corner = abs(x * y)
            # Each middle point bends inward in plan, forming the V across a face.
            travel = fraction - (1 - corner) * 0.50 * fraction * (1 - fraction)
            radius = inner_radius + travel * (bevel_radius - inner_radius)
            z = seat + travel * (eave - 0.11 - seat + corner * lift * 0.5)
            return x * radius, y * radius, z + depth

        cuts = [(0, 0)]
        for fraction in grooves:
            cuts.extend(((fraction - SOFFIT_HALF_GROOVE, 0), (fraction, SOFFIT_DEPTH),
                         (fraction + SOFFIT_HALF_GROOVE, 0)))
        cuts.append((1, 0))
        rings = [[vertex(soffit_point(fraction, depth, point), tone - depth * 4)
                  for point in OCTAGON] for fraction, depth in cuts]
        for z, span, rise in ((eave - 0.045, width, lift),
                              (eave + 0.10, width * 0.99, lift),
                              (top, next_width + 0.055, 0)):
            rings.append([vertex((x * span / 2, y * span / 2, z + rise * abs(x * y)), tone)
                          for x, y in OCTAGON])
        faces.append(tuple(reversed(rings[0])))
        for i, (lower, upper) in enumerate(zip(rings, rings[1:])):
            if i < len(cuts) - 1:
                soffit_faces.extend(range(len(faces), len(faces) + len(OCTAGON)))
            connect(lower, upper)
        faces.append(tuple(rings[-1]))

    bottom = 0.94
    for i, (eave, width, body) in enumerate(STORIES):
        seat = eave - 0.20 + i * 0.006
        if i == 0:
            pedestal(bottom, seat, body)
        else:
            carved_body(bottom, seat, body, 0.36 - i * 0.008)
        top = eave + 0.22 - i * 0.008
        next_width = STORIES[i + 1][2] if i < 8 else 0.43
        lift = 0.095 - i * 0.004
        grooves = LOWER_SOFFIT_GROOVES if i < 4 else UPPER_SOFFIT_GROOVES
        roof(seat, eave, body, width, lift, top, next_width, 0.36 - i * 0.007, grooves)
        bottom = top

    crown = ((bottom, 0.17), (10.32, 0.18), (10.36, 0.22), (10.44, 0.23),
             (10.50, 0.17), (10.56, 0.15), (10.67, 0.085), (10.70, 0.035))
    solid([[(r * cos(i * pi / 8), r * sin(i * pi / 8), z)
            for i in range(16)] for z, r in crown], 0.27)

    mesh = bpy.data.meshes.new("Unjusa stonework")
    mesh.from_pydata(vertices, [], faces)
    for i in soffit_faces:
        mesh.polygons[i].use_smooth = True
    mesh.update()
    attribute = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute

    material = bpy.data.materials.new("Weathered stone")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Unjusa nine-story pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)

"""Build the standing Seungansa pagoda in meters from original geometry."""

from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/hamyang-seungansa-pagoda.glb")
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))


def build():
    vertices, faces, colors = [], [], []

    def solid(rings, tone):
        offset = len(vertices)
        stride = len(rings[0])
        faces.append(tuple(range(offset + stride - 1, offset - 1, -1)))
        for index, ring in enumerate(rings):
            for point in ring:
                position = Vector(point)
                shade = tone + 0.085 * noise.fractal(position * 7, 1, 2, 3)
                colors.append((shade * 1.06, shade, shade * 0.91, 1))
                vertices.append(point)
            if index:
                start = offset + (index - 1) * stride
                for side in range(stride):
                    a, b = start + side, start + (side + 1) % stride
                    faces.append((a, b, b + stride, a + stride))
        end = len(vertices)
        faces.append(tuple(range(end - stride, end)))

    def square(profile, tone, center=(0, 0), aspect=(1, 1), panel=False):
        rings = []
        for z, span in profile:
            ring = []
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                samples = ((0, 0), (0.14, 0), (0.14, 0.018), (0.50, 0.018),
                           (0.86, 0.018), (0.86, 0)) if panel else (
                               (0, 0), (0.25, 0), (0.50, 0), (0.75, 0))
                for fraction, inset in samples:
                    x = (ax + (bx - ax) * fraction) * span / 2 - (by - ay) * inset / 2
                    y = (ay + (by - ay) * fraction) * span / 2 + (bx - ax) * inset / 2
                    ring.append((center[0] + x * aspect[0], center[1] + y * aspect[1], z))
            rings.append(ring)
        solid(rings, tone)

    def rounded(profile, tone, center=(0, 0), aspect=(1, 1), chipped=False):
        rings = []
        for z, radius in profile:
            ring = []
            for step in range(24):
                angle = 2 * pi * step / 24
                # Localized loss on the broken crown, with the highest fragment retained.
                loss = 0.055 * (0.5 + 0.5 * cos(angle - 1.0)) if chipped and z > 4.26 else 0
                ring.append((center[0] + radius * aspect[0] * cos(angle),
                             center[1] + radius * aspect[1] * sin(angle), z - loss))
            rings.append(ring)
        solid(rings, tone)

    square(((0, 2.24), (0.025, 2.27), (0.13, 2.27), (0.16, 2.19)), 0.31)
    # Four jointed lower pedestal stones. A recessed core closes the joints.
    square(((0.16, 1.96), (0.46, 1.96)), 0.27)
    for x, y in CORNERS:
        square(((0.16, 1.04), (0.22, 1.04), (0.24, 0.93), (0.41, 0.93),
                (0.435, 1.075), (0.48, 1.075)), 0.35, (x * 0.544, y * 0.544))
    square(((0.48, 1.78), (1.04, 1.78)), 0.39, panel=True)
    for direction in CORNERS:
        # Each side is divided into two fields by a shallow central pilaster.
        x, y = direction
        if x == y:
            square(((0.48, 1), (1.04, 1)), 0.38, (0, y * 0.872), (0.145, 0.036))
        else:
            square(((0.48, 1), (1.04, 1)), 0.38, (x * 0.872, 0), (0.036, 0.145))

    square(((1.04, 2.19), (1.11, 2.20), (1.15, 2.18), (1.34, 1.30),
            (1.39, 1.24), (1.42, 1.15)), 0.43)
    # Downturned lotus petals on the sloping upper cap. The regular layout is
    # an estimate. Four along two opposing edges, three along the other two.
    for side in range(4):
        count = (4, 3, 4, 3)[side]
        for petal in range(count):
            along = (petal - (count - 1) / 2) * 0.43
            rings = []
            for inward, half_width, rise in ((0.04, 0.05, 0.006), (0.14, 0.19, 0.032),
                                              (0.26, 0.15, 0.035), (0.41, 0.043, 0.008)):
                radial = 1.09 - inward
                z = 1.15 + inward * (0.19 / 0.44)
                ring = []
                for step in range(12):
                    angle = 2 * pi * step / 12
                    tangent = along + half_width * cos(angle)
                    height = z + rise * sin(angle)
                    # Rotate the south-facing profile in quarter turns.
                    x, y = ((tangent, -radial), (radial, tangent),
                            (-tangent, radial), (-radial, -tangent))[side]
                    ring.append((x, y, height))
                rings.append(tuple(reversed(ring)))
            solid(rings, 0.425)

    # Photo-estimated body and eave proportions, from the lowest story upward.
    stories = ((1.42, 2.09, 2.55, 0.96, 1.82),
               (2.55, 2.86, 3.25, 0.77, 1.59),
               (3.25, 3.53, 3.91, 0.67, 1.36))
    for index, (base, seat, top, body, eave) in enumerate(stories):
        square(((base, body), (seat, body)), 0.42 - 0.02 * index, panel=True)
        rise = top - seat
        profile = []
        start_span = body + 0.036
        for step in range(4):
            span = start_span + (eave * 0.89 - start_span) * step / 3
            profile.extend(((seat + rise * 0.48 * step / 4, span),
                            (seat + rise * 0.48 * (step + 1) / 4, span)))
        next_span = stories[index + 1][3] if index < 2 else 0.48
        profile.extend(((seat + rise * 0.58, eave), (seat + rise * 0.72, eave),
                        (seat + rise * 0.78, eave - 0.06),
                        (top - 0.026, next_span + 0.085), (top, next_span + 0.055)))
        square(profile, 0.45 - 0.015 * index)

    square(((3.91, 0.47), (4.005, 0.44), (4.025, 0.49)), 0.36, panel=True)
    # The surviving inverted bowl reads as two rings below the broken flower.
    rounded(((4.015, 0.189), (4.055, 0.218), (4.070, 0.229), (4.085, 0.219),
             (4.098, 0.230), (4.115, 0.223), (4.155, 0.185), (4.177, 0.128)), 0.25)
    rounded(((4.165, 0.117), (4.224, 0.125), (4.26, 0.166),
             (4.295, 0.178), (4.33, 0.139)), 0.24, chipped=True)

    mesh = bpy.data.meshes.new("Seungansa granite")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute

    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Seungansa stone pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)

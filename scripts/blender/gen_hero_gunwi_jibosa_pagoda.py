"""Build Jibosa's standing pagoda from original, meter-scale geometry."""

from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/gunwi-jibosa-pagoda.glb")
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Local front is the surveyed east face. The rim samples run east, north,
# west and south, in the same order as the square's sides.
RIM_FRACTIONS = (0, 0.13, 0.33, 0.48, 0.62, 0.84, 0.92)
RIM_LOSSES = (
    ((0, 0.043, 0.017, 0, 0, 0, 0),
     (0, 0, 0, 0.052, 0.069, 0.013, 0),
     (0, 0, 0, 0, 0, 0, 0),
     (0, 0, 0.025, 0.086, 0.058, 0, 0)),
    ((0, 0, 0, 0, 0, 0, 0),
     (0, 0, 0.042, 0.040, 0.009, 0, 0),
     (0, 0.014, 0.027, 0.031, 0.026, 0, 0),
     (0, 0, 0, 0, 0, 0, 0)),
)


def build():
    vertices, faces, colors = [], [], []

    def solid(rings, tone):
        start = len(vertices)
        stride = len(rings[0])
        faces.append(tuple(range(start + stride - 1, start - 1, -1)))
        for index, ring in enumerate(rings):
            for point in ring:
                shade = tone + 0.07 * noise.fractal(Vector(point) * 9, 1, 2, 3)
                vertices.append(point)
                colors.append((shade * 1.06, shade, shade * 0.90, 1))
            if index:
                lower = start + (index - 1) * stride
                for side in range(stride):
                    a, b = lower + side, lower + (side + 1) % stride
                    faces.append((a, b, b + stride, a + stride))
        faces.append(tuple(range(len(vertices) - stride, len(vertices))))

    def square(profile, tone, recess=0, center_post=False, rim_losses=None):
        samples = [(0, 0), (0.13, 0), (0.16, recess)]
        if center_post:
            samples.extend(((0.44, recess), (0.46, 0), (0.54, 0), (0.56, recess)))
        samples.extend(((0.84, recess), (0.87, 0)))
        if rim_losses is not None:
            samples = [(fraction, 0) for fraction in RIM_FRACTIONS]
        elif not recess and all(len(course) == 2 for course in profile):
            # Omit redundant collinear samples on plain stone courses.
            samples = [(0, 0), (0.5, 0)]
        rings = []
        for z, width, *rim in profile:
            corner_lift = rim[0] if rim else 0
            loss_scale = rim[1] if len(rim) > 1 else 0
            ring = []
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for sample, (fraction, inset) in enumerate(samples):
                    if rim_losses is not None:
                        inset += rim_losses[side][sample] * loss_scale
                    lift = corner_lift * abs(2 * fraction - 1) ** 4
                    ring.append(((ax + (bx - ax) * fraction) * width / 2 - (by - ay) * inset / 2,
                                 (ay + (by - ay) * fraction) * width / 2 + (bx - ax) * inset / 2,
                                 z + lift))
            rings.append(ring)
        solid(rings, tone)

    def face_box(side, tangent, distance, z, width, depth, height, tone):
        rings = []
        for elevation in (z, z + height):
            ring = []
            for x, y in CORNERS:
                u, v = tangent + x * width / 2, distance - y * depth / 2
                px, py = ((u, -v), (v, u), (-u, v), (-v, -u))[side]
                ring.append((px, py, elevation))
            rings.append(ring)
        solid(rings, tone)

    square(((0, 2.42), (0.035, 2.46), (0.145, 2.46), (0.16, 2.39)), 0.29)
    square(((0.16, 2.16), (0.51, 2.16)), 0.30, recess=0.029, center_post=True)
    square(((0.51, 2.35), (0.54, 2.38), (0.64, 2.36), (0.78, 1.62)), 0.38)
    square(((0.78, 1.51), (0.81, 1.57), (0.85, 1.56), (0.89, 1.46)), 0.36)
    square(((0.89, 1.47), (1.71, 1.47)), 0.37, recess=0.040, center_post=True)
    square(((1.71, 1.56), (1.75, 1.63), (1.77, 1.80), (1.88, 1.80),
            (1.92, 1.66)), 0.40)

    # Separate square stone with shallow upturned lotus lobes beneath story one.
    square(((1.92, 0.81), (1.95, 0.84), (2.01, 0.99), (2.05, 1.00),
            (2.08, 0.91)), 0.38)
    for side in range(4):
        for tangent in (-0.34, -0.115, 0.115, 0.34):
            rings = []
            for z, radial, width, depth in ((1.943, 0.406, 0.04, 0.018),
                                            (1.99, 0.462, 0.11, 0.036),
                                            (2.025, 0.493, 0.085, 0.034),
                                            (2.055, 0.491, 0.022, 0.015)):
                ring = []
                for step in range(12):
                    angle = 2 * pi * step / 12
                    u = tangent + width * cos(angle)
                    v = radial - depth * sin(angle)
                    x, y = ((u, -v), (v, u), (-u, v), (-v, -u))[side]
                    ring.append((x, y, z))
                rings.append(ring)
            solid(rings, 0.41)

    stories = ((2.08, 2.69, 2.98, 0.76, 1.28),
               (2.98, 3.23, 3.51, 0.62, 1.09),
               (3.51, 3.75, 4.01, 0.52, 0.90))
    for index, (base, eave_base, roof_top, body, eave) in enumerate(stories):
        square(((base, body), (eave_base, body)), 0.40, recess=0.021)
        rise = roof_top - eave_base
        profile = []
        for step in range(4):
            span = body + 0.025 + (eave * 0.83 - body - 0.025) * step / 3
            profile.extend(((eave_base + rise * 0.105 * step, span),
                            (eave_base + rise * 0.105 * (step + 1), span)))
        next_span = stories[index + 1][3] if index < 2 else 0.38
        losses = RIM_LOSSES[index] if index < len(RIM_LOSSES) else None
        profile.extend(((eave_base + rise * 0.54, eave, 0.012, 0.78),
                        (eave_base + rise * 0.70, eave, 0.012, 1),
                        (eave_base + rise * 0.80, eave - 0.07, 0.008, 0.45),
                        (roof_top, next_span + 0.035)))
        # Keep the soffit horizontal. Turn only the exposed eave rim upward.
        square(profile, 0.41, rim_losses=losses)

    for side in range(4):
        # A lightly raised frame and seam suggest the shallow false door.
        for tangent in (-0.174, 0.174):
            face_box(side, tangent, 0.358, 2.088, 0.022, 0.018, 0.440, 0.39)
        face_box(side, 0, 0.358, 2.528, 0.370, 0.018, 0.021, 0.39)

    square(((4.01, 0.36), (4.085, 0.36), (4.097, 0.34)), 0.35)
    crown = ((4.097, 0.133), (4.123, 0.149), (4.158, 0.144),
             (4.188, 0.112), (4.20, 0.072))
    solid([[(radius * cos(2 * pi * i / 20), radius * sin(2 * pi * i / 20), z)
            for i in range(20)] for z, radius in crown], 0.36)

    mesh = bpy.data.meshes.new("Jibosa granite")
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
    bpy.context.collection.objects.link(bpy.data.objects.new("Jibosa stone pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)

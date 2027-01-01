"""Build an original, metre-scale model of the relocated Jucheon pagoda."""

from pathlib import Path

import bpy
from mathutils import Vector, noise


ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/yeongwol-jucheon-pagoda.glb")
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Fractions along each side, with samples near the raised corner pilasters.
SAMPLES = (0.035, 0.08, 0.15, 0.21, 0.36, 0.43, 0.57, 0.64,
           0.79, 0.85, 0.92, 0.965)


def build():
    vertices, faces, tones = [], [], []

    def stone(profile, tone, *, pilasters=0, center_pier=False, broken_tip=0,
              cap_loss=()):
        """Join square rings with optional recessed faces and broken eave tips."""
        first = len(vertices)
        # The flatter cap needs fewer edge samples than roofs or pilasters.
        samples = (0.035, 0.15, 0.38, 0.62, 0.85, 0.965) if cap_loss else SAMPLES
        stride = len(CORNERS) * len(samples)
        for level, (z, span, lift) in enumerate(profile):
            # Setbacks along the two edges adjoining the parking-side corner.
            right_setback, rear_setback = cap_loss[level] if cap_loss else (0, 0)
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % len(CORNERS)]
                start = rear_setback / span if side == 2 else 0
                end = 1 - right_setback / span if side == 1 else 1
                for sample in samples:
                    fraction = start + (end - start) * sample
                    corner = side if fraction < 0.5 else (side + 1) % len(CORNERS)
                    towards_tip = abs(2 * fraction - 1)
                    # The shortened second roof retains uneven corner stubs.
                    break_factors = (1, 0.48, 0.78, 0.64)
                    cut = broken_tip * break_factors[corner] * towards_tip ** 6
                    x = (ax + (bx - ax) * fraction) * (span / 2 - cut)
                    y = (ay + (by - ay) * fraction) * (span / 2 - cut)
                    inset = pilasters if 0.20 < fraction < 0.80 else 0
                    if center_pier and 0.42 < fraction < 0.58:
                        inset = 0
                    point = Vector((x - (by - ay) * inset / 2,
                                    y + (bx - ax) * inset / 2, z))
                    vertex_z = z + lift * towards_tip ** 3
                    grain = noise.noise(point * 23)
                    mottling = noise.fractal(point * 5, 1, 2, 3)
                    vertices.append((point.x, point.y, vertex_z))
                    tones.append(tuple(component * (1 + 0.13 * mottling + 0.05 * grain)
                                       for component in tone))
        faces.append(tuple(reversed(range(first, first + stride))))
        for level in range(len(profile) - 1):
            lower = first + level * stride
            for index in range(stride):
                following = (index + 1) % stride
                faces.append((lower + index, lower + following,
                              lower + stride + following, lower + stride + index))
        last = len(vertices) - stride
        faces.append(tuple(range(last, last + stride)))

    def courses(tone, *levels, **details):
        stone([(z, span, 0) for z, span in levels], tone, **details)

    def roof(z, rise, seat, eave, shoulder, tone, *, lift, broken_tip=0):
        stone([(z, seat, 0),
               (z + rise * 0.15, seat, 0),
               (z + rise * 0.15, seat + (eave - seat) * 0.30, 0),
               (z + rise * 0.29, seat + (eave - seat) * 0.30, 0),
               (z + rise * 0.29, eave * 0.85, lift * 0.30),
               (z + rise * 0.47, eave, lift),
               (z + rise * 0.66, eave * 0.97, lift),
               (z + rise * 0.82, eave * 0.74, lift * 0.42),
               (z + rise, shoulder, 0)], tone, broken_tip=broken_tip)

    gray = (0.265, 0.253, 0.224)
    warm = (0.302, 0.233, 0.159)
    dark = (0.196, 0.183, 0.163)
    seam = (0.400, 0.386, 0.337)

    courses(gray, (0, 1.72), (0.08, 1.72), (0.21, 1.46), (0.24, 1.35))
    courses(seam, (0.24, 1.34), (0.29, 1.23))
    courses(gray, (0.29, 1.23), (0.47, 1.32), (0.55, 1.31), (0.61, 1.13),
            # Blender +X/+Y is GLB +X/-Z, behind the road-facing elevation.
            cap_loss=((0.25, 0.27), (0.34, 0.36), (0.34, 0.35), (0.24, 0.26)))
    courses(warm, (0.61, 0.75), (1.39, 0.74), pilasters=0.031, center_pier=True)
    courses(gray, (1.39, 0.80), (1.46, 0.90), (1.56, 1.18), (1.64, 1.24),
            (1.71, 1.09), (1.76, 0.79))

    courses(dark, (1.76, 0.63), (2.25, 0.61), pilasters=0.025)
    roof(2.25, 0.26, 0.65, 0.94, 0.54, gray, lift=0.070)
    courses(dark, (2.51, 0.44), (2.67, 0.43))
    roof(2.67, 0.24, 0.53, 0.70, 0.48, gray, lift=0.043, broken_tip=0.07)
    courses(dark, (2.91, 0.40), (3.00, 0.38))
    roof(3.00, 0.28, 0.52, 0.81, 0.39, warm, lift=0.067)
    courses(gray, (3.28, 0.33), (3.32, 0.30), (3.37, 0.21), (3.40, 0.12))

    mesh = bpy.data.meshes.new("Jucheon stone courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = colors
    for tone, datum in zip(tones, colors.data):
        datum.color = (*tone, 1)

    material = bpy.data.materials.new("Weathered stone")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = colors.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Jucheon stone pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)

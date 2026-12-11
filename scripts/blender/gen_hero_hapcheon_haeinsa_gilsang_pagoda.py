"""Generate the Haeinsa Gilsang Pagoda from published measurements in meters."""

from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector, noise

OUTPUT = (Path(__file__).resolve().parents[2] /
          "public/models/heroes/hapcheon-haeinsa-gilsang-pagoda.glb")
HEIGHT = 3.325
# Section heights (survey p. 246) and regularized spans (tables 3 and 4).
# Each roof tuple holds width, height, five soffit rises, radial step, eave
# thickness, corner lift, drip groove width/depth and central roof seat width.
STORIES = (
    (0.552, 0.511, 0.120, 0.008,
     (1.124, 0.334, (0.020, 0.025, 0.026, 0.025, 0.028), 0.029,
      0.049, 0.055, 0.045, 0.006, 0.535)),
    (0.445, 0.174, 0.077, 0.004,
     (0.905, 0.278, (0.020, 0.021, 0.022, 0.020, 0.022), 0.025,
      0.038, 0.055, 0.037, 0.005, 0.415)),
    (0.319, 0.125, 0.072, 0.004,
     (0.728, 0.259, (0.018, 0.017, 0.020, 0.021, 0.019), 0.019,
      0.034, 0.051, 0.027, 0.010, 0.287)),
)


def square_ring(z, width, lift=0):
    # Concentrate the upturn toward the outer corners.
    samples = (-1, -0.9, -0.75, -0.5, 0, 0.5, 0.75, 0.9)
    outline = ([(u, -1) for u in samples] + [(1, u) for u in samples] +
               [(-u, 1) for u in samples] + [(-1, -u) for u in samples])
    return [(x * width / 2, y * width / 2, z + lift * abs(x * y) ** 4)
            for x, y in outline]


def paneled_ring(z, width, corner, inset, center):
    # Two recessed fields on each plinth face and one on each story face.
    r = width / 2
    positions = [(-r, 0), (-r + corner - 0.008, 0), (-r + corner, inset)]
    if center:
        positions.extend(((-center / 2 - 0.007, inset), (-center / 2, 0),
                          (center / 2, 0), (center / 2 + 0.007, inset)))
    positions.extend(((r - corner, inset), (r - corner + 0.008, 0)))
    return ([(u, -r + d, z) for u, d in positions] +
            [(r - d, u, z) for u, d in positions] +
            [(-u, r - d, z) for u, d in positions] +
            [(-r + d, -u, z) for u, d in positions])


def roof_rings(bottom, body, spec):
    width, height, rises, step, fascia, lift, groove, depth, seat = spec
    z = bottom
    profile = []
    for i, rise in enumerate(rises):
        span = body + 0.030 + 2 * i * step
        profile.extend(((z, span, 0), (z + rise, span, 0)))
        z += rise
    # The drip groove rises into the underside, inside the eave edge.
    inner = width - 2 * (0.045 + groove)
    outer = width - 2 * 0.045
    profile.extend(((z, inner, lift * 0.75), (z + depth, inner, lift * 0.75),
                    (z + depth, outer, lift * 0.89), (z, outer, lift * 0.89),
                    (z, width, lift), (z + fascia, width - 0.013, lift),
                    (z + fascia + 0.035, width * 0.86, lift * 0.55),
                    (bottom + height - 0.04, seat + 0.13, lift * 0.09),
                    (bottom + height, seat, 0)))
    return [square_ring(*section) for section in profile]


def build():
    vertices, faces, colors = [], [], []

    def solid(rings, tone):
        count = len(rings[0])
        start = len(vertices)
        for ring in rings:
            for point in ring:
                sample = Vector(point)
                mottling = (noise.noise(sample * 8.0) * 0.050 +
                            noise.noise(sample * 24.0) * 0.026)
                value = tone + mottling
                vertices.append(point)
                colors.append((value * 1.03, value, value * 0.91, 1))
        faces.append(tuple(reversed(range(start, start + count))))
        for ring_index in range(len(rings) - 1):
            lower = start + ring_index * count
            upper = lower + count
            for i in range(count):
                j = (i + 1) % count
                faces.append((lower + i, lower + j, upper + j, upper + i))
        faces.append(tuple(range(len(vertices) - count, len(vertices))))

    def square(profile, tone):
        solid([square_ring(*section) for section in profile], tone)

    # The four foundation stones are represented by one square footprint.
    square(((0, 2.420), (0.109, 2.420), (0.125, 2.375)), 0.27)
    # Each plinth course has shallow carved panels. Caps meet the fields
    # without open masonry joints, as each course is cut from one stone.
    for z, width, cap, corner, center, inset, cap_start, top in (
        (0.125, 1.760, 1.815, 0.169, 0.210, 0.010, 0.509, 0.659),
        (0.659, 1.116, 1.297, 0.116, 0.129, 0.005, 0.976, 1.112),
    ):
        solid([paneled_ring(z, width, corner, inset, center),
               paneled_ring(cap_start, width - 0.008, corner, inset, center)], 0.34)
        seat = 1.116 if z < 0.2 else 0.688
        square(((cap_start, width), (cap_start + 0.020, cap - 0.067),
                (cap_start + 0.044, cap), (top - 0.049, cap - 0.013),
                (top - 0.032, seat + 0.040), (top, seat)), 0.36)

    z = 1.112
    for width, rise, corner, inset, roof in STORIES:
        solid([paneled_ring(z, width, corner, inset, 0),
               paneled_ring(z + rise, width - 0.004, corner, inset, 0)], 0.36)
        z += rise
        solid(roof_rings(z, width, roof), 0.30)
        z += roof[1]

    square(((z, 0.201), (z + 0.077, 0.238), (z + 0.086, 0.272),
            (z + 0.107, 0.272), (z + 0.107, 0.300), (z + 0.134, 0.300)), 0.32)
    # Simplified leaf-shaped replacement crown on a rounded collar.
    crown = ((2.927, 0.121), (2.947, 0.118), (2.978, 0.104),
             (3.008, 0.060), (3.050, 0.060), (3.102, 0.089),
             (3.169, 0.112), (3.226, 0.102), (3.271, 0.072),
             (3.303, 0.043), (HEIGHT, 0.007))
    solid([[(r * cos(tau * i / 24), r * sin(tau * i / 24) * 0.79, h)
            for i in range(24)] for h, r in crown], 0.34)

    mesh = bpy.data.meshes.new("Gilsang pagoda stonework")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    stone = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(stone.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = stone
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.93
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = stone.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Gilsang pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)

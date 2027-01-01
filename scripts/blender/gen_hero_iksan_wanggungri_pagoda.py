"""Build the Wanggung-ri stone pagoda in meters and export the Y-up landmark."""

import math
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = ROOT / "public/models/heroes/iksan-wanggungri-pagoda.glb"
EDGE_SEGMENTS = 16
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))

# Body base, roof drip edge, body width, roof width. Height is the
# heritage record's 8.5 m overall figure. Individual course sizes are estimates.
STORIES = (
    (1.18, 3.24, 3.16, 5.60),
    (3.45, 4.56, 2.72, 5.00),
    (4.75, 5.79, 2.36, 4.48),
    (5.96, 6.96, 2.04, 4.02),
    (7.11, 8.04, 1.72, 3.47),
)

vertices = []
faces = []
colors = []


def stone(seed, profile, tone, pilasters=None):
    """Build a closed stone course from (height, width, corner lift) sections."""
    start = len(vertices)
    ring_size = 4 * EDGE_SEGMENTS
    for height, width, corner_lift in profile:
        for side, (ax, ay) in enumerate(CORNERS):
            bx, by = CORNERS[(side + 1) % 4]
            for step in range(EDGE_SEGMENTS):
                fraction = step / EDGE_SEGMENTS
                u = 2 * fraction - 1
                x = width * (ax + fraction * (bx - ax)) / 2
                y = width * (ay + fraction * (by - ay)) / 2
                # Leave the shallow raised bands integral to the wall stone.
                if pilasters is not None:
                    on_pilaster = abs(u) >= 0.82 or any(abs(u - p) <= 0.09 for p in pilasters)
                    if on_pilaster:
                        x += 0.040 * (ay != by) * ax
                        y += 0.040 * (ax != bx) * ay
                shift = noise.noise(Vector((x * 6, y * 6, seed)), noise_basis='PERLIN_NEW')
                x += 0.012 * shift
                y += 0.012 * shift
                z = height + corner_lift * abs(u) ** 3 + 0.013 * shift
                vertices.append((x, y, z))
                broad = noise.noise(Vector((x * 1.4, y * 1.4, z * 2.1 + seed)))
                fine = noise.noise(Vector((x * 13, y * 13, z * 13 + seed)))
                value = tone + 0.13 * broad + 0.036 * fine
                colors.append((value * 1.22, value, value * 0.79, 1.0))

    faces.append(tuple(reversed(range(start, start + ring_size))))
    for index in range(len(profile) - 1):
        lower = start + index * ring_size
        upper = lower + ring_size
        for point in range(ring_size):
            following = (point + 1) % ring_size
            faces.append((lower + point, lower + following, upper + following, upper + point))
    end = start + (len(profile) - 1) * ring_size
    faces.append(tuple(range(end, end + ring_size)))


def squared_block(seed, bottom, top, width, tone, pilasters=None):
    height = top - bottom
    stone(seed, (
        (bottom, width - 0.05, 0),
        (bottom + 0.022, width, 0),
        (bottom + height * 0.35, width, 0),
        (bottom + height * 0.70, width, 0),
        (top - 0.022, width, 0),
        (top, width - 0.05, 0),
    ), tone, pilasters)


def build():
    squared_block(1, 0, 0.16, 5.31, 0.22)
    squared_block(2, 0.152, 1.03, 5.00, 0.26, (-0.34, 0.34))
    stone(3, ((1.00, 5.02, 0), (1.06, 5.19, 0), (1.09, 5.36, 0),
              (1.15, 5.36, 0), (1.19, 5.27, 0)), 0.29)

    for index, (bottom, drip, body, span) in enumerate(STORIES):
        squared_block(10 + index, bottom, drip - 0.38, body, 0.27,
                      (-0.32, 0.32) if index == 0 else ())
        # Each underside has three outward steps followed by a broad thin lip.
        first = body + 0.12
        second = first + (span - first) * 0.19
        third = first + (span - first) * 0.39
        stone(20 + index, (
            (drip - 0.46, first - 0.035, 0),
            (drip - 0.43, first, 0),
            (drip - 0.33, first, 0),
            (drip - 0.31, second, 0),
            (drip - 0.23, second, 0),
            (drip - 0.21, third, 0),
            (drip - 0.13, third, 0),
            (drip - 0.045, span, 0.085),
            (drip + 0.045, span, 0.085),
            (drip + 0.068, span - 0.12, 0.075),
            (drip + 0.16, body - 0.19, 0),
            (drip + 0.22, body - 0.36, 0),
        ), 0.23 + index * 0.007)

    stone(40, ((8.24, 0.62, 0), (8.28, 0.65, 0), (8.38, 0.55, 0),
               (8.44, 0.57, 0), (8.49, 0.39, 0)), 0.24)

    minimum = min(z for _, _, z in vertices)
    height = max(z for _, _, z in vertices) - minimum
    coordinates = [(x, y, (z - minimum) * 8.5 / height) for x, y, z in vertices]
    mesh = bpy.data.meshes.new("Pagoda masonry")
    mesh.from_pydata(coordinates, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="Stone color", type='BYTE_COLOR', domain='POINT')
    for datum, rgba in zip(color.data, colors):
        datum.color = rgba
    mesh.color_attributes.active_color = color

    material = bpy.data.materials.new("Weathered granite")
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.92
    attribute = material.node_tree.nodes.new('ShaderNodeVertexColor')
    attribute.layer_name = color.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    pagoda = bpy.data.objects.new("Five-story stone pagoda", mesh)
    bpy.context.collection.objects.link(pagoda)
    bpy.context.view_layer.objects.active = pagoda
    pagoda.select_set(True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format='GLB', export_yup=True,
                              export_materials='EXPORT', export_animations=False)

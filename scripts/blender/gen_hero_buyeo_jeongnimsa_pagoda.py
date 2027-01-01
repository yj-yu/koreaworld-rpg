"""Generate the present-day Jeongnimsa pagoda as an original Y-up GLB."""

from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/buyeo-jeongnimsa-pagoda.glb")
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
SEGMENTS = 12
# Roof drip elevation, body width, roof span. Individual sizes are estimates.
STORIES = (
    (3.57, 2.18, 4.04),
    (4.88, 1.69, 3.48),
    (6.05, 1.48, 3.01),
    (7.13, 1.28, 2.59),
    (8.00, 1.08, 2.18),
)


def build():
    vertices = []
    faces = []
    colors = []

    def stone(profile, tone, center=(0, 0), segments=SEGMENTS):
        """Add a closed stone with rings of (height, width, depth, corner lift)."""
        start = len(vertices)
        ring_size = 4 * segments
        for height, width, depth, lift in profile:
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for step in range(segments):
                    fraction = step / segments
                    x = center[0] + width * (ax + (bx - ax) * fraction) / 2
                    y = center[1] + depth * (ay + (by - ay) * fraction) / 2
                    z = height + lift * abs(2 * fraction - 1) ** 4
                    grain = noise.noise(Vector((x * 8, y * 8, z * 8)))
                    broad = noise.noise(Vector((x * 2, y * 2, z * 2)))
                    vertices.append((x + 0.009 * grain, y - 0.009 * grain, z))
                    shade = tone + 0.11 * broad + 0.038 * grain
                    colors.append((shade * 1.07, shade, shade * 0.88, 1))
        faces.append(tuple(reversed(range(start, start + ring_size))))
        for ring in range(len(profile) - 1):
            lower = start + ring * ring_size
            upper = lower + ring_size
            for point in range(ring_size):
                following = (point + 1) % ring_size
                faces.append((lower + point, lower + following,
                              upper + following, upper + point))
        end = start + (len(profile) - 1) * ring_size
        faces.append(tuple(range(end, end + ring_size)))

    def block(x, y, bottom, top, width, depth, tone):
        bevel = 0.022
        stone(((bottom, width - bevel, depth - bevel, 0),
               (bottom + bevel, width, depth, 0),
               (top - bevel, width, depth, 0),
               (top, width - bevel, depth - bevel, 0)), tone, (x, y), segments=5)

    def course(bottom, top, span, tone, stagger):
        # Slab joints run across the base. Successive courses shift their seams.
        edges = (-span / 2, -span / 6 + stagger, span / 6 + stagger, span / 2)
        for index, (left, right) in enumerate(zip(edges, edges[1:])):
            block((left + right) / 2, 0, bottom, top,
                  right - left - 0.012, span, tone + 0.013 * index)

    course(0, 0.33, 3.91, 0.36, 0)
    course(0.32, 0.63, 3.49, 0.38, -0.13)
    course(0.62, 1.05, 2.91, 0.29, 0.15)
    course(1.04, 1.30, 3.15, 0.39, 0)

    # The four gently swollen pillars frame recessed pairs of first-story slabs.
    for sx, sy in CORNERS:
        stone(((1.29, 0.46, 0.46, 0), (1.33, 0.53, 0.53, 0),
               (2.02, 0.57, 0.57, 0), (2.67, 0.54, 0.54, 0),
               (3.06, 0.48, 0.48, 0)), 0.39, (sx * 0.80, sy * 0.80))
    block(0, 0, 1.29, 3.09, 1.66, 1.66, 0.28)
    for side in (-1, 1):
        for offset in (-0.28, 0.28):
            block(offset, side * 0.85, 1.30, 3.08, 0.55, 0.24, 0.34)
            block(side * 0.85, offset, 1.30, 3.08, 0.24, 0.55, 0.35)

    for index, (drip, body, span) in enumerate(STORIES):
        scale = span / STORIES[0][2]
        if index:
            bottom = STORIES[index - 1][0] + 0.20 * STORIES[index - 1][2] / STORIES[0][2]
            mid = bottom + (drip - 0.39 * scale - bottom) * 0.43
            course(bottom, mid, body - 0.08, 0.28, -0.08)
            course(mid - 0.01, drip - 0.37 * scale, body, 0.32, 0.09)
        # Deep underside slopes meet a much thinner, raised outer drip edge.
        roof = ((-0.51, body, 0), (-0.33, body + 0.28 * scale, 0),
                (-0.27, span * 0.71, 0.02), (-0.13, span * 0.77, 0.04),
                (-0.09, span * 0.993, 0.12), (0.02, span, 0.14),
                (0.07, span * 0.98, 0.13), (0.13, span * 0.76, 0.05),
                (0.21, body + 0.05 * scale, 0))
        stone(tuple((drip + rise * scale, width, width, lift * scale)
                    for rise, width, lift in roof), 0.34 + 0.012 * index)

    # The surviving finial base is only a low, weathered remnant.
    stone(((8.106, 0.58, 0.56, 0), (8.15, 0.55, 0.53, 0),
           (8.25, 0.40, 0.37, 0), (8.30, 0.21, 0.19, 0)),
          0.40, (-0.026, 0.018))

    mesh = bpy.data.meshes.new("Jointed stone masonry")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors_attribute = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(colors_attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = colors_attribute

    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.93
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors_attribute.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new("Jeongnimsa five-story stone pagoda", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)

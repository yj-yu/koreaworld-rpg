"""Build Geumsansa's five-story granite pagoda from original geometry."""

from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/gimje-geumsansa-pagoda.glb")
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Visual estimates in meters. The 7.2 m total follows the AKS entry.
STORIES = (
    (2.65, 1.69, 2.89),
    (3.49, 1.39, 2.50),
    (4.23, 1.25, 2.23),
    (4.89, 1.11, 1.99),
    (5.49, 0.97, 1.74),
)


def build():
    vertices, faces, colors = [], [], []

    def solid(rings, tone, smooth=False):
        start = len(vertices)
        size = len(rings[0])
        for ring in rings:
            for x, y, z in ring:
                point = Vector((x, y, z))
                grain = noise.noise(point * 13)
                mottling = noise.noise(point * 2.8)
                vertices.append((x + 0.008 * grain, y - 0.006 * grain, z))
                shade = tone + 0.075 * mottling + 0.037 * grain
                colors.append((shade * 1.06, shade, shade * 0.89, 1))
        faces.append((tuple(reversed(range(start, start + size))), False))
        for level in range(len(rings) - 1):
            lower = start + level * size
            for point in range(size):
                following = (point + 1) % size
                faces.append(((lower + point, lower + following,
                               lower + size + following, lower + size + point), smooth))
        end = start + (len(rings) - 1) * size
        faces.append((tuple(range(end, end + size)), False))

    def square(profile, tone, center=(0, 0), depth_ratio=1, segments=8, joint=None):
        rings = []
        for z, width, lift in profile:
            ring = []
            for index, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(index + 1) % 4]
                for step in range(segments):
                    fraction = step / segments
                    x = center[0] + width * (ax + (bx - ax) * fraction) / 2
                    y = center[1] + width * depth_ratio * (ay + (by - ay) * fraction) / 2
                    ring.append((x, y, z + lift * (2 * fraction - 1) ** 2))
            rings.append(ring)
        if joint is None:
            solid(rings, tone)
            return

        # Clip each course against the same joint plane. Closing the clipped
        # perimeter gives each stone its own masonry face inside the joint.
        for side in (-1, 1):
            cut = joint + side * 0.006
            stone = []
            for ring in rings:
                clipped = []
                for start, end in zip(ring, ring[1:] + ring[:1]):
                    start_inside = side * (start[0] - cut) >= 0
                    end_inside = side * (end[0] - cut) >= 0
                    if start_inside:
                        clipped.append(start)
                    if start_inside != end_inside:
                        fraction = (cut - start[0]) / (end[0] - start[0])
                        clipped.append((cut, start[1] + fraction * (end[1] - start[1]),
                                        start[2] + fraction * (end[2] - start[2])))
                stone.append(clipped)
            solid(stone, tone + side * 0.012)

    def slab(bottom, top, width, tone, center=(0, 0), depth_ratio=1):
        bevel = min(0.026, (top - bottom) / 4)
        square(((bottom, width - bevel, 0), (bottom + bevel, width, 0),
                (top - bevel, width, 0), (top, width - bevel, 0)),
               tone, center, depth_ratio, segments=4)

    def jointed_course(bottom, top, width, divisions, tone):
        # Break the perimeter into long footing and cover stones.
        span = width / divisions
        depth = span * 0.70
        slab(bottom + 0.004, top - 0.004, width - 2 * depth + 0.045, tone - 0.012)
        for side in (-1, 1):
            for index in range(divisions):
                offset = -width / 2 + (index + 0.5) * span
                slab(bottom, top, span - 0.009, tone + index * 0.013,
                     (offset, side * (width - depth) / 2), depth / span)
            for index in range(divisions):
                length = (width - depth * 2) / divisions
                offset = -width / 2 + depth + (index + 0.5) * length
                slab(bottom, top, depth - 0.009, tone + index * 0.012,
                     (side * (width - depth) / 2, offset), (length - 0.010) / depth)

    def paneled_body(bottom, top, width, pillar, center_post=False):
        slab(bottom, top, width - 0.086, 0.46)
        for sx, sy in CORNERS:
            offset = (width - pillar) / 2
            slab(bottom, top, pillar, 0.42, (sx * offset, sy * offset))
        if center_post:
            face = width / 2 - pillar / 2
            for side in (-1, 1):
                slab(bottom, top, pillar, 0.43, (0, side * face))
                slab(bottom, top, pillar, 0.43, (side * face, 0))

    jointed_course(0, 0.26, 3.47, 3, 0.37)
    jointed_course(0.26, 0.40, 3.53, 3, 0.40)
    paneled_body(0.40, 0.54, 3.04, 0.26, center_post=True)
    jointed_course(0.54, 0.69, 3.39, 3, 0.41)
    jointed_course(0.69, 0.78, 2.99, 3, 0.41)
    paneled_body(0.78, 1.62, 2.92, 0.30, center_post=True)
    jointed_course(1.62, 1.77, 3.55, 3, 0.40)
    jointed_course(1.77, 1.87, 2.08, 2, 0.42)

    bottom = 1.87
    for index, (drip, body, span) in enumerate(STORIES):
        scale = span / STORIES[0][2]
        seat = drip - 0.23 * scale
        if index == 0:
            paneled_body(bottom, seat, body, 0.28)
        else:
            # Upper body stones have integral corner pilasters. Fold the face
            # inward between the wide corner bands on each side.
            rings = []
            for z in (bottom, seat):
                ring = []
                for side, (ax, ay) in enumerate(CORNERS):
                    bx, by = CORNERS[(side + 1) % 4]
                    for fraction, setback in ((0, 0), (0.17, 0), (0.17, 0.032),
                                              (0.83, 0.032), (0.83, 0)):
                        x = body * (ax + (bx - ax) * fraction) / 2
                        y = body * (ay + (by - ay) * fraction) / 2
                        ring.append((x - (by - ay) * setback / 2,
                                     y + (bx - ax) * setback / 2, z))
                rings.append(ring)
            solid(rings, 0.45)
        # Three low corbel courses precede the flared, corner-lifted eave.
        profile = ((seat, body + 0.08 * scale, 0),
                   (seat + 0.05 * scale, body + 0.08 * scale, 0),
                   (seat + 0.05 * scale, body + 0.23 * scale, 0),
                   (seat + 0.10 * scale, body + 0.23 * scale, 0),
                   (seat + 0.10 * scale, body + 0.38 * scale, 0),
                   (seat + 0.15 * scale, body + 0.38 * scale, 0),
                   (drip, span, 0.12 * scale),
                   (drip + 0.10 * scale, span, 0.15 * scale),
                   (drip + 0.14 * scale, span * 0.87, 0.10 * scale),
                   (drip + 0.24 * scale, body + 0.12 * scale, 0),
                   (drip + 0.32 * scale, body + 0.09 * scale, 0))
        if index == 0:
            # The west eave joint sits left of center in the reference view.
            square(profile, 0.42, segments=4, joint=-0.40)
        else:
            square(profile, 0.42 - 0.008 * index)
        bottom = profile[-1][0] - 0.012

    # The crown's square support reads as a sixth roof at a distance.
    paneled_body(5.67, 5.98, 0.88, 0.17)
    square(((5.98, 0.90, 0), (6.04, 1.35, 0.038),
            (6.14, 1.38, 0.042), (6.18, 0.99, 0)), 0.38)
    finial = ((6.15, 0.31, 0), (6.26, 0.32, 0.02), (6.40, 0.33, 0.029),
              (6.52, 0.27, 0.023), (6.60, 0.19, 0.012), (6.65, 0.15, 0),
              (6.72, 0.12, 0), (6.75, 0.16, 0), (6.80, 0.16, 0),
              (6.84, 0.105, 0), (6.91, 0.10, 0), (6.95, 0.14, 0),
              (7.02, 0.13, 0), (7.10, 0.08, 0), (7.20, 0.012, 0))
    rings = []
    for z, radius, fluting in finial:
        ring = []
        for index in range(64):
            angle = 2 * pi * index / 64
            r = radius + fluting * cos(16 * angle)
            ring.append((r * cos(angle), r * sin(angle), z))
        rings.append(ring)
    solid(rings, 0.34, smooth=True)

    mesh = bpy.data.meshes.new("Geumsansa granite masonry")
    mesh.from_pydata(vertices, [], [indices for indices, _ in faces])
    mesh.update()
    for polygon, (_, smooth) in zip(mesh.polygons, faces):
        polygon.use_smooth = smooth
    attribute = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.91
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = attribute.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Geumsansa five-story pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)

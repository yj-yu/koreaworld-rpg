"""Build the Hyangseongsa pagoda as original meters-scale stone geometry."""

from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/sokcho-hyangseongsa-pagoda.glb")
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Mean opposing edges of the exposed foundation stones in survey A-07.
FOOTING_WIDTH = (3.341 + 3.299) / 2
FOOTING_DEPTH = (3.297 + 3.273) / 2
# Body bottom, roof seat, roof top, body width and eave span in meters.
# Eave spans round the two axes in the 2018 survey sheets A-14 through A-16
# to a nominal square. Course heights and body widths are visual estimates.
# The KHS designation record gives the retained overall height of 4.33 m.
STORIES = (
    (1.95, 2.79, 3.24, 1.10, 1.84),
    (3.24, 3.52, 3.86, 0.91, 1.63),
    (3.86, 4.09, 4.33, 0.76, 1.40),
)


def build():
    vertices, faces, colors = [], [], []

    def block(profile, tone, center=(0, 0), size=(1, 1), paneled=False, quadrant=None):
        start = len(vertices)
        for z, width in profile:
            cx, cy = center
            if quadrant:
                cx, cy = (sign * (width / 2 + 0.006) for sign in quadrant)
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                if paneled:
                    samples = ((0, 0), (0.17, 0), (0.17, 0.021),
                               (0.33, 0.021), (0.50, 0.021), (0.67, 0.021),
                               (0.83, 0.021), (0.83, 0))
                else:
                    samples = tuple((step / 8, 0) for step in range(8))
                for fraction, recess in samples:
                    x = (ax + (bx - ax) * fraction) * width / 2
                    y = (ay + (by - ay) * fraction) * width / 2
                    x = cx + size[0] * x - (by - ay) * recess / 2
                    y = cy + size[1] * y + (bx - ax) * recess / 2
                    point = Vector((x, y, z))
                    patina = noise.fractal(point * 5.5, 1.0, 2.0, 3)
                    shade = tone + 0.075 * patina + 0.025 * noise.noise(point * 33)
                    vertices.append((x, y, z))
                    colors.append((shade * 1.05, shade, shade * 0.92, 1))
        stride = 32
        faces.append(tuple(reversed(range(start, start + stride))))
        for level in range(len(profile) - 1):
            lower = start + level * stride
            for point in range(stride):
                following = (point + 1) % stride
                faces.append((lower + point, lower + following,
                              lower + stride + following, lower + stride + point))
        end = start + (len(profile) - 1) * stride
        faces.append(tuple(range(end, end + stride)))

    def slab(bottom, top, width, tone, center=(0, 0), size=(1, 1)):
        bevel = min(0.035, (top - bottom) * 0.18 / width)
        block(((bottom, width * (1 - bevel)), (bottom + 0.015, width),
               (top - 0.015, width), (top, width * (1 - bevel))), tone, center, size)

    def masonry(bottom, top, width, divisions, tone, depth_scale=1):
        # Long facing blocks surround a recessed core. The clear seams are
        # slightly exaggerated so the construction reads at game distance.
        def course_block(span, shade, center=(0, 0), size=(1, 1)):
            slab(bottom, top, span, shade, (center[0], center[1] * depth_scale),
                 (size[0], size[1] * depth_scale))

        depth = width * 0.19
        course_block(width - 2 * depth + 0.022, tone - 0.035)
        for side in (-1, 1):
            for index, (left, right) in enumerate(zip(divisions, divisions[1:])):
                course_block(1, tone + 0.022 * index,
                             (width * (left + right) / 2, side * (width - depth) / 2),
                             (width * (right - left) - 0.010, depth))
            course_block(1, tone + 0.012, (side * (width - depth) / 2, 0),
                         (depth, width - 2 * depth - 0.012))

    masonry(0, 0.14, FOOTING_WIDTH, (-0.5, -0.13, 0.18, 0.5), 0.34,
            depth_scale=FOOTING_DEPTH / FOOTING_WIDTH)
    masonry(0.14, 0.35, 3.19, (-0.5, 0.02, 0.5), 0.36)
    masonry(0.35, 0.60, 3.17, (-0.5, -0.22, 0.03, 0.5), 0.38)
    # The lower cover slopes up to the tall upper pedestal. Its four exposed
    # quadrants leave narrow joints along the midlines.
    for corner in CORNERS:
        block(((0.60, 1.565), (0.63, 1.61), (0.72, 1.58),
               (0.86, 1.32)), 0.39, quadrant=corner)
    slab(0.71, 0.89, 2.48, 0.39)

    masonry(0.86, 1.77, 2.44, (-0.5, -0.21, 0.21, 0.5), 0.41)
    slab(1.77, 1.83, 2.67, 0.40)
    masonry(1.83, 1.95, 2.88, (-0.5, 0.0, 0.5), 0.39)

    for index, (bottom, seat, top, body, eave) in enumerate(STORIES):
        tone = 0.40 - index * 0.012
        block(((bottom, body), (seat, body)), tone + 0.017, paneled=True)
        rise = top - seat
        support = body + 0.04
        shoulder = eave * 0.87
        # Five horizontal soffit steps, a straight eave, and a shallow hip.
        profile = []
        for step in range(5):
            width = support + (shoulder - support) * step / 4
            profile.extend(((seat + rise * 0.47 * step / 5, width),
                            (seat + rise * 0.47 * (step + 1) / 5, width)))
        upper_body = STORIES[index + 1][3] if index < 2 else 0.43
        lower_ledge = upper_body + 0.09
        upper_ledge = upper_body + 0.025
        profile.extend(((seat + rise * 0.57, eave),
                        (seat + rise * 0.71, eave),
                        (seat + rise * 0.77, eave * 0.96),
                        (top - rise * 0.14, lower_ledge)))
        # The upper ledges carry the next body. The third roof ends in the
        # low central stone seat visible in the reference.
        profile.extend(((top - rise * 0.09, lower_ledge),
                        (top - rise * 0.09, upper_ledge),
                        (top, upper_ledge)))
        block(profile, tone)

    mesh = bpy.data.meshes.new("Hyangseongsa granite blocks")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute

    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.91
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = attribute.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Hyangseongsa stone pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)

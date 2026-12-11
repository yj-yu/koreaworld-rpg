"""Build the Tamni-ri stone pagoda from original procedural masonry."""

from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/uiseong-tamni-pagoda.glb")
# Roof seat, roof top, body span and eave span in meters. The course
# dimensions are visual estimates. County and AKS publish 9.6 m overall.
STORIES = (
    (3.10, 4.36, 2.65, 3.96),
    (4.66, 5.75, 2.30, 3.53),
    (6.00, 7.02, 1.98, 3.12),
    (7.22, 8.17, 1.71, 2.75),
    (8.35, 9.19, 1.44, 2.42),
)
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))


def build():
    vertices, faces, colors = [], [], []

    def stone(profile, tone, center=(0, 0), scale=(1, 1), samples=4):
        start = len(vertices)
        stride = 4 * samples
        for height, span, lift in profile:
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for sample in range(samples):
                    t = sample / samples
                    x = center[0] + (ax + (bx - ax) * t) * span * scale[0] / 2
                    y = center[1] + (ay + (by - ay) * t) * span * scale[1] / 2
                    z = height + lift * abs(2 * t - 1) ** 4
                    point = Vector((x, y, z))
                    shade = tone + 0.11 * noise.fractal(point * 4, 1.0, 2.0, 3)
                    shade += 0.035 * noise.noise(point * 27)
                    vertices.append((x, y, z))
                    colors.append((shade * 1.08, shade, shade * 0.90, 1))
        faces.append(tuple(reversed(range(start, start + stride))))
        for level in range(len(profile) - 1):
            lower = start + level * stride
            for point in range(stride):
                nxt = (point + 1) % stride
                faces.append((lower + point, lower + nxt,
                              lower + stride + nxt, lower + stride + point))
        end = start + (len(profile) - 1) * stride
        faces.append(tuple(range(end, end + stride)))

    def block(bottom, top, width, depth, tone, center=(0, 0)):
        bevel = min(0.025, (top - bottom) / 6)
        stone(((bottom, 0.988, 0), (bottom + bevel, 1, 0),
               (top - bevel, 1, 0), (top, 0.988, 0)),
              tone, center, (width, depth))

    block(0, 0.13, 5.02, 5.02, 0.34)
    block(0.13, 0.87, 4.25, 4.25, 0.29)
    # One low stylobate with exposed facing joints beneath the capstones.
    for side in (-1, 1):
        for index, (left, right) in enumerate(zip((-2.42, -1.01, 0.34, 1.48),
                                                  (-1.01, 0.34, 1.48, 2.42))):
            tone = (0.35, 0.42, 0.32, 0.39)[index]
            block(0.10, 0.87, right - left - 0.019, 0.35, tone,
                  ((left + right) / 2, side * 2.25))
        for index in range(3):
            block(0.10, 0.87, 0.35, 1.36, (0.39, 0.34, 0.40)[index],
                  (side * 2.25, (index - 1) * 1.38))
    for x, y in CORNERS:
        block(0.87, 1.04, 2.51, 2.51, 0.43, (1.26 * x, 1.26 * y))

    # The south opening is a real recess with a stone sill, jambs and lintel.
    # Blender -Y becomes the exported +Z front.
    block(1.04, 2.90, 2.13, 0.36, 0.34, (0, 0.98))
    for side in (-1, 1):
        for offset in (-0.55, 0.55):
            block(1.04, 2.90, 0.88, 1.09, 0.38 + offset * 0.03,
                  (side * 0.66, offset))
        block(1.20, 2.60, 0.15, 0.20, 0.52, (side * 0.52, -1.10))
    block(1.04, 1.20, 1.44, 0.50, 0.45, (0, -1.02))
    block(2.60, 2.90, 1.95, 0.40, 0.42, (0, -0.98))
    block(2.60, 2.72, 1.19, 0.20, 0.51, (0, -1.10))
    block(1.20, 2.60, 1.29, 0.25, 0.24, (0, -0.18))

    for x, y in CORNERS:
        stone(((1.04, 0.39, 0), (1.54, 0.41, 0), (2.43, 0.36, 0),
               (2.90, 0.33, 0)), 0.47, (1.12 * x, 1.12 * y))
        block(2.87, 3.00, 0.49, 0.49, 0.42, (1.12 * x, 1.12 * y))
    block(2.90, 3.01, 2.66, 2.66, 0.36)
    block(3.01, 3.10, 2.81, 2.81, 0.41)

    for index, (seat, top, body, eave) in enumerate(STORIES):
        tone = 0.41 - index * 0.012
        if index:
            bottom = STORIES[index - 1][1]
            block(bottom, seat, body - 0.055, body - 0.055, tone - 0.055)
            for x, y in CORNERS:
                offset = (body - 0.21) / 2
                block(bottom, seat, 0.21, 0.21, tone, (offset * x, offset * y))
            for side in (-1, 1):
                offset = body / 2 - 0.08
                block(bottom, seat, 0.23, 0.16, tone, (0, side * offset))
                block(bottom, seat, 0.16, 0.23, tone, (side * offset, 0))

        rise = top - seat
        # The stepped soffit has five projecting courses. Six receding
        # courses above the eave reproduce the brick-pagoda roof profile.
        profile = []
        for step in range(5):
            span = body + 0.09 + (eave * 0.93 - body - 0.09) * step / 4
            lift = 0.041 * step / 4
            profile.extend(((seat + rise * 0.46 * step / 5, span, lift),
                            (seat + rise * 0.46 * (step + 1) / 5, span, lift)))
        upper_span = STORIES[index + 1][2] if index < 4 else 0.73
        for step in range(6):
            span = eave + (upper_span - eave) * step / 5
            lift = 0.075 * (1 - step / 5)
            profile.extend(((seat + rise * (0.46 + 0.54 * step / 6), span, lift),
                            (seat + rise * (0.46 + 0.54 * (step + 1) / 6), span, lift)))
        stone(profile, tone, samples=12)

    # Surviving finial base and the flat cap visible in the 2021 oblique.
    stone(((9.19, 0.61, 0), (9.28, 0.63, 0), (9.45, 0.45, 0.015),
           (9.53, 0.39, 0)), 0.42, (-0.03, 0.01), (1, 0.84))
    block(9.50, 9.60, 0.71, 0.68, 0.48, (-0.03, 0.01))

    mesh = bpy.data.meshes.new("Tamni stone courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Tuff", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute

    material = bpy.data.materials.new("Weathered tuff")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.93
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Tamni-ri pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)

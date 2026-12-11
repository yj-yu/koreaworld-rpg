"""Generate the Hyangsan-ri pagoda from original profile and relief geometry."""

from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (
    Path(__file__).resolve().parents[2]
    / "public/models/heroes/danyang-hyangsan-pagoda.glb"
)
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))


def build():
    vertices, faces, colors = [], [], []

    def stone(rings, tone):
        start = len(vertices)
        sides = len(rings[0])
        for ring in rings:
            for point in ring:
                x, y, z = point
                grain = noise.fractal(Vector(point) * 5, 1.1, 2, 3) * 0.12
                moss = max(0, noise.noise(Vector((x, y, z * 0.48)) * 3) - 0.17)
                shade = tone + grain - moss * 0.29
                vertices.append(point)
                colors.append((shade * 1.09, shade * 1.02, shade * 0.89, 1))
        faces.append(tuple(reversed(range(start, start + sides))))
        for band in range(len(rings) - 1):
            lower = start + band * sides
            for side in range(sides):
                next_side = (side + 1) % sides
                faces.append((lower + side, lower + next_side,
                              lower + sides + next_side, lower + sides + side))
        end = start + (len(rings) - 1) * sides
        faces.append(tuple(range(end, end + sides)))

    def square(profile, tone, center=(0, 0), aspect=(1, 1), samples=6):
        rings = []
        for z, span, lift in profile:
            ring = []
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for sample in range(samples):
                    t = sample / samples
                    x = center[0] + (ax + (bx - ax) * t) * span * aspect[0] / 2
                    y = center[1] + (ay + (by - ay) * t) * span * aspect[1] / 2
                    ring.append((x, y, z + lift * abs(2 * t - 1) ** 4))
            rings.append(ring)
        stone(rings, tone)

    def block(low, high, width, depth, tone, center=(0, 0), edge=0.006):
        inset = min(edge, (high - low) / 4)
        scale = 1 - 2 * inset / min(width, depth)
        square(((low, scale, 0), (low + inset, 1, 0),
                (high - inset, 1, 0), (high, scale, 0)),
               tone, center, (width, depth))

    def panelled_band(low, high, span, pilaster, split_center=False):
        # Face slabs are represented with joints and raised corner/center strips.
        block(low, high, span - 0.05, span - 0.05, 0.31)
        for x, y in CORNERS:
            offset = (span - pilaster) / 2
            block(low, high, pilaster, pilaster, 0.38, (x * offset, y * offset))
        for sign in (-1, 1):
            for swap_axes in (False, True):
                # Upper tier: two slabs per face meet down the central pilaster.
                joint = 0.004 if split_center else 0
                strips = ((0, pilaster),)
                if split_center:
                    offset = (pilaster + joint) / 4
                    width = (pilaster - joint) / 2
                    strips = ((-offset, width), (offset, width))
                for center, width in strips:
                    xy = (center, sign * (span / 2 - 0.025))
                    size = (width, 0.05)
                    if swap_axes:
                        xy, size = xy[::-1], size[::-1]
                    block(low, high, *size, 0.38, xy, edge=0.002)

    block(0, 0.075, 2.30, 2.30, 0.34)
    panelled_band(0.075, 0.35, 2.01, 0.19)
    square(((0.35, 2.01, 0), (0.36, 2.19, 0), (0.46, 2.19, 0),
            (0.48, 2.16, 0), (0.52, 1.78, 0), (0.57, 1.70, 0)), 0.40)
    panelled_band(0.57, 1.32, 1.64, 0.20, split_center=True)
    square(((1.32, 1.70, 0), (1.39, 1.70, 0), (1.40, 1.92, 0),
            (1.49, 1.92, 0), (1.51, 1.87, 0), (1.56, 1.04, 0),
            (1.59, 1.00, 0), (1.61, 0.96, 0)), 0.41)

    stories = (
        # Body bottom, soffit bottom, roof top, body span, eave span, top seat span.
        (1.61, 2.26, 2.60, 0.94, 1.47, 0.82),
        (2.60, 2.82, 3.09, 0.74, 1.31, 0.71),
        (3.09, 3.30, 3.55, 0.64, 1.16, 0.44),
    )
    for bottom, soffit, top, body, eave, seat in stories:
        block(bottom, soffit, body - 0.029, body - 0.029, 0.38)
        for x, y in CORNERS:
            offset = (body - 0.125) / 2
            block(bottom, soffit, 0.125, 0.125, 0.41, (x * offset, y * offset))

        # Four soffit courses under one sloped roof stone. The two small
        # upper steps seat the next body, while only the eave corners lift.
        profile = []
        course_height = (top - soffit) * 0.43 / 4
        for course in range(4):
            span = body + (eave * 0.91 - body) * course / 3
            z = soffit + course * course_height
            profile.extend(((z, span, 0), (z + course_height, span, 0)))
        lip = soffit + 4 * course_height
        profile.extend(((lip, eave - 0.023, 0.026), (lip + 0.017, eave, 0.036),
                        (lip + 0.062, eave - 0.015, 0.042),
                        (top - 0.055, seat + 0.047, 0),
                        (top - 0.030, seat + 0.047, 0),
                        (top - 0.030, seat, 0), (top, seat, 0)))
        square(profile, 0.41, samples=14)

    # The AKS records a 26 x 40 cm double framed false door in low relief.
    # Blender -Y becomes +Z. The depth and spacing of the two mouldings
    # are estimates. Both leaves sit over the solid first-story body.
    door_bottom = 1.66
    block(door_bottom + 0.018, door_bottom + 0.380, 0.111, 0.006, 0.384,
          (-0.0575, -0.456))
    block(door_bottom + 0.018, door_bottom + 0.380, 0.111, 0.006, 0.384,
          (0.0575, -0.456))
    for width, height, line in ((0.26, 0.40, 0.008), (0.237, 0.377, 0.005)):
        low = door_bottom + (0.40 - height) / 2
        for edge in (-1, 1):
            block(low, low + height, line, 0.008, 0.41,
                  (edge * (width - line) / 2, -0.457), edge=0.001)
        for edge_z in (low, low + height - line):
            block(edge_z, edge_z + line, width - 2 * line, 0.008, 0.41,
                  (0, -0.457), edge=0.001)

    square(((3.55, 0.37, 0), (3.64, 0.35, 0), (3.66, 0.29, 0)), 0.37)
    for profile in (
        ((3.66, 0.11), (3.69, 0.15), (3.75, 0.143), (3.79, 0.086)),
        ((3.79, 0.09), (3.81, 0.137), (3.86, 0.126), (3.88, 0.063)),
        ((3.88, 0.065), (3.92, 0.074), (3.99, 0.079), (4.03, 0.037),
         (4.05, 0.014)),
    ):
        rings = []
        for z, radius in profile:
            ring = []
            for side in range(24):
                angle = side * pi / 12
                rough_radius = radius * (1 + 0.046 * sin(7 * angle + 10 * z))
                ring.append((rough_radius * cos(angle) - 0.016,
                             rough_radius * sin(angle), z))
            rings.append(ring)
        stone(rings, 0.37)

    mesh = bpy.data.meshes.new("Hyangsan stone courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(attribute.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = attribute

    material = bpy.data.materials.new("Weathered stone")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.94
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Hyangsan-ri pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)

"""Build the 1997 Bugang passenger building and review the exported GLB."""

import math
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "sejong-bugang-station"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
BRICK = (.30, .103, .067)
MORTAR = (.47, .34, .28)
STONE = (.37, .33, .28)
CAP = (.62, .57, .48)
SALMON = (.65, .36, .28)
GLASS = (.031, .075, .080)
FRAME = (.58, .56, .46)
METAL = (.24, .24, .22)

vertices, faces, colors = [], [], []
random = Random(1997)


def mesh(points, polygons, color):
    start = len(vertices)
    vertices.extend(points)
    faces.extend(tuple(start + i for i in face) for face in polygons)
    colors.extend([(*color, 1)] * len(points))


def wedge(x0, x1, y0, y1, base, z0, z1, color):
    mesh(
        [(x0, y0, base), (x1, y0, base), (x1, y1, base), (x0, y1, base),
         (x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)],
        [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
         (2, 3, 7, 6), (3, 0, 4, 7)], color,
    )


def box(x0, x1, y0, y1, z0, z1, color):
    wedge(x0, x1, y0, y1, z0, z1, z1, color)


def brick_face(x0, x1, y, z0, z1, soldier=False):
    """Lay original running bond or upright header courses on a front plane."""
    width, height = (.080, .24) if soldier else (.216, .075)
    for row in range(math.floor(z0 / height), math.ceil(z1 / height)):
        low = max(z0, row * height + .004)
        high = min(z1, (row + 1) * height - .004)
        if high <= low:
            continue
        offset = width / 2 * (row % 2) if not soldier else 0
        first = math.floor((x0 - offset) / width)
        last = math.ceil((x1 - offset) / width)
        for col in range(first, last):
            left = max(x0, col * width + offset + .004)
            right = min(x1, (col + 1) * width + offset - .004)
            if right <= left:
                continue
            tone = random.uniform(.78, 1.17)
            mesh([(left, y, low), (right, y, low), (right, y, high), (left, y, high)],
                 [(0, 1, 2, 3)], tuple(channel * tone for channel in BRICK))


def wall_patch(x0, x1, front, z0, z1, soldier=False):
    box(x0, x1, front, front + .26, z0, z1, MORTAR)
    brick_face(x0, x1, front - .002, z0, z1, soldier)


def opening(x0, x1, front, z0, z1, columns, rows, frame=FRAME):
    y = front + .115
    box(x0, x1, y + .045, y + .075, z0, z1, GLASS)
    for line in range(columns + 1):
        x = x0 + (x1 - x0) * line / columns
        box(x - .022, x + .022, y, y + .047, z0, z1, frame)
    for line in range(rows + 1):
        z = z0 + (z1 - z0) * line / rows
        box(x0, x1, y, y + .047, z - .021, z + .021, frame)


def block(x0, x1, front, rear, top, openings):
    box(x0, x1, front, rear, .03, .72, BRICK)
    box(x0, x0 + .25, front + .26, rear, .72, top, BRICK)
    box(x1 - .25, x1, front + .26, rear, .72, top, BRICK)
    box(x0 + .25, x1 - .25, rear - .25, rear, .72, top, BRICK)
    cursor = x0
    band = top - .79
    for left, right, sill, head, columns, rows in openings:
        wall_patch(cursor, left, front, .72, band)
        if sill > .72:
            wall_patch(left, right, front, .72, sill)
        wall_patch(left, right, front, head, band)
        opening(left, right, front, sill, head, columns, rows)
        cursor = right
    wall_patch(cursor, x1, front, .72, band)
    for bottom in (band, top - .39):
        wall_patch(x0 - .028, x1 + .028, front - .035, bottom, bottom + .31, True)
    box(x0, x1, front, front + .26, band + .31, top - .39, BRICK)
    box(x0 - .08, x1 + .08, front - .11, rear + .09, top - .08, top + .045, CAP)


def handrail(points, y):
    for x, z in points:
        box(x - .023, x + .023, y - .025, y + .025, z - .64, z, METAL)
    for (x0, z0), (x1, z1) in zip(points, points[1:]):
        wedge(x0, x1, y - .025, y + .025, min(z0, z1) - .036, z0, z1, METAL)
        # Lift the underside to follow the same slope as the top.
        vertices[-8] = (x0, y - .025, z0 - .036)
        vertices[-7] = (x1, y - .025, z1 - .036)
        vertices[-6] = (x1, y + .025, z1 - .036)
        vertices[-5] = (x0, y + .025, z0 - .036)


def sign():
    blue = (.026, .22, .36)
    for x in (-.61, 1.57):
        box(x - .045, x + .045, -7.5, -7.38, 6.18, 6.54, METAL)
    box(-.87, 1.84, -7.57, -7.30, 6.50, 7.55, CAP)
    box(-.81, 1.78, -7.59, -7.56, 6.56, 7.48, blue)
    glyphs = (
        (((.15,.52),(.15,.90),(.82,.90),(.82,.52),(.15,.52)),
         ((.15,.71),(.82,.71)), ((.04,.34),(.96,.34)), ((.50,.34),(.50,.05))),
        (((.10,.88),(.55,.88),(.48,.55)), ((.74,.90),(.74,.45)),
         ((.74,.67),(.96,.67)),
         ((.51,.12),(.44,.25),(.57,.36),(.76,.36),(.88,.25),(.83,.12),(.66,.07),(.51,.12))),
        (((.17,.58),(.08,.73),(.17,.88),(.35,.88),(.45,.73),(.35,.58),(.17,.58)),
         ((.46,.66),(.73,.66)), ((.46,.80),(.73,.80)), ((.73,.52),(.73,.94)),
         ((.24,.38),(.74,.38),(.74,.08))),
    )
    for index, glyph in enumerate(glyphs):
        for stroke in glyph:
            for (x0, z0), (x1, z1) in zip(stroke, stroke[1:]):
                length = math.hypot(x1 - x0, z1 - z0)
                dx, dz = -(z1 - z0) * .035 / length, (x1 - x0) * .035 / length
                points = [(x0 - dx, z0 - dz), (x1 - dx, z1 - dz),
                          (x1 + dx, z1 + dz), (x0 + dx, z0 + dz)]
                mesh([(-.52 + .76 * index + .51 * x, -7.593, 6.72 + .61 * z)
                      for x, z in points], [(0, 1, 2, 3)], (.85, .85, .72))


def build():
    block(-14.36, -4.31, -6.42, 5.78, 4.77, [
        (-12.72, -11.04, 2.02, 3.27, 5, 6), (-10.00, -8.61, 2.03, 3.16, 5, 5),
        (-7.54, -5.78, 1.49, 3.04, 8, 8),
    ])
    block(-4.31, 5.48, -8.83, 5.67, 6.19, [
        (-2.76, 3.22, .90, 3.70, 6, 2),
    ])
    # Upper windows read through the brick above the salmon canopy.
    for x in (-1.88, 2.75):
        box(x - .45, x + .45, -8.855, -8.82, 4.79, 5.49, GLASS)
        box(x - .47, x + .47, -8.87, -8.84, 4.76, 4.80, FRAME)
    block(5.48, 14.67, -7.25, 5.51, 4.77, [
        (6.22, 7.38, 1.76, 3.17, 5, 7), (10.93, 12.08, 2.02, 2.81, 2, 1),
    ])
    box(-4.39, 5.63, -10.83, -8.75, 3.77, 4.46, SALMON)
    for x in (-3.84, 4.89):
        box(x - .28, x + .28, -10.56, -9.96, .90, 3.77, MORTAR)
        brick_face(x - .28, x + .28, -10.562, .90, 3.77)
        # The front ends of the square porch posts are brick, including their returns.
        for offset, direction in ((-.28, -1), (.28, 1)):
            start = len(vertices)
            brick_face(-10.56, -9.96, 0, .90, 3.77)
            for index in range(start, len(vertices)):
                along, _, z = vertices[index]
                vertices[index] = (x + offset + direction * .002, direction * along
                                   + (1 - direction) * -10.26, z)

    box(-4.17, 5.53, -10.86, -8.83, 0, .90, STONE)
    for step in range(6):
        front = -12.85 + step * .33
        box(-4.16, 5.52, front, front + .33, 0, (step + 1) * .15, STONE)
    for x in (-4.43, 5.53):
        mesh([(x, y, z) for y, z in
              [(-12.85, 0), (-10.87, 0), (-10.87, 1.20), (-12.85, .49)]]
             + [(x + .26, y, z) for y, z in
                [(-12.85, 0), (-10.87, 0), (-10.87, 1.20), (-12.85, .49)]],
             [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
              (2, 3, 7, 6), (3, 0, 4, 7)], SALMON)
        start = len(vertices)
        handrail([(-12.72, 1.02), (-11.89, 1.28), (-10.98, 1.76)], -x - .13)
        for index in range(start, len(vertices)):
            along, cross, z = vertices[index]
            vertices[index] = (-cross, along, z)
    wedge(5.54, 13.58, -10.88, -8.87, 0, .90, .06, STONE)
    for y in (-10.89, -8.89):
        wedge(5.54, 13.58, y - .09, y + .09, 0, 1.19, .30, SALMON)
        handrail([(5.58, 1.75), (8.21, 1.47), (10.83, 1.20), (13.54, .91)], y)
    sign()


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    geometry = bpy.data.meshes.new(ASSET)
    geometry.from_pydata(vertices, [], faces)
    geometry.update()
    tint = geometry.color_attributes.new(name="Surface color", type="FLOAT_COLOR", domain="POINT")
    for entry, color in zip(tint.data, colors):
        entry.color = color
    material = bpy.data.materials.new("Station finishes")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    surface = nodes.get("Principled BSDF")
    surface.inputs["Roughness"].default_value = .86
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = tint.name
    material.node_tree.links.new(color_node.outputs["Color"], surface.inputs["Base Color"])
    geometry.materials.append(material)
    model = bpy.data.objects.new(ASSET, geometry)
    bpy.context.collection.objects.link(model)
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Overcast fill")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs["Strength"].default_value = .72
    bpy.ops.object.light_add(type="SUN", rotation=(.65, -.25, -.20))
    bpy.context.object.data.energy = 2.3
    bpy.context.object.data.angle = .1
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.lens = 49
    scene.render.resolution_x = 960
    scene.render.resolution_y = 500
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target in (
        ("forecourt", (-16, -53, 4.45), (0, -4.4, 3.55)),
        ("entrance", (-10, -29, 3.0), (1, -9.8, 3.65)),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

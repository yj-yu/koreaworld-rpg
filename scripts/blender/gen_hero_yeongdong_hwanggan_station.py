"""Build and review the exterior of Hwanggan Station in meters."""

from math import cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory
import sys

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ID = "yeongdong-hwanggan-station"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
REVIEW = ROOT / "audit/regional-landmarks"
GRADE = 0.48
EAST, JOIN, WEST = -19.2, 5.6, 19.2
FRONT, REAR = -5.3, 5.3  # Blender -Y exports as GLB +Z, toward the forecourt.
LOW_ROOF, HIGH_ROOF = 4.55, 7.50

STONE = (0.37, 0.40, 0.41)
JOINT = (0.26, 0.29, 0.30)
PLASTER = (0.59, 0.55, 0.46)
BRICK = (0.165, 0.116, 0.102)
MORTAR = (0.24, 0.225, 0.209)
TRIM = (0.66, 0.62, 0.48)
FRAME = (0.105, 0.103, 0.088)
GLASS = (0.125, 0.181, 0.187)
STEEL = (0.28, 0.31, 0.31)
RED = (0.255, 0.067, 0.047)
ROOF = (0.235, 0.265, 0.245)
HALL_ROOF = (0.12, 0.25, 0.17)


def build():
    vertices, faces, colors = [], [], []
    random = Random(202)

    def face(points, color):
        first = len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(first, len(vertices))))
        colors.append(color)

    def solid(front, back, color):
        face(front, color)
        face(back[::-1], color)
        for i in range(len(front)):
            j = (i + 1) % len(front)
            face((front[j], front[i], back[i], back[j]), color)

    def box(x0, x1, y0, y1, z0, z1, color):
        upper = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        solid(upper, [(x, y, z0) for x, y, _ in upper], color)

    def wall(start, end, base, top, material, openings=(), masonry=None):
        x, y = start
        length = (Vector(end) - Vector(start)).length
        ux, uy = (end[0] - x) / length, (end[1] - y) / length

        def panel(a, b, lo, hi, color, out=0):
            face([(x + u * ux + out * uy, y + u * uy - out * ux, z)
                  for u, z in ((a, lo), (b, lo), (b, hi), (a, hi))], color)

        def section(a, b, lo, hi):
            if b <= a or hi <= lo:
                return
            if masonry is None:
                panel(a, b, lo, hi, material)
                return
            width, height, gap, grout = masonry
            panel(a, b, lo, hi, grout)
            for row in range(int(lo // height), int(hi // height) + 1):
                bottom = max(lo, row * height + gap)
                upper = min(hi, (row + 1) * height - gap)
                if bottom >= upper:
                    continue
                shift = (row % 2) * width / 2
                for col in range(int((a - shift) // width), int((b - shift) // width) + 1):
                    left = max(a, shift + col * width + gap)
                    right = min(b, shift + (col + 1) * width - gap)
                    if right > left:
                        tone = random.uniform(0.78, 1.17)
                        panel(left, right, bottom, upper, tuple(v * tone for v in material), 0.004)

        previous = 0
        for left, right, bottom, upper, panes, barred, door in openings:
            section(previous, left, base, top)
            section(left, right, base, bottom)
            section(left, right, upper, top)
            previous = right
            # Opaque shaded glazing sits back from the wall behind four reveals.
            def reveal_point(s, t, depth):
                return (x + s * ux + depth * uy, y + s * uy - depth * ux, t)

            for u, z, v, h in ((left, bottom, right, bottom), (right, bottom, right, upper),
                               (right, upper, left, upper), (left, upper, left, bottom)):
                face((reveal_point(u, z, 0), reveal_point(v, h, 0),
                      reveal_point(v, h, -0.16), reveal_point(u, z, -0.16)), material)
            panel(left, right, bottom, upper, GLASS, -0.16)
            for i in range(panes + 1):
                u = left + (right - left) * i / panes
                panel(u - 0.024, u + 0.024, bottom, upper, FRAME, -0.035)
            for z in (bottom, upper, upper - (upper - bottom) * 0.29):
                panel(left, right, z - 0.025, z + 0.025, FRAME, -0.03)
            if door:
                panel(left, right, bottom, bottom + 0.18, FRAME, -0.042)
                panel(left, right, bottom + 0.97, bottom + 1.02, STEEL, -0.02)
            else:
                for z in (bottom - 0.07, upper):
                    panel(left - 0.16, right + 0.16, z, z + 0.07, TRIM, 0.022)
            if barred:
                for i in range(1, barred + 1):
                    u = left + (right - left) * i / (barred + 1)
                    panel(u - 0.015, u + 0.015, bottom, upper, STEEL, 0.038)
                z = (bottom + upper) / 2
                panel(left, right, z - 0.022, z + 0.022, STEEL, 0.039)
        section(previous, length, base, top)

    def beam(a, b, size, color):
        a, b = Vector(a), Vector(b)
        direction = (b - a).normalized()
        side = direction.cross(Vector((0, 0, 1)))
        if side.length < 0.001:
            side = Vector((1, 0, 0))
        side = side.normalized() * size / 2
        up = direction.cross(side)
        offsets = (-side - up, -side + up, side + up, side - up)
        solid([a + p for p in offsets], [b + p for p in offsets], color)

    def rail(a, b, height, color):
        a, b = Vector(a), Vector(b)
        lift = Vector((0, 0, height))
        count = round((b - a).length / 0.20)
        beam(a + lift, b + lift, 0.047, color)
        beam(a + lift * 0.12, b + lift * 0.12, 0.03, color)
        for i in range(count + 1):
            foot = a.lerp(b, i / count)
            beam(foot, foot + lift, 0.032 if i % 6 else 0.05, color)

    # Dark brick service block rises a story above the flat-roofed hall.
    bricks = (0.30, 0.104, 0.006, MORTAR)
    bays = ((0.85, 4.38), (5.12, 8.79), (9.51, 12.78))
    wall((JOIN, FRONT), (WEST, FRONT), GRADE, 3.72, BRICK,
         [(a, b, 0.98, 2.83, 4, 12, False) for a, b in bays], bricks)
    wall((JOIN, FRONT), (WEST, FRONT), 3.72, HIGH_ROOF - 0.13, BRICK,
         [(a, b, 5.0, 6.39, 5, 0, False) for a, b in bays], bricks)
    for a, b in (((WEST, FRONT), (WEST, REAR)), ((JOIN, REAR), (JOIN, FRONT))):
        wall(a, b, GRADE, HIGH_ROOF - 0.13, BRICK, masonry=bricks)
    wall((WEST, REAR), (JOIN, REAR), GRADE, 3.72, BRICK,
         [(10.25, 11.62, GRADE, 2.73, 1, 0, True)], bricks)
    wall((WEST, REAR), (JOIN, REAR), 3.72, HIGH_ROOF - 0.13, BRICK,
         [(8.4, 12.7, 5.12, 6.45, 3, 0, False)], bricks)
    box(JOIN, WEST, FRONT, REAR, 0, GRADE, JOINT)
    box(JOIN - 0.06, WEST + 0.06, FRONT - 0.06, REAR + 0.06,
        HIGH_ROOF - 0.13, HIGH_ROOF, ROOF)

    # Deep gray portal frames surround both inset hall elevations.
    slabs = (1.06, 0.48, 0.008, JOINT)
    box(EAST, JOIN, FRONT, REAR, 0, GRADE, JOINT)
    box(EAST, JOIN, FRONT, REAR, 3.48, LOW_ROOF, STONE)
    box(EAST + 0.12, JOIN - 0.08, FRONT + 0.12, REAR - 0.12, LOW_ROOF, LOW_ROOF + 0.022, HALL_ROOF)
    for y, dy in ((FRONT, -1), (REAR, 1)):
        a, b = (EAST, JOIN) if dy < 0 else (JOIN, EAST)
        wall((a, y + dy * 0.008), (b, y + dy * 0.008), 3.48, LOW_ROOF,
             STONE, masonry=slabs)
        for left, right in ((EAST, EAST + 1.82), (JOIN - 1.85, JOIN)):
            box(left, right, y - 0.29, y + 0.29, GRADE, 3.48, STONE)
            a, b = (left, right) if dy < 0 else (right, left)
            wall((a, y + dy * 0.299), (b, y + dy * 0.299), GRADE, 3.48, STONE, masonry=slabs)
        rail((EAST + 0.12, y, LOW_ROOF), (JOIN - 0.12, y, LOW_ROOF), 0.68, STEEL)

    inset_front, inset_rear = FRONT + 0.72, REAR - 0.58
    front_windows = [
        (3.50, 12.1, 0.99, 2.80, 8, 0, False),
        (13.16, 18.50, GRADE, 2.94, 4, 0, True),
        (19.22, 21.93, 1.06, 2.86, 3, 10, False),
    ]
    wall((EAST, inset_front), (JOIN, inset_front), GRADE, 3.48, PLASTER, front_windows)
    wall((JOIN, inset_rear), (EAST, inset_rear), GRADE, 3.48, PLASTER, [
        (2.26, 4.01, 0.99, 2.69, 2, 0, False),
        (4.36, 9.80, GRADE, 2.91, 4, 0, True),
        (13.77, 16.10, 1.12, 2.75, 2, 0, False),
        (17.02, 20.94, 1.12, 2.75, 3, 0, False),
    ])
    wall((EAST, REAR), (EAST, FRONT), GRADE, 3.48, PLASTER, [
        (3.23, 7.71, 1.10, 2.72, 3, 0, False),
    ])
    box(JOIN - 10.00, JOIN - 4.22, REAR - 0.04, REAR + 0.63, 0, GRADE * 0.55, STONE)
    box(JOIN - 10.00, JOIN - 4.22, REAR - 0.05, REAR + 0.32, 0, GRADE, STONE)

    # The forecourt steps reach the entrance recess. The parallel ramp reaches
    # the same landing from the broad window bay.
    step_profile = [
        (FRONT - 1.18, 0), (FRONT - 1.18, GRADE / 3),
        (FRONT - 0.88, GRADE / 3), (FRONT - 0.88, GRADE * 2 / 3),
        (FRONT - 0.58, GRADE * 2 / 3), (FRONT - 0.58, GRADE),
        (FRONT, GRADE), (FRONT, 0),
    ]
    solid([(-7.05, y, z) for y, z in step_profile],
          [(0.98, y, z) for y, z in step_profile], STONE)
    ramp = [(-14.0, FRONT - 1.22, 0.025), (-7.05, FRONT - 1.22, GRADE),
            (-7.05, FRONT - 0.04, GRADE), (-14.0, FRONT - 0.04, 0.025)]
    solid(ramp, [(x, y, 0) for x, y, _ in ramp], STONE)
    rail(ramp[0], ramp[1], 0.83, STEEL)
    rail(ramp[3], ramp[2], 0.83, STEEL)

    # A shallow sloping hood shades the inset entrance.
    hood = [(-6.48, FRONT - 0.08, 2.96), (-0.35, FRONT - 0.08, 2.96),
            (-0.35, inset_front + 0.010, 3.32), (-6.48, inset_front + 0.010, 3.32)]
    solid(hood, [(x, y, z - 0.07) for x, y, z in hood], FRAME)
    for i in range(35):
        x = -6.44 + i * 0.177
        beam((x, FRONT - 0.08, 2.96), (x, inset_front, 3.32), 0.017, STEEL)

    # Exposed steel stair descends toward the west beside the taller block.
    stair_y = FRONT - 2.02
    stair_top = LOW_ROOF
    landing_end, stair_end = JOIN + 2.66, JOIN + 11.06
    treads = 24
    run = (stair_end - landing_end) / treads
    rise = (stair_top - GRADE) / treads
    box(JOIN - 0.40, landing_end, stair_y, FRONT, stair_top - 0.15, stair_top, STEEL)
    rail((JOIN - 0.40, stair_y, stair_top), (landing_end, stair_y, stair_top), 0.91, RED)
    for i in range(treads):
        left = landing_end + run * i
        top = stair_top - rise * (i + 1)
        box(left, left + run + 0.01, stair_y, FRONT - 0.50, top - 0.075, top, STEEL)
    for y in (stair_y, FRONT - 0.50):
        beam((landing_end, y, stair_top - 0.14), (stair_end, y, GRADE - 0.14), 0.15, STEEL)
        rail((landing_end, y, stair_top), (stair_end, y, GRADE), 0.91, RED)
    for x in (JOIN + 0.16, JOIN + 2.56, JOIN + 6.14):
        top = stair_top - 0.14 - max(0, x - landing_end) * rise / run
        beam((x, stair_y + 0.14, 0), (x, stair_y + 0.14, top), 0.12, STEEL)

    # Original plain Korean station lettering on an unbranded fascia plate.
    box(-5.39, -1.61, FRONT - 0.15, FRONT, 3.52, 4.63, (0.09, 0.23, 0.39))
    box(-5.27, -1.75, FRONT - 0.18, FRONT - 0.14, 3.62, 4.54, (0.71, 0.73, 0.70))
    glyphs = [
        [(0.10, 0.71, 0.54, 0.71), (0.23, 0.88, 0.42, 0.88),
         (0.68, 0.91, 0.68, 0.38), (0.68, 0.62, 0.91, 0.62)],
        [(0.10, 0.86, 0.49, 0.86), (0.49, 0.86, 0.49, 0.53),
         (0.67, 0.91, 0.67, 0.39), (0.67, 0.67, 0.92, 0.67),
         (0.22, 0.39, 0.22, 0.12), (0.22, 0.12, 0.76, 0.12)],
        [(0.68, 0.91, 0.68, 0.43), (0.47, 0.65, 0.68, 0.65),
         (0.24, 0.32, 0.68, 0.32), (0.68, 0.32, 0.68, 0.08)],
    ]
    for i, strokes in enumerate(glyphs):
        def point(u, v):
            return (-4.95 + 1.04 * i + 0.79 * u, FRONT - 0.194, 3.74 + 0.67 * v)

        for x0, z0, x1, z1 in strokes:
            beam(point(x0, z0), point(x1, z1), 0.038, FRAME)
        circles = (((0.32, 0.52, 0.16, 0.12), (0.49, 0.23, 0.23, 0.13)),
                   (), ((0.28, 0.68, 0.19, 0.17),))
        for cx, cz, rx, rz in circles[i]:
            ring = [point(cx + rx * cos(j * pi / 8), cz + rz * sin(j * pi / 8)) for j in range(16)]
            for a, b in zip(ring, ring[1:] + ring[:1]):
                beam(a, b, 0.038, FRAME)

    mesh = bpy.data.meshes.new("Station exterior")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="CORNER")
    mesh.color_attributes.active_color = attribute
    for polygon, color in zip(mesh.polygons, colors):
        for index in polygon.loop_indices:
            attribute.data[index].color = (*color, 1)

    material = bpy.data.materials.new("Station finish")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.84
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Hwanggan station house", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, location, *_ = scene.ray_cast(depsgraph, Vector(origin), Vector(direction))
        assert found, (origin, direction)
        return location

    for x, expected in ((-11, LOW_ROOF + 0.022), (12, HIGH_ROOF)):
        assert abs(hit((x, 0, 12), (0, 0, -1)).z - expected) < 0.004
    assert abs(hit((-10, 0, -1), (0, 0, 1)).z) < 0.002
    # Compare the frame, recessed glass, and projecting hood on the forecourt.
    for origin, depth in (((4.5, -12, 1.6), FRONT - 0.299),
                          ((-5.4, -12, 1.6), FRONT + 0.88),
                          ((-3.2, -12, 3.01), FRONT + 0.03)):
        assert abs(hit(origin, (0, 1, 0)).y - depth) < 0.065, origin
    for x, expected in ((7.25, LOW_ROOF), (9.0, 4.04125), (16.47, GRADE)):
        assert abs(hit((x, FRONT - 1.2, 10), (0, 0, -1)).z - expected) < 0.004
    print("Verified roof datums, grade, portal pier, entry setback, hood and stair descent.")

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.025))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (0.31, 0.33, 0.34, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.64, 0.72, 0.84, 1)
    scene.world.node_tree.nodes.get("Background").inputs[1].default_value = 0.45
    bpy.ops.object.light_add(type="SUN", rotation=(0.54, -0.52, -0.24))
    bpy.context.object.data.energy = 2.3
    bpy.context.object.data.angle = 0.16

    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.camera.data.lens = 38
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "JPEG"
    for suffix, location, target in (
        ("forecourt", (-24, -43, 3.3), (0, -1, 3.35)),
        ("entrance", (10.2, -17.7, 2.45), (-3.1, FRONT, 2.35)),
        ("platform", (7, 52, 3.2), (0, 1, 3.45)),
    ):
        scene.camera.location = location
        scene.camera.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(REVIEW / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    with TemporaryDirectory() as directory:
        raw = Path(directory) / ASSET.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(ASSET),
             "-vp", "16", "-kn", "-km"], check=True)
    if "--review" in sys.argv:
        review()

"""Build the Deungdaeseom light station in meters, with its open end toward -Y."""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_hero_goseong_daejin_lighthouse import material, mesh

ID = "busan-oryukdo-lighthouse"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT = 27.5
SHAFT_Y = 3.8


def box(name, center, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    for vertex in obj.data.vertices:
        vertex.co = tuple(value * scale for value, scale in zip(vertex.co, size))
    obj.data.materials.append(mat)


def ring(radius, height, angle):
    return Vector((radius * cos(angle), SHAFT_Y + radius * sin(angle), height))


def round_course(name, profile, mat, sides=32):
    vertices = [ring(radius, height, i * 2 * pi / sides)
                for radius, height in profile for i in range(sides)]
    faces = [tuple(reversed(range(sides)))]
    for start in range(0, len(vertices) - sides, sides):
        for i in range(sides):
            a, b = start + i, start + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    mesh(name, vertices, faces, mat)
    for face in list(bpy.data.objects[name].data.polygons)[1:-1]:
        # Keep narrow horizontal bands crisp while smoothing the round sides.
        face.use_smooth = True


def slab(name, x, y, bottom, width, length, thickness, mat):
    box(name, (x, y, bottom + thickness / 2), (width, length, thickness), mat)


def edge_rail(name, start, end, mat, divisions, include_end_posts=True):
    start, end = Vector(start), Vector(end)
    span = end - start
    first, last = (0, divisions + 1) if include_end_posts else (1, divisions)
    for i in range(first, last):
        post = start + span * (i / divisions)
        box(name, post + Vector((0, 0, .49)), (.055, .055, .98), mat)
    length = span.length - (.045 if not include_end_posts else 0)
    for z in (.24, .49, .74, .98):
        box(name, (start + end) / 2 + Vector((0, 0, z)),
            (length, .045, .045) if span.x else (.045, length, .045), mat)


def build():
    white = material("White concrete", (.82, .83, .82), .78)
    trim = material("Painted rail and mullions", (.90, .91, .89), .51)
    glazing = material("Blue gray glass", (.083, .20, .25), .31)
    metal = material("Dull metal", (.24, .27, .28), .5)

    # Stepped service rooms and two piers leave a clear bay beneath the open end.
    slab("Service block", 0, 4.0, 0, 8.4, 12.0, 7.55, white)
    slab("Midlevel service terrace", 0, -3.0, 3.63, 7.9, 2.4, .33, white)
    for x in (-2.73, 2.73):
        slab("End pier", x, -7.65, 0, 1.23, 1.32, 7.55, white)
    slab("Projecting upper floor", 0, -.2, 7.55, 8.9, 21.0, .65, white)
    slab("Upper roof deck", 0, -.2, 11.5, 8.9, 21.0, .53, white)
    for x in (-4.25, 4.25):
        slab("Solid cheek at end loggia", x, -8.94, 8.2, .40, 3.52, 3.3, white)
    slab("Loggia back wall", 0, -7.57, 8.2, 8.4, .34, 3.3, white)
    slab("Keeper block interior", 0, 1.43, 8.2, 7.96, 17.65, 3.3, white)
    slab("Keeper block rear wall", 0, 10.10, 8.2, 8.9, .40, 3.3, white)
    box("Loggia recessed door", (2.75, -7.75, 9.51), (.90, .035, 2.62), glazing)
    for side in (-1, 1):
        # Leave gaps between the infill courses so the narrow windows have reveals.
        windows = [-6.45, -4.15, -1.85, .45, 2.75, 5.05, 7.35]
        slab("Side wall below windows", side * 4.2, 1.37, 8.2, .50, 17.1, 1.00, white)
        slab("Side wall above windows", side * 4.2, 1.37, 10.48, .50, 17.1, 1.02, white)
        cursor = -7.18
        width = .82 if side == -1 else .42
        for y in windows:
            left, right = y - width / 2, y + width / 2
            slab("Side pier between windows", side * 4.2, (cursor + left) / 2,
                 9.2, .50, left - cursor, 1.28, white)
            box("Set-back side glazing", (side * 4.02, y, 9.84), (.055, width, 1.28), glazing)
            cursor = right
        slab("Rear side pier", side * 4.2, (cursor + 9.92) / 2,
             9.2, .50, 9.92 - cursor, 1.28, white)
        edge_rail("Roof deck rail", (side * 4.32, -10.56, 12.03),
                  (side * 4.32, 10.18, 12.03), trim, 19)
    for y, z, half in ((-10.56, 8.2, 3.97), (-10.56, 12.03, 4.32),
                       (10.18, 12.03, 4.32), (-4.12, 3.96, 3.8)):
        edge_rail("Transverse rail", (-half, y, z), (half, y, z), trim, 8,
                  include_end_posts=z != 12.03)

    for y in (5.4, 6.5, 7.6, 8.7):
        box("Lower service glazing", (-4.21, y, 4.57), (.055, .86, 1.25), glazing)
    for x in (-3.65, -.25):
        box("Roof array support", (x, 1.02, 12.70), (.095, .095, 1.34), metal)
        box("Roof array support", (x, 2.96, 12.42), (.095, .095, .78), metal)
    box("Tilted roof array", (-1.95, 1.99, 12.98), (3.8, 2.17, .10), metal)
    bpy.context.object.rotation_euler.x = -.28

    # Round shaft, splayed observation base, outer gallery and smaller lantern.
    round_course("Cylindrical shaft", [(1.95, 12.03), (1.95, 19.55)], white)
    round_course("Observation soffit", [(1.95, 19.55), (2.57, 20.03),
                                      (2.81, 20.30), (2.81, 20.62)], white)
    round_course("Observation apron", [(2.65, 20.62), (2.65, 21.03)], trim)
    round_course("Observation glass", [(2.50, 21.03), (2.50, 22.58)], glazing)
    round_course("Upper gallery slab", [(2.80, 22.58), (3.01, 22.72),
                                       (3.01, 22.96)], white)
    round_course("Lantern base", [(1.54, 22.96), (1.54, 23.35)], white)
    round_course("Lantern glass", [(1.49, 23.35), (1.49, 25.23)], glazing)
    round_course("Wide shallow cap", [(1.65, 25.23), (2.19, 25.41),
                                     (2.21, 25.54), (1.66, 25.73), (.50, 25.83)], trim)
    round_course("Crown mast", [(.064, 25.83), (.064, HEIGHT)], metal, 12)
    for radius, low, high, count in ((2.53, 21.03, 22.58, 16),
                                      (1.51, 23.35, 25.23, 12),
                                      (2.89, 22.96, 24.00, 24)):
        for i in range(count):
            x, y, z = ring(radius, (low + high) / 2, i * 2 * pi / count)
            box("Gallery rail post or window mullion", (x, y, z), (.09, .09, high - low), trim)
    for z in (23.20, 23.46, 23.73, 24.00):
        # A narrow loop has an open middle so the lantern glazing stays visible.
        profile = [(2.87, z - .03), (2.92, z - .03), (2.92, z + .03), (2.87, z + .03)]
        vertices = [ring(radius, height, i * 2 * pi / 24)
                    for radius, height in profile for i in range(24)]
        faces = [(row * 24 + i, row * 24 + (i + 1) % 24,
                  (row + 1) % 4 * 24 + (i + 1) % 24, (row + 1) % 4 * 24 + i)
                 for row in range(4) for i in range(24)]
        mesh("Open gallery handrail", vertices, faces, trim)


def export():
    for mat in bpy.data.materials:
        parts = [obj for obj in bpy.context.scene.objects if obj.data.materials[0] == mat]
        bpy.ops.object.select_all(action="DESELECT")
        for part in parts:
            part.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        bpy.context.object.name = mat.name
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = [obj.matrix_world @ vertex.co for obj in scene.objects for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001

    def first_hit(origin, direction, axis, expected):
        hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        assert hit and abs(point[axis] - expected) < .015, (origin, point, expected)

    for x in (-2.73, 2.73):
        first_hit((x, -14, 2.5), (0, 1, 0), 1, -8.31)
    for x in (-1.5, 0, 1.5):
        first_hit((x, -14, 5.4), (0, 1, 0), 1, -2.0)
        first_hit((x, -9.4, 5.4), (0, 0, 1), 2, 7.55)
        first_hit((x, -14, 10.0), (0, 1, 0), 1, -7.74)
    for angle in (0, pi / 2, pi, 3 * pi / 2):
        outward = Vector((cos(angle), sin(angle), 0))
        for z, radius in ((16, 1.95), (20.5, 2.81), (22.8, 3.01), (24.9, 1.51)):
            origin = ring(7, z, angle)
            hit, p, *_ = scene.ray_cast(depsgraph, origin, -outward)
            assert hit and abs((p - ring(0, z, angle)).dot(outward) - radius) < .06, p
    print("Verified ground and height, open bay and pier positions, recessed loggia and crown profiles.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 760
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.31, .43, .62, 1)
    background.inputs["Strength"].default_value = .68
    bpy.ops.object.light_add(type="SUN")
    light = bpy.context.object
    light.data.energy = 2.15
    light.data.angle = .15
    light.rotation_euler = Vector((-.48, .82, -1.5)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, position, target, lens in (
        ("approach", (-19, -52, 2), (0, 0, 13.4), 56),
        ("open-bay", (23, -28, 2.0), (0, -3, 7.4), 51),
    ):
        camera.data.lens = lens
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    export()
    if "--review" in sys.argv:
        review()

"""Build the 1997 Tap-ri station house and review the exported mesh."""

from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "uiseong-old-tapri-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
STONE = (.59, .57, .53)
JOINT = (.43, .42, .39)
TRIM = (.68, .65, .60)
ROOF = (.37, .37, .35)
TEAL = (.38, .55, .54)
GLAZING = (.21, .29, .30)
CLOSURE = (.47, .56, .62)
DEPTH_SCALE = 1.397
WING_END = 16.52
REFLECTION = -.84


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, colors = [], [], []
    random = Random(17)

    def prism(outline, offset, color):
        start = len(vertices)
        count = len(outline)
        normal = (Vector(outline[1]) - Vector(outline[0])).cross(
            Vector(outline[2]) - Vector(outline[0]))
        if normal.dot(Vector(offset)) > 0:
            outline = outline[::-1]
        vertices.extend(outline)
        vertices.extend(tuple(Vector(point) + Vector(offset)) for point in outline)
        front = list(range(start, start + count))
        back = [index + count for index in front]
        faces.extend((front, back[::-1]))
        for i in range(count):
            j = (i + 1) % count
            faces.append((front[j], front[i], back[i], back[j]))
        colors.extend([color] * (count + 2))

    def box(x0, x1, y0, y1, z0, z1, color):
        prism([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)],
              (0, y1 - y0, 0), color)

    def track_side(mark):
        vertex_start, face_start = mark
        offset = len(vertices) - vertex_start
        vertices.extend((x, REFLECTION - y, z) for x, y, z in vertices[vertex_start:])
        faces.extend(tuple(index + offset for index in reversed(face)) for face in faces[face_start:])
        colors.extend(colors[face_start:])

    def shutter(x, half, sill, spring, rise, front):
        count = round(2 * half / .10)
        for strip in range(count):
            a = -half + 2 * half * strip / count
            b = -half + 2 * half * (strip + 1) / count
            top = [spring + rise * max(0, 1 - (u / half) ** 2) ** .5 for u in (a, b)]
            shade = .047 if strip % 2 else 0
            plane = front - (.012 if strip % 2 else 0)
            color = tuple(channel + shade for channel in CLOSURE)
            outline = [(x + a, plane, sill), (x + b, plane, sill),
                       (x + b, plane, top[1]), (x + a, plane, top[0])]
            prism(outline, (0, .026, 0), color)

    def masonry(a, b, low, top, plane, axis, outside, stride):
        def course(x0, x1, z0, z1, projection, thickness, color):
            near = plane + outside * projection
            depth = sorted((near, near - outside * thickness))
            if axis == "y":
                box(x0, x1, *depth, z0, z1, color)
            else:
                box(*depth, x0, x1, z0, z1, color)

        course(a, b, low, top, 0, .16, JOINT)
        count = max(1, round((top - low) / .46))
        for row in range(count):
            bottom = low + (top - low) * row / count
            upper = low + (top - low) * (row + 1) / count
            start = a
            width = stride * (.55 if row % 2 else 1)
            while start < b - .04:
                end = min(start + width, b)
                if b - end < .17:
                    end = b
                variation = random.uniform(-.029, .036)
                color = tuple(channel + variation for channel in STONE)
                course(start + .009, end - .009, bottom + .009, upper - .009,
                       random.uniform(.015, .040), .049, color)
                start, width = end, stride

    def frame(x, width, sill, head, front, arched=False):
        half = width / 2
        color = TEAL
        spring = head - half if arched else head
        box(x - half, x + half, front + .020, front + .040, sill, spring, GLAZING)
        for a in (x - half, x, x + half):
            box(a - .024, a + .024, front - .012, front + .021, sill, spring, color)
        for z in (sill, spring):
            box(x - half, x + half, front - .012, front + .021, z - .024, z + .024, color)
        if arched:
            angles = [pi * i / 12 for i in range(13)]
            fan = [(x + half * cos(angle), front + .021, spring + half * sin(angle))
                   for angle in angles]
            prism(fan, (0, .019, 0), GLAZING)
            for a, b in zip(angles, angles[1:]):
                rim = [(x + radius * cos(angle), front - .014, spring + radius * sin(angle))
                       for radius, angle in ((half, a), (half, b), (half + .065, b), (half + .065, a))]
                prism(rim, (0, .057, 0), TRIM)
            for angle in (pi / 4, pi / 2, 3 * pi / 4):
                p = Vector((x, front, spring))
                q = p + Vector((half * cos(angle), 0, half * sin(angle)))
                t = Vector((-.020 * sin(angle), 0, .020 * cos(angle)))
                prism([p - t, q - t, q + t, p + t], (0, .024, 0), color)

    # The lower wings use smoother ashlar than the tower faces.
    for left, right in ((-WING_END, -5.46), (5.46, WING_END)):
        masonry(left, right, 0, 3.76, -3.09, "y", -1, 1.76)
        masonry(left, right, 0, 3.76, 2.25, "y", 1, 1.76)
        box(left, right, -3.17, 2.65, 3.76, 3.90, ROOF)
        box(left, right, 2.25, 2.65, 2.62, 3.68, STONE)
        for x in (left + 1.45, right - 1.45):
            box(x - .54, x + .54, 2.26, 2.31, .12, 2.52, TEAL)
            box(x - .45, x + .45, 2.31, 2.335, 1.20, 2.47, GLAZING)
        for x in (left + 1.42, right - 1.42):
            frame(x, 1.32, 1.07, 2.26, -3.15)
    for end in (-WING_END, WING_END):
        masonry(-3.09, 2.25, 0, 3.76, end, "x", 1 if end > 0 else -1, 1.76)
    box(-WING_END, WING_END, -3.09, 3.27, 0, .10, JOINT)

    tower_front = -4.52
    tower_back = REFLECTION - tower_front
    tower_eave = 5.93
    for left, right in ((-5.50, -2.20), (2.20, 5.50)):
        middle = (left + right) / 2
        masonry(left, right, 0, tower_eave, tower_front, "y", -1, .88)
        masonry(left, right, 0, tower_eave, tower_back, "y", 1, .88)
        for x, direction in ((left, -1), (right, 1)):
            masonry(tower_front, tower_back, 0, tower_eave, x, "x", direction, .88)
        box(left, right, tower_front, tower_back, 5.72, 5.87, ROOF)
        mark = len(vertices), len(faces)
        frame(middle, 1.16, .92, 2.49, tower_front - .10, arched=True)
        frame(middle, .52, 3.63, 4.72, tower_front - .10)
        track_side(mark)
        shutter(middle, .562, .948, 1.91, .562, tower_front - .14)
        # The two wider end merlons turn the corner and connect with the returns.
        for a, b in ((0, .72), (1.02, 1.45), (1.85, 2.28), (2.58, 3.30)):
            for y in (tower_front, tower_back - .35):
                box(left + a, left + b, y, y + .35, tower_eave, 6.37, STONE)
                box(left + a - .018, left + b + .018, y - .018, y + .368, 6.30, 6.37, TRIM)
        for step in range(1, 10):
            a, b = step * .80 + .02, step * .80 + .45
            for x in (left, right - .34):
                box(x, x + .34, tower_front + a, tower_front + b, tower_eave, 6.37, STONE)

    front = -4.25
    spring = 2.46
    span = 2.16
    rise = 1.14
    arch_top = 4.94
    count = 16

    def arch(angle, outer, y):
        return ((span + outer) * cos(angle), y, spring + (rise + outer) * sin(angle))

    mark = len(vertices), len(faces)
    for index in range(count):
        a = pi * index / count
        b = pi * (index + 1) / count
        rim = [arch(a, .26, front), arch(b, .26, front)]
        fill = rim + [(rim[1][0], front, arch_top), (rim[0][0], front, arch_top)]
        prism(fill, (0, .26, 0), STONE)
        backing = [arch(a, 0, front - .041), arch(b, 0, front - .041),
                   arch(b, .26, front - .041), arch(a, .26, front - .041)]
        prism(backing, (0, .58, 0), JOINT)
        border = [arch(a + .003, 0, front - .065), arch(b - .003, 0, front - .065),
                  arch(b - .003, .26, front - .065), arch(a + .003, .26, front - .065)]
        prism(border, (0, .62, 0), TRIM)
    for side in (-1, 1):
        a, b = sorted((side * span, side * 2.42))
        masonry(a, b, 0, spring, front, "y", -1, .52)
    masonry(-2.20, 2.20, spring + rise + .26, 4.88, front - .007, "y", -1, .82)
    prism([(-.17, front - .08, 3.59), (.17, front - .08, 3.59),
           (.25, front - .08, 4.06), (-.25, front - .08, 4.06)],
          (0, .11, 0), TRIM)
    box(-2.20, 2.20, front - .03, front + .33, 4.87, arch_top, TRIM)
    for x in (-1.96, -1.17, -.39, .39, 1.17, 1.96):
        box(x - .20, x + .20, front, front + .29, arch_top, 5.34, STONE)
        box(x - .212, x + .212, front - .013, front + .303, 5.28, 5.34, TRIM)

    track_side(mark)
    box(-2.20, 2.20, 2.18, 2.36, .11, 3.66, STONE)
    box(-1.95, 1.95, 2.36, 2.40, .15, 2.59, GLAZING)
    for x in (-1.96, -.96, 0, .96, 1.96):
        box(x - .027, x + .027, 2.40, 2.44, .14, 2.61, TEAL)
    for z in (.14, 2.03, 2.61):
        box(-1.99, 1.99, 2.40, 2.44, z - .023, z + .023, TEAL)

    # Detached sign board and the closed entrance behind the masonry reveal.
    for x in (-.91, .91):
        box(x - .035, x + .035, -4.02, -3.95, 5.01, 6.33, ROOF)
    box(-1.28, 1.28, -4.05, -3.93, 5.46, 6.48, (.18, .27, .54))
    write_station_sign(box)
    box(-2.20, 2.20, -3.38, -3.18, .11, 3.66, STONE)
    box(-1.95, 1.95, -3.48, -3.37, .15, 2.59, GLAZING)
    for x in (-1.96, -.96, 0, .96, 1.96):
        box(x - .027, x + .027, -3.53, -3.47, .14, 2.61, TEAL)
    for z in (.14, 2.03, 2.61):
        box(-1.99, 1.99, -3.53, -3.47, z - .023, z + .023, TEAL)
    shutter(0, 1.88, .14, 2.59, 0, -3.57)
    box(-2.25, 2.25, -4.76, -3.33, 0, .12, TRIM)
    box(-5.48, 5.48, -3.82, 3.37, 3.64, 3.82, ROOF)

    near = min(y for _, y, _ in vertices)
    far = max(y for _, y, _ in vertices)
    center = (near + far) / 2
    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata([(x, (y - center) * DEPTH_SCALE, z) for x, y, z in vertices], [], faces)
    mesh.update()
    assert not mesh.validate()
    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)
    model.select_set(True)
    attribute = mesh.color_attributes.new(name="Surface", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors, strict=True):
        for corner in polygon.loop_indices:
            attribute.data[corner].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station surfaces")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .84
    node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = attribute.name
    material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              use_selection=True, export_yup=True)


def write_station_sign(box):
    """Draw plain geometric Hangul lettering for 탑리역."""
    white = (.91, .92, .90)

    def stroke(x, z, a, b, c, d):
        box(x + a, x + b, -4.054, -4.049, z + c, z + d, white)

    letters = (
        (-.91, ((0, .22, .41, .45), (0, .22, .31, .35), (0, .22, .20, .24),
                (0, .04, .20, .45), (.30, .34, .19, .46), (.33, .44, .31, .35),
                (.08, .34, 0, .035), (.08, .34, .070, .105),
                (.08, .12, 0, .15), (.30, .34, 0, .15))),
        (-.21, ((0, .22, .40, .44), (.18, .22, .28, .44), (0, .22, .26, .30),
                (0, .04, .12, .30), (0, .24, .11, .15), (.33, .37, .04, .46))),
        (.45, ((.06, .19, .42, .46), (.06, .19, .24, .28), (.02, .06, .28, .42),
               (.19, .23, .28, .42), (.23, .36, .30, .34), (.23, .36, .38, .42),
               (.35, .39, .23, .46), (.07, .39, .13, .17), (.35, .39, 0, .17))),
    )
    for x, strokes in letters:
        for a, b, c, d in strokes:
            stroke(x, 5.78, a, b, c, d)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def expect(origin, direction, axis, value):
        hit, point, *_ = scene.ray_cast(graph, origin, direction)
        assert hit and abs(point[axis] - value) < .01, (origin, point, value)

    vertices = [vertex.co for obj in bpy.context.selected_objects for vertex in obj.data.vertices]
    x_extent = max(v.x for v in vertices) - min(v.x for v in vertices)
    depth = max(v.y for v in vertices) - min(v.y for v in vertices)
    assert abs(x_extent - 33.12) < .04 and abs(depth - 11.95) < .04
    assert abs(max(v.y for v in vertices) + min(v.y for v in vertices)) < .001
    assert min(v.z for v in vertices) == 0

    # The front threshold fixes the offset between layout and export coordinates.
    center = -4.76 + depth / (2 * DEPTH_SCALE)

    def export_y(y):
        return (y - center) * DEPTH_SCALE

    for x, y, top in ((-9, 0, 3.90), (9, 0, 3.90), (-5.15, -4.38, 6.37),
                      (5.15, -4.38, 6.37), (1.17, -4.16, 5.34)):
        expect((x, export_y(y), 9), (0, 0, -1), 2, top)
    for x in (-4.62, 4.62):
        assert not scene.ray_cast(graph, (x, -10, 6.16), (0, 1, 0))[0]
    expect((.05, -10, 1.20), (0, 1, 0), 1, export_y(-3.582))
    expect((-.05, -10, 1.20), (0, 1, 0), 1, export_y(-3.57))
    expect((0, -10, 3.45), (0, 1, 0), 1, export_y(-3.38))
    expect((.12, -10, 3.72), (0, 1, 0), 1, export_y(-4.33))
    expect((1.75, -10, 3.20), (0, 1, 0), 1, export_y(-4.315))
    expect((0, 10, 3.45), (0, -1, 0), 1, export_y(2.36))
    expect((0, 10, 3.72), (0, -1, 0), 1, export_y(REFLECTION + 4.33))
    print("Verified both tower tops, lower wings, battlement openings and the recessed segmental arch.")

    bpy.ops.mesh.primitive_plane_add(size=170, location=(0, 0, -.012))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.25, .24, .22, 1)
    bpy.context.object.data.materials.append(ground)
    world = scene.world = bpy.data.worlds.new("Daylight")
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.72, .80, .94, 1)
    background.inputs[1].default_value = .53
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1100, 630
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("forecourt", (-4, -31, 3.8), (0, -2, 3.15), 36.5),
        ("entrance-oblique", (12, -20, 4.0), (0, -4.0, 3.33), 13.2),
        ("track-side", (-9, 30, 3.8), (0, 1.5, 3.15), 36.5),
    ):
        sun.rotation_euler = Vector((.55, -eye[1] / abs(eye[1]) * .8, -1)).to_track_quat("-Z", "Y").to_euler()
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / f"audit/regional-landmarks/{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

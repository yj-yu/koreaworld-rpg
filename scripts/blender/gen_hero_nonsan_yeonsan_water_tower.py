"""Original exterior of the Yeonsan Station water tower. Pass --review for export checks and renders."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
NAME = "nonsan-yeonsan-water-tower"
OUTPUT = ROOT / "public/models/heroes" / f"{NAME}.glb"
TAU = math.tau
SHAFT_TOP = 10.35
DOOR_RADIUS = 0.82
SPRING = 2.30
BASE_RADIUS = 2.64
TANK_RADIUS = 2.05
HEIGHT = 16.20
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"


class Surface:
    """Batch disconnected geometry by surface and store stone variation in vertex colors."""

    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.smooth = []

    def add(self, vertices, faces, color, smooth_faces=()):
        start = len(self.vertices)
        self.vertices.extend(vertices)
        self.colors.extend([(*color, 1)] * len(vertices))
        self.smooth.extend(len(self.faces) + index for index in smooth_faces)
        self.faces.extend(tuple(start + index for index in face) for face in faces)

    def build(self, name, roughness, metallic=0):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for index in self.smooth:
            mesh.polygons[index].use_smooth = True
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for entry, color in zip(colors.data, self.colors):
            entry.color = color
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        nodes = material.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
        color_node = nodes.new("ShaderNodeVertexColor")
        color_node.layer_name = colors.name
        material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
        obj = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(obj)
        obj.data.materials.append(material)


GRANITE = Surface()
IRON = Surface()
TANK = Surface()
INFILL = Surface()


def polar(angle, radius, height):
    return (radius * math.sin(angle), -radius * math.cos(angle), height)


def shaft_radius(height):
    return BASE_RADIUS - 0.056 * height


def block(surface, angles, lows, highs, thickness, offset, color):
    """A short curved masonry block or a segment of the recessed mortar backing."""
    first, last = angles
    lower_a, lower_b = lows
    upper_a, upper_b = highs
    front = [(first, lower_a), (last, lower_b), (last, upper_b), (first, upper_a)]
    if thickness == 0:
        surface.add([polar(a, shaft_radius(z) + offset, z) for a, z in front],
                    ((0, 1, 2, 3),), color)
        return
    vertices = [polar(a, shaft_radius(z) + d, z)
                for d in (offset, offset - thickness) for a, z in front]
    surface.add(vertices, ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1),
                           (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)), color)


def lathe(surface, profile, color, sides=96):
    vertices = [polar(TAU * i / sides, radius, z)
                for radius, z in profile for i in range(sides)]
    faces = [tuple(reversed(range(sides)))]
    for course in range(len(profile) - 1):
        for i in range(sides):
            a, b = course * sides + i, course * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    surface.add(vertices, faces, color, range(1, len(faces) - 1))


def tube(surface, start, end, radius, color, sides=8):
    axis = Vector(end) - Vector(start)
    u = axis.normalized().orthogonal().normalized() * radius
    v = axis.normalized().cross(u)
    vertices = [tuple(Vector(p) + u * math.cos(TAU * i / sides) + v * math.sin(TAU * i / sides))
                for p in (start, end) for i in range(sides)]
    faces = [(i, (i + 1) % sides, (i + 1) % sides + sides, i + sides)
             for i in range(sides)]
    faces.extend([tuple(reversed(range(sides))), tuple(range(sides, 2 * sides))])
    surface.add(vertices, faces, color, range(sides))


def door_clearance(angle):
    if abs(angle) >= 0.355:
        return 0.0
    x = shaft_radius(SPRING) * math.sin(angle)
    return SPRING + math.sqrt(max(0, 1 - (x / DOOR_RADIUS) ** 2)) * DOOR_RADIUS


def masonry():
    rng = random.Random(24048)
    courses = 28
    window_rows = (11, 19)
    window_centers = (-math.pi / 2, 0, math.pi / 2)
    course_height = (SHAFT_TOP - .09) / courses
    for row in range(courses):
        low, high = (.09 + course_height * index for index in (row, row + 1))
        count = 28 if row < 14 else 26
        seams = [-math.pi, math.pi]
        seams.extend(-math.pi + TAU * (i + .5 * (row % 2)) / count + rng.uniform(-.025, .025)
                     for i in range(1, count))
        if low < SPRING + DOOR_RADIUS:
            cuts = 16 if high > SPRING else 1
            seams.extend(-.355 + .71 * i / cuts for i in range(cuts + 1))
        has_windows = row in window_rows or row - 1 in window_rows
        if has_windows:
            seams.extend(center + edge for center in window_centers for edge in (-.11, .11))
        seams = sorted(set(seams))
        for a, b in zip(seams, seams[1:]):
            mid = (a + b) / 2
            if has_windows and any(abs(mid - center) < .11 for center in window_centers):
                block(INFILL, (a, b), (low, low), (high, high), 0, -.23, (.047, .043, .038))
                continue
            # Cut the masonry to the doorway profile and leave the backing recessed.
            door = low < SPRING + DOOR_RADIUS and abs(mid) < .355
            at_a, at_b = (door_clearance(a * .99999), door_clearance(b * .99999)) if door else (0, 0)
            if min(at_a, at_b) >= high:
                continue
            bottom = (min(high - .002, max(low, at_a)), min(high - .002, max(low, at_b)))
            block(GRANITE, (a, b), bottom, (high, high), 0, -.042, (.165, .148, .122))
            # Keep the narrow strips around the curved cut continuous.
            inset = 0 if door else min((b - a) / 8, .0035)
            shade = rng.uniform(.112, .218)
            block(GRANITE, (a + inset, b - inset),
                  tuple(min(high - .015, value + .013) for value in bottom),
                  (high - .012, high - .012), .08, rng.uniform(-.012, .005),
                  (shade, shade * .96, shade * .88))

    for row in window_rows:
        for angle in window_centers:
            sill = .09 + course_height * row
            for low, high in ((sill - .08, sill + .04),
                              (sill + 2 * course_height - .04, sill + 2 * course_height + .11)):
                block(GRANITE, (angle - .151, angle + .151), (low, low), (high, high),
                      .15, .065, (.21, .183, .149))

    lathe(GRANITE, [(BASE_RADIUS, 0), (BASE_RADIUS, .06),
                    (shaft_radius(.09), .09)], (.144, .130, .110))

    # Three projecting bands at the tank seat, above the tapering stone wall.
    lathe(GRANITE, [(shaft_radius(SHAFT_TOP), 10.24), (2.16, 10.37),
                    (2.16, 10.48), (2.21, 10.49), (2.21, 10.59),
                    (2.24, 10.62), (2.24, 10.74), (2.13, 10.81)], (.127, .115, .101))


def opening_trim():
    # The dressed voussoirs follow a projecting flattened stone face.
    for i in range(11):
        a, b = (math.pi * (i + fraction) / 11 for fraction in (.04, .96))
        outer = 1.11 if i == 5 else 1.035
        profile = [(DOOR_RADIUS * math.cos(a), SPRING + DOOR_RADIUS * math.sin(a)),
                   (outer * math.cos(a), SPRING + outer * math.sin(a)),
                   (outer * math.cos(b), SPRING + outer * math.sin(b)),
                   (DOOR_RADIUS * math.cos(b), SPRING + DOOR_RADIUS * math.sin(b))]
        vertices = [(x, -math.sqrt(shaft_radius(z) ** 2 - x ** 2) + depth, z)
                    for depth in (-.035, .13) for x, z in profile]
        GRANITE.add(vertices, ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1),
                               (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)),
                    (.165 + .008 * (i % 4), .147, .123))
    INFILL.add([(-.95, -2.06, .055), (.95, -2.06, .055),
                (.95, -2.06, 3.15), (-.95, -2.06, 3.15)],
               ((0, 1, 2, 3),), (.098, .058, .028))
    green = (.10, .20, .19)
    center_y = -2.42
    for x in (-.79, -.60, -.40, -.20, 0, .20, .40, .60, .79):
        tube(IRON, (x, center_y, .055), (x, center_y, SPRING), .022 if abs(x) < .78 else .035, green)
    for z in (.07, .94, 1.71, SPRING):
        tube(IRON, (-.80, center_y, z), (.80, center_y, z), .025, green)
    for i in range(12):
        a, b = (math.pi * (i + k) / 12 for k in (0, 1))
        def rim(angle):
            return (.79 * math.cos(angle), center_y, SPRING + .79 * math.sin(angle))
        tube(IRON, rim(a), rim(b), .026, green)
        if i in (2, 4, 6, 8, 10):
            tube(IRON, (0, center_y, SPRING), rim(a), .021, green)


def water_tank():
    light_steel = (.43, .47, .49)
    lathe(TANK, [(TANK_RADIUS, 10.78), (TANK_RADIUS, 15.68)], light_steel)
    lathe(TANK, [(2.24, 15.64), (2.25, 15.71), (.085, 16.04)], (.38, .41, .42))
    lathe(TANK, [(.065, 16.02), (.065, HEIGHT)], light_steel, sides=16)
    for z in (10.84, 12.46, 14.11, 15.60):
        lathe(TANK, [(2.051, z), (2.057, z + .026)], (.39, .426, .445))
    # The photographs show faint vertical rows of fasteners on the tank plates.
    for panel in range(6):
        angle = TAU * panel / 6
        for index in range(26):
            z = 10.98 + index * .18
            tube(TANK, polar(angle, 2.048, z), polar(angle, 2.061, z), .011,
                 (.35, .384, .40), sides=5)

    dark_steel = (.108, .127, .127)
    angles = (.79, .99)
    for a in angles:
        tube(IRON, polar(a, 2.21, 10.89), polar(a, 2.21, 15.85), .026, dark_steel)
        for z in (10.93, 12.54, 14.15, 15.60):
            tube(IRON, polar(a, 2.04, z), polar(a, 2.21, z), .021, dark_steel)
    for index in range(18):
        z = 11.0 + .27 * index
        tube(IRON, polar(angles[0], 2.21, z), polar(angles[1], 2.21, z), .018, dark_steel)


masonry()
opening_trim()
water_tank()
GRANITE.build("Granite and joints", .93)
IRON.build("Gate and ladder", .55, .40)
TANK.build("Tank and roof", .58, .36)
INFILL.build("Recessed openings", .88)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_yup=True, export_format="GLB")

if "--review" in sys.argv:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    vertices = [obj.matrix_world @ vertex.co for obj in scene.objects if obj.type == "MESH"
                for vertex in obj.data.vertices]
    bounds = [(min(v[i] for v in vertices), max(v[i] for v in vertices)) for i in range(3)]
    for measured, expected in zip(bounds, ((-2.64, 2.64), (-2.64, 2.64), (0, 16.2))):
        assert all(abs(a - b) < .04 for a, b in zip(measured, expected)), bounds

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for z, radius in ((2, 2.53), (9, 2.14), (13, 2.05), (15.69, 2.24)):
        start = Vector(polar(2.83, 5, z))
        hit, point, *_ = scene.ray_cast(depsgraph, start, Vector((-start.x, -start.y, 0)))
        assert hit and abs(math.hypot(point.x, point.y) - radius) < .065, (z, point)
    for x, z, recess in ((.28, 2.55, True), (.31, 3.18, False), (.72, 2.92, False),
                          (.08, 4.38, True), (.39, 4.38, False)):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector((x, -5, z)), Vector((0, 1, 0)))
        nominal = math.sqrt(shaft_radius(z) ** 2 - x ** 2)
        assert hit and ((point.y + nominal > .12) == recess), (x, z, point)
    print("Confirmed centered bounds, shaft taper, tank and roof widths, arch and window recesses.", flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.64, .72, .84, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .6
    bpy.ops.object.light_add(type="SUN", rotation=(.48, -.60, -.22))
    bpy.context.object.data.energy = 2.5
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.018))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.24, .24, .23, 1)
    bpy.context.object.data.materials.append(ground)
    for label, eye, target, lens, resolution in (
        ("approach", (7, -25, 2.0), (0, 0, 7.7), 42, (640, 820)),
        ("oblique", (19, -15, 20), (0, 0, 8.0), 43, (640, 820)),
        ("entrance", (2.6, -9.4, 1.75), (0, -2.2, 2.45), 39, (690, 710)),
    ):
        bpy.ops.object.camera_add(location=eye)
        camera = bpy.context.object
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.camera = camera
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{NAME}-{label}.jpg")
        bpy.ops.render.render(write_still=True)

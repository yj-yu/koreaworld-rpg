"""Procedural Hakdari water tower. Pass --review for GLB checks and renders."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hampyeong-hakdari-water-tower"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
BASE_RADIUS = 2.83
COURSE = 0.39
CROWN = 9.0
HEIGHT_SCALE = 8.35 / CROWN
RIM_RADIUS = 2.98
COLLAR_RADIUS = 2.73
RIM_TOP = 8.89
WALL = 0.69
SPRING = 2.68
RISE = 0.87
DOOR_EDGE = 0.40
MORTAR = (0.205, 0.188, 0.156)
STONE = (0.35, 0.325, 0.275)

# Blender -Y faces the entrance, corresponding to local GLB +Z.
def radial(angle, radius, height):
    return (radius * math.sin(angle), -radius * math.cos(angle), height * HEIGHT_SCALE)


def radius_at(height):
    return BASE_RADIUS - 0.032 * height


def arch_height(angle):
    return SPRING + RISE * math.sqrt(max(0, 1 - (angle / DOOR_EDGE) ** 2))


class StoneMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def add(self, vertices, faces, color):
        start = len(self.vertices)
        self.vertices.extend(vertices)
        self.colors.extend([(*color, 1)] * len(vertices))
        self.faces.extend(tuple(start + i for i in face) for face in faces)

    def wedge(self, a, b, lows, highs, outer, inner, color, backing=True):
        contour = [(a, lows[0]), (b, lows[1]), (b, highs[1]), (a, highs[0])]
        vertices = [radial(angle, radius_at(z) + offset, z)
                    for offset in (outer, inner) for angle, z in contour]
        faces = [(0, 1, 2, 3), (0, 4, 5, 1), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)]
        if backing:
            faces.append((7, 6, 5, 4))
        self.add(vertices, faces, color)

    def crown(self):
        # The KHS overhead view shows a raised collar inside the outer coping.
        profile = [(2.52, 8.50), (2.64, 8.56), (2.85, 8.77),
                   (RIM_RADIUS, 8.82), (RIM_RADIUS, RIM_TOP),
                   (COLLAR_RADIUS, RIM_TOP), (COLLAR_RADIUS, CROWN),
                   (2.30, CROWN), (1.87, 8.87), (1.87, 8.50)]
        sides = 84
        for section, ((r1, z1), (r2, z2)) in enumerate(zip(profile, profile[1:] + profile[:1])):
            for i in range(sides):
                a, b = (math.tau * index / sides for index in (i, i + 1))
                tone = 0.91 if section in (1, 4) else 1.02
                if section == 1 and i % 3 == 0:
                    tone *= .79
                self.add([radial(a, r1, z1), radial(b, r1, z1),
                          radial(b, r2, z2), radial(a, r2, z2)],
                         [(0, 1, 2, 3)], tuple(c * tone for c in STONE))

    def build(self):
        mesh = bpy.data.meshes.new("stone tower shell")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.validate()
        mesh.update()
        colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
        for entry, color in zip(colors.data, self.colors):
            entry.color = color
        material = bpy.data.materials.new("weathered stone")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.92
        vertex_color = nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(material)


def masonry(mesh):
    rng = random.Random(63021)
    for row in range(22):
        low, high = row * COURSE, (row + 1) * COURSE
        count = 34
        seams = [0, math.tau]
        seams.extend(math.tau * (i + 0.5 * (row % 2)) / count + rng.uniform(-0.022, 0.022)
                     for i in range(1, count))
        windows = []
        if row in (11, 12, 18):
            width = 0.126 if row < 16 else 0.103
            windows.extend((center - width, center + width)
                           for center in (math.pi / 2, math.pi, 3 * math.pi / 2))
            windows.extend([(0, width), (math.tau - width, math.tau)])
        if row < 3:
            windows.extend((center - 0.112, center + 0.112)
                           for center in (math.pi / 2, math.pi, 3 * math.pi / 2))
        seams.extend(edge for window in windows for edge in window)
        if low < SPRING + RISE:
            slices = 14 if high > SPRING else 1
            for side in (0, math.tau - DOOR_EDGE):
                seams.extend(side + DOOR_EDGE * i / slices for i in range(slices + 1))
        seams = sorted(set(seams))
        for a, b in zip(seams, seams[1:]):
            mid = (a + b) / 2
            if any(left < mid < right for left, right in windows):
                continue
            bottom = (low, low)
            at_arch = low < SPRING + RISE and min(mid, math.tau - mid) < DOOR_EDGE
            if at_arch:
                bottom = tuple(max(low, min(high, arch_height(min(t, math.tau - t))))
                               for t in (a, b))
            if min(bottom) >= high - 0.001:
                continue
            mesh.wedge(a, b, bottom, (high, high), -0.04, -WALL, MORTAR)
            if max(bottom) >= high - 0.032 or (at_arch and high > SPRING):
                continue
            joint = min(0.003, (b - a) / 5)
            tone = rng.uniform(0.88, 1.12)
            stone = tuple(value * tone for value in STONE)
            mesh.wedge(a + joint, b - joint, tuple(z + 0.013 for z in bottom),
                       (high - 0.012, high - 0.012), rng.uniform(-0.008, 0.021), -0.048, stone,
                       backing=False)


def doorway(mesh):
    # Jamb courses and nine radial voussoirs give the entry a dressed stone surround.
    for side in (-1, 1):
        a, b = sorted((side * DOOR_EDGE, side * (DOOR_EDGE + 0.14)))
        for row in range(7):
            low, high = SPRING * row / 7, SPRING * (row + 1) / 7
            mesh.wedge(a, b, (low + 0.007,) * 2, (high - 0.007,) * 2,
                       0.12, -0.07, STONE)
    for i in range(9):
        start, end = (math.pi * (i + margin) / 9 for margin in (0.025, 0.975))
        outer_height = RISE + (0.41 if i == 4 else 0.31)
        inner = [(DOOR_EDGE * math.cos(t), SPRING + RISE * math.sin(t)) for t in (start, end)]
        outer = [((DOOR_EDGE + 0.14) * math.cos(t), SPRING + outer_height * math.sin(t))
                 for t in (start, end)]
        contour = [inner[0], outer[0], outer[1], inner[1]]
        vertices = [radial(a, radius_at(z) + d, z)
                    for d in (0.125, -0.09) for a, z in contour]
        faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1),
                 (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)]
        mesh.add(vertices, faces, tuple(c * (0.88 + 0.06 * (i % 4)) for c in STONE))


def verify(scene):
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    measured = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    expected_bounds = [(-RIM_RADIUS, RIM_RADIUS), (-RIM_RADIUS, RIM_RADIUS), (0, CROWN * HEIGHT_SCALE)]
    for pair, expected in zip(measured, expected_bounds):
        assert all(abs(a - b) < 0.005 for a, b in zip(pair, expected)), measured
    graph = bpy.context.evaluated_depsgraph_get()

    def shoot(point, direction, limit):
        x, y, z = point
        if direction[2]:
            limit *= HEIGHT_SCALE
        hit, location, *_ = scene.ray_cast(
            graph, Vector((x, y, z * HEIGHT_SCALE)), Vector(direction), distance=limit)
        location.z /= HEIGHT_SCALE
        return location if hit else None

    # The crown is a ring with a clear bore, and the masonry tapers below it.
    assert shoot((0, 0, 10), (0, 0, -1), 9.95) is None
    for index in range(8):
        angle = math.tau * index / 8
        for radius, height in ((2.68, CROWN), (2.78, RIM_TOP)):
            x, y, _ = radial(angle, radius, 10)
            point = shoot((x, y, 10), (0, 0, -1), 2)
            assert point is not None and abs(point.z - height) < 0.005, point
    for z in (1.74, 6.1, 8.31):
        point = shoot((4, 0, z), (-1, 0, 0), 2)
        assert point is not None and abs(point.x - radius_at(z)) < 0.08

    # The entry is a through opening, with solid springers and a rising arch.
    assert shoot((0, -4, 0.58), (0, 1, 0), 8) is None
    assert shoot((0, -4, 3.42), (0, 1, 0), 2.4) is None
    assert shoot((0, -4, 3.71), (0, 1, 0), 2.4).y < -2.70
    for x in (-1.21, 1.21):
        assert shoot((x, -4, 3.28), (0, 1, 0), 2.4) is not None
    for z in (4.64, 7.19):
        assert shoot((-4, 0, z), (1, 0, 0), 8) is None
        assert shoot((0, -4, z), (0, 1, 0), 8) is None
    print(f"Verified GLB bounds {measured}, stepped hollow crown, taper and arch clearances.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 850
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.58
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.rotation_euler = Vector((4, 6, -8)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.object.data.energy = 1.8
    bpy.context.object.data.angle = 0.12
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -0.005))
    ground = bpy.data.materials.new("preview ground")
    ground.diffuse_color = (0.20, 0.218, 0.171, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("collar-approach", (9.3, -23, 4.35), (0, 0, 4.0), 10.6),
        ("collar-oblique", (12.3, -15.6, 15.4), (0, 0, 4.15), 12.3),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = StoneMesh()
    masonry(stone)
    doorway(stone)
    stone.crown()
    stone.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

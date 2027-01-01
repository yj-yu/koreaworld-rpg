"""Model the Sanhae-ri pagoda in meters and review the reimported GLB with -- --review."""

from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "yeongyang-sanhaeri-stone-brick-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT, BASE_DEPTH = 11.42, 6.93
# Body span, eave span, soffit start, eave top, roof top, underside courses.
ROOFS = (
    (3.52, 4.82, 2.93, 3.78, 4.18, 7),
    (3.32, 4.32, 5.01, 5.65, 6.06, 6),
    (2.88, 3.72, 6.82, 7.45, 7.79, 5),
    (2.47, 3.24, 8.46, 9.02, 9.34, 5),
    (2.10, 2.75, 9.96, 10.51, 10.83, 5),
)
BODY_BASE = 0.61
BODY_COURSE = (ROOFS[0][2] - BODY_BASE) / 18
SILL = BODY_BASE + 4 * BODY_COURSE
LINTEL = BODY_BASE + 12 * BODY_COURSE
HALF_OPENING, RECESS = .41, .57

MUDSTONE = (.244, .184, .13)
MORTAR = (.147, .115, .086)
GRANITE = (.395, .33, .24)
RUBBLE = (.302, .252, .183)


class Pagoda:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.stone_normals = {}
        self.random = Random(187)

    def face(self, points, color, shade=1):
        first = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(tuple(range(first, len(self.vertices))))
        self.colors.extend([tuple(c * shade for c in color) + (1,)] * len(points))

    def box(self, x, y, bottom, top, width, depth, color, bevel=0):
        rings = [(bottom, 0), (top, 0)]
        if bevel:
            rings = [(bottom, bevel), (bottom + bevel, 0),
                     (top - bevel, 0), (top, bevel)]
        corners = [
            [(x + sx * (width / 2 - inset), y + sy * (depth / 2 - inset), z)
             for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            for z, inset in rings
        ]
        self.face(corners[0][::-1], color)
        for lower, upper in pairwise(corners):
            for i, j in ((0, 1), (1, 2), (2, 3), (3, 0)):
                self.face((lower[i], lower[j], upper[j], upper[i]), color)
        self.face(corners[-1], color)

    def course(self, span, low, high, row, niche=False):
        half = span / 2
        core = half - .016
        reveal = HALF_OPENING + .16
        if niche:
            back = -half + RECESS
            self.box(0, (core + back) / 2, low, high, 2 * core, core - back, MORTAR)
            for sign in (-1, 1):
                self.box(sign * (core + reveal) / 2, (back - core) / 2,
                         low, high, core - reveal, back + core, MORTAR)
        else:
            self.box(0, 0, low, high, 2 * core, 2 * core, MORTAR)

        for side in range(4):
            edge = half - (.008 if (row + side) % 2 else 0)
            runs = ((-edge, -reveal), (reveal, edge)) if niche and side == 0 else ((-edge, edge),)
            for left, right in runs:
                count = max(2, round((right - left) / .47))
                pitch = (right - left) / count
                breaks = [left] + [
                    left + pitch * (i + self.random.uniform(-.24, .24))
                    for i in range(1, count)
                ] + [right]
                for a, b in pairwise(breaks):
                    self.stone(side, a, b, low, high, half)

    def stone(self, side, left, right, low, high, half):
        depth = half + self.random.uniform(-.006, .006)
        shade = self.random.uniform(.76, 1.33)

        def rotate(x, y, z):
            return ((x, y, z), (-y, x, z), (-x, -y, z), (y, -x, z))[side]

        face = [rotate(x, -depth, z) for x, z in (
            (left + .005, low + .005), (right - .005, low + .005),
            (right - .005, high - .005), (left + .005, high - .005),
        )]
        back = [rotate(x, -half + .018, z) for x, z in (
            (left + .002, low + .002), (right - .002, low + .002),
            (right - .002, high - .002), (left + .002, high - .002),
        )]
        start = len(self.vertices)
        self.vertices.extend(face + back)
        self.colors.extend([tuple(c * shade for c in MUDSTONE) + (1,)] * 4)
        self.colors.extend([tuple(c * shade * .80 for c in MUDSTONE) + (1,)] * 4)
        normal = rotate(0, -1, 0)
        self.stone_normals[len(self.faces)] = normal
        self.faces.append(tuple(start + i for i in range(4)))
        for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
            self.stone_normals[len(self.faces)] = normal
            self.faces.append(tuple(start + i for i in (b, a, a + 4, b + 4)))

    def foundation(self):
        for i, (span, depth) in enumerate(((6.65, BASE_DEPTH), (6.05, 6.30),
                                           (5.36, 5.59), (4.71, 4.92))):
            self.box(0, 0, i * .065, (i + 1) * .065, span, depth, RUBBLE, .016)
        self.course(4.39, .26, .49, 0)
        self.course(3.98, .49, .55, 1)
        self.course(3.74, .55, BODY_BASE, 2)

    def niche(self):
        front = -ROOFS[0][0] / 2
        for sign in (-1, 1):
            self.box(sign * (HALF_OPENING + .08), front + .08, SILL, LINTEL,
                     .16, .23, GRANITE, .014)
        self.box(0, front + .08, SILL - .13, SILL, 1.14, .30, GRANITE, .018)
        self.box(0, front + .065, LINTEL, LINTEL + .24, 1.14, .21, GRANITE, .018)
        # Low rounded molding above the rectangular clear opening.
        def molding(t, rx, rz):
            return (rx * cos(t), front - .047, LINTEL + .026 + rz * sin(t))
        for i in range(16):
            a, b = i * pi / 16, (i + 1) * pi / 16
            self.face((molding(a, .49, .17), molding(b, .49, .17),
                       molding(b, .46, .135), molding(a, .46, .135)), GRANITE, 1.12)

    def build(self):
        self.foundation()
        low = BODY_BASE
        row = 3
        for tier, (body, lip, soffit, rim, top, underside) in enumerate(ROOFS):
            rows = 18 if tier == 0 else 6
            for i in range(rows):
                a = low + (soffit - low) * i / rows
                b = low + (soffit - low) * (i + 1) / rows
                band = .17 if tier and i in (1, 2) else 0
                self.course(body + band, a, b, row, tier == 0 and 4 <= i < 12)
                row += 1
            for i in range(underside):
                a = soffit + (rim - soffit) * i / underside
                b = soffit + (rim - soffit) * (i + 1) / underside
                self.course(body + (lip - body) * (i + 1) / underside, a, b, row)
                row += 1
            neck = ROOFS[tier + 1][0] if tier < 4 else 1.22
            for i in range(5):
                a = rim + (top - rim) * i / 5
                b = rim + (top - rim) * (i + 1) / 5
                self.course(lip + (neck - lip) * (i + 1) / 5, a, b, row)
                row += 1
            low = top
        self.niche()
        self.box(0, 0, low, 11.06, 1.21, 1.18, MUDSTONE, .03)
        self.box(0, 0, 11.06, 11.29, 1.35, 1.30, MUDSTONE, .03)
        self.box(0, 0, 11.29, HEIGHT, 1.29, 1.26, MUDSTONE, .022)

        mesh = bpy.data.meshes.new("Pagoda masonry")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        normals = [(0, 0, 0)] * len(mesh.loops)
        for index, normal in self.stone_normals.items():
            polygon = mesh.polygons[index]
            polygon.use_smooth = True
            for loop in polygon.loop_indices:
                normals[loop] = normal
        mesh.normals_split_custom_set(normals)
        color = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
        for datum, value in zip(color.data, self.colors):
            datum.color = value
        material = bpy.data.materials.new("Stone")
        material.use_nodes = True
        nodes = material.node_tree
        vertex_color = nodes.nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = color.name
        shader = nodes.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .92
        nodes.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new("Sanhae-ri pagoda", mesh))


def verify(scene):
    points = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    assert abs(max(p.y for p in points) - BASE_DEPTH / 2) < .001
    assert abs(min(p.y for p in points) + BASE_DEPTH / 2) < .001
    graph = bpy.context.evaluated_depsgraph_get()

    def front(z, x=0):
        hit, point, *_ = scene.ray_cast(graph, (x, -8, z), (0, 1, 0))
        assert hit, (x, z)
        return -point.y

    low = BODY_BASE
    for tier, (body, lip, soffit, rim, top, steps) in enumerate(ROOFS):
        measured = [front(soffit + (rim - soffit) * (i + .5) / steps) for i in range(steps)]
        assert all(b - a > .035 for a, b in pairwise(measured)), measured
        assert abs(2 * measured[-1] - lip) < .035
        upper = [front(rim + (top - rim) * (i + .5) / 5) for i in range(5)]
        assert all(a - b > .035 for a, b in pairwise(upper)), upper
        if tier:
            pitch = (soffit - low) / 6
            relief = [front(low + pitch * (i + .5)) - body / 2 for i in range(6)]
            assert all(p > .065 if i in (1, 2) else abs(p) < .02
                       for i, p in enumerate(relief)), relief
        low = top
    center = (SILL + LINTEL) / 2
    assert abs(front(center) - (ROOFS[0][0] / 2 - RECESS)) < .002
    for side in (-1, 1):
        assert front(center, side * .49) > ROOFS[0][0] / 2
    assert front(LINTEL + .11) > ROOFS[0][0] / 2
    print("Verified overall height, five stepped roofs, four projecting bands and the blind south niche.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.57, .60, .65, 1)
    background.inputs["Strength"].default_value = .7
    bpy.ops.object.light_add(type="SUN")
    light = bpy.context.object
    light.rotation_euler = Vector((.65, .60, -1)).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 2.2
    light.data.angle = .12
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for name, location, target, lens, size in (
        ("south-oblique", (-8, -22, 2.6), (0, 0, 5.5), 60, (720, 900)),
        ("south-niche", (-1.0, -7.0, 1.58), (0, -1.25, 1.70), 51, (880, 680)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = size
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    Pagoda().build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

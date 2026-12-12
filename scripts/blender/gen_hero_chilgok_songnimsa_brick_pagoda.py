"""Build Songnimsa's brick pagoda and optionally review the exported GLB."""

from itertools import pairwise
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "chilgok-songnimsa-brick-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT, BASE = 16.10, 7.30
BRICK = (.155, .131, .113)
MORTAR = (.106, .097, .084)
GRANITE = (.33, .295, .239)
EARTH = (.23, .145, .074)
BRONZE = (.108, .128, .097)
# Estimated body and eave widths and vertical landmarks, in meters.
# The three course counts per tier are from the KHS digital record.
TIERS = (
    (3.83, 5.48, 3.70, 4.43, 5.31, 31, 9, 11),
    (2.73, 4.48, 6.42, 7.00, 7.67, 10, 7, 9),
    (2.32, 3.63, 8.42, 8.94, 9.46, 9, 7, 8),
    (1.93, 2.83, 10.11, 10.53, 10.94, 8, 6, 7),
    (1.61, 2.23, 11.49, 11.79, 12.13, 7, 4, 5),
)
SEAT_TOP = 12.40
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))


def course_spans(start, end, count, curve=1):
    return [start + (end - start) * (i / count) ** curve for i in range(1, count + 1)]


class Model:
    def __init__(self):
        self.vertices, self.faces, self.colors = [], [], []
        self.random = Random(189)

    def face(self, points, color, shade=1):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(tuple(range(start, len(self.vertices))))
        self.colors.extend([tuple(c * shade for c in color) + (1,)] * len(points))

    def square_band(self, lower, upper, z0, z1, color, center=(0, 0)):
        x, y = center
        a = [(x + sx * lower / 2, y + sy * lower / 2, z0) for sx, sy in CORNERS]
        b = [(x + sx * upper / 2, y + sy * upper / 2, z1) for sx, sy in CORNERS]
        self.face(a[::-1], color)
        self.face(b, color)
        for i in range(4):
            j = (i + 1) % 4
            self.face((a[i], a[j], b[j], b[i]), color)

    def base(self):
        self.square_band(BASE, 7.27, 0, .15, GRANITE)
        self.square_band(7.02, 7.00, .15, .44, GRANITE)
        spans = (-3.50, -3.04, -2.13, -1.78, -.90, -.55, .55, .90, 1.78, 2.13, 3.04, 3.50)
        for side in range(4):
            for index, (left, right) in enumerate(pairwise(spans)):
                mid = (left + right) / 2
                half = (right - left) / 2 - .008
                projection = 3.54 if index % 2 == 0 else 3.511
                self.face([
                    self.wall(side, x, projection, z)
                    for x, z in ((mid - half, .17), (mid + half, .17),
                                 (mid + half, .42), (mid - half, .42))
                ], GRANITE, self.random.uniform(.72, 1.02))
        self.square_band(7.24, 7.22, .44, .56, GRANITE)
        self.square_band(6.59, 6.24, .56, .85, EARTH)
        for side in range(4):
            for index in range(9):
                x = (index - 4) * .70
                height = .17 + self.random.uniform(-.040, .039)
                distance = 3.31 + self.random.uniform(-.025, .030)
                self.face([self.wall(side, u, distance - (z - .56) * .46, z)
                           for u, z in ((x - .335, .57), (x + .335, .57),
                                        (x + .284, .57 + height), (x - .295, .55 + height))],
                          GRANITE, self.random.uniform(.56, .94))
        self.square_band(4.14, 4.09, .85, .99, GRANITE)
        self.square_band(4.00, 3.92, .99, 1.05, GRANITE)

    @staticmethod
    def wall(side, x, distance, z):
        return ((x, -distance, z), (distance, x, z),
                (-x, distance, z), (-distance, -x, z))[side]

    def bricks(self, width, z0, z1, row, filled_niche=False):
        half = width / 2
        self.square_band(width - .005, width - .005, z0, z1, MORTAR)
        for side in range(4):
            # Half-brick starts alternate along each face to break vertical joints.
            count = round(width / .27)
            pitch = width / count
            offset = .5 if (row + side) % 2 else 0
            edges = [-half] + [
                -half + (column + offset + self.random.uniform(-.10, .10)) * pitch
                for column in range(1, count)
            ] + [half]
            for left, right in pairwise(edges):
                shade = self.random.uniform(.69, 1.36)
                warmth = self.random.random()
                color = tuple(a + warmth ** 3 * (b - a)
                              for a, b in zip(BRICK, (.225, .178, .120)))
                if filled_niche and side == 0 and abs((left + right) / 2) < .47:
                    shade *= .85
                self.face([
                    self.wall(side, x, half, z)
                    for x, z in ((left + .003, z0 + .003), (right - .003, z0 + .003),
                                 (right - .003, z1 - .003), (left + .003, z1 - .003))
                ], color, shade)

    def stack(self):
        low, row = 1.05, 0
        for index, (body, lip, soffit, rim, top, walls, lower, upper) in enumerate(TIERS):
            next_body = TIERS[index + 1][0] if index < 4 else 1.00
            spans = ([body] * walls, course_spans(body, lip, lower, 1.10),
                     course_spans(lip, next_body, upper, .81))
            for widths, end in zip(spans, (soffit, rim, top)):
                start = low
                for course, width in enumerate(widths):
                    high = start + (end - start) * (course + 1) / len(widths)
                    self.bricks(width, low, high, row, index == 0 and 5 <= row <= 17)
                    low = high
                    row += 1
        for i, width in enumerate((1.0, 1.13, 1.17)):
            self.bricks(width, 12.13 + i * .07, 12.13 + (i + 1) * .07, row + i)
        self.square_band(1.26, 1.26, 12.34, SEAT_TOP, BRONZE)

    def turned(self, profile, center=(0, 0), segments=16):
        x, y = center
        rings = [[(x + r * cos(tau * i / segments), y + r * sin(tau * i / segments), z)
                  for i in range(segments)] for z, r in profile]
        self.face(rings[0][::-1], BRONZE)
        for lower, upper in pairwise(rings):
            for i in range(segments):
                j = (i + 1) % segments
                self.face((lower[i], lower[j], upper[j], upper[i]), BRONZE)
        self.face(rings[-1], BRONZE)

    def hoop(self, angle, height, radius=.134):
        # Vertical openwork loops around each wheel, with true openings.
        rings = []
        for i in range(10):
            theta = tau * i / 10
            ring = []
            for j in range(5):
                section = tau * j / 5
                r = radius + .026 * cos(section)
                offset = .24 + r * cos(theta)
                cross = .026 * sin(section)
                ring.append((offset * cos(angle) - cross * sin(angle),
                             offset * sin(angle) + cross * cos(angle),
                             height + r * sin(theta)))
            rings.append(ring)
        for lower, upper in zip(rings, rings[1:] + rings[:1]):
            for j in range(5):
                k = (j + 1) % 5
                self.face((lower[j], upper[j], upper[k], lower[k]), BRONZE)

    def finial(self):
        self.turned([(SEAT_TOP, .29), (12.48, .33), (12.61, .28),
                     (12.70, .13), (12.78, .14), (12.91, .28), (12.97, .21)])
        self.turned([(12.69, .072), (14.88, .061), (15.49, .037), (15.99, .024)])
        for height in (13.26, 13.84, 14.42):
            self.turned([(height - .13, .20), (height - .08, .33),
                         (height - .025, .34), (height + .04, .15)])
            for i in range(8):
                self.hoop(i * pi / 4, height + .065)
        for height, radius in ((15.54, .078), (15.78, .066), (16.04, .071)):
            self.turned([(height - .06, .021), (height - .035, radius * .8),
                         (height, radius), (height + .037, radius * .73), (height + .06, .015)])
        for x, y in CORNERS:
            self.turned([(12.20, .065), (12.27, .048), (12.34, .025)],
                        (.56 * x, .56 * y), 8)

    def build(self):
        self.base()
        self.stack()
        self.finial()
        mesh = bpy.data.meshes.new("Granite, brick and finial")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        attr = mesh.color_attributes.new(name="Masonry color", type="BYTE_COLOR", domain="POINT")
        for datum, color in zip(attr.data, self.colors):
            datum.color = color
        material = bpy.data.materials.new("Pagoda")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .84
        colors = nodes.new("ShaderNodeVertexColor")
        colors.layer_name = attr.name
        material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new("Songnimsa brick pagoda", mesh))


def verify(scene):
    points = [obj.matrix_world @ vertex.co
              for obj in scene.objects for vertex in obj.data.vertices]
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + BASE / 2) < .001
        assert abs(max(p[axis] for p in points) - BASE / 2) < .001
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def check(width, at):
        for origin, direction in (((.057, -8, at), (0, 1, 0)), ((8, .057, at), (-1, 0, 0))):
            hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
            assert hit and abs(max(abs(point.x), abs(point.y)) * 2 - width) < .007, (width, at, point)

    low = 1.05
    for index, (body, lip, soffit, rim, top, walls, lower, upper) in enumerate(TIERS):
        for i in (0, walls - 1):
            check(body, low + (soffit - low) * (i + .5) / walls)
        next_body = TIERS[index + 1][0] if index < 4 else 1.00
        for start, end, widths in (
            (soffit, rim, course_spans(body, lip, lower, 1.10)),
            (rim, top, course_spans(lip, next_body, upper, .81)),
        ):
            for i, width in enumerate(widths):
                check(width, start + (end - start) * (i + .5) / len(widths))
        low = top
    print("Verified centered bounds, five-tier taper, and all 73 roof courses on two faces.")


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
    sky = scene.world.node_tree.nodes.get("Background")
    sky.inputs["Color"].default_value = (.62, .69, .78, 1)
    sky.inputs["Strength"].default_value = .65
    bpy.ops.object.light_add(type="SUN")
    light = bpy.context.object
    light.rotation_euler = Vector((.54, .68, -1)).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 2.6
    light.data.angle = .16
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for name, location, target, lens, size in (
        ("courtyard", (-11, -26, 2.2), (0, 0, 7.75), 47, (700, 1000)),
        ("roof-courses", (-6, -10, 3.1), (0, -.8, 5.4), 52, (950, 760)),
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
    Model().build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

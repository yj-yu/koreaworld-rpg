"""Build Silleuksa's brick pagoda. Pass -- --review to reimport, check and render."""

from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeoju-silleuksa-brick-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 9.40

GRANITE = (.32, .296, .257)
STONE_JOINT = (.154, .138, .112)
BRICK = (.153, .138, .123)
MORTAR = (.48, .421, .33)
EAVE = (.117, .104, .090)

# Course widths and top elevations, above the shallow foundation.
BASE_COURSES = (
    (4.30, .39), (4.30, .82), (4.34, 1.08), (4.02, 1.46),
    (4.06, 1.72), (3.67, 2.00), (3.13, 2.23),
)
# Body width, roof underside elevation and brick course count per body.
BODIES = (
    (2.04, 3.65, 12), (1.83, 4.83, 11), (1.64, 5.93, 11),
    (1.42, 6.94, 10), (1.18, 7.83, 9), (.90, 8.38, 5),
)
EAVES = (2.25, 2.00, 1.82, 1.58, 1.31, 1.00)


class Masonry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.brick_normals = {}
        self.random = Random(226)

    def prism(self, sections, color):
        start = len(self.vertices)
        count = len(sections[0])
        for section in sections:
            self.vertices.extend(section)
            shade = self.random.uniform(.95, 1.05)
            self.colors.extend([tuple(c * shade for c in color) + (1,)] * count)
        self.faces.append(tuple(start + i for i in reversed(range(count))))
        for level in range(len(sections) - 1):
            lower = start + level * count
            upper = lower + count
            for i in range(count):
                j = (i + 1) % count
                self.faces.append((lower + i, lower + j, upper + j, upper + i))
        last = start + (len(sections) - 1) * count
        self.faces.append(tuple(last + i for i in range(count)))

    def block(self, x, y, low, high, width, depth, color, bevel=0):
        def ring(z, inset):
            return [(x + sx * (width / 2 - inset), y + sy * (depth / 2 - inset), z)
                    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

        sections = [ring(low, bevel), ring(high, bevel)]
        if bevel:
            sections[1:1] = [ring(low + bevel, 0), ring(high - bevel, 0)]
        shade = self.random.uniform(.72, 1.23)
        self.prism(sections, tuple(c * shade for c in color))

    def brick_face(self, side, first, last, low, high, half):
        start = len(self.vertices)
        normal = ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))[side]
        for depth in (half, half - .016):
            for u, z in ((first, low), (last, low), (last, high), (first, high)):
                x, y = ((u, -depth), (depth, u), (-u, depth), (-depth, -u))[side]
                self.vertices.append((x, y, z))
        shade = self.random.uniform(.71, 1.27)
        self.colors.extend([tuple(c * shade for c in BRICK) + (1,)] * 8)
        # The recessed back ends inside the mortar core.
        faces = [(0, 1, 2, 3), (1, 0, 4, 5), (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)]
        for face in faces:
            self.brick_normals[len(self.faces)] = normal
            self.faces.append(tuple(start + i for i in face))

    def square_course(self, low, high, width, color, lift=0):
        def ring(z):
            half = width / 2
            return [(x * half, y * half, z + rise * lift)
                    for x, y, rise in ((-1, -1, 1), (0, -1, 0), (1, -1, 1), (1, 0, 0),
                                       (1, 1, 1), (0, 1, 0), (-1, 1, 1), (-1, 0, 0))]

        self.prism([ring(low), ring(high)], color)

    def ring_of_blocks(self, width, low, high, count, stagger, color, joint, depth, bevel=0):
        half = width / 2
        # Alternate the through corners so the returns read as bonded masonry.
        for side in range(4):
            through = (side + stagger) % 2 == 0
            edge = half if through or color == BRICK else half - depth
            boundaries = [-edge]
            for i in range(1, count):
                fraction = (i - .35 * stagger) / count
                offset = self.random.uniform(-.12, .12) * (2 * edge / count)
                boundaries.append(-edge + 2 * edge * fraction + offset)
            boundaries.append(edge)

            for first, last in zip(boundaries, boundaries[1:]):
                if color == BRICK:
                    self.brick_face(side, first + joint / 2, last - joint / 2,
                                    low + joint / 2, high - joint / 2, half)
                    continue
                length = last - first - joint
                along = (first + last) / 2
                across = half - depth / 2
                x, y = ((along, -across), (across, along),
                        (-along, across), (-across, -along))[side]
                sx, sy = (length, depth) if side % 2 == 0 else (depth, length)
                self.block(x, y, low + joint / 2, high - joint / 2, sx, sy, color, bevel)

    def crown(self):
        self.prism([
            [(radius * cos(i * pi / 8), radius * sin(i * pi / 8), z) for i in range(16)]
            for z, radius in (
                (8.72, .27), (8.78, .29), (8.84, .24), (8.88, .15),
                (8.92, .143), (8.96, .156), (9.00, .126), (9.07, .116),
                (9.11, .14), (9.15, .132), (9.18, .18), (9.24, .19),
                (9.28, .155), (9.31, .085), (9.34, .09), (9.38, .05), (HEIGHT, .014),
            )
        ], GRANITE)

    def model(self):
        self.block(0, 0, 0, .13, 4.64, 4.64, GRANITE, .025)
        low = .13
        for index, (width, high) in enumerate(BASE_COURSES):
            self.square_course(low, high, width - .10, STONE_JOINT)
            self.ring_of_blocks(width, low, high, 4, index % 2, GRANITE, .023, .31, .023)
            low = high

        # Three visibly separate stones make up each low axial projection.
        for side in range(4):
            for low, high, width, extension in (
                (.13, .40, .54, .25), (.40, .67, .36, .18), (.67, 1.12, .34, .16),
            ):
                reach = 2.17 + extension / 2 - .035
                x, y = ((0, -reach), (reach, 0), (0, reach), (-reach, 0))[side]
                sx, sy = (extension + .13, width) if side % 2 else (width, extension + .13)
                self.block(x, y, low, high, sx, sy, GRANITE, .018)

        self.square_course(2.23, 2.32, 2.39, GRANITE)
        for z, width in ((2.32, 2.32), (2.40, 2.22), (2.48, 2.12)):
            self.square_course(z, z + .08, width, EAVE)

        low = 2.56
        next_widths = tuple(body[0] for body in BODIES[1:]) + (.54,)
        for index, ((width, top, rows), eave, next_width) in enumerate(zip(BODIES, EAVES, next_widths)):
            rise = (top - low) / rows
            for row in range(rows):
                # A shallow batter and staggered joints follow the photographed shafts.
                row_width = width - .052 * row / rows
                z = low + row * rise
                self.square_course(z, z + rise, row_width - .018, MORTAR)
                self.ring_of_blocks(row_width, z, z + rise, max(4, round(width / .185)),
                                    row % 2, BRICK, .019, .072)
            z = top
            soffits = 2 if index < 3 else 1
            for step in range(1, soffits + 1):
                span = width + (eave - width) * step / (soffits + 1)
                self.square_course(z, z + .05, span, EAVE, .018)
                z += .05
            self.square_course(z, z + .060, eave, BRICK, .026)
            z += .060
            treads = 4 if index == 0 else 2
            for step in range(1, treads + 1):
                span = eave + (next_width - eave) * step / (treads + 1)
                self.square_course(z, z + .049, span, EAVE, .018)
                z += .049
            low = z

        self.square_course(low, 8.72, .55, BRICK)
        self.crown()

    def link(self):
        mesh = bpy.data.meshes.new("Brick and granite")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        normals = [(0, 0, 0)] * len(mesh.loops)
        for index, normal in self.brick_normals.items():
            for loop in mesh.polygons[index].loop_indices:
                normals[loop] = normal
        mesh.normals_split_custom_set(normals)
        colors = mesh.color_attributes.new(name="Masonry", type="FLOAT_COLOR", domain="POINT")
        for item, color in zip(colors.data, self.colors):
            item.color = color

        material = bpy.data.materials.new("Masonry")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        color_node = nodes.new("ShaderNodeVertexColor")
        color_node.layer_name = colors.name
        shader = nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = .94
        material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        obj = bpy.data.objects.new("Silleuksa brick pagoda", mesh)
        bpy.context.collection.objects.link(obj)


def verify(scene):
    points = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(max(p[axis] for p in points) + min(p[axis] for p in points)) < .001

    graph = bpy.context.evaluated_depsgraph_get()
    for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        def surface(z, offset=0):
            origin = (4 * dx - offset * dy, 4 * dy + offset * dx, z)
            hit, point, *_ = scene.ray_cast(graph, origin, (-dx, -dy, 0))
            assert hit, (origin, z)
            return dx * point.x + dy * point.y

        for z in (.28, .52, .94):
            assert surface(z) - surface(z, .38) > .10, (dx, dy, z)
        next_widths = tuple(body[0] for body in BODIES[1:]) + (.54,)
        for index, ((width, top, _), eave, next_width) in enumerate(zip(BODIES, EAVES, next_widths)):
            soffits = 2 if index < 3 else 1
            for step in range(1, soffits + 1):
                span = width + (eave - width) * step / (soffits + 1)
                assert abs(surface(top + (step - .5) * .05) - span / 2) < .001
            lip = top + soffits * .05
            assert abs(surface(lip + .030) - eave / 2) < .001
            treads = 4 if index == 0 else 2
            for step in range(1, treads + 1):
                span = eave + (next_width - eave) * step / (treads + 1)
                assert abs(surface(lip + .060 + (step - .5) * .049) - span / 2) < .001
    print("Reimport verified centered base, 9.40 m height, four axial projections and six stepped roofs.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Neutral sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs["Color"].default_value = (.52, .55, .61, 1)
    sky.inputs["Strength"].default_value = .65

    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.55, .34, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2
    sun.data.angle = .18

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale, resolution in (
        ("approach", (5.8, -16, 4.9), (0, 0, 4.65), 10.3, (680, 900)),
        ("base-detail", (3.6, -8, 2.65), (0, 0, 1.22), 6.6, (850, 510)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    masonry = Masonry()
    masonry.model()
    masonry.link()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

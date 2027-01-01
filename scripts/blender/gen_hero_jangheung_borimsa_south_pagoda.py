"""Build the Borimsa south pagoda. Pass -- --review for GLB checks and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jangheung-borimsa-south-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 5.40  # Academy of Korean Studies, south pagoda.
FOOTING = 3.05
CAP_THICKNESS, CAP_PROP = .166, .039  # Published face averages, KJAH 307, table 1.
STONE = (.35, .31, .255)
COURSE = .036
# Body base, underside of first corbel, roof shoulder, body span, eave span.
STORIES = (
    (1.79, 2.58, 3.00, 1.02, 1.84),
    (3.065, 3.34, 3.72, .80, 1.44),
    (3.775, 4.02, 4.35, .60, 1.05),
)
RING_CENTERS = (4.83, 4.99, 5.15)


def square_ring(z, span, lift=0, *, curved=False):
    half = span / 2
    clip = min(.024, span * .07)
    # Sample the edge more densely near the upturned ends.
    edge = (-half + clip, -.78 * half, -.48 * half, 0,
            .48 * half, .78 * half, half - clip)
    if not curved:
        edge = (-half + clip, 0, half - clip)
    points = []
    for side in range(4):
        for offset in edge:
            x, y = offset, -half
            for _ in range(side):
                x, y = -y, x
            rise = lift * (abs(offset) / (half - clip)) ** 3
            points.append((x, y, z + rise))
    return points


class Stonework:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def profile(self, rings, color):
        start = len(self.vertices)
        count = len(rings[0])
        self.vertices.extend(point for ring in rings for point in ring)
        self.faces.append(tuple(range(start + count - 1, start - 1, -1)))
        self.colors.append(color)
        for level in range(len(rings) - 1):
            base = start + level * count
            for index in range(count):
                other = (index + 1) % count
                self.faces.append((base + index, base + other,
                                   base + count + other, base + count + index))
                shade = (1, .98, .96, .99)[(index + level) % 4]
                self.colors.append(tuple(channel * shade for channel in color))
        top = start + (len(rings) - 1) * count
        self.faces.append(tuple(range(top, top + count)))
        self.colors.append(color)

    def square(self, *sections, color=STONE):
        curved = any(len(section) == 3 for section in sections)
        self.profile([square_ring(*section, curved=curved) for section in sections], color)

    def round(self, *sections, color=STONE):
        self.profile([[(radius * math.cos(i * math.tau / 24),
                        radius * math.sin(i * math.tau / 24), z)
                       for i in range(24)] for z, radius in sections], color)

    def panel(self, bottom, top, width, center_pier=False, post_ratio=.105):
        self.square((bottom, width), (top, width))
        post = width * post_ratio
        corner = (width - post) / 2 - .014
        offsets = (-corner, 0, corner) if center_pier else (-corner, corner)
        for side in range(4):
            angle = side * math.pi / 2
            cosine, sine = math.cos(angle), math.sin(angle)
            for offset in offsets:
                rings = []
                for z, span in ((bottom, post * .94), (bottom + .025, post),
                                (top - .025, post), (top, post * .94)):
                    points = square_ring(z, span)
                    rings.append([((x + offset) * cosine - (y * .24 - width / 2) * sine,
                                   (x + offset) * sine + (y * .24 - width / 2) * cosine, height)
                                  for x, y, height in points])
                self.profile(rings, (.37, .33, .27))

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        material = bpy.data.materials.new("granite")
        material.use_nodes = True
        shader = material.node_tree.nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = .86
        attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
        attribute.layer_name = "Color"
        material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, color in zip(mesh.polygons, self.colors):
            for index in polygon.loop_indices:
                colors.data[index].color = (*color, 1)
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def corbel_span(body, eave, course):
    return body + (eave - body) * (.11 + .125 * course)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Stonework()
    stone.square((0, FOOTING), (.105, FOOTING), (.155, 2.95))
    stone.square((.155, 2.64), (.235, 2.64), (.260, 2.56))
    stone.panel(.260, .398, 2.52, center_pier=True, post_ratio=.075)
    stone.square((.398, 2.52), (.440, 2.56), (.486, 2.52))
    stone.panel(.486, 1.56, 1.97, center_pier=True, post_ratio=.085)
    cap_top = 1.56 + CAP_THICKNESS
    stone.square((1.56, 2.08), (1.56 + CAP_PROP, 2.08),
                 (1.56 + CAP_PROP, 2.46), (cap_top - .035, 2.46),
                 (cap_top, 2.30))
    # A rounded profile under a square step, as described by the Academy.
    stone.square((cap_top, 1.30), (1.738, 1.29), (1.752, 1.25),
                 (1.763, 1.18), (1.763, 1.10), (1.79, 1.10))

    for index, (bottom, soffit, shoulder, body, eave) in enumerate(STORIES):
        stone.panel(bottom, soffit, body, post_ratio=(.135, .085, .075)[index])
        courses = []
        for course in range(5):
            span = corbel_span(body, eave, course)
            height = soffit + course * COURSE
            courses.extend(((height, span), (height + COURSE, span)))
        edge = soffit + 5 * COURSE
        stone.square(*courses, (edge + .030, eave - .045, .061),
                     (edge + .038, eave, .088), (edge + .096, eave, .105),
                     (edge + .112, eave - .055, .096),
                     (shoulder, body - .028), color=(.37, .33, .28))
        if index < 2:
            next_base, _, _, next_body, _ = STORIES[index + 1]
            step = (shoulder + next_base) / 2
            stone.square((shoulder, next_body + .132), (step, next_body + .132),
                         (step, next_body + .065), (next_base, next_body + .065))

    stone.square((4.35, .51), (4.48, .49), (4.48, .56), (4.52, .56))
    stone.round((4.52, .181), (4.55, .205), (4.59, .179), (4.63, .142))
    stone.round((4.63, .109), (4.67, .174), (4.71, .178), (4.75, .103))
    # Three bead rings on the south tower, with a separate canopy and jewel.
    stone.round((4.745, .094), (5.29, .087))
    for height, radius in zip(RING_CENTERS, (.157, .149, .139)):
        stone.round((height - .054, .088), (height - .031, radius * .97),
                    (height + .018, radius), (height + .047, radius * .78))
    stone.round((5.20, .105), (5.225, .143), (5.265, .136), (5.292, .069))
    stone.round((5.292, .053), (5.329, .070), (5.37, .055), (HEIGHT, .004))
    stone.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -FOOTING / 2, FOOTING / 2),
                            (1, -FOOTING / 2, FOOTING / 2), (2, 0, HEIGHT)):
        assert math.isclose(min(point[axis] for point in points), low, abs_tol=1e-5)
        assert math.isclose(max(point[axis] for point in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()

    def depth(height, direction, offset=0):
        tangent = Vector((-direction.y, direction.x, 0))
        origin = 4 * direction + offset * tangent + Vector((0, 0, height))
        hit, point, *_ = scene.ray_cast(graph, origin, -direction)
        assert hit, (height, direction, offset)
        return point.dot(direction)

    for side in range(4):
        angle = side * math.pi / 2
        direction = Vector((math.sin(angle), -math.cos(angle), 0))
        for _, soffit, _, body, eave in STORIES:
            for course in range(5):
                sample = depth(soffit + (course + .5) * COURSE, direction)
                assert math.isclose(sample, corbel_span(body, eave, course) / 2, abs_tol=1e-5)
            edge = soffit + 5 * COURSE
            assert math.isclose(depth(edge + .065, direction), eave / 2, abs_tol=1e-5)
            offset = eave / 2 - .028
            for corner in (-offset, offset):
                assert abs(depth(edge + .151, direction, corner) - eave / 2) < .012
            assert depth(edge + .151, direction) < eave / 2 - .05
        for center in RING_CENTERS:
            assert depth(center, direction) > depth(center + .049, direction) + .030

    print("Verified GLB bounds, 60 corbel samples, 24 lifted corners and three separated finial rings.")
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.use_nodes = True
    ground.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.26, .24, .20, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.78, .84, .96, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.52, .54, -.68)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2, .14
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 720, 900
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens in (
        ("approach", (1.0, -11.0, 2.30), (0, 0, 2.70), 53),
        ("eaves-and-crown", (3.3, -5.2, 1.60), (0, 0, 3.83), 58),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

"""Build the Samhwasa pagoda. Pass -- --review for GLB checks and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "donghae-samhwasa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT, STONE_HEIGHT = 4.80, 3.60  # Academy of Korean Studies
FOOTING = 1.98
STONE = (.30, .27, .23)
IRON = (.12, .083, .049)
COURSE = .033
# Body base, soffit base, roof shoulder, body width, full eave width.
STORIES = (
    (1.61, 2.17, 2.52, .85, 1.36),
    (2.58, 2.76, 3.06, .61, 1.16),
    (3.11, 3.26, 3.49, .49, .96),
)


def square_ring(z, span, lift=0):
    half = span / 2
    clip = min(.014, span * .07)
    return [(x, y, z + rise) for x, y, rise in (
        (-half + clip, -half, lift), (0, -half, 0), (half - clip, -half, lift),
        (half, -half + clip, lift), (half, 0, 0), (half, half - clip, lift),
        (half - clip, half, lift), (0, half, 0), (-half + clip, half, lift),
        (-half, half - clip, lift), (-half, 0, 0), (-half, -half + clip, lift),
    )]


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
                shade = (1, .91, 1.03, .97, .94, 1.06)[index % 6]
                self.colors.append(tuple(channel * shade for channel in color))
        top = start + (len(rings) - 1) * count
        self.faces.append(tuple(range(top, top + count)))
        self.colors.append(color)

    def square(self, *sections, color=STONE):
        self.profile([square_ring(*section) for section in sections], color)

    def round(self, *sections, color=STONE):
        self.profile([[(radius * math.cos(i * math.tau / 12),
                        radius * math.sin(i * math.tau / 12), z)
                       for i in range(12)] for z, radius in sections], color)

    def panel(self, bottom, top, width, center_pier=False):
        self.square((bottom, width), (top, width))
        post = width * .105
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
                    rings.append([((x + offset) * cosine - (y * .56 - width / 2) * sine,
                                   (x + offset) * sine + (y * .56 - width / 2) * cosine, height)
                                  for x, y, height in points])
                self.profile(rings, (.35, .31, .26))

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        material = bpy.data.materials.new("stone-and-iron")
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


def support_width(body, eave, course):
    return body + (eave - body) * (.13 + .16 * course)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stone = Stonework()
    stone.square((0, FOOTING), (.085, FOOTING), (.128, 1.91))
    stone.square((.128, 1.71), (.20, 1.69), (.23, 1.63))
    stone.panel(.22, .52, 1.59, center_pier=True)
    stone.square((.52, 1.72), (.55, 1.80), (.615, 1.80), (.66, 1.66),
                 (.66, 1.51), (.69, 1.51), (.69, 1.44), (.72, 1.44))
    stone.panel(.72, 1.32, 1.39, center_pier=True)
    stone.square((1.32, 1.55), (1.35, 1.61), (1.42, 1.61), (1.47, 1.48),
                 (1.47, 1.10), (1.495, 1.10), (1.495, 1.02), (1.52, 1.02))
    # Separate reverse-profile body seat between pedestal and first story.
    stone.square((1.52, .98), (1.545, 1.065), (1.57, 1.035),
                 (1.57, .94), (1.59, .94), (1.59, .89), (1.61, .89))

    for bottom, soffit, shoulder, body, eave in STORIES:
        stone.panel(bottom, soffit, body)
        courses = []
        for step in range(4):
            width = support_width(body, eave, step)
            z = soffit + step * COURSE
            courses.extend(((z, width), (z + COURSE, width)))
        edge = soffit + 4 * COURSE
        stone.square(*courses, (edge, eave - .08, .035), (edge + .027, eave, .060),
                     (edge + .065, eave, .065), (edge + .088, eave - .07, .05),
                     (shoulder, body - .04), color=(.32, .285, .24))
        stone.square((shoulder, body - .05), (shoulder + .025, body - .05),
                     (shoulder + .025, body - .10), (shoulder + .06, body - .10))

    stone.round((3.55, .124), (3.57, .139), (STONE_HEIGHT, .10))
    stone.round((STONE_HEIGHT, .035), (3.70, .03), (3.72, .017),
                (4.47, .010), (4.49, .015), (4.53, .031), (4.55, .031),
                (4.58, .018), (4.62, .015), (HEIGHT, .002), color=IRON)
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

    def depth(height, side, offset=0):
        direction = Vector((math.sin(side * math.pi / 2), -math.cos(side * math.pi / 2), 0))
        tangent = Vector((-direction.y, direction.x, 0))
        hit, point, *_ = scene.ray_cast(graph, 3 * direction + offset * tangent
                                        + Vector((0, 0, height)), -direction)
        assert hit, (height, side, offset)
        return point.dot(direction)

    for side in range(4):
        for _, soffit, _, body, eave in STORIES:
            for step in range(4):
                measured = depth(soffit + (step + .45) * COURSE, side)
                assert math.isclose(measured, support_width(body, eave, step) / 2, abs_tol=1e-5)
            edge = soffit + 4 * COURSE
            for offset in (0, eave / 2 - .015):
                lift = .065 if offset else 0
                assert abs(depth(edge + .047 + lift, side, offset) - eave / 2) < .005
        for height in (.37, 1.02):
            assert depth(height, side) > depth(height, side, .25) + .025
        assert depth(1.55, side) > depth(1.53, side) + .02
    assert any(abs(point.z - STONE_HEIGHT) < 1e-5 and abs(point.x) > .09 for point in points)
    print("Verified GLB bounds, 48 soffit samples, 24 eave samples, pedestal relief and separate seat.")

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
        ("approach", (3.5, -8.3, 3.65), (0, 0, 2.38), 56),
        ("seat-and-eaves", (2.3, -4.8, 1.32), (0, 0, 2.38), 70),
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

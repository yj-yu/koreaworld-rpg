"""Build the Tap-ri pagoda in meters. Pass -- --review to check the exported GLB."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hadong-tapri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"

HEIGHT = 6.06  # Academy of Korean Studies. Individual stone sizes are estimates.
FOOTING = 3.48
STONE = (.34, .30, .25)
RELIEF = (.38, .34, .28)
SOFFIT = (.27, .235, .19)
BRONZE = (.18, .12, .058)

# Bottom of soffit, full eave width, body width at the roof seat, roof top.
ROOFS = ((3.16, 2.62, 1.30, 3.88),
         (4.34, 2.21, 1.03, 4.99),
         (5.28, 1.86, .76, 5.73))
COURSE = .083


class PagodaMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def face(self, points, color):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(tuple(range(start, len(self.vertices))))
        self.colors.append(color)

    def profile(self, rings, color):
        self.face(rings[0][::-1], color)
        for lower, upper in zip(rings, rings[1:]):
            for index in range(len(lower)):
                next_index = (index + 1) % len(lower)
                shade = (1.0, .89, .95, .93)[index % 4]
                self.face((lower[index], lower[next_index], upper[next_index], upper[index]),
                          tuple(channel * shade for channel in color))
        self.face(rings[-1], color)

    def square(self, levels, color=STONE, center=(0, 0), depth_scale=1, angle=0):
        rings = []
        for z, width in levels:
            half = width / 2
            clip = min(.035, width * .08)
            outline = ((-half + clip, -half), (half - clip, -half),
                       (half, -half + clip), (half, half - clip),
                       (half - clip, half), (-half + clip, half),
                       (-half, half - clip), (-half, -half + clip))
            rings.append([(center[0] + x * math.cos(angle) - y * depth_scale * math.sin(angle),
                           center[1] + x * math.sin(angle) + y * depth_scale * math.cos(angle), z)
                          for x, y in outline])
        self.profile(rings, color)

    def pilasters(self, width, bottom, top, middle=False):
        offsets = (0,) if middle else ()
        post_width = .17 if middle else width * .105
        offsets += (-(width - post_width) / 2, (width - post_width) / 2)
        for side in range(4):
            angle = side * math.pi / 2
            for offset in offsets:
                half = width / 2
                center = (offset * math.cos(angle) + half * math.sin(angle),
                          offset * math.sin(angle) - half * math.cos(angle))
                self.square(((bottom, post_width * .94), (bottom + .025, post_width),
                             (top - .025, post_width), (top, post_width * .94)),
                            RELIEF, center, depth_scale=.34, angle=angle)

    def bell(self, x, y, top):
        rings = [[(x + radius * math.cos(i * math.tau / 10),
                   y + radius * math.sin(i * math.tau / 10), top + dz)
                  for i in range(10)]
                 for dz, radius in ((-.15, .053), (-.134, .055), (-.065, .033),
                                    (-.041, .023), (-.04, .012), (0, .012))]
        self.profile(rings, BRONZE)

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        material = bpy.data.materials.new("weathered-stone-and-bronze")
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .88
        attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
        attribute.layer_name = "Color"
        material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, color in zip(mesh.polygons, self.colors):
            for index in polygon.loop_indices:
                colors.data[index].color = (*color, 1)
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def support_width(eave, body, course):
    return body + (eave - body) * (.15 + .17 * course)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = PagodaMesh()
    mesh.square(((0, FOOTING), (.11, FOOTING), (.16, 3.39)))
    mesh.square(((.16, 2.90), (.29, 2.90), (.33, 2.76), (.45, 2.76), (.50, 2.56)))
    mesh.square(((.48, 2.53), (1.53, 2.53)))
    mesh.pilasters(2.53, .50, 1.53, middle=True)
    mesh.square(((1.51, 2.54), (1.57, 2.85), (1.68, 2.95), (1.73, 2.88)))
    mesh.square(((1.73, 1.66), (1.82, 1.58), (1.87, 1.58),
                 (1.87, 1.49), (1.98, 1.41)))
    for bottom, (seat, eave, body, top) in zip((1.98, 3.88, 4.99), ROOFS):
        mesh.square(((bottom, body), (seat, body)))
        mesh.pilasters(body, bottom, seat)
        levels = []
        for course in range(4):
            lower = seat + course * COURSE
            width = support_width(eave, body, course)
            levels.extend(((lower, width), (lower + .013, width + .03),
                           (lower + COURSE, width + .03)))
        mesh.square(levels, SOFFIT)
        edge = seat + 4 * COURSE
        mesh.square(((edge, eave - .07), (edge + .036, eave), (edge + .106, eave),
                     (edge + .143, eave - .05), (top - .055, body + .15),
                     (top, body + .04)))
        # Pendants appear at the corners in the Academy's oblique photos.
        for x in (-1, 1):
            for y in (-1, 1):
                mesh.bell(x * (eave / 2 - .055), y * (eave / 2 - .055), edge + .029)
    mesh.square(((5.73, .54), (5.92, .55), (5.96, .64), (6.02, .65), (HEIGHT, .57)))
    mesh.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -FOOTING / 2, FOOTING / 2),
                            (1, -FOOTING / 2, FOOTING / 2), (2, 0, HEIGHT)):
        assert abs(min(point[axis] for point in points) - low) < 1e-5
        assert abs(max(point[axis] for point in points) - high) < 1e-5

    graph = bpy.context.evaluated_depsgraph_get()

    def face_depth(x, height, side):
        rotation = side * math.pi / 2
        direction = Vector((-math.sin(rotation), math.cos(rotation), 0))
        tangent = Vector((math.cos(rotation), math.sin(rotation), 0))
        origin = tangent * x - direction * 3 + Vector((0, 0, height))
        hit, point, *_ = scene.ray_cast(graph, origin, direction)
        assert hit, (x, height, side)
        return -point.dot(direction)

    for side in range(4):
        assert face_depth(0, .98, side) > face_depth(.48, .98, side) + .02
        assert face_depth(1.18, .98, side) > face_depth(.48, .98, side) + .02
        for seat, eave, body, _ in ROOFS:
            for course in range(4):
                depth = face_depth(0, seat + (course + .5) * COURSE, side)
                assert abs(depth - (support_width(eave, body, course) + .03) / 2) < 1e-5
            assert abs(face_depth(0, seat + 4 * COURSE + .07, side) - eave / 2) < 1e-5
    print("Verified centered base, crown height, 12 eave spans, 48 soffit samples and plinth pilasters.")

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.27, .25, .22, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.79, .85, .96, 1)
    background.inputs[1].default_value = .62
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.70, .42, -.68)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2.0, .14
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 760, 920
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens in (
        ("approach", (6.2, -14, 3.2), (0, 0, 3.08), 72),
        ("soffits", (2.8, -4.9, 2.26), (0, 0, 4.45), 55),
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

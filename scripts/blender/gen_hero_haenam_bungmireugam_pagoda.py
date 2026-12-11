"""Build the Bungmireugam pagoda. Use -- --review for reimport checks and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "haenam-bungmireugam-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 4.00  # Academy account. Other published height values have unresolved datums.
FOOTING = 2.20
# Estimated body base, corbel base, roof shoulder, body span, eave span and course count.
STORIES = (
    (1.53, 2.21, 2.56, .69, 1.40, 4),
    (2.56, 2.86, 3.16, .57, 1.14, 4),
    (3.16, 3.36, 3.63, .43, .91, 3),
)
COURSE_HEIGHT = .032
STONE = (.36, .353, .331)


class Masonry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.shades = []

    def profile(self, rings, shade=1):
        start = len(self.vertices)
        sides = len(rings[0])
        self.vertices.extend(point for ring in rings for point in ring)
        self.faces.append(tuple(range(start + sides - 1, start - 1, -1)))
        self.shades.append(shade)
        for layer in range(len(rings) - 1):
            base = start + layer * sides
            for i in range(sides):
                j = (i + 1) % sides
                self.faces.append((base + i, base + j, base + sides + j, base + sides + i))
                self.shades.append(shade * (1, .976, .99, .964)[(i + layer) % 4])
        top = start + (len(rings) - 1) * sides
        self.faces.append(tuple(range(top, top + sides)))
        self.shades.append(shade)

    def square(self, *sections, shade=1):
        rings = []
        for z, span, lift in sections:
            half = span / 2
            corner = half - min(.012, span * .08)
            ring = []
            for side in range(4):
                for fraction in (-1, -.76, -.46, 0, .46, .76, 1):
                    x, y = corner * fraction, -half
                    for _ in range(side):
                        x, y = -y, x
                    ring.append((x, y, z + lift * abs(fraction) ** 4))
            rings.append(ring)
        self.profile(rings, shade)

    def box(self, x, y, bottom, top, width, depth, shade=1):
        """A slightly beveled joint or carved pilaster in the square body."""
        corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        edge = min(.008, width / 7, depth / 7, (top - bottom) / 5)
        levels = ((bottom, edge), (bottom + edge, 0), (top - edge, 0), (top, edge))
        self.profile([[(x + sx * (width / 2 - inset), y + sy * (depth / 2 - inset), z)
                       for sx, sy in corners] for z, inset in levels], shade)

    def panel(self, bottom, top, span, *, posts=()):
        self.square((bottom, span, 0), (top, span, 0), shade=.94)
        for x in (-1, 1):
            for y in (-1, 1):
                corner = span * .436
                self.box(x * corner, y * corner, bottom, top, span * .155, span * .155)
        for offset in posts:
            for side in (-1, 1):
                self.box(offset * span, side * span / 2, bottom, top, span * .112, .026, 1.02)
                self.box(side * span / 2, offset * span, bottom, top, .026, span * .112, 1.02)

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        model = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(model)
        material = bpy.data.materials.new("granite")
        material.use_nodes = True
        shader = material.node_tree.nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = .88
        color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
        color_node.layer_name = "Color"
        material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for face, shade in zip(mesh.polygons, self.shades, strict=True):
            color = tuple(channel * shade for channel in STONE)
            for index in face.loop_indices:
                colors.data[index].color = (*color, 1)
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def corbel_span(body, eave, course, count):
    return body + (eave - body) * (.21 + .51 * course / (count - 1))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Masonry()
    stone.square((0, FOOTING, 0), (.055, FOOTING, 0), (.07, 2.16, 0), shade=.86)
    stone.panel(.07, .36, 2.04, posts=(0,))
    # Three visible sections along the visitor-side fascia of the multi-slab cap.
    for x, width, tone in ((-.73, .736, 1), (-.01, .694, .92), (.718, .758, .97)):
        stone.box(x, 0, .36, .54, width, 2.19, tone)
    stone.square((.54, 1.52, 0), (.567, 1.50, 0), (.585, 1.43, 0),
                 (.585, 1.38, 0), (.61, 1.38, 0))
    stone.panel(.61, 1.38, 1.23, posts=(0,))
    stone.square((1.38, 1.29, 0), (1.425, 1.29, 0), (1.425, 1.55, 0),
                 (1.495, 1.55, 0), (1.512, .81, 0), (1.512, .76, 0), (1.53, .76, 0))

    for index, (bottom, soffit, shoulder, body, eave, count) in enumerate(STORIES):
        if index == 0:
            # Four separate first-story wall slabs. Narrow joints remain visible beside the corners.
            half = body / 2
            for side in range(4):
                angle = side * math.pi / 2
                slab = [
                    (-half + .003, half - .003), (-.25, half), (-.222, half),
                    (-.215, half - .015), (.215, half - .015), (.222, half),
                    (.25, half), (half - .003, half - .003), (.09, .086), (-.09, .086),
                ]
                # The shallow face recess leaves the narrow corner strips in relief.
                stone.profile([
                    [(-x * math.cos(angle) + y * math.sin(angle),
                      -x * math.sin(angle) - y * math.cos(angle), z)
                     for x, y in reversed(slab)]
                    for z in (bottom, soffit)
                ], (1, .96, .99, .94)[side])
        else:
            stone.panel(bottom, soffit, body)

        courses = []
        for course in range(count):
            z = soffit + course * COURSE_HEIGHT
            span = corbel_span(body, eave, course, count)
            courses.extend(((z, span, 0), (z + COURSE_HEIGHT, span, 0)))

        lip = soffit + count * COURSE_HEIGHT
        stone.square(*courses, (lip, eave - .08, 0), (lip + .028, eave, .025),
                     (lip + .075, eave, .035), (lip + .087, eave - .025, .028),
                     (shoulder, body * .98, 0), shade=1.04)

    # Surviving square crown seat and short, flared floral remnant.
    stone.square((3.63, .27, 0), (3.76, .27, 0), (3.76, .35, 0),
                 (3.81, .35, 0), (3.845, .25, 0))
    stone.square((3.845, .17, 0), (3.88, .17, 0), (3.91, .205, .008),
                 (3.972, .178, .016), (3.98, .19, .02), shade=.91)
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

    def face_depth(outward, tangent, offset, height):
        origin = outward * 3 + tangent * offset + Vector((0, 0, height))
        hit, point, *_ = scene.ray_cast(graph, origin, -outward)
        assert hit, origin
        return point.dot(outward)

    for side in range(4):
        angle = side * math.pi / 2
        outward = Vector((math.sin(angle), -math.cos(angle), 0))
        tangent = Vector((-outward.y, outward.x, 0))
        for _, soffit, _, body, eave, count in STORIES:
            for course in range(count):
                z = soffit + (course + .5) * COURSE_HEIGHT
                measured = face_depth(outward, tangent, 0, z)
                assert abs(measured - corbel_span(body, eave, course, count) / 2) < 1e-5
            lip = soffit + count * COURSE_HEIGHT
            assert abs(face_depth(outward, tangent, 0, lip + .05) - eave / 2) < 1e-5
            for sign in (-1, 1):
                offset = sign * (eave / 2 - .014)
                assert face_depth(outward, tangent, offset, lip + .095) > eave / 2 - .025

    print("Verified origin and bounds, 44 corbel samples, 12 eave spans and 24 lifted corners.")
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.31, .29, .245, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.73, .81, .94, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.46, .54, -.70)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 720, 900
    scene.render.image_settings.file_format = "JPEG"
    for view, eye, target, lens in (
        ("approach", (2.1, -8.6, 1.60), (0, 0, 1.93), 53),
        ("soffits", (1.0, -3.1, 1.62), (0, 0, 2.95), 42),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

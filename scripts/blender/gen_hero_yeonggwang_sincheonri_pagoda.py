"""Build the Sincheon-ri pagoda. Use -- --review for reimport checks and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeonggwang-sincheonri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.50  # On-site sign photographed 2026-03-01.
FOOTING = 1.94
# Body base, lowest corbel, roof top, body span, eave span.
STORIES = (
    (1.16, 1.78, 2.14, .56, .91),
    (2.19, 2.365, 2.682, .46, .82),
    (2.728, 2.862, 3.128, .40, .73),
)
COURSE_HEIGHT = .024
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

    def round(self, *sections):
        self.profile([[(radius * math.cos(i * math.tau / 24),
                        radius * math.sin(i * math.tau / 24), z)
                       for i in range(24)] for z, radius in sections], 1.09)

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


def corbel_span(body, eave, course):
    return body + (eave - body) * (.20 + .16 * course)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Masonry()
    stone.square((0, FOOTING, 0), (.14, FOOTING, 0), (.16, 1.91, 0), shade=.94)
    stone.panel(.16, .355, 1.52, posts=(-.19, .19))
    # The lower cap is made from two stones. The upper cap is a single slab.
    for side in (-1, 1):
        stone.box(side * .435, 0, .355, .439, .866, 1.74, .97 + side * .026)
    stone.square((.439, 1.739, 0), (.478, 1.25, 0), shade=.96)
    stone.square((.478, 1.25, 0), (.516, 1.22, 0), (.54, 1.154, 0))
    stone.panel(.54, 1.044, 1.10, posts=(0,))
    stone.square((1.044, 1.17, 0), (1.069, 1.17, 0), (1.069, 1.32, 0),
                 (1.125, 1.32, 0), (1.132, .73, 0), shade=.98)
    stone.square((1.132, .73, 0), (1.148, .69, 0), (1.148, .628, 0), (1.16, .628, 0))

    for index, (bottom, soffit, shoulder, body, eave) in enumerate(STORIES):
        stone.panel(bottom, soffit, body)
        courses = []
        for course in range(4):
            z = soffit + course * COURSE_HEIGHT
            span = corbel_span(body, eave, course)
            courses.extend(((z, span, 0), (z + COURSE_HEIGHT, span, 0)))

        # Thick fascia with lifted corners and a steep upper roof profile.
        lip = soffit + 4 * COURSE_HEIGHT
        stone.square(*courses, (lip, eave - .066, 0), (lip + .021, eave, .047),
                     (lip + .081, eave, .057), (lip + .105, eave - .062, .037),
                     (lip + .130, eave - .146, .009), (shoulder, body * .80, 0),
                     shade=1.035)
        if index < 2:
            next_base, _, _, next_body, _ = STORIES[index + 1]
            mid = (shoulder + next_base) / 2
            stone.square((shoulder, next_body + .047, 0), (mid, next_body + .047, 0),
                         (mid, next_body + .023, 0), (next_base, next_body + .023, 0))

    stone.square((3.128, .335, 0), (3.17, .335, 0), (3.17, .39, 0),
                 (3.22, .39, 0), (3.241, .30, 0))
    stone.round((3.241, .117), (3.269, .111), (3.29, .081))
    stone.round((3.29, .077), (3.34, .094), (3.40, .083), (3.456, .056),
                (3.484, .03), (HEIGHT, .004))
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
        for _, soffit, _, body, eave in STORIES:
            for course in range(4):
                z = soffit + (course + .5) * COURSE_HEIGHT
                measured = face_depth(outward, tangent, 0, z)
                assert abs(measured - corbel_span(body, eave, course) / 2) < 1e-5
            lip = soffit + 4 * COURSE_HEIGHT
            assert abs(face_depth(outward, tangent, 0, lip + .048) - eave / 2) < 1e-5
            for sign in (-1, 1):
                offset = sign * (eave / 2 - .014)
                assert face_depth(outward, tangent, offset, lip + .120) > eave / 2 - .017
        for span, height, offsets, gaps in (
            (1.52, .25, (-.19, .19), (-.33, 0, .33)),
            (1.10, .79, (0,), (-.22, .22)),
        ):
            for offset in offsets:
                assert face_depth(outward, tangent, span * offset, height) > span / 2 + .01
            for offset in gaps:
                assert abs(face_depth(outward, tangent, span * offset, height) - span / 2) < 1e-5

    print("Verified center-origin bounds, 48 corbel samples, 24 lifted corners and 12 pedestal pilasters.")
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
        ("approach", (3.7, -6.7, 1.55), (0, 0, 1.69), 49),
        ("soffits", (1.0, -2.9, 1.30), (0, 0, 2.29), 59),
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

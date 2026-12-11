"""Build the Yugeumsa pagoda. Use -- --review for reimport checks and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeongdeok-yugeumsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.20  # Gyeongsangbuk-do heritage record, endpoints unspecified.
FOOTING = 2.13
# Body base, first corbel base, roof shoulder, body span, eave span.
STORIES = (
    (1.17, 1.66, 2.00, .57, .99),
    (2.025, 2.20, 2.49, .47, .83),
    (2.512, 2.65, 2.89, .385, .69),
)
COURSE_HEIGHT = .022
STONE = (.43, .40, .354)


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

    def panel(self, bottom, top, span, *, center=False):
        self.square((bottom, span, 0), (top, span, 0), shade=.94)
        for x in (-1, 1):
            for y in (-1, 1):
                corner = span * .436
                self.box(x * corner, y * corner, bottom, top, span * .155, span * .155)
        if center:
            for sign in (-1, 1):
                self.box(0, sign * span / 2, bottom, top, span * .15, .031, .99)
                self.box(sign * span / 2, 0, bottom, top, .031, span * .15, .99)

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
    return body + (eave - body) * (.14 + .133 * course)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Masonry()
    stone.square((0, FOOTING, 0), (.064, FOOTING, 0), (.092, 2.07, 0), shade=1.04)
    stone.panel(.092, .321, 1.75, center=True)
    # The approach photograph shows a transverse joint in each pedestal cap.
    for sign in (-1, 1):
        stone.box(sign * .475, 0, .321, .426, .943, 1.89, 1 + sign * .025)
    stone.panel(.426, 1.028, 1.20, center=True)
    stone.square((1.028, 1.30, 0), (1.066, 1.30, 0), shade=.94)
    for sign in (-1, 1):
        stone.box(sign * .395, 0, 1.066, 1.133, .786, 1.58, 1 + sign * .018)
    stone.square((1.133, .75, 0), (1.151, .75, 0), (1.151, .66, 0), (1.17, .66, 0))

    for index, (bottom, soffit, shoulder, body, eave) in enumerate(STORIES):
        stone.panel(bottom, soffit, body)
        courses = []
        for course in range(4):
            z = soffit + course * COURSE_HEIGHT
            span = corbel_span(body, eave, course)
            courses.extend(((z, span, 0), (z + COURSE_HEIGHT, span, 0)))

        # The broad landing beyond the fourth corbel has an inset drip groove.
        shelf = soffit + 4 * COURSE_HEIGHT + .012
        stone.square(*courses, (shelf, eave - .126, 0),
                     (shelf, eave - .104, 0), (shelf + .012, eave - .104, 0),
                     (shelf + .012, eave - .079, 0), (shelf, eave - .079, 0),
                     (shelf, eave - .067, 0), (shelf + .014, eave, .034),
                     (shelf + .071, eave, .049), (shelf + .085, eave - .052, .034),
                     (shelf + .114, eave - .142, .010), (shoulder, body * .92, 0),
                     shade=1.035)
        if index < 2:
            next_base, _, _, next_body, _ = STORIES[index + 1]
            mid = (shoulder + next_base) / 2
            stone.square((shoulder, next_body + .09, 0), (mid, next_body + .09, 0),
                         (mid, next_body + .048, 0), (next_base, next_body + .048, 0))

    # Square finial base, dome, flared lotus bowl and rounded terminal.
    stone.panel(2.89, 2.978, .239)
    stone.square((2.978, .287, 0), (3.013, .287, 0), (3.024, .258, 0), shade=1.09)
    stone.round((3.024, .121), (3.047, .102), (3.059, .063))
    stone.round((3.059, .055), (3.083, .092), (3.106, .097), (3.12, .072))
    stone.round((3.12, .053), (3.146, .063), (3.176, .053), (3.194, .026), (HEIGHT, .005))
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

    def cast(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, origin, direction)
        assert hit, (origin, direction)
        return point

    for side in range(4):
        angle = side * math.pi / 2
        outward = Vector((math.sin(angle), -math.cos(angle), 0))
        tangent = Vector((-outward.y, outward.x, 0))
        for _, soffit, _, body, eave in STORIES:
            for course in range(4):
                z = soffit + (course + .5) * COURSE_HEIGHT
                assert abs(cast(outward * 3 + Vector((0, 0, z)), -outward).dot(outward)
                           - corbel_span(body, eave, course) / 2) < 1e-5
            shelf = soffit + 4 * COURSE_HEIGHT + .012
            for reduction, rise in ((.115, 0), (.091, .012), (.073, 0)):
                origin = outward * ((eave - reduction) / 2) + Vector((0, 0, shelf - .022))
                assert abs(cast(origin, Vector((0, 0, 1))).z - (shelf + rise)) < 1e-5
            mid_z = shelf + .062
            assert abs(cast(outward * 3 + Vector((0, 0, mid_z)), -outward).dot(outward)
                       - eave / 2) < 1e-5
            for sign in (-1, 1):
                origin = outward * 3 + tangent * (sign * (eave / 2 - .013))
                origin.z = shelf + .104
                assert cast(origin, -outward).dot(outward) > eave / 2 - .015

    print("Verified centered GLB bounds, 48 corbel samples, 12 groove cross sections and 24 lifted corners.")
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
        ("approach", (.32, -6.6, 1.53), (0, 0, 1.60), 54),
        ("soffits", (1.25, -3.2, 1.32), (0, 0, 2.35), 63),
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

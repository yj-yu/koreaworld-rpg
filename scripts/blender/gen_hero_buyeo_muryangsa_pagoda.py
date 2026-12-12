"""Build the Muryangsa five-story pagoda and optionally render its exported GLB."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = "buyeo-muryangsa-pagoda"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 7.5
FOUNDATION = 5.2
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Estimated body feet, roof edge heights at mid-face, body spans and roof spans.
STORIES = (
    (1.63, 3.08, 2.03, 3.73),
    (3.25, 4.02, 1.71, 3.37),
    (4.17, 4.87, 1.47, 3.00),
    (5.00, 5.60, 1.26, 2.64),
    (5.72, 6.29, 1.10, 2.30),
)


class Masonry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def ring(self, points, tone):
        for point in points:
            vector = Vector(point)
            streak = noise.noise(Vector((vector.x * 7, vector.y * 7, vector.z * 1.8)))
            large = noise.noise(vector * 2.5)
            fine = noise.noise(vector * 13)
            shade = tone + 0.12 * large + 0.09 * streak + 0.040 * fine
            self.vertices.append(point)
            self.colors.append((shade * 1.10, shade, shade * 0.85, 1))

    def solid(self, rings, tone):
        start = len(self.vertices)
        count = len(rings[0])
        for ring in rings:
            self.ring(ring, tone)
        self.faces.append(tuple(range(start + count - 1, start - 1, -1)))
        for index in range(len(rings) - 1):
            low = start + count * index
            for current in range(count):
                following = (current + 1) % count
                self.faces.append((low + current, low + following,
                                   low + count + following, low + count + current))
        last = start + count * (len(rings) - 1)
        self.faces.append(tuple(range(last, last + count)))

    def square(self, profile, tone, width_ratio=1, center=(0, 0), segments=12):
        rings = []
        for z, span, lift in profile:
            ring = []
            for index, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(index + 1) % 4]
                for step in range(segments):
                    t = step / segments
                    ring.append((center[0] + span * (ax + (bx - ax) * t) / 2,
                                 center[1] + span * width_ratio * (ay + (by - ay) * t) / 2,
                                 z + lift * abs(2 * t - 1) ** 4))
            rings.append(ring)
        self.solid(rings, tone)

    def block(self, x, y, low, high, width, depth, tone):
        bevel = 0.019
        self.square(((low, width - bevel, 0), (low + bevel, width, 0),
                     (high - bevel, width, 0), (high, width - bevel, 0)),
                    tone, depth / width, (x, y), segments=4)

    def crown(self, profile, tone):
        rings = [[(radius * cos(i * pi / 12), radius * sin(i * pi / 12), height)
                  for i in range(24)] for height, radius in profile]
        self.solid(rings, tone)

    def posts_and_panels(self, low, high, span, panel_count):
        post = span * 0.16
        offset = (span - post) / 2
        core = span - post * 1.15
        self.block(0, 0, low, high, core, core, 0.24)
        for sx, sy in CORNERS:
            self.block(sx * offset, sy * offset, low, high, post, post, 0.41)
        inner = span - 2 * post
        panel = inner / panel_count
        inset = span / 2 - post * 0.22
        for sign in (-1, 1):
            for index in range(panel_count):
                along = -inner / 2 + (index + 0.5) * panel
                tone = 0.35 + (index % 2) * 0.044
                self.block(along, sign * inset, low, high, panel - 0.009, post, tone)
                self.block(sign * inset, along, low, high, post, panel - 0.009, tone)

    def finish(self):
        mesh = bpy.data.meshes.new("Jointed granite masonry")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
        for datum, color in zip(colors.data, self.colors):
            datum.color = color
        mesh.color_attributes.active_color = colors
        material = bpy.data.materials.new("Weathered granite")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.91
        vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new("Muryangsa pagoda", mesh))


def roof_support(stone, bottom, span, courses, step):
    for course in range(courses):
        width = span + step * course
        low = bottom + course * 0.052
        stone.square(((low, width - 0.025, 0), (low + 0.022, width, 0),
                      (low + 0.052, width, 0)), 0.35)


def build():
    stone = Masonry()
    # The documented 5.2 m foundation extent is assigned to the lowest ring.
    stone.square(((0, FOUNDATION, 0), (0.10, FOUNDATION, 0),
                  (0.16, 4.79, 0)), 0.34)
    stone.square(((0.16, 4.64, 0), (0.21, 4.64, 0),
                  (0.28, 4.46, 0), (0.35, 4.11, 0)), 0.38)
    stone.posts_and_panels(0.35, 1.37, 3.74, 3)
    stone.square(((1.37, 3.79, 0), (1.43, 3.98, 0), (1.50, 4.26, 0),
                  (1.62, 4.38, 0), (1.66, 4.27, 0)), 0.40)

    for index, (foot, edge, body, span) in enumerate(STORIES):
        courses = 2 if index == 4 else 3
        bottom = edge - 0.26
        if index == 4:
            stone.square(((foot, body - 0.03, 0), (foot + 0.028, body, 0),
                          (bottom, body, 0)), 0.38)
        else:
            stone.posts_and_panels(foot, bottom, body, 2)
        roof_support(stone, bottom, body * 1.11, courses, (span - body) * 0.13)
        spring = (0.105, 0.106, 0.096, 0.084, 0.080)[index]
        lower = bottom + courses * 0.052
        stone.square(((lower, span * 0.75, 0.021), (edge - 0.035, span, spring),
                      (edge + 0.05, span, spring), (edge + 0.075, span * 0.97, spring * 0.92),
                      (edge + 0.125, span * 0.70, 0.03),
                      (edge + (0.19 if index == 0 else 0.15), body * 0.95, 0)), 0.41)

    stone.square(((6.44, 0.75, 0), (6.76, 0.75, 0),
                  (6.79, 0.96, 0), (6.87, 0.94, 0)), 0.43)
    stone.crown(((6.87, 0.33), (6.91, 0.33), (6.99, 0.29),
                 (7.06, 0.23), (7.10, 0.16)), 0.41)
    stone.crown(((7.10, 0.14), (7.20, 0.15), (7.23, 0.24), (7.28, 0.29),
                 (7.34, 0.27), (7.37, 0.14), (7.45, 0.13), (HEIGHT, 0.05)), 0.43)
    stone.finish()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    coords = [obj.matrix_world @ v.co for obj in scene.objects if obj.type == "MESH"
              for v in obj.data.vertices]
    for axis, (lower, upper) in enumerate(((-2.6, 2.6), (-2.6, 2.6), (0, HEIGHT))):
        assert abs(min(point[axis] for point in coords) - lower) < 0.001
        assert abs(max(point[axis] for point in coords) - upper) < 0.001

    graph = bpy.context.evaluated_depsgraph_get()
    for index, (_, edge, body, span) in enumerate(STORIES):
        count = 2 if index == 4 else 3
        for course in range(count):
            expected = (body * 1.11 + (span - body) * 0.13 * course) / 2
            z = edge - 0.26 + 0.039 + course * 0.052
            hit, point, *_ = scene.ray_cast(graph, (0, -8, z), (0, 1, 0))
            assert hit and abs(point.y + expected) < 0.002, (index, course, point)
        hit, point, *_ = scene.ray_cast(graph, (0, -8, edge), (0, 1, 0))
        assert hit and abs(point.y + span / 2) < 0.002, (index, point)
    print("Verified 19 section rays across all five roof edges and their bearing courses", flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Courtyard daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.45, 0.50, 0.59, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    sun = bpy.data.lights.new("Daylight", "SUN")
    sun.energy = 1.9
    sun.angle = 0.12
    light = bpy.data.objects.new("Daylight", sun)
    scene.collection.objects.link(light)
    light.rotation_euler = (0.48, -0.50, -0.35)

    camera = bpy.data.objects.new("Review camera", bpy.data.cameras.new("Review camera"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_percentage = 100
    for suffix, location, target, scale, width, height in (
        ("approach", (0.7, -17, 3.6), (0, 0, 3.75), 8.35, 720, 960),
        ("roof-bearings", (5.2, -9, 2.7), (0, 0, 4.93), 5.65, 960, 820),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
        review()

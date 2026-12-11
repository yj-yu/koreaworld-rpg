"""Build former Gudun Station. Pass -- --review to inspect the exported GLB."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yangpyeong-old-gudun-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"

PLASTER = (.77, .72, .62)
BASE = (.31, .075, .041)
WOOD = (.48, .29, .115)
GLASS = (.052, .076, .071)
FASCIA = (.10, .067, .048)
ROOF = (.235, .146, .136)
METAL = (.105, .22, .192)
STONE = (.26, .25, .22)

# Estimated outline. Street is -Y in Blender, +Z in the exported GLB.
LEFT, RIGHT = -7.55, 7.55
STREET, TRACK = -2.95, 2.95
ENTRY_LEFT, ENTRY_Y = 2.85, -3.85
OFFICE_LEFT, OFFICE_RIGHT, OFFICE_Y = -7.15, -4.55, 3.67
EAVE = 3.22
POSTS = (-3.40, 3.88, 6.47)
POST_Y = 4.62


class StationMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def face(self, points, color):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(tuple(range(start, len(self.vertices))))
        self.colors.append(color)

    def solid(self, top, bottom, color):
        self.face(top, color)
        self.face(bottom[::-1], color)
        for i, j in zip(range(len(top)), (*range(1, len(top)), 0)):
            self.face((top[j], top[i], bottom[i], bottom[j]), color)

    def box(self, x, y, z, width, depth, height, color):
        a, b = x - width / 2, x + width / 2
        c, d = y - depth / 2, y + depth / 2
        top = [(a, c, z + height), (b, c, z + height),
               (b, d, z + height), (a, d, z + height)]
        self.solid(top, [(u, v, z) for u, v, _ in top], color)

    def wall(self, start, end, openings, height=EAVE, plinth=.21):
        # Traverse counterclockwise. Offsets are measured from the start.
        length = math.dist(start, end)
        dx, dy = ((end[i] - start[i]) / length for i in range(2))

        def panel(a, b, low, high, color, outset=0, depth=0):
            if b <= a or high <= low:
                return
            front = [(start[0] + dx * u + dy * outset,
                      start[1] + dy * u - dx * outset, z)
                     for u, z in ((a, low), (b, low), (b, high), (a, high))]
            if depth:
                self.solid(front, [(x - dy * depth, y + dx * depth, z)
                                   for x, y, z in front], color)
            else:
                self.face(front, color)

        def plaster(a, b, low, high):
            panel(a, b, low, min(high, plinth), BASE)
            panel(a, b, max(low, plinth), high, PLASTER)

        last = 0
        for center, width, low, high, panes, door in openings:
            a, b = center - width / 2, center + width / 2
            assert last <= a < b <= length and high < height
            plaster(last, a, 0, height)
            plaster(a, b, 0, low)
            plaster(a, b, high, height)
            panel(a, b, low, high, GLASS, -.10, .025)
            if door:
                panel(a, b, low, low + .88, WOOD, -.035, .04)
            for i in range(panes + 1):
                u = a + width * i / panes
                panel(u - .035, u + .035, low, high, WOOD, .03, .15)
            lines = (low, low + .88, low + 1.25, low + 1.59, high - .39, high) if door else (
                low, low + (high - low) * .46, high - (high - low) * .23, high)
            for z in lines:
                panel(a - .04, b + .04, z - .031, z + .031, WOOD, .04, .16)
            last = b
        plaster(last, length, 0, height)

    def roof_panel(self, corners, courses, color=ROOF):
        self.solid(corners, [(x, y, z - .13) for x, y, z in corners], FASCIA)
        # Parallel shingle courses with restrained variation. The slope and
        # fascia are solid even when the small relief is too distant to see.
        a, b, c, d = map(Vector, corners)
        for i in range(courses):
            lo, hi = i / courses, (i + .985) / courses
            strip = [a.lerp(d, lo), b.lerp(c, lo), b.lerp(c, hi), a.lerp(d, hi)]
            tone = (1.00, .96, 1.04, .98, 1.02)[i % 5]
            self.face([(x, y, z + .005) for x, y, z in strip],
                      tuple(component * tone for component in color))

    def cross_gable(self, left, right, front, back, eave, peak):
        center = (left + right) / 2
        self.roof_panel([(left, back, eave), (left, front, eave),
                         (center, front, peak), (center, back, peak)], 18)
        self.roof_panel([(right, front, eave), (right, back, eave),
                         (center, back, peak), (center, front, peak)], 18)

    def nameboard(self, x, y, side):
        # Simple original strokes for 구둔역 (road) and 구둔 (platform).
        gu = ((0, 1, .78, 1), (.78, 1, .78, .67), (0, .60, 1, .60), (.50, .60, .50, 0))
        dun = ((0, .98, 1, .98), (0, .98, 0, .70), (0, .70, 1, .70),
               (0, .51, 1, .51), (.50, .51, .50, .29), (.15, .25, .15, 0), (.15, 0, 1, 0))
        yeok = ((.11, .98, .43, .98), (.10, .61, .10, .98), (.44, .61, .44, .98), (.10, .61, .44, .61),
                (.52, .83, .91, .83), (.52, .67, .91, .67), (.91, 1, .91, .54),
                (.17, .35, .91, .35), (.91, .35, .91, 0))
        glyphs = (gu, dun, yeok) if side < 0 else (gu, dun)
        self.box(x, y + side * .036, 4.51, .42 * len(glyphs) + .22, .075, .45,
                 (.54, .61, .56))
        for index, glyph in enumerate(glyphs):
            offset = (index - (len(glyphs) - 1) / 2) * .42
            for a, b, c, d in glyph:
                self.box(x - side * (offset + (a + c - 1) * .150),
                         y + side * .078, 4.59 + min(b, d) * .28 - .016,
                         abs(a - c) * .30 + .031, .013, abs(b - d) * .28 + .031,
                         (.035, .042, .040))

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        finish = mesh.color_attributes.new(name="finish", type="FLOAT_COLOR", domain="CORNER")
        for face, rgb in zip(mesh.polygons, self.colors):
            for loop in face.loop_indices:
                finish.data[loop].color = (*rgb, 1)
        material = bpy.data.materials.new("station-finishes")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .83
        vertex_color = nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = finish.name
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                                  use_selection=True, export_yup=True)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    station = StationMesh()

    station.wall((LEFT, STREET), (ENTRY_LEFT, STREET),
                 [(1.65, 1.22, 1.99, 2.70, 2, False), (6.78, 2.74, .98, 2.63, 4, False)])
    station.wall((ENTRY_LEFT, STREET), (ENTRY_LEFT, ENTRY_Y), [])
    station.wall((ENTRY_LEFT, ENTRY_Y), (RIGHT, ENTRY_Y),
                 [(2.35, 2.05, .17, 2.65, 2, True)], height=3.37)
    station.wall((RIGHT, ENTRY_Y), (RIGHT, TRACK),
                 [(4.80, 2.65, .79, 2.72, 4, False)], height=3.37)
    station.wall((RIGHT, TRACK), (ENTRY_LEFT, TRACK),
                 [(2.28, 1.48, .12, 2.71, 2, True)], height=3.37)
    station.wall((ENTRY_LEFT, TRACK), (OFFICE_RIGHT, TRACK),
                 [(4.86, 1.02, .12, 2.61, 1, True), (6.25, .94, 1.14, 2.62, 2, False)])
    station.wall((OFFICE_RIGHT, TRACK), (OFFICE_RIGHT, OFFICE_Y),
                 [(.37, .48, 1.03, 2.55, 1, False)])
    station.wall((OFFICE_RIGHT, OFFICE_Y), (OFFICE_LEFT, OFFICE_Y),
                 [(1.30, 2.22, 1.03, 2.55, 4, False)])
    station.wall((OFFICE_LEFT, OFFICE_Y), (OFFICE_LEFT, TRACK),
                 [(.36, .44, 1.03, 2.55, 1, False)])
    station.wall((OFFICE_LEFT, TRACK), (LEFT, TRACK), [])
    station.wall((LEFT, TRACK), (LEFT, STREET), [(3.17, 1.56, 1.16, 2.61, 2, False)])

    station.box(0, 0, 0, 15.08, 5.88, .115, STONE)
    station.box(5.20, -3.40, 0, 4.68, .90, .17, STONE)
    station.box(-5.85, 3.31, 0, 2.58, .72, .11, STONE)
    station.box(5.20, -4.03, 0, 2.38, .36, .085, STONE)

    # Low longitudinal roof terminates into the taller transverse waiting
    # room roof. Let the slopes intersect under the valley flashing line.
    low, high = 3.22, 4.38
    a, b, tip = LEFT - .36, 3.31, 4.43
    station.roof_panel([(a, -3.30, low), (b, -3.30, low),
                        (tip, 0, high), (a, 0, high)], 12)
    station.roof_panel([(a, 0, high), (tip, 0, high),
                        (b, 3.30, low), (a, 3.30, low)], 12)
    station.face([(LEFT, STREET, low), (LEFT, 0, high - .13),
                  (LEFT, TRACK, low)], PLASTER)
    station.cross_gable(2.53, 7.87, -4.15, 3.24, 3.46, 5.74)
    station.cross_gable(-7.40, -4.30, 1.12, 3.99, 3.29, 4.45)

    # Gable faces include the two small waiting-room lights under the plaque.
    for y, left, right, peak, base, sign in (
        (ENTRY_Y, ENTRY_LEFT, RIGHT, 5.61, 3.37, -1),
        (TRACK, ENTRY_LEFT, RIGHT, 5.61, 3.37, 1),
        (OFFICE_Y, OFFICE_LEFT, OFFICE_RIGHT, 4.31, EAVE, 1),
    ):
        center = (left + right) / 2
        points = [(left, y, base), (right, y, base), (center, y, peak)]
        station.face(points if sign < 0 else points[::-1], PLASTER)
        if peak > 5:
            station.nameboard(center, y, sign)
            for x in (center - .41, center + .41):
                height = .66 if sign < 0 else .26
                station.box(x, y + sign * .026, 3.54, .75, .065, height, WOOD)
                station.box(x, y + sign * .061, 3.59, .64, .015, height - .10, GLASS)
                station.box(x, y + sign * .075, 3.59, .032, .02, height - .10, WOOD)

    # Shallow street hood and continuous platform shed roof with three
    # braced posts. The small office gable remains visible behind its end.
    station.roof_panel([(3.89, -4.49, 3.00), (6.51, -4.49, 3.00),
                        (6.51, -3.84, 3.13), (3.89, -3.84, 3.13)], 4)
    for x in (4.03, 6.37):
        station.box(x, -4.04, 2.69, .073, .40, .31, WOOD)
    station.roof_panel([(-4.51, 2.93, 3.36), (7.68, 2.93, 3.36),
                        (7.68, 4.82, 2.80), (-4.51, 4.82, 2.80)], 7)
    station.box(1.59, POST_Y, 2.61, 12.0, .14, .115, METAL)
    for x in POSTS:
        station.box(x, POST_Y, 0, .24, .24, .22, STONE)
        station.box(x, POST_Y, .20, .10, .10, 2.48, METAL)
        for side in (-1, 1):
            a = x + side * .035
            b = x + side * .41
            points = [(a, POST_Y - .035, 2.13), (b, POST_Y - .035, 2.64),
                      (b + side * .10, POST_Y - .035, 2.64),
                      (a, POST_Y - .035, 2.28)]
            if side < 0:
                points.reverse()
            station.solid(points, [(u, v + .07, z) for u, v, z in points], METAL)
    station.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    assert abs(min(point.z for point in points)) < 1e-5
    assert abs(max(point.z for point in points) - 5.74) < .006
    graph = bpy.context.evaluated_depsgraph_get()

    def trace(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, origin, direction)
        assert hit, origin
        return point

    for x, y, height in ((-2, 0, 4.385), (5.2, -3.6, 5.745), (-5.85, 3.8, 4.455)):
        assert abs(trace((x, y, 8), (0, 0, -1)).z - height) < .01
    for x in POSTS:
        assert abs(trace((x, 6, 1.4), (0, -1, 0)).y - (POST_Y + .05)) < .001
        for side in (-1, 1):
            assert abs(trace((x + side * .24, 6, 2.42), (0, -1, 0)).y
                       - (POST_Y + .035)) < .001
    for x in (-2.2, 1.7, 5.2):
        hit, *_ = scene.ray_cast(graph, (x, 6, 1.4), (0, -1, 0), distance=2)
        assert not hit
    for x, y, direction, expected in (
        (-5.8, 5.2, (0, -1, 0), OFFICE_Y),
        (-1.05, 5.2, (0, -1, 0), TRACK),
    ):
        assert abs(trace((x, y, .58), direction).y - expected) < 1e-5
    print("Verified three ridge heights, three posts, six braces, three open spans and office projection.")

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.006))
    ground = bpy.data.materials.new("review-platform")
    ground.diffuse_color = (.38, .36, .32, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.75, .83, .96, 1)
    background.inputs[1].default_value = .56
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.65, -.3, -.85)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2.1, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 960, 660
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("road", (.1, -23, 3.3), (0, 0, 2.8), 17.5),
        ("platform", (17, 23, 5.2), (0, 0, 2.6), 17.8),
        ("canopy", (9, 19, 4.2), (-.1, 3.2, 2.25), 13.1),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

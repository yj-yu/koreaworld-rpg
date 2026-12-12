"""Build Old Seodo Station in meters. Pass -- --review to verify the exported GLB."""

from math import cos, pi
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
NAME = "namwon-old-seodo-station"
GLB = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

WOOD = (.30, .22, .17)
FRAME = (.27, .20, .15)
GLASS = (.29, .34, .29)
TILE = (.37, .36, .34)
STONE = (.64, .63, .60)


class Surfaces:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = Random(231)

    def add(self, vertices, faces, color):
        start = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(start + index for index in face) for face in faces)
        self.colors.extend([color] * len(faces))

    def box(self, x0, x1, y0, y1, z0, z1, color):
        vertices = [(x, y, z) for z in (z0, z1) for x, y in
                    ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        self.add(vertices, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                            (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], color)

    def boards(self, x0, x1, y0, y1, z0, z1):
        count = max(1, round((z1 - z0) / .17))
        pitch = (z1 - z0) / count
        for row in range(count):
            level = z0 + row * pitch
            shade = self.random.uniform(.88, 1.14)
            self.box(x0, x1, y0, y1, level,
                     level + pitch - (.009 if row < count - 1 else 0),
                     tuple(channel * shade for channel in WOOD))

    def sash(self, x0, x1, y, z0, z1, columns, rows, door=False):
        # The dark backing sits behind the sash so the recess reads in oblique views.
        self.box(x0, x1, y - .022, y + .022, z0, z1, GLASS)
        for column in range(columns + 1):
            x = x0 + (x1 - x0) * column / columns
            width = .050 if column in (0, columns) else .026
            self.box(x - width, x + width, y - .052, y + .052, z0 - .035, z1 + .035, FRAME)
        glass_bottom = z0 + .71 if door else z0
        if door:
            self.boards(x0, x1, y - .036, y + .036, z0, glass_bottom)
        for row in range(rows + 1):
            z = glass_bottom + (z1 - glass_bottom) * row / rows
            width = .040 if row in (0, rows) else .023
            self.box(x0, x1, y - .055, y + .055, z - width, z + width, FRAME)

    def wall(self, y, openings):
        start = -7.75
        for left, right, sill, head, columns, rows in openings:
            self.boards(start, left, y - .075, y + .075, .29, 3.03)
            if sill > .29:
                self.boards(left, right, y - .075, y + .075, .29, sill)
            self.boards(left, right, y - .075, y + .075, head, 3.03)
            self.sash(left, right, y, sill, head, columns, rows, sill < .40)
            start = right
        self.boards(start, 7.75, y - .075, y + .075, .29, 3.03)

    def roof_slope(self, x0, x1, top_y, bottom_y, top_z, bottom_z, lift=0):
        # Profile the barrel rows in the geometry. The low-frequency bend raises the ends.
        columns = round((x1 - x0) / .205)
        samples_per_tile = 4
        samples = columns * samples_per_tile
        courses = max(2, round(abs(bottom_y - top_y) / .59))
        vertices = []
        for row in range(courses + 1):
            t = row / courses
            for i in range(samples + 1):
                u = i / samples
                wave = .045 * (1 - cos(2 * pi * i / samples_per_tile)) / 2
                z = top_z * (1 - t) + bottom_z * t - .11 * t * (1 - t)
                z += wave + lift * abs(2 * u - 1) ** 7
                vertices.append((x0 + (x1 - x0) * u, top_y * (1 - t) + bottom_y * t, z))
        faces = []
        for row in range(courses):
            for i in range(samples):
                lower = row * (samples + 1) + i
                face = (lower, lower + 1, lower + samples + 2, lower + samples + 1)
                faces.append(face if bottom_y > top_y else face[::-1])
        start = len(self.faces)
        self.add(vertices, faces, TILE)
        shades = [self.random.uniform(.92, 1.08) for _ in range(columns)]
        for index in range(len(faces)):
            shade = shades[(index % samples) // samples_per_tile] * (1 if index // samples % 2 else .96)
            self.colors[start + index] = tuple(channel * shade for channel in TILE)
        # Follow the curved tile deck with a lower lining sampled at each trough.
        near = vertices[:samples + 1:samples_per_tile]
        far = vertices[-samples - 1::samples_per_tile]
        for i in range(columns):
            upper = [near[i], near[i + 1], far[i + 1], far[i]]
            if bottom_y < top_y:
                upper.reverse()
            lower = [(x, y, z - .14) for x, y, z in upper]
            faces = [(3, 2, 1, 0), (0, 1, 5, 4), (2, 3, 7, 6)]
            self.add(lower + upper, faces, FRAME)
        for i, direction in ((0, -1), (samples, 1)):
            edge = vertices[i::samples + 1]
            for a, b in zip(edge, edge[1:]):
                lower = [(x, y, z - .14) for x, y, z in (a, b)]
                faces = [(0, 1, 3, 2)] if direction * (bottom_y - top_y) > 0 else [(2, 3, 1, 0)]
                self.add([a, b] + lower, faces, FRAME)

    def export(self):
        mesh = bpy.data.meshes.new("Station exterior")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Surface color", type="BYTE_COLOR", domain="CORNER")
        for polygon, color in zip(mesh.polygons, self.colors):
            for corner in polygon.loop_indices:
                colors.data[corner].color_srgb = (*color, 1)
        material = bpy.data.materials.new("Station finishes")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .85
        node = material.node_tree.nodes.new("ShaderNodeVertexColor")
        node.layer_name = colors.name
        material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        obj = bpy.data.objects.new("Old Seodo Station", mesh)
        bpy.context.collection.objects.link(obj)
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True,
                                  export_yup=True, export_normals=True)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    s = Surfaces()
    s.box(-7.79, 7.79, -2.53, 2.53, 0, .29, STONE)
    s.box(-7.78, 7.78, -3.37, -2.52, 0, .13, STONE)
    s.wall(-2.50, ((-7.05, -5.90, .31, 2.32, 2, 2), (-5.35, -4.20, .31, 2.32, 2, 2),
                   (-3.50, -2.28, .87, 2.28, 2, 2), (-.12, 1.62, 1.01, 2.25, 3, 2),
                   (4.90, 6.38, .97, 2.22, 2, 2)))
    s.wall(2.50, ((-6.70, -5.70, .30, 2.32, 2, 2), (-4.85, -3.34, 1.04, 2.33, 3, 2),
                  (-1.85, .34, .83, 2.37, 4, 2), (.43, 2.57, .83, 2.37, 4, 2),
                  (4.86, 6.10, .96, 2.23, 2, 2)))
    for x in (-7.75, 7.75):
        s.boards(x - .075, x + .075, -2.5, 2.5, .29, 3.03)
        side = x + .077 * (1 if x > 0 else -1)
        s.box(side - .028, side + .028, -.78, .73, .96, 2.23, FRAME)
        for left, right in ((-.70, -.26), (-.22, .20), (.24, .65)):
            for bottom, top in ((1.04, 1.57), (1.62, 2.15)):
                s.box(side - .039, side + .039, left, right, bottom, top, GLASS)
        s.add([(x, -2.55, 3.01), (x, 2.55, 3.01), (x, 0, 4.21)],
              [(0, 1, 2) if x > 0 else (2, 1, 0)], WOOD)
    for x in (-7.71, -5.55, -3.64, -1.86, 1.72, 4.68, 7.71):
        s.box(x - .064, x + .064, -2.64, -2.40, .29, 3.03, FRAME)
    # The platform bay projects through the lower canopy and has a short roof of its own.
    s.box(1.85, 4.41, -3.48, -2.47, 0, .30, STONE)
    s.boards(1.85, 4.41, -3.47, -3.32, .30, 1.05)
    s.boards(1.85, 4.41, -3.47, -3.32, 2.52, 2.80)
    s.sash(1.95, 4.31, -3.40, 1.05, 2.52, 3, 3)
    for x in (1.85, 4.41):
        s.boards(x - .066, x + .066, -3.48, -2.45, .30, 2.80)
    s.roof_slope(1.66, 4.62, -2.10, -3.81, 3.44, 2.96)
    for left, right in ((-8.13, 1.70), (4.58, 8.13)):
        s.roof_slope(left, right, -2.30, -3.63, 3.04, 2.56)
    for x in (-7.73, -5.43, -3.48, -1.42, .98, 6.00, 7.74):
        s.box(x - .053, x + .053, -3.49, -3.38, .19, 2.58, FRAME)
        s.box(x - .08, x + .08, -3.50, -3.34, .11, .22, STONE)

    # A rear entrance hood and narrow timber side return are visible from the square.
    s.box(-7.79, -5.63, 2.45, 3.31, 0, .24, STONE)
    s.sash(-7.72, -5.80, 3.25, .25, 2.31, 3, 2, door=True)
    s.boards(-5.82, -5.68, 2.53, 3.32, .24, 2.50)
    s.roof_slope(-8.01, -5.48, 2.44, 3.81, 2.82, 2.40)

    for eave_y in (-2.96, 2.96):
        s.roof_slope(-8.39, 8.39, 0, eave_y, 4.30, 3.13, lift=.13)
    for i in range(44):
        x0 = -8.39 + 16.78 * i / 44
        x1 = -8.39 + 16.78 * (i + 1) / 44
        vertices = [(x, y, 4.33 + .13 * abs(x / 8.39) ** 7 + rise)
                    for x in (x0, x1) for y, rise in ((-.11, -.063), (-.06, .09), (.06, .09), (.11, -.063))]
        s.add(vertices, [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3)], TILE)
    # Plain geometric lettering for the small platform sign, 서도.
    s.box(.34, 1.63, -3.49, -3.43, 2.91, 3.55, (.75, .70, .58))
    for x in (.49, 1.45):
        s.box(x, x + .045, -3.46, -3.41, 2.63, 3.10, FRAME)
    glyphs = (
        (.52, ((.25, .30, .13, .51), (.16, .27, .32, .37))),
        (1.06, ((0, .25, .46, .50), (0, .04, .27, .50), (0, .26, .25, .29),
                (.105, .15, .15, .26), (-.02, .29, .13, .17))),
    )
    ink = (.21, .17, .14)
    for x, rectangles in glyphs:
        for left, right, bottom, top in rectangles:
            s.box(x + left, x + right, -3.493, -3.49, 2.98 + bottom, 2.98 + top, ink)
    for end_x in (0, .16):
        x = .52
        a, b = (.078, .49), (end_x, .14)
        s.add([(x + a[0], -3.493, 2.98 + a[1]), (x + a[0] + .039, -3.493, 2.98 + a[1]),
               (x + b[0] + .039, -3.493, 2.98 + b[1]), (x + b[0], -3.493, 2.98 + b[1])],
              [(3, 2, 1, 0)], ink)
    s.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    vertices = [obj.matrix_world @ v.co for obj in scene.objects if obj.type == "MESH"
                for v in obj.data.vertices]
    for axis, lo, hi in ((0, -8.39, 8.39), (1, -3.81, 3.81), (2, 0, 4.55)):
        assert abs(min(v[axis] for v in vertices) - lo) < .003
        assert abs(max(v[axis] for v in vertices) - hi) < .003

    def probe(origin, direction, axis, low, high):
        hit, point, *_ = scene.ray_cast(graph, origin, direction)
        assert hit and low <= point[axis] <= high, (origin, point)

    # Ridge, main eave and projecting canopy form three distinct levels.
    for x, y, low, high in ((0, 0, 4.40, 4.44), (8.1, 0, 4.49, 4.54),
                            (-3, -2.90, 3.13, 3.23), (-3, -3.55, 2.57, 2.66),
                            (3.1, -3.55, 3.01, 3.10)):
        probe((x, y, 7), (0, 0, -1), 2, low, high)
    probe((3.03, -7, 1.32), (0, 1, 0), 1, -3.43, -3.41)  # Recessed pane
    probe((2.7367, -7, 1.32), (0, 1, 0), 1, -3.46, -3.44)  # Projecting mullion
    probe((5.5, -7, 1.32), (0, 1, 0), 1, -2.56, -2.51)  # Main wall setback
    print("Verified centered bounds, raised ridge ends, separate eaves and projected bay sash.")

    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -.018))
    ground = bpy.data.materials.new("Gravel review ground")
    ground.diffuse_color = (.30, .29, .25, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.74, .81, .95, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .63
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2.2
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1000, 580
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale in (
        ("platform", (-1.9, -25, 3.1), (0, -1.2, 2.15), 18.7),
        ("bay-oblique", (9, -11, 2.5), (2.2, -2.4, 2.08), 9.3),
        ("forecourt", (-10, 23, 4.2), (0, 1.4, 2.17), 18.6),
    ):
        sun.rotation_euler = Vector((.5, -eye[1] / abs(eye[1]), -1.2)).to_track_quat("-Z", "Y").to_euler()
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{NAME}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

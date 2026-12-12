"""Build Dongchundang Hall. Use -- --review to verify and render the exported GLB."""

from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "daejeon-dongchundang"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
STONE = (.38, .34, .28)
TIMBER = (.23, .096, .046)
DARK_WOOD = (.123, .054, .031)
PLASTER = (.76, .71, .58)
PAPER = (.29, .25, .19)
TILE = (.068, .077, .081)
TILE_COVER = (.108, .119, .122)
X_POSTS = (-3.66, -1.17, 1.23, 3.66)
Y_POSTS = (-2.42, 0, 2.42)
ROOF_WIDTH = 4.92
ROOF_DEPTH = 3.48
GABLE_X = 2.56
HIP_TOP = .61


class Geometry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def part(self, vertices, faces, color):
        offset = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(offset + index for index in face) for face in faces)
        self.colors.extend([color] * len(vertices))

    def box(self, x, y, z, color):
        points = [(a, b, c) for c in z for a, b in
                  ((x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1]))]
        self.part(points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                           (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], color)

    def tube(self, path, radius, color, sides=6):
        points = []
        for index, center in enumerate(path):
            tangent = Vector(path[min(index + 1, len(path) - 1)]) - Vector(path[max(0, index - 1)])
            rotation = tangent.to_track_quat("Z", "Y")
            for side in range(sides):
                angle = side * tau / sides
                points.append(Vector(center) + rotation @ Vector((radius * cos(angle),
                                                                  radius * sin(angle), 0)))
        faces = [(ring * sides + i, ring * sides + (i + 1) % sides,
                  (ring + 1) * sides + (i + 1) % sides, (ring + 1) * sides + i)
                 for ring in range(len(path) - 1) for i in range(sides)]
        faces.extend((tuple(reversed(range(sides))),
                      tuple(range(len(points) - sides, len(points)))))
        self.part(points, faces, color)

    def export(self):
        mesh = bpy.data.meshes.new("Dongchundang geometry")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        attribute = mesh.color_attributes.new(name="Surface", type="FLOAT_COLOR", domain="POINT")
        for entry, color in zip(attribute.data, self.colors):
            entry.color = (*color, 1)
        material = bpy.data.materials.new("Hall surfaces")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        colors = nodes.new("ShaderNodeVertexColor")
        colors.layer_name = attribute.name
        shader = nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = .82
        material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        hall = bpy.data.objects.new("Dongchundang Hall", mesh)
        bpy.context.collection.objects.link(hall)
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def lattice(geometry, center, span, bottom, top, *, side=False):
    """Create closed framed panels. Along a side, span follows the depth axis."""
    def bar(start, end, z0, z1, color, thickness=.045):
        cross = (center - thickness, center + thickness)
        x, y = (cross, (start, end)) if side else ((start, end), cross)
        geometry.box(x, y, (z0, z1), color)

    start, end = span
    bar(start, end, bottom, top, PAPER, .014)
    for edge in (start, end - .055):
        bar(edge, edge + .055, bottom, top, DARK_WOOD)
    for step in range(1, 5):
        position = start + (end - start) * step / 5
        bar(position - .013, position + .013, bottom, top, TIMBER)
    for step in range(4):
        height = bottom + (top - bottom - .04) * step / 3
        bar(start, end, height, height + .04, DARK_WOOD)


def build_hall(g):
    b = g.box
    b((-4.24, 4.24), (-2.99, 2.94), (0, .15), STONE)
    for i in range(14):
        x = -4.16 + i * .60
        shade = .83 + (i % 4) * .06
        b((x, x + .58), (-3.03, -2.83), (.035, .19), tuple(shade * c for c in STONE))
    for x in (-2.43, .02, 2.48):
        b((x - .35, x + .35), (-2.94, -2.57), (.14, .36), STONE)
    for x in X_POSTS:
        for y in Y_POSTS:
            if y == 0 and x == -1.17:
                continue
            b((x - .18, x + .18), (y - .18, y + .18), (.15, .39), STONE)
            b((x - .12, x + .12), (y - .12, y + .12), (.36, 3.08), TIMBER)

    # Solid ondol base with a recessed vent under the west window.
    b((-3.66, -1.16), (-2.38, 2.38), (.15, .71), STONE)
    b((-3.75, -3.65), (-2.38, -.99), (.15, .71), STONE)
    b((-3.75, -3.65), (-.77, 2.38), (.15, .71), STONE)
    for z0, z1 in ((.15, .28), (.42, .71)):
        b((-3.75, -3.65), (-.99, -.77), (z0, z1), STONE)
    b((-3.67, -3.66), (-.99, -.77), (.28, .42), (.028, .022, .018))
    for x0, x1 in zip(X_POSTS, X_POSTS[1:]):
        b((x0, x1), (-2.67, 2.66), (.66, .79), TIMBER)
    for x in (-3.75, 3.75):
        b((x - .10, x + .10), (-2.67, 2.66), (.67, .78), TIMBER)
    for y in (-2.44, 2.44):
        b((-3.78, -1.07), (y - .06, y + .06), (.79, 2.86), PLASTER)
        for x in (-2.90, -2.39):
            lattice(g, y + (-.072 if y < 0 else .072), (x, x + .49), .95, 2.28)
        for a, c in zip(X_POSTS[1:], X_POSTS[2:]):
            for i in range(4):
                start = a + .12 + i * (c - a - .24) / 4
                end = a + .12 + (i + 1) * (c - a - .24) / 4
                b((start, end), (y - .065, y + .065), (.79, 1.12), TIMBER)
                lattice(g, y, (start, end), 1.12, 2.83)
    for a, c in zip(Y_POSTS, Y_POSTS[1:]):
        b((-3.72, -3.60), (a, c), (.79, 2.86), PLASTER)
        mid = (a + c) / 2
        lattice(g, -3.74, (mid - .35, mid + .35), 1.16, 2.23, side=True)
        for i in range(4):
            start = a + .12 + i * (c - a - .24) / 4
            end = a + .12 + (i + 1) * (c - a - .24) / 4
            b((3.60, 3.72), (start, end), (.79, 1.12), TIMBER)
            lattice(g, 3.66, (start, end), 1.12, 2.83, side=True)
    for y in (-2.45, 2.45):
        b((-3.90, 3.90), (y - .14, y + .14), (2.83, 3.12), DARK_WOOD)
    for x in X_POSTS:
        b((x - .12, x + .12), (-2.73, 2.73), (2.91, 3.13), TIMBER)
    for x in (-3.65, 3.65):
        b((x - .11, x + .11), (-2.51, 2.51), (2.84, 3.11), DARK_WOOD)
    b((-1.04, .57), (-2.63, -2.46), (2.78, 3.09), DARK_WOOD)


def roof_half_width(rise):
    return ROOF_WIDTH + (GABLE_X - ROOF_WIDTH) * min(rise / HIP_TOP, 1)


def roof_point(face, across, rise):
    x_extent = roof_half_width(rise)
    depth = ROOF_DEPTH * (1 - rise)
    if face in ("front", "rear"):
        x = across * x_extent
        y = depth * (-1 if face == "front" else 1)
    else:
        x = x_extent * (-1 if face == "west" else 1)
        y = across * depth
    corner = abs(across) ** 4
    height = 3.22 + 1.90 * rise ** 1.44 + corner * (.43 - .27 * rise)
    return x, y, height


def build_roof(g):
    for face in ("front", "rear", "west", "east"):
        full_slope = face in ("front", "rear")
        rows = [HIP_TOP * i / 8 for i in range(9)]
        if full_slope:
            rows.extend(HIP_TOP + (1 - HIP_TOP) * i / 8 for i in range(1, 9))
        samples = 16
        points = [roof_point(face, -1 + 2 * j / samples, rise)
                  for rise in rows for j in range(samples + 1)]
        stride = samples + 1
        quads = [(k, k + 1, k + stride + 1, k + stride)
                 for row in range(len(rows) - 1) for k in range(row * stride, row * stride + samples)]
        if face in ("rear", "west"):
            quads = [tuple(reversed(quad)) for quad in quads]
        g.part(points, quads, TILE)
        g.part([(x, y, z - .11) for x, y, z in points],
               [tuple(reversed(quad)) for quad in quads], DARK_WOOD)
        edge = points[:stride]
        g.tube([(x, y, z - .055) for x, y, z in edge], .073, TIMBER)
        if full_slope:
            for end in (-1, 1):
                g.tube([roof_point(face, end, rise) for rise in rows], .088, TILE)
        channels = 38 if full_slope else 25
        for i in range(1, channels):
            fraction = -1 + 2 * i / channels
            # Parallel tile courses meet the hip at the outside of each roof plane.
            offset = fraction * (ROOF_WIDTH if full_slope else ROOF_DEPTH)
            if full_slope:
                end = (HIP_TOP * (ROOF_WIDTH - abs(offset)) / (ROOF_WIDTH - GABLE_X)
                       if abs(offset) > GABLE_X else 1)
            else:
                end = min(HIP_TOP, 1 - abs(fraction))
            stations = [rise for rise in rows[::2] if rise < end] + [end]
            path = []
            for rise in stations:
                width = roof_half_width(rise) if full_slope else ROOF_DEPTH * (1 - rise)
                x, y, z = roof_point(face, offset / width, rise)
                path.append((x, y, z + .032))
            g.tube(path, .047, TILE_COVER, sides=4)
            x, y, z = path[0]
            _, _, raf_height = roof_point(face, fraction, .20)
            g.tube([(x * .77, y * .77, raf_height - .17), (x * .989, y * .989, z - .11)],
                   .042, TIMBER)
    for side in (-1, 1):
        face = "west" if side < 0 else "east"
        base = roof_point(face, 0, HIP_TOP)[2] - .03
        for i in range(8):
            rise0 = HIP_TOP + (1 - HIP_TOP) * i / 8
            rise1 = HIP_TOP + (1 - HIP_TOP) * (i + 1) / 8
            for face_name in ("front", "rear"):
                x, y0, z0 = roof_point(face_name, side, rise0)
                _, y1, z1 = roof_point(face_name, side, rise1)
                face_points = [(x, y0, base), (x, y1, base), (x, y1, z1), (x, y0, z0)]
                # Both halves expose the timber-framed gable on the outside.
                order = (0, 1, 2, 3) if (y1 - y0) * side > 0 else (3, 2, 1, 0)
                g.part(face_points, [order], PLASTER)
        g.tube([(side * GABLE_X, -1.39, base), (side * GABLE_X, 1.39, base)],
               .072, DARK_WOOD)
    g.tube([roof_point("front", i / 8, 1) for i in range(-8, 9)], .135, TILE_COVER)


def verify_and_render():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    hall, = [obj for obj in scene.objects if obj.type == "MESH"]
    vertices = [hall.matrix_world @ vertex.co for vertex in hall.data.vertices]
    assert abs(min(v.z for v in vertices)) < .001
    assert 5.3 < max(v.z for v in vertices) < 5.45
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction, distance):
        return scene.ray_cast(depsgraph, origin, direction, distance=distance)

    # Central ridge, rising eave corners and two layouts below the floor.
    _, ridge, *_ = hit((0, 0, 7), (0, 0, -1), 3)
    _, eave, *_ = hit((0, -3.40, 7), (0, 0, -1), 5)
    _, corner, *_ = hit((4.6, -3.40, 7), (0, 0, -1), 5)
    assert ridge.z > eave.z + 1.7
    assert corner.z > eave.z + .25
    assert hit((-2.42, -4, .48), (0, 1, 0), 2)[0]
    assert not hit((.1, -4, .48), (0, 1, 0), 7)[0]
    assert not hit((2.6, -4, .48), (0, 1, 0), 7)[0]
    normal = hit((-5, -.65, .35), (1, 0, 0), 2)[1]
    recess = hit((-5, -.88, .35), (1, 0, 0), 2)[1]
    assert .075 < recess.x - normal.x < .095, (normal, recess)
    print("GLB verified: ground contact, main ridge, upturned eaves, solid ondol base, open undercroft and recessed vent", flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Courtyard sky")
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.51, .62, .76, 1)
    background.inputs["Strength"].default_value = .66
    bpy.ops.object.light_add(type="SUN", rotation=(.64, -.49, -.28))
    bpy.context.object.data.energy = 2.5
    bpy.context.object.data.angle = .2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_x, scene.render.resolution_y = 900, 640
    for name, position, target, lens in (
        ("courtyard", (.60, -16.2, 1.78), (0, 0, 2.62), 42),
        ("west-oblique", (-11.5, -13, 1.83), (0, 0, 2.62), 42),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    geometry = Geometry()
    build_hall(geometry)
    build_roof(geometry)
    geometry.export()
    if "--review" in sys.argv:
        verify_and_render()

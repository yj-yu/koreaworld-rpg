"""Build the preserved Todang station house. Pass -- --review to check the GLB."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
NAME = "goyang-old-neunggok-station"
GLB = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

WHITE = (.85, .84, .78)
FASCIA = (.90, .88, .82)
BASE = (.23, .24, .23)
BRICK = (.55, .32, .20)
GREEN = (.13, .24, .23)
ROOF = (.19, .32, .33)
SEAM = (.23, .37, .38)
GLASS = (.31, .40, .41)
METAL = (.49, .53, .52)


class Surfaces:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def add(self, vertices, faces, color):
        start = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(start + index for index in face) for face in faces)
        self.colors.extend([color] * len(faces))

    def box(self, x0, x1, y0, y1, z0, z1, color):
        rectangle = ((x0, y0), (x1, y0), (x1, y1), (x0, y1))
        corners = [(x, y, z) for z in (z0, z1) for x, y in rectangle]
        self.add(corners, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                           (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], color)


def roof(mesh, center, width, depth, eave, ridge, ridge_span, sweep):
    # Each hip face runs counterclockwise from the outside edge toward the ridge.
    x, y = width / 2, depth / 2
    corners = [(-x, -y), (x, -y), (x, y), (-x, y)]
    peaks = [-ridge_span / 2, ridge_span / 2, ridge_span / 2, -ridge_span / 2]
    for side, (a, b) in enumerate(zip(corners, corners[1:] + corners[:1])):
        p, q = peaks[side], peaks[(side + 1) % 4]
        count = round((width if side % 2 == 0 else depth) / .40)

        def point(u, t, z_offset=0):
            edge_x = a[0] + (b[0] - a[0]) * u
            edge_y = a[1] + (b[1] - a[1]) * u
            top_x = p + (q - p) * u
            xx = (1 - t) * edge_x + t * top_x
            yy = edge_y * (1 - t)
            # Keep the rise at the corners of the projecting eave.
            corner = abs(edge_x / x) ** 8 * abs(edge_y / y) ** 6
            z = eave * (1 - t) + ridge * t + sweep * corner * (1 - t) ** 3
            return center + xx, yy, z + z_offset

        # Outer concrete strip wraps the roof and has a visible soffit and fascia.
        levels = (0, .16, .5, 1)
        for i in range(count):
            lo, hi = i / count, (i + 1) / count
            for bottom, top in zip(levels, levels[1:]):
                ring = [point(lo, bottom), point(hi, bottom), point(hi, top), point(lo, top)]
                if top == 1 and p == q:
                    face = (0, 1, 2)
                    ring.pop()
                else:
                    face = (0, 1, 2, 3)
                mesh.add(ring, [face], FASCIA if bottom == 0 else ROOF)
            mesh.add([point(lo, 0, -.18), point(hi, 0, -.18), point(hi, 0), point(lo, 0)],
                     [(0, 1, 2, 3)], FASCIA)
            mesh.add([point(lo, 0, -.18), point(lo, .34, -.27),
                      point(hi, .34, -.27), point(hi, 0, -.18)], [(0, 1, 2, 3)], WHITE)

        for i in range(1, count):
            u = i / count
            half = .017 / (width if side % 2 == 0 else depth)
            for t0, t1 in ((.16, .5), (.5, .992)):
                mesh.add([point(u - half, t0, .005), point(u, t0, .032),
                          point(u + half, t0, .005), point(u - half, t1, .005),
                          point(u, t1, .032), point(u + half, t1, .005)],
                         [(0, 1, 4, 3), (1, 2, 5, 4)], SEAM)
    mesh.box(center - ridge_span / 2, center + ridge_span / 2,
             -.065, .065, ridge - .027, ridge + .048, ROOF)


def window(mesh, left, right, y, low, high, columns=2, rows=1, door=False):
    mesh.box(left, right, y - .018, y + .018, low, high, GREEN)
    glass_low = low + (.90 if door else .055)
    for column in range(columns):
        x0 = left + (right - left) * column / columns
        x1 = left + (right - left) * (column + 1) / columns
        for row in range(rows):
            z0 = glass_low + (high - glass_low) * row / rows
            z1 = glass_low + (high - glass_low) * (row + 1) / rows
            jamb = .30 if door else .043
            mesh.box(x0 + jamb, x1 - jamb, y - .022, y + .022, z0 + .052, z1 - .052, GLASS)
    if door:
        mesh.box(left + .065, right - .065, y - .026, y + .026, high - .28, high - .055, GLASS)
        mesh.box(left, right, y - .032, y + .032, high - .32, high - .28, GREEN)
        for x in ((left + right) / 2 - .14, (left + right) / 2 + .14):
            mesh.box(x - .018, x + .018, y - .10, y - .018, .96, 1.29, METAL)


def wall(mesh, left, right, y, height, openings):
    # Cut wall panels around actual recesses on both visible elevations.
    cuts = sorted({left, right, *(x for opening in openings for x in opening[:2])})
    for x0, x1 in zip(cuts, cuts[1:]):
        gaps = sorted((low, high) for a, b, low, high, *_ in openings if a <= x0 and x1 <= b)
        z = .13
        for low, high in gaps + [(height, height)]:
            if z < low:
                mesh.box(x0, x1, y - .13, y + .13, z, low, WHITE)
                if z < .83:
                    # A thin, warm brick wainscot is visible below the white rendered wall.
                    face = y - .132 if y < 0 else y + .132
                    for course in range(9):
                        bottom = max(.14, z) + .076 * course
                        top = min(low, bottom + .068)
                        if bottom < top:
                            tone = .94 if course % 3 == 0 else 1
                            mesh.box(x0, x1, face - .009, face + .009, bottom, top,
                                     tuple(tone * channel for channel in BRICK))
            z = high
    for a, b, low, high, columns, rows in openings:
        window(mesh, a, b, y, low, high, columns, rows, low < .20)


def station_sign(mesh):
    y, base, radius = -4.10, 5.72, 1.62
    for x in (-.99, .99):
        mesh.box(x - .059, x + .059, y, y + .12, 5.13, base + .41, GREEN)
    for r, yy, color in ((radius, y, GREEN), (radius - .075, y - .089, WHITE)):
        # Arched civic nameboard with a straight lower edge.
        outline = [(r * cos(pi * i / 24), base + .38 + r * .70 * sin(pi * i / 24))
                   for i in range(25)]
        ring = [(x, depth, z) for depth in (yy, yy + .085) for x, z in outline]
        n = len(outline)
        sides = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        mesh.add(ring, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1)), *sides], color)
    mesh.box(-1.60, 1.60, y - .08, y + .01, base + .05, base + .30, GREEN)
    mesh.box(-1.55, 1.55, y - .092, y - .08, base + .08, base + .27, WHITE)
    # Plain, original lettering for the public place name.
    glyphs = (
        (((.10,.95),(.10,.76),(.88,.76)), ((.08,.58),(.92,.58)), ((.23,.25),(.33,.39),(.69,.39),(.80,.25),(.70,.12),(.33,.12),(.23,.25))),
        (((.13,.94),(.83,.94),(.83,.72)), ((.05,.62),(.95,.62)), ((.51,.62),(.51,.43)), ((.14,.42),(.85,.42),(.85,.12))),
        (((.27,.72),(.52,.93),(.52,.14)),),
        (((.22,.17),(.66,.17),(.78,.34),(.78,.85),(.65,.94),(.31,.94),(.20,.80),(.20,.60),(.32,.50),(.77,.50)),),
        (((.23,.27),(.23,.79),(.35,.92),(.65,.92),(.79,.79),(.79,.27),(.65,.14),(.35,.14),(.23,.27)),),
        (((.64,.15),(.64,.92),(.20,.42),(.86,.42)),),
    )
    for index, strokes in enumerate(glyphs):
        for stroke in strokes:
            for a, b in zip(stroke, stroke[1:]):
                start = Vector((-1.24 + (index + a[0]) * .41, base + .44 + a[1] * .48))
                end = Vector((-1.24 + (index + b[0]) * .41, base + .44 + b[1] * .48))
                normal = Vector((start.y - end.y, end.x - start.x)).normalized() * .038
                mesh.add([(v.x, y - .094, v.y) for v in
                          (start - normal, end - normal, end + normal, start + normal)],
                         [(0, 1, 2, 3)], GREEN)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    mesh = Surfaces()
    sections = ((-19.85, -8.15, 4.25, 3.32), (-8.15, 8.15, 5.18, 4.83),
                (8.15, 19.85, 4.25, 3.32))
    front = (
        ((-16.5, -15.8, 1.52, 2.52, 1, 1), (-14.65, -13.9, 1.52, 2.52, 1, 1),
         (-11.95, -10.48, 1.04, 2.51, 2, 2)),
        ((-7.03, -4.74, 1.03, 2.55, 2, 2), (-3.78, -.24, .13, 2.65, 2, 1),
         (.24, 3.78, .13, 2.65, 2, 1), (4.74, 7.03, 1.03, 2.55, 2, 2),
         *((x - 1.71, x + 1.71, 3.04, 3.91, 3, 1) for x in (-5.88, -1.96, 1.96, 5.88))),
        ((9.74, 11.22, 1.84, 2.67, 2, 1), (13.64, 15.12, 1.84, 2.67, 2, 1),
         (17.08, 18.56, 1.84, 2.67, 2, 1)),
    )
    for index, ((left, right, depth, height), openings) in enumerate(zip(sections, front)):
        mesh.box(left, right, -depth - .135, depth + .135, 0, .13, BASE)
        wall(mesh, left, right, -depth, height, openings)
        back = tuple((a, b, lo, hi, cols, rows) for a, b, lo, hi, cols, rows in openings if lo >= 1)
        wall(mesh, left, right, depth, height, back)
        end = left if index == 0 else right
        mesh.box(end - .12, end + .12, -depth, depth, .13, height, WHITE)
    mesh.box(-8.24, -8.02, -5.18, 5.18, .13, 4.83, WHITE)
    mesh.box(8.02, 8.24, -5.18, 5.18, .13, 4.83, WHITE)
    for x in (-7.92, -3.94, 0, 3.94, 7.92):
        mesh.box(x - .145, x + .145, -5.43, -5.23, .13, 4.38, FASCIA)
        mesh.box(x - .095, x + .095, -6.02, -5.20, 4.25, 4.51, FASCIA)
    for x in (-18.9, -15.28, -12.73, -8.64, 8.67, 12.13, 16.11, 19.45):
        mesh.box(x - .12, x + .12, -4.50, -4.31, .13, 3.15, FASCIA)
    for x in (-8.30, 8.30):
        mesh.box(x - .035, x + .035, -5.45, -5.38, .12, 4.57, METAL)
    roof(mesh, -14.05, 12.9, 9.76, 3.22, 4.56, 7.0, .25)
    roof(mesh, 14.05, 12.9, 9.76, 3.22, 4.56, 7.0, .25)
    roof(mesh, 0, 18.45, 12.24, 4.60, 6.85, 6.7, .61)
    station_sign(mesh)

    data = bpy.data.meshes.new("Former station exterior")
    data.from_pydata(mesh.vertices, [], mesh.faces)
    assert not data.validate(), "Invalid source mesh"
    data.update()
    colors = data.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(data.polygons, mesh.colors):
        for corner in polygon.loop_indices:
            colors.data[corner].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Painted concrete and metal")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .78
    attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = colors.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    obj = bpy.data.objects.new("Old Neunggok Station", data)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True, export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(x, y, z, direction, axis):
        found, point, *_ = scene.ray_cast(graph, (x, y, z), direction)
        assert found, (x, y, z)
        return point[axis]

    vertices = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    for axis, minimum, maximum in ((0, -20.5, 20.5), (1, -6.12, 6.12), (2, 0, 7.234)):
        assert abs(min(v[axis] for v in vertices) - minimum) < .002
        assert abs(max(v[axis] for v in vertices) - maximum) < .002
    down = (0, 0, -1)
    central = hit(0, 0, 9, down, 2)
    assert 6.88 < central < 6.92
    for x in (-14.05, 14.05):
        assert 4.59 < hit(x, 0, 9, down, 2) < 4.63
    mid_eave = hit(0, -6.105, 9, down, 2)
    for x in (-9.20, 9.20):
        assert .55 < hit(x, -6.105, 9, down, 2) - mid_eave < .64
    toward_wall = (0, 1, 0)
    assert hit(0, -9, 4.37, toward_wall, 1) < -5.95  # Projecting soffit rib
    assert hit(1.0, -9, 4.37, toward_wall, 1) > -5.35
    assert hit(1.0, -9, 1.6, toward_wall, 1) > -5.24  # Recessed door glazing
    print("Verified center ridge, lower wings, lifted eave corners, brackets and door recess.")

    bpy.ops.mesh.primitive_plane_add(size=140, location=(0, 0, -.018))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.32, .32, .28, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.72, .82, .95, 1)
    background.inputs[1].default_value = .65
    bpy.ops.object.light_add(type="SUN", rotation=(.64, -.48, -.30))
    bpy.context.object.data.energy = 2.0
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1300, 650
    scene.render.image_settings.file_format = "JPEG"
    for view, eye, target, scale in (
        ("forecourt", (5, -47, 13), (0, -.6, 3.15), 45),
        ("eave-oblique", (-15, -24, 3.1), (-.6, -4.0, 3.5), 23),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{NAME}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

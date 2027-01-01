"""Build the Neungju Station exterior in meters and review the reimported GLB."""

from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hwasun-neungju-station"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Local +X runs toward the south end. Blender -Y is the forecourt.
GABLE_X = 9.60
EAVE = 3.38
RIDGE = 5.63


def material(name, color, roughness=0.85):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1.0)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = result.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return result


def mesh(name, vertices, faces, finish):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    topology = bmesh.new()
    topology.from_mesh(data)
    bmesh.ops.recalc_face_normals(topology, faces=list(topology.faces))
    topology.to_mesh(data)
    topology.free()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(finish)
    return obj


def box(name, x, y, z, finish):
    a, b = x
    c, d = y
    e, f = z
    vertices = [(u, v, w) for w in (e, f) for u, v in ((a, c), (b, c), (b, d), (a, d))]
    return mesh(name, vertices, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                                 (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], finish)


def prism(name, profile, y, finish):
    count = len(profile)
    vertices = [(x, depth, z) for depth in y for x, z in profile]
    faces = [tuple(range(count)), tuple(range(count, count * 2))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((i, j, j + count, i + count))
    return mesh(name, vertices, faces, finish)


def facade(name, span, y, openings, plaster, trim, glass):
    left, right = span
    outside, inside = y
    sign = 1 if outside > inside else -1
    wall = sorted(y)
    # Each glazed opening is cut into the wall by building its masonry surround.
    for center, width, bottom, top, leaves in openings:
        lo, hi = center - width / 2, center + width / 2
        box(name, (left, lo), wall, (0, EAVE), plaster)
        box("Sill masonry", (lo, hi), wall, (0, bottom), plaster)
        box("Head masonry", (lo, hi), wall, (top, EAVE), plaster)
        frame_depth = sorted((outside - sign * 0.13, outside - sign * 0.08))
        box("Recessed glazing", (lo, hi), sorted((inside, outside - sign * 0.145)),
            (bottom, top), glass)
        for index in range(leaves + 1):
            x = lo + index * width / leaves
            box("Glazing jamb or mullion", (x - 0.033, x + 0.033), frame_depth, (bottom, top), trim)
        for z in (bottom + 0.025, bottom + (top - bottom) * 0.71, top - 0.025):
            box("Glazing rails", (lo, hi), frame_depth, (z - 0.025, z + 0.025), trim)
        if bottom > 0.2:
            ledge = sorted((outside - sign * 0.03, outside + sign * 0.07))
            box("Window sill", (lo - 0.09, hi + 0.09), ledge, (bottom - 0.075, bottom + 0.015), trim)
        left = hi
    box(name, (left, right), wall, (0, EAVE), plaster)


def beam(name, start, end, width, finish):
    start, end = Vector(start), Vector(end)
    direction = end - start
    obj = box(name, (-width / 2, width / 2), (-width / 2, width / 2),
              (-direction.length / 2, direction.length / 2), finish)
    obj.location = (start + end) / 2
    obj.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()


def sign_board(y, side, cream, ink):
    # Simple geometric Hangul lettering on the observed rounded board.
    center_z = 4.07
    profile = [(GABLE_X + 1.14 * cos(pi * i / 24), center_z + 1.03 * sin(pi * i / 24))
               for i in range(25)]
    rim_end = y + side * 0.055
    prism("Arched station board rim", profile, (y, rim_end), ink)
    inset = [(GABLE_X + (x - GABLE_X) * 0.94, center_z + 0.05 + (z - center_z) * 0.88)
             for x, z in profile]
    prism("Station board face", inset, (rim_end, rim_end + side * 0.03), cream)
    glyphs = (
        [((0, 1), (0, .77), (.68, .77)), ((0, .62), (.68, .62))],
        [((0, .94), (.7, .94)), ((.35, .94), (.32, .78), (0, .65)),
         ((.35, .90), (.7, .65)), ((0, .52), (.7, .52)), ((.35, .52), (.35, .12))],
        [((.57, .86), (.91, .86)), ((.57, .69), (.91, .69)), ((.91, 1), (.91, .54)),
         ((.14, .41), (.91, .41), (.91, .09))],
    )
    letters_y = rim_end + side * 0.041
    for lettering, strokes in enumerate(glyphs):
        x0 = GABLE_X + side * (0.66 - lettering * 0.48)
        paths = list(strokes)
        if lettering in (0, 2):
            x, z, rx, rz = (.34, .23, .25, .15) if lettering == 0 else (.23, .78, .22, .18)
            paths.append([(x + rx * cos(pi * i / 8), z + rz * sin(pi * i / 8)) for i in range(17)])
        for path in paths:
            points = [(x0 - side * x * 0.39, letters_y, 4.29 + z * 0.39) for x, z in path]
            for start, end in zip(points, points[1:]):
                beam("Korean station lettering", start, end, 0.032, ink)


def build():
    plaster = material("Warm painted masonry", (0.71, 0.70, 0.61))
    cream = material("Pale concrete and window trim", (0.57, 0.55, 0.46))
    roof = material("Weathered green roofing", (0.21, 0.30, 0.21))
    green = material("Green fascia and steel posts", (0.042, 0.19, 0.095))
    ink = material("Dark metal", (0.037, 0.052, 0.049))
    glass = material("Muted blue green glazing", (0.080, 0.16, 0.165), 0.25)
    brick = material("Brown building wing", (0.245, 0.127, 0.086))
    base = material("Pale plinth", (0.46, 0.44, 0.37))

    box("Main plinth", (-8.4, 14.5), (-4.06, 4.22), (0, 0.18), base)
    facade("Forecourt stucco", (-8.4, 14.5), (-4.0, -3.77),
           [(-5.8, 1.12, 1.04, 2.49, 2), (-1.7, 1.04, 0.79, 2.44, 2),
            (0.13, 1.04, 0.79, 2.44, 2), (GABLE_X, 1.90, 0.18, 2.63, 2)], plaster, cream, glass)
    facade("Platform stucco", (-8.4, 14.5), (4.15, 3.92),
           [(-6.0, 1.24, 0.96, 2.42, 2), (-2.56, 1.21, 0.96, 2.47, 2),
            (-0.90, 1.21, 0.96, 2.47, 2), (2.20, 0.95, 0.20, 2.49, 1),
            (GABLE_X, 1.83, 0.20, 2.62, 2)], plaster, cream, glass)
    box("North end wall", (-8.4, -8.16), (-3.77, 3.92), (0, EAVE), plaster)
    # The visible south return has three tall openings.
    for i, (start, end) in enumerate(((-3.77, -2.86), (-2.12, -0.91), (-0.17, 1.06), (1.80, 3.92))):
        box("South end wall", (14.26, 14.5), (start, end), (0, EAVE), plaster)
        if i < 3:
            opening = (end, end + 0.74)
            box("South masonry below window", (14.26, 14.5), opening, (0, 1.04), plaster)
            box("South masonry above window", (14.26, 14.5), opening, (2.49, EAVE), plaster)
            box("South recessed window", (14.26, 14.40), opening, (1.04, 2.49), glass)
            box("South window sill", (14.42, 14.56), (end - 0.06, end + 0.80), (0.98, 1.05), cream)

    # Main hipped roof and the taller cross-gable visible on both approaches.
    hip_vertices = [(-9.0, -4.58, EAVE), (15.06, -4.58, EAVE), (15.06, 4.73, EAVE),
                    (-9.0, 4.73, EAVE), (-6.38, 0.075, 4.58), (12.44, 0.075, 4.58)]
    mesh("Long hipped roof", hip_vertices,
         [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)], roof)
    for start, end in ((hip_vertices[0], hip_vertices[3]), (hip_vertices[1], hip_vertices[2])):
        beam("End eave fascia", start, end, 0.115, green)
    for y in (-4.58, 4.73):
        for left, right in ((-9.0, GABLE_X - 4.12), (GABLE_X + 4.12, 15.06)):
            beam("Long eave fascia", (left, y, EAVE), (right, y, EAVE), 0.115, green)

    profile = [(GABLE_X - 4.16, EAVE + 0.015), (GABLE_X + 4.16, EAVE + 0.015), (GABLE_X, RIDGE)]
    left, right, peak = profile
    for edge in (left, right):
        ex, ez = edge
        px, pz = peak
        prism("Cross-gable roof slope", [edge, peak, (px, pz - 0.14), (ex, ez - 0.14)],
              (-4.68, 4.85), roof)
    wall_profile = [(GABLE_X - 3.83, EAVE), (GABLE_X + 3.83, EAVE), (GABLE_X, RIDGE - 0.18)]
    for y, inward in ((-4.005, -3.77), (4.155, 3.92)):
        prism("Painted triangular gable", wall_profile, (y, inward), plaster)
        sign_board(y, -1 if y < 0 else 1, plaster, ink)
    for y in (-4.69, 4.86):
        for x, z in profile[:2]:
            beam("Light gable bargeboard", (x, y, z - 0.065), (GABLE_X, y, RIDGE - 0.065), 0.15, cream)
            beam("Green gable verge", (x, y, z + 0.043), (GABLE_X, y, RIDGE + 0.043), 0.088, green)
    beam("Cross-gable ridge seam", (GABLE_X, -4.65, RIDGE), (GABLE_X, 4.82, RIDGE), 0.068, green)
    box("Chimney shaft", (6.61, 7.14), (-0.68, -0.19), (4.40, 5.94), plaster)
    box("Chimney cap", (6.56, 7.19), (-0.73, -0.14), (5.92, 6.04), cream)

    for x in (6.75, 6.99):
        box("Chimney vent", (x - 0.055, x + 0.055), (-0.685, -0.675), (5.74, 5.85), ink)

    # The shallow concrete cap at the forecourt wraps over stepped jamb heads.
    for side in (-1, 1):
        x = GABLE_X + side * 1.15
        box("Entrance pilaster", (x - 0.20, x + 0.20), (-4.24, -3.99), (0.18, 2.64), cream)
        box("Pilaster capital", (x - 0.28, x + 0.28), (-4.36, -3.99), (2.60, 2.76), cream)
    box("Entrance head course", (8.11, 11.09), (-4.42, -3.99), (2.74, 2.88), cream)
    box("Projecting entrance cap", (7.89, 11.31), (-4.60, -3.99), (2.86, 2.99), cream)
    box("Forecourt threshold", (8.42, 10.78), (-4.67, -3.90), (0, 0.18), base)

    # The trackside porch roof projects beyond the gable and rests on two
    # slender posts at the platform edge. The center bay stays open.
    a, b = -0.03, 13.75
    c, d = 4.09, 6.18
    mesh("Shallow platform canopy", [(a, c, 3.06), (b, c, 3.06), (b, d, 2.85), (a, d, 2.85),
                                    (a, c, 3.18), (b, c, 3.18), (b, d, 2.97), (a, d, 2.97)],
         [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], cream)
    beam("Canopy leading trim", (a, d, 2.94), (b, d, 2.94), 0.085, green)
    for x in (3.64, 12.83):
        box("Canopy post", (x - 0.071, x + 0.071), (5.72, 5.862), (0.13, 2.89), green)
        box("Canopy post foot", (x - 0.12, x + 0.12), (5.67, 5.91), (0, 0.28), cream)
    box("Platform doorway threshold", (8.44, 10.76), (4.13, 4.77), (0, 0.18), base)

    box("North flat-roof addition", (-15.08, -8.39), (0.44, 4.13), (0, 2.67), brick)
    box("North addition roof cap", (-15.24, -8.37), (0.27, 4.33), (2.64, 2.88), cream)
    for x in (-13.58, -11.32, -9.33):
        box("North addition window frame", (x - 0.45, x + 0.45), (4.12, 4.17), (1.04, 2.19), cream)
        box("North addition window", (x - 0.39, x + 0.39), (4.16, 4.18), (1.10, 2.13), glass)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Main plinth"]
    bpy.ops.object.join()
    bpy.context.object.name = "Neungju Station exterior"
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def probe(origin, direction):
        hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        return point if hit else None

    assert -4.02 < probe((GABLE_X, -7, 5.24), (0, 1, 0)).y < -3.98
    assert probe((GABLE_X, 0, 9), (0, 0, -1)).z > 5.60
    assert 4.55 < probe((-3.0, 0, 9), (0, 0, -1)).z < 4.62
    assert 2.82 < probe((GABLE_X, 5.76, 1), (0, 0, 1)).z < 2.95
    assert probe((GABLE_X, 7.0, 1.42), (0, -1, 0)).y < 4.1
    for x in (3.64, 12.83):
        assert 5.85 < probe((x, 7, 1.42), (0, -1, 0)).y < 5.88
    assert probe((GABLE_X, -7.0, 1.42), (0, 1, 0)).y > -3.98
    assert probe((GABLE_X, -7.0, 2.93), (0, 1, 0)).y < -4.50
    print("GLB review passed: both roof heights, open canopy and posts, door recess and cap.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.35, 0.46, 0.61, 1)
    background.inputs["Strength"].default_value = 0.65
    floor = material("Review ground", (0.28, 0.28, 0.25))
    box("Review ground", (-100, 100), (-100, 100), (-0.1, -0.006), floor)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2.5
    sun.data.angle = 0.11
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.render.resolution_x = 1040
    scene.render.resolution_y = 620
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens in (
        ("forecourt", (18.1, -29, 3.15), (3.1, 0, 2.48), 34),
        ("trackside", (23.0, 26, 2.6), (3.5, 1.0, 2.42), 35),
    ):
        sun.rotation_euler = (0.52 if eye[1] < 0 else -0.52, -0.58, 0.0)
        scene.camera.location = eye
        scene.camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    review()

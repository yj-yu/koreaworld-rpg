"""Generate the registered Buljeong station house. Pass --review to test its GLB."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "mungyeong-old-buljeong-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

MORTAR = (.26, .24, .20)
GRANITE = (.30, .29, .27)
COBBLES = ((.16, .16, .15), (.24, .22, .18), (.34, .30, .24),
           (.43, .37, .28), (.26, .28, .27))
ROOF = (.036, .26, .24)
WOOD = (.022, .16, .14)
GLASS = (.038, .072, .072)
FRAME = (.62, .62, .53)
DECK = .21
STONE_BAND = 1.04
# Enclosed footprint, excluding porch: 9.8 * 7 + 3.4 * 1.6 = 74.04 m².
LEFT, RIGHT = -4.9, 4.9
FRONT, REAR = -3.5, 3.5
BAY_LEFT, BAY_RIGHT, BAY_FRONT = .4, 3.8, -5.1
ENTRY_CENTER = -2.85
BASE_CENTER = -.73
vertices, faces, colors = [], [], []
cobble_faces = []
rng = random.Random(326)


def part(points, polygons, color):
    first = len(vertices)
    vertices.extend((x, y - BASE_CENTER, z) for x, y, z in points)
    faces.extend(tuple(first + i for i in face) for face in polygons)
    colors.extend([color] * len(points))


def prism(profile, offset, color):
    count = len(profile)
    end = [tuple(a + b for a, b in zip(point, offset)) for point in profile]
    part(profile + end, [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
         + [(i, (i + 1) % count, (i + 1) % count + count, i + count)
            for i in range(count)], color)


def box(x0, x1, y0, y1, z0, z1, color):
    prism([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)],
          (0, 0, z1 - z0), color)


def roof_height(x, y):
    entry = 5.22 - .91 * abs(x - ENTRY_CENTER)
    return entry if x < -1.73 else max(entry, 3.95 - .33 * abs(y))


def wall(start, end, top, openings=()):
    """Lay rounded river cobbles above rectangular granite facing."""
    length = math.dist(start, end)
    dx, dy = (end[0] - start[0]) / length, (end[1] - start[1]) / length

    def point(u, z, relief=0.):
        return start[0] + dx * u + dy * relief, start[1] + dy * u - dx * relief, z

    def span(a, b, low, high, depth, color):
        prism([point(a, low, depth), point(b, low, depth),
               point(b, high(b), depth), point(a, high(a), depth)],
              (-dy * .11, dx * .11, 0), color)

    # Sample the wall cap at short intervals to fit the intersecting roofs.
    cuts = {length * i / math.ceil(length / .44) for i in range(math.ceil(length / .44) + 1)}
    heights = {DECK, STONE_BAND}
    for a, b, bottom, upper, _ in openings:
        cuts.update((a, b))
        heights.update((bottom, upper))
    cuts = sorted(cuts)
    heights = sorted(heights)
    for a, b in zip(cuts, cuts[1:]):
        middle = (a + b) / 2
        for low, high in zip(heights, heights[1:] + [6.]):
            if min(top(a), top(b)) <= low or any(
                left < middle < right and bottom <= low < upper
                for left, right, bottom, upper, _ in openings
            ):
                continue
            part([point(a, low), point(b, low), point(b, min(top(b), high)),
                  point(a, min(top(a), high))], [(0, 1, 2, 3)], MORTAR)

    for bottom, band_height, pitch, rows, square in (
        (DECK, (STONE_BAND - DECK) / 3, .57, 3, True),
        (STONE_BAND, .235, .38, 18, False),
    ):
        for row in range(rows):
            z = bottom + (row + .5) * band_height
            for column in range(-1, math.ceil(length / pitch)):
                a = max(.01, (column + .5 * (row % 2)) * pitch + .011)
                b = min(length - .01, (column + 1 + .5 * (row % 2)) * pitch - .014)
                for left, right, lower, upper, _ in openings:
                    if (z + band_height / 2 > lower - .07 and z - band_height / 2 < upper + .07
                            and a < right + .07 and b > left - .07):
                        if a < left - .07:
                            b = left - .07
                        else:
                            a = max(a, right + .07)
                if b - a < .08:
                    continue
                if square:
                    tone = tuple(c * rng.uniform(.85, 1.1) for c in GRANITE)
                    span(a, b, z - band_height * .45,
                         lambda _: z + band_height * .45, .037, tone)
                    continue
                center = (a + b) / 2
                half_height = band_height * rng.uniform(.34, .48)
                if z + half_height > min(top(a), top(b)) - .02:
                    continue
                angles = [(i + .5) * math.tau / 8 for i in range(8)]
                rim = [(center + (b - a) * .54 * math.copysign(abs(math.cos(t)) ** .65, math.cos(t))
                        * rng.uniform(.85, 1.),
                        z + half_height * math.copysign(abs(math.sin(t)) ** .65, math.sin(t))
                        * rng.uniform(.85, 1.)) for t in angles]
                points = [point(u, h, -.008) for u, h in rim]
                points += [point(center + (u - center) * .78, z + (h - z) * .75, .041)
                           for u, h in rim]
                cobble_faces.extend(range(len(faces), len(faces) + 9))
                part(points, [tuple(range(8, 16))] +
                     [(i, (i + 1) % 8, (i + 1) % 8 + 8, i + 8) for i in range(8)],
                     rng.choice(COBBLES))

    def joinery(a, b, bottom, upper, depth, color):
        prism([point(a, bottom, depth), point(b, bottom, depth),
               point(b, upper, depth), point(a, upper, depth)],
              (-dy * .055, dx * .055, 0.), color)

    for a, b, bottom, upper, kind in openings:
        door = kind == "door"
        joinery(a, b, bottom, upper, -.09, WOOD if door else GLASS)
        for u in (a, b):
            joinery(u - .072, u + .072, bottom - .06, upper + .06, .037, FRAME)
        joinery(a + .072, b - .072, upper - .06, upper + .06, .037, FRAME)
        if not door:
            joinery(a - .072, b + .072, bottom - .125, bottom - .06, .067, FRAME)
        for fraction in ((.5,) if door else (1 / 3, 2 / 3)):
            u = a + (b - a) * fraction
            joinery(u - .021, u + .021, bottom, upper, -.027, WOOD)
        if not door:
            for fraction in (.41, .77):
                z = bottom + (upper - bottom) * fraction
                joinery(a, b, z - .023, z + .023, -.02, WOOD)


def roof(start, end, center, half_width, ridge, pitch, along_y=True, mono=False):
    """Extrude folded sheet-metal ribs and close each eave with fascia."""
    def point(u, v, z):
        return (u, v, z) if along_y else (v, u, z)

    def height(u):
        return ridge - pitch * ((center - u) if mono else abs(u - center))

    low = center - half_width
    high = center if mono else center + half_width
    for a, b in ((low, high),) if mono else ((low, center), (center, high)):
        prism([point(a, start, height(a) - .10), point(b, start, height(b) - .10),
               point(b, start, height(b)), point(a, start, height(a))],
              point(0., end - start, 0.), ROOF)
    ribs = math.ceil((end - start) / .16)
    for i in range(ribs):
        v = start + .045 + i * (end - start - .09) / ribs
        for a, b in ((low, high),) if mono else ((low, center), (center, high)):
            prism([point(a, v, height(a)), point(b, v, height(b)),
                   point(b, v + .016, height(b) + .027),
                   point(a, v + .016, height(a) + .027)],
                  point(0., .018, 0.), ROOF)
    for v in (start - .03, end - .035):
        for a, b in ((low, high),) if mono else ((low, center), (center, high)):
            prism([point(a, v, height(a) - .16), point(b, v, height(b) - .16),
                   point(b, v, height(b) + .025), point(a, v, height(a) + .025)],
                  point(0., .065, 0.), WOOD)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Shallow stone landing below the open platform-side canopy.
    box(LEFT - .17, RIGHT + .17, -4.96, REAR + .14, 0., DECK, GRANITE)
    box(BAY_LEFT - .11, BAY_RIGHT + .11, -5.23, -4.96, 0., DECK, GRANITE)
    box(LEFT - .14, BAY_LEFT, -5.08, -4.96, 0., .10, GRANITE)

    def main_wall(start, end, openings=()):
        d = math.dist(start, end)

        def top(u):
            t = u / d
            x, y = (a + (b - a) * t for a, b in zip(start, end))
            return roof_height(x, y) - .086

        wall(start, end, top, openings)

    def bay_wall(start, end, openings=()):
        d = math.dist(start, end)

        def top(u):
            x = start[0] + (end[0] - start[0]) * u / d
            return 3.82 - .46 * abs(x - 2.1) - .075

        wall(start, end, top, openings)

    main_wall((LEFT, FRONT), (BAY_LEFT, FRONT), (
        (1.13, 2.90, DECK, 2.21, "door"), (3.58, 4.49, DECK, 2.18, "door")))
    bay_wall((BAY_LEFT, FRONT), (BAY_LEFT, BAY_FRONT))
    bay_wall((BAY_LEFT, BAY_FRONT), (BAY_RIGHT, BAY_FRONT),
             ((.65, 2.76, 1.12, 2.92, "window"),))
    bay_wall((BAY_RIGHT, BAY_FRONT), (BAY_RIGHT, FRONT))
    main_wall((BAY_RIGHT, FRONT), (RIGHT, FRONT), ((.25, .87, DECK, 2.15, "door"),))
    main_wall((RIGHT, FRONT), (RIGHT, REAR), ((1.22, 2.25, 1.10, 2.44, "window"),))
    main_wall((RIGHT, REAR), (LEFT, REAR), (
        (1.31, 2.47, 1.10, 2.45, "window"), (4.37, 5.71, 1.1, 2.45, "window")))
    main_wall((LEFT, REAR), (LEFT, FRONT), (
        (.89, 1.55, 1.05, 2.51, "window"), (2.35, 4.42, DECK, 2.32, "door"),
        (5.27, 5.89, 1.05, 2.51, "window")))

    # The main ridge and the office ridge run toward the platform.
    roof(-3.62, 3.64, ENTRY_CENTER, 2.27, 5.22, .91)
    roof(-1.73, 5.13, 0., 3.72, 3.95, .33, along_y=False)
    roof(-5.25, -1.82, 2.10, 1.79, 3.82, .46)
    roof(-5.13, .45, FRONT, 1.40, 2.89, .25, along_y=False, mono=True)
    roof(-1.22, 1.32, LEFT, .85, 2.76, .28, mono=True)
    box(-.84, -.42, .68, 1.18, 3.4, 5.03, WOOD)
    box(-.88, -.38, .64, 1.22, 4.99, 5.09, ROOF)

    for x in (-4.55, -1.42):
        box(x - .15, x + .15, -4.87, -4.56, DECK, .31, FRAME)
        box(x - .063, x + .063, -4.79, -4.65, .31, 2.53, WOOD)
        prism([(x, -4.79, 2.10), (x + .44, -4.79, 2.46),
               (x + .44, -4.79, 2.56), (x, -4.79, 2.23)], (0., .11, 0.), WOOD)
    box(-5.04, .40, -4.81, -4.64, 2.40, 2.59, WOOD)

    mesh = bpy.data.meshes.new("Station exterior")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for index in cobble_faces:
        mesh.polygons[index].use_smooth = True
    obj = bpy.data.objects.new("Old Buljeong Station", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    attr = mesh.color_attributes.new(name="Surface color", type="BYTE_COLOR", domain="POINT")
    for sample, rgb in zip(attr.data, colors):
        sample.color = (*rgb, 1.)
    material = bpy.data.materials.new("Stone and painted sheet metal")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = attr.name
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .86
    material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    obj, = [item for item in scene.objects if item.type == "MESH"]
    assert abs(min((obj.matrix_world @ Vector(p)).z for p in obj.bound_box)) < 1e-5

    def ray(x, y, z, direction):
        hit, location, *_ = scene.ray_cast(graph, (x, y - BASE_CENTER, z), direction)
        assert hit, (x, y, z)
        return location

    for y in (-3., 0., 3.):
        assert abs(ray(ENTRY_CENTER, y, 8, (0, 0, -1)).z - 5.22) < .04
    for y in (-2., 0., 2.):
        assert abs(ray(-4.9, y, 8, (0, 0, -1)).z - (5.22 - .91 * 2.05)) < .04
    assert abs(ray(2.10, -4.85, 8, (0, 0, -1)).z - 3.82) < .04
    assert abs(ray(4.5, 0., 8, (0, 0, -1)).z - 3.95) < .04
    for x in (-4.55, -1.42):
        post = ray(x, -6., 1.35, (0, 1, 0))
        assert abs(post.y + BASE_CENTER + 4.79) < .005
    assert ray(-3.05, -6., 1.35, (0, 1, 0)).y + BASE_CENTER > -3.55
    assert abs(ray(2.10, -6., .60, (0, 1, 0)).y + BASE_CENTER + 5.137) < .008
    cobble_hits = [ray(x / 100., -6., 3.15, (0, 1, 0)).y + BASE_CENTER
                   for x in range(75, 350, 3)]
    assert min(cobble_hits) < -5.129 and max(cobble_hits) > -5.11
    print("PASS: grounded base, three roof spans, open two-post canopy, projected granite base and cobble relief")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.55, .63, .73, 1)
    background.inputs[1].default_value = .5
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.data.energy = 2.0
    bpy.context.object.rotation_euler = Vector((4., 6., -6.)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 740
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, scale in (
        ("platform", (-9., -20., 8.), (0., -.10, 2.38), 13.9),
        ("masonry", (6.7, -17., 5.1), (1.45, -3.2, 2.21), 8.1),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

"""Build Banhakheon in meters, with the courtyard front at Blender -Y."""

from math import ceil
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, bracket, mesh, parts, post, roof_face, tube,
)

ASSET = "ulsan-dongheon-banhakheon"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
POSTS = (-7.8, -6.05, -3.12, 0, 3.12, 6.05, 7.8)
FRONT, BACK = -2.55, 2.55
DECK = 1.49


def block(color, center, size, variation=0):
    box(ASSET, color, center, size, variation)


def platform():
    width, depth = 20.40, 7.10
    block("mortar", (0, 0, .63), (width - .035, depth - .035, 1.26))
    for course in range(4):
        z = .16 + course * .316
        for axis, span, cross in ((0, width, depth), (1, depth, width)):
            count = round(span / .91)
            edges = [-span / 2] + [
                -span / 2 + (i - .42 * (course % 2)) * span / count
                for i in range(1, count)
            ] + [span / 2]
            for side in (-1, 1):
                for left, right in zip(edges, edges[1:]):
                    center = [(left + right) / 2, side * (cross / 2 - .071)]
                    size = [right - left - .012, .144]
                    if axis == 1:
                        center.reverse()
                        size.reverse()
                    block("ashlar", (*center, z), (*size, .308), .11)
    # The approach stair crosses the plinth at the central post line.
    for i in range(8):
        height = DECK * (i + 1) / 8
        block("ashlar", (-.06, -6.03 + .35 * (i + .5), height / 2),
              (2.22, .36, height), .08)
    block("deck", (0, 0, DECK - .065), (16.30, 5.55, .13))


def lattice(x, y, span):
    for leaf in (-1, 1):
        center = x + leaf * span / 4
        width = span / 2 - .035
        block("lattice-shadow", (center, y, 2.50), (width, .063, 1.77))
        for z in (1.65, 2.16, 2.86, 3.35):
            block("wood", (center, y - .054, z), (width, .08, .073))
        for i in range(10):
            offset = width * (i / 9 - .5)
            size = .07 if i in (0, 9) else .022
            block("wood", (center + offset, y - .064, 2.50), (size, .095, 1.75))


def baluster(x, y):
    post(ASSET, "wood", x, y, ((1.58, .043, .043), (1.75, .070, .070),
                              (1.89, .036, .036), (2.12, .053, .053)), 6)


def hall():
    for x in POSTS:
        for y in (FRONT, BACK):
            post(ASSET, "ashlar", x, y, ((1.27, .29, .28), (1.50, .24, .23)), 10, .11)
            post(ASSET, "wood", x, y,
                 ((1.46, .181, .181), (2.58, .195, .195), (4.19, .166, .166)), 12)
            bracket(ASSET, x, y, 4.13, -1 if y == FRONT else 1, 1, 2)
    for x in (POSTS[0], POSTS[-1]):
        post(ASSET, "wood", x, 0, ((1.35, .17, .17), (4.20, .16, .16)), 10)
        bracket(ASSET, x, 0, 4.14, -1 if x < 0 else 1, 0, 2)
        block("wood", (x, 0, 4.42), (.29, 5.54, .22))
    for y in (FRONT, BACK):
        block("wood", (0, y, 4.41), (16.20, .32, .25))
        block("ochre", (0, y, 4.60), (16.49, .22, .08))

    for side in (-1, 1):
        # Solid rooms bracket the open two-bay porch. Lattice leaves sit
        # behind the front posts, with plaster in the narrower end bays.
        block("plaster", (side * 6.94, -1.39, 2.78), (1.61, .18, 2.39))
        block("wood", (side * 6.94, -1.50, 2.50), (1.66, .11, .11))
        block("plaster", (side * 4.58, -1.39, 3.73), (2.91, .18, .70))
        lattice(side * 4.58, -1.51, 2.76)
        for x in (3.12, 6.05, 7.80):
            block("wood", (side * x, -1.40, 2.72), (.14, .18, 2.46))
        for x in (3.12, 7.80):
            block("plaster", (side * x, .49, 2.70), (.15, 3.73, 2.60))
        x = side * 7.89
        for z in (1.60, 2.55, 3.19, 4.06):
            block("wood", (x, .49, z), (.10, 3.73, .105))
        for y in (-1.37, 0, 2.35):
            block("wood", (x, y, 2.82), (.16, .14, 2.56))
        block("lattice-shadow", (side * 7.96, .91, 2.88), (.068, 1.10, .48))
        for i in range(9):
            block("wood", (side * 8.01, .43 + .12 * i, 2.88), (.025, .028, .48))
    for left, right in zip(POSTS, POSTS[1:]):
        width = right - left
        x = (left + right) / 2
        block("plaster", (x, 2.36, 2.89), (width - .11, .18, 2.77))
        block("wood", (x, 2.24, 2.58), (width, .12, .12))
        if abs(x) < 3.12:
            block("lattice-shadow", (x, 2.23, 2.02), (1.68, .055, 1.13))

    rail_start, rail_end, y = 3.12, 8.05, -2.77
    for z, thickness in ((1.62, .065), (1.77, .044), (2.12, .084)):
        block("wood", ((rail_start + rail_end) / 2, y, z),
              (rail_end - rail_start, .085, thickness))
        block("wood", (rail_end, (y - 1.36) / 2, z), (.085, -1.36 - y, thickness))
    for i in range(12):
        x = rail_start + (rail_end - rail_start) * i / 11
        baluster(x, y)
    for y in (-2.33, -1.88, -1.40):
        baluster(rail_end, y)
    block("plaque", (-1.02, -2.77, 4.16), (1.34, .097, .38))


def tile_ends(surface, width):
    count = ceil(width / .36)
    for i in range(count):
        u = -1 + (2 * i + 1) / count
        outer = Vector(surface(u, 0))
        inner = Vector(surface(u, .025))
        direction = (outer - inner).normalized()
        center = outer - Vector((0, 0, .045))
        tube(ASSET, "tile-end", [center - .022 * direction, center + .035 * direction],
             .071, 6, .13)


def roof():
    # The lower hips terminate against the gable end walls. Both long
    # pitches share a ridge, with slightly higher ends and lifted corners.
    half_x, half_y = 10.35, 4.30
    gable_x, gable_y = 6.38, 1.90

    def hip_profile(t):
        return (half_x + (gable_x - half_x) * t,
                half_y + (gable_y - half_y) * t,
                4.87 + .84 * t**1.55)

    def pitch(u, t, side):
        if t <= .5:
            x, y, z = hip_profile(2 * t)
            return (u * x, side * y, z + u**8 * (.62 - .46 * t))
        rise = 2 * t - 1
        return (u * gable_x, side * gable_y * (1 - rise),
                5.71 + 1.73 * (.28 * rise + .72 * rise**1.65)
                + .39 * u**8 * (1 - rise) + .31 * u**2 * rise)

    def end_hip(u, t, side):
        x, y, z = hip_profile(t)
        return (side * x, u * y, z + u**8 * (.62 - .23 * t))

    for side in (-1, 1):
        roof_face(ASSET, lambda u, t: pitch(u, t, side), 2 * half_x)
        roof_face(ASSET, lambda u, t: end_hip(u, t, side), 2 * half_y)
        tile_ends(lambda u, t: pitch(u, t, side), 2 * half_x)
        tile_ends(lambda u, t: end_hip(u, t, side), 2 * half_y)
        rim = [pitch(side, i / 12, -1) for i in range(6, 13)]
        rim += [pitch(side, i / 12, 1) for i in range(11, 5, -1)]
        gable = [(x, y, z - .095) for x, y, z in rim]
        gable += [end_hip(i / 8, 1, side) for i in range(7, -8, -1)]
        mesh(ASSET, "plaster", gable, [tuple(range(len(gable)))])
        tube(ASSET, "ridge", rim, .10, 8)
        for face in (-1, 1):
            tube(ASSET, "ridge", [pitch(side, i / 16, face) for i in range(9)], .082)
    ridge = [pitch(i / 12, 1, 1) for i in range(-12, 13)]
    tube(ASSET, "ridge", [(x, y, z + .065) for x, y, z in ridge], .132, 8)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(ashlar=(.57, .47, .34), mortar=(.31, .26, .19),
                   plaster=(.66, .61, .49), wood=(.275, .115, .066),
                   jade=(.14, .091, .051), ochre=(.31, .164, .087),
                   tile=(.087, .102, .115), ridge=(.147, .151, .151))
    PALETTE["tile-end"] = (.35, .32, .264)
    PALETTE["lattice-shadow"] = (.105, .095, .075)
    platform()
    hall()
    roof()

    vertices, faces, colors, shading = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    material = bpy.data.materials.new("Stone, wood, plaster and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Color"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .88
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color, smooth in zip(data.polygons, colors, shading):
        polygon.use_smooth = smooth
        for index in polygon.loop_indices:
            layer.data[index].color = color
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                             export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = scene.objects
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    assert abs(bounds[2][0]) < .001 and 7.85 < bounds[2][1] < 8.00, bounds
    assert abs(sum(bounds[0])) < .001 and 20.70 < bounds[0][1] - bounds[0][0] < 21, bounds
    for x in (-9, 9):
        for y in (-3, 3):
            hit, point, *_ = scene.ray_cast(bpy.context.evaluated_depsgraph_get(),
                                           (x, y, -1), (0, 0, 1))
            assert hit and abs(point.z) < .001
    graph = bpy.context.evaluated_depsgraph_get()

    def front(x, z, distance):
        hit, point, *_ = scene.ray_cast(graph, (x, -3.2, z), (0, 1, 0), distance=distance)
        return point.y if hit else None

    # Seven posts, six openings, two deep central bays and two shuttered rooms.
    for x in POSTS:
        assert abs(front(x, 2.55, 3) - (FRONT - .195)) < .015
    for left, right in zip(POSTS, POSTS[1:]):
        x = (left + right) / 2
        assert front(x, 2.55, 1.3) is None
        if abs(x) < 3.12:
            assert front(x, 2.55, 3) is None
        else:
            assert -1.66 < front(x, 2.55, 3) < -1.40
    assert front(-4.7, 2.12, 1) is None
    assert abs(front(4.7, 2.12, 1) + 2.8125) < .002
    for x, y, low, high in ((0, 0, 7.50, 7.65), (6.2, 0, 7.81, 7.94),
                            (0, -4.1, 4.86, 5.04), (9.96, 0, 4.86, 5.04)):
        hit, point, *_ = scene.ray_cast(graph, (x, y, 9), (0, 0, -1))
        assert hit and low < point.z < high, (x, y, point.z)
    print("GLB reimport passed: bounds, six bays, open porch, one-sided rail and roof profile", bounds)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1040, 560
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Courtyard sky")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (.52, .62, .75, 1)
    bg.inputs["Strength"].default_value = .55
    sun = bpy.data.lights.new("Broad sun", "SUN")
    sun.energy, sun.angle = 2.1, .25
    light = bpy.data.objects.new("Broad sun", sun)
    scene.collection.objects.link(light)
    light.rotation_euler = (.61, -.38, -.24)

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, position, target, lens in (
        ("courtyard", (1.4, -28, 2.15), (0, 0, 3.7), 36),
        ("right-porch", (12.8, -16, 2.10), (4.3, -1.45, 3.28), 52),
    ):
        camera.data.lens = lens
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

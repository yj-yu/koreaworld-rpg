"""Generate the relocated Dongnae Dongheon outer gate, front at Blender -Y."""

from math import ceil, cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, bracket, mesh, parts, post, roof_face, tube,
)

ASSET = "busan-dongnae-dongheon-outer-gate"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
POSTS = (-3.65, -1.38, 1.38, 3.65)
POST_DEPTH = 1.24
TOP = .67


def block(color, point, size, variation=0):
    box(ASSET, color, point, size, variation)


def roof(center, half_width, eave, ridge, half_depth):
    def point(u, t, side):
        # The verge ends lift while the tiled pitch steepens toward the ridge.
        return (center + u * (half_width - .065 * t),
                side * (half_depth - .17 * abs(u)**4) * (1 - t),
                eave + (ridge - eave) * (.48 * t + .52 * t**2)
                + (.16 + .07 * t) * abs(u)**4)

    for side in (-1, 1):
        def surface(u, t):
            return point(u, t, side)

        roof_face(ASSET, surface, half_width * 2)
        courses = ceil(half_width * 2 / .36)
        for course in range(courses):
            u = -1 + (2 * course + 1) / courses
            x, y, z = surface(u, 0)
            tube(ASSET, "tile", [(x, y - side * .075, z - .026),
                                  (x, y + side * .062, z - .05)], .105, 10, .14)
            tube(ASSET, "ridge", [(x, y + side * .061, z - .05),
                                   (x, y + side * .071, z - .05)], .061, 8)
        for u in (-1, 1):
            path = [surface(u, k / 8) for k in range(9)]
            # Pale mortar body with a narrow dark tile cap.
            tube(ASSET, "lime", [(x, y, z + .055) for x, y, z in path], .095, 6)
            tube(ASSET, "ridge", [(x, y, z + .146) for x, y, z in path], .037, 6)

    path = [point(k / 8, 1, 1) for k in range(-8, 9)]
    tube(ASSET, "lime", [(x, y, z + .086) for x, y, z in path], .124, 8)
    tube(ASSET, "ridge", [(x, y, z + .206) for x, y, z in path], .046, 8)

    for u in (-1, 1):
        # Close the verge with gable boards beneath the tiled rake.
        ribs = [point(u, i / 8, side) for side, steps in
                ((-1, range(9)), (1, range(7, -1, -1))) for i in steps]
        upper = [(x - u * .03, y, z - .13) for x, y, z in ribs]
        lower = [(x - u * .03, y, eave - .12) for x, y, _ in ribs]
        count = len(upper)
        mesh(ASSET, "jade", upper + lower,
             [(i, i + 1, count + i + 1, count + i) for i in range(count - 1)])


def gate():
    for course in range(4):
        z = (course + 1) * TOP / 4
        edge = -2.49 + .33 * course
        back = -1.17
        block("granite", (0, (edge + back) / 2, z / 2),
              (3.2, back - edge, z), .05)
    block("granite", (0, .04, TOP / 2), (8.42, 3.04, TOP))
    for side in (-1, 1):
        block("granite", (side * 2.906, -1.82, TOP / 2), (2.608, .69, TOP))
        for course in range(2):
            for i in range(3):
                block("stone", (side * (2.04 + .86 * i), -2.174,
                                .1675 + .335 * course), (.848, .036, .319), .1)
    for x in POSTS:
        middle = abs(x) < 2
        cap = 3.57 if middle else 3.38
        for y in (-POST_DEPTH, POST_DEPTH):
            post(ASSET, "stone", x, y, ((TOP, .31, .29), (.83, .26, .24)), 12, .08)
            post(ASSET, "red", x, y, ((.81, .185, .185), (2.07, .18, .18),
                                     (cap, .153, .153)), 14)
            if middle:
                bracket(ASSET, x, y, 3.61, -1 if y < 0 else 1, 1, 1)
            else:
                block("jade", (x, y, 3.40), (.39, .38, .24))
    for side in (-1, 1):
        block("jade", (0, side * POST_DEPTH, 3.91), (2.94, .26, .27))
        for x in (-2.515, 2.515):
            block("jade", (x, side * POST_DEPTH, 3.53), (2.43, .28, .25))
            block("ochre", (x, side * POST_DEPTH, 3.46), (2.36, .29, .048))
    for x in POSTS:
        block("wood", (x, 0, 3.49), (.23, 2.87, .22))

    # The public district photograph records the paired leaves shut.
    for left, right in zip(POSTS, POSTS[1:]):
        span = right - left - .29
        center = (left + right) / 2
        for side in (-1, 1):
            x = center + side * span / 4
            block("red", (x, -.91, 2.07), (span / 2 - .025, .13, 2.50), .06)
            for rail_z in (.89, 1.85, 3.26):
                block("wood", (x, -.82, rail_z), (span / 2 - .042, .09, .09))
            if center == 0:
                pull_x = center + side * .17
                points = [(pull_x + .062 * cos(i * pi / 6), -1.008,
                           1.96 + .062 * sin(i * pi / 6)) for i in range(13)]
                tube(ASSET, "plaque", points, .014, 6)
            else:
                for z in (1.41, 2.58):
                    block("infill", (x, -.981, z), (span / 2 - .13, .023, .92), .07)

    # Red bars within the upper central bay leave open gaps beneath the eaves.
    block("wood", (0, .88, 3.30), (2.45, .115, .13))
    for i in range(-7, 8):
        x = .154 * i
        post(ASSET, "red", x, .88,
             ((3.28, .032, .033), (3.81, .032, .033), (3.87, .008, .010)), 6)

    block("plaque", (0, -1.79, 3.76), (2.44, .105, .43))
    for x in (-1.38, 1.38):
        block("plaque", (x, -1.437, 2.45), (.19, .05, 1.45))
    for x in (-2.515, 2.515):
        roof(x, 1.66, 3.99, 4.99, 2.05)
    roof(0, 1.96, 4.64, 5.71, 2.25)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update({
        "red": (.31, .047, .032),
        "granite": (.42, .408, .38),
        "lime": (.59, .567, .51),
        "infill": (.39, .198, .055),
    })
    gate()
    vertices, faces, colors, shading = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    material = bpy.data.materials.new("Painted timber, stone and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .86
    node = nodes.new("ShaderNodeVertexColor")
    node.layer_name = "Color"
    material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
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
    graph = bpy.context.evaluated_depsgraph_get()

    def cast(origin, direction, distance=10):
        hit, point, *_ = scene.ray_cast(graph, origin, direction, distance=distance)
        return point if hit else None

    # Three ridges, with higher middle and lifted tips on the single eaves.
    for x, low, high in ((0, 5.87, 6.02), (-2.515, 5.15, 5.29), (2.515, 5.15, 5.29)):
        assert low < cast((x, 0, 8), (0, 0, -1)).z < high
    assert cast((0, -2, 8), (0, 0, -1)).z > cast((2.515, -1.9, 8), (0, 0, -1)).z + .5
    assert abs(cast((0, 0, -1), (0, 0, 1)).z) < .001

    # Center posts project via ikgong arms while outer posts have shorter blocks.
    assert cast((1.38, -1.61, 4.03), (0, 0, -1), .36) is not None
    assert cast((3.65, -1.61, 3.60), (0, 0, -1), .34) is None
    # Probe the rear upper bay at the bar and halfway across the adjacent gap.
    assert cast((0, .55, 3.65), (0, 1, 0), .48) is not None
    assert cast((.077, .55, 3.65), (0, 1, 0), .48) is None
    print("GLB geometry verified: raised center ridge and eaves, ground, central brackets and open bar spacing")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1040, 700
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.55, .65, .78, 1)
    background.inputs["Strength"].default_value = .60
    sun = bpy.data.lights.new("Sun", "SUN")
    sun.energy, sun.angle = 2.3, .28
    light = bpy.data.objects.new("Sun", sun)
    scene.collection.objects.link(light)
    light.rotation_euler = (.71, -.42, -.26)

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, position, target, lens in (
        ("front", (0, -15.5, 1.67), (0, 0, 2.92), 51),
        ("oblique", (-9.2, -12.6, 1.72), (0, 0, 2.92), 50),
    ):
        camera.location = position
        camera.data.lens = lens
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

"""Build the former Paldang station exterior in meters. Pass -- --review for QA."""

from math import ceil
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, mesh, parts, tube

ASSET = "namyangju-old-paldang-station"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALF_LENGTH, HALF_WIDTH = 9.60, 1.485
ROOF_END, EAVE = 9.94, 2.18
EAVE_HEIGHT, RIDGE = 2.72, 3.89
PLINTH, WALL_TOP = .15, 3.08

PALETTE.update({
    "plaster": (.60, .50, .35),
    "blue": (.24, .42, .51),
    "footing": (.30, .28, .23),
    "sash": (.49, .51, .44),
    "glass": (.25, .30, .26),
    "door": (.19, .15, .11),
    "rafters": (.135, .102, .071),
    "tiles": (.19, .22, .218),
    "flashing": (.31, .34, .32),
    "sign": (.69, .66, .55),
})


def block(color, center, size, variation=0):
    box(ASSET, color, center, size, variation)


def beam(color, start, end, width, depth=None):
    a, b = Vector(start), Vector(end)
    along = (b - a).normalized()
    across = along.cross(Vector((1, 0, 0)) if abs(along.x) < .9 else Vector((0, 1, 0))).normalized()
    up = along.cross(across)
    vertices = [p + s * width / 2 * across + t * (depth or width) / 2 * up
                for p in (a, b) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    mesh(ASSET, color, vertices, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                                  (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


def facade(half, fixed, thickness, end_wall, openings, top=WALL_TOP):
    """Build plaster around each opening, with infill behind projecting sash."""
    def panel(color, left, right, bottom, upper, offset=0, depth=thickness):
        if right - left < .001 or upper - bottom < .001:
            return
        along, z = (left + right) / 2, (bottom + upper) / 2
        center = (fixed + offset, along, z) if end_wall else (along, fixed + offset, z)
        span = right - left
        block(color, center, (depth, span, upper-bottom) if end_wall else
              (span, depth, upper-bottom), .025 if color == "plaster" else 0)

    def plaster(left, right, bottom, upper):
        panel("blue", left, right, bottom, min(upper, .74))
        panel("plaster", left, right, max(bottom, .74), upper)

    side = 1 if fixed > 0 else -1
    outer = side * (thickness / 2 + .012)
    edge = -half
    for center, width, bottom, upper, style in openings:
        left, right = center - width / 2, center + width / 2
        plaster(edge, left, PLINTH, top)
        plaster(left, right, PLINTH, bottom)
        plaster(left, right, upper, top)
        is_door = style != "window"
        color = "door" if is_door else "sash"
        infill = side * (thickness / 2 - .065)
        split = 1.12 if is_door else (bottom + upper) / 2
        panel(color if is_door else "glass", left, right, bottom, split, infill, .035)
        panel("glass", left, right, split, upper, infill, .035)
        for x in (left + .029, center, right - .029) if style != "end-door" else (left+.029, right-.029):
            panel(color, x-.029, x+.029, bottom, upper, outer, .056)
        rails = [bottom+.03, split, upper-.03]
        if style == "office":
            rails.append(upper-.39)
        for z in rails:
            panel(color, left, right, z-.025, z+.025, outer + side*.004, .056)
        edge = right
    plaster(edge, half, PLINTH, top)


def walls():
    block("footing", (0, 0, PLINTH/2), (2*HALF_LENGTH, 2*HALF_WIDTH, PLINTH))
    for side, windows, door_x in (
        (-1, [(-7.58, 1.74), (-5.68, 1.72), (-2.91, 1.80), (2.92, 1.82), (7.86, 1.52)], -.02),
        (1, [(-7.72, 1.36), (-2.95, 1.78), (2.66, 1.84), (7.96, 1.55)], .21),
    ):
        openings = [(x, width, .91, 2.16, "window") for x, width in windows]
        openings.append((door_x, 1.82, PLINTH, 2.43, "office"))
        facade(HALF_LENGTH-.15, side*(HALF_WIDTH-.075), .15, False, sorted(openings))
        block("footing", (door_x, side*(HALF_WIDTH+.13), .066), (1.96, .26, .132))
    for side in (-1, 1):
        x = side * (HALF_LENGTH-.075)
        openings = [(0, 1.05, PLINTH, 2.19, "end-door")] if side == -1 else []
        facade(HALF_WIDTH, x, .15, True, openings)
        gable = [(x+dx, y, z) for dx in (-.075, .075)
                 for y, z in ((-HALF_WIDTH, WALL_TOP), (HALF_WIDTH, WALL_TOP), (0, RIDGE-.12))]
        mesh(ASSET, "plaster", gable, [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3),
                                      (1, 2, 5, 4), (2, 0, 3, 5)])
        block("sign", (side*(HALF_LENGTH+.043), 0, 2.93), (.086, 2.15, .55))
    # Corrugated lean-to hood over the narrow waiting-room entrance.
    for i in range(20):
        y = (i-9.5)*.112
        beam("tiles", (-HALF_LENGTH, y, 2.665), (-HALF_LENGTH-.34, y, 2.55), .032, .112)
    for y in (-.86, .86):
        beam("flashing", (-HALF_LENGTH-.01, y, 2.30), (-HALF_LENGTH-.29, y, 2.55), .043)


def roof():
    def height(y):
        return RIDGE - (RIDGE-EAVE_HEIGHT)*abs(y)/EAVE

    for side in (-1, 1):
        edge = side*EAVE
        corners = [(-ROOF_END, 0, RIDGE), (ROOF_END, 0, RIDGE),
                   (ROOF_END, edge, EAVE_HEIGHT), (-ROOF_END, edge, EAVE_HEIGHT)]
        mesh(ASSET, "tiles", corners + [(x, y, z-.085) for x, y, z in corners],
             [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2),
              (2, 6, 7, 3), (3, 7, 4, 0)])
        # Slightly lapped courses with rounded seams parallel to the slope.
        count = ceil(2*ROOF_END/.29)
        for i in range(count):
            x = ROOF_END * (2*(i+.5)/count - 1)
            for course in range(7):
                a = side*EAVE*course/7
                b = side*EAVE*(course+1)/7
                tube(ASSET, "tiles", [(x, a, height(a)+.026), (x, b, height(b)+.014)],
                     .034, 5, .065)
        beam("rafters", (-ROOF_END, edge, EAVE_HEIGHT-.112),
             (ROOF_END, edge, EAVE_HEIGHT-.112), .14)
        tube(ASSET, "flashing", [(-ROOF_END, edge, EAVE_HEIGHT-.058),
                                 (ROOF_END, edge, EAVE_HEIGHT-.058)], .049, 8)
        for x in (-9.44, -7.1, -4.9, -2.7, -.85, .93, 3.12, 5.31, 7.55, 9.44):
            beam("rafters", (x, side*(HALF_WIDTH-.01), 2.49),
                 (x, side*(EAVE-.10), 2.66), .092)
        for x in (-ROOF_END+.035, ROOF_END-.035):
            beam("rafters", (x, 0, RIDGE-.11), (x, edge, EAVE_HEIGHT-.10), .15)
        for x in (-9.57, 9.57):
            tube(ASSET, "flashing", [(x, edge, EAVE_HEIGHT-.058), (x, side*1.54, 2.54),
                                     (x, side*1.54, .27), (x, side*1.65, .19)], .037, 7)
    tube(ASSET, "tiles", [(-ROOF_END, 0, RIDGE), (ROOF_END, 0, RIDGE)], .078, 10)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    walls()
    roof()
    vertices, faces, colors, _ = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    material = bpy.data.materials.new("Painted plaster, timber and tile")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .84
    node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = "Color"
    material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(data.polygons, colors):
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
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.x for p in points) + min(p.x for p in points)) < .001
    assert abs(max(p.y for p in points) + min(p.y for p in points)) < .001
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        result = scene.ray_cast(graph, origin, direction)
        assert result[0], (origin, direction)
        return result[1]

    for x in (-9.3, 0, 9.3):
        assert hit((x, 0, 5), (0, 0, -1)).z > 3.90
        for y in (-2.05, 2.05):
            assert 2.72 < hit((x, y, 5), (0, 0, -1)).z < 2.87
    # The end-door infill sits behind its plaster face, with no door in the opposite end.
    door = hit((-11, .22, 1.80), (1, 0, 0))
    jamb = hit((-11, .75, 1.80), (1, 0, 0))
    blank = hit((11, .22, 1.80), (-1, 0, 0))
    assert .035 < door.x - jamb.x < .09 and abs(blank.x - HALF_LENGTH) < .002
    assert 2.55 < hit((-9.87, .168, 2.8), (0, 0, -1)).z < 2.61
    for side in (-1, 1):
        assert abs(hit((.49, side*3, 1.75), (0, -side, 0)).y) < HALF_WIDTH-.03
    print("Reimport verified the grounded centered base, full-length gable, recessed end door and hood, and opposite office doors.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.48, .56, .64, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .65
    bpy.ops.object.light_add(type="SUN", location=(-8, -11, 15))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.1
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    for label, position, target, scale, resolution in (
        ("platform-oblique", (-15, -24, 9.5), (0, 0, 1.8), 21.5, (1080, 590)),
        ("waiting-room-gable", (-16, -3.3, 3.05), (-9.46, 0, 1.93), 5.9, (850, 710)),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

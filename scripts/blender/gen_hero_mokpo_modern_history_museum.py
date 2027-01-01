"""Build the exterior of Mokpo Modern History Museum Hall 1."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_palmido_old_lighthouse import AUDIT, ROOT, block, mesh_part

ID = "mokpo-modern-history-museum"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"

BRICK = (.38, .115, .062)
RED = (.29, .078, .041)
STONE = (.38, .36, .31)
CREAM = (.68, .57, .42)
WOOD = (.21, .27, .31)
ROOF = (.09, .102, .113)
GLASS = (.032, .051, .061)


def hip(name, x, y, width, depth, eaves, peak, ridge, color=ROOF, ridge_along_y=False):
    points = [(x + dx * width / 2, y + dy * depth / 2, eaves)
              for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    if ridge_along_y:
        points = points[1:] + points[:1]
        points += [(x, y - ridge / 2, peak), (x, y + ridge / 2, peak)]
    else:
        points += [(x - ridge / 2, y, peak), (x + ridge / 2, y, peak)]
    mesh_part(name, points, [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 5),
                            (2, 3, 4, 5), (3, 0, 4)], color)


def facade(label, span, point, bays):
    def part(name, vertices, faces, color):
        mesh_part(f"{label} {name}", [point(*vertex) for vertex in vertices], faces, color)

    def course(name, left, right, bottom, top, outer, inner, color):
        points = [(u, d, z) for z in (bottom, top) for u, d in
                  ((left, outer), (right, outer), (right, inner), (left, inner))]
        part(name, points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                            (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], color)

    for bottom, top, relief, color in ((0, .22, .13, STONE), (.22, 1.13, 0, BRICK),
                                       (1.13, 1.29, .07, STONE), (4.87, 5.25, .12, RED),
                                       (8.77, 9.06, .12, RED), (9.06, 9.21, .40, WOOD)):
        course("continuous course", -span / 2, span / 2, bottom, top, -relief, .42, color)

    for row, (bottom, top, sill, spring, rise) in enumerate(
            ((1.29, 4.87, 1.95, 3.67, .26), (5.25, 8.77, 5.92, 7.35, .58))):
        edge = -span / 2
        for center, width, lower_door, paired in bays:
            radius = width / 2
            left, right = center - radius, center + radius
            opening_bottom = bottom if lower_door and not row else sill
            course("brick pier", edge, left, bottom, top, 0, .42, BRICK)
            for stripe in (sill - .13, spring - .07):
                if stripe >= bottom:
                    course("cream brick band", edge, left, stripe, stripe + .065, -.018, 0, CREAM)
            if opening_bottom > bottom:
                course("window apron", left, right, bottom, opening_bottom, 0, .42, BRICK)
                course("stone sill", left - .13, right + .13, sill - .08, sill, -.12, .29, STONE)
            arc = [(center - radius * cos(pi * i / 12), spring + rise * sin(pi * i / 12))
                   for i in range(13)]
            part("recessed glazing", [(left, .29, opening_bottom), (right, .29, opening_bottom)]
                 + [(u, .29, z) for u, z in reversed(arc)], [tuple(range(15))], GLASS)
            for i, ((u0, z0), (u1, z1)) in enumerate(zip(arc, arc[1:])):
                part("brick above arch", [(u0, 0, z0), (u1, 0, z1),
                                          (u1, 0, top), (u0, 0, top)], [(0, 1, 2, 3)], BRICK)
                part("arched reveal", [(u1, 0, z1), (u0, 0, z0),
                                       (u0, .30, z0), (u1, .30, z1)], [(0, 1, 2, 3)], RED)
                outer = [(center - (radius + .23) * cos(pi * j / 12), -.035,
                          spring + (rise + .22) * sin(pi * j / 12)) for j in (i, i + 1)]
                part("arch voussoir", [(u1, -.035, z1), (u0, -.035, z0), *outer],
                     [(0, 1, 2, 3)], CREAM if i % 3 != 0 or paired else STONE)
            for jamb, inner in ((left, left + .002), (right, right - .002)):
                part("vertical reveal", [(jamb, 0, opening_bottom), (jamb, 0, spring),
                                         (inner, .30, spring), (inner, .30, opening_bottom)],
                     [(0, 1, 2, 3) if jamb == left else (3, 2, 1, 0)], RED)
            if lower_door and not row:
                course("painted lower door", left + .05, right - .05, opening_bottom, 2.50,
                       .205, .28, WOOD)
            for u in (left, right):
                course("painted jamb", u - .045, u + .045, opening_bottom, spring, .13, .32, WOOD)
            for fraction in (-.5, 0, .5):
                u = center + fraction * radius
                thickness = .11 if paired and fraction == 0 else .033
                course("mullion", u - thickness, u + thickness, opening_bottom, spring + rise * .8,
                       .19, .30, WOOD)
            for fraction in (.28, .55, .81):
                z = opening_bottom + fraction * (spring - opening_bottom)
                course("sash crosspiece", left, right, z, z + .044, .18, .29, WOOD)
            edge = right
        course("end pier", edge, span / 2, bottom, top, 0, .42, BRICK)
        for stripe in (sill - .13, spring - .07):
            if stripe >= bottom:
                course("end cream band", edge, span / 2, stripe, stripe + .065, -.018, 0, CREAM)


def porch():
    block("Central brick bay left return", -3.38, -3.12, -8.018, -7.20, .1, 9.06, RED)
    block("Central brick bay right return", 3.12, 3.38, -8.018, -7.20, .1, 9.06, RED)
    for sign in (-1, 1):
        x = sign * 2.15
        for y in (-12.03, -8.54):
            block("Porch stone footing", x - .60, x + .60, y - .53, y + .53, 0, .20, STONE)
            block("Brick pedestal", x - .52, x + .52, y - .47, y + .47, .20, .82, BRICK)
            block("Stone pedestal cap", x - .57, x + .57, y - .50, y + .50, .82, .98, STONE)
            for dx in (-.27, .27):
                block("Paired timber post", x + dx - .115, x + dx + .115, y - .116, y + .116,
                      1.02, 3.68, WOOD)
                block("Post capital", x + dx - .17, x + dx + .17, y - .16, y + .16, 3.57, 3.78, WOOD)
            block("Timber pedestal sill", x - .53, x + .53, y - .46, y + .46, .98, 1.14, WOOD)
        block("Lateral porch frieze", x - .13, x + .13, -12.36, -8.03, 3.74, 4.58, WOOD)
        for i in range(20):
            y = -12.28 + i * .21
            block("Frieze batten", x - .15, x + .15, y, y + .035, 3.83, 4.43, WOOD)
    block("Front porch frieze", -2.62, 2.62, -12.35, -12.14, 3.74, 4.58, WOOD)
    for i in range(31):
        x = -2.54 + i * .166
        block("Front frieze batten", x, x + .037, -12.39, -12.34, 3.82, 4.48, WOOD)
    hip("Porch sheet-metal hip", 0, -10.18, 5.76, 5.18, 4.61, 5.24, 1.28)
    for i in range(4):
        y = -10.10 + i * .34
        back = -7.74 if i == 3 else y + .34
        block("Entry tread", -1.49, 1.49, y, back, 0, .18 * (i + 1), STONE)


def build():
    front = [(-10.05, 1.25, False, False), (-5.65, 1.25, False, False)]
    facade("South west", 10.04, lambda u, d, z: (u - 8.38, -7.25 + d, z),
           [(u + 8.38, w, door, pair) for u, w, door, pair in front])
    facade("South east", 10.04, lambda u, d, z: (u + 8.38, -7.25 + d, z),
           [(-u - 8.38, w, door, pair) for u, w, door, pair in reversed(front)])
    facade("South center", 6.72, lambda u, d, z: (u, -8.03 + d, z), [(0, 2.17, True, True)])
    bays = [(x, 1.32, False, False) for x in (-10.2, -5.1, 0, 5.1, 10.2)]
    facade("North", 26.8, lambda u, d, z: (-u, 7.25 - d, z), bays)
    facade("East", 14.44, lambda u, d, z: (13.4 - d, u, z),
           [(x, 1.28, False, False) for x in (-4.3, 0, 4.3)])
    facade("West", 14.44, lambda u, d, z: (-13.4 + d, -u, z),
           [(x, 1.25, abs(x) > 5, False) for x in (-5.45, -1.82, 1.82, 5.45)])
    block("Eave fascia", -14.02, 14.02, -7.88, 7.88, 9.08, 9.30, WOOD)
    hip("Main hipped roof", 0, 0, 28.08, 15.83, 9.30, 12.61, 13.4)
    for x, y in ((-6.3, 2.23), (5.76, 2.86), (-3.15, -2.88), (7.75, -4.01)):
        top = 13.65 if y > 0 else 12.88 if x < 0 else 12.06
        block("Brick chimney", x - .53, x + .53, y - .39, y + .39, 9.35, top - .23, BRICK)
        block("Corbelled chimney cap", x - .62, x + .62, y - .46, y + .46, top - .23, top, RED)
    block("Dormer base cornice", -2.31, 2.31, -8.20, -5.86, 9.09, 9.37, WOOD)
    block("Dormer body", -1.77, 1.77, -7.94, -5.32, 9.30, 10.96, WOOD)
    for x in (-.76, .76):
        block("Dormer dark light", x - .43, x + .43, -7.97, -7.91, 9.51, 10.53, GLASS)
    hip("Dormer pediment cap", 0, -6.57, 4.03, 3.36, 10.82, 11.68, .65, WOOD)
    block("East service wing stone sill", 13.31, 16.46, -.80, 6.89, 0, .32, STONE)
    for i in range(15):
        z = .32 + i * .20
        block("East service wing weatherboards", 13.31, 16.42 - (i % 2) * .025,
              -.80, 6.89, z, z + .202, WOOD)
    for y in (.53, 2.73, 5.33):
        block("Service wing opening", 16.41, 16.46, y - .48, y + .48, .55 if y > 5 else 1.12,
              2.72, GLASS if y < 5 else ROOF)
    hip("East wing hipped roof", 14.83, 3.05, 3.76, 8.42, 3.25, 4.23, 4.73, ridge_along_y=True)
    porch()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - 13.65) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        assert found, origin
        return point

    assert abs(hit((0, 0, 20), (0, 0, -1)).z - 12.61) < .01
    assert hit((11, 0, 20), (0, 0, -1)).z < 11.0
    assert hit((1.88, -20, 2.5), (0, 1, 0)).y < -12
    assert hit((2.15, -20, 2.5), (0, 1, 0)).y > -8.1
    assert hit((0, -20, 2.5), (0, 1, 0)).y > -8
    print("Verified roof height, descending hip, paired porch posts and open approach.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Open sky")
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.55, .67, .83, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .55
    bpy.ops.object.light_add(type="SUN", rotation=(.58, -.51, -.42))
    bpy.context.object.data.energy = 2.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_x, scene.render.resolution_y = 1000, 660
    for name, position, target, lens in (
        ("south-approach", (16, -43, 13), (0, -1, 6), 44),
        ("porch-oblique", (-10, -18, 3.3), (0, -9, 2.8), 43),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Tower surfaces")
    material.use_nodes = True
    colors = material.node_tree.nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Surface"
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .82
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Eave fascia"]
    bpy.ops.object.join()
    bpy.context.object.name = "Mokpo Modern History Museum Hall 1"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

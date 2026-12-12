"""Build the preserved Neungnae station house. Pass -- --review for Blender QA."""

from math import ceil, cos, pi
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, mesh, parts, tube

ASSET = "namyangju-old-neungnae-station"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
FLOOR = .90
STAIR_EDGE = -5.36
TREAD = .31
CROSS_CENTER = 4.65

PALETTE.update({
    "wall": (.72, .69, .61),
    "base": (.32, .33, .30),
    "concrete": (.38, .35, .30),
    "fascia": (.79, .77, .71),
    "sash": (.19, .126, .077),
    "glass": (.052, .069, .066),
    "lower-door": (.14, .087, .048),
    "roof": (.087, .106, .119),
    "ridge-cap": (.11, .124, .133),
    "gutter": (.14, .102, .081),
    "board": (.61, .65, .64),
})


def block(color, center, size, variation=0):
    box(ASSET, color, center, size, variation)


def panel(a, b, fixed, z0, z1, color, end=False, depth=.18):
    if b - a < .001 or z1 - z0 < .001:
        return
    along, height = (a + b) / 2, (z0 + z1) / 2
    center = (fixed, along, height) if end else (along, fixed, height)
    size = (depth, b-a, z1-z0) if end else (b-a, depth, z1-z0)
    block(color, center, size)


def wall(a, b, fixed, top, openings=(), end=False):
    def paint(left, right, bottom, upper):
        panel(left, right, fixed, bottom, min(1.89, upper), "base", end)
        panel(left, right, fixed, max(1.89, bottom), upper, "wall", end)

    side = -1 if fixed < 0 else 1
    outer = fixed + side*.091
    cursor = a
    for center, width, bottom, upper, door in openings:
        left, right = center-width/2, center+width/2
        paint(cursor, left, FLOOR, top)
        paint(left, right, FLOOR, bottom)
        paint(left, right, upper, top)
        split = bottom + .91 if door else (bottom + upper)/2
        recess = outer - side*.068
        panel(left, right, recess, bottom, split, "lower-door" if door else "glass", end, .032)
        panel(left, right, recess, split, upper, "glass", end, .032)
        mullions = (left+.025, center, right-.025) if door else (left+.025, right-.025)
        for x in mullions:
            panel(x-.026, x+.026, recess, bottom, upper, "sash", end, .060)
        for z in (bottom+.025, split, upper-.025):
            panel(left, right, recess, z-.026, z+.026, "sash", end, .060)
        cursor = right
    paint(cursor, b, FLOOR, top)


def structure():
    block("concrete", (0, 0, FLOOR/2), (15.0, 4.7, FLOOR))
    windows = [(x, .67, 1.52, 2.78, False) for x in (-6.05, -4.20, -2.35, -.50)]
    entry = [(3.34, .33, 1.40, 2.78, False), (4.77, 1.65, FLOOR, 2.94, True)]
    wall(-7.50, 7.50, -2.26, 3.25, windows + entry)
    wall(-7.50, 7.50, 2.26, 3.25)
    wall(-2.17, 2.17, -7.41, 3.25, end=True)
    end_windows = [(y, .67, 1.52, 2.78, False) for y in (-1.24, .21)]
    wall(-2.17, 2.17, 7.41, 3.25, end_windows, end=True)

    # The stair meets the entry terrace beside the long raised platform wall.
    block("concrete", (4.87, -2.925, FLOOR/2), (5.26, 1.15, FLOOR))
    block("base", (-2.63, -2.925, FLOOR/2), (9.74, 1.15, FLOOR))
    for step in range(6):
        height = (step + 1) * FLOOR/6
        block("concrete", (4.87, STAIR_EDGE + (step+.5)*TREAD, height/2), (3.68, TREAD, height), .045)
    for x in (2.94, 6.80):
        vertices = [(x+dx, y, z) for dx in (-.09, .09)
                    for y, z in [(STAIR_EDGE, 0), (-3.50, 0), (-3.50, .97)]]
        mesh(ASSET, "base", vertices, [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3),
                                       (1, 2, 5, 4), (2, 0, 3, 5)])


def slope(point, width, length):
    """Tile courses with a shallow crosswise roll over a continuous roof shell."""
    tiles, rows = ceil(width/.29), ceil(length/.32)
    for row in range(rows):
        t0, t1 = row/rows, (row+1)/rows
        for tile in range(tiles):
            u0, u1 = tile/tiles, (tile+1)/tiles
            sections = (u0, (u0+u1)/2, u1)
            vertices = [point(u, t, .024*(1-cos(2*pi*(u-u0)*tiles))/2 + lift)
                        for t, lift in ((t0, .017), (t1, 0)) for u in sections]
            vertices.extend(point(u, t0, -.009) for u in sections)
            mesh(ASSET, "roof", vertices, [(0, 1, 4, 3), (1, 2, 5, 4),
                                           (6, 7, 1, 0), (7, 8, 2, 1)], .085)
    vertices = [point(u, t, -.09) for u, t in ((0, 0), (1, 0), (1, 1), (0, 1))]
    vertices.extend(point(u, t, -.006) for u, t in ((0, 0), (1, 0), (1, 1), (0, 1)))
    mesh(ASSET, "roof", vertices, [(0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5),
                                     (2, 3, 7, 6), (3, 0, 4, 7)])


def roofs():
    for side in (-1, 1):
        def long_pitch(u, t, lift):
            return (-7.80 + 11.61*u, side*2.64*(1-t), 3.23 + .62*t + lift)

        def cross_pitch(u, t, lift):
            return (CROSS_CENTER + side*3.16*(1-t), -2.70 + 5.36*u, 3.20 + 1.51*t + lift)

        slope(long_pitch, 11.61, 2.72)
        slope(cross_pitch, 5.36, 3.50)
        block("fascia", (-2.065, side*2.63, 3.176), (11.47, .056, .075))
        block("fascia", (CROSS_CENTER+side*3.15, -.02, 3.146), (.055, 5.36, .075))

    for a, b in (((-7.80, 0, 3.88), (2.89, 0, 3.88)),
                 ((CROSS_CENTER, -2.70, 4.74), (CROSS_CENTER, 2.66, 4.74))):
        tube(ASSET, "ridge-cap", [a, b], .074, sides=8)

    mesh(ASSET, "wall", [(-7.50, -2.35, 3.25), (-7.50, 2.35, 3.25),
                         (-7.50, 0, 3.80)], [(2, 1, 0)])
    for y in (-2.35, 2.35):
        peak = (CROSS_CENTER, y, 4.665)
        left, right = (1.61, y, 3.22), (7.69, y, 3.22)
        mesh(ASSET, "wall", (left, right, peak),
             [(0, 1, 2) if y < 0 else (2, 1, 0)])
    for lip in (-2.714, 2.674):
        for side in (-1, 1):
            tube(ASSET, "fascia", [(CROSS_CENTER+side*3.16, lip, 3.16),
                                  (CROSS_CENTER, lip, 4.67)], .063, sides=4)
    block("board", (CROSS_CENTER, -2.371, 3.97), (1.45, .055, .56))

    def apron(u, t, lift):
        return (1.25 + 6.62*u, -3.59 + 1.30*t, 3.09 + .52*t + lift)

    slope(apron, 6.62, 1.4)
    block("fascia", (4.56, -3.58, 3.035), (6.62, .055, .08))
    # The apron carries a shallow gutter with two slender downpipes.
    tube(ASSET, "gutter", [(1.25, -3.625, 3.09), (7.87, -3.625, 3.09)], .049)
    for x in (1.42, 7.42):
        tube(ASSET, "gutter", [(x, -3.62, 3.10), (x, -3.63, 2.91),
                              (x, -3.50, 2.79), (x, -3.45, FLOOR)], .035)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    structure()
    roofs()
    vertices, faces, face_colors, _ = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    material = bpy.data.materials.new("Plaster, timber and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .85
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, tint in zip(data.polygons, face_colors):
        for index in polygon.loop_indices:
            layer.data[index].color = tint
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                             export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = scene.objects
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    graph = bpy.context.evaluated_depsgraph_get()

    def top(x, y, start=6):
        found, point, *_ = scene.ray_cast(graph, (x, y, start), (0, 0, -1))
        assert found, (x, y)
        return point.z

    for x in (-7.4, -3.5, .5):
        assert 3.88 < top(x, 0) < 3.96
        assert 3.24 < top(x, -2.55) < 3.32
    assert 4.79 < top(CROSS_CENTER, -1.6) < 4.82
    assert 3.12 < top(CROSS_CENTER, -3.49) < 3.20
    assert 3.41 < top(CROSS_CENTER, -2.78) < 3.54
    for step in range(6):
        assert abs(top(4.87, STAIR_EDGE + (step+.5)*TREAD, start=2) - (step+1)*.15) < .001
    print("Reimport verified the grounded base, longitudinal ridge and eave, raised cross ridge, apron slope and six stair treads.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.62, .70, .78, 1)
    background.inputs["Strength"].default_value = .65
    bpy.ops.object.light_add(type="SUN", location=(-7, -12, 14))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.25
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    for label, position, target, scale, resolution in (
        ("platform-approach", (16, -25, 8), (.25, -.25, 2.2), 18.1, (1080, 620)),
        ("entry-gable", (10.2, -15, 4.4), (4.29, -2.9, 2.39), 9.0, (940, 650)),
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

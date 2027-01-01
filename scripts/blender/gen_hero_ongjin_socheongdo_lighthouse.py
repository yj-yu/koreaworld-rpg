"""Build the present Socheongdo lighthouse and render the exported model."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_hero_uljin_jukbyeon_lighthouse import bar, box, material, profile


ROOT = Path(__file__).resolve().parents[2]
ID = "ongjin-socheongdo-lighthouse"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"


def build():
    wall = material("Ivory concrete", (0.84, 0.83, 0.75), 0.79)
    deck = material("Weathered hardstanding", (0.33, 0.29, 0.23), 0.87)
    trim = material("Painted rail and frames", (0.47, 0.46, 0.35), 0.63)
    glass = material("Olive shaded glazing", (0.105, 0.133, 0.106), 0.29)

    def block(name, x0, x1, y0, y1, z0, z1, mat=wall):
        return box(name, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
                   (x1 - x0, y1 - y0, z1 - z0), mat)

    def windows(x0, x1, y, bottom, top, bays):
        box("Recessed glazing band", ((x0 + x1) / 2, y, (bottom + top) / 2),
            (x1 - x0, 0.12, top - bottom), glass)
        for i in range(bays + 1):
            box("Glazing mullion", (x0 + (x1 - x0) * i / bays, y, (top + bottom) / 2),
                (0.075, 0.18, top - bottom), trim)

    def rail(start, end, bottom, bays):
        for i in range(bays + 1):
            x, y = Vector(start).lerp(Vector(end), i / bays)
            box("Guard upright", (x, y, bottom + 0.43), (0.065, 0.065, 0.86), trim)
        for height in (bottom + 0.42, bottom + 0.87):
            bar("Guard rail", (*start, height), (*end, height), 0.06, 0.06, trim)

    # The courtyard face is local -Y, which exports as glTF +Z.
    # Main roof is flat, with deep bands above the glazing and open balcony.
    block("Ground slab", -8.5, 8.5, -6, 6, 0, 0.18, deck)
    block("Lower enclosed core", -1.8, 8, -3.9, 5.65, 0.18, 3.05)
    block("Rear lower wall", -8.1, -1.8, 4.8, 5.65, 0.18, 3.05)
    block("Upper floor and balcony slab", -8.5, 8.5, -6, 6, 3.05, 3.42)
    block("Upper solid corner", -1.8, 0.65, -5.85, 5.65, 3.42, 6.35)
    block("Upper interior behind balcony", -8.1, -1.8, -2.65, 5.65, 3.42, 6.35)
    block("Upper glazed room backing", 0.65, 8.1, -4.85, 4.85, 3.42, 6.35)
    block("Upper solid return", 7.92, 8.3, -0.7, 5.65, 3.42, 6.35)
    block("Return sill wall", 7.92, 8.3, -5.65, -0.7, 3.42, 4.04)
    block("Recessed return glazing", 8.12, 8.25, -5.48, -0.76, 4.04, 6.12, glass)
    for i in range(8):
        box("Return glazing mullion", (8.24, -5.48 + 4.72 * i / 7, 5.08),
            (0.13, 0.075, 2.08), trim)
    block("Upper window sill wall", 0.65, 8.3, -5.65, -4.85, 3.42, 4.05)
    for x in (-7.95, -5.25, -2.25):
        box("Open ground-floor support", (x, -5.48, 1.63), (0.42, 0.42, 2.90), wall)
    box("Upper corner support", (-8.18, -5.63, 4.86), (0.39, 0.38, 2.90), wall)
    windows(0.72, 7.95, -5.43, 4.05, 6.05, 10)
    windows(-7.70, -2.05, -2.72, 0.18, 2.7, 6)
    windows(3.10, 7.85, -3.98, 0.18, 2.65, 6)
    windows(-7.85, -2.0, -2.73, 3.47, 5.95, 6)
    for y in (0.05, 0.76, 1.47):
        box("Narrow return window", (8.32, y, 4.76), (0.065, 0.17, 1.85), glass)
    rail((-8.05, -5.78), (-1.8, -5.78), 3.42, 12)
    block("Flat roof slab", -8.23, 8.23, -5.73, 5.73, 6.25, 6.68, deck)
    for y0, y1 in ((-6, -5.7), (5.7, 6)):
        block("Deep roof fascia", -8.5, 8.5, y0, y1, 6.12, 7.20)
    for x0, x1 in ((-8.5, -8.2), (8.2, 8.5)):
        block("Deep roof return", x0, x1, -5.7, 5.7, 6.12, 7.20)

    # The lower wing borders the courtyard. Its outer stair rises to its roof.
    block("Wing room", -23, -14.3, -4.95, 0.70, 0, 3.15)
    block("Wing roof", -23, -8.5, -5.12, 0.90, 3.15, 3.48, deck)
    block("Wing back wall", -30.8, -8.5, 0.72, 0.98, 0, 3.88)
    block("Wing outer low parapet", -23, -8.5, -5.12, -4.88, 3.48, 3.83)
    windows(-22.6, -18.9, -4.99, 1.95, 2.35, 4)
    windows(-16.55, -15, -4.99, 2.05, 2.47, 2)
    windows(-18, -16.95, -4.99, 0.05, 2.12, 1)
    for x in (-13.95, -11.6, -9.1):
        box("Covered approach column", (x, -4.73, 1.575), (0.31, 0.31, 3.15), wall)
    for step in range(18):
        x = -30.8 + step * 7.8 / 18
        block("Exterior stair tread", x, x + 7.8 / 18, -1.08, 0.71,
              0, (step + 1) * 3.48 / 18, deck)
    bar("Stair handrail", (-30.75, -1.04, 0.96), (-23.05, -1.04, 4.35), 0.06, 0.06, trim)
    for i in range(7):
        fraction = i / 6
        box("Stair handrail post",
            (-30.75 + 7.7 * fraction, -1.04, 0.53 + 3.39 * fraction),
            (0.065, 0.065, 0.86), trim)

    # Round shaft and curved concrete flare under the outer circular gallery.
    tower_x, tower_y = 3.05, -2.55
    def tower(name, rings, mat, loop=False):
        obj = profile(name, rings, mat, sides=64, loop=loop)
        obj.location = (tower_x, tower_y, 0)
        for polygon in obj.data.polygons:
            polygon.use_smooth = abs(polygon.normal.z) < 0.995
        return obj

    shaft = tower("Round shaft and flared gallery",
                  [(6.64, 1.50), (7.1, 1.49), (10.25, 1.43), (11.13, 1.49),
                   (11.82, 1.67), (12.38, 1.98), (12.85, 2.34),
                   (13.05, 2.62), (13.33, 2.62)], wall)
    box("Roof-level shaft door", (tower_x, tower_y - 1.495, 7.61),
        (0.76, 0.11, 1.84), trim)
    box("Small shaft opening", (tower_x - 1.46, tower_y, 9.33),
        (0.10, 0.22, 0.35), glass)
    tower("Gallery parapet curb", [(13.30, 2.38), (13.30, 2.61),
          (13.48, 2.61), (13.48, 2.38)], wall, loop=True)
    for index in range(16):
        angle = 2 * pi * index / 16
        bar("Outward raked gallery upright",
            (tower_x + 2.52 * cos(angle), tower_y + 2.52 * sin(angle), 13.38),
            (tower_x + 2.29 * cos(angle), tower_y + 2.29 * sin(angle), 14.17),
            0.095, 0.095, wall)
    tower("Gallery handrail", [(14.13, 2.24), (14.13, 2.34),
          (14.21, 2.34), (14.21, 2.24)], trim, loop=True)
    tower("Lantern drum", [(13.29, 1.39), (14.68, 1.39), (14.80, 1.53)], wall)
    tower("Lantern glass", [(14.76, 1.45), (16.47, 1.45)], glass)
    tower("Lantern belt rail", [(15.41, 1.46), (15.41, 1.66),
          (15.48, 1.66), (15.48, 1.46)], trim, loop=True)
    for index in range(12):
        angle = 2 * pi * index / 12
        frame = box("Lantern glazing frame",
                    (tower_x + 1.46 * cos(angle), tower_y + 1.46 * sin(angle), 15.62),
                    (0.10, 0.085, 1.76), trim)
        frame.rotation_euler.z = angle
    tower("White dome and finial", [(16.39, 1.54), (16.52, 1.54), (16.76, 1.47),
          (17.03, 1.32), (17.28, 1.10), (17.48, 0.81), (17.60, 0.47),
          (17.64, 0.16), (17.86, 0.12), (18, 0.04)], wall)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = "Socheongdo lighthouse and attached visitor wing"
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    model = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    coords = [model.matrix_world @ v.co for v in model.data.vertices]
    assert abs(min(v.z for v in coords)) < 0.001 and abs(max(v.z for v in coords) - 18) < 0.001
    for z, expected in ((10.25, 1.43), (12.38, 1.98), (13.05, 2.62)):
        ring = [v for v in coords if abs(v.z - z) < 0.001]
        assert len(ring) >= 64
        assert all(abs((v.xy - Vector((3.05, -2.55))).length - expected) < 0.01 for v in ring)
    # Cast vertically across the outer gallery to check both openings and uprights.
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    for index in range(32):
        angle = 2 * pi * index / 32
        start = (3.05 + 2.40 * cos(angle), -2.55 + 2.40 * sin(angle), 14.12)
        hit = scene.ray_cast(graph, start, (0, 0, -1), distance=0.53)[0]
        assert hit == (index % 2 == 0), f"Unexpected gallery opening at sample {index}"

    box("Review ground", (-11, 0, -0.16), (200, 200, 0.30),
        material("Neutral review ground", (0.28, 0.31, 0.32), 0.9))
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.54, 0.66, 0.82, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = (0.56, -0.53, -0.45)
    sun.data.energy = 2.1
    sun.data.angle = 0.10
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, eye, target, scale, size in (
        ("approach", (-37, -62, 32), (-10.4, -0.45, 8.2), 46, (1000, 640)),
        ("seaward", (48, -32, 26), (-9.7, 0.4, 8.3), 45, (1000, 640)),
        ("gallery", (-8.4, -20, 17.6), (3.05, -2.55, 14.0), 9, (780, 720)),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = size
        scene.render.filepath = str(AUDIT / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()

"""Build the restored Hambaek Station house and review the exported mesh."""
from pathlib import Path
import sys
from math import cos, pi, sin

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_wonju_sillim_station import bar, box, facade, gable, material, mesh, wedge


ROOT = Path(__file__).resolve().parents[2]
ASSET = "jeongseon-hambaek-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALF_WIDTH = 5.85
HALF_DEPTH = 2.71
RECESS_BACK = 1.46
MAIN_PEAK = 4.34
WING_PEAK = 3.12


def roof_tiles(name, start, end, edge, ridge, along_x, mat):
    """Lay rounded tile crowns along the slope with overlapping course lips."""
    start, end = sorted((start, end))

    def point(run, offset, height):
        return (run, offset, height) if along_x else (offset, -run, height)

    count = round((end - start) / .31)
    courses = round(abs(ridge[0] - edge[0]) / .40)
    vertices = []
    faces = []
    for column in range(count):
        center = start + (column + .5) * (end - start) / count
        for course in range(courses):
            index = len(vertices)
            for fraction, lip in ((course / courses, .026), ((course + 1) / courses, .004)):
                offset = edge[0] + (ridge[0] - edge[0]) * fraction
                height = edge[1] + (ridge[1] - edge[1]) * fraction
                for step in range(5):
                    angle = pi * step / 4
                    vertices.append(point(center + .108 * cos(angle), offset,
                                          height + lip + .052 * sin(angle)))
            faces.extend((index + i, index + i + 1, index + i + 6, index + i + 5)
                         for i in range(4))
    mesh(name, vertices, faces, mat)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    plaster = material("Cream rendered masonry", (.77, .68, .49))
    plinth = material("Concrete thresholds", (.45, .43, .37))
    roof = material("Weathered roof tiles", (.20, .135, .108))
    fascia = material("Light painted roof trim", (.67, .645, .58))
    frame = material("Dark brown joinery", (.125, .065, .038))
    glass = material("Recessed green glazing", (.062, .145, .12), .32)
    timber = material("Painted platform timber", (.59, .45, .28))

    H, D = HALF_WIDTH, HALF_DEPTH
    # The platform door is set back between the gabled hall and the end bay.
    box("Station base", (0, -.625, .09), (2 * H, 2 * D - 1.25, .18), plinth)
    box("Hall base", (2.675, 2.085, .09), (6.35, 1.25, .18), plinth)
    box("Office bay base", (-4.0, 2.085, .09), (3.70, 1.25, .18), plinth)
    box("Forecourt entry step", (2.90, -2.94, .085), (2.48, .53, .17), plinth)
    box("Platform canopy landing", (1.50, 3.29, .07), (8.7, 1.16, .14), plinth)
    box("Recessed entry landing", (-1.30, 2.71, .075), (1.6, 2.47, .15), plinth)

    def wall(label, a, b, y, top, openings=()):
        facade(label, a, b, y, top, openings, plaster, frame, glass)

    def end_wall(label, x, a, b, top, openings=(), *, facing=None):
        before = set(scene.objects)
        surface = x if facing is None else facing * abs(x)
        wall(label, a, b, surface, top, openings)
        swap = Matrix(((0, 1, 0), (1, 0, 0), (0, 0, 1))).to_4x4()
        swap.translation.x = x - surface
        for obj in set(scene.objects) - before:
            obj.matrix_world = swap @ obj.matrix_world

    def entry(x):
        return [(x - 1.88, .30, .70, 2.25, False), (x, 1.68, .18, 2.46, True),
                (x + 1.88, .34, .70, 2.25, False)]

    wall("Forecourt office", -H, .06, -D, 2.67,
         [(x, 1.03, .75, 2.23, True) for x in (-4.64, -3.15, -1.66)])
    wall("Forecourt gabled hall", .06, H, -D, 2.96, entry(2.94))
    wall("Platform hall", -.50, H, D, 2.96, entry(2.94))
    wall("Inset platform doorway", -2.15, -.50, RECESS_BACK, 2.67,
         [(-1.45, .82, .18, 2.37, True)])
    wall("Platform office window bay", -H, -2.15, D, 2.67,
         [(-4.04, 1.65, .79, 2.22, False)])
    for x in (-4.32, -3.76):
        box("Three-light office window stile", (x, D - .052, 1.505),
            (.06, .105, 1.43), frame)
    end_wall("Hall end with two windows", H - .002, -D + .002, D - .002, 2.96,
             [(y, 1.12, .70, 2.29, True) for y in (-1.26, 1.22)])
    end_wall("Office end", -H + .002, -D + .002, D - .002, 2.67)
    end_wall("Office return window", -2.15, RECESS_BACK + .002, D - .002, 2.66,
             [(2.06, .57, .84, 2.26, False)], facing=1)
    # This return faces into the recess, on the negative-X side of the hall.
    box("Hall return wall", (-.38, 1.96, 1.57), (.24, 1.02, 2.78), plaster)
    box("Raised hall wall above wing", (.17, 0, 2.78), (.22, 5.36, .36), plaster)

    for y, outward in ((-D, -1), (D, 1)):
        box("Double door timber apron", (2.94, y - outward * .055, .57),
            (1.60, .11, .77), frame)
        for x in (1.06, 4.82):
            box("Sidelight transom", (x, y - outward * .051, 1.91),
                (.31, .074, .051), frame)
        for x in (2.78, 2.90, 2.98, 3.10):
            box("Door apron raised stile", (x, y + outward * .007, .58),
                (.033, .025, .76), frame)
        box("Blank gable signboard", (2.94, y + outward * .046, 3.34),
            (1.76, .09, .48), fascia)

    box("Forecourt lintel hood", (2.94, -D - .22, 2.80), (2.48, .54, .095), fascia)
    gable("Main cross gable", -3.04, 3.04, (-.24, 6.12), 2.98, MAIN_PEAK,
          False, roof, fascia, plaster)
    gable("Lower office roof", -6.13, .52, (-3.00, 3.00), 2.68, WING_PEAK,
          True, roof, fascia, plaster)
    for edge in (-.24, 6.12):
        roof_tiles("Main roof crowns", -2.98, 2.98, (edge, 2.98),
                   (2.94, MAIN_PEAK), False, roof)
    for edge in (-3.00, 3.00):
        roof_tiles("Office roof crowns", -6.08, .29, (edge, 2.68),
                   (0, WING_PEAK), True, roof)

    # Only the two posts in front of the gable reach the landing.
    wedge("Platform canopy", [(2.63, 2.69), (4.02, 2.43), (4.02, 2.54), (2.63, 2.80)],
          -6.08, 5.30, True, roof)
    roof_tiles("Canopy roof crowns", -6.03, 5.25, (4.02, 2.54), (2.63, 2.80), True, roof)
    box("Canopy front fascia", (-.39, 3.97, 2.47), (11.38, .12, .14), fascia)
    box("Canopy timber header", (-.39, 3.78, 2.38), (11.38, .16, .16), timber)
    for x in (1.30, 4.66):
        box("Platform canopy post", (x, 3.78, 1.26), (.13, .13, 2.24), timber)
        for offset in (-.31, .31):
            bar("Post knee brace", (x, 3.78, 2.02), (x + offset, 3.78, 2.33), .09, timber)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = next(iter(scene.objects))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    for mat in (plaster, plinth, roof, fascia, frame, glass, timber):
        parts = [obj for obj in scene.objects if obj.data.materials[0] == mat]
        for obj in parts:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        bpy.context.object.name = mat.name
        bpy.context.object.select_set(False)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    low = tuple(min(p[i] for p in points) for i in range(3))
    high = tuple(max(p[i] for p in points) for i in range(3))
    assert abs(low[2]) < 1e-5 and MAIN_PEAK < high[2] < MAIN_PEAK + .06, (low, high)

    def hit(origin, direction):
        found, point, _, _, obj, _ = scene.ray_cast(depsgraph, origin, direction)
        assert found, origin
        return point, obj.name

    for x, peak in ((2.94, MAIN_PEAK), (-3.1, WING_PEAK)):
        point, name = hit((x, 0, 7), (0, 0, -1))
        assert abs(point.z - peak) < .07 and name == "Weathered roof tiles", (point, name)
    for x, z, depth, material_name in (
        (1.30, 1.25, 3.845, "Painted platform timber"),
        (4.66, 1.25, 3.845, "Painted platform timber"),
        (-1.60, 1.55, 1.3875, "Recessed green glazing"),
        (-3.73, .54, 2.71, "Cream rendered masonry"),
        (1.49, 2.20, 3.825, "Painted platform timber"),
    ):
        point, name = hit((x, 7, z), (0, -1, 0))
        assert abs(point.y - depth) < .026 and name == material_name, (x, point, name)
    point, name = hit((-1.24, 2.06, 1.50), (-1, 0, 0))
    assert abs(point.x + 2.2225) < .026 and name == "Recessed green glazing", (point, name)
    print(f"Reimported bounds {low} to {high}. Both ridges, posts, brace and recess passed.", flush=True)

    box("Review ground", (0, 0, -.11), (100, 100, .2),
        material("Review gravel", (.24, .23, .21)))
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (.66, .75, .85, 1)
    bg.inputs[1].default_value = .55
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2.05
    sun.data.angle = .13
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 630
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, position, target, lens, sun_x in (
        ("forecourt", (9.5, -19, 4.1), (0, -.5, 2.0), 40, .53),
        ("trackside", (-7.5, 20, 3.3), (0, .9, 1.98), 39, -.57),
        ("canopy-detail", (-6.2, 10.5, 2.9), (1.0, 2.4, 1.72), 41, -.57),
    ):
        sun.rotation_euler = (sun_x, -.51, -.26)
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

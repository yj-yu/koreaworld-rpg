"""Build the current Chujado lighthouse exterior in meters. Use --review for GLB checks."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ongjin_yonggipo_west_breakwater import box, material, round_profile

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jeju-chujado-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
WIDTH, DEPTH = 20.26, 20.49
ROOF = 10.90
TOWER = (5.35, 3.80)
CAP = 20.0


def rail(name, start, end, level, mat, bays, height=.95, include_start=True):
    start, end = Vector(start), Vector(end)
    span = end - start
    center = (start + end) / 2
    angle = math.atan2(span.y, span.x)
    for fraction, width in ((.34, .036), (.65, .036), (1, .056)):
        bar = box(name, (*center, level + height * fraction), (span.length, width, width), mat)
        bar.rotation_euler.z = angle
    for bay in range(0 if include_start else 1, bays + 1):
        point = start.lerp(end, bay / bays)
        box(name + " post", (*point, level + height / 2), (.055, .055, height), mat)


def deck_rails(name, x0, x1, y0, y1, level, mat):
    for start, end, bays in (
        ((x0, y0), (x1, y0), 12), ((x1, y0), (x1, y1), 12),
        ((x1, y1), (x0, y1), 12), ((x0, y1), (x0, y0), 12),
    ):
        rail(name, start, end, level, mat, bays, include_start=False)


def building(concrete, trim, glass, steel, paint):
    front = -DEPTH / 2
    back = -front
    left = -WIDTH / 2
    right = -left
    box("Lower observation floor", (0, 0, 3.26), (15.9, 17.5, .34), concrete)
    box("Cantilevered upper floor", (0, 0, 6.08), (WIDTH, DEPTH, .47), concrete)
    box("Roof deck slab", (0, 0, ROOF - .23), (WIDTH, DEPTH, .46), concrete)
    box("Painted roof deck", (0, 0, ROOF + .01), (WIDTH - .42, DEPTH - .42, .02), paint)
    box("Lower stair and service core", (-5.55, 0, 3.28), (4.15, 17.4, 6.56), concrete)
    box("Lower rear enclosure", (-.9, 4.6, 2.99), (6.7, 8.1, 5.98), concrete)
    for x, y in ((6.9, -8.2), (6.9, -.8), (6.9, 8.2), (.55, 8.2)):
        box("Square bearing pier", (x, y, 3.03), (.55, .59, 6.06), concrete)
    for x, z in ((-6.8, 1.55), (-5.05, 2.55), (-6.8, 4.55)):
        box("Lower narrow sash", (x, -8.714, z), (.43, .035, 1.2), glass)

    # Outer bays leave open balcony slots in front of a set-back glazing line.
    box("Upper sill band", (0, 0, 6.65), (WIDTH, DEPTH, .70), concrete)
    box("Upper lintel band", (0, 0, 10.10), (WIDTH, DEPTH, .70), concrete)
    for y, glass_y in ((front, front + 1.18), (back, back - 1.18)):
        for x0, x1 in ((left, -7.8), (-5.1, -4.62), (1.50, 2.48), (4.57, 6.55), (8.83, right)):
            box("Upper facade pier", ((x0 + x1) / 2, y * .97, 8.37),
                (x1 - x0, .62, 2.77), concrete)
        for x0, x1 in ((-7.8, -5.1), (2.48, 4.57)):
            for z in (7.55, 9.34):
                box("Concrete around ribbon slit", ((x0 + x1) / 2, y * .97, z),
                    (x1 - x0, .62, 1.13), concrete)
            box("Recessed ribbon window", ((x0 + x1) / 2, y * .91, 8.44),
                (x1 - x0, .13, .66), glass)
        for x0, x1, panes in ((-4.62, 1.50, 6), (6.55, 8.83, 3)):
            box("Set-back balcony glazing", ((x0 + x1) / 2, glass_y, 8.38),
                (x1 - x0, .13, 2.74), glass)
            for index in range(panes + 1):
                x = x0 + (x1 - x0) * index / panes
                box("Window mullion", (x, glass_y, 8.38), (.065, .20, 2.74), trim)
            box("Window transom", ((x0 + x1) / 2, glass_y, 8.77),
                (x1 - x0, .20, .065), trim)
            rail("Balcony guard", (x0, y * .98), (x1, y * .98), 6.99, steel, panes)
    box("Upper stair end wall", (left + .31, 0, 8.37), (.62, DEPTH - 1.10, 2.77), concrete)
    for y0, y1 in ((-9.70, -6.8), (-2.25, 2.30), (6.85, 9.70)):
        box("End bay pier", (right - .31, (y0 + y1) / 2, 8.37),
            (.62, y1 - y0, 2.77), concrete)
    for y0, y1 in ((-6.8, -2.25), (2.30, 6.85)):
        box("End bay glazing", (right - 1.17, (y0 + y1) / 2, 8.37),
            (.13, y1 - y0, 2.77), glass)
        rail("End balcony guard", (right - .20, y0), (right - .20, y1), 7, steel, 4)

    box("Lower terrace parapet", (2.17, -8.50, 3.80), (11.12, .22, .74), concrete)
    rail("Lower terrace guard", (-3.39, -8.50), (7.73, -8.50), 4.17, steel, 8, height=.45)
    rail("Lower return guard", (7.73, -8.50), (7.73, 8.50), 3.43, steel, 11)
    rail("Lower rear guard", (7.73, 8.50), (2.52, 8.50), 3.43, steel, 4)
    for y in (-back + .12, back - .12):
        box("Roof upstand", (0, y, ROOF + .14), (WIDTH, .24, .28), concrete)
    for x in (left + .12, right - .12):
        box("Roof upstand return", (x, 0, ROOF + .14), (.24, DEPTH - .48, .28), concrete)
    deck_rails("Roof guard", left + .12, right - .12, front + .12, back - .12,
               ROOF + .28, steel)
    box("Rooftop stair headhouse", (-6.38, -5.35, ROOF + 1), (4.45, 5.85, 2), concrete)
    box("Headhouse coping", (-6.38, -5.35, ROOF + 2.04), (4.6, 6, .18), concrete)


def tower(concrete, trim, glass, steel):
    def profile(name, cross_section, mat, closed=False):
        obj = round_profile(name, cross_section, mat, closed)
        obj.location.xy = Vector(TOWER)
        return obj

    shaft = profile("Round tower and flared concrete gallery", [
        (1.20, ROOF), (1.20, 11.14), (1.11, 11.19), (1.12, 14.93),
        (1.15, 15.27), (1.31, 15.78), (1.60, 16.24), (1.91, 16.58),
        (2.00, 16.76), (2.00, 16.94), (1.96, 17.05),
    ], concrete)

    # A true recess for the circular sash visible from the roof deck.
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.205, depth=.56,
                                       location=(TOWER[0], TOWER[1] - 1.12, 13.07),
                                       rotation=(math.pi / 2, 0, 0))
    cutter = bpy.context.object
    bpy.context.view_layer.objects.active = shaft
    recess = shaft.modifiers.new("Circular window reveal", "BOOLEAN")
    recess.operation = "DIFFERENCE"
    recess.object = cutter
    bpy.ops.object.modifier_apply(modifier=recess.name)
    bpy.data.objects.remove(cutter, do_unlink=True)

    for name, axis_y, ring, mat in (
        ("Circular sash surround", TOWER[1] - 1.135,
         [(.177, -.035), (.218, -.035), (.218, .036), (.177, .036)], steel),
        ("Recessed circular window", TOWER[1] - 1.078, [(.18, -.018), (.18, .018)], glass),
    ):
        obj = round_profile(name, ring, mat, len(ring) > 2)
        obj.rotation_euler.x = math.pi / 2
        obj.location = (TOWER[0], axis_y, 13.07)

    profile("Lantern plinth", [(1.73, 17.04), (1.38, 17.21), (1.04, 17.25),
                                (1.04, 17.47)], concrete)
    profile("Glazed lantern", [(.858, 17.46), (.858, 19.38)], glass)
    profile("Lantern sill", [(.93, 17.42), (.93, 17.52)], trim)
    profile("Flat lantern cap", [(.91, 19.30), (.98, 19.36), (.98, 19.82),
                                 (.94, 19.93), (.90, CAP)], concrete)
    profile("Roof aerial", [(.027, CAP), (.021, 21.45)], steel)
    for index in range(12):
        angle = math.tau * index / 12
        x = TOWER[0] + .867 * math.cos(angle)
        y = TOWER[1] + .867 * math.sin(angle)
        post = box("Lantern mullion", (x, y, 18.42), (.058, .045, 1.85), steel)
        post.rotation_euler.z = angle
        x = TOWER[0] + 1.80 * math.cos(angle)
        y = TOWER[1] + 1.80 * math.sin(angle)
        box("Gallery guard post", (x, y, 17.32), (.043, .043, .56), steel)
    for height in (17.33, 17.60):
        profile("Circular gallery guard", [(1.782, height - .017), (1.818, height - .017),
                                            (1.818, height + .017), (1.782, height + .017)],
                steel, closed=True)
    for y in (TOWER[1] - .15, TOWER[1] + .15):
        box("Lantern access ladder stile", (TOWER[0] + 1.00, y, 18.41),
            (.038, .038, 2.36), steel)
    for index in range(9):
        box("Ladder rung", (TOWER[0] + 1.00, TOWER[1], 17.32 + index * .25),
            (.036, .31, .036), steel)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    concrete = material("Ivory painted concrete", (.79, .80, .76), .78)
    trim = material("Pale window frames", (.51, .56, .55), .45, .23)
    glass = material("Blue grey glazing", (.075, .16, .20), .25, .21)
    steel = material("Rail and ladder steel", (.56, .61, .61), .4, .45)
    paint = material("Green roof coating", (.13, .35, .26), .69)
    building(concrete, trim, glass, steel, paint)
    tower(concrete, trim, glass, steel)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.object.name = "Chujado lighthouse"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_texcoords=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(start, direction):
        found, point, *_ = scene.ray_cast(graph, Vector(start), Vector(direction))
        assert found, start
        return point

    levels = [(obj.matrix_world @ vertex.co).z for obj in scene.objects
              if obj.type == "MESH" for vertex in obj.data.vertices]
    assert math.isclose(min(levels), 0, abs_tol=.001)
    assert math.isclose(max(levels), 21.45, abs_tol=.001)
    x, y = TOWER
    for height, expected in ((14.2, 1.12), (16.90, 2), (18.32, .896)):
        point = hit((x, y - 5, height), (0, 1, 0))
        assert abs(y - point.y - expected) < .025, point
    assert math.isclose(hit((x + .3, y, 23), (0, 0, -1)).z, CAP, abs_tol=.02)
    assert hit((x, y - 4, 13.07), (0, 1, 0)).y > hit(
        (x + .195, y - 4, 13.07), (0, 1, 0)).y + .045
    assert hit((-2, -14, 8.4), (0, 1, 0)).y > -DEPTH / 2 + 1
    assert hit((-8.5, -14, 8.4), (0, 1, 0)).y < -DEPTH / 2 + .1
    print("Reimport checks passed for the cap height, flared tower, circular reveal and set-back balcony.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Coastal sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.47, .60, .76, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.48, .67, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.0
    sun.data.angle = .11
    bpy.ops.mesh.primitive_plane_add(size=250, location=(0, 0, -.02))
    bpy.context.object.data.materials.append(material("Review ground", (.20, .24, .17), .91))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    for label, position, target, lens, width, height in (
        ("trail-approach", (-13, -47, 2.5), (0, 0, 10.2), 43, 880, 760),
        ("roof-lantern", (1.5, -8.3, 12.7), (5.35, 3.80, 15.7), 39, 720, 860),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

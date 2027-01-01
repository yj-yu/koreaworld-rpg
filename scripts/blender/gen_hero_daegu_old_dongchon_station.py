"""Model the relocated Dongchon Station. Pass -- --review to inspect the GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_wonju_sillim_station import bar, box, facade, material, mesh, wedge


ROOT = Path(__file__).resolve().parents[2]
ASSET = "daegu-old-dongchon-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
EAVE = 3.65
RIDGE = 5.97
HALL_RIDGE = 7.0
OFFICE_RIDGE = 5.25
HALF_LENGTH = 10.65
HALF_DEPTH = 3.88
HALL_X = -2.55
OFFICE_X = 6.52
OFFICE_FRONT = 4.72
STREET_FRONT = -4.46


def roof(name, start, end, center, half_span, eave, crest, along_x, tile, trim):
    for direction in (-1, 1):
        edge = center + direction * half_span
        section = [(edge, eave - .13), (center, crest - .13),
                   (center, crest), (edge, eave)]
        wedge(name, section, start, end, along_x, tile)
        for low, high in ((start, start + .12), (end - .12, end)):
            wedge(name + " light verge", [(x, z - .08) for x, z in section],
                  low, high, along_x, trim)
        # Raised narrow rolls suggest the glazed tiles without image textures.
        count = round((end - start) / .35)
        for index in range(1, count):
            run = start + (end - start) * index / count
            if along_x:
                tip, foot = (run, center, crest + .016), (run, edge, eave + .016)
                # End the roll at the valley instead of hiding the whole run.
                hall_height = EAVE + (HALL_RIDGE - EAVE) * max(0, 1 - abs(run - HALL_X) / 3.58)
                cut = (hall_height - EAVE) / (RIDGE - EAVE)
                if direction == 1 and abs(run - OFFICE_X) < 2.32:
                    office_height = EAVE + (OFFICE_RIDGE - EAVE) * (1 - abs(run - OFFICE_X) / 2.32)
                    cut = max(cut, min((office_height - EAVE) / (RIDGE - EAVE), 1 - 1.85 / 4.32))
                foot = Vector(foot).lerp(Vector(tip), min(1, cut))
            else:
                tip, foot = (center, -run, crest + .016), (edge, -run, eave + .016)
                limit = EAVE + (RIDGE - EAVE) * max(0, 1 - abs(run) / 4.32)
                fraction = min(1, max(0, (limit - eave) / (crest - eave)))
                foot = Vector(foot).lerp(Vector(tip), fraction)
            if (Vector(foot) - Vector(tip)).length > .08:
                bar("Tile roll", tip, foot, .032, tile)


def gable_wall(name, start, end, center, half_span, crest, along_x, plaster):
    wedge(name, [(center - half_span, 3.39), (center + half_span, 3.39),
                 (center + half_span, 3.84), (center, crest - .15),
                 (center - half_span, 3.84)], start, end, along_x, plaster)


def panel_opening(x, y, z, width, height, panes, trim, glass, along_x=True):
    def part(name, across, normal, up, wide, deep, tall, mat):
        center = (across, normal, up) if along_x else (normal, across, up)
        size = (wide, deep, tall) if along_x else (deep, wide, tall)
        box(name, center, size, mat)

    part("Glazing", x, y, z, width, .065, height, glass)
    for i in range(panes + 1):
        part("Window stile", x + width * (i / panes - .5), y, z, .056, .12, height, trim)
    for fraction in (-.5, .14, .5):
        part("Window rail", x, y, z + fraction * height, width + .056, .12, .058, trim)


def canopy(label, left, right, inner, outer, high, low, tile, trim):
    wedge(label, [(inner, high - .14), (outer, low - .14),
                  (outer, low), (inner, high)], left, right, True, tile)
    box(label + " fascia", ((left + right) / 2, outer, low - .09),
        (right - left, .10, .17), trim)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    plaster = material("Warm off white render", (.71, .68, .61))
    base = material("Sand painted plinth", (.42, .36, .28))
    stone = material("Concrete footing and landing", (.33, .33, .30))
    tile = material("Glazed green roofing", (.027, .155, .092), .36)
    trim = material("Pale painted joinery", (.67, .68, .61))
    glass = material("Grey green window glass", (.073, .115, .109), .31)
    timber = material("Weathered canopy timber", (.28, .176, .112))

    # Platform uses positive local Y until the final glTF axis conversion.
    box("Main footing", (0, 0, .085), (21.3, 7.76, .17), stone)
    box("Street entry footing", (HALL_X, -4.17, .085), (6.38, .58, .17), stone)
    box("Office bay footing", (OFFICE_X, 4.30, .085), (3.92, .84, .17), stone)
    for y, spans in (
        (3.88, ((-10.65, -3.63), (-1.47, 2.57), (3.53, 4.56), (8.48, 10.65))),
        (-3.88, ((-10.65, -5.74), (.64, 10.65))),
        (STREET_FRONT, ((-5.74, -3.67), (-1.43, .64))),
        (OFFICE_FRONT, ((4.56, 8.48),)),
    ):
        for left, right in spans:
            box("Painted foundation band", ((left + right) / 2, y * .993, .39),
                (right - left, .08, .48), base)
    for side in (-1, 1):
        box("Painted end foundation", (side * 10.63, 0, .39), (.08, 7.76, .48), base)

    # Long walls with real recesses around the door and sash groups.
    facade("Platform waiting room", -HALF_LENGTH, 4.56, HALF_DEPTH, 3.84,
           [(-8.15, 1.06, 1.07, 2.82, True), (-5.57, .49, 1.80, 2.53, False),
            (HALL_X, 2.16, .25, 2.57, True), (3.05, .96, .24, 2.40, True)],
           plaster, trim, glass)
    facade("Platform service end", 8.48, HALF_LENGTH, HALF_DEPTH, 3.84, [],
           plaster, trim, glass)
    facade("Projecting office", 4.56, 8.48, OFFICE_FRONT, 3.52,
           [(OFFICE_X, 3.57, 1.16, 2.58, True)], plaster, trim, glass)
    facade("Street office side", -HALF_LENGTH, -5.74, -HALF_DEPTH, 3.84,
           [(-8.86, 1.04, .97, 2.89, True)], plaster, trim, glass)
    facade("Street staircase side", .64, HALF_LENGTH, -HALF_DEPTH, 3.84,
           [(x, 1.03, .93, 2.93, True) for x in (1.37, 2.82, 4.19, 6.85)],
           plaster, trim, glass)
    facade("Street waiting room entrance", -5.74, .64, STREET_FRONT, 3.46,
           [(-4.9, .52, 1.53, 2.57, True), (HALL_X, 2.24, .23, 2.59, True),
            (-.13, .45, 1.53, 2.57, True)], plaster, trim, glass)
    for x in (-5.62, .52):
        box("Street entry return", (x, -4.14, 1.82), (.24, .56, 3.30), plaster)
    for x in (4.68, 8.36):
        box("Office bay return", (x, 4.28, 1.86), (.24, .80, 3.38), plaster)

    for side in (-1, 1):
        x = side * (HALF_LENGTH - .12)
        box("End wall", (x, 0, 2.00), (.24, 7.76, 3.66), plaster)
        gable_wall("End gable", -HALF_LENGTH if side < 0 else HALF_LENGTH - .24,
                   -HALF_LENGTH + .24 if side < 0 else HALF_LENGTH,
                   0, HALF_DEPTH, RIDGE, True, plaster)
        panel_opening(0, side * HALF_LENGTH, 4.91, .84, .47, 2, trim, glass, False)
    for y in (-1.20, .15, 1.50):
        panel_opening(y, -HALF_LENGTH, 2.06, .94, 1.86, 2, trim, glass, False)
    panel_opening(1.2, HALF_LENGTH, 1.62, .75, .56, 2, trim, glass, False)

    gable_wall("Waiting room street gable", 4.22, -STREET_FRONT - .016, HALL_X, 3.19,
               HALL_RIDGE, False, plaster)
    gable_wall("Waiting room platform gable", -3.864, -3.66, HALL_X, 3.19,
               HALL_RIDGE, False, plaster)
    gable_wall("Office gable", .016 - OFFICE_FRONT, -4.50, OFFICE_X, 1.96,
               OFFICE_RIDGE, False, plaster)
    panel_opening(HALL_X, 3.88, 4.07, 1.69, .73, 2, trim, glass)
    panel_opening(HALL_X, STREET_FRONT, 5.67, .48, .77, 2, trim, glass)
    for y, z in ((3.92, 5.21), (STREET_FRONT - .04, 4.8)):
        box("Plain station plaque", (HALL_X, y, z), (1.52, .055, .53), trim)
    for x in (5.32, 7.72):
        box("Office sash mullion", (x, OFFICE_FRONT - .036, 1.87),
            (.079, .12, 1.43), trim)
    box("Office window sill", (OFFICE_X, OFFICE_FRONT, 1.15), (3.7, .20, .09), trim)
    box("Office sash cross rail", (OFFICE_X, OFFICE_FRONT - .034, 2.03),
        (3.53, .11, .055), trim)

    roof("Lengthwise main roof", -11.08, 11.08, 0, 4.32,
         EAVE, RIDGE, True, tile, trim)
    roof("Steep waiting room cross roof", -4.25, 4.76, HALL_X, 3.58,
         EAVE, HALL_RIDGE, False, tile, trim)
    roof("Small office cross roof", -5.13, -1.85, OFFICE_X, 2.32,
         EAVE, OFFICE_RIDGE, False, tile, trim)
    for x, y, z in ((-6.4, .75, 6.39), (8.77, -.54, 6.17)):
        box("Rendered chimney", (x, y, z - .6), (.47, .52, 1.20), plaster)
        box("Chimney cap", (x, y, z), (.56, .61, .09), trim)

    canopy("Platform canopy", -10.98, 4.52, 3.64, 5.94, 3.61, 3.06, tile, trim)
    canopy("Street doorway hood", -5.28, .16, -4.31, -5.44, 3.31, 3.04, tile, trim)
    canopy("Service end hood", 8.65, 10.81, 3.84, 4.77, 3.18, 2.98, tile, trim)
    for x in (-10.55, -4.53, 1.48):
        box("Platform canopy post", (x, 5.76, 1.59), (.14, .14, 2.85), timber)
        box("Platform post shoe", (x, 5.76, .13), (.29, .28, .26), stone)
        for dx in (-.52, .52):
            bar("Forked longitudinal canopy brace", (x, 5.76, 2.39),
                (x + dx, 5.76, 2.99), .10, timber)
        bar("Transverse canopy brace", (x, 5.76, 2.42), (x, 5.15, 3.16), .10, timber)
    for x in (-5.08, -.02):
        bar("Street hood wall brace", (x, STREET_FRONT, 2.70), (x, -5.16, 3.02), .10, timber)
    for x in (8.93, 10.50):
        bar("Service hood wall brace", (x, 3.88, 2.61), (x, 4.53, 2.99), .10, timber)
    box("Platform door landing", (HALL_X, 4.65, .10), (3.16, 1.54, .20), stone)
    box("Street door landing", (HALL_X, -5.08, .075), (3.4, 1.26, .15), stone)

    # Blender -Y exports to glTF +Z. Reverse the resulting winding before batching.
    for obj in scene.objects:
        obj.location.y *= -1
        obj.scale.y *= -1
        obj.rotation_euler.x *= -1
        obj.rotation_euler.z *= -1
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    for mat in (plaster, base, stone, tile, trim, glass, timber):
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
    points = [obj.matrix_world @ vert.co for obj in scene.objects for vert in obj.data.vertices]
    low = tuple(min(p[i] for p in points) for i in range(3))
    high = tuple(max(p[i] for p in points) for i in range(3))
    assert abs(low[2]) < 1e-5 and 7.0 <= high[2] < 7.05
    print(f"Reimported Blender bounds {low} to {high}", flush=True)

    for x, y, expected in ((HALL_X, -4.53, HALL_RIDGE), (HALL_X, 4.05, HALL_RIDGE),
                           (9.7, 0, RIDGE), (OFFICE_X, 4.95, OFFICE_RIDGE)):
        hit, loc, *_ = scene.ray_cast(depsgraph, (x, -y, 9), (0, 0, -1))
        assert hit and abs(loc.z - expected) < .06, (x, y, loc)
    for x, height, material_name in ((6.0, 1.68, "Grey green window glass"),
                                     (4.67, 1.68, "Warm off white render")):
        hit, loc, _, _, obj, _ = scene.ray_cast(depsgraph, (x, -8, height), (0, 1, 0))
        assert hit and -4.75 < loc.y < -4.52 and obj.name == material_name, (loc, obj)
    for post in (-10.55, -4.53, 1.48):
        for dx, height in ((0, 2.70), (-.26, 2.69), (.26, 2.69)):
            hit, loc, _, _, obj, _ = scene.ray_cast(
                depsgraph, (post + dx, -8, height), (0, 1, 0))
            assert hit and -5.84 < loc.y < -5.59 and obj.name == "Weathered canopy timber", (loc, obj)
    print("Main and cross-ridge silhouette, projecting office and canopy supports passed", flush=True)

    box("Review ground", (0, 0, -.11), (150, 150, .2),
        material("Review ground", (.24, .20, .16)))
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs[0].default_value = (.63, .73, .85, 1)
    background.inputs[1].default_value = .48
    bpy.ops.object.light_add(type="SUN", rotation=(.38, -.55, -.62))
    sun = bpy.context.object
    sun.data.energy = 2.5
    sun.data.angle = .12
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, position, target, lens in (
        ("platform", (-.8, -26, 3.2), (0, -.4, 3.1), 29),
        ("street-roof", (8, 24, 14), (0, 0, 2.85), 36),
        ("office-and-canopy", (12, -15, 3.4), (3.0, -4.4, 2.55), 32),
    ):
        sun.rotation_euler.x = -.55 if label == "street-roof" else .55
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

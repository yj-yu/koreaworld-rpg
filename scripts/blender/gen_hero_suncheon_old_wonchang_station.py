"""Build the former Wonchang Station exterior and review the exported GLB."""
from pathlib import Path
import sys
from math import copysign

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_wonju_sillim_station import bar, box, facade, material, mesh, wedge


ROOT = Path(__file__).resolve().parents[2]
ASSET = "suncheon-old-wonchang-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALL_RIDGE = 4.77
OFFICE_RIDGE = 4.10
ANNEX_RIDGE = 3.92


def hip(name, left, right, front, back, eave, ridge, ridge_ends, roof, fascia):
    """Close the four roof slopes and add raised seams that end at the hips."""
    a, b, c, d = corners = [
        Vector((left, front, eave)), Vector((right, front, eave)),
        Vector((right, back, eave)), Vector((left, back, eave)),
    ]
    box(name + " soffit lining", ((left + right) / 2, (front + back) / 2, eave - .09),
        (right - left - .08, back - front - .08, .09), fascia)
    mid = (front + back) / 2
    p, q = (Vector((x, mid, ridge)) for x in ridge_ends)
    for start, end, top in ((a, b, (p, q)), (b, c, (q,)),
                            (c, d, (q, p)), (d, a, (p,))):
        verts = [start, end, *reversed(top)]
        n = len(verts)
        bottom = [v - Vector((0, 0, .09)) for v in verts]
        faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
        faces.extend((i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n))
        mesh(name, verts + bottom, faces, roof)
        count = round((end - start).length / .53)
        for i in range(1, count):
            fraction = i / count
            foot = start.lerp(end, fraction)
            if len(top) == 2:
                # Seams run straight upslope in plan until they reach the hip or ridge.
                x = foot.x
                tip = p.lerp(q, min(1, max(0, (x - p.x) / (q.x - p.x))))
                if x < p.x or x > q.x:
                    corner = start if abs(start.x - x) < abs(end.x - x) else end
                    tip = corner.lerp(tip, (x - corner.x) / (tip.x - corner.x))
            else:
                tip = top[0]
                corner = start if fraction < .5 else end
                tip = corner.lerp(tip, min(fraction, 1 - fraction) * 2)
            bar("Standing roof seam", foot, tip, .026, roof)
        drop = Vector((0, 0, .075))
        bar("Metal eave edge", start - drop, end - drop, .10, fascia)
    for corner, tip in zip(corners, (p, q, q, p)):
        bar("Hip flashing", corner, tip, .065, roof)
    bar("Ridge flashing", p, q, .075, roof)


def side_wall(name, x, front, back, height, openings, plaster, trim, glass):
    """Turn the same recessed facade construction onto the short elevation."""
    before = set(bpy.context.scene.objects)
    # Offset hidden corner overlaps to keep perpendicular wall pieces from sharing faces.
    facade(name, front + .003, back - .003, x - copysign(.003, x),
           height, openings, plaster, trim, glass)
    swap = Matrix(((0, 1, 0), (1, 0, 0), (0, 0, 1))).to_4x4()
    for obj in set(bpy.context.scene.objects) - before:
        obj.matrix_world = swap @ obj.matrix_world


def shed(name, left, right, edge, inner, low, high, roof, trim):
    section = [(edge, low - .12), (inner, high - .12), (inner, high), (edge, low)]
    if edge > inner:
        section.reverse()
    wedge(name, section, left, right, True, roof)
    box(name + " fascia", ((left + right) / 2, edge, low - .10),
        (right - left, .11, .18), trim)
    for i in range(1, round((right - left) / .52)):
        x = left + .52 * i
        bar("Shed standing seam", (x, edge, low), (x, inner, high), .026, roof)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    plaster = material("Off white cement render", (.74, .73, .69))
    base = material("Pale foundation and thresholds", (.52, .52, .47))
    roof = material("Grey standing seam metal", (.22, .26, .27), .42, .27)
    trim = material("Faded blue painted joinery", (.26, .45, .49))
    glass = material("Recessed grey glazing", (.067, .12, .135), .29)
    pipe = material("Dull metal rainwater fittings", (.33, .32, .26), .57)

    # Blender -Y is the forecourt. The trackside elevation reverses the apparent hall order.
    for center, size in (
        ((0, 0, .09), (14.4, 6.8, .18)),
        ((-4, -3.825, .09), (6.4, .85, .18)),
        ((5.15, -4.175, .09), (4.1, 1.55, .18)),
        ((3.525, 3.76, .09), (3.25, .72, .18)),
        ((-5.2, -4.64, .075), (2.65, .78, .15)),
    ):
        box("Footing and entry threshold", center, size, base)

    def wall(label, left, right, y, height, openings=()):
        facade(label, left, right, y, height, openings, plaster, trim, glass)

    wall("Waiting room forecourt", -7.2, -.8, -4.25, 3.78,
         [(-5.18, 1.77, .18, 2.55, True), (-2.55, 1.35, .93, 2.53, True)])
    wall("Recessed forecourt office", -.8, 3.1, -3.4, 3.12,
         [(1.15, 1.58, .93, 2.27, True)])
    wall("Forecourt annex", 3.1, 7.2, -4.95, 3.02,
         [(5.9, .89, .98, 2.29, True)])
    wall("Trackside hall", -7.2, -.8, 3.4, 3.78,
         [(-5.4, 1.58, .18, 2.56, True), (-2.65, 1.5, .91, 2.40, True)])
    wall("Trackside office door", -.8, 1.9, 3.4, 3.12,
         [(.55, 1.47, .18, 2.40, True)])
    wall("Trackside projecting sash", 1.9, 5.15, 4.12, 2.72,
         [(3.525, 2.94, .92, 2.29, True)])
    wall("Trackside office end", 5.15, 7.2, 3.4, 3.12,
         [(6.14, .82, .18, 2.26, False)])
    for x, front, back, height, openings in (
        (-7.2, -4.25, 3.4, 3.78, [(-1.05, 2.8, 1.03, 2.58, True)]),
        (7.2, -4.95, 3.4, 3.07, [(-2.4, 1.53, 1.07, 2.34, True),
                                       (.56, 1.49, 1.99, 2.51, True)]),
        (-.8, -4.25, -3.4, 3.77, []),
        (3.1, -4.95, -3.4, 2.99, [(-4.20, 1.1, .93, 2.28, True)]),
        (1.9, 3.4, 4.12, 2.72, [(3.77, .54, .92, 2.29, False)]),
        (5.15, 3.4, 4.12, 2.72, [(3.77, .54, .92, 2.29, False)]),
    ):
        side_wall("End wall or sash return", x, front, back, height, openings, plaster, trim, glass)

    for x in (2.79, 4.26):
        box("Trackside sash subdivision", (x, 4.121, 1.605), (.055, .08, 1.37), trim)
    box("Trackside sash meeting rail", (3.525, 4.125, 1.53), (2.94, .08, .055), trim)
    box("Trackside sash sill", (3.525, 4.13, .91), (3.05, .16, .08), trim)
    for x, y in ((-5.18, -4.25), (-5.4, 3.4), (.55, 3.4)):
        box("Painted door kick panel", (x, y, .47), (1.36, .085, .56), trim)

    hip("Waiting room hip", -7.69, -.29, -4.70, 3.86, 3.87, HALL_RIDGE,
        (-5.02, -2.94), roof, pipe)
    hip("Lower office hip", -1.48, 7.64, -3.85, 3.99, 3.22, OFFICE_RIDGE,
        (1.32, 4.80), roof, pipe)
    hip("Projecting forecourt annex hip", 2.72, 7.67, -5.38, -1.59, 3.12, ANNEX_RIDGE,
        (4.41, 5.98), roof, pipe)
    shed("Waiting room platform canopy", -7.85, -.37, 4.90, 3.39, 2.99, 3.64, roof, trim)
    shed("Office platform hood", -.80, 7.60, 4.47, 3.38, 2.78, 3.18, roof, trim)
    shed("Forecourt entrance hood", -6.45, -3.87, -5.16, -4.23, 2.79, 2.98, roof, trim)

    for x in (-7.35, -3.91, -.65):
        box("Trackside canopy post", (x, 4.67, 1.49), (.13, .15, 2.74), trim)
        box("Trackside post base", (x, 4.67, .10), (.20, .21, .20), base)
        bar("Trackside canopy timber return", (x, 4.67, 2.26), (x, 3.94, 3.06), .105, trim)
    for x in (-6.29, -4.02):
        bar("Forecourt hood diagonal brace", (x, -4.26, 2.40), (x, -5.02, 2.75), .105, trim)
    box("Blank station nameboard", (-5.18, -4.77, 3.34), (2.20, .10, .82), plaster)
    for x, y, z in ((-4.89, .04, 4.74), (3.44, .21, 4.08)):
        box("Roof vent", (x, y, z + .14), (.23, .23, .36), pipe)
        box("Vent cap", (x, y, z + .34), (.36, .35, .13), pipe)
    for x, outer, wall_y, height in (
        (-7.02, -4.7, -4.29, 3.75), (-1.35, -4.7, -4.29, 3.75),
        (3.34, -5.38, -4.99, 3.01), (7.04, -5.38, -4.99, 3.01),
    ):
        box("Vertical downpipe", (x, wall_y, height / 2 - .08), (.075, .075, height - .20), pipe)
        bar("Upper downpipe elbow", (x, wall_y, height - .18), (x, outer, height), .075, pipe)

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    for mat in (plaster, base, roof, trim, glass, pipe):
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

    def hit(origin, direction):
        found, point, _, _, obj, _ = scene.ray_cast(depsgraph, origin, direction)
        assert found, origin
        return point, obj.name

    points = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    low = tuple(min(p[i] for p in points) for i in range(3))
    high = tuple(max(p[i] for p in points) for i in range(3))
    assert abs(low[2]) < 1e-5 and 5.13 < high[2] < 5.17, (low, high)
    for x, y, height in ((-4, -.42, HALL_RIDGE), (1.8, .07, OFFICE_RIDGE),
                         (5.3, -3.485, ANNEX_RIDGE)):
        point, _ = hit((x, y, 8), (0, 0, -1))
        assert abs(point.z - height) < .06, point
    for x, z, depth, name in (
        (3.15, 1.70, 4.05, "Recessed grey glazing"),
        (3.15, .67, 4.12, "Off white cement render"),
        (6.88, .67, 3.40, "Off white cement render"),
        (-3.91, 1.77, 4.74, "Faded blue painted joinery"),
    ):
        point, actual = hit((x, 8, z), (0, -1, 0))
        assert abs(point.y - depth) < .06 and actual == name, (point, actual)
    point, actual = hit((.4, 3.77, 1.68), (1, 0, 0))
    assert abs(point.x - 1.7795) < .01 and actual == "Recessed grey glazing", (point, actual)
    print(f"Reimported bounds {low} to {high}. Three roof ridges, canopy post and sash projection passed.", flush=True)

    box("Review ground", (0, 0, -.11), (100, 100, .2),
        material("Review ground", (.25, .24, .21)))
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (.68, .76, .86, 1)
    bg.inputs[1].default_value = .48
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2.3
    sun.data.angle = .12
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
        ("forecourt", (-4.8, -21, 4.6), (0, -.4, 2.15), 34, .55),
        ("trackside", (2.6, 23, 3.7), (0, .5, 2.18), 37, -.55),
        ("sash-bay", (10.3, 12.7, 3.25), (3.55, 3.3, 1.64), 44, -.55),
    ):
        sun.rotation_euler = (sun_x, -.42, -.31)
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

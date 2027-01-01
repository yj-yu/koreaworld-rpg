"""Build Geungnakgang Station's exterior and check the reimported GLB."""
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_wonju_sillim_station import box, facade, gable, material, mesh, wedge

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gwangju-geungnakgang-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALF_LENGTH = 8.4
HALF_DEPTH = 2.45
PORCH_END = -4.10
PORCH_BACK = 1.77
RIDGE = 4.10
CANOPY_EDGE = 3.79
POST_DEPTH = 3.53


def corrugations(name, left, right, lower, upper, roof):
    """Give the sheet ribs shallow flat-topped profiles along the fall."""
    vertices = []
    faces = []
    count = round((right - left) / .17)
    for index in range(count):
        x = left + (index + .5) * (right - left) / count
        offset = len(vertices)
        for y, z in (lower, upper):
            for dx, dz in ((-.039, 0), (-.018, .022), (.018, .022), (.039, 0)):
                vertices.append((x + dx, y, z + dz))
        for i in range(3):
            face = (offset + i, offset + i + 1, offset + i + 5, offset + i + 4)
            faces.append(face if upper[0] > lower[0] else face[::-1])
    mesh(name, vertices, faces, roof)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    wall = material("Off-white painted block", (.78, .77, .68))
    footing = material("Grey threshold concrete", (.35, .34, .30))
    roof = material("Green grey corrugated roofing", (.11, .19, .16), .71)
    trim = material("Pale painted fascia and frames", (.66, .69, .65))
    glass = material("Recessed grey glazing", (.062, .098, .104), .32)
    yellow = material("Yellow porch posts", (.75, .51, .032))

    h, d = HALF_LENGTH, HALF_DEPTH
    box("Station footing", (0, (PORCH_BACK - d) / 2, .09),
        (2 * h, PORCH_BACK + d, .18), footing)
    box("Footing under platform offices", ((h + PORCH_END) / 2, (PORCH_BACK + d) / 2, .09),
        (h - PORCH_END, d - PORCH_BACK, .18), footing)
    box("Porch landing", ((-h + PORCH_END) / 2, 2.72, .08),
        (h + PORCH_END, 1.90, .16), footing)
    box("Street threshold", (-6.14, -2.70, .09), (3.30, .62, .18), footing)

    def elevation(name, a, b, y, openings):
        facade(name, a, b, y, 3.00, openings, wall, trim, glass)

    elevation("Platform waiting room in the recess", -h, PORCH_END, PORCH_BACK,
              [(-6.15, 1.50, .18, 2.45, True)])
    elevation("Platform offices", PORCH_END, h, d,
              [(-3.10, .96, .86, 2.25, True), (.64, 2.24, .91, 2.32, True),
               (4.26, 1.52, .86, 2.31, True), (6.53, .91, .18, 2.34, True)])
    elevation("Street side", -h, h, -d,
              [(-6.14, 1.62, .18, 2.43, True), (-1.27, 1.32, 1.10, 2.26, True),
               (3.44, 1.06, 1.16, 2.26, True), (6.23, .96, 1.16, 2.26, True)])

    for x, front, openings in (
        (-h, PORCH_BACK - .24, []),
        (h, d - .24, [(-.7, 1.48, .89, 2.35, True)]),
    ):
        before = set(scene.objects)
        elevation("Gable end wall", -d + .24, front, x, openings)
        swap = Matrix(((0, 1, 0), (1, 0, 0), (0, 0, 1))).to_4x4()
        for part in set(scene.objects) - before:
            part.matrix_world = swap @ part.matrix_world

    box("Office wall return inside porch", (PORCH_END + .12, 1.99, 1.59),
        (.24, .44, 2.82), wall)
    gable("Low longitudinal gable", -8.74, 8.74, (-2.77, 2.77), 3.10, RIDGE, True,
          roof, trim, wall)
    for y in (-2.77, 2.77):
        corrugations("Gable sheet ribs", -8.68, 8.68, (y, 3.10), (0, RIDGE), roof)
        box("Main eave trim", (0, y, 3.045), (17.48, .095, .15), trim)
    box("Ridge flashing", (0, 0, RIDGE + .025), (17.49, .20, .08), roof)

    # The platform eave is a separate shallow roof. Its two yellow columns
    # stand only at the waiting-room porch while the office frontage is clear.
    wedge("Platform lean-to", [(2.37, 2.94), (CANOPY_EDGE, 2.53),
                              (CANOPY_EDGE, 2.65), (2.37, 3.06)],
          -8.82, 8.82, True, roof)
    corrugations("Lean-to sheet ribs", -8.75, 8.75, (CANOPY_EDGE, 2.65), (2.37, 3.06), roof)
    box("Platform fascia", (0, CANOPY_EDGE, 2.575), (17.65, .12, .16), trim)
    box("Platform gutter", (0, CANOPY_EDGE + .055, 2.60), (17.67, .09, .06), trim)
    box("Porch header", (-6.15, POST_DEPTH, 2.61), (4.29, .15, .16), trim)
    for x in (-8.02, -4.47):
        box("Yellow porch post", (x, POST_DEPTH, 1.37), (.105, .105, 2.42), yellow)
        box("Post foot", (x, POST_DEPTH, .20), (.19, .19, .08), footing)
    box("Blank ridge signboard", (-5.63, .15, 4.31), (1.72, .13, .56), trim)
    for x in (-6.29, -4.98):
        box("Ridge sign mount", (x, .15, 4.14), (.065, .11, .20), trim)

    # Elevation stations above read left to right in the platform photo.
    # Blender's +Y approach camera sees world +X on the left.
    reflect_x = Matrix.Diagonal((-1, 1, 1, 1))
    for part in scene.objects:
        local = part.matrix_world
        part.data.transform(local.inverted() @ reflect_x @ local)
        part.data.flip_normals()

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = next(iter(scene.objects))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    for mat in (wall, footing, roof, trim, glass, yellow):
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

    def check(origin, ray, axis, value, name):
        found, hit, _, _, part, _ = scene.ray_cast(depsgraph, origin, ray)
        assert found and abs(hit[axis] - value) < .035 and part.name == name, (origin, hit, part)

    for x in (-7.0, 0.5, 7.0):
        check((x, 0, 6), (0, 0, -1), 2, RIDGE + .065, "Green grey corrugated roofing")
        check((x, 3.34, 6), (0, 0, -1), 2, 2.79, "Green grey corrugated roofing")
    for x in (8.02, 4.47):
        check((x, 6, 1.20), (0, -1, 0), 1, POST_DEPTH + .0525, "Yellow porch posts")
    check((6.39, 6, 1.25), (0, -1, 0), 1, PORCH_BACK - .0725, "Recessed grey glazing")
    check((2.00, 6, 1.25), (0, -1, 0), 1, HALF_DEPTH, "Off-white painted block")
    points = [obj.matrix_world @ vertex.co for obj in scene.objects for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < 1e-5
    print("GLB reimport checks passed for ridge, lean-to, porch posts, recess and footing.", flush=True)

    box("Review ground", (0, 0, -.11), (100, 100, .2),
        material("Neutral review ground", (.24, .23, .21)))
    scene.world = bpy.data.worlds.new("Review sky")
    bg = scene.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (.70, .77, .85, 1)
    bg.inputs[1].default_value = .55
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.rotation_euler = (.55, -.50, -.30)
    bpy.context.object.data.energy = 2.0
    bpy.context.object.data.angle = .12
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 590
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, position, target, lens in (
        ("platform", (-1.7, 26.5, 3.7), (0, 1.4, 2.17), 41),
        ("porch", (9.7, 9.0, 2.25), (5.15, 2.10, 1.69), 28),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

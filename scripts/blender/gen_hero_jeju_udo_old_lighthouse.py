"""Model the 1919 Udo brick light tower. Pass --review to verify the export."""
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uljin_jukbyeon_lighthouse import bar, box, material, profile

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jeju-udo-old-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 6.90


def roundwork(name, rings, mat, sides=48, loop=False):
    obj = profile(name, [(z, radius * cos(pi / sides)) for z, radius in rings],
                  mat, sides=sides, loop=loop)
    for face in obj.data.polygons:
        face.use_smooth = abs(face.normal.z) < .98
    return obj


def arch_band(name, inner, outer, face, mat):
    # The lunette is blind. Its projecting trim has a closed half-ring section.
    count = 25
    vertices = [
        (radius * cos(pi * i / (count - 1)), y,
         2.36 + radius * sin(pi * i / (count - 1)))
        for radius, y in ((inner, face), (outer, face),
                          (outer, -.85), (inner, -.85))
        for i in range(count)
    ]
    faces = []
    for ring in range(4):
        a, b = ring * count, (ring + 1) % 4 * count
        for i in range(count - 1):
            faces.append((a + i, a + i + 1, b + i + 1, b + i))
    faces.extend(((0, count, 2 * count, 3 * count),
                  (4 * count - 1, 3 * count - 1, 2 * count - 1, count - 1)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], [tuple(reversed(face)) for face in faces])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)


def entrance(shaft, paint, door, glass):
    cutter = box("Door opening cutter", (0, -1.28, 1.13), (.91, .78, 2.10))
    bpy.context.view_layer.objects.active = shaft
    cut = shaft.modifiers.new("Recessed entrance", "BOOLEAN")
    cut.object = cutter
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(cutter, do_unlink=True)

    box("Door leaf", (0, -.915, .97), (.90, .04, 1.78), door)
    box("Dark transom", (0, -.93, 2.01), (.75, .055, .25), glass)
    for x in (-.525, .525):
        box("Molded pilaster", (x, -1.105, 1.13), (.17, .33, 2.14), paint)
        box("Pilaster foot", (x, -1.12, .17), (.23, .38, .18), paint)
        box("Pilaster capital", (x, -1.125, 2.15), (.24, .38, .18), paint)
    for z, width, depth, thickness in (
        (2.23, 1.34, .40, .11), (2.31, 1.46, .50, .09), (2.375, 1.50, .55, .055),
    ):
        box("Entrance cornice", (0, -1.06, z), (width, depth, thickness), paint)
    arch_band("Outer lunette molding", .59, .65, -1.225, paint)
    arch_band("Inner lunette molding", .535, .562, -1.17, paint)
    box("Raised keystone", (0, -1.16, 2.98), (.145, .23, .24), paint)
    box("Entrance threshold", (0, -1.16, .07), (1.06, .47, .14), paint)
    for z in (.34, .87, 1.48, 1.83):
        box("Door panel rail", (0, -.949, z), (.81, .025, .045), door)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    paint = material("White painted masonry", (.82, .82, .77), .72)
    metal = material("White painted iron", (.72, .74, .71), .53)
    door = material("Door paint", (.66, .69, .68), .65)
    glass = material("Dark lantern glazing", (.077, .126, .149), .24)

    # Blender -Y is the entrance-facing direction, glTF +Z on export.
    shaft = roundwork("Brick shaft", [(0, 1.22), (.13, 1.22), (.18, 1.17),
                                      (3.82, 1.09), (4.13, 1.09)], paint)
    entrance(shaft, paint, door, glass)
    roundwork("Projecting gallery cornice",
              [(3.84, 1.09), (3.91, 1.16), (4.02, 1.17), (4.10, 1.48),
               (4.19, 1.59), (4.33, 1.59), (4.38, 1.55)], paint)
    for i in range(24):
        a = i * pi / 12
        bracket = box("Gallery corbel", (1.125 * cos(a), 1.125 * sin(a), 3.985),
                      (.19, .11, .15), paint)
        bracket.rotation_euler.z = a

    roundwork("Lantern sill", [(4.36, 1.02), (4.74, 1.02), (4.87, .95),
                              (4.94, .89)], paint)
    roundwork("Lantern glazing", [(4.91, .838), (5.95, .838)], glass)
    for i in range(10):
        a = i * pi / 5
        x, y = .84 * cos(a), .84 * sin(a)
        bar("Lantern mullion", (x, y, 4.90), (x, y, 5.97), .035, .035, metal)
    for z in (4.55, 4.79):
        roundwork("Gallery rail", [(z, 1.49), (z, 1.53), (z + .035, 1.53),
                                  (z + .035, 1.49)], metal, loop=True)
    for i in range(24):
        a = (i + .5) * pi / 12
        x, y = 1.51 * cos(a), 1.51 * sin(a)
        bar("Gallery upright", (x, y, 4.36), (x, y, 4.81), .026, .026, metal)
    roundwork("Bell-shaped lantern cap and finial",
              [(5.91, .94), (5.98, .96), (6.05, .94), (6.13, .80),
               (6.22, .63), (6.34, .43), (6.46, .25), (6.50, .21),
               (6.55, .18), (6.60, .11), (6.65, .16), (6.73, .15),
               (6.79, .08), (6.83, .032), (HEIGHT, .019)], paint)
    roundwork("Weather vane spindle", [(HEIGHT, .018), (7.47, .018)], metal, 8)
    for direction in (-1, 1):
        bar("Weather vane arm", (0, 0, 7.11), (direction * .31, 0, 7.11),
            .026, .026, metal)
    bar("Weather vane pointer", (-.20, 0, 7.32), (.19, 0, 7.32), .029, .026, metal)
    for z in (7.27, 7.37):
        bar("Pointer tip", (-.20, 0, 7.32), (-.10, 0, z), .023, .023, metal)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = "Former Udo light tower"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              export_yup=True, export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - 7.47) < .001

    def check(origin, direction, axis, expected):
        found, point, *_ = scene.ray_cast(depsgraph, origin, direction)
        assert found and abs(point[axis] - expected) < .025, (origin, point, expected)

    check((1.40, 0, 5), (0, 0, -1), 2, 4.38)  # Gallery overhang
    check((3, 0, 3.1), (-1, 0, 0), 0, 1.11)  # Shaft
    check((3, 0, 5.3), (-1, 0, 0), 0, .838)  # Lantern
    check((0, -3, 1.24), (0, 1, 0), 1, -.935)  # Inset door
    check((.525, -3, 1.24), (0, 1, 0), 1, -1.27)  # Jamb
    check((0, -3, 2.36), (0, 1, 0), 1, -1.335)  # Cornice
    check((.39, -3, 2.84), (0, 1, 0), 1, -1.225)  # Lunette molding
    check((0, -3, 2.98), (0, 1, 0), 1, -1.275)  # Keystone
    print("Reimport verified the tower silhouette and molded entrance.", flush=True)

    box("Review ground", (0, 0, -.052), (100, 100, .10),
        material("Slate review ground", (.23, .24, .23), .82))
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs[0].default_value = (.48, .62, .82, 1)
    background.inputs[1].default_value = .55
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.rotation_euler = (.53, -.71, -.22)
    bpy.context.object.data.energy = 2.2
    bpy.context.object.data.angle = .09
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 720
    scene.render.resolution_y = 850
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for label, position, target, lens in (
        ("approach", (3.8, -13, 2.05), (0, 0, 3.70), 55),
        ("entrance", (-2.2, -5.75, 1.85), (0, -.98, 1.62), 48),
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

"""Build and review the post-2011 Taeha lighthouse tower on Ulleungdo."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uljin_jukbyeon_lighthouse import box, material, profile


ROOT = Path(__file__).resolve().parents[2]
ASSET = "ulleung-taeha-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 20.0
SHAFT_RADIUS = 2.12
SHAFT_TOP = 12.78
GALLERY_STEPS = (
    (12.90, 2.33), (13.23, 2.59), (13.56, 2.86),
    (13.89, 3.13), (14.22, 3.40),
)
PORTHOLES = (1.43, 5.10, 9.84)


def build():
    white = material("White painted concrete and metal", (0.80, 0.81, 0.78), 0.68)
    glass = material("Blue green lantern glazing", (0.20, 0.31, 0.32), 0.27)
    dark = material("Recessed shaft glazing", (0.036, 0.052, 0.055), 0.39)

    shaft = profile("Cylindrical shaft", [(0, SHAFT_RADIUS), (SHAFT_TOP, SHAFT_RADIUS)],
                    white, sides=64)
    for face in shaft.data.polygons:
        face.use_smooth = len(face.vertices) == 4

    # Blender -Y marks the photographed porthole elevation, glTF +Z.
    for z in PORTHOLES:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=32, radius=0.29, depth=0.68, location=(0, -2.14, z),
            rotation=(pi / 2, 0, 0),
        )
        cutter = bpy.context.object
        bpy.context.view_layer.objects.active = shaft
        modifier = shaft.modifiers.new("Round window reveal", "BOOLEAN")
        modifier.object = cutter
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        bpy.data.objects.remove(cutter, do_unlink=True)
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=32, radius=0.289, depth=0.05, location=(0, -1.84, z),
            rotation=(pi / 2, 0, 0),
        )
        bpy.context.object.name = "Recessed porthole glazing"
        bpy.context.object.data.materials.append(dark)

    # Short inner risers and wide projecting courses form the stacked soffit.
    corbels = [(SHAFT_TOP, SHAFT_RADIUS)]
    inner_radius = SHAFT_RADIUS
    for z, radius in GALLERY_STEPS:
        corbels.extend(((z - 0.017, inner_radius), (z, radius),
                        (z + 0.12, radius), (z + 0.16, radius - 0.045)))
        inner_radius = radius - 0.045
    corbels.extend(((14.62, 3.55), (14.90, 3.55), (15.02, 3.43)))
    profile("Five annular corbel courses and gallery slab", corbels, white, sides=64)

    for side in range(20):
        angle = side * pi / 10
        upright = box("Gallery railing upright",
                      (3.28 * sin(angle), -3.28 * cos(angle), 15.40),
                      (0.073, 0.085, 0.80), white)
        upright.rotation_euler.z = angle
    for z in (15.31, 15.78):
        profile("Open gallery rail",
                [(z, 3.23), (z, 3.33), (z + 0.07, 3.33), (z + 0.07, 3.23)],
                white, sides=64, loop=True)

    profile("Lantern sill", [(14.95, 1.82), (16.03, 1.82), (16.15, 1.71)],
            white, sides=48)
    profile("Lantern glazing", [(16.10, 1.69), (18.0, 1.69)], glass, sides=48)
    for side in range(12):
        angle = side * pi / 6
        post = box("Lantern mullion", (1.71 * sin(angle), -1.71 * cos(angle), 17.06),
                   (0.075, 0.09, 1.87), white)
        post.rotation_euler.z = angle
    dome = profile("Domed lantern cap and finial",
                   [(17.94, 1.85), (18.14, 1.85), (18.34, 1.76), (18.58, 1.60),
                    (18.85, 1.34), (19.08, 1.02), (19.26, 0.65), (19.37, 0.33),
                    (19.41, 0.23), (19.64, 0.23), (19.71, 0.12), (HEIGHT, 0.025)],
                   white, sides=48)
    for face in dome.data.polygons:
        face.use_smooth = len(face.vertices) == 4

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = "Taeha lighthouse tower"


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    points = [obj.matrix_world @ vertex.co for obj in scene.objects
              if obj.type == "MESH" for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < 0.001
    assert abs(max(p.z for p in points) - HEIGHT) < 0.001
    for axis in (0, 1):
        assert abs(max(p[axis] for p in points) - 3.55) < 0.001
        assert abs(min(p[axis] for p in points) + 3.55) < 0.001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def reach(angle, z, offset=0):
        radial = Vector((sin(angle), -cos(angle), 0))
        tangent = Vector((cos(angle), sin(angle), 0))
        origin = 5 * radial + offset * tangent + Vector((0, 0, z))
        hit, point, *_ = scene.ray_cast(depsgraph, origin, -radial)
        assert hit, (angle, z, offset)
        return point.dot(radial)

    for side in range(8):
        angle = side * pi / 4
        assert abs(reach(angle, 11) - SHAFT_RADIUS) < 0.001
        for z, radius in GALLERY_STEPS:
            assert abs(reach(angle, z + 0.06) - radius) < 0.001
        assert abs(reach(angle, 14.8) - 3.55) < 0.001
    for z in PORTHOLES:
        assert abs(reach(0, z) - 1.865) < 0.002
        assert reach(0, z, 0.40) > 2.07
    print("Verified base, overall height, gallery diameter, 40 corbel samples, "
          "and all three recessed portholes on the exported GLB.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (
        0.46, 0.56, 0.68, 1)
    bpy.ops.object.light_add(type="SUN", location=(-10, -8, 24))
    light = bpy.context.object
    light.data.energy = 2.0
    light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.01))
    bpy.context.object.data.materials.append(
        material("Review ground", (0.25, 0.28, 0.27), 0.95))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (10, -43, 4), (0, 0, 9.9), 22.3),
        ("gallery-soffit", (7, -23, 7), (0, 0, 14.8), 11.4),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()

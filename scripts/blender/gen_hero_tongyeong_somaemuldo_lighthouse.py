"""Somaemuldo Light. Run blender -b --python-exit-code 1 -P this_file."""
import math
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from gen_hero_jeju_biyangdo_lighthouse import box, lathe, material, subtract

ID = "tongyeong-somaemuldo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
PORTS = (3.32, 5.20, 7.08)


def ring(radius, tube, z, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=tube,
                                    major_segments=80, minor_segments=8, location=(0, 0, z))
    obj = bpy.context.object
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def rail(radius, z, count, mat, double=False):
    for i in range(count):
        a = i * math.tau / count
        lathe("Stanchion", [(z-.02, .021), (z+.44, .021)], mat,
              (radius*math.sin(a), -radius*math.cos(a)), 10)
    ring(radius, .033, z+.44, mat)
    if double:
        ring(radius, .023, z+.37, mat)


def build():
    white = material("Marine white", (.81, .82, .79), .82)
    steel = material("Enamel rail", (.61, .65, .66), .38, .28)
    pane = material("Smoked glazing", (.045, .092, .12), .19, .35)
    red = material("Oxide red cap", (.56, .028, .023), .45, .12)
    lathe("Round footing", [(0, 2.05), (1.24, 2.05), (1.26, 2.19),
          (1.46, 2.19), (1.49, 2.48), (1.94, 2.48), (1.97, 2.45)], white, sides=96)
    rail(2.39, 1.97, 28, steel, True)
    shaft = lathe("Tapered tower", [(1.96, 1.062), (8.04, .87)], white, sides=96)
    # Blind circular reveals. The panes close the cuts behind the curved wall.
    for z in PORTS:
        r = 1.062 - .192*(z-1.96)/6.08
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.208, depth=.52,
                                            location=(0, -r, z), rotation=(math.pi/2, 0, 0))
        subtract(shaft, bpy.context.object)
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.21, depth=.03,
                                            location=(0, .154-r, z), rotation=(math.pi/2, 0, 0))
        bpy.context.object.data.materials.append(pane)
        rim = ring(.19, .016, 0, steel)
        rim.rotation_euler.x = math.pi/2
        rim.location = (0, .124-r, z)
    for face in shaft.data.polygons:
        face.use_smooth = abs(face.normal.z) < .06 and abs(face.normal.y) < .9999
    lathe("Stepped corbels and upper gallery", [(8.02, .87), (8.04, 1.05),
          (8.09, 1.08), (8.67, 1.08), (8.69, 1.24), (8.74, 1.27),
          (9.24, 1.27), (9.25, 1.98), (9.78, 1.98), (9.81, 1.95)], white, sides=96)
    rail(1.91, 9.81, 22, steel)
    lathe("Lantern sill", [(9.8, .95), (10.32, .95), (10.36, .98), (10.42, .98)], white)
    lathe("Lantern panes", [(10.41, .90), (11.43, .90)], pane, sides=12)
    for i in range(12):
        a = math.tau*i/12
        post = box("Glazing bar", (.9*math.sin(a), -.9*math.cos(a), 10.92), (.06, .065, 1.05), steel)
        post.rotation_euler.z = a
    lathe("Ventilated dome", [(11.4, .95), (11.46, 1.00), (11.52, 1.00),
          (11.56, .94), (11.75, .88), (11.94, .75), (12.12, .54), (12.29, .23),
          (12.36, .19), (12.4, .24), (12.58, .24), (12.68, .18), (12.74, .07)], red)
    for z in (12.41, 12.48, 12.55):
        ring(.24, .018, z, red)
    lathe("Finial", [(12.73, .031), (13, .018)], steel, sides=12)
    for i in range(6):
        a = i*math.tau/6
        arm = box("Crown tine", (.08*math.sin(a), -.08*math.cos(a), 12.9), (.014, .22, .014), steel)
        arm.rotation_euler = (-.55, 0, a)
    # Keep the cast horizontal soffits flat against the cylindrical fascias.
    for obj in bpy.context.scene.objects:
        if obj.name in {"Round footing", "Stepped corbels and upper gallery",
                        "Lantern sill", "Ventilated dome", "Tapered tower"}:
            for face in obj.data.polygons:
                if abs(face.normal.z) > .96:
                    face.use_smooth = False
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    subprocess.run(["node", "scripts/watermark-assets.mjs", "--file", str(GLB)], cwd=ROOT, check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def depth(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -4, z), (0, 1, 0))
        assert hit
        return -point.y

    for z, radius in [(1.7, 2.48), (2.7, 1.039), (7.7, .881), (8.3, 1.08),
                      (9, 1.27), (9.5, 1.98), (10.31, .95), (11.5, 1)]:
        assert abs(depth(0, z)-radius) < .005, z
    for z in PORTS:
        for sign in (-1, 1):
            assert .10 < depth(sign*.22, z)-depth(sign*.16, z) < .13
            assert .12 < depth(0, z+sign*.22)-depth(0, z+sign*.16) < .16
    print("Eight silhouette sections and twelve port edge pairs passed")
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review backdrop")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.23, 0.31, 0.42, 1)
    background.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.49, -0.57, -0.40))
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = 0.12
    scene.view_settings.exposure = 0.55
    scene.render.resolution_x = 720
    scene.render.resolution_y = 880
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for suffix, eye, target, lens in (
        ("island", (20, -40, 7), (0, 0, 6.5), 102),
        ("trail", (-12, -15, -2.6), (0, 0, 7.0), 52),
        ("crown", (4, -8, 6.3), (0, 0, 8.9), 36),
    ):
        scene.camera.location = eye
        scene.camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    review()

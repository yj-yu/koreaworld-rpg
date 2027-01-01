"""Baekyado, Yeosu. Run from Blender with -b --python-exit-code 1 -P."""
import math
from pathlib import Path
import subprocess
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from gen_hero_jeju_biyangdo_lighthouse import box, lathe, material, mesh, subtract

ID = "yeosu-baekyado-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
PORTS = [1.65 + i * 3.64 for i in range(5)]


def build():
    wall = material("Ivory concrete", (.81, .79, .73), .81)
    trim = material("White enamel", (.85, .86, .84), .49)
    steel = material("Stainless", (.29, .32, .33), .36, .6)
    seam = material("Gaskets", (.042, .057, .062), .56)
    blue = material("Port glass", (.079, .17, .195), .22, .29)
    pane = material("Lantern glass", (.19, .29, .32), .2, .34)

    shaft = lathe("Concrete drum", [(0, 2.08), (17.86, 2.08)], wall, sides=96)
    for z in PORTS:
        def disk(name, near, far, radius, mat):
            obj = lathe(name, [(near, radius), (far, radius)], mat, sides=48)
            obj.rotation_euler.x = math.pi / 2
            obj.location.z = z
            return obj

        subtract(shaft, disk("Reveal", 1.82, 2.2, .54, wall))
        disk("Recessed liner", 1.81, 1.95, .541, steel)
        disk("Seal", 1.945, 1.966, .505, seam)
        disk("Round light", 1.963, 1.974, .477, blue)

    for z in (3.56, 7.38, 11.20, 15.02):
        subtract(shaft, box("Recess", (2, 0, z), (.46, .72, 1.64), wall))
        box("Sash", (1.85, 0, z), (.18, .72, 1.64), steel)
        box("Weather strip", (1.94, 0, z), (.02, .66, 1.58), seam)
        box("Stair light", (1.95, 0, z), (.015, .61, 1.53), blue)
        box("Sill", (1.99, 0, z-.813), (.22, .75, .035), trim)

    # Boolean reveals share vertices with the drum. Keep the shell normals radial
    # and the recessed jambs independent of the exterior shading.
    data = shaft.data
    normals = [None] * len(data.loops)
    for face in data.polygons:
        points = [data.vertices[v].co for v in face.vertices]
        exterior = abs(face.normal.z) < .001 and all(p.xy.length > 2.078 for p in points)
        face.use_smooth = exterior
        for index, point in zip(face.loop_indices, points):
            normals[index] = point.xy.to_3d().normalized() if exterior else face.normal.copy()
    data.normals_split_custom_set(normals)

    # Four concentric steps visible under the cantilever from the lower path.
    for i in range(4):
        z, r = 17.85 + .125*i, 2.2 + .125*i
        lathe("Corbel", [(z, r-.035), (z+.035, r), (z+.128, r)], wall)
    lathe("Gallery", [(18.35, 3.42), (18.40, 3.49), (18.53, 3.49),
                      (18.55, 3.45), (18.59, 3.45), (18.61, 3.49),
                      (18.82, 3.49)], trim, sides=96)
    lathe("Lantern base", [(18.81, 2.07), (19.52, 2.07), (19.57, 2.11)], wall)
    lathe("Lantern", [(19.56, 2.02), (21.42, 2.02)], pane)
    for z in (19.56, 21.35):
        lathe("Glazing bar", [(z, 2.055), (z+.08, 2.055)], seam)
    for i in range(16):
        a = i*math.tau/16
        lathe("Mullion", [(19.58, .032), (21.39, .032)], steel,
              (2.02*math.cos(a), 2.02*math.sin(a)), 10)

    # Inclined circular crown, rising toward the porthole face.
    vertices = []
    for level, r in [(0, 2.1), (1, 2.1), (1, 2.025), (2, 2.025)]:
        for i in range(96):
            a = math.tau*i/96
            x, y = r*math.cos(a), r*math.sin(a)
            vertices.append((x, y, [21.42, 23.05-.45*y, 21.51][level]))
    faces = [tuple(range(96)), tuple(range(288, 384))]
    for j in (0, 96, 192):
        for i in range(96):
            k = (i+1) % 96
            faces.append((j+i, j+k, j+k+96, j+i+96))
    hood = mesh("Raked hood", vertices, faces, trim)
    for face in hood.data.polygons[2:98]:
        face.use_smooth = True
    lathe("Air terminal", [(21.5, .038), (24.72, .024)], steel, (0, -1.94), 12)
    for i in range(96):
        a = math.tau*i/96
        r = .033 if i % 6 == 0 else .016
        lathe("Baluster", [(18.8, r), (19.86, r)], steel,
              (3.34*math.cos(a), 3.34*math.sin(a)), 8)
    for z, radius in [(18.94, .022), (19.86, .044)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=3.34, minor_radius=radius,
                                        major_segments=96, minor_segments=8, location=(0, 0, z))
        bpy.context.object.data.materials.append(steel)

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

    def depth(x, z, side=False):
        origin, direction = ((10, x, z), (-1, 0, 0)) if side else ((x, -10, z), (0, 1, 0))
        hit, p, *_ = scene.ray_cast(depsgraph, origin, direction)
        assert hit, (x, z)
        return p.x if side else -p.y

    for z in PORTS:
        assert abs(depth(0, z)-1.974) < .002
        for sign in (-1, 1):
            assert abs(depth(0, z+sign*.49)-1.966) < .002
            assert abs(depth(0, z+sign*.56)-2.08) < .002
    for z in (3.56, 7.38, 11.20, 15.02):
        assert abs(depth(0, z, True)-1.9575) < .002
    for z, r in [(17.7, 2.08), (17.91, 2.2), (18.04, 2.325), (18.16, 2.45),
                 (18.29, 2.575), (18.7, 3.49), (20.6, 2.02), (23.85, 2.1)]:
        assert abs(depth(0, z)-r) < .04, (z, depth(0, z))
    print("Profile and opening checks passed")
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 10
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review backdrop")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.23, 0.31, 0.42, 1)
    background.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.88, -0.41, 0.09))
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = 0.12
    scene.view_settings.exposure = 0.55
    floor = material("Review floor", (0.22, 0.25, 0.29), 0.97)
    ground = box("Review ground", (0, 0, -0.05), (200, 200, 0.10), floor)
    scene.render.resolution_x = 720
    scene.render.resolution_y = 880
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for suffix, eye, target, lens in (
        ("approach", (20, -32, 1.6), (0, 0, 12), 46),
        ("ports", (0, -12, -1.25), (0, 0, 9.8), 29),
        ("gallery", (7, -13, 13.5), (0, 0, 20.5), 42),
    ):
        ground.hide_render = suffix == "ports"
        scene.camera.location = eye
        scene.camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    review()

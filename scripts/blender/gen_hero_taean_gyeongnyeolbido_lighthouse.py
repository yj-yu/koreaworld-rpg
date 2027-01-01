"""Bukgyeongnyeolbido, meters. Run Blender -b --python-exit-code 1 -P this_file."""
import math
from pathlib import Path
import subprocess
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from gen_hero_jeju_biyangdo_lighthouse import box, lathe, material, mesh, subtract

ROOT = Path(__file__).resolve().parents[2]
ID = "taean-gyeongnyeolbido-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"


def ring(radius, z, tube, mat):
    bpy.ops.mesh.primitive_torus_add(major_segments=72, minor_segments=8,
                                    major_radius=radius, minor_radius=tube, location=(0, 0, z))
    obj = bpy.context.object
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True


def posts(radius, bottom, top, count, thickness, mat):
    for i in range(count):
        a = math.tau*i/count
        lathe("Upright", [(bottom, thickness), (top, thickness)], mat,
              (radius*math.sin(a), -radius*math.cos(a)), sides=8)


def shaft(white, steel, dark):
    tower = lathe("Gyeongnyeolbido", [(0, 2.90), (.29, 2.90), (.36, 2.85),
                  (.36, 2.25), (.42, 2.21), (10.32, 1.68), (10.37, 1.71),
                  (10.43, 1.87), (10.52, 1.90), (10.52, 2.80), (10.56, 2.85),
                  (10.81, 2.85), (10.84, 2.81)], white, sides=96)
    # A continuous barrel reveal ends at a square-headed door under a blind arch.
    outline = [(-.56, .35), (.56, .35)] + [
        (.56*math.cos(i*math.pi/24), 2.51+.56*math.sin(i*math.pi/24)) for i in range(25)]
    n = len(outline)
    subtract(tower, mesh("Arch cut", [(x, y, z) for y in (-2.5, -1.63) for x, z in outline],
             [tuple(range(n)), tuple(range(n, 2*n))] +
             [(i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n)], white))
    box("Door", (0, -1.66, 1.36), (.97, .065, 2), dark, .015)
    for x in (-.49, .49):
        box("Stop", (x, -1.70, 1.38), (.05, .07, 2.04), steel)
    box("Head", (0, -1.70, 2.39), (1.03, .07, .05), steel)
    box("Pull", (.35, -1.72, 1.33), (.035, .06, .22), steel, .008)
    for i in range(2):
        box("Step", (0, -3.30+.31*i, .06*(i+1)), (1.42, .43, .12*(i+1)), white, .012)
    for x in (-.75, .75):
        mesh("Cheek", [(x+dx, y, z) for dx in (-.09, .09)
              for y, z in [(-3.53, 0), (-2.02, 0), (-2.02, .73), (-3.53, .22)]],
             [(0, 1, 2, 3), (4, 5, 6, 7)] +
             [(i, (i+1)%4, (i+1)%4+4, i+4) for i in range(4)], white)
    for z, depth in [(5.21, 1.70), (9.05, 1.50)]:
        subtract(tower, box("Port cut", (0, -depth-.45, z), (.42, .90, .62), white))
        box("Port", (0, -depth-.02, z), (.408, .045, .61), dark)
        for x in (-.188, .188):
            box("Frame", (x, -depth-.06, z), (.033, .05, .61), steel)
        for dz in (-.284, .284):
            box("Frame", (0, -depth-.06, z+dz), (.39, .05, .04), steel)
    # Split shading at the opening lips and horizontal ledges. Otherwise the
    # port reveals pull the tapered wall normals into long vertical streaks.
    bm = bmesh.new()
    bm.from_mesh(tower.data)
    for edge in bm.edges:
        edge.smooth = edge.calc_face_angle(0) < .45
    bm.to_mesh(tower.data)
    bm.free()
    return tower


def lantern(white, steel, dark):
    # The lower rail runs halfway up the closely spaced vertical bars.
    posts(2.74, 10.83, 11.92, 96, .015, steel)
    for z in (11.35, 11.92):
        ring(2.74, z, .029, steel)
    lathe("Lantern drum", [(10.83, 1.71), (11.79, 1.71), (11.88, 1.87),
          (11.94, 1.91), (12.02, 1.91), (12.02, 1.46), (12.15, 1.46),
          (12.21, 1.40)], white)
    posts(1.85, 12, 12.32, 24, .023, steel)
    ring(1.85, 12.32, .029, steel)
    posts(1.403, 12.17, 14.08, 16, .043, white)
    glass = material("Lantern glazing", (.19, .36, .42), .18, .12)
    glass.node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value = .28
    glass.surface_render_method = 'BLENDED'
    glass.use_backface_culling = True
    lathe("Glazing", [(12.20, 1.396), (14.07, 1.396)], glass, sides=16)
    lathe("Pedestal", [(12.19, .40), (12.32, .4), (12.36, .18), (12.59, .18),
          (12.60, .45), (12.68, .45)], steel)
    lathe("Lens", [(12.68, .30), (12.87, .41), (13.22, .43), (13.47, .34),
          (13.6, .17)], dark, sides=32)
    for i in range(9):
        ring(.425-.12*((i-4)/5)**2, 12.78+.085*i, .024, steel)
    lathe("Cap", [(14.04, 1.53), (14.13, 1.55), (14.18, 1.49),
          (14.57, 1.39), (14.76, 1.30), (14.97, 1.10), (15.15, .84),
          (15.30, .53), (15.32, .42), (15.39, .42), (15.44, .22),
          (15.67, .16), (15.76, .24), (15.92, .26), (16.06, .19), (16.15, .07)], white)
    ring(1.48, 14.19, .039, steel)
    posts(1.30, 14.74, 14.94, 20, .018, steel)
    ring(1.30, 14.94, .028, steel)
    lathe("Finial", [(16.10, .06), (16.22, .064), (16.31, .14), (16.40, .13),
          (16.48, .05), (16.82, .04), (16.83, .021), (17.2, .021)], steel, sides=20)
    # Ladder is offset from the window axis in the summit approach.
    for x in (-.91, -.57):
        box("Stile", (x, -1.94, 12.91), (.041, .045, 4.16), steel)
    for i in range(14):
        box("Rung", (-.74, -1.94, 11.04+.29*i), (.36, .044, .034), steel)
    for z in (11.12, 14.18):
        for x in (-.91, -.57):
            box("Stay", (x, -1.52, z), (.043, .86, .043), steel)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    white = material("Painted concrete", (.82, .80, .74), .79)
    steel = material("Weathered metal", (.48, .50, .46), .41, .48)
    dark = material("Blue grey", (.048, .082, .093), .26, .31)
    tower = shaft(white, steel, dark)
    lantern(white, steel, dark)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = tower
    bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    subprocess.run(["node", "scripts/watermark-assets.mjs", "--file", str(GLB)], cwd=ROOT, check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def depth(x, z):
        hit, p, *_ = scene.ray_cast(graph, (x, -5, z), (0, 1, 0))
        assert hit, (x, z)
        return -p.y

    assert abs(depth(.60, .32) - math.sqrt((2.90-.03*.05/.07)**2-.60**2)) < .002
    radius = 2.21 - (1.5-.42)*.53/9.90
    assert abs(depth(.66, 1.5) - math.sqrt(radius**2-.66**2)) < .002
    assert abs(depth(0, 1.5)-1.6925) < .001
    for x in (-.45, 0, .45):
        crown = 2.51+math.sqrt(.56**2-x**2)
        assert abs(depth(x, crown-.025)-1.63) < .001
        assert depth(x, crown+.025) > 1.99
    for z in (5.21, 9.05):
        assert depth(.25, z)-depth(0, z) > .15
    assert depth(0, 4) > depth(0, 8) > depth(0, 10)
    assert abs(depth(0, 10.65)-2.85) < .001
    assert abs(depth(0, 17.19)-.021) < .001
    assert not scene.ray_cast(graph, (0, -5, 17.21), (0, 1, 0))[0]
    for i in range(14):
        hit, p, *_ = scene.ray_cast(graph, (-.74, -2.2, 11.04+.29*i), (0, 1, 0))
        assert hit and abs(p.y+1.962) < .001
    print("Profile, ports, arch and ladder passed")
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review backdrop")
    if not scene.world.use_nodes:
        scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.23, 0.31, 0.42, 1)
    background.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", rotation=(0.49, -0.57, -0.40))
    bpy.context.object.data.energy = 2.4
    bpy.context.object.data.angle = 0.12
    scene.view_settings.exposure = 0.55
    floor = material("Review floor", (0.22, 0.25, 0.29), 0.97)
    box("Review ground", (0, 0, -0.05), (200, 200, 0.10), floor)
    scene.render.resolution_x = 720
    scene.render.resolution_y = 880
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for suffix, eye, target, lens in (
        ("approach", (-6, -22, 1.6), (0, 0, 8.0), 40),
        ("entrance", (2.65, -7.7, 1.55), (0, -2, 1.65), 48),
        ("gallery", (1.2, -13, 6.3), (0, 0, 13.4), 54),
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

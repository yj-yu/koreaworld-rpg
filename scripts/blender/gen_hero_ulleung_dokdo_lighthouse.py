"""Dokdo Lighthouse exterior. Blender -b -P this_file -- --review"""
from math import cos, sin, pi
from pathlib import Path
import sys

import bpy
from mathutils import Euler, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uljin_jukbyeon_lighthouse import bar, box, material, profile, recess

ROOT = Path(__file__).resolve().parents[2]
ASSET = "ulleung-dokdo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"


def build():
    wall = material("White concrete", (.78, .79, .77), .84)
    trim = material("Edge trim", (.53, .58, .59), .58)
    metal = material("Steel", (.23, .27, .29), .4)
    glass = material("Shaded windows", (.042, .075, .098), .29)
    panes = material("Lantern panes", (.105, .22, .26), .22)

    def window(x, y, z, side=0, w=1.08, h=1.17):
        # The rotated side frames face out from the long walls.
        def part(dx, out, dz, width, depth, height, mat):
            center = (x+side*out, y+dx, z+dz) if side else (x+dx, y-out, z+dz)
            size = (depth, width, height) if side else (width, depth, height)
            box("Sash", center, size, mat)
        part(0, .016, 0, w, .04, h, glass)
        for i in (-1, 0, 1):
            part(i*w/2, .047, 0, .047, .06, h, trim)
            part(0, .046, i*h/2, w+.05, .06, .045, trim)
        part(0, .075, -h/2-.032, w+.14, .18, .065, wall)

    shaft = profile("Round tower", [(0, 1.69), (10.66, 1.69), (10.85, 1.79),
                    (11.05, 2.33), (11.1, 2.48), (11.46, 2.48)], wall, 48)
    # Cut the offset doorway on a radial plane before cutting the front windows.
    angle = pi/8
    recess(shaft, "Entrance", 1.09, .42, 2.56, -1.36, glass)
    shaft.rotation_euler.z = angle
    bpy.ops.object.select_all(action="DESELECT")
    shaft.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    for z in (4.05, 7.86):
        recess(shaft, "Tower reveal", 1.02, z-.65, z+.65, -1.49, glass)
        window(0, -1.5, z, w=.94, h=1.22)
    box("Canopy", (0, -2.04, 2.65), (1.64, 1.28, .13), wall)
    for i in range(3):
        depth = 1.31-.29*i
        box("Threshold", (0, -1.35-depth/2, .075*(i+1)), (1.5, depth, .15*(i+1)), trim)
    for obj in bpy.context.scene.objects:
        if obj.name.startswith(("Entrance", "Threshold", "Canopy")):
            obj.location.rotate(Euler((0, 0, angle)))
            obj.rotation_euler.z = angle

    profile("Gallery lip", [(11.4, 2.5), (11.49, 2.5)], trim, 48)
    for z in (11.62, 11.91, 12.2, 12.49):
        profile("Guard hoop", [(z, 2.42), (z+.036, 2.42),
                (z+.036, 2.38), (z, 2.38)], metal, 48, True)
    for i in range(16):
        a = i*pi/8
        box("Stanchion", (2.4*cos(a), 2.4*sin(a), 12), (.066, .066, 1.06), metal)
    profile("Lantern curb", [(11.48, 1.54), (11.98, 1.54), (12.04, 1.59)], wall, 32)
    profile("Light room", [(12.04, 1.51), (13.05, 1.51)], panes, 16)
    for i in range(16):
        a = (i+.5)*pi/8
        box("Mullion", (1.54*cos(a), 1.54*sin(a), 12.54), (.069, .069, 1.04), metal)
    for z in (12.04, 12.92):
        profile("Lantern rim", [(z, 1.59), (z+.09, 1.59)], metal, 32)
    profile("Dome", [(13, 1.68), (13.12, 1.68), (13.16, 1.53)] +
            [(13.16+1.15*sin(i*pi/16), 1.53*cos(i*pi/16)) for i in range(1, 8)], wall, 48)
    profile("Vent", [(14.25, .33), (14.36, .33), (14.4, .22),
            (14.68, .22), (14.73, .29), (14.84, .10), (15, .04)], trim, 24)

    # The end wall intersects the shaft. Keep both long eaves cantilevered.
    box("Station", (0, 5.85, 4.52), (8.2, 11.7, 9.04), wall)
    box("Roof deck", (0, 5.85, 9.16), (10.7, 12.1, .28), wall)
    box("End parapet", (0, .07, 9.79), (8.2, .21, 1.01), wall)
    window(-2.51, 0, 5.89)
    for s in (-1, 1):
        for z, positions in ((3.32, (1.42, 4.94, 6.62, 10.25)), (6.88, (5.53, 9.57))):
            for y in positions:
                window(s*4.1, y, z, s)
        for y in (2.13, 6.06, 9.99):
            window(s*4.1, y, .48, s, 2.97, .68)
            bar("Knee brace", (s*4.08, y, 8.04), (s*5.2, y, 9.04), .135, .14, trim)
        box("Fascia", (s*5.26, 5.85, 9.43), (.18, 12.1, .35), wall)
        for i in range(11):
            box("Deck upright", (s*5.22, -.16+1.2*i, 9.92), (.045, .045, .79), metal)
        for z in (9.77, 10.02, 10.31):
            box("Deck rail", (s*5.22, 5.84, z), (.035, 12.06, .035), metal)
    for y in (2.91, 8.79):
        for s in (-1, 1):
            bar("Roof plane", (0, y, 11.07), (0, y+s*2.77, 9.44), 8.96, .105, glass)
            for x in (-4.5, 4.5):
                bar("Rake", (x, y, 11.1), (x, y+s*2.79, 9.44), .075, .105, metal)
                bar("Tie", (x, y, 9.65), (x, y+s*2.46, 9.65), .07, .075, metal)
        box("Ridge", (0, y, 11.09), (9.12, .13, .09), metal)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = ASSET


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    def front(x, z):
        hit, p, *_ = scene.ray_cast(graph, Vector((x, -20, z)), Vector((0, 1, 0)))
        assert hit, (x, z)
        return -p.y

    for z, depth in ((6, 1.69), (11.25, 2.48), (12.6, 1.51), (13.08, 1.68), (14.5, .22)):
        assert abs(front(0, z)-depth) < .005
    for z in (4.05, 7.86):
        assert front(.21, z+.22) < 1.55
    for z in (11.62, 11.91, 12.2, 12.49):
        assert front(.19, z+.018) > 2.38
        assert front(.19, z+.12) < 1.6
    for y, expected in ((2.91, 11.135), (5.85, 9.3), (8.79, 11.135)):
        hit, p, *_ = scene.ray_cast(graph, Vector((0, y, 20)), Vector((0, 0, -1)))
        assert hit and abs(p.z-expected) < .005
    for a in (pi/8-.29, pi/8, pi/8+.29):
        n = Vector((sin(a), -cos(a), 0))
        hit, p, *_ = scene.ray_cast(graph, n*10+Vector((0, 0, 1.7)), -n)
        assert hit and p.dot(n) < 1.46
    print("Verified tower, reveals, open gallery and twin ridges")
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (
        0.29, 0.44, 0.67, 1)
    bpy.ops.object.light_add(type="SUN", location=(-10, -8, 24))
    light = bpy.context.object
    light.data.energy = 2.7
    light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()

    bpy.ops.mesh.primitive_plane_add(size=70, location=(0, 0, -0.01))
    bpy.context.object.data.materials.append(
        material("Review ground", (0.25, 0.28, 0.27), 0.95))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.lens = 40
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (-30, -15, 3.4), (0, 4.6, 7.35), 52),
        ("gallery", (4, -14, 10), (0, 0, 12.4), 57),
        ("end", (1, -26, 2.8), (0, 0, 7.3), 49),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    if "--review-only" in sys.argv:
        review()
        return
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()


if __name__ == "__main__":
    main()

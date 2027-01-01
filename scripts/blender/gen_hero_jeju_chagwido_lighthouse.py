"""Jukdo Light, Chagwido. Run with Blender -b --python-exit-code 1 -P this_file."""
import math
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from gen_hero_jeju_biyangdo_lighthouse import box, curved_strip, lathe, material, mesh, subtract

ID = "jeju-chagwido-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
PITCH = math.tau / 10
SPRING = 2.09


def entrance(tower, white, metal):
    # Cut the reveal through the taper and build a projecting vault around it.
    angles = [math.pi * i / 32 for i in range(33)]
    outline = [(-.55, .10), (.55, .10)] + [
        (.55 * math.cos(a), SPRING + .55 * math.sin(a)) for a in angles]
    n = len(outline)
    cut = mesh("Recess", [(x, y, z) for y in (-1.8, -.84) for x, z in outline],
               [tuple(range(n)), tuple(range(n, 2*n))] +
               [(i, i+n, (i+1)%n+n, (i+1)%n) for i in range(n)], white)
    subtract(tower, cut)
    for face in tower.data.polygons:
        if abs(face.normal.y) > .9999 or abs(face.normal.x) > .9999 or abs(face.normal.z) > .9999:
            face.use_smooth = False
    profile = [(.55, -1.36), (.71, -1.36), (.71, -.81), (.55, -.81)]
    verts = [(r*math.cos(a), y, SPRING+r*math.sin(a)) for a in angles for r, y in profile]
    faces = [(0, 1, 2, 3), (128, 129, 130, 131)]
    for k in range(0, 128, 4):
        for i in range(4):
            j = (i+1)%4
            faces.append((k+i, k+j, k+j+4, k+i+4))
    mesh("Vault", verts, faces, white)
    for s in (-1, 1):
        box("Jamb", (s*.64, -1.07, 1.09), (.19, .56, 2.04), white, .012)
        box("Impost", (s*.71, -1.09, 2.15), (.32, .56, .15), white, .009)
        box("Door stop", (s*.445, -.87, 1.04), (.045, .07, 1.87), white, .005)
    box("Sill", (0, -1.12, .06), (1.88, .78, .12), white, .015)
    box("Lintel", (0, -.87, 1.97), (.94, .07, .045), white)
    leaf = box("Leaf", (0, -.86, 1.03), (.833, .046, 1.82), white, .006)
    for z in (.38, 1.66):
        box("Hinge", (.42, -.91, z), (.04, .035, .12), metal)
    # Shallow circular plate and central boss left of the vent axis.
    plate = lathe("Door fitting", [(0, .061), (.013, .061), (.02, .053),
                                  (.02, .019), (.034, .016)], white, sides=24)
    plate.rotation_euler.x = math.pi / 2
    plate.location = (-.235, -.882, .94)
    subtract(leaf, box("Vent reveal", (0, -.86, .435), (.31, .10, .22), white))
    for i in range(5):
        box("Painted louver", (0, -.876, .345+i*.045), (.314, .048, .012), white).rotation_euler.x = .61


def crown(white):
    def arc(start, width, bottom, top, radius=1.11):
        steps = math.ceil(100 * width / math.tau)
        curved_strip("Pierced parapet", [start + width*i/steps for i in range(steps+1)],
                     [(.965, bottom), (radius, bottom), (radius, top), (.965, top)], white)

    for low, high, radius in [(4.51, 4.55, 1.11), (4.81, 4.87, 1.11), (4.87, 5, 1.13)]:
        for a in (0, math.pi):
            arc(a, math.pi, low, high, radius)
    for i in range(10):
        # The upper lights are smaller, with narrow slots over the lower piers.
        a = i * PITCH
        arc(a-.12, .24, 4.25, 4.51)
        for s in (-1, 1):
            arc(a + s*.145 - .085, .17, 4.55, 4.81)
        arc(a+.23, PITCH-.46, 4.55, 4.65)


def equipment(metal, panel, white):
    def rod(a, b, radius):
        delta = Vector(b)-Vector(a)
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=radius, depth=delta.length,
                                            location=(Vector(a)+Vector(b))/2)
        obj = bpy.context.object
        obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
        obj.data.materials.append(metal)

    # Rectangular frame overhangs the circular parapet. The optic is off axis.
    corners = [(1.51, 0, 5.015), (0, 1.51, 5.015), (-1.51, 0, 5.015), (0, -1.51, 5.015)]
    for i, corner in enumerate(corners):
        rod(corner, corners[i-1], .022)
        rod(corner, (.57, 0, 5.76), .008)
    for s in (-1, 1):
        rod((-1, s*.51, 5.015), (1, s*.51, 5.015), .018)
        for t in (-1, 1):
            rod((.57+s*.25, t*.25, 4.24), (.57+s*.14, t*.14, 5.76), .017)
    for t in (-1, 1):
        rod((-.21, t*.51, 5.015), (.57, t*.51, 5.76), .026)
        rod((.57, t*.51, 5.76), (.83, t*.51, 5.02), .021)
    box("Solar collector", (.18, 0, 5.405), (1.09, 1.04, .038), panel).rotation_euler.y = -.763
    for i in range(-3, 4):
        box("Cell divider", (.164, i*.135, 5.421), (1.08, .005, .008), metal).rotation_euler.y = -.763
    box("Lamp seat", (.57, 0, 5.77), (.36, .39, .04), metal)
    lathe("Pedestal", [(5.79, .05), (5.91, .07), (5.93, .15), (5.98, .15)], metal, (.57, 0), 32)
    lathe("Optic", [(5.98, .115), (6.20, .115), (6.23, .09)], white, (.57, 0), 32)
    for z in (6.02, 6.13, 6.2):
        lathe("Lens band", [(z, .119), (z+.014, .119)], metal, (.57, 0), 32)
    rod((.2, .72, 4.24), (.2, .72, 6.91), .026)
    rod((.2, .72, 6.9), (.2, .72, 7.19), .012)
    for i in range(16):
        a = math.tau*i/16
        rod((.2, .72, 7.18), (.2+.14*math.sin(a), .72+.14*math.cos(a), 7.18+.12*math.sin(3*a)), .003)


def build():
    white = material("Lime white coating", (.78, .77, .72), .84)
    metal = material("Weathered alloy", (.32, .32, .30), .51, .4)
    panel = material("Blue black cells", (.053, .093, .15), .32)
    tower = lathe("Jukdo Light", [
        (0, 1.29), (.05, 1.29), (.65, 1.25), (.67, 1.28), (.72, 1.29),
        (.76, 1.26), (.77, 1.21), (3.51, 1.00), (3.54, 1.035), (3.58, 1.04),
        (3.61, 1.005), (3.65, 1.045), (3.69, 1.035), (3.72, 1.01),
        (3.94, 1.035), (4.035, 1.11), (4.055, 1.11), (4.25, 1.11)], white, sides=100)
    entrance(tower, white, metal)
    crown(white)
    equipment(metal, panel, white)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = tower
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

    assert .88 < depth(0, 1.3) < .89
    for i in range(5):
        z = .345 + i*.045
        assert .897 < depth(0, z-.010) < .901
        if i < 4:
            assert .839 < depth(0, z+.0225) < .841
        assert abs(depth(.16, z)-.883) < .001
    for dx, dz in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
        assert abs(depth(-.235+.045*dx, .94+.045*dz)-.902) < .001
        assert abs(depth(-.235+.065*dx, .94+.065*dz)-.883) < .001
    assert abs(depth(-.235, .94)-.916) < .001
    assert min(depth(s*.64, 1.3) for s in (-1, 1)) > 1.34
    assert depth(0, 2.60) < .85 and depth(0, 2.71) > 1.35
    assert depth(0, 3.44) < depth(0, 4.12) < depth(0, 4.94)
    for i in range(10):
        for offset, z, solid in [(0, 4.38, True), (.31, 4.38, False), (0, 4.72, False),
                                 (.15, 4.72, True), (.31, 4.60, True), (.31, 4.72, False)]:
            a = i*PITCH + offset
            v = Vector((math.sin(a), -math.cos(a), 0))
            origin = 1.2*v + Vector((0, 0, z))
            assert scene.ray_cast(depsgraph, origin, -v, distance=.25)[0] == solid, (i, z, offset)
    print("Louvers, plate, door, arch, silhouette and 60 parapet rays passed")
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
    floor = material("Review floor", (0.22, 0.25, 0.29), 0.97)
    box("Review ground", (0, 0, -0.05), (200, 200, 0.10), floor)
    scene.render.resolution_x = 720
    scene.render.resolution_y = 880
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for suffix, eye, target, lens in (
        ("door-after", (.52, -3.45, .85), (0, -.9, .72), 65),
        ("trail", (.38, -11.8, 1.5), (0, 0, 3.52), 49),
        ("crown", (3.4, -4.1, 3.5), (0, 0, 4.92), 51),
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

"""Maldo Lighthouse. Run Blender in background with -P this_file -- --review."""
from math import cos, sin, pi, tan
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uljin_jukbyeon_lighthouse import bar, box, material, profile

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gunsan-maldo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALF = tan(pi / 8)


def local(angle, x, r, z):
    return (x*cos(angle) + r*sin(angle), x*sin(angle) - r*cos(angle), z)


def block(angle, x, r, z, w, d, h, mat):
    box("Trim", local(angle, x, r, z), (w, d, h), mat).rotation_euler.z = angle


def surface(name, verts, faces, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)


def panel(angle, radius, left, right, bottom, top, wall, glass, window=None):
    """Fit eight wall sectors around a recessed octagonal light on a sloping plane."""
    def point(x, z, inset=0):
        return local(angle, x*radius(z), radius(z)-inset, z)

    if not window:
        surface("Panel", [point(left, bottom), point(right, bottom),
                          point(right, top), point(left, top)], [(0, 1, 2, 3)], wall)
        return
    z, size, trim = window
    x = (left+right)/2
    verts = [point(u, v) for u, v in ((right, z), (right, top), (x, top),
             (left, top), (left, z), (left, bottom), (x, bottom), (right, bottom))]
    faces = []
    for width, depth in ((size+.09, 0), (size+.06, -trim), (size, -trim), (size-.04, .16)):
        n = len(verts)
        for i in range(8):
            a = i*pi/4
            verts.append(point(x+width*cos(a)/radius(z), z+width*sin(a), depth))
            j = (i+1) % 8
            faces.append((n-8+i, n-8+j, n+j, n+i))
    surface("Port reveal", verts, faces, wall)
    surface("Port glass", verts[-8:], [tuple(range(8))], glass)


def parapet(r, z, sides, bays, wall, trim):
    pitch = 2*r*tan(pi/sides)/bays
    profile("Coping", [(z+.84, r+.09), (z+1.01, r+.09), (z+1.01, r-.13),
                       (z+.84, r-.13)], wall, sides, True)
    for side in range(sides):
        angle = side*2*pi/sides
        for i in range(bays):
            x = (i-bays/2)*pitch
            if i == 0:
                block(angle-pi/sides, 0, r/cos(pi/sides)+.055, z+.40, .155, .35, 1.36, trim)
            else:
                block(angle, x, r+.055, z+.40, .155, .35, 1.36, trim)
            # Scalloped spaces between projecting ribs and the flat balusters.
            verts = []
            for height, width in ((0, .49), (.205, .49), (.26, .36), (.35, .30),
                                  (.48, .30), (.57, .36), (.625, .49), (.86, .49)):
                for dx, dr in ((-1, .07), (1, .07), (1, -.07), (-1, -.07)):
                    verts.append(local(angle, x+pitch*(.5+dx*width/2), r+dr, z+height))
            faces = [(k+j, k+(j+1)%4, k+4+(j+1)%4, k+4+j)
                     for k in range(0, len(verts)-4, 4) for j in range(4)]
            surface("Waisted baluster", verts, faces, trim)


def shaft_radius(z):
    return 2.78 - (z-4.25)*.046


def build():
    wall = material("White concrete", (.79, .78, .74), .85)
    trim = material("Pale granite", (.49, .47, .43), .83)
    glass = material("Deep blue glass", (.025, .06, .085), .22)
    metal = material("Steel", (.28, .32, .34), .35)
    enamel = material("Enamel", (.89, .9, .88), .38)
    profile("Foot", [(0, 6.55), (.18, 6.55), (.23, 6.45)], trim)
    profile("Terrace", [(4, 6.45), (4.1, 6.59), (4.25, 6.59)], wall)
    profile("String course", [(3.83, 6.46), (3.875, 6.52), (3.97, 6.52), (4, 6.46)], trim)
    for i in range(8):
        a = i*pi/4
        for sign in (-1, 1):
            panel(a, lambda z: 6.45, min(0, sign*HALF), max(0, sign*HALF),
                  .23, 4, wall, glass, (2.5, .35, .095) if i != 7 else None)
        for z, w, d, h in ((1.48, .34, .36, 2.96), (2.97, .5, .52, .17),
                           (3.34, .41, .41, .58)):
            block(a+pi/8, 0, 6.96, z, w, d, h, trim)
        if i != 7:
            block(a, 0, 6.475, 1.425, 5.38, .09, .17, trim)
        else:
            for sign in (-1, 1):
                block(a, sign*2.02, 6.475, 1.425, 1.34, .09, .17, trim)
        if i != 7:
            for x in (-1.78, 0, 1.78):
                block(a, x, 6.46, .73, .46, .065, .43, trim)
            for x in (-.9, .9):
                block(a, x, 6.451, 2.6, .023, .012, 2.32, trim)
            for z in (1.83, 3.19):
                block(a, 0, 6.451, z, 5.3, .012, .024, trim)
        if i in (0, 4):
            for low, high, center in ((4.25, 10, 8.1), (10, 14.3, 12.2), (14.3, 20, 16.5)):
                panel(a, shaft_radius, -HALF, HALF, low, high, wall, glass, (center, .32, 0))
        else:
            panel(a, shaft_radius, -HALF, HALF, 4.25, 20, wall, glass)
    parapet(6.49, 4.25, 8, 7, wall, trim)

    a = -pi/4
    block(a, 0, 7.05, .075, 3.05, 1.46, .15, trim)
    for i in range(3):
        block(a, 0, 6.96-i*.15, .08+.16*i, 2.72, 1.22-.30*i, .16, trim)
    block(a, 0, 6.55, 1.68, 2.18, .09, 2.4, glass)
    for x in (-1.07, 0, 1.07):
        block(a, x, 6.61, 1.68, .055, .085, 2.4, metal)
    for s in (-1, 1):
        jamb = [local(a, s*x+dx, r, z) for x, outer, z in ((1.17, 7.75, .14), (1.65, 7.92, 3.1))
                for dx, r in ((-.12, outer), (.12, outer), (.12, 6.43), (-.12, 6.43))]
        surface("Splayed jamb", jamb, [(i, (i+1)%4, (i+1)%4+4, i+4) for i in range(4)], wall)
    block(a, 0, 7.16, 3.16, 3.65, 1.62, .21, wall)

    profile("Gallery", [(19.94, 2.08), (20.09, 2.48), (20.25, 2.58),
                        (20.25, 2.86), (20.46, 2.86)], wall, 48)
    parapet(2.73, 20.46, 20, 1, wall, trim)
    profile("Watch room", [(20.45, 1.82), (21.52, 1.82), (21.68, 1.63),
                           (21.78, 1.63)], enamel, 32)
    profile("Lantern", [(21.78, 1.43), (23.55, 1.43)], glass, 16)
    for i in range(16):
        block((i+.5)*pi/8, 0, 1.46, 22.66, .058, .067, 1.78, enamel)
    for x in (-.2, .2):
        bar("Stile", (x, -1.83, 20.46), (x, -1.83, 23.54), .034, .034, metal)
        bar("Roof tie", (x, -1.83, 23.54), (x, -1.56, 23.7), .034, .034, metal)
    for i in range(12):
        block(0, 0, 1.84, 20.63+i*.26, .43, .03, .029, metal)
    dome = profile("Dome", [(23.52, 1.66), (23.66, 1.66)] +
                   [(23.66+1.10*sin(i*pi/20), 1.54*cos(i*pi/20)) for i in range(10)]
                   + [(24.77, .22), (24.88, .22), (24.93, .15), (25, .105)], enamel, 40)
    for face in dome.data.polygons:
        face.use_smooth = 23.66 < face.center.z < 24.74
    profile("Spindle", [(25, .027), (26, .015)], metal, 8)
    block(0, 0, 0, 25.56, .78, .036, .033, metal)
    for s in (-1, 1):
        bar("Vane", (-.38, 0, 25.56+s*.125), (-.13, 0, 25.56), .033, .033, metal)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = dome
    bpy.ops.object.join()
    dome.name = ASSET


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    heights = [(obj.matrix_world @ v.co).z for obj in scene.objects
               if obj.type == "MESH" for v in obj.data.vertices]
    assert abs(min(heights)) < .001 and abs(max(heights)-26) < .001

    def depth(angle, x, z):
        normal = Vector(local(angle, 0, 1, 0))
        hit, p, *_ = scene.ray_cast(graph, Vector(local(angle, x, 10, z)), -normal)
        assert hit
        return p.dot(normal)

    for i in range(8):
        for z, r in ((.1, 7.78 if i == 7 else 6.55), (6, 2.6995), (18, 2.1475), (20.36, 2.994 if i % 2 else 2.86),
                     (22.4, 1.43), (23.57, 1.66)):
            assert abs(depth(i*pi/4, 0, z)-r) < .01, (i, z, depth(i*pi/4, 0, z))
    for a in (0, pi):
        for z in (8.1, 12.2, 16.5):
            assert abs(depth(a, .48, z)-depth(a, 0, z)-.16) < .003
    for sides, bays, r, z in ((8, 7, 6.49, 4.25), (20, 1, 2.73, 20.46)):
        pitch = 2*r*tan(pi/sides)/bays
        for i in range(sides):
            for j in range(bays):
                x = (j+.5-bays/2)*pitch
                for offset, h, expected in ((0, .4, True), (.20, .4, False),
                                            (.20, .13, True), (.33, .4, False)):
                    a = i*2*pi/sides
                    ray = Vector(local(a, x+offset*pitch, r+.5, z+h))
                    assert scene.ray_cast(graph, ray, Vector(local(a, 0, -1, 0)),
                                          distance=.9)[0] == expected, (i, j, offset, h)
    print("Verified 48 profile samples, six reveals and 76 parapet bays.")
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
        ("approach", (6.6, -33.4, 1.6), (0, 0, 11.85), 40),
        ("parapet", (4, -13, 2.2), (0, -6.4, 3.28), 33),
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

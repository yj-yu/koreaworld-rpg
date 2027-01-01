"""Old Ulgi light, Ulsan. Blender -b --python-exit-code 1 -P this_file.py"""
from math import cos, sin, pi, tau
from pathlib import Path
import subprocess
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from gen_hero_jeju_biyangdo_lighthouse import box, lathe, material, mesh, subtract

ID = "ulsan-ulgi-old-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"


def octagon(name, profile, mat):
    # Radii to flats. Keep one face perpendicular to the approach.
    obj = lathe(name, [(z, r/cos(pi/8)) for z, r in profile], mat, sides=8)
    obj.rotation_euler.z = pi/8
    for face in obj.data.polygons:
        face.use_smooth = False
    return obj


def rod(a, b, radius, mat, sides=8):
    delta = Vector(b)-Vector(a)
    obj = lathe("Metalwork", [(0, radius), (delta.length, radius)], mat, sides=sides)
    obj.location = a
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()


def gallery(z, radius, metal):
    r = radius/cos(pi/8)
    corners = [Vector((r*cos(a), r*sin(a), z))
               for a in (pi/8+i*pi/4 for i in range(8))]
    for i, a in enumerate(corners):
        b = corners[(i+1) % 8]
        for h in (.115, .91):
            rod(a+Vector((0, 0, h)), b+Vector((0, 0, h)), .016, metal)
        for j in range(12):
            p = a.lerp(b, j/12)
            if j % 4:
                rod(p+Vector((0, 0, .115)), p+Vector((0, 0, .91)), .009, metal)
            else:
                lathe("Stanchion", [(z, .019), (z+.925, .019), (z+.94, .032),
                                    (z+.96, .026), (z+.97, .009)], metal, p.xy, 10)


def vault(name, inner, outer, front, back, mat):
    points = [(r*cos(a), y, 2.28+r*sin(a)) for a in (pi*i/48 for i in range(49))
              for r, y in ((inner, front), (outer, front), (outer, back), (inner, back))]
    faces = [(0, 1, 2, 3), (192, 193, 194, 195)]
    for k in range(0, 192, 4):
        for i in range(4):
            j = (i+1) % 4
            faces.append((k+i, k+j, k+j+4, k+i+4))
    mesh(name, points, faces, mat)


def build():
    plaster = material("Lime white", (.79, .765, .715), .9)
    molding = material("Painted trim", (.91, .89, .84), .68)
    base = material("Plinth", (.57, .545, .505), .94)
    iron = material("Black iron", (.023, .025, .032), .5, .42)
    glass = material("Smoked glazing", (.035, .067, .091), .22, .36)
    alloy = material("Pale metal", (.54, .56, .58), .43, .58)
    shaft = octagon("Battered masonry", [(0, 1.54), (.49, 1.54), (.54, 1.47),
                    (3.53, 1.34), (3.58, 1.39), (3.63, 1.39), (3.65, 1.36),
                    (3.83, 1.51), (3.87, 1.51), (3.89, 1.56), (3.94, 1.56),
                    (3.96, 1.54), (4.16, 1.54)], plaster)
    octagon("Lower gallery", [(4.14, 1.86), (4.24, 1.96), (4.37, 1.96)], molding)
    upper = octagon("Extension", [(4.35, 1.14), (6.73, 1.14)], plaster)
    octagon("Upper gallery", [(6.70, 1.57), (6.89, 1.57)], molding)
    gallery(4.37, 1.84, iron)
    gallery(6.89, 1.47, iron)

    def sash(origin, angle):
        # Local negative Y points out of each reveal.
        def part(x, y, z, w, d, h, mat):
            p = (origin[0]+x*cos(angle)-y*sin(angle), origin[1]+x*sin(angle)+y*cos(angle), z)
            obj = box("Sash", p, (w, d, h), mat)
            obj.rotation_euler.z = angle
        part(0, .097, 1.22, .525, .03, .99, glass)
        for x in (-.247, 0, .247):
            part(x, .06, 1.22, .034, .054, 1.01, molding)
        for i in range(5):
            part(0, .055, .74+i*.24, .525, .06, .055 if i == 2 else .033, molding)
        for x in (-.298, .298):
            part(x, .016, 1.22, .079, .206, 1.09, molding)
        for z in (.638, 1.802):
            part(0, .008, z, .80, .29, .13, molding)

    subtract(shaft, box("Rear opening", (0, 1.46, 1.22), (.58, .34, 1.07), plaster))
    sash((0, 1.46), pi)
    for s in (-1, 1):
        rod((0, 1.55, 2.07), (s*.36, 1.55, 1.86), .038, molding)
        box("Gallery hatch", (s*1.15, 0, 4.68), (.055, .64, .62), iron)
        subtract(upper, box("Vent cut", (s*1.12, 0, 6.23), (.23, .24, .23), plaster))
        box("Vent", (s*1.03, 0, 6.23), (.03, .237, .225), iron)
        for z in (6.17, 6.23, 6.29):
            box("Louvre", (s*1.065, 0, z), (.045, .24, .012), alloy)

    porch = box("Vestibule", (0, -2.045, 1.14), (2.04, 2.25, 2.28), plaster)
    subtract(porch, box("Side openings", (0, -2.34, 1.22), (2.4, .58, 1.07), plaster))
    for s in (-1, 1):
        sash((s*1.02, -2.34), s*pi/2)
        box("Jamb", (s*.87, -3.34, 1.14), (.43, .41, 2.28), plaster)
        for z, w, h in ((.25,.456,.50), (.54,.49,.055), (.59,.456,.04),
                        (2.19,.46,.052), (2.25,.51,.073)):
            box("Impost and foot", (s*.87, -3.34, z), (w, w, h), molding, .008)
        for x in (.728, 1.012):
            box("Panel edge", (s*x, -3.557, 1.39), (.107, .03, 1.48), molding, .009)
        for z in (.78, 2.0):
            box("Panel end", (s*.87, -3.557, z), (.195, .03, .26), molding, .012)
        box("Side cornice", (s*1.02, -2.20, 2.25), (.115, 1.94, .08), molding, .012)
        box("Door leaf", (s*.316, -3.195, 1.05), (.626, .06, 1.97), plaster)
        for x in (.052, .58):
            box("Stile", (s*x, -3.24, 1.05), (.093, .04, 1.97), molding, .008)
        for z in (.17, .98, 1.95):
            box("Rail", (s*.316, -3.24, z), (.44, .04, .15), molding, .009)
    box("Threshold", (0, -3.34, .04), (1.32, .47, .08), base)
    box("Door head", (0, -3.25, 2.14), (1.32, .22, .24), molding, .014)
    rod((-.025, -3.255, 1.01), (-.025, -3.34, 1.01), .039, iron)
    rod((-.025, -3.34, 1.01), (-.15, -3.34, 1.01), .018, iron)
    box("Spring line", (0, -2.045, 2.28), (2.01, 2.25, .009), plaster)
    vault("Barrel", .001, 1.02, -3.17, -.92, plaster)
    vault("Portal", .655, 1.085, -3.545, -3.14, plaster)
    for r in (.655, 1.016):
        vault("Archivolt", r, r+.069, -3.58, -3.54, molding)
    for y, r, mat in ((-3.59,.158,molding), (-3.62,.093,plaster)):
        rod((0, -3.54, 3.145), (0, y, 3.145), r, mat, 32)
    box("Plaque", (0, -3.19, 2.57), (.43, .055, .222), iron, .023)
    box("Plate", (.87, -3.58, 2.0), (.30, .028, .11), iron)

    lathe("Lantern base", [(6.88,.74), (7.51,.74), (7.54,.77), (7.59,.77)], plaster)
    lathe("Lantern", [(7.58,.745), (8.37,.745)], glass)
    for i in range(10):
        a = tau*i/10
        lathe("Mullion", [(7.57,.018), (8.39,.018)], alloy, (.746*cos(a),.746*sin(a)), 10)
    lathe("Cap", [(8.35,.76), (8.51,.76), (8.54,.86), (8.59,.88), (8.62,.86),
                  (8.65,.77), (8.76,.66), (8.85,.52), (8.94,.32), (9,.18),
                  (9.08,.126), (9.12,.162), (9.22,.184), (9.32,.147), (9.39,.055)], molding)
    for i in range(16):
        a = tau*i/16
        for z, r in ((9.16,.174), (9.23,.182)):
            rod((0, 0, z), (r*cos(a), r*sin(a), z), .022, iron)
            a += pi/16
    rod((0, 0, 9.36), (0, 0, 10.04), .014, alloy)
    for x, y in ((.32, 0), (0, .32)):
        rod((-x, -y, 9.62), (x, y, 9.62), .012, alloy)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    shaft.name = ID
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    subprocess.run(["node", "scripts/watermark-assets.mjs", "--file", str(GLB)], cwd=ROOT, check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def probe(origin, direction, expected):
        hit, p, *_ = scene.ray_cast(graph, origin, direction)
        assert hit and abs(-p.dot(Vector(direction))-expected) < .002, (origin, p, expected)

    for z, apothem in ((.2, 1.54), (4.31, 1.96), (5.75, 1.14), (6.8, 1.57)):
        for i in range(8):
            a = i*pi/4
            if z == .2 and i in (5, 6, 7):
                continue  # Projecting entrance.
            probe((5*cos(a), 5*sin(a), z), (-cos(a), -sin(a), 0), apothem)
    for x, z, depth in ((.3, 1.4, 3.225), (.79, 2.47, 3.545),
                        (.37, 2.58, 3.17), (0, 3.145, 3.62), (0, 3.33, 3.58)):
        probe((x, -6, z), (0, 1, 0), depth)
    for s in (-1, 1):
        for y, depth in ((-2.23, .938), (-2.34, .987), (-2.73, 1.02)):
            probe((s*5, y, 1.34), (-s, 0, 0), depth)
    probe((0, 0, 12), (0, 0, -1), 10.04)
    probe((0, 0, -1), (0, 0, 1), 0)
    print("42 profile, entrance, sash and height probes passed")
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
    box("Review ground", (0, 0, -0.05), (200, 200, 0.10), floor)
    scene.render.resolution_x = 720
    scene.render.resolution_y = 880
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for suffix, eye, target, lens in (
        ("approach", (7.6, -15.8, 1.60), (0, -.55, 4.85), 49),
        ("portal", (3.55, -8.35, 1.6), (0, -2.72, 1.83), 47),
        ("reverse", (-10, 14, 5.7), (0, 0, 4.95), 50),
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

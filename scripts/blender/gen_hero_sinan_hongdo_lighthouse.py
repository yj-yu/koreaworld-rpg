"""Hongdo, Sinan. Blender -b -P this_file -- --review to check the exported tower."""
from math import atan2, cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uljin_jukbyeon_lighthouse import bar, box, material, profile, recess

ROOT = Path(__file__).resolve().parents[2]
ASSET = "sinan-hongdo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"


def corners(r, cut):
    a = r - cut
    return [Vector(p) for p in ((-a, -r), (a, -r), (r, -a), (r, a),
                                (a, r), (-a, r), (-r, a), (-r, -a))]


def square(name, sections, finish):
    verts = [(x, y, h) for h, r, cut in sections for x, y in corners(r, cut)]
    faces = [tuple(reversed(range(8))), tuple(range(len(verts)-8, len(verts)))]
    for i in range(len(verts)-8):
        j = i+1 if i % 8 != 7 else i-7
        faces.append((i, j, j+8, i+8))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(finish)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build():
    white = material("White concrete", (.81, .81, .78), .81)
    pale = material("Pale tower paint", (.57, .72, .71), .74)
    enamel = material("Enamel", (.88, .89, .88), .37)
    chrome = material("Metalwork", (.23, .27, .29), .34)
    dark = material("Shaded glass", (.022, .051, .083), .21)
    shaft = square("Clipped shaft", [(0, 1.89, .43), (5.05, 1.73, .4)], pale)
    recess(shaft, "Upper reveal", .69, 3.46, 4.47, -1.59, dark)
    box("Meeting stile", (0, -1.635, 3.965), (.045, .055, 1.01), enamel)
    box("Crossbar", (0, -1.634, 3.965), (.69, .05, .046), enamel)
    box("Sill", (0, -1.71, 3.45), (.75, .23, .045), white)
    # The entrance projects toward the courtyard, beyond the upper tower.
    entry = box("Entrance", (0, -1.14, 1.36), (3.99, 3.06, 2.72), white)
    tool = box("Opening", (0, -2.65, 1.15), (1.23, .46, 2.34))
    bpy.context.view_layer.objects.active = entry
    cut = entry.modifiers.new("Door reveal", "BOOLEAN")
    cut.operation, cut.object = "DIFFERENCE", tool
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(tool, do_unlink=True)
    box("Door", (0, -2.46, 1.16), (1.23, .09, 2.32), dark)
    for x in (-.585, 0, .585):
        box("Frame", (x, -2.54, 1.16), (.061, .08, 2.32), enamel)
    for z, h in ((.34, .68), (1.88, .087), (2.29, .06)):
        box("Door panel", (0, -2.537, z), (1.23, .072, h), enamel)
    for s in (-1, 1):
        box("Pull", (s*.09, -2.618, 1.06), (.029, .078, .26), chrome)
        bar("Canopy brace", (s*.88, -2.66, 1.94), (s*.88, -3.14, 2.44), .065, .065, white)
    box("Canopy", (0, -2.95, 2.435), (2.08, .64, .075), enamel)
    box("Lintel", (0, -2.68, 2.59), (2.08, .13, .26), white)
    box("Flat cap", (0, -1.14, 2.776), (4.19, 3.26, .17), white)

    square("Gallery corbel", [(4.95, 1.78, .41), (5.09, 1.79, .41),
           (5.22, 1.89, .47), (5.4, 2.13, .57), (5.44, 2.25, .61),
           (5.62, 2.25, .61)], white)
    rim = corners(2.106, .56)
    for i, a in enumerate(rim):
        b = rim[(i+1) % 8]
        delta = b-a
        angle = atan2(delta.y, delta.x)
        count = 1 if i % 2 else 3
        for z, d, h, mat in ((5.82, .104, .42, white), (6.03, .16, .092, enamel),
                              (6.22, .042, .046, chrome)):
            obj = box("Balustrade", (*((a+b)/2), z), (delta.length+.045, d, h), mat)
            obj.rotation_euler.z = angle
        for k in range(count):
            obj = box("Pier", (*(a+delta*k/count), 5.965), (.16, .19, .71), white)
            obj.rotation_euler.z = angle if k else angle-pi/8

    drum = profile("Drum", [(5.61, 1.18), (6.58, 1.18)], white, 64)
    recess(drum, "Lantern access", .6, 5.627, 6.5, -1.02, dark)
    box("Access stile", (0, -1.077, 6.06), (.04, .05, .88), enamel)
    profile("Lantern sill", [(6.54, 1.19), (6.62, 1.35), (6.74, 1.35),
            (6.79, 1.16)], enamel, 64)
    panes = profile("Lantern", [(6.77, 1.115), (8.29, 1.115)], dark, 12)
    panes.data.materials.append(enamel)
    for face in panes.data.polygons:
        if face.center.y < -.52:
            face.material_index = 1
    for i in range(12):
        angle = (2*i+1)*pi/12
        x, y = cos(angle), sin(angle)
        box("Mullion", (1.151*x, 1.151*y, 7.53), (.036, .045, 1.54), enamel).rotation_euler.z = angle
        box("Sill support", (1.21*x, 1.21*y, 6.49), (.17, .084, .22), white).rotation_euler.z = angle
    for z in (6.8, 7.52, 8.22):
        profile("Glazing ring", [(z, 1.136), (z+.04, 1.136)], enamel, 12)
    dome = profile("Lantern roof", [(8.27, 1.255), (8.36, 1.255)] +
                   [(8.36+.92*sin(i*pi/24), 1.188*cos(i*pi/24)) for i in range(11)]
                   + [(9.29, .35), (9.36, .38), (9.44, .31), (9.48, .16),
                      (9.58, .23), (9.72, .23), (9.81, .16), (9.86, .06)], enamel, 48)
    for face in dome.data.polygons:
        face.use_smooth = 8.36 < face.center.z < 9.25
    for i in range(24):
        t = i*pi/12
        bar("Vent slot", (.232*cos(t), .232*sin(t), 9.59),
            (.229*cos(t+.075), .229*sin(t+.075), 9.7), .019, .018, chrome)
    profile("Vane spindle", [(9.84, .018), (10.52, .013)], chrome, 10)
    bar("Vane", (-.27, 0, 10.2), (.27, 0, 10.2), .021, .022, chrome)
    for s in (-1, 1):
        bar("Tail", (-.26, 0, 10.2+s*.085), (-.08, 0, 10.2), .029, .025, chrome)
    for y in (-.2, .2):
        path = [(1.53, y, 5.62), (1.53, y, 8.36)]
        path += [(1.38+.15*cos(i*pi/12), y, 8.36+.15*sin(i*pi/12)) for i in range(1, 13)]
        path.append((1.19, y, 8.32))
        for a, b in zip(path, path[1:]):
            bar("Ladder", a, b, .03, .03, chrome)
        bar("Tie", (1.15, y, 6.64), (1.53, y, 6.64), .032, .033, chrome)
    for i in range(9):
        z = 5.87+.278*i
        bar("Rung", (1.53, -.2, z), (1.53, .2, z), .027, .027, chrome)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = "Hongdo lighthouse"


    # Keep two roughness groups and bake the five finishes into corner colors.
    mesh = shaft.data
    tint = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="CORNER")
    groups = []
    for face in mesh.polygons:
        finish = mesh.materials[face.material_index]
        groups.append(int(finish in (enamel, dark, chrome)))
        for loop in face.loop_indices:
            tint.data[loop].color = finish.diffuse_color
    mesh.materials.clear()
    for name, roughness in (("Paint and trim", .65), ("Glazing and enamel", .26)):
        mat = material(name, (1, 1, 1), roughness)
        nodes = mat.node_tree.nodes
        color = nodes.new("ShaderNodeVertexColor")
        color.layer_name = "Finish"
        mat.node_tree.links.new(color.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
        mesh.materials.append(mat)
    for face, group in zip(mesh.polygons, groups):
        face.material_index = group


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def check(start, axis, expected):
        v = Vector((0, 0, 0))
        v[axis] = -1 if start[axis] > 0 else 1
        hit, p, *_ = scene.ray_cast(graph, Vector(start), v)
        assert hit and abs(p[axis]-expected) < .004, (start, p, expected)

    for z, radius in ((3, 1.795), (5.5, 2.25), (5.8, 2.158), (6.69, 1.35),
                      (7.31, 1.115), (8.31, 1.255)):
        for s in (-1, 1):
            check((0, s*5, z), 1, s*radius)
    check((.13, -5, 3.8), 1, -1.616)
    check((0, -5, 3.8), 1, -1.6625)
    check((.39, -5, 3.8), 1, -1.77)
    for i in range(9):
        z = 5.87+.278*i
        check((1.9, 0, z), 0, 1.5435)
        assert not scene.ray_cast(graph, Vector((1.9, 0, z+.12)), Vector((-1, 0, 0)),
                                  distance=.45)[0]
    print("Checked 12 profile points, glazing, stile, wall, nine rungs and gaps.")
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

    bpy.ops.mesh.primitive_plane_add(size=10, location=(0, 0, -0.01))
    bpy.context.object.data.materials.append(
        material("Review ground", (0.25, 0.28, 0.27), 0.95))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (-5, -23, 6.25), (0, 0, 5.18), 11.8),
        ("gallery", (14, -8, 5.8), (0, 0, 7.4), 7.3),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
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

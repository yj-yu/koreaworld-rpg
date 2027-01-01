"""Build and optionally review the Hajodo lighthouse exterior."""

from math import cos, pi, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ID = "jindo-hajodo-lighthouse"
ASSET = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"


def material(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    return mat


def mesh(name, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    if mat:
        data.materials.append(mat)
    return obj


def round_profile(name, rings, mat, *, closed=False, sides=48):
    vertices = [(radius * cos(tau * i / sides), radius * sin(tau * i / sides), z)
                for z, radius in rings for i in range(sides)]
    faces = [] if closed else [tuple(reversed(range(sides)))]
    for ring in range(len(rings) if closed else len(rings) - 1):
        start = ring * sides
        next_start = (ring + 1) % len(rings) * sides
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((start + i, start + j, next_start + j, next_start + i))
    if not closed:
        faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    obj = mesh(name, vertices, faces, mat)
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4 and abs(face.normal.z) < 0.98
    return obj


def box(name, center, size, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    if mat:
        obj.data.materials.append(mat)
    return obj


def cut(obj, cutter):
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new("Recess", "BOOLEAN")
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def arched_prism(name, width, bottom, spring, start, end, mat=None):
    radius = width / 2
    outline = [(-radius, bottom), (radius, bottom)]
    outline += [(radius * cos(pi * i / 12), spring + radius * sin(pi * i / 12))
                for i in range(13)]
    count = len(outline)
    vertices = [(x, y, z) for y in (start, end) for x, z in outline]
    faces = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((i, i + count, j + count, j))
    return mesh(name, vertices, faces, mat)


def sash(obj, center_x, outer_y, z, trim, glazing):
    cut(obj, box("Sash pocket", (center_x, outer_y, z), (0.55, 0.52, 0.99)))
    box("Sash glazing", (center_x, outer_y + 0.22, z), (0.54, 0.05, 0.98), glazing)
    for offset_x in (-0.25, 0, 0.25):
        box("Sash upright", (center_x + offset_x, outer_y + 0.13, z),
            (0.043, 0.09, 0.95), trim)
    for offset_z in (-0.47, 0, 0.47):
        box("Sash crosspiece", (center_x, outer_y + 0.13, z + offset_z),
            (0.53, 0.09, 0.052), trim)


def build():
    white = material("White painted concrete", (0.83, 0.83, 0.78), 0.83)
    metal = material("Gallery steel", (0.13, 0.16, 0.16), 0.55)
    trim = material("Painted framing", (0.64, 0.68, 0.66), 0.52)
    glazing = material("Shaded lantern and sash glazing", (0.075, 0.13, 0.15), 0.26)
    red = material("Red lantern cap", (0.52, 0.024, 0.019), 0.36)

    shaft = round_profile("Tapered concrete shaft",
                          [(0, 1.85), (0.37, 1.85), (0.46, 1.72),
                           (8.85, 1.59), (9.02, 1.59)], white)
    sash(shaft, -0.52, -1.57, 1.41, trim, glazing)
    sash(shaft, -0.52, -1.47, 7.51, trim, glazing)

    # The vaulted entrance projection faces Blender +X, or glTF +X.
    tower_parts = set(bpy.context.scene.objects)
    vestibule = arched_prism("Vaulted entrance projection", 2.04, 0, 2.04,
                             -3.46, -1.16, white)
    pocket = arched_prism("Entrance pocket", 1.12, 0.12, 1.84, -3.61, -3.13)
    cut(vestibule, pocket)
    arched_prism("Recessed entrance leaf", 1.10, 0.13, 1.84, -3.16, -3.12, trim)
    # The side sash opens onto the wall seen from the opposite approach.
    cutter = box("Side sash pocket", (-1.02, -2.37, 1.44), (0.55, 0.58, 0.99))
    cutter.rotation_euler.z = pi / 2
    cut(vestibule, cutter)
    box("Side sash glazing", (-0.79, -2.37, 1.44), (0.05, 0.54, 0.95), glazing)
    for offset in (-0.25, 0, 0.25):
        box("Side sash upright", (-0.9, -2.37 + offset, 1.44), (0.10, 0.044, 0.95), trim)
    for offset in (-0.47, 0, 0.47):
        box("Side sash crosspiece", (-0.9, -2.37, 1.44 + offset), (0.10, 0.54, 0.05), trim)
    for obj in bpy.context.scene.objects:
        if obj in tower_parts:
            continue
        x, y = obj.location.x, obj.location.y
        obj.location.x, obj.location.y = -y, x
        obj.rotation_euler.z += pi / 2

    round_profile("Stepped gallery corbel and deck",
                  [(8.68, 1.59), (8.79, 1.71), (8.91, 1.71), (9.03, 1.88),
                   (9.22, 2.36), (9.35, 2.45), (9.99, 2.45)], white)
    round_profile("Gallery top rail",
                  [(10.48, 2.40), (10.48, 2.46), (10.53, 2.46), (10.53, 2.40)],
                  metal, closed=True)
    for i in range(32):
        theta = tau * i / 32
        post = box("Slender gallery baluster",
                   (2.43 * cos(theta), 2.43 * sin(theta), 10.24), (0.038, 0.038, 0.52), metal)
        post.rotation_euler.z = theta

    round_profile("Lantern service drum", [(9.98, 1.05), (11.31, 1.05)], white)
    round_profile("Lantern glazing", [(11.30, 0.96), (12.73, 0.96)], glazing, sides=24)
    for i in range(12):
        theta = tau * i / 12
        frame = box("Lantern mullion", (0.964 * cos(theta), 0.964 * sin(theta), 12.02),
                    (0.055, 0.043, 1.47), trim)
        frame.rotation_euler.z = theta
    round_profile("Lantern rim", [(12.70, 1.06), (12.81, 1.06)], trim)
    round_profile("Red dome and finial",
                  [(12.80, 1.05), (12.96, 1.01), (13.17, 0.85), (13.37, 0.60),
                   (13.52, 0.27), (13.64, 0.16), (13.76, 0.23), (13.90, 0.20),
                   (14.0, 0.065)], red, sides=32)
    for x in (-0.28, 0.08):
        box("External ladder stile", (x, -1.1, 11.51), (0.045, 0.058, 3.04), trim)
    for step in range(10):
        box("External ladder rung", (-0.10, -1.1, 10.19 + step * 0.29),
            (0.36, 0.046, 0.039), trim)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = "Hajodo lighthouse"


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction, distance):
        return scene.ray_cast(depsgraph, origin, direction, distance=distance)[0]

    # Test the circular deck's overhang and a clear baluster bay all around it.
    for index in range(32):
        theta = tau * (index + 0.5) / 32
        x, y = cos(theta), sin(theta)
        for z, expected in ((9.7, True), (10.24, False), (10.50, True)):
            assert hit(Vector((2.65 * x, 2.65 * y, z)), Vector((-x, -y, 0)),
                       0.38) == expected, (index, z)
    for step in range(10):
        z = 10.19 + step * 0.29
        assert hit(Vector((-0.1, -1.35, z)), Vector((0, 1, 0)), 0.30)
        assert not hit(Vector((0.08, -1.35, z + 0.09)), Vector((0, 1, 0)), 0.20)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review background")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.28, 0.36, 0.47, 1)
    background.inputs["Strength"].default_value = 0.65
    bpy.ops.object.light_add(type="AREA", location=(4, -9, 18))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 7)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 2600
    light.data.shape = "DISK"
    light.data.size = 8
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    bpy.context.object.data.materials.append(material("Review ground", (0.15, 0.17, 0.18), 0.92))
    scene.render.resolution_x = 900
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    for suffix, position, target, scale in (
        ("approach", (22, -30, 7.0), (0.4, 0, 7), 16),
        ("gallery", (-7, -15, 14.0), (0, 0, 11.30), 6.5),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()

"""Build and review the Biyangbong summit light. Dimensions are in meters.

Run Blender in background with --python-exit-code 1 --python <this file>.
Blender -Y faces the approach and exports to glTF +Z.
"""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "jeju-biyangdo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
SPRING = 1.81
OPEN_RADIUS = 0.61
ARCH_RADIUS = 0.76


def material(name, color, roughness, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return mat


def mesh(name, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    geometry = bmesh.new()
    geometry.from_mesh(data)
    bmesh.ops.recalc_face_normals(geometry, faces=list(geometry.faces))
    geometry.to_mesh(data)
    geometry.free()
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def lathe(name, profile, mat, center=(0, 0), sides=64):
    vertices = [
        (center[0] + radius * math.cos(math.tau * i / sides),
         center[1] + radius * math.sin(math.tau * i / sides), height)
        for height, radius in profile for i in range(sides)
    ]
    last = len(vertices) - sides
    faces = [tuple(reversed(range(sides))), tuple(range(last, len(vertices)))]
    for start in range(0, last, sides):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((start + i, start + j, start + j + sides, start + i + sides))
    obj = mesh(name, vertices, faces, mat)
    for face in list(obj.data.polygons)[2:]:
        face.use_smooth = True
    return obj


def box(name, center, size, mat, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    obj.data.materials.append(mat)
    if bevel:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        mod = obj.modifiers.new("Soft edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def subtract(obj, cut):
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new("Door alcove", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cut
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cut, do_unlink=True)


def opening(mat):
    contour = [(-OPEN_RADIUS, 0.10), (OPEN_RADIUS, 0.10)]
    contour += [
        (OPEN_RADIUS * math.cos(math.pi * i / 24),
         SPRING + OPEN_RADIUS * math.sin(math.pi * i / 24))
        for i in range(25)
    ]
    count = len(contour)
    vertices = [(x, y, z) for y in (-1.70, -0.43) for x, z in contour]
    faces = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
    faces += [(i, i + count, (i + 1) % count + count, (i + 1) % count) for i in range(count)]
    return mesh("Alcove cutter", vertices, faces, mat)


def curved_strip(name, angles, profile, mat):
    vertices = [
        (r * math.sin(a), -r * math.cos(a), z)
        for a in angles for r, z in profile
    ]
    width = len(profile)
    last = len(vertices) - width
    faces = [tuple(range(width)), tuple(reversed(range(last, len(vertices))))]
    for start in range(0, last, width):
        for i in range(width):
            j = (i + 1) % width
            faces.append((start + i, start + width + i, start + width + j, start + j))
    strip = mesh(name, vertices, faces, mat)
    for face in list(strip.data.polygons)[3::width]:
        face.use_smooth = True
    return strip


def build():
    shell = material("Off-white coated concrete", (0.76, 0.76, 0.71), 0.83)
    hardware = material("Gray painted metal", (0.33, 0.35, 0.33), 0.53, 0.25)
    optic = material("Blue gray lantern optic", (0.12, 0.18, 0.21), 0.24, 0.28)
    tower = lathe("Tapered concrete tower", [
        (0, 1.02), (0.12, 1.02), (0.57, 1.00), (0.65, 0.98),
        (0.69, 0.95), (0.73, 0.97), (0.78, 0.96), (0.82, 0.92),
        (2.97, 0.83), (3.04, 0.83), (3.08, 0.86), (3.13, 0.87),
        (3.18, 0.84), (3.22, 0.86), (3.27, 0.88), (3.32, 0.89),
        (3.43, 0.94), (3.50, 0.99), (4.05, 0.99), (4.08, 1.01),
        (4.13, 1.01), (4.17, 0.99), (4.20, 0.94), (4.22, 0.81),
    ], shell)
    subtract(tower, opening(shell))
    for face in tower.data.polygons:
        if abs(face.normal.x) > 0.999 or abs(face.normal.y) > 0.999 or abs(face.normal.z) > 0.999:
            face.use_smooth = False

    vertices = []
    for i in range(33):
        angle = math.pi * i / 32
        for radius, y in [(OPEN_RADIUS, -1.04), (ARCH_RADIUS, -1.04),
                          (ARCH_RADIUS, -0.43), (OPEN_RADIUS, -0.43)]:
            vertices.append((radius * math.cos(angle), y, SPRING + radius * math.sin(angle)))
    faces = [(3, 2, 1, 0), (128, 129, 130, 131)]
    for start in range(0, 128, 4):
        for i in range(4):
            j = (i + 1) % 4
            faces.append((start + i, start + j, start + 4 + j, start + 4 + i))
    mesh("Projecting semicircular arch", vertices, faces, shell)

    for side in (-1, 1):
        box("Door jamb", (side * 0.685, -0.725, 0.98), (0.18, 0.63, 1.72), shell, 0.04)
        box("Spring block", (side * 0.72, -0.76, 1.81), (0.27, 0.57, 0.15), shell, 0.013)

    box("Threshold", (0, -0.73, 0.065), (1.52, 0.67, 0.13), shell, 0.013)
    box("Recessed door surround", (0, -0.455, 0.95), (0.95, 0.064, 1.67), shell, 0.012)
    box("Painted steel door", (0, -0.495, 0.95), (0.84, 0.055, 1.57), shell, 0.009)
    for z in (0.42, 1.49):
        box("Hinge", (0.42, -0.531, z), (0.045, 0.028, 0.10), hardware, 0.005)
    box("Door handle", (-0.32, -0.556, 0.96), (0.065, 0.055, 0.030), hardware, 0.006)

    # Shallow offset joints on the crown band, visible in both trail views.
    for row, low in enumerate((3.69, 3.88)):
        for segment in range(8):
            angle = (segment + row / 2) * math.tau / 8
            angles = [angle + (i / 8 - 0.5) * 0.75 for i in range(9)]
            curved_strip("Crown band panel", angles,
                         [(0.985, low), (1.003, low), (1.003, low + 0.17), (0.985, low + 0.17)],
                         shell)

    lathe("Lantern mounting collar", [(4.22, 0.23), (4.29, 0.23), (4.31, 0.17)], hardware, sides=32)
    lathe("Lantern lens", [(4.30, 0.145), (4.65, 0.145)], optic, sides=32)
    for height in (4.34, 4.42, 4.50, 4.58):
        lathe("Optic ring", [(height, 0.151), (height + 0.024, 0.151)], optic, sides=32)
    for x in (-0.17, 0.17):
        for y in (-0.17, 0.17):
            box("Lantern frame upright", (x, y, 4.48), (0.027, 0.027, 0.36), hardware)
    box("Lantern cap", (0, 0, 4.69), (0.46, 0.46, 0.065), shell, 0.015)
    lathe("White finial", [(4.72, 0.10), (4.78, 0.09), (4.81, 0.06),
                           (5.07, 0.039), (5.10, 0.023)], shell, sides=24)
    lathe("Mast", [(4.17, 0.047), (4.30, 0.033), (6.80, 0.021),
                  (6.83, 0.039), (6.86, 0.039), (6.88, 0.013), (7.04, 0.012)],
          hardware, center=(0.62, 0.31), sides=12)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = tower
    bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def front_hit(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -4, z), (0, 1, 0))
        assert hit, (x, z)
        return -point.y

    # Center ray reaches the door while side and upper rays hit its projecting surround.
    assert 0.50 < front_hit(0, 1.25) < 0.55
    assert front_hit(0.68, 1.25) > 0.99
    assert front_hit(-0.68, 1.25) > 0.99
    assert front_hit(0, 2.37) < 0.47
    assert front_hit(0, 2.48) > 1.00
    assert front_hit(0, 3.76) > front_hit(0, 2.90) + 0.13
    print("Reimported GLB: door setback, bilateral jambs, arch soffit and crown projection verified")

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
        ("trail", (2.3, -11.8, 2.0), (0, 0, 3.52), 49),
        ("door", (-2.1, -5.3, 1.55), (0, -0.45, 1.33), 53),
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

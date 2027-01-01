"""Build the cylindrical Yeoncheon Station water tower and optional review views."""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeoncheon-station-water-tower"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# The museum identifies the published 23 m figure with the cylindrical tower.
# The individual section heights and radii are visual estimates.
PROFILE = (
    (0, 3.03), (.19, 3.04), (.34, 3.00), (2.5, 2.91),
    (5.0, 2.81), (7.5, 2.70), (10, 2.60), (12.5, 2.49),
    (15, 2.39), (16.5, 2.40), (17.2, 2.53), (17.77, 2.86),
    (18.14, 3.24), (18.36, 3.40), (19.5, 3.41), (21, 3.41),
    (22.26, 3.38), (22.43, 3.40), (22.52, 3.34), (22.70, 2.78),
    (22.90, 1.75), (23.0, .24),
)
CONCRETE = (.53, .447, .322)
SURROUND = (.53, .46, .34)
BLUE = (.11, .35, .46)
STEEL = (.145, .075, .059)


def mesh_object(name, points, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def finish(obj, material, color, weather=0):
    obj.data.materials.append(material)
    colors = obj.data.color_attributes.new(name="Surface", type="FLOAT_COLOR", domain="POINT")
    for vertex, sample in zip(obj.data.vertices, colors.data):
        p = obj.matrix_world @ vertex.co
        streak = noise(Vector((p.x * 7, p.y * 7, p.z * .35)))
        tone = 1 + weather * (streak + .65 * noise(p * 2.4))
        sample.color = (*(c * tone for c in color), 1)


def tower():
    count = 96
    points = [(r * cos(tau * i / count), r * sin(tau * i / count), z)
              for z, r in PROFILE for i in range(count)]
    faces = [tuple(reversed(range(count)))]
    for start in range(0, len(points) - count, count):
        for i in range(count):
            j = (i + 1) % count
            faces.append((start + i, start + j, start + count + j, start + count + i))
    faces.append(tuple(range(len(points) - count, len(points))))
    obj = mesh_object("Tapered concrete shaft and tank", points, faces)
    for face in obj.data.polygons[1:-1]:
        face.use_smooth = True
    return obj


def arch(radius, spring, bottom):
    return [(-radius, bottom), (radius, bottom)] + [
        (radius * cos(pi * i / 20), spring + radius * sin(pi * i / 20))
        for i in range(21)
    ]


def local_point(u, depth, z, angle):
    return (u * cos(angle) + depth * sin(angle),
            u * sin(angle) - depth * cos(angle), z)


def arch_prism(name, profile, back, front, angle=0, inner=None):
    count = len(profile)
    loops = [(profile, back), (profile, front)]
    if inner:
        loops += [(inner, front), (inner, back)]
    points = [local_point(u, depth, z, angle) for loop, depth in loops for u, z in loop]
    faces = []
    for layer in range(len(loops) if inner else 1):
        start = layer * count
        end = (start + count) % len(points)
        for i in range(count):
            j = (i + 1) % count
            faces.append((start + i, start + j, end + j, end + i))
    if inner is None:
        faces.extend((tuple(reversed(range(count))), tuple(range(count, 2 * count))))
    obj = mesh_object(name, points, faces)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)
    return obj


def cut(shaft, cutter):
    bpy.context.view_layer.objects.active = shaft
    modifier = shaft.modifiers.new("Recess", "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def bar(name, start, end, width, material, color):
    a, b = Vector(start), Vector(end)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(a + b) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    obj.scale = width, width, (b - a).length
    finish(obj, material, color)


def build():
    material = bpy.data.materials.new("Painted steel and concrete")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Surface"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .83
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])

    shaft = tower()
    doorway = arch(.73, 2.13, .13)
    cut(shaft, arch_prism("Door cutter", doorway, 2.55, 3.62))
    surround = arch_prism("Projecting concrete arch", arch(.89, 2.13, .02),
                          2.76, 3.17, inner=doorway)
    finish(surround, material, SURROUND, .18)
    leaves = arch_prism("Recessed steel door", arch(.715, 2.13, .15), 2.57, 2.63)
    finish(leaves, material, BLUE, .14)
    bar("Door leaf joint", (0, -2.646, .15), (0, -2.646, 2.84), .023, material, STEEL)
    bar("Door transom", (-.71, -2.648, 2.13), (.71, -2.648, 2.13), .037, material, BLUE)
    # One high opening over the entrance and one on each adjacent face.
    for angle, spring in ((0, 15.69), (pi / 2, 15.57), (-pi / 2, 15.57), (pi, 6.1)):
        profile = arch(.22, spring, spring - .43)
        cut(shaft, arch_prism("Window cutter", profile, 2.05, 3.50, angle))
        pane = arch_prism("Dark inset window", arch(.207, spring, spring - .416),
                          2.065, 2.10, angle)
        finish(pane, material, (.048, .117, .14))
    shaft.data.materials.clear()
    finish(shaft, material, CONCRETE, .15)

    angle = 2.72
    for u in (-.29, .29):
        bar("Ladder stile", local_point(u, 3.65, .65, angle),
            local_point(u, 3.65, 22.95, angle), .046, material, STEEL)
    for i in range(66):
        z = .75 + i * .335
        bar("Ladder rung", local_point(-.29, 3.65, z, angle),
            local_point(.29, 3.65, z, angle), .03, material, STEEL)
    for z, reach in ((1.0, 2.94), (4.3, 2.75), (7.6, 2.62), (10.9, 2.48),
                     (14.2, 2.34), (17.5, 2.66), (20.8, 3.36), (22.4, 3.30)):
        for u in (-.29, .29):
            bar("Ladder stand-off", local_point(u, reach, z, angle),
                local_point(u, 3.65, z, angle), .033, material, STEEL)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = "Yeoncheon cylindrical railway water tower"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    elevations = [(obj.matrix_world @ vertex.co).z for vertex in obj.data.vertices]
    assert abs(min(elevations)) < .001 and abs(max(elevations) - 23) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def front(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -7, z), (0, 1, 0))
        assert hit, (x, z)
        return -point.y

    assert abs(front(0, 5) - 2.81) < .02
    assert abs(front(0, 13) - 2.47) < .03
    assert abs(front(0, 20) - 3.41) < .02
    assert abs(front(.15, 1.5) - 2.63) < .01
    assert abs(front(.81, 1.5) - 3.17) < .01
    assert abs(front(.15, 2.79) - 2.63) < .01
    assert abs(front(.40, 2.79) - 3.17) < .01
    assert abs(front(0, 15.5) - 2.10) < .02
    assert front(.30, 15.5) > 2.34
    print("GLB reimport passed: ground, height, taper, tank, arched portal and inset window.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.31, .40, .52, 1)
    background.inputs["Strength"].default_value = .55
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.rotation_euler = (.55, -.60, -.40)
    bpy.context.object.data.energy = 2.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, position, target, lens in (
        ("forecourt", (28, -33, 3.2), (0, 0, 11.7), 49),
        ("reverse", (32, 34, 3.4), (0, 0, 11.7), 53),
        ("entrance", (3.8, -7.8, 2.0), (0, -2.7, 1.52), 53),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    if "--review" in sys.argv:
        review()

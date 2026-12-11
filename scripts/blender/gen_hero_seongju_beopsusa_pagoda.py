"""Build the Beopsusa site pagoda. Pass -- --review to verify and render the GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "seongju-beopsusa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Each course specifies elevation, half-width, corner lift and face relief.
SECTIONS = 12
STEP_HEIGHT = 0.075


def course(height, width, lift=0.0, relief=0.0, center_post=False):
    return height, width / 2, lift, relief, center_post


def stone(name, courses, tone):
    vertices = []
    faces = []
    for height, half_width, lift, relief, center_post in courses:
        for side in range(4):
            for index in range(SECTIONS):
                u = 2 * index / SECTIONS - 1
                center = float(abs(u) < 0.01) if center_post else 0.0
                pilaster = max(0.0, center, max(0.0, (abs(u) - 0.68) / 0.32))
                normal = 1 - relief * (1 - pilaster)
                x, y = ((u, -normal), (normal, u), (-u, normal), (-normal, -u))[side]
                vertices.append((x * half_width, y * half_width, height + lift * u**4))
    count = 4 * SECTIONS
    faces.append(tuple(reversed(range(count))))
    for row in range(len(courses) - 1):
        lower = row * count
        for index in range(count):
            nxt = (index + 1) % count
            faces.append((lower + index, lower + nxt, lower + count + nxt, lower + count + index))
    top = (len(courses) - 1) * count
    faces.append(tuple(range(top, top + count)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color_stone(mesh, tone)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def color_stone(mesh, tone):
    color = mesh.color_attributes.get("Stone")
    if color is None:
        color = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
    for vertex, value in zip(mesh.vertices, color.data):
        coarse = noise_vector(vertex.co * 3)[0] * 0.16
        fine = noise_vector(vertex.co * 32)[1] * 0.08
        value.color = tuple(channel * (1 + coarse + fine) for channel in tone) + (1,)


# Only the overall 5.80 m height is published. Course widths and heights
# are estimates from the standing monument in the south and oblique views.
GRANITE = (0.43, 0.40, 0.37)
PLINTH_FACE = 3.57
PANEL_CENTERS = (-1.05, 0.0, 1.05)
PANEL_DEPTH = 0.019
ROOFS = (
    (3.37, (1.26, 1.40, 1.54, 1.68, 1.82), 2.17, 4.07, 0.86, 0.09),
    (4.24, (0.94, 1.07, 1.20, 1.33, 1.46), 1.83, 4.87, 0.67, 0.095),
    (4.94, (0.72, 0.82, 0.92, 1.02, 1.12), 1.46, 5.52, 0.47, 0.095),
)


def roof(index, base, widths, span, top, seat, lift):
    courses = []
    for step, width in enumerate(widths):
        height = base + step * STEP_HEIGHT
        courses.extend((course(height, width), course(height + STEP_HEIGHT, width)))
    eave = base + len(widths) * STEP_HEIGHT
    courses.extend((
        course(eave, span - 0.14, lift=lift * 0.45),
        course(eave + 0.032, span, lift=lift),
        course(eave + 0.112, span, lift=lift),
        course(eave + 0.130, span - 0.045, lift=lift * 0.90),
        course(top - 0.025, seat + 0.12),
        course(top - 0.025, seat),
        course(top, seat),
    ))
    stone(f"Roof {index}", courses, (0.34, 0.32, 0.30))


def carved_plinth():
    plinth = stone("Lower pedestal face stones", [
        course(0.0, PLINTH_FACE), course(0.76, PLINTH_FACE),
    ], GRANITE)
    # Shallow ansang pockets with pointed centers and curved shoulders.
    # Their regularized contours and inset depths are modeled estimates.
    profile = (
        (-0.31, 0.22), (0.31, 0.22), (0.35, 0.29), (0.31, 0.36),
        (0.25, 0.39), (0.22, 0.47), (0.14, 0.49), (0.07, 0.50),
        (0, 0.56), (-0.07, 0.50), (-0.14, 0.49), (-0.22, 0.47),
        (-0.25, 0.39), (-0.31, 0.36), (-0.35, 0.29),
    )
    for outward in FACE_NORMALS:
        tangent = Vector((-outward.y, outward.x, 0))
        for center in PANEL_CENTERS:
            vertices = []
            for depth, scale in ((-0.08, 1.24), (PANEL_DEPTH, 0.94)):
                for x, z in profile:
                    point = outward * (PLINTH_FACE / 2 - depth) + tangent * (center + x * scale)
                    vertices.append((point.x, point.y, 0.39 + (z - 0.39) * scale))
            count = len(profile)
            faces = [tuple(range(count)), tuple(reversed(range(count, count * 2)))]
            for i in range(count):
                j = (i + 1) % count
                faces.append((j, i, count + i, count + j))
            mesh = bpy.data.meshes.new("Ansang cutter")
            mesh.from_pydata(vertices, [], faces)
            mesh.update()
            cutter = bpy.data.objects.new(mesh.name, mesh)
            bpy.context.collection.objects.link(cutter)
            bpy.context.view_layer.objects.active = plinth
            modifier = plinth.modifiers.new("Carve ansang", "BOOLEAN")
            modifier.operation = "DIFFERENCE"
            modifier.object = cutter
            bpy.ops.object.modifier_apply(modifier=modifier.name)
            bpy.data.objects.remove(cutter, do_unlink=True)
            bpy.data.meshes.remove(mesh)
    # The boolean introduces vertices, so assign granite colors again after cutting.
    color_stone(plinth.data, GRANITE)


def build():
    carved_plinth()
    stone("Lower capstone and seat", [
        course(0.76, 3.87), course(0.94, 3.87), course(1.035, 3.72),
        course(1.035, 2.64), course(1.07, 2.58), course(1.12, 2.50),
        course(1.12, 2.45), course(1.17, 2.40),
    ], (0.39, 0.37, 0.35))
    stone("Upper pedestal", [
        course(1.17, 2.39, relief=0.024, center_post=True),
        course(2.22, 2.37, relief=0.024, center_post=True),
    ], (0.47, 0.44, 0.41))
    stone("Upper capstone and seat", [
        course(2.22, 2.44), course(2.26, 2.58), course(2.31, 2.58),
        course(2.31, 2.70), course(2.49, 2.70), course(2.54, 2.59),
        course(2.54, 1.24), course(2.59, 1.15),
    ], (0.39, 0.36, 0.34))
    for index, (bottom, top, base_width, top_width) in enumerate((
        (2.59, 3.37, 1.14, 1.12),
        (4.07, 4.24, 0.84, 0.83),
        (4.87, 4.94, 0.65, 0.64),
    ), 1):
        stone(f"Body {index}", [
            course(bottom, base_width, relief=0.028),
            course(top, top_width, relief=0.028),
        ], GRANITE)
    for index, profile in enumerate(ROOFS, 1):
        roof(index, *profile)
    stone("Crown seat", [
        course(5.52, 0.43), course(5.56, 0.54), course(5.63, 0.54),
        course(5.66, 0.46),
    ], (0.39, 0.36, 0.34))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, location=(0, 0, 5.67))
    crown = bpy.context.object
    crown.name = "Surviving crown fragment"
    crown.scale = (0.207, 0.186, 0.13)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    color_stone(crown.data, GRANITE)
    crown.data.materials.append(material)


FACE_NORMALS = tuple(Vector(axis) for axis in ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)))


def verify(scene):
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, (low, high) in enumerate(((-1.935, 1.935), (-1.935, 1.935), (0, 5.80))):
        assert abs(min(p[axis] for p in points) - low) < 0.001
        assert abs(max(p[axis] for p in points) - high) < 0.001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for outward in FACE_NORMALS:
        tangent = Vector((-outward.y, outward.x, 0))

        def face_depth(offset, height):
            start = 3 * outward + tangent * offset + Vector((0, 0, height))
            hit, point, *_ = scene.ray_cast(depsgraph, start, -outward)
            assert hit, (offset, height)
            return point.dot(outward)

        for center in PANEL_CENTERS:
            assert abs(face_depth(center, 0.39) - (PLINTH_FACE / 2 - PANEL_DEPTH)) < 0.001
            assert abs(face_depth(center + 0.46, 0.39) - PLINTH_FACE / 2) < 0.001
        for base, widths, span, _, _, _ in ROOFS:
            for step, width in enumerate(widths):
                height = base + (step + 0.5) * STEP_HEIGHT
                assert abs(face_depth(0, height) - width / 2) < 0.001
            height = base + len(widths) * STEP_HEIGHT + 0.065
            assert abs(face_depth(0, height) - span / 2) < 0.001
            assert face_depth(span * 0.485, height) < span / 2 - 0.005
    print("Reimport passed: bounds, 24 ansang, 60 soffit and 24 eave-lift samples.")


def render(scene, label, location, target, scale):
    bpy.ops.object.camera_add(location=location)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = scale
    scene.camera = camera
    scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
    bpy.ops.render.render(write_still=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 720
    scene.render.resolution_y = 820
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.39, 0.45, 0.53, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.48
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.2)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 470
    light.data.shape = "DISK"
    light.data.size = 4
    render(scene, "south", (0.4, -15, 1.8), (0, 0, 2.86), 6.55)
    render(scene, "southeast-base", (5, -9, 3), (0, 0, 1.36), 6.1)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.91
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Lower pedestal face stones"]
    bpy.ops.object.join()
    bpy.context.object.name = "Beopsusa site pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

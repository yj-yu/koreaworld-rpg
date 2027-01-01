"""Build the Dorimsa pagoda. Pass -- --review to check and render the reimport."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "cheongyang-dorimsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 4.36
BASE = 2.48
BAND_HEIGHT = .305
COURSE = .042
# Soffit start, successive soffit spans, eave span, corner lift, roof seat.
ROOFS = (
    (2.36, (.94, 1.07, 1.21), 1.52, .103, 2.72),
    (3.00, (.75, .87, .99), 1.31, .090, 3.32),
    (3.57, (.59, .69, .80), 1.06, .078, 3.88),
)
SAMPLES = (-1, -.84, -.58, -.28, 0, .28, .58, .84)


def square_ring(width, depth, z, lift):
    rim = []
    for side in range(4):
        for u in SAMPLES:
            tangent = u * (1 - .015 * abs(u)**8)
            normal = 1 - .015 * abs(u)**8
            x, y = ((tangent, -normal), (normal, tangent),
                    (-tangent, normal), (-normal, -tangent))[side]
            rim.append((x * width / 2, y * depth / 2, z + lift * abs(u)**6))
    return rim


def solid(name, rings, tone):
    count = len(rings[0])
    vertices = [vertex for ring in rings for vertex in ring]
    faces = [tuple(reversed(range(count)))]
    for offset in range(0, len(vertices) - count, count):
        for index in range(count):
            a = offset + index
            b = offset + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj["tone"] = tone
    return obj


def stone(name, profile, tone=1):
    return solid(name, [square_ring(w, d, z, lift) for z, w, d, lift in profile], tone)


def block(name, bottom, top, width, depth, tone=1, bevel=.012):
    return stone(name, [
        (bottom, width - 2 * bevel, depth - 2 * bevel, 0),
        (bottom + bevel, width, depth, 0),
        (top - bevel, width, depth, 0),
        (top, width - 2 * bevel, depth - 2 * bevel, 0),
    ], tone)


def pilasters(bottom, top, span, centers):
    # Shallow reliefs at the returns. The upper pedestal also has a median pilaster.
    for sign in (-1, 1):
        for center in centers:
            for axis in (0, 1):
                relief = block("Pilaster relief", bottom, top, .126, .046, .97, .009)
                relief.location = (center, sign * span / 2, 0)
                if axis:
                    relief.rotation_euler.z = pi / 2
                    relief.location = (sign * span / 2, center, 0)


def build():
    for x in (-1, 1):
        for y in (-1, 1):
            plate = block("Foundation slab", 0, .161, 1.235, 1.235, .94, .016)
            plate.location = (x * .6225, y * .6225, 0)

    lower = stone("Lower pedestal with raised band", [
        (.155, 2.27, 2.27, 0), (.174, 2.31, 2.31, 0),
        (.259, 2.31, 2.31, 0), (.281, 2.365, 2.365, 0),
        (.327, 2.365, 2.365, 0), (.348, 2.307, 2.307, 0),
        (.411, 2.307, 2.307, 0), (.432, 2.34, 2.34, 0),
    ], .92)
    # Four cap stones with a central cross joint, visible in the base oblique.
    for x in (-1, 1):
        for y in (-1, 1):
            cap = block("Lower pedestal coping", .43, .582, 1.193, 1.193, 1.02)
            cap.location = (x * .6, y * .6, 0)
    block("Upper pedestal", .577, 1.42, 1.39, 1.39, .97, .020)
    pilasters(.59, 1.416, 1.39, (-.617, 0, .617))
    stone("Upper pedestal coping", [
        (1.416, 1.53, 1.53, 0), (1.46, 1.62, 1.62, 0),
        (1.49, 1.97, 1.97, 0), (1.62, 1.97, 1.97, 0),
        (1.638, 1.93, 1.93, 0), (1.656, .96, .96, 0),
        (1.693, .92, .92, 0),
    ], 1.02)

    for level, (bottom, top, width) in enumerate(
        ((1.69, 2.362, .855), (2.717, 3.002, .675), (3.317, 3.572, .52)), 1
    ):
        block(f"Body {level}", bottom, top, width, width, 1.01)
        pilasters(bottom + .008, top - .004, width, (-width / 2 + .065, width / 2 - .065))

    for level, (start, widths, eave, lift, seat) in enumerate(ROOFS, 1):
        sections = []
        for index, width in enumerate(widths):
            z = start + index * COURSE
            sections.extend(((z, width, width, 0), (z + COURSE - .006, width, width, 0)))
        lip = start + len(widths) * COURSE
        shoulder = widths[0] + .018
        sections.extend((
            (lip, widths[-1] + .04, widths[-1] + .04, .01),
            (lip + .077, eave - .018, eave - .018, lift * .78),
            (lip + .144, eave, eave, lift),
            (lip + .158, eave - .028, eave - .028, lift * .97),
            (lip + .167, eave * .79, eave * .79, lift * .22),
            (seat - .005, shoulder, shoulder, .003),
            (seat, shoulder - .015, shoulder - .015, 0),
        ))
        stone(f"Roof {level}", sections, .97)

    stone("Square finial seat", [
        (3.877, .33, .33, 0), (3.96, .33, .33, 0),
        (3.985, .47, .47, 0), (4.013, .48, .48, 0),
        (4.06, .50, .50, 0), (4.075, .48, .48, 0),
    ], .94)
    crown = (
        (4.073, .145), (4.105, .137), (4.146, .114), (4.171, .072),
        (4.179, .140), (4.203, .155), (4.230, .128), (4.241, .077),
        (4.253, .096), (4.279, .105), (4.311, .092), (4.341, .063),
        (4.355, .034), (HEIGHT, .010),
    )
    angles = [i * pi / 12 for i in range(24)]
    solid("Rounded finial", [
        [(radius * cos(angle), radius * sin(angle), z) for angle in angles]
        for z, radius in crown
    ], .94)

    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .94
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])

    for obj in bpy.context.scene.objects:
        colors = obj.data.color_attributes.new(name="Granite", type="FLOAT_COLOR", domain="POINT")
        for vertex, color in zip(obj.data.vertices, colors.data):
            position = obj.matrix_world @ vertex.co
            variation = .16 * noise_vector(position * 7).x + .10 * noise_vector(position * 38).y
            tone = obj["tone"] * (1 + variation)
            color.color = (.45 * tone, .434 * tone, .398 * tone, 1)
        obj.data.materials.append(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = lower
    bpy.ops.object.join()
    bpy.context.object.name = "Dorimsa pagoda"


def verify(scene):
    points = [obj.matrix_world @ vertex.co for obj in scene.objects for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(max(p[axis] for p in points) - BASE / 2) < .001
        assert abs(min(p[axis] for p in points) + BASE / 2) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for outward in (Vector((1, 0, 0)), Vector((-1, 0, 0)),
                    Vector((0, 1, 0)), Vector((0, -1, 0))):
        tangent = Vector((-outward.y, outward.x, 0))

        def reach(z, offset=0):
            origin = outward * 3 + tangent * offset + Vector((0, 0, z))
            hit, point, *_ = scene.ray_cast(depsgraph, origin, -outward)
            assert hit, (outward, z, offset)
            return point.dot(outward)

        for offset in (-.8, 0, .8):
            assert abs(reach(BAND_HEIGHT, offset) - 2.365 / 2) < .002
            assert reach(BAND_HEIGHT, offset) - reach(.224, offset) > .025
            assert reach(BAND_HEIGHT, offset) - reach(.38, offset) > .025
        for bottom, widths, eave, lift, _ in ROOFS:
            for index, width in enumerate(widths):
                assert abs(reach(bottom + (index + .5) * COURSE) - width / 2) < .002
            lip = bottom + len(widths) * COURSE
            assert abs(reach(lip + .144) - eave / 2) < .002
            assert reach(lip + .157 + lift * .55, eave * .461) > eave * .46

    print("Reimport verified centered ground origin, dimensions, raised band on four faces, and three tapered, upturned eaves with three soffit courses each.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 600
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .35

    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.4)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 580
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (-.65, -9, 2.1), (0, 0, 2.15), 4.75),
        ("base-band", (3.7, -6, 1.65), (0, -.25, .64), 3.45),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

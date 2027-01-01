"""Build the Yeongguksa pagoda. Add -- --review for reimport checks and renders."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeongdong-yeongguksa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Proportions estimated from courtyard photographs, scaled to the provincial record.
HEIGHT = 3.41
STEP = 0.025
ROOFS = (
    (2.02, 0.62, 1.38, 2.32, 0.54, 0.075),
    (2.54, 0.51, 1.15, 2.78, 0.44, 0.071),
    (2.95, 0.41, 0.91, 3.15, 0.30, 0.068),
)
SIDE_SAMPLES = (-1, -.96, -.88, -.72, -.48, -.24, 0, .24, .48, .72, .88, .96)
GRANITE = (.38, .34, .28)
ROOF_STONE = (.31, .29, .25)
DOOR_FACE = ROOFS[0][1] / 2 - .010
CAP_JOINT_DEPTH = .012


def stone(name, rings, tone, material):
    count = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(count)))]
    for lower in range(0, len(vertices) - count, count):
        for i in range(count):
            j = (i + 1) % count
            faces.append((lower + i, lower + j, lower + count + j, lower + count + i))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(mesh.vertices, colors.data):
        position = vertex.co
        mottling = noise_vector(position * 10)[0] * 0.26 + noise_vector(position * 76)[1] * 0.12
        color.color = tuple(channel * (1 + mottling) for channel in tone) + (1,)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)


def square(z, width, lift=0, pilaster=0, *, lower_pedestal=False, joint_depth=0):
    points = []
    half = width / 2
    for side in range(4):
        samples = SIDE_SAMPLES
        if lower_pedestal:
            samples = (-1, -.88, -.60, -.28, 0, .28, .60, .88)
            if side == 0:
                samples = (-1, -.88, -.60, -.28, -.009, 0, .009, .28, .60, .88)
        for u in samples:
            t = u * half
            normal = half - (pilaster if abs(u) <= .72 else 0)
            if side == 0 and u == 0:
                normal -= joint_depth
            x, y = ((t, -normal), (normal, t), (-t, normal), (-normal, -t))[side]
            points.append((x, y, z + lift * u**4))
    return points


def roof(index, base, neck, span, top, seat, lift, material):
    profile = []
    for step in range(4):
        z = base + STEP * step
        width = soffit_width(neck, span, step)
        profile.extend((square(z, width), square(z + STEP, width)))
    eave = base + 4 * STEP
    profile.extend((
        square(eave, span - .056, lift * .65),
        square(eave + .024, span, lift),
        square(eave + .069, span - .026, lift),
        square(top - .018, seat + .026),
        square(top - .018, seat),
        square(top, seat),
    ))
    stone(f"Roof stone {index}", profile, ROOF_STONE, material)


def soffit_width(neck, span, step):
    return neck + .032 + step * (span - neck - .19) / 3


def door_height(z):
    return 1.70 + (z - 1.65) * .81


def relief_bar(name, x, z, width, height, projection, material):
    # A small chamfer makes the relief legible in raking light on the front face.
    rings = []
    for level, span, front in (
        (z - height / 2, width - .008, DOOR_FACE + projection * .55),
        (z - height / 2 + .004, width, DOOR_FACE + projection),
        (z + height / 2 - .004, width, DOOR_FACE + projection),
        (z + height / 2, width - .008, DOOR_FACE + projection * .55),
    ):
        level = door_height(level)
        rings.append([(x - span / 2, -front, level), (x + span / 2, -front, level),
                      (x + span / 2, -.29, level), (x - span / 2, -.29, level)])
    stone(name, rings, GRANITE, material)


def door_ring(x, material):
    rings = []
    for i in range(20):
        angle = math.tau * i / 20
        for_ring = []
        for j in range(6):
            section = math.tau * j / 6
            radius = .020 + .0045 * math.cos(section)
            for_ring.append((x + radius * math.cos(angle),
                             -DOOR_FACE - .003 + .0045 * math.sin(section),
                             door_height(1.76) + radius * math.sin(angle)))
        rings.append(for_ring)
    verts = [point for ring in rings for point in ring]
    faces = [(i * 6 + j, i * 6 + (j + 1) % 6,
              ((i + 1) % 20) * 6 + (j + 1) % 6, ((i + 1) % 20) * 6 + j)
             for i in range(20) for j in range(6)]
    mesh = bpy.data.meshes.new("Carved handle")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    colors = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
    for color in colors.data:
        color.color = (*GRANITE, 1)


def build(material):
    stone("Lower pedestal", [
        square(z, span, lift, lower_pedestal=True, joint_depth=depth)
        for z, span, lift, depth in (
            (0, 1.89, 0, 0), (.038, 1.93, 0, 0), (.105, 1.91, 0, 0),
            (.119, 1.83, 0, 0), (.257, 1.83, 0, 0),
            (.277, 1.95, .008, CAP_JOINT_DEPTH),
            (.382, 1.95, .016, CAP_JOINT_DEPTH),
            (.427, 1.14, 0, 0), (.463, 1.10, 0, 0),
        )
    ], (.33, .31, .27), material)
    stone("Upper pedestal", [square(z, span, pilaster=depth) for z, span, depth in (
        (.463, 1.09, .006), (1.205, 1.075, .006),
    )], GRANITE, material)
    stone("Upper capstone", [square(z, span, lift) for z, span, lift in (
        (1.205, 1.16, 0), (1.240, 1.17, 0), (1.255, 1.46, .007),
        (1.330, 1.46, .010), (1.365, .75, 0), (1.393, .66, 0),
    )], ROOF_STONE, material)
    for index, (base, neck, span, top, seat, lift) in enumerate(ROOFS):
        bottom = (1.393, ROOFS[0][3], ROOFS[1][3])[index]
        stone(f"Body stone {index + 1}", [
            square(bottom, neck, pilaster=.010), square(base, neck, pilaster=.010),
        ], GRANITE, material)
        roof(index + 1, base, neck, span, top, seat, lift, material)
    for half_span, bottom, top in ((.163, 1.340, 1.962), (.132, 1.372, 1.930)):
        for sign in (-1, 1):
            relief_bar("Door frame stile", sign * half_span, (bottom + top) / 2,
                       .018, top - bottom, .008, material)
        for z in (bottom, top):
            relief_bar("Door frame rail", 0, z, 2 * half_span + .018, .017, .008, material)
    for sign in (-1, 1):
        relief_bar("Door leaf", sign * .057, 1.651, .105, .526, .003, material)
        door_ring(sign * .056, material)
    relief_bar("Carved lock", 0, 1.850, .130, .042, .012, material)
    stone("Crown", [
        [(radius * (1 + lobes * math.cos(8 * a)) * math.cos(a),
          radius * (1 + lobes * math.cos(8 * a)) * math.sin(a), z)
         for a in (math.tau * i / 40 for i in range(40))]
        for z, radius, lobes in (
            (3.15, .084, .02), (3.173, .104, .07), (3.203, .092, .05),
            (3.218, .072, .04), (3.239, .100, .06), (3.283, .114, .03),
            (3.333, .105, .025), (3.374, .081, .035), (3.399, .051, .04),
            (HEIGHT, .018, .015),
        )
    ], ROOF_STONE, material)


def verify(scene):
    mesh = next(obj for obj in scene.objects if obj.type == "MESH")
    points = [mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices]
    for axis, (low, high) in enumerate(((-.975, .975), (-.975, .975), (0, HEIGHT))):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def edge(direction, z, offset=0):
        tangent = Vector((-direction.y, direction.x, 0))
        hit, point, *_ = scene.ray_cast(
            depsgraph, 2 * direction + offset * tangent + Vector((0, 0, z)), -direction,
        )
        assert hit
        return point.dot(direction)

    for direction in map(Vector, ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))):
        for base, neck, span, *_ in ROOFS:
            for step in range(4):
                assert abs(edge(direction, base + (step + .5) * STEP)
                           - soffit_width(neck, span, step) / 2) < .001
            assert abs(edge(direction, base + 4 * STEP + .024) - span / 2) < .001
    front = Vector((0, -1, 0))
    for sign in (-1, 1):
        assert edge(front, door_height(1.76), sign * .076) > edge(front, door_height(1.76), sign * .056) + .003
    assert edge(front, door_height(1.850)) > edge(front, door_height(1.81)) + .010
    for z in (.293, .330, .366):
        assert abs(edge(front, z) - (.975 - CAP_JOINT_DEPTH)) < .001
        for offset in (-.014, .014):
            assert abs(edge(front, z, offset) - .975) < .001
    assert abs(edge(front, .190) - .915) < .001
    print("Reimport passed: bounds, soffits, eaves, door relief and lower cap joint.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 650
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.48, 0.53, 0.61, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.50
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 4))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1.65)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 460
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("revision-courtyard", (3.7, -7.5, 2.70), (0, 0, 1.70), 4.03),
        ("revision-cap-joint", (1.15, -4.0, 1.18), (0, 0, .40), 2.50),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    granite = bpy.data.materials.new("Weathered granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Stone"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.91
    granite.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Lower pedestal"]
    bpy.ops.object.join()
    bpy.context.object.name = "Yeongguksa pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

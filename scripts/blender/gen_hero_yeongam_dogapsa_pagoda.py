"""Build the restored Dogapsa pagoda. Use -- --review to check the exported GLB."""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ID = "yeongam-dogapsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT = 5.45
STEP = .023
# Soffit start, body span, eave span, next body seat, courses, corner lift.
ROOFS = (
    (2.32, .91, 1.55, 2.78, 5, .026),
    (2.99, .70, 1.33, 3.40, 5, .032),
    (3.61, .64, 1.23, 4.02, 5, .030),
    (4.23, .56, 1.08, 4.61, 4, .027),
    (4.80, .47, .89, 5.09, 3, .025),
)
BASE_SPAN = 2.40
STONE = (.39, .31, .23)
CAP = (.43, .36, .28)
SAMPLES = (-1, -.96, -.90, -.79, -.68, -.48, -.24, -.14, -.10, 0,
           .10, .14, .24, .48, .68, .79, .90, .96)


def square(z, span, lift=0, pilasters=None):
    """Walk the four faces from south through east, north and west."""
    half = span / 2
    for side in range(4):
        for t in SAMPLES:
            inset = 0
            if pilasters is not None:
                left, middle, right = pilasters[side]
                is_raised = (left and t <= -.79) or (right and t >= .79)
                is_raised = is_raised or (middle and abs(t) <= .10)
                if not is_raised:
                    inset = .027 * min(1, (1 - abs(t)) / .10)
            tangent, face = t * half, half - inset
            x, y = ((tangent, -face), (face, tangent), (-tangent, face), (-face, -tangent))[side]
            yield x, y, z + lift * abs(t)**5


def stone(name, rings, tone, material):
    rings = [list(ring) for ring in rings]
    width = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(width)))]
    for bottom in range(0, len(vertices) - width, width):
        for i in range(width):
            other = (i + 1) % width
            faces.append((bottom + i, bottom + other, bottom + width + other, bottom + width + i))
    faces.append(tuple(range(len(vertices) - width, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color_layer = mesh.color_attributes.new(name="Granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(mesh.vertices, color_layer.data):
        p = vertex.co
        variation = noise(p * 7.5) * .17 + noise(p * 43) * .13
        color.color = (*(channel * (1 + variation) for channel in tone), 1)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def soffit_width(body, eave, courses, course):
    inner = body + .024
    outer = eave - .13
    return inner + (outer - inner) * course / (courses - 1)


def build(material):
    # The restored lower tier is shallow. Relief on the taller upper tier
    # indicates its broad corner posts and central supports.
    base = stone("Lower pedestal", (square(z, w) for z, w in (
        (0, 2.37), (.036, BASE_SPAN), (.158, BASE_SPAN),
        (.184, 2.36), (.218, 2.23), (.26, 1.53), (.285, 1.47),
    )), CAP, material)
    upper_posts = ((True, True, True),) * 4
    stone("Upper pedestal", (square(z, 1.46, pilasters=upper_posts) for z in (.285, 1.235)),
          STONE, material)
    stone("Upper cap", (square(z, w, lift) for z, w, lift in (
        (1.235, 1.95, 0), (1.275, 2.01, 0), (1.422, 2.01, .013),
        (1.456, 1.94, .012), (1.487, .99, 0), (1.51, .94, 0),
    )), CAP, material)

    bottom = 1.51
    for tier, (z, body, eave, top, courses, lift) in enumerate(ROOFS, 1):
        posts = ((True, False, True),) * 4
        stone(f"Story {tier}", (square(level, w, pilasters=posts) for level, w in (
            (bottom, body + .015), (z, body),
        )), STONE, material)
        profile = []
        for course in range(courses):
            w = soffit_width(body, eave, courses, course)
            level = z + course * STEP
            profile.extend((square(level, w), square(level + STEP, w)))
        edge = z + courses * STEP
        seat = ROOFS[tier][1] + .035 if tier < len(ROOFS) else .385
        profile.extend((
            square(edge, eave - .058),
            square(edge + .092, eave, lift),
            square(edge + .130, eave - .045, lift),
            square(top - .044, seat + .060),
            square(top - .027, seat),
            square(top, seat),
        ))
        tone = (.405, .346, .278) if tier in (2, 4) else CAP
        stone(f"Roof {tier}", profile, tone, material)
        bottom = top

    stone("Finial base", (square(z, w) for z, w in (
        (5.09, .38), (5.22, .37), (5.24, .40), (5.27, .34),
    )), STONE, material)
    stone("Finial jewel", (
        ((r * math.cos(a), r * math.sin(a), z) for a in
         (math.tau * i / 28 for i in range(28)))
        for z, r in ((5.27, .108), (5.30, .130), (5.34, .125), (5.39, .092),
                     (5.425, .058), (HEIGHT, .013))
    ), CAP, material)
    return base


def verify(scene):
    points = [obj.matrix_world @ vertex.co
              for obj in scene.objects if obj.type == "MESH" for vertex in obj.data.vertices]
    for axis, bounds in enumerate(((-BASE_SPAN / 2, BASE_SPAN / 2),
                                   (-BASE_SPAN / 2, BASE_SPAN / 2), (0, HEIGHT))):
        actual = min(p[axis] for p in points), max(p[axis] for p in points)
        assert all(abs(a - b) < .001 for a, b in zip(actual, bounds)), actual

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for direction in map(Vector, ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))):
        for z, body, eave, _, courses, _ in ROOFS:
            samples = [(z + (i + .5) * STEP, soffit_width(body, eave, courses, i))
                       for i in range(courses)]
            samples.append((z + courses * STEP + .092, eave))
            for level, span in samples:
                origin = 2 * direction + Vector((0, 0, level))
                hit, point, *_ = scene.ray_cast(depsgraph, origin, -direction)
                assert hit and abs(point.dot(direction) - span / 2) < .001, (level, span)
    print("Reimport passed: overall bounds, 20 eave spans and 88 soffit samples (5/5/5/4/3).")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 680
    scene.render.resolution_y = 840
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.48, .53, .61, 1)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .52
    bpy.ops.object.light_add(type="AREA", location=(-3, -4, 7))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 3)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 690
    light.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("courtyard", (4.1, -12, 2.82), (0, 0, 2.73), 6.20),
        ("soffits", (2.4, -5.3, 1.34), (0, 0, 3.84), 3.70),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    base = build(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    base.name = ID
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

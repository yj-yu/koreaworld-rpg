"""Build the Heungguksa arch bridge. Pass -- --review to check the exported GLB."""
import math
from pathlib import Path
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_goseong_geonbongsa_neungpagyo import (
    AUDIT, ROOT, clip, colors, faces, prism, strip, vertices,
)

ASSET = "yeosu-heungguksa-honggyo"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALF_LENGTH = 20.0
HALF_SPAN = 5.65
HALF_BARREL = 1.725
CROWN = 4.94
RING = .48
COURSES = 29
JOINT = (.14, .128, .106)
GRANITE = (.35, .33, .29)
RUBBLE = (.25, .22, .17)
rng = random.Random(563)


def arch(angle, offset=0):
    return (HALF_SPAN + offset) * math.cos(angle), (CROWN + offset) * math.sin(angle)


def deck(x):
    return 5.47 - .065 * abs(x)


def bank(x):
    return .295 * max(0, abs(x) - HALF_SPAN - RING)


def flare(x):
    return .085 * max(0, abs(x) - HALF_SPAN - RING)


def flared_prism(profile, ymin, ymax, tint, variation=0):
    # Split at the flare transitions so every extruded fascia stays planar.
    shoulder = HALF_SPAN + RING
    boundaries = (-HALF_LENGTH, -shoulder, shoulder, HALF_LENGTH)
    for left, right in zip(boundaries, boundaries[1:]):
        if max(x for x, _ in profile) <= left or min(x for x, _ in profile) >= right:
            continue
        panel = clip(clip(profile, 0, left, 1), 0, right, -1)
        if len(panel) < 3:
            continue
        start = len(vertices)
        prism(panel, ymin, ymax, tint, variation)
        for i in range(start, len(vertices)):
            x, y, z = vertices[i]
            vertices[i] = x, y * (1 + flare(x) / HALF_BARREL), z


def barrel():
    # Leave a recessed backing so the joints remain visible on the soffit.
    angles = [i * math.pi / (2 * COURSES) for i in range(2 * COURSES + 1)]
    prism([arch(a, .014) for a in angles]
          + [arch(a, RING) for a in reversed(angles)],
          -HALF_BARREL + .022, HALF_BARREL - .022, JOINT)
    for i in range(COURSES):
        a, mid, b = angles[2 * i:2 * i + 3]
        samples = (a + .0012, mid, b - .0012)
        profile = [arch(t) for t in samples] + [arch(t, RING) for t in reversed(samples)]
        # The barrel shows longitudinal joints. The exact as-built bond is unresolved.
        stagger = .14 * (-1) ** i
        joints = (-.58 + stagger, .58 + stagger) if i != COURSES // 2 else (0,)
        edges = (-HALF_BARREL, *joints, HALF_BARREL)
        for j, (low, high) in enumerate(zip(edges, edges[1:])):
            prism(profile, low + (.008 if j else 0),
                  high - (.008 if high < HALF_BARREL else 0), GRANITE, .22)

    # End blocks on the crown project from both elevations. Keep the carving
    # at silhouette scale where the public close views only show its mass.
    profile = [(-.25, 5.34), (.25, 5.34), (.25, 4.99), (.15, 4.82),
               (-.12, 4.78), (-.24, 4.91)]
    for low, high in ((-2.14, -1.69), (1.69, 2.14)):
        prism(profile, low, high, (.29, .27, .23))


def wings():
    for side in (-1, 1):
        profile = [(HALF_LENGTH, bank(HALF_LENGTH)), (HALF_SPAN + RING - .012, 0)]
        profile += [arch(i * math.pi / (2 * COURSES), RING - .012)
                    for i in range(COURSES + 1)]
        profile += [(0, deck(0) - .055), (HALF_LENGTH, deck(HALF_LENGTH) - .055)]
        profile = [(side * x, z) for x, z in profile]
        flared_prism(profile, -1.692, 1.692, JOINT)

        # Low irregular courses change stone length and seam positions by row.
        low = 0
        while low < deck(0):
            high = low + rng.uniform(.28, .49)
            course = clip(clip(profile, 1, low + .009, 1), 1, high - .01, -1)
            left = -HALF_LENGTH
            while left < HALF_LENGTH:
                right = min(left + rng.uniform(.51, 1.38), HALF_LENGTH)
                stone = clip(clip(course, 0, left + .011, 1), 0, right - .012, -1)
                if len(stone) >= 3:
                    # Chamfer the face outline to distinguish rubble from the dressed ring.
                    chipped = []
                    for a, b in zip(stone, stone[1:] + stone[:1]):
                        fraction = rng.uniform(.08, .19)
                        chipped.extend((Vector(a).lerp(b, fraction),
                                        Vector(b).lerp(a, fraction)))
                    for direction in (-1, 1):
                        outer = 1.704 + rng.uniform(.01, .06)
                        ymin, ymax = sorted((direction * 1.675, direction * outer))
                        flared_prism(chipped, ymin, ymax, RUBBLE, .46)
                left = right
            low = high

    flared_prism(strip(-HALF_LENGTH, HALF_LENGTH, lambda x: deck(x) - .08, deck),
                  -1.70, 1.70, (.36, .31, .23))
    for i in range(40):
        left = i - HALF_LENGTH
        coping = strip(left, left + .985, lambda x: deck(x) - .15,
                       lambda x: deck(x) + .03)
        for ymin, ymax in ((-1.81, -1.56), (1.56, 1.81)):
            flared_prism(coping, ymin, ymax, GRANITE, .18)
    for x in range(-7, 8, 2):
        corbel = strip(x - .14, x + .14, lambda x: deck(x) - .31, lambda x: deck(x) - .10)
        for ymin, ymax in ((-1.91, -1.69), (1.69, 1.91)):
            flared_prism(corbel, ymin, ymax, GRANITE, .15)


def export():
    barrel()
    wings()
    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    tint = mesh.color_attributes.new(name="StoneColor", type="FLOAT_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for loop in polygon.loop_indices:
            tint.data[loop].color = color
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    material = bpy.data.materials.new("Granite and earth")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "StoneColor"
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                             use_selection=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
    for axis, bound, expected in ((0, min, -20), (0, max, 20), (2, min, 0), (2, max, 5.5)):
        assert abs(bound(p[axis] for p in points) - expected) < .003
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def ray(origin, direction):
        hit, location, *_ = scene.ray_cast(depsgraph, origin, direction)
        return location if hit else None

    for x in (-5.60, -3, 0, 3, 5.60):
        assert ray((x, -4, .30), (0, 1, 0)) is None
    for y in (-1.5, 0, 1.5):
        assert abs(ray((0, y, 4), (0, 0, 1)).z - CROWN) < .018
    for direction in (-1, 1):
        assert abs(ray((0, direction * 4, 5.14), (0, -direction, 0)).y) > 2.13
        assert abs(ray((.30, direction * 4, 5.14), (0, -direction, 0)).y) < 1.74
        assert abs(ray((15, direction * 4, 3.75), (0, -direction, 0)).y) > 2.40
    print("Verified 40 m length, 5.5 m height, clear barrel, bilateral crown projections and flared wings")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.55, .58, .64, 1)
    background.inputs["Strength"].default_value = .65
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 600
    scene.render.image_settings.file_format = "JPEG"
    bpy.ops.object.light_add(type="SUN", rotation=(.58, -.46, -.30))
    bpy.context.object.data.energy = 2.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for name, location, target, scale in (
        ("elevation", (0, -40, 8), (0, 0, 2.6), 43),
        ("barrel", (-10, -15, 2.0), (0, 0, 2.9), 17),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    export()
    if "--review" in sys.argv:
        review()

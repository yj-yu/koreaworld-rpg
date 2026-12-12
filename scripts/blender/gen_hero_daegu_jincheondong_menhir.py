"""Build the Jincheon-dong menhir and its present park terrace in meters."""
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, colored_mesh, stone

ASSET = "daegu-jincheondong-menhir"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALF_WIDTH = 5.5
HALF_LENGTH = 11.0
TURF = .60
CAP = .64

# Original plan and crown profile. The south view has a high left shoulder;
# the east view shows the low face in front of a narrower, higher crown.
OUTLINE = (
    (-.60, -.49, 1.37), (-.31, -.55, 1.40), (-.03, -.53, 1.21),
    (.25, -.48, 1.10), (.50, -.40, .99), (.72, -.26, .84),
    (.75, -.01, .94), (.68, .24, 1.07), (.43, .47, 1.16),
    (.03, .55, 1.22), (-.34, .50, 1.29), (-.59, .31, 1.30),
    (-.75, .05, 1.28), (-.72, -.25, 1.32),
)


def menhir(material):
    rings = []
    for level, shrink, shift in ((0, 1, 0), (.12, .96, 0), (.36, .93, -.026),
                                 (.62, .91, -.055), (.84, .86, -.075),
                                 (.97, .76, -.098)):
        ring = []
        for x, y, crown in OUTLINE:
            noise = noise_vector(Vector((8 * x, 8 * y, 7 * level)))
            roughness = .022 if 0 < level < .97 else 0
            ring.append((x * shrink + shift + roughness * noise.x,
                         y * shrink - level * .12 + roughness * noise.y,
                         TURF + level * crown + roughness * noise.z))
        rings.append(ring)
    rings.append([(x * .42 - .17, y * .39 - .13,
                   TURF + 1.25 - .15 * x - .07 * y) for x, y, _ in OUTLINE])
    stone("Standing granite", rings, material, .72)
    obj = bpy.data.objects["Standing granite"]
    bpy.context.view_layer.objects.active = obj
    subdivision = obj.modifiers.new("Granite surface sampling", "SUBSURF")
    subdivision.subdivision_type = "SIMPLE"
    subdivision.levels = 2
    bpy.ops.object.modifier_apply(modifier=subdivision.name)
    normals = [vertex.normal.copy() for vertex in obj.data.vertices]
    for vertex, color in zip(obj.data.vertices, obj.data.color_attributes["Granite"].data):
        x, y, z = vertex.co
        # Warm weathered granite with subdued vertical mineral streaks.
        streak = noise_vector(Vector((x * 22, y * 22, z * 4))).x
        grain = noise_vector(vertex.co * 68).x
        wear = noise_vector(vertex.co * 13).x
        fade = min(1, max(0, (z - TURF) / .10))
        vertex.co += normals[vertex.index] * fade * (.026 * wear + .005 * grain)
        tone = 1 + .26 * streak + .24 * grain + .21 * wear
        red, green, blue, alpha = color.color
        color.color = (red * tone, green * .92 * tone, blue * .82 * tone, alpha)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True


def masonry(material):
    rng = Random(4501)
    # Thin bed joints and staggered blocks beneath a broad coping.
    for side in range(4):
        long_side = side % 2 == 1
        half_run = HALF_LENGTH if long_side else HALF_WIDTH
        half_cross = HALF_WIDTH if long_side else HALF_LENGTH
        for course in range(5):
            cap = course == 4
            # Adjacent sides alternate which one carries the corner stone.
            full_run = side % 2 == course % 2
            depth = .33 if cap else .27
            start = -half_run + (0 if full_run else depth)
            end = half_run - (0 if full_run else depth)
            cursor = start
            while cursor < end - .02:
                run = rng.uniform(.32, .80)
                if cursor == start and course % 2:
                    run *= .60
                stop = end if end - cursor - run < .22 else cursor + run
                lower = course * .128 + (0 if course == 0 else .008)
                upper = (course + 1) * .128 - (0 if cap else .006)
                lip = 0 if cap else rng.uniform(.012, .039)
                outside = half_cross - lip
                bevel = min(.026, (stop - cursor) / 5)
                a, b = cursor + .004, stop - .004
                inner = half_cross - depth
                plan = ((a + bevel, -outside), (b - bevel, -outside),
                        (b, -outside + bevel), (b, -inner),
                        (a, -inner), (a, -outside + bevel))
                rings = []
                for z in (lower, upper):
                    rings.append([((u, v), (-v, u), (-u, -v), (v, -u))[side] + (z,)
                                  for u, v in plan])
                stone("Coping" if cap else "Wall block", rings, material,
                      rng.uniform(.83, 1.08) if cap else rng.uniform(.67, 1.03))
                cursor = stop


def terrace_fill(material):
    width = HALF_WIDTH - .22
    length = HALF_LENGTH - .22
    columns, rows = 22, 44
    points = [(-width + 2 * width * x / columns, -length + 2 * length * y / rows, TURF)
              for y in range(rows + 1) for x in range(columns + 1)]
    stride = columns + 1
    faces = [(i, i + 1, i + 1 + stride, i + stride)
             for y in range(rows) for x in range(columns)
             for i in (y * stride + x,)]
    # Perimeter skirt closes the joints behind the individual stones.
    edge = (list(range(stride))
            + [y * stride + columns for y in range(1, rows + 1)]
            + [rows * stride + x for x in range(columns - 1, -1, -1)]
            + [y * stride for y in range(rows - 1, 0, -1)])
    start = len(points)
    points.extend((points[i][0], points[i][1], 0) for i in edge)
    for n, i in enumerate(edge):
        following = (n + 1) % len(edge)
        faces.append((edge[following], i, start + n, start + following))
    faces.append(tuple(reversed(range(start, len(points)))))
    colored_mesh("Dormant terrace turf", points, faces, material, 1)
    obj = bpy.data.objects["Dormant terrace turf"]
    for vertex, color in zip(obj.data.vertices, obj.data.color_attributes["Granite"].data):
        variation = noise_vector(vertex.co * 1.15).x
        color.color = (.29 + .13 * variation, .25 + .10 * variation,
                       .13 + .065 * variation, 1)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = [item for item in scene.objects if item.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    for axis, (low, high) in enumerate(((-HALF_WIDTH, HALF_WIDTH),
                                       (-HALF_LENGTH, HALF_LENGTH))):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - 2.0) < .025
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x, y, height in ((-.29, .03, 1.96), (.49, -.11, 1.48), (1, 0, TURF)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, y, 4), (0, 0, -1))
        assert hit and abs(point.z - height) < .13, (x, y, point)
    # Find stone and cap at the center of six stations on the long face.
    # The cap projects in front of the body courses at every station.
    for y in (-8.71, -5.16, -2.13, 1.49, 4.76, 7.39):
        for z, projection in ((.32, .012), (.59, 0)):
            hit, point, *_ = scene.ray_cast(depsgraph, (7, y, z), (-1, 0, 0))
            assert hit and HALF_WIDTH - .075 < point.x <= HALF_WIDTH - projection + .001
    print("GLB reimport passed: bounds, descending crown, turf and projecting coping.")

    scene.view_settings.view_transform = "AgX"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 880
    scene.render.resolution_y = 620
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Park sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.65, .70, .78, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .35
    bpy.ops.object.light_add(type="SUN", rotation=(.46, -.54, -.32))
    bpy.context.object.data.energy = 2.2
    bpy.context.object.data.angle = .14
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, location, target, lens in (
        ("south", (.04, -5.8, 1.82), (0, 0, 1.25), 73),
        ("east", (5.7, -.45, 1.92), (0, 0, 1.25), 73),
        ("terrace-oblique", (9.4, -15.8, 2.65), (0, -3.4, .5), 25),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Stone and lawn")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .94
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    menhir(material)
    masonry(material)
    terrace_fill(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Standing granite"]
    bpy.ops.object.join()
    bpy.context.object.name = "Jincheon-dong menhir and stone terrace"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

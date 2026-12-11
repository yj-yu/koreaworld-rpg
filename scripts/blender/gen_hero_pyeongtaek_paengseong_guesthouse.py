"""Build the Paengseong Guesthouse main hall. Use -- --review to inspect the GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, mesh, parts, post, roof_face, tube,
)

ASSET = "pyeongtaek-paengseong-guesthouse"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
CENTER_POSTS = (-3.45, -1.15, 1.15, 3.45)
WING_POSTS = (3.53, 5.73, 7.93, 10.13)
PLINTH = .33


def block(color, center, size, variation=0):
    box(ASSET, color, center, size, variation)


def frame():
    block("granite", (0, 0, PLINTH / 2), (21.03, 5.84, PLINTH), .12)
    for side in (-1, 1):
        # The outer wing bay is an open timber-floored daechong.
        block("deck", (side * 8.98, .04, .39), (2.30, 4.60, .14))
        for i in range(12):
            block("deck", (side * 8.98, -2.08 + .38 * i, .47),
                  (2.30, .375, .022), .10)
        for x in WING_POSTS:
            for y in (-2.34, 2.28):
                post(ASSET, "granite", side * x, y,
                     ((PLINTH, .22, .23), (.47, .18, .17)), 8, .12)
                post(ASSET, "wood", side * x, y, ((.46, .124, .124),
                     (1.4, .133, .133), (2.98, .115, .115)), 10)
        for y in (-2.34, 2.28):
            block("jade", (side * 6.83, y, 2.99), (6.85, .23, .25))
        for y in (-.95, 2.25):
            block("panel", (side * 5.72, y, 1.58), (4.28, .14, 2.48))
            for x in (3.59, 5.73, 7.87):
                block("wood", (side * x, y, 1.59), (.15, .20, 2.53))
            block("wood", (side * 5.73, y, 1.12), (4.26, .19, .12))
        block("panel", (side * 3.56, .65, 1.58), (.14, 3.22, 2.48))
        block("panel", (side * 7.90, .65, 1.58), (.14, 3.22, 2.48))
        block("wood", (side * 5.73, -.95, 2.82), (4.39, .20, .23))
        block("wood", (side * 7.90, .65, 2.82), (.20, 3.22, .23))
        for i in range(2):
            y = .46 + .49 * i
            block("jade", (side * 7.99, y, 1.44), (.065, .46, 1.70))
            for j in range(5):
                block("trim", (side * 8.03, y - .16 + .08 * j, 1.65), (.025, .017, 1.12))
        for i in range(2):
            x = side * (6.20 + .57 * i)
            block("jade", (x, -1.04, 1.40), (.52, .065, 1.68))
            for j in range(5):
                block("trim", (x - .19 + .095 * j, -1.08, 1.64), (.016, .026, 1.10))
        # The central hall stands above the wing framing, with projecting ikgong arms.
        for x in CENTER_POSTS:
            y = side * 2.35
            post(ASSET, "granite", x, y, ((PLINTH, .24, .25), (.48, .19, .18)), 8, .10)
            post(ASSET, "wood", x, y,
                 ((.46, .155, .155), (1.58, .169, .169), (3.48, .142, .142)), 12)
            block("jade", (x, y, 3.43), (.39, .40, .19))
            profile = ((-.22, 3.40), (.22, 3.40), (.42, 3.50),
                       (.51, 3.66), (-.22, 3.65))
            vertices = [(x + dx, y + side * reach, z) for dx in (-.10, .10)
                        for reach, z in profile]
            faces = [(0, 4, 3, 2, 1), (5, 6, 7, 8, 9)]
            faces += [(i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)]
            mesh(ASSET, "jade", vertices, faces)
        block("jade", (0, side * 2.35, 3.54), (7.24, .26, .22))

    # Set the grille behind the front column line to preserve the open porch.
    for left, right in zip(CENTER_POSTS, CENTER_POSTS[1:]):
        x = (left + right) / 2
        block("panel", (x, 2.28, 1.90), (2.24, .16, 3.10))
        block("wood", (x, 2.37, 1.13), (2.26, .15, .12))
        block("wood", (x, -.98, .56), (2.25, .15, .36))
        for height in (.76, 1.54, 2.62, 3.26):
            block("wood", (x, -.98, height), (2.24, .13, .10))
        for i in range(15):
            block("wood", (left + .12 + i * .147, -.98, 1.99), (.049, .095, 2.51))
    for side in (-1, 1):
        block("panel", (side * 3.45, .65, 1.89), (.15, 3.24, 3.10))


def roof(center, half_width, eave, rise, outer_hip=0):
    depth = 3.18
    shoulder = half_width - 1.03

    def slope(t):
        return rise * (.24 * t + .76 * t**1.6)

    def front(side, u, t):
        inset = min(1, t * 2) * (half_width - shoulder)
        join = (u * outer_hip + 1) / 2 if outer_hip else 0
        return (center + u * half_width - outer_hip * join * inset,
                side * depth * (1 - t),
                eave + slope(t) + (.22 * u**6) * (1 - t) + .17 * u**2 * t)

    for side in (-1, 1):
        roof_face(ASSET, lambda u, t: front(side, u, t), 2 * half_width)
    tube(ASSET, "ridge", [front(1, i / 12, 1) for i in range(-12, 13)], .106, 8)
    for end in (-1, 1):
        start = .5 if end == outer_hip else 0
        edge = [front(1, end, start + (1 - start) * i / 12) for i in range(13)]
        edge += [front(-1, end, start + (1 - start) * i / 12) for i in range(11, -1, -1)]
        if end == outer_hip:
            def hip(u, t):
                x, y, z = front(1, end, .5 * t)
                return (x, u * y, z - .22 * (1 - u**6) * (1 - .5 * t))

            roof_face(ASSET, hip, 2 * depth)
            for side in (-1, 1):
                tube(ASSET, "ridge", [front(side, end, i / 24) for i in range(13)], .075)
        bottom = min(p[2] for p in edge) - .14
        outline = [(x, y, z - .10) for x, y, z in edge]
        outline.extend([(edge[-1][0], edge[-1][1], bottom),
                        (edge[0][0], edge[0][1], bottom)])
        mesh(ASSET, "jade", outline, [tuple(range(len(outline)))])
        tube(ASSET, "ridge", edge, .073, 8)
    if not outer_hip:
        for end in (-1, 1):
            x, _, z = front(1, end, 1)
            post(ASSET, "ridge", x, 0,
                 ((z, .12, .09), (z + .15, .11, .08), (z + .25, .065, .055)), 8)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(granite=(.40, .37, .31), panel=(.29, .148, .118))
    frame()
    roof(0, 3.91, 3.89, 1.57)
    for side in (-1, 1):
        roof(side * 7.12, 3.83, 3.32, 1.38, side)

    vertices, faces, colors, shading = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    material = bpy.data.materials.new("Painted timber, stone and tile")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .87
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Color"
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color, smooth in zip(data.polygons, colors, shading):
        polygon.use_smooth = smooth
        for index in polygon.loop_indices:
            layer.data[index].color = color
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                             export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = scene.objects
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    assert abs(bounds[2][0]) < .001
    assert all(abs(low + high) < .001 for low, high in bounds[:2])
    graph = bpy.context.evaluated_depsgraph_get()
    for side in (-1, 1):
        opening = scene.ray_cast(graph, (side * 9, -3, 1.44), (0, 1, 0), distance=6)
        room = scene.ray_cast(graph, (side * 6, -3, 1.44), (0, 1, 0), distance=6)
        assert not opening[0] and room[0]
    print("Reimport passed: centered ground origin and two open wing-end bays:", bounds)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1100, 550
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.40, .49, .63, 1)
    background.inputs[1].default_value = .62
    data = bpy.data.lights.new("Sun", "SUN")
    data.energy, data.angle = 2.0, .28
    light = bpy.data.objects.new("Sun", data)
    scene.collection.objects.link(light)
    light.rotation_euler = (.48, -.42, -.30)

    camera_data = bpy.data.cameras.new("Audit camera")
    camera_data.lens = 34
    camera = bpy.data.objects.new("Audit camera", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    for label, position, target in (
        ("courtyard", (11, -23, 3.5), (0, 0, 2.65)),
        ("wing-and-brackets", (13.4, -9.7, 1.55), (5.7, -.7, 2.32)),
        ("rear", (15.7, 18, 3.1), (1, 0, 2.59)),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

"""Build the relocated Godae-ri table dolmen. Add -- --review to inspect the GLB."""
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
NAME = "yanggu-godaeri-dolmen"
GLB = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Plan stations around the capstone, in meters. Blender -Y is the approach.
PLAN = [(-1.85, -.52), (-1.72, -1.20), (-1.24, -1.63), (-.66, -1.75),
        (.14, -1.71), (.86, -1.66), (1.54, -1.48), (1.79, -.93),
        (1.85, -.28), (1.71, .41), (1.59, 1.10), (1.20, 1.63),
        (.60, 1.75), (-.15, 1.69), (-.88, 1.64), (-1.54, 1.36),
        (-1.77, .80), (-1.80, .15)]


def build():
    vertices, faces, colors = [], [], []
    rng = random.Random(419)

    def rock(rings, palette):
        start, sides = len(vertices), len(rings[0])
        for ring, tone in zip(rings, palette):
            vertices.extend(ring)
            for _ in ring:
                shade = rng.uniform(.82, 1.16)
                colors.append((*[channel * shade for channel in tone], 1))
        faces.append(tuple(start + i for i in reversed(range(sides))))
        for row in range(len(rings) - 1):
            for i in range(sides):
                a = start + row * sides + i
                b = start + row * sides + (i + 1) % sides
                if (i + row) % 2:
                    faces.extend(((a, b, a + sides), (b, b + sides, a + sides)))
                else:
                    faces.extend(((a, b, b + sides), (a, b + sides, a + sides)))
        top = start + (len(rings) - 1) * sides
        center = len(vertices)
        vertices.append(tuple(sum(v[axis] for v in rings[-1]) / sides for axis in range(3)))
        colors.append((*palette[-1], 1))
        faces.extend((top + i, top + (i + 1) % sides, center) for i in range(sides))

    cap = []
    for scale, height, roughness in ((.55, .76, .018), (.78, .80, .045),
                                     (.91, .94, .067), (.95, 1.05, .047),
                                     (.94, 1.12, .047), (1, 1.20, .07),
                                     (.96, 1.39, .065), (.87, 1.48, .055),
                                     (.56, 1.49, .041)):
        cap.append([(x * scale, y * scale,
                     height - .026 * x + .024 * y + .035 * math.sin(2.8 * x + 1.7 * y)
                     + rng.uniform(-roughness, roughness))
                    for x, y in PLAN])
    rock(cap, [(.13, .10, .079), (.18, .14, .112), (.24, .19, .154),
               (.28, .235, .199), (.19, .158, .138), (.29, .246, .214),
               (.30, .259, .23), (.29, .276, .252), (.31, .288, .25)])

    # The surviving slabs are deep in plan and leave both ends of the chamber open.
    for x, depth, lean, offset in ((-.68, 1.44, .17, -.09), (.63, 1.36, -.08, .10)):
        outline = [(-.28, -.88), (.16, -1), (.25, -.78), (.23, .75),
                   (.11, 1), (-.20, .89), (-.27, .55)]
        rings = [[(x + dx * scale + lean * height, offset + dy * depth * scale / 2,
                   height + (rng.uniform(-.025, .025) if height else 0))
                  for dx, dy in outline]
                 for scale, height in ((1, 0), (1.01, .23), (.91, .59), (.84, .86))]
        rock(rings, [(.22, .202, .163), (.28, .262, .221),
                     (.30, .281, .247), (.25, .229, .20)])

    mesh = bpy.data.meshes.new("Capstone and two support slabs")
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()

    finish = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for target, color in zip(finish.data, colors):
        target.color = color
    mesh.color_attributes.active_color = finish
    material = bpy.data.materials.new("Weathered stone")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .91
    attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = finish.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Godae-ri dolmen", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    rock, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [rock.matrix_world @ vertex.co for vertex in rock.data.vertices]
    bounds = [(min(v[i] for v in points), max(v[i] for v in points)) for i in range(3)]
    for axis, width in enumerate((3.70, 3.50)):
        assert math.isclose(bounds[axis][1] - bounds[axis][0], width, abs_tol=.001)
    assert math.isclose(bounds[2][0], 0, abs_tol=.001) and 1.49 < bounds[2][1] < 1.65
    graph = bpy.context.evaluated_depsgraph_get()
    for side in (-1, 1):
        for x in (-.65, .60):
            hit, location, *_ = scene.ray_cast(graph, (x, side * 2, .38), (0, -side, 0))
            assert hit and .46 < abs(location.y) < .89, location
        assert not scene.ray_cast(graph, (0, side * 2, .38), (0, -side, 0))[0]
    for y in (-1.45, 1.45):
        hit, location, *_ = scene.ray_cast(graph, (0, y, .40), (0, 0, 1))
        assert hit and .78 < location.z < 1.25, location
    print(f"Verified capstone spread and overhang, grade and two open chamber ends. Bounds {bounds}")

    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.79, .86, 1, 1)
    background.inputs[1].default_value = .55
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.005))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.17, .19, .14, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(.48, -.55, -.13))
    bpy.context.object.data.energy = 2.1
    bpy.context.object.data.angle = .10
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 900
    scene.render.resolution_y = 620
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for name, eye, target, lens in (
        ("park-approach", (-.55, -8.5, 1.76), (0, 0, .78), 48),
        ("chamber-oblique", (4.6, 7.1, 1.25), (0, .05, .67), 46),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{NAME}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()

"""Build and check the Gwangyang Jungheungsanseong pagoda in Blender."""

import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gwangyang-jungheungsanseong-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.8  # Published overall height.
# Estimated body base, roof underside, roof top, body span, eave span.
STORIES = (
    (1.95, 2.66, 3.00, .84, 1.22),
    (3.00, 3.25, 3.45, .61, 1.04),
    (3.45, 3.59, 3.75, .49, .91),
)
EDGE = ((-.98, -1), (-.7, -1), (-.35, -1), (0, -1),
        (.35, -1), (.7, -1), (.98, -1))


def quarter_turn(x, y, turns):
    return ((x, y), (-y, x), (-x, -y), (y, -x))[turns]


def roof_steps(body, eave):
    return tuple(body + (eave - body) * fraction for fraction in (.15, .32, .49))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces = [], []

    def stone(sections, edge=EDGE):
        outline = [quarter_turn(x, y, turn) for turn in range(4) for x, y in edge]
        start, size = len(vertices), len(outline)
        for z, width, lift in sections:
            vertices.extend((x * width / 2, y * width / 2,
                             z + lift * min(abs(x), abs(y)) ** 5) for x, y in outline)
        faces.append(tuple(start + i for i in reversed(range(size))))
        for layer in range(len(sections) - 1):
            base = start + layer * size
            for i in range(size):
                j = (i + 1) % size
                faces.append((base + i, base + j, base + j + size, base + i + size))
        faces.append(tuple(range(len(vertices) - size, len(vertices))))

    def pedestal_face(width, bottom, top, posts):
        edge = [(-.98, -1)]
        for x in posts:
            edge.extend(((x - .06, -.95), (x - .04, -1),
                         (x + .04, -1), (x + .06, -.95)))
        edge.append((.98, -1))
        stone(((bottom, width, 0), (top, width, 0)), edge)

    stone(((0, 2.67, 0), (.12, 2.67, 0), (.15, 2.53, 0)))
    pedestal_face(2.44, .15, .49, (-.48, 0, .48))
    stone(((.49, 2.48, 0), (.66, 2.48, 0), (.78, 2.16, 0),
           (.78, 1.79, 0), (.83, 1.69, 0), (.88, 1.69, 0)))
    pedestal_face(1.54, .88, 1.75, (0,))
    stone(((1.75, 1.65, 0), (1.78, 1.65, 0), (1.78, 1.82, 0),
           (1.90, 1.82, 0), (1.90, 1.01, 0), (1.93, 1.01, 0),
           (1.93, .94, 0), (1.95, .94, 0)))

    pilasters = ((-.98, -1), (-.70, -1), (-.64, -.95),
                 (.64, -.95), (.70, -1), (.98, -1))
    for bottom, underside, top, body, eave in STORIES:
        stone(((bottom, body, 0), (underside, body, 0)), pilasters)
        tread = (top - underside) * .095
        profile = []
        for index, width in enumerate(roof_steps(body, eave)):
            z = underside + index * tread
            profile.extend(((z, width, 0), (z + tread, width, 0)))
        lip = underside + 3 * tread
        profile.extend(((lip, eave * .89, 0), (lip + tread, eave, .038),
                        (lip + 2 * tread, eave, .041),
                        (top - tread, body * .84, 0), (top, body * .81, 0)))
        stone(profile)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    tower = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(tower)

    def rounded_stone(location, scale, segments=12):
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=segments, ring_count=6, location=location)
        bpy.context.object.scale = scale

    # Shallow original relief masses mark the carved fields at game scale.
    for turn in range(4):
        for x in (-.36, .36):
            world_x, world_y = quarter_turn(x, -.728, turn)
            rounded_stone((world_x, world_y, 1.29), (.117, .084, .278))
            bpy.context.object.rotation_euler.z = turn * math.pi / 2
            world_x, world_y = quarter_turn(x, -.737, turn)
            rounded_stone((world_x, world_y, 1.59), (.065, .071, .080))
        for z, span, rise in ((2.13, .219, .053), (2.28, .159, .143), (2.45, .071, .080)):
            x, y = quarter_turn(0, -.407, turn)
            rounded_stone((x, y, z), (span, .041, rise))
            bpy.context.object.rotation_euler.z = turn * math.pi / 2
    rounded_stone((0, 0, 3.742), (.13, .13, HEIGHT - 3.742), segments=16)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = tower
    bpy.ops.object.join()
    material = bpy.data.materials.new("pale-weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .91
    colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="CORNER")
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = colors.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    for face in mesh.polygons:
        tone = .88 + .12 * abs(face.normal.z) + .05 * math.sin(face.index * 1.71)
        for index in face.loop_indices:
            colors.data[index].color = (.54 * tone, .525 * tone, .482 * tone, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    tower, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [tower.matrix_world @ vertex.co for vertex in tower.data.vertices]
    for axis, low, high in ((0, -1.335, 1.335), (1, -1.335, 1.335), (2, 0, HEIGHT)):
        assert math.isclose(min(p[axis] for p in points), low, abs_tol=1e-5)
        assert math.isclose(max(p[axis] for p in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()
    for turn in range(4):
        outward = Vector((*quarter_turn(0, -1, turn), 0))
        tangent = Vector((*quarter_turn(1, 0, turn), 0))

        def face_depth(z, offset=0):
            origin = 4 * outward + offset * tangent + Vector((0, 0, z))
            hit, point, *_ = scene.ray_cast(graph, origin, -outward)
            assert hit, origin
            return point.dot(outward)

        for bottom, underside, top, body, eave in STORIES:
            tread = (top - underside) * .095
            for i, span in enumerate(roof_steps(body, eave)):
                assert math.isclose(face_depth(underside + (i + .5) * tread),
                                    span / 2, abs_tol=1e-5)
            assert math.isclose(face_depth(underside + 4.5 * tread), eave / 2, abs_tol=1e-5)
        # The center pier stands forward of the flat fields, with relief in each field.
        assert face_depth(1.30) > face_depth(1.30, .16) + .03
        for x in (-.36, .36):
            assert face_depth(1.30, x) > face_depth(1.30) + .03
    print("GLB reimport passed: bounds, 12 eave spans, 36 soffit steps and paired pedestal relief on all faces.")


if __name__ == "__main__":
    build()
    verify()

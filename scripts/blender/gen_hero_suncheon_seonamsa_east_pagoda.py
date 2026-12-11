"""Build the east Seonamsa pagoda and verify its exported stone profiles."""

import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "suncheon-seonamsa-east-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 4.70  # Published nominal height for the pair.
BASE_SPAN = 2.92
# Estimated body base, soffit base, roof seat top, body span and eave span.
STORIES = (
    (1.79, 2.62, 3.09, 1.08, 1.78),
    (3.09, 3.34, 3.74, .80, 1.43),
    (3.74, 3.96, 4.35, .64, 1.22),
)
# Square profiles with extra samples to hold the center of each eave level.
PLAIN = ((-1, -1), (-.75, -1), (-.40, -1), (0, -1),
         (.40, -1), (.75, -1))
CORNERS = ((-1, -1), (-.76, -1), (-.71, -.935),
           (.71, -.935), (.76, -1))
PEDESTAL = ((-1, -1), (-.78, -1), (-.73, -.94), (-.14, -.94),
            (-.10, -1), (.10, -1), (.14, -.94), (.73, -.94), (.78, -1))


def rotate(x, y, side):
    return ((x, y), (-y, x), (-x, -y), (y, -x))[side]


def support_profile(z, body, eave):
    course_height = .036
    return [(z + i * course_height, body + (eave - body) * fraction)
            for i, fraction in enumerate((.12, .25, .38, .51))]


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, tones = [], [], []

    def stone(profile, tone, edge=PLAIN):
        outline = [rotate(x, y, side) for side in range(4) for x, y in edge]
        size = len(outline)
        start = len(vertices)
        first_face = len(faces)
        for z, span, lift in profile:
            vertices.extend((x * span / 2, y * span / 2,
                             z + lift * min(abs(x), abs(y)) ** 5) for x, y in outline)
        faces.append(tuple(start + i for i in reversed(range(size))))
        for layer in range(len(profile) - 1):
            ring = start + layer * size
            for i in range(size):
                j = (i + 1) % size
                faces.append((ring + i, ring + j, ring + j + size, ring + i + size))
        faces.append(tuple(range(len(vertices) - size, len(vertices))))
        tones.extend([tone] * (len(faces) - first_face))

    # Both pedestal walls have one intermediate pilaster between the corner
    # piers on each face.
    stone(((0, BASE_SPAN, 0), (.10, BASE_SPAN, 0), (.14, 2.73, 0)), .93)
    stone(((.14, 2.73, 0), (.18, 2.68, 0), (.49, 2.65, 0)), .89, PEDESTAL)
    stone(((.49, 2.87, 0), (.65, 2.87, 0), (.76, 2.36, 0),
           (.76, 2.18, 0), (.79, 2.18, 0), (.81, 2.13, 0),
           (.85, 2.08, 0), (.87, 2.11, 0)), .97)
    stone(((.87, 2.04, 0), (1.62, 2.04, 0)), .98, PEDESTAL)
    stone(((1.62, 2.09, 0), (1.65, 2.09, 0), (1.65, 2.30, .012),
           (1.74, 2.30, .018), (1.77, 1.32, 0), (1.77, 1.21, 0),
           (1.781, 1.16, 0), (1.79, 1.17, 0)), 1.04)

    for bottom, soffit, top, body, eave in STORIES:
        stone(((bottom, body, 0), (soffit, body, 0)), 1.02, CORNERS)
        course_height = .036
        profile = []
        for z, span in support_profile(soffit, body, eave):
            profile.extend(((z, span, 0), (z + course_height, span, 0)))
        lip = soffit + 4 * course_height
        # Corner rise is strongest on the outer roof edge and dies toward the seat.
        profile.extend(((lip, eave * .91, 0), (lip + .033, eave, .025),
                        (lip + .103, eave, .050),
                        (top - .10, body * .95, 0),
                        (top - .079, body * .95, 0),
                        (top - .079, body * .885, 0),
                        (top - .038, body * .885, 0),
                        (top - .038, body * .815, 0), (top, body * .815, 0)))
        stone(profile, 1.06)

    stone(((4.35, .55, 0), (4.46, .55, 0), (4.50, .32, 0)), .96)
    # The small surviving finial is modeled as a weathered stone on a low seat.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8)
    finial = bpy.context.object
    scale = (.112, .105, HEIGHT - 4.594)
    offset = len(vertices)
    for vertex in finial.data.vertices:
        x, y, z = vertex.co
        weathering = 1 + .06 * math.sin(vertex.index * 2.4) * (1 - abs(z))
        vertices.append((x * scale[0] * weathering, y * scale[1] * weathering,
                         4.594 + z * scale[2]))
    faces.extend(tuple(offset + i for i in face.vertices) for face in finial.data.polygons)
    tones.extend([.89] * len(finial.data.polygons))
    bpy.data.objects.remove(finial, do_unlink=True)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)

    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="CORNER")
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    for face in mesh.polygons:
        for index in face.loop_indices:
            x, y, z = mesh.vertices[mesh.loops[index].vertex_index].co
            grain = .025 * math.sin(x * 8.3 + y * 6.1 + z * 9.6)
            tone = tones[face.index] * (.92 + .08 * abs(face.normal.z) + grain)
            colors.data[index].color = (.53 * tone, .495 * tone, .435 * tone, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -BASE_SPAN / 2, BASE_SPAN / 2),
                            (1, -BASE_SPAN / 2, BASE_SPAN / 2), (2, 0, HEIGHT)):
        assert math.isclose(min(point[axis] for point in points), low, abs_tol=1e-5)
        assert math.isclose(max(point[axis] for point in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()
    for side in range(4):
        outward = Vector((*rotate(0, -1, side), 0))
        tangent = Vector((*rotate(1, 0, side), 0))

        def depth(z, offset=0):
            origin = 4 * outward + offset * tangent + Vector((0, 0, z))
            hit, point, *_ = scene.ray_cast(graph, origin, -outward)
            assert hit, origin
            return point.dot(outward)

        for _, soffit, top, body, eave in STORIES:
            for z, span in support_profile(soffit, body, eave):
                assert math.isclose(depth(z + .018), span / 2, abs_tol=1e-5)
            assert math.isclose(depth(soffit + .20), eave / 2, abs_tol=1e-5)
            for elevation, fraction in ((top - .09, .95), (top - .06, .885), (top - .02, .815)):
                assert math.isclose(depth(elevation), body * fraction / 2, abs_tol=1e-5)
        for elevation in (.34, 1.20):
            for offset in (-.35, .35):
                assert depth(elevation) - depth(elevation, offset) > .05

    print("GLB verified: bounds, 12 eave spans, 48 soffit courses, roof seats and both pedestal tiers.")


if __name__ == "__main__":
    build()
    verify()

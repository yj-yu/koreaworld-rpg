"""Build and verify the surviving three-story pagoda at Dongsa Temple Site."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hanam-dongsa-three-story-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.60  # Nominal height in the Hanam and Academy records.
BASE = 2.40
COURSE_HEIGHT = .022
# Estimated body base, soffit base, roof top, body span, eave span, course count.
STORIES = (
    (1.42, 2.13, 2.48, .96, 1.78, 5),
    (2.48, 2.76, 3.05, .78, 1.48, 5),
    (3.05, 3.29, HEIGHT, .61, 1.23, 4),
)
PLAIN = tuple((x, -1) for x in (-1, -.84, -.58, -.30, 0, .30, .58, .84))
CORNERS = ((-1, -1), (-.81, -1), (-.79, -.952),
           (.79, -.952), (.81, -1))
PEDESTAL = ((-1, -1), (-.84, -1), (-.82, -.966), (-.13, -.966),
            (-.11, -1), (.11, -1), (.13, -.966), (.82, -.966), (.84, -1))


def rotate(x, y, side):
    return ((x, y), (-y, x), (-x, -y), (y, -x))[side]


def course_span(body, eave, index):
    return body + (eave - body) * (.12 + .105 * index)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, tones = [], [], []

    def stone(profile, tone, edge=PLAIN):
        outline = [rotate(x, y, side) for side in range(4) for x, y in edge]
        width = len(outline)
        start = len(vertices)
        first_face = len(faces)
        for height, span, uplift in profile:
            vertices.extend((x * span / 2, y * span / 2,
                             height + uplift * min(abs(x), abs(y)) ** 5)
                            for x, y in outline)
        faces.append(tuple(range(start + width - 1, start - 1, -1)))
        for layer in range(len(profile) - 1):
            ring = start + layer * width
            for i in range(width):
                j = (i + 1) % width
                faces.append((ring + i, ring + j, ring + j + width, ring + i + width))
        faces.append(tuple(range(len(vertices) - width, len(vertices))))
        tones.extend([tone] * (len(faces) - first_face))

    # Only the exposed part of the lower pedestal is modeled.
    stone(((0, BASE, 0), (.060, BASE, 0), (.067, 2.32, 0)), .85)
    # Split the visible masonry using shallow open joints along the face.
    lower = ((-1, -1), (-.52, -1), (-.51, -.978), (-.49, -.978),
             (-.48, -1), (.06, -1), (.07, -.980), (.09, -.980),
             (.10, -1), (.61, -1), (.62, -.982), (.64, -.982), (.65, -1))
    stone(((.067, 2.15, 0), (.294, 2.15, 0)), .90, lower)
    stone(((.294, 2.28, 0), (.320, 2.37, 0), (.391, 2.36, 0),
           (.454, 1.90, 0)), .94)
    stone(((.454, 1.84, 0), (1.231, 1.84, 0)), 1.02, PEDESTAL)
    stone(((1.231, 1.93, 0), (1.253, 2.02, 0), (1.326, 2.03, 0),
           (1.387, 1.27, 0), (1.403, 1.12, 0), (1.42, 1.06, 0)), 1.01)

    for bottom, soffit, top, body, eave, count in STORIES:
        stone(((bottom, body, 0), (soffit, body, 0)), .99, CORNERS)
        profile = []
        for index in range(count):
            z = soffit + index * COURSE_HEIGHT
            span = course_span(body, eave, index)
            profile.extend(((z, span, 0), (z + COURSE_HEIGHT, span, 0)))
        rim = soffit + count * COURSE_HEIGHT
        profile.extend(((rim, eave * .90, .014), (rim + .027, eave, .047),
                        (rim + .083, eave * .993, .063),
                        (top - .018, body * .91, 0), (top, body * .72, 0)))
        stone(profile, .95)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .94
    colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="CORNER")
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    for face in mesh.polygons:
        for index in face.loop_indices:
            x, y, z = mesh.vertices[mesh.loops[index].vertex_index].co
            variation = .04 * math.sin(x * 10 + y * 8 + z * 13) + .021 * math.sin(z * 44 + y * 31)
            tone = tones[face.index] * (.94 + .07 * abs(face.normal.z) + variation)
            colors.data[index].color = (.48 * tone, .45 * tone, .40 * tone, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def verify():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -BASE / 2, BASE / 2), (1, -BASE / 2, BASE / 2),
                            (2, 0, HEIGHT)):
        assert math.isclose(min(point[axis] for point in points), low, abs_tol=1e-5)
        assert math.isclose(max(point[axis] for point in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()
    for side in range(4):
        normal = Vector((*rotate(0, -1, side), 0))
        tangent = Vector((*rotate(1, 0, side), 0))

        def depth(z, offset=0):
            hit, point, *_ = scene.ray_cast(graph, 4 * normal + offset * tangent
                                            + Vector((0, 0, z)), -normal)
            assert hit, (side, z, offset)
            return point.dot(normal)

        for bottom, soffit, _, body, eave, count in STORIES:
            for index in range(count):
                height = soffit + (index + .5) * COURSE_HEIGHT
                expected = course_span(body, eave, index) / 2
                assert math.isclose(depth(height), expected, abs_tol=1e-5)
            rim = soffit + count * COURSE_HEIGHT
            assert abs(depth(rim + .055) - eave / 2) < .01
            # Near the tip the full eave edge sits above the mid-face edge.
            assert depth(rim + .104, eave * .458) > depth(rim + .104) + .025
            assert depth((bottom + soffit) / 2, body * .46) > depth((bottom + soffit) / 2)
        assert depth(.81) > depth(.81, .44)
    print("GLB verified: centered bounds, 12 eave spans and lifted tips, 56 soffit depths and pilaster relief.")


def render():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.36, .41, .49, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .56
    bpy.ops.object.light_add(type="SUN", rotation=(.55, -.4, -.38))
    bpy.context.object.data.energy = 2.0
    bpy.context.object.data.angle = .15
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 720
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    for view, position, target, scale in (
        ("approach", (3.1, -11, 2.65), (0, 0, 1.8), 4.18),
        ("soffits", (2.3, -6, .85), (0, 0, 2.88), 2.07),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    verify()
    if "--" in sys.argv and "--render" in sys.argv[sys.argv.index("--") + 1:]:
        render()

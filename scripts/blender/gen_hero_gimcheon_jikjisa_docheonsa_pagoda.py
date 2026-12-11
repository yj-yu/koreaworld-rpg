"""Build the relocated Docheonsa pagoda and check its exported roof profiles."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gimcheon-jikjisa-docheonsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 5.30  # Published nominal height.
BASE_SPAN = 2.23
# Estimated body base, soffit base, roof seat top, body span and eave span.
STORIES = (
    (1.18, 1.94, 2.32, .73, 1.23),
    (2.32, 2.55, 2.86, .61, 1.04),
    (2.86, 3.05, 3.37, .50, .83),
)
COURSE_HEIGHT = .026
PLAIN = ((-1, -1), (-.80, -1), (-.50, -1), (0, -1), (.50, -1), (.80, -1))
CORNERS = ((-1, -1), (-.79, -1), (-.74, -.925),
           (.74, -.925), (.79, -1))
PEDESTAL = ((-1, -1), (-.76, -1), (-.71, -.955), (-.13, -.955),
            (-.10, -1), (.10, -1), (.13, -.955), (.71, -.955), (.76, -1))


def rotate(x, y, side):
    return ((x, y), (-y, x), (-x, -y), (y, -x))[side]


def support_profile(z, body, eave):
    return [(z + i * COURSE_HEIGHT, body + (eave - body) * fraction)
            for i, fraction in enumerate((.09, .20, .31, .42, .53))]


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

    def radial_stone(profile, tone, petals=0):
        # Lathe separate ornaments so the crown still reads in silhouette.
        segments = 32
        start = len(vertices)
        first_face = len(faces)
        for z, radius in profile:
            for index in range(segments):
                angle = math.tau * index / segments
                relief = 1 + .065 * math.cos(petals * angle) if petals else 1
                vertices.append((radius * relief * math.cos(angle),
                                 radius * relief * math.sin(angle), z))
        faces.append(tuple(start + index for index in reversed(range(segments))))
        for layer in range(len(profile) - 1):
            ring = start + layer * segments
            for index in range(segments):
                following = (index + 1) % segments
                faces.append((ring + index, ring + following,
                              ring + following + segments, ring + index + segments))
        faces.append(tuple(range(len(vertices) - segments, len(vertices))))
        tones.extend([tone] * (len(faces) - first_face))

    # Wide ground stones and two bearing steps below a single tall pedestal.
    stone(((0, BASE_SPAN, 0), (.10, BASE_SPAN, 0), (.12, 2.17, 0)), .96)
    stone(((.12, 1.94, 0), (.19, 1.94, 0), (.19, 1.76, 0), (.26, 1.76, 0)), .98)
    stone(((.26, 1.51, 0), (1.025, 1.51, 0)), .93, PEDESTAL)
    stone(((1.025, 1.55, 0), (1.06, 1.55, 0), (1.06, 1.66, 0),
           (1.13, 1.66, 0), (1.15, .84, 0), (1.18, .78, 0)), 1.04)

    for bottom, soffit, top, body, eave in STORIES:
        stone(((bottom, body, 0), (soffit, body, 0)), .98, CORNERS)
        profile = []
        for z, span in support_profile(soffit, body, eave):
            profile.extend(((z, span, 0), (z + COURSE_HEIGHT, span, 0)))
        lip = soffit + 5 * COURSE_HEIGHT
        profile.extend(((lip, eave * .89, .008), (lip + .034, eave, .029),
                        (lip + .087, eave, .045), (top - .025, body * .93, 0),
                        (top, body * .93, 0)))
        stone(profile, 1.04)

    stone(((3.37, .30, 0), (3.46, .30, 0), (3.46, .38, 0), (3.51, .38, 0)), 1.05)
    radial_stone(((3.51, .17), (3.55, .19), (3.59, .17), (3.63, .11)), 1.04)
    radial_stone(((3.63, .09), (3.67, .135), (3.74, .14), (3.77, .099)), 1.04, 8)
    radial_stone(((3.72, .067), (4.39, .067)), .83)
    for z, radius in ((3.78, .148), (3.93, .145), (4.08, .141), (4.22, .132)):
        radial_stone(((z, .075), (z + .025, radius * .89), (z + .06, radius),
                      (z + .095, radius * .81), (z + .115, .078)), 1.05, 8)
    radial_stone(((4.34, .080), (4.39, .176), (4.43, .207),
                  (4.46, .204), (4.49, .10)), 1.05, 8)
    # Upturned tips around the canopy, with carved relief approximated in profile.
    for index in range(8):
        angle = math.tau * index / 8
        foot = Vector((math.cos(angle), math.sin(angle), 0))
        across = Vector((-foot.y, foot.x, 0))
        start = len(vertices)
        for radius, width, z in ((.16, .035, 4.405), (.211, .025, 4.45),
                                 (.221, .012, 4.51), (.193, .014, 4.49)):
            for sign in (-1, 1):
                point = radius * foot + sign * width * across
                vertices.append((point.x, point.y, z))
        for corners in ((0, 2, 4, 6), (1, 7, 5, 3), (0, 1, 3, 2),
                        (2, 3, 5, 4), (4, 5, 7, 6), (6, 7, 1, 0)):
            faces.append(tuple(start + corner for corner in corners))
            tones.append(1.05)
    radial_stone(((4.47, .055), (4.53, .093), (4.72, .065),
                  (4.79, .038), (4.81, .015)), 1.03, 8)
    radial_stone(((4.78, .011), (HEIGHT, .011)), .52)
    for z in (4.93, 5.12):
        radial_stone(((z - .040, .012), (z - .030, .037), (z, .050),
                      (z + .030, .036), (z + .040, .012)), 1.04)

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

        for bottom, soffit, _, body, eave in STORIES:
            for z, span in support_profile(soffit, body, eave):
                assert math.isclose(depth(z + COURSE_HEIGHT / 2), span / 2, abs_tol=1e-5)
            assert math.isclose(depth(soffit + .195), eave / 2, abs_tol=1e-5)
            body_midpoint = (bottom + soffit) / 2
            assert depth(body_midpoint, .46 * body) > depth(body_midpoint)
        assert depth(.65) - depth(.65, .35) > .03

    print("GLB verified: bounds, 12 eave spans, 60 soffit courses and pedestal/body relief.")


def render(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Courtyard daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.36, .41, .49, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .55

    bpy.ops.object.light_add(type="SUN", rotation=(.55, -.4, -.38))
    bpy.context.object.data.energy = 2.0
    bpy.context.object.data.angle = .15

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 720
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    for view, position, target, scale in (
        ("approach", (3.7, -11, 3.7), (0, 0, 2.65), 6.05),
        ("soffits", (2.6, -6, 1.15), (0, 0, 2.27), 2.65),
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
        render(bpy.context.scene)

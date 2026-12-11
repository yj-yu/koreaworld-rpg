"""Build and verify the standing pair at Yongamsa in Okcheon."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "okcheon-yongamsa-twin-pagodas"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
# Published local heights (west/east). Other dimensions are visual estimates.
TOWERS = ((-1.55, 4.10, .965), (1.55, 4.30, 1.0))
# East tower body base, soffit base, roof top, body span and eave span.
STORIES = (
    (1.55, 2.47, 2.77, .78, 1.37),
    (2.77, 3.05, 3.33, .57, 1.31),
    (3.33, 3.60, 3.88, .49, 1.24),
)
PLAIN = tuple((x, -1) for x in (-1, -.83, -.58, -.30, 0, .30, .58, .83))
PILASTERS = ((-1, -1), (-.77, -1), (-.74, -.925), (.74, -.925), (.77, -1))
# Narrow recessed joints in the visible multi-piece pedestal faces.
JOINTS = ((-1, -1), (-.34, -1), (-.32, -.965), (-.29, -.965),
          (-.27, -1), (.29, -1), (.31, -.966), (.34, -.966), (.36, -1))
CAP_JOINT = ((-1, -1), (-.025, -1), (-.015, -.974), (.015, -.974), (.025, -1))


def rotate(x, y, side):
    return ((x, y), (-y, x), (-x, -y), (y, -x))[side]


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, tones = [], [], []

    def stone(center, profile, tone, edge=PLAIN):
        outline = [rotate(x, y, side) for side in range(4) for x, y in edge]
        width = len(outline)
        start = len(vertices)
        first_face = len(faces)
        for height, span, uplift in profile:
            vertices.extend((center + x * span / 2, y * span / 2,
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

    for center, height, width in TOWERS:
        vertical = height / 4.30

        def block(profile, tone, edge=PLAIN):
            stone(center, [(z * vertical, span * width, lift * vertical)
                           for z, span, lift in profile], tone, edge)

        block(((0, 2.05, 0), (.11, 2.05, 0), (.15, 1.98, 0)), .96, JOINTS)
        block(((.15, 1.74, 0), (.52, 1.74, 0)), .90, JOINTS)
        block(((.52, 1.88, 0), (.56, 1.94, 0), (.69, 1.94, 0),
               (.72, 1.89, 0)), 1.0, CAP_JOINT)
        upper_face = CAP_JOINT if center > 0 else JOINTS
        block(((.72, 1.40, 0), (1.27, 1.40, 0)), .95, upper_face)
        block(((1.27, 1.55, 0), (1.30, 1.62, 0), (1.45, 1.62, 0),
               (1.49, 1.47, 0), (1.50, .93, 0), (1.55, .93, 0)), 1.02)

        for story, (base, soffit, top, body, eave) in enumerate(STORIES):
            # The west tower's repaired upper blocks are smoother and paler.
            repaired = center < 0 and story > 0
            block(((base, body, 0), (soffit, body, 0)),
                  1.12 if repaired else .97, PILASTERS if story == 0 else PLAIN)
            profile = []
            for course in range(3):
                z = soffit + course * .031
                span = eave * (.71 + course * .066)
                profile.extend(((z, span, 0), (z + .031, span, 0)))
            profile.extend(((soffit + .093, eave * .96, .017),
                            (soffit + .129, eave, .037),
                            (soffit + .168, eave * .99, .066),
                            (top - .021, body * .94, 0), (top, body * .88, 0)))
            block(profile, .96)

        # Square finial seat, rounded bowl and jewel. Use a circular section
        # for the latter two rather than repeating the square body profile.
        block(((3.88, .53, 0), (3.93, .56, 0), (3.98, .54, 0)), .98)
        circular = tuple((math.sin(i * math.pi / 16), -math.cos(i * math.pi / 16))
                         for i in range(8))
        block(((3.98, .25, 0), (4.01, .34, 0), (4.06, .34, 0),
               (4.10, .23, 0)), .99, circular)
        block(((4.10, .17, 0), (4.15, .25, 0), (4.23, .22, 0),
               (4.28, .12, 0), (4.30, .04, 0)), .98, circular)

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
    graph = bpy.context.evaluated_depsgraph_get()
    for center, height, width in TOWERS:
        vertical = height / 4.30
        tower = [point for point in points if (point.x < 0) == (center < 0)]
        assert math.isclose(max(point.z for point in tower), height, abs_tol=1e-5)
        assert math.isclose(min(point.z for point in tower), 0, abs_tol=1e-5)

        def depth(z, x=0):
            origin = Vector((center + x * width, -4, z * vertical))
            hit, point, *_ = scene.ray_cast(graph, origin, Vector((0, 1, 0)))
            assert hit, (center, z, x)
            return -point.y / width

        for _, soffit, _, _, eave in STORIES:
            assert abs(depth(soffit + .15) - eave / 2) < .01
            # The eave is already sloping inward at mid-face at this height,
            # while the lifted outer edge still projects at the tip.
            assert depth(soffit + .197, eave * .46) > depth(soffit + .197) + .025
        assert depth(2.0, .345) > depth(2.0) + .02  # First-story corner pilaster.
        assert depth(.61, .18) > depth(.61) + .02  # Recess at lower cap seam.
    print("Verified both tower heights, six eave spans and lifts, first-story relief and lower-cap joints.")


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
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    for view, position, target, scale in (
        ("approach", (-6, -10, 4.1), (0, 0, 2.15), 7.3),
        ("east-detail", (4.2, -6, 1.85), (1.55, 0, 3.10), 3.6),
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

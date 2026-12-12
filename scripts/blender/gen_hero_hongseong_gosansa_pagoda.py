"""Build the Gosan Temple pagoda. Pass -- --review for exported mesh QA and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hongseong-gosansa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT, PAD = 2.19, 1.28
COURSE = .011
FOOTING_SEAM_WIDTH, FOOTING_SEAM_DEPTH = .018, .022
# Body base, roof base, roof top, body span, eave span, corner rise.
STORIES = (
    (.91, 1.20, 1.36, .56, .87, .012),
    (1.36, 1.49, 1.65, .43, .76, .014),
    (1.65, 1.75, 1.92, .36, .59, .013),
)


def support_span(body, roof, course):
    return body + (roof - body) * (.16 + .14 * course)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, tones = [], [], []

    def stone(outline, profile, tone, offset=(0, 0), wear=0):
        start, count = len(vertices), len(outline)
        for level, (z, span, lift) in enumerate(profile):
            for index, (x, y) in enumerate(outline):
                irregularity = wear * math.sin(index * 4.73 + level * .27 + start)
                vertices.append((offset[0] + x * (span / 2 + irregularity),
                                 offset[1] + y * (span / 2 + irregularity),
                                 z + lift * min(abs(x), abs(y)) ** 4
                                 + irregularity * .6 * (0 < level < len(profile) - 1)))
        faces.append(tuple(start + i for i in reversed(range(count))))
        tones.append(tone)
        for level in range(len(profile) - 1):
            a = start + level * count
            for i in range(count):
                j = (i + 1) % count
                faces.append((a + i, a + j, a + count + j, a + count + i))
                tones.append(tone * (1 + .06 * math.sin(i * 2.37 + start)))
        faces.append(tuple(range(len(vertices) - count, len(vertices))))
        tones.append(tone)

    def square(edge):
        result = []
        for _ in range(4):
            result.extend(edge)
            edge = [(-y, x) for x, y in edge]
        return result

    block = square([(-.92, -1), (-.48, -1), (0, -1), (.48, -1), (.92, -1)])
    pilasters = square([(-.92, -1), (-.72, -1), (-.65, -.96), (0, -.96),
                        (.65, -.96), (.72, -1), (.92, -1)])
    # The courtyard face shows a narrow split in the pale footing.
    seam_half = FOOTING_SEAM_WIDTH / PAD
    seam_back = -1 + 2 * FOOTING_SEAM_DEPTH / PAD
    footing = [(-1, -1), (-seam_half, -1), (-.25 * seam_half, seam_back),
               (.25 * seam_half, seam_back), (seam_half, -1), (1, -1), (1, 1), (-1, 1)]
    stone(footing, [(0, PAD, 0), (.14, PAD, 0), (.153, PAD - .026, 0)], 1.13)
    stone(block, [(.153, 1.06, 0), (.175, 1.09, 0), (.322, 1.06, 0),
                  (.36, 1.00, 0)], .78, wear=.009)
    stone(pilasters, [(.36, .73, 0), (.40, .75, 0), (.65, .72, 0),
                      (.72, .74, 0)], .87, wear=.006)
    stone(block, [(.72, .98, 0), (.741, 1.03, 0), (.797, 1.04, 0),
                  (.863, .97, 0), (.91, .69, 0)], .94, wear=.014)

    for index, (bottom, soffit, top, body, eave, lift) in enumerate(STORIES):
        stone(pilasters, [(bottom, body * .97, 0), (bottom + .026, body, 0),
                          (soffit - .02, body * .98, 0), (soffit, body * .94, 0)],
              1.02, wear=.004)
        profile = []
        # Keep the narrow stepped bearing courses crisp below the weathered eave.
        for course in range(3):
            z = soffit + course * COURSE
            span = support_span(body, eave, course)
            profile.extend([(z, span, 0), (z + COURSE, span, 0)])
        lip = soffit + 3 * COURSE
        profile.extend([(lip, eave * .90, lift * .4), (lip + .027, eave, lift),
                        (lip + .065, eave * .986, lift), (top - .025, eave * .66, 0),
                        (top, body * .94, 0)])
        stone(block, profile, (.98, 1.06, .92)[index], wear=.004)

    crown = [(math.cos(i * math.tau / 16), math.sin(i * math.tau / 16)) for i in range(16)]
    stone(crown, [(1.92, .30, 0), (1.943, .36, 0), (1.992, .35, 0),
                  (2.07, .28, 0), (2.09, .245, 0)], .95, offset=(.014, -.006), wear=.004)
    stone(crown, [(2.09, .23, 0), (2.108, .36, 0), (2.144, .345, 0),
                  (2.178, .25, 0), (HEIGHT, .126, 0)], .73, offset=(.016, -.01))

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(ASSET, mesh))
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .91
    colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = colors.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    for face, tone in zip(mesh.polygons, tones, strict=True):
        for loop in face.loop_indices:
            colors.data[loop].color = (.38 * tone, .344 * tone, .289 * tone, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -PAD / 2, PAD / 2), (1, -PAD / 2, PAD / 2), (2, 0, HEIGHT)):
        assert math.isclose(min(p[axis] for p in points), low, abs_tol=1e-5)
        assert math.isclose(max(p[axis] for p in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()
    for direction in ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)):
        outward = Vector(direction)
        for _, soffit, _, body, eave, _ in STORIES:
            profiles = [(soffit + (i + .5) * COURSE, support_span(body, eave, i))
                        for i in range(3)]
            profiles.append((soffit + 3 * COURSE + .041, eave))
            for height, expected in profiles:
                eye = 3 * outward + Vector((0, 0, height))
                hit, point, *_ = scene.ray_cast(graph, eye, -outward)
                assert hit and abs(2 * point.dot(outward) - expected) < .02, (height, point)
    for x, expected in ((0, -PAD / 2 + FOOTING_SEAM_DEPTH),
                        (-.04, -PAD / 2), (.04, -PAD / 2)):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, -2, .08)), Vector((0, 1, 0)))
        assert hit and math.isclose(point.y, expected, abs_tol=1e-5), point
    print("Reimport QA passed: footing split, grade bounds, 12 eave spans and 36 soffit widths.")
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.26, .24, .20, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.72, .81, .94, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.55, .52, -.72)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2.1, .13
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 660, 880
    scene.render.image_settings.file_format = "JPEG"
    for view, eye, target, lens in (
        ("footing-revision-courtyard", (1.44, -4.10, 1.40), (0, 0, 1.08), 48),
        ("footing-revision-detail", (.72, -2.10, .80), (0, 0, .27), 58),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

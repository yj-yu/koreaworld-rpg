"""Build the Sinan Eupri pagoda. Pass -- --review for exported mesh QA and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "sinan-eupri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT, PAD = 3.40, 1.80
COURSE = .014
COURSES = 4
# Body base, roof base, roof top, body span, eave span, corner rise.
STORIES = (
    (1.37, 1.87, 2.17, .69, 1.13, .026),
    (2.17, 2.38, 2.65, .58, 1.03, .021),
    (2.65, 2.82, 3.08, .49, .89, .033),
)


def support_span(body, roof, course):
    return body + (roof - body) * (.12 + .125 * course)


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
    footing = square([(-1, -1), (0, -1)])
    stone(footing, [(0, PAD, 0), (.11, PAD, 0), (.15, 1.74, 0)], .91)
    stone(block, [(.15, 1.62, 0), (.24, 1.60, 0), (.265, 1.54, 0)], .84, wear=.017)
    stone(block, [(.265, 1.53, 0), (.39, 1.49, 0), (.417, 1.41, 0)], .91, wear=.015)
    stone(block, [(.417, 1.40, 0), (.465, 1.38, 0), (.525, 1.18, 0),
                  (.544, 1.13, 0)], .97, wear=.014)
    stone(pilasters, [(.544, 1.07, 0), (.58, 1.12, 0), (1.166, 1.10, 0)],
          .72, wear=.009)
    stone(block, [(1.166, 1.56, 0), (1.195, 1.59, 0), (1.287, 1.57, 0),
                  (1.326, 1.39, 0), (1.348, .84, 0), (1.362, .77, 0),
                  (1.37, .71, 0)], 1.0, wear=.022)

    for index, (bottom, soffit, top, body, eave, lift) in enumerate(STORIES):
        stone(pilasters, [(bottom, body * .97, 0), (bottom + .026, body, 0),
                          (soffit - .02, body * .98, 0), (soffit, body * .94, 0)],
              1.02, wear=.004)
        profile = []
        # Keep the narrow stepped bearing courses crisp below the weathered eave.
        for course in range(COURSES):
            z = soffit + course * COURSE
            span = support_span(body, eave, course)
            profile.extend([(z, span, 0), (z + COURSE, span, 0)])
        lip = soffit + COURSES * COURSE
        profile.extend([(lip, eave * .92, lift * .42), (lip + .031, eave, lift),
                        (lip + .103, eave * .977, lift), (top - .036, eave * .61, 0),
                        (top - .021, body * .88, 0), (top, body * .85, 0)])
        stone(block, profile, (.98, 1.06, .92)[index], wear=.004)

    # A shallow front recess represents the visible seam in the collar.
    collar = [(-.93, -1), (-.04, -1), (-.025, -.89), (.025, -.89),
              (.04, -1), (.93, -1), (1, -.88), (1, .88),
              (.9, 1), (-.9, 1), (-1, .88), (-1, -.88)]
    stone(collar, [(3.08, .38, 0), (3.108, .42, 0), (3.21, .39, 0)], .94)
    fragment = [(-.78, -.87), (-.28, -.99), (.53, -.84), (.91, -.58),
                (1, 0), (.73, .73), (.17, .94), (-.58, .85), (-.98, .43), (-1, -.26)]
    stone(fragment, [(3.21, .40, 0), (3.25, .49, 0), (3.31, .50, 0),
                     (3.36, .47, 0), (HEIGHT, .32, -.04)], .91,
          offset=(.023, -.013), wear=.014)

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
                        for i in range(COURSES)]
            profiles.append((soffit + COURSES * COURSE + .041, eave))
            for height, expected in profiles:
                eye = 3 * outward + Vector((0, 0, height))
                hit, point, *_ = scene.ray_cast(graph, eye, -outward)
                assert hit and abs(2 * point.dot(outward) - expected) < .02, (height, point)
    print("Reimport QA passed: centered grade bounds, 12 eave spans and 48 soffit widths.")
    collar_depths = []
    for x in (-.11, 0, .11):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, -2, 3.16)), Vector((0, 1, 0)))
        assert hit, x
        collar_depths.append(point.y)
    left, seam, right = collar_depths
    assert math.isclose(left, right, abs_tol=.001)
    assert .019 < seam - left < .025, collar_depths
    for x in (-.15, .15):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, 0, 4)), Vector((0, 0, -1)))
        assert hit and point.z > 3.34, (x, point)
    print("Reimport QA passed: recessed collar seam and broad crown fragment.")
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
        ("crown-revision-courtyard", (1.55, -6.75, 1.47), (0, 0, 1.68), 54),
        ("crown-revision-detail", (.36, -2.85, 2.28), (0, 0, 2.97), 110),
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

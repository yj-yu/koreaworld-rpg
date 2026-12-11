"""Build the present-day Eupnaeri pagoda. Pass -- --review for Blender QA."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "eumseong-eupnaeri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.80
FOOTING = 1.85
COURSE = .045
# Body start, soffit start, roof top, body width, eave width, corner lift.
STORIES = (
    (1.07, 1.84, 2.20, .87, 1.65, .045),
    (2.20, 2.64, 2.97, .69, 1.43, .055),
    (2.97, 3.47, HEIGHT, .57, 1.24, .055),
)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, shades = [], [], []

    def stone(outline, sections, tone):
        start = len(vertices)
        count = len(outline)
        for height, width, lift in sections:
            vertices.extend((x * width / 2, y * width / 2,
                             height + lift * min(abs(x), abs(y)) ** 4)
                            for x, y in outline)
        faces.append(tuple(start + i for i in reversed(range(count))))
        shades.append(tone)
        for layer in range(len(sections) - 1):
            base = start + layer * count
            for i in range(count):
                j = (i + 1) % count
                faces.append((base + i, base + j, base + count + j, base + count + i))
                shades.append(tone * (1, .99, .968, .98)[(i // (count // 4)) % 4])
        faces.append(tuple(range(len(vertices) - count, len(vertices))))
        shades.append(tone)

    def outline(edge_points):
        perimeter = []
        for _ in range(4):
            perimeter.extend(edge_points)
            edge_points = [(-y, x) for x, y in edge_points]
        return perimeter

    square = outline([(-.968, -1), (-.64, -1), (-.32, -1), (0, -1),
                      (.32, -1), (.64, -1), (.968, -1)])
    # One continuous stone outline with a shallow plane recessed between corner pilasters.
    pilasters = outline([(-.966, -1), (-.74, -1), (-.68, -.965),
                         (.68, -.965), (.74, -1), (.966, -1)])

    stone(square, [(0, FOOTING, 0), (.065, FOOTING, 0), (.09, 1.77, 0),
                   (.09, 1.28, 0), (.16, 1.24, 0)], .86)
    stone(pilasters, [(.16, 1.19, 0), (.95, 1.17, 0)], .96)
    stone(square, [(.95, 1.69, 0), (1.015, 1.69, 0), (1.044, 1.61, 0),
                   (1.044, .94, 0), (1.07, .92, 0)], 1.02)
    for bottom, soffit, top, body, eave, lift in STORIES:
        stone(pilasters, [(bottom, body, 0), (soffit, body * .98, 0)], .97)
        sections = []
        for step in range(3):
            z = soffit + step * COURSE
            width = support_width(body, eave, step)
            sections.extend(((z, width, 0), (z + COURSE, width, 0)))
        lip = soffit + 3 * COURSE
        sections.extend(((lip, eave * .85, 0), (lip + .027, eave, lift * .78),
                         (lip + .093, eave, lift), (lip + .105, eave * .94, lift * .72),
                         (top, body * .78, 0)))
        stone(square, sections, 1.04)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .9
    colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = colors.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    for face, tone in zip(mesh.polygons, shades, strict=True):
        for index in face.loop_indices:
            colors.data[index].color = (.40 * tone, .382 * tone, .349 * tone, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def support_width(body, eave, step):
    return body + (eave - body) * (.18 + .24 * step)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -FOOTING / 2, FOOTING / 2),
                            (1, -FOOTING / 2, FOOTING / 2), (2, 0, HEIGHT)):
        assert math.isclose(min(p[axis] for p in points), low, abs_tol=1e-5)
        assert math.isclose(max(p[axis] for p in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()

    def face_depth(outward, offset, z):
        tangent = Vector((-outward.y, outward.x, 0))
        origin = 3 * outward + offset * tangent + Vector((0, 0, z))
        hit, point, *_ = scene.ray_cast(graph, origin, -outward)
        assert hit, origin
        return point.dot(outward)

    for direction in ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)):
        outward = Vector(direction)
        assert face_depth(outward, .51, .55) - face_depth(outward, 0, .55) > .015
        for _, soffit, _, body, eave, lift in STORIES:
            for step in range(3):
                depth = face_depth(outward, 0, soffit + (step + .5) * COURSE)
                assert math.isclose(depth, support_width(body, eave, step) / 2, abs_tol=1e-5)
            lip = soffit + 3 * COURSE
            assert math.isclose(face_depth(outward, 0, lip + .06), eave / 2, abs_tol=1e-5)
            lifted_height = lip + .093 + lift * .6
            for sign in (-1, 1):
                assert face_depth(outward, sign * eave * .46, lifted_height) > eave * .48
    print("Reimport QA passed. Checked bounds, pedestal relief, 36 soffit depths, 12 eave spans and 24 lifted corners.")
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.28, .258, .204, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.75, .83, .95, 1)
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
        ("approach", (2.7, -8.1, 1.55), (0, 0, 1.94), 58),
        ("soffits", (1.5, -3.6, 1.30), (0, 0, 2.77), 39),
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

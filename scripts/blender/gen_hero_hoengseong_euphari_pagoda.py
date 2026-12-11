"""Build the present-day Euphari pagoda. Pass -- --review for Blender QA."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hoengseong-euphari-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 2.20
COURSE = .021
# Body start, soffit start, roof top, body width, eave width, corner lift.
STORIES = (
    (0, .62, .99, .75, 1.21, .012),
    (.99, 1.26, 1.62, .64, 1.07, .012),
    (1.62, 1.85, HEIGHT, .53, .88, .010),
)

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, shades = [], [], []

    def stone(outline, sections, tone, socket=False):
        start = len(vertices)
        count = len(outline)
        for height, width, lift in sections:
            vertices.extend((x * width / 2, y * width / 2,
                             height + lift * min(abs(x), abs(y)) ** 4)
                            for x, y in outline)
        if socket:
            # KHS records a 6 cm opening. Its depth is an estimate.
            for height in (HEIGHT, HEIGHT - .035):
                for x, y in outline:
                    angle = math.atan2(y, x)
                    vertices.append((.03 * math.cos(angle), .03 * math.sin(angle), height))
        faces.append(tuple(start + i for i in reversed(range(count))))
        shades.append(tone)
        ring_count = (len(vertices) - start) // count
        for layer in range(ring_count - 1):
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
    pilasters = outline([(-.966, -1), (-.58, -1), (-.52, -.965),
                         (.52, -.965), (.58, -1), (.966, -1)])

    for index, (bottom, soffit, top, body, eave, lift) in enumerate(STORIES):
        stone(pilasters, [(bottom, body, 0), (soffit, body * .98, 0)], (.85, .93, .90)[index])
        sections = []
        for step in range(4):
            z = soffit + step * COURSE
            width = support_width(body, eave, step)
            sections.extend(((z, width, 0), (z + COURSE, width, 0)))
        lip = soffit + 4 * COURSE
        sections.extend(((lip, eave * .86, 0), (lip + .026, eave, lift * .65),
                         (lip + .083, eave, lift), (lip + .1, eave * .97, lift * .7),
                         (top - .024, body * .87, 0), (top, body * .80, 0)))
        stone(square, sections, (1.04, 1.00, 1.02)[index], socket=index == 2)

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
    return body + (eave - body) * (.14 + .18 * step)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -STORIES[0][4] / 2, STORIES[0][4] / 2),
                            (1, -STORIES[0][4] / 2, STORIES[0][4] / 2), (2, 0, HEIGHT)):
        assert math.isclose(min(p[axis] for p in points), low, abs_tol=1e-5)
        assert math.isclose(max(p[axis] for p in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()

    def face_depth(outward, offset, z):
        tangent = Vector((-outward.y, outward.x, 0))
        origin = 3 * outward + offset * tangent + Vector((0, 0, z))
        hit, point, *_ = scene.ray_cast(graph, origin, -outward)
        assert hit, origin
        return point.dot(outward)

    # Compare the highest edge vertices at the eave midpoint and near its corner.
    for _, soffit, _, _, eave, lift in STORIES:
        lip = soffit + 4 * COURSE
        edge = [p for p in points
                if math.isclose(p.y, -eave / 2, abs_tol=1e-5)
                and lip < p.z < lip + .1]
        midpoint = max(p.z for p in edge if abs(p.x) < .001)
        corner = max(p.z for p in edge if p.x > eave * .47)
        assert math.isclose(corner - midpoint, lift * .968 ** 4, abs_tol=1e-5)

    for direction in ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)):
        outward = Vector(direction)
        for bottom, soffit, _, body, eave, _ in STORIES:
            mid_body = (bottom + soffit) / 2
            assert face_depth(outward, body * .38, mid_body) - face_depth(outward, 0, mid_body) > .008
            for step in range(4):
                depth = face_depth(outward, 0, soffit + (step + .5) * COURSE)
                assert math.isclose(depth, support_width(body, eave, step) / 2, abs_tol=1e-5)
            lip = soffit + 4 * COURSE
            assert math.isclose(face_depth(outward, 0, lip + .05), eave / 2, abs_tol=1e-5)
    for x, expected in ((0, HEIGHT - .035), (.032, HEIGHT)):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, 0, 3)), Vector((0, 0, -1)))
        assert hit and math.isclose(point.z, expected, abs_tol=1e-5)
    print("Reimport QA passed. Checked bounds, 12 eave spans, 12 pilaster profiles, "
          "48 soffit depths, corner lift on all three roofs and the crown socket.")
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
        ("approach", (2.0, -4.9, 1.33), (0, 0, 1.10), 58),
        ("soffits", (1.0, -2.7, .72), (0, 0, 1.52), 39),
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

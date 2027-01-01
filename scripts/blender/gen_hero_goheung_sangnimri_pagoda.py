"""Build the present-day Sangnim-ri pagoda. Pass -- --review for Blender QA."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "goheung-sangnimri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 2.70
FOOTING = 1.48
COURSE = .014
# Body start, soffit start, roof top, body width, eave width, corner lift.
STORIES = (
    (.94, 1.31, 1.51, .76, 1.13, .016),
    (1.51, 1.79, 1.97, .60, .99, .014),
    (1.97, 2.20, 2.40, .50, .89, .015),
)

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, shades = [], [], []

    def stone(outline, sections, tone):
        start = len(vertices)
        count = len(outline)
        for height, width, lift in sections:
            for x, y in outline:
                vertices.append((x * width / 2, y * width / 2,
                                 height + lift * min(abs(x), abs(y)) ** 4))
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

    stone(square, [(0, FOOTING, 0), (.115, FOOTING, 0),
                   (.135, FOOTING - .03, 0)], 1.01)
    stone(square, [(.135, 1.28, 0), (.225, 1.26, 0), (.235, 1.17, 0),
                   (.296, 1.16, 0), (.31, 1.08, 0)], .88)
    stone(square, [(.31, 1.03, 0), (.75, 1.03, 0)], .86)
    stone(square, [(.75, 1.26, 0), (.785, 1.34, 0), (.87, 1.34, 0),
                   (.90, 1.26, 0), (.928, .93, 0), (.94, .89, 0)], .96)

    for index, (bottom, soffit, top, body, eave, lift) in enumerate(STORIES):
        stone(pilasters, [(bottom, body, 0), (soffit, body * .98, 0)], (1.04, 1.02, 1.03)[index])
        sections = []
        for step in range(4):
            z = soffit + step * COURSE
            width = support_width(body, eave, step)
            sections.extend(((z, width, 0), (z + COURSE, width, 0)))
        lip = soffit + 4 * COURSE
        # The KHS account records a drip groove. The model uses a shallow
        # continuous recess whose width, depth and corner treatment are estimates.
        sections.extend(((lip, eave - .11, 0), (lip + .008, eave - .11, 0),
                         (lip + .008, eave - .078, 0), (lip, eave - .078, 0),
                         (lip, eave - .04, 0), (lip + .018, eave, lift * .7),
                         (lip + .063, eave * .984, lift), (lip + .08, eave * .945, lift * .5),
                         (top - .019, body * .91, 0), (top, body * .84, 0)))
        stone(square, sections, (1.03, .98, 1.06)[index])

    stone(square, [(2.40, .34, 0), (2.452, .35, 0),
                   (2.458, .40, 0), (2.474, .42, 0)], 1.01)
    round_outline = [(math.cos(i * math.tau / 24), math.sin(i * math.tau / 24))
                     for i in range(24)]
    stone(round_outline, [(2.474, .37, 0), (2.495, .365, 0),
                          (2.51, .31, 0), (2.53, .31, 0), (2.549, .24, 0)], 1.02)
    stone(round_outline, [(2.549, .16, 0), (2.57, .19, 0), (2.61, .17, 0),
                          (2.624, .12, 0), (2.673, .123, 0),
                          (2.692, .091, 0), (HEIGHT, .05, 0)], 1.06)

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
            colors.data[index].color = (.43 * tone, .365 * tone, .275 * tone, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def support_width(body, eave, step):
    return body + (eave - body) * (.12 + .14 * step)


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

    def underside_height(outward, distance, start):
        origin = outward * distance + Vector((0, 0, start))
        hit, point, *_ = scene.ray_cast(graph, origin, Vector((0, 0, 1)))
        assert hit, origin
        return point.z

    for direction in ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0)):
        outward = Vector(direction)
        for bottom, soffit, _, body, eave, _ in STORIES:
            mid_body = (bottom + soffit) / 2
            assert face_depth(outward, body * .38, mid_body) - face_depth(outward, 0, mid_body) > .008
            for step in range(4):
                depth = face_depth(outward, 0, soffit + (step + .5) * COURSE)
                assert math.isclose(depth, support_width(body, eave, step) / 2, abs_tol=1e-5)
            lip = soffit + 4 * COURSE
            assert math.isclose(face_depth(outward, 0, lip + .018), eave / 2, abs_tol=1e-5)
            for inset, rise in ((.057, 0), (.047, .008), (.029, 0)):
                measured = underside_height(outward, eave / 2 - inset, soffit - .01)
                assert math.isclose(measured, lip + rise, abs_tol=1e-5), (measured, lip + rise)
    for _, soffit, _, _, eave, lift in STORIES:
        edge = [p for p in points
                if math.isclose(p.y, -eave / 2, abs_tol=1e-5)
                and soffit < p.z < soffit + .10]
        middle = next(p.z for p in edge if abs(p.x) < .001)
        near_corner = max(p.z for p in edge)
        assert math.isclose(near_corner - middle, lift * .7 * .968 ** 4, abs_tol=1e-5)
    print("Reimport QA passed. Checked bounds, three lifted eaves, 12 eave spans, "
          "12 pilaster profiles, 48 soffit depths and 36 drip groove samples.")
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
        ("approach", (2.1, -5.2, 1.62), (0, 0, 1.35), 57),
        ("soffits", (.93, -2.55, 1.01), (0, 0, 1.85), 48),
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

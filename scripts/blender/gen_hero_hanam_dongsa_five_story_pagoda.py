"""Build and verify the surviving five-story pagoda at Dongsa Temple Site."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hanam-dongsa-five-story-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 7.50  # Nominal height in the Hanam and Academy records.
BASE = 4.02
COURSE_HEIGHT = .049
# Estimated body base, soffit base, roof top, body span, eave span, course count.
STORIES = (
    (2.40, 3.61, 4.22, 1.53, 2.54, 5),
    (4.22, 4.58, 5.10, 1.25, 2.22, 4),
    (5.10, 5.44, 5.93, 1.05, 1.87, 4),
    (5.93, 6.20, 6.65, .88, 1.57, 4),
    (6.65, 6.91, 7.27, .72, 1.27, 3),
)
PLAIN = tuple((x, -1) for x in (-1, -.84, -.58, -.30, 0, .30, .58, .84))
CORNERS = ((-1, -1), (-.81, -1), (-.79, -.952),
           (.79, -.952), (.81, -1))
PEDESTAL = ((-1, -1), (-.84, -1), (-.82, -.966), (-.13, -.966),
            (-.11, -1), (.11, -1), (.13, -.966), (.82, -.966), (.84, -1))


def rotate(x, y, side):
    return ((x, y), (-y, x), (-x, -y), (y, -x))[side]


def course_span(body, eave, index):
    return body + (eave - body) * (.14 + .135 * index)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, tones = [], [], []

    def stone(profile, tone, edge=PLAIN, outline=None):
        outline = outline or [rotate(x, y, side) for side in range(4) for x, y in edge]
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

    def jointed(divisions):
        # Recess the visible joints, leaving the concealed core continuous.
        result = []
        for side in range(4):
            for x, y in PLAIN:
                if x == 0 and (divisions == 4 or (divisions == 2 and side % 2 == 0)):
                    result.extend(rotate(u, v, side) for u, v in
                                  ((-.014, -1), (-.006, -.96), (.006, -.96), (.014, -1)))
                else:
                    result.append(rotate(x, y, side))
        return result

    stone(((0, 3.76, 0), (.46, 3.76, 0)), .80, PEDESTAL)
    # Three cap sections visible in the archive approach. Returns estimated.
    cap = [(-1, -1)]
    for center in (-.35, .33):
        cap.extend((center + dx, y) for dx, y in
                   ((-.011, -1), (-.005, -.955), (.005, -.955), (.011, -1)))
    stone(((.46, 3.97, 0), (.48, BASE, 0), (.65, BASE, 0),
           (.74, 2.80, 0), (.78, 2.70, 0)), .93, cap)
    # Survey A-102 and the archive oblique show three unequal front faces.
    # Keep the other faces independent of this local repair pattern.
    front = [(-1, -1), (-.745, -1), (-.735, -.935), (-.728, -.935),
             (-.72, -.991), (.231, -.991), (.241, -.92), (.254, -.92),
             (.267, -.977), (.98, -.977)]
    outline = front + [rotate(x, y, side) for side in (1, 2, 3)
                       for x, y in PEDESTAL]
    start = len(faces)
    stone(((.78, 2.56, 0), (1.91, 2.56, 0)), .91, outline=outline)
    # Slight contrast between the broad middle stone and lighter right return.
    tones[start + 1:start + 11] = [.96, .74, .55, .70, .88, .66, .52, .71, 1.03, .96]
    stone(((1.91, 2.66, 0), (1.97, 2.70, 0), (1.97, 2.91, 0),
           (2.12, 2.91, 0), (2.32, 1.89, 0), (2.32, 1.82, 0),
           (2.40, 1.82, 0)), .98, outline=jointed(4))

    # Four separate lower blocks. The small setbacks reveal the cross joint.
    # Dark backing inside the joints, avoiding a sightline through the tower.
    cross = ((-.685, -.010), (-.010, -.010), (-.010, -.685))
    backing = [rotate(x, y, side) for side in range(4) for x, y in cross]
    stone(((2.40, 2, 0), (2.845, 2, 0)), .55, outline=backing)
    for side in range(4):
        quarter = [rotate(x, y, side) for x, y in
                   ((.012, -.967), (.76, -.967), (.77, -1), (1, -1),
                    (1, -.77), (.967, -.76), (.967, -.012), (.012, -.012))]
        stone(((2.40, 1.49, 0), (2.415, 1.53, 0), (2.83, 1.53, 0),
               (2.845, 1.49, 0)), (.89, 1.03, .96, .94)[side], outline=quarter)

    for tier, (bottom, soffit, top, body, eave, count) in enumerate(STORIES):
        start = bottom if tier else 2.845
        stone(((start, body-.025, 0), (start+.012, body, 0),
               (soffit, body, 0)), .99, CORNERS)
        profile = []
        for index in range(count):
            z = soffit + index * COURSE_HEIGHT
            span = course_span(body, eave, index)
            profile.extend(((z, span-.009, 0), (z+.006, span, 0),
                            (z + COURSE_HEIGHT, span, 0)))
        rim = soffit + count * COURSE_HEIGHT
        seat = .57 if tier == 4 else STORIES[tier+1][3]
        profile.extend(((rim, eave-.035, 0), (rim+.016, eave, .012),
                        (rim+.105, eave-.008, .055), (rim+.118, eave-.032, .055),
                        (top-.045, seat+.13, 0), (top-.045, seat+.07, 0),
                        (top, seat+.07, 0)))
        stone(profile, .93, outline=jointed((4, 4, 4, 2, 1)[tier]))

    stone(((7.27, .55, 0), (7.39, .55, 0), (7.39, .66, 0),
           (7.43, .66, 0), (7.43, .76, 0), (7.49, .76, 0),
           (HEIGHT, .73, 0)), .89, edge=((-1, -1), (0, -1)))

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
                assert math.isclose(depth(height, .18), expected, abs_tol=1e-5)
            rim = soffit + count * COURSE_HEIGHT
            assert abs(depth(rim + .055, .18) - eave / 2) < .01
            # Near the tip the full eave edge sits above the mid-face edge.
            assert depth(rim + .139, eave * .458) > depth(rim + .139, .18) + .015
            assert depth((bottom + soffit) / 2, body * .46) > depth((bottom + soffit) / 2)
        assert depth(.55) - depth(.55, -.35 * BASE / 2) > .06
        if side == 0:
            for z in (.81, 1.35, 1.88):
                for joint in (-.936, .317):
                    assert min(depth(z, joint + dx) for dx in (-.05, .05)) > depth(z, joint) + .06
                assert abs(depth(z) - depth(z, -.45)) < .001
        else:
            assert depth(.81) > depth(.81, .44)
        assert depth(2.65, .28) - depth(2.65) > .05
        assert abs(depth(3.01, .28) - depth(3.01)) < .001
        assert depth(7.46) > depth(7.33)
    print("GLB verified: centered bounds, 20 eave spans and lifted tips, 80 soffit depths, two offset pedestal joints, split lower blocks, single slab and finial base.")


def render():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.36, .41, .49, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .56
    bpy.ops.object.light_add(type="SUN", rotation=(.77, -.43, -.15))
    bpy.context.object.data.energy = 2.6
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
        ("approach", (3.1, -15, 4.6), (0, 0, 3.75), 8.45),
        ("first-story", (3.3, -8, 1.3), (0, 0, 3.05), 4.85),
        ("pedestal-after", (-3.4, -9, 2.0), (0, -1, 1.28), 4.35),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    if "--verify-only" not in sys.argv:
        build()
    verify()
    if "--" in sys.argv and "--render" in sys.argv[sys.argv.index("--") + 1:]:
        render()

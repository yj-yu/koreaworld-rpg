"""Build the Hoeryongsa pagoda. Pass -- --review to check the GLB and render it."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "uijeongbu-hoeryongsa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.30

# Bottom of body, body span, start of roof, eave span, roof seat, corner lift.
STORIES = (
    (.93, .77, 1.225, 1.18, 1.49, .052),
    (1.49, .62, 1.73, .94, 1.94, .043),
    (1.94, .51, 2.16, .67, 2.34, .018),
    (2.34, .43, 2.48, .72, 2.65, .039),
    (2.65, .39, 2.77, .52, 2.917, .024),
)
SIDES = range(4)


def face_point(side, along, outward, z):
    x, y = ((along, -outward), (outward, along),
            (-along, outward), (-outward, -along))[side]
    return x, y, z


def solid(name, rings):
    count = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(count)))]
    for offset in range(0, len(vertices) - count, count):
        for index in range(count):
            a = offset + index
            b = offset + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def stone(name, profiles):
    return solid(name, [
        [face_point(side, fraction * width / 2, width / 2, z + lift * fraction**8)
         for side in SIDES for fraction in (-1, -.92, -.78, -.52, -.26, 0, .26, .52, .78, .92)]
        for z, width, lift in profiles
    ])


def panel_band(name, bottom, top, width, count):
    # Rows follow the arched head. Return the cut to the face at each frame edge.
    half = width / 2
    samples = [(-half, 0, 0)]
    pitch = width * .92 / count
    for index in range(count):
        center = (index - (count - 1) / 2) * pitch
        for t in (-.49, -.41, -.34, -.23, -.12, 0, .12, .23, .34, .41, .49):
            arch = .16 * cos(2 * pi * t) + .062 * cos(6 * pi * t)
            samples.append((center + t * pitch, abs(t) <= .34, arch))
    rows = ((0, 0, 0), (.14, 0, 0), (.25, .008, 0),
            (.59, .009, 1), (.72, 0, 1), (1, 0, 0))
    return solid(name, [
        [face_point(side, along, half - depth * cut,
                    bottom + (top - bottom) * (row + head * arch))
         for side in SIDES for along, cut, arch in samples]
        for row, depth, head in rows
    ])


def lotus_band(name, profiles):
    # Five petals per face plus a continuous petal centered on each corner.
    rings = []
    for z, width, relief in profiles:
        ring = []
        for side in SIDES:
            for index in range(48):
                along = index / 24 - 1
                bulge = relief * (.5 + .5 * cos(6 * pi * along))**2
                corner = relief * max(0, (abs(along) - .91) / .09)
                ring.append(face_point(side, along * (width / 2 + corner),
                                       width / 2 + bulge, z))
        rings.append(ring)
    return solid(name, rings)


def body(name, bottom, top, width):
    half = width / 2
    proportions = (-1, -.86, -.79, -.39, -.33, -.26, .26, .33, .39, .79, .86)
    contour = [(t * half, half - (.009 if i in (2, 3, 6, 7, 9) else 0))
               for i, t in enumerate(proportions)]
    return solid(name, [
        [face_point(side, x * scale, y * scale, z)
         for side in SIDES for x, y in contour]
        for z, scale in ((bottom, .97), (bottom + .012, 1), (top - .012, 1), (top, .97))
    ])


def build():
    base = stone("Plain foundation slab", ((0, 1.56, 0), (.025, 1.62, 0),
                                           (.10, 1.62, 0), (.115, 1.55, 0)))
    panel_band("Five foundation recesses", .114, .233, 1.35, 5)
    panel_band("Four lower pedestal recesses", .232, .302, 1.32, 4)
    lotus_band("Downturned pedestal lotus", ((.30, 1.32, .003), (.327, 1.29, .026),
                                              (.354, 1.23, .030), (.382, 1.15, .023), (.432, .99, 0)))
    body("Pedestal shaft", .429, .664, .87)
    lotus_band("Upturned pedestal lotus", ((.662, .88, 0), (.690, 1.04, .012),
                                            (.722, 1.15, .030), (.750, 1.20, .028), (.793, 1.22, 0)))
    panel_band("Three coping recesses", .791, .905, 1.23, 3)
    stone("Coping rim", ((.904, 1.23, 0), (.913, 1.24, 0), (.94, 1.21, 0)))

    for level, (bottom, width, start, span, seat, lift) in enumerate(STORIES, 1):
        body(f"Story {level} shaft", bottom, start + .005, width)
        stone(f"Story {level} roof", (
            (start, width * .99, 0), (start + .021, width * .99, 0),
            (start + .023, width * 1.08, 0), (start + .039, width * 1.08, 0),
            (start + .054, span * .97, lift * .68),
            (start + .086, span, lift), (start + .106, span * .98, lift),
            (start + .13, span * .84, lift * .5), (seat - .011, width * .85, 0),
            (seat, width * .81, 0),
        ))

    stone("Crown plinth", ((2.915, .31, 0), (2.94, .33, 0), (2.97, .28, 0),
                           (3.008, .26, 0), (3.024, .23, 0)))
    solid("Lotus and rounded crown", [
        [(r * cos(angle), r * sin(angle), z)
         for index in range(32) for angle in (index * pi / 16,)
         for r in (radius * (1 + scallop * cos(8 * angle)),)]
        for z, radius, scallop in (
            (3.021, .092, 0), (3.053, .114, .08), (3.09, .124, .12),
            (3.112, .093, 0), (3.145, .108, 0), (3.194, .111, 0),
            (3.244, .090, 0), (3.279, .049, 0), (HEIGHT, .004, 0),
        )
    ])

    granite = bpy.data.materials.new("Weathered granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .94
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Granite"
    granite.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    for obj in bpy.context.scene.objects:
        colors = obj.data.color_attributes.new(name="Granite", type="FLOAT_COLOR", domain="POINT")
        for vertex, color in zip(obj.data.vertices, colors.data):
            point = vertex.co
            tone = 1 + .22 * noise_vector(point * 9).x + .10 * noise_vector(point * 44).y
            color.color = (.42 * tone, .393 * tone, .341 * tone, 1)
        obj.data.materials.append(granite)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    base.name = "Hoeryongsa five-story pagoda"


def verify(scene):
    points = [obj.matrix_world @ vertex.co for obj in scene.objects for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + .81) < .001
        assert abs(max(p[axis] for p in points) - .81) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for side in SIDES:
        direction = Vector(face_point(side, 0, -1, 0))

        def reach(offset, z):
            origin = Vector(face_point(side, offset, 3, z))
            hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
            assert hit, (side, offset, z)
            return -point.dot(direction)

        for _, _, start, span, _, _ in STORIES:
            assert abs(reach(0, start + .086) - span / 2) < .002
        for bottom, top, width, count in (
            (.114, .233, 1.35, 5), (.232, .302, 1.32, 4), (.791, .905, 1.23, 3)
        ):
            pitch = width * .92 / count
            for index in range(count):
                center = (index - (count - 1) / 2) * pitch
                z = bottom + (top - bottom) * .32
                assert reach(center + .48 * pitch, z) - reach(center, z) > .006
    print("Reimport verified centered ground origin, height, five eave spans and 5/4/3 recessed panels on all faces.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 650
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .55

    bpy.ops.object.light_add(type="AREA", location=(-2.9, -3.8, 4))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 1)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 530
    light.data.size = 2.5
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("courtyard", (1.35, -7, 2.8), (0, 0, 1.63), 3.68),
        ("pedestal", (2.8, -6, 1.75), (0, 0, .49), 2.18),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

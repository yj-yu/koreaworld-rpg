"""Build the Gyeseong-ri stone lantern. Pass -- --review to check the export."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_imsil_jingusa_lantern import Stonework, polar

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hwacheon-gyeseongri-lantern"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 2.795
SECTOR = math.tau / 6
PHASE = -math.pi / 2 - SECTOR / 2
# Estimated carving envelopes, centered on the three rounded shaft collars.
COLLARS = ((.278, .058, .0035), (.671, .080, .006), (1.171, .074, .005))


def hex_outline(radius, height):
    return [Vector(polar(PHASE + SECTOR * corner, radius, height)) for corner in range(6)]


def hex_stack(stone, rows):
    stone.stack([hex_outline(radius, height) for height, radius in rows])


def turned(stone, rows, petals=0):
    rings = []
    for height, radius, relief in rows:
        ring = []
        for index in range(54):
            angle = PHASE + math.tau * index / 54
            lobe = (.5 + .5 * math.cos(petals * (angle - PHASE))) ** 1.5
            ring.append(polar(angle, radius + relief * lobe, height))
        rings.append(ring)
    start = len(stone.faces)
    stone.stack(rings)
    stone.smooth_faces.extend(range(start + 1, len(stone.faces) - 1))


def shaft(stone):
    profile = (
        (.215, .179), (.237, .198), (.259, .201), (.278, .203), (.306, .199),
        (.333, .187), (.390, .154), (.459, .145), (.533, .148), (.576, .164), (.600, .200),
        (.635, .218), (.652, .220), (.671, .221), (.695, .217), (.733, .197),
        (.788, .159), (.836, .149), (.975, .144), (1.071, .155), (1.104, .185),
        (1.133, .201), (1.151, .205), (1.171, .207), (1.200, .206),
        (1.241, .188), (1.277, .172),
    )
    rings, cuts = [], []
    # Alternate a simplified flower and an oval outline. The repeat and phase
    # are visual approximations of worn carving on the visible faces.
    for z, radius in profile:
        ring = []
        for index in range(40):
            angle = -math.pi / 2 + math.tau * index / 40
            band = (angle + math.pi / 2) * 6 / math.tau
            motif = round(band)
            x = (band - motif) / .39
            cut = 0
            for center, half_height, depth in COLLARS:
                y = (z - center) / half_height
                outline = math.hypot(x, y)
                edge = 1 if motif % 2 else .74 + .18 * math.cos(5 * math.atan2(y, x))
                groove = math.exp(-((outline - edge) / .26) ** 2)
                heart = .40 * math.exp(-(outline / .28) ** 2) if motif % 2 == 0 else 0
                cut += depth * max(0, 1 - y ** 4) * max(groove, heart)
            ring.append(polar(angle, radius - cut, z))
            cuts.append(cut)
        rings.append(ring)
    first_vertex = len(stone.vertices)
    start = len(stone.faces)
    stone.stack(rings)
    stone.smooth_faces.extend(range(start + 1, len(stone.faces) - 1))
    return dict(enumerate(cuts, first_vertex))


def chamber(stone):
    # Each bent corner stone forms half an opening on both adjoining faces.
    # The visible vertical joint resumes above and below each oval.
    for corner in range(6):
        rings = []
        for index in range(17):
            theta = math.pi * index / 16
            height = 1.78 - .24 * math.cos(theta)
            opening_fraction = .335 * math.sin(theta)
            outer = hex_outline(.402, height)
            inner = hex_outline(.302, height)
            before, after = (corner - 1) % 6, (corner + 1) % 6
            span = .496 - opening_fraction
            rings.append([
                outer[corner], outer[corner].lerp(outer[after], span),
                inner[corner].lerp(inner[after], span), inner[corner],
                inner[corner].lerp(inner[before], span), outer[corner].lerp(outer[before], span),
            ])
        stone.stack(rings)


def roof(stone):
    rings = []
    lifts = (.043, .058, .036, .047, .020, .055)
    for height, radius, lift_scale in (
        (2.014, .407, 0), (2.028, .474, .25), (2.064, .505, .6),
        (2.105, .507, 1), (2.136, .482, 1), (2.147, .391, .72),
        (2.192, .324, .53), (2.242, .206, .30), (2.296, .129, 0),
    ):
        corners = hex_outline(radius, height)
        ring = []
        for index, corner in enumerate(corners):
            middle = corner.lerp(corners[(index + 1) % 6], .5)
            crest = corner + Vector((0, 0, lift_scale * lifts[index]))
            ring.extend((crest, middle))
        rings.append(ring)
    stone.stack(rings)

    # Low surviving corner crests, with unequal heights where the edges are worn.
    for index, crest in enumerate((.041, .05, .025, .036, .014, .046)):
        angle = PHASE + index * SECTOR
        rings = []
        for height, radius, width in ((0, .463, .043), (.48, .465, .037), (1, .451, .014)):
            x, y, z = polar(angle, radius, 2.12 + lifts[index] + height * crest)
            rings.append([(x + width * math.cos(a), y + width * math.sin(a), z)
                          for a in (math.tau * step / 10 for step in range(10))])
        stone.stack(rings)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Stonework()
    stone.smooth_faces = []
    hex_stack(stone, [(0, .45), (.03, .477), (.091, .48), (.139, .453), (.178, .374)])
    turned(stone, [(.115, .374, .022), (.148, .352, .036), (.182, .319, .033),
                   (.214, .243, .020), (.226, .191, 0)], 9)
    shaft_cuts = shaft(stone)
    turned(stone, [(1.257, .174, 0), (1.292, .231, .017), (1.329, .294, .026),
                   (1.372, .356, .037), (1.405, .357, .016), (1.429, .344, 0)], 9)
    hex_stack(stone, [(1.408, .402), (1.437, .427), (1.489, .423),
                      (1.512, .403), (1.544, .402)])
    chamber(stone)
    roof(stone)
    turned(stone, [(2.273, .109, .006), (2.298, .126, .008), (2.314, .130, .01), (2.350, .105, .005),
                   (2.392, .098, 0), (2.424, .119, 0)], 9)
    turned(stone, [(2.409, .112, 0), (2.452, .145, 0), (2.515, .173, 0),
                   (2.587, .168, 0), (2.656, .148, 0), (2.719, .108, 0),
                   (2.767, .064, 0), (HEIGHT, .015, 0)])
    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(stone.vertices, [], stone.faces)
    mesh.update()
    for index in stone.smooth_faces:
        mesh.polygons[index].use_smooth = True
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .93
    attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = "Stone"
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for vertex, color in zip(mesh.vertices, colors.data):
        x, y, z = vertex.co
        patches = math.sin(19 * x + 21 * z) * math.cos(22 * y - 13 * z)
        grain = .018 * math.sin(103 * x + 71 * y - 98 * z)
        lichen = max(0, patches - .3) * (.31 if z > 2.02 else .08)
        tone = .35 + .048 * patches + grain - lichen - 11 * shaft_cuts.get(vertex.index, 0)
        color.color = (tone, tone * .965, tone * .89, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def check_mesh(scene):
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -.507, .507), (1, -.507 * math.cos(math.pi / 6),
                                              .507 * math.cos(math.pi / 6)), (2, 0, HEIGHT)):
        tolerance = .006 if axis < 2 else 1e-5
        assert math.isclose(min(point[axis] for point in points), low, abs_tol=tolerance), (axis, min(point[axis] for point in points))
        assert math.isclose(max(point[axis] for point in points), high, abs_tol=tolerance), (axis, max(point[axis] for point in points))
    graph = bpy.context.evaluated_depsgraph_get()

    for center, _, depth in COLLARS:
        radii = []
        for index in range(40):
            direction = Vector(polar(-math.pi / 2 + math.tau * index / 40, 1, 0))
            hit, location, *_ = scene.ray_cast(graph, direction + Vector((0, 0, center)), -direction, distance=1)
            assert hit, (center, index)
            radii.append(math.hypot(location.x, location.y))
        assert depth * .7 < max(radii) - min(radii) <= depth + 1e-5, center

    def hits(direction, height, offset, distance):
        tangent = Vector((-direction.y, direction.x, 0))
        origin = direction + offset * tangent + Vector((0, 0, height))
        return scene.ray_cast(graph, origin, -direction, distance=distance)[0]

    for face in range(6):
        direction = Vector(polar(PHASE + (face + .5) * SECTOR, 1, 0))
        corner = Vector(polar(PHASE + face * SECTOR, 1, 0))
        # The opening is wider near the middle and closes towards the sill
        # and lintel. Stop the offset rays inside the chamber.
        for offset in (-.090, 0, .090):
            assert not hits(direction, 1.78, offset, 1), (face, offset)
        for height in (1.56, 2.00):
            assert not hits(direction, height, 0, 1), (face, height)
            assert hits(direction, height, .105, 1), (face, height)
        assert hits(direction, 1.48, 0, 1) and hits(direction, 2.055, 0, 1), face
        assert hits(corner, 1.78, 0, 1), face
    print("Verified grounded centered bounds, shallow relief on three collars, and six tapered windows.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    check_mesh(scene)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.006))
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.72, .80, .90, 1)
    background.inputs[1].default_value = .55
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.5, .35, -.74)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2, .2
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens, size in (
        ("collar-revision-approach", (.5, -5.9, 1.62), (0, 0, 1.40), 58, (640, 800)),
        ("collar-revision-detail", (.42, -2.4, .91), (0, 0, .74), 55, (620, 820)),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = size
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

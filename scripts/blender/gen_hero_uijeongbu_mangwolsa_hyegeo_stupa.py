"""Generate and review the original Mangwolsa Hyegeo stupa mesh."""

from math import cos, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


ID = "uijeongbu-mangwolsa-hyegeo-stupa"
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT = 1.80
SIDES = 128


def build():
    vertices, faces, colors = [], [], []
    noise = Random(122)

    def stone(profile, faceted, tone, lobes=0, interleaved=False):
        """Build a closed course from (height, radius, relief, corner lift) rings."""
        start = len(vertices)
        for height, radius, relief, lift in profile:
            for i in range(SIDES):
                angle = tau * i / SIDES - pi / 8
                side, offset = divmod(i, SIDES // 8)
                fraction = offset / (SIDES // 8)
                x, y = cos(angle), sin(angle)
                if faceted:
                    a = tau * side / 8 - pi / 8
                    b = a + tau / 8
                    x = (1 - fraction) * cos(a) + fraction * cos(b)
                    y = (1 - fraction) * sin(a) + fraction * sin(b)
                ridge = max(0, 1 - min(fraction, 1 - fraction) / .25) ** 2
                petal = (.5 - .5 * cos(lobes * angle)) ** 1.35
                if interleaved:
                    petal += .24 * (1 - petal) ** 4
                span = radius + relief * petal
                vertices.append((span * x, span * y, height + lift * ridge))
                mottling = 1 + noise.uniform(-.065, .065) + .044 * cos(9 * angle + height * 47)
                colors.append(tuple(channel * mottling for channel in tone))
        faces.append(tuple(range(start + SIDES - 1, start - 1, -1)))
        for ring in range(len(profile) - 1):
            lower = start + ring * SIDES
            upper = lower + SIDES
            for i in range(SIDES):
                j = (i + 1) % SIDES
                faces.append((lower + i, lower + j, upper + j, upper + i))
        faces.append(tuple(range(upper, upper + SIDES)))

    def plain(profile, tone):
        stone([(z, r, 0, 0) for z, r in profile], True, tone)

    granite = (.36, .341, .316)
    plain([(0, .594), (.014, .601), (.105, .591), (.119, .577),
           (.127, .500), (.139, .487), (.260, .474), (.274, .458),
           (.282, .369), (.296, .356), (.450, .353), (.469, .363),
           (.477, .394), (.494, .407), (.517, .408), (.526, .404),
           (.531, .395), (.538, .404), (.562, .400), (.576, .384),
           (.582, .275)], (.32, .307, .284))

    # Sixteen broad petals alternate with the small intervening leaves.
    stone([(.575, .226, 0, 0), (.592, .242, .006, 0),
           (.621, .259, .016, 0), (.649, .272, .021, 0),
           (.676, .285, .018, 0), (.701, .296, .010, 0),
           (.725, .303, .002, 0), (.746, .310, 0, 0),
           (.784, .319, 0, 0), (.839, .324, 0, 0),
           (.895, .321, 0, 0), (.954, .307, 0, 0),
           (1.009, .280, 0, 0), (1.060, .239, 0, 0),
           (1.096, .196, 0, 0)], False, granite, lobes=16, interleaved=True)

    # Three shallow octagonal soffit courses open into the lifted roof hips.
    stone([(1.079, .255, 0, 0), (1.092, .278, 0, 0),
           (1.103, .278, 0, 0), (1.103, .306, 0, 0),
           (1.115, .306, 0, 0), (1.115, .337, 0, 0),
           (1.127, .337, 0, 0), (1.127, .369, 0, 0),
           (1.141, .369, 0, 0), (1.152, .438, 0, .037),
           (1.171, .465, 0, .053), (1.225, .472, 0, .065),
           (1.255, .462, 0, .064), (1.274, .419, 0, .052),
           (1.306, .349, 0, .036), (1.360, .267, 0, .023),
           (1.424, .186, 0, .011), (1.443, .128, 0, 0)],
          True, (.33, .315, .284))
    stone([(1.425, .112, 0, 0), (1.449, .128, .010, 0),
           (1.482, .147, .017, 0), (1.504, .143, .010, 0),
           (1.516, .150, .012, 0), (1.534, .150, .013, 0),
           (1.548, .151, 0, 0), (1.585, .151, 0, 0),
           (1.625, .143, 0, 0), (1.658, .120, 0, 0),
           (1.680, .084, 0, 0), (1.691, .069, 0, 0),
           (1.704, .091, 0, 0), (1.725, .082, 0, 0),
           (1.763, .054, 0, 0), (1.791, .030, 0, 0),
           (HEIGHT, .013, 0, 0)], False, granite, lobes=8)

    mesh = bpy.data.meshes.new("carved-granite")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.set_sharp_from_angle(angle=.46)
    layer = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = layer
    for datum, color in zip(layer.data, colors):
        datum.color = (*color, 1)
    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .93
    attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = layer.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(ID, mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    obj = next(obj for obj in scene.objects if obj.type == "MESH")
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    for axis in ("x", "y"):
        extents = [getattr(v, axis) for v in vertices]
        assert abs(min(extents) + max(extents)) < .001
    assert abs(min(v.z for v in vertices)) < .001
    assert abs(max(v.z for v in vertices) - HEIGHT) < .001
    tree = BVHTree.FromPolygons(vertices, [list(p.vertices) for p in obj.data.polygons])
    for side in range(8):
        angle = side * tau / 8
        normal = Vector((cos(angle), sin(angle), 0))
        for radius, expected in ((.270, 1.103), (.296, 1.115), (.326, 1.127)):
            point = radius * normal + Vector((0, 0, 1.098))
            hit, *_ = tree.ray_cast(point, Vector((0, 0, 1)))
            assert hit is not None and abs(hit.z - expected) < .001, (side, radius, hit, expected)
        roof, *_ = tree.ray_cast(2 * normal + Vector((0, 0, 1.22)), -normal)
        body, *_ = tree.ray_cast(2 * normal + Vector((0, 0, .84)), -normal)
        assert roof is not None and body is not None
        assert roof.dot(normal) - body.dot(normal) > .10
    print("Verified centered base height, overall height, eight eave projections and three soffit steps on every face.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("review-world")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (.42, .45, .48, 1)
    background.inputs["Strength"].default_value = .67
    for eye, energy in [((-3, -4, 5), 2.0), ((2, -5, .7), .65)]:
        bpy.ops.object.light_add(type="SUN", location=eye)
        sun = bpy.context.object
        sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
        sun.data.energy = energy
        sun.data.angle = .18
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, scale, resolution in [
        ("approach", (.22, -5, 1.27), (0, 0, .90), 2.10, (660, 810)),
        ("soffit", (1.8, -4, .33), (0, 0, 1.16), 1.26, (800, 620)),
    ]:
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()

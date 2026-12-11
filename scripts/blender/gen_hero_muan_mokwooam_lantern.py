"""Build the Mokwooam stone lantern. Add -- --review to verify and render."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
NAME = "muan-mokwooam-lantern"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
HEIGHT = 2.50


def build():
    vertices, faces = [], []

    def solid(rings):
        start = len(vertices)
        count = len(rings[0])
        vertices.extend(point for ring in rings for point in ring)
        faces.append(tuple(start + i for i in reversed(range(count))))
        for row in range(len(rings) - 1):
            for i in range(count):
                a = start + row * count + i
                b = start + row * count + (i + 1) % count
                faces.append((a, b, b + count, a + count))
        top = start + (len(rings) - 1) * count
        faces.append(tuple(top + i for i in range(count)))

    def octagon(profile, relief=0):
        # The seat has a shallow lobe centered on each of its eight faces.
        rings = []
        for z, diameter, swell in profile:
            corners = [(diameter / 2 * math.cos(angle), diameter / 2 * math.sin(angle), z)
                       for angle in (i * math.tau / 8 for i in range(8))]
            outline = []
            for i, a in enumerate(corners):
                b = corners[(i + 1) % 8]
                for step in range(4):
                    point = Vector(a).lerp(Vector(b), step / 4)
                    direction = Vector((point.x, point.y, 0)).normalized()
                    point += direction * (swell * math.sin(math.pi * step / 4) * relief)
                    outline.append(tuple(point))
            rings.append(outline)
        solid(rings)

    def rectangle(x, y, sx, sy, z):
        return [(x + dx * sx / 2, y + dy * sy / 2, z)
                for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    def block(x, y, sx, sy, low, high, bevel=0.008):
        solid([rectangle(x, y, sx - inset, sy - inset, z)
               for z, inset in ((low, bevel * 2), (low + bevel, 0),
                                (high - bevel, 0), (high, bevel * 2))])

    octagon(((0, .64, 0), (.04, .66, 0), (.10, .60, 0), (.13, .43, 0)))
    octagon(((.12, .36, 0), (.18, .34, 0), (.21, .26, 0), (.25, .218, 0)))
    # A 0.20 m shaft measured across opposite octagonal faces.
    octagon(((.24, .218, 0), (.27, .20 / math.cos(math.pi / 8), 0),
             (.96, .20 / math.cos(math.pi / 8), 0), (1.02, .225, 0)))
    octagon(((1.01, .40, 0), (1.05, .55, .5), (1.12, .62, 1),
             (1.24, .62, 1), (1.29, .55, .55), (1.32, .43, 0)), relief=.017)

    # Four corner piers make four open windows through the square fire chamber.
    block(0, 0, .397, .397, 1.31, 1.37)
    block(0, 0, .46, .46, 1.37, 1.44)
    for x in (-.176, .176):
        for y in (-.176, .176):
            block(x, y, .104, .104, 1.43, 1.84)
    block(0, 0, .46, .46, 1.80, 1.94)
    block(0, 0, .49, .49, 1.93, 1.99)

    # The lower eave curls up at the corners. The upper cap reads as a small building.
    def eave(span, z, lift):
        ring = []
        corners = rectangle(0, 0, span, span, z)
        for i, a in enumerate(corners):
            b = corners[(i + 1) % 4]
            for t in (0, .12, .25, .5, .75, .88):
                point = Vector(a).lerp(Vector(b), t)
                point.z += lift * abs(2 * t - 1) ** 4
                ring.append(tuple(point))
        return ring

    solid([eave(span, z, lift) for span, z, lift in (
        (.49, 1.98, 0), (.69, 2.01, .024), (.80, 2.06, .067),
        (.84, 2.12, .102), (.80, 2.17, .099), (.68, 2.20, .056),
        (.43, 2.22, 0))])
    block(0, 0, .353, .30, 2.21, 2.40)
    solid([rectangle(0, 0, sx, sy, z) for sx, sy, z in (
        (.39, .34, 2.381), (.436, .373, 2.405), (.427, .363, 2.433),
        (.317, .246, 2.467), (.218, .040, 2.493), (.206, .023, HEIGHT))])

    mesh = bpy.data.meshes.new("Lantern stone courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("Mokwooam stone lantern", mesh)
    bpy.context.collection.objects.link(obj)
    color = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for entry, vertex in zip(color.data, mesh.vertices):
        tone = .26 + .075 * noise.fractal(vertex.co * 14, 1.1, 2.1, 3)
        entry.color = (tone * 1.13, tone * 1.05, tone * .86, 1)
    mesh.color_attributes.active_color = color
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    surface = nodes.get("Principled BSDF")
    surface.inputs["Roughness"].default_value = .94
    attribute = nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = color.name
    material.node_tree.links.new(attribute.outputs["Color"], surface.inputs["Base Color"])
    mesh.materials.append(material)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, (low, high) in enumerate(((-.42, .42), (-.42, .42), (0, HEIGHT))):
        assert math.isclose(min(v[axis] for v in points), low, abs_tol=1e-5)
        assert math.isclose(max(v[axis] for v in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()
    for x, y in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        assert not scene.ray_cast(graph, (x, y, 1.61), (-x, -y, 0), distance=2)[0]
        assert scene.ray_cast(graph, (x + .177 * y, y + .177 * x, 1.61),
                              (-x, -y, 0), distance=2)[0]
    center_hit, center, *_ = scene.ray_cast(graph, (.384, 0, 2), (0, 0, 1))
    corner_hit, corner, *_ = scene.ray_cast(graph, (.384, .384, 2), (0, 0, 1))
    assert center_hit and corner_hit and corner.z > center.z + .04
    print("Verified GLB bounds, four open windows with piers, and raised eave corner.")

    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (.78, .85, 1, 1)
    sky.inputs[1].default_value = .7
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.006))
    bpy.ops.object.light_add(type="SUN", rotation=(.50, -.58, -.4))
    bpy.context.object.data.energy = 2.2
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 760
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for view, position, target, lens in (
        ("courtyard", (1.38, -4.8, 1.71), (0, 0, 1.25), 53),
        ("chamber-and-roof", (1.21, -2.92, 2.28), (0, 0, 1.89), 74),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{NAME}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()

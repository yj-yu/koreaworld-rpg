"""Build the Jingusa stone lantern. Pass -- --review for GLB checks and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "imsil-jingusa-lantern"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 5.18
PHASE = math.pi / 8
WINDOW_BOTTOM, WINDOW_TOP = 2.98, 3.92
FOOTING_RADIUS = 1.48


def polar(angle, radius, height):
    return radius * math.cos(angle), radius * math.sin(angle), height


class Stonework:
    def __init__(self):
        self.vertices = []
        self.faces = []

    def stack(self, rings):
        start, count = len(self.vertices), len(rings[0])
        for ring in rings:
            self.vertices.extend(ring)
        self.faces.append(tuple(reversed(range(start, start + count))))
        for layer in range(len(rings) - 1):
            base = start + layer * count
            for side in range(count):
                a, b = base + side, base + (side + 1) % count
                self.faces.append((a, b, b + count, a + count))
        top = start + (len(rings) - 1) * count
        self.faces.append(tuple(range(top, top + count)))

    def profile(self, rows, sides=8):
        self.stack([[polar(PHASE + math.tau * i / sides, radius, z)
                     for i in range(sides)] for z, radius in rows])

    def lotus(self, rows):
        rings = []
        for z, radius, relief, lift in rows:
            ring = []
            for index in range(64):
                angle = PHASE + math.tau * index / 64
                petal = (.5 + .5 * math.cos(math.tau * index / 8)) ** .75
                ring.append(polar(angle, radius + relief * petal, z + lift * petal))
            rings.append(ring)
        self.stack(rings)

    def flower(self, angle, center_radius, base, height, width):
        # A tapered central crest over the smaller paired curls.
        for offset, scale in ((-width * .39, .47), (width * .39, .50), (0, 1)):
            rings = []
            for fraction, radial_shift, spread in (
                (0, -.055, .60), (.22, .007, .96), (.44, .012, 1),
                (.68, -.010, .84), (.86, -.035, .58), (1, -.060, .11),
            ):
                ring = []
                for i in range(12):
                    a = math.tau * i / 12
                    radial = center_radius + radial_shift + .065 * spread * scale * math.cos(a)
                    tangent = offset + width * spread * scale * math.sin(a) / 2
                    x, y, z = polar(angle, radial, base + height * scale * fraction)
                    ring.append((x - tangent * math.sin(angle), y + tangent * math.cos(angle), z))
                rings.append(ring)
            self.stack(rings)

    def chamber(self):
        self.profile([(2.78, .69), (2.86, .68), (WINDOW_BOTTOM, .64)])
        self.profile([(WINDOW_TOP, .65), (4.01, .67), (4.06, .71)])
        for i in range(8):
            angle = PHASE + math.tau * i / 8
            rings = []
            for z, radius in ((WINDOW_BOTTOM, .64), (WINDOW_TOP, .65)):
                outer = Vector(polar(angle, radius, z))
                inner = Vector(polar(angle, radius - .13, z))
                previous, following = angle - math.pi / 4, angle + math.pi / 4
                # Corner piers span the ends of both adjoining window faces.
                rings.append([
                    outer,
                    outer.lerp(Vector(polar(following, radius, z)), .235),
                    inner.lerp(Vector(polar(following, radius - .13, z)), .235),
                    inner,
                    inner.lerp(Vector(polar(previous, radius - .13, z)), .235),
                    outer.lerp(Vector(polar(previous, radius, z)), .235),
                ])
            self.stack(rings)

    def roof(self):
        rings = []
        for z, hip, midpoint, lift in (
            (4.04, .72, .665, 0), (4.06, .92, .86, .025),
            (4.13, .94, .87, .040), (4.16, 1.23, 1.155, .070),
            (4.26, 1.25, 1.177, .132), (4.30, 1.17, 1.10, .115),
            (4.50, .80, .75, .032), (4.70, .49, .46, .008),
        ):
            rings.append([polar(PHASE + math.tau * i / 16,
                                (hip, midpoint)[i % 2], z + lift * (1 - .83 * (i % 2)))
                          for i in range(16)])
        self.stack(rings)
        for side, height in enumerate((.33, .29, .32, .28, .34, .30, .32, .30)):
            self.flower(PHASE + math.tau * side / 8, 1.19, 4.30, height, .21)

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        material = bpy.data.materials.new("Weathered granite")
        material.use_nodes = True
        shader = material.node_tree.nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = .91
        attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
        attribute.layer_name = "Stone"
        material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
        for vertex, color in zip(mesh.vertices, colors.data):
            x, y, z = vertex.co
            mottling = .026 * math.sin(9 * x + 6 * z) * math.cos(7 * y - 8 * z)
            speckle = .013 * math.sin(58 * x + 45 * y - 32 * z)
            tint = mottling + speckle
            color.color = (.355 + tint, .343 + tint, .312 + tint, 1)
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Stonework()
    stone.profile([(0, FOOTING_RADIUS), (.07, FOOTING_RADIUS), (.09, 1.43),
                   (.38, 1.41), (.43, 1.45), (.51, 1.43), (.55, 1.34)])
    stone.lotus([(.54, .96, .08, 0), (.60, .99, .16, -.025),
                 (.72, 1.01, .15, -.050), (.85, .96, .10, -.055),
                 (.99, .78, .08, -.032), (1.04, .68, .03, 0)])
    for i in range(8):
        stone.flower(PHASE + math.tau * i / 8, 1.086, .61, .225, .24)
    stone.lotus([(1.03, .68, .035, 0), (1.10, .66, .035, .018),
                 (1.16, .58, .018, 0), (1.19, .57, 0, 0)])
    # Two collars above and below the drum belly.
    stone.profile([(1.18, .55), (1.23, .57), (1.32, .56), (1.36, .50),
                   (1.41, .50), (1.46, .55), (1.54, .54), (1.60, .49),
                   (1.64, .55), (1.72, .60), (1.83, .61), (1.86, .585),
                   (1.90, .61), (2.02, .58), (2.10, .50), (2.13, .48),
                   (2.18, .53), (2.25, .53), (2.28, .50), (2.32, .55),
                   (2.40, .55), (2.44, .51)], 48)
    stone.lotus([(2.43, .48, 0, 0), (2.49, .60, .055, .014),
                 (2.56, .76, .105, .028), (2.64, .84, .115, .068),
                 (2.70, .89, .055, .052), (2.76, .92, 0, 0)])
    stone.profile([(2.735, .95), (2.79, .95), (2.83, .83), (2.87, .72)])
    stone.chamber()
    stone.roof()
    stone.lotus([(4.61, .56, .041, 0), (4.68, .51, .043, .023),
                 (4.735, .44, .020, .009), (4.76, .42, 0, 0)])
    stone.profile([(4.75, .43), (4.80, .43), (4.84, .39), (4.87, .41),
                   (4.92, .41), (4.95, .34)])
    # Retain the surviving octagonal finial base and cup.
    stone.profile([(4.95, .33), (5.025, .40), (5.13, .43),
                   (HEIGHT, .43)])
    stone.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    half = FOOTING_RADIUS * math.cos(PHASE)
    for axis, low, high in ((0, -half, half), (1, -half, half), (2, 0, HEIGHT)):
        assert math.isclose(min(point[axis] for point in points), low, abs_tol=1e-5)
        assert math.isclose(max(point[axis] for point in points), high, abs_tol=1e-5)
    graph = bpy.context.evaluated_depsgraph_get()

    def cast(direction, height, offset=0):
        tangent = Vector((-direction.y, direction.x, 0))
        origin = 2 * direction + offset * tangent + Vector((0, 0, height))
        return scene.ray_cast(graph, origin, -direction, distance=4)[0]

    for side in range(8):
        angle = math.tau * side / 8
        front = Vector(polar(angle, 1, 0))
        corner = Vector(polar(angle + PHASE, 1, 0))
        for z in (3.07, 3.45, 3.83):
            for offset in (-.09, 0, .09):
                assert not cast(front, z, offset), (side, z, offset)
            assert cast(corner, z), (side, z)
        assert cast(front, 2.91) and cast(front, 3.96), side
        # At crest height, an upward ray under the outer roof finds the
        # corner flower. The same radius over the face center is clear.
        for direction, expected in ((corner, True), (front, False)):
            origin = 1.19 * direction + Vector((0, 0, 4.52))
            assert scene.ray_cast(graph, origin, Vector((0, 0, 1)), distance=.13)[0] == expected
    print("Verified centered GLB bounds, eight open windows with solid piers, sills and lintels, and eight projecting roof flowers.")
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.008))
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.70, .77, .88, 1)
    background.inputs[1].default_value = .6
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.52, .40, -.68)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens, size in (
        ("approach", (2.2, -10.0, 1.85), (0, 0, 2.60), 58, (720, 900)),
        ("chamber-and-eaves", (1.1, -5.2, 2.25), (0, 0, 4.14), 63, (850, 740)),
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

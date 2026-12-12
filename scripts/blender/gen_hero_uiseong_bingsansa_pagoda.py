"""Model the surviving Bingsansa pagoda. Run with Blender and pass --review for checks and renders."""

from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "uiseong-bingsansa-pagoda"
OUTPUT = ROOT / "public/models/heroes" / f"{ID}.glb"

HEIGHT = 8.15
FOOTING = 5.36
NICHE_BOTTOM = 1.27
NICHE_HEIGHT = 1.53
NICHE_WIDTH = 1.16
NICHE_DEPTH = 0.56
BODY_BOTTOM = 1.17
BODY_FRONT_BOTTOM = -1.33
BODY_FRONT_TOP = -1.245
# Small setback at the joint between the frame and the corner stones.
FRAME_SETBACK = 0.006

# Bottom elevation, overall eave span, total roof height, width at underside.
ROOFS = (
    (3.14, 3.85, 0.78, 2.49),
    (4.18, 3.52, 0.74, 2.12),
    (5.17, 3.18, 0.70, 1.86),
    (6.10, 2.90, 0.67, 1.65),
    (7.02, 2.63, 0.74, 1.48),
)
GRANITE = (0.36, 0.29, 0.21)
CAP = (0.41, 0.36, 0.29)
INTERIOR = (0.15, 0.115, 0.08)


def body_front(z):
    fraction = (z - BODY_BOTTOM) / (ROOFS[0][0] - BODY_BOTTOM)
    return BODY_FRONT_BOTTOM + fraction * (BODY_FRONT_TOP - BODY_FRONT_BOTTOM)


def frame_front(z):
    return body_front(z) + FRAME_SETBACK


NICHE_FRONT = frame_front(NICHE_BOTTOM + NICHE_HEIGHT / 2)


class Masonry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = random.Random(327)

    def block(self, bottom, top, lower, upper, color=GRANITE, bevel=0.009):
        """Add a slightly eased rectangular stone, optionally tapered in plan."""
        start = len(self.vertices)
        tint = self.random.uniform(0.87, 1.12)
        for z, blend, inset in (
            (bottom, 0, bevel), (bottom + bevel, 0, 0),
            (top - bevel, 1, 0), (top, 1, bevel),
        ):
            left, right, front, back = (
                a + (b - a) * blend for a, b in zip(lower, upper)
            )
            left += inset
            right -= inset
            front += inset
            back -= inset
            corners = (
                (left + bevel, front), (right - bevel, front),
                (right, front + bevel), (right, back - bevel),
                (right - bevel, back), (left + bevel, back),
                (left, back - bevel), (left, front + bevel),
            )
            self.vertices.extend((x, y, z) for x, y in corners)
            for _ in corners:
                shade = tint * self.random.uniform(0.90, 1.08)
                self.colors.append(tuple(channel * shade for channel in color) + (1,))
        self.faces.append(tuple(start + i for i in reversed(range(8))))
        for ring in range(3):
            base = start + 8 * ring
            for i in range(8):
                j = (i + 1) % 8
                self.faces.append((base + i, base + j, base + j + 8, base + i + 8))
        self.faces.append(tuple(start + 24 + i for i in range(8)))

    def stone(self, bottom, top, bounds, color=GRANITE):
        self.block(bottom, top, bounds, bounds, color)

    def square(self, bottom, top, span, color=GRANITE):
        half = span / 2
        self.stone(bottom, top, (-half, half, -half, half), color)

    def course(self, bottom, top, span, stones, color=GRANITE, joint_offset=0):
        half = span / 2
        pitch = span / stones
        # Stagger visible joints from layer to layer. Close the shallow joints inside the course.
        self.square(bottom + 0.014, top - 0.014, span - 0.065, color)
        for i in range(stones):
            for j in range(stones):
                left = -half + i * pitch + (joint_offset if i else 0)
                right = -half + (i + 1) * pitch + (joint_offset if i + 1 < stones else 0)
                front = -half + j * pitch - (joint_offset if j else 0)
                back = -half + (j + 1) * pitch - (joint_offset if j + 1 < stones else 0)
                self.stone(bottom, top, (left + (0.003 if i else 0), right,
                                         front + (0.003 if j else 0), back), color)

    def foundation(self):
        self.course(0, 0.17, FOOTING, 4)
        self.square(0.17, 0.89, 4.79)
        for sign in (-1, 1):
            for center in (-2.28, 0, 2.28):
                start, end = center - 0.18, center + 0.18
                inner, outer = sorted((sign * 2.38, sign * 2.49))
                self.stone(0.17, 0.89, (start, end, inner, outer), CAP)
                self.stone(0.17, 0.89, (inner, outer, start, end), CAP)
        self.course(0.89, 1.04, 5.24, 2, CAP)
        self.course(1.04, 1.17, 2.80, 3)

    def first_body(self):
        bottom, top = BODY_BOTTOM, ROOFS[0][0]
        half_opening = NICHE_WIDTH / 2
        niche_back = NICHE_FRONT + NICHE_DEPTH
        self.block(bottom, top, (-1.07, 1.07, niche_back, 1.33),
                   (-1.02, 1.02, niche_back, 1.24), INTERIOR)
        # Separate corner stones frame the opening and continue along both side elevations.
        self.block(bottom, top, (-1.33, -0.88, BODY_FRONT_BOTTOM, 1.33),
                   (-1.245, -0.86, BODY_FRONT_TOP, 1.24))
        self.block(bottom, top, (0.88, 1.33, BODY_FRONT_BOTTOM, 1.33),
                   (0.86, 1.245, BODY_FRONT_TOP, 1.24))

        def frame(low, high, left, right, color=GRANITE):
            back = niche_back + 0.02
            self.block(low, high, (left, right, frame_front(low), back),
                       (left, right, frame_front(high), back), color)

        lintel = NICHE_BOTTOM + NICHE_HEIGHT
        for left, right in ((-0.89, -half_opening), (half_opening, 0.89)):
            frame(NICHE_BOTTOM, lintel, left, right, CAP)
        frame(bottom, NICHE_BOTTOM, -0.89, 0.89)
        frame(lintel, top, -0.88, 0.88)
        self.block(bottom, top, (-0.89, 0.89, 0.92, 1.33),
                   (-0.87, 0.87, 0.92, 1.24))

    def roof(self, bottom, span, height, neck):
        lower_height = height * 0.44 / 4
        for step in range(4):
            level = bottom + step * lower_height
            width = neck + (span - neck) * (step + 1) / 5
            self.course(level, level + lower_height, width, 2, joint_offset=(-1) ** step * 0.12)
        upper_height = height * 0.56 / 5
        for step in range(5):
            level = bottom + 4 * lower_height + step * upper_height
            width = span - (span - neck * 0.88) * step / 5
            self.course(level, level + upper_height, width, 2,
                        CAP if step == 0 else GRANITE, joint_offset=(-1) ** step * 0.16)

    def build(self):
        self.foundation()
        self.first_body()
        for index, (bottom, span, height, neck) in enumerate(ROOFS):
            self.roof(bottom, span, height, neck)
            if index + 1 < len(ROOFS):
                next_bottom, _, _, next_neck = ROOFS[index + 1]
                self.course(bottom + height, next_bottom, next_neck + 0.10, 2)
        self.square(7.76, 8.035, 0.78)
        self.square(8.035, HEIGHT, 1.01, CAP)

        mesh = bpy.data.meshes.new("Bingsansa granite masonry")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
        for point, color in zip(colors.data, self.colors):
            point.color = color
        mesh.color_attributes.active_color = colors
        material = bpy.data.materials.new("Granite")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        shader = nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = 0.94
        vertex_color = nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new("Bingsansa pagoda", mesh))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"


def verify(scene):
    points = [obj.matrix_world @ vertex.co for obj in scene.objects if obj.type == "MESH"
              for vertex in obj.data.vertices]
    expected_bounds = ((-FOOTING / 2, FOOTING / 2), (-FOOTING / 2, FOOTING / 2), (0, HEIGHT))
    for axis, (low, high) in enumerate(expected_bounds):
        assert abs(min(point[axis] for point in points) - low) < 0.001
        assert abs(max(point[axis] for point in points) - high) < 0.001

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, point, *_ = scene.ray_cast(depsgraph, Vector(origin), Vector(direction))
        assert found, origin
        return point

    mid = NICHE_BOTTOM + NICHE_HEIGHT / 2
    for x in (-0.48, 0, 0.48):
        assert abs(hit((x, -3, mid), (0, 1, 0)).y - NICHE_FRONT - NICHE_DEPTH) < 0.001
    for sign in (-1, 1):
        jamb = hit((0, NICHE_FRONT + 0.10, mid), (sign, 0, 0))
        assert abs(jamb.x - sign * NICHE_WIDTH / 2) < 0.001
    sill = hit((0, NICHE_FRONT + 0.10, mid), (0, 0, -1))
    head = hit((0, NICHE_FRONT + 0.10, mid), (0, 0, 1))
    assert abs(sill.z - NICHE_BOTTOM) < 0.001
    assert abs(head.z - sill.z - NICHE_HEIGHT) < 0.001

    # Sample the four frame stones and their neighbors across the taper.
    for x, z in ((0, 1.22), (-0.73, 1.40), (0.73, 1.40),
                 (-0.73, 2.62), (0.73, 2.62), (0, 2.96)):
        frame = hit((x, -5, z), (0, 1, 0))
        pier = hit(((1 if x >= 0 else -1) * 1.02, -5, z), (0, 1, 0))
        assert abs(frame.y - frame_front(z)) < 0.001
        assert abs(frame.y - pier.y - FRAME_SETBACK) < 0.001

    for bottom, span, height, neck in ROOFS:
        for step in range(4):
            z = bottom + (step + 0.5) * height * 0.44 / 4
            expected = neck + (span - neck) * (step + 1) / 5
            assert abs(hit((0.31, -5, z), (0, 1, 0)).y + expected / 2) < 0.001
        for step in range(5):
            z = bottom + height * (0.44 + (step + 0.5) * 0.56 / 5)
            expected = span - (span - neck * 0.88) * step / 5
            assert abs(hit((0.31, -5, z), (0, 1, 0)).y + expected / 2) < 0.001
    print("Verified reimport bounds, seven niche rays, six frame-to-pier pairs "
          "and 45 roof-course samples", flush=True)


def render(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.52, 0.63, 0.78, 1)
    background.inputs["Strength"].default_value = 0.55
    # A neutral floor catches contact shadows in review renders only.
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    floor = bpy.data.materials.new("Review ground")
    floor.diffuse_color = (0.22, 0.24, 0.23, 1)
    bpy.context.object.data.materials.append(floor)
    bpy.ops.object.light_add(type="SUN", rotation=(0.48, -0.55, -0.32))
    bpy.context.object.data.energy = 2.3
    bpy.context.object.data.angle = 0.20
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.sensor_fit = "VERTICAL"
    camera.data.sensor_height = 36
    scene.render.resolution_x = 800
    scene.render.resolution_y = 930
    scene.render.image_settings.file_format = "JPEG"
    for suffix, position, target, scale in (
        ("frame-revision-approach", (-5, -19, 3.2), (0, 0, 4.03), 10.1),
        ("frame-revision-detail", (-3.5, -9, 1.65), (0, -0.55, 2.55), 4.4),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = (Vector(target) - camera.location).length * camera.data.sensor_height / scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{suffix}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    reset()
    Masonry().build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        reset()
        bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
        verify(bpy.context.scene)
        render(bpy.context.scene)

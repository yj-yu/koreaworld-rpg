"""Build the restored Baegyangri station house. Add -- --review for GLB checks and renders."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "chuncheon-old-baegyangri-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Blender Z is up, and the entrance at -Y becomes +Z in glTF.
HALF_WIDTH = 2.40
HALF_LENGTH = 7.30
EAVE = 2.90
RIDGE = 4.12
WALL = (0.69, 0.43, 0.15)
FASCIA = (0.55, 0.32, 0.109)
BLUE = (0.028, 0.20, 0.42)
TILE = (0.032, 0.23, 0.47)
RIDGE_BLUE = (0.024, 0.16, 0.34)
MINT = (0.38, 0.56, 0.49)
GLASS = (0.053, 0.094, 0.093)
TIMBER = (0.14, 0.079, 0.042)
STONE = (0.47, 0.48, 0.44)


class StationMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def prism(self, start, end, color):
        count = len(start)
        offset = len(self.vertices)
        self.vertices.extend((*start, *end))
        self.colors.extend([(*color, 1)] * (2 * count))
        self.faces.extend((
            tuple(offset + i for i in reversed(range(count))),
            tuple(offset + count + i for i in range(count)),
        ))
        for i in range(count):
            j = (i + 1) % count
            self.faces.append((offset + i, offset + j, offset + count + j, offset + count + i))

    def box(self, x0, x1, y0, y1, z0, z1, color):
        plan = ((x0, y0), (x1, y0), (x1, y1), (x0, y1))
        self.prism([(x, y, z0) for x, y in plan], [(x, y, z1) for x, y in plan], color)

    def along_y(self, section, y0, y1, color):
        # Clockwise in X/Z so the section normal points along +Y.
        self.prism([(x, y0, z) for x, z in section], [(x, y1, z) for x, z in section], color)

    def beam(self, start, end, width, depth, color):
        start, end = Vector(start), Vector(end)
        along = (end - start).normalized()
        side = along.cross(Vector((0, 0, 1))).normalized()
        normal = along.cross(side)
        corners = [side * u * width / 2 + normal * v * depth / 2
                   for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.prism([start + corner for corner in corners], [end + corner for corner in corners], color)

    def panel(self, center, wall, sill, width, height, *, side=False, door=False, outward=-1):
        def part(u0, u1, z0, z1, near, far, color):
            depth = sorted((wall + outward * near, wall + outward * far))
            if side:
                self.box(*depth, u0, u1, z0, z1, color)
            else:
                self.box(u0, u1, *depth, z0, z1, color)

        left, right = center - width / 2, center + width / 2
        top = sill + height
        frame = 0.048
        part(left, right, sill, top, 0.006, 0.022, GLASS)
        for low, high in ((left, left + frame), (right - frame, right),
                          (center - frame / 2, center + frame / 2)):
            part(low, high, sill, top, 0.015, 0.078, MINT)
        for z in (sill, top - frame):
            part(left + frame, center - frame / 2, z, z + frame, 0.015, 0.078, MINT)
            part(center + frame / 2, right - frame, z, z + frame, 0.015, 0.078, MINT)
        if door:
            part(left + frame, right - frame, sill + frame, sill + height * 0.51,
                 0.018, 0.046, MINT)
            part(left + frame, right - frame, sill + height * 0.70, sill + height * 0.73,
                 0.018, 0.066, MINT)

    def make_object(self):
        data = bpy.data.meshes.new("Station exterior")
        data.from_pydata(self.vertices, [], self.faces)
        data.update()
        colors = data.color_attributes.new(name="Finish", type="FLOAT_COLOR", domain="POINT")
        for target, color in zip(colors.data, self.colors):
            target.color = color
        material = bpy.data.materials.new("Station finishes")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        color_node = nodes.new("ShaderNodeVertexColor")
        color_node.layer_name = colors.name
        surface = nodes["Principled BSDF"]
        surface.inputs["Roughness"].default_value = 0.78
        material.node_tree.links.new(color_node.outputs["Color"], surface.inputs["Base Color"])
        data.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new("Former Baegyangri station house", data))


def build():
    mesh = StationMesh()
    w, length = HALF_WIDTH, HALF_LENGTH
    mesh.box(-w, w, -length, length, 0, 0.11, STONE)
    mesh.box(-w, w, -length, length, 0.11, EAVE + 0.14, WALL)
    mesh.along_y([(-w, EAVE + 0.14), (0, RIDGE - 0.08), (w, EAVE + 0.14)],
                 -length, length, WALL)

    roof_width, roof_length = 2.77, 7.62
    # Continuous gable with separate fascia and repeat geometry for barrel tiles.
    mesh.along_y([(-roof_width, EAVE), (0, RIDGE), (roof_width, EAVE),
                  (roof_width, EAVE - 0.13), (0, RIDGE - 0.13), (-roof_width, EAVE - 0.13)],
                 -roof_length, roof_length, BLUE)
    fascia = [(-roof_width, EAVE - 0.018), (0, RIDGE - 0.018),
              (roof_width, EAVE - 0.018), (roof_width, EAVE - 0.17),
              (0, RIDGE - 0.17), (-roof_width, EAVE - 0.17)]
    for y in (-roof_length - 0.02, roof_length - 0.08):
        mesh.along_y(fascia, y, y + 0.10, FASCIA)
    for i in range(67):
        y = -7.52 + 0.228 * i
        for side in (-1, 1):
            mesh.beam((side * roof_width, y, EAVE + 0.007), (0, y, RIDGE + 0.007),
                      0.077, 0.041, TILE)
    mesh.along_y([(-0.082, RIDGE - 0.06), (-0.054, RIDGE + 0.071),
                  (0.054, RIDGE + 0.071), (0.082, RIDGE - 0.06)], -7.66, 7.66, RIDGE_BLUE)
    for y in (-7.55, 7.55):
        mesh.box(-0.095, 0.095, y - 0.08, y + 0.08, RIDGE, 4.27, RIDGE_BLUE)

    mesh.box(-0.76, -0.18, -3.77, -3.14, 3.73, 4.44, STONE)
    mesh.box(-0.81, -0.13, -3.82, -3.09, 4.44, 4.52, STONE)
    mesh.box(-0.65, -0.46, -3.777, -3.77, 4.20, 4.33, GLASS)
    mesh.box(-0.767, -0.76, -3.57, -3.38, 4.20, 4.33, GLASS)

    mesh.panel(0, -length, 0.03, 1.72, 2.13, door=True)
    mesh.box(-0.99, 0.99, -7.397, -7.30, 2.86, 3.56, BLUE)
    # Blue lean-to hood above the entrance, with a diagonal support at each end.
    mesh.prism([(-1.10, -8.03, 2.29), (1.10, -8.03, 2.29),
                (1.10, -7.30, 2.51), (-1.10, -7.30, 2.51)],
               [(-1.10, -8.03, 2.38), (1.10, -8.03, 2.38),
                (1.10, -7.30, 2.60), (-1.10, -7.30, 2.60)], BLUE)
    for i in range(11):
        x = -1.04 + 0.208 * i
        mesh.beam((x, -8.03, 2.39), (x, -7.30, 2.61), 0.078, 0.039, TILE)
    mesh.beam((-1.10, -8.035, 2.286), (1.10, -8.035, 2.286), 0.067, 0.084, TIMBER)
    for x in (-0.94, 0.94):
        mesh.beam((x, -7.31, 1.89), (x, -8.01, 2.30), 0.075, 0.072, TIMBER)

    # Viewed across the surviving track, the entrance gable is at the right.
    for y, width in ((5.98, 0.92), (3.19, 1.0), (-0.30, 1.48),
                     (-2.04, 1.48), (-5.65, 1.59)):
        mesh.panel(y, -w, 1.02, width, 1.07, side=True)
    for y in (4.69, 1.53):
        mesh.panel(y, -w, 0.03, 0.77, 2.10, side=True, door=True)
    # The platform elevation has three downpipes with angled heads below the eave.
    for y in (-7.20, 0.85, 6.94):
        mesh.box(-2.483, -2.418, y - 0.032, y + 0.032, 0.09, 2.52, FASCIA)
        mesh.beam((-2.45, y, 2.49), (-2.71, y, EAVE - 0.05), 0.063, 0.063, FASCIA)

    # The reverse gable has a centered window below its station board.
    mesh.panel(0, length, 0.92, 1.42, 1.12, outward=1)
    mesh.box(-0.84, 0.84, 7.30, 7.39, 2.40, 2.92, BLUE)
    mesh.make_object()


def verify(scene):
    obj, = [item for item in scene.objects if item.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    for measured, expected in zip(bounds, ((-2.80, 2.80), (-8.07, 7.66), (0, 4.52))):
        assert all(abs(a - b) < 0.025 for a, b in zip(measured, expected)), bounds
    graph = bpy.context.evaluated_depsgraph_get()

    def ray(origin, direction, distance):
        return scene.ray_cast(graph, Vector(origin), Vector(direction), distance=distance)

    for y in (-6.8, 0, 6.8):
        for x, expected in ((0, 4.191), (-2, 3.24), (2, 3.24)):
            hit, point, *_ = ray((x, y, 6), (0, 0, -1), 4)
            assert hit and abs(point.z - expected) < 0.055, (x, y, point)
    for x in (-0.94, 0.94):
        hit, point, *_ = ray((x - 0.13, -7.66, 2.095), (1, 0, 0), 0.26)
        assert hit and abs(point.x - x) < 0.05, point
    assert not ray((-0.55, -7.66, 2.095), (1, 0, 0), 1.1)[0]
    print(f"Verified GLB bounds {bounds}, continuous pitched roof and two awning braces.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 960
    scene.render.resolution_y = 610
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.64
    bpy.ops.object.light_add(type="SUN", location=(-6, -8, 10))
    light = bpy.context.object
    light.rotation_euler = Vector((5, 8, -10)).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 1.65
    light.data.angle = 0.12
    bpy.ops.mesh.primitive_plane_add(size=150, location=(0, 0, -0.01))
    ground = bpy.data.materials.new("Neutral preview ground")
    ground.diffuse_color = (0.23, 0.24, 0.20, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("platform-approach", (-19, -15.5, 5.9), (0, -0.4, 2.05), 17.2),
        ("entry-awning", (-4.3, -16.5, 2.62), (0, -7.62, 2.20), 7.15),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

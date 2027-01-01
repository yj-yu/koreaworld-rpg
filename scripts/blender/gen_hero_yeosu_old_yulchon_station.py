"""Build the former Yulchon station house. Pass -- --review for GLB checks and views."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeosu-old-yulchon-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Blender Z is up. The road entrance at -Y becomes +Z in the GLB.
PLASTER = (0.68, 0.69, 0.66)
BASE = (0.44, 0.53, 0.43)
TRIM = (0.24, 0.46, 0.44)
GLAZING = (0.04, 0.085, 0.095)
ROOF = (0.40, 0.47, 0.50)
SEAM = (0.37, 0.43, 0.46)
GUTTER = (0.12, 0.058, 0.045)
CONCRETE = (0.36, 0.33, 0.28)

WAITING = (-7.2, -1.4, -2.6, 3.65)
OFFICE = (-1.4, 2.0, -2.6, 2.9)
ANNEX = (2.0, 7.2, -3.65, 2.95)
BAY = (-1.0, 2.0, 2.9, 4.15)
POSTS = (-7.0, -5.0, -3.0, -1.35)


class StationMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def piece(self, vertices, faces, tone):
        offset = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(offset + index for index in face) for face in faces)
        self.colors.extend([(*tone, 1)] * len(vertices))

    def prism(self, lower, upper, tone):
        self.piece([*lower, *upper],
                   [(3, 2, 1, 0), (4, 5, 6, 7),
                    (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], tone)

    def box(self, x0, x1, y0, y1, z0, z1, tone):
        self.prism(rectangle(x0, x1, y0, y1, z0),
                   rectangle(x0, x1, y0, y1, z1), tone)

    def beam(self, start, end, width, depth, tone):
        start, end = Vector(start), Vector(end)
        along = (end - start).normalized()
        side = along.cross(Vector((0, 0, 1)))
        if side.length_squared < 1e-8:
            side = Vector((1, 0, 0))
        side = side.normalized()
        across = along.cross(side)
        offsets = [side * u * width / 2 + across * v * depth / 2
                   for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.prism([start + offset for offset in offsets],
                   [end + offset for offset in offsets], tone)

    def wall(self, plan, height):
        self.box(*plan, 0, 0.75, BASE)
        self.box(*plan, 0.75, height, PLASTER)

    def hip(self, plan, eave, crest, overhang, hip_run):
        x0, x1, y0, y1 = plan
        x0, x1, y0, y1 = x0 - overhang, x1 + overhang, y0 - overhang, y1 + overhang
        center_y = (y0 + y1) / 2
        corners = rectangle(x0, x1, y0, y1, eave)
        ridge = [(x0 + hip_run, center_y, crest), (x1 - hip_run, center_y, crest)]
        self.piece([*corners, *ridge], [(3, 2, 1, 0), (0, 1, 5, 4),
                    (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], ROOF)
        self.beam(*ridge, 0.09, 0.08, ROOF)
        for index, corner in enumerate(corners):
            self.beam(corner, corners[(index + 1) % 4], 0.085, 0.095, GUTTER)
            self.beam(corner, ridge[int(index in (1, 2))], 0.055, 0.045, ROOF)

        # Fine standing ribs terminate at the hips.
        for y in (y0, y1):
            pitch = 0.29
            for i in range(1, int((x1 - x0) / pitch)):
                x = x0 + pitch * i
                t = min(1, (x - x0) / hip_run, (x1 - x) / hip_run)
                self.beam((x, y, eave + 0.009),
                          (x, y + t * (center_y - y), eave + t * (crest - eave) + 0.009),
                          0.014, 0.014, SEAM)

    def opening(self, center, wall, bottom, width, height, columns=2, door=False, axis=0):
        """Set a glazed frame on an exterior plane, with u along the facade."""
        def panel(u0, u1, v0, v1, depth, tone):
            a, b = sorted((wall, wall + depth))
            bounds = (u0, u1, a, b) if axis == 0 else (a, b, u0, u1)
            self.box(*bounds, v0, v1, tone)

        low, high = center - width / 2, center + width / 2
        top = bottom + height
        sign = 1 if wall in (3.65, 4.15, 2.95, 7.2) else -1
        rail = 0.065
        panel(low, high, bottom, top, sign * 0.038, GLAZING)
        stops = [bottom + height * ratio for ratio in ((0, 0.43, 0.70, 1) if door
                                                       else (0, 0.23, 0.46, 0.69, 0.83, 1))]
        if door:
            panel(low, high, bottom, stops[1], sign * 0.060, TRIM)
        for z in stops:
            panel(low, high, z - rail / 2, z + rail / 2, sign * 0.080, TRIM)
        for i in range(columns + 1):
            u = low + width * i / columns
            panel(u - rail / 2, u + rail / 2, bottom, top, sign * 0.083, TRIM)

    def canopy(self, x0, x1, inner, outer, high, low):
        lower = [(x0, inner, high - 0.09), (x1, inner, high - 0.09),
                 (x1, outer, low - 0.09), (x0, outer, low - 0.09)]
        if outer < inner:
            lower.reverse()
        self.prism(lower, [(x, y, z + 0.09) for x, y, z in lower], ROOF)
        self.beam((x0, outer, low - 0.13), (x1, outer, low - 0.13), 0.13, 0.19, TRIM)


def rectangle(x0, x1, y0, y1, height):
    return [(x0, y0, height), (x1, y0, height), (x1, y1, height), (x0, y1, height)]


def build():
    mesh = StationMesh()
    for plan, eave, crest, hip_run in (
        (WAITING, 3.35, 4.61, 2.32),
        (OFFICE, 2.99, 4.09, 1.55),
        (ANNEX, 2.80, 3.92, 2.05),
        (BAY, 2.94, 3.81, 1.26),
    ):
        mesh.wall(plan, eave)
        mesh.hip(plan, eave, crest, 0.47, hip_run)

    # Forecourt door and the windows in the set-back office and projecting annex.
    mesh.opening(-5.57, -2.6, 0.12, 1.56, 2.10, door=True)
    mesh.opening(-3.12, -2.6, 0.81, 1.48, 1.42)
    mesh.opening(0.53, -2.6, 0.83, 1.49, 1.07, columns=3)
    mesh.opening(3.62, -3.65, 1.06, 0.72, 1.01)
    mesh.opening(5.58, -3.65, 0.80, 1.48, 1.31)
    mesh.opening(0.35, -7.2, 0.81, 2.35, 1.58, columns=4, axis=1)
    mesh.opening(-1.49, 7.2, 0.88, 1.53, 1.28, axis=1)
    mesh.opening(0.28, 7.2, 1.7, 1.42, 0.47, axis=1)
    mesh.box(-6.49, -4.65, -3.38, -2.6, 0, 0.12, CONCRETE)
    mesh.canopy(-6.78, -4.34, -2.60, -3.44, 2.62, 2.52)
    mesh.box(-6.32, -4.82, -3.43, -3.38, 2.57, 3.14, PLASTER)
    for x in (-6.45, -4.68):
        mesh.beam((x, -2.62, 2.15), (x, -3.28, 2.47), 0.085, 0.09, TRIM)

    # Track-facing projecting office with a window wrapping the return.
    mesh.opening(-5.55, 3.65, 0.09, 1.48, 2.11, door=True)
    mesh.opening(-3.25, 3.65, 0.82, 1.42, 1.27)
    mesh.opening(0.48, 4.15, 0.82, 2.73, 1.33, columns=4)
    mesh.opening(3.48, -1.0, 0.83, 0.93, 1.30, axis=1)
    mesh.opening(4.60, 2.95, 0.11, 1.63, 2.01, door=True)
    mesh.canopy(-1.12, 2.24, 4.15, 4.79, 2.91, 2.73)
    mesh.canopy(2.12, 7.23, 2.95, 3.61, 2.60, 2.39)

    # Open platform canopy. Transverse knee braces return toward the wall.
    mesh.canopy(-7.61, -0.99, 3.65, 5.10, 2.95, 2.61)
    for x in POSTS:
        mesh.box(x - 0.085, x + 0.085, 4.88, 5.05, 0.09, 2.56, TRIM)
        mesh.box(x - 0.13, x + 0.13, 4.84, 5.09, 0, 0.09, CONCRETE)
        mesh.beam((x, 4.95, 2.02), (x, 4.36, 2.69), 0.105, 0.10, TRIM)
        mesh.beam((x, 3.66, 2.83), (x, 5.02, 2.5), 0.10, 0.11, TRIM)
    mesh.beam((-7.60, 4.96, 2.49), (-1.0, 4.96, 2.49), 0.13, 0.16, TRIM)

    for x, y, eave in ((-7.19, -2.64, 3.28), (-4.30, -2.64, 3.25),
                        (2.02, -3.69, 2.72), (7.22, -3.69, 2.73),
                        (7.22, 2.99, 2.69), (2.0, 4.19, 2.71)):
        outside = -0.41 if y < 0 else 0.41
        mesh.beam((x, y, 0.12), (x, y, eave - 0.23), 0.075, 0.078, GUTTER)
        mesh.beam((x, y, eave - 0.23), (x, y + outside, eave + 0.035),
                  0.075, 0.078, GUTTER)

    data = bpy.data.meshes.new("Station house exterior")
    data.from_pydata(mesh.vertices, [], mesh.faces)
    data.update()
    colors = data.color_attributes.new(name="Finish", type="FLOAT_COLOR", domain="POINT")
    for layer, color in zip(colors.data, mesh.colors):
        layer.color = color
    material = bpy.data.materials.new("Station finishes")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = colors.name
    surface = nodes["Principled BSDF"]
    surface.inputs["Roughness"].default_value = 0.83
    material.node_tree.links.new(color_node.outputs["Color"], surface.inputs["Base Color"])
    data.materials.append(material)
    obj = bpy.data.objects.new("Former Yulchon station house", data)
    bpy.context.collection.objects.link(obj)


def verify(scene):
    obj, = [item for item in scene.objects if item.type == "MESH"]
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    assert abs(min(v.z for v in vertices)) < 0.001
    assert abs(max(v.z for v in vertices) - 4.65) < 0.001
    graph = bpy.context.evaluated_depsgraph_get()

    def ray(origin, direction, distance):
        return scene.ray_cast(graph, Vector(origin), Vector(direction), distance=distance)

    for x, y, ridge in ((-4.3, 0.525, 4.61), (0.3, 0.15, 4.09), (4.6, -0.35, 3.92)):
        hit, point, *_ = ray((x, y, 6), (0, 0, -1), 6)
        assert hit and abs(point.z - (ridge + 0.04)) < 0.002
    for x in POSTS:
        # Transverse rays isolate the post and knee brace below the canopy.
        for y, z in ((4.96, 1.3), (4.655, 2.355)):
            hit, point, *_ = ray((x - 0.25, y, z), (1, 0, 0), 0.5)
            assert hit and abs(point.x - x) < 0.09
        assert not ray((x - 0.25, 4.44, 1.3), (1, 0, 0), 0.5)[0]
    print("Reimport verified Y-up ground, three ridge levels, four posts and braces, and open platform.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 960
    scene.render.resolution_y = 625
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.48, 0.53, 0.61, 1)
    background.inputs["Strength"].default_value = 0.65
    bpy.ops.object.light_add(type="AREA", location=(-4, -1, 10))
    bpy.context.object.data.energy = 1400
    bpy.context.object.data.size = 9
    bpy.ops.mesh.primitive_plane_add(size=180, location=(0, 0, -0.015))
    ground = bpy.data.materials.new("Neutral preview ground")
    ground.diffuse_color = (0.27, 0.27, 0.25, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("forecourt", (1.6, -22, 6.9), (0, 0.0, 2.0), 18.5),
        ("platform-bracing", (-11, 10.5, 2.45), (-3.6, 4.0, 2.25), 9.4),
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

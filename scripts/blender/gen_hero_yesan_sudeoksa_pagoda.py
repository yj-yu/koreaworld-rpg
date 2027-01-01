"""Build the Sudeoksa three-story pagoda. Pass -- --review for GLB checks and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yesan-sudeoksa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 4.0
FOOTING = 2.72
COURSE = .026
# Base, soffit, top, body width, eave width, corner loss (side index, end, depth).
STORIES = (
    (1.675, 2.31, 2.66, .74, 1.28, (0, -1, .13)),
    (2.66, 2.93, 3.20, .59, 1.10, (1, 1, .085)),
    (3.20, 3.47, 3.72, .49, .93, None),
)
STATIONS = (-1, -.93, -.80, -.64, -.16, -.12, .12, .16, .64, .80, .93, 1)


def square(z, width, *, lift=0, relief=0, center=False, loss=None):
    """Counterclockwise ring with clipped corners and optional shallow pilaster relief."""
    ring = []
    half = width / 2
    for side in range(4):
        for t in STATIONS:
            raise_face = abs(t) >= .80 or (center and abs(t) <= .12)
            x = t * (half - .011)
            y = -half - (relief if raise_face else 0)
            height = z + lift * abs(t) ** 5
            for _ in range(side):
                x, y = -y, x
            if loss:
                corner_side, end, depth = loss
                corner_x, corner_y = end * half, -half
                for _ in range(corner_side):
                    corner_x, corner_y = -corner_y, corner_x
                # Cut back both faces that meet at the broken corner.
                distance = abs(x - corner_x) + abs(y - corner_y)
                weight = max(0, 1 - distance / (depth * 2.6))
                x -= math.copysign(depth * weight, corner_x)
                y -= math.copysign(depth * weight, corner_y)
                height -= .18 * depth * weight
            ring.append((x, y, height))
    return ring


class Stonework:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def loft(self, rings, tone):
        start = len(self.vertices)
        count = len(rings[0])
        self.vertices.extend(vertex for ring in rings for vertex in ring)
        self.faces.append(tuple(reversed(range(start, start + count))))
        self.colors.append(tone)
        for layer in range(len(rings) - 1):
            lower = start + layer * count
            upper = lower + count
            for i in range(count):
                j = (i + 1) % count
                self.faces.append((lower + i, lower + j, upper + j, upper + i))
                self.colors.append(tone * (1, .985, 1.014, .973)[(i * 3 + layer) % 4])
        self.faces.append(tuple(range(len(self.vertices) - count, len(self.vertices))))
        self.colors.append(tone)

    def slab(self, sections, tone=1):
        self.loft([square(z, width) for z, width in sections], tone)

    def panel(self, base, top, width, depth, *, center=False):
        self.loft([
            square(base, width - .016, relief=depth * .65, center=center),
            square(base + .022, width, relief=depth, center=center),
            square(top - .018, width, relief=depth, center=center),
            square(top, width - .012, relief=depth * .65, center=center),
        ], .96)

    def crown(self, sections, tone):
        self.loft([
            [(radius * math.cos(i * math.tau / 32), radius * math.sin(i * math.tau / 32), z)
             for i in range(32)]
            for z, radius in sections
        ], tone)

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        stone = bpy.data.materials.new("weathered-granite")
        stone.use_nodes = True
        shader = stone.node_tree.nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = .91
        color = stone.node_tree.nodes.new("ShaderNodeVertexColor")
        color.layer_name = "Stone"
        stone.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(stone)
        colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
        # Set each vertex from its adjacent faces so shading varies without splitting draw calls.
        tones = [[] for _ in mesh.vertices]
        for polygon, shade in zip(mesh.polygons, self.colors, strict=True):
            for vertex in polygon.vertices:
                tones[vertex].append(shade)
        for entry, vertex_tones, vertex in zip(colors.data, tones, mesh.vertices, strict=True):
            x, y, z = vertex.co
            mottling = .028 * math.sin(38 * x + 18 * y) * math.cos(53 * z - 11 * y)
            shade = sum(vertex_tones) / len(vertex_tones) + mottling
            entry.color = (.39 * shade, .365 * shade, .32 * shade, 1)
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def corbel_width(body, eave, step):
    return body + (eave - body) * (.12 + step * .15)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Stonework()
    stone.slab(((0, FOOTING), (.075, FOOTING), (.095, 2.65)), .94)
    stone.slab(((.095, 2.36), (.125, 2.36), (.125, 2.29), (.15, 2.29),
                (.15, 2.23), (.17, 2.23)))
    stone.panel(.17, .452, 2.25, .028, center=True)
    stone.slab(((.452, 2.38), (.478, 2.46), (.555, 2.46), (.635, 1.53)), 1.04)
    stone.slab(((.635, 1.53), (.653, 1.53), (.653, 1.47), (.67, 1.47)))
    stone.panel(.67, 1.435, 1.43, .024, center=True)
    stone.slab(((1.435, 1.57), (1.46, 1.68), (1.55, 1.68),
                (1.627, 1.25), (1.65, .88), (1.675, .83)), .97)

    for base, soffit, top, body, eave, loss in STORIES:
        stone.panel(base, soffit, body, .018)
        rings = []
        for step in range(4):
            z = soffit + step * COURSE
            width = corbel_width(body, eave, step)
            rings.extend((square(z, width), square(z + COURSE, width)))
        rim = soffit + 4 * COURSE
        rings.extend((
            square(rim + .026, eave - .072, lift=.027,
                   loss=(*loss[:2], loss[2] * .55) if loss else None),
            square(rim + .047, eave, lift=.043, loss=loss),
            square(rim + .089, eave, lift=.045, loss=loss),
            square(top - .080, eave - .29, lift=.014),
            square(top, body * .84),
        ))
        if loss is None:
            # The square base of the finial is integral with the third roof stone.
            rings.extend((square(top, .31), square(3.794, .31), square(3.808, .285)))
        stone.loft(rings, .91)

    stone.crown(((3.808, .102), (3.825, .118), (3.839, .111), (3.851, .090)), 1.01)
    stone.crown(((3.851, .088), (3.865, .12), (3.892, .139), (3.912, .136)), .97)
    stone.crown(((3.912, .126), (3.943, .130), (3.972, .111), (3.993, .076),
                 (HEIGHT, .036)), 1.06)
    stone.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -FOOTING / 2, FOOTING / 2),
                            (1, -FOOTING / 2, FOOTING / 2), (2, 0, HEIGHT)):
        assert math.isclose(min(point[axis] for point in points), low, abs_tol=1e-5)
        assert math.isclose(max(point[axis] for point in points), high, abs_tol=1e-5)

    graph = bpy.context.evaluated_depsgraph_get()

    def depth(tangent, z):
        hit, location, *_ = scene.ray_cast(graph, (tangent, -3, z), (0, 1, 0))
        return -location.y if hit else 0

    for _, soffit, _, body, eave, _ in STORIES:
        for step in range(4):
            assert math.isclose(depth(0, soffit + (step + .5) * COURSE),
                                corbel_width(body, eave, step) / 2, abs_tol=1e-5)
        assert math.isclose(depth(0, soffit + 4 * COURSE + .063),
                            eave / 2, abs_tol=1e-5)
    for z in (.29, 1.0):
        assert depth(0, z) - depth(.25, z) > .02
    _, soffit, _, _, eave, _ = STORIES[0]
    rim_height = soffit + 4 * COURSE + .102
    clear_corner = depth(eave / 2 - .025, rim_height)
    worn_corner = depth(-eave / 2 + .025, rim_height)
    assert clear_corner > .60 and clear_corner - worn_corner > .07
    print("GLB verified: 4 m silhouette, 12 corbel steps, both pedestal reliefs and first-roof corner loss.")
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.31, .29, .245, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.72, .78, .88, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.46, .54, -.70)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 700, 880
    scene.render.image_settings.file_format = "JPEG"
    for view, eye, target, lens in (
        ("approach", (.1, -9, 1.90), (0, 0, 1.98), 56),
        ("eaves", (-2.4, -4.1, 1.57), (0, 0, 2.78), 64),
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

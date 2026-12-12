"""Build the Bupyeonghyanggyo shrine exterior. Pass -- --review to check the export."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_seogwipo_daejeonghyanggyo_daeseongjeon import Geometry, ROOT

NAME = "incheon-bupyeonghyanggyo-daeseongjeon"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
POSTS = (-4.22, -1.44, 1.44, 4.22)
RED = (.25, .055, .038)
GREEN = (.045, .19, .127)
PAPER = (.32, .38, .32)
LATTICE_UPRIGHTS = tuple((i - 2.5) * .059 for i in range(6))
LATTICE_RAILS = (1.28, 1.34, 1.40, 1.77, 1.83, 1.89, 1.95, 2.38, 2.44, 2.50)
OCHRE = (.51, .32, .095)
TILE = (.145, .149, .152)


def platform(g):
    g.block(0, 0, 10.2, 6.04, 0, .49, (.20, .18, .147))
    for i in range(12):
        g.block((i - 5.5) * .85, -3.015, .835, .20, .014, .48,
                (.25 + .015 * (i % 4), .229 + .012 * (i % 4), .183), .022)
    g.block(0, 0, 10.24, 6.18, .46, .66, (.33, .32, .291), .024)
    g.block(0, -3.21, 1.18, .40, 0, .22, (.32, .29, .23), .03)


def porch(g):
    for x in POSTS:
        for y in (-2.48, 2.28):
            g.post(x, y, ((.66, .26), (.84, .20)), (.28, .26, .23))
            g.post(x, y, ((.83, .175), (1.12, .169), (3.42, .145)), RED)
        g.block(x, -2.42, .45, .62, 3.33, 3.59, GREEN, .024)

    g.block(0, .66, 8.36, 3.36, .66, 3.55, RED)
    for sign in (-1, 1):
        x = sign * 4.20
        for low, high in ((.91, 1.91), (2.03, 3.04)):
            g.block(x, -1.57, .115, 1.55, low, high, OCHRE, .016)
        for low, high in ((.78, .91), (1.91, 2.03), (3.04, 3.26)):
            g.block(x, -1.64, .16, 1.69, low, high, RED)
    for left, right in zip(POSTS, POSTS[1:]):
        center = (left + right) / 2
        for i in range(4):
            x = center + (i - 1.5) * .50
            g.block(x, -1.035, .488, .085, .91, 2.70, GREEN)
            g.block(x, -1.084, .415, .014, 1.23, 2.59, PAPER)
            # The rear faces are buried in the opaque backing of each leaf.
            for offset in LATTICE_UPRIGHTS:
                g.block(x + offset, -1.095, .016, .024, 1.23, 2.59,
                        GREEN, hidden_side=2)
            for z in LATTICE_RAILS:
                g.block(x, -1.098, .435, .028, z - .009, z + .009,
                        GREEN, hidden_side=2)
            g.block(x, -1.034, .41, .059, 2.83, 3.04, GREEN)
    g.block(0, -1.10, 1.87, .12, 2.91, 3.28, GREEN, .024)
    g.block(0, -1.17, 1.69, .04, 2.96, 3.23, (.029, .04, .033))
    for y in (-2.48, 2.28):
        g.block(0, y, 8.89, .27, 3.39, 3.71, GREEN)
        g.block(0, y, 9.32, .34, 3.66, 3.88, GREEN)


def roof(g):
    profile = ((-3.25, 3.95), (-2.75, 4.02), (-2.10, 4.16), (-1.42, 4.40),
               (-.72, 4.73), (0, 5.13), (.72, 4.73), (1.42, 4.40),
               (2.10, 4.16), (2.75, 4.02), (3.25, 3.95))
    span = 5.26

    def point(x, y, z):
        return Vector((x, y, z + (.17 + .16 * abs(y) / 3.25) * (abs(x) / span) ** 5))

    stations = [span * i / 24 for i in range(-24, 25)]
    top = [[point(x, y, z) for x in stations] for y, z in profile]
    underside = Vector((0, 0, -.15))
    for a, b in zip(top, top[1:]):
        for i in range(len(stations) - 1):
            quad = (a[i], a[i + 1], b[i + 1], b[i])
            g.face(quad, TILE)
            g.face([p + underside for p in reversed(quad)], RED)
        for edge in (0, -1):
            g.face((a[edge], b[edge], b[edge] + underside, a[edge] + underside), RED)
    for side in (0, -1):
        g.tube(top[side], .056, TILE, sides=6)
    for x in (stations[0], stations[-1]):
        g.tube([point(x, y, z + .025) for y, z in profile], .10, TILE, sides=8)
    for sign in (-1, 1):
        x = sign * 4.20
        for a, b in zip(profile, profile[1:]):
            ya, za = a
            yb, zb = b
            # Close the gable over the wall and inset porch returns.
            if -2.76 < ya and yb < 2.76:
                g.face(((x, ya, 3.46), (x, yb, 3.46),
                        point(x, yb, zb) + underside, point(x, ya, za) + underside), RED)
    for i in range(-23, 24):
        x = i * .221
        for plane in (profile[:6], profile[5:]):
            g.tube([point(x, y * 1.025, z + .039) for y, z in plane],
                   .060, (.19, .195, .199), sides=5)
        for sign in (-1, 1):
            end = point(x, sign * 3.15, 3.74)
            inner = point(x, sign * 2.49, 3.81)
            g.tube([end, inner], .050, GREEN)
            g.tube([end, end.lerp(inner, .09)], .052, (.39, .29, .19))
    for z, radius in ((5.12, .13), (5.29, .12), (5.42, .075)):
        g.tube([point(x, 0, z) for x in stations], radius, TILE, sides=8)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    obj, = (item for item in scene.objects if item.type == "MESH")
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(v[i] for v in vertices), max(v[i] for v in vertices)) for i in range(3)]
    assert abs(bounds[2][0]) < 1e-6
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, location, *_ = scene.ray_cast(graph, origin, direction)
        assert found, origin
        return location

    for x in POSTS:
        assert -2.67 < hit((x, -5, 2.35), (0, 1, 0)).y < -2.60
    for left, right in zip(POSTS, POSTS[1:]):
        center = (left + right) / 2
        for i in range(4):
            x = center + (i - 1.5) * .50
            for offset in LATTICE_UPRIGHTS:
                assert abs(hit((x + offset, -5, 2.16), (0, 1, 0)).y + 1.107) < .001
            for z in LATTICE_RAILS:
                assert abs(hit((x, -5, z), (0, 1, 0)).y + 1.112) < .001
            for z in (1.31, 1.57, 1.80, 2.16, 2.41):
                assert abs(hit((x, -5, z), (0, 1, 0)).y + 1.091) < .001
    for y in (-3.12, 0, 3.12):
        center = hit((0, y, 7), (0, 0, -1)).z
        end = hit((5.1, y, 7), (0, 0, -1)).z
        assert end - center > .10, (y, end, center)
    print(f"Blender bounds XYZ {bounds}. Four posts, recessed bays and swept roof verified.")

    scene.world = bpy.data.worlds.new("Courtyard sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.78, .86, 1, 1)
    background.inputs[1].default_value = .70
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    bpy.ops.object.light_add(type="SUN", rotation=(.65, -.33, -.26))
    bpy.context.object.data.energy = 2.6
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 940
    scene.render.resolution_y = 630
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for name, position, target, lens in (
        ("lattice-revision-courtyard", (-.9, -19, 1.25), (0, 0, 2.56), 50),
        ("lattice-revision-porch", (6.5, -14.2, 1.63), (.12, -.65, 2.56), 39),
        ("lattice-revision-detail", (3.25, -6.4, 1.72), (2.83, -1.08, 1.92), 62),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{NAME}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    geometry = Geometry()
    platform(geometry)
    porch(geometry)
    roof(geometry)
    geometry.mesh()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()

"""Build Marado's 2022 lighthouse tower. Pass --review to check its GLB."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ongjin_yonggipo_west_breakwater import material, round_profile

ROOT = Path(__file__).resolve().parents[2]
ASSET = "seogwipo-marado-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 32.0  # Maritime office specification for the 2022 tower.
BAYS = 10  # Estimated from ground and aerial obliques.
LOW, HIGH = 23.75, 26.1


def observation_glazing(concrete, glazing):
    """Build sloping window groups within the saucer's solid piers."""
    vertices, faces, glass_faces = [], [], []

    def quad(a, b, c, d, glass=False):
        faces.append(tuple(range(len(vertices), len(vertices) + 4)))
        vertices.extend((a, b, c, d))
        if glass:
            glass_faces.append(len(faces) - 1)

    def point(angle, z, inset=0):
        radius = 4.48 + .88 * (z - LOW) / (HIGH - LOW) - inset
        return radius * math.cos(angle), radius * math.sin(angle), z

    # Keep the exterior rim continuous, with recessed panes and bevel returns.
    for bay in range(BAYS):
        step = math.tau / BAYS
        start = -math.pi / 2 + (bay - .5) * step
        cuts = (0, .12, .30, .32, .49, .51, .68, .70, .88, 1)
        for column, (a, b) in enumerate(zip(cuts, cuts[1:])):
            left, right = start + a * step, start + b * step
            levels = (LOW, LOW + .12, 24.78, 24.85, HIGH - .12, HIGH)
            for row, (bottom, top) in enumerate(zip(levels, levels[1:])):
                outer = (point(left, bottom), point(right, bottom),
                         point(right, top), point(left, top))
                if column % 2 and row in (1, 3):
                    inner = (point(left, bottom, .11), point(right, bottom, .11),
                             point(right, top, .11), point(left, top, .11))
                    for edge in range(4):
                        nxt = (edge + 1) % 4
                        quad(outer[edge], outer[nxt], inner[nxt], inner[edge])
                    quad(*inner, glass=True)
                else:
                    quad(*outer)

    mesh = bpy.data.meshes.new("Observation room window groups")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(concrete)
    mesh.materials.append(glazing)
    for index in glass_faces:
        mesh.polygons[index].material_index = 1


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    white = material("Ivory painted concrete", (.79, .78, .73), .78)
    blue = material("Muted blue plinth", (.26, .43, .53), .82)
    glass = material("Observation glazing", (.105, .17, .18), .33, .13)
    optic = material("Lantern glazing", (.24, .39, .39), .29, .15)
    metal = material("Lantern frames", (.57, .60, .56), .45, .6)

    tower = round_profile("Round shaft and flared observation-room soffit", [
        (2.68, .68), (2.67, 17.8), (2.73, 20.0), (2.94, 21.05),
        (3.32, 22.02), (3.83, 22.79), (4.55, 22.97),
        (5.20, 23.02), (5.30, 23.20), (5.29, 23.55),
        (5.12, LOW),
    ], white)
    round_profile("Blue shaft plinth", [(2.73, 0), (2.74, .70)], blue)
    observation_glazing(white, glass)
    round_profile("Observation room cornice and stepped lantern pedestal", [
        (5.40, HIGH), (5.63, 26.3), (5.62, 26.57), (5.45, 26.78),
        (4.92, 26.92), (3.83, 27.01), (3.83, 27.75),
        (2.80, 27.75), (2.80, 28.30), (2.57, 28.44), (1.46, 28.44),
        (1.46, 28.66),
    ], white)
    round_profile("Narrow lantern cylinder", [(1.37, 28.65), (1.37, 30.42)], optic)
    for index in range(12):
        angle = math.tau * index / 12
        bpy.ops.mesh.primitive_cube_add(size=1, location=(
            1.375 * math.cos(angle), 1.375 * math.sin(angle), 29.535,
        ))
        post = bpy.context.object
        post.name = "Lantern mullion"
        post.dimensions = (.072, .056, 1.77)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        post.rotation_euler.z = angle
        post.data.materials.append(metal)
    round_profile("Lantern cap and finial", [
        (1.44, 30.37), (1.49, 30.46), (1.44, 30.58), (1.30, 30.82),
        (1.05, 31.08), (.70, 31.30), (.27, 31.45), (.12, 31.54),
        (.12, 31.71), (.20, 31.78), (.12, 31.86), (.035, HEIGHT),
    ], white)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = tower
    bpy.ops.object.join()
    bpy.context.object.name = "Marado Lighthouse tower"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              export_yup=True, export_texcoords=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    levels = [float((obj.matrix_world @ vertex.co).z)
              for obj in scene.objects if obj.type == "MESH"
              for vertex in obj.data.vertices]
    assert abs(min(levels)) < .001 and abs(max(levels) - HEIGHT) < .001

    def radius(angle, height):
        radial = Vector((math.cos(angle), math.sin(angle), 0))
        hit, point, *_ = scene.ray_cast(graph, radial * 8 + Vector((0, 0, height)), -radial)
        assert hit
        return point.xy.length

    for bay in range(BAYS):
        mid = -math.pi / 2 + math.tau * bay / BAYS
        assert abs(radius(mid, 12) - 2.68) < .015
        assert radius(mid, 23.35) > 5.25
        assert radius(mid, 30) < 1.45
        pane = mid + math.tau / BAYS * .095
        assert radius(pane, 25.45) - radius(pane, 24.35) > .35
        for height in (24.35, 25.45):
            assert .09 < radius(mid, height) - radius(pane, height) < .15
        assert abs(radius(mid, 24.815) - radius(pane, 24.815)) < .015
    print("GLB reimport passed height, shaft, flared observation room, recessed glazing and mullion checks.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Coastal sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.44, .55, .73, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.55, .75, -1.0)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.1
    sun.data.angle = .12
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.015))
    bpy.context.object.data.materials.append(material("Review ground", (.21, .27, .22), .93))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    for label, position, target, lens, width, height in (
        ("coastal-approach", (13, -60, 4.2), (0, 0, 15.5), 46, 660, 900),
        ("observation-room", (-15, -27, 16.5), (0, 0, 25.8), 65, 880, 720),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

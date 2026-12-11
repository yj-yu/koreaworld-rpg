"""Build the Hyeonpung ice store exterior from original procedural geometry."""

import math
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "dalseong-hyeonpung-seokbinggo"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
GRASS = (.105, .167, .047)
STONE = (.29, .27, .23)
IRON = (.030, .034, .032)
VENTS = (-5.0, .65)

# Section stations from the February 2016 side and roof plans, rounded in meters.
# Each row gives the longitudinal position, half span, ground and crest.
SECTIONS = (
    (-8.5, 4.7, 1.18, 3.66),
    (-7.6, 5.4, 1.12, 4.34),
    (-6.2, 5.8, 1.03, 5.08),
    (-5.0, 6.0, .95, 5.43),
    (-3.3, 6.05, .81, 5.55),
    (-1.4, 5.95, .69, 5.47),
    (.65, 5.70, .56, 5.35),
    (2.5, 5.28, .43, 4.58),
    (4.5, 4.58, .30, 3.65),
    (6.5, 3.76, .19, 2.60),
    (8.5, 2.70, .08, 1.43),
    (10.5, .12, 0, .04),
)


def mound():
    rng = Random(22)
    vertices, faces, colors = [], [], []

    def add(points, polygons, color, variation=.12):
        start = len(vertices)
        vertices.extend(points)
        faces.extend(tuple(start + index for index in face) for face in polygons)
        for point in points:
            factor = 1 + variation * (noise(Vector(point) * 3.8) + rng.uniform(-.5, .5))
            colors.append(tuple(c * factor for c in color) + (1,))

    def block(x, y, z, width, depth, height, color, bevel=.012, irregularity=0):
        # Octagonal horizontal rings round the rubble corners without modifiers.
        bevel = min(bevel, width / 4, depth / 4, height / 3)
        points = []
        for level, inset in ((0, bevel), (bevel, 0), (height - bevel, 0), (height, bevel)):
            a, b = width / 2 - inset, depth / 2 - inset
            cut = bevel * .75
            for dx, dy in ((-a+cut, -b), (a-cut, -b), (a, -b+cut), (a, b-cut),
                           (a-cut, b), (-a+cut, b), (-a, b-cut), (-a, -b+cut)):
                points.append((x + dx + rng.uniform(-irregularity, irregularity),
                               y + dy + rng.uniform(-irregularity, irregularity),
                               z + level))
        polygons = [tuple(reversed(range(8))), tuple(range(24, 32))]
        for ring in range(3):
            for i in range(8):
                j = (i + 1) % 8
                polygons.append((ring*8+i, ring*8+j, ring*8+j+8, ring*8+i+8))
        add(points, polygons, color)

    columns = 48
    sections = [SECTIONS[0]]
    for a, b in zip(SECTIONS, SECTIONS[1:]):
        for step in range(1, 7):
            sections.append(tuple(lo + (hi - lo) * step / 6 for lo, hi in zip(a, b)))
    surface = []
    for y, half, ground, crest in sections:
        for i in range(columns + 1):
            cross = 2 * i / columns - 1
            x = cross * half
            # The forecourt cuts a recess into the northern end of the mound.
            entrance_return = min(1, max(0, (-6.5 - y) / 2)) * min(1, abs(x) / 3.5)
            local_y = y - 2 * entrance_return
            profile = max(0, 1 - cross**2)**1.4
            wear = .035 * profile * noise(Vector((x, local_y, 1)) * 1.25)
            z = ground + (crest - ground) * profile + wear
            surface.append((x, local_y, z))
    stride = columns + 1
    polygons = [(start+i, start+i+1, start+i+1+stride, start+i+stride)
                for start in range(0, len(surface) - stride, stride)
                for i in range(columns)]
    add(surface, polygons, GRASS, .36)
    grass_faces = len(faces)

    # Close the sloping ground contact down to the asset datum.
    for edge in (
        [surface[i] for i in range(0, len(surface), stride)],
        [surface[i] for i in range(len(surface) - 1, 0, -stride)],
        surface[-stride:],
    ):
        for a, b in zip(edge, edge[1:]):
            add([a, b, (b[0], b[1], -.04), (a[0], a[1], -.04)],
                [(0, 1, 2, 3)], (.087, .104, .042))

    # Randomized granite rubble flanking the squared opening.
    for side in (-1, 1):
        for row in range(6):
            z = 1.16 + row * .40
            far = 4.62 - .52 * row
            x = 1.18
            while x < far:
                end = min(far, x + rng.uniform(.34, .65))
                center = (end + x) / 2
                y = -8.51 - 2 * min(1, center / 3.5)
                factor = rng.uniform(.77, 1.19)
                tone = tuple(c * factor for c in STONE)
                block(side * center, y, z, end-x+.065, .68, .43, tone, .078, .044)
                block(side * center, y + .24, z - .01, end-x+.12, .62, .40,
                      (.125, .120, .096))
                x = end
    for x in (-.90, .90):
        block(x, -8.69, 1.16, .61, .68, 1.98, STONE, .048)
    block(0, -8.72, 3.14, 2.52, 1.02, .49, STONE, .042)
    block(0, -9.03, 1.04, 1.44, .64, .12, STONE)
    # The photographed grilled gate sits behind the outer jambs.
    block(0, -8.06, 1.15, 1.32, .15, 2.02, (.018, .019, .016))
    for i in range(-4, 5):
        block(i * .139, -8.21, 1.16, .032, .04, 1.98, IRON)
    for i in range(7):
        block(0, -8.22, 1.2 + i * .30, 1.18, .042, .028, IRON)

    for y, base in zip(VENTS, (5.36, 5.28)):
        block(0, y, base, .77, .72, .17, STONE, .035)
        for x in (-.265, .265):
            for dy in (-.24, .24):
                block(x, y + dy, base + .16, .21, .22, .28, STONE, .025)
        block(0, y, base + .44, .88, .82, .19, STONE, .045)

    mesh = bpy.data.meshes.new("Turf mound and granite")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    for polygon in mesh.polygons:
        polygon.use_smooth = polygon.index < grass_faces

    material = bpy.data.materials.new("Turf and granite")
    material.use_nodes = True
    attr = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Color"
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .95
    material.node_tree.links.new(attr.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    layer = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    for entry, color in zip(layer.data, colors):
        entry.color = color


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def cast(origin, direction, distance=100):
        hit, point, *_ = scene.ray_cast(graph, origin, direction, distance=distance)
        return point if hit else None

    for y, expected in ((-3.3, 5.55), (4.5, 3.65), (8.5, 1.43)):
        assert abs(cast((0, y, 8), (0, 0, -1)).z - expected) < .10
    for y, base in zip(VENTS, (5.36, 5.28)):
        assert abs(cast((0, y, 8), (0, 0, -1)).z - (base + .63)) < .002
        assert cast((-1, y, base + .32), (1, 0, 0), 2) is None
        assert cast((-1, y + .24, base + .32), (1, 0, 0), 2) is not None
    for x in (-.90, .90):
        assert cast((x, -12, 2), (0, 1, 0)).y < -8.95
    assert -8.25 < cast((0, -12, 2), (0, 1, 0)).y < -8.15
    print("Reimport passed: mound crest and tail, two vent caps and open slots, recessed gate.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_x, scene.render.resolution_y = 900, 590
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.40, .48, .56, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(.64, -.45, -.22))
    bpy.context.object.data.energy = 2
    # Review ground only, approximating the surveyed slope at the mound toe.
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, .57))
    ground = bpy.context.object
    ground.rotation_euler.x = -.058
    soil = bpy.data.materials.new("Review ground")
    soil.diffuse_color = (.16, .19, .075, 1)
    ground.data.materials.append(soil)

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, position, target, scale in (
        ("mound", (-32, 9, 7), (0, 0, 2.7), 25.5),
        ("entrance", (2.7, -18, 5.0), (0, -8, 3.15), 10),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    mound()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

"""Generate the historic Palmido tower. Pass -- --review to probe and render its GLB."""

from math import cos, sin, pi, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "incheon-palmido-old-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
SIDES = 64
SHAFT_RADIUS = 1.77
GALLERY_RADIUS = 2.335
LANTERN_TOP = 7.90
WHITE = (.75, .73, .66)
STONE = (.29, .28, .26)
METAL = (.48, .48, .43)
PANE = (.044, .073, .090)
WOOD = (.21, .088, .037)


def mesh_part(name, points, faces, color, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name="Surface", type="FLOAT_COLOR", domain="POINT")
    for vertex, entry in zip(mesh.vertices, colors.data):
        variation = .035 if color == WHITE else .17
        shade = 1 + variation * noise_vector(vertex.co * 7)[0]
        entry.color = (*(shade * component for component in color), 1)
    if smooth:
        for polygon in mesh.polygons:
            polygon.use_smooth = len(polygon.vertices) == 4
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(bpy.data.materials["Tower surfaces"])


def round_point(radius, angle, height):
    return radius * sin(angle), -radius * cos(angle), height


def profile(name, rings, color, start=0, segments=SIDES, caps=True):
    stride = segments + 1 if segments < SIDES else segments
    points = [round_point(radius, tau * index / SIDES, height)
              for height, radius in rings for index in range(start, start + stride)]
    faces = []
    for row in range(len(rings) - 1):
        for i in range(segments):
            a = row * stride + i
            b = row * stride + (i + 1) % stride
            faces.append((a, b, b + stride, a + stride))
    if caps:
        faces += [tuple(reversed(range(stride))),
                  tuple(range(len(points) - stride, len(points)))]
    mesh_part(name, points, faces, color, smooth=True)


def block(name, x0, x1, y0, y1, z0, z1, color):
    corners = [(x, y, z) for z in (z0, z1)
               for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)]
    faces += [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)]
    mesh_part(name, corners, faces, color)


def rod(name, start, end, radius, color=METAL):
    direction = Vector(end) - Vector(start)
    rotation = direction.to_track_quat("Z", "Y")
    sides = 8
    points = [Vector(center) + rotation @ Vector(round_point(radius, tau * i / sides, 0))
              for center in (start, end) for i in range(sides)]
    faces = [(i, (i + 1) % sides, (i + 1) % sides + sides, i + sides) for i in range(sides)]
    faces += [tuple(reversed(range(sides))), tuple(range(sides, 2 * sides))]
    mesh_part(name, points, faces, color, smooth=True)


def build():
    # Leave a real break in the shaft skin for the recessed entrance.
    profile("White shaft below sill", [(0, 1.82), (.10, 1.82), (.88, SHAFT_RADIUS)], WHITE)
    profile("White shaft around opening", [(.88, SHAFT_RADIUS), (3.02, SHAFT_RADIUS)],
            WHITE, start=3, segments=SIDES - 6, caps=False)
    profile("White shaft above entrance", [(3.02, SHAFT_RADIUS), (4.66, 1.74)], WHITE)

    block("Recessed boarded door", -.545, .545, -1.51, -1.40, .88, 3.03, WOOD)
    for x in (-.35, -.175, 0, .175, .35):
        block("Board seam", x - .007, x + .007, -1.516, -1.51, .92, 3.01, (.11, .044, .022))
    for side in (-1, 1):
        for course in range(7):
            x0, x1 = sorted((side * .51, side * (.83 + .12 * (course % 2))))
            z = .77 + .32 * course
            depth = -1.735
            block("Alternating granite jamb", x0, x1, depth, -1.39, z, z + .314, STONE)
    profile("Curved stone lintel", [(2.99, 1.84), (3.28, 1.84)], STONE,
            start=-4, segments=8, caps=False)
    block("Stone threshold", -.55, .55, -1.76, -1.43, .84, .90, STONE)
    for index in range(5):
        top = .176 * (index + 1)
        block("Entry tread", -.60, .60, -3.27 + index * .31, -3.27 + (index + 1) * .31, 0, top, STONE)
    for side in (-1, 1):
        x0, x1 = sorted((side * .58, side * .73))
        corners = [(x, y, z) for x in (x0, x1)
                   for y, z in ((-3.32, 0), (-1.54, 0), (-1.54, 1.00), (-3.32, .20))]
        mesh_part("Raking stair cheek", corners,
                  [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                   (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], STONE)

    profile("Granite corbel and gallery slab",
            [(4.58, 1.73), (4.70, 1.84), (4.92, 1.86), (4.94, 1.85), (4.96, 1.89),
             (5.20, 2.17), (5.23, 2.18), (5.25, 2.17), (5.30, 2.31), (5.34, GALLERY_RADIUS), (5.62, GALLERY_RADIUS)], STONE)
    for i in range(32):
        angle = tau * i / 32
        rod("Gallery picket", round_point(2.26, angle, 5.60),
            round_point(2.26, angle, 6.64), .021)
    for i in range(SIDES):
        rod("Continuous gallery handrail", round_point(2.26, tau * i / SIDES, 6.64),
            round_point(2.26, tau * (i + 1) / SIDES, 6.64), .034)

    profile("Lower lantern drum", [(5.60, 1.10), (6.42, 1.10)], WHITE)
    profile("Dark lantern glazing", [(6.42, 1.086), (7.08, 1.086)], PANE)
    for i in range(12):
        angle = tau * i / 12
        rod("Lantern mullion", round_point(1.095, angle, 6.40),
            round_point(1.095, angle, 7.10), .026, WHITE)
    profile("Lantern upper drum and shallow cap",
            [(7.07, 1.11), (7.53, 1.11), (7.57, 1.24), (7.66, 1.27),
             (7.78, 1.19), (LANTERN_TOP, .13)], WHITE)
    rod("Weather vane spindle", (0, 0, 7.87), (0, 0, 8.49), .026)
    rod("Weather vane crossbar", (-.39, 0, 8.15), (.39, 0, 8.15), .021)
    rod("Weather vane arrow", (-.30, 0, 8.38), (.37, 0, 8.38), .019)
    mesh_part("Weather vane tip", [(.49, 0, 8.38), (.32, 0, 8.47), (.32, 0, 8.29)],
              [(0, 1, 2)], METAL)


def verify_and_render():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    tower, = [obj for obj in scene.objects if obj.type == "MESH"]
    heights = [(tower.matrix_world @ vertex.co).z for vertex in tower.data.vertices]
    assert abs(min(heights)) < .001
    assert abs(max(heights) - 8.49) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def depth(x, z):
        found, point, *_ = scene.ray_cast(depsgraph, (x, -6, z), (0, 1, 0))
        assert found, (x, z)
        return -point.y

    # Verify the approach silhouette and distinctive stepped stone entrance in the export.
    assert abs(depth(0, 4.3) - 1.75) < .04
    assert abs(depth(0, 5.5) - GALLERY_RADIUS) < .005
    assert abs(depth(0, 7.65) - 1.27) < .035
    assert abs(depth(0, 1.40) - 1.51) < .02
    for side in (-1, 1):
        assert depth(side * .60, 1.24) > depth(0, 1.24) + .10
    assert depth(0, 3.17) > 1.82
    assert depth(0, 6.12) > 2.25
    assert depth(.22, 6.12) < 1.12
    for index in range(5):
        found, point, *_ = scene.ray_cast(
            depsgraph, (0, -3.115 + index * .31, 1.20), (0, 0, -1)
        )
        assert found and abs(point.z - .176 * (index + 1)) < .001
    print("GLB verified: shaft, projecting gallery, roof cap, recessed door, stone jambs, lintel and open railing.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Open sky")
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.44, .59, .77, 1)
    background.inputs["Strength"].default_value = .62
    bpy.ops.object.light_add(type="SUN", rotation=(.76, -.37, -.36))
    bpy.context.object.data.energy = 2.3
    bpy.context.object.data.angle = .17
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    scene.render.resolution_x, scene.render.resolution_y = 660, 860
    for name, position, target, lens in (
        ("tower-approach", (7.7, -13.2, 1.65), (0, -.28, 4.30), 49),
        ("entry-oblique", (-4.5, -7.4, 1.80), (0, -1.15, 2.42), 48),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Tower surfaces")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Surface"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .76
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    build()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["White shaft below sill"]
    bpy.ops.object.join()
    bpy.context.object.name = "Historic Palmido lighthouse"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        verify_and_render()

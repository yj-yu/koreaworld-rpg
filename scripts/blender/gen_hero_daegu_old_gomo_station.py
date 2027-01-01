"""Build the reused Gomo station exterior. Pass --review to check and render the GLB."""

from math import cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "daegu-old-gomo-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
BRICK = (.58, .32, .25)
MORTAR = (.62, .50, .44)
TRIM = (.84, .83, .77)
GLASS = (.30, .40, .40)
TILE = (.32, .35, .32)
GREEN = (.37, .49, .41)
BLUE = (.14, .38, .60)
ENTRY = -2.15


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, colors = [], [], []
    random = Random(208)

    def face(points, color):
        start = len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(start, len(vertices))))
        colors.append(color)

    def prism(outline, offset, color):
        points = [Vector(point) for point in outline]
        back = [point + Vector(offset) for point in points]
        if (points[1] - points[0]).cross(points[2] - points[0]).dot(Vector(offset)) > 0:
            points.reverse()
            back.reverse()
        face(points, color)
        face(back[::-1], color)
        for index, point in enumerate(points):
            next_index = (index + 1) % len(points)
            face([points[next_index], point, back[index], back[next_index]], color)

    def box(x0, x1, y0, y1, z0, z1, color):
        prism([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
              (0, 0, z0 - z1), color)

    def rod(start, end, width, color, sides=8):
        direction = Vector(end) - Vector(start)
        radial = direction.normalized().orthogonal().normalized()
        tangent = direction.normalized().cross(radial)
        points = [Vector(start) + width / 2 * (radial * cos(i * 2 * pi / sides)
                  + tangent * sin(i * 2 * pi / sides)) for i in range(sides)]
        prism(points, direction, color)

    def facade(point, width, top, openings, gable_height=0, base=0):
        left, right = -width / 2, width / 2

        def edge_height(x):
            return top + gable_height * (1 - abs(x) / right)

        def panel(a, b, low, high, projection, color):
            if gable_height and a < 0 < b:
                panel(a, 0, low, high, projection, color)
                panel(0, b, low, high, projection, color)
                return
            za, zb = edge_height(a), edge_height(b)
            if max(za, zb) <= low or b - a < .002 or high - low < .002:
                return
            if min(za, zb) < low:
                cut = a + (b - a) * (low - za) / (zb - za)
                if za < low:
                    a, za = cut, low
                else:
                    b, zb = cut, low
            sections = [(a, low), (b, low), (b, min(high, zb))]
            if min(za, zb) < high < max(za, zb):
                sections.append((a + (b - a) * (high - za) / (zb - za), high))
            sections.append((a, min(high, za)))
            unique = list(dict.fromkeys(tuple(round(v, 6) for v in pair) for pair in sections))
            if len(unique) >= 3:
                face([point(x, z, projection) for x, z in unique], color)

        # Brick courses stop at the opening edges. The glazing sits behind the frame.
        bands = sorted({base, top, top + gable_height,
                        *(z for _, _, low, high, _ in openings for z in (low, high))})
        pitch = .078
        for low, high in zip(bands, bands[1:]):
            spans = []
            cursor = left
            for a, b, sill, head, _ in sorted(openings):
                if sill <= low and high <= head:
                    spans.append((cursor, a))
                    cursor = b
            spans.append((cursor, right))
            for a, b in spans:
                panel(a, b, low, high, 0, MORTAR)
                for row in range(int(low / pitch), int(high / pitch) + 1):
                    start = left - .24 + .12 * (row % 2)
                    while start < b:
                        shade = random.uniform(-.045, .045)
                        color = tuple(channel + shade for channel in BRICK)
                        panel(max(a, start + .005), min(b, start + .235),
                              max(low, row * pitch + .005),
                              min(high, row * pitch + .071), .007, color)
                        start += .24
        for a, b, low, high, kind in openings:
            def inset(x0, x1, z0, z1, offset, color):
                panel(x0, x1, z0, z1, offset, color)

            inset(a, b, low, high, -.10, GLASS)
            for x in (a, b - .052):
                inset(x, x + .052, low, high, .022, TRIM)
                inner = x + (.052 if x == a else 0)
                face([point(inner, low, .022), point(inner, high, .022),
                      point(inner, high, -.10), point(inner, low, -.10)][::-1 if x == a else 1],
                     TRIM)
            crossbars = (.49, .73) if kind == "window" else (.68, .86)
            for z in (low, high - .055, *(low + fraction * (high - low) for fraction in crossbars)):
                inset(a, b, z, z + .055, .024, TRIM)
            mid = (a + b) / 2
            inset(mid - .024, mid + .024, low, high, .025, TRIM)
            if kind == "door":
                inset(a, b, low + .045, low + .71, .015, (.55, .59, .58))
            else:
                inset(a - .06, b + .06, low - .085, low, .035, (.64, .57, .49))

    def long_wall(y, front, center, width, top, openings, gable=0, base=0):
        def point(x, z, depth):
            return (center + front * x, y - front * depth, z)

        facade(point, width, top, openings, gable, base)

    def end_wall(x, side, width, top, openings, gable=0, center=0):
        facade(lambda y, z, depth: (x + side * depth, center + side * y, z),
               width, top, openings, gable)

    def window(center, width=1.55):
        return (center - width / 2, center + width / 2, .91, 2.23, "window")

    # Local negative Blender Y is the forecourt (+Z in the GLB).
    box(-7.9, 7.9, -3.53, 3.53, 0, .12, (.45, .42, .39))
    box(ENTRY - 2.55, ENTRY + 2.55, -4.25, -3.51, 0, .12, (.45, .42, .39))
    long_wall(-3.53, 1, -6.3, 3.2, 2.89, [window(.03, 1.78)])
    long_wall(-3.53, 1, 4.15, 7.5, 2.89, [window(-2.55), window(-.48)])
    long_wall(-4.25, 1, ENTRY, 5.1, 3.19,
              [window(-1.77, .69), (-1.04, 1.04, .12, 2.49, "door"),
               window(1.77, .75)], 1.27)
    for side in (-1, 1):
        end_wall(ENTRY + side * 2.55, side, .72, 3.19, [], center=-3.89)
    long_wall(3.53, -1, 0, 15.8, 2.89,
              [window(-5.35, 1.75), window(-2.2, 1.65),
               (1.08, 3.22, .12, 2.51, "door"), (4.45, 5.55, .12, 2.45, "door"),
               window(6.75, .96)])
    long_wall(3.53, -1, ENTRY, 5.1, 3.19, [], 1.27, base=2.89)
    end_wall(-7.9, -1, 7.06, 2.89, [window(.55, 1.2)], 1.53)
    end_wall(7.9, 1, 7.06, 2.89, [window(-.35, 1.45)], 1.53)

    # Glazed return visible at the end of the forecourt and trackside views.
    for row in range(12):
        for col in range(6):
            x, z = 6.65 + col * .182, .15 + row * .202
            box(x, x + .169, -3.62, -3.535, z, z + .184,
                (.55 + (row % 3) * .025, .64, .63))
    box(6.60, 7.79, -3.595, -3.54, .12, 2.59, MORTAR)

    def slope(point, length, run):
        prism([point(0, 0), point(length, 0), point(length, run), point(0, run)],
              (0, 0, -.055), TILE)
        columns = round(length / .25)
        for column in range(columns):
            at = (column + .5) * length / columns
            points = [point(at - .027, 0), point(at - .027, run),
                      point(at + .027, run), point(at + .027, 0)]
            tone = random.uniform(-.025, .025)
            prism(points, (0, 0, .035), tuple(c + tone for c in TILE))

    for side in (-1, 1):
        def main(x, run):
            return (-8.18 + (x if side == 1 else 16.36 - x),
                    side * (3.88 - run), 2.84 + 1.70 * run / 3.88)

        slope(main, 16.36, 3.88)
        for x in (-8.18, 8.18):
            rod((x, 0, 4.49), (x, side * 3.88, 2.79), .18, TRIM, 4)
        # The forecourt gable interrupts the gutter.
        spans = [(-8.18, ENTRY - 2.86), (ENTRY + 2.86, 8.18)] if side == -1 else [(-8.18, 8.18)]
        for a, b in spans:
            box(a, b, side * 3.83 - .045, side * 3.83 + .045, 2.70, 2.86, TRIM)
            rod((a, side * 3.94, 2.79), (b, side * 3.94, 2.79), .105, GREEN)
        rod((ENTRY + 2.88, side * 3.92, 2.81),
            (ENTRY + 2.88, side * 3.60, 2.62), .09, GREEN)
        rod((ENTRY + 2.88, side * 3.60, 2.63),
            (ENTRY + 2.88, side * 3.60, .24), .09, GREEN)

        def cross(y, run):
            return (ENTRY + side * (2.86 - run),
                    -4.56 + (y if side == -1 else 8.51 - y), 3.11 + 1.39 * run / 2.86)

        slope(cross, 8.51, 2.86)
        for y in (-4.56, 3.95):
            rod((ENTRY, y, 4.44), (ENTRY + side * 2.86, y, 3.05), .20, TRIM, 4)
    rod((-8.0, 0, 4.55), (8.0, 0, 4.55), .15, TILE)
    rod((ENTRY, -4.56, 4.52), (ENTRY, 3.95, 4.52), .15, TILE)
    for y in (-4.48, 3.88):
        rod((ENTRY, y, 4.53), (ENTRY, y, 4.71), .14, TILE)

    # Flat forecourt hood with a smaller sign ledge above it.
    box(ENTRY - 1.53, ENTRY + 1.53, -4.98, -4.24, 2.56, 2.71, TRIM)
    box(ENTRY - 1.32, ENTRY + 1.32, -4.59, -4.24, 3.13, 3.25, TRIM)
    for x in (ENTRY - 1.17, ENTRY + 1.17):
        box(x - .055, x + .055, -4.84, -4.73, .12, 2.58, TRIM)

    # The trackside hood is a tiled lean-to with a gutter and exposed braces.
    def lean_to(x, run):
        return (ENTRY - 2.6 + x, 4.85 - run, 2.62 + .46 * run / 1.33)

    slope(lean_to, 5.2, 1.33)
    box(ENTRY - 2.6, ENTRY + 2.6, 4.79, 4.85, 2.49, 2.63, TRIM)
    rod((ENTRY - 2.6, 4.89, 2.59), (ENTRY + 2.6, 4.89, 2.59), .11, GREEN)
    for x in (ENTRY - 1.65, ENTRY + 1.65):
        rod((x, 4.79, .03), (x, 4.79, 2.55), .095, GREEN)
        rod((x, 3.54, 2.58), (x, 4.73, 2.58), .095, TRIM, 4)
        rod((x, 3.54, 2.22), (x, 4.65, 2.58), .10, TRIM, 4)

    def sign(y, side):
        box(ENTRY - .83, ENTRY + .83, y - .035, y + .035, 3.31, 3.85, BLUE)
        # Plain station-name lettering, drawn as original strokes.
        glyphs = (
            [[(-.15,.12),(.11,.12),(.11,-.01)], [(0,.02),(0,-.11)], [(-.17,-.11),(.16,-.11)]],
            [[(-.11,.02),(-.11,.15),(.11,.15),(.11,.02),(-.11,.02)],
             [(0,.02),(0,-.10)], [(-.17,-.10),(.17,-.10)]],
            [[(-.08+.069*cos(i*pi/6),.086+.064*sin(i*pi/6)) for i in range(13)],
             [(.12,.16),(.12,-.01)], [(.017,.11),(.12,.11)], [(.017,.044),(.12,.044)],
             [(-.13,-.05),(.12,-.05),(.12,-.18)]],
        )
        for center, glyph in zip((-.49, 0, .49), glyphs, strict=True):
            for stroke in glyph:
                points = [(ENTRY + side * (center + x), y - side * .039, z + 3.59)
                          for x, z in stroke]
                for a, b in zip(points, points[1:]):
                    rod(a, b, .027, TRIM, 4)

    sign(-4.285, 1)
    sign(3.565, -1)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    assert not mesh.validate()
    model = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(model)
    bpy.context.view_layer.objects.active = model
    model.select_set(True)
    attribute = mesh.color_attributes.new(name="Surface", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors, strict=True):
        for corner in polygon.loop_indices:
            attribute.data[corner].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station surfaces")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .85
    node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = attribute.name
    material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    with TemporaryDirectory() as directory:
        raw = Path(directory) / GLB.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB",
                                  use_selection=True, export_yup=True)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(GLB),
             "-vp", "15", "-kn", "-km"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    assert abs(bounds[2][0]) < .001 and abs(bounds[2][1] - 4.71) < .001, bounds
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for start, direction, axis, expected in (
        ((-6.2, 0, 7), (0, 0, -1), 2, 4.63),
        ((ENTRY, -4.45, 7), (0, 0, -1), 2, 4.71),
        ((ENTRY, -4.7, 7), (0, 0, -1), 2, 2.71),
        ((ENTRY, 4.60, 7), (0, 0, -1), 2, 2.71),
        ((ENTRY + .28, 4.10, 7), (0, 0, -1), 2, 2.90),
        ((ENTRY + 1.65, 7, 1.1), (0, -1, 0), 1, 4.84),
        ((ENTRY, 3.72, 7), (0, 0, -1), 2, 4.59),
        ((ENTRY + .30, -7, 1.8), (0, 1, 0), 1, -4.15),
    ):
        hit, location, *_ = scene.ray_cast(depsgraph, start, direction)
        assert hit and abs(location[axis] - expected) < .055, (start, location, expected)
    print("Verified reimported GLB bounds, both ridges, canopy profiles and entry recess.", bounds)

    bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, -.007))
    ground = bpy.data.materials.new("Review paving")
    ground.diffuse_color = (.32, .31, .28, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.73, .82, 1, 1)
    background.inputs[1].default_value = .48
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2
    sun.data.angle = .10
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1100, 630
    scene.render.image_settings.file_format = "JPEG"
    for label, eye, target, scale in (
        ("forecourt", (-13, -29, 4.9), (0, 0, 2.0), 20.5),
        ("trackside-canopy", (-12, 12, 1.45), (ENTRY + .12, 3.7, 2.32), 8.5),
    ):
        sun.rotation_euler = Vector((.48, -.65 if eye[1] > 0 else .65, -1)).to_track_quat(
            "-Z", "Y").to_euler()
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = camera.data.sensor_width * (Vector(target) - camera.location).length / scale
        scene.render.filepath = str(ROOT / f"audit/regional-landmarks/{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

"""Rebuild Yeongwol's station house. Blender -Y faces the forecourt."""
from math import ceil, cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeongwol-station"
GLB = ROOT / f"public/models/heroes/{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

SLATE = (0.25, 0.28, 0.32)
ROLL = (0.35, 0.38, 0.42)
END_TILE = (0.46, 0.48, 0.50)
RED = (0.51, 0.17, 0.12)
DARK_RED = (0.34, 0.12, 0.09)
GREEN = (0.11, 0.35, 0.30)
JADE = (0.25, 0.51, 0.38)
OCHRE = (0.79, 0.47, 0.22)
PLASTER = (0.88, 0.85, 0.79)
STONE = (0.58, 0.54, 0.47)
GLASS = (0.29, 0.41, 0.42)


def build():
    vertices, faces, colors, smooth_faces = [], [], [], []

    def surface(points, polygons, palette, smooth=False):
        offset = len(vertices)
        vertices.extend(points)
        faces.extend(tuple(offset + index for index in face) for face in polygons)
        colors.extend(palette)
        smooth_faces.extend([smooth] * len(polygons))

    def loft(rings, color, cap_color=None):
        count = len(rings[0])
        polygons = [tuple(reversed(range(count)))]
        for row in range(len(rings) - 1):
            a, b = row * count, (row + 1) * count
            for i in range(count):
                j = (i + 1) % count
                polygons.append((a + i, a + j, b + j, b + i))
        end = (len(rings) - 1) * count
        polygons.append(tuple(range(end, end + count)))
        surface([point for ring in rings for point in ring], polygons,
                [cap_color or color] + [color] * (len(polygons) - 1))

    def box(x0, x1, y0, y1, z0, z1, color):
        loft([[(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
              for z in (z0, z1)], color)

    def post(x, y, top, radius):
        for z0, z1, r0, r1, color in (
            (0, 0.31, radius + 0.03, radius + 0.03, STONE),
            (0.31, 0.42, radius, radius, DARK_RED),
            (0.42, top, radius, radius * 0.88, RED),
        ):
            loft([[(x + r * cos(i * pi / 5), y + r * sin(i * pi / 5), z)
                   for i in range(10)] for z, r in ((z0, r0), (z1, r1))], color)

    def roof_skin(profile, width, pitch=0.38, across_x=True):
        # A curved continuous deck with individually raised standing tile rolls.
        steps, bays = 6, 16
        deck = [profile(i / bays, j / steps)
                for j in range(steps + 1) for i in range(bays + 1)]
        panels = [(a, a + 1, a + bays + 2, a + bays + 1)
                  for j in range(steps) for i in range(bays) for a in ((bays + 1) * j + i,)]
        surface(deck, panels, [SLATE] * len(panels), smooth=True)
        edge = [profile(i / 24, 0) for i in range(25)]
        for i, (a, b) in enumerate(zip(edge, edge[1:])):
            surface([a, b, (b[0], b[1], b[2] - 0.15), (a[0], a[1], a[2] - 0.15)],
                    [(0, 1, 2, 3)], [ROLL if i % 2 else SLATE])

        rows = ceil(width / pitch)
        for i in range(rows):
            u = (i + 0.5) / rows
            points = []
            for j in range(5):
                x, y, z = profile(u, j / 4)
                # Three points retain the raised roll and lit shoulder.
                for offset, height in ((-0.091, 0.012), (0, 0.122), (0.091, 0.012)):
                    points.append((x + offset if across_x else x,
                                   y if across_x else y + offset, z + height))
            strips = [(a, a + 1, a + 4, a + 3)
                      for j in range(4) for a in (j * 3, j * 3 + 1)]
            surface(points, strips + [(0, 2, 1)], [ROLL] * len(strips) + [END_TILE],
                    smooth=True)

    def ridge(points, width):
        loft([[(x, y - width, z), (x, y + width, z),
               (x, y + width * 0.60, z + 0.21), (x, y - width * 0.60, z + 0.21)]
              for x, y, z in points], SLATE)

    def hall_roof(left, right, front, back, eave, crown):
        middle = (front + back) / 2
        inset = 1.65
        for edge in (front, back):
            def profile(u, t):
                taper = inset * min(1, t / 0.48)
                x = left + taper + u * (right - left - 2 * taper)
                z = eave + (crown - eave) * t ** 1.56 + 0.41 * abs(2 * u - 1) ** 10
                return x, edge + (middle - edge) * t, z

            roof_skin(profile, right - left)
            fascia = [profile(i / 24, 0) for i in range(25)]
            loft([[(x, y - 0.09, z - 0.43), (x, y + 0.09, z - 0.43),
                   (x, y + 0.09, z - 0.16), (x, y - 0.09, z - 0.16)]
                  for x, y, z in fascia], GREEN)
        for outer, inner in ((left, left + inset), (right, right - inset)):
            shoulder = (front - middle) * 0.52
            shoulder_z = eave + (crown - eave) * 0.48 ** 1.56 + 0.41

            def hip(u, t):
                offset = (2 * u - 1)
                return (outer + (inner - outer) * t,
                        middle + offset * ((back - front) * 0.5 * (1 - t) - shoulder * t),
                        eave + 0.41 + (shoulder_z - eave - 0.41) * t)

            roof_skin(hip, back - front, across_x=False)
            points = [(inner, middle + shoulder, shoulder_z),
                      (inner, middle - shoulder, shoulder_z),
                      (inner, middle, crown + 0.41)]
            surface(points, [(0, 1, 2)], [PLASTER])

        ridge([(left + inset + (right - left - 2 * inset) * i / 24, middle,
                crown + 0.41 * abs(2 * i / 24 - 1) ** 10) for i in range(25)], 0.17)

    def opening(x, y, side, door=False):
        def face(a, b, z0, z1, color, setback=0):
            depth = sorted((y - side * setback, y - side * (setback + 0.06)))
            box(x + a, x + b, *depth, z0, z1, color)

        half = 0.95 if door else 0.62
        bottom = 0.21 if door else 0.83
        top = 3.19 if door else 2.98
        face(-half, half, bottom, top, GLASS, 0.12)
        for edge in (-half, 0, half):
            face(edge - 0.041, edge + 0.041, bottom, top, OCHRE)
        for z in (bottom, top, 2.38 if door else 1.64):
            face(-half, half, z - 0.04, z + 0.04, OCHRE)

    def facade(left, right, y, side, openings):
        edge = left

        def wall(a, b, z0, z1, color, setback=0.03):
            depth = sorted((y - side * setback, y - side * (setback + 0.21)))
            box(a, b, *depth, z0, z1, color)

        for x, door in openings:
            half = 1.00 if door else 0.67
            wall(edge, x - half, 0.2, 3.43, PLASTER)
            if not door:
                wall(x - half, x + half, 0.2, 0.83, PLASTER)
            wall(x - half, x + half, 3.19 if door else 2.98, 3.43, PLASTER)
            opening(x, y, side, door)
            edge = x + half
        wall(edge, right, 0.2, 3.43, PLASTER)
        wall(left, right, 3.43, 4.06, GREEN, -0.07)
        wall(left, right, 3.24, 3.43, RED, -0.03)
        for a, b in zip([left] + [x + 1 for x, door in openings if door],
                        [x - 1 for x, door in openings if door] + [right]):
            wall(a, b, 0.20, 0.39, RED, -0.025)
            wall(a, b, 0.59, 0.75, RED, -0.025)
        for x in (left + 0.15, right - 0.15, *(
            (a[0] + b[0]) / 2 for a, b in zip(openings, openings[1:]))):
            wall(x - 0.085, x + 0.085, 0.2, 3.45, RED, -0.045)
            wall(x - 0.15, x + 0.15, 3.46, 4.02, JADE, -0.12)
            wall(x - 0.22, x + 0.22, 3.85, 3.92, OCHRE, -0.14)

    def portico(center, wall, side, scale):
        depth = 2.55 * scale
        end = wall + side * depth
        half = 4.35 * scale
        eave = 4.62
        crown = 7.35 if scale == 1 else 6.82
        gable = end - side * 0.54
        for offset in (-3.23, -1.59, 1.59, 3.23):
            x = center + offset * scale
            y = end - side * 0.49
            post(x, y, 3.85, 0.23 * scale)
            for z, reach, color in ((3.65, 0.25, RED), (3.81, 0.36, JADE),
                                    (3.95, 0.49, OCHRE), (4.03, 0.54, GREEN)):
                box(x - reach, x + reach, y - reach, y + reach, z, z + 0.13, color)
        near, far = sorted((end - side * 0.27, end - side * 0.81))
        box(center - 3.58 * scale, center + 3.58 * scale, near, far, 3.92, 4.37, GREEN)
        box(center - 3.65 * scale, center + 3.65 * scale, near, far, 4.35, 4.43, RED)
        for x in (center - 2.9 * scale, center - 1.6 * scale, center + 1.6 * scale,
                  center + 2.9 * scale):
            for offset, color in ((-0.09, JADE), (0, OCHRE), (0.09, JADE)):
                box(x + offset - 0.025, x + offset + 0.025, near - 0.012, far + 0.012,
                    3.98, 4.35, color)

        def apron(u, t):
            return (center + (2 * u - 1) * (half - 0.78 * t),
                    end - side * (depth + 0.45) * t,
                    eave + 1.18 * t ** 1.55 + 0.42 * abs(2 * u - 1) ** 5)

        roof_skin(apron, 2 * half, 0.29)
        box(center - 3.65 * scale, center + 3.65 * scale, near, far, 4.41, 4.58, JADE)
        sign_y = sorted((end - side * 0.26, end - side * 0.18))
        box(center - 1.12 * scale, center + 1.12 * scale, *sign_y, 3.95, 4.37, DARK_RED)
        sign_face = sorted((end - side * 0.18, end - side * 0.16))
        box(center - 1.04 * scale, center + 1.04 * scale, *sign_face, 3.99, 4.33,
            (0.13, 0.11, 0.09))
        for i in range(29):
            x, y, z = apron((i + 0.5) / 29, 0)
            a, b = sorted((y - side * 0.10, y - side * 0.55))
            box(x - 0.051, x + 0.051, a, b, z - 0.26, z - 0.15, RED)
        shoulder = 2.27 * scale
        for side_x in (-1, 1):
            def cross_gable(u, t):
                return (center + side_x * shoulder * (1 - t),
                        gable + (wall - side * 1.3 - gable) * u,
                        5.47 + (crown - 5.47) * t ** 1.38)

            roof_skin(cross_gable, depth + 1, 0.29, across_x=False)
        y = gable + side * 0.015
        outline = [(center + k * shoulder / 8, y,
                    5.45 + (crown - 5.47) * (1 - abs(k) / 8) ** 1.38)
                   for k in range(-8, 9)]
        infill = [(center - shoulder, y, 4.74), (center + shoulder, y, 4.74), *reversed(outline)]
        surface(infill, [tuple(range(len(infill)))], [DARK_RED])
        y = gable + side * 0.028
        surface([(center - 1.37 * scale, y, 5.42), (center + 1.37 * scale, y, 5.42),
                 (center, y, crown - 0.51)], [(0, 1, 2)], [PLASTER])
        box(center - 0.11, center + 0.11, gable - 0.13, gable + 0.13,
            crown - 0.02, crown + 0.25, SLATE)

    box(-26.6, 18, -6.45, 6.35, 0, 0.20, STONE)
    box(18, 26.6, 0, 6.35, 0, 0.20, STONE)
    facade(-26.6, 18, -6.45, -1,
           [(x, x == 0) for x in (-24, -21.5, -19, -16.5, -14, -11.5, -9, -6.5, -4, 0,
                                 4, 6.5, 9, 11.5, 14, 16.5)])
    facade(-26.6, 26.6, 6.35, 1,
           [(x, x in (-10, 0)) for x in (-24, -21.5, -19, -16.5, -14, -10, -6, -3.6, 0,
                                        3.6, 6, 8.5, 11, 13.5, 16, 19, 21.5, 24)])
    facade(18, 26.6, 0, -1, [(20.3, False), (23.9, False)])
    for x, front, back in ((-26.6, -6.45, 6.35), (18, -6.45, 0), (26.6, 0, 6.35)):
        box(x - 0.10, x + 0.10, front, back, 0.2, 3.43, PLASTER)
        box(x - 0.16, x + 0.16, front, back, 3.43, 4.18, GREEN)
        for i in range(4):
            y = front + (back - front) * i / 3
            box(x - 0.16, x + 0.16, y - 0.08, y + 0.08, 0.21, 3.43, RED)
    hall_roof(-27.55, 19.05, -7.55, 7.38, 4.07, 7.12)
    hall_roof(17.8, 27.55, -1.0, 7.32, 4.02, 5.55)
    portico(0, -6.45, -1, 1)
    portico(0, 6.35, 1, 1)
    portico(-10, 6.35, 1, 0.68)

    mesh = bpy.data.meshes.new("station-exterior")
    mesh.from_pydata(vertices, [], faces)
    assert not mesh.validate()
    mesh.update()
    finish = mesh.color_attributes.new(name="Finish", domain="CORNER", type="BYTE_COLOR")
    for polygon, color, smooth in zip(mesh.polygons, colors, smooth_faces, strict=True):
        polygon.use_smooth = smooth
        for index in polygon.loop_indices:
            finish.data[index].color_srgb = (*color, 1)
    material = bpy.data.materials.new("Station finish")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.85
    node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = finish.name
    material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    # Roof skins include open surfaces and must remain visible from either side.
    material.use_backface_culling = False
    mesh.materials.append(material)
    station = bpy.data.objects.new("station-house", mesh)
    bpy.context.collection.objects.link(station)
    station.select_set(True)
    bpy.context.view_layer.objects.active = station


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def ray(start, direction):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector(start), Vector(direction))
        assert hit, start
        return point

    for x, y, expected in ((-16, 0, 7.34), (12, 0, 7.34), (23, 3.16, 5.78),
                           (0, -8.46, 7.60), (0, 8.36, 7.60)):
        point = ray((x, y, 12), (0, 0, -1))
        assert abs(point.z - expected) < 0.14, (x, y, point, expected)
    for side in (-1, 1):
        for x in (-3.23, -1.59, 1.59, 3.23):
            assert 8.15 < side * ray((x, side * 12, 1.75), (0, -side, 0)).y < 9.0
        assert side * ray((0, side * 12, 1.75), (0, -side, 0)).y < 6.5
        center = ray((0.04, side * 8.86, 10), (0, 0, -1)).z
        corner = ray((4.14, side * 8.86, 10), (0, 0, -1)).z
        assert corner - center > 0.20, (side, center, corner)
    print("Verified long ridge, lower wing, both gable peaks, eight porch posts, recessed doors and swept eaves.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1300
    scene.render.resolution_y = 670
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.73, 0.81, 0.91, 1)
    background.inputs["Strength"].default_value = 0.67
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 1.9
    sun.data.angle = 0.15
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, position, target, scale in (
        ("forecourt", (14, -50, 8.7), (0, 0, 3.7), 61),
        ("porch-detail", (4.6, -19, 2.4), (0, -7, 3.9), 16),
        ("trackside", (-14, 48, 7.5), (0, 0, 3.7), 61),
    ):
        sun.rotation_euler = Vector((-0.42, -0.52 if position[1] > 0 else 0.52, -1)).to_track_quat(
            "-Z", "Y").to_euler()
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              use_selection=True)
    if "--review" in sys.argv:
        review()

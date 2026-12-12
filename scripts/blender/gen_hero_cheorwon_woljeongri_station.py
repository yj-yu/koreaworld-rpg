"""Exterior of the 1988 reconstruction. Run with Blender in background mode."""
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "cheorwon-woljeongri-station"
MODEL = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
PALETTE = {
    "white-render": (0.76, 0.75, 0.70),
    "concrete": (0.34, 0.34, 0.30),
    "blue-grey-tiles": (0.061, 0.081, 0.116),
    "grey-trim": (0.29, 0.34, 0.39),
    "door-timber": (0.38, 0.19, 0.063),
    "rail-timber": (0.16, 0.11, 0.09),
    "glazing": (0.066, 0.12, 0.16),
    "lettering-and-drains": (0.026, 0.033, 0.037),
}
geometry = {name: ([], []) for name in PALETTE}

# Photo-based estimates in meters. Blender -Y faces the approach stairs.
LEFT, JOIN, RIGHT = -6.7, 0.75, 6.7
CENTER = (JOIN + RIGHT) / 2
WING_DEPTH, GABLE_DEPTH = 2.85, 3.18
FLOOR, WALL_TOP = 1.12, 3.94
EAVE, CROSS_RIDGE = 4.02, 6.52
WING_RISE, WING_EAVE_DEPTH = 1.12, 3.27
GABLE_EDGE, ROOF_OVERHANG = 3.52, 0.24
STAIR_BOTTOM, STAIR_RUN, TREADS = -6.76, 2.52, 7


def mesh(material, points, faces):
    vertices, polygons = geometry[material]
    offset = len(vertices)
    vertices.extend(points)
    polygons.extend(tuple(offset + index for index in face) for face in faces)


def prism(material, first, second):
    count = len(first)
    mesh(material, first + second,
         [tuple(reversed(range(count))), tuple(range(count, count * 2))] +
         [(i, (i + 1) % count, (i + 1) % count + count, i + count) for i in range(count)])


def box(material, x0, x1, y0, y1, z0, z1):
    prism(material,
          [(x, y, z0) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))],
          [(x, y, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])


def bar(material, start, end, width, depth=None):
    start, end = Vector(start), Vector(end)
    axis = (end - start).normalized()
    reference = Vector((0, 1, 0)) if abs(axis.y) < 0.9 else Vector((1, 0, 0))
    u = axis.cross(reference).normalized() * width / 2
    v = axis.cross(u).normalized() * (depth or width) / 2
    offsets = (-u - v, u - v, u + v, -u + v)
    prism(material, [tuple(start + offset) for offset in offsets],
          [tuple(end + offset) for offset in offsets])


def facade_box(material, y, direction, x0, x1, z0, z1, inner=0.20, outer=0):
    limits = sorted((y - inner * direction, y + outer * direction))
    box(material, x0, x1, *limits, z0, z1)


def window(y, direction, opening, frame, rows, columns=1, panel=False):
    x0, x1, z0, z1 = opening
    face = lambda material, a, b, bottom, top, depth: facade_box(
        material, y, direction, a, b, bottom, top, depth, -depth + 0.025)
    face("glazing", x0, x1, z0, z1, 0.13)
    if panel:
        face("door-timber", x0, x1, z0, (z0 + z1) / 2, 0.09)
    strip = 0.045
    rails = [z0 + (z1 - z0 - strip) * index / rows for index in range(rows + 1)]
    for z in rails:
        face(frame, x0, x1, z, z + strip, 0.055)
    for index in range(columns + 1):
        x = x0 + (x1 - x0 - strip) * index / columns
        for lower, upper in zip(rails, rails[1:]):
            face(frame, x, x + strip, lower + strip, upper, 0.055)


def facade(y, direction, x0, x1, slots, door=None):
    left = x0
    for opening in sorted([item[0] for item in slots] + ([door] if door else [])):
        a, b, bottom, top = opening
        facade_box("white-render", y, direction, left, a, FLOOR, WALL_TOP)
        if bottom > FLOOR:
            facade_box("white-render", y, direction, a, b, FLOOR, bottom)
        facade_box("white-render", y, direction, a, b, top, WALL_TOP)
        left = b
    facade_box("white-render", y, direction, left, x1, FLOOR, WALL_TOP)
    for opening, frame, rows, panel, *columns in slots:
        window(y, direction, opening, frame, rows, *columns, panel=panel)


def build_shell():
    box("concrete", LEFT, JOIN, -WING_DEPTH, WING_DEPTH, 0, FLOOR)
    box("concrete", JOIN, RIGHT, -GABLE_DEPTH, GABLE_DEPTH, 0, FLOOR)
    box("white-render", LEFT, LEFT + 0.20, -WING_DEPTH + 0.20, WING_DEPTH - 0.20, FLOOR, WALL_TOP)
    box("white-render", RIGHT - 0.20, RIGHT, -GABLE_DEPTH + 0.20, GABLE_DEPTH - 0.20, FLOOR, WALL_TOP)
    for direction in (-1, 1):
        y = direction * GABLE_DEPTH
        wing_y = direction * WING_DEPTH
        box("white-render", JOIN, JOIN + 0.20, *sorted((y - 0.20 * direction, wing_y)), FLOOR, WALL_TOP)
        if direction < 0:
            facade(wing_y, direction, LEFT, JOIN, [
                ((x - 0.42, x + 0.42, 1.99, 3.40), "door-timber", 2, True)
                for x in (-5.65, -3.17, -0.92)
            ])
        else:
            # Partial platform view shows a timber door, wider glazed assembly and end sash.
            assembly = (-4.48, -2.09, 1.80, 3.46)
            platform_door = (-1.89, -0.82, FLOOR, 3.11)
            facade(wing_y, direction, LEFT, JOIN, [
                ((-6.02, -5.18, 1.93, 3.38), "door-timber", 2, True),
                (assembly, "door-timber", 3, False, 3),
                (platform_door, "door-timber", 3, True),
            ])
        door = (CENTER - 1.06, CENTER + 1.06, FLOOR, 3.42)
        facade(y, direction, JOIN, RIGHT, [
            ((x - 0.27, x + 0.27, 1.85, 3.33), "grey-trim", 5, False)
            for x in (CENTER - 1.79, CENTER + 1.79)
        ], door)
        frame = "door-timber"
        window(y, direction, (door[0], door[1], 2.99, 3.42), frame, 1, columns=3)
        for x in (door[0], door[1] - 0.067):
            facade_box(frame, y, direction, x, x + 0.067, FLOOR, 3.42, 0.19, 0.015)
        if direction < 0:
            # Paired panel doors stand open in the 2025 event photograph.
            for x in (door[0] + 0.06, door[1] - 0.06):
                box(frame, x - 0.040, x + 0.040, y - 1.0, y, FLOOR + 0.025, 2.99)
                for inset in (-0.058, 0.040):
                    for level in range(5):
                        z = FLOOR + 0.21 + level * 0.34
                        for offset in (0.17, 0.57):
                            box(frame, x + inset, x + inset + 0.018,
                                y - offset - 0.27, y - offset, z, z + 0.25)
        else:
            # The platform opening is partially obscured in the 2022 photograph.
            box(frame, door[0], door[1], y - 0.16, y - 0.12, FLOOR, 2.99)
            window(y, direction, (door[0] + 0.14, door[1] - 0.14, 1.79, 2.88), frame, 2, 2)

        # Build around the clerestory for real recesses in the gable.
        sill, head = 4.27, 4.83
        low, high = CENTER - 1.17, CENTER + 1.17
        half_width = (RIGHT - JOIN) / 2
        apex = CROSS_RIDGE - 0.07
        slope = (CROSS_RIDGE - EAVE) / (half_width + ROOF_OVERHANG)
        foot = apex - slope * half_width
        left_at = lambda z: JOIN + (z - foot) / slope
        right_at = lambda z: RIGHT - (z - foot) / slope
        profiles = [
            [(JOIN, WALL_TOP), (RIGHT, WALL_TOP), (RIGHT, foot), (right_at(sill), sill),
             (left_at(sill), sill), (JOIN, foot)],
            [(left_at(sill), sill), (low, sill), (low, head), (left_at(head), head)],
            [(high, sill), (right_at(sill), sill), (right_at(head), head), (high, head)],
            [(left_at(head), head), (right_at(head), head), (CENTER, apex)],
        ]
        for profile in profiles:
            prism("white-render", [(x, y, z) for x, z in profile],
                  [(x, y - 0.20 * direction, z) for x, z in profile])
        window(y, direction, (low, high, sill, head), "grey-trim", 2, columns=3)
        facade_box("lettering-and-drains", y, direction, CENTER - 0.16, CENTER + 0.16,
                   5.74, 6.15, 0, 0.018)
        for z in (5.79, 5.87, 5.95, 6.03, 6.11):
            facade_box("grey-trim", y, direction, CENTER - 0.15, CENTER + 0.15,
                       z, z + 0.025, -0.018, 0.029)
        canopy(y, direction)
        plaque(y, direction)
    # West gable below the lower longitudinal roof.
    profile = [(-WING_DEPTH, WALL_TOP), (WING_DEPTH, WALL_TOP), (0, EAVE + WING_RISE - 0.10)]
    prism("white-render", [(LEFT, y, z) for y, z in profile],
          [(LEFT + 0.20, y, z) for y, z in profile])


def canopy(y, direction):
    # The slab stays level. Its center projects farther in plan, like 凸.
    a, b = CENTER - 2.44, CENTER + 2.44
    c, d = CENTER - 1.33, CENTER + 1.33
    outline = [(a, 0), (b, 0), (b, 0.42), (d, 0.42), (d, 0.72),
               (c, 0.72), (c, 0.42), (a, 0.42)]
    prism("concrete", [(x, y + delta * direction, 4.02) for x, delta in outline],
          [(x, y + delta * direction, 4.17) for x, delta in outline])
    facade_box("lettering-and-drains", y, direction, CENTER - 0.11, CENTER + 0.11,
               3.96, 4.02, -0.29, 0.47)


# Plain station-name characters, drawn as strokes in a unit square.
GLYPHS = (
    (((.24, .10), (.35, .31), (.35, .88), (.77, .88), (.77, .12), (.63, .11)),
     ((.36, .62), (.76, .62)), ((.36, .38), (.76, .38))),
    (((.13, .69), (.87, .69)), ((.09, .43), (.91, .43)),
     ((.38, .88), (.37, .39), (.29, .20), (.19, .09)), ((.65, .88), (.65, .10))),
    (((.23, .88), (.24, .48), (.78, .48), (.78, .88), (.23, .88)),
     ((.24, .68), (.78, .68)), ((.50, .88), (.50, .14)),
     ((.19, .32), (.83, .32)), ((.12, .14), (.90, .14))),
    (((.13, .88), (.13, .39), (.44, .39), (.41, .15)),
     ((.13, .88), (.47, .88)), ((.13, .72), (.41, .72)),
     ((.13, .56), (.41, .56)), ((.29, .87), (.29, .40)),
     ((.07, .29), (.05, .14)), ((.17, .29), (.18, .18)),
     ((.28, .28), (.30, .18)), ((.38, .29), (.39, .21)),
     ((.51, .12), (.58, .38), (.58, .87), (.90, .87), (.89, .56), (.59, .56)),
     ((.71, .56), (.77, .33), (.91, .12))),
)


def plaque(y, direction):
    facade_box("white-render", y, direction, CENTER - 0.67, CENTER + 0.67, 5.03, 5.61, 0, 0.045)
    for index, glyph in enumerate(GLYPHS):
        offset = 0.052
        for stroke in glyph:
            for (x0, z0), (x1, z1) in zip(stroke, stroke[1:]):
                start = (CENTER - direction * (-0.56 + 0.28 * (index + x0)),
                         y + direction * offset, 5.08 + 0.47 * z0)
                end = (CENTER - direction * (-0.56 + 0.28 * (index + x1)),
                       y + direction * offset, 5.08 + 0.47 * z1)
                bar("lettering-and-drains", start, end, 0.031, 0.012)
                offset += 0.001


def roof_panel(point, span, courses, tiles):
    # Each course has a shallow rolled tile profile and an overlap lip.
    corners = [point(t, u) for t, u in ((0, 0), (1, 0), (1, 1), (0, 1))]
    prism("blue-grey-tiles", [(x, y, z - 0.12) for x, y, z in corners], corners)
    for course in range(courses):
        low = course / courses
        high = (course + 1) / courses
        for tile in range(tiles):
            vertices = []
            for u, roll in ((0, 0.005), (0.29, 0.037), (0.65, 0.020), (1, 0.005)):
                for t, lip in ((low, 0.018), (high, 0.0)):
                    x, y, z = point(t, (tile + u * 0.97) / tiles)
                    vertices.append((x, y, z + roll + lip))
            mesh("blue-grey-tiles", vertices,
                 [(i, i + 2, i + 3, i + 1) for i in (0, 2, 4)])
    for u in span:
        p = point(0, u)
        q = point(1, u)
        start = (p[0], p[1], p[2] - 0.10)
        end = (q[0], q[1], q[2] - 0.10)
        bar("grey-trim", start, end, 0.15, 0.09)


def ridge(start, end, across_x, radius):
    def ring(center):
        x, y, z = center
        return [(x + across_x * radius * math.cos(angle),
                 y + (not across_x) * radius * math.cos(angle),
                 z + radius * math.sin(angle)) for angle in (i * math.tau / 10 for i in range(10))]

    prism("blue-grey-tiles", ring(start), ring(end))


def build_roof():
    # The lower wing meets the cross-gable at the two sloping valleys.
    roof_join = JOIN - ROOF_OVERHANG
    slope = (CROSS_RIDGE - EAVE) / (CENTER - roof_join)
    for side in (-1, 1):
        edge_x = roof_join if side < 0 else RIGHT + ROOF_OVERHANG
        roof_panel(lambda t, u: (edge_x + t * (CENTER - edge_x), GABLE_EDGE * (2 * u - 1),
                                EAVE + t * (CROSS_RIDGE - EAVE)), (0, 1), 12, 25)
        roof_panel(lambda t, u: (
            -7.08 + u * (roof_join + t * WING_RISE / slope + 7.08),
            side * WING_EAVE_DEPTH * (1 - t), EAVE + t * WING_RISE
        ), (0,), 11, 29)
        # Exposed rafter feet along the two gable ends.
        for i in range(1, 8):
            t = i / 8
            x = edge_x + (CENTER - edge_x) * t
            z = EAVE + (CROSS_RIDGE - EAVE) * t
            for y in (-GABLE_DEPTH, GABLE_DEPTH):
                bar("grey-trim", (x, y, z - 0.16), (x, math.copysign(GABLE_EDGE - 0.04, y), z - 0.16),
                    0.075)
    ridge((CENTER, -GABLE_EDGE, CROSS_RIDGE + 0.04),
          (CENTER, GABLE_EDGE, CROSS_RIDGE + 0.04), True, 0.085)
    ridge((-7.08, 0, EAVE + WING_RISE + 0.035),
          (roof_join + WING_RISE / slope, 0, EAVE + WING_RISE + 0.035), False, 0.075)
    for x in (LEFT + 0.08, JOIN - 0.10):
        y = -WING_DEPTH - 0.06
        pipe = [(x, y - 0.30, EAVE - 0.12), (x, y, 3.63),
                (x, y, FLOOR + 0.14), (x, y - 0.12, FLOOR + 0.08)]
        for start, end in zip(pipe, pipe[1:]):
            bar("lettering-and-drains", start, end, 0.082)


def build_stairs():
    half = 1.13
    for index in range(TREADS):
        start = STAIR_BOTTOM + STAIR_RUN * index / TREADS
        end = STAIR_BOTTOM + STAIR_RUN * (index + 1) / TREADS
        box("concrete", CENTER - half, CENTER + half, start, end, 0, FLOOR * (index + 1) / TREADS)
    top = STAIR_BOTTOM + STAIR_RUN
    box("concrete", CENTER - half, CENTER + half, top, -GABLE_DEPTH, 0, FLOOR)
    for x in (CENTER - half, CENTER + half):
        stations = [(STAIR_BOTTOM + 0.07, FLOOR / TREADS, 0.0),
                    (STAIR_BOTTOM + STAIR_RUN / 2, FLOOR * 4 / TREADS, 0.47),
                    (top, FLOOR, 0.96), (top + 0.60, FLOOR, 0.96)]
        for y, base, rail in stations:
            box("rail-timber", x - 0.063, x + 0.063, y - 0.06, y + 0.06, base - 0.06, rail + 1.02)
        for (y0, _, z0), (y1, _, z1) in zip(stations, stations[1:]):
            for rail_height in (0.49, 0.91):
                bar("rail-timber", (x, y0, z0 + rail_height), (x, y1, z1 + rail_height), 0.09, 0.10)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    build_shell()
    build_roof()
    build_stairs()
    for name, (vertices, faces) in geometry.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        topology = bmesh.new()
        topology.from_mesh(data)
        bmesh.ops.recalc_face_normals(topology, faces=list(topology.faces))
        topology.to_mesh(data)
        topology.free()
        data.update()
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        material = bpy.data.materials.new(name)
        material.diffuse_color = (*PALETTE[name], 1)
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = material.diffuse_color
        shader.inputs["Roughness"].default_value = 0.34 if name == "glazing" else 0.83
        data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(MODEL), export_format="GLB", export_yup=True,
                              export_cameras=False, export_lights=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(MODEL))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def height(x, y):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, y, 12), (0, 0, -1))
        assert hit, (x, y)
        return point.z

    # Sample both roof axes after export, including the lower roof on either side of its ridge.
    assert height(CENTER, -2.9) > 6.5
    assert height(CENTER, 2.9) > 6.5
    assert 5.12 < height(-3, 0) < 5.29
    for y in (-2.6, 2.6):
        assert 4.18 < height(-3, y) < 4.39
    for index in range(TREADS):
        y = STAIR_BOTTOM + STAIR_RUN * (index + 0.5) / TREADS
        assert abs(height(CENTER, y) - FLOOR * (index + 1) / TREADS) < 0.001
    # A horizontal ray through the slab band finds the projecting center, then the wings.
    for x, reach in ((CENTER, 0.72), (CENTER - 1.9, 0.42), (CENTER + 1.9, 0.42)):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -9, 4.10), (0, 1, 0))
        assert hit and abs(point.y - (-GABLE_DEPTH - reach)) < 0.001, point
    print("Reimport passed roof ridge, eave, stair tread and three canopy projection checks.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 22
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Soft daylight")
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.48, 0.56, 0.68, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.46
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    scene.collection.objects.link(sun)
    sun.rotation_euler = (0.68, 0.36, 0.0)
    sun.data.energy = 2.1
    sun.data.angle = math.radians(7)
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    scene.render.resolution_x, scene.render.resolution_y = 1100, 760
    scene.render.resolution_percentage = 100
    cam = bpy.data.objects.new("Review", bpy.data.cameras.new("Review"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    for label, position, target, lens in (
        ("forecourt", (6.8, -22, 5.3), (0, -0.8, 2.86), 43),
        ("canopy", (9.6, -10.9, 4.9), (3.40, -3.0, 4.18), 55),
        ("platform-side", (-5.0, 20.0, 5.2), (0, 0.8, 3.10), 39),
    ):
        cam.location = position
        cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

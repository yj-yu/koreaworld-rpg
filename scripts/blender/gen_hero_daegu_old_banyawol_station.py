"""Original exterior of the relocated Banyawol Station. Blender -b -P this file."""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "daegu-old-banyawol-station"
MODEL = ROOT / "public/models/heroes" / (ASSET + ".glb")
REVIEW = ROOT / "audit/regional-landmarks"
MATERIALS = {
    "plaster": (0.76, 0.75, 0.68),
    "base": (0.30, 0.31, 0.34),
    "roof-tile": (0.105, 0.19, 0.096),
    "ridge-clay": (0.44, 0.13, 0.058),
    "painted-metal": (0.12, 0.28, 0.38),
    "woodwork": (0.48, 0.49, 0.45),
    "dark-glazing": (0.079, 0.133, 0.13),
}
geometry = {name: ([], []) for name in MATERIALS}


def mesh(material, points, polygons):
    vertices, faces = geometry[material]
    offset = len(vertices)
    vertices.extend(points)
    faces.extend(tuple(offset + i for i in face) for face in polygons)


def box(material, x0, x1, y0, y1, z0, z1):
    if x1 <= x0 or y1 <= y0 or z1 <= z0:
        return
    mesh(material, [(x, y, z) for z in (z0, z1)
                    for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))],
         [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
          (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


def panel(material, points, thickness):
    # Callers supply the surface counterclockwise as seen from above.
    count = len(points)
    mesh(material, [(x, y, z - thickness) for x, y, z in points] + points,
         [tuple(reversed(range(count))), tuple(range(count, count * 2))] +
         [(i, (i+1) % count, (i+1) % count + count, i + count) for i in range(count)])


def roof_skin(outline, fn, tiles):
    points = [(x, y, fn(x, y)) for x, y in outline]
    panel("roof-tile", points, 0.10)
    for x, y, dx, dy, across_x in tiles:
        # A small rolled profile along each tile's downslope length.
        points = []
        for t, height in ((0, 0.008), (0.28, 0.044), (0.55, 0.029), (1, 0.008)):
            for s, lap in ((0, 0.025), (1, 0.004)):
                px = x + dx * (s if across_x else t)
                py = y + dy * (t if across_x else s)
                points.append((px, py, fn(px, py) + height + lap))
        faces = [(i, i+2, i+3, i+1) for i in (0, 2, 4)]
        if across_x:
            faces = [face[::-1] for face in faces]
        mesh("roof-tile", points, faces)


# The 16.4 x 7.1 m wall envelope is an estimate from the 117 m² record
# and the relative proportions in the elevations. Blender -Y faces the plaza.
LEFT, RIGHT = -8.20, 8.20
FRONT, REAR = -3.55, 3.55
CROSS, GABLE_EDGE, APEX = 4.55, 4.66, 8.20
MAIN_EAVE, MAIN_RIDGE = 3.87, 5.45
FRONT_OPENINGS = [
    (-7.32, -6.03, 0.93, 2.93, 2, 3),
    (-4.08, -0.31, 0.93, 2.93, 4, 3),
    (1.84, 3.81, 0.12, 2.77, 2, 1),
    (5.17, 6.00, 1.00, 2.76, 2, 2),
    (6.23, 7.06, 1.00, 2.76, 2, 2),
    (3.05, 5.94, 3.91, 4.64, 6, 1),
]
REAR_OPENINGS = [
    (-5.50, -2.92, 1.00, 2.09, 3, 2),
    (1.48, 2.71, 0.12, 2.04, 2, 1),
    (3.00, 5.13, 0.89, 2.04, 4, 2),
    (5.36, 6.76, 0.12, 2.04, 2, 2),
]


def facade(y, low, high, openings, outward):
    outer, inner = y, y - 0.19 * outward

    def surface(material, x0, x1, z0, z1, depth0=0, depth1=0):
        limits = sorted((outer + depth0 * outward, inner + depth1 * outward))
        box(material, x0, x1, *limits, z0, z1)

    stops = sorted({low, 0.90, high, *(x for a, b, *_ in openings for x in (a, b))})
    for x0, x1 in zip(stops, stops[1:]):
        x = (x0 + x1) / 2
        top = GABLE_EDGE if x >= 0.90 else MAIN_EAVE
        holes = sorted((z0, z1) for a, b, z0, z1, *_ in openings if a < x < b)
        floor = 0
        for z0, z1 in holes + [(top, top)]:
            surface("base", x0, x1, floor, min(z0, 0.57))
            surface("plaster", x0, x1, max(0.57, floor), z0)
            floor = z1
    for x0, x1, z0, z1, cols, rows in openings:
        face = y + outward * 0.018
        recess = y - outward * 0.145

        def trim(material, a, b, bottom, top, near=face, far=recess):
            box(material, a, b, *sorted((near, far)), bottom, top)

        border = 0.065
        trim("woodwork", x0, x0 + border, z0, z1)
        trim("woodwork", x1 - border, x1, z0, z1)
        trim("woodwork", x0 + border, x1 - border, z0, z0 + border)
        trim("woodwork", x0 + border, x1 - border, z1 - border, z1)
        for i in range(1, cols):
            x = x0 + (x1-x0) * i / cols
            trim("woodwork", x - 0.026, x + 0.026, z0 + border, z1 - border)
        for i in range(1, rows):
            h = z0 + (z1-z0) * ((0.23, 0.76)[i - 1] if rows == 3 else i / rows)
            trim("woodwork", x0 + border, x1 - border, h - 0.025, h + 0.025,
                 face - outward * 0.006, recess)
        trim("dark-glazing", x0 + border, x1 - border, z0 + border, z1 - border,
             recess, recess - outward * 0.018)


def gable(y, outward):
    x0, x1 = 0.90, RIGHT
    lo, hi = sorted((y, y - outward * 0.17))
    mesh("plaster", [(x, level, z) for level in (lo, hi) for x, z in
                     ((x0, GABLE_EDGE), (CROSS, APEX - 0.17), (x1, GABLE_EDGE))],
         [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)])
    a, b = sorted((y, y + outward * 0.043))
    for x in (1.79, 2.70, 3.63, 5.48, 6.40, 7.31):
        top = APEX - 0.32 - abs(x - CROSS) * 0.92
        box("woodwork", x - 0.030, x + 0.030, a, b, GABLE_EDGE, top)
    a, b = sorted((y + outward * 0.044, y + outward * 0.095))
    box("woodwork", CROSS - 0.28, CROSS + 0.28, a, b, 6.80, 7.52)
    box("dark-glazing", CROSS - 0.21, CROSS + 0.21, b if outward > 0 else a - 0.012,
        b + 0.012 if outward > 0 else a, 6.88, 7.43)
    a, b = sorted((y + outward * 0.106, y + outward * 0.142))
    for row in range(8):
        h = 6.91 + row * 0.069
        box("woodwork", CROSS - 0.235, CROSS + 0.235, a, b, h, h + 0.024)


def roofs():
    eave_x, eave_y = -8.65, 4.02
    hip = -7.18
    pitch = (MAIN_RIDGE - MAIN_EAVE) / eave_y

    def main_height(x, y):
        return min(MAIN_RIDGE - pitch * abs(y),
                   MAIN_EAVE + (MAIN_RIDGE - MAIN_EAVE) * (x - eave_x) / (hip - eave_x))

    for y0, y1 in ((-eave_y, 0), (0, eave_y)):
        tiles = []
        for i in range(16):
            y = y0 + 0.25 * i
            for j in range(40):
                x = eave_x + 0.29 * j + (i % 2) * 0.145
                if x + 0.27 < 2.9:
                    tiles.append((x, y, 0.27, 0.227, False))
        left0 = eave_x if y0 < 0 else hip
        left1 = eave_x if y1 > 0 else hip
        roof_skin([(left0, y0), (2.9, y0), (2.9, y1), (left1, y1)], main_height, tiles)
        # The triangular hip changes pitch at the diagonal, independently of tile rows.
        root = (eave_x, y0 if y0 < 0 else y1)
        tip = (hip, 0)
        panel("roof-tile", [(x, y, main_height(x, y)) for x, y in
                            ([root, tip, (eave_x, 0)] if y0 < 0 else [(eave_x, 0), tip, root])], 0.095)
    box("ridge-clay", hip, 2.9, -0.085, 0.085, MAIN_RIDGE, MAIN_RIDGE + 0.11)
    for y in (-eave_y, eave_y):
        box("painted-metal", eave_x, 1.78, y - 0.043, y + 0.043, 3.74, 3.91)

    left_edge, right_edge, front, rear = 0.55, 8.58, -3.89, 3.87
    for a, b in ((left_edge, CROSS), (CROSS, right_edge)):
        def cross_height(x, y):
            return APEX - (APEX - GABLE_EDGE) * abs(x - CROSS) / (CROSS - left_edge)

        tiles = [(a + 0.245 * i, front + 0.28 * j + (i % 2) * 0.14,
                  0.225, 0.26, True) for i in range(16) for j in range(28)
                 if front + 0.28 * j + (i % 2) * 0.14 + 0.26 < rear]
        roof_skin([(a, front), (b, front), (b, rear), (a, rear)], cross_height, tiles)
        for y, extend in ((front, -0.045), (rear, 0.045)):
            lo, hi = sorted((y, y + extend))
            panel("painted-metal", [(x, t, cross_height(x, t) + 0.039)
                                     for x, t in ((a, lo), (b, lo), (b, hi), (a, hi))], 0.19)
    box("ridge-clay", CROSS - 0.075, CROSS + 0.075, front, rear, APEX, APEX + 0.135)
    box("ridge-clay", CROSS - 0.095, CROSS + 0.095, front, front + 0.13, APEX, APEX + 0.22)
    box("plaster", 0.51, 0.95, 0.15, 0.59, 4.75, 6.14)
    box("woodwork", 0.48, 0.98, 0.12, 0.62, 6.14, 6.23)


def canopy(y, direction, a, b, depth, high, drop):
    end = y + direction * depth
    lo, hi = sorted((y, end))

    def roof_height(t):
        return high - drop * abs(t - y) / depth

    panel("painted-metal", [(x, t, roof_height(t)) for x, t in
                             ((a, lo), (b, lo), (b, hi), (a, hi))], 0.09)
    box("painted-metal", a, b, end - 0.035, end + 0.035,
        high - drop - 0.12, high - drop + 0.015)
    for x in (a + 0.30, (a + b) / 2, b - 0.34):
        tip = y + direction * (depth - 0.12)
        near = high - 0.10
        far = roof_height(tip) - 0.10
        points = [(side, t, z) for side in (x - 0.036, x + 0.036)
                  for t, z in ((y, near), (tip, far), (tip, far - 0.08), (y, near - 0.40))]
        faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                 (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        mesh("woodwork", points, faces if direction > 0 else [face[::-1] for face in faces])


def build():
    facade(FRONT, LEFT, RIGHT, FRONT_OPENINGS, -1)
    facade(REAR, LEFT, RIGHT, REAR_OPENINGS, 1)
    for a, b, top in ((LEFT, LEFT + 0.19, MAIN_EAVE), (RIGHT - 0.19, RIGHT, GABLE_EDGE)):
        box("base", a, b, FRONT + 0.19, REAR - 0.19, 0, 0.57)
        box("plaster", a, b, FRONT + 0.19, REAR - 0.19, 0.57, top)
    gable(FRONT, -1)
    gable(REAR, 1)
    roofs()
    canopy(FRONT, -1, 1.38, 8.14, 0.64, 3.21, 0.09)
    canopy(REAR, 1, 0.91, 7.92, 0.99, 3.03, 0.26)
    box("base", 1.69, 3.98, -4.07, FRONT, 0, 0.12)
    box("plaster", 3.49, 5.61, FRONT - 0.105, FRONT - 0.035, 5.88, 6.68)
    for x in (-7.86, 0.06):
        box("painted-metal", x - 0.036, x + 0.036, FRONT - 0.12, FRONT - 0.045, 0.35, 3.84)


def export():
    for name, (vertices, faces) in geometry.items():
        material = bpy.data.materials.new(name)
        material.diffuse_color = (*MATERIALS[name], 1)
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = material.diffuse_color
        shader.inputs["Roughness"].default_value = 0.46 if name == "dark-glazing" else 0.82
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        data.update()
        obj = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(obj)
        data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(MODEL), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(MODEL))
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Review world")
    world.use_nodes = True
    world.node_tree.nodes.get("Background").inputs[0].default_value = (0.22, 0.28, 0.36, 1)
    world.node_tree.nodes.get("Background").inputs[1].default_value = 0.65
    scene.world = world
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    bpy.ops.object.light_add(type="AREA", location=(-7, -12, 15))
    light = bpy.context.object
    light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 2300
    light.data.shape = "DISK"
    light.data.size = 13
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.camera.data.type = "ORTHO"
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 620
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, scale in (
        ("plaza", (-1.4, -27, 4.7), (0, 0, 4.1), 21),
        ("gable-and-awning", (-3.5, -13.8, 4.2), (3.7, -3.2, 4.7), 12.4),
    ):
        camera = scene.camera
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(REVIEW / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    export()
    if "--review" in sys.argv:
        review()

"""Build the Auraji station house from original geometry in meters."""
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jeongseon-auraji-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

LENGTH, DEPTH = 22.14, 8.72
EAVE, RIDGE = 3.08, 4.50
PLASTER = (.66, .65, .57)
SOFFIT = (.73, .72, .65)
BASE = (.37, .37, .34)
PANEL = (.54, .53, .48)
AQUA = (.28, .56, .51)
TIMBER = (.15, .085, .050)
FASCIA = (.105, .082, .065)
FRAME = (.68, .70, .65)
GLASS = (.035, .105, .104)
POST = (.57, .55, .39)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vertices, faces, colors = [], [], []
    rng = Random(47286)

    def prism(points, offset, color):
        start = len(vertices)
        count = len(points)
        vertices.extend(points)
        vertices.extend(tuple(a + b for a, b in zip(p, offset)) for p in points)
        colors.extend([(*color, 1.)] * (count * 2))
        faces.extend([tuple(start + i for i in reversed(range(count))),
                      tuple(start + count + i for i in range(count))])
        for i in range(count):
            j = (i + 1) % count
            faces.append((start + i, start + j, start + count + j, start + count + i))

    def box(x0, x1, y0, y1, z0, z1, color):
        prism([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)],
              (0, 0, z1 - z0), color)

    half_length, half_depth = LENGTH / 2, DEPTH / 2
    box(-half_length, half_length, -half_depth, half_depth, 0, .24, BASE)

    def facade(side, openings):
        def strip(x0, x1, z0, z1, color, setback=0, thickness=.14):
            y0, y1 = sorted((side * (half_depth - setback),
                             side * (half_depth - setback - thickness)))
            box(x0, x1, y0, y1, z0, z1, color)

        previous = -half_length
        for x, width, sill, head, door in openings:
            left, right = x - width / 2, x + width / 2
            strip(previous, left, .24, EAVE, PLASTER)
            if sill > .24:
                strip(left, right, .24, sill, PLASTER)
            strip(left, right, head, EAVE, PLASTER)
            strip(left, right, sill, head, GLASS, .09, .03)
            for bar in (left + .035, right - .035, x) if width > 1.3 else (left + .035, right - .035):
                strip(bar - .029, bar + .029, sill, head, FRAME, .035, .06)
            for z in (sill, head - .055):
                strip(left, right, z, z + .055, FRAME, .035, .06)
            if not door:
                strip(left - .06, right + .06, sill - .07, sill, FRAME, -.075, .14)
            else:
                strip(left + .12, right - .12, 1.18, 1.21, FRAME, .015, .04)
            previous = right
        strip(previous, half_length, .24, EAVE, PLASTER)
        for index in range(39):
            left = -half_length + index * LENGTH / 39
            right = left + LENGTH / 39
            if any(sill < .62 and left < x + width / 2 and right > x - width / 2
                   for x, width, sill, _, _ in openings):
                continue
            strip(left + .012, right - .012, .25, .62, PANEL, -.026, .037)

    facade(-1, [
        (-9.24, .95, .24, 2.26, True), (-5.05, 1.65, 1.12, 2.59, False),
        (-1.86, .65, 1.08, 2.62, False), (0, 1.63, .24, 2.28, True),
        (1.86, .65, 1.08, 2.62, False), (4.25, 1.45, 1.13, 2.54, False),
        (7.40, 1.36, .24, 2.22, True),
    ])
    box(-9.67, -8.81, -4.41, -4.39, .27, 2.23, AQUA)
    for y0, y1, z0, z1 in (
        (-5.03, -4.82, 2.29, 2.45), (-4.82, -4.59, 2.45, 2.50),
        (-4.59, -4.36, 2.50, 2.52),
    ):
        prism([(-10.07, y0, z0), (-8.40, y0, z0), (-8.40, y1, z1),
               (-10.07, y1, z1)], (0, 0, -.034), AQUA)
    facade(1, [
        (-6.72, 1.30, 1.13, 2.47, False), (-3.46, .63, 1.70, 2.38, False),
        (-1.65, .65, 1.02, 2.56, False), (0, 1.53, .24, 2.27, True),
        (1.65, .65, 1.02, 2.56, False), (6.3, 1.30, 1.10, 2.47, False),
    ])
    for side in (-1, 1):
        end = side * half_length
        left, right = sorted((end, end - side * .16))
        box(left, right, -half_depth, half_depth, .24, EAVE, PLASTER)
        prism([(end, -half_depth, EAVE), (end, half_depth, EAVE),
               (end, 0, RIDGE - .11)], (-side * .16, 0, 0), PLASTER)

    def roof(horizontal, half_span, run_min, run_max, ridge, slope, trim=None,
             pitches=(-1, 1), cross_offset=0):
        def p(run, cross, height):
            cross += cross_offset
            return (run, cross, height) if horizontal else (cross, run, height)

        def surface(run0, run1, near, far, sign, lift, depth, color):
            corners = [p(run0, sign * near, ridge - slope * near + lift),
                       p(run1, sign * near, ridge - slope * near + lift),
                       p(run1, sign * far, ridge - slope * far + lift),
                       p(run0, sign * far, ridge - slope * far + lift)]
            if depth:
                prism(corners, (0, 0, -depth), color)
            else:
                if (sign > 0) != horizontal:
                    corners.reverse()
                faces.append(tuple(range(len(vertices), len(vertices) + 4)))
                vertices.extend(corners)
                colors.extend([(*color, 1.)] * 4)

        for sign in pitches:
            surface(run_min, run_max, 0, half_span, sign, 0, .14, FASCIA)
            rows = round(half_span / .21)
            cols = round((run_max - run_min) / .34)
            for row in range(rows):
                near, far = row * half_span / rows, (row + 1) * half_span / rows
                # Leave the hidden overlap to the continuous roof deck.
                for col in range(cols):
                    a = run_min + (col + .5 * (row % 2)) * (run_max - run_min) / cols
                    b = min(a + (run_max - run_min) / cols, run_max)
                    if trim and trim((a + b) / 2, (near + far) / 2):
                        continue
                    tone = rng.uniform(.105, .244)
                    surface(a, b - .011, near, far, sign, .017, 0,
                            (tone, tone * .92, tone * .79))
            for end in (run_min, run_max - .09):
                surface(end, end + .09, 0, half_span, sign, .035, .19, FASCIA)

    main_span = 4.78
    roof(True, main_span, -11.50, 11.50, RIDGE, .30,
         trim=lambda run, step: abs(run) < .55 * step)
    cross_span = 2.92
    roof(False, cross_span, -5.03, 4.85, 4.62, .52,
         trim=lambda run, step: abs(run) < 1.73 * step - .4)

    # Pale horizontal soffit closes each gable base above the central doors.
    for side in (-1, 1):
        face = side * (half_depth + .15)
        prism([(-cross_span, face, EAVE), (cross_span, face, EAVE),
               (0, face, 4.52)], (0, -side * .19, 0), PLASTER)
        lip = side * (5.01 if side < 0 else 4.83)
        y0, y1 = sorted((side * (half_depth - .12), lip))
        box(-cross_span, cross_span, y0, y1, EAVE - .12, EAVE, SOFFIT)
        # The station plaque sits on a stack of dark horizontal round timbers.
        for index in range(7):
            z = 3.35 + index * .079
            center = face + side * .07
            prism([(-1.04, center + dy, z + dz) for dy, dz in
                   ((-.035, -.039), (.035, -.039), (.064, 0),
                    (.035, .039), (-.035, .039), (-.064, 0))],
                  (2.08, 0, 0), TIMBER)
        y0, y1 = sorted((face + side * .09, face + side * .155))
        box(-.73, .73, y0, y1, 3.48, 3.78, (.27, .15, .085))

    for side in (-1, 1):
        for left, right in ((-11.45, -2.99), (2.99, 11.45)):
            y0, y1 = sorted((side * 4.74, side * 4.83))
            box(left, right, y0, y1, 2.94, 3.02, FASCIA)
        for x in (-2.97, 2.97):
            y0, y1 = sorted((side * 4.39, side * 4.47))
            box(x - .033, x + .033, y0, y1, .23, 2.89, FASCIA)
            prism([(x - .035, side * 4.44, 2.77), (x + .035, side * 4.44, 2.77),
                   (x + .035, side * 4.77, 2.95), (x - .035, side * 4.77, 2.95)],
                  (0, 0, .08), FASCIA)

    # On the trackside, the low secondary roof hides the gable's base in a head-on view.
    roof(True, 1.56, -3.53, 3.53, 3.11, .24, pitches=(1,), cross_offset=half_depth)
    for x in (-2.68, 0, 2.68):
        box(x - .048, x + .048, 5.62, 5.72, .10, 2.73, POST)
    box(-3.48, 3.48, 5.61, 5.75, 2.67, 2.80, POST)
    box(-3.53, 3.53, half_depth, 5.85, 0, .10, BASE)
    box(-1.0, 1.0, -4.87, -half_depth, 0, .12, BASE)
    box(-.94, .94, -4.68, -half_depth, .12, .24, BASE)

    mesh = bpy.data.meshes.new("Station house surfaces")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("Auraji station house", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    paint = mesh.color_attributes.new(name="Surface color", type="BYTE_COLOR", domain="POINT")
    for item, color in zip(paint.data, colors):
        item.color = color
    material = bpy.data.materials.new("Exterior surfaces")
    material.use_nodes = True
    tree = material.node_tree
    vertex_color = tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = paint.name
    shader = tree.nodes.get("Principled BSDF")
    tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = .82
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    obj, = [item for item in scene.objects if item.type == "MESH"]
    assert abs(min((obj.matrix_world @ Vector(corner)).z for corner in obj.bound_box)) < 1e-5

    def ray(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, origin, direction)
        assert hit, origin
        return point

    for x in (-9, 9):
        assert 4.48 < ray((x, 0, 7), (0, 0, -1)).z < 4.56
        assert 3.22 < ray((x, 4, 7), (0, 0, -1)).z < 3.36
    for y in (-4.85, 4.70):
        assert 4.60 < ray((0, y, 7), (0, 0, -1)).z < 4.67
    for x in (-2.68, 0, 2.68):
        assert abs(ray((x, 6.3, 1.25), (0, -1, 0)).y - 5.72) < .01
    assert ray((1.0, 6.3, 1.25), (0, -1, 0)).y < 4.40
    for x in (-2., 2.):
        assert abs(ray((x, -4.85, 2.73), (0, 0, 1)).z - 2.96) < .01
    for index in range(7):
        z = 3.35 + index * .079
        crest = ray((.88, -5.35, z), (0, 1, 0)).y
        joint = ray((.88, -5.35, z + .038), (0, 1, 0)).y
        assert joint - crest > .018
    print("PASS: grounded base, main and cross ridges, gable soffit, stacked plaque and open canopy")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.60, .68, .78, 1)
    background.inputs[1].default_value = .65
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = 1200, 710
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, scale in (
        ("forecourt", (8, -31, 3.1), (0, -.25, 2.2), 26),
        ("trackside", (-8, 30, 3.1), (0, .7, 2.2), 26),
        ("entry-soffit", (1, -14, 2.4), (0, -4.5, 3.16), 8),
    ):
        sun.rotation_euler = Vector((-4, -position[1], -23)).to_track_quat("-Z", "Y").to_euler()
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

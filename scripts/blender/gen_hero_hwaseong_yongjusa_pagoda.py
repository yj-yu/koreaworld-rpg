"""Build the relocated Yongjusa pagoda. Pass -- --review to check the exported mesh."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "hwaseong-yongjusa-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"

HEIGHT = 4.50
BASE_SPAN = 1.66
# Body base, soffit start, roof seat, body width, eave width, corner lift.
STORIES = (
    (1.35, 1.81, 2.15, .72, 1.25, .033),
    (2.15, 2.35, 2.67, .62, 1.11, .038),
    (2.67, 2.88, 3.17, .55, 1.01, .037),
    (3.17, 3.35, 3.64, .49, .86, .031),
    (3.64, 3.87, 4.08, .43, .70, .022),
)
STEPS = (.60, .68, .76, .84)
STEP_HEIGHT = .028
PANEL_CENTERS = (-.47, 0, .47)


def side_point(side, along, outward, z):
    x, y = ((along, -outward), (outward, along),
            (-along, outward), (-outward, -along))[side]
    return x, y, z


def solid(name, rings):
    size = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(size)))]
    for start in range(0, len(vertices) - size, size):
        for i in range(size):
            a = start + i
            b = start + (i + 1) % size
            faces.append((a, b, b + size, a + size))
    faces.append(tuple(range(len(vertices) - size, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def square_stone(name, profiles, samples=(-1, -.90, -.77, -.55, 0, .55, .77, .90), recess=None):
    # Rings run counterclockwise in Blender's horizontal XY plane.
    return solid(name, [
        [side_point(side, t * span / 2,
                    span / 2 - (recess(t * span / 2, z) if recess else 0),
                    z + lift * t**6)
         for side in range(4) for t in samples]
        for z, span, lift in profiles
    ])


def lower_pedestal():
    # The upper rings follow the lobed panel crowns so the bevel stays continuous.
    def face_vertex(side, t, course):
        x = t * BASE_SPAN / 2
        u = min(abs(x - center) for center in PANEL_CENTERS) / .183
        crown = .226 + .059 * max(0, 1 - u**2) + .012 * cos(3 * pi * min(u, 1))
        depth = .028 * max(0, min(1, (1 - u) / .17))
        z, inset = (
            (0, .0275), (.025, 0), (.062, 0), (.088, depth),
            (crown - .023, depth), (crown, 0), (.36, 0), (.41, .0275),
        )[course]
        return side_point(side, x - t * .0275 if course in (0, 7) else x,
                          BASE_SPAN / 2 - inset, z)

    return solid("Lower pedestal with three recessed panels", [
        [face_vertex(side, i / 56, course) for side in range(4) for i in range(-56, 56)]
        for course in range(8)
    ])


def pedestal():
    footing = lower_pedestal()
    square_stone("Pedestal shaft", ((.409, 1.20, 0), (.44, 1.22, 0), (1.07, 1.16, 0)))
    square_stone("Pedestal cap", (
        (1.068, 1.17, 0), (1.145, 1.37, 0), (1.18, 1.47, 0),
        (1.25, 1.44, 0), (1.325, .83, 0), (1.353, .79, 0),
    ))
    return footing


def raised_detail(name, side, outline, depth, projection):
    # The outer loop is smaller, forming a worn bevel around the raised stone.
    cx = sum(x for x, _ in outline) / len(outline)
    cz = sum(z for _, z in outline) / len(outline)
    solid(name, [[side_point(side, cx + scale * (x - cx), outward, cz + scale * (z - cz))
                  for x, z in outline]
                 for outward, scale in ((depth, 1), (depth + projection, .88))])


def body(level, bottom, top, width):
    square_stone(f"Body stone {level}", (
        (bottom - .004, width * .98, 0), (bottom + .015, width, 0),
        (top - .018, width, 0), (top + .003, width * .984, 0),
    ), recess=lambda x, _: .014 * max(0, min(1, (.41 - abs(x / width)) / .065)))
    if level == 1:
        for side in (0, 2):
            raised_detail("Carved door leaf", side,
                          ((-.158, 1.39), (.158, 1.39), (.158, 1.76), (-.158, 1.76)),
                          width / 2 - .018, .018)
            raised_detail("Raised lock", side,
                          ((-.050, 1.53), (.050, 1.53), (.050, 1.59), (-.050, 1.59)),
                          width / 2 - .005, .019)


def roof(level, z, seat, span, lift):
    courses = STEPS if level <= 3 else (STEPS[1:] if level == 4 else ())
    profiles = []
    for i, fraction in enumerate(courses):
        course_z = z + i * STEP_HEIGHT
        profiles.extend(((course_z, span * fraction - .014, 0),
                         (course_z + .007, span * fraction, 0),
                         (course_z + STEP_HEIGHT, span * fraction, 0)))
    fascia = z + (len(courses) * STEP_HEIGHT if courses else .045)
    profiles.extend((
        (fascia, span * .97, lift * .72),
        (fascia + .016, span, lift),
        (fascia + .061, span * .987, lift * .93),
        (fascia + .100, span * .83, lift * .53),
        (seat, span * (.62 if level < 5 else .43), 0),
    ))
    if level == 5:
        profiles.insert(0, (z + .018, span * .64, 0))
    square_stone(f"Roof stone {level}", profiles)
    if level == 5:
        for side in range(4):
            for fraction in (-.39, -.26, -.13, 0, .13, .26, .39):
                x = span * fraction
                corner = abs(fraction) > .35
                width = .027 if corner else .015
                raised_detail("Carved rafter and corner block", side,
                              ((x - width, z + .006), (x + width, z + .006),
                               (x + width, fascia + .020), (x - width, fascia + .020)),
                              span * .32 - .016, .096 if corner else .075)


def build():
    footing = pedestal()
    # Only the face identified as the museum-path face carries the tablet.
    raised_detail("Pedestal tablet", 1, (
        (-.13, .51), (.13, .51), (.13, .93), (.08, 1.00), (-.08, 1.00), (-.13, .93),
    ), .575, .033)
    for level, (bottom, z, seat, width, span, lift) in enumerate(STORIES, 1):
        body(level, bottom, z, width)
        roof(level, z, seat, span, lift)
    solid("Finial", [
        [(radius * cos(i * pi / 20), radius * sin(i * pi / 20), z)
         for i in range(40)]
        for z, radius in (
            (4.075, .137), (4.105, .143), (4.13, .132),
            (4.14, .151), (4.18, .162), (4.23, .156), (4.281, .121),
            (4.318, .064), (4.34, .094), (4.375, .118), (4.427, .108),
            (4.475, .068), (HEIGHT, .024),
        )
    ])

    granite = bpy.data.materials.new("Granite")
    granite.use_nodes = True
    nodes = granite.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Stone"
    granite.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    for obj in bpy.context.scene.objects:
        colors = obj.data.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
        crown = obj.name == "Finial"
        for vertex, color in zip(obj.data.vertices, colors.data):
            p = vertex.co
            tone = 1 + .19 * noise(p * 6) + .14 * noise(p * 29)
            rgb = (.36, .353, .31) if crown else (.43, .414, .374)
            color.color = tuple(channel * tone for channel in rgb) + (1,)
        obj.data.materials.append(granite)
        if crown:
            for polygon in obj.data.polygons:
                polygon.use_smooth = True

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    bpy.context.object.name = "Yongjusa five-story pagoda"


def verify(scene):
    points = [o.matrix_world @ v.co for o in scene.objects for v in o.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(min(p[axis] for p in points) + BASE_SPAN / 2) < .001
        assert abs(max(p[axis] for p in points) - BASE_SPAN / 2) < .001

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for side in range(4):
        direction = Vector(side_point(side, 0, -1, 0))

        def reach(z, offset=0):
            origin = Vector(side_point(side, offset, 3, z))
            hit, point, *_ = scene.ray_cast(depsgraph, origin, direction)
            assert hit, (side, z, offset)
            return -point.dot(direction)

        for center in PANEL_CENTERS:
            assert reach(.16, center + .21) - reach(.16, center) > .023
            assert reach(.32, center) - reach(.16, center) > .023
        for level, (_, z, _, _, span, _) in enumerate(STORIES, 1):
            courses = STEPS if level <= 3 else (STEPS[1:] if level == 4 else ())
            for i, fraction in enumerate(courses):
                assert abs(reach(z + i * STEP_HEIGHT + .015) - span * fraction / 2) < .002
            fascia = z + (len(courses) * STEP_HEIGHT if courses else .045)
            assert abs(reach(fascia + .036) - span / 2) < .006
        top_soffit = STORIES[-1][1] + .023
        assert reach(top_soffit) - reach(top_soffit, .065 * STORIES[-1][4]) > .020

    print("Reimport verified 4.50 m height, centered base, five eaves, "
          "stepped and carved soffits, and twelve recessed pedestal panels.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 680
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .30

    bpy.ops.object.light_add(type="AREA", location=(-4, -5, 5.5))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 2.1)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 780
    light.data.size = 3
    bpy.ops.object.light_add(type="AREA", location=(4, 1, 3.2))
    fill = bpy.context.object
    fill.rotation_euler = (Vector((0, 0, 2.1)) - fill.location).to_track_quat("-Z", "Y").to_euler()
    fill.data.energy = 280
    fill.data.size = 3
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (-2.7, -9, 1.85), (0, 0, 2.24), 5.12),
        ("pedestal", (-2.1, -6, 1.65), (0, 0, .72), 2.35),
        ("roof-soffits", (3.8, -8, 1.1), (0, 0, 3.14), 2.95),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

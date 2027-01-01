"""Build the Hagosari station house. Use --review to verify and render its GLB."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "samcheok-old-hagosari-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

RIDGE = 4.22
PITCH = .43
WING_START = 1.5
WING_EDGE = 3.6
BASE = .30
ORIGIN_X = .80
WHITE = (.71, .72, .68)
TRIM = (.59, .62, .59)
BLUE = (.027, .19, .33)
GLASS = (.040, .072, .085)
ROOF = (.095, .36, .49)
WALL_TOP = RIDGE - .065
CONCRETE = (.51, .49, .42)
vertices, faces, colors = [], [], []


def mesh_part(points, polygons, color):
    first = len(vertices)
    vertices.extend((x - ORIGIN_X, y, z) for x, y, z in points)
    faces.extend(tuple(first + i for i in face) for face in polygons)
    colors.extend([color] * len(points))


def prism(profile, offset, color):
    n = len(profile)
    tail = [tuple(a + b for a, b in zip(point, offset)) for point in profile]
    mesh_part(
        profile + tail,
        [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
        + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)],
        color,
    )


def box(x0, x1, y0, y1, z0, z1, color):
    prism([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)],
          (0, 0, z1 - z0), color)


def roof_height(x):
    return RIDGE - PITCH * abs(x)


def wall(start, end, openings=()):
    """Build lapped siding courses with cut openings and recessed joinery."""
    x0, y0 = start
    length = math.dist(start, end)
    dx, dy = (end[0] - x0) / length, (end[1] - y0) / length

    def top(u):
        return WALL_TOP - PITCH * abs(x0 + dx * u)

    def point(u, depth, z):
        return (x0 + dx * u + dy * depth, y0 + dy * u - dx * depth, z)

    def panel(u0, u1, z0, z1, back, front, tone):
        profile = [point(u0, back, z0), point(u1, back, z0),
                   point(u1, back, z1), point(u0, back, z1)]
        prism(profile, (dy * (front - back), -dx * (front - back), 0), tone)

    breaks = {0., length}
    for left, right, _, _, _ in openings:
        breaks.update((left, right))
    for course in range(25):
        bottom = BASE + course * .16
        upper = bottom + .16
        cuts = set(breaks)
        if dx:
            cuts.update(u for x in (0., *(sign * (WALL_TOP - z) / PITCH
                                            for z in (bottom, upper)
                                            for sign in (-1, 1)))
                        if 0 < (u := (x - x0) / dx) < length)
        cuts = sorted(cuts)
        shade = 1 + .037 * math.sin(course * 2.9 + x0 - y0)
        tone = tuple(channel * shade for channel in WHITE)
        for left, right in zip(cuts, cuts[1:]):
            if top((left + right) / 2) <= bottom + 1e-6:
                continue
            low = min(upper, top(left))
            high = min(upper, top(right))
            if any(a <= left and right <= b and base <= bottom + 1e-6
                   and upper <= cap + 1e-6 for a, b, base, cap, _ in openings):
                continue
            profile = [point(left, -.16, bottom), point(right, -.16, bottom),
                       point(right, -.16, high), point(left, -.16, low)]
            # Each beveled course projects along its bottom edge.
            profile += [point(left, .019, bottom), point(right, .019, bottom),
                        point(right, -.009, high), point(left, -.009, low)]
            mesh_part(profile, ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                                (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)), tone)

    for left, right, low, high, kind in openings:
        is_door = kind.startswith("door")
        leaves = 2 if kind == "door-pair" else 1
        sill = low + (high - low) * .53 if is_door else low + .055
        panel(left, right, low, high, -.14, -.087, BLUE)
        panel(left + .055, right - .055, sill, high - .055, -.087, -.074, GLASS)
        for u in (left, right - .055):
            panel(u, u + .055, low, high, -.080, .028, BLUE)
        for z in (low, high - .055):
            panel(left, right, z, z + .055, -.080, .028, BLUE)
        if is_door:
            for z in (low + .14, low + .42, low + .70, sill - .04):
                panel(left, right, z, z + .04, -.087, -.035, BLUE)
        else:
            for f in (.33, .66):
                z = low + f * (high - low)
                panel(left, right, z, z + .028, -.075, -.023, BLUE)
        if leaves == 2 or not is_door:
            mid = (left + right) / 2
            panel(mid - .025, mid + .025, low, high, -.080, -.018, BLUE)


def roof_strip(x0, x1, y0, y1, height, tone=ROOF):
    """Run the shallow sheet ribs down the slope at a consistent pitch."""
    segments = math.ceil((y1 - y0) / .096)
    sections = [(y0, 0.)]
    for i in range(segments):
        pitch = (y1 - y0) / segments
        y = y0 + i * pitch
        sections.extend((y + pitch * f, h) for f, h in ((.38, 0.), (.48, .014), (.63, 0.), (1., 0.)))
    points = [(x, y, height(x) + bump) for y, bump in sections for x in (x0, x1)]
    mesh_part(points, [(i, i + 1, i + 3, i + 2) for i in range(0, len(points) - 2, 2)], tone)
    prism([(x0, y0, height(x0) - .075), (x1, y0, height(x1) - .075),
           (x1, y0, height(x1) - .002), (x0, y0, height(x0) - .002)], (0, y1 - y0, 0), TRIM)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"

    # L-shaped concrete plinth and wall footprint. Wall area is 8*4 + 2.5*1.6 m².
    outline = [(-2.18, -4.30), (2.18, -4.30), (2.18, 1.30),
               (3.78, 1.30), (3.78, 4.18), (-2.18, 4.18)]
    prism([(x, y, 0) for x, y in outline], (0, 0, BASE), CONCRETE)
    wall((-2., -4.), (2., -4.),
         ((1.50, 2.50, BASE, 2.38, "door"),))
    wall((2., -4.), (2., WING_START),
         ((1.21, 2.45, 1.26, 2.38, "window"), (3.48, 4.46, 1.42, 2.38, "window")))
    wall((2., WING_START), (WING_EDGE, WING_START),
         ((.29, 1.15, BASE, 2.38, "door"),))
    wall((WING_EDGE, WING_START), (WING_EDGE, 4.),
         ((.98, 1.60, 1.74, 2.38, "window"),))
    wall((WING_EDGE, 4.), (-2., 4.))
    wall((-2., 4.), (-2., -4.),
         ((.88, 1.55, 1.42, 2.22, "window"), (2.35, 3.72, BASE, 2.38, "door-pair"),
          (3.96, 5.25, 1.26, 2.54, "window")))

    # A single ridge. The rear-side bay extends the same roof pitch down to a lower eave.
    roof_strip(-2.62, 0., -4.45, 4.45, roof_height)
    roof_strip(0., 2.62, -4.45, 1.24, roof_height)
    roof_strip(0., 2.62, 1.24, 4.45, roof_height)
    roof_strip(2.62, 4.17, 1.24, 4.45, roof_height)
    for y0, y1, sections in ((-4.46, -4.33, (-2.62, 0., 2.62)),
                             (4.33, 4.46, (-2.62, 0., 4.17)),
                             (1.23, 1.35, (2.62, 4.17))):
        for x0, x1 in zip(sections, sections[1:]):
            prism([(x0, y0, roof_height(x0) - .17), (x1, y0, roof_height(x1) - .17),
                   (x1, y0, roof_height(x1) - .014), (x0, y0, roof_height(x0) - .014)],
                  (0, y1 - y0, 0), WHITE)
    for x in (-1.78, 0., 1.78):
        z = roof_height(x) - .21
        box(x - .075, x + .075, -4.51, -3.90, z, z + .16, TRIM)

    # The front canopy has daylight between its slanted brackets and the wall.
    prism([(-.96, -4.69, 2.53), (.96, -4.69, 2.53),
           (.96, -4.01, 2.66), (-.96, -4.01, 2.66)], (0, 0, .075), TRIM)
    box(.82, 1.17, -4.04, -4., .84, 1.04, (.21, .19, .14))
    for x in (-.71, .71):
        prism([(x, -4.04, 2.02), (x, -4.55, 2.53),
               (x, -4.45, 2.56), (x, -4.04, 2.15)], (.068, 0, 0), WHITE)

    geometry = bpy.data.meshes.new("Station geometry")
    geometry.from_pydata(vertices, [], faces)
    geometry.update()
    obj = bpy.data.objects.new("Hagosari station house", geometry)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    # Keep all surface colors in one primitive. Orient shells consistently for export.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    color = geometry.color_attributes.new(name="Surface color", type="BYTE_COLOR", domain="POINT")
    for sample, rgb in zip(color.data, colors):
        sample.color = (*rgb, 1.)
    material = bpy.data.materials.new("Paint timber glass and concrete")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = color.name
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .82
    material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    geometry.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    obj, = [item for item in scene.objects if item.type == "MESH"]

    def height(x, y):
        hit, location, *_ = scene.ray_cast(graph, (x - ORIGIN_X, y, 6), (0, 0, -1))
        return location.z if hit else None

    assert abs(min((obj.matrix_world @ Vector(p)).z for p in obj.bound_box)) < 1e-5
    for y in (-3., 0., 3.):
        for x in (-2.5, 0., 2.5):
            assert -.00001 <= height(x, y) - roof_height(x) < .015
    assert height(3.9, 0.) is None
    assert -.00001 <= height(3.9, 3.) - roof_height(3.9) < .015
    assert abs(height(0., -4.6) - 2.6222) < .005
    assert height(0., -4.8) is None
    for y in (-4.01, 1.51, 4.01):
        for x in (-1.8, 0., 1.8, 3.4):
            surface = height(x, y)
            assert surface is None or surface <= roof_height(x) + .015
    for x in (-.68, .74):
        hit, location, *_ = scene.ray_cast(graph, (x - ORIGIN_X, -5., 2.28), (0, 1, 0))
        assert hit and -4.4 < location.y < -4.15
    print("PASS: grounded plinth, continuous ridge, rear-only lower eave and two canopy brackets")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.25, .32, .42, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .55
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.data.energy = 2.0
    bpy.context.object.rotation_euler = Vector((-3., 4., -6.)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 760
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, scale in (
        ("approach", (11., -17., 12.), (0., 0., 1.95), 13.9),
        ("end-door", (-2.8, -15., 3.2), (-.8, -3.2, 2.10), 6.75),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

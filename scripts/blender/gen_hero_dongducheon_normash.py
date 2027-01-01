"""Build the relocated NORMASH memorial exterior. Blender -Y faces the entry."""

from math import ceil, cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, mesh, parts, tube

ASSET = "dongducheon-normash"
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
WIDTH, LENGTH = 7.20, 17.0
SILL, EAVE, RIDGE = 0.11, 2.60, 3.58
PITCH = (RIDGE - EAVE) / (WIDTH / 2)
FRONT_WINDOWS = [(-1.90, 1.17, 1.11, 0.97), (1.90, 1.17, 1.11, 0.97)]


def block(color, center, size, variation=0):
    box(ASSET, color, center, size, variation)


def facade(axis, sign, gable, openings):
    span = WIDTH if gable else LENGTH
    edge = (LENGTH if gable else WIDTH) * sign / 2

    def point(u, depth, height):
        return (u, edge + sign * depth, height) if axis == 0 else (edge + sign * depth, u, height)

    def panel(color, left, right, bottom, top, outer, thickness, variation=0):
        lo = min(top, RIDGE - abs(left) * PITCH) if gable else top
        hi = min(top, RIDGE - abs(right) * PITCH) if gable else top
        if min(lo, hi) <= bottom:
            return
        points = [point(u, depth, z) for depth in (outer-thickness, outer)
                  for u, z in ((left, bottom), (right, bottom), (right, hi), (left, lo))]
        faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                 (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if (axis == 0 and sign > 0) or (axis == 1 and sign < 0):
            faces = [tuple(reversed(face)) for face in faces]
        mesh(ASSET, color, points, faces, variation)

    # Split courses at the openings so the sash sits inside the siding plane.
    cuts = {-span/2, span/2, 0}
    boards = ceil(span / 0.19)
    for i in range(boards + 1):
        start = -span/2 + span*i/boards
        cuts.update((start, min(span/2, start + 0.052)))
    for center, bottom, width, height in openings:
        cuts.update((center-width/2, center+width/2))
    cuts = sorted(cuts)
    for left, right in zip(cuts, cuts[1:]):
        middle = (left + right)/2
        course = (middle+span/2)*boards/span
        lap = (course % 1)*span/boards < 0.052
        cutout = next((o for o in openings if abs(middle-o[0]) < o[2]/2), None)
        top = RIDGE if gable else EAVE
        sections = [(SILL, top)] if cutout is None else [
            (SILL, cutout[1]), (cutout[1]+cutout[3], top),
        ]
        for bottom, upper in sections:
            panel("lap" if lap else "timber", left, right, bottom, upper,
                  0.035 if lap else 0.005, 0.043 if lap else 0.12, 0.31)

    for center, bottom, width, height in openings:
        left, right = center-width/2, center+width/2
        top = bottom+height
        if bottom == SILL:
            panel("door", left, right, bottom, top, -0.012, 0.08)
            for i in range(1, 6):
                seam = left + i*width/6
                panel("lap", seam-0.009, seam+0.009, bottom, top, 0.006, 0.025)
            panel("hardware", right-0.13, right-0.09, 1.00, 1.13, 0.031, 0.035)
        else:
            panel("glass", left, right, bottom, top, -0.044, 0.031)
            for u in (left+0.027, center, right-0.027):
                panel("sash", u-0.027, u+0.027, bottom, top, -0.015, 0.056)
            for z in (bottom, bottom+height/2-0.021, top-0.049):
                panel("sash", left, right, z, z+0.049, -0.016, 0.054)


def roof():
    overhang = WIDTH/2 + 0.72
    end = LENGTH/2 + 0.48
    for sign in (-1, 1):
        for y in (-end+0.07, end-0.07):
            points = [(0, y, RIDGE), (sign*overhang, y, RIDGE-PITCH*overhang)]
            fascia = [(x, y+depth, z+height) for depth in (-0.035, 0.035)
                      for (x, _, z), height in ((points[0], -0.22), (points[1], -0.22),
                                                 (points[1], 0.015), (points[0], 0.015))]
            faces = [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0),
                     (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)]
            if sign < 0:
                faces = [tuple(reversed(face)) for face in faces]
            mesh(ASSET, "fascia", fascia, faces, 0.13)
        block("fascia", (sign*(overhang-0.07), 0, RIDGE-PITCH*overhang-0.09),
              (0.14, end*2, 0.18))
        # Corrugations run downhill on both slopes.
        count = ceil(2*end/0.205)
        pitch = 2*end/count
        for i in range(count):
            start = -end + i*pitch
            profile = [(0, 0), (0.055, 0), (0.077, 0.042), (0.122, 0.042),
                       (0.144, 0), (pitch, 0)]
            points = [(sign*u, start+v, RIDGE-PITCH*u+0.025+h)
                      for u in (0, overhang) for v, h in profile]
            faces = [(j, j+6, j+7, j+1) for j in range(5)]
            if sign < 0:
                faces = [tuple(reversed(face)) for face in faces]
            mesh(ASSET, "roof", points, faces, 0.09)
        # Soffit closes the visible underside of the shallow overhang.
        points = [(sign*u, y, RIDGE-PITCH*u-0.04)
                  for y in (-end, end) for u in (0, overhang)]
        face = (0, 2, 3, 1) if sign > 0 else (0, 1, 3, 2)
        mesh(ASSET, "fascia", points, [face])
    tube(ASSET, "roof", ((0, -end, RIDGE+0.038), (0, end, RIDGE+0.038)), 0.072, 8)
    for y in (-end+0.08, end-0.08):
        outline = [(-0.095, 0.03), (0.095, 0.03)]
        outline += [(0.095*cos(i*pi/8), 0.145+0.095*sin(i*pi/8)) for i in range(9)]
        points = [(x, y+offset, RIDGE+z) for offset in (-0.035, 0.035) for x, z in outline]
        n = len(outline)
        faces = [tuple(range(n)), tuple(reversed(range(n, 2*n)))]
        faces += [(i+n, (i+1)%n+n, (i+1)%n, i) for i in range(n)]
        mesh(ASSET, "roof", points, faces)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(timber=(0.218, 0.190, 0.164), lap=(0.29, 0.245, 0.202),
                   door=(0.113, 0.095, 0.080), hardware=(0.15, 0.13, 0.10),
                   fascia=(0.233, 0.196, 0.155), glass=(0.082, 0.108, 0.107),
                   sash=(0.34, 0.106, 0.071), roof=(0.019, 0.17, 0.28),
                   sill=(0.235, 0.206, 0.168), fixture=(0.63, 0.60, 0.51))
    block("sill", (0, 0, SILL/2), (WIDTH+0.08, LENGTH+0.08, SILL))
    facade(0, -1, True, FRONT_WINDOWS + [(0, SILL, 1.06, 1.99)])
    facade(0, 1, True, FRONT_WINDOWS)
    facade(1, -1, False, [(y, 1.17, 1.11, 0.97) for y in (-5.4, -0.6, 4.4)])
    facade(1, 1, False, [(2.60, 1.17, 1.11, 0.97), (-5.70, 1.17, 1.11, 0.97),
                          (6.48, SILL, 1.02, 1.99), (-2.15, SILL, 1.02, 1.99)])
    block("fixture", (0, -LENGTH/2-0.056, 2.43), (0.11, 0.13, 0.19))
    for y in (6.48, -2.15):
        block("fixture", (WIDTH/2+0.05, y, 2.35), (0.12, 0.11, 0.17))
    roof()
    vertices, faces, colors, _ = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    assert not data.validate(), "Generated invalid geometry"
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.scene.collection.objects.link(obj)
    material = bpy.data.materials.new("Weathered timber, painted steel and glazing")
    material.use_nodes = True
    tree = material.node_tree
    shader = tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.86
    color = tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, rgba in zip(data.polygons, colors):
        for index in polygon.loop_indices:
            layer.data[index].color = rgba
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True,
                              export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, point, *_ = scene.ray_cast(graph, origin, direction)
        assert found, (origin, direction)
        return point

    ridge = hit((0, 0, 6), (0, 0, -1)).z
    shoulders = [hit((s*3.6, 0, 6), (0, 0, -1)).z for s in (-1, 1)]
    assert all(0.90 < ridge-height < 1.14 for height in shoulders)
    assert abs(shoulders[0]-shoulders[1]) < 0.001
    assert abs(hit((0, 5, 6), (0, 0, -1)).z-ridge) < 0.001
    def panel_depth(x, z):
        return -hit((x, -10, z), (0, 1, 0)).y

    for z in (0.4, 0.8):
        assert abs(panel_depth(2.676, z)-8.535) < 0.001
        assert abs(panel_depth(2.755, z)-8.505) < 0.001
    assert panel_depth(2.22, 1.46) < 8.46
    assert 8.48 < panel_depth(1.90, 1.46) < 8.50
    print("Verified symmetric continuous gable, 30 mm lap relief and recessed four-light sash.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1152, 736
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.65, 0.74, 0.81, 1)
    background.inputs["Strength"].default_value = 0.72
    bpy.ops.object.light_add(type="SUN", rotation=(0.53, -0.56, -0.25))
    sun = bpy.context.object
    sun.data.energy = 2.5
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    for name, position, target, scale in (
        ("approach", (-11, -23, 2.9), (0, -0.8, 1.65), 18.2),
        ("rear-oblique", (12, 22, 2.9), (0, 0.8, 1.65), 18.4),
        ("siding-detail", (1.1, -15, 2.17), (1.72, -8.4, 1.52), 4.4),
    ):
        sun.rotation_euler.z = 2.7 if name == "rear-oblique" else -0.25
        camera.location = position
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT/"audit/regional-landmarks"/f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

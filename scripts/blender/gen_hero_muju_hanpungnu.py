"""Build the relocated Hanpungnu exterior in meters. Pass --review to reimport and render."""

import sys
from math import ceil
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
# Reuse the vertex-color timber, bracket and tile primitives from the sibling pavilion.
import gen_hero_jecheon_cheongpung_hanbyeongnu as timber

ASSET = "muju-hanpungnu"
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
DECK = 2.34
X_POSTS = (-4.55, -1.56, 1.56, 4.55)
LOWER_Y = (-3.05, -1.53, 0, 1.53, 3.05)
UPPER_Y = (-3.05, 0, 3.05)
RAIL_X, RAIL_Y = 5.58, 3.94


def box(color, center, size, variation=0):
    timber.box(ASSET, color, center, size, variation)


def rail(start, end, bays):
    start, end = Vector(start), Vector(end)
    axis = (end - start).normalized()
    cross = Vector((-axis.y, axis.x, 0))
    pitch = (end - start).length / bays
    timber.tube(ASSET, "wood", [start, end], 0.044, 8)
    along_x = abs(axis.x) > 0.5
    for i in range(bays + 1):
        p = start + axis * (i * pitch)
        box("wood", (p.x, p.y, DECK + 0.23), (0.086, 0.092, 0.97))
        box("jade", (p.x, p.y, DECK + 0.65), (0.13, 0.13, 0.06))
    for i in range(bays):
        p = start + axis * ((i + 0.5) * pitch)
        p.z = DECK + 0.13
        # A pierced lozenge in the low green panel, below the open handrail.
        outline = [(-pitch/2, -0.103), (pitch/2, -0.103),
                   (pitch/2, 0.103), (-pitch/2, 0.103)]
        opening = [(-0.18, 0), (0, -0.033), (0.18, 0), (0, 0.033)]
        perimeter = [(-pitch/2, 0), (0, -0.103), (pitch/2, 0), (0, 0.103)]
        points = [p + axis*u + Vector((0, 0, h)) + cross*d
                  for d in (-0.037, 0.037) for u, h in perimeter + opening + outline]
        faces = []
        for j in range(4):
            k = (j+1) % 4
            faces.extend([(j, k, k+4, j+4), (j+12, j+16, k+16, k+12),
                          (j+4, k+4, k+16, j+16),
                          (j, j+8, k), (j+12, k+12, j+20),
                          (j, j+12, j+20, j+8), (j+8, j+20, k+12, k)])
        timber.mesh(ASSET, "trim", points, faces, 0.07)
        size = (pitch, 0.12, 0.16) if along_x else (0.12, pitch, 0.16)
        box("wood", (p.x, p.y, DECK - 0.05), size)


def frame():
    box("stone", (0, 0, 0.035), (11.9, 8.75, 0.07))
    for x in X_POSTS:
        for y in LOWER_Y:
            if abs(x) != X_POSTS[-1] and y not in UPPER_Y:
                continue
            box("stone", (x, y, 0.18), (0.61, 0.61, 0.24), 0.15)
            timber.post(ASSET, "wood", x, y,
                        [(0.29, 0.245, 0.245), (0.96, 0.257, 0.257),
                         (2.14, 0.218, 0.218)], 12)
            if y not in UPPER_Y:
                continue
            timber.post(ASSET, "wood", x, y,
                        [(DECK-0.02, 0.218, 0.218), (3.03, 0.22, 0.22),
                         (4.46, 0.18, 0.18)], 12)
            timber.post(ASSET, "jade", x, y, [(4.23, 0.190, 0.190),
                                              (4.46, 0.187, 0.187)], 12)
            if abs(y) == UPPER_Y[-1]:
                timber.bracket(ASSET, x, y, 4.43, 1 if y > 0 else -1, 1, 2)
            if abs(x) == X_POSTS[-1]:
                timber.bracket(ASSET, x, y, 4.43, 1 if x > 0 else -1, 0, 2)

    # Three deck strips around the small internal stair opening.
    stair_x = -3.23
    xmin, xmax = stair_x - 0.43, stair_x + 0.43
    for left, right, front, back in (
            (-RAIL_X, xmin, -RAIL_Y, RAIL_Y), (xmax, RAIL_X, -RAIL_Y, RAIL_Y),
            (xmin, xmax, -RAIL_Y, 0.83), (xmin, xmax, 2.03, RAIL_Y)):
        box("deck", ((left+right)/2, (front+back)/2, DECK-0.085),
            (right-left, back-front, 0.17))
    for y in (-3.85, -3.05, 0, 3.05, 3.85):
        box("wood", (0, y, DECK-0.24), (11.15, 0.23, 0.30))
    for x in X_POSTS:
        box("wood", (x, 0, DECK-0.34), (0.3, 7.83, 0.26))
        box("jade", (x, 0, 4.57), (0.26, 6.73, 0.30))
    for y in (-3.05, 3.05):
        box("jade", (0, y, 4.60), (9.68, 0.30, 0.32))
        box("ochre", (0, y, 4.71), (9.55, 0.318, 0.04))
        box("wood", (0, y, 4.86), (10.02, 0.40, 0.18))
        box("wood", (0, y*1.085, 4.46), (1.95, 0.17, 0.65))
        box("plaque", (0, y*1.115, 4.46), (1.76, 0.05, 0.50))
    for x in (X_POSTS[0], X_POSTS[-1]):
        box("jade", (x, 0, 4.85), (0.35, 6.78, 0.21))

    for side in (-1, 1):
        rail((-RAIL_X, side*RAIL_Y, DECK+0.70), (RAIL_X, side*RAIL_Y, DECK+0.70), 16)
        rail((side*RAIL_X, -RAIL_Y, DECK+0.70), (side*RAIL_X, RAIL_Y, DECK+0.70), 11)

    for i in range(10):
        y = -0.01 + 0.202*i
        box("deck", (stair_x, y, 0.285 + 0.218*i), (0.79, 0.21, 0.083))
    for x in (xmin+0.07, xmax-0.07):
        timber.tube(ASSET, "wood", [(x, -0.16, 0.10), (x, 1.98, DECK-0.08)], 0.083, 4)


def roof():
    edge_x, edge_y = 6.75, 4.88
    gable_x, gable_y = 3.20, 1.95

    def hip_height(t):
        return 5.05 + 0.92*t**1.5

    def corner_lift(u, t):
        return u**6 * (0.64 - 0.43*t)

    def slope(u, t, side):
        if t <= 0.5:
            s = 2*t
            return (u*(edge_x + (gable_x-edge_x)*s), side*(edge_y + (gable_y-edge_y)*s),
                    hip_height(s) + corner_lift(u, s))
        s = 2*t-1
        return (u*gable_x, side*gable_y*(1-s),
                hip_height(1) + 1.28*(0.27*s + 0.73*s**1.55)
                + (1-s)*corner_lift(u, 1) + 0.24*s*u**4)

    def end_hip(u, t, side):
        return (side*(edge_x + (gable_x-edge_x)*t), u*(edge_y + (gable_y-edge_y)*t),
                hip_height(t) + corner_lift(u, t))

    for side in (-1, 1):
        for profile, width in ((slope, 2*edge_x), (end_hip, 2*edge_y)):
            def surface(u, t):
                return profile(u, t, side)

            timber.roof_face(ASSET, surface, width)
            count = ceil(width/0.36)
            for i in range(count):
                u = -1 + (2*i+1)/count
                edge = Vector(surface(u, 0))
                inward = (Vector(surface(u, 0.08)) - edge).normalized()
                tile = edge + Vector((0, 0, 0.018))
                timber.tube(ASSET, "ridge", [tile - inward*0.055, tile + inward*0.18],
                            0.094, 8, 0.24)
                rafter = edge + Vector((0, 0, -0.32)) + inward*0.29
                timber.tube(ASSET, "ochre", [rafter, rafter + inward*0.075], 0.065, 8, 0.12)
        rim = [slope(side, i/12, -1) for i in range(6, 13)]
        rim += [slope(side, i/12, 1) for i in range(11, 5, -1)]
        gable = rim + [end_hip(i/8, 1, side) for i in range(7, -8, -1)]
        timber.mesh(ASSET, "wood", gable, [tuple(range(len(gable)))])
        timber.tube(ASSET, "tile", rim, 0.087)
        for face in (-1, 1):
            timber.tube(ASSET, "ridge", [slope(side, i/24, face) for i in range(13)], 0.105)
    timber.tube(ASSET, "ridge", [slope(i/12, 1, 1) for i in range(-12, 13)], 0.13)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    timber.parts.clear()
    timber.random.seed(2129)
    timber.PALETTE.update(wood=(0.31, 0.076, 0.055), trim=(0.075, 0.37, 0.22),
                          stone=(0.44, 0.414, 0.354))
    frame()
    roof()
    vertices, faces, colors, smooth = timber.parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.scene.collection.objects.link(obj)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color, shading in zip(data.polygons, colors, smooth):
        polygon.use_smooth = shading
        for index in polygon.loop_indices:
            layer.data[index].color = color

    material = bpy.data.materials.new("Painted timber, stone and tile")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = layer.name
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.84
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    with TemporaryDirectory() as directory:
        raw = Path(directory) / OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                 export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(OUTPUT), "-noq", "-kn", "-km", "-ke"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def cast(origin, direction):
        hit, point, *_ = scene.ray_cast(depsgraph, Vector(origin), Vector(direction))
        assert hit, (origin, direction)
        return point

    # Four upper front posts, three along the side, five at the lower side.
    for x in X_POSTS:
        assert abs(cast((x, -4.5, 3.35), (0, 1, 0)).y + 3.05) < 0.26
    for y in UPPER_Y:
        assert abs(cast((6, y, 3.35), (-1, 0, 0)).x - 4.55) < 0.26
    for y in LOWER_Y:
        assert abs(cast((6, y, 1.35), (-1, 0, 0)).x - 4.55) < 0.27
    # Open bays and a genuine pierced balustrade: a hole ray goes past the front panel.
    hit, *_ = scene.ray_cast(depsgraph, Vector((0, -5, 1.35)), Vector((0, 1, 0)), distance=9)
    assert not hit
    x = RAIL_X / 16
    hit, *_ = scene.ray_cast(depsgraph, Vector((x, -4.5, DECK+0.13)),
                              Vector((0, 1, 0)), distance=0.7)
    assert not hit
    assert cast((x, -4.5, DECK+0.19), (0, 1, 0)).y < -3.90
    mid_ridge = cast((0, 0, 9), (0, 0, -1)).z
    end_ridge = cast((3.10, 0, 9), (0, 0, -1)).z
    assert 7.30 < mid_ridge < 7.45 and 0.17 < end_ridge - mid_ridge < 0.27
    lower_arm = cast((-4.55, -4.1, 4.53), (0, 1, 0)).y
    upper_arm = cast((-4.55, -4.1, 4.69), (0, 1, 0)).y
    assert upper_arm < lower_arm - 0.06 < -3.27, (lower_arm, upper_arm)
    print("Verified post counts, open undercroft, pierced rail, ridge and bracket projections.", flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.75, 0.83, 0.95, 1)
    background.inputs[1].default_value = 0.8
    bpy.ops.object.light_add(type="SUN", rotation=(0.56, -0.49, -0.36))
    bpy.context.object.data.energy = 1.85
    views = (
        ("approach", (0, -24, 3.05), (0, 0, 3.62), 44),
        ("side-oblique", (19, -14, 2.12), (0, 0, 3.60), 44),
        ("rail-and-brackets", (9.9, -9.0, 2.32), (3.9, -2.6, 3.82), 48),
    )
    scene.render.resolution_x, scene.render.resolution_y = 1000, 730
    for label, eye, aim, lens in views:
        bpy.ops.object.camera_add(location=eye)
        camera = bpy.context.object
        camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.camera = camera
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

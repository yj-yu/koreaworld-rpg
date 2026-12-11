"""Model the surviving Dundae chapel in meters, with its entrance at Blender -Y."""

from math import ceil
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, mesh, parts, post, tube

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gunpo-dundae-church"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HALF_WIDTH, HALF_LENGTH = 2.65, 5.0
FLOOR, BEAM = 0.46, 2.96
PORCH_FACE = -6.09


def block(color, center, size, variation=0):
    box(ASSET, color, center, size, variation)


def swept(color, path, radius, sides=6, variation=0):
    tube(ASSET, color, path, radius, sides, variation)


def foundation():
    block("mortar", (0, -0.48, FLOOR/2), (5.78, 11.45, FLOOR))
    for sign in (-1, 1):
        for row in range(2):
            for i in range(27):
                y = -6.08 + (i + 0.5 + 0.26*row)*0.41
                z = 0.02 + row*0.21
                post(ASSET, "stone", sign*2.90, y,
                     [(z, 0.11, 0.22), (z+0.10, 0.16, 0.23), (z+0.21, 0.10, 0.19)],
                     sides=6, roughness=0.22)
    for row in range(2):
        for i in range(14):
            x = -2.89 + (i + 0.5)*0.41
            for y in (-6.19, 5.22):
                z = 0.02 + row*0.21
                post(ASSET, "stone", x, y,
                     [(z, 0.19, 0.09), (z+0.10, 0.24, 0.13), (z+0.21, 0.19, 0.09)],
                     sides=6, roughness=0.22)
    for i in range(3):
        height = (i+1)*FLOOR/3
        depth = 0.96-i*0.31
        block("concrete", (0, -6.18-depth/2, height/2), (1.88, depth, height), 0.08)


def side_wall(sign):
    x = sign*HALF_WIDTH
    posts = (-5.0, -2.5, 0.0, 2.5, 5.0)

    def panel(color, start, end, bottom, top, depth=0.15):
        block(color, (x, (start+end)/2, (bottom+top)/2), (depth, end-start, top-bottom))

    for i, (start, end) in enumerate(zip(posts, posts[1:])):
        panel("plaster", start, end, 2.55, BEAM)
        if i in (1, 2):
            panel("skirt", start, end, FLOOR, 1.52)
            panel("wood", start, end, 1.49, 1.58, 0.21)
            panel("plaster", start, end, 2.43, 2.60)
            panel("window", start+0.18, end-0.18, 1.56, 2.44)
            for y in (start+0.17, (start+end)/2, end-0.17):
                panel("window-frame", y-0.035, y+0.035, 1.55, 2.46, 0.20)
            for y0, y1 in ((start, start+0.17), (end-0.17, end)):
                panel("plaster", y0, y1, 1.56, 2.45)
        else:
            panel("skirt", start, end, FLOOR, 1.48)
            panel("plaster", start, end, 1.48, 2.58)
    for y in posts:
        panel("wood", y-0.08, y+0.08, FLOOR, BEAM, 0.24)
    panel("wood", -5.06, 5.06, 2.61, 2.74, 0.25)
    panel("wood", -5.06, 5.06, 2.88, 3.04, 0.25)
    panel("plaster", -5.06, 5.06, 3.04, 3.23)
    if sign < 0:
        panel("wood", 3.65, 4.77, FLOOR, 2.57, 0.25)
        panel("door-glass", 3.75, 4.67, 1.04, 2.44, 0.27)
        panel("window-frame", 4.16, 4.21, 1.04, 2.44, 0.29)


def porch():
    # Two additions flank a projected centered entrance under a separate gable.
    block("plaster", (0, 5.00, (FLOOR+BEAM)/2), (5.30, 0.16, BEAM-FLOOR))
    block("plaster", (0, -5.00, 2.87), (5.30, 0.16, 0.72))
    for sign in (-1, 1):
        x = sign*1.82
        block("porch", (x, PORCH_FACE+0.51, 1.52), (1.63, 1.01, 2.12))
        for line in range(1, 4):
            u = sign*(1.01 + line*0.40)
            block("seam", (u, PORCH_FACE-0.005, 1.51), (0.014, 0.012, 2.04))
        corners = [Vector((sign*w, y, z)) for w, y, z in
                   ((0.97, PORCH_FACE-0.19, 2.79), (2.83, PORCH_FACE-0.19, 2.60),
                    (2.83, -4.93, 2.72), (0.97, -4.93, 2.91))]
        face = (0, 1, 2, 3) if sign > 0 else (3, 2, 1, 0)
        mesh(ASSET, "sheet", corners, [face])
        swept("sheet", corners[:2], 0.043)
    block("porch", (0, PORCH_FACE-0.015, 2.59), (1.96, 0.12, 0.16))
    for x in (-0.98, -0.82, 0.0, 0.82, 0.98):
        block("door-wood", (x, PORCH_FACE, 1.56), (0.07, 0.12, 2.20))
    block("door-wood", (0, PORCH_FACE, 1.19), (1.92, 0.10, 0.07))
    block("door-wood", (0, PORCH_FACE, 2.21), (1.92, 0.10, 0.09))
    block("door-wood", (0, PORCH_FACE+0.035, 0.82), (1.88, 0.08, 0.70))
    block("door-glass", (0, PORCH_FACE+0.045, 1.82), (1.86, 0.06, 1.24))

    tip_y = PORCH_FACE-0.33
    for sign in (-1, 1):
        ridge = Vector((0, tip_y, 3.57))
        edge = Vector((sign*1.23, tip_y, 2.85))
        inner = Vector((0, -4.93, 3.57))
        inner_edge = Vector((sign*1.23, -4.93, 2.94))
        quad = (0, 1, 2, 3) if sign > 0 else (3, 2, 1, 0)
        mesh(ASSET, "tile", [ridge, edge, inner_edge, inner], [quad])
        mesh(ASSET, "porch", [ridge, edge, (0, tip_y, 2.85)], [(0, 2, 1) if sign > 0 else (0, 1, 2)])
        swept("fascia", (ridge, edge), 0.063)
        for i in range(1, 8):
            swept("tile", (ridge.lerp(edge, i/8), inner.lerp(inner_edge,i/8)), 0.046, variation=0.18)
    swept("ridge", ((0, tip_y, 3.61), (0, -4.93, 3.61)), 0.085)
    block("cross", (0, tip_y+0.03, 4.32), (0.10, 0.10, 1.51))
    block("cross", (0, tip_y+0.02, 4.67), (0.90, 0.12, 0.11))


def main_roof():
    eaves = [Vector((x, y, 3.32)) for x, y in
             ((-3.35, -5.63), (3.35, -5.63), (3.35, 5.63), (-3.35, 5.63))]
    front, rear = Vector((0, -3.33, 4.48)), Vector((0, 3.33, 4.48))
    hips = (front, front, rear, rear)
    levels = (0.0, 0.13, 0.28, 0.43, 0.59, 0.75, 0.88, 1.0)
    for face, start in enumerate(eaves):
        end = eaves[(face+1) % 4]
        ridge_start, ridge_end = hips[face], hips[(face+1) % 4]

        def surface(u, v):
            lower, upper = start.lerp(end, u), ridge_start.lerp(ridge_end, u)
            point = lower.lerp(upper, v)
            corner_lift = 0.23*abs(2*u-1)**4
            point.z += corner_lift*(1-v)**2 - 0.41*v*(1-v)
            return point

        count = ceil((end-start).length/0.22)
        for i in range(count):
            left, right = i/count, (i+1)/count
            for lo, hi in zip(levels, levels[1:]):
                vertices = [surface(left,lo), surface(right,lo), surface(right,hi), surface(left,hi)]
                if hi == 1 and face % 2 == 0:
                    vertices.pop()
                mesh(ASSET, "tile", vertices, [tuple(range(len(vertices)))], 0.13)
            u = (left+right)/2
            # Keep each tile run parallel in plan until it meets a hip.
            setback = 0.5 if face % 2 == 0 else (5.63-3.33)/11.26
            last = min(1.0, min(u, 1-u)/setback)
            breaks = [v for v in levels if v < last] + [last]
            path = []
            for v in breaks:
                left_hip = v*setback
                across = (u-left_hip)/(1-2*left_hip) if left_hip < 0.5 else 0.5
                path.append(surface(across,v)+Vector((0,0,0.033)))
            swept("tile", path, 0.054, sides=6, variation=0.24)
            swept("wood", (surface(u,0)-Vector((0,0,0.13)),
                            surface(u,0.29)-Vector((0,0,0.22))), 0.051)
        edge = [surface(i/24,0) for i in range(25)]
        swept("fascia", [p-Vector((0,0,0.085)) for p in edge], 0.095)
        swept("ridge", [surface(0,v)+Vector((0,0,0.038)) for v in levels], 0.086)
        # A closed, single-sided underside with visible rafter tails.
        soffit = [p-Vector((0,0,0.18)) for p in edge]
        middle = (start+end)/2
        inward = Vector((-middle.x, -middle.y, 0)).normalized()
        soffit += [soffit[-1]+0.86*inward, soffit[0]+0.86*inward]
        mesh(ASSET, "fascia", soffit, [tuple(reversed(range(len(soffit))))])
    swept("ridge", (front+Vector((0,0,0.09)), rear+Vector((0,0,0.09))), 0.10)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(mortar=(0.20,0.18,0.13), stone=(0.29,0.24,0.17),
                   concrete=(0.31,0.29,0.23), wood=(0.29,0.108,0.046),
                   plaster=(0.68,0.64,0.48), skirt=(0.47,0.51,0.51),
                   porch=(0.61,0.64,0.44), seam=(0.49,0.52,0.35),
                   tile=(0.105,0.176,0.235), ridge=(0.087,0.163,0.234),
                   sheet=(0.042,0.23,0.42), fascia=(0.64,0.64,0.51),
                   window=(0.086,0.169,0.143),
                   cross=(0.64,0.62,0.47))
    PALETTE.update({"window-frame": (0.40,0.38,0.26), "door-glass": (0.094,0.134,0.125),
                    "door-wood": (0.22,0.145,0.066)})
    foundation()
    for sign in (-1, 1):
        side_wall(sign)
    porch()
    main_roof()
    vertices, faces, colors, _ = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.scene.collection.objects.link(obj)
    material = bpy.data.materials.new("Tile, timber and masonry")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.86
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, rgba in zip(data.polygons, colors):
        for index in polygon.loop_indices:
            layer.data[index].color = rgba
    with TemporaryDirectory() as directory:
        draft = Path(directory)/OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(draft), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT/"node_modules/.bin/gltfpack"), "-i", str(draft),
             "-o", str(OUTPUT), "-vp", "14"], check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def roof_height(x, y):
        hit, location, *_ = scene.ray_cast(graph, (x,y,6), (0,0,-1), distance=3.6)
        return location.z if hit else 0

    assert roof_height(0, 0) > 4.55
    assert roof_height(2.9, 0) < 3.65
    assert 3.2 < roof_height(0, 5.48) < 3.7
    assert roof_height(3.14, 5.48) > roof_height(3.14, 0) + 0.10
    assert 3.30 < roof_height(0.35, -6.20) < 3.60
    assert 2.54 < roof_height(2.15, -6.20) < 2.85
    assert roof_height(0, -6.38) > 4.95
    print("Reimport verified hipped roof, turned-up corners, cross and separate porch and side roofs.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1100, 720
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.60,0.69,0.82,1)
    background.inputs["Strength"].default_value = 0.72
    bpy.ops.object.light_add(type="SUN", rotation=(0.70,-0.46,-0.28))
    bpy.context.object.data.energy = 2.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    for name, position, target, scale in (
        ("approach", (-11,-15,5.0), (0,-0.75,2.13), 15.2),
        ("entrance", (-0.22,-20,2.75), (0,-4.95,2.49), 9.15),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z","Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT/"audit/regional-landmarks"/f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

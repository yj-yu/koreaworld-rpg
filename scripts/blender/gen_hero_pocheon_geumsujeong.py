"""Model the 1989 Geumsujeong pavilion. Use -- --review for exported-mesh renders."""

from math import ceil, cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import mesh, box, post, tube, parts, ring_faces, roof_face

ASSET = "pocheon-geumsujeong"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
DECK = 1.12
RAIL_X, RAIL_Y = 2.56, 2.44
EDGE_X, EDGE_Y = 3.62, 3.47
GABLE_X, SHOULDER_Y = 1.29, 1.55


def railing(start, end, count):
    """Solid lower boards with oval cutouts below the open handrail."""
    a, b = Vector((*start, 0)), Vector((*end, 0))
    axis = (b - a).normalized()
    normal = Vector((-axis.y, axis.x, 0))
    pitch = (b - a).length / count
    for i in range(count + 1):
        x, y = a.lerp(b, i / count).xy
        box(ASSET, "wood", (x, y, DECK + .26), (.09, .09, .58), .12)
    for i in range(count):
        center = a.lerp(b, (i + .5) / count)
        center.z = DECK + .155
        outer, inner = [], []
        angles = [i * pi / 8 for i in range(16)]
        half_width, half_height = pitch / 2, .105
        for angle in angles:
            ca, sa = cos(angle), sin(angle)
            factor = 1 / max(abs(ca), abs(sa))
            outer.append(center + axis * (half_width * ca * factor)
                         + Vector((0, 0, half_height * sa * factor)))
            inner.append(center + axis * (.122 * ca) + Vector((0, 0, .042 * sa)))
        points = [p + normal * depth for depth in (-.031, .031) for p in outer + inner]
        faces = []
        for j in range(16):
            k = (j + 1) % 16
            faces.extend(((j, k, k+16, j+16), (j+32, j+48, k+48, k+32),
                          (j, j+32, k+32, k), (j+16, k+16, k+48, j+48)))
        mesh(ASSET, "wood", points, faces, .12)
    tube(ASSET, "wood", [a + Vector((0, 0, DECK + .52)),
                        b + Vector((0, 0, DECK + .52))], .042, 8)


def frame():
    for x in (-2.36, 0, 2.36):
        for y in (-2.25, 0, 2.25):
            if x == y == 0:
                continue
            # Surveyed 40 x 39 x 80 cm footprint and height, with estimated taper.
            corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
            stone = [(x + a*sx, y + b*sy, z)
                     for z, a, b in ((0, .20, .195), (.035, .199, .194), (.80, .154, .151))
                     for sx, sy in corners]
            mesh(ASSET, "stone", stone, ring_faces(4, 3), .15)
            # Round timber continues above and below the deck.
            post(ASSET, "wood", x, y, [(.79, .158, .158), (2.1, .171, .171),
                                       (3.44, .144, .144)], 12)
            box(ASSET, "jade", (x, y, 3.43), (.39, .39, .16))
            for axis, coordinate in enumerate((x, y)):
                if coordinate == 0:
                    continue
                outward = 1 if coordinate > 0 else -1
                profile = ((-.17, 3.35), (.18, 3.35), (.41, 3.51),
                           (.53, 3.68), (-.17, 3.64))
                points = []
                for cross in (-.095, .095):
                    for reach, z in profile:
                        shift = outward * reach
                        points.append((x + shift, y + cross, z) if axis == 0
                                      else (x + cross, y + shift, z))
                mesh(ASSET, "jade", points, [(0, 4, 3, 2, 1), (5, 6, 7, 8, 9)]
                     + [(i, (i+1)%5, (i+1)%5+5, i+5) for i in range(5)])
                offset = .27 * outward
                px, py = (x + offset, y) if axis == 0 else (x, y + offset)
                box(ASSET, "ochre", (px, py, 3.55), (.16, .16, .047))
    for i in range(22):
        box(ASSET, "deck", ((i - 10.5) * .24, 0, DECK - .055),
            (.238, 5.02, .11), .16)
    for side in (-1, 1):
        y, x = 2.25 * side, 2.36 * side
        for height, color in ((.98, "wood"), (3.54, "jade"), (3.65, "wood")):
            box(ASSET, color, (0, y, height), (5.24, .22, .16))
            box(ASSET, color, (x, 0, height), (.22, 4.82, .16))
        railing((-RAIL_X, side * RAIL_Y), (RAIL_X, side * RAIL_Y), 6)
    railing((RAIL_X, -RAIL_Y), (RAIL_X, RAIL_Y), 6)
    railing((-RAIL_X, -1.69), (-RAIL_X, RAIL_Y), 5)
    for i in range(5):
        height = DECK * (i + 1) / 5
        box(ASSET, "wood", (-3.48 + .23 * i, -2.06, height - .07),
            (.25, .67, .14), .12)
    for y in (-2.38, -1.74):
        tube(ASSET, "wood", [(-3.55, y, .06), (-2.53, y, 1.06)], .071, 4)


def roof():
    def lower(t, u):
        return 3.96 + .69 * t**1.65 + u**8 * (.30 - .20 * t)

    def front(side, u, t):
        if t <= .5:
            s = t * 2
            return (u * (EDGE_X + (GABLE_X - EDGE_X) * s),
                    side * (EDGE_Y + (SHOULDER_Y - EDGE_Y) * s), lower(s, u))
        s = 2 * t - 1
        return (u * GABLE_X, side * SHOULDER_Y * (1-s),
                4.65 + 1.06 * (.25*s + .75*s**1.45)
                + .10 * u**8 * (1-s) + .18 * u**2 * s)

    def hip(side, u, t):
        return (side * (EDGE_X + (GABLE_X - EDGE_X) * t),
                u * (EDGE_Y + (SHOULDER_Y - EDGE_Y) * t), lower(t, u))

    def tiled_eave(surface, width):
        roof_face(ASSET, surface, width)
        # Round cap ends and painted rafter ends read separately below the tiles.
        count = ceil(width / .36)
        for i in range(count):
            u = -1 + (2*i + 1) / count
            outer = Vector(surface(u, 0))
            inner = Vector(surface(u, .045))
            outward = (outer - inner).normalized()
            cap = outer + Vector((0, 0, .017))
            tube(ASSET, "tile", [cap + outward * .055, cap - outward * .13], .064, 8, .18)
            rafter = outer + outward * .035 - Vector((0, 0, .33))
            tube(ASSET, "jade", [rafter, rafter - outward * .25], .060, 8)
            tube(ASSET, "ochre", [rafter + outward * .015, rafter], .034, 8, .13)

    for side in (-1, 1):
        tiled_eave(lambda u, t: front(side, u, t), EDGE_X * 2)
        tiled_eave(lambda u, t: hip(side, u, t), EDGE_Y * 2)
        rim = [front(-1, side, i/24) for i in range(12, 25)]
        rim += [front(1, side, i/24) for i in range(23, 11, -1)]
        gable = rim + [hip(side, i/8, 1) for i in range(7, -8, -1)]
        # Use a fan from an interior point for the curved gable outline.
        center = (side * GABLE_X, 0, 4.86)
        last = len(gable)
        mesh(ASSET, "jade", gable + [center],
             [(i, (i+1)%last, last) for i in range(last)])
        tube(ASSET, "ridge", rim, .095, 8)
        for face in (-1, 1):
            tube(ASSET, "ridge", [front(face, side, i/24) for i in range(13)], .075, 8)
    tube(ASSET, "ridge", [front(1, i/12, 1) for i in range(-12, 13)], .112, 8)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    frame()
    roof()

    vertices, faces, colors, shading = parts[ASSET]
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    material = bpy.data.materials.new("Painted timber, stone and tile")
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .86
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = "Color"
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color, smooth in zip(data.polygons, colors, shading):
        polygon.use_smooth = smooth
        for index in polygon.loop_indices:
            layer.data[index].color = color
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                             export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = scene.objects
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert 5.9 < max(p.z for p in points) < 6.1
    assert abs(max(p.x for p in points) + min(p.x for p in points)) < .002
    assert abs(max(p.y for p in points) + min(p.y for p in points)) < .002
    graph = bpy.context.evaluated_depsgraph_get()
    def hit(origin, direction, distance):
        return scene.ray_cast(graph, origin, direction, distance=distance)[0]

    for x in (-2.36, 0, 2.36):
        for y in (-2.25, 0, 2.25):
            assert hit((x, y, .85), (0, 0, -1), .9) == (x != 0 or y != 0)
    for i in range(6):
        x = RAIL_X * (2 * (i + .5) / 6 - 1)
        assert not hit((x, -2.8, DECK + .155), (0, 1, 0), .5)
        assert hit((x, -2.8, DECK + .23), (0, 1, 0), .5)
    assert hit((0, 0, 7), (0, 0, -1), 1.4)
    assert not hit((2, 0, 7), (0, 0, -1), 1.4)
    print("Reimport passed: centered ground origin, eight footings, six open approach rail cutouts, and short raised ridge.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 880, 710
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .55
    for location, energy, size in (((-5, -8, 10), 1400, 7), ((6, 5, 7), 950, 6)):
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.rotation_euler = (Vector((0, 0, 2.5)) - light.location).to_track_quat("-Z", "Y").to_euler()
        light.data.energy, light.data.size = energy, size
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    for label, position, target, scale in (
        ("approach", (1.6, -13, 5.6), (0, 0, 2.95), 9.3),
        ("railing-eaves", (-7, -11, 3.25), (0, -1.25, 2.40), 7.9),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

"""Generate Cheongni Station. Pass --review to reimport, probe and render."""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "sangju-cheongni-station"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Blender -Y is trackside, exported as glTF +Z. The dimensions of the wall
# rectangle are map-derived approximations. The facade subdivisions are estimates.
WIDTH, DEPTH = 34.33, 10.27
FRONT = DEPTH / 2
HALL = 8.25
GRADE = .16
WALL = (.68, .61, .49)
DADO = (.49, .37, .35)
STONE = (.26, .25, .22)
PAVING = (.41, .37, .31)
SOFFIT = (.49, .46, .38)
FASCIA = (.24, .18, .16)
ROOF = (.32, .28, .24)
GLASS = (.043, .105, .104)
FRAME = (.29, .30, .26)
DOOR = (.065, .22, .18)
BLUE = (.05, .12, .25)

vertices, faces, colors = [], [], []


def face(points, color):
    start = len(vertices)
    vertices.extend(points)
    faces.append(tuple(range(start, len(vertices))))
    colors.append((*color, 1))


def loft(rings, sides, bottom, top):
    face(rings[0][::-1], bottom)
    for lower, upper, color in zip(rings, rings[1:], sides):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            face((lower[i], lower[j], upper[j], upper[i]), color)
    face(rings[-1], top)


def rect(x0, x1, y0, y1, z):
    return [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]


def box(x0, x1, y0, y1, z0, z1, color):
    loft([rect(x0, x1, y0, y1, z) for z in (z0, z1)], [color], color, color)


def roof(half_width, half_depth, bottom, top, flare, center=0):
    # The sloped outer fascia widens into a thin lip. A shallow upper
    # surface falls inward behind it instead of reading as a pitched roof.
    outline = [(half_width-flare, half_depth-flare, bottom),
               (half_width, half_depth, top-.055),
               (half_width, half_depth, top),
               (half_width-.18, half_depth-.18, top),
               (half_width-.25, half_depth-.25, top-.075)]
    loft([rect(center-x, center+x, -y, y, z) for x, y, z in outline],
         [FASCIA, FASCIA, ROOF, ROOF], SOFFIT, ROOF)


def column(x, y):
    def ring(radius, z):
        return [(x + radius*math.cos(math.tau*i/16),
                 y + radius*math.sin(math.tau*i/16), z) for i in range(16)]

    profile = ((.24, GRADE), (.24, .43), (.195, .46), (.19, 5.29))
    loft([ring(r, z) for r, z in profile], [STONE, STONE, WALL], STONE, WALL)


def facade(x0, x1, y, height, openings):
    direction = math.copysign(1, y)

    def panel(left, right, z0, z1, color, inset=0, thickness=.025):
        edge = y - direction*inset
        back = edge - direction*thickness
        box(left, right, min(edge, back), max(edge, back), z0, z1, color)

    # Partition the face at opening edges so glazing sits behind real reveals.
    xs = sorted({x0, x1, *(x for left, right, *_ in openings for x in (left, right))})
    zs = sorted({GRADE, 1.30, height, *(z for _, _, low, high, _ in openings for z in (low, high))})
    for left, right in zip(xs, xs[1:]):
        for low, high in zip(zs, zs[1:]):
            x, z = (left+right)/2, (low+high)/2
            if any(a < x < b and c < z < d for a, b, c, d, _ in openings):
                continue
            panel(left, right, low, high, DADO if z < 1.30 else WALL, thickness=.21)

    for left, right, low, high, kind in openings:
        frame = .055
        center = (left+right)/2
        for a, b in ((left, left+frame), (center-frame/2, center+frame/2), (right-frame, right)):
            panel(a, b, low, high, FRAME, .082)
        for z in (low, high-frame):
            panel(left+frame, right-frame, z, z+frame, FRAME, .081)
        panel(left+frame, right-frame, low+frame, high-frame, GLASS, .116)
        if kind == "door":
            panel(left+frame, right-frame, low+frame, low+.80, DOOR, .105)
            for x in (center-.15, center+.15):
                panel(x-.035, x+.035, low+1.08, low+1.13, STONE, .068)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    half = WIDTH/2
    box(-half, half, -FRONT, FRONT, 0, GRADE, STONE)
    for side in (-1, 1):
        # Raised hall face is set back behind the four round columns.
        y = side*(FRONT-1.31)
        openings = [(x-1.13, x+1.13, 3.53, 4.63, "window") for x in (-5.23, 0, 5.23)]
        openings += [(x-.98, x+.98, 1.37, 3.01, "window") for x in (-5.23, 5.23)]
        openings += [(-1.16, 1.16, GRADE, 3.11, "door")]
        facade(-HALL, HALL, y, 5.30, openings)
        box(-HALL, HALL, min(y, side*(FRONT+.37)), max(y, side*(FRONT+.37)),
            0, GRADE+.015, PAVING)
        for x in (-7.78, -2.45, 2.45, 7.78):
            column(x, side*(FRONT-.18))

        # The end-bay openings on the less visible forecourt wings are inferred.
        facade(-half, -HALL, side*FRONT, 3.58,
               [(-15.7, -13.65, GRADE, 2.92, "door"),
                (-10.94, -9.33, 2.02, 2.86, "window")])
        facade(HALL, half, side*FRONT, 3.58,
               [(9.18, 12.06, 1.42, 2.98, "window"),
                (13.83, 15.46, 1.42, 2.98, "window")])

    for side in (-1, 1):
        outer = sorted((side*(half-.18), side*half))
        partition = sorted((side*(HALL-.20), side*HALL))
        for low, high, color in ((GRADE, 1.30, DADO), (1.30, 3.58, WALL)):
            box(*outer, -FRONT+.03, FRONT-.03, low, high, color)
            box(*partition, -FRONT+.03, FRONT-.03, low, high, color)
        hall_end = FRONT-1.34
        box(*partition, -hall_end, hall_end, 3.58, 5.31, WALL)

    for side in (-1, 1):
        roof((half-HALL)/2+.17, FRONT+.27, 3.54, 4.02, .16, side*(half+HALL)/2)
    roof(HALL+.86, FRONT+.62, 5.28, 5.88, .43)
    # Plain nameboard mass and support, with no lettering or borrowed graphics.
    for x in (-.67, .67):
        box(x-.045, x+.045, -.12, .12, 5.79, 6.60, FRAME)
    box(-1, 1, -.14, .14, 6.03, 6.85, BLUE)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color_layer = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
    for polygon, color in zip(mesh.polygons, colors):
        for index in polygon.loop_indices:
            color_layer.data[index].color = color

    material = bpy.data.materials.new("Painted concrete and fixtures")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .82
    attribute = nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = color_layer.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format='GLB',
                              use_selection=True, export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(start, direction):
        found, point, *_ = scene.ray_cast(depsgraph, start, direction)
        assert found, (start, direction)
        return point

    # Main slab above two wings and a projecting lip above the recessed entry.
    for x, y, height in ((5, 0, 5.805), (-12, 0, 3.945), (12, 0, 3.945),
                         (0, -5.67, 5.88), (0, 5.67, 5.88)):
        assert abs(hit((x, y, 9), (0, 0, -1)).z-height) < .01

    for side in (-1, 1):
        assert abs(hit((0, side*4.5, 3.2), (0, 0, 1)).z-5.28) < .01

    # Both porticoes: four shafts, open gaps, and glass behind the door frame.
    for side in (-1, 1):
        for x in (-7.78, -2.45, 2.45, 7.78):
            point = hit((x, side*8, 2.3), (0, -side, 0))
            assert abs(abs(point.y)-(FRONT-.18+.193)) < .01
        for x in (-5.23, 0, 5.23):
            point = hit((x+.25, side*8, 2.3), (0, -side, 0))
            assert abs(abs(point.y)-(FRONT-1.31-.116)) < .01
    print("Cheongni: five roof samples, two open soffits, eight round shafts and six recessed glazing hits passed")

    bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, -.006))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.27, .24, .20, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.56, .68, .85, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .42
    bpy.ops.object.light_add(type='SUN', rotation=(.57, -.55, -.49))
    sun = bpy.context.object
    sun.data.energy = 2.3
    sun.data.angle = .12
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 690
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 89
    for name, location, target, lens in (
        ("trackside", (4, -49, 4.2), (0, 0, 2.9), 41),
        ("forecourt-portico", (10.8, 21.6, 2.8), (0, 4.5, 3.05), 32),
    ):
        sun.rotation_euler.x = math.copysign(.57, -location[1])
        scene.camera.location = location
        scene.camera.rotation_euler = (Vector(target)-Vector(location)).to_track_quat('-Z', 'Y').to_euler()
        scene.camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

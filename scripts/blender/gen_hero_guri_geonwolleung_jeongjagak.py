"""Build the Guri Geonwolleung ritual hall. Use -- --review for Blender views."""

from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

ASSET = "guri-geonwolleung-jeongjagak"
ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public" / "models" / "heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit" / "regional-landmarks"
PALETTE = {
    "stone": (0.49, 0.41, 0.31),
    "paving": (0.28, 0.29, 0.28),
    "red": (0.32, 0.065, 0.044),
    "green": (0.055, 0.19, 0.116),
    "accent": (0.45, 0.22, 0.073),
    "white": (0.77, 0.76, 0.69),
    "brick": (0.38, 0.32, 0.22),
    "tile": (0.10, 0.118, 0.126),
}
vertices = []
faces = []
colors = []
random = Random(202)


def mesh(color, points, polygons, variation=0):
    offset = len(vertices)
    vertices.extend(points)
    tint = 1 + random.uniform(-variation, variation)
    rgb = tuple(channel * tint for channel in PALETTE[color]) + (1,)
    for polygon in polygons:
        faces.append(tuple(offset + index for index in polygon))
        colors.append(rgb)


def box(color, x, y, z, width, depth, height, variation=0):
    points = [(x + a*width/2, y + b*depth/2, z + c*height/2)
              for c in (-1, 1) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    mesh(color, points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                         (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], variation)


def rings(color, sections, sides, variation=0):
    points = [point for section in sections for point in section]
    end = len(points) - sides
    polygons = [tuple(reversed(range(sides)))]
    for start in range(0, end, sides):
        for i in range(sides):
            a, b = start + i, start + (i + 1) % sides
            polygons.append((a, b, b + sides, a + sides))
    polygons.append(tuple(range(end, end + sides)))
    mesh(color, points, polygons, variation)


def cylinder(color, x, y, levels):
    sides = 12
    rings(color, [[(x + radius*cos(2*pi*i/sides), y + radius*sin(2*pi*i/sides), z)
                   for i in range(sides)] for z, radius in levels], sides, 0.08)


def bead(color, path, radius, sides=6):
    points = list(map(Vector, path))
    sections = []
    for i, point in enumerate(points):
        tangent = (points[min(i+1, len(points)-1)] - points[max(i-1, 0)]).normalized()
        side = Vector((0, 0, 1)).cross(tangent).normalized()
        up = tangent.cross(side)
        sections.append([point + radius*(cos(2*pi*j/sides)*side + sin(2*pi*j/sides)*up)
                         for j in range(sides)])
    rings(color, sections, sides, 0.12)


# The south approach is Blender -Y and exported glTF +Z.
PLATFORM_WIDTH = 13.2
PLATFORM_DEPTH = 18.4
FLOOR = 1.12
HALL_X = (-5.55, -2.16, 2.16, 5.55)
HALL_Y = (1.35, 4.46, 7.57)
PORCH_X = 2.18
PORCH_Y = (-4.78, -1.70, 1.35)
HALL_END = 6.72
HALL_HALF_SPAN = 4.43
PORCH_HALF_SPAN = 3.45
PORCH_END = -6.06


def platform():
    box("stone", 0, 0, FLOOR/2, 13.02, 18.22, FLOOR)
    for course in range(4):
        z = (course + 0.5)*FLOOR/4
        for axis, length, edge in [(0, PLATFORM_WIDTH, PLATFORM_DEPTH/2),
                                   (1, PLATFORM_DEPTH, PLATFORM_WIDTH/2)]:
            joints = [-length/2] + [i + 0.36*(course % 2)
                                   for i in range(-int(length/2)+1, int(length/2))] + [length/2]
            for a, b in zip(joints, joints[1:]):
                for sign in (-1, 1):
                    middle = (a+b)/2
                    if axis == 0:
                        box("stone", middle, sign*(edge-0.07), z,
                            b-a-0.012, 0.18, 0.272, 0.20)
                    else:
                        box("stone", sign*(edge-0.07), middle, z,
                            0.18, b-a-0.012, 0.272, 0.20)
    for ix in range(16):
        for iy in range(23):
            x, y = (ix-7.5)*0.82, (iy-11)*0.795
            mesh("paving", [(x+a, y+b, FLOOR+0.01) for a, b in
                            [(-0.406, -0.393), (0.406, -0.393),
                             (0.406, 0.393), (-0.406, 0.393)]], [(0,1,2,3)], 0.22)

    # Paired east stair flights and the single west flight on the plan.
    for side, y, width in [(1, -4.04, 1.64), (1, -1.36, 1.08), (-1, -1.36, 1.08)]:
        for step in range(5):
            height = (step+1)*FLOOR/5
            box("stone", side*(8.02-step*0.32), y, height/2,
                0.34, width, height, 0.10)
    for y in (-4.86, -3.22):
        section = [(6.56, 0), (8.22, 0), (8.22, 0.16),
                   (7.89, 0.25), (6.75, 1.19), (6.56, 1.19)]
        rings("stone", [[(x, y+offset, z) for x, z in section]
                        for offset in (-0.105, 0.105)], len(section), 0.08)


def column(x, y):
    box("stone", x, y, FLOOR+0.105, 0.63, 0.60, 0.21, 0.14)
    cylinder("white", x, y, [(1.32, 0.226), (1.68, 0.222)])
    cylinder("red", x, y, [(1.68, 0.222), (4.24, 0.193)])
    box("green", x, y, 4.23, 0.54, 0.51, 0.19)
    for z, width in [(4.38, 0.68), (4.52, 0.95)]:
        box("green", x, y, z, width, 0.27, 0.15)
        box("green", x, y, z, 0.27, width, 0.15)
        box("accent", x, y, z, 0.12, width+0.045, 0.07)


def infill(x, y, length, along_x, lattice=False):
    def panel(color, u, z, width, height, variation=0):
        if along_x:
            box(color, x+u, y, z, width, 0.14, height, variation)
        else:
            box(color, x, y+u, z, 0.14, width, height, variation)

    def painted_face(color, u, z, width, height, variation):
        # A shallow face on each side of the supporting panel.
        for sign in (-1, 1):
            offset = sign*0.073
            corners = [(u-width/2, z-height/2), (u+width/2, z-height/2),
                       (u+width/2, z+height/2), (u-width/2, z+height/2)]
            points = ([(x+v, y+offset, h) for v, h in corners] if along_x
                      else [(x+offset, y+v, h) for v, h in corners])
            order = (0, 1, 2, 3) if (sign == 1) != along_x else (3, 2, 1, 0)
            mesh(color, points, [order], variation)

    if lattice:
        panel("green", 0, 2.61, length, 2.91)
        for col in range(14):
            for row in range(8):
                painted_face("white", (col-6.5)*length/15, 1.96+row*0.255,
                             length/22, 0.18, 0.15)
    else:
        panel("stone", 0, 2.30, length, 2.14)
        spacing = length / 9
        for row in range(18):
            joints = [-length/2] + [(block-4.5+0.5*(row % 2))*spacing
                                    for block in range(1, 9)] + [length/2]
            for a, b in zip(joints, joints[1:]):
                painted_face("brick", (a+b)/2, 1.34+row*0.112,
                             b-a-0.011, 0.10, 0.20)
        panel("red", 0, 3.69, length, 0.55)


def timber():
    for y in (HALL_Y[0], HALL_Y[-1]):
        for x in HALL_X:
            column(x, y)
        box("green", 0, y, 4.37, 11.62, 0.31, 0.30)
        for x in (-3.855, 3.855):
            infill(x, y, 3.08, True, lattice=y == HALL_Y[0])
        for x in (-1.72, 1.72):
            box("white", x, y, 2.66, 0.72, 0.14, 2.34)
            box("green", x, y-0.08, 1.55, 0.72, 0.05, 0.38)
    for x in (HALL_X[0], HALL_X[-1]):
        column(x, HALL_Y[1])
        box("green", x, HALL_Y[1], 4.37, 0.31, 6.68, 0.30)
        for a, b in zip(HALL_Y, HALL_Y[1:]):
            infill(x, (a+b)/2, b-a-0.38, False)
    box("red", 0, HALL_Y[1], 1.21, 11.42, 6.45, 0.16)
    for x in (-PORCH_X, PORCH_X):
        for y in PORCH_Y[:2]:
            column(x, y)
        box("green", x, -1.70, 4.33, 0.28, 6.74, 0.29)
    for y in PORCH_Y[:2]:
        box("red", 0, y, 4.30, 4.85, 0.24, 0.26)


def hall_roof(x, y):
    across = abs(y-HALL_Y[1])/HALL_HALF_SPAN
    return 4.60 + 2.43*max(0.0, 1-across)**1.46 + 0.27*(x/HALL_END)**4


def porch_roof(x, y):
    across = abs(x)/PORCH_HALF_SPAN
    return 4.52 + 1.79*max(0.0, 1-across)**1.45 + 0.10*((y+1.2)/4.86)**4


def roof_panel(profile, xs, ys, thickness):
    width = len(xs)
    points = [(x, y, profile(x, y)) for y in ys for x in xs]
    polygons = [(i, i+1, i+width+1, i+width) for i in range(width*(len(ys)-1))
                if (i+1) % width]
    count = len(points)
    points.extend((x, y, z-thickness) for x, y, z in points[:count])
    skin = [tuple(count + i for i in reversed(face)) for face in polygons]
    border = (list(range(width)) + list(range(2*width-1, count, width))
              + list(range(count-2, count-width-1, -1))
              + list(range(count-2*width, 0, -width)))
    for a, b in zip(border, border[1:] + border[:1]):
        skin.append((b, a, a+count, b+count))
    mesh("tile", points, polygons + skin)


def gable(profile, stations, cross_section, lower_edge, inset):
    """Model the hanging boards separately to show the curved lower edge."""
    dx, dy = inset
    for a, b in zip(stations, stations[1:]):
        pa, pb = cross_section(a), cross_section(b-0.012)
        front = [(*pa, lower_edge(a)), (*pb, lower_edge(b)),
                 (*pb, profile(*pb)-0.13), (*pa, profile(*pa)-0.13)]
        back = [(x+dx, y+dy, z) for x, y, z in front]
        mesh("red", front+back, [(0, 1, 2, 3), (7, 6, 5, 4), (1, 0, 4, 5),
                                 (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)], 0.19)
    path = [(*cross_section(s), profile(*cross_section(s))+0.13) for s in stations]
    bead("white", path, 0.125)
    for x, y, z in path:
        bead("tile", [(x-dx*0.46, y-dy*0.46, z-0.13),
                      (x+dx*0.62, y+dy*0.62, z-0.13)], 0.084, 8)


def roofs():
    hall_x = [HALL_END*i/24 for i in range(-24, 25)]
    hall_y = [HALL_Y[1]+HALL_HALF_SPAN*i/16 for i in range(-16, 17)]
    porch_x = [PORCH_HALF_SPAN*i/14 for i in range(-14, 15)]
    porch_y = [PORCH_END+(4.20-PORCH_END)*i/32 for i in range(33)]
    roof_panel(hall_roof, hall_x[::2], hall_y[::2], 0.19)
    roof_panel(porch_roof, porch_x[::2], porch_y[::2], 0.16)

    for x in hall_x:
        for side in (-1, 1):
            ys = (HALL_Y[1]+side*HALL_HALF_SPAN*i/6 for i in range(7))
            bead("tile", [(x, y, hall_roof(x, y)+0.043) for y in ys], 0.075, 5)
    for y in porch_y:
        for side in (-1, 1):
            xs = (side*PORCH_HALF_SPAN*i/6 for i in range(7))
            bead("tile", [(x, y, porch_roof(x, y)+0.043) for x in xs], 0.075, 5)
    for y in (hall_y[0], hall_y[-1]):
        bead("green", [(x, y, hall_roof(x,y)-0.19) for x in hall_x], 0.10)
    for side in (-1, 1):
        x = side*PORCH_HALF_SPAN
        bead("green", [(x,y,porch_roof(x,y)-0.17) for y in porch_y], 0.09)
        gable(hall_roof, hall_y, lambda y: (side*HALL_END, y),
              lambda y: 3.80+0.82*((y-HALL_Y[1])/HALL_HALF_SPAN)**2, (-side*0.24, 0))
    gable(porch_roof, porch_x, lambda x: (x, PORCH_END),
          lambda x: 3.71+0.73*(x/PORCH_HALF_SPAN)**2, (0, 0.24))

    bead("white", [(x, HALL_Y[1], hall_roof(x, HALL_Y[1])+0.17) for x in hall_x], 0.16)
    bead("white", [(0,y,porch_roof(0,y)+0.16) for y in porch_y], 0.145)
    for x, y, z, dx, dy in [
        (-HALL_END,HALL_Y[1],hall_roof(-HALL_END,HALL_Y[1]),-0.26,0),
        (HALL_END,HALL_Y[1],hall_roof(HALL_END,HALL_Y[1]),0.26,0),
        (0,PORCH_END,porch_roof(0,PORCH_END),0,-0.25),
    ]:
        bead("tile", [(x,y,z+0.18), (x+dx*0.5,y+dy*0.5,z+0.34),
                      (x+dx,y+dy,z+0.31)], 0.115)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    platform()
    timber()
    roofs()
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, color in zip(data.polygons, colors):
        for index in polygon.loop_indices:
            layer.data[index].color = color

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    material = bpy.data.materials.new("Painted timber, tile and stone")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.85
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    with TemporaryDirectory() as folder:
        draft = Path(folder) / OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(draft), export_format="GLB",
                                 export_yup=True, export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(draft),
             "-o", str(OUTPUT), "-vp", "14"], check=True)


def verify_geometry(scene):
    def hit(origin, direction):
        found, location, *_ = scene.ray_cast(
            bpy.context.evaluated_depsgraph_get(), Vector(origin), Vector(direction))
        return location if found else None

    # The center of the front gable screen hangs lower than the outer boards.
    for x in (-2.41, 2.41):
        point = hit((x, -12, 4.0), (0, 1, 0))
        assert point is None or point.y > PORCH_END+0.25, "screen edge hangs too low"
    point = hit((0.11, -12, 4.0), (0, 1, 0))
    assert point is not None and abs(point.y-PORCH_END) < 0.03, "missing center screen"
    assert hit((0.11, -12, 2.8), (0, 1, 0)) is None, "porch passage is blocked"

    # Sample the first and last tread, plus the gap between the two east flights.
    for side, y in [(1, -4.04), (1, -1.36), (-1, -1.36)]:
        for x, expected in [(8.02, FLOOR/5), (6.74, FLOOR)]:
            point = hit((side*x, y, 2), (0, 0, -1))
            assert point is not None and abs(point.z-expected) < 0.01, "incorrect stair tread"
    assert hit((7.65, -2.5, 2), (0, 0, -1)) is None, "east flights have merged"

    porch_peak = hit((0.0, -5.7, 10), (0, 0, -1))
    hall_peak = hit((0.0, HALL_Y[1], 10), (0, 0, -1))
    assert porch_peak is not None and hall_peak is not None and hall_peak.z > porch_peak.z+0.5
    assert hit((5.6, -5.7, 10), (0, 0, -1)).z < FLOOR+0.03, "T-plan corner filled"
    base = hit((0, -8, -2), (0, 0, 1))
    assert base is not None and abs(base.z) < 0.01, "base is off the ground plane"
    print("Reimport checks passed for gable apron, passage, stairs, terrace and T-shaped roof", flush=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    verify_geometry(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 690
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.color = (0.32, 0.32, 0.32)
    bpy.ops.object.light_add(type="SUN", rotation=(0.65, -0.55, -0.24))
    bpy.context.object.data.energy = 2.5
    bpy.context.object.data.angle = 0.18
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.015))
    ground = bpy.data.materials.new("Neutral review ground")
    ground.diffuse_color = (0.14, 0.18, 0.115, 1.0)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    for name, position, aim, lens in [
        ("approach", (-21, -27, 3.4), (0, 0, 3.5), 46),
        ("east-stairs-and-gable", (22, -14, 3.2), (0, -0.7, 3.6), 44),
    ]:
        scene.camera.location = position
        scene.camera.data.lens = lens
        scene.camera.rotation_euler = (Vector(aim)-scene.camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

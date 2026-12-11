"""Build the Gimpo Jangneung ceremonial hall. Use -- --review for Blender views."""

from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

ASSET = "gimpo-jangneung-jeongjagak"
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
    "blue": (0.075, 0.135, 0.26),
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


def platform():
    box("stone", 0, 0.05, 0.34, 14.9, 13.52, 0.68)
    for row in range(3):
        z = 0.12 + 0.225*row
        for side in (-1, 1):
            joints = [-7.55] + [-7.55 + 1.51*i + 0.17*(-1)**row for i in range(1, 10)] + [7.55]
            for left, right in zip(joints, joints[1:]):
                box("stone", (left+right)/2, side*6.78+0.05, z,
                    right-left-0.008, 0.16, 0.218, 0.14)
            for column in range(9):
                y = -5.95 + 1.5*column + 0.08*(-1)**row
                box("stone", side*7.48, y, z, 0.17, 1.48, 0.218, 0.14)
    for row in range(17):
        for column in range(19):
            x = (column-9)*0.78
            y = (row-8)*0.785 + 0.05
            a, b = 0.387, 0.3895
            mesh("paving", [(x-a, y-b, 0.701), (x+a, y-b, 0.701),
                            (x+a, y+b, 0.701), (x-a, y+b, 0.701)], [(0, 1, 2, 3)], 0.20)
    # East pair and west service flight ascend across the side of the terrace.
    for side, y, width in [(1, -3.34, 1.17), (1, -4.9, 1.05), (-1, -4.5, 1.12)]:
        for step in range(3):
            height = 0.23*(step+1)
            x = side*(8.32 - 0.31*step)
            box("stone", x, y, height/2, 0.34, width, height, 0.09)
    box("stone", 0, 0.5, 0.77, 11.6, 0.63, 0.14)
    box("stone", 0, 0.92, 0.77, 11.6, 0.23, 0.14)


def column(x, y):
    box("stone", x, y, 0.77, 0.58, 0.57, 0.14)
    cylinder("white", x, y, [(0.83, 0.214), (1.22, 0.214)])
    cylinder("blue", x, y, [(1.22, 0.215), (1.27, 0.213)])
    cylinder("red", x, y, [(1.27, 0.212), (3.78, 0.189)])
    box("green", x, y, 3.77, 0.47, 0.47, 0.18)
    for z, span in [(3.89, 0.62), (4.01, 0.84)]:
        box("green", x, y, z, span, 0.26, 0.12)
        box("green", x, y, z, 0.25, span, 0.12)
    box("accent", x, y, 4.03, 0.15, 0.39, 0.14)


def screens(x0, x1, y):
    panel_width = (x1-x0)/4
    for panel in range(4):
        x = x0 + (panel+0.5)*panel_width
        box("green", x, y, 1.18, panel_width-0.035, 0.12, 0.73, 0.10)
        for sign in (-1, 1):
            box("green", x + sign*(panel_width/2-0.048), y, 2.15, 0.072, 0.14, 2.57)
        for z in (1.54, 2.18, 3.39):
            box("green", x, y, z, panel_width-0.035, 0.15, 0.08)
        for bar in range(7):
            offset = panel_width*(bar-3)/8
            box("green", x+offset, y, 2.46, 0.033, 0.07, 1.81)


def timber():
    hall_x = (-5.55, -1.93, 1.93, 5.55)
    hall_y = (0.59, 5.64)
    for y in hall_y:
        for x in hall_x:
            column(x, y)
        box("red", 0, y, 3.52, 11.53, 0.25, 0.29)
        box("green", 0, y, 3.88, 11.85, 0.27, 0.31)
        screens(hall_x[0]+0.2, hall_x[1]-0.2, y)
        screens(hall_x[2]+0.2, hall_x[3]-0.2, y)
        for x in (-1.49, 1.49):
            box("green", x, y, 1.27, 0.62, 0.14, 0.73)
            box("white", x, y, 2.89, 0.62, 0.11, 0.94)
    box("red", 0, 3.11, 0.78, 11.36, 5.26, 0.13)
    for x in (hall_x[0], hall_x[-1]):
        box("red", x, 3.11, 2.12, 0.16, 5.0, 2.73)
        box("green", x, 3.11, 3.83, 0.25, 5.49, 0.32)
        column(x, 3.11)
    for x in (-3.10, 3.10):
        for y in (-5.42, -2.42, 0.19):
            column(x, y)
        box("green", x, -2.62, 3.90, 0.26, 6.45, 0.31)
    box("red", 0, -5.42, 3.83, 6.62, 0.22, 0.33)


def hall_roof(x, y):
    slope = 1 - abs(y-3.11)/4.15
    return 4.18 + 2.13*slope**1.48 + 0.22*(x/6.57)**6


def porch_roof(x, y):
    slope = 1 - abs(x)/4.17
    return 4.04 + 1.87*slope**1.47 + 0.15*((y+2.4)/4.65)**6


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


def gable(profile, stations, cross_section, lower_edge, thickness):
    """Close a gable with individual timber boards and a pale mortar verge."""
    for a, b in zip(stations, stations[1:]):
        left, right = cross_section(a), cross_section(b-0.012)
        top_left, top_right = profile(*left)-0.13, profile(*right)-0.13
        dx, dy = thickness
        front = [(*left, lower_edge(a)), (*right, lower_edge(b)),
                 (*right, top_right), (*left, top_left)]
        back = [(x+dx, y+dy, z) for x, y, z in front]
        # Alternate grain shades through vertex colors and physical seams.
        mesh("red", front+back, [(0, 1, 2, 3), (7, 6, 5, 4), (1, 0, 4, 5),
                                (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)], 0.17)
    path = [(*cross_section(a), profile(*cross_section(a))+0.085) for a in stations]
    bead("white", path, 0.13)
    for x, y, z in path:
        # Circular end tiles just below the pale verge.
        dx, dy = thickness
        bead("tile", [(x-dx*0.17, y-dy*0.17, z-0.12),
                      (x+dx*0.6, y+dy*0.6, z-0.12)], 0.083, 8)


def roofs():
    hall_x = [i*6.57/24 for i in range(-24, 25)]
    hall_y = [3.11+i*4.15/12 for i in range(-12, 13)]
    porch_x = [i*4.17/16 for i in range(-16, 17)]
    porch_y = [-6.91+i*9.16/24 for i in range(25)]
    roof_panel(hall_roof, hall_x, hall_y, 0.19)
    roof_panel(porch_roof, porch_x, porch_y, 0.16)
    for x in hall_x:
        for side in (-1, 1):
            path = [(x, y, hall_roof(x, y)+0.046)
                    for y in (3.11+side*i*4.15/7 for i in range(8))]
            bead("tile", path, 0.078)
    for y in porch_y:
        for side in (-1, 1):
            path = [(x, y, porch_roof(x, y)+0.045)
                    for x in (side*i*4.17/6 for i in range(7))]
            bead("tile", path, 0.082)
    bead("white", [(x, 3.11, hall_roof(x, 3.11)+0.09) for x in hall_x], 0.145)
    bead("tile", [(x, 3.11, hall_roof(x, 3.11)+0.215) for x in hall_x], 0.091)
    bead("tile", [(0, y, porch_roof(0, y)+0.14) for y in porch_y], 0.145)
    for side in (-1, 1):
        gable(hall_roof, hall_y, lambda y: (side*6.57, y),
              lambda y: 3.39+0.035*(y-3.11)**2, (-side*0.28, 0))
    gable(porch_roof, porch_x, lambda x: (x, -6.91),
          lambda x: 3.25+0.38*(x/4.17)**2, (0, 0.22))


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


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 760
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.color = (0.25, 0.25, 0.25)
    bpy.ops.object.light_add(type="SUN", rotation=(0.46, -0.54, -0.52))
    bpy.context.object.data.energy = 2.7
    bpy.context.object.data.angle = 0.17
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.015))
    ground = bpy.data.materials.new("Neutral review ground")
    ground.diffuse_color = (0.19, 0.22, 0.16, 1.0)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.camera.data.lens = 54
    for name, position, aim in [
        ("approach", (0, -34, 2.4), (0, 0, 3.26)),
        ("porch-and-roof", (19, -24, 14), (0, -0.3, 3.1)),
    ]:
        scene.camera.location = position
        scene.camera.rotation_euler = (Vector(aim)-scene.camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    export()
    if "--review" in sys.argv:
        review()

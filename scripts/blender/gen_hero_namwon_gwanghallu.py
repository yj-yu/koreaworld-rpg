"""Original Gwanghallu exterior. Run with Blender --background --python."""

from math import ceil
from pathlib import Path
from random import Random
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, bracket, mesh, parts, post, tube,
)

ASSET = "namwon-gwanghallu"
ROOT = Path(__file__).resolve().parents[2]
FLOOR = 2.37
FRONT = -5.45
MAIN_X = (-7.65, -4.77, -1.53, 1.66, 4.77, 7.65)
MAIN_Y = (FRONT, -2.22, 0, 2.22, 5.45)


def tiled_slope(group, surface, width, double_eave):
    courses = ceil(width/0.54)
    rows = (0, 0.16, 0.34, 0.5, 0.67, 0.84, 1)

    def point(u, t, lift):
        x, y, z = surface(u, t)
        return (x, y, z+lift)

    for i in range(courses):
        start = -1+2*i/courses
        middle = start+1/courses
        end = start+2/courses
        grid = [point(u, t, lift*(1-0.45*t)) for t in rows
                for u, lift in ((start, 0), (middle, 0.068), (end, 0))]
        faces = [(3*j+k, 3*j+k+1, 3*j+k+4, 3*j+k+3)
                 for j in range(len(rows)-1) for k in range(2)]
        across = Vector(grid[2])-Vector(grid[0])
        uphill = Vector(grid[3])-Vector(grid[0])
        reverse = across.cross(uphill).z < 0
        mesh(group, "tile", grid, [f[::-1] for f in faces] if reverse else faces,
             0.19, smooth=True)
        fascia = grid[:3] + [point(u, 0, -0.09) for u in (start, middle, end)]
        faces = [(0, 1, 4, 3), (1, 2, 5, 4)]
        mesh(group, "tile", fascia, faces if reverse else [f[::-1] for f in faces])
        if i % 2 == 0:
            tube(group, "jade", [point(middle, 0, -0.22),
                                  point(middle, 0.32, -0.40)], 0.06, 4)

    tube(group, "wood", [point(i/8, 0, -0.13) for i in range(-8, 9)], 0.086)
    if double_eave:
        tube(group, "jade", [point(i/8, 0, -0.25) for i in range(-8, 9)], 0.073)


def roof(group, center, half_length, half_depth, ridge_half, gable_depth,
         eave, shoulder, crest, rotation=False, ridge_exponent=4):
    """A paljak roof, with a lower end hip and a timber gable above it."""
    def world(x, y, z):
        if rotation:
            x, y = -y, x
        return x + center[0], y + center[1], z

    def lower(u, t):
        return eave + (shoulder - eave) * t**1.7 + u**8 * (0.47 - 0.24*t)

    def slope(u, t, side):
        if t <= 0.5:
            s = 2*t
            return world(u*(half_length+(ridge_half-half_length)*s),
                         side*(half_depth+(gable_depth-half_depth)*s), lower(u, s))
        s = 2*t-1
        # Blend the ridge correction in above the existing hip shoulder.
        lift = u**4*(0.23+0.37*s) + 0.60*s*(u**ridge_exponent-u**4)
        return world(u*ridge_half, side*gable_depth*(1-s),
                     shoulder+(crest-shoulder)*(0.23*s+0.77*s**1.65)
                     + lift)

    def hip(u, t, side):
        return world(side*(half_length+(ridge_half-half_length)*t),
                     u*(half_depth+(gable_depth-half_depth)*t), lower(u, t))

    for side in (-1, 1):
        tiled_slope(group, lambda u, t: slope(u, t, side), half_length*2, not rotation)
        tiled_slope(group, lambda u, t: hip(u, t, side), half_depth*2, not rotation)
        rim = [slope(side, t, -1) for t in (0.5, 0.67, 0.84, 1)]
        rim += [slope(side, t, 1) for t in (0.84, 0.67, 0.5)]
        gable = rim + [hip(i/8, 1, side) for i in range(7, -8, -1)]
        face = tuple(range(len(gable)))
        mesh(group, "wood", gable, [face[::-1] if side > 0 else face])
        # Narrow battens give the recessed end gable a vertical board rhythm.
        for i in range(-7, 8):
            u = i/8
            height = slope(side, 1-abs(u)/2, 1)[2]
            bottom = lower(u, 1)
            if height > bottom+0.10:
                point = world(side*(ridge_half+0.015), u*gable_depth, (height+bottom)/2)
                size = (0.047, 0.035, height-bottom-0.07)
                box(group, "wood", point, size if not rotation else (size[1], size[0], size[2]), 0.18)
        for face in (-1, 1):
            tube(group, "ridge", [slope(side, i/24, face) for i in range(25)], 0.09)
    tube(group, "ridge", [slope(i/12, 1, 1) for i in range(-12, 13)], 0.13)


def stone_pier(group, x, y):
    box(group, "stone", (x, y, 0.24), (0.79, 0.77, 0.22), 0.19)
    profile = [(0.32, 0.33), (0.54, 0.28), (FLOOR-0.11, 0.235)]
    vertices = [(x+sx*r, y+sy*r, z) for z, r in profile
                for sx, sy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    faces = [(3, 2, 1, 0), (8, 9, 10, 11)]
    for base in (0, 4):
        for i in range(4):
            a, b = base+i, base+(i+1)%4
            faces.append((a, b, b+4, a+4))
    mesh(group, "stone", vertices, faces, 0.20)


def timber(group, x, y, base, top, radius):
    post(group, "wood", x, y, [(base, radius, radius),
         (base+(top-base)*0.32, radius*1.03, radius*1.03),
         (top, radius*0.82, radius*0.82)], 12)


def pierced_apron(group, center, pitch, y):
    """Extrude a three-lobed opening through a pond-facing apron board."""
    # Fractions of the panel pitch, and heights above the deck, estimated from the front photo.
    profile = ((-0.21, 0.185), (-0.16, 0.215), (-0.09, 0.209),
               (0, 0.230), (0.09, 0.209), (0.16, 0.215), (0.21, 0.185))
    upper = [(center + u*pitch, FLOOR + height) for u, height in profile]
    lower = [(x, 2*(FLOOR + 0.185) - z) for x, z in reversed(upper[1:-1])]
    opening = upper + lower
    left, right = center - pitch/2, center + pitch/2
    corners = [(left, FLOOR + 0.285), (right, FLOOR + 0.285),
               (right, FLOOR + 0.085), (left, FLOOR + 0.085)]
    # The apron faces surround the opening, with separate faces inside the cut.
    section = opening + corners
    tips = len(upper) - 1
    count = len(opening)
    stride = len(section)
    face_bands = (tuple(range(tips + 1)) + (count + 1, count),
                  tuple(range(tips, count)) + (0, count + 3, count + 2),
                  (0, count, count + 3), (tips, count + 2, count + 1))
    vertices = [(x, depth, z) for depth in (y - 0.0275, y + 0.0275)
                for x, z in section]
    faces = list(face_bands)
    faces.extend(tuple(i + stride for i in reversed(face)) for face in face_bands)
    for i in range(count):
        j = (i + 1) % count
        faces.append((i, i + stride, j + stride, j))
    for i in range(4):
        a, b = count + i, count + (i + 1) % 4
        faces.append((a, b, b + stride, a + stride))
    mesh(group, "trim", vertices, faces)


def pond_rail(group, start, end, fixed, along_x, *, pierced=False):
    """Rail with shaped uprights over a painted lower apron."""
    span = end-start
    sections = ceil(span/0.69)
    pitch = span/sections

    def member(color, along, level, length, depth, height):
        xy = (along, fixed) if along_x else (fixed, along)
        plan = (length, depth) if along_x else (depth, length)
        box(group, color, (*xy, FLOOR+level), (*plan, height))

    member("wood", (start+end)/2, 0.05, span, 0.18, 0.14)
    member("wood", (start+end)/2, 0.68, span, 0.14, 0.085)
    for i in range(sections):
        center = start+(i+0.5)*pitch
        if pierced:
            pierced_apron(group, center, pitch, fixed)
        else:
            for z in (0.125, 0.25):
                member("trim", center, z, pitch, 0.11, 0.07)
            member("trim", start+i*pitch, 0.19, 0.39, 0.11, 0.11)
    for i in range(sections+1):
        x, y = (start+i*pitch, fixed) if along_x else (fixed, start+i*pitch)
        post(group, "wood", x, y, [(FLOOR, 0.072, 0.072),
             (FLOOR+0.26, 0.052, 0.052), (FLOOR+0.55, 0.041, 0.041),
             (FLOOR+0.68, 0.071, 0.071)], 4)


def frame(group, xs, ys, top, radius, tiers, piers):
    for x, y in piers:
        stone_pier(group, x, y)
        timber(group, x, y, FLOOR-0.07, top, radius)
        if y in (ys[0], ys[-1]):
            bracket(group, x, y, top, -1 if y == ys[0] else 1, 1, tiers)
        if x in (xs[0], xs[-1]):
            bracket(group, x, y, top, -1 if x == xs[0] else 1, 0, tiers)
    for y in (ys[0], ys[-1]):
        for z, h, c in ((top-0.12, 0.32, "jade"), (top+0.27, 0.30, "trim")):
            box(group, c, ((xs[0]+xs[-1])/2, y, z), (xs[-1]-xs[0]+0.36, 0.38, h))
    for x in (xs[0], xs[-1]):
        box(group, "jade", (x, (ys[0]+ys[-1])/2, top+0.04),
            (0.38, ys[-1]-ys[0]+0.36, 0.53))
    for x in xs[1:-1]:
        box(group, "wood", (x, (ys[0]+ys[-1])/2, top+0.50),
            (0.30, ys[-1]-ys[0]+0.48, 0.30))


def main_pavilion():
    group = "main-pavilion"
    box(group, "stone", (0, 0, 0.09), (16.25, 11.60, 0.18))
    box(group, "deck", (0, 0, FLOOR-0.07), (16.08, 11.56, 0.14))
    for i in range(23):
        box(group, "deck", (-7.7+i*0.7, 0, FLOOR+0.003),
            (0.694, 11.51, 0.009), 0.17)
    piers = [(x, y) for x in MAIN_X for y in MAIN_Y
             if x in (MAIN_X[0], MAIN_X[-1]) or y in (MAIN_Y[0], MAIN_Y[1], MAIN_Y[-1])]
    frame(group, MAIN_X, MAIN_Y, 5.38, 0.24, 2, piers)
    pond_rail("pond-apron-and-rail", -8.02, 8.02, -5.75, True, pierced=True)
    pond_rail(group, -5.75, 5.75, -7.99, False)
    pond_rail(group, 0.05, 5.75, 7.99, False)
    pond_rail(group, -8.02, -1.53, 5.75, True)
    pond_rail(group, 1.66, 8.02, 5.75, True)
    box(group, "wood", (0.06, -5.85, 5.22), (2.20, 0.14, 0.61))
    box(group, "plaque", (0.06, -5.93, 5.22), (2.06, 0.04, 0.48))
    for x in (-9.16, 9.16):
        for y in (-7.52, 7.52):
            if x > 0 and y < 0:
                # The south-east pole sits beside the shared deck and wing roof.
                y = -7.34
            post(group, "stone", x, y, [(0, 0.21, 0.21), (0.48, 0.13, 0.13)], 8)
            timber(group, x, y, 0.42, 6.27, 0.077)
    # KHS south elevation A-06 shows a shallow rise across the span.
    roof("main-roof", (0, 0), 10.45, 8.10, 7.05, 4.4, 6.10, 8.04, 11.29,
         ridge_exponent=2)


def east_wing():
    group = "east-yoseongak"
    xs = (7.65, 10.28, 13.17, 17.35)
    ys = (FRONT, -2.72, 0)
    box(group, "stone", (12.85, -2.73, 0.09), (10.60, 6.12, 0.18))
    box(group, "deck", (12.85, -2.71, FLOOR-0.06), (10.50, 6.06, 0.12))
    frame(group, xs, ys, 4.60, 0.18, 1,
          [(x, y) for x in xs[1:] for y in ys if x == xs[-1] or y != ys[1]])
    rng = Random(281)
    for row in range(6):
        for i in range(11):
            x = 10.32 + (i+0.5+(row%2)*0.3)*0.53
            box(group, "stone", (x, -4.11+rng.uniform(-0.035, 0.035), 0.31+row*0.36),
                (0.53, 2.65, 0.357), 0.22)
    for y in (-4.93, -1.44):
        box(group, "jade", (13.17, y, 3.36), (5.78, 0.10, 1.97))
        for i in range(11):
            box(group, "trim", (10.43+i*0.55, y, 3.38), (0.05, 0.13, 1.90))
    for x in (10.28, 16.06):
        box(group, "jade", (x, -3.18, 3.36), (0.13, 3.50, 1.97))
    pond_rail("pond-apron-and-rail", 8.02, 17.72, -5.75, True, pierced=True)
    pond_rail(group, -5.75, 0.24, 17.72, False)
    pond_rail(group, 8.01, 17.72, 0.24, True)
    roof("wing-roof", (13.97, -2.72), 5.64, 4.50, 2.43, 2.17, 4.98, 6.43, 8.09)
    roof("wing-junction-roof", (8.93, -2.72), 3.42, 4.42, 2.39, 1.85, 5.40, 6.61, 8.62)


def north_stair():
    group = "north-wolrang"
    for x in (-1.53, 1.66):
        for y, top in ((5.45, 5.25), (7.91, 4.67), (10.36, 3.87), (12.82, 3.05)):
            post(group, "stone", x, y, [(0, 0.31, 0.30), (0.42, 0.26, 0.24)], 7)
            timber(group, x, y, 0.40, top, 0.21)
            bracket(group, x, y, top-0.07, -1 if x < 0 else 1, 0, 1)
        for y, height in ((6.68, 4.90), (9.14, 4.11), (11.59, 3.32)):
            box(group, "jade", (x, y, height), (0.35, 2.62, 0.28))
    for step in range(14):
        height = 0.18+(FLOOR-0.18)*(step+1)/14
        box(group, "deck", (0.065, 12.52-step*0.36, height-0.08),
            (2.91, 0.38, 0.16))
    box(group, "deck", (0.065, 6.55, FLOOR-0.08), (3.37, 2.64, 0.16))
    for x in (-1.29, 1.42):
        tube(group, "wood", [(x, 12.65, 0.9), (x, 7.80, 3.02), (x, 5.38, 3.02)], 0.06)
    for index, (y, eave) in enumerate(((6.62, 4.96), (9.21, 4.20), (11.95, 3.39))):
        roof(f"stair-roof-{index+1}", (0.065, y), 2.19, 2.85, 1.09, 1.61,
             eave, eave+0.46, eave+1.55, rotation=True)


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    PALETTE.update(wood=(0.24, 0.053, 0.037), stone=(0.44, 0.40, 0.32),
                   tile=(0.10, 0.115, 0.14), trim=(0.145, 0.31, 0.23))
    main_pavilion()
    east_wing()
    north_stair()

    material = bpy.data.materials.new("Painted timber, stone and tile")
    material.use_nodes = True
    material.use_backface_culling = False
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.84
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for name, (vertices, faces, colors, shading) in parts.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(obj)
        data.materials.append(material)
        layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, rgba, smooth in zip(data.polygons, colors, shading):
            polygon.use_smooth = smooth
            for index in polygon.loop_indices:
                layer.data[index].color = rgba
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

    for obj in bpy.context.selected_objects:
        obj.select_set("roof" not in obj.name)
    bpy.context.view_layer.objects.active = bpy.data.objects["main-pavilion"]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.join()
    bpy.context.object.name = ASSET
    bpy.context.object.data.name = ASSET
    with TemporaryDirectory() as directory:
        raw = Path(directory) / f"{ASSET}.glb"
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                 export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(ROOT / "public/models/heroes" / raw.name),
             "-vp", "15", "-si", "0.70", "-se", "0.005", "-kn", "-km"], check=True)


if __name__ == "__main__":
    export()

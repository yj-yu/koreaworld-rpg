"""Original Gangneung Gyeongpodae exterior, Blender -Y facing Gyeongpoho.

blender --background --python scripts/blender/gen_hero_gangneung_gyeongpodae.py
Refer to contributions/assets/gangneung-gyeongpodae.json for evidence and estimates.
"""
from math import hypot, cos, sin, pi
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jecheon_cheongpung_hanbyeongnu import (
    PALETTE, box, bracket, mesh, parts, post, ring_faces, tube,
)
from gen_hero_namwon_gwanghallu import roof

ROOT = Path(__file__).resolve().parents[2]
ID = "gangneung-gyeongpodae"
XS = (-7.05, -4.23, -1.47, 1.47, 4.23, 7.05)
YS = (-4.92, -2.98, -1.10, 1.10, 2.98, 4.92)
DECK = 5.12
PALETTE.update(
    leaves=(.217, .278, .090), turf=(0.175, 0.23, 0.098), stone=(0.45, 0.42, 0.35),
    wood=(0.30, 0.052, 0.037), rail=(0.175, 0.042, 0.024),
    lime=(0.72, 0.65, 0.50), lattice=(0.21, 0.38, 0.28),
    tile=(0.087, 0.101, 0.125), ridge=(0.165, 0.18, 0.199),
)


def terrace():
    # Terrarium z14 drops almost 4 m from the rear to the lake. The submerged
    # foot of this bank is a terrain join, not a storey of the pavilion.
    outline = [(-.88, -1), (.88, -1), (1, -.84), (1, .84),
               (.88, 1), (-.88, 1), (-1, .84), (-1, -.84)]
    profile = [(9.10, 7.65, 0), (8.52, 6.59, 3.75), (7.94, 5.81, 4.77)]
    mesh(ID, "turf", [(x*w, y*d, z) for w, d, z in profile for x, y in outline],
         ring_faces(8, 3), smooth=True)
    box(ID, "stone", (0, 0, 4.81), (15.33, 10.97, .16))
    # Grass and short hedges at the lake edge break up the exposed slope.
    for i in range(-8, 9):
        z = 4.61 + .13*cos(1.76*i)
        post(ID, "leaves", .82*i, -6.04, [(4.13, .37, .31), (z, .59, .40),
             (z+.18, .35, .28)], 6, .18)
    for i in range(-6, 7):
        x = i*1.13
        tube(ID, "stone", [(x-1, -7.38, 1.17), (x, -6.59, 3.92)], .038, 4)
    for step in range(4):
        box(ID, "stone", (0, 5.46 + .33*step, 4.48 - .23*step),
            (2.77, .50, .84))
    box(ID, "rail", (0, 0, DECK - .13), (14.55, 10.29, .24))
    for i in range(29):
        box(ID, "deck", ((i - 14)*.50, 0, DECK), (.493, 10.29, .05), .16)


def verandas():
    # The raised north and south end bays flank the lower central floor.
    for side in (-1, 1):
        box(ID, "deck", (side*5.72, 0, DECK + .19), (2.82, 10.12, .37))
        box(ID, "deck", (side*5.72, -2.96, DECK + .53), (2.82, 4.2, .31))
        for x, y, w, d in [(side*5.72, -5.02, 2.84, .10),
                           (side*7.10, -2.96, .10, 4.15)]:
            box(ID, "rail", (x, y, DECK + .91), (w, d, .51))
            for z in (.72, 1.16):
                box(ID, "wood", (x, y, DECK + z), (w+.08, d+.08, .075))
            for k in range(-2, 3):
                dx, dy = (k*.53, 0) if w > d else (0, k*.8)
                box(ID, "wood", (x+dx, y+dy, DECK+.94), (.14, .14, .42))

    # Turned supports below the rail, leaving clean openings between posts.
    for z, color in ((.09, "jade"), (.54, "wood")):
        box(ID, color, (0, -5.13, DECK+z), (8.68, .12, .10))
    for i in range(-10, 11):
        post(ID, "rail", i*.409, -5.13,
             [(DECK-.09, .046, .041), (DECK+.17, .080, .066),
              (DECK+.55, .040, .042)], 4, lean=[(0, 0), (0, -.072), (0, 0)])


def frame():
    for x in XS:
        for y in YS:
            if abs(x) < 7 and abs(y) < 4:
                continue
            post(ID, "wood", x, y, [(DECK, .17, .17), (7.96, .139, .139)], 10)
            if abs(x) > 7:
                bracket(ID, x, y, 7.79, -1 if x < 0 else 1, 0, 2)
            if abs(y) > 4:
                bracket(ID, x, y, 7.79, -1 if y < 0 else 1, 1, 2)
        box(ID, "wood", (x, 0, 8.22), (.29, 11.39, .26))
    for side in (-1, 1):
        for height, color, width in [(7.84, "wood", .21), (8.00, "trim", .115),
                                     (8.15, "jade", .21), (8.31, "ochre", .055)]:
            box(ID, color, (0, side*4.92, height), (14.66, .29, width))
            box(ID, color, (side*7.05, 0, height), (.29, 10.17, width))
        box(ID, "jade", (0, side*5.46, 8.44), (15.21, .26, .27))
        box(ID, "jade", (side*7.50, 0, 8.44), (.23, 10.78, .27))
        # Painted floral ends of the projecting rafters and bracket blocks.
        for x in XS:
            for color, radius, dy in [("rail", .205, 5.61), ("ochre", .148, 5.62),
                                      ("jade", .104, 5.63), ("lime", .048, 5.64)]:
                ring = [(x+radius*cos(i*pi/4), side*dy, 8.09+radius*sin(i*pi/4))
                        for i in range(8)]
                mesh(ID, color, ring, [tuple(range(8))])
            box(ID, "wood", (x, side*5.52, 8.18), (.34, .17, .50))
        # Pale end gables framed by red bargeboards.
        for i in range(12):
            half = 2.30*(1-i/12)**1.24
            box(ID, "lime", (side*5.60, 0, 10.48+i*.155),
                (.041, 2*half, .153), .12)
        for end in (-1, 1):
            tube(ID, "wood", [(side*5.63, end*y, z) for y, z in
                 [(0, 12.39), (.6, 11.77), (1.3, 11.16), (2.33, 10.54)]], .119)
        # Lattice screens behind the open bays.
        for y in (2.04, 3.95):
            x = side*7.04
            box(ID, "wood", (x, y, 6.56), (.15, 1.89, 2.45))
            box(ID, "lattice", (x, y, 6.93), (.17, 1.70, 1.15))
            for j in range(-4, 5):
                box(ID, "jade", (x, y+j*.18, 6.93), (.19, .026, 1.15))
            for j in range(-1, 2):
                box(ID, "jade", (x, y, 6.93+j*.28), (.20, 1.73, .029))


def plaque():
    # Original stroke outlines of the three characters 鏡浦臺, read right to left.
    # Neither the reference photograph nor any typeface is used as a texture.
    box(ID, "rail", (0, -5.35, 7.90), (2.66, .13, 1.00))
    box(ID, "lime", (0, -5.42, 7.90), (2.50, .022, .88))
    glyphs = [
        ["7073", "21C1", "33B3", "35B5B73735",
         "19D9", "191B", "D9DB", "3BBB", "6B4DAD", "9BBD", "7D7F", "2FCF"],
        ["1123", "0617", "0E2B", "43E3", "909E", "B0D1",
         "5E56D6DECE", "59D9", "5CDC"],
        ["043154", "1454", "0757", "343E", "0A1C", "5A4B", "0F6D",
         "A0B2", "62E2", "7395", "D3C5", "65F5", "777BDBD777",
         "79D9", "9B8D6F", "BBBECEEEED"],
    ]
    for i, paths in enumerate(glyphs):
        for path in paths:
            points = [((i-1)*.77 + (int(path[j], 16)-7)*.043,
                       7.90 + (8-int(path[j+1], 16))*.046) for j in range(0, len(path), 2)]
            for (a, b), (c, d) in zip(points, points[1:]):
                t = .021 / hypot(c-a, d-b)
                u, v = (d-b)*t, (a-c)*t
                mesh(ID, "plaque", [(a+u, -5.437, b+v), (c+u, -5.437, d+v),
                                    (c-u, -5.437, d-v), (a-u, -5.437, b-v)], [(0, 1, 2, 3)])


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    terrace()
    verandas()
    frame()
    plaque()
    roof(ID, (0, 0), 8.5, 6.25, 5.55, 2.53, 8.75, 10.25, 11.85)
    vertices, faces, colors, shading = parts[ID]
    data = bpy.data.meshes.new(ID)
    data.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(ID, data)
    bpy.context.scene.collection.objects.link(obj)
    material = bpy.data.materials.new("Dancheong and giwa")
    material.use_nodes = True
    material.use_backface_culling = False
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Color"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .88
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    layer = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for polygon, rgba, smooth in zip(data.polygons, colors, shading):
        polygon.use_smooth = smooth
        for index in polygon.loop_indices:
            layer.data[index].color = rgba
    with TemporaryDirectory() as directory:
        raw = Path(directory) / f"{ID}.glb"
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB",
                                 export_yup=True, export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(ROOT / "public/models/heroes" / raw.name),
             "-vp", "15", "-kn", "-km"], check=True)


if __name__ == "__main__":
    export()

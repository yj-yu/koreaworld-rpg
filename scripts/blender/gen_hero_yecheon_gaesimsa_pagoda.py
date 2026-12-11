"""Build the standing Gaesimsa pagoda from original profiles in meters.

blender --background --factory-startup --python scripts/blender/gen_hero_yecheon_gaesimsa_pagoda.py
"""
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils.noise import noise_vector

ASSET_ID = "yecheon-gaesimsa-pagoda"
OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes" / f"{ASSET_ID}.glb"
SQUARE = [
    ((1, t), (-t, 1), (-1, -t), (t, -1))[side]
    for side in range(4) for t in (-1, -.75, -.5, 0, .5, .75)
]
PILASTER_FACE = [(1, t) for t in (-1, -.72)] + [
    (.967, -.72), (.967, .72), (1, .72)
]
PILASTERS = [
    ((x, y), (-y, x), (-x, -y), (y, -x))[side]
    for side in range(4) for x, y in PILASTER_FACE
]
BOWL = [(cos(i * pi / 16), sin(i * pi / 16)) for i in range(32)]


def profile(name, rings, outline=SQUARE):
    vertices = [
        (x * span / 2, y * span / 2, z + lift * (x * y) ** 4)
        for z, span, lift in rings for x, y in outline
    ]
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    for lower in range(0, len(vertices) - count, count):
        for index in range(count):
            start = lower + index
            end = lower + (index + 1) % count
            faces.append((start, end, end + count, start + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def block(name, bottom, top, span, outline=SQUARE):
    bevel = .012 * span
    return profile(name, [
        (bottom, span - 2 * bevel, 0), (bottom + bevel, span, 0),
        (top - bevel, span, 0), (top, span - 2 * bevel, 0),
    ], outline)


def roof(index, bottom, top, span, neck):
    height = top - bottom
    rings = [(bottom, neck * 1.06, 0)]
    for step in range(4):
        z = bottom + height * step * .095
        width = span * (.70 + step * .064)
        rings.extend([(z, width, 0), (z + height * .095, width, 0)])
    rings.extend([
        (bottom + height * .38, span * .95, .010),
        (bottom + height * .46, span, .033),
        (bottom + height * .72, span, .033),
        (bottom + height * .79, span * .86, .013),
        (top, neck, 0),
    ])
    return profile(f"roof-{index}", rings)


def face_point(u, distance, z, side):
    return ((u, -distance, z), (distance, u, z),
            (-u, distance, z), (-distance, -u, z))[side]


def relief(name, u, surface, mid, width, height, depth, side, outline):
    # Press the outer contour into the stone and raise the center gently.
    vertices = [face_point(u + x * width, surface - .004, mid + z * height, side)
                for x, z in outline]
    vertices += [face_point(u + x * width * .78, surface + depth, mid + z * height * .85, side)
                 for x, z in outline]
    count = len(outline)
    faces = [(i, (i + 1) % count, (i + 1) % count + count, i + count)
             for i in range(count)]
    faces.append(tuple(range(count, count * 2)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


FIGURE = [
    (-.33, -.5), (.33, -.5), (.26, -.30), (.32, -.07),
    (.23, .14), (.14, .20), (.17, .40), (.08, .50),
    (-.11, .48), (-.20, .34), (-.16, .19), (-.29, .12),
    (-.35, -.10), (-.22, -.26),
]
ARCH = [
    (-.41, -.5), (.41, -.5), (.47, -.26), (.5, .10),
    (.46, .31), (.37, .35), (.31, .48), (.14, .50),
    (0, .43), (-.14, .50), (-.31, .48), (-.37, .35),
    (-.46, .31), (-.5, .10), (-.47, -.26),
]
DOOR = [(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)]


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    footing = block("footing", 0, .15, 2.58)
    block("lower-plinth", .14, .50, 2.15)
    profile("lower-cap", [(.49, 2.18, 0), (.52, 2.32, 0), (.64, 2.31, 0),
                          (.69, 2.13, 0)])
    block("upper-plinth", .68, 1.49, 1.56, PILASTERS)
    profile("upper-cap", [(1.48, 1.66, 0), (1.51, 1.83, 0), (1.63, 1.83, 0),
                          (1.66, 1.60, 0)])
    profile("lotus-seat", [(1.65, .87, 0), (1.68, .91, 0),
                           (1.73, .84, 0), (1.75, .76, 0)])

    for side in range(4):
        block_center = block("upper-center-post", .69, 1.49, .09)
        block_center.location = face_point(0, .752, 0, side)
        for offset in (-.66, 0, .66):
            relief("lower-arched-panel", offset, 1.075, .317, .55, .29, .005, side, ARCH)
            relief("zodiac-relief", offset, 1.080, .31, .37, .22, .008, side, FIGURE)
        for offset in (-.35, .35):
            relief("upper-guardian", offset, .754, 1.07, .50, .64, .012, side, FIGURE)
        for offset in (-.34, -.23, -.12, 0, .12, .23, .34):
            relief("lotus-petal", offset, .426, 1.702, .095, .070, .023, side, ARCH)

    # Each row describes one body and its separate roof stone.
    stories = [
        (1.74, 2.24, 2.49, .82, 1.43, .76),
        (2.48, 2.76, 3.01, .73, 1.31, .67),
        (3.00, 3.20, 3.45, .64, 1.18, .58),
        (3.44, 3.62, 3.85, .56, 1.05, .51),
        (3.84, 4.01, 4.21, .49, .93, .43),
    ]
    for index, (base, eave, top, body, span, neck) in enumerate(stories, 1):
        block(f"body-{index}", base, eave, body, PILASTERS)
        roof(index, eave - .007, top, span, neck)

    relief("first-story-door", 0, .397, 1.97, .20, .36, .012, 0, DOOR)
    for offset in (-.245, .245):
        relief("first-story-guardian", offset, .397, 1.98, .22, .36, .014, 0, FIGURE)
    block("finial-seat", 4.20, 4.28, .43)
    profile("inverted-bowl", [(4.27, .35, 0), (4.30, .38, 0), (4.34, .34, 0),
                             (4.37, .26, 0), (4.38, .16, 0)], BOWL)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = ASSET_ID
    colors = footing.data.color_attributes.new(name="granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(footing.data.vertices, colors.data):
        tone = .29 + .07 * noise_vector(vertex.co * 2.8).x + .028 * noise_vector(vertex.co * 21).y
        color.color = (tone * 1.08, tone, tone * .87, 1)

    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    color_node = nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = colors.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    footing.data.materials.append(material)

    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              use_selection=True, export_yup=True)


if __name__ == "__main__":
    main()

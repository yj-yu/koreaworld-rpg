"""Build Maneosa's standing pagoda using original profiles in meters.

blender --background --factory-startup --python scripts/blender/gen_hero_miryang_maneosa_pagoda.py
"""
from pathlib import Path
import sys

import bpy
from mathutils.noise import noise_vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_yecheon_gaesimsa_pagoda import BOWL, PILASTERS, block, profile

ASSET_ID = "miryang-maneosa-pagoda"
OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes" / f"{ASSET_ID}.glb"


def footing_stone():
    # Survey plan, p. 207. Each side runs counterclockwise from its first corner.
    seams = ((-.55,), (-.41,), (-.55,), (-.54, .21))
    outline = []
    joint_axes = {}
    for side, joints in enumerate(seams):
        edge = [(-1, 1)]
        for center in joints:
            edge.extend([(center - .014, 1), (center - .007, .984),
                         (center + .007, .984), (center + .014, 1)])
        for index, (t, radius) in enumerate(edge):
            if index:
                axis = side % 2
                joint_axes[len(outline)] = (axis, t * (.93 if side < 2 else -.93))
            outline.append(((t, -radius), (radius, t), (-t, radius), (-radius, -t))[side])
    rings = [(0, 1.81536, 0), (.02232, 1.86, 0), (.11768, 1.86, 0),
             (.14, 1.81536, 0), (.14, 1.72, 0), (.17, 1.72, 0),
             (.17, 1.61, 0), (.21, 1.61, 0)]
    footing = profile("footing", rings, outline)
    # Keep the exposed joints aligned through both ledges of the footing.
    for vertex in footing.data.vertices:
        joint = joint_axes.get(vertex.index % len(outline))
        if joint is not None:
            axis, position = joint
            vertex.co[axis] = position
    return footing


def plinth_outline():
    # The short north and south face stones meet the ends of the long side stones.
    outline = []
    for side in range(4):
        face = PILASTERS[side * 5:(side + 1) * 5]
        if side % 2 == 0:
            outline.extend(face)
            continue
        edge = [(1, -1), (1, -.72), (.95, -.714), (.95, -.699),
                (.967, -.69), (.967, .69), (.95, .699), (.95, .714),
                (1, .72)]
        outline.extend((-y, x) if side == 1 else (y, -x) for x, y in edge)
    return outline


def plinth_cap():
    rings = [(.91, 1.54, 0), (.95, 1.64, 0), (.98, 1.79, 0),
             (1.07, 1.79, 0), (1.10, 1.63, 0), (1.10, .99, 0),
             (1.125, .99, 0), (1.125, .92, 0), (1.15, .92, 0)]
    west = profile("plinth-cap-west", rings, [(-1, -1), (0, -1), (0, 1), (-1, 1)])
    east = profile("plinth-cap-east", rings, [(0, -1), (1, -1), (1, 1), (0, 1)])
    for stone, offset in ((west, -.006), (east, .006)):
        for vertex in stone.data.vertices:
            if vertex.co.x == 0:
                vertex.co.x = -.038 + .005 * vertex.co.y / .895 + offset


def roof(story, bottom, span, neck):
    # Three stepped supports lead to a thin fascia and pitched drainage surface.
    rings = []
    for step, proportion in enumerate((.70, .78, .86)):
        z = bottom + .028 * step
        rings.extend([(z, span * proportion, 0), (z + .028, span * proportion, 0)])
    rings.extend([
        (bottom + .084, span * .97, .018),
        (bottom + .105, span, .028),
        (bottom + .149, span * .99, .026),
        (bottom + .174, span * .88, .014),
        (bottom + .240, span * .64, .005),
        (bottom + .298, neck, 0),
        (bottom + .326, neck, 0),
    ])
    if story == 3:
        rings.extend([(bottom + .326, neck * .75, 0), (bottom + .348, neck * .75, 0)])
    profile(f"roof-stone-{story}", rings)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    # Municipal dimensions anchor the exposed footing and overall height.
    footing = footing_stone()
    block("single-plinth", .21, .91, 1.52, plinth_outline())
    plinth_cap()

    # The first body is markedly taller; the two upper bodies are compact.
    stories = [
        (1.15, 1.82, .87, 1.49, .79),
        (2.146, 2.40, .69, 1.30, .67),
        (2.726, 2.96, .57, 1.12, .46),
    ]
    for story, (base, eave, body, span, neck) in enumerate(stories, 1):
        block(f"body-stone-{story}", base, eave, body, PILASTERS)
        roof(story, eave, span, neck)

    block("finial-stem", 3.308, 3.43, .24)
    profile("replacement-finial", [
        (3.43, .13, 0), (3.46, .20, 0), (3.53, .24, 0),
        (3.61, .22, 0), (3.67, .16, 0), (3.70, .075, 0),
    ], [point for index, point in enumerate(BOWL) if index % 4 != 2])  # Keep the prior byte budget.

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = ASSET_ID
    colors = footing.data.color_attributes.new(name="granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(footing.data.vertices, colors.data):
        tone = .28 + .095 * noise_vector(vertex.co * 3.6).x + .045 * noise_vector(vertex.co * 24).y
        color.color = (tone * 1.08, tone, tone * .87, 1)

    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    footing.data.materials.append(material)

    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              use_selection=True, export_yup=True)


if __name__ == "__main__":
    main()

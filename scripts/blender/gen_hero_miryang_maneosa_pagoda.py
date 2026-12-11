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
    footing = block("footing", 0, .14, 1.86)
    profile("footing-seat", [(.14, 1.72, 0), (.17, 1.72, 0),
                             (.17, 1.61, 0), (.21, 1.61, 0)])
    block("single-plinth", .21, .91, 1.52, PILASTERS)
    profile("plinth-cap", [(.91, 1.54, 0), (.95, 1.64, 0),
                           (.98, 1.79, 0), (1.07, 1.79, 0), (1.10, 1.63, 0)])
    profile("plinth-cap-seat", [(1.10, .99, 0), (1.125, .99, 0),
                                (1.125, .92, 0), (1.15, .92, 0)])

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
    ], BOWL)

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

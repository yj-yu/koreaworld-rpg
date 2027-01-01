"""Generate the Beopgyesa pagoda and its natural pedestal in meters.

blender --background --factory-startup --python scripts/blender/gen_hero_sancheong_beopgyesa_pagoda.py
"""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils.noise import noise_vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_yecheon_gaesimsa_pagoda import BOWL, PILASTERS, block, profile

ASSET_ID = "sancheong-beopgyesa-pagoda"
OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes" / f"{ASSET_ID}.glb"
ROCK_TOP = 3.60
TOWER_HEIGHT = 2.50


def boulder():
    # Irregular sections describe the outcrop and the diagonal seam below its crown.
    rings = [
        (0, 1.68, 1.34, -.16, 0),
        (.19, 2.00, 1.51, -.17, .04),
        (.94, 2.13, 1.58, -.14, .07),
        (1.91, 2.00, 1.53, -.03, .09),
        (2.54, 1.89, 1.48, .08, .26),
        (2.66, 1.96, 1.49, .08, .39),
        (2.71, 1.92, 1.45, .09, .39),
        (2.78, 2.00, 1.53, .10, .39),
        (3.05, 1.90, 1.47, .12, .29),
        (3.38, 1.56, 1.20, .08, .12),
        (ROCK_TOP, .87, .77, 0, 0),
    ]
    segments = 32
    vertices = []
    for height, width, depth, offset, relief in rings:
        for index in range(segments):
            angle = tau * index / segments
            x, y = cos(angle), sin(angle)
            contour = 1 + .053 * sin(3 * angle + height * .45) + .068 * cos(7 * angle)
            vertices.append((offset + width * x * contour, depth * y * contour,
                             height + relief * (-.76 * x + .23 * sin(3 * angle))))
    faces = [tuple(reversed(range(segments)))]
    for row in range(len(rings) - 1):
        for index in range(segments):
            start = row * segments + index
            end = row * segments + (index + 1) % segments
            if (row + index) % 2:
                faces.extend([(start, end, start + segments),
                              (end, end + segments, start + segments)])
            else:
                faces.extend([(start, end, end + segments),
                              (start, end + segments, start + segments)])
    faces.append(tuple(range(len(vertices) - segments, len(vertices))))
    mesh = bpy.data.meshes.new("natural-pedestal")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    rock = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(rock)
    for face in mesh.polygons[1:-1]:
        face.use_smooth = True
    return rock


def roof(story, bottom, top, span, neck):
    height = top - bottom
    rings = []
    for step, fraction in enumerate((.70, .79, .88)):
        low = bottom + height * .105 * step
        high = bottom + height * .105 * (step + 1)
        rings.extend([(low, span * fraction, 0), (high, span * fraction, 0)])
    rings.extend([
        (bottom + height * .315, span * .98, .012),
        (bottom + height * .405, span, .031),
        (bottom + height * .55, span * .98, .029),
        (bottom + height * .65, span * .85, .015),
        (bottom + height * .89, neck * 1.08, 0),
        (bottom + height * .93, neck, 0),
        (top, neck, 0),
    ])
    profile(f"roof-stone-{story}", [(ROCK_TOP + z, width, lift) for z, width, lift in rings])


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    rock = boulder()
    block("lower-seat", ROCK_TOP, ROCK_TOP + .12, 1.35)
    block("upper-seat", ROCK_TOP + .12, ROCK_TOP + .20, 1.09)
    stories = [
        (.20, .81, 1.17, .79, 1.36, .68),
        (1.17, 1.40, 1.70, .60, 1.11, .54),
        (1.70, 1.90, 2.15, .49, .94, .36),
    ]
    for story, (base, eave, top, body_span, roof_span, seat_span) in enumerate(stories, 1):
        block(f"body-stone-{story}", ROCK_TOP + base, ROCK_TOP + eave, body_span, PILASTERS)
        roof(story, eave, top, roof_span, seat_span)
    finial = [(.00, .25), (.035, .30), (.135, .30), (.22, .27),
              (.26, .21), (.305, .145), (.34, .07), (.35, .023)]
    profile("replacement-finial", [
        (ROCK_TOP + TOWER_HEIGHT - .35 + z, width, 0) for z, width in finial
    ], BOWL)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = rock
    bpy.ops.object.join()
    rock.name = ASSET_ID
    # Add vertices for mottling and restrained surface breakup without textures.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.mesh.subdivide(number_cuts=1)
    bpy.ops.object.mode_set(mode="OBJECT")
    colors = rock.data.color_attributes.new(name="stone", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(rock.data.vertices, colors.data):
        point = vertex.co
        coarse = noise_vector(point * 3.1).x
        fine = noise_vector(point * 16).y
        natural_rock = point.z < ROCK_TOP
        if natural_rock and .01 < point.z < ROCK_TOP - .03:
            displacement = .038 * coarse + .018 * fine
            point.x += displacement * point.x
            point.y += displacement * point.y
        tone = (.285 if natural_rock else .235) + .10 * coarse + .041 * fine
        color.color = (tone * 1.05, tone, tone * .88, 1)
    material = bpy.data.materials.new("mottled-stone")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .93
    vertex_colors = nodes.new("ShaderNodeVertexColor")
    vertex_colors.layer_name = colors.name
    material.node_tree.links.new(vertex_colors.outputs["Color"], shader.inputs["Base Color"])
    rock.data.materials.append(material)

    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              use_selection=True, export_yup=True)


if __name__ == "__main__":
    main()

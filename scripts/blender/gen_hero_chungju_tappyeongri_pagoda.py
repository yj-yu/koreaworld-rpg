"""Build the Tappyeong-ri pagoda exterior in meters and export a Y-up GLB.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_hero_chungju_tappyeongri_pagoda.py
"""
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils.noise import noise_vector

ASSET_ID = "chungju-tappyeongri-pagoda"
OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes" / f"{ASSET_ID}.glb"


def square(face):
    return [(x, y) for side in range(4) for x, y in (
        (u, v) if side == 0 else (-v, u) if side == 1
        else (-u, -v) if side == 2 else (v, -u)
        for u, v in face
    )]


EAVE = square([(1, t) for t in (-1, -.84, -.6, -.3, 0, .3, .6, .84)])
RADIAL = [(cos(i * pi / 16), sin(i * pi / 16)) for i in range(32)]


def stone(name, rings, outline=EAVE, lift_factor=None):
    if lift_factor is None:
        lift_factor = [(x * y) ** 6 for x, y in outline]
    vertices = [(x * span / 2, y * span / 2, z + lift * factor)
                for z, span, lift in rings
                for (x, y), factor in zip(outline, lift_factor)]
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    for lower in range(0, len(vertices) - count, count):
        for i in range(count):
            start = lower + i
            end = lower + (i + 1) % count
            faces.append((start, end, end + count, start + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def paneled_wall(name, bottom, top, span, posts):
    # Corner pilasters and shallow panel recesses share a continuous stone profile.
    face = [(1, -1)]
    edge = -.82
    for start, end in [(p - .055, p + .055) for p in posts] + [(.82, 1)]:
        face.extend([(1, edge), (.978, edge + .016), (.978, start - .016), (1, start)])
        edge = end
    return stone(name, [(bottom, span, 0), (top, span, 0)], square(face))


def roof(index, bottom, top, body, span, neck):
    height = top - bottom
    rings = [(bottom, body * .98, 0)]
    for course in range(5):
        z = bottom + height * .096 * course
        width = body * 1.045 + (span * .935 - body * 1.045) * course / 4
        rings.extend([(z, width, 0), (z + height * .096, width, 0)])
    lift = span * .026
    shoulder = neck * 1.16
    # The survey shows a thin rim and a shallow outer slope that steepens
    # toward the seat of the next story.
    rings.extend([
        (bottom + height * .52, span, lift),
        (bottom + height * .64, span, lift),
        (bottom + height * .70, span + (shoulder - span) * .32, lift * .50),
        (bottom + height * .89, shoulder, 0),
        (bottom + height * .95, shoulder, 0),
        (bottom + height * .95, neck, 0),
        (top, neck, 0),
    ])
    stone(f"roof-{index}", rings)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    base = stone("footing", [(0, 5.44, 0), (.06, 5.50, 0), (.22, 5.50, 0), (.25, 5.45, 0)])
    paneled_wall("lower-pedestal", .24, .62, 5.18, (-.42, 0, .42))
    stone("lower-cap", [(.61, 5.44, 0), (.77, 5.44, 0), (.91, 4.74, 0)])
    paneled_wall("upper-pedestal", .90, 2.78, 4.38, (-.29, .29))
    stone("upper-cap", [(2.77, 4.46, 0), (2.83, 4.46, 0), (2.83, 4.72, 0),
                        (3.00, 4.72, 0), (3.06, 4.58, 0)])
    stone("tower-seat", [(3.05, 3.03, 0), (3.17, 3.03, 0), (3.17, 2.78, 0), (3.30, 2.78, 0)])

    # Body bottom, roof soffit, roof top, body width, eave span, and seat width.
    stories = (
        (3.29, 4.72, 5.49, 2.45, 3.69, 2.25),
        (5.48, 6.18, 6.99, 2.18, 3.36, 2.03),
        (6.98, 7.62, 8.42, 1.96, 3.05, 1.81),
        (8.41, 8.98, 9.75, 1.73, 2.70, 1.60),
        (9.74, 10.25, 10.97, 1.53, 2.40, 1.42),
        (10.96, 11.39, 12.04, 1.34, 2.13, 1.23),
        (12.03, 12.43, 13.02, 1.15, 1.85, .97),
    )
    for index, (bottom, eave, top, body, span, neck) in enumerate(stories, 1):
        paneled_wall(f"body-{index}", bottom, eave + .006, body,
                     (0,) if index == 1 else ())
        roof(index, eave, top, body, span, neck)

    stone("lower-crown-block", [(13.01, .77, 0), (13.19, .81, 0), (13.25, 1.03, 0),
                                (13.40, 1.03, 0), (13.43, .98, 0)])
    stone("upper-crown-block", [(13.42, .72, 0), (13.75, .78, 0), (13.82, .96, 0),
                                (13.97, .96, 0), (14.00, .90, 0)])
    stone("banded-bowl", [(13.99, .70, 0), (14.07, .73, 0), (14.13, .68, 0),
                         (14.22, .49, 0)], RADIAL)
    petals = [(1 + .08 * cos(i * pi / 2)) for i in range(32)]
    lotus = [(x * petal, y * petal) for (x, y), petal in zip(RADIAL, petals)]
    peaks = [(petal - .92) / .16 for petal in petals]
    stone("upturned-lotus", [(14.20, .41, 0), (14.33, .57, 0), (14.37, .73, .13),
                             (14.32, .46, .05), (14.29, .25, 0)], lotus, peaks)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    base.name = ASSET_ID
    colors = base.data.color_attributes.new(name="granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(base.data.vertices, colors.data):
        tone = .29 + .085 * noise_vector(vertex.co * 1.3).x
        tone += .025 * noise_vector(vertex.co * 16).y
        color.color = (tone * 1.05, tone, tone * .91, 1)

    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .93
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    base.data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              use_selection=True, export_yup=True)


if __name__ == "__main__":
    main()

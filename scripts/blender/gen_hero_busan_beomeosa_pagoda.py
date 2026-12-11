"""Original metric blockout of Beomeosa's Three-story Stone Pagoda (Treasure 250).

Run with blender -b --python-exit-code 1 --python scripts/blender/gen_hero_busan_beomeosa_pagoda.py.
See audit/regional-landmarks/busan-beomeosa-pagoda.md for the evidence and estimates.
"""

from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector, noise


OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes/busan-beomeosa-pagoda.glb"


def color_stone(mesh):
    # Sample across broad faces as well as along the original molding edges.
    # Start with Blender's export tessellation to preserve the curved roof slabs.
    mesh.calc_loop_triangles()
    vertices = [vertex.co.copy() for vertex in mesh.vertices]
    triangles = [tuple(triangle.vertices) for triangle in mesh.loop_triangles]
    mesh.clear_geometry()
    mesh.from_pydata(vertices, [], triangles)
    surface = bmesh.new()
    surface.from_mesh(mesh)
    for spacing in (0.26, 0.14):
        edges = [edge for edge in surface.edges if edge.calc_length() > spacing]
        bmesh.ops.subdivide_edges(surface, edges=edges, cuts=1, use_grid_fill=True)
    surface.to_mesh(mesh)
    surface.free()
    mesh.update()

    color = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for vertex in mesh.vertices:
        position = vertex.co
        patch = noise.noise(position * 5.2 + Vector((9.4, 2.1, 6.8)))
        grain = noise.noise(position * 18.0 + Vector((3.0, 5.6, 4.4)))
        base_exposure = max(0.0, 1.0 - position.z / 1.6)
        staining = max(0.0, patch - 0.04) * (0.11 + 0.22 * base_exposure)
        lightness = 0.28 - staining + 0.047 * grain + 0.035 * patch
        color.data[vertex.index].color = (
            lightness, lightness * 0.97, lightness * (0.91 - 0.06 * base_exposure), 1
        )


def mesh_object(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def stacked_rings(name, rings):
    count = len(rings[0])
    faces = [tuple(reversed(range(count)))]
    for level in range(len(rings) - 1):
        lower = level * count
        upper = lower + count
        for i in range(count):
            j = (i + 1) % count
            faces.append((lower + i, lower + j, upper + j, upper + i))
    faces.append(tuple(range(len(rings) * count - count, len(rings) * count)))
    return mesh_object(name, [vertex for ring in rings for vertex in ring], faces)


def square_stone(name, profile, face_inset=0):
    """Each ring gives elevation, half-width and optional corner rise."""
    rings = []
    for z, half, rise in profile:
        ring = []
        for corner in range(4):
            for step in range(12):
                t = -1 + step / 6
                x, y = [(t, -1), (1, t), (-t, 1), (-1, -t)][corner]
                radius = half - face_inset if abs(t) <= 2 / 3 + 1e-6 else half
                ring.append((radius * x, radius * y, z + rise * t ** 4))
        rings.append(ring)
    return stacked_rings(name, rings)


def carve_panel(stone, half, center, width, bottom, top, depth, side, petals):
    # The measured elevations show broad ansang panels with scalloped crowns.
    # Use original, symmetric profiles with six lower and seven upper lobes.
    crown = []
    for step in range(4 * petals + 1):
        u = 0.40 - 0.80 * step / (4 * petals)
        scallop = 0.065 * sin(pi * (step % 4) / 4)
        crown.append((u, 0.86 + 0.08 * (1 - (u / 0.40) ** 2) + scallop))
    outline = [
        (-0.34, 0.00), (0.34, 0.00), (0.42, 0.14), (0.49, 0.36),
        (0.50, 0.60), (0.47, 0.77), *crown, (-0.47, 0.77),
        (-0.50, 0.60), (-0.49, 0.36), (-0.42, 0.14),
    ]
    angle = side * pi / 2
    rings = []
    for face_y in (-half + depth, -half - 0.03):
        rings.append([
            (x * cos(angle) - face_y * sin(angle),
             x * sin(angle) + face_y * cos(angle), bottom + h * (top - bottom))
            for u, h in outline
            for x in (center + u * width,)
        ])
    # The outline is counterclockwise as viewed from outside the stone.
    cutter = stacked_rings("temporary-panel-cutter", rings)
    bpy.context.view_layer.objects.active = stone
    modifier = stone.modifiers.new("Stone recess", "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def roof(base, span, body_half, height, corner_rise, course_run, eave_run, pad_step):
    # Four underside courses, a thin eave and two square pads above the slope.
    eave_height = height * 0.15
    course_height = height * 0.085
    outer_course = span - eave_run
    profile = []
    for step in range(4):
        width = outer_course - (3 - step) * course_run
        z = base + step * course_height
        profile.extend([(z, width, 0), (z + course_height, width, 0)])
    profile.extend([
        (base + 4 * course_height, span, 0),
        (base + 4 * course_height + eave_height, span * 0.99, corner_rise),
        (base + height * 0.70, span * 0.76, corner_rise * 0.35),
        (base + height - 0.045, body_half + pad_step, 0),
        (base + height - 0.021, body_half + pad_step, 0),
        (base + height - 0.021, body_half, 0),
        (base + height, body_half, 0),
    ])
    return square_stone("roof-stone", profile)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    # Representative sections from NRICH 2018, pp. 95-99. Regularize
    # the four face measurements to square sections and level bed joints.
    square_stone("ground-course", [(0, 1.148, 0), (0.050, 1.148, 0)])
    lower = square_stone("lower-base", [(0.050, 1.130, 0), (0.233, 1.130, 0)])
    for side in range(4):
        for center in (-0.64, 0, 0.64):
            carve_panel(lower, 1.130, center, 0.42, 0.069, 0.213, 0.012, side, petals=6)
    square_stone("lower-cap", [(0.233, 1.144, 0), (0.250, 1.158, 0),
                              (0.369, 1.158, 0), (0.388, 0.770, 0),
                              (0.388, 0.752, 0), (0.429, 0.752, 0)])
    upper = square_stone("upper-base", [(0.429, 0.732, 0), (1.185, 0.732, 0)])
    for side in range(4):
        carve_panel(upper, 0.732, 0, 1.20, 0.478, 1.145, 0.018, side, petals=7)
    square_stone("upper-cap", [(1.185, 0.754, 0), (1.266, 0.765, 0),
                              (1.266, 0.819, 0), (1.360, 0.819, 0),
                              (1.382, 0.426, 0), (1.430, 0.426, 0)])

    # Each tuple gives the measured-range representative body and roof
    # dimensions, plus the roof corner rise and horizontal runs in meters.
    bottom = 1.430
    for width, height, inset, span, roof_height, pad, rise, course, eave, pad_step in [
        (0.804, 0.721, 0.015, 1.402, 0.400, 0.321, 0.055, 0.047, 0.086, 0.029),
        (0.628, 0.239, 0.010, 1.187, 0.359, 0.268, 0.041, 0.046, 0.073, 0.018),
        (0.524, 0.209, 0.010, 0.929, 0.346, 0.123, 0.033, 0.034, 0.053, 0.030),
    ]:
        half = width / 2
        top = bottom + height
        square_stone("body-stone", [(bottom, half, 0), (top, half, 0)], face_inset=inset)
        roof(top, span / 2, pad, roof_height, rise, course, eave, pad_step)
        bottom = top + roof_height

    # The 2010 work corrected the orientation of the finial block. Its
    # wider ridges are above the narrower foot in the 2018 survey.
    square_stone("finial-block", [(bottom, 0.117, 0), (bottom + 0.115, 0.158, 0),
                                  (bottom + 0.115, 0.173, 0), (bottom + 0.152, 0.173, 0),
                                  (bottom + 0.152, 0.166, 0), (bottom + 0.183, 0.166, 0)])
    stacked_rings("finial-bud", [
        [(r * cos(i * pi / 12), r * sin(i * pi / 12), bottom + 0.183 + z) for i in range(24)]
        for z, r in [(0, 0.058), (0.037, 0.081), (0.074, 0.074), (0.120, 0.047), (0.160, 0.006)]
    ])

    # Use a single material with original procedural vertex color.
    stone_material = bpy.data.materials.new("weathered-stone")
    stone_material.use_nodes = True
    shader = stone_material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.93
    colors = stone_material.node_tree.nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Stone"
    stone_material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = "three-story-stone-pagoda"
    obj.data.name = obj.name
    obj.data.materials.append(stone_material)
    color_stone(obj.data)
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_yup=True, export_apply=True,
                             export_texcoords=False, export_vertex_color="ACTIVE",
                             export_cameras=False, export_lights=False)


if __name__ == "__main__":
    main()

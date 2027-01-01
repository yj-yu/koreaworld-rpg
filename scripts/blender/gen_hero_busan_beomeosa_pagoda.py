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
JOINT_HALF_WIDTH = 0.003
JOINT_DEPTH = 0.005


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


def square_stone(name, profile, joints=((), (), (), ())):
    """Each ring gives elevation, half-width and optional corner rise."""
    rings = []
    for z, half, rise in profile:
        ring = []
        for corner, face_joints in enumerate(joints):
            if not face_joints:
                samples = [(half * (-1 + step / 6), 0) for step in range(12)]
            else:
                # Keep the groove offsets and topology through every course.
                samples = []
                start = -half
                for joint in face_joints:
                    left = joint - JOINT_HALF_WIDTH
                    samples.extend((start + (left - start) * step / 6, 0) for step in range(6))
                    samples.extend(((left, 0), (joint, JOINT_DEPTH)))
                    start = joint + JOINT_HALF_WIDTH
                samples.extend((start + (half - start) * step / 6, 0) for step in range(6))
            for u, depth in samples:
                t = u / half
                face = half - depth
                x, y = [(u, -face), (face, u), (-u, face), (-face, -u)][corner]
                ring.append((x, y, z + rise * t ** 4))
        rings.append(ring)
    return stacked_rings(name, rings)


def pilastered_stone(name, bottom, height, width, panel_width, inset, joints=((), (), (), ())):
    half = width / 2
    panel = panel_width / 2
    field = -half + inset
    outline = []
    for side, face_joints in enumerate(joints):
        edge = [(-half, -half), (-panel, -half), (-panel, field)]
        for joint in face_joints:
            edge.extend([
                (joint - JOINT_HALF_WIDTH, field),
                (joint, field + JOINT_DEPTH),
                (joint + JOINT_HALF_WIDTH, field),
            ])
        edge.extend([(panel, field), (panel, -half)])
        for _ in range(side):
            edge = [(-y, x) for x, y in edge]
        outline.extend(edge)
    return stacked_rings(name, [
        [(x, y, z) for x, y in outline] for z in (bottom, bottom + height)
    ])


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


def roof(base, span, courses, eave, slope, pads, corner_rise):
    # Figured dimensions are in meters and regularized across the four faces.
    eave_run, eave_height, lower_edge_inset = eave
    slope_run, slope_height = slope
    first_pad_height, pad_step, second_pad_height = pads
    # The survey section (p. 118) shows the underside course faces
    # widening toward their tops. Regularize the visible taper to 10 mm.
    course_flare = 0.010
    # Measure the underside projection from the lower eave edge to the
    # top of the fourth course, as described in the survey (p. 97).
    lower_edge = span / 2 - lower_edge_inset
    width = lower_edge - eave_run - sum(run for _, run in courses) - course_flare
    z = base
    profile = [(z, width, 0)]
    for height, run in courses:
        z += height
        profile.append((z, width + course_flare, 0))
        width += run
        profile.append((z, width, 0))
    # The elevations show a small kick at the ends of the lower lip and a
    # stronger rise along the upper edge. Estimate the lower rise as one
    # fifth of the surveyed upper rise, fading to zero at the fourth course.
    profile[-1] = (z, lower_edge, corner_rise / 5)
    z += eave_height
    # A curved interpolation joins the measured eave and upper pad. The
    # photograph shows a shallow pitch at the eave and a steeper upper slope.
    for t in (0, 0.25, 0.50, 0.75):
        rise_fraction = t ** 1.65
        profile.append((z + slope_height * rise_fraction,
                        span / 2 - slope_run * t,
                        corner_rise * (1 - rise_fraction)))
    pad_half = span / 2 - slope_run
    z += slope_height
    # The measured section (p. 118) shows softened upper edges on both
    # pads. Regularize each shoulder to a 5 mm radius in two segments.
    radius = 0.005
    diagonal_offset = radius * (1 - cos(pi / 4))
    for height, half in ((first_pad_height, pad_half), (second_pad_height, pad_half - pad_step)):
        profile.extend([
            (z, half, 0),
            (z + height - radius, half, 0),
            (z + height - diagonal_offset, half - diagonal_offset, 0),
            (z + height, half - radius, 0),
        ])
        z += height
    square_stone("roof-stone", profile)
    return z


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    # Representative sections from NRICH 2018, pp. 95-99. Regularize
    # the four face measurements to square sections and level bed joints.
    # The measured elevations show four joints shared by the face and footing.
    # Offsets are estimated from the south, east and west elevations.
    base_joints = ((-0.93, 0.89), (0.96,), (), (-0.96,))
    square_stone("ground-course", [(0, 1.148, 0), (0.050, 1.148, 0)],
                 joints=base_joints)
    # The survey describes corner pilasters around the three lower ansang
    # on each face. Regularize the shoulders visible in the south elevation.
    lower_base_half = 1.130
    lower_base_inset = 0.006
    lower = pilastered_stone("lower-base", 0.050, 0.183, 2 * lower_base_half,
                             2.080, lower_base_inset, joints=base_joints)
    for side in range(4):
        for center in (-0.64, 0, 0.64):
            carve_panel(lower, lower_base_half - lower_base_inset, center, 0.42,
                        0.069, 0.213, 0.012, side, petals=6)
    # Use representative drainage runs from survey table 3. The short
    # shoulders between the slope and the bearing pad are regularized.
    # The lower pad flares into the shoulder in the section on p. 118.
    # Leave a shallow outer rim before the drainage pitch starts (p. 118).
    lower_drainage = [
        (0.369 + 0.019 * fraction ** 2, 1.108 - 0.329 * fraction, 0)
        for fraction in (0, 0.25, 0.50, 0.75, 1)
    ]
    square_stone("lower-cap", [(0.233, 1.144, 0), (0.250, 1.158, 0),
                              (0.369, 1.158, 0), *lower_drainage,
                              (0.388, 0.770, 0), (0.393, 0.761, 0),
                              (0.402, 0.755, 0), (0.414, 0.752, 0),
                              (0.429, 0.752, 0)],
                 joints=((-0.35, 0.23), (0.03,), (-0.12,), (-0.15,)))
    # Raised corner strips frame the upper base in the survey's south
    # elevation (p. 116). The strip width and relief depth are estimates.
    upper_base_half = 0.732
    upper_base_inset = 0.008
    upper = pilastered_stone("upper-base", 0.429, 0.756, 2 * upper_base_half,
                             1.204, upper_base_inset)
    for side in range(4):
        carve_panel(upper, upper_base_half - upper_base_inset, 0, 1.20,
                    0.478, 1.145, 0.018, side, petals=7)
    # Estimate joint offsets from the outer band in the south and north
    # survey elevations, measured left of center as viewed from outside.
    # The first-story bearing pad widens toward its foot in the west
    # elevation and section (pp. 115, 118). The 14 mm flare is estimated.
    # The section on p. 118 shows a shallow outer margin and a drainage
    # face rising directly into the bearing pad. Allocate the spare 35 mm
    # to the outer margin so the representative run reaches the pad foot.
    drainage_profile = [
        (1.360 + 0.022 * fraction ** 2.6, 0.784 - 0.344 * fraction, 0)
        for fraction in (0, 0.25, 0.50, 0.75, 0.875, 1)
    ]
    # Approximate the rounded underside shoulder in the section on p. 118.
    # The underside rises toward the lower edge of the projecting eave.
    square_stone("upper-cap", [(1.185, 0.754, 0), (1.247, 0.761, 0),
                              (1.254, 0.764, 0), (1.258, 0.771, 0),
                              (1.266, 0.819, 0), (1.360, 0.819, 0),
                              *drainage_profile, (1.430, 0.426, 0)],
                 joints=((-0.009,), (), (-0.042,), ()))

    # Body sizes and roof profiles from NRICH 2018, pp. 97-99.
    # Each course is (height, outward step to the next course), bottom first.
    bottom = 1.430
    for width, height, panel, inset, span, courses, eave, slope, pads, corner_rise in [
        (0.804, 0.721, 0.472, 0.015, 1.402,
         ((0.036, 0.049), (0.035, 0.048), (0.034, 0.045), (0.035, 0)),
         (0.086, 0.060, 0.018), (0.306, 0.151), (0.025, 0.029, 0.024), 0.055),
        (0.628, 0.239, 0.352, 0.010, 1.187,
         ((0.034, 0.047), (0.030, 0.047), (0.030, 0.044), (0.035, 0)),
         (0.073, 0.054, 0.016), (0.246, 0.132), (0.025, 0.018, 0.019), 0.041),
        (0.524, 0.209, 0.282, 0.010, 0.929,
         ((0.025, 0.033), (0.028, 0.033), (0.031, 0.034), (0.034, 0)),
         (0.053, 0.052, 0.014), (0.265, 0.139), (0.020, 0.030, 0.017), 0.033),
    ]:
        top = bottom + height
        pilastered_stone("body-stone", bottom, height, width, panel, inset)
        bottom = roof(top, span, courses, eave, slope, pads, corner_rise)

    # NRICH 2018 pp. 114-118 show the widest ridge above the narrower ridge.
    # Intermediate heights and widths regularize the drawn stone profiles.
    block_profile = [(0, 0.117), (0.073, 0.130), (0.080, 0.144),
                     (0.089, 0.151), (0.119, 0.153), (0.127, 0.163),
                     (0.138, 0.173), (0.173, 0.173), (0.183, 0.166)]
    square_stone("finial-block", [(bottom + z, half, 0) for z, half in block_profile])
    stacked_rings("finial-bud", [
        [(r * cos(i * pi / 12), r * sin(i * pi / 12), bottom + 0.183 + z) for i in range(24)]
        for z, r in [(0, 0.074), (0.040, 0.081), (0.067, 0.078), (0.100, 0.065),
                     (0.132, 0.034), (0.151, 0.013), (0.160, 0.002)]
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

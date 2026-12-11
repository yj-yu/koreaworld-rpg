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


def carve_panel(stone, half, center, width, bottom, top, depth, side):
    # Stylized traditional ansang recess with a central cusp and curved shoulders.
    outline = [
        (-0.50, 0.00), (0.50, 0.00), (0.43, 0.15), (0.40, 0.34),
        (0.45, 0.56), (0.39, 0.75), (0.29, 0.85), (0.17, 0.86),
        (0.08, 0.91), (0.00, 1.00), (-0.08, 0.91), (-0.17, 0.86),
        (-0.29, 0.85), (-0.39, 0.75), (-0.45, 0.56), (-0.40, 0.34),
        (-0.43, 0.15),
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


def roof(base, span, neck, height, center):
    profile = [(base, center, 0)]
    for step in range(4):
        width = center + (span * 0.76 - center) * (step + 1) / 4
        z = base + height * (0.085 + step * 0.095)
        profile.extend([(z, profile[-1][1], 0), (z, width, 0)])
    profile.extend([
        (base + height * 0.49, span * 0.96, 0),
        (base + height * 0.55, span, 0),
        (base + height * 0.68, span * 0.97, height * 0.12),
        (base + height * 0.77, span * 0.71, height * 0.04),
        (base + height, neck, 0),
    ])
    return square_stone("roof-stone", profile)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    # Post-2010 base. The broad low slab is the lower cap, above the
    # shallow visible lower base. The removed extra tier is omitted.
    lower = square_stone("lower-base", [(0, 1.11, 0), (0.21, 1.11, 0)])
    for side in range(4):
        for center in (-0.64, 0, 0.64):
            carve_panel(lower, 1.11, center, 0.42, 0.025, 0.185, 0.012, side)
    square_stone("lower-cap", [(0.21, 1.13, 0), (0.24, 1.18, 0),
                              (0.39, 1.18, 0), (0.42, 1.15, 0),
                              (0.42, 0.83, 0), (0.47, 0.81, 0),
                              (0.47, 0.77, 0), (0.50, 0.76, 0)])
    upper = square_stone("upper-base", [(0.50, 0.76, 0), (1.24, 0.75, 0)])
    for side in range(4):
        carve_panel(upper, 0.75, 0, 1.20, 0.55, 1.20, 0.018, side)
    square_stone("upper-cap", [(1.24, 0.77, 0), (1.27, 0.80, 0),
                              (1.32, 0.81, 0), (1.34, 0.85, 0),
                              (1.45, 0.85, 0), (1.49, 0.52, 0),
                              (1.53, 0.46, 0)])
    for bottom, top, roof_top, half, span, neck in [
        (1.53, 2.18, 2.59, 0.407, 0.683, 0.39),
        (2.59, 2.83, 3.19, 0.327, 0.587, 0.28),
        (3.19, 3.39, 3.70, 0.268, 0.456, 0.22),
    ]:
        square_stone("body-stone", [(bottom, half, 0), (bottom + 0.014, half + 0.011, 0),
                                   (top - 0.012, half + 0.004, 0), (top, half - 0.006, 0)],
                     face_inset=0.018)
        roof(top, span, neck, roof_top - top, half - 0.01)
    square_stone("finial-block", [(3.70, 0.16, 0), (3.75, 0.17, 0),
                                  (3.82, 0.19, 0), (3.87, 0.13, 0)])
    stacked_rings("finial-bud", [
        [(r * cos(i * pi / 12), r * sin(i * pi / 12), z) for i in range(24)]
        for z, r in [(3.87, 0.113), (3.90, 0.128), (3.94, 0.104), (3.98, 0.061), (4.0, 0.01)]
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

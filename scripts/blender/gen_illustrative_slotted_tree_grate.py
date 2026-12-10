"""Generate an illustrative, unplaced Seoul sidewalk tree grate.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_slotted_tree_grate.py
Pass -- --matte-surround to export the separate finish study.
Pass -- --wood-chip-mulch to export the matte variant with loose mulch.
Pass -- --matte-slot-walls to export the matte variant with dull slot throats.
Pass -- --miter-joints to export the matte variant with recessed granite joints.
Pass -- --paving-reveal to export the matte variant with a deeper outer bevel.
"""
import sys
from math import cos, sin, tau
from pathlib import Path
from random import Random

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_chamfer_curb_frame,
    make_quad_xy,
)

FILENAME = "seoul-tree-grate-illustrative-slotted.glb"
PANEL_TOP = -0.008
PANEL_BOTTOM = PANEL_TOP - 0.020
SLOT_BEVEL = 0.003
TRUNK_EDGE_BEVEL = 0.004
JOINT_BEVEL = 0.002
SOIL_TOP = PANEL_TOP - 0.050
SEAT_HALF = 0.575
GRANITE = (0.66, 0.67, 0.65)
GRANITE_BEVEL_BASE = (0.24, 0.25, 0.23)
FRAME_BEVEL = 0.016
PAVING_BEVEL = 0.009
PAVING_REVEAL_WIDTH = 0.018
PAVING_REVEAL_DEPTH = 0.018
GRANITE_SEAT = (0.44, 0.44, 0.41)
GRANITE_JOINT = (0.35, 0.35, 0.33)
MITER_HALF_OFFSET = 0.004
MITER_DEPTH = 0.004
IRON = (0.28, 0.30, 0.32)
SOIL_STAINED_IRON = (0.34, 0.31, 0.27)
IRON_BEVEL = (0.26, 0.28, 0.30)
IRON_WALL = (0.18, 0.19, 0.20)
SOIL = (0.24, 0.19, 0.14)
WOOD_CHIPS = ((0.34, 0.25, 0.17), (0.40, 0.31, 0.22), (0.47, 0.36, 0.25))


def add_wood_chips(mesh, colors):
    """Scatter low, angular fragments within the open trunk well."""
    rng = Random(86)
    for row in range(-2, 3):
        for column in range(-2, 3):
            x = column * 0.075 + rng.uniform(-0.020, 0.020)
            y = row * 0.075 + rng.uniform(-0.020, 0.020)
            angle = rng.uniform(0, tau)
            c, s = cos(angle), sin(angle)
            length = rng.uniform(0.016, 0.036)
            width = rng.uniform(0.004, 0.010)
            tint = rng.choice(WOOD_CHIPS)
            rim = []
            for u, v in ((-0.8, -0.5), (0.65, -1), (1, 0.25), (-0.5, 1)):
                dx, dy = length * u, width * v
                rim.append(mesh.verts.new((x + c * dx - s * dy, y + s * dx + c * dy,
                                           SOIL_TOP - 0.001)))
            ridge = mesh.verts.new((x, y, SOIL_TOP + rng.uniform(0.004, 0.010)))
            for vertex in (*rim, ridge):
                colors[vertex] = tint
            for index, next_index in enumerate((1, 2, 3, 0)):
                mesh.faces.new((rim[index], rim[next_index], ridge))


def add_panel(mesh, colors, rotate, stain_strength, matte_slot_walls):
    """Build a perforated casting with eased slot mouths and straight throats."""
    # Leave a 6 mm joint where each panel meets its rotated neighbor.
    slot_centers = (-0.525, -0.393, -0.261, -0.129, 0.003, 0.135)
    half_slot = 0.012
    xs = [-0.603]
    for center in slot_centers:
        xs.extend((center - half_slot, center + half_slot))
    xs.append(0.222)
    ys = (0.228, 0.269, 0.561, 0.603)
    # Widen only the mouths. The original grid coordinates define the throats.
    top_xs = [xs[0] + JOINT_BEVEL, *(x + (-SLOT_BEVEL if i % 2 == 0 else SLOT_BEVEL)
                       for i, x in enumerate(xs[1:-1])), xs[-1] - JOINT_BEVEL]
    top_ys = (ys[0] + TRUNK_EDGE_BEVEL, ys[1] - SLOT_BEVEL, ys[2] + SLOT_BEVEL, ys[3])

    top_vertices = {}
    throat_vertices = {}
    bottom_vertices = {}
    for i, x in enumerate(top_xs):
        for j, y in enumerate(top_ys):
            top = mesh.verts.new((*rotate(x, y), PANEL_TOP))
            top_vertices[i, j] = top
            colors[top] = IRON
            if j == 0:
                # Soil splash collects beside the opening and fades to clean
                # iron at the first row of slot mouths, 34 mm farther out.
                patch = max(0.0, 1.0 - abs(x + 0.04) / 0.24)
                stain = stain_strength * (0.28 + 0.72 * patch)
                colors[top] = tuple(clean + stain * (worn - clean)
                                    for clean, worn in zip(IRON, SOIL_STAINED_IRON))

    # Each missing middle-row cell is a through-slot.
    filled = {
        (i, j) for i in range(len(xs) - 1) for j in range(3)
        if j != 1 or i % 2 == 0
    }
    for i, j in sorted(filled):
        corners = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))
        neighbors = ((i, j - 1), (i + 1, j), (i, j + 1), (i - 1, j))
        mesh.faces.new(tuple(top_vertices[corner] for corner in corners))

        for start, end, neighbor in zip(corners, (*corners[1:], corners[0]), neighbors):
            if neighbor in filled:
                continue
            # A missing cell inside the grid is a slot. Ease the side joints too.
            slot_edge = neighbor[1] == 1 and 0 <= neighbor[0] < len(xs) - 1
            trunk_edge = start[1] == end[1] == 0
            joint_edge = start[0] == end[0] and start[0] in (0, len(xs) - 1)
            beveled_edge = slot_edge or trunk_edge or joint_edge
            for corner in (start, end):
                col, row = corner
                if slot_edge or row == 0 or col in (0, len(xs) - 1):
                    x, y = rotate(xs[col], ys[row])
                    if corner not in throat_vertices:
                        bevel = (TRUNK_EDGE_BEVEL if row == 0 else
                                 JOINT_BEVEL if col in (0, len(xs) - 1) else SLOT_BEVEL)
                        throat = mesh.verts.new((x, y, PANEL_TOP - bevel))
                        throat_vertices[corner] = throat
                        colors[throat] = IRON_BEVEL
                else:
                    x, y = rotate(top_xs[col], top_ys[row])
                if corner not in bottom_vertices:
                    bottom = mesh.verts.new((x, y, PANEL_BOTTOM))
                    bottom_vertices[corner] = bottom
                    colors[bottom] = IRON_WALL
            upper = top_vertices
            if beveled_edge:
                mesh.faces.new((top_vertices[end], top_vertices[start],
                                throat_vertices[start], throat_vertices[end]))
                upper = throat_vertices
            wall = [upper[end], upper[start]]
            if not beveled_edge and start in throat_vertices:
                wall.append(throat_vertices[start])
            wall.extend((bottom_vertices[start], bottom_vertices[end]))
            if not beveled_edge and end in throat_vertices:
                wall.append(throat_vertices[end])
            if slot_edge and matte_slot_walls:
                # The exporter uses the first corner tint to select the finish.
                # Keep the same winding and colors, with the lower corner first.
                wall = wall[2:] + wall[:2]
            mesh.faces.new(wall)


def recess_granite_miters(curb):
    """Cut four V-joints through the top shoulder, tapering at both chamfers."""
    surface = [face for face in curb.faces if any(v.co.z == 0 for v in face.verts)]
    shoulders = {}
    for face in surface:
        corners = list(face.verts)
        # One axis stays at the ring radius and on the same side of the grate.
        side_axis = next(axis for axis in (0, 1) if all(
            abs(v.co[axis]) >= abs(v.co[1 - axis])
            and v.co[axis] * corners[0].co[axis] > 0 for v in corners
        ))
        tangent = 1 - side_axis
        inset = []
        for vertex in corners:
            shoulder = vertex
            if vertex.co.z == 0:
                key = (vertex, side_axis)
                if key not in shoulders:
                    point = vertex.co.copy()
                    point[tangent] += MITER_HALF_OFFSET if point[tangent] < 0 else -MITER_HALF_OFFSET
                    shoulders[key] = curb.verts.new(point)
                shoulder = shoulders[key]
            inset.append(shoulder)
        curb.faces.new(inset)
        for edge in range(len(corners)):
            following = (edge + 1) % len(corners)
            start, end = corners[edge], corners[following]
            if start.co[tangent] * end.co[tangent] > 0:
                joint = tuple(dict.fromkeys((start, end, inset[following], inset[edge])))
                if len(joint) >= 3:
                    curb.faces.new(joint)
    bmesh.ops.delete(curb, geom=surface, context='FACES_ONLY')
    for vertex, _ in shoulders:
        vertex.co.z = -MITER_DEPTH


def main():
    clear_scene()
    matte_slot_walls = "--matte-slot-walls" in sys.argv
    wood_chip_mulch = "--wood-chip-mulch" in sys.argv
    miter_joints = "--miter-joints" in sys.argv
    paving_reveal = "--paving-reveal" in sys.argv
    if sum((matte_slot_walls, wood_chip_mulch, miter_joints, paving_reveal)) > 1:
        raise ValueError("Choose one matte variant")
    mesh, colors = bmesh.new(), {}
    outer_half, inner_half = 0.72, 0.61
    curb = make_chamfer_curb_frame(outer_half, inner_half, -0.22, -0.012, 0.0, FRAME_BEVEL)
    # Size the outside chamfer independently of the inner chamfer.
    outer_top = outer_half - FRAME_BEVEL
    paving_bevel = PAVING_REVEAL_WIDTH if paving_reveal else PAVING_BEVEL
    for vertex in curb.verts:
        if abs(abs(vertex.co.x) - outer_top) < 1e-6 and abs(vertex.co.z) < 1e-6:
            vertex.co.xy *= (outer_half - paving_bevel) / outer_top
        if paving_reveal and abs(abs(vertex.co.x) - outer_half) < 1e-6 and abs(vertex.co.z + 0.012) < 1e-6:
            vertex.co.z = -PAVING_REVEAL_DEPTH
    # Continue the inside face into a stone seat. The seat catches the solid
    # cast rim while stopping short of the slot ends (0.561 m from the center).
    inner_corners = {
        (vertex.co.x > 0, vertex.co.y > 0): vertex
        for vertex in curb.verts
        if abs(max(abs(vertex.co.x), abs(vertex.co.y)) - inner_half) < 1e-6
        and abs(vertex.co.z) < 1e-6
    }
    rings = [[], [], []]
    for x_sign, y_sign in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        corner = inner_corners[x_sign > 0, y_sign > 0]
        corner.co.z = PANEL_BOTTOM
        rings[0].append(corner)
        rings[1].append(curb.verts.new((x_sign * SEAT_HALF, y_sign * SEAT_HALF, PANEL_BOTTOM)))
        rings[2].append(curb.verts.new((x_sign * SEAT_HALF, y_sign * SEAT_HALF, SOIL_TOP - 0.001)))
    for outside, inside in zip(rings, rings[1:]):
        for index, next_index in enumerate((1, 2, 3, 0)):
            curb.faces.new((outside[index], outside[next_index], inside[next_index], inside[index]))
    if miter_joints:
        recess_granite_miters(curb)
    add_part(mesh, colors, curb, GRANITE)
    for vertex in mesh.verts:
        radius = max(abs(vertex.co.x), abs(vertex.co.y))
        # The lower arris reads as a recessed joint against flush paving.
        if miter_joints and abs(vertex.co.z + MITER_DEPTH) < 1e-6:
            colors[vertex] = GRANITE_JOINT
        elif abs(radius - outer_half) < 1e-6:
            colors[vertex] = GRANITE_BEVEL_BASE
        elif vertex.co.z <= PANEL_BOTTOM + 1e-6 and radius <= inner_half + 1e-6:
            colors[vertex] = GRANITE_SEAT
    add_part(mesh, colors, make_quad_xy(-0.61, 0.61, -0.61, 0.61, SOIL_TOP), SOIL)

    # Different amounts on adjacent castings avoid a uniform ring.
    for rotate, stain_strength in (
        (lambda x, y: (x, y), 0.88),
        (lambda x, y: (-y, x), 0.38),
        (lambda x, y: (-x, -y), 0.64),
        (lambda x, y: (y, -x), 0.24),
    ):
        add_panel(mesh, colors, rotate, stain_strength, matte_slot_walls)

    if wood_chip_mulch:
        add_wood_chips(mesh, colors)
    if wood_chip_mulch or matte_slot_walls or miter_joints or paving_reveal or "--matte-surround" in sys.argv:
        filename = "seoul-tree-grate-illustrative-matte-surround.glb"
        finishes = (
            ("Matte granite and soil", {"roughness": 0.88, "metallic": 0.0},
             (GRANITE, GRANITE_BEVEL_BASE, GRANITE_SEAT, GRANITE_JOINT, SOIL, *WOOD_CHIPS)),
        )
        if wood_chip_mulch:
            filename = "seoul-tree-grate-illustrative-wood-chip-mulch.glb"
        if miter_joints:
            filename = "seoul-tree-grate-illustrative-miter-joints.glb"
        if paving_reveal:
            filename = "seoul-tree-grate-illustrative-paving-reveal.glb"
        if matte_slot_walls:
            filename = "seoul-tree-grate-illustrative-matte-slot-walls.glb"
            finishes += (
                ("Matte cast slot walls", {"roughness": 0.94, "metallic": 0.0},
                 (IRON_WALL,)),
            )
        finalize_and_export(
            filename,
            mesh, colors, roughness=0.66, metallic=0.24, illustrative=True,
            surface_finishes=finishes,
        )
    else:
        finalize_and_export(FILENAME, mesh, colors, roughness=0.66, metallic=0.24, illustrative=True)


if __name__ == "__main__":
    main()

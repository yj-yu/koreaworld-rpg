"""Generate an original, unplaced Seoul-style round utility cover.

blender -b --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_utility_cover.py
"""
import math
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-utility-cover-illustrative.glb"
# Keep the rim and recessed seam round in near-field views.
SEGMENTS = 64
LID = (0.31, 0.30, 0.28)
FRAME = (0.36, 0.35, 0.33)
SEAM = (0.15, 0.14, 0.13)
TREAD = (0.37, 0.35, 0.32)


def add_lid_with_key_recess(mesh, colors, rim):
    # One blind lifting pocket in the center of the lid. A cast-in taper
    # catches light at the lip and leaves a dark floor 12 mm below grade.
    corners = ((1, 1), (-1, 1), (-1, -1), (1, -1))
    lip = [mesh.verts.new((x * 0.026, y * 0.013, 0.0)) for x, y in corners]
    floor = [mesh.verts.new((x * 0.023, y * 0.010, -0.012)) for x, y in corners]
    colors.update(dict.fromkeys(lip, LID))
    colors.update(dict.fromkeys(floor, SEAM))

    quarter = SEGMENTS // 4
    for side in range(4):
        next_side = (side + 1) % 4
        # Start the outer arc at 45 degrees to match the first lip corner.
        start = SEGMENTS // 8 + quarter * side
        arc = [rim[index % SEGMENTS] for index in range(start, start + quarter + 1)]
        mesh.faces.new([*arc, lip[next_side], lip[side]])
        mesh.faces.new((lip[side], lip[next_side], floor[next_side], floor[side]))
    mesh.faces.new(floor)


def add_casting(mesh, colors):
    # Radius, height relative to paving, color. The seam is a blind recess.
    profile = (
        (0.360, -0.055, FRAME),
        (0.360, -0.003, FRAME),
        (0.357, 0.000, FRAME),
        (0.332, 0.000, FRAME),
        (0.329, -0.003, SEAM),
        (0.329, -0.007, SEAM),
        (0.324, -0.007, SEAM),
        (0.324, -0.003, LID),
        (0.321, 0.000, LID),
    )
    rings = []
    for radius, height, color in profile:
        ring = []
        for index in range(SEGMENTS):
            angle = math.tau * index / SEGMENTS
            vertex = mesh.verts.new((radius * math.cos(angle), radius * math.sin(angle), height))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(rings[0][::-1])
    for outer, inner in zip(rings, rings[1:]):
        for index in range(SEGMENTS):
            adjacent = (index + 1) % SEGMENTS
            mesh.faces.new((outer[index], outer[adjacent], inner[adjacent], inner[index]))
    add_lid_with_key_recess(mesh, colors, rings[-1])


def add_tread(mesh, colors, x, y, horizontal):
    width, length = 0.019, 0.059
    size_x, size_y = (length, width) if horizontal else (width, length)
    lug = make_box(size_x, size_y, 0.006, (x, y, 0.002))
    # Leave the base 1 mm into the lid, tapering toward the scuffed crown.
    for vertex in lug.verts:
        if vertex.co.z > 0:
            vertex.co.x = x + 0.78 * (vertex.co.x - x)
            vertex.co.y = y + 0.73 * (vertex.co.y - y)
    add_part(mesh, colors, lug, TREAD)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_casting(mesh, colors)
    for column in range(-3, 4):
        for row in range(-3, 4):
            if 0 < column * column + row * row <= 10:
                add_tread(mesh, colors, column * 0.081, row * 0.081, (column + row) % 2 == 0)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.72, metallic=0.30,
                        illustrative=True)


if __name__ == "__main__":
    main()

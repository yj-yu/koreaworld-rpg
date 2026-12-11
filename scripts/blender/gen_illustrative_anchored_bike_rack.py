"""Generate an unplaced illustrative Seoul bicycle rack. SPDX-License-Identifier: MIT.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_anchored_bike_rack.py
"""
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

TUBE_RADIUS = 0.033
BEND_RADIUS = 0.12
LEG_OFFSET = 0.32
BEND_HEIGHT = 0.70
PLATE_HEIGHT = 0.018
SIDES = 8
STEEL = (0.57, 0.63, 0.64)
COLLAR = (0.92, 0.66, 0.23)
PLATE = (0.21, 0.28, 0.29)


def add_hoop(mesh, colors, x):
    # Path sections hold (lateral position, height, turn angle, ring color).
    sections = [(-LEG_OFFSET, PLATE_HEIGHT, 0, STEEL),
                (-LEG_OFFSET, 0.509, 0, STEEL),
                (-LEG_OFFSET, 0.510, 0, COLLAR),
                (-LEG_OFFSET, 0.587, 0, COLLAR),
                (-LEG_OFFSET, 0.588, 0, STEEL)]
    center = LEG_OFFSET - BEND_RADIUS
    # Two quarter circles meet a horizontal straight at the crown.
    for bend_center, first_step in ((-center, 0), (center, 4)):
        for step in range(first_step, first_step + 5):
            angle = math.pi * step / 8
            sections.append((bend_center - BEND_RADIUS * math.cos(angle),
                             BEND_HEIGHT + BEND_RADIUS * math.sin(angle), angle, STEEL))
    for _, height, _, color in reversed(sections[:5]):
        sections.append((LEG_OFFSET, height, math.pi, color))

    rings = []
    for y, z, turn, color in sections:
        ring = []
        for side in range(SIDES):
            angle = math.tau * side / SIDES
            offset = TUBE_RADIUS * math.sin(angle)
            vertex = mesh.verts.new((x + TUBE_RADIUS * math.cos(angle),
                                     y + offset * math.cos(turn),
                                     z - offset * math.sin(turn)))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for start, end in zip(rings, rings[1:]):
        for side in range(SIDES):
            following = (side + 1) % SIDES
            mesh.faces.new((start[side], start[following],
                            end[following], end[side])).smooth = True
    mesh.faces.new(rings[-1])


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    for x in (-0.52, 0.0, 0.52):
        add_hoop(mesh, colors, x)
        for y in (-LEG_OFFSET, LEG_OFFSET):
            add_part(mesh, colors, make_box(0.19, 0.12, PLATE_HEIGHT,
                                           (x, y, PLATE_HEIGHT / 2)), PLATE)
            for dx in (-0.062, 0.062):
                add_part(mesh, colors, make_cyl(0.012, 0.012, 0.008, 6,
                                               (x + dx, y, PLATE_HEIGHT + 0.004),
                                               cap_bot=False), STEEL)

    finalize_and_export("bike-rack-illustrative-anchored.glb", mesh, colors,
                        roughness=0.42, metallic=0.35, illustrative=True)


if __name__ == "__main__":
    main()

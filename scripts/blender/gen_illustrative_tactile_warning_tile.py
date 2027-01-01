"""Generate one unplaced, illustrative Seoul sidewalk warning tile.

blender -b --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_tactile_warning_tile.py
Append `-- --eased-stud-shoulders` to export the unplaced shoulder variant.
"""
import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
)

FILENAME = "seoul-tactile-warning-tile-illustrative.glb"
EASED_FILENAME = "seoul-tactile-warning-tile-illustrative-eased-stud-shoulders.glb"
YELLOW = (0.83, 0.66, 0.14)
STUD_SIDES = 8


def add_stud(mesh, colors, x, y, *, eased_shoulders):
    # Bury the open lower ring just below the pavement datum to avoid
    # a coplanar underside. The cap remains a flat, 6 mm high surface.
    rings = []
    profile = [(0.0175, -0.0002), (0.0125, 0.006)]
    if eased_shoulders:
        # A shallow transition into the cap softens the molded shoulder.
        profile.insert(1, (0.0144, 0.0054))
    for radius, height in profile:
        ring = []
        for side in range(STUD_SIDES):
            angle = 2 * pi * side / STUD_SIDES
            vertex = mesh.verts.new((x + radius * cos(angle),
                                     y + radius * sin(angle), height))
            ring.append(vertex)
            colors[vertex] = YELLOW
        rings.append(ring)

    for lower, upper in zip(rings, rings[1:]):
        for side in range(STUD_SIDES):
            next_side = (side + 1) % STUD_SIDES
            face = mesh.faces.new((lower[side], lower[next_side],
                                   upper[next_side], upper[side]))
            face.smooth = True
    mesh.faces.new(rings[-1])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--eased-stud-shoulders", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_box(0.30, 0.30, 0.04, (0, 0, -0.02)), YELLOW)
    for row in range(6):
        for column in range(6):
            add_stud(mesh, colors, (column - 2.5) * 0.05, (row - 2.5) * 0.05,
                     eased_shoulders=args.eased_stud_shoulders)

    filename = EASED_FILENAME if args.eased_stud_shoulders else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.82, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()

"""Generate original, unplaced Seoul park exercise bars (ISC)."""
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_cyl

RAIL_RADIUS = 0.024
BEND_RADIUS = 0.11
POST_X = 0.73
GRIP_Z = 1.23
STEEL = (0.66, 0.69, 0.68)
POST = (0.20, 0.34, 0.29)
FOOT = (0.25, 0.29, 0.27)


def grip_tube(y):
    """Sweep a circular section through two quarter bends into the post tops."""
    tube = bmesh.new()
    rings = []
    sides = 12
    for side, steps in ((-1, range(4, -1, -1)), (1, range(5))):
        for step in steps:
            angle = step * pi / 8
            x = side * (POST_X - BEND_RADIUS + BEND_RADIUS * sin(angle))
            z = GRIP_Z - BEND_RADIUS * (1 - cos(angle))
            rings.append([
                tube.verts.new((
                    x + side * RAIL_RADIUS * sin(angle) * sin(phase),
                    y + RAIL_RADIUS * cos(phase),
                    z + RAIL_RADIUS * cos(angle) * sin(phase),
                ))
                for phase in (2 * pi * i / sides for i in range(sides))
            ])

    for first, second in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            tube.faces.new((first[i], first[j], second[j], second[i])).smooth = True
    tube.faces.new(rings[0])
    tube.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(tube, faces=list(tube.faces))
    return tube


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    for y in (-0.29, 0.29):
        add_part(mesh, colors, grip_tube(y), STEEL, smooth=True)
        for x in (-POST_X, POST_X):
            add_part(mesh, colors, make_cyl(0.074, 0.064, 0.036, 12, (x, y, 0.018)), FOOT)
            add_part(mesh, colors, make_cyl(0.044, 0.044, 1.103, 12, (x, y, 0.5825)),
                     POST, smooth=True)

    finalize_and_export("park-parallel-bars-illustrative.glb", mesh, colors,
                        roughness=0.46, metallic=0.30, illustrative=True)


if __name__ == "__main__":
    main()

"""Export an original, unplaced soil sieve for a generic Seoul park work area."""

import argparse
from math import pi
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-park-soil-sieve-illustrative.glb"
WIDTH, DEPTH, HEIGHT = 0.38, 0.28, 0.068
RAIL = 0.024
PITCH = 0.018
WIRE_RADIUS = 0.0013
STEEL = (0.56, 0.58, 0.57)
SCREW = (0.43, 0.45, 0.44)


def build(output, blockout):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    opening_x = WIDTH - 2 * RAIL
    opening_y = DEPTH - 2 * RAIL

    def rail(size, center, color):
        part = make_box(*size, center)
        bmesh.ops.bevel(part, geom=list(part.edges), offset=0.0015,
                        segments=1, affect="EDGES")
        add_part(mesh, colors, part, color)

    for side in (-1, 1):
        rail((WIDTH, RAIL, HEIGHT), (0, side * (DEPTH - RAIL) / 2, HEIGHT / 2),
             (0.60, 0.43, 0.26) if side < 0 else (0.57, 0.41, 0.26))
        rail((RAIL, opening_y, HEIGHT), (side * (WIDTH - RAIL) / 2, 0, HEIGHT / 2),
             (0.54, 0.38, 0.23))

    if blockout:
        add_part(mesh, colors, make_box(opening_x + 0.008, opening_y + 0.008,
                                       0.003, (0, 0, 0.017)), STEEL)
    else:
        # Welded wire courses overlap vertically at intersections. Both ends of
        # each wire are captured in the timber, above the frame's contact plane.
        along_x = Matrix.Rotation(pi / 2, 3, "Y")
        along_y = Matrix.Rotation(pi / 2, 3, "X")
        for i in range(-6, 7):
            add_part(mesh, colors,
                     make_cyl(WIRE_RADIUS, WIRE_RADIUS, opening_x + 0.008,
                              6, (0, i * PITCH, 0.018), rot=along_x), STEEL)
        for i in range(-9, 10):
            add_part(mesh, colors,
                     make_cyl(WIRE_RADIUS, WIRE_RADIUS, opening_y + 0.008,
                              6, (i * PITCH, 0, 0.016), rot=along_y), STEEL)
        for x in (-0.166, 0.166):
            for y in (-0.128, 0.128):
                add_part(mesh, colors,
                         make_cyl(0.0030, 0.0024, 0.0012, 8, (x, y, HEIGHT)),
                         SCREW)

    mesh.normal_update()
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    finalize_and_export(str(output), mesh, colors, roughness=0.80,
                        metallic=0.0, illustrative=True,
                        finishes=(("Galvanized hardware", (STEEL, SCREW), 0.48, 0.72),))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")
    build((args.output or Path(OUT_DIR) / FILENAME).resolve(), args.blockout)


if __name__ == "__main__":
    main()

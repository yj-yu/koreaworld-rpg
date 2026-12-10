"""Generate an illustrative, unplaced Seoul market display table.

Blender coordinates are in meters, with the front at -Y.
Pass -- --output /absolute/path.glb --blockout for the comparison model.
"""

import argparse
from math import pi
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    OUT_DIR,
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_cyl,
)


def square_tube(start, end):
    lower, upper = Vector(start), Vector(end)
    span = upper - lower
    rotation = Vector((0, 0, 1)).rotation_difference(span.normalized())
    return make_box(0.025, 0.025, span.length, (lower + upper) / 2, rotation.to_matrix())


def generate(output, blockout):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    painted_steel = (0.24, 0.34, 0.31)
    rubber = (0.13, 0.15, 0.14)
    hardware = (0.45, 0.49, 0.47)

    top = make_box(0.90, 0.50, 0.035, (0, 0, 0.7225))
    if not blockout:
        bmesh.ops.bevel(top, geom=list(top.edges), offset=0.004, segments=1, affect="EDGES")
    add_part(mesh, colors, top, (0.60, 0.46, 0.30))

    if blockout:
        for x in (-0.30, 0.30):
            add_part(mesh, colors, make_box(0.10, 0.44, 0.706, (x, 0, 0.353)), painted_steel)
    else:
        pin_rotation = Matrix.Rotation(pi / 2, 3, "Y")
        for side in (-1, 1):
            # Offset the crossing tubes laterally so the pivot has room to turn.
            for slope in (-1, 1):
                x = side * (0.30 + 0.014 * slope)
                lower = (x, slope * 0.205, 0.018)
                upper = (x, -slope * 0.188, 0.684)
                add_part(mesh, colors, square_tube(lower, upper), painted_steel)
                add_part(mesh, colors,
                         make_box(0.032, 0.039, 0.043, (x, slope * 0.205, 0.0215)), rubber)

            add_part(mesh, colors,
                     make_cyl(0.011, 0.011, 0.059, 10, (side * 0.30, 0.0085, 0.351),
                              pin_rotation), hardware)

        # Upper rails meet the underside of the top. Lower ties connect each
        # pair of legs into a rigid frame.
        for slope in (-1, 1):
            width = 2 * (0.30 + 0.014 * slope)
            add_part(mesh, colors,
                     make_box(width, 0.030, 0.026, (0, -slope * 0.186, 0.695)), painted_steel)
            add_part(mesh, colors,
                     make_box(width, 0.025, 0.025, (0, slope * 0.154, 0.104)), painted_steel)

    finalize_and_export(str(output), mesh, colors, roughness=0.66,
                        metallic=0.05, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path,
                        default=Path(OUT_DIR) / "market-trestle-illustrative.glb")
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output == parser.get_default("output"):
        parser.error("--blockout requires a separate --output")
    generate(args.output.resolve(), args.blockout)

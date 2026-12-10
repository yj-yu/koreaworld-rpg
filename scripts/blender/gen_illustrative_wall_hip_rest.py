"""Generate an illustrative Seoul neighborhood hip rest, with no site placement.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_wall_hip_rest.py
Append -- --anchor-washers to export the unplaced mounting hardware variant.
Append -- --rounded-brackets to export that variant with eased steel supports.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-wall-hip-rest-illustrative.glb"
WASHER_FILENAME = "seoul-wall-hip-rest-illustrative-anchor-washers.glb"
ROUNDED_FILENAME = "seoul-wall-hip-rest-illustrative-rounded-brackets.glb"
STEEL = (0.23, 0.26, 0.25)
FASTENER = (0.45, 0.47, 0.46)
WASHER = (0.35, 0.37, 0.36)
TIMBER = ((0.49, 0.33, 0.21), (0.52, 0.36, 0.23), (0.56, 0.39, 0.25))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--anchor-washers", action="store_true")
    variants.add_argument("--rounded-brackets", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    has_washers = args.anchor_washers or args.rounded_brackets

    clear_scene()
    mesh, colors = bmesh.new(), {}
    # Blender +Y is the wall side, with the mounting plane at Y = 0.
    slope = Matrix.Rotation(math.radians(18), 3, "X")
    timber_center = Vector((0, -0.122, 0.742))

    for offset, color in zip((0.063, 0, -0.063), TIMBER):
        center = timber_center + slope @ Vector((0, offset, 0))
        slat = make_box(1.18, 0.054, 0.036, center, slope)
        bmesh.ops.bevel(slat, geom=list(slat.edges), offset=0.007,
                       segments=2, affect="EDGES")
        add_part(mesh, colors, slat, color)

    bolt_rotation = Matrix.Rotation(math.pi / 2, 3, "X")
    for x in (-0.40, 0.40):
        plate = make_box(0.067, 0.010, 0.235, (x, -0.005, 0.663))
        bmesh.ops.bevel(plate, geom=list(plate.edges), offset=0.002,
                       segments=1, affect="EDGES")
        add_part(mesh, colors, plate, STEEL)

        # Sloped steel runners meet the underside of all three slats.
        runner_center = timber_center + slope @ Vector((x, 0, -0.027))
        runner = make_box(0.039, 0.182, 0.022, runner_center, slope)
        lower = Vector((x, -0.008, 0.597))
        upper = runner_center + slope @ Vector((0, -0.075, -0.004))
        axis = upper - lower
        rotation = Vector((0, 0, 1)).rotation_difference(axis.normalized()).to_matrix()
        brace = make_box(0.027, 0.024, axis.length, (lower + upper) / 2, rotation)
        for support in (runner, brace):
            if args.rounded_brackets:
                bmesh.ops.bevel(support, geom=list(support.edges), offset=0.0025,
                               segments=2, affect="EDGES")
            add_part(mesh, colors, support, STEEL)

        for height in (0.566, 0.758):
            head_y = -0.012
            if has_washers:
                # Seat the washer against the plate at Y = -0.010, with
                # its tapered outer edge facing the street beneath the head.
                washer = make_cyl(0.014, 0.0125, 0.004, 12, (x, -0.0115, height),
                                  rot=bolt_rotation)
                add_part(mesh, colors, washer, WASHER)
                head_y = -0.0155
            head = make_cyl(0.009, 0.008, 0.005, 6, (x, head_y, height),
                            rot=bolt_rotation)
            add_part(mesh, colors, head, FASTENER)

    filename = FILENAME
    if args.rounded_brackets:
        filename = ROUNDED_FILENAME
    elif args.anchor_washers:
        filename = WASHER_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.65, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

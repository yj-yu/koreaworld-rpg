"""Export an original, unplaced Seoul market condiment canister in meters."""

import argparse
import math
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_roof_drain import make_shell
from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export

FILENAME = "seoul-market-canister-illustrative.glb"
STEEL = (0.70, 0.72, 0.73)
KNOB = (0.21, 0.20, 0.18)
SIDES = 24

# Radius and height in mm, following the shell from the underside to the interior.
BODY = (
    (54, 0), (58, 1), (60, 4), (60, 88),
    (61, 90), (62, 92), (61.5, 94), (59, 95),
    (57.8, 93.5), (58.2, 90), (58.2, 6), (55, 3),
)
# The lid overhangs the rolled rim. Its inner step seats inside the mouth.
LID = (
    (57.5, 91), (57.5, 95), (59, 95), (61, 95.4), (62, 96.5),
    (61.6, 98), (59.8, 99), (51, 100), (17, 102),
)
GRIP = ((10, 102), (10, 107), (16, 110), (16, 114), (14, 116))


def turned_part(profile):
    angles = [math.tau * side / SIDES for side in range(SIDES)]
    part = make_shell([
        [(radius * math.cos(angle) / 1000, radius * math.sin(angle) / 1000, height / 1000)
         for angle in angles]
        for radius, height in profile
    ])
    assert all(edge.is_manifold and edge.is_contiguous for edge in part.edges)
    assert all(face.calc_area() > 0 for face in part.faces)
    assert part.calc_volume(signed=True) > 0
    return part


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path, help="Export the plain baseline")
    outputs.add_argument("--output", type=Path, help="Override the final export path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh, colors = bmesh.new(), {}
    parts = ((BODY, STEEL), (LID, STEEL), (GRIP, KNOB))
    if args.blockout:
        parts = (
            (((60, 0), (60, 95)), STEEL),
            (((62, 95), (62, 102)), STEEL),
            (((14, 102), (14, 116)), KNOB),
        )
    for profile, color in parts:
        add_part(mesh, colors, turned_part(profile), color, smooth=True)
    mesh.normal_update()
    for edge in mesh.edges:
        edge.smooth = edge.calc_face_angle() < math.radians(50)

    output = args.blockout or args.output
    finalize_and_export(str(output.resolve()) if output else FILENAME, mesh, colors,
                        roughness=0.36, metallic=0.83, illustrative=True,
                        finishes=(("MoldedGrip", (KNOB,), 0.58, 0.0),))


if __name__ == "__main__":
    main()

"""Export an original, unplaced stainless-steel funnel for a fictional Seoul market stall."""
import argparse
import math
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

FILENAME = "seoul-market-funnel-illustrative.glb"
STEEL = (0.72, 0.74, 0.75)
SIDES = 32

# Radius and height in mm, following the outer wall from the outlet up
# around the lip and back down the interior. Closing the profile joins
# the two walls at the outlet edge and leaves the bore open.
BLOCKOUT = (
    (6.5, 0), (7.5, 32), (57, 83), (57, 88),
    (56, 88), (56, 83), (6.5, 32), (5.5, 0),
)
FORMED = (
    (6.5, 0.25), (6.5, 1), (7.4, 30), (7.8, 32),
    (9.2, 34.2), (56.4, 82.3), (57, 84), (57, 85.4),
    # The rolled lip is represented by its visible solid envelope.
    (58.4, 85.1), (59.6, 85.9), (60, 87.2), (59.6, 88.6),
    (58.4, 89.4), (57, 89.4), (56.2, 88.6), (56, 87.2),
    (56, 84), (55.5, 83), (8.5, 35), (6.8, 32.6),
    (6.4, 30), (5.5, 1), (5.5, 0.25), (5.75, 0), (6.25, 0),
)


def revolve(profile):
    mesh = bmesh.new()
    angles = [math.tau * side / SIDES for side in range(SIDES)]
    rings = [
        [mesh.verts.new((radius * math.cos(angle) / 1000,
                         radius * math.sin(angle) / 1000, height / 1000))
         for angle in angles]
        for radius, height in profile
    ]
    for current, following in zip(rings, rings[1:] + rings[:1]):
        for side in range(SIDES):
            neighbor = (side + 1) % SIDES
            mesh.faces.new((current[side], current[neighbor],
                            following[neighbor], following[side]))
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output_dir is None:
        parser.error("--blockout requires --output-dir")
    if args.output_dir:
        args.output_dir.mkdir(parents=True, exist_ok=True)
        furniture.OUT_DIR = str(args.output_dir.resolve())

    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    profile = BLOCKOUT if args.blockout else FORMED
    furniture.add_part(mesh, colors, revolve(profile), STEEL, smooth=True)
    filename = "market-funnel-blockout.glb" if args.blockout else FILENAME
    furniture.finalize_and_export(
        filename, mesh, colors, roughness=0.32, metallic=0.82, illustrative=True,
    )


if __name__ == "__main__":
    main()

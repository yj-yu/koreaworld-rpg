"""Export a standalone illustrative stainless-steel rice bowl lid."""

import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-market-rice-lid-illustrative.glb"
SIDES = 24
STEEL = (0.73, 0.74, 0.75)

# Radius and height in millimeters, from the top center to the underside center.
BLOCKOUT = ((0, 3), (56, 3), (56, 0), (0, 0))
# The low grip and dome are pressed into the same sheet. The rim turns
# down and inward around the bowl seat before returning into the hollow.
LID = (
    (0, 20), (9, 20), (12, 19.5), (14, 17.5), (15, 14),
    (17, 13), (25, 12), (35, 10), (44, 7.5), (50, 5),
    (54, 4.5), (55.5, 3.7), (56, 2.5), (56, 1.2),
    (55.1, 0.2), (54, 0), (52.4, 0.5), (52, 2),
    (49.5, 3.8), (43.5, 6.3), (34.8, 8.8), (24.8, 10.8),
    (16.6, 11.8), (14, 13), (12.8, 17), (11.7, 18.3),
    (9, 18.8), (0, 18.8),
)


def build(profile):
    mesh = bmesh.new()
    rings = []
    for radius, height in profile[1:-1]:
        rings.append([
            mesh.verts.new((radius * cos(tau * side / SIDES) / 1000,
                            radius * sin(tau * side / SIDES) / 1000,
                            height / 1000))
            for side in range(SIDES)
        ])

    top = mesh.verts.new((0, 0, profile[0][1] / 1000))
    underside = mesh.verts.new((0, 0, profile[-1][1] / 1000))
    for side in range(SIDES):
        following = (side + 1) % SIDES
        mesh.faces.new((top, rings[0][side], rings[0][following])).smooth = True
        for outer, inner in zip(rings, rings[1:]):
            face = mesh.faces.new((outer[side], inner[side], inner[following], outer[following]))
            face.smooth = profile is LID
        mesh.faces.new((rings[-1][side], underside, rings[-1][following])).smooth = True

    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 0 for face in mesh.faces)
    assert mesh.calc_volume(signed=True) > 0
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path, help="Export the flat baseline")
    outputs.add_argument("--output", type=Path, help="Override the final export path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh = build(BLOCKOUT if args.blockout else LID)
    output = args.blockout or args.output
    filename = str(output.resolve()) if output else FILENAME
    finalize_and_export(filename, mesh, dict.fromkeys(mesh.verts, STEEL),
                        roughness=0.32, metallic=0.86, illustrative=True)


if __name__ == "__main__":
    main()

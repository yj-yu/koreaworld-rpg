"""Export an original, unplaced stainless prep tray for a Seoul market stall."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-market-prep-tray-illustrative.glb"
COVED_FILENAME = "seoul-market-prep-tray-illustrative-coved-floor.glb"
SATIN_FILENAME = "seoul-market-prep-tray-illustrative-satin.glb"
STEEL = (0.67, 0.69, 0.70)
# Each pair is corner radius and elevation in metres. Corner centers stay
# fixed, so each ring expands uniformly around the footprint.
OUTER_WALL = ((0.013, 0.0), (0.018, 0.004), (0.033, 0.057),
              (0.035, 0.060), (0.043, 0.060))
FLAT_EDGE = ((0.047, 0.060), (0.047, 0.064))
ROUNDED_EDGE = ((0.0445, 0.0603), (0.0463, 0.0611), (0.047, 0.062),
                (0.0463, 0.0634), (0.0445, 0.0639))
INNER_WALL = ((0.043, 0.064), (0.035, 0.064), (0.031, 0.060))
STANDARD_FLOOR = ((0.016, 0.007), (0.012, 0.003))
# Blend the drawn wall into the flat floor with a broader, tangent-like cove.
COVED_FLOOR = ((0.020, 0.021), (0.0178, 0.0126), (0.015, 0.0074),
               (0.011, 0.0042), (0.006, 0.003))


def build(blockout, coved_floor=False):
    mesh = bmesh.new()
    edge = FLAT_EDGE if blockout else ROUNDED_EDGE
    rings = []
    floor = COVED_FLOOR if coved_floor else STANDARD_FLOOR
    profile = (*OUTER_WALL, *edge, *INNER_WALL, *floor)
    for radius, height in profile:
        ring = []
        for quadrant, (x, y) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for step in range(7):
                angle = (quadrant + step / 6) * pi / 2
                ring.append(mesh.verts.new((0.151 * x + radius * cos(angle),
                                            0.091 * y + radius * sin(angle), height)))
        rings.append(ring)

    mesh.faces.new(rings[0][::-1])
    wall_start = len(profile) - len(floor) - 1
    for strip, (lower, upper) in enumerate(zip(rings, rings[1:])):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            face = mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))
            face.smooth = coved_floor and strip >= wall_start
    mesh.faces.new(rings[-1])
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert mesh.calc_volume(signed=True) > 0
    return mesh, dict.fromkeys(mesh.verts, STEEL)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", type=Path, help="Write the flat-flange baseline")
    variants.add_argument("--coved-floor", action="store_true", help="Export the coved-floor variant")
    variants.add_argument("--satin", action="store_true", help="Export the coved tray with satin steel")
    parser.add_argument("--output", type=Path, help="Write the finished tray to this path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output:
        parser.error("--blockout supplies its own output path")

    clear_scene()
    mesh, colors = build(args.blockout is not None, args.coved_floor or args.satin)
    output = args.blockout or args.output
    filename = COVED_FILENAME if args.coved_floor else FILENAME
    if args.satin:
        filename = SATIN_FILENAME
    # Broaden reflections while keeping the same metal response and geometry.
    roughness = 0.49 if args.satin else 0.30
    finalize_and_export(str(output.resolve()) if output else filename, mesh, colors,
                        roughness=roughness, metallic=0.83, illustrative=True)


if __name__ == "__main__":
    main()

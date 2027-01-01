"""Export an original, unplaced wire cooling rack for a Seoul market counter."""

import argparse
from math import atan2, cos, pi, sin
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_illustrative_market_wire_skimmer import STEEL, wire
from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_cyl


FILENAME = "seoul-market-cooling-rack-illustrative.glb"
FORMED_FEET_FILENAME = "seoul-market-cooling-rack-illustrative-formed-feet.glb"
FRAME_RADIUS = 0.0022
WIRE_RADIUS = 0.00125


def add_formed_support(mesh, colors, y):
    rail_height = 0.0195
    foot_height = FRAME_RADIUS
    ramp_width = 0.015
    half_pad = 0.003
    stations = [(-0.170, rail_height, 0, pi / 2)]
    for center in (-0.125, 0.125):
        for direction in (-1, 1):
            # Each cosine ramp meets the rail and the flat contact tangent.
            for step in (range(4, -1, -1) if direction < 0 else range(5)):
                t = step / 4
                rise = rail_height - foot_height
                x = center + direction * (half_pad + t * ramp_width)
                height = foot_height + rise * (1 - cos(pi * t)) / 2
                slope = direction * rise * pi * sin(pi * t) / (2 * ramp_width)
                stations.append((x, height, 0, atan2(slope, 1) + pi / 2))
    stations.append((0.170, rail_height, 0, pi / 2))

    # Sweep in XY with the shared wire builder, then stand the profile in XZ.
    support = bmesh.new()
    wire(support, {}, stations, FRAME_RADIUS)
    transform = Matrix.Translation((0, y, 0)) @ Matrix.Rotation(pi / 2, 4, "X")
    bmesh.ops.transform(support, matrix=transform, verts=list(support.verts))
    add_part(mesh, colors, support, STEEL, smooth=True)


def build(blockout, formed_feet=False):
    mesh, colors = bmesh.new(), {}
    height = FRAME_RADIUS * sin(pi / 3) if blockout else 0.022
    # Continuous bent stock with rounded corners.
    corners = ((0.160, 0.100), (-0.160, 0.100), (-0.160, -0.100), (0.160, -0.100))
    stations = []
    for quadrant, (x, y) in enumerate(corners):
        for step in range(4):
            angle = (quadrant + step / 3) * pi / 2
            stations.append((x + 0.010 * cos(angle), y + 0.010 * sin(angle), height, angle))
    wire(mesh, colors, stations, FRAME_RADIUS, closed=True)

    for index in range(-8, 9):
        x = index * 0.019
        wire(mesh, colors, [(x, -0.110, height, 0), (x, 0.110, height, 0)], WIRE_RADIUS)

    if formed_feet:
        for y in (-0.062, 0.062):
            add_formed_support(mesh, colors, y)
    elif not blockout:
        # Cross rails sit directly beneath the food-contact wires. Their ends
        # overlap the outer stock at the underside, as do the four riveted feet.
        for y in (-0.062, 0.062):
            wire(mesh, colors, [(-0.170, y, 0.0195, pi / 2),
                                (0.170, y, 0.0195, pi / 2)], FRAME_RADIUS)
            for x in (-0.135, 0.135):
                foot = make_cyl(0.004, 0.003, 0.019, 8, (x, y, 0.0095))
                add_part(mesh, colors, foot, STEEL)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--output", type=Path, help="Export the finished rack to this path")
    outputs.add_argument("--blockout", type=Path, help="Export the flat baseline to this path")
    parser.add_argument("--formed-feet", action="store_true",
                        help="Use continuous cross rails with four bent-wire feet")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.formed_feet:
        parser.error("--formed-feet requires the finished rack")

    clear_scene()
    mesh, colors = build(args.blockout is not None, args.formed_feet)
    output = args.blockout or args.output
    filename = FORMED_FEET_FILENAME if args.formed_feet else FILENAME
    finalize_and_export(str(output.resolve()) if output else filename, mesh, colors,
                        roughness=0.40, metallic=0.82, illustrative=True)


if __name__ == "__main__":
    main()

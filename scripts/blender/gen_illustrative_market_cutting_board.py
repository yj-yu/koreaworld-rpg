"""Generate an illustrative, unplaced market cutting board in Blender."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-market-cutting-board-illustrative.glb"
HALF_LENGTH, HALF_DEPTH = 0.215, 0.140
CORNER_RADIUS = 0.023
COLOR = (0.42, 0.57, 0.46)


def build(blockout):
    mesh = bmesh.new()
    # Each section is an inset from the same rounded outline, in metres.
    sections = [(0.002, 0.0), (0.0, 0.002), (0.0, 0.020), (0.002, 0.022)]
    if not blockout:
        # A rim surrounds the recessed floor and the sloped inner shoulder.
        sections.extend([(0.012, 0.022), (0.015, 0.017),
                         (0.019, 0.017), (0.022, 0.022)])
    rings = []
    for inset, height in sections:
        radius = CORNER_RADIUS - inset
        ring = []
        for quadrant, (x_sign, y_sign) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            center_x = x_sign * (HALF_LENGTH - CORNER_RADIUS)
            center_y = y_sign * (HALF_DEPTH - CORNER_RADIUS)
            for step in range(5):
                angle = (quadrant + step / 4) * pi / 2
                ring.append(mesh.verts.new((center_x + radius * cos(angle),
                                            center_y + radius * sin(angle), height)))
        rings.append(ring)

    mesh.faces.new(rings[0][::-1])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))
    mesh.faces.new(rings[-1])
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert mesh.calc_volume(signed=True) > 0
    return mesh, dict.fromkeys(mesh.verts, COLOR)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path, help="Export the flat-top baseline")
    outputs.add_argument("--output", type=Path, help="Export the finished board to this path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh, colors = build(args.blockout is not None)
    output = args.blockout or args.output
    filename = str(output.resolve()) if output else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.68, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()

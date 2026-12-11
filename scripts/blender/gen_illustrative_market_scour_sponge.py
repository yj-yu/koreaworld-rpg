"""Generate an original, unplaced scouring sponge for a Seoul market wash counter."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export, make_box


FILENAME = "seoul-market-scour-sponge-illustrative.glb"
FOAM = (0.82, 0.68, 0.36)
SCOUR = (0.23, 0.34, 0.31)
SEAM = 0.023


def build():
    mesh = bmesh.new()
    # Each row is half-length, half-width, corner radius and height in meters.
    # A shared ring at the laminate seam keeps the shell watertight.
    rings = []
    for half_x, half_y, radius, height in (
        (0.058, 0.035, 0.004, 0.000),
        (0.060, 0.037, 0.006, 0.002),
        (0.060, 0.037, 0.006, 0.021),
        (0.059, 0.036, 0.005, SEAM),
        (0.059, 0.036, 0.005, 0.026),
        (0.058, 0.035, 0.004, 0.027),
    ):
        ring = []
        for corner, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for step in range(4):
                angle = (corner + step / 3) * pi / 2
                ring.append(mesh.verts.new((
                    sx * (half_x - radius) + radius * cos(angle),
                    sy * (half_y - radius) + radius * sin(angle),
                    height,
                )))
        rings.append(ring)

    mesh.faces.new(rings[0][::-1])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))
    mesh.faces.new(rings[-1])

    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 0 for face in mesh.faces)
    assert mesh.calc_volume(signed=True) > 0
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--output", type=Path, help="Export the finished sponge to this path")
    outputs.add_argument("--blockout", type=Path, help="Export the plain foam baseline to this path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    if args.blockout:
        mesh = make_box(0.120, 0.074, 0.027, (0, 0, 0.0135))
        face_colors = None
    else:
        mesh = build()
        face_colors = lambda face: SCOUR if face.center.z > SEAM else FOAM
    output = args.blockout or args.output
    finalize_and_export(str(output.resolve()) if output else FILENAME, mesh,
                        dict.fromkeys(mesh.verts, FOAM), roughness=0.94,
                        metallic=0.0, illustrative=True, face_colors=face_colors)


if __name__ == "__main__":
    main()

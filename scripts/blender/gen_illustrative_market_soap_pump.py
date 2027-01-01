"""Export an original, unplaced market-counter soap pump in meters.

Blender local -Y faces the outlet. The counter contact plane is Z=0.
Pass a destination after -- to export outside the repository. Add --blockout
after that destination to export the silhouette baseline.
"""
import argparse
from math import copysign, cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_market_foam_box import bridge
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-soap-pump-illustrative.glb"
BOTTLE = (0.32, 0.59, 0.49)
HEEL = (0.26, 0.50, 0.41)
CAP = (0.17, 0.21, 0.20)
STEM = (0.39, 0.43, 0.41)
HEAD = (0.20, 0.24, 0.22)
BORE = (0.08, 0.10, 0.09)


def closed_profile(mesh, colors, sections):
    rings = []
    for points, color in sections:
        ring = [mesh.verts.new(point) for point in points]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)
    mesh.faces.new(tuple(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        bridge(mesh, lower, upper)
    mesh.faces.new(rings[-1])


def horizontal_ring(x_radius, y_radius, z, count, power=1, fluted=False):
    for index in range(count):
        angle = index * tau / count
        x, y = cos(angle), sin(angle)
        radius = 0.91 if fluted and index % 4 in (0, 1) else 1
        yield (x_radius * radius * copysign(abs(x) ** power, x),
               y_radius * radius * copysign(abs(y) ** power, y), z)


def pump_ring(y, z, half_width, half_height):
    # A chamfered section in XZ, wound toward the outlet at -Y.
    for x, height in ((-0.65, -1), (0.65, -1), (1, -0.65), (1, 0.65),
                      (0.65, 1), (-0.65, 1), (-1, 0.65), (-1, -0.65)):
        yield (x * half_width, y, z + height * half_height)


def build(blockout):
    mesh, colors = bmesh.new(), {}
    body = (
        (0.042, 0.032, 0.000, HEEL),
        (0.047, 0.037, 0.005, BOTTLE),
        (0.047, 0.037, 0.110, BOTTLE),
        (0.045, 0.035, 0.122, BOTTLE),
        (0.034, 0.027, 0.136, BOTTLE),
        (0.019, 0.019, 0.144, BOTTLE),
        (0.018, 0.018, 0.154, BOTTLE),
    )
    if blockout:
        body = ((0.047, 0.037, 0.000, BOTTLE), (0.047, 0.037, 0.145, BOTTLE))
    closed_profile(mesh, colors, (
        (horizontal_ring(x, y, z, 16, power=0.55 if x != y else 1), color)
        for x, y, z, color in body
    ))

    collar = ((0.022, 0.143, False), (0.022, 0.163, False))
    if not blockout:
        collar = (
            (0.022, 0.143, False), (0.024, 0.146, False),
            (0.024, 0.149, True), (0.024, 0.160, True),
            (0.022, 0.163, False), (0.010, 0.163, False),
        )
    closed_profile(mesh, colors, (
        (horizontal_ring(r, r, z, 24, fluted=fluted), CAP)
        for r, z, fluted in collar
    ))
    closed_profile(mesh, colors, (
        (horizontal_ring(0.007, 0.007, z, 12), STEM) for z in (0.161, 0.183)
    ))

    head = ((0.023, 0.187, 0.016, 0.010, HEAD),
            (-0.066, 0.187, 0.016, 0.010, HEAD))
    if not blockout:
        head = (
            (0.023, 0.187, 0.012, 0.007, HEAD),
            (0.019, 0.187, 0.016, 0.010, HEAD),
            (-0.016, 0.187, 0.016, 0.010, HEAD),
            (-0.050, 0.181, 0.011, 0.007, HEAD),
            (-0.066, 0.173, 0.009, 0.006, HEAD),
            (-0.066, 0.173, 0.004, 0.003, HEAD),
            (-0.060, 0.176, 0.004, 0.003, BORE),
        )
    closed_profile(mesh, colors, (
        (pump_ring(y, z, width, height), color)
        for y, z, width, height, color in head
    ))
    return mesh, colors


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("destination", nargs="?", type=Path)
    args.add_argument("--blockout", action="store_true")
    options = args.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if options.blockout and options.destination is None:
        args.error("--blockout requires a destination")

    clear_scene()
    mesh, colors = build(options.blockout)
    filename = str(options.destination.resolve()) if options.destination else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.48, metallic=0, illustrative=True)


if __name__ == "__main__":
    main()

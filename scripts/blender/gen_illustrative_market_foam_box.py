"""Generate an unplaced illustrative Seoul seafood-market foam box."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-foam-box-illustrative.glb"
DRAIN_FILENAME = "seoul-market-foam-box-illustrative-molded-drain.glb"
FOAM = (0.87, 0.87, 0.83)
BASE = (0.78, 0.79, 0.76)

# Half width, half depth, corner cut, height (meters), and vertex color.
# Travel from the underside up the outside, over the lip, then down to the
# interior floor. Shared rings keep the hollow body a single closed shell.
PROFILE = (
    # A drafted base enters the opening of the box below. The horizontal
    # shoulder at 8 mm bears on its rim and sets the stacking depth.
    (0.246, 0.136, 0.014, 0.000, BASE),
    (0.249, 0.139, 0.014, 0.002, BASE),
    (0.250, 0.140, 0.014, 0.008, BASE),
    (0.269, 0.159, 0.018, 0.008, BASE),
    (0.287, 0.177, 0.019, 0.193, FOAM),
    (0.300, 0.190, 0.020, 0.200, FOAM),
    (0.300, 0.190, 0.020, 0.222, FOAM),
    (0.292, 0.182, 0.016, 0.230, FOAM),
    (0.265, 0.155, 0.012, 0.230, FOAM),
    (0.259, 0.149, 0.011, 0.224, FOAM),
    (0.240, 0.130, 0.010, 0.041, FOAM),
    (0.232, 0.122, 0.008, 0.033, FOAM),
)
GRIP_BAND = 3


def bridge(mesh, lower, upper):
    for i in range(len(lower)):
        j = (i + 1) % len(lower)
        mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))


def add_drain(mesh, colors, underside, floor):
    """Connect the interior floor and underside through a chamfered bore."""
    center = Vector((0.166, 0.063))
    directions = [
        Vector((cos(i * pi / 4), sin(i * pi / 4))) for i in range(-3, 5)
    ]
    rings = []
    for z, radius, color in (
        (underside[0].co.z, 0.010, BASE),
        (0.0025, 0.0075, BASE),
        (0.0305, 0.0075, FOAM),
        (floor[0].co.z, 0.010, FOAM),
    ):
        ring = []
        for direction in directions:
            point = center + radius * direction
            vertex = mesh.verts.new((point.x, point.y, z))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)

    bridge(mesh, rings[0], underside)
    for lower, upper in zip(rings, rings[1:]):
        bridge(mesh, upper, lower)
    bridge(mesh, floor, rings[-1])


def add_grip(mesh, colors, corners, inward):
    """Replace one tapered end panel with a shallow, blind finger pocket."""
    lower_start, lower_end, upper_end, upper_start = [v.co for v in corners]
    outer = corners
    # Fractions across and up the original panel keep the pocket on its taper.
    # The upper return is steeper, giving fingers an edge under the rim.
    for left, right, bottom, top, depth in (
        (0.27, 0.73, 0.68, 0.94, 0.000),
        (0.30, 0.70, 0.74, 0.92, 0.014),
    ):
        inner = []
        for u, v in ((left, bottom), (right, bottom), (right, top), (left, top)):
            lower = lower_start.lerp(lower_end, u)
            upper = upper_start.lerp(upper_end, u)
            position = lower.lerp(upper, v)
            position.x += inward * depth
            vertex = mesh.verts.new(position)
            colors[vertex] = FOAM
            inner.append(vertex)
        for i in range(4):
            j = (i + 1) % 4
            mesh.faces.new((outer[i], outer[j], inner[j], inner[i]))
        outer = inner
    mesh.faces.new(outer)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--molded-drain", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    for x, y, cut, z, color in PROFILE:
        outline = (
            (-x + cut, -y), (x - cut, -y), (x, -y + cut), (x, y - cut),
            (x - cut, y), (-x + cut, y), (-x, y - cut), (-x, -y + cut),
        )
        ring = [mesh.verts.new((px, py, z)) for px, py in outline]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)

    if not args.molded_drain:
        mesh.faces.new(tuple(reversed(rings[0])))
    for band, (lower, upper) in enumerate(zip(rings, rings[1:])):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            panel = (lower[i], lower[j], upper[j], upper[i])
            if band == GRIP_BAND and i in (2, 6):
                add_grip(mesh, colors, panel, -1 if i == 2 else 1)
            else:
                mesh.faces.new(panel)
    if args.molded_drain:
        add_drain(mesh, colors, rings[0], rings[-1])
    else:
        mesh.faces.new(rings[-1])

    filename = DRAIN_FILENAME if args.molded_drain else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.88, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

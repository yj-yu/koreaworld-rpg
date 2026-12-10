"""Export an illustrative, unplaced three-tine hand cultivator in meters."""

import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-garden-cultivator-illustrative.glb"
STEEL = (0.53, 0.56, 0.57)
TIMBER = (0.56, 0.36, 0.20)


def add_profile(mesh, colors, sections, sides, color):
    """Connect elliptical XY sections along Blender Z and cap both ends."""
    rings = []
    for x, y, z, rx, ry in sections:
        ring = [mesh.verts.new((x + rx * cos(tau * i / sides),
                                y + ry * sin(tau * i / sides), z))
                for i in range(sides)]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)
    for lower, upper in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i])).smooth = True
    mesh.faces.new(rings[0][::-1])
    mesh.faces.new(rings[-1])


def build(blockout):
    mesh, colors = bmesh.new(), {}
    # Each tine seats into the underside of the cross-head.
    for index in (-1, 0, 1):
        x = index * 0.028
        tip_z = 0.009 * abs(index)
        if blockout:
            depth = 0.094 - tip_z
            add_part(mesh, colors, make_cyl(0.004, 0.004, depth, 8,
                                           (x, 0, tip_z + depth / 2)), STEEL)
        else:
            # The distal bend reaches forward (glTF +Z) as the steel tapers.
            add_profile(mesh, colors, (
                (x * 1.16, -0.037, tip_z, 0.0015, 0.001),
                (x * 1.15, -0.026, tip_z + 0.010, 0.0030, 0.0022),
                (x * 1.12, -0.011, 0.040, 0.0040, 0.0032),
                (x * 1.06, -0.003, 0.065, 0.0045, 0.0040),
                (x, 0, 0.094, 0.0045, 0.0040),
            ), 8, STEEL)

    head = make_box(0.071, 0.015, 0.017, (0, 0, 0.095))
    if not blockout:
        bmesh.ops.bevel(head, geom=list(head.edges), offset=0.003,
                        segments=1, affect='EDGES')
    add_part(mesh, colors, head, STEEL)
    add_part(mesh, colors, make_cyl(0.005, 0.005, 0.058, 10,
                                   (0, 0, 0.129)), STEEL)
    if blockout:
        add_part(mesh, colors, make_cyl(0.015, 0.015, 0.122, 12,
                                       (0, 0, 0.211)), TIMBER)
    else:
        add_part(mesh, colors, make_cyl(0.009, 0.0105, 0.023, 12,
                                       (0, 0, 0.1555)), STEEL)
        add_profile(mesh, colors, (
            (0, 0, 0.160, 0.009, 0.009),
            (0, 0, 0.170, 0.0105, 0.010),
            (0, 0, 0.195, 0.014, 0.012),
            (0, 0, 0.235, 0.0155, 0.0135),
            (0, 0, 0.260, 0.0145, 0.013),
            (0, 0, 0.270, 0.012, 0.011),
            (0, 0, 0.272, 0.008, 0.007),
        ), 12, TIMBER)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")
    output = args.output or Path(OUT_DIR) / FILENAME
    clear_scene()
    mesh, colors = build(args.blockout)
    finalize_and_export(str(output.resolve()), mesh, colors,
                        roughness=0.46, metallic=0.65, illustrative=True,
                        finishes=(("Sealed hardwood", {TIMBER}, 0.72, 0.0),))


if __name__ == "__main__":
    main()

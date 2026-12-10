"""Generate an original, unplaced Seoul market grain scoop with Blender.

Run blender -b --factory-startup --python-exit-code 1 -P <this script>.
Use -- --blockout /tmp/scoop-before.glb for the plain comparison model.
Use -- --split-finish for the polished interior and satin exterior variant.
Use -- --rounded-grip-heel for the split finish with a domed grip end.
"""
import argparse
from math import cos, radians, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export


INTERIOR_TINT = (0.72, 0.73, 0.73)


def build(blockout, split_finish=False, rounded_grip_heel=False):
    mesh = bmesh.new()
    colors = {}

    def vertex(x, y, z, tint):
        point = mesh.verts.new((x, y, z))
        colors[point] = tint
        return point

    def stitch(first, second, *, smooth=False):
        for index in range(len(first) - 1):
            following = index + 1
            mesh.faces.new((first[index], first[following],
                            second[following], second[index])).smooth = smooth

    # X, half-width, floor height, rise at sides. The rear ramps up into
    # the handle, and the sidewalls taper down into the open loading edge.
    stations = [
        (-0.062, 0.023, 0.044, 0.006),
        (-0.050, 0.042, 0.031, 0.020),
        (-0.031, 0.055, 0.013, 0.039),
        (0.000, 0.062, 0.002, 0.048),
        (0.064, 0.064, 0.002, 0.041),
        (0.101, 0.062, 0.004, 0.023),
        (0.120, 0.058, 0.006, 0.009),
        (0.127, 0.053, 0.009, 0.000),
    ]
    if blockout:
        stations = [(-0.062, 0.055, 0.032, 0.018),
                    (0.000, 0.064, 0.002, 0.048),
                    (0.127, 0.053, 0.009, 0.000)]
    offsets = (-1, -0.87, -0.67, -0.40, 0.40, 0.67, 0.87, 1)
    if blockout:
        offsets = (-1, -0.40, 0.40, 1)

    height_weights = [max(0, (abs(t) - 0.40) / 0.60)**2 for t in offsets]
    top, underside = [], []
    for x, width, floor, rise in stations:
        top.append([vertex(x, width * t, floor + rise * weight,
                           INTERIOR_TINT) for t, weight in zip(offsets, height_weights)])
        underside.append([vertex(x, width * t, floor + rise * weight - 0.002,
                                 (0.64, 0.65, 0.65)) for t, weight in zip(offsets, height_weights)])
    for row in range(len(stations) - 1):
        stitch(top[row], top[row + 1], smooth=not blockout)
        stitch(underside[row], underside[row + 1], smooth=not blockout)
    for edge in (0, -1):
        inner_edge = [row[edge] for row in top]
        outer_edge = [row[edge] for row in underside]
        if split_finish:
            # The exporter uses the first corner's tint to select a finish.
            stitch(outer_edge, inner_edge)
            stitch(underside[edge], top[edge])
        else:
            stitch(inner_edge, outer_edge)
            stitch(top[edge], underside[edge])

    # An oval steel grip swells away from its narrow neck and closes at
    # the heel. The neck seats into the raised back of the tray.
    grip = [
        (-0.168, 0.010, 0.005, 0.062),
        (-0.165, 0.016, 0.008, 0.062),
        (-0.152, 0.018, 0.009, 0.062),
        (-0.111, 0.016, 0.008, 0.060),
        (-0.095, 0.012, 0.006, 0.057),
        (-0.073, 0.009, 0.005, 0.049),
        (-0.059, 0.009, 0.005, 0.044),
    ]
    if blockout:
        grip = [(-0.168, 0.015, 0.008, 0.062),
                (-0.059, 0.015, 0.008, 0.044)]
    grip_tint = (0.58, 0.60, 0.60)
    if rounded_grip_heel:
        # Sample an ellipsoidal end from the tip toward the original grip.
        grip = [
            (-0.152 - 0.016 * cos(angle), 0.018 * sin(angle),
             0.009 * sin(angle), 0.062)
            for angle in map(radians, (18, 36, 54, 72))
        ] + grip[2:]
    rings = []
    for x, width, thickness, center in grip:
        angles = [tau * index / 12 for index in range(12)]
        rings.append([vertex(x, width * cos(angle), center + thickness * sin(angle),
                             grip_tint) for angle in angles])
    for first, second in zip(rings, rings[1:]):
        stitch(first + first[:1], second + second[:1], smooth=not blockout)
    if rounded_grip_heel:
        tip = vertex(-0.168, 0, 0.062, grip_tint)
        first = rings[0]
        for current, following in zip(first, first[1:] + first[:1]):
            mesh.faces.new((tip, current, following)).smooth = True
    else:
        mesh.faces.new(rings[0])
    mesh.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--blockout", type=Path)
    variant.add_argument("--split-finish", action="store_true")
    variant.add_argument("--rounded-grip-heel", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    split_finish = args.split_finish or args.rounded_grip_heel
    mesh, colors = build(blockout=args.blockout is not None, split_finish=split_finish,
                         rounded_grip_heel=args.rounded_grip_heel)
    filename = str(args.blockout.resolve()) if args.blockout else (
        "seoul-market-grain-scoop-illustrative.glb"
    )
    finishes = ()
    if split_finish:
        filename = "seoul-market-grain-scoop-illustrative-split-finish.glb"
        finishes = (("Polished interior", {"roughness": 0.18, "metallic": 0.78},
                     (INTERIOR_TINT,)),)
    if args.rounded_grip_heel:
        filename = "seoul-market-grain-scoop-illustrative-rounded-grip-heel.glb"
    finalize_and_export(filename, mesh, colors,
                        roughness=0.46 if split_finish else 0.36, metallic=0.78,
                        illustrative=True, surface_finishes=finishes)


if __name__ == "__main__":
    main()

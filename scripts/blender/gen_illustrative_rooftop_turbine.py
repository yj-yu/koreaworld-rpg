"""Generate an unplaced, illustrative rooftop turbine vent."""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-rooftop-turbine-illustrative.glb"
LAPPED_FILENAME = "seoul-rooftop-turbine-illustrative-lapped-neck.glb"
CROWN_FILENAME = "seoul-rooftop-turbine-illustrative-turned-crown.glb"
SHEET = (0.60, 0.63, 0.65)
CURB = (0.33, 0.35, 0.36)
INTERIOR = (0.16, 0.18, 0.20)
NECK_BOTTOM = 0.064
# Height, outer radius and sweep angle at each level of the rotor.
PROFILE = (
    (0.221, 0.161, 0.00),
    (0.260, 0.205, 0.06),
    (0.332, 0.222, 0.19),
    (0.409, 0.196, 0.32),
    (0.450, 0.126, 0.39),
)


def polar(mesh, radius, angle, height):
    return mesh.verts.new((radius * math.cos(angle), radius * math.sin(angle), height))


def bridge(mesh, lower, upper, smooth=False):
    for i in range(len(lower)):
        j = (i + 1) % len(lower)
        mesh.faces.new((lower[i], lower[j], upper[j], upper[i])).smooth = smooth


def rotor_shell():
    mesh = bmesh.new()
    rings = [[polar(mesh, radius, i * math.tau / 32, height) for i in range(32)]
             for height, radius, _ in PROFILE]
    for lower, upper in zip(rings, rings[1:]):
        bridge(mesh, lower, upper)
    return mesh


def vane(angle):
    mesh = bmesh.new()
    # A folded cross section catches light on its ridge and leaves an open
    # slot to the next vane. The dark drum sits well behind the slots.
    section = ((-0.13, 0.011), (0.02, 0), (0.16, 0.014), (0.02, 0.005))
    rings = [
        [polar(mesh, radius - inset, angle + sweep + offset, height)
         for offset, inset in section]
        for height, radius, sweep in PROFILE
    ]
    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        bridge(mesh, lower, upper)
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def turned_crown():
    mesh = bmesh.new()
    # A returned lower edge and a shallow pressed top share one closed profile.
    profile = (
        (0.448, 0.125),
        (0.448, 0.128),
        (0.450, 0.130),
        (0.453, 0.130),
        (0.456, 0.127),
        (0.460, 0.114),
        (0.464, 0.078),
        (0.465, 0.032),
    )
    rings = [[polar(mesh, radius, i * math.tau / 32, height) for i in range(32)]
             for height, radius in profile]
    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        bridge(mesh, lower, upper)
    mesh.faces.new(rings[-1])
    return mesh


def add_lapped_neck(mesh, colors, bottom, top, sleeve_radius):
    # The upper sheet overlaps the lower sleeve. A short diagonal at the lip
    # gives the cut edge a highlight without a second, intersecting shell.
    profile = (
        (bottom, sleeve_radius),
        (0.126, sleeve_radius),
        (0.126, sleeve_radius + 0.003),
        (0.128, sleeve_radius + 0.005),
        (top, sleeve_radius + 0.005),
    )
    rings = [[polar(mesh, radius, i * math.tau / 32, height) for i in range(32)]
             for height, radius in profile]
    for ring in rings:
        for vertex in ring:
            colors[vertex] = SHEET
    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        bridge(mesh, lower, upper, smooth=True)
    mesh.faces.new(rings[-1])
    for ring in (rings[0], rings[1], rings[3], rings[-1]):
        for i, vertex in enumerate(ring):
            mesh.edges.get((vertex, ring[(i + 1) % len(ring)])).smooth = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--baseline", type=Path, metavar="PATH")
    mode.add_argument("--lapped-neck", action="store_true")
    mode.add_argument("--turned-crown", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_box(0.52, 0.52, 0.024, (0, 0, 0.012)), CURB)
    for radius, top_radius, bottom, top, color in (
        (0.186, 0.148, 0.024, 0.065, SHEET),
        (0.148, 0.148, NECK_BOTTOM, 0.211, SHEET),
        (0.164, 0.164, 0.210, 0.228, SHEET),
        (0.112, 0.112, 0.224, 0.450, INTERIOR),
        (0.130, 0.115, 0.448, 0.465, SHEET),
    ):
        if args.lapped_neck and bottom == NECK_BOTTOM:
            add_lapped_neck(mesh, colors, bottom, top, radius)
            continue
        if args.turned_crown and top == 0.465:
            add_part(mesh, colors, turned_crown(), SHEET, smooth=True)
            continue
        cylinder = make_cyl(radius, top_radius, top - bottom, 32,
                            (0, 0, (bottom + top) / 2))
        add_part(mesh, colors, cylinder, color, smooth=True)

    if args.baseline:
        add_part(mesh, colors, rotor_shell(), SHEET, smooth=True)
    else:
        for i in range(16):
            add_part(mesh, colors, vane(i * math.tau / 16), SHEET)

    filename = LAPPED_FILENAME if args.lapped_neck else FILENAME
    if args.turned_crown:
        filename = CROWN_FILENAME
    if args.baseline:
        filename = str(args.baseline.resolve())
    finalize_and_export(filename, mesh, colors, roughness=0.42, metallic=0.48,
                        illustrative=True)


if __name__ == "__main__":
    main()

"""Generate an original, unplaced Seoul flat-roof drain with Blender.

Run: blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_roof_drain.py
Append -- --curved-ribs to export the separate curved-profile variant.
Blender Z=0 is the roof plane. The circular fixture has no preferred heading.
"""

import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export,
)

FILENAME = "seoul-roof-drain-illustrative.glb"
IRON = (0.32, 0.33, 0.32)
FLANGE = (0.38, 0.39, 0.37)
THROAT = (0.18, 0.19, 0.18)


def make_shell(sections, *, loop_profile=False):
    """Loft closed contours with either capped ends or a closed profile."""
    mesh = bmesh.new()
    rings = [[mesh.verts.new(co) for co in section] for section in sections]
    next_rings = rings[1:] + rings[:1] if loop_profile else rings[1:]
    for first, second in zip(rings, next_rings):
        for index in range(len(first)):
            other = (index + 1) % len(first)
            mesh.faces.new((first[index], first[other], second[other], second[index]))
    if not loop_profile:
        mesh.faces.new(rings[0])
        mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def revolve_profile(profile, segments):
    angles = [math.tau * index / segments for index in range(segments)]
    return make_shell([
        [(radius * math.cos(angle), radius * math.sin(angle), z) for angle in angles]
        for radius, z in profile
    ], loop_profile=True)


def make_flange():
    """Revolve an annular flange with a tapered throat open at roof level."""
    return revolve_profile((
        (0.148, 0.0), (0.148, 0.008), (0.140, 0.014), (0.091, 0.014),
        (0.083, 0.010), (0.077, 0.004), (0.073, 0.0),
    ), 24)


def make_crown():
    """Cast ring tying the ribs together above an open center."""
    return revolve_profile((
        (0.039, 0.112), (0.034, 0.122), (0.014, 0.122),
        (0.012, 0.120), (0.012, 0.112),
    ), 16)


def ease_rib_profile(profile):
    """Sample the entry and exit of each eased bend in radius/height."""
    sections = [profile[0]]
    for previous, corner, following in zip(profile, profile[1:], profile[2:]):
        entry = tuple(0.65 * value + 0.35 * start for value, start in zip(corner, previous))
        exit = tuple(0.65 * value + 0.35 * end for value, end in zip(corner, following))
        sections.extend((entry, exit))
    return [*sections, profile[-1]]


def make_rib(angle, *, curved=False):
    """Sweep a tapered radial strainer rib between the flange and crown."""
    radial = (math.cos(angle), math.sin(angle))
    tangent = (-radial[1], radial[0])
    profile = (
        (0.103, 0.012, 0.019),
        (0.103, 0.044, 0.018),
        (0.073, 0.088, 0.016),
        (0.036, 0.113, 0.014),
    )
    if curved:
        profile = ease_rib_profile(profile)
    thickness = 0.009
    chamfer = 0.0012
    return make_shell([
        [(radial[0] * (radius + inset) + tangent[0] * side,
          radial[1] * (radius + inset) + tangent[1] * side, z)
         for inset, side in (
             (-chamfer, -width / 2),
             (0, -width / 2 + chamfer),
             (0, width / 2 - chamfer),
             (-chamfer, width / 2),
             (-thickness, width / 2),
             (-thickness, -width / 2),
         )]
        for radius, z, width in profile
    ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--curved-ribs", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    flange = make_flange()
    add_part(mesh, colors, flange, FLANGE)
    for vertex in mesh.verts:
        if math.hypot(vertex.co.x, vertex.co.y) <= 0.078:
            colors[vertex] = THROAT

    for index in range(12):
        add_part(mesh, colors, make_rib(math.tau * index / 12, curved=args.curved_ribs), IRON)
    add_part(mesh, colors, make_crown(), IRON)

    filename = "seoul-roof-drain-illustrative-curved-ribs.glb" if args.curved_ribs else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.77, metallic=0.18,
                        illustrative=True)


if __name__ == "__main__":
    main()

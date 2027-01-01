"""Generate an unplaced hose bib for an illustrative Seoul alley service wall."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_cyl, make_strut,
)

FILENAME = "seoul-hose-bib-illustrative.glb"
BRASS = (0.62, 0.45, 0.27)
HANDLE = (0.39, 0.17, 0.14)
FASTENER = (0.37, 0.38, 0.37)
AXIS_Y = -0.080
SIDES = 16


def revolved_ring(profile, *, scallop_depth=0):
    """Build a closed annular section from a loop of (radius, height) pairs."""
    mesh = bmesh.new()
    angles = [i * 2 * pi / SIDES for i in range(SIDES)]
    bore_radius = min(radius for radius, _ in profile)
    outer_radius = max(radius for radius, _ in profile)
    rings = []
    for radius, height in profile:
        # Taper the scallops toward the bore so the spoke seats stay circular.
        depth = scallop_depth * (radius - bore_radius) / (outer_radius - bore_radius)
        ring = []
        for angle in angles:
            scalloped_radius = radius - depth * (1 - cos(4 * angle)) / 2
            ring.append(mesh.verts.new((scalloped_radius * cos(angle),
                                        AXIS_Y + scalloped_radius * sin(angle), height)))
        rings.append(ring)
    for lower, upper in zip(rings, rings[1:] + rings[:1]):
        for i in range(SIDES):
            j = (i + 1) % SIDES
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    return mesh


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    wall_axis = Matrix.Rotation(pi / 2, 3, "X")
    flange = make_cyl(0.034, 0.031, 0.008, SIDES, (0, -0.004, 0), wall_axis)
    inlet = make_cyl(0.016, 0.016, 0.075, SIDES, (0, -0.0435, 0), wall_axis)
    body = make_cyl(0.023, 0.025, 0.043, SIDES, (0, AXIS_Y, -0.0055))
    nut = make_cyl(0.015, 0.015, 0.013, 6, (0, AXIS_Y, 0.020))
    stem = make_cyl(0.008, 0.008, 0.020, 8, (0, AXIS_Y, 0.035))
    for part in (flange, inlet, body, nut, stem):
        add_part(mesh, colors, part, BRASS)

    # Set each chamfered head into the flange face at y = -0.008.
    # The pair straddles the inlet without widening the mounting plate.
    for x in (-0.023, 0.023):
        seat = make_cyl(0.0063, 0.0063, 0.002, 12, (x, -0.008, 0), wall_axis)
        head = make_cyl(0.0052, 0.0043, 0.003, 6, (x, -0.010, 0), wall_axis)
        add_part(mesh, colors, seat, FASTENER)
        add_part(mesh, colors, head, FASTENER)

    # The casting closes the recess above this sleeve. Narrow exterior ribs
    # suggest a hose coupling at game scale.
    nozzle = revolved_ring((
        (0.012, -0.026), (0.012, -0.044), (0.014, -0.046),
        (0.017, -0.046), (0.018, -0.044), (0.018, -0.042),
        (0.020, -0.041), (0.018, -0.039), (0.018, -0.037),
        (0.020, -0.036), (0.018, -0.034), (0.020, -0.032),
        (0.020, -0.026),
    ))
    add_part(mesh, colors, nozzle, BRASS)

    rim = revolved_ring((
        (0.028, 0.048), (0.028, 0.043), (0.031, 0.040),
        (0.035, 0.040), (0.037, 0.043), (0.037, 0.048),
        (0.034, 0.051), (0.031, 0.051),
    ), scallop_depth=0.004)
    add_part(mesh, colors, rim, HANDLE)
    hub = make_cyl(0.011, 0.010, 0.010, 12, (0, AXIS_Y, 0.046))
    add_part(mesh, colors, hub, HANDLE)
    # Seat the tapered hex head 0.5 mm into the painted wheel hub.
    screw_head = make_cyl(0.0065, 0.0055, 0.003, 6, (0, AXIS_Y, 0.052))
    add_part(mesh, colors, screw_head, (0.60, 0.61, 0.60))
    for i in range(3):
        angle = i * 2 * pi / 3
        spoke = make_strut((0, AXIS_Y, 0.045),
                          (0.032 * cos(angle), AXIS_Y + 0.032 * sin(angle), 0.045),
                          0.004, segs=6)
        add_part(mesh, colors, spoke, HANDLE)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.46, metallic=0.48,
                        illustrative=True)


if __name__ == "__main__":
    main()

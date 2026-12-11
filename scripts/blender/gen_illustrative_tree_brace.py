"""Generate an unplaced timber brace for an illustrative Seoul street tree.

Append `-- --through-bolts` to export the separate rear hardware variant.
Append `-- --padded-strap` to export the unplaced padded variant with rear hardware.
"""

import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl, make_strut,
)

FILENAME = "seoul-tree-brace-illustrative.glb"
THROUGH_BOLT_VARIANT = "seoul-tree-brace-illustrative-through-bolts.glb"
PADDED_STRAP_VARIANT = "seoul-tree-brace-illustrative-padded-strap.glb"
TIMBER = (0.54, 0.40, 0.26)
BAR_HEIGHT = 0.89
WEBBING = (0.20, 0.24, 0.19)
PADDING = (0.33, 0.33, 0.30)


def add_trunk_strap(mesh, colors, padded):
    """Build a closed strap with a 110 mm nominal trunk opening."""
    sides = 16
    profile = ((0.064, -0.02), (0.064, 0.02), (0.055, 0.02), (0.055, -0.02))
    if padded:
        # The lining wraps over the inside edges. Keep the opening and
        # leave the outside face in contact with the mounting tab.
        profile = (
            (0.064, -0.019), (0.064, 0.019), (0.063, 0.020),
            (0.059, 0.020), (0.0565, 0.019), (0.055, 0.016),
            (0.055, -0.016), (0.0565, -0.019), (0.059, -0.020),
            (0.063, -0.020),
        )
    rings = [
        [mesh.verts.new((radius * cos(i * tau / sides),
                         radius * sin(i * tau / sides), BAR_HEIGHT + height))
         for i in range(sides)]
        for radius, height in profile
    ]
    for (radius, _), ring in zip(profile, rings):
        tint = PADDING if padded and radius <= 0.059 else WEBBING
        colors.update(dict.fromkeys(ring, tint))
    faces = []
    for ring, next_ring in zip(rings, rings[1:] + rings[:1]):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append(mesh.faces.new((ring[i], ring[j], next_ring[j], next_ring[i])))
    bmesh.ops.recalc_face_normals(mesh, faces=faces)


def add_rear_hardware(mesh, colors, x):
    rear_axis = Matrix.Rotation(-pi / 2, 3, "X")
    # Embed the washer into the rounded stake so it reads as seated.
    parts = (
        (0.019, 0.019, 0.014, 10, 0.186, (0.50, 0.51, 0.47)),  # Washer
        (0.013, 0.011, 0.008, 6, 0.1965, (0.38, 0.39, 0.36)),  # Hex nut
        (0.006, 0.006, 0.004, 8, 0.2015, (0.47, 0.48, 0.44)),  # Bolt tip
    )
    for base_radius, tip_radius, depth, sides, y, color in parts:
        part = make_cyl(base_radius, tip_radius, depth, sides, (x, y, BAR_HEIGHT), rear_axis)
        add_part(mesh, colors, part, color)


def main(through_bolts=False, padded_strap=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    for side in (-1, 1):
        stake = make_strut((side * 0.48, 0.145, 0.04),
                           (side * 0.30, 0.145, 1.01), 0.046, segs=8, cap=True)
        # Clip the slanted foot to a common grade plane.
        for vertex in stake.verts:
            if vertex.co.z < 0.05:
                vertex.co.z = 0
        add_part(mesh, colors, stake, TIMBER)

    crossbar = make_box(0.76, 0.060, 0.080, (0, 0.105, BAR_HEIGHT))
    bmesh.ops.bevel(crossbar, geom=list(crossbar.edges), offset=0.005,
                   segments=1, affect="EDGES")
    add_part(mesh, colors, crossbar, (0.61, 0.47, 0.31))
    add_trunk_strap(mesh, colors, padded_strap)
    # A short webbing tab bridges the gap from the trunk loop to the crossbar.
    add_part(mesh, colors, make_box(0.032, 0.020, 0.040, (0, 0.069, BAR_HEIGHT)),
             WEBBING)
    bolt_axis = Matrix.Rotation(pi / 2, 3, "X")
    for x in (-0.32, 0.32):
        # Sink the washer into the timber face, then overlap it with the head.
        washer = make_cyl(0.019, 0.019, 0.004, 10, (x, 0.074, BAR_HEIGHT), bolt_axis)
        add_part(mesh, colors, washer, (0.50, 0.51, 0.47))
        head = make_cyl(0.012, 0.012, 0.005, 6, (x, 0.0705, BAR_HEIGHT), bolt_axis)
        add_part(mesh, colors, head, (0.38, 0.39, 0.36))
        if through_bolts or padded_strap:
            add_rear_hardware(mesh, colors, x)
    strap_head = make_cyl(0.012, 0.012, 0.005, 6, (0, 0.059, BAR_HEIGHT), bolt_axis)
    add_part(mesh, colors, strap_head, (0.38, 0.39, 0.36))
    filename = THROUGH_BOLT_VARIANT if through_bolts else FILENAME
    if padded_strap:
        filename = PADDED_STRAP_VARIANT
    finalize_and_export(filename, mesh, colors, roughness=0.78,
                        metallic=0, illustrative=True)


if __name__ == "__main__":
    options = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if options not in ([], ["--through-bolts"], ["--padded-strap"]):
        raise SystemExit("Expected --through-bolts, --padded-strap or no options after --")
    main(through_bolts="--through-bolts" in options, padded_strap="--padded-strap" in options)

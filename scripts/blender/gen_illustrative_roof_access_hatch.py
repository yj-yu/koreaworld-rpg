"""Generate a closed, illustrative roof access hatch for an unplaced Seoul prop.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_roof_access_hatch.py
"""

from math import cos, pi, sin
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-roof-access-hatch-illustrative.glb"
ROUNDED_FILENAME = "seoul-roof-access-hatch-illustrative-rounded-pull.glb"
HINGED_FILENAME = "seoul-roof-access-hatch-illustrative-pintle-hinges.glb"
FLASHING = (0.32, 0.36, 0.35)
CURB = (0.42, 0.47, 0.45)
LID = (0.53, 0.58, 0.55)
GASKET = (0.19, 0.21, 0.20)
HARDWARE = (0.30, 0.33, 0.32)
HINGE_PIN = (0.50, 0.53, 0.52)


def make_rounded_pull():
    """Sweep a closed eight-sided steel bar around two quarter bends."""
    pull = bmesh.new()
    bend_radius = 0.019
    bend_height = 0.343
    half_span = 0.083
    bar_radius = 0.009
    centerline = [(-half_span, 0.324, pi)]
    for bend_x, start_angle in ((-half_span + bend_radius, pi),
                                (half_span - bend_radius, pi / 2)):
        for step in range(4):
            angle = start_angle - step * pi / 6
            centerline.append((bend_x + bend_radius * cos(angle),
                               bend_height + bend_radius * sin(angle), angle))
    centerline.append((half_span, 0.324, 0))

    rings = []
    for x, z, angle in centerline:
        ring = []
        for side in range(8):
            turn = side * pi / 4
            radial = bar_radius * cos(turn)
            ring.append(pull.verts.new((x + radial * cos(angle),
                                        -0.414 + bar_radius * sin(turn),
                                        z + radial * sin(angle))))
        rings.append(ring)
    for start, end in zip(rings, rings[1:]):
        for side in range(8):
            following = (side + 1) % 8
            pull.faces.new((start[side], start[following], end[following], end[side]))
    pull.faces.new(rings[0])
    pull.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(pull, faces=list(pull.faces))
    return pull


def add_pintle_hinge(mesh, colors, x, crosswise):
    """Connect the curb to two outer knuckles and the lid to the center knuckle."""
    for offset in (-0.035, 0.035):
        # Extrude the bent curb leaf in X. Its low end sits against the curb,
        # and its high end passes into the center of the outer knuckle.
        leaf = bmesh.new()
        profile = ((0.486, 0.222), (0.502, 0.222), (0.502, 0.242),
                   (0.539, 0.267), (0.539, 0.282), (0.486, 0.250))
        sides = [
            [leaf.verts.new((x + offset + dx, y, z)) for y, z in profile]
            for dx in (-0.011, 0.011)
        ]
        for side in sides:
            leaf.faces.new(side)
        for index in range(len(profile)):
            following = (index + 1) % len(profile)
            leaf.faces.new((sides[0][index], sides[1][index],
                            sides[1][following], sides[0][following]))
        bmesh.ops.recalc_face_normals(leaf, faces=list(leaf.faces))
        add_part(mesh, colors, leaf, HARDWARE)
        add_part(mesh, colors, make_cyl(0.014, 0.014, 0.024, 8,
                 (x + offset, 0.537, 0.278), rot=crosswise), HARDWARE)

    add_part(mesh, colors, make_box(0.038, 0.036, 0.026, (x, 0.521, 0.291)), HARDWARE)
    add_part(mesh, colors, make_cyl(0.014, 0.014, 0.038, 8,
             (x, 0.537, 0.278), rot=crosswise), HARDWARE)
    add_part(mesh, colors, make_cyl(0.007, 0.007, 0.110, 8,
             (x, 0.537, 0.278), rot=crosswise), HINGE_PIN)


def main(rounded_pull=False, pintle_hinges=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Z=0 is the roof membrane datum. The closed curb hides the opening.
    add_part(mesh, colors, make_box(1.00, 1.10, 0.020, (0, 0, 0.010)), FLASHING)
    add_part(mesh, colors, make_box(0.88, 0.98, 0.236, (0, 0, 0.138)), CURB)
    add_part(mesh, colors, make_box(0.91, 1.01, 0.020, (0, 0, 0.266)), GASKET)

    # Its lower lip projects beyond the curb, with a dark closure seam below.
    cover = make_box(0.96, 1.06, 0.054, (0, 0, 0.303))
    bmesh.ops.bevel(cover, geom=list(cover.edges), offset=0.009, segments=1, affect="EDGES")
    add_part(mesh, colors, cover, LID)

    # Two rear hinge leaves bridge the seam. The rounded barrels run crosswise.
    crosswise = Matrix.Rotation(pi / 2, 3, "Y")
    for x in (-0.27, 0.27):
        if pintle_hinges:
            add_pintle_hinge(mesh, colors, x, crosswise)
            continue
        add_part(mesh, colors, make_box(0.09, 0.024, 0.055, (x, 0.49, 0.250)), HARDWARE)
        add_part(mesh, colors, make_box(0.073, 0.036, 0.026, (x, 0.521, 0.291)), HARDWARE)
        barrel = make_cyl(0.016, 0.016, 0.102, 8, (x, 0.537, 0.278), rot=crosswise)
        add_part(mesh, colors, barrel, HARDWARE)

    # A low pull handle leaves a visible gap above the lid.
    if rounded_pull or pintle_hinges:
        add_part(mesh, colors, make_rounded_pull(), HARDWARE, smooth=True)
    else:
        for x in (-0.083, 0.083):
            add_part(mesh, colors, make_box(0.028, 0.030, 0.029, (x, -0.414, 0.344)), HARDWARE)
        add_part(mesh, colors, make_box(0.194, 0.022, 0.018, (0, -0.414, 0.362)), HARDWARE)

    filename = FILENAME
    if pintle_hinges:
        filename = HINGED_FILENAME
    elif rounded_pull:
        filename = ROUNDED_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.55, metallic=0.25,
                        illustrative=True)


if __name__ == "__main__":
    main(rounded_pull="--rounded-pull" in sys.argv,
         pintle_hinges="--pintle-hinges" in sys.argv)

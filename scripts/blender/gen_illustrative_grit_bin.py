"""Export an original, unplaced Seoul roadside grit bin in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_grit_bin.py
Pass -- --eased-pull to export the separate unplaced variant.
Pass -- --pinned-hinges to export the unplaced eased-pull bin with formed hinges.
Pass -- --molded-skids to export the formed-hinge bin with tapered base skids.
Pass -- --fitted-badge to export the molded-skid bin with a low-profile badge.
Pass -- --eased-lid-ribs to export the fitted-badge bin with flared rib roots.
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-grit-bin-illustrative.glb"
EASED_PULL_FILENAME = "seoul-grit-bin-illustrative-eased-pull.glb"
PINNED_HINGES_FILENAME = "seoul-grit-bin-illustrative-pinned-hinges.glb"
MOLDED_SKIDS_FILENAME = "seoul-grit-bin-illustrative-molded-skids.glb"
FITTED_BADGE_FILENAME = "seoul-grit-bin-illustrative-fitted-badge.glb"
EASED_LID_RIBS_FILENAME = "seoul-grit-bin-illustrative-eased-lid-ribs.glb"
ORANGE = (0.88, 0.48, 0.16)
LID = (0.97, 0.57, 0.20)
LID_PITCH = 0.16
DARK = (0.30, 0.23, 0.17)
BADGE = (0.23, 0.21, 0.19)
MARK = (0.94, 0.93, 0.85)


def molded_shell(profiles, pitch=0):
    """Loft closed, clipped-corner sections from bottom to top."""
    part = bmesh.new()
    rings = []
    for x, y, z, clip in profiles:
        outline = (
            (-x + clip, -y), (x - clip, -y), (x, -y + clip), (x, y - clip),
            (x - clip, y), (-x + clip, y), (-x, y - clip), (-x, -y + clip),
        )
        rings.append([part.verts.new((px, py, z + pitch * py)) for px, py in outline])

    part.faces.new(list(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(8):
            next_index = (index + 1) % 8
            part.faces.new((lower[index], lower[next_index], upper[next_index], upper[index]))
    part.faces.new(rings[-1])
    return part


def add_snow_mark(mesh, colors, badge_face_y=lambda z: -0.308):
    """Add an original six-spoke pictogram on the front label plate."""
    part = bmesh.new()
    center = part.verts.new((0, badge_face_y(0.38), 0.38))
    outline = []
    for spoke in range(6):
        angle = spoke * math.tau / 6
        for offset, radius in ((-0.10, 0.035), (0.10, 0.035), (math.pi / 6, 0.010)):
            theta = angle + offset
            z = 0.38 + radius * math.sin(theta)
            outline.append(part.verts.new((radius * math.cos(theta), badge_face_y(z), z)))
    for index, vertex in enumerate(outline):
        part.faces.new((center, vertex, outline[(index + 1) % len(outline)]))
    add_part(mesh, colors, part, MARK)


def add_finger_pull(mesh, colors):
    """Build a continuous molded pull with an open pocket and eased edges."""
    part = bmesh.new()
    # Clipped bends keep the bow compact. The rear tips rise into the lid lip.
    outline = (
        (-0.095, -0.292), (-0.095, -0.332), (-0.080, -0.349),
        (0.080, -0.349), (0.095, -0.332), (0.095, -0.292),
        (0.074, -0.292), (0.074, -0.325), (0.068, -0.331),
        (-0.068, -0.331), (-0.074, -0.325), (-0.074, -0.292),
    )
    lower, upper = [
        [part.verts.new((x, y, z + 0.33 * (y + 0.349))) for x, y in outline]
        for z in (0.498, 0.516)
    ]
    part.faces.new(list(reversed(lower)))
    part.faces.new(upper)
    for index in range(len(outline)):
        following = (index + 1) % len(outline)
        part.faces.new((lower[index], lower[following], upper[following], upper[index]))
    bmesh.ops.bevel(part, geom=list(part.edges), offset=0.003, segments=1, affect='EDGES')
    add_part(mesh, colors, part, DARK)


def add_pinned_hinge(mesh, colors, x):
    """Show the lid leaf between two rim leaves on a common pin."""
    axis_y, axis_z = 0.343, 0.616
    rotate_to_x = Matrix.Rotation(math.pi / 2, 3, 'Y')
    for offset, width, leaf_z in ((-0.040, 0.028, 0.605),
                                  (0.000, 0.044, 0.627),
                                  (0.040, 0.028, 0.605)):
        add_part(mesh, colors, make_box(width, 0.061, 0.012,
                                       (x + offset, 0.314, leaf_z)), DARK)
        barrel = make_cyl(0.016, 0.016, width, 10,
                          (x + offset, axis_y, axis_z), rot=rotate_to_x)
        add_part(mesh, colors, barrel, DARK)
    pin = make_cyl(0.007, 0.007, 0.116, 10, (x, axis_y, axis_z), rot=rotate_to_x)
    add_part(mesh, colors, pin, (0.55, 0.53, 0.49))


def main(eased_pull=False, pinned_hinges=False, molded_skids=False, fitted_badge=False,
         eased_lid_ribs=False):
    fitted_badge = fitted_badge or eased_lid_ribs
    molded_skids = molded_skids or fitted_badge
    pinned_hinges = pinned_hinges or molded_skids
    clear_scene()
    mesh, colors = bmesh.new(), {}

    for x in (-0.31, 0.31):
        if molded_skids:
            # Flat bearing face with clipped corners and a tapered shoulder.
            # The narrow top extends 3 mm into the bin body.
            skid = molded_shell((
                (0.060, 0.231, 0.000, 0.010),
                (0.065, 0.240, 0.008, 0.012),
                (0.055, 0.224, 0.048, 0.012),
                (0.048, 0.216, 0.055, 0.010),
            ))
            for vertex in skid.verts:
                vertex.co.x += x
        else:
            skid = make_box(0.13, 0.48, 0.055, (x, 0, 0.0275))
        add_part(mesh, colors, skid, DARK)

    # Taper the molded bin toward its feet and shelter the mouth under the lid.
    body_profiles = (
        (0.410, 0.250, 0.052, 0.035),
        (0.435, 0.267, 0.074, 0.041),
        (0.477, 0.300, 0.535, 0.045),
    )
    body = molded_shell(body_profiles, pitch=LID_PITCH)
    # Keep the molded base flat where it meets the skids.
    for vertex in body.verts:
        if vertex.co.z < 0.15:
            vertex.co.z -= LID_PITCH * vertex.co.y
    add_part(mesh, colors, body, ORANGE)
    rim = molded_shell(((0.477, 0.300, 0.530, 0.045), (0.481, 0.304, 0.566, 0.045)),
                       pitch=LID_PITCH)
    add_part(mesh, colors, rim, DARK)
    lid = molded_shell((
        (0.496, 0.313, 0.549, 0.053),
        (0.515, 0.330, 0.570, 0.056),
        (0.515, 0.330, 0.603, 0.056),
        (0.492, 0.307, 0.641, 0.053),
    ), pitch=LID_PITCH)
    add_part(mesh, colors, lid, LID)

    # Molded stiffeners follow the lid's fall line. Bury the bottom ring
    # below the lid plane and taper the shoulders into the same orange finish.
    rib_profiles = ((0.035, 0.202, 0.638, 0.022), (0.019, 0.185, 0.657, 0.011))
    if eased_lid_ribs:
        # Start with a broad root under the lid and roll over the crown edge.
        rib_profiles = (
            (0.044, 0.211, 0.638, 0.026),
            (0.029, 0.196, 0.644, 0.016),
            (0.023, 0.190, 0.654, 0.013),
            (0.019, 0.185, 0.657, 0.011),
        )
    for x in (-0.22, 0.0, 0.22):
        rib = molded_shell(rib_profiles, pitch=LID_PITCH)
        for vertex in rib.verts:
            vertex.co.x += x
        add_part(mesh, colors, rib, LID)

    for x in (-0.28, 0.28):
        if pinned_hinges:
            add_pinned_hinge(mesh, colors, x)
        else:
            add_part(mesh, colors, make_box(0.13, 0.033, 0.049, (x, 0.309, 0.607)), DARK)
    if eased_pull or pinned_hinges:
        add_finger_pull(mesh, colors)
    else:
        for x in (-0.082, 0.082):
            add_part(mesh, colors, make_box(0.026, 0.044, 0.032, (x, -0.311, 0.512)), DARK)
        add_part(mesh, colors, make_box(0.190, 0.023, 0.023, (0, -0.333, 0.507)), DARK)

    if fitted_badge:
        _, lower_depth, lower_z, _ = body_profiles[-2]
        _, upper_depth, upper_z, _ = body_profiles[-1]
        front_slope = (upper_depth - lower_depth) / (upper_z - LID_PITCH * upper_depth - lower_z)

        def front_y(z):
            return -lower_depth - front_slope * (z - lower_z)

        # The back seats 2 mm into the shell and the front stands 4 mm proud.
        badge = make_box(0.175, 0.006, 0.112, (0, -0.001, 0.38))
        bmesh.ops.bevel(badge, geom=list(badge.edges), offset=0.002,
                       segments=1, affect='EDGES')
        for vertex in badge.verts:
            vertex.co.y += front_y(vertex.co.z)
        add_part(mesh, colors, badge, BADGE)
        add_snow_mark(mesh, colors, lambda z: front_y(z) - 0.0045)
    else:
        add_part(mesh, colors, make_box(0.175, 0.027, 0.112, (0, -0.294, 0.38)), BADGE)
        add_snow_mark(mesh, colors)
    filename = EASED_PULL_FILENAME if eased_pull else FILENAME
    if pinned_hinges:
        filename = PINNED_HINGES_FILENAME
    if molded_skids:
        filename = MOLDED_SKIDS_FILENAME
    if fitted_badge:
        filename = FITTED_BADGE_FILENAME
    if eased_lid_ribs:
        filename = EASED_LID_RIBS_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.72, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(eased_pull="--eased-pull" in args, pinned_hinges="--pinned-hinges" in args,
         molded_skids="--molded-skids" in args, fitted_badge="--fitted-badge" in args,
         eased_lid_ribs="--eased-lid-ribs" in args)

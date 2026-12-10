"""Generate an illustrative, unplaced Seoul park planting-bed hose guide."""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

FILENAME = "seoul-park-hose-guide-illustrative.glb"
POINTED_FILENAME = "seoul-park-hose-guide-illustrative-pointed-stake.glb"
ROUNDED_FILENAME = "seoul-park-hose-guide-illustrative-rounded-contact-roller.glb"
POLYMER = (0.26, 0.38, 0.30)
STEEL = (0.56, 0.59, 0.58)

# (Height, radius) in meters. Closing the profile along the inside
# forms the bore, with clearance around the fixed vertical axle.
ROLLER_PROFILE = (
    (0.019, 0.010), (0.019, 0.038), (0.023, 0.043),
    (0.030, 0.043), (0.042, 0.034), (0.065, 0.028),
    (0.091, 0.028), (0.114, 0.034), (0.126, 0.043),
    (0.130, 0.043), (0.132, 0.039), (0.132, 0.026),
    # A molded shoulder rises to the axle collar. The shallow fall
    # toward the outer lip keeps the crown free of a recessed trough.
    (0.133, 0.023), (0.136, 0.020), (0.137, 0.018),
    (0.137, 0.010),
)


# Ease the entry and exit of each flare, mirrored about the waist. Keep
# the end lips, bore and crown from the original molding.
ROUNDED_CONTACT_PROFILE = (
    ROLLER_PROFILE[:3]
    + (
        (0.028, 0.043), (0.031, 0.0424), (0.035, 0.03925),
        (0.042, 0.034), (0.057, 0.0301), (0.065, 0.0285),
        (0.073, 0.028), (0.083, 0.028),
        (0.091, 0.0285), (0.099, 0.0301), (0.114, 0.034),
        (0.121, 0.03925), (0.125, 0.0424), (0.128, 0.043),
    )
    + ROLLER_PROFILE[9:]
)


def roller(profile):
    mesh = bmesh.new()
    segments = 16
    angles = [math.tau * i / segments for i in range(segments)]
    rings = [
        [mesh.verts.new((radius * math.cos(a), radius * math.sin(a), z)) for a in angles]
        for z, radius in profile
    ]
    for lower, upper in zip(rings, rings[1:] + rings[:1]):
        for i in range(segments):
            j = (i + 1) % segments
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    return mesh


def pointed_stake():
    mesh = bmesh.new()
    sides = 8
    angles = [math.tau * side / sides for side in range(sides)]
    # The flat end of the taper avoids a fragile needle point. The
    # flared shoulder starts at soil level and clears the roller collar.
    profile = (
        (-0.159, 0.001), (-0.120, 0.008), (0.0, 0.008),
        (0.0, 0.022), (0.003, 0.022), (0.006, 0.019),
        (0.006, 0.008), (0.144, 0.008),
    )
    rings = [
        [mesh.verts.new((radius * math.cos(a), radius * math.sin(a), z)) for a in angles]
        for z, radius in profile
    ]
    for lower, upper in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((lower[side], lower[following], upper[following], upper[side]))
    mesh.faces.new(rings[0][::-1])
    mesh.faces.new(rings[-1])
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview-dir", type=Path)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--pointed-stake", action="store_true",
                          help="export the tapered stake with an integral soil stop")
    variants.add_argument("--rounded-contact-roller", action="store_true",
                          help="export the pointed stake with an eased roller profile")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.preview_dir is None:
        parser.error("--blockout requires --preview-dir")

    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    # Local Z=0 is the soil line. The tapered steel stake extends below it.
    stake = (pointed_stake() if args.pointed_stake or args.rounded_contact_roller else
             furniture.make_cyl(0.006, 0.009, 0.303, 8, (0, 0, -0.0075)))
    furniture.add_part(mesh, colors, stake, STEEL)
    profile = ROUNDED_CONTACT_PROFILE if args.rounded_contact_roller else ROLLER_PROFILE
    body = (furniture.make_cyl(0.043, 0.043, 0.118, 16, (0, 0, 0.078))
            if args.blockout else roller(profile))
    furniture.add_part(mesh, colors, body, POLYMER, smooth=not args.blockout)
    if not args.blockout:
        for z in (0.015, 0.141):
            collar = furniture.make_cyl(0.016, 0.016, 0.006, 12, (0, 0, z))
            furniture.add_part(mesh, colors, collar, STEEL)
        head = furniture.make_cyl(0.011, 0.010, 0.007, 6, (0, 0, 0.1475))
        furniture.add_part(mesh, colors, head, STEEL)

    if args.preview_dir:
        furniture.OUT_DIR = str(args.preview_dir.resolve())
    filename = "hose-guide-blockout.glb" if args.blockout else FILENAME
    if args.pointed_stake:
        filename = POINTED_FILENAME
    if args.rounded_contact_roller:
        filename = ROUNDED_FILENAME
    furniture.finalize_and_export(
        filename, mesh, colors, roughness=0.68, metallic=0.0, illustrative=True,
        surface_finishes=(
            ("Satin steel", {"roughness": 0.42, "metallic": 0.65}, (STEEL,)),
        ),
    )


if __name__ == "__main__":
    main()

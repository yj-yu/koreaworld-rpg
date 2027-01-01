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
SHOULDERED_FILENAME = "seoul-park-hose-guide-illustrative-shouldered-axle.glb"
FLAT_END_FILENAME = "seoul-park-hose-guide-illustrative-flat-roller-ends.glb"
SOCKET_FILENAME = "seoul-park-hose-guide-illustrative-socket-head.glb"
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


STAKE_PROFILE = (
    (-0.159, 0.001), (-0.120, 0.008), (0.0, 0.008),
    (0.0, 0.022), (0.003, 0.022), (0.006, 0.019),
    (0.006, 0.008),
)

# Integral collars with 1 mm chamfers and a six-flat head.
SHOULDERED_PROFILE = STAKE_PROFILE + (
    (0.012, 0.008), (0.012, 0.015), (0.013, 0.016),
    (0.017, 0.016), (0.018, 0.015), (0.018, 0.008),
    (0.138, 0.008), (0.138, 0.015), (0.139, 0.016),
    (0.143, 0.016), (0.144, 0.015),
    (0.144, 0.011), (0.150, 0.011), (0.151, 0.010),
)


def pointed_stake(shouldered=False, socket_head=False):
    mesh = bmesh.new()
    sides = 12 if shouldered else 8
    angles = [math.tau * side / sides for side in range(sides)]
    profile = SHOULDERED_PROFILE if shouldered else STAKE_PROFILE + ((0.144, 0.008),)
    # Keep the same ring count around the hex head by placing alternating
    # vertices on the flats, halfway between the corners.
    flat_scale = math.cos(math.pi / 6)
    rings = []
    for index, (z, radius) in enumerate(profile):
        hex_head = shouldered and not socket_head and index >= len(profile) - 3
        ring = []
        for side, angle in enumerate(angles):
            r = radius * flat_scale if hex_head and side % 2 else radius
            ring.append(mesh.verts.new((r * math.cos(angle), r * math.sin(angle), z)))
        rings.append(ring)
    for lower, upper in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((lower[side], lower[following], upper[following], upper[side]))
    mesh.faces.new(rings[0][::-1])
    if socket_head:
        # Seat a hex key in a closed recess in the cylindrical axle head.
        rim = rings[-1]
        socket_radii = [0.005 * (flat_scale if side % 2 else 1)
                        for side in range(sides)]
        mouth, floor = (
            [mesh.verts.new((r * math.cos(a), r * math.sin(a), z))
             for r, a in zip(socket_radii, angles)]
            for z in (0.151, 0.147)
        )
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((rim[side], rim[following], mouth[following], mouth[side]))
            mesh.faces.new((mouth[side], mouth[following], floor[following], floor[side]))
        center = mesh.verts.new((0, 0, 0.147))
        for side in range(sides):
            mesh.faces.new((center, floor[side], floor[(side + 1) % sides]))
    elif shouldered:
        center = mesh.verts.new((0, 0, profile[-1][0]))
        for side in range(sides):
            mesh.faces.new((center, rings[-1][side], rings[-1][(side + 1) % sides]))
    else:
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
    variants.add_argument("--shouldered-axle", action="store_true",
                          help="export the eased roller with integral steel collars")
    variants.add_argument("--flat-roller-ends", action="store_true",
                          help="export the shouldered axle with planar roller end normals")
    variants.add_argument("--socket-head", action="store_true",
                          help="export the flat-ended roller with a recessed hex drive")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.preview_dir is None:
        parser.error("--blockout requires --preview-dir")

    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    # Local Z=0 is the soil line. The tapered steel stake extends below it.
    flat_ends = args.flat_roller_ends or args.socket_head
    shouldered = args.shouldered_axle or flat_ends
    eased_roller = args.rounded_contact_roller or shouldered
    stake = (pointed_stake(shouldered, socket_head=args.socket_head) if args.pointed_stake or eased_roller else
             furniture.make_cyl(0.006, 0.009, 0.303, 8, (0, 0, -0.0075)))
    furniture.add_part(mesh, colors, stake, STEEL)
    profile = ROUNDED_CONTACT_PROFILE if eased_roller else ROLLER_PROFILE
    body = (furniture.make_cyl(0.043, 0.043, 0.118, 16, (0, 0, 0.078))
            if args.blockout else roller(profile))
    furniture.add_part(mesh, colors, body, POLYMER, smooth=not args.blockout)
    if flat_ends:
        # Planar annuli at either end of the molded sleeve should catch light
        # uniformly. Keep the flares and hose-contact surface smooth.
        for face in mesh.faces:
            first = face.verts[0]
            if colors[first] == POLYMER and all(v.co.z == first.co.z for v in face.verts):
                face.smooth = False
    if not args.blockout and not shouldered:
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
    if args.shouldered_axle:
        filename = SHOULDERED_FILENAME
    if args.flat_roller_ends:
        filename = FLAT_END_FILENAME
    if args.socket_head:
        filename = SOCKET_FILENAME
    furniture.finalize_and_export(
        filename, mesh, colors, roughness=0.68, metallic=0.0, illustrative=True,
        surface_finishes=(
            ("Satin steel", {"roughness": 0.42, "metallic": 0.65}, (STEEL,)),
        ),
    )


if __name__ == "__main__":
    main()

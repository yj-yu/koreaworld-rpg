"""Generate an illustrative, unplaced Seoul nursery pot in meters."""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

FILENAME = "seoul-nursery-pot-illustrative.glb"
ROLLED_RIM_FILENAME = "seoul-nursery-pot-illustrative-rolled-rim.glb"
MOLDED_FOOT_FILENAME = "seoul-nursery-pot-illustrative-molded-foot.glb"
RIBBED_WALL_FILENAME = "seoul-nursery-pot-illustrative-ribbed-wall.glb"
STACKING_LEDGE_FILENAME = "seoul-nursery-pot-illustrative-stacking-ledge.glb"
STACKING_PADS_FILENAME = "seoul-nursery-pot-illustrative-stacking-pads.glb"
SIDES = 24
PLASTIC = (0.25, 0.25, 0.24)

# Radius and height, starting at the outer foot and following the molded
# rim, inner wall, drainage hole, and underside back to the foot.
PROFILE = (
    (0.032, 0.000), (0.033, 0.004), (0.043, 0.068),
    (0.047, 0.069), (0.0475, 0.071), (0.047, 0.075),
    (0.0455, 0.076), (0.0433, 0.076), (0.042, 0.073),
    (0.031, 0.006), (0.029, 0.005), (0.006, 0.005),
    (0.006, 0.0035), (0.029, 0.0035), (0.0305, 0.000),
)

# The underside turns back toward the wall, leaving a recessed finger grip
# beneath the rim. The outer diameter and top height match the baseline.
ROLLED_RIM_PROFILE = PROFILE[:2] + (
    (0.0425, 0.068), (0.0433, 0.072), (0.0441, 0.0735),
    (0.0454, 0.0735), (0.0460, 0.0730), (0.0460, 0.0680),
    (0.0465, 0.0675), (0.0471, 0.0680), (0.0475, 0.0700),
) + PROFILE[5:]

# Thicken the skirt near the bench and ease the shoulder into the tapered
# wall. The existing foot slots and the entire internal profile stay intact.
MOLDED_FOOT_PROFILE = ROLLED_RIM_PROFILE[:1] + (
    (0.0335, 0.0040), (0.0340, 0.0050), (0.0340, 0.0090),
    (0.0337, 0.0100), (0.0332, 0.0110),
) + ROLLED_RIM_PROFILE[2:]

# Subdivide only the long exterior taper. The ribs emerge from it and
# taper back to the wall before reaching the rolled rim or foot skirt.
WALL_BOTTOM, WALL_TOP = MOLDED_FOOT_PROFILE[5:7]
RIBBED_HEIGHTS = (0.018, 0.026, 0.054, 0.063)
RIB_CREST_HEIGHTS = RIBBED_HEIGHTS[1:-1]
RIBBED_WALL_PROFILE = MOLDED_FOOT_PROFILE[:6] + tuple(
    (WALL_BOTTOM[0] + (WALL_TOP[0] - WALL_BOTTOM[0])
     * (height - WALL_BOTTOM[1]) / (WALL_TOP[1] - WALL_BOTTOM[1]), height)
    for height in RIBBED_HEIGHTS
) + MOLDED_FOOT_PROFILE[6:]

# Insert a shoulder in the inner wall. The next pot's foot rests here
# before its tapered wall can wedge against the receiving pot.
INNER_FLOOR = (0.031, 0.006)
INNER_FLOOR_INDEX = MOLDED_FOOT_PROFILE.index(INNER_FLOOR)
STACKING_LEDGE_PROFILE = (
    MOLDED_FOOT_PROFILE[:INNER_FLOOR_INDEX]
    + ((0.0339, 0.020), (0.0314, 0.020))
    + MOLDED_FOOT_PROFILE[INNER_FLOOR_INDEX:]
)


def molded_pot(profile=PROFILE, *, stacking_pads=False):
    mesh = bmesh.new()
    flat_faces = {len(profile) - 5, len(profile) - 3}
    if profile is STACKING_LEDGE_PROFILE:
        flat_faces.add(INNER_FLOOR_INDEX)
    rings = []
    for ring_index, (radius, height) in enumerate(profile):
        ring = []
        for side in range(SIDES):
            angle = math.tau * side / SIDES
            vertex_radius, vertex_height = radius, height
            if profile is RIBBED_WALL_PROFILE and height in RIB_CREST_HEIGHTS and side % 3 == 0:
                vertex_radius += 0.004
            if stacking_pads and ring_index == INNER_FLOOR_INDEX + 1 and side % 6 not in (2, 3, 4):
                # Return to the tapered wall between four seats, with a
                # 1 mm drop to keep the intervening faces nondegenerate.
                vertex_height = 0.019
                upper_radius, upper_height = profile[INNER_FLOOR_INDEX]
                floor_radius, floor_height = INNER_FLOOR
                fraction = (vertex_height - floor_height) / (upper_height - floor_height)
                vertex_radius = floor_radius + fraction * (upper_radius - floor_radius)
            # Four slots interrupt the foot so the recessed drain can
            # discharge even when the pot rests on a flat bench.
            notch = ring_index in (0, len(profile) - 1) and side % 6 in (0, 1)
            ring.append(mesh.verts.new((
                vertex_radius * math.cos(angle), vertex_radius * math.sin(angle),
                0.0025 if notch else vertex_height,
            )))
        rings.append(ring)
    for ring_index, lower in enumerate(rings):
        upper = rings[(ring_index + 1) % len(rings)]
        for side in range(SIDES):
            following = (side + 1) % SIDES
            face = mesh.faces.new((lower[side], lower[following], upper[following], upper[side]))
            face.smooth = ring_index not in flat_faces
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path(furniture.OUT_DIR))
    style = parser.add_mutually_exclusive_group()
    style.add_argument("--blockout", action="store_true", help="export the solid comparison mesh")
    style.add_argument("--rolled-rim", action="store_true", help="export the unplaced rolled-rim variant")
    style.add_argument("--molded-foot", action="store_true", help="export the rolled-rim pot with a reinforced foot")
    style.add_argument("--ribbed-wall", action="store_true", help="export the molded-foot pot with exterior ribs")
    style.add_argument("--stacking-ledge", action="store_true", help="export the molded-foot pot with an internal nesting stop")
    style.add_argument("--stacking-pads", action="store_true", help="export four discrete internal nesting stops")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    furniture.clear_scene()
    if args.blockout:
        filename = "nursery-pot-blockout.glb"
        mesh = furniture.make_cyl(0.032, 0.0475, 0.076, SIDES, (0, 0, 0.038))
        for face in mesh.faces:
            face.smooth = len(face.verts) == 4
    elif args.stacking_pads:
        filename = STACKING_PADS_FILENAME
        mesh = molded_pot(STACKING_LEDGE_PROFILE, stacking_pads=True)
    elif args.stacking_ledge:
        filename = STACKING_LEDGE_FILENAME
        mesh = molded_pot(STACKING_LEDGE_PROFILE)
    elif args.ribbed_wall:
        filename = RIBBED_WALL_FILENAME
        mesh = molded_pot(RIBBED_WALL_PROFILE)
    elif args.molded_foot:
        filename = MOLDED_FOOT_FILENAME
        mesh = molded_pot(MOLDED_FOOT_PROFILE)
    elif args.rolled_rim:
        filename = ROLLED_RIM_FILENAME
        mesh = molded_pot(ROLLED_RIM_PROFILE)
    else:
        filename = FILENAME
        mesh = molded_pot()
    colors = dict.fromkeys(mesh.verts, PLASTIC)
    args.output_dir.mkdir(parents=True, exist_ok=True)
    furniture.OUT_DIR = str(args.output_dir.resolve())
    furniture.finalize_and_export(
        filename, mesh, colors, roughness=0.72, metallic=0.0, illustrative=True,
    )


if __name__ == "__main__":
    main()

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


def molded_pot():
    mesh = bmesh.new()
    rings = []
    for ring_index, (radius, height) in enumerate(PROFILE):
        ring = []
        for side in range(SIDES):
            angle = math.tau * side / SIDES
            # Four slots interrupt the foot so the recessed drain can
            # discharge even when the pot rests on a flat bench.
            notch = ring_index in (0, len(PROFILE) - 1) and side % 6 in (0, 1)
            ring.append(mesh.verts.new((
                radius * math.cos(angle), radius * math.sin(angle),
                0.0025 if notch else height,
            )))
        rings.append(ring)
    for ring_index, lower in enumerate(rings):
        upper = rings[(ring_index + 1) % len(rings)]
        for side in range(SIDES):
            following = (side + 1) % SIDES
            face = mesh.faces.new((lower[side], lower[following], upper[following], upper[side]))
            face.smooth = ring_index not in (10, 12)
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path(furniture.OUT_DIR))
    parser.add_argument("--blockout", action="store_true", help="export the solid comparison mesh")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    furniture.clear_scene()
    if args.blockout:
        mesh = furniture.make_cyl(0.032, 0.0475, 0.076, SIDES, (0, 0, 0.038))
        for face in mesh.faces:
            face.smooth = len(face.verts) == 4
    else:
        mesh = molded_pot()
    colors = dict.fromkeys(mesh.verts, PLASTIC)
    args.output_dir.mkdir(parents=True, exist_ok=True)
    furniture.OUT_DIR = str(args.output_dir.resolve())
    furniture.finalize_and_export(
        "nursery-pot-blockout.glb" if args.blockout else FILENAME,
        mesh, colors, roughness=0.72, metallic=0.0, illustrative=True,
    )


if __name__ == "__main__":
    main()

"""Generate an unplaced, illustrative wall exhaust hood for Seoul service alleys."""
import argparse
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import gen_seoul_street_furniture as furniture

FILENAME = "seoul-alley-exhaust-hood-illustrative.glb"
STEEL = (0.64, 0.66, 0.65)
FLAP = (0.42, 0.44, 0.43)
BACKING = (0.15, 0.16, 0.16)


def sheet(left, right, profile):
    """Extrude a closed (depth, height) profile across the width."""
    mesh = bmesh.new()
    ends = [[mesh.verts.new((x, y, z)) for y, z in profile] for x in (left, right)]
    mesh.faces.new(ends[0][::-1])
    mesh.faces.new(ends[1])
    for index in range(len(profile)):
        next_index = (index + 1) % len(profile)
        mesh.faces.new((ends[0][index], ends[0][next_index],
                        ends[1][next_index], ends[1][index]))
    bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.output_dir:
        parser.error("--blockout requires --output-dir")
    if args.output_dir:
        args.output_dir.mkdir(parents=True, exist_ok=True)
        furniture.OUT_DIR = str(args.output_dir.resolve())

    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}

    def add(part, color=STEEL):
        furniture.add_part(mesh, colors, part, color)

    # Blender Y=0 is the wall plane, with the hood projecting toward +Y.
    # Z=0 is the center of the mounting flange.
    add(furniture.make_box(0.320, 0.005, 0.280, (0, 0.0025, 0)))
    if args.blockout:
        add(furniture.make_box(0.266, 0.167, 0.206, (0, 0.0885, 0.003)))
    else:
        # The front sheet slopes downward, with a small returned edge.
        add(sheet(-0.133, 0.133, (
            (0.005, 0.106), (0.067, 0.106), (0.172, -0.030),
            (0.172, -0.100), (0.163, -0.100), (0.163, -0.097),
            (0.169, -0.097), (0.169, -0.031),
            (0.0655, 0.103), (0.005, 0.103),
        )))
        # Tuck the cheek seams into the sheet thickness.
        cheek = ((0.005, -0.100), (0.170, -0.100), (0.170, -0.031),
                 (0.066, 0.104), (0.005, 0.104))
        add(sheet(-0.132, -0.129, cheek))
        add(sheet(0.129, 0.132, cheek))

        # A dark inner plate masks the wall and a fixed angled flap
        # leaves a visible gap at the bottom of the outlet.
        add(furniture.make_box(0.245, 0.005, 0.164, (0, 0.0075, 0.002)), BACKING)
        add(sheet(-0.119, 0.119, (
            (0.025, 0.065), (0.028, 0.066), (0.090, -0.056), (0.087, -0.057),
        )), FLAP)
        for x in (-0.147, 0.147):
            for z in (-0.118, 0.118):
                add(furniture.make_box(0.009, 0.003, 0.009, (x, 0.0065, z)), FLAP)

    furniture.finalize_and_export(
        "exhaust-hood-blockout.glb" if args.blockout else FILENAME,
        mesh, colors, roughness=0.52, metallic=0.55, illustrative=True,
    )


if __name__ == "__main__":
    main()

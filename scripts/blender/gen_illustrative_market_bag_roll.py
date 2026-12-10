"""Generate an original, unplaced produce-bag dispenser for a Seoul market counter.

Run in background Blender with -P <this script>. Use -- --output-dir DIR
to export elsewhere, and add --blockout to export the baseline into DIR.
"""

import argparse
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

AXLE_Z = 0.198
FRAME = (0.19, 0.23, 0.24)
STEEL = (0.63, 0.65, 0.65)
FILM = (0.75, 0.84, 0.87)
CORE = (0.56, 0.43, 0.29)


def add_ring(mesh, colors, profile, color):
    part = furniture.make_open_ring_x(
        profile + profile[:1], 24, (0, 0, AXLE_Z), Matrix.Identity(3),
    )
    bmesh.ops.remove_doubles(part, verts=list(part.verts), dist=0.000001)
    bmesh.ops.recalc_face_normals(part, faces=part.faces)
    furniture.add_part(mesh, colors, part, color, smooth=True)


def loose_bag():
    # A short pull tab emerges from the front of the roll. Each section
    # describes the two edges and the slightly raised center of the film.
    part = bmesh.new()
    sections = (
        (0.104, -0.054, 0.228, 0.000),
        (0.103, -0.075, 0.202, 0.002),
        (0.102, -0.087, 0.171, -0.003),
        (0.101, -0.103, 0.142, 0.004),
        (0.099, -0.123, 0.128, 0.002),
    )
    rings = [
        [part.verts.new((x, y, z + bend + thickness))
         for x, bend, thickness in (
             (-half, 0, 0), (0, rise, 0), (half, 0, 0),
             (half, 0, -0.001), (0, rise, -0.001), (-half, 0, -0.001),
         )]
        for half, y, z, rise in sections
    ]
    for first, second in zip(rings, rings[1:]):
        for index in range(6):
            following = (index + 1) % 6
            part.faces.new((first[index], first[following], second[following], second[index]))
    for end in (rings[0], rings[-1]):
        part.faces.new((end[0], end[1], end[4], end[5]))
        part.faces.new((end[1], end[2], end[3], end[4]))
    bmesh.ops.recalc_face_normals(part, faces=part.faces)
    return part


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output_dir is None:
        parser.error("--blockout requires --output-dir")
    if args.output_dir is not None:
        args.output_dir.mkdir(parents=True, exist_ok=True)
        furniture.OUT_DIR = str(args.output_dir.resolve())

    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    add = furniture.add_part
    # Blender Z=0 is the counter top. Negative Y faces the shopper.
    for side in (-1, 1):
        x = side * 0.137
        add(mesh, colors, furniture.make_box(0.026, 0.222, 0.014, (x, 0, 0.007)), FRAME)
        if args.blockout:
            add(mesh, colors, furniture.make_box(0.016, 0.016, 0.198, (x, 0, 0.112)), FRAME)
        else:
            for y in (-0.089, 0.089):
                add(mesh, colors, furniture.make_strut(
                    (x, y, 0.011), (x, 0, AXLE_Z), 0.008, 6, cap=True,
                ), FRAME)
            add(mesh, colors, furniture.make_strut(
                (side * 0.128, 0, AXLE_Z), (side * 0.150, 0, AXLE_Z), 0.019, 12, cap=True,
            ), FRAME)
    add(mesh, colors, furniture.make_box(0.250, 0.022, 0.012, (0, 0.096, 0.007)), FRAME)
    add(mesh, colors, furniture.make_strut(
        (-0.142, 0, AXLE_Z), (0.142, 0, AXLE_Z), 0.009, 12, cap=True,
    ), STEEL)
    if args.blockout:
        add(mesh, colors, furniture.make_strut(
            (-0.110, 0, AXLE_Z), (0.110, 0, AXLE_Z), 0.066, 12, cap=True,
        ), FILM)
    else:
        add_ring(mesh, colors, (
            (-0.114, 0.010), (-0.114, 0.027), (0.114, 0.027), (0.114, 0.010),
        ), CORE)
        add_ring(mesh, colors, (
            (-0.110, 0.026), (-0.110, 0.062), (-0.107, 0.066),
            (0.107, 0.066), (0.110, 0.062), (0.110, 0.026),
        ), FILM)
        add(mesh, colors, loose_bag(), FILM)

    filename = ("market-bag-roll-blockout.glb" if args.blockout
                else "seoul-market-bag-roll-illustrative.glb")
    furniture.finalize_and_export(
        filename, mesh, colors, roughness=0.62, metallic=0, illustrative=True,
        surface_finishes=(
            ("Satin steel", {"roughness": 0.36, "metallic": 0.70}, (STEEL,)),
            ("Pale bag film", {"roughness": 0.31, "metallic": 0.0}, (FILM,)),
        ),
    )


if __name__ == "__main__":
    main()

"""Export a fictional Seoul park pop-up sprinkler in its extended position."""
import argparse
import math
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_cyl

FILENAME = "seoul-park-sprinkler-illustrative.glb"
SIDES = 16
HOUSING = (0.24, 0.25, 0.23)
SEAL = (0.10, 0.11, 0.10)
RISER = (0.36, 0.38, 0.35)
NOZZLE = (0.49, 0.34, 0.19)


def turned_part(profile, *, annular=False):
    """Revolve a radius-height profile and close its ends."""
    part = bmesh.new()
    rim = [(math.cos(i * math.tau / SIDES), math.sin(i * math.tau / SIDES))
           for i in range(SIDES)]
    rings = [[part.verts.new((radius * x, radius * y, height)) for x, y in rim]
             for radius, height in profile]

    next_rings = rings[1:] + rings[:1] if annular else rings[1:]
    for lower, upper in zip(rings, next_rings):
        for i in range(SIDES):
            j = (i + 1) % SIDES
            part.faces.new((lower[i], lower[j], upper[j], upper[i]))
    if not annular:
        part.faces.new(rings[0][::-1])
        part.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    return part


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview-dir", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.preview_dir:
        parser.error("--blockout requires --preview-dir")

    clear_scene()
    mesh, colors = bmesh.new(), {}
    if args.blockout:
        for radius, bottom, top, tint in (
            (0.034, -0.095, 0, HOUSING),
            (0.010, 0, 0.062, RISER),
            (0.016, 0.062, 0.080, NOZZLE),
        ):
            add_part(mesh, colors, make_cyl(radius, radius, top - bottom, SIDES,
                                           (0, 0, (bottom + top) / 2)), tint)
    else:
        # The flange sits at grade. Its bevel catches light and steps down
        # to a separate wiper inside the socket.
        add_part(mesh, colors, turned_part((
            (0.024, -0.095), (0.027, -0.091), (0.027, -0.014),
            (0.034, -0.008), (0.034, -0.003), (0.031, 0),
            (0.020, 0), (0.018, -0.0025), (0.018, -0.010),
            (0.015, -0.010), (0.015, -0.018),
        )), HOUSING)
        add_part(mesh, colors, turned_part((
            (0.0175, -0.0103), (0.0175, -0.0035), (0.014, -0.0035),
            (0.0105, -0.005), (0.0105, -0.0103),
        ), annular=True), SEAL)
        add_part(mesh, colors, turned_part((
            (0.010, -0.016), (0.010, 0.056), (0.012, 0.059),
            (0.012, 0.063),
        )), RISER)

        # A narrow neck under the rim suggests the discharge gap. The
        # recessed center gives the crown a visible adjustment well.
        add_part(mesh, colors, turned_part((
            (0.0125, 0.062), (0.015, 0.064), (0.015, 0.068),
            (0.011, 0.069), (0.011, 0.071), (0.016, 0.073),
            (0.016, 0.078), (0.014, 0.080), (0.005, 0.080),
            (0.004, 0.079), (0.004, 0.076),
        )), NOZZLE)

    filename = "sprinkler-blockout.glb" if args.blockout else FILENAME
    if args.preview_dir:
        args.preview_dir.mkdir(parents=True, exist_ok=True)
        filename = str(args.preview_dir.resolve() / filename)
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    finalize_and_export(filename, mesh, colors, roughness=0.68,
                        metallic=0, illustrative=True)


if __name__ == "__main__":
    main()

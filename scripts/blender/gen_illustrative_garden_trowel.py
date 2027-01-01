"""Export an unplaced garden hand trowel, with the scoop facing glTF +Z.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_garden_trowel.py
Append -- /tmp/trowel-baseline.glb --blockout to export the flat baseline.
Append -- --ferrule to export the separate sleeved-grip candidate.
Append -- --contoured-grip to export the ferrule with an oval hardwood grip.
Append -- --grain-grip to export the oval grip with longitudinal wood tones.
"""

import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_cyl,
)

STEEL = (0.55, 0.58, 0.58)
EDGE = (0.66, 0.68, 0.67)
FERRULE = (0.63, 0.65, 0.65)
TIMBER = (0.59, 0.37, 0.19)


def add_scoop(mesh, colors, blockout):
    # Height, half-width, depth at the center, and height of the side lip.
    rows = (
        (0.000, 0.004, 0.000, 0.000),
        (0.009, 0.018, 0.003, 0.002),
        (0.031, 0.034, 0.008, 0.007),
        (0.064, 0.041, 0.011, 0.016),
        (0.104, 0.041, 0.008, 0.017),
        (0.128, 0.035, 0.004, 0.012),
        (0.141, 0.015, 0.000, 0.003),
        (0.147, 0.007, -0.001, 0.000),
    )
    # Negative Blender Y faces the scoop opening. A 1.6 mm sheet closes at the rim.
    samples = (-1, -0.67, -0.33, 0, 0.33, 0.67, 1)
    if blockout:
        rows = [(z, width, 0, 0) for z, width, _, _ in rows]
    front, back = [
        [[mesh.verts.new((width * x, depth - lip * x**2 + side, z))
          for x in samples]
         for z, width, depth, lip in rows]
        for side in (-0.0008, 0.0008)
    ]
    columns = len(samples)
    for surface in (front, back):
        for row_index, row in enumerate(surface):
            for i, vert in enumerate(row):
                colors[vert] = EDGE if not blockout and (
                    row_index < 2 or i in (0, columns - 1)
                ) else STEEL
        for lower, upper in zip(surface, surface[1:]):
            for i in range(columns - 1):
                mesh.faces.new((lower[i], lower[i + 1], upper[i + 1], upper[i])).smooth = True
    for a, b in ((front[0], back[0]), (front[-1], back[-1])):
        for i in range(columns - 1):
            mesh.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    for i in (0, columns - 1):
        for a, b, c, d in zip(front, back, front[1:], back[1:]):
            mesh.faces.new((a[i], b[i], d[i], c[i]))


def add_round_profile(mesh, colors, profile, color, segments, *, closed_loop=False):
    """Connect circular sections into a capped solid or a hollow sleeve."""
    rings = []
    for z, center, radius in profile:
        ring = [
            mesh.verts.new((radius * cos(tau * i / segments),
                            center + radius * sin(tau * i / segments), z))
            for i in range(segments)
        ]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)
    next_rings = rings[1:] + rings[:1] if closed_loop else rings[1:]
    for a, b in zip(rings, next_rings):
        for i in range(segments):
            j = (i + 1) % segments
            mesh.faces.new((a[i], a[j], b[j], b[i])).smooth = True
    if not closed_loop:
        mesh.faces.new(rings[0][::-1])
        mesh.faces.new(rings[-1])
    return rings


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--blockout", action="store_true")
    variant.add_argument("--ferrule", action="store_true")
    variant.add_argument("--contoured-grip", action="store_true")
    variant.add_argument("--grain-grip", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.output:
        parser.error("--blockout requires a separate output path")

    clear_scene()
    mesh, colors = bmesh.new(), {}
    contoured_grip = args.contoured_grip or args.grain_grip
    timber_palette = {TIMBER}
    add_scoop(mesh, colors, args.blockout)
    if args.blockout:
        add_part(mesh, colors, make_cyl(0.005, 0.005, 0.055, 10, (0, 0, 0.1645)), STEEL)
        add_part(mesh, colors, make_cyl(0.016, 0.016, 0.126, 12, (0, 0, 0.248)), TIMBER)
    else:
        add_round_profile(mesh, colors, (
            (0.135, -0.001, 0.006), (0.148, -0.003, 0.005),
            (0.159, -0.009, 0.0045), (0.174, -0.019, 0.0045),
            (0.188, -0.022, 0.005), (0.199, -0.022, 0.005),
        ), STEEL, 10)
        grip = (
            (0.185, -0.022, 0.009), (0.187, -0.022, 0.011),
            (0.203, -0.022, 0.012), (0.220, -0.022, 0.015),
            (0.253, -0.022, 0.016), (0.280, -0.022, 0.0145),
        )
        heel = (
            (0.299, -0.022, 0.015), (0.307, -0.022, 0.014),
            (0.311, -0.022, 0.010),
        )
        if contoured_grip:
            heel = (
                (0.299, -0.022, 0.017), (0.304, -0.022, 0.0165),
                (0.308, -0.022, 0.014), (0.310, -0.022, 0.010),
                (0.311, -0.022, 0.005),
            )
        rings = add_round_profile(mesh, colors, grip + heel, TIMBER, 12)
        if contoured_grip:
            # Preserve the circular ferrule seat and flatten the palm section.
            for ring in rings[3:]:
                for vert in ring:
                    vert.co.y = -0.022 + (vert.co.y + 0.022) * 0.80
        if args.grain_grip:
            # Sample broad, slightly drifting bands along the handle axis.
            # Keeping the variation broad lets the existing vertices carry it.
            for ring in rings:
                for vert in ring:
                    x, y, z = vert.co
                    phase = 440 * (0.8 * x + 0.6 * (y + 0.022)) + 9 * (z - 0.185)
                    shade = 1 + 0.13 * sin(phase) + 0.045 * sin(phase * 0.53 + 1.5)
                    tint = tuple(channel * shade for channel in TIMBER)
                    colors[vert] = tint
                    timber_palette.add(tint)
    if args.ferrule or contoured_grip:
        # The lower lip clears the tang. The upper rim seats over the tapered grip.
        add_round_profile(mesh, colors, (
            (0.183, -0.022, 0.0085),
            (0.185, -0.022, 0.0112),
            (0.201, -0.022, 0.0128),
            (0.203, -0.022, 0.0125),
            (0.203, -0.022, 0.0115),
            (0.187, -0.022, 0.0101),
            (0.185, -0.022, 0.0054),
            (0.183, -0.022, 0.0054),
        ), FERRULE, 12, closed_loop=True)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    filename = ("seoul-garden-trowel-illustrative-ferrule.glb" if args.ferrule
                else "seoul-garden-trowel-illustrative.glb")
    if args.contoured_grip:
        filename = "seoul-garden-trowel-illustrative-contoured-grip.glb"
    elif args.grain_grip:
        filename = "seoul-garden-trowel-illustrative-grain-grip.glb"
    output = args.output or Path(OUT_DIR) / filename
    finalize_and_export(str(output.resolve()), mesh, colors, roughness=0.43, metallic=0.76,
                        illustrative=True, finishes=(("Sealed hardwood", timber_palette, 0.68, 0.0),))


if __name__ == "__main__":
    main()

"""Generate an unplaced, illustrative molded stool for a Seoul market stall.

blender -b --python-exit-code 1 --python scripts/blender/gen_illustrative_market_stool.py
Pass -- --seat-groove to export the unplaced variant.
Pass -- --carry-grip to export the grooved variant with a wider handhold.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-stool-illustrative.glb"
GROOVED_FILENAME = "seoul-market-stool-illustrative-seat-groove.glb"
GRIP_FILENAME = "seoul-market-stool-illustrative-carry-grip.glb"
PLASTIC = (0.61, 0.16, 0.13)
# One arch centered on each cardinal axis. Three level samples between
# adjacent arches give each foot a flat contact edge.
ARCH_HEIGHTS = (0.218, 0.207, 0.170, 0.000, 0.000, 0.000, 0.170, 0.207)
HEIGHT = 0.430
WALL = 0.006
EDGE_BEVEL = 0.0015


def molded_shell(*, seat_groove=False, carry_grip=False):
    mesh = bmesh.new()
    segments = len(ARCH_HEIGHTS) * 4
    directions = [(math.cos(math.tau * i / segments), math.sin(math.tau * i / segments))
                  for i in range(segments)]
    foot_heights = ARCH_HEIGHTS * 4
    foot_radii = [0.175 - 0.066 * height for height in foot_heights]
    inner_radii = [radius - WALL for radius in foot_radii]
    bevel_heights = [height + EDGE_BEVEL for height in foot_heights]

    def ring(radii, heights):
        return [mesh.verts.new((x * radius, y * radius, height))
                for (x, y), radius, height in zip(directions, radii, heights)]

    def level(radius, height, *, grip_scale=1):
        vertices = ring([radius] * segments, [height] * segments)
        if carry_grip and grip_scale != 1:
            for vertex in vertices:
                vertex.co.x *= grip_scale
        return vertices

    # Sink the molded detail into the seat with drafted walls for a soft highlight.
    groove = [
        level(0.083, 0.427407),
        level(0.080, 0.424500),
        level(0.075, 0.424500),
        level(0.072, 0.427000),
    ] if seat_groove else []

    # Follow the shell from the molded opening edges up the outside,
    # across the rounded seat and through its finger hole, then back
    # down the hollow underside and around the beveled lower edge.
    rings = [
        ring(foot_radii, bevel_heights),
        level(0.148, 0.410),
        level(0.151, 0.418),
        level(0.150, 0.424),
        level(0.145, 0.429),
        level(0.138, HEIGHT),
        # The seat drops gently toward the grip. Follow the drop on the
        # underside so the section stays thick enough around the opening.
        level(0.099, 0.428),
        *groove,
        # Ease the widened lip back into the circular seat and underside.
        level(0.045, 0.426, grip_scale=1.15),
        level(0.021, 0.426, grip_scale=2),
        level(0.017, 0.423, grip_scale=2),
        level(0.017, 0.421, grip_scale=2),
        level(0.021, 0.418, grip_scale=2),
        level(0.045, 0.418, grip_scale=1.15),
        level(0.135, 0.422),
        level(0.142, 0.410),
        ring(inner_radii, bevel_heights),
        ring([radius + EDGE_BEVEL for radius in inner_radii], foot_heights),
        ring([radius - EDGE_BEVEL for radius in foot_radii], foot_heights),
    ]
    first_edge_strip = len(rings) - 3
    for index, lower in enumerate(rings):
        upper = rings[(index + 1) % len(rings)]
        for i in range(segments):
            j = (i + 1) % segments
            face = mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
            face.smooth = index < first_edge_strip

    # Keep the bevel highlight local without bending the skirt normals.
    for i in range(segments):
        j = (i + 1) % segments
        for rim in (rings[0], rings[first_edge_strip]):
            mesh.edges.get((rim[i], rim[j])).smooth = False
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--seat-groove", action="store_true")
    variants.add_argument("--carry-grip", action="store_true")
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    args = parser.parse_args(argv)
    clear_scene()
    mesh = molded_shell(seat_groove=args.seat_groove or args.carry_grip,
                        carry_grip=args.carry_grip)
    filename = FILENAME
    if args.carry_grip:
        filename = GRIP_FILENAME
    elif args.seat_groove:
        filename = GROOVED_FILENAME
    finalize_and_export(
        filename,
        mesh, {vertex: PLASTIC for vertex in mesh.verts},
        roughness=0.42, metallic=0, illustrative=True,
    )


if __name__ == "__main__":
    main()

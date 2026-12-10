"""Export an original unplaced hotteok press using Blender in background mode."""
import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export


FILENAME = "seoul-market-hotteok-press-illustrative.glb"
GRAIN_FILENAME = "seoul-market-hotteok-press-illustrative-wood-grain.glb"
STEEL = (0.73, 0.74, 0.75)
WOOD = (0.65, 0.42, 0.23)


def add_turned_part(mesh, colors, profile, segments, color, smooth_bands):
    """Close a solid around a millimeter radius/height profile."""
    rings = []
    for radius, height in profile:
        ring = []
        for segment in range(segments):
            angle = 2 * pi * segment / segments
            vertex = mesh.verts.new((radius * cos(angle) / 1000,
                                     radius * sin(angle) / 1000, height / 1000))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(rings[0][::-1])
    for band, (lower, upper) in enumerate(zip(rings, rings[1:])):
        for index in range(segments):
            following = (index + 1) % segments
            face = mesh.faces.new((lower[index], lower[following],
                                   upper[following], upper[index]))
            face.smooth = band in smooth_bands
    mesh.faces.new(rings[-1])


def build(blockout, wood_grain=False):
    mesh = bmesh.new()
    colors = {}
    if blockout:
        steel = [(62, 0), (62, 3), (5, 3), (5, 42)]
        grip = [(15, 42), (15, 129)]
        steel_smooth, grip_smooth = {0, 2}, {0}
    else:
        # Flat working face, eased plate edge, stem boss and grip ferrule.
        steel = [(61.2, 0), (62, 0.8), (62, 2.2), (61.2, 3),
                 (10, 3), (8, 3.5), (6.5, 4.8), (5, 7), (5, 35),
                 (6.2, 37), (10.5, 37), (11.5, 38), (11.5, 42)]
        # A narrow neck, palm swell and rounded end on the turned wood grip.
        grip = [(10.8, 42), (11.4, 43), (11.4, 49), (12.2, 56),
                (14.1, 69), (15, 84), (14.8, 100), (13.8, 114),
                (13, 123), (11.5, 127), (8.5, 129)]
        steel_smooth = {0, 1, 2, 4, 5, 6, 7, 8, 10, 11}
        grip_smooth = set(range(len(grip) - 1))

    add_turned_part(mesh, colors, steel, 32, STEEL, steel_smooth)
    add_turned_part(mesh, colors, grip, 16, WOOD, grip_smooth)
    if wood_grain:
        for vertex, color in colors.items():
            if color == WOOD:
                x, y, z = vertex.co
                # Sample broad growth bands on a slightly tilted grain axis.
                # Evaluate in object space so the cap and shoulder share the grain.
                phase = (0.91 * x + 0.42 * y + 0.048 * (z - 0.085)) * 740
                shade = 1 + 0.12 * sin(phase) + 0.044 * sin(0.47 * phase + 0.6)
                colors[vertex] = tuple(channel * shade for channel in WOOD)
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert mesh.calc_volume(signed=True) > 0
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path, help="Write the plain comparison GLB here")
    outputs.add_argument("--wood-grain", action="store_true", help="Export the grained grip variant")
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    args = parser.parse_args(argv)

    clear_scene()
    mesh, colors = build(blockout=args.blockout is not None, wood_grain=args.wood_grain)
    wood_colors = tuple(sorted(set(colors.values()) - {STEEL}))
    filename = GRAIN_FILENAME if args.wood_grain else FILENAME
    output = str(args.blockout.resolve()) if args.blockout else filename
    finalize_and_export(output, mesh, colors, roughness=0.34, metallic=0.78,
                        illustrative=True, surface_finishes=(
                            ("TurnedWood", {"roughness": 0.53, "metallic": 0}, wood_colors),
                        ))


if __name__ == "__main__":
    main()

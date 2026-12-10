"""Generate an illustrative, unplaced Seoul pavement survey marker.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_survey_marker.py
Pass -- /absolute/output.glb --blockout for the flat comparison.
Pass -- --datum-pad for the separate raised-datum variant.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import clear_scene, finalize_and_export

OUTPUT = (Path(__file__).resolve().parents[2] / "public/models"
          / "seoul-survey-marker-illustrative.glb")
DATUM_OUTPUT = OUTPUT.with_stem(f"{OUTPUT.stem}-raised-datum")
SIDES = 24
METAL = (0.53, 0.46, 0.32)


def build_marker(blockout, datum_pad):
    mesh, colors = bmesh.new(), {}
    # Radius, elevation and color multiplier. The rim meets nominal grade at Z=0.
    profile = [(0.040, -0.012, 0.68), (0.040, 0, 1.0)]
    if not blockout:
        # A worn outer arris, recessed face and blind center punch.
        profile = [(0.040, -0.012, 0.68), (0.040, -0.001, 0.82),
                   (0.039, 0, 1.0), (0.036, 0, 1.0), (0.034, -0.0015, 0.86),
                   (0.005, -0.0015, 0.86), (0.002, -0.004, 0.53)]
    if datum_pad:
        # Eased, slightly crowned bearing surface around the recessed punch.
        profile[-2:-1] = [(0.015, -0.0015, 0.86), (0.012, -0.0005, 0.96),
                          (0.005, 0, 1.0)]
    rings = []
    for radius, elevation, shade in profile:
        ring = []
        for side in range(SIDES):
            angle = math.tau * side / SIDES
            vertex = mesh.verts.new((radius * math.cos(angle),
                                     radius * math.sin(angle), elevation))
            colors[vertex] = tuple(channel * shade for channel in METAL)
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(list(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for side in range(SIDES):
            next_side = (side + 1) % SIDES
            mesh.faces.new((lower[side], lower[next_side], upper[next_side], upper[side]))
    mesh.faces.new(rings[-1])
    if mesh.calc_volume(signed=True) <= 0 or not all(
        edge.is_manifold and edge.is_contiguous for edge in mesh.edges
    ):
        raise RuntimeError("Marker must be closed and outward wound")
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--datum-pad", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    output = (args.output or (DATUM_OUTPUT if args.datum_pad else OUTPUT)).resolve()
    if (args.blockout or args.datum_pad) and output == OUTPUT.resolve():
        parser.error("Specify a separate output for the variant")
    clear_scene()
    mesh, colors = build_marker(args.blockout, args.datum_pad)
    finalize_and_export(str(output), mesh, colors,
                        roughness=0.67, metallic=0.55, illustrative=True)


if __name__ == "__main__":
    main()

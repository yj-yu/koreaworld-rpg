"""Export an original, unplaced market counter drainboard.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_market_drainboard.py
Pass an output path and --blockout after Blender's -- separator for the flat baseline.
Pass -- --eased-rear-rim for the separate formed-edge candidate.
"""
import argparse
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-market-drainboard-illustrative.glb"
EASED_RIM_FILENAME = "seoul-market-drainboard-illustrative-eased-rear-rim.glb"
WIDTH, DEPTH, HEIGHT = 0.420, 0.310, 0.027
STEEL = (0.65, 0.67, 0.68)


def build_drainboard(mesh, colors, eased_rear_rim=False):
    # Width sections describe the edge rolls and six pressed ribs in meters.
    # The rib ends fade into smooth channels at the drain and back lip.
    sections = [(-WIDTH / 2, 0.020, 0), (-0.206, HEIGHT, 0),
                (-0.196, HEIGHT, 0), (-0.186, 0, 0)]
    for center in (-0.150, -0.090, -0.030, 0.030, 0.090, 0.150):
        sections.extend((center + offset, 0, rise) for offset, rise in (
            (-0.011, 0), (-0.006, 0.006), (0.006, 0.006), (0.011, 0)
        ))
    sections.extend(((-x, rim, rise) for x, rim, rise in reversed(sections[:4])))

    # y, channel height, rib scale. Water leaves across the open -Y edge.
    stations = [
        (-DEPTH / 2, 0.003, 0),
        (-0.150, 0.005, 0),
        (-0.125, 0.0065, 0),
        (-0.111, 0.007, 1),
        (0.105, 0.013, 1),
        (0.119, 0.0135, 0),
        (0.131, 0.014, 0),
        (0.141, HEIGHT, 0),
        (0.151, HEIGHT, 0),
        (DEPTH / 2, 0.020, 0),
    ]
    rear_support_start = 0.151
    if eased_rear_rim:
        # Intermediate heights describe the shoulders of a die-formed rear fold.
        stations[-3:] = [
            (0.140, 0.024, 0),
            (0.144, HEIGHT, 0),
            (0.150, HEIGHT, 0),
            (0.153, 0.025, 0),
            (DEPTH / 2, 0.020, 0),
        ]
        rear_support_start = 0.150

    top, bottom = [], []
    for y, channel, rib_scale in stations:
        top_row, bottom_row = [], []
        for x, rim, rise in sections:
            height = max(rim, channel + rise * rib_scale)
            upper = mesh.verts.new((x, y, height))
            # The rear downstand and front outlet rest on the support plane.
            underside = 0 if y >= rear_support_start else height - 0.003
            lower = mesh.verts.new((x, y, underside))
            top_row.append(upper)
            bottom_row.append(lower)
            colors[upper] = STEEL
            colors[lower] = STEEL
        top.append(top_row)
        bottom.append(bottom_row)

    for grid in (top, bottom):
        for near, far in zip(grid, grid[1:]):
            for column in range(len(sections) - 1):
                mesh.faces.new((near[column], near[column + 1], far[column + 1], far[column]))

    def perimeter(grid):
        return (grid[0] + [row[-1] for row in grid[1:]]
                + grid[-1][-2::-1] + [row[0] for row in grid[-2:0:-1]])

    edge = list(zip(perimeter(top), perimeter(bottom)))
    for (upper, lower), (next_upper, next_lower) in zip(edge, edge[1:] + edge[:1]):
        mesh.faces.new((upper, lower, next_lower, next_upper))


def generate(output, blockout, eased_rear_rim=False):
    clear_scene()
    mesh = bmesh.new()
    colors = {}
    if blockout:
        add_part(mesh, colors, make_box(WIDTH, DEPTH, HEIGHT, (0, 0, HEIGHT / 2)), STEEL)
    else:
        build_drainboard(mesh, colors, eased_rear_rim)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    if (not all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
            or any(face.calc_area() <= 0 for face in mesh.faces)
            or mesh.calc_volume(signed=True) <= 0):
        raise ValueError("Drainboard mesh must be a closed, outward-facing shell")
    finalize_and_export(str(output.resolve()), mesh, colors, roughness=0.37,
                        metallic=0.77, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path, nargs="?")
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--eased-rear-rim", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires an explicit output path")
    filename = EASED_RIM_FILENAME if args.eased_rear_rim else FILENAME
    generate(args.output or Path(__file__).resolve().parents[2] / "public/models" / filename,
             args.blockout, args.eased_rear_rim)

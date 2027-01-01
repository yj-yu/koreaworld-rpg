"""Export an illustrative, unplaced market bench scraper with a rolled grip."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-market-bench-scraper-illustrative.glb"
ROUNDED_FILENAME = "seoul-market-bench-scraper-illustrative-rounded-corners.glb"
HALF_WIDTH = 0.073
CORNER_RADIUS = 0.006
ROLL_CENTER_Z = 0.082
ROLL_RADIUS = 0.013
ROLL_SECTIONS = 21
HALF_SHEET = 0.00065
STEEL = (0.70, 0.72, 0.73)


def sheet_sections(blockout):
    """Yield the front and back (y, z) of the steel sheet along its length."""
    yield ((-0.00030, 0.0), (0.00030, 0.0))
    yield ((-HALF_SHEET, 0.003), (HALF_SHEET, 0.003))
    if blockout:
        yield ((-HALF_SHEET, 0.09565), (HALF_SHEET, 0.09565))
        return
    for step in range(ROLL_SECTIONS):
        # The arc starts tangent to the blade and leaves an open seam.
        angle = pi - step * pi / 12
        yield tuple(
            (ROLL_RADIUS + radius * cos(angle), ROLL_CENTER_Z + radius * sin(angle))
            for radius in (ROLL_RADIUS + HALF_SHEET, ROLL_RADIUS - HALF_SHEET)
        )


def rounded_blade_sections():
    """Sample the two quarter-round lower corners across the blade bevel."""
    for step in range(7):
        angle = step * pi / 12
        height = CORNER_RADIUS * (1 - cos(angle))
        width = HALF_WIDTH - CORNER_RADIUS * (1 - sin(angle))
        bevel = min(height / 0.003, 1)
        thickness = 0.00030 + (HALF_SHEET - 0.00030) * bevel
        yield width, ((-thickness, height), (thickness, height))


def build(blockout, rounded_corners):
    mesh = bmesh.new()
    profile = [(HALF_WIDTH, pair) for pair in sheet_sections(blockout)]
    if rounded_corners:
        profile[:2] = rounded_blade_sections()
    sections = []
    for width, (front, back) in profile:
        sections.append(tuple(mesh.verts.new((x, y, z)) for x, (y, z) in (
            (-width, front), (width, front), (width, back), (-width, back),
        )))

    mesh.faces.new(sections[0][::-1])
    grip_start = len(sections) - ROLL_SECTIONS
    for segment, (lower, upper) in enumerate(zip(sections, sections[1:])):
        for side in range(4):
            following = (side + 1) % 4
            face = mesh.faces.new((lower[side], lower[following], upper[following], upper[side]))
            face.smooth = not blockout and segment >= grip_start and side in (0, 2)
    mesh.faces.new(sections[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 0 for face in mesh.faces)
    assert mesh.calc_volume(signed=True) > 0
    return mesh, dict.fromkeys(mesh.verts, STEEL)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path, help="Export the flat sheet baseline")
    outputs.add_argument("--output", type=Path, help="Export the final model to this path")
    parser.add_argument("--rounded-corners", action="store_true",
                        help="Export the separate rounded working-edge variant")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.rounded_corners:
        parser.error("--rounded-corners requires the rolled-grip model")

    clear_scene()
    mesh, colors = build(args.blockout is not None, args.rounded_corners)
    output = args.blockout or args.output
    default = ROUNDED_FILENAME if args.rounded_corners else FILENAME
    filename = str(output.resolve()) if output else default
    finalize_and_export(filename, mesh, colors, roughness=0.38, metallic=0.85,
                        illustrative=True)


if __name__ == "__main__":
    main()

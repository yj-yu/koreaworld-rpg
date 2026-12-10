"""Export a blank, unplaced plant marker for an illustrative Seoul nursery kit."""

import argparse
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, finalize_and_export

FILENAME = "seoul-nursery-plant-marker-illustrative.glb"
PLASTIC = (0.84, 0.81, 0.69)
WRITING_FACE = (0.79, 0.77, 0.67)

# Lengthwise stations in millimeters, from the soil tip to the label crown.
# Each section gives half-width, edge, rim and writing surface heights.
STATIONS = (
    (-65, 0.65, 0.4, 0.7, 0.7),
    (-58, 4.0, 0.9, 1.6, 1.6),
    (-41, 7.0, 1.3, 2.4, 2.4),
    (-3, 7.0, 1.3, 2.4, 2.4),
    (8, 16.0, 1.4, 2.8, 2.8),
    (11, 17.0, 1.4, 2.8, 2.8),
    (13, 17.0, 1.4, 2.8, 1.9),
    (60, 17.0, 1.4, 2.8, 1.9),
    (62, 17.0, 1.4, 2.8, 2.8),
    (64, 15.0, 1.4, 2.2, 2.2),
    (65, 13.0, 1.4, 1.4, 1.4),
)


def build(blockout):
    mesh = bmesh.new()
    colors = {}
    rows = []
    for length, half_width, edge, rim, center in STATIONS:
        # The flat baseline shares the finished outline. The inset slopes
        # back up at both ends and stays inside the molded border.
        inset = min(half_width * 0.25, 1.0)
        top = (
            (-half_width, edge), (-half_width + inset, rim),
            (-half_width + 2 * inset, center), (half_width - 2 * inset, center),
            (half_width - inset, rim), (half_width, edge),
        )
        perimeter = (*top, (half_width, 0), (-half_width, 0))
        row = []
        for index, (width, height) in enumerate(perimeter):
            if blockout and index < len(top):
                height = 2.8
            vertex = mesh.verts.new((width / 1000, length / 1000, height / 1000))
            row.append(vertex)
            colors[vertex] = (WRITING_FACE if not blockout and center < rim and index in (2, 3)
                              else PLASTIC)
        rows.append(row)

    mesh.faces.new(rows[0])
    for first, second in zip(rows, rows[1:]):
        for index in range(len(first)):
            following = (index + 1) % len(first)
            mesh.faces.new((first[index], first[following], second[following], second[index]))
    mesh.faces.new(reversed(rows[-1]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    if (not all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
            or any(face.calc_area() <= 0 for face in mesh.faces)
            or mesh.calc_volume(signed=True) <= 0):
        raise ValueError("Plant marker must be a closed, outward-wound solid")
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path(OUT_DIR) / FILENAME)
    parser.add_argument("--blockout", type=Path, help="Export the flat baseline to this path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.blockout.resolve() == (Path(OUT_DIR) / FILENAME).resolve():
        parser.error("The baseline requires a separate path")

    clear_scene()
    mesh, colors = build(args.blockout is not None)
    finalize_and_export(str((args.blockout or args.output).resolve()), mesh, colors,
                        roughness=0.58, metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()

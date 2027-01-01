# SPDX-License-Identifier: MIT
"""Export an illustrative irrigation valve key for an unplaced park maintenance kit."""

import argparse
from math import pi
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_cyl

FILENAME = "seoul-park-valve-key-illustrative.glb"
PAINT = (0.28, 0.37, 0.34)
STEEL = (0.46, 0.46, 0.43)


def make_head(blockout):
    # The head is laid flat, with an open-ended slot between two solid jaws.
    outline = [(-0.022, 0.0), (0.022, 0.0)]
    if not blockout:
        outline = [
            (-0.022, 0.0), (-0.009, 0.0), (-0.009, 0.025),
            (0.009, 0.025), (0.009, 0.0), (0.022, 0.0),
        ]
    outline.extend([(0.022, 0.054), (0.013, 0.067), (-0.013, 0.067), (-0.022, 0.054)])
    part = bmesh.new()
    bottom = [part.verts.new((x, y, 0)) for x, y in outline]
    top = [part.verts.new((x, y, 0.020)) for x, y in outline]
    part.faces.new(bottom[::-1])
    part.faces.new(top)
    for index in range(len(outline)):
        following = (index + 1) % len(outline)
        part.faces.new((bottom[index], bottom[following], top[following], top[index]))
    if not blockout:
        # Ease exposed steel edges while preserving the underside datum.
        rim = [edge for edge in part.edges if all(v.co.z > 0.019 for v in edge.verts)]
        bmesh.ops.bevel(part, geom=rim, offset=0.0012, segments=1, affect="EDGES")
    return part


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path, help="Export the blank-head baseline")
    outputs.add_argument("--output", type=Path, help="Override the finished output path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_head(args.blockout is not None), STEEL)

    along_y = Matrix.Rotation(pi / 2, 3, "X")
    along_x = Matrix.Rotation(pi / 2, 3, "Y")
    add_part(mesh, colors, make_cyl(0.007, 0.007, 0.795, 12, (0, 0.4625, 0.010), along_y),
             PAINT, smooth=True)
    add_part(mesh, colors, make_cyl(0.010, 0.010, 0.300, 12, (0, 0.855, 0.010), along_x),
             PAINT, smooth=True)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    for edge in mesh.edges:
        edge.smooth = edge.calc_face_angle() < 0.7

    path = args.blockout or args.output
    finalize_and_export(
        str(path.resolve()) if path else FILENAME, mesh, colors,
        roughness=0.68, metallic=0.0, illustrative=True,
        finishes=(("Bare steel jaw", (STEEL,), 0.49, 0.67),),
    )


if __name__ == "__main__":
    main()

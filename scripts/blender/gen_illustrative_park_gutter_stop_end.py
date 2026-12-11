"""Export an unplaced half-round gutter detail for a generic Seoul park shelter."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export


FILENAME = "park-gutter-illustrative-stop-end.glb"
RADIUS = 0.075
HALF_LENGTH = 0.225
CAP_DEPTH = 0.005
SEGMENTS = 20
COATED_STEEL = (0.32, 0.38, 0.38)


def build_gutter(*, capped):
    mesh = bmesh.new()

    def arc(x, radius):
        return [
            mesh.verts.new((x, radius * cos(pi * i / SEGMENTS),
                            RADIUS - radius * sin(pi * i / SEGMENTS)))
            for i in range(SEGMENTS + 1)
        ]

    outer_start = arc(-HALF_LENGTH, RADIUS)
    inner_start = arc(-HALF_LENGTH + (CAP_DEPTH if capped else 0), RADIUS - 0.002)
    outer_end = arc(HALF_LENGTH, RADIUS)
    inner_end = arc(HALF_LENGTH, RADIUS - 0.002)

    def bridge(first, second, *, smooth=False):
        for i in range(SEGMENTS):
            face = mesh.faces.new((first[i], first[i + 1], second[i + 1], second[i]))
            face.smooth = smooth

    bridge(outer_start, outer_end, smooth=True)
    bridge(inner_start, inner_end, smooth=True)
    bridge(outer_end, inner_end)
    if capped:
        mesh.faces.new(outer_start)
        mesh.faces.new(inner_start)
        # The top of the cap shares its two short edges with the channel lips.
        mesh.faces.new((outer_start[0], outer_start[-1], inner_start[-1], inner_start[0]))
    else:
        bridge(outer_start, inner_start)
    for side in (0, -1):
        mesh.faces.new((outer_start[side], inner_start[side], inner_end[side], outer_end[side]))

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    for edge in mesh.edges:
        edge.smooth = all(face.smooth for face in edge.link_faces)
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 0 for face in mesh.faces)
    assert mesh.calc_volume(signed=True) > 0
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--output", type=Path, help="Export the finished asset to this path")
    outputs.add_argument("--blockout", type=Path, help="Export the open-ended baseline to this path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh = build_gutter(capped=args.blockout is None)
    output = args.blockout or args.output
    finalize_and_export(str(output.resolve()) if output else FILENAME, mesh,
                        dict.fromkeys(mesh.verts, COATED_STEEL),
                        roughness=0.52, metallic=0.38, illustrative=True)


if __name__ == "__main__":
    main()

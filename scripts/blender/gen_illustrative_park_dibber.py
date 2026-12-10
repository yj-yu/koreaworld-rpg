"""Export an original, unplaced planting dibber for a Seoul park grounds kit."""

import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, finalize_and_export

FILENAME = "seoul-park-dibber-illustrative.glb"
SIDES = 16
AXIS_HEIGHT = 0.019
WOOD = (0.62, 0.45, 0.28)
STEEL = (0.52, 0.55, 0.56)
FERRULE = (0.36, 0.39, 0.38)


def add_profile(mesh, colors, profile, color, *, wood_grain=False):
    """Build a capped profile around the horizontal X axis."""
    rings = []
    for x, radius in profile:
        ring = []
        for side in range(SIDES):
            angle = tau * side / SIDES
            vertex = mesh.verts.new(
                (x, radius * sin(angle), AXIS_HEIGHT + radius * cos(angle))
            )
            # Follow the turned handle length with restrained tone variation.
            tone = 1 + 0.045 * sin(5 * angle + 3 * x) if wood_grain else 1
            colors[vertex] = tuple(channel * tone for channel in color)
            ring.append(vertex)
        rings.append(ring)

    for left, right in zip(rings, rings[1:]):
        for side in range(SIDES):
            nxt = (side + 1) % SIDES
            mesh.faces.new((left[side], left[nxt], right[nxt], right[side])).smooth = True
    mesh.faces.new(reversed(rings[0]))
    mesh.faces.new(rings[-1])


def build(output, blockout):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    if blockout:
        add_profile(mesh, colors, [(-0.145, 0.019), (0.019, 0.019)], WOOD)
        add_profile(mesh, colors, [(0.017, 0.011), (0.145, 0.0015)], STEEL)
    else:
        # The stepped neck enters the ferrule. Each closed part overlaps its
        # neighbor internally so there is no daylight at the two joints.
        add_profile(mesh, colors, [
            (-0.145, 0.012), (-0.142, 0.016), (-0.135, 0.019),
            (-0.118, 0.018), (-0.090, 0.016), (-0.060, 0.018),
            (-0.028, 0.019), (-0.005, 0.015), (0.009, 0.011),
            (0.016, 0.010),
        ], WOOD, wood_grain=True)
        add_profile(mesh, colors, [
            (0.011, 0.0115), (0.013, 0.013), (0.033, 0.013), (0.035, 0.0114),
        ], FERRULE)
        add_profile(mesh, colors, [
            (0.033, 0.0105), (0.049, 0.011), (0.081, 0.0087),
            (0.115, 0.0048), (0.143, 0.0018), (0.145, 0.0011),
        ], STEEL)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    if (not all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
            or any(face.calc_area() <= 0 for face in mesh.faces)
            or mesh.calc_volume(signed=True) <= 0):
        raise ValueError("Dibber parts must be closed, consistently wound solids")
    finalize_and_export(str(output), mesh, colors, roughness=0.70,
                        metallic=0.0, illustrative=True, finishes=(
                            ("Satin stainless", (STEEL,), 0.36, 0.76),
                            ("Ferrule", (FERRULE,), 0.50, 0.68),
                        ))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")
    build((args.output or Path(OUT_DIR) / FILENAME).resolve(), args.blockout)

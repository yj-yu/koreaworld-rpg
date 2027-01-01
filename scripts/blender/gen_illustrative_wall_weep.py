"""Generate an illustrative, unplaced Seoul retaining-wall drain insert.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_wall_weep.py
Pass -- --chamfered-face to export the unplaced perimeter-chamfer variant.
"""
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-wall-weep-illustrative.glb"
CONCRETE = (0.62, 0.60, 0.56)
PIPE = (0.37, 0.39, 0.39)
BORE = (0.21, 0.23, 0.23)
BACK = (0.10, 0.11, 0.11)


def build_insert(profile):
    """Build a closed square wall insert with a circular drain face."""
    mesh, colors = bmesh.new(), {}
    rings = []
    for depth, radius, color, square in profile:
        ring = []
        for index in range(24):
            angle = math.tau * index / 24
            x, z = math.cos(angle), math.sin(angle)
            scale = radius / max(abs(x), abs(z)) if square else radius
            vertex = mesh.verts.new((x * scale, -depth, z * scale))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(rings[0][::-1])
    for outer, inner in zip(rings, rings[1:]):
        for index in range(24):
            end = (index + 1) % 24
            mesh.faces.new((outer[index], outer[end], inner[end], inner[index]))
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh, colors


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args not in ([], ["--chamfered-face"]):
        raise SystemExit("Expected no arguments or --chamfered-face after --")
    chamfered = bool(args)
    filename = ("seoul-wall-weep-illustrative-chamfered-face.glb"
                if chamfered else FILENAME)
    # Leave the outer envelope intact and ease only the visible perimeter.
    face_edge = ((0.000, 0.140, CONCRETE, True),)
    if chamfered:
        face_edge = ((-0.006, 0.140, CONCRETE, True), (0.000, 0.134, CONCRETE, True))
    clear_scene()
    # Local +Z in glTF faces out from the wall. The concrete face lies at zero.
    mesh, colors = build_insert((
        (-0.100, 0.140, CONCRETE, True),
        *face_edge,
        (0.000, 0.054, CONCRETE, False),
        (0.003, 0.053, PIPE, False),
        (0.003, 0.048, PIPE, False),
        (0.001, 0.046, BORE, False),
        (-0.080, 0.046, BACK, False),
    ))
    finalize_and_export(filename, mesh, colors, roughness=0.84, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()

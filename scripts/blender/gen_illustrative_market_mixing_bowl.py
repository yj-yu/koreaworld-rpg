"""Generate an illustrative, unplaced stainless prep bowl for a Seoul market.

Run Blender in background mode with -P <this script>. Use
-- --blockout /tmp/bowl-before.glb to export the plain comparison model.
"""
import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import clear_scene, finalize_and_export


FILENAME = "seoul-market-mixing-bowl-illustrative.glb"
SEGMENTS = 32
STEEL = (0.76, 0.77, 0.78)

# Metres. Trace the shell from the underside, around the beaded lip,
# and back to the inside floor. The paired walls define real thickness.
PROFILE = (
    (0.064, 0.000),
    (0.071, 0.000),
    (0.079, 0.004),
    (0.096, 0.016),
    (0.114, 0.035),
    (0.128, 0.055),
    (0.139, 0.079),
    (0.143, 0.093),
    (0.147, 0.093),
    (0.150, 0.096),
    (0.150, 0.099),
    (0.147, 0.102),
    (0.142, 0.102),
    (0.140, 0.099),
    (0.137, 0.080),
    (0.126, 0.056),
    (0.112, 0.036),
    (0.094, 0.018),
    (0.077, 0.006),
    (0.070, 0.002),
    (0.064, 0.002),
)
BLOCKOUT = (
    (0.071, 0.000),
    (0.150, 0.100),
    (0.147, 0.102),
    (0.069, 0.002),
)


def build(profile):
    mesh = bmesh.new()
    angles = [tau * i / SEGMENTS for i in range(SEGMENTS)]
    rings = [
        [mesh.verts.new((radius * cos(a), radius * sin(a), height)) for a in angles]
        for radius, height in profile
    ]
    mesh.faces.new(rings[0][::-1])
    mesh.faces.new(rings[-1])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(SEGMENTS):
            following = (index + 1) % SEGMENTS
            mesh.faces.new((lower[index], lower[following],
                            upper[following], upper[index])).smooth = True
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    return mesh, dict.fromkeys(mesh.verts, STEEL)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--blockout", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = build(BLOCKOUT if args.blockout else PROFILE)
    output = args.blockout or args.output
    finalize_and_export(str(output.resolve()) if output else FILENAME, mesh, colors,
                        roughness=0.29, metallic=0.87, illustrative=True)


if __name__ == "__main__":
    main()

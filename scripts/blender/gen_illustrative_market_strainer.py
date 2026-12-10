"""Generate an original unplaced market strainer with Blender in background mode.

Run with blender -b --factory-startup --python-exit-code 1 -P <this script>.
Append -- --blockout /tmp/before.glb for the plain comparison bowl.
"""
import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-market-strainer-illustrative.glb"
SEGMENTS = 32
STEEL = (0.63, 0.65, 0.65)
WALL = (
    (0.087, 0.020), (0.102, 0.029), (0.109, 0.040),
    (0.122, 0.062), (0.128, 0.072), (0.141, 0.094), (0.150, 0.109),
)


def build(blockout):
    mesh, colors = bmesh.new(), {}

    def ring(radius, height):
        vertices = []
        for index in range(SEGMENTS):
            angle = tau * index / SEGMENTS
            vertex = mesh.verts.new((radius * cos(angle), radius * sin(angle), height))
            colors[vertex] = STEEL
            vertices.append(vertex)
        return vertices

    def face(vertices, smooth=False):
        mesh.faces.new(vertices).smooth = smooth

    def band(lower, upper, *, slot_parity=None, smooth=True):
        for index in range(SEGMENTS):
            if index % 2 != slot_parity:
                following = (index + 1) % SEGMENTS
                face((lower[index], lower[following], upper[following], upper[index]), smooth)

    outer = [ring(radius, height) for radius, height in WALL]
    inner = [ring(radius - 0.002, height) for radius, height in WALL]
    # The drain openings alternate around the wall, leaving a band between rows.
    slot_rows = {} if blockout else {2: 0, 4: 1}
    for row in range(len(WALL) - 1):
        parity = slot_rows.get(row)
        band(outer[row], outer[row + 1], slot_parity=parity)
        band(inner[row + 1], inner[row], slot_parity=parity)
        if parity is None:
            continue
        for index in range(parity, SEGMENTS, 2):
            following = (index + 1) % SEGMENTS
            aperture = (
                (row, index), (row, following), (row + 1, following), (row + 1, index),
            )
            for (a, i), (b, j) in zip(aperture, aperture[1:] + aperture[:1]):
                face((outer[a][i], inner[a][i], inner[b][j], outer[b][j]))

    rim = [(0.154, 0.116)] if blockout else [
        (0.155, 0.109), (0.160, 0.111), (0.160, 0.115),
        (0.157, 0.119), (0.152, 0.119), (0.148, 0.115),
    ]
    lip = [outer[-1], *(ring(*section) for section in rim), inner[-1]]
    for first, second in zip(lip, lip[1:]):
        band(first, second)

    # The annular foot is part of the underside profile and meets the worktop at Z=0.
    foot = [outer[0], *(ring(*section) for section in (
        (0.078, 0.018), (0.078, 0.003), (0.075, 0.000),
        (0.071, 0.000), (0.068, 0.003), (0.068, 0.017),
    ))]
    for first, second in zip(foot, foot[1:]):
        band(first, second, smooth=False)
    face(foot[-1])
    # Raise the interior floor just above the underside cap.
    for vertex in inner[0]:
        vertex.co.z = 0.023
    face(inner[0])

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--blockout", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = build(blockout=args.blockout is not None)
    filename = str(args.blockout.resolve()) if args.blockout else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.37, metallic=0.86,
                        illustrative=True)


if __name__ == "__main__":
    main()

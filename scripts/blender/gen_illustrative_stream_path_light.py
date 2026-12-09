"""Generate the unplaced Seoul stream path light. SPDX-License-Identifier: ISC.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_stream_path_light.py
"""
import sys

import bmesh

from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box,
)

HOUSING = (0.24, 0.27, 0.26)
REVEAL = (0.12, 0.14, 0.13)
DIFFUSER_EDGE = (0.52, 0.45, 0.33)
LENS = (0.88, 0.76, 0.53)


def add_housing(mesh, colors):
    def corners(half_width, bottom, top, bottom_y, top_y, color):
        ring = []
        for xyz in ((-half_width, bottom_y, bottom), (half_width, bottom_y, bottom),
                    (half_width, top_y, top), (-half_width, top_y, top)):
            vertex = mesh.verts.new(xyz)
            colors[vertex] = color
            ring.append(vertex)
        return ring

    # The front is Blender -Y (glTF +Z). The diffuser faces forward and down.
    back = corners(0.070, 0.010, 0.840, 0.070, 0.070, HOUSING)
    front = corners(0.070, 0.010, 0.840, -0.080, -0.080, HOUSING)
    mouth = corners(0.054, 0.668, 0.768, -0.080, -0.080, HOUSING)
    inset = corners(0.044, 0.720, 0.794, 0.038, -0.002, REVEAL)
    # A muted shoulder gives the lens a visible edge set back from the reveal.
    shoulder = corners(0.036, 0.727, 0.787, 0.0342, 0.0018, DIFFUSER_EDGE)
    diffuser = corners(0.033, 0.730, 0.784, 0.0356, 0.0064, LENS)

    mesh.faces.new(back)
    rings = (back, front, mouth, inset, shoulder, diffuser)
    for outer, inner in zip(rings, rings[1:]):
        for index in range(4):
            following = (index + 1) % 4
            mesh.faces.new((outer[index], outer[following], inner[following], inner[index]))
    mesh.faces.new(diffuser)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_housing(mesh, colors)
    add_part(mesh, colors, make_box(0.20, 0.22, 0.08, (0, 0, -0.03)),
             (0.37, 0.36, 0.34))
    finalize_and_export("seoul-stream-path-light-illustrative.glb", mesh, colors,
                        roughness=0.68, metallic=0.05, illustrative=True)


if __name__ == "__main__":
    main()

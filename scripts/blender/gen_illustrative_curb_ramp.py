"""Generate an unplaced rubber curb ramp for an illustrative Seoul alley."""

from pathlib import Path
import sys

import bmesh
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-curb-ramp-illustrative.glb"
HALF_WIDTH = 0.30
RUBBER = (0.22, 0.215, 0.205)
GROOVE = (0.17, 0.165, 0.155)


def make_ramp(tread=True, channel=True):
    """Extrude a depth/height section across the width of one module."""
    section = [(-0.18, 0.008, RUBBER)]
    if tread:
        # Shallow trapezoidal grooves run across the traffic direction.
        for center in (-0.126, -0.069, -0.012, 0.045, 0.102):
            for offset, inset in ((-0.009, 0), (-0.004, 0.004),
                                  (0.004, 0.004), (0.009, 0)):
                depth = center + offset
                height = 0.008 + (depth + 0.18) * 0.29 - inset
                section.append((depth, height, GROOVE if inset else RUBBER))
    section.extend(((0.166, 0.10834, RUBBER), (0.18, 0.103, RUBBER),
                    (0.18, 0, RUBBER)))
    if channel:
        # The opening is continuous along X so gutter runoff can pass below.
        section.extend(((0.131, 0, RUBBER), (0.120, 0.024, GROOVE),
                        (0.079, 0.024, GROOVE), (0.068, 0, RUBBER)))
    section.append((-0.18, 0, RUBBER))

    mesh, colors = bmesh.new(), {}
    ends = []
    for x in (-HALF_WIDTH, HALF_WIDTH):
        end = []
        for depth, height, color in section:
            vertex = mesh.verts.new((x, depth, height))
            colors[vertex] = color
            end.append(vertex)
        ends.append(end)

    left, right = ends
    # Constrain the cap triangulation to the full perimeter, including the
    # closely spaced tread corners and the concave drain opening.
    outline = [Vector((depth, height)) for depth, height, _ in section]
    _, _, triangles, vertex_sources, _, _ = delaunay_2d_cdt(
        outline, [], [list(range(len(section)))], 1, 1e-7,
    )
    for triangle in triangles:
        a, b, c = (vertex_sources[index][0] for index in triangle)
        mesh.faces.new((left[a], left[b], left[c]))
        mesh.faces.new((right[c], right[b], right[a]))
    for i in range(len(section)):
        j = (i + 1) % len(section)
        mesh.faces.new((left[j], left[i], right[i], right[j]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh, colors


def main():
    clear_scene()
    mesh, colors = make_ramp()
    finalize_and_export(FILENAME, mesh, colors, roughness=0.88, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

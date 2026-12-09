"""Build an original, unplaced Seoul park bag dispenser. Front is glTF +Z.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_bag_dispenser.py
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "park-bag-dispenser-illustrative.glb"
GREEN = (0.25, 0.43, 0.34)
STEEL = (0.31, 0.34, 0.33)
INNER = (0.12, 0.17, 0.15)
LABEL = (0.87, 0.86, 0.75)


def cabinet(mesh, colors):
    """Make one closed shell with a tapered draw slot and a recessed back."""
    shell = bmesh.new()
    profiles = (
        # Width, back-to-front depth coordinate, bottom, top
        (0.260, 0.055, 0.900, 1.200),
        (0.270, -0.071, 0.900, 1.200),
        (0.254, -0.084, 0.908, 1.192),
        (0.146, -0.084, 0.990, 1.042),
        (0.132, -0.073, 0.997, 1.035),
        (0.132, -0.046, 0.997, 1.035),
    )
    rings = []
    for width, y, bottom, top in profiles:
        x = width / 2
        rings.append([shell.verts.new(co) for co in
                      ((-x, y, bottom), (x, y, bottom), (x, y, top), (-x, y, top))])
    shell.faces.new(rings[0])
    shell.faces.new(rings[-1])
    for outer, inner in zip(rings, rings[1:]):
        for i, next_i in enumerate((1, 2, 3, 0)):
            shell.faces.new((outer[i], outer[next_i], inner[next_i], inner[i]))
    bmesh.ops.recalc_face_normals(shell, faces=list(shell.faces))
    # Bake a subtle cavity gradient into the vertex colors.
    light_rings = set(v for ring in rings[:-2] for v in ring)
    middle_ring = set(rings[-2])
    shell_colors = [
        GREEN if vertex in light_rings else (0.19, 0.30, 0.24) if vertex in middle_ring else INNER
        for vertex in shell.verts
    ]
    first_vertex = len(mesh.verts)
    add_part(mesh, colors, shell, GREEN)
    mesh.verts.ensure_lookup_table()
    for i, color in enumerate(shell_colors, first_vertex):
        colors[mesh.verts[i]] = color


def rain_cap():
    """Extrude the pitched cap and its folded front drip lip as one piece."""
    profile = (
        (-0.084, 0.009), (0.084, 0.009), (0.084, -0.009),
        (-0.079, -0.009), (-0.079, -0.021), (-0.084, -0.021),
    )
    pitch = Matrix.Rotation(math.radians(5), 3, 'X')
    cap = bmesh.new()
    ends = []
    for x in (-0.147, 0.147):
        end = []
        for y, z in profile:
            vertex = pitch @ Vector((x, y, z))
            vertex.y -= 0.017
            vertex.z += 1.200
            end.append(cap.verts.new(vertex))
        ends.append(end)
        cap.faces.new(end)
    left, right = ends
    for index in range(len(profile)):
        previous = index - 1
        cap.faces.new((left[previous], left[index], right[index], right[previous]))
    bmesh.ops.recalc_face_normals(cap, faces=list(cap.faces))
    return cap


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    add_part(mesh, colors, make_box(0.18, 0.18, 0.012, (0, 0.035, 0.006)), STEEL)
    # The post enters both the base plate and the back of the cabinet.
    add_part(mesh, colors, make_box(0.05, 0.05, 1.06, (0, 0.035, 0.54)), STEEL)
    for x in (-0.062, 0.062):
        for y in (-0.027, 0.097):
            head = make_cyl(0.009, 0.007, 0.007, 6, (x, y, 0.014), cap_bot=False)
            add_part(mesh, colors, head, (0.51, 0.53, 0.50))

    cabinet(mesh, colors)
    add_part(mesh, colors, rain_cap(), GREEN)

    tab = Matrix.Rotation(math.radians(-14), 3, 'X')
    add_part(mesh, colors, make_box(0.056, 0.003, 0.042, (0.009, -0.076, 1.005), tab),
             (0.50, 0.67, 0.49))

    # Original paw pictogram in geometry, with its bases seated in the front face.
    forward = Matrix.Rotation(math.pi / 2, 3, 'X')
    for x, z, radius in ((0, 1.101, 0.016), (-0.023, 1.117, 0.007),
                         (-0.009, 1.131, 0.008), (0.009, 1.131, 0.008),
                         (0.023, 1.117, 0.007)):
        pad = make_cyl(radius, radius, 0.003, 10, (x, -0.084, z), forward, cap_bot=False)
        add_part(mesh, colors, pad, LABEL)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.70, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()

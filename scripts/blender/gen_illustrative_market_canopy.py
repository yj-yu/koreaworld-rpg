"""Generate an original unplaced Seoul market canopy with headless Blender."""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-market-canopy-illustrative.glb"
FABRIC = (0.54, 0.18, 0.15)
HEM = (0.42, 0.135, 0.12)
HARDWARE = (0.31, 0.32, 0.30)

# Metres in Blender: X across the bay, -Y toward the sidewalk, Z up.
# Closed cloth section runs from the wall over the front bar and down the valance.
PROFILE = (
    (-0.05, 2.83), (-0.40, 2.75), (-0.82, 2.62), (-1.12, 2.51),
    (-1.14, 2.48), (-1.14, 2.35), (-1.132, 2.35), (-1.132, 2.476),
    (-1.114, 2.503), (-0.82, 2.612), (-0.40, 2.742), (-0.05, 2.822),
)


def add_cloth(mesh, colors):
    rings = []
    for x in (-1.20, -0.60, 0.0, 0.60, 1.20):
        crown = 0.012 * (1 - (x / 1.20) ** 2)
        ring = []
        for index, (y, z) in enumerate(PROFILE):
            vertex = mesh.verts.new((x, y, z + crown))
            colors[vertex] = HEM if index in (5, 6) else FABRIC
            ring.append(vertex)
        rings.append(ring)

    for left, right in zip(rings, rings[1:]):
        for i in range(len(PROFILE)):
            next_i = (i + 1) % len(PROFILE)
            mesh.faces.new((left[i], left[next_i], right[next_i], right[i]))

    mesh.faces.new(list(reversed(rings[0])))
    mesh.faces.new(rings[-1])


def build():
    mesh, colors = bmesh.new(), {}
    add_cloth(mesh, colors)

    add_part(mesh, colors, make_box(2.32, 0.05, 0.06, (0, -0.025, 2.80)), HARDWARE)
    add_part(mesh, colors, make_box(2.39, 0.026, 0.035, (0, -1.11, 2.483)), HARDWARE)

    # Two braced brackets transfer the projecting bar back to the wall plates.
    for x in (-0.88, 0.88):
        add_part(mesh, colors, make_box(0.095, 0.024, 0.36, (x, -0.012, 2.62)), HARDWARE)
        for wall_height in (2.49, 2.77):
            dy, dz = -1.098, 2.483 - wall_height
            center = (x, -0.012 + dy / 2, wall_height + dz / 2)
            rotation = Matrix.Rotation(math.atan2(-dz, -dy), 4, "X")
            beam = make_box(0.028, math.hypot(dy, dz), 0.026, center, rot=rotation)
            add_part(mesh, colors, beam, HARDWARE)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh, colors


if __name__ == "__main__":
    clear_scene()
    mesh, colors = build()
    finalize_and_export(FILENAME, mesh, colors, roughness=0.84, metallic=0.0, illustrative=True)

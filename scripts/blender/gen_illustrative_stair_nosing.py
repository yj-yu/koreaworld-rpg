"""Generate an original, unplaced stair nosing. glTF +Z faces down the stairs.

Run with blender -b --factory-startup --python-exit-code 1 -P <this file>.
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export


def extrude_profile(profile):
    mesh = bmesh.new()
    left, right = [
        [mesh.verts.new((x, depth, height)) for depth, height in profile]
        for x in (-0.45, 0.45)
    ]
    mesh.faces.new(left)
    mesh.faces.new(reversed(right))
    for index in range(len(profile)):
        next_index = (index + 1) % len(profile)
        mesh.faces.new((left[index], right[index], right[next_index], left[next_index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    clear_scene()
    # Blender Y points into the tread. Its front edge and top are at zero.
    # Round the exposed corner between the original chamfer endpoints.
    # The arc is tangent to the riser lip at one end and the tread at the other.
    profile = [
        (-0.001 - 0.003 * cos(angle), 0.004 + 0.003 * sin(angle))
        for angle in (step * pi / 12 for step in range(7))
    ]
    for start in (0.010, 0.023, 0.036):
        profile.extend([
            (start, 0.007),
            (start + 0.0015, 0.004),
            (start + 0.0055, 0.004),
            (start + 0.007, 0.007),
        ])
    profile.extend([
        (0.051, 0.007), (0.058, 0.001), (0.058, 0.0),
        (0.0, 0.0), (0.0, -0.026), (-0.004, -0.026),
    ])

    mesh = extrude_profile(profile)
    alloy = (0.49, 0.49, 0.46)
    groove = (0.25, 0.25, 0.23)
    colors = {vert: groove if vert.co.y > 0.01 and 0.0039 < vert.co.z < 0.0041
              else alloy for vert in mesh.verts}
    finalize_and_export("seoul-stair-nosing-illustrative.glb", mesh, colors,
                        roughness=0.63, metallic=0.35, illustrative=True)


if __name__ == "__main__":
    main()

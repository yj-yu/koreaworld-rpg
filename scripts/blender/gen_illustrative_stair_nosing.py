"""Generate an original, unplaced stair nosing. glTF +Z faces down the stairs.

Run with blender -b --factory-startup --python-exit-code 1 -P <this file>.
Append -- --grip-inserts for the standalone grip insert variant.
"""

import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export

GROOVE_STARTS = (0.010, 0.023, 0.036)
INSERT_COLOR = (0.15, 0.16, 0.16)


def extrude_profile(profile, half_width=0.45):
    mesh = bmesh.new()
    left, right = [
        [mesh.verts.new((x, depth, height)) for depth, height in profile]
        for x in (-half_width, half_width)
    ]
    mesh.faces.new(left)
    mesh.faces.new(reversed(right))
    for index in range(len(profile)):
        next_index = (index + 1) % len(profile)
        mesh.faces.new((left[index], right[index], right[next_index], left[next_index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main(grip_inserts=False):
    clear_scene()
    # Blender Y points into the tread. Its front edge and top are at zero.
    # Round the exposed corner between the original chamfer endpoints.
    # The arc is tangent to the riser lip at one end and the tread at the other.
    profile = [
        (-0.001 - 0.003 * cos(angle), 0.004 + 0.003 * sin(angle))
        for angle in (step * pi / 12 for step in range(7))
    ]
    for start in GROOVE_STARTS:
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
    filename = "seoul-stair-nosing-illustrative.glb"
    finishes = ()
    if grip_inserts:
        for start in GROOVE_STARTS:
            # Sink the strip into the groove floor. Leave a small reveal on
            # both sides and keep the crown 0.5 mm below the metal tread.
            insert = extrude_profile([
                (start + 0.0018, 0.0038),
                (start + 0.0018, 0.0058),
                (start + 0.0013, 0.0065),
                (start + 0.0057, 0.0065),
                (start + 0.0052, 0.0058),
                (start + 0.0052, 0.0038),
            ], half_width=0.447)
            add_part(mesh, colors, insert, INSERT_COLOR)
        filename = "seoul-stair-nosing-illustrative-grip-inserts.glb"
        finishes = (("MatteGrip", (INSERT_COLOR,), 0.92, 0.0),)
    finalize_and_export(filename, mesh, colors, roughness=0.63, metallic=0.35,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--grip-inserts", action="store_true")
    arguments = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(parser.parse_args(arguments).grip_inserts)

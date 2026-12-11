"""Generate an unplaced illustrative two-height Seoul park pull-up bar.

Append `-- --surface-finishes` or `-- --fitted-post-caps` to export a variant.
"""

import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_strut,
)

FILENAME = "park-pull-up-bar-illustrative.glb"
FINISH_VARIANT = "park-pull-up-bar-illustrative-surface-finishes.glb"
CAP_VARIANT = "park-pull-up-bar-illustrative-fitted-post-caps.glb"
POST = (0.19, 0.37, 0.33)
GRIP = (0.67, 0.70, 0.71)
COLLAR = (0.30, 0.34, 0.33)


def make_post(x, height, fitted_caps=False):
    """Use a continuous profile so the foot and cap have no overlapping faces."""
    part = bmesh.new()
    profile = (
        (0, 0.075),
        (0.020, 0.075),
        (0.040, 0.046),
    )
    if fitted_caps:
        # A shallow joint below the rounded cap gives it a visible underside.
        profile += (
            (height - 0.024, 0.046),
            (height - 0.023, 0.043),
            (height - 0.019, 0.043),
            (height - 0.019, 0.049),
            (height - 0.011, 0.049),
            (height - 0.005, 0.046),
            (height - 0.001, 0.039),
            (height, 0.031),
        )
    else:
        profile += ((height - 0.012, 0.046), (height, 0.036))
    sides = 12
    rings = [
        [
            part.verts.new((x + r * math.cos(a), r * math.sin(a), z))
            for a in (math.tau * i / sides for i in range(sides))
        ]
        for z, r in profile
    ]
    part.faces.new(rings[0][::-1])
    part.faces.new(rings[-1])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            part.faces.new((lower[i], lower[j], upper[j], upper[i]))
    return part


def main(surface_finishes=False, fitted_caps=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    for x, height in ((-1.27, 2.21), (0, 2.21), (1.27, 1.83)):
        post = make_post(x, height, fitted_caps)
        # Retain flat end faces for the smooth export through the shared helper.
        first_face = len(mesh.faces)
        first_vertex = len(mesh.verts)
        add_part(mesh, colors, post, POST, smooth=True)
        mesh.faces.ensure_lookup_table()
        for face in mesh.faces[first_face:first_face + 2]:
            face.smooth = False
        if fitted_caps:
            mesh.verts.ensure_lookup_table()
            for vertex in mesh.verts[first_vertex:]:
                if vertex.co.z >= height - 0.02301:
                    colors[vertex] = COLLAR

    for left, right, height in ((-1.27, 0, 2.10), (0, 1.27, 1.72)):
        # Sink the grip and its sleeves into the posts at both ends.
        grip = make_strut((left, 0, height), (right, 0, height), 0.017, segs=12)
        add_part(mesh, colors, grip, GRIP, smooth=True)
        for post_x, direction in ((left, 1), (right, -1)):
            shoulder_x = post_x + direction * 0.072
            start, end = sorted((post_x + direction * 0.035, shoulder_x))
            sleeve = make_strut((start, 0, height), (end, 0, height), 0.025, segs=12, cap=True)
            # Ease the exposed shoulder while retaining a narrow, square
            # annular face where the sleeve meets the grip.
            shoulder = [
                edge for edge in sleeve.edges
                if all(math.isclose(v.co.x, shoulder_x, abs_tol=1e-6) for v in edge.verts)
            ]
            bmesh.ops.bevel(sleeve, geom=shoulder, offset=0.004, segments=1, affect='EDGES')
            add_part(mesh, colors, sleeve, COLLAR)

    if surface_finishes or fitted_caps:
        # The base material covers the painted posts and coated collars.
        # Only the exposed steel grips receive a metallic finish.
        finalize_and_export(
            CAP_VARIANT if fitted_caps else FINISH_VARIANT,
            mesh, colors, roughness=0.67, metallic=0.0,
            illustrative=True, finishes=(("SatinSteelGrip", (GRIP,), 0.33, 0.78),),
        )
    else:
        finalize_and_export(FILENAME, mesh, colors, roughness=0.46, metallic=0.24,
                            illustrative=True)


if __name__ == "__main__":
    options = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if options not in ([], ["--surface-finishes"], ["--fitted-post-caps"]):
        raise SystemExit("Expected --surface-finishes, --fitted-post-caps, or no options")
    main(surface_finishes=options == ["--surface-finishes"],
         fitted_caps=options == ["--fitted-post-caps"])

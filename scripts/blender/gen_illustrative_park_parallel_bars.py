"""Generate original, unplaced Seoul park exercise bars (MIT).

Pass -- formed-feet, -- surface-finishes or -- grip-collars after the Blender
script argument to export an unplaced variant.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_cyl

RAIL_RADIUS = 0.024
BEND_RADIUS = 0.11
POST_X = 0.73
GRIP_Z = 1.23
STEEL = (0.66, 0.69, 0.68)
POST = (0.20, 0.34, 0.29)
FOOT = (0.25, 0.29, 0.27)
SEAM = (0.16, 0.19, 0.18)


def grip_tube(y):
    """Sweep a circular section through two quarter bends into the post tops."""
    tube = bmesh.new()
    rings = []
    sides = 12
    for side, steps in ((-1, range(4, -1, -1)), (1, range(5))):
        for step in steps:
            angle = step * pi / 8
            x = side * (POST_X - BEND_RADIUS + BEND_RADIUS * sin(angle))
            z = GRIP_Z - BEND_RADIUS * (1 - cos(angle))
            rings.append([
                tube.verts.new((
                    x + side * RAIL_RADIUS * sin(angle) * sin(phase),
                    y + RAIL_RADIUS * cos(phase),
                    z + RAIL_RADIUS * cos(angle) * sin(phase),
                ))
                for phase in (2 * pi * i / sides for i in range(sides))
            ])

    for first, second in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            tube.faces.new((first[i], first[j], second[j], second[i])).smooth = True
    tube.faces.new(rings[0])
    tube.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(tube, faces=list(tube.faces))
    return tube


def add_formed_foot(mesh, colors, x, y):
    """Model a rolled ground lip, recessed joint and pressed cover shoulder."""
    profile = (
        (0.000, 0.074, FOOT),
        (0.005, 0.074, FOOT),
        (0.008, 0.067, SEAM),
        (0.011, 0.067, SEAM),
        (0.014, 0.072, FOOT),
        (0.029, 0.069, FOOT),
        (0.036, 0.060, FOOT),
    )
    rings = []
    for height, radius, color in profile:
        ring = [
            mesh.verts.new((x + radius * cos(i * pi / 6),
                            y + radius * sin(i * pi / 6), height))
            for i in range(12)
        ]
        rings.append(ring)
        colors.update(dict.fromkeys(ring, color))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            face = mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
            face.smooth = True
            # Keep each profile break sharp while smoothing around the post.
            mesh.edges.get((lower[i], lower[j])).smooth = False
    mesh.faces.new(list(reversed(rings[0])))
    mesh.faces.new(rings[-1])


def add_collared_post(mesh, colors, x, y):
    """Turn the post shoulder into a recessed socket for the downward grip end."""
    # Continue the post down into its foot. The socket floor intersects the
    # grip end by 2 mm and the bore clears the tube as it begins to curve.
    profile = (
        (0.031, 0.044, POST),
        (1.100, 0.044, POST),
        (1.103, 0.046, POST),
        (1.113, 0.046, POST),
        (1.134, 0.031, POST),
        (1.134, 0.028, POST),
        (1.131, 0.027, SEAM),
        (1.122, 0.027, SEAM),
    )
    rings = []
    for height, radius, color in profile:
        ring = [
            mesh.verts.new((x + radius * cos(i * pi / 6),
                            y + radius * sin(i * pi / 6), height))
            for i in range(12)
        ]
        rings.append(ring)
        colors.update(dict.fromkeys(ring, color))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i])).smooth = True
            mesh.edges.get((lower[i], lower[j])).smooth = False
    # The face under the grip closes the pocket. The base is hidden in the foot.
    mesh.faces.new(rings[-1])


def main(variant=""):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    formed_feet = bool(variant)
    for y in (-0.29, 0.29):
        add_part(mesh, colors, grip_tube(y), STEEL, smooth=True)
        for x in (-POST_X, POST_X):
            if formed_feet:
                add_formed_foot(mesh, colors, x, y)
            else:
                add_part(mesh, colors, make_cyl(0.074, 0.064, 0.036, 12, (x, y, 0.018)), FOOT)
            if variant == "grip-collars":
                add_collared_post(mesh, colors, x, y)
            else:
                add_part(mesh, colors, make_cyl(0.044, 0.044, 1.103, 12, (x, y, 0.5825),
                                              cap_bot=not formed_feet),
                         POST, smooth=True)

    suffix = f"-{variant}" if variant else ""
    if variant in ("surface-finishes", "grip-collars"):
        finalize_and_export(f"park-parallel-bars-illustrative{suffix}.glb", mesh, colors,
                            roughness=0.68, metallic=0.0, illustrative=True,
                            finishes=(("GalvanizedGrip", (STEEL,), 0.38, 0.8),))
        return
    finalize_and_export(f"park-parallel-bars-illustrative{suffix}.glb", mesh, colors,
                        roughness=0.46, metallic=0.30, illustrative=True)


if __name__ == "__main__":
    script_args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if script_args not in ([], ["formed-feet"], ["surface-finishes"], ["grip-collars"]):
        raise SystemExit("Use -- formed-feet, -- surface-finishes or -- grip-collars.")
    main(*script_args)

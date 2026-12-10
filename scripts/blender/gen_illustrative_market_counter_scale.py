"""Generate an original, unplaced Seoul market counter scale. Front is glTF +Z.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_market_counter_scale.py
Add -- --formed-tray to export the unplaced formed-tray variant.
Add -- --recessed-dial to export the formed tray with a raised dial bezel.
Add -- --stainless-tray to export the recessed-dial scale with a separate tray finish.
Add -- --smooth-tray-corners to export the stainless tray with continuous corner shading.
"""

from math import cos, pi, radians, sin
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl


def make_tray():
    tray = bmesh.new()
    # Outer bottom, rolled lip, inner lip, and recessed weighing surface.
    profiles = (
        (0.125, 0.095, 0.226),
        (0.150, 0.120, 0.250),
        (0.146, 0.116, 0.252),
        (0.124, 0.094, 0.233),
    )
    rings = [
        [tray.verts.new((x * width, y * depth, z))
         for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for width, depth, z in profiles
    ]
    tray.faces.new(rings[0][::-1])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(4):
            j = (i + 1) % 4
            tray.faces.new((lower[i], lower[j], upper[j], upper[i]))
    tray.faces.new(rings[-1])
    return tray


def dial_mark(points, angle, depth):
    # Points are in dial coordinates, with their origin at the needle pivot.
    mark = bmesh.new()
    c, s = cos(angle), sin(angle)
    mark.faces.new([
        mark.verts.new((x * c + z * s, depth, 0.115 - x * s + z * c))
        for x, z in points
    ])
    return mark


def make_formed_tray():
    tray = bmesh.new()
    # Trace the section from the underside up around the rolled edge and
    # back down to the flat weighing surface. All dimensions are illustrative.
    profiles = (
        (0.125, 0.095, 0.012, 0.226),
        (0.147, 0.117, 0.017, 0.247),
        (0.150, 0.120, 0.018, 0.249),
        (0.148, 0.118, 0.018, 0.252),
        (0.144, 0.114, 0.016, 0.250),
        (0.129, 0.099, 0.013, 0.235),
        (0.124, 0.094, 0.012, 0.233),
    )
    rings = []
    for width, depth, radius, height in profiles:
        ring = []
        for corner, (x, y) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for step in range(4):
                angle = radians(90 * corner + 30 * step)
                ring.append(tray.verts.new((
                    x * (width - radius) + radius * cos(angle),
                    y * (depth - radius) + radius * sin(angle),
                    height,
                )))
        rings.append(ring)
    tray.faces.new(rings[0][::-1])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            tray.faces.new((lower[i], lower[j], upper[j], upper[i]))
    tray.faces.new(rings[-1])
    return tray


def make_raised_bezel():
    bezel = bmesh.new()
    # Radii and front-axis depths run around the closed rim section.
    # The inner seat overlaps the edge of the dial face by 3 mm.
    profile = (
        (0.069, -0.105), (0.079, -0.092), (0.079, -0.114),
        (0.076, -0.119), (0.071, -0.119), (0.069, -0.116),
    )
    sides = 32
    angles = [2 * pi * side / sides for side in range(sides)]
    rings = [
        [bezel.verts.new((radius * cos(angle), depth, 0.115 + radius * sin(angle)))
         for angle in angles]
        for radius, depth in profile
    ]
    for first, second in zip(rings, rings[1:] + rings[:1]):
        for i in range(sides):
            j = (i + 1) % sides
            bezel.faces.new((first[i], first[j], second[j], second[i]))
    bmesh.ops.recalc_face_normals(bezel, faces=list(bezel.faces))
    return bezel


def main(formed_tray=False, recessed_dial=False, stainless_tray=False, smooth_tray_corners=False):
    clear_scene()
    stainless_tray = stainless_tray or smooth_tray_corners
    recessed_dial = recessed_dial or stainless_tray
    mesh, colors = bmesh.new(), {}
    enamel = (0.35, 0.49, 0.41)
    dark = (0.19, 0.22, 0.21)
    steel = (0.62, 0.65, 0.64)
    cream = (0.88, 0.87, 0.74)
    red = (0.70, 0.20, 0.14)

    housing = make_box(0.24, 0.19, 0.192, (0, 0, 0.112))
    bmesh.ops.bevel(housing, geom=list(housing.edges), offset=0.010, segments=1, affect="EDGES")
    add_part(mesh, colors, housing, enamel)

    for x in (-0.085, 0.085):
        for y in (-0.063, 0.063):
            add_part(mesh, colors, make_cyl(0.016, 0.013, 0.018, 8, (x, y, 0.009)), dark)

    add_part(mesh, colors, make_box(0.068, 0.058, 0.021, (0, 0, 0.217)), dark)
    tray = make_formed_tray() if formed_tray or recessed_dial else make_tray()
    add_part(mesh, colors, tray, steel, smooth=smooth_tray_corners)
    if smooth_tray_corners:
        # Smooth around each rounded rectangle while keeping the bends between
        # the floor, sloped walls, and rolled lip distinct.
        for edge in mesh.edges:
            first, second = edge.verts
            if colors[first] == colors[second] == steel and first.co.z == second.co.z:
                edge.smooth = False

    front = Matrix.Rotation(pi / 2, 3, "X")
    bezel = (make_raised_bezel() if recessed_dial else
             make_cyl(0.079, 0.077, 0.016, 32, (0, -0.100, 0.115), front, cap_bot=False))
    face = make_cyl(0.072, 0.072, 0.004, 32, (0, -0.109, 0.115), front, cap_bot=False)
    add_part(mesh, colors, bezel, dark)
    add_part(mesh, colors, face, cream)

    # Major and minor ticks leave a clear break at the bottom of the dial.
    for step in range(-12, 13):
        major = step % 4 == 0
        radius = 0.052 if major else 0.057
        half_width = 0.002 if major else 0.001
        tick = [(-half_width, radius), (half_width, radius),
                (half_width, 0.065), (-half_width, 0.065)]
        add_part(mesh, colors, dial_mark(tick, radians(step * 11), -0.1115), dark)

    needle = [(-0.003, -0.014), (0.003, -0.014), (0.002, 0.043), (0, 0.051)]
    add_part(mesh, colors, dial_mark(needle, 0, -0.113), red)
    add_part(mesh, colors, make_cyl(0.006, 0.006, 0.005, 12, (0, -0.113, 0.115),
                                   front, cap_bot=False), dark)

    suffix = "-formed-tray" if formed_tray else ""
    if recessed_dial:
        suffix = "-recessed-dial"
    if stainless_tray:
        suffix = "-stainless-tray"
    if smooth_tray_corners:
        suffix = "-smooth-tray-corners"
    # The paint and dial are dielectric. The exposed tray takes a broader
    # highlight than polished chrome so the rolled lip stays legible.
    finishes = (("SatinStainlessTray", (steel,), 0.36, 1.0),) if stainless_tray else ()
    finalize_and_export(f"market-counter-scale-illustrative{suffix}.glb", mesh, colors,
                        roughness=0.52, metallic=0 if stainless_tray else 0.17,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(formed_tray="--formed-tray" in args, recessed_dial="--recessed-dial" in args,
         stainless_tray="--stainless-tray" in args,
         smooth_tray_corners="--smooth-tray-corners" in args)

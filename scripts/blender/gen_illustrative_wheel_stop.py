"""Generate one illustrative Seoul parking wheel stop, with no site placement.

blender -b --python-exit-code 1 --python scripts/blender/gen_illustrative_wheel_stop.py
"""
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_cyl

FILENAME = "seoul-wheel-stop-illustrative.glb"
RUBBER = (0.21, 0.22, 0.22)
AMBER = (0.91, 0.67, 0.13)
WASHER = (0.30, 0.32, 0.32)
FASTENER = (0.49, 0.50, 0.48)
SHOULDER_Z = 0.018
TOP_Z = 0.096
SHOULDER_Y = 0.078
TOP_Y = 0.032
TOP_X = 0.329
WELL_FLOOR = 0.082
ANCHOR_X = 0.115


def add_mounting_well(body, top_vertex, left, right, center):
    # The rectangular deck cell meets an octagonal lip, throat, and floor.
    perimeter = ((right, 0), (right, TOP_Y), (center, TOP_Y), (left, TOP_Y),
                 (left, 0), (left, -TOP_Y), (center, -TOP_Y), (right, -TOP_Y))
    outer = [top_vertex(x, y) for x, y in perimeter]
    rings = [outer]
    for radius, z in ((0.024, TOP_Z), (0.020, TOP_Z - 0.004), (0.020, WELL_FLOOR)):
        rings.append([
            body.verts.new((center + radius * math.cos(i * math.tau / 8),
                            radius * math.sin(i * math.tau / 8), z))
            for i in range(8)
        ])
    for outside, inside in zip(rings, rings[1:]):
        for i in range(8):
            j = (i + 1) % 8
            body.faces.new((outside[i], outside[j], inside[j], inside[i]))
    body.faces.new(rings[-1])


def molded_body():
    body = bmesh.new()
    rings = []
    # Two short faces soften the molded shoulder between the base skirt
    # and the tire-contact slope. The outer rings land on the original slopes.
    for x, y, z in (
        (0.375, 0.080, 0),
        (0.372, 0.0785, 0.0135),
        (0.3705, 0.0776, SHOULDER_Z),
        (0.36925, 0.0760833333, 0.02125),
    ):
        rings.append([body.verts.new((sx * x, sy * y, z))
                      for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(4):
            j = (i + 1) % 4
            body.faces.new((lower[i], lower[j], upper[j], upper[i]))
    body.faces.new(tuple(reversed(rings[0])))

    deck = {}

    def top_vertex(x, y):
        if (x, y) not in deck:
            deck[x, y] = body.verts.new((x, y, TOP_Z))
        return deck[x, y]

    add_mounting_well(body, top_vertex, -TOP_X, 0, -ANCHOR_X)
    add_mounting_well(body, top_vertex, 0, TOP_X, ANCHOR_X)
    # Connect the side slopes to the same deck vertices, without T-junctions.
    edges = (
        sorted((x, y) for x, y in deck if y == -TOP_Y),
        sorted((x, y) for x, y in deck if x == TOP_X),
        sorted(((x, y) for x, y in deck if y == TOP_Y), reverse=True),
        sorted(((x, y) for x, y in deck if x == -TOP_X), reverse=True),
    )
    for i, edge in enumerate(edges):
        shoulder = rings[-1]
        lower = (shoulder[i], shoulder[(i + 1) % 4])
        body.faces.new(lower + tuple(deck[point] for point in reversed(edge)))
    bmesh.ops.recalc_face_normals(body, faces=list(body.faces))
    return body


def visibility_panel(x, side):
    panel = bmesh.new()
    run = SHOULDER_Y - TOP_Y
    rise = TOP_Z - SHOULDER_Z
    slope_length = math.hypot(run, rise)
    rings = []
    # Bury the rim in the rubber and taper inward to an exposed face 2 mm proud.
    for inset, offset in ((0, -0.001), (0.002, 0.002)):
        along_slope = inset / slope_length
        lower = 0.24 + along_slope
        upper = 0.78 - along_slope
        lower_half_width = 0.062 - inset
        upper_half_width = 0.055 - inset
        outline = ((-lower_half_width, lower), (lower_half_width, lower),
                   (upper_half_width, upper), (-upper_half_width, upper))
        rings.append([
            panel.verts.new((x + dx,
                             side * (SHOULDER_Y - run * fraction + offset * rise / slope_length),
                             SHOULDER_Z + rise * fraction + offset * run / slope_length))
            for dx, fraction in (outline if side < 0 else reversed(outline))
        ])
    rim, face = rings
    for i in range(4):
        j = (i + 1) % 4
        panel.faces.new((rim[i], rim[j], face[j], face[i]))
    panel.faces.new(face)
    return panel


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, molded_body(), RUBBER)
    for x in (-0.235, 0.235):
        for side in (-1, 1):
            add_part(mesh, colors, visibility_panel(x, side), AMBER)

    for x in (-ANCHOR_X, ANCHOR_X):
        add_part(mesh, colors, make_cyl(0.016, 0.016, 0.002, 10,
                                       (x, 0, WELL_FLOOR + 0.001), cap_bot=False), WASHER)
        add_part(mesh, colors, make_cyl(0.009, 0.008, 0.002, 6,
                                       (x, 0, WELL_FLOOR + 0.003), cap_bot=False), FASTENER)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.8, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

"""Generate one illustrative Seoul parking wheel stop, with no site placement.

blender -b --python-exit-code 1 --python scripts/blender/gen_illustrative_wheel_stop.py
"""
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


def molded_body():
    body = bmesh.new()
    rings = []
    for x, y, z in ((0.375, 0.080, 0), (0.371, SHOULDER_Y, SHOULDER_Z),
                    (0.329, TOP_Y, TOP_Z)):
        rings.append([body.verts.new((sx * x, sy * y, z))
                      for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(4):
            j = (i + 1) % 4
            body.faces.new((lower[i], lower[j], upper[j], upper[i]))
    body.faces.new(tuple(reversed(rings[0])))
    body.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(body, faces=list(body.faces))
    return body


def visibility_panel(x, side):
    panel = bmesh.new()
    vertices = []
    # Sit 0.5 mm outboard of the slope so the opaque faces never coplanar-overlap.
    for dx, fraction in ((-0.062, 0.24), (0.062, 0.24), (0.055, 0.78), (-0.055, 0.78)):
        y = SHOULDER_Y + (TOP_Y - SHOULDER_Y) * fraction + 0.0005
        z = SHOULDER_Z + (TOP_Z - SHOULDER_Z) * fraction
        vertices.append(panel.verts.new((x + dx, side * y, z)))
    panel.faces.new(vertices if side < 0 else tuple(reversed(vertices)))
    return panel


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, molded_body(), RUBBER)
    for x in (-0.235, 0.235):
        for side in (-1, 1):
            add_part(mesh, colors, visibility_panel(x, side), AMBER)

    for x in (-0.115, 0.115):
        add_part(mesh, colors, make_cyl(0.016, 0.016, 0.002, 10,
                                       (x, 0, TOP_Z + 0.001), cap_bot=False), WASHER)
        add_part(mesh, colors, make_cyl(0.009, 0.008, 0.002, 6,
                                       (x, 0, TOP_Z + 0.003), cap_bot=False), FASTENER)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.8, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

"""Export an original, unplaced Seoul roadside grit bin in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_grit_bin.py
"""
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-grit-bin-illustrative.glb"
ORANGE = (0.88, 0.48, 0.16)
LID = (0.97, 0.57, 0.20)
LID_PITCH = 0.16
DARK = (0.30, 0.23, 0.17)
BADGE = (0.23, 0.21, 0.19)
MARK = (0.94, 0.93, 0.85)


def molded_shell(profiles, pitch=0):
    """Loft closed, clipped-corner sections from bottom to top."""
    part = bmesh.new()
    rings = []
    for x, y, z, clip in profiles:
        outline = (
            (-x + clip, -y), (x - clip, -y), (x, -y + clip), (x, y - clip),
            (x - clip, y), (-x + clip, y), (-x, y - clip), (-x, -y + clip),
        )
        rings.append([part.verts.new((px, py, z + pitch * py)) for px, py in outline])

    part.faces.new(list(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(8):
            next_index = (index + 1) % 8
            part.faces.new((lower[index], lower[next_index], upper[next_index], upper[index]))
    part.faces.new(rings[-1])
    return part


def add_snow_mark(mesh, colors):
    """Add an original six-spoke pictogram on the front label plate."""
    part = bmesh.new()
    center = part.verts.new((0, -0.308, 0.38))
    outline = []
    for spoke in range(6):
        angle = spoke * math.tau / 6
        for offset, radius in ((-0.10, 0.035), (0.10, 0.035), (math.pi / 6, 0.010)):
            theta = angle + offset
            outline.append(part.verts.new(
                (radius * math.cos(theta), -0.308, 0.38 + radius * math.sin(theta))
            ))
    for index, vertex in enumerate(outline):
        part.faces.new((center, vertex, outline[(index + 1) % len(outline)]))
    add_part(mesh, colors, part, MARK)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    for x in (-0.31, 0.31):
        add_part(mesh, colors, make_box(0.13, 0.48, 0.055, (x, 0, 0.0275)), DARK)

    # Taper the molded bin toward its feet and shelter the mouth under the lid.
    body = molded_shell((
        (0.410, 0.250, 0.052, 0.035),
        (0.435, 0.267, 0.074, 0.041),
        (0.477, 0.300, 0.535, 0.045),
    ), pitch=LID_PITCH)
    # Keep the molded base flat where it meets the skids.
    for vertex in body.verts:
        if vertex.co.z < 0.15:
            vertex.co.z -= LID_PITCH * vertex.co.y
    add_part(mesh, colors, body, ORANGE)
    rim = molded_shell(((0.477, 0.300, 0.530, 0.045), (0.481, 0.304, 0.566, 0.045)),
                       pitch=LID_PITCH)
    add_part(mesh, colors, rim, DARK)
    lid = molded_shell((
        (0.496, 0.313, 0.549, 0.053),
        (0.515, 0.330, 0.570, 0.056),
        (0.515, 0.330, 0.603, 0.056),
        (0.492, 0.307, 0.641, 0.053),
    ), pitch=LID_PITCH)
    add_part(mesh, colors, lid, LID)

    # Molded stiffeners follow the lid's fall line. Bury the bottom ring
    # below the lid plane and taper the shoulders into the same orange finish.
    for x in (-0.22, 0.0, 0.22):
        rib = molded_shell((
            (0.035, 0.202, 0.638, 0.022),
            (0.019, 0.185, 0.657, 0.011),
        ), pitch=LID_PITCH)
        for vertex in rib.verts:
            vertex.co.x += x
        add_part(mesh, colors, rib, LID)

    for x in (-0.28, 0.28):
        add_part(mesh, colors, make_box(0.13, 0.033, 0.049, (x, 0.309, 0.607)), DARK)
    # The finger pull bridges a small open pocket below the front lip.
    for x in (-0.082, 0.082):
        add_part(mesh, colors, make_box(0.026, 0.044, 0.032, (x, -0.311, 0.512)), DARK)
    add_part(mesh, colors, make_box(0.190, 0.023, 0.023, (0, -0.333, 0.507)), DARK)

    add_part(mesh, colors, make_box(0.175, 0.027, 0.112, (0, -0.294, 0.38)), BADGE)
    add_snow_mark(mesh, colors)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.72, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

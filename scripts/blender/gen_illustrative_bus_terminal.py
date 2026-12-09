"""Export an original, unplaced Seoul bus information terminal enclosure.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_bus_terminal.py

Coordinates are meters. Blender -Y faces the passenger (glTF +Z).
The origin is at the bottom center of the enclosure for future mounting.
"""

import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import gen_seoul_parks_and_entries as assets

FILENAME = "seoul-bus-terminal-illustrative.glb"
CASE = (0.26, 0.29, 0.30)
BEZEL = (0.37, 0.40, 0.41)
GASKET = (0.09, 0.10, 0.11)
SCREEN = (0.13, 0.16, 0.18)
AMBER = (0.98, 0.73, 0.31)
WHITE = (0.83, 0.91, 0.94)
CENTER_Z = 0.235


def outline(mesh, colors, width, height, y, color):
    ring = []
    for x_sign, z_sign in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        vertex = mesh.verts.new((x_sign * width / 2, y, CENTER_Z + z_sign * height / 2))
        colors[vertex] = color
        ring.append(vertex)
    return ring


def build(*, flush=False):
    assets.clear_scene()
    mesh, colors = bmesh.new(), {}

    # Width, height, depth and finish for each cross-section from rear to front.
    sections = [(1.04, 0.47, 0.075, CASE), (1.04, 0.47, -0.060, CASE)]
    if flush:
        sections.append((0.94, 0.37, -0.060, CASE))
    else:
        sections.extend([
            (1.02, 0.45, -0.075, BEZEL),
            (0.96, 0.39, -0.075, BEZEL),
            (0.94, 0.37, -0.053, GASKET),
            (0.93, 0.36, -0.050, SCREEN),
        ])

    previous = outline(mesh, colors, *sections[0])
    mesh.faces.new(previous[::-1])
    for section in sections[1:]:
        current = outline(mesh, colors, *section)
        for i in range(4):
            j = (i + 1) % 4
            mesh.faces.new((previous[i], previous[j], current[j], current[i]))
        previous = current

    screen_y = sections[-1][2]
    for vertex in previous:
        colors[vertex] = SCREEN
    mesh.faces.new(previous)

    # Static display sample with original route and ETA marks.
    # Tiny offsets keep the display artwork clear of the screen plane.
    def mark(x, z, width, height, color):
        face = []
        for x_sign, z_sign in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            vertex = mesh.verts.new((x + x_sign * width / 2, screen_y - 0.0003,
                                     z + z_sign * height / 2))
            colors[vertex] = color
            face.append(vertex)
        mesh.faces.new(face)

    mark(-0.24, 0.366, 0.34, 0.013, AMBER)
    for z in (0.282, 0.209, 0.136):
        mark(-0.346, z, 0.128, 0.034, AMBER)
        mark(-0.043, z, 0.35, 0.017, WHITE)
        mark(0.347, z, 0.12, 0.022, WHITE)

    assets.finalize_and_export(
        FILENAME, mesh, colors, roughness=0.68, metallic=0.08, illustrative=True
    )


if __name__ == "__main__":
    build()

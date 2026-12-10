"""Generate a slotted floor drain for a fictional Seoul market service entry.

Run Blender in background mode with -P and this script from the repository root.
"""

from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

STEEL = (0.52, 0.53, 0.53)
SUMP = (0.20, 0.22, 0.22)
SLOT_CENTERS = (-0.048, -0.032, -0.016, 0.0, 0.016, 0.032, 0.048)


def add_frame(mesh, colors):
    # Move from the buried outside wall over the eased rim and down to the sump.
    profile = (
        (0.075, -0.032, SUMP), (0.075, -0.002, STEEL),
        (0.073, 0.0, STEEL), (0.067, 0.0, STEEL),
        (0.067, -0.007, STEEL), (0.060, -0.007, STEEL),
        (0.060, -0.009, SUMP), (0.056, -0.027, SUMP),
    )
    rings = []
    for half_width, height, color in profile:
        corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ring = [mesh.verts.new((x * half_width, y * half_width, height)) for x, y in corners]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)
    for lower, upper in zip(rings, rings[1:]):
        for index in range(4):
            following = (index + 1) % 4
            mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))
    mesh.faces.new(reversed(rings[0]))
    mesh.faces.new(rings[-1])


def add_grate(mesh, colors):
    # The middle row omits alternate cells to form through-slots in a single plate.
    x_edges = [-0.066]
    for center in SLOT_CENTERS:
        x_edges.extend((center - 0.0035, center + 0.0035))
    x_edges.append(0.066)
    y_edges = (-0.066, -0.050, 0.050, 0.066)
    last_column = len(x_edges) - 2
    cells = {
        (column, row)
        for column in range(last_column + 1)
        for row in range(3)
        if row != 1 or column % 2 == 0
    }
    vertices = {}

    def vertex(corner, height):
        key = (*corner, height)
        if key not in vertices:
            x, y = corner
            vertices[key] = mesh.verts.new((x_edges[x], y_edges[y], height))
            colors[vertices[key]] = STEEL
        return vertices[key]

    for x, y in sorted(cells):
        corners = ((x, y), (x + 1, y), (x + 1, y + 1), (x, y + 1))
        top = [vertex(corner, -0.001) for corner in corners]
        bottom = [vertex(corner, -0.0072) for corner in corners]
        mesh.faces.new(top)
        mesh.faces.new(reversed(bottom))
        neighbors = ((x, y - 1), (x + 1, y), (x, y + 1), (x - 1, y))
        for index, neighbor in enumerate(neighbors):
            if neighbor not in cells:
                following = (index + 1) % 4
                mesh.faces.new((top[following], top[index], bottom[index], bottom[following]))


if __name__ == "__main__":
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_frame(mesh, colors)
    add_grate(mesh, colors)
    finalize_and_export("seoul-floor-drain-illustrative.glb", mesh, colors,
                        roughness=0.39, metallic=0.78, illustrative=True)

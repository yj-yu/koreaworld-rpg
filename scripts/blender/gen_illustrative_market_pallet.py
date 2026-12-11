"""Generate an original, unplaced plastic pallet for Seoul market service aisles."""

import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-pallet-illustrative.glb"
DECK_TOP = 0.150
DECK_BOTTOM = 0.112
# Alternate solid bands and gaps. Wide bands at the edges and center
# provide the nine square junctions that continue down into the feet.
GRID = (-0.550, -0.410, -0.337, -0.303, -0.177, -0.143, -0.070,
        0.070, 0.143, 0.177, 0.303, 0.337, 0.410, 0.550)
FOOT_BANDS = (0, 6, 12)
FOOT_SCALE = 0.77
TOP_COLOR = (0.22, 0.24, 0.25)
BASE_COLOR = (0.16, 0.18, 0.19)


def build_pallet():
    mesh, colors = bmesh.new(), {}
    vertices = {}

    def vertex(x, y, z):
        coordinates = (x, y, z)
        if coordinates not in vertices:
            point = mesh.verts.new(coordinates)
            colors[point] = BASE_COLOR if z == 0 else TOP_COLOR
            vertices[coordinates] = point
        return vertices[coordinates]

    span = range(len(GRID) - 1)
    deck = {(i, j) for i in span for j in span if i % 2 == 0 or j % 2 == 0}
    for i, j in sorted(deck):
        corners = ((GRID[i], GRID[j]), (GRID[i + 1], GRID[j]),
                   (GRID[i + 1], GRID[j + 1]), (GRID[i], GRID[j + 1]))
        top = [vertex(x, y, DECK_TOP) for x, y in corners]
        underside = [vertex(x, y, DECK_BOTTOM) for x, y in corners]
        mesh.faces.new(top)

        neighbors = ((i, j - 1), (i + 1, j), (i, j + 1), (i - 1, j))
        for edge, neighbor in enumerate(neighbors):
            if neighbor not in deck:
                end = (edge + 1) % 4
                mesh.faces.new((underside[edge], underside[end], top[end], top[edge]))

        if i in FOOT_BANDS and j in FOOT_BANDS:
            # Continue the deck junction into a tapered foot with a flat base.
            cx = (GRID[i] + GRID[i + 1]) / 2
            cy = (GRID[j] + GRID[j + 1]) / 2
            sole = [vertex(cx + (x - cx) * FOOT_SCALE, cy + (y - cy) * FOOT_SCALE, 0)
                    for x, y in corners]
            for edge in range(4):
                end = (edge + 1) % 4
                mesh.faces.new((sole[edge], sole[end], underside[end], underside[edge]))
            mesh.faces.new(sole[::-1])
        else:
            mesh.faces.new(underside[::-1])

    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    return mesh, colors


def main():
    clear_scene()
    mesh, colors = build_pallet()
    finalize_and_export(FILENAME, mesh, colors, roughness=0.72, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

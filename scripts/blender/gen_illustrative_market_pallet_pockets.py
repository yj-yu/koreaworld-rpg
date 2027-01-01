"""Generate the unplaced Seoul market pallet variant with molded foot recesses."""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_market_pallet import DECK_TOP, FOOT_BANDS, GRID, TOP_COLOR, build_pallet
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-pallet-illustrative-foot-recesses.glb"
POCKET_FLOOR = 0.030


def recess_foot_panels(mesh, colors):
    foot_centers = {round((GRID[i] + GRID[i + 1]) / 2, 6) for i in FOOT_BANDS}
    panels = []
    for face in mesh.faces:
        center = face.calc_center_median()
        if (abs(center.z - DECK_TOP) < 1e-6
                and round(center.x, 6) in foot_centers
                and round(center.y, 6) in foot_centers):
            panels.append(face)
    assert len(panels) == len(FOOT_BANDS) ** 2

    for face in panels:
        center = face.calc_center_median()
        corners = list(face.verts)
        outer = corners
        mesh.faces.remove(face)
        # A narrow sloping lip catches light above the deeper draft walls.
        for scale, height, color in (
            (0.83, DECK_TOP, TOP_COLOR),
            (0.77, DECK_TOP - 0.005, TOP_COLOR),
            (0.61, POCKET_FLOOR, (0.18, 0.20, 0.21)),
        ):
            ring = [mesh.verts.new((center.x + (v.co.x - center.x) * scale,
                                    center.y + (v.co.y - center.y) * scale,
                                    height))
                    for v in corners]
            colors.update(dict.fromkeys(ring, color))
            for index, following in ((0, 1), (1, 2), (2, 3), (3, 0)):
                mesh.faces.new((outer[index], outer[following], ring[following], ring[index]))
            outer = ring
        mesh.faces.new(outer)

    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)


def main():
    clear_scene()
    mesh, colors = build_pallet()
    recess_foot_panels(mesh, colors)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.72, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

"""Generate one original, unplaced Seoul rooftop clothesline in meters."""
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_strut,
)

FILENAME = "seoul-rooftop-clothesline-illustrative.glb"
POST_X = 1.08
LINE_Z = 1.60
LINE_ROWS = (-0.21, 0.21)
STEEL = (0.43, 0.48, 0.48)
CONCRETE = (0.54, 0.52, 0.48)
LINE = (0.25, 0.31, 0.27)


def folded_towel(center, row, width, drop):
    """Sweep a closed cloth section across the line, with uneven folds at the hems."""
    mesh = bmesh.new()
    sections = []
    for fraction, fold, hem in (
        (-0.50, 0.009, 0.010), (-0.31, -0.013, -0.008),
        (-0.12, 0.014, 0.013), (0.08, -0.010, -0.012),
        (0.28, 0.016, 0.002), (0.50, -0.005, 0.021),
    ):
        front = -drop + hem
        back = -0.73 * drop - hem
        profile = (
            (-0.028 + fold, front), (-0.016 + 0.5 * fold, front * 0.48),
            (-0.010, 0), (0, 0.010), (0.010, 0),
            (0.017 + 0.5 * fold, back * 0.50), (0.034 + fold, back),
            (0.030 + fold, back), (0.013 + 0.5 * fold, back * 0.50),
            (0.006, 0), (0, 0.006), (-0.006, 0),
            (-0.012 + 0.5 * fold, front * 0.48), (-0.024 + fold, front),
        )
        sections.append([
            mesh.verts.new((center + width * fraction, row + offset, LINE_Z + height))
            for offset, height in profile
        ])

    for left, right in zip(sections, sections[1:]):
        for index in range(len(left)):
            following = (index + 1) % len(left)
            mesh.faces.new((left[index], left[following], right[following], right[index]))

    # The end sections are concave. Tessellate the two caps before export.
    caps = [mesh.faces.new(list(reversed(sections[0]))), mesh.faces.new(sections[-1])]
    bmesh.ops.triangulate(mesh, faces=caps)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    for x in (-POST_X, POST_X):
        add_part(mesh, colors, make_box(0.31, 0.49, 0.13, (x, 0, 0.065)), CONCRETE)
        add_part(mesh, colors, make_box(0.047, 0.047, 1.48, (x, 0, 0.853)), STEEL)
        add_part(mesh, colors, make_box(0.045, 0.55, 0.037, (x, 0, LINE_Z)), STEEL)
        for row in LINE_ROWS:
            add_part(mesh, colors,
                     make_strut((x, 0, 1.40), (x, row, 1.59), 0.012, segs=6, cap=True),
                     STEEL)

    for row in LINE_ROWS:
        add_part(mesh, colors,
                 make_strut((-POST_X, row, LINE_Z), (POST_X, row, LINE_Z),
                            0.004, segs=6, cap=True), LINE)

    for center, row, width, drop, color in (
        (-0.47, LINE_ROWS[0], 0.61, 0.56, (0.83, 0.81, 0.70)),
        (0.37, LINE_ROWS[1], 0.53, 0.45, (0.38, 0.57, 0.60)),
    ):
        add_part(mesh, colors, folded_towel(center, row, width, drop), color)
        for x in (center - width * 0.38, center + width * 0.38):
            add_part(mesh, colors, make_box(0.015, 0.025, 0.047, (x, row, LINE_Z + 0.016)),
                     (0.73, 0.46, 0.25))

    finalize_and_export(FILENAME, mesh, colors, roughness=0.78, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()

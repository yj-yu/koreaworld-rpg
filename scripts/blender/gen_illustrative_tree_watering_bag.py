"""Generate a tree-watering bag for a fictional Seoul planting bed.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_tree_watering_bag.py
"""
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-tree-watering-bag-illustrative.glb"
# From the ground around the swollen outer wall, then down the trunk opening.
# Columns are height, radius, fold amplitude, and fabric tint.
PROFILE = (
    (0, .261, .005, (.23, .29, .16)),
    (.025, .300, .010, (.28, .35, .19)),
    (.110, .313, .018, (.34, .41, .23)),
    (.285, .265, .014, (.34, .42, .23)),
    (.455, .190, .013, (.32, .39, .21)),
    (.550, .134, .009, (.31, .38, .20)),
    (.600, .094, .004, (.25, .32, .17)),
    (.596, .068, 0, (.22, .28, .15)),
    (0, .067, 0, (.22, .28, .15)),
)
ZIPPER = (0.15, 0.17, 0.12)


def make_bag():
    mesh, colors = bmesh.new(), {}
    # Add close pairs of vertices on either side of the zipper tape.
    angles = [-.12, -.078, -.035, 0, .035, .078, .12]
    angles += [step * pi / 10 for step in range(1, 20)]
    rings = []
    for row, (height, radius, amplitude, fabric) in enumerate(PROFILE):
        ring = []
        for angle in angles:
            fold = .55 * cos(5 * angle + .75) + .45 * sin(3 * angle - .45)
            r = radius + amplitude * fold
            tint = tuple(channel * (1 + .08 * fold) for channel in fabric)
            if 1 <= row <= 6 and abs(angle) <= .078:
                r += .003
                tint = ZIPPER
            vertex = mesh.verts.new((r * sin(angle), -r * cos(angle), height))
            ring.append(vertex)
            colors[vertex] = tint
        rings.append(ring)

    for ring, next_ring in zip(rings, rings[1:] + rings[:1]):
        for i in range(len(angles)):
            j = (i + 1) % len(angles)
            mesh.faces.new((ring[i], ring[j], next_ring[j], next_ring[i])).smooth = True
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh, colors


def main():
    clear_scene()
    mesh, colors = make_bag()
    slider = make_box(.015, .014, .024, (0, -.153, .528),
                      rot=Matrix.Rotation(-.53, 3, "X"))
    add_part(mesh, colors, slider, (.29, .30, .24))
    finalize_and_export(FILENAME, mesh, colors, roughness=.78, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()

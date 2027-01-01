"""Generate a tree-watering bag for a fictional Seoul planting bed.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_tree_watering_bag.py
Pass -- --lifting-straps to export the unplaced strap variant.
Pass -- --zipper-pull to export the unplaced strap variant with a zipper tab.
"""
import argparse
import sys
from math import cos, hypot, pi, sin
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-tree-watering-bag-illustrative.glb"
STRAP_VARIANT = "seoul-tree-watering-bag-illustrative-lifting-straps.glb"
PULL_VARIANT = "seoul-tree-watering-bag-illustrative-zipper-pull.glb"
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


def make_lifting_strap(x):
    mesh = bmesh.new()
    # Side profile of the webbing in the YZ plane. The ends seat inside the bag.
    profile = ((-.046, .532), (-.040, .584), (-.029, .613), (-.015, .626),
               (.007, .628), (.025, .619), (.039, .588), (.046, .532))
    sections = []
    for i, (y, z) in enumerate(profile):
        prev_y, prev_z = profile[max(i - 1, 0)]
        next_y, next_z = profile[min(i + 1, len(profile) - 1)]
        dy, dz = next_y - prev_y, next_z - prev_z
        thickness = .0015 / hypot(dy, dz)
        normal_y, normal_z = -dz * thickness, dy * thickness
        sections.append([
            mesh.verts.new((x + dx, y + side * normal_y, z + side * normal_z))
            for dx, side in ((-.011, -1), (.011, -1), (.011, 1), (-.011, 1))
        ])

    for start, end in zip(sections, sections[1:]):
        for i in range(4):
            j = (i + 1) % 4
            mesh.faces.new((start[i], start[j], end[j], end[i]))
    mesh.faces.new(sections[0])
    mesh.faces.new(sections[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def make_zipper_pull(center, rotation):
    mesh = bmesh.new()
    # Outer and inner contours in the slider's local XZ plane. The upper
    # bridge seats in the slider while the lower end tapers away from it.
    contours = (
        ((-.004, -.004), (.004, -.004), (.008, -.010), (.009, -.028),
         (.006, -.032), (-.006, -.032), (-.009, -.028), (-.008, -.010)),
        ((-.002, -.012), (.002, -.012), (.004, -.015), (.005, -.024),
         (.003, -.027), (-.003, -.027), (-.005, -.024), (-.004, -.015)),
    )
    rings = []
    for thickness_offset in (-.0015, .0015):
        for contour in contours:
            rings.append([
                mesh.verts.new(center + rotation @ Vector(
                    (x, -.005 + .32 * (z + .004) + thickness_offset, z)))
                for x, z in contour
            ])
    outer_back, inner_back, outer_front, inner_front = rings
    for a, b in ((outer_back, inner_back), (inner_back, inner_front),
                 (inner_front, outer_front), (outer_front, outer_back)):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            mesh.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main(*, lifting_straps=False, zipper_pull=False):
    clear_scene()
    mesh, colors = make_bag()
    center = Vector((0, -.153, .528))
    rotation = Matrix.Rotation(-.53, 3, "X")
    slider = make_box(.015, .014, .024, center, rot=rotation)
    add_part(mesh, colors, slider, (.29, .30, .24))
    if lifting_straps or zipper_pull:
        for x in (-.117, .117):
            add_part(mesh, colors, make_lifting_strap(x), (.10, .12, .09))
    filename = STRAP_VARIANT if lifting_straps else FILENAME
    if zipper_pull:
        add_part(mesh, colors, make_zipper_pull(center, rotation), (.21, .22, .17))
        filename = PULL_VARIANT
    finalize_and_export(filename, mesh, colors, roughness=.78, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--lifting-straps", action="store_true")
    variants.add_argument("--zipper-pull", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(lifting_straps=args.lifting_straps, zipper_pull=args.zipper_pull)

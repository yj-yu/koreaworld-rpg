"""Generate one original, unplaced umbrella stand for a generic Seoul entryway.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_umbrella_stand.py
Append -- --tray-pull to export the standalone loop-pull variant.
Append -- --eased-rails to export the loop-pull variant with chamfered top rails.
Append -- --molded-feet to add slip-on feet to the eased-rail variant.
Append -- --matte-feet for molded feet with a separate rubber finish.
Append -- --ribbed-liner to add a molded insert to the drip tray.
Append -- --split-liner to leave a central runoff channel in the insert.
"""
import argparse
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-umbrella-stand-illustrative.glb"
TRAY_PULL_FILENAME = "seoul-umbrella-stand-illustrative-tray-pull.glb"
EASED_RAILS_FILENAME = "seoul-umbrella-stand-illustrative-eased-rails.glb"
MOLDED_FEET_FILENAME = "seoul-umbrella-stand-illustrative-molded-feet.glb"
MATTE_FEET_FILENAME = "seoul-umbrella-stand-illustrative-matte-feet.glb"
RIBBED_LINER_FILENAME = "seoul-umbrella-stand-illustrative-ribbed-liner.glb"
SPLIT_LINER_FILENAME = "seoul-umbrella-stand-illustrative-split-liner.glb"
FRAME = (0.37, 0.43, 0.42)
FEET = (0.18, 0.19, 0.18)
LINER = (0.23, 0.25, 0.23)


def make_drip_tray(mesh, colors):
    """Build a continuous pan with a recessed floor and a folded lip."""
    pan = bmesh.new()
    profile = (
        (0.222, 0.092, 0.047, (0.25, 0.29, 0.29)),
        (0.231, 0.100, 0.078, (0.40, 0.44, 0.43)),
        (0.231, 0.100, 0.082, (0.58, 0.61, 0.59)),
        (0.222, 0.091, 0.082, (0.58, 0.61, 0.59)),
        (0.214, 0.084, 0.054, (0.22, 0.25, 0.25)),
    )
    rings = [
        [pan.verts.new((x, y, z)) for x, y in ((-w, -d), (w, -d), (w, d), (-w, d))]
        for w, d, z, _ in profile
    ]
    for outer, inner in zip(rings, rings[1:]):
        for i in range(4):
            j = (i + 1) % 4
            pan.faces.new((outer[i], outer[j], inner[j], inner[i]))
    pan.faces.new(rings[0][::-1])
    pan.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(pan, faces=list(pan.faces))
    first_vertex = len(mesh.verts)
    add_part(mesh, colors, pan, profile[0][3])
    mesh.verts.ensure_lookup_table()
    for ring_index, (_, _, _, color) in enumerate(profile):
        for corner in range(4):
            colors[mesh.verts[first_vertex + 4 * ring_index + corner]] = color


def add_tray_pull(mesh, colors):
    """Build a closed sheet-metal loop with a through opening."""
    pull = bmesh.new()
    rings = []
    for half_width, front, back, z in (
        (0.038, -0.144, -0.094, 0.074),
        (0.030, -0.136, -0.108, 0.074),
        (0.030, -0.136, -0.108, 0.081),
        (0.038, -0.144, -0.094, 0.081),
    ):
        w, cut = half_width, 0.004
        outline = (
            (-w + cut, front), (w - cut, front), (w, front + cut), (w, back - cut),
            (w - cut, back), (-w + cut, back), (-w, back - cut), (-w, front + cut),
        )
        rings.append([pull.verts.new((x, y, z)) for x, y in outline])
    for first, second in zip(rings, rings[1:] + rings[:1]):
        for i in range(len(first)):
            j = (i + 1) % len(first)
            pull.faces.new((first[i], first[j], second[j], second[i]))
    bmesh.ops.recalc_face_normals(pull, faces=list(pull.faces))
    add_part(mesh, colors, pull, (0.58, 0.61, 0.59))


def add_ribbed_liner(mesh, colors, x_min, x_max):
    """Extrude the rib profile, leaving a runoff gap around the insert."""
    liner = bmesh.new()
    # The underside seats into the tray floor by 0.2 mm.
    profile = [(-0.075, 0.0538), (-0.075, 0.057)]
    for center in (-0.056, -0.028, 0.0, 0.028, 0.056):
        profile.extend((
            (center - 0.005, 0.057), (center - 0.003, 0.064),
            (center + 0.003, 0.064), (center + 0.005, 0.057),
        ))
    profile.extend(((0.075, 0.057), (0.075, 0.0538)))
    left, right = [
        [liner.verts.new((x, y, z)) for y, z in profile]
        for x in (x_min, x_max)
    ]
    liner.faces.new(left)
    liner.faces.new(right[::-1])
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        liner.faces.new((left[i], right[i], right[j], left[j]))
    bmesh.ops.recalc_face_normals(liner, faces=list(liner.faces))
    add_part(mesh, colors, liner, LINER)


def main(tray_pull=False, eased_rails=False, molded_feet=False, matte_feet=False,
         ribbed_liner=False, split_liner=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    matte_feet = matte_feet or ribbed_liner or split_liner
    molded_feet = molded_feet or matte_feet
    eased_rails = eased_rails or molded_feet

    def box(dimensions, center, color=FRAME):
        add_part(mesh, colors, make_box(*dimensions, center), color)

    def top_rail(dimensions, center):
        rail = make_box(*dimensions, center)
        if eased_rails:
            # Ease only the long upper edges, keeping the tube ends square at the joins.
            edges = [edge for edge in rail.edges if edge.calc_length() > 0.05
                     and all(vertex.co.z > center[2] for vertex in edge.verts)]
            bmesh.ops.bevel(rail, geom=edges, offset=0.002, segments=1, affect='EDGES')
        add_part(mesh, colors, rail, FRAME)

    # Full-width rails sit over the legs and meet the shorter side rails.
    for x in (-0.24, 0.24):
        for y in (-0.115, 0.115):
            box((0.020, 0.020, 0.511), (x, y, 0.2655))
            if molded_feet:
                # The shell overlaps the tube by 4 mm and rests flat at grade.
                foot = make_box(0.024, 0.024, 0.014, (x, y, 0.007))
                bmesh.ops.bevel(foot, geom=list(foot.edges), offset=0.0014,
                                segments=1, affect='EDGES')
                add_part(mesh, colors, foot, FEET)
            else:
                box((0.020, 0.020, 0.010), (x, y, 0.005), FEET)
        top_rail((0.020, 0.210, 0.020), (x, 0, 0.530))
    for y in (-0.115, 0.115):
        top_rail((0.500, 0.020, 0.020), (0, y, 0.530))

    # Three columns by two rows. Offset the divider tops slightly below
    # the perimeter so the top faces do not overlap coplanar at the joins.
    top_rail((0.465, 0.014, 0.014), (0, 0, 0.527))
    for x in (-0.080, 0.080):
        for y in (-0.057, 0.057):
            top_rail((0.014, 0.105, 0.014), (x, y, 0.525))

    for y in (-0.102, 0.102):
        box((0.465, 0.026, 0.014), (0, y, 0.041))
    make_drip_tray(mesh, colors)
    # The tab points toward the guest (Blender -Y, glTF +Z).
    if tray_pull or eased_rails:
        add_tray_pull(mesh, colors)
    else:
        box((0.078, 0.022, 0.007), (0, -0.108, 0.077), (0.58, 0.61, 0.59))

    filename = TRAY_PULL_FILENAME if tray_pull else FILENAME
    if eased_rails:
        filename = EASED_RAILS_FILENAME
    if molded_feet:
        filename = MOLDED_FEET_FILENAME
    finishes = ()
    if matte_feet:
        filename = MATTE_FEET_FILENAME
        finishes = (("MatteRubberFeet", (FEET,), 0.88, 0.0),)
    if ribbed_liner or split_liner:
        # Two inserts let water off both banks of ribs into the exposed tray.
        # The channel joins the front and rear gaps around the rubber.
        spans = ((-0.200, -0.012), (0.012, 0.200)) if split_liner else ((-0.200, 0.200),)
        for x_min, x_max in spans:
            add_ribbed_liner(mesh, colors, x_min, x_max)
        filename = SPLIT_LINER_FILENAME if split_liner else RIBBED_LINER_FILENAME
        finishes = (("MatteRubber", (FEET, LINER), 0.88, 0.0),)
    finalize_and_export(filename, mesh, colors, roughness=0.58,
                        metallic=0.22, illustrative=True, finishes=finishes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--tray-pull", action="store_true")
    variants.add_argument("--eased-rails", action="store_true")
    variants.add_argument("--molded-feet", action="store_true")
    variants.add_argument("--matte-feet", action="store_true")
    variants.add_argument("--ribbed-liner", action="store_true")
    variants.add_argument("--split-liner", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(**vars(args))

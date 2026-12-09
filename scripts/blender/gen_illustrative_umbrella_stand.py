"""Generate one original, unplaced umbrella stand for a generic Seoul entryway.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_umbrella_stand.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-umbrella-stand-illustrative.glb"
FRAME = (0.37, 0.43, 0.42)
FEET = (0.18, 0.19, 0.18)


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


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(dimensions, center, color=FRAME):
        add_part(mesh, colors, make_box(*dimensions, center), color)

    # Full-width rails sit over the legs and meet the shorter side rails.
    for x in (-0.24, 0.24):
        for y in (-0.115, 0.115):
            box((0.020, 0.020, 0.511), (x, y, 0.2655))
            box((0.020, 0.020, 0.010), (x, y, 0.005), FEET)
        box((0.020, 0.210, 0.020), (x, 0, 0.530))
    for y in (-0.115, 0.115):
        box((0.500, 0.020, 0.020), (0, y, 0.530))

    # Three columns by two rows. Offset the divider tops slightly below
    # the perimeter so the top faces do not overlap coplanar at the joins.
    box((0.465, 0.014, 0.014), (0, 0, 0.527))
    for x in (-0.080, 0.080):
        for y in (-0.057, 0.057):
            box((0.014, 0.105, 0.014), (x, y, 0.525))

    for y in (-0.102, 0.102):
        box((0.465, 0.026, 0.014), (0, y, 0.041))
    make_drip_tray(mesh, colors)
    # The tab points toward the guest (Blender -Y, glTF +Z).
    box((0.078, 0.022, 0.007), (0, -0.108, 0.077), (0.58, 0.61, 0.59))

    finalize_and_export(FILENAME, mesh, colors, roughness=0.58,
                        metallic=0.22, illustrative=True)


if __name__ == "__main__":
    main()

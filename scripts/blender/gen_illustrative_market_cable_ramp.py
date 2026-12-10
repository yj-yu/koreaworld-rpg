"""Generate an original, unplaced cable ramp for a fictional Seoul market aisle.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_market_cable_ramp.py
Append `-- --approach-tread` to export the separate tread variant.
"""
import sys
from pathlib import Path

import bmesh
from mathutils.geometry import delaunay_2d_cdt

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export

FILENAME = "seoul-market-cable-ramp-illustrative.glb"
LENGTH = 0.72
LID_SEAT = 0.032


def extrude_section(length, section):
    # Constrain the cap triangulation to the exact outline so it preserves
    # the cable openings and avoids zero-area triangles along tread crests.
    outline = list(range(len(section)))
    points, _, triangles, origins, _, _ = delaunay_2d_cdt(section, [], [outline], 1, 1e-7)
    part = bmesh.new()
    ends = [[part.verts.new((x, y, z)) for y, z in points] for x in (-length / 2, length / 2)]
    for end in ends:
        for triangle in triangles:
            part.faces.new([end[i] for i in triangle])

    left, right = ends
    point_indices = {original[0]: index for index, original in enumerate(origins)}
    rim = [point_indices[index] for index in outline]
    # The triangulator may reorder its output. Rebuild the perimeter from
    # each output vertex's original section index.
    for i, start in enumerate(rim):
        finish = rim[(i + 1) % len(rim)]
        part.faces.new((left[start], left[finish], right[finish], right[start]))
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    return part


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args not in ([], ["--approach-tread"]):
        raise SystemExit("Expected --approach-tread or no arguments")
    clear_scene()
    mesh, colors = bmesh.new(), {}

    tread = []
    filename = FILENAME
    if args:
        # Follow the existing slope with three shallow molded ribs per side.
        # The rubber stays a single closed extrusion, including at each end.
        for center in (0.145, 0.117, 0.089):
            for offset, lift in ((0.005, 0), (0.002, 0.003),
                                 (-0.002, 0.003), (-0.005, 0)):
                y = center + offset
                z = 0.007 + (0.164 - y) * (0.034 - 0.007) / (0.164 - 0.071)
                tread.append((y, z + lift))
        filename = "seoul-market-cable-ramp-illustrative-approach-tread.glb"

    # The two channel recesses run end to end, with a shared floor and divider.
    base = [
        (-0.170, 0), (0.170, 0), (0.170, 0.004), (0.164, 0.007),
        *tread,
        (0.071, 0.034), (0.065, 0.033),
        (0.058, LID_SEAT), (0.048, LID_SEAT), (0.045, 0.008),
        (0.011, 0.008), (0.008, LID_SEAT), (-0.008, LID_SEAT),
        (-0.011, 0.008), (-0.045, 0.008), (-0.048, LID_SEAT),
        (-0.058, LID_SEAT), (-0.065, 0.033), (-0.071, 0.034),
        *((-y, z) for y, z in reversed(tread)),
        (-0.164, 0.007), (-0.170, 0.004),
    ]
    add_part(mesh, colors, extrude_section(LENGTH, base), (0.21, 0.215, 0.21))

    # The lid sits just inside the raised shoulders. Subtle grooves are
    # molded into its top and the chamfer catches light along each seam.
    # Seat the lid slightly into the supports to avoid coincident faces.
    lid = [(-0.060, LID_SEAT - 0.0005), (0.060, LID_SEAT - 0.0005),
           (0.060, 0.036), (0.055, 0.040)]
    for center in (0.033, 0, -0.033):
        lid.extend((
            (center + 0.005, 0.040), (center + 0.002, 0.038),
            (center - 0.002, 0.038), (center - 0.005, 0.040),
        ))
    lid.extend(((-0.055, 0.040), (-0.060, 0.036)))
    part = extrude_section(LENGTH - 0.004, lid)
    add_part(mesh, colors, part, (0.91, 0.66, 0.14))

    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    finalize_and_export(filename, mesh, colors, roughness=0.76,
                        metallic=0, illustrative=True)


if __name__ == "__main__":
    main()

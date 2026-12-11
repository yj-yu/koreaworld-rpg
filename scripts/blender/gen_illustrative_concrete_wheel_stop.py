"""Export an original, unplaced precast concrete wheel stop for a Seoul parking bay.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_concrete_wheel_stop.py
Pass -- --recessed-anchors to export the unplaced anchor-pocket variant.
Pass -- --drainage-relief to export the anchor-pocket variant with a cast-in drain.
Pass -- --masked-paint to export the drain variant with sharp paint edges.
"""

import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_dock_bumper import ring_solid
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-concrete-wheel-stop-illustrative.glb"
ANCHORED_FILENAME = "seoul-concrete-wheel-stop-illustrative-recessed-anchors.glb"
DRAIN_FILENAME = "seoul-concrete-wheel-stop-illustrative-drainage-relief.glb"
MASKED_PAINT_FILENAME = "seoul-concrete-wheel-stop-illustrative-masked-paint.glb"
CONCRETE = (0.54, 0.52, 0.48)
PAINT = (0.94, 0.72, 0.18)


def recess_anchor(mesh, colors, face):
    """Replace one top panel with a chamfered pocket and a seated anchor head."""
    corners = sorted(face.verts, key=lambda vertex: (vertex.co.x, vertex.co.y))
    # Counterclockwise from the lower left in plan.
    corners = [corners[index] for index in (0, 2, 3, 1)]
    center_x = face.calc_center_median().x
    z = corners[0].co.z
    mesh.faces.remove(face)

    profile = (
        (0.021, z, CONCRETE),
        (0.018, z - 0.003, CONCRETE),
        (0.017, z - 0.023, (0.39, 0.37, 0.34)),
        (0.009, z - 0.023, (0.30, 0.31, 0.31)),
        (0.009, z - 0.015, (0.47, 0.48, 0.49)),
        (0.007, z - 0.013, (0.57, 0.58, 0.59)),
    )
    rings = []
    for radius, height, color in profile:
        ring = []
        for side in range(8):
            angle = (side - 3) * pi / 4
            vertex = mesh.verts.new((center_x + radius * cos(angle),
                                     radius * sin(angle), height))
            ring.append(vertex)
            colors[vertex] = color
        rings.append(ring)

    mouth = rings[0]
    for side, corner in enumerate(corners):
        start = 2 * side
        end = (start + 2) % 8
        mesh.faces.new((corner, corners[(side + 1) % 4],
                        mouth[end], mouth[start + 1], mouth[start]))
    for outer, inner in zip(rings, rings[1:]):
        for side in range(8):
            following = (side + 1) % 8
            mesh.faces.new((outer[side], outer[following], inner[following], inner[side]))
    mesh.faces.new(rings[-1])


def masked_paint_color(face):
    # The bands wrap the crown and shoulders. The bearing face stays bare.
    if 0.195 < abs(face.center.x) < 0.274 and face.normal.z >= 0:
        return PAINT
    return None


def main(recessed_anchors=False, drainage_relief=False, masked_paint=False):
    drainage_relief = drainage_relief or masked_paint
    clear_scene()
    # Cross-section in (depth, height), with battered faces and eased shoulders.
    profile = (
        (-0.084, 0.000), (0.084, 0.000), (0.090, 0.008),
        (0.062, 0.095), (0.048, 0.105), (-0.048, 0.105),
        (-0.062, 0.095), (-0.090, 0.008),
    )

    # Chamfer the end faces. The narrow color transitions are on the shell,
    # so the two bands add neither decals nor coplanar surfaces.
    stations = (
        (-0.375, CONCRETE, True),
        (-0.362, CONCRETE, False),
        (-0.277, CONCRETE, False), (-0.274, PAINT, False),
        (-0.195, PAINT, False), (-0.192, CONCRETE, False),
        (0.192, CONCRETE, False), (0.195, PAINT, False),
        (0.274, PAINT, False), (0.277, CONCRETE, False),
        (0.362, CONCRETE, False),
        (0.375, CONCRETE, True),
    )
    if masked_paint:
        # Drop the inner transition rings. The outer rings locate the anchor pockets.
        stations = tuple((x, CONCRETE, end) for x, _, end in stations
                         if abs(x) != 0.192)
    sections = [
        [(x, y * 0.87, 0.010 + z * 0.81) if end else (x, y, z)
         for y, z in profile]
        for x, _, end in stations
    ]
    finish_by_x = {round(x, 5): color for x, color, _ in stations}
    if drainage_relief:
        # A transverse opening across the underside. Drafted cheeks ease
        # the transition from the bearing pads to the 18 mm high soffit.
        relief_profile = (
            (-0.082, 0.018), (0.082, 0.018), (0.084, 0.026),
            *profile[3:7], (-0.084, 0.026),
        )
        relief_sections = []
        for x, section in ((-0.042, profile), (-0.030, relief_profile),
                           (0.030, relief_profile), (0.042, profile)):
            relief_sections.append([(x, y, z) for y, z in section])
            finish_by_x[x] = CONCRETE
        center = len(sections) // 2
        sections[center:center] = relief_sections

    mesh = ring_solid(sections)
    colors = {
        vertex: tuple(channel * (0.74 + 0.26 * vertex.co.z / 0.105)
                      for channel in finish_by_x[round(vertex.co.x, 5)])
        for vertex in mesh.verts
    }
    if recessed_anchors or drainage_relief:
        pockets = [face for face in mesh.faces
                   if all(vertex.co.z > 0.104 for vertex in face.verts)
                   and 0.31 < abs(face.calc_center_median().x) < 0.33]
        for face in pockets:
            recess_anchor(mesh, colors, face)
        bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))

    filename = FILENAME
    if recessed_anchors:
        filename = ANCHORED_FILENAME
    if drainage_relief:
        filename = DRAIN_FILENAME
    if masked_paint:
        filename = MASKED_PAINT_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.89, metallic=0,
                        illustrative=True,
                        face_colors=masked_paint_color if masked_paint else None)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--recessed-anchors", action="store_true")
    variants.add_argument("--drainage-relief", action="store_true")
    variants.add_argument("--masked-paint", action="store_true")
    main(**vars(parser.parse_args(args)))

"""Generate an unplaced Seoul park path lantern in meters.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_park_lantern.py
Pass -- --formed-diffuser to export the recessed, sloped lens variant.
Pass -- --retained-diffuser to add service fasteners to that variant.
Pass -- --drip-edge to export the retained diffuser with an overhanging cap.
Pass -- --satin-housing to export the drip-edge geometry with satin paint.
Pass -- --smooth-base-cover to export the satin fixture with a continuous base shoulder.
Pass -- --opal-diffuser to give the smooth-base fixture a dedicated lens finish.
"""
import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_cyl,
    make_hex_ring,
)

FILENAME = "park-lantern-illustrative-shielded.glb"
FORMED_DIFFUSER_FILENAME = "park-lantern-illustrative-formed-diffuser.glb"
RETAINED_DIFFUSER_FILENAME = "park-lantern-illustrative-retained-diffuser.glb"
DRIP_EDGE_FILENAME = "park-lantern-illustrative-drip-edge.glb"
SATIN_HOUSING_FILENAME = "park-lantern-illustrative-satin-housing.glb"
SMOOTH_BASE_FILENAME = "park-lantern-illustrative-smooth-base-cover.glb"
OPAL_DIFFUSER_FILENAME = "park-lantern-illustrative-opal-diffuser.glb"
COATED_METAL = (0.24, 0.25, 0.26)
RIM = (0.19, 0.20, 0.21)
GASKET = (0.11, 0.12, 0.13)
DIFFUSER = (0.88, 0.85, 0.76)
BASE_PROFILE = (
    # Height, radius and color of the surface leading to the next ring.
    (-0.250, 0.077, RIM),  # Concealed anchor skirt.
    (0.000, 0.077, RIM),
    (0.008, 0.095, COATED_METAL),  # Rolled lower edge of the base cover.
    (0.057, 0.095, COATED_METAL),
    (0.066, 0.091, COATED_METAL),
    (0.135, 0.057, COATED_METAL),
    (0.142, 0.054, GASKET),  # Recess where the cover meets the pole.
    (0.148, 0.054, RIM),
    (0.150, 0.057, COATED_METAL),
)


def add_access_cover(mesh, colors, shaft):
    """Seat a clipped-corner cover on the path-facing facet of the taper."""
    shaft.normal_update()
    face = min(shaft.faces, key=lambda side: side.normal.y)
    bottom_left, bottom_right, top_left, top_right = sorted(
        (vert.co for vert in face.verts), key=lambda point: (point.z, point.x)
    )
    tangent = (bottom_right - bottom_left).normalized()
    bottom = (bottom_left + bottom_right) / 2
    top = (top_left + top_right) / 2
    outward = face.normal.copy()

    def cover_point(across, up, offset):
        height_fraction = (0.43 + up - bottom.z) / (top.z - bottom.z)
        return bottom.lerp(top, height_fraction) + tangent * across + outward * offset

    def ring(part, width, height, offset):
        half_width, half_height = width / 2, height / 2
        clip = 0.005
        outline = (
            (-half_width + clip, -half_height), (half_width - clip, -half_height),
            (half_width, -half_height + clip), (half_width, half_height - clip),
            (half_width - clip, half_height), (-half_width + clip, half_height),
            (-half_width, half_height - clip), (-half_width, -half_height + clip),
        )
        return [part.verts.new(cover_point(across, up, offset)) for across, up in outline]

    edge = bmesh.new()
    # Sink the back edge slightly into the shaft so the cover seats cleanly.
    lower = ring(edge, 0.026, 0.130, -0.001)
    upper = ring(edge, 0.022, 0.126, 0.003)
    for i in range(len(lower)):
        next_i = (i + 1) % len(lower)
        edge.faces.new((lower[i], lower[next_i], upper[next_i], upper[i]))
    add_part(mesh, colors, edge, GASKET)

    panel = bmesh.new()
    panel.faces.new(ring(panel, 0.022, 0.126, 0.003))
    add_part(mesh, colors, panel, (0.29, 0.30, 0.31))

    # Low hex heads seat into the cover and face along the shaft taper.
    rotation = Vector((0, 0, 1)).rotation_difference(outward).to_matrix()
    for up in (-0.046, 0.046):
        head = make_cyl(0.0045, 0.0035, 0.0022, 6,
                        cover_point(0, up, 0.0039), rot=rotation, cap_bot=False)
        add_part(mesh, colors, head, (0.48, 0.49, 0.50))


def make_diffuser(formed):
    outer_radius, inner_radius = 0.181, 0.058
    underside = 2.665
    diffuser = make_hex_ring(outer_radius, outer_radius, underside, 2.680,
                             cap_bot=True, hollow_inner=inner_radius)
    if formed:
        # Raise the perimeter behind the retaining lip. Keep the inner edge
        # seated at the hub so the molded face slopes down toward the shaft.
        for vertex in diffuser.verts:
            if (abs(vertex.co.z - underside) < 1e-5
                    and vertex.co.xy.length > (outer_radius + inner_radius) / 2):
                vertex.co.z += 0.010
        diffuser.normal_update()
    return diffuser


def add_retaining_fasteners(mesh, colors):
    # Center each head on the flat underside of every other hexagonal facet.
    radius = (0.164 + 0.185) / 2 * cos(pi / 6)
    downward = Vector((0, 0, 1)).rotation_difference(Vector((0, 0, -1))).to_matrix()
    for angle in (pi / 6, 5 * pi / 6, 3 * pi / 2):
        # The upper millimeter embeds in the ring. The smaller end faces down.
        head = make_cyl(0.005, 0.0038, 0.004, 6,
                        (radius * cos(angle), radius * sin(angle), 2.659),
                        rot=downward, cap_bot=False)
        add_part(mesh, colors, head, (0.43, 0.44, 0.45))


def main(formed_diffuser=False, retained_diffuser=False, drip_edge=False,
         satin_housing=False, smooth_base_cover=False, opal_diffuser=False):
    smooth_base_cover = smooth_base_cover or opal_diffuser
    satin_housing = satin_housing or smooth_base_cover
    drip_edge = drip_edge or satin_housing
    retained_diffuser = retained_diffuser or drip_edge
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Ground datum at Z=0 in Blender. The post meets the housing at the center.
    for (bottom, lower_radius, color), (top, upper_radius, _) in zip(
        BASE_PROFILE, BASE_PROFILE[1:]
    ):
        section = make_cyl(lower_radius, upper_radius, top - bottom, 12,
                           (0, 0, (top + bottom) / 2), cap=False)
        add_part(mesh, colors, section, color, smooth=True)
    if smooth_base_cover:
        # Join the shoulder's two bevel boundaries so the satin highlight
        # flows over the cover. The lower lip and gasket keep their hard edges.
        shoulder = [vertex for vertex in mesh.verts
                    if any(abs(vertex.co.z - height) < 1e-6 for height in (0.057, 0.066))]
        bmesh.ops.remove_doubles(mesh, verts=shoulder, dist=1e-6)
    shaft = make_cyl(0.057, 0.038, 2.39, 12, (0, 0, 1.345), cap=False)
    add_access_cover(mesh, colors, shaft)
    add_part(mesh, colors, shaft, COATED_METAL, smooth=True)
    add_part(mesh, colors, make_cyl(0.038, 0.052, 0.18, 12, (0, 0, 2.63), cap=False),
             COATED_METAL, smooth=True)

    # The opaque skirt hangs 45 mm below the annular diffuser. Its inner wall
    # obscures the pale surface at grazing angles while leaving it visible below.
    # Break the exposed lower edge with a narrow chamfer. The inward return
    # surrounds the recessed diffuser assembly.
    add_part(mesh, colors, make_hex_ring(0.206, 0.211, 2.620, 2.626,
                                         cap_bot=True, hollow_inner=0.184), COATED_METAL)
    add_part(mesh, colors, make_hex_ring(0.211, 0.225, 2.626, 2.710,
                                         cap_top=False, hollow_inner=0.184), RIM)
    # Recess the cap-to-skirt joint. The cap lip shades the gasket and its
    # sloped return catches light along the otherwise broad, matte housing.
    add_part(mesh, colors, make_hex_ring(0.225, 0.211, 2.710, 2.714, cap_top=False),
             RIM)
    add_part(mesh, colors, make_hex_ring(0.211, 0.211, 2.714, 2.720, cap_top=False),
             GASKET)
    cap_return = ((0.211, 2.720), (0.222, 2.724))
    if drip_edge:
        # An underside step lets runoff release outside the recessed joint.
        # Keep the cap inside the widest point of the existing skirt.
        cap_return = (
            (0.211, 2.720), (0.216, 2.720), (0.216, 2.716),
            (0.222, 2.716), (0.225, 2.720), (0.222, 2.724),
        )
    for (radius_a, height_a), (radius_b, height_b) in zip(cap_return, cap_return[1:]):
        add_part(mesh, colors, make_hex_ring(radius_a, radius_b, height_a, height_b,
                                             cap_top=False), COATED_METAL)
    # A shallow bevel lets the painted crown catch a narrow highlight between
    # the sloped housing and the flat top. Only the upper ring closes the cap.
    add_part(mesh, colors, make_hex_ring(0.222, 0.181, 2.724, 2.785, cap_top=False),
             COATED_METAL)
    add_part(mesh, colors, make_hex_ring(0.181, 0.171, 2.785, 2.790),
             COATED_METAL)
    # The dark retaining lip bridges the shield wall and overlaps the
    # diffuser edge. Its underside sits 5 mm below the frosted face.
    add_part(mesh, colors, make_hex_ring(0.185, 0.185, 2.660, 2.667,
                                         cap_bot=True, hollow_inner=0.164), GASKET)
    if retained_diffuser:
        add_retaining_fasteners(mesh, colors)
    add_part(mesh, colors, make_diffuser(formed_diffuser or retained_diffuser), DIFFUSER)
    add_part(mesh, colors, make_hex_ring(0.059, 0.059, 2.663, 2.708,
                                         cap_bot=True, hollow_inner=0.039), COATED_METAL)

    filename = FORMED_DIFFUSER_FILENAME if formed_diffuser else FILENAME
    if retained_diffuser:
        filename = RETAINED_DIFFUSER_FILENAME
    if drip_edge:
        filename = DRIP_EDGE_FILENAME
    finishes = ()
    if satin_housing:
        # Satin powder coat catches a tighter highlight than the frosted lens
        # and rubber seals. The paint itself is a dielectric.
        filename = SATIN_HOUSING_FILENAME
        finishes = (("SatinPowderCoat", (COATED_METAL, RIM), 0.38, 0.0),)
    if smooth_base_cover:
        filename = SMOOTH_BASE_FILENAME
    if opal_diffuser:
        # Give the molded lens a soft reflection while the retaining gasket
        # keeps the rough default finish. Both remain opaque and unlit.
        filename = OPAL_DIFFUSER_FILENAME
        finishes += (("OpalDiffuser", (DIFFUSER,), 0.48, 0.0),)
    finalize_and_export(filename, mesh, colors, roughness=0.82, metallic=0.0,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--formed-diffuser", action="store_true")
    variant.add_argument("--retained-diffuser", action="store_true")
    variant.add_argument("--drip-edge", action="store_true")
    variant.add_argument("--satin-housing", action="store_true")
    variant.add_argument("--smooth-base-cover", action="store_true")
    variant.add_argument("--opal-diffuser", action="store_true")
    options = parser.parse_args(args)
    main(formed_diffuser=options.formed_diffuser,
         retained_diffuser=options.retained_diffuser,
         drip_edge=options.drip_edge, satin_housing=options.satin_housing,
         smooth_base_cover=options.smooth_base_cover, opal_diffuser=options.opal_diffuser)

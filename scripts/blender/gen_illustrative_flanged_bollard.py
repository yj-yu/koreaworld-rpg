"""Export an original, unplaced Seoul utility-entry bollard in Blender.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_flanged_bollard.py
Pass -- --blockout /tmp/bollard-before.glb to export the comparison model.
Pass -- --round-washers to export the separate round-washer variant.
Pass -- --cap-seam to export the round-washer variant with a fitted cap.
Pass -- --weld-fillet to export the fitted-cap variant with a rounded base weld.
Pass -- --matte-coat to export the rounded-weld variant with matte powder coat.
Pass -- --formed-cap to export the matte variant with a rounded cap shoulder.
Pass -- --beveled-washers to export the formed-cap variant with eased washer rims.
Pass -- --raised-band to export the beveled-washer variant with an applied band.
Pass -- --smooth-washers to smooth the raised-band variant's washer rims.
Pass -- --thin-band to export the smooth-washer variant with a thin applied band.
"""
import argparse
import math
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, srgb_to_linear

CAP_SHOULDER_ANGLES = (0, 30, 60, 90)
FILENAME = "seoul-bollard-illustrative-flanged.glb"
WASHER_FILENAME = "seoul-bollard-illustrative-round-washers.glb"
CAP_SEAM_FILENAME = "seoul-bollard-illustrative-cap-seam.glb"
WELD_FILLET_FILENAME = "seoul-bollard-illustrative-weld-fillet.glb"
MATTE_COAT_FILENAME = "seoul-bollard-illustrative-matte-coat.glb"
FORMED_CAP_FILENAME = "seoul-bollard-illustrative-formed-cap.glb"
BEVELED_WASHERS_FILENAME = "seoul-bollard-illustrative-beveled-washers.glb"
RAISED_BAND_FILENAME = "seoul-bollard-illustrative-raised-band.glb"
SMOOTH_WASHERS_FILENAME = "seoul-bollard-illustrative-smooth-washers.glb"
THIN_BAND_FILENAME = "seoul-bollard-illustrative-thin-band.glb"
COAT, BAND, STEEL = range(3)
FINISHES = (
    ("Charcoal powder coat", (0.24, 0.26, 0.27), 0.47, 0.12),
    ("Amber visibility band", (0.92, 0.62, 0.16), 0.33, 0.0),
    ("Satin anchor steel", (0.58, 0.60, 0.61), 0.42, 0.72),
)


def clipped_square(half_width, clip):
    h = half_width
    a = h - clip
    return ((h, -a), (h, a), (a, h), (-a, h),
            (-h, a), (-h, -a), (-a, -h), (a, -h))


def add_shell(vertices, faces, finishes, rings):
    """Join counterclockwise loops and close both ends with outward faces."""
    start = len(vertices)
    sides = len(rings[0][0])
    for outline, height, _ in rings:
        vertices.extend((x, y, height) for x, y in outline)
    faces.append(tuple(reversed(range(start, start + sides))))
    finishes.append(rings[0][2])
    for _, _, finish in rings[:-1]:
        for side in range(sides):
            following = (side + 1) % sides
            faces.append((start + side, start + following,
                          start + sides + following, start + sides + side))
            finishes.append(finish)
        start += sides
    faces.append(tuple(range(start, start + sides)))
    finishes.append(rings[-1][2])


def shade_cap_shoulder(mesh, rings, normals):
    sides = len(rings[0][0])
    first_ring = len(rings) - len(CAP_SHOULDER_ANGLES)
    first_face = 1 + first_ring * sides  # The bottom cap precedes the wall quads.
    end_face = 1 + (len(rings) - 1) * sides
    for face_index in range(first_face, end_face):
        face = mesh.polygons[face_index]
        face.use_smooth = True
        nx, ny, _ = face.normal
        horizontal = math.hypot(nx, ny)
        # Follow the quarter-round in elevation while keeping each clipped
        # side's own horizontal normal. This preserves the square cap's corners.
        for loop_index in face.loop_indices:
            ring_index = mesh.loops[loop_index].vertex_index // sides
            angle = math.radians(CAP_SHOULDER_ANGLES[ring_index - first_ring])
            reach = math.cos(angle) / horizontal
            normals[loop_index] = (nx * reach, ny * reach, math.sin(angle))


def shade_washer_rim(mesh, first_face, rings, x, y, normals):
    sides = len(rings[0][0])
    # Smooth each of the two outer strips around the axis. Keep the
    # transitions to the chamfer and washer top crisp in cross-section.
    for strip, (lower, upper) in enumerate(zip(rings[:2], rings[1:3])):
        lower_outline, lower_z, _ = lower
        upper_outline, upper_z, _ = upper
        rise = upper_z - lower_z
        inset = lower_outline[0][0] - upper_outline[0][0]
        length = math.hypot(rise, inset)
        start = first_face + 1 + strip * sides
        for polygon in mesh.polygons[start:start + sides]:
            polygon.use_smooth = True
            for loop_index in polygon.loop_indices:
                px, py, _ = mesh.vertices[mesh.loops[loop_index].vertex_index].co
                dx, dy = px - x, py - y
                reach = rise / (length * math.hypot(dx, dy))
                normals[loop_index] = (dx * reach, dy * reach, inset / length)


def anchor_rings(x, y, round_washers, beveled_washers):
    # Split each hex edge at its midpoint to match the washer's 12 points
    # while keeping a single closed shell and six flat bolt-head facets.
    sides = 12 if round_washers else 6
    rings = []
    profile = (
        (0.014, 0.019, True), (0.014, 0.023, True),
        (0.010, 0.023, False), (0.010, 0.030, False), (0.008, 0.032, False),
    )
    if beveled_washers:
        # Ease the exposed upper rim while leaving the bearing face seated
        # in the plate and the hex head at its original elevation.
        profile = (profile[0], (0.014, 0.0215, True), (0.0125, 0.023, True)) + profile[2:]
    for radius, z, washer in profile:
        outline = []
        for index in range(sides):
            angle = math.tau * index / sides
            split_hex_edge = round_washers and not washer and index % 2 == 1
            reach = radius * math.cos(math.pi / 6) if split_hex_edge else radius
            outline.append((x + reach * math.cos(angle), y + reach * math.sin(angle)))
        rings.append((outline, z, STEEL))
    return rings


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--blockout", type=Path)
    variant.add_argument("--round-washers", action="store_true")
    variant.add_argument("--cap-seam", action="store_true")
    variant.add_argument("--weld-fillet", action="store_true")
    variant.add_argument("--matte-coat", action="store_true")
    variant.add_argument("--formed-cap", action="store_true")
    variant.add_argument("--beveled-washers", action="store_true")
    variant.add_argument("--raised-band", action="store_true")
    variant.add_argument("--smooth-washers", action="store_true")
    variant.add_argument("--thin-band", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    smooth_washers = args.smooth_washers or args.thin_band
    raised_band = args.raised_band or smooth_washers
    beveled_washers = args.beveled_washers or raised_band
    formed_cap = args.formed_cap or beveled_washers
    matte_coat = args.matte_coat or formed_cap
    rounded_weld = args.weld_fillet or matte_coat
    fitted_cap = args.cap_seam or rounded_weld
    round_washers = args.round_washers or fitted_cap

    if args.blockout:
        profile = (
            (0.110, 0.0, COAT), (0.110, 0.020, COAT),
            (0.060, 0.020, COAT), (0.060, 0.652, BAND),
            (0.060, 0.696, COAT), (0.060, 0.790, COAT),
        )
        rings = [(((-h, -h), (h, -h), (h, h), (-h, h)), z, finish)
                 for h, z, finish in profile]
    else:
        # Half-width, corner clip and height in meters, then the material
        # for the wall up to the next loop. The flange and post share a shell.
        profile = (
            (0.110, 0.012, 0.000, COAT),
            (0.110, 0.012, 0.016, COAT),
            (0.106, 0.011, 0.020, COAT),
            (0.066, 0.011, 0.020, COAT),
            (0.060, 0.008, 0.026, COAT),
            (0.060, 0.008, 0.648, COAT),
            (0.058, 0.007, 0.652, BAND),
            (0.058, 0.007, 0.696, COAT),
            (0.060, 0.008, 0.700, COAT),
            (0.060, 0.008, 0.782, COAT),
            (0.052, 0.006, 0.790, COAT),
        )
        if raised_band:
            # Approximate adhered tape with a shallow lift and short edge ramps.
            reach = 0.0606 if args.thin_band else 0.0625
            edge_rise = 0.0005 if args.thin_band else 0.002
            # The strip follows the clipped corners. Its tapered edges join
            # the post directly, so the band needs no overlay or extra faces.
            profile = profile[:5] + (
                (0.0600, 0.008, 0.652 - edge_rise, BAND),
                (reach, 0.008, 0.652, BAND),
                (reach, 0.008, 0.696, BAND),
                (0.0600, 0.008, 0.696 + edge_rise, COAT),
            ) + profile[9:]
        if rounded_weld:
            # Round the weld crown between its toes on the plate and post.
            # The bead shares the coated shell, so no surfaces overlap here.
            profile = profile[:4] + (
                (0.065, 0.010, 0.023, COAT),
                (0.062, 0.009, 0.0255, COAT),
            ) + profile[4:]
        if fitted_cap:
            # A shallow joint under the fitted cap, formed in the same shell
            # so the lips catch light without adding a material or overlay.
            profile = profile[:-2] + (
                (0.060, 0.008, 0.759, COAT),
                (0.057, 0.007, 0.761, COAT),
                (0.057, 0.007, 0.765, COAT),
                (0.060, 0.008, 0.767, COAT),
            ) + profile[-2:]
        if formed_cap:
            # A quarter-round shoulder joins the vertical cap to its flat
            # top. Keep the tangency endpoints and add two meridian samples.
            radius = 0.008
            shoulder = []
            for degrees in CAP_SHOULDER_ANGLES[1:-1]:
                angle = math.radians(degrees)
                reach = math.cos(angle)
                shoulder.append((0.052 + radius * reach, 0.006 + 0.002 * reach,
                                 0.782 + radius * math.sin(angle), COAT))
            profile = profile[:-1] + tuple(shoulder) + profile[-1:]
        rings = [(clipped_square(h, clip), z, finish) for h, clip, z, finish in profile]

    vertices, faces, finishes = [], [], []
    washers = []
    add_shell(vertices, faces, finishes, rings)
    if not args.blockout:
        for x, y in ((-0.083, -0.083), (-0.083, 0.083), (0.083, -0.083), (0.083, 0.083)):
            anchor = anchor_rings(x, y, round_washers, beveled_washers)
            if smooth_washers:
                washers.append((len(faces), anchor, x, y))
            add_shell(vertices, faces, finishes, anchor)

    mesh = bpy.data.meshes.new("Flanged bollard")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for finish, (name, color, roughness, metallic) in enumerate(FINISHES):
        if matte_coat and finish == COAT:
            # Treat the opaque coating as a dielectric over the steel post.
            roughness, metallic = 0.68, 0.0
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (*map(srgb_to_linear, color), 1.0)
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
        mesh.materials.append(material)
    for polygon, finish in zip(mesh.polygons, finishes):
        polygon.material_index = finish
    if formed_cap:
        normals = [(0.0, 0.0, 0.0)] * len(mesh.loops)
        shade_cap_shoulder(mesh, rings, normals)
        for first_face, anchor, x, y in washers:
            shade_washer_rim(mesh, first_face, anchor, x, y, normals)
        mesh.normals_split_custom_set(normals)

    bollard = bpy.data.objects.new("Illustrative flanged bollard", mesh)
    bpy.context.collection.objects.link(bollard)
    bollard["illustrative"] = True
    bollard["placement"] = "unplaced"
    bollard.select_set(True)
    filename = WASHER_FILENAME if round_washers else FILENAME
    if args.cap_seam:
        filename = CAP_SEAM_FILENAME
    if args.weld_fillet:
        filename = WELD_FILLET_FILENAME
    if args.matte_coat:
        filename = MATTE_COAT_FILENAME
    if args.formed_cap:
        filename = FORMED_CAP_FILENAME
    if args.beveled_washers:
        filename = BEVELED_WASHERS_FILENAME
    if args.raised_band:
        filename = RAISED_BAND_FILENAME
    if args.smooth_washers:
        filename = SMOOTH_WASHERS_FILENAME
    if args.thin_band:
        filename = THIN_BAND_FILENAME
    bpy.ops.export_scene.gltf(
        filepath=str(args.blockout or Path(OUT_DIR) / filename),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_texcoords=False,
        export_extras=True,
        export_animations=False,
    )


if __name__ == "__main__":
    main()

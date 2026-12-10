"""Generate an illustrative, unplaced Seoul sidewalk railing module.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_pedestrian_railing.py
Append `-- --capped-sleeves` to export the standalone detail variant.
Append `-- --foot-gaskets` to export the pavement-contact variant.
Append `-- --sloped-post-caps` to export the sloped-cap variant.
Append `-- --visibility-inserts` to export the higher-contrast insert variant.
Append `-- --rounded-pickets` to export the rounded pickets with lower weld fillets.
Append `-- --upper-welds` to export the rounded pickets with fillets at both rails.
Append `-- --formed-foot-covers` to export the formed post foot covers.
Append `-- --radiused-posts` to export formed foot covers with radiused posts.
Append `-- --radiused-handrail` to round the handrail corners on that variant.
Append `-- --radiused-sleeves` to round its rail-to-post sleeve corners.
Append `-- --matte-powder-coat` to export the matte finish on that variant.
Append `-- --stainless-fasteners` to distinguish the sleeve hardware from the paint.
Append `-- --stainless-cap-nuts` to finish the rear of those bolted joints.
Append `-- --recessed-visibility-inserts` to recess the pale inserts inside their rims.
Append `-- --rounded-visibility-inserts` to round the recessed housings and lenses.
Append `-- --satin-visibility-inserts` to give the rounded lenses a separate finish.
Append `-- --shaded-lower-channel` to deepen the lower rail's channel shading.
Append `-- --softened-picket-corners` to ease the exposed vertical picket corners.
Append `-- --smooth-picket-normals` for continuous shading across those corners.
"""
import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-pedestrian-railing-illustrative.glb"
CAPPED_FILENAME = "seoul-pedestrian-railing-illustrative-capped-sleeves.glb"
GASKET_FILENAME = "seoul-pedestrian-railing-illustrative-foot-gaskets.glb"
SLOPED_CAP_FILENAME = "seoul-pedestrian-railing-illustrative-sloped-post-caps.glb"
VISIBILITY_FILENAME = "seoul-pedestrian-railing-illustrative-visibility-inserts.glb"
ROUNDED_PICKETS_FILENAME = "seoul-pedestrian-railing-illustrative-rounded-pickets.glb"
UPPER_WELDS_FILENAME = "seoul-pedestrian-railing-illustrative-upper-welds.glb"
FORMED_COVERS_FILENAME = "seoul-pedestrian-railing-illustrative-formed-foot-covers.glb"
RADIUSED_POSTS_FILENAME = "seoul-pedestrian-railing-illustrative-radiused-posts.glb"
RADIUSED_HANDRAIL_FILENAME = "seoul-pedestrian-railing-illustrative-radiused-handrail.glb"
RADIUSED_SLEEVES_FILENAME = "seoul-pedestrian-railing-illustrative-radiused-sleeves.glb"
MATTE_POWDER_COAT_FILENAME = "seoul-pedestrian-railing-illustrative-matte-powder-coat.glb"
STAINLESS_FASTENERS_FILENAME = "seoul-pedestrian-railing-illustrative-stainless-fasteners.glb"
STAINLESS_CAP_NUTS_FILENAME = "seoul-pedestrian-railing-illustrative-stainless-cap-nuts.glb"
RECESSED_INSERTS_FILENAME = "seoul-pedestrian-railing-illustrative-recessed-inserts.glb"
ROUNDED_INSERTS_FILENAME = "seoul-pedestrian-railing-illustrative-rounded-inserts.glb"
SATIN_INSERTS_FILENAME = "seoul-pedestrian-railing-illustrative-satin-inserts.glb"
SHADED_CHANNEL_FILENAME = "seoul-pedestrian-railing-illustrative-shaded-lower-channel.glb"
SOFTENED_PICKETS_FILENAME = "seoul-pedestrian-railing-illustrative-softened-picket-corners.glb"
SMOOTH_PICKETS_FILENAME = "seoul-pedestrian-railing-illustrative-smooth-picket-normals.glb"
POST_SPACING = 0.96
POST_WIDTH = 0.068
POST = (0.25, 0.26, 0.27)
RAIL = (0.29, 0.30, 0.31)
GROOVE = (0.23, 0.24, 0.25)
LOWER_RAIL_CENTER = 0.232
LOWER_RAIL_TOP = LOWER_RAIL_CENTER + 0.017
HANDRAIL = (0.43, 0.44, 0.45)
HANDRAIL_CENTER = 0.875
HANDRAIL_HEIGHT = 0.048
HANDRAIL_UNDERSIDE = HANDRAIL_CENTER - HANDRAIL_HEIGHT / 2
FITTING = (0.22, 0.23, 0.24)
FASTENER = (0.40, 0.41, 0.42)
WASHER = (0.34, 0.35, 0.36)
VISIBILITY_TAB = (0.78, 0.74, 0.57)
GASKET = (0.105, 0.11, 0.115)


def add_box(mesh, colors, size, center, color, bevel=0, axis=None, *,
            top_scale=1.0, bevel_segments=1, smooth_sides=False, bevel_profile=0.0,
            side_normals=None):
    part = make_box(*size, center)
    if top_scale != 1.0:
        for vertex in part.verts:
            if vertex.co.z > center[2]:
                for horizontal_axis in (0, 1):
                    origin = center[horizontal_axis]
                    vertex.co[horizontal_axis] = origin + (
                        vertex.co[horizontal_axis] - origin
                    ) * top_scale
    if bevel:
        edges = [edge for edge in part.edges
                 if axis is None or abs(edge.verts[0].co[axis] - edge.verts[1].co[axis]) > 0.001]
        bmesh.ops.bevel(part, geom=edges, offset=bevel, segments=bevel_segments,
                        profile=bevel_profile, affect='EDGES')
    face_count = len(part.faces)
    first_vertex = len(mesh.verts)
    add_part(mesh, colors, part, color, smooth=smooth_sides or side_normals is not None)
    if side_normals is not None:
        # For vertical radiused corners, use the radial normal from the
        # inset rectangle. At each tangent it matches the flat wall normal.
        half_x, half_y = size[0] / 2 - bevel, size[1] / 2 - bevel
        mesh.verts.ensure_lookup_table()
        for index in range(first_vertex, len(mesh.verts)):
            vertex = mesh.verts[index]
            x, y = vertex.co.x - center[0], vertex.co.y - center[1]
            normal = (x - max(-half_x, min(half_x, x)), y - max(-half_y, min(half_y, y)), 0)
            length = (normal[0] ** 2 + normal[1] ** 2) ** 0.5
            side_normals[vertex] = (normal[0] / length, normal[1] / length, 0)
    if smooth_sides or side_normals is not None:
        # Keep the end caps out of the normal fan of the rounded sides.
        for face in list(mesh.faces)[-face_count:]:
            if all(vertex.co.z == face.verts[0].co.z for vertex in face.verts):
                face.smooth = False


def add_visibility_tab(mesh, colors, x, side, wider_insert=False):
    # The housing seats into either face of the end post. The pale insert
    # overlaps the housing so there is no visible air gap at either join.
    face_y = POST_WIDTH / 2
    height = 0.765
    housing_size = (0.058, 0.006, 0.086) if wider_insert else (0.046, 0.006, 0.070)
    insert_size = (0.046, 0.0016, 0.072) if wider_insert else (0.036, 0.0016, 0.060)
    housing_color = GASKET if wider_insert else FITTING
    insert_color = (0.89, 0.88, 0.82) if wider_insert else VISIBILITY_TAB
    add_box(mesh, colors, housing_size, (x, side * (face_y + 0.002), height),
            housing_color, 0.0015, axis=1)
    add_box(mesh, colors, insert_size, (x, side * (face_y + 0.0054), height),
            insert_color, 0.002, axis=1)


def add_recessed_visibility_tab(mesh, colors, x, side, *, rounded=False):
    height = 0.765
    part = bmesh.new()
    # Trace the buried skirt, sloped outer shoulder, rim and inset wall.
    def make_ring(part, half_width, half_height, projection, radius):
        corners = ((1, 1), (-1, 1), (-1, -1), (1, -1))
        if not rounded:
            return [
                part.verts.new((x + sx * half_width, side * (POST_WIDTH / 2 + projection),
                                height + sz * half_height))
                for sx, sz in (corners[2], corners[3], corners[0], corners[1])
            ]
        ring = []
        for corner, (sx, sz) in enumerate(corners):
            center_x = x + sx * (half_width - radius)
            center_z = height + sz * (half_height - radius)
            for step in range(3):
                angle = (corner + step / 2) * pi / 2
                ring.append(part.verts.new((center_x + radius * cos(angle),
                                            side * (POST_WIDTH / 2 + projection),
                                            center_z + radius * sin(angle))))
        return ring

    def add_walls(part, rings):
        for outer, inner in zip(rings, rings[1:]):
            for index in range(len(outer)):
                following = (index + 1) % len(outer)
                face = (outer[index], outer[following], inner[following], inner[index])
                part.faces.new(face if side == -1 else reversed(face))

    rings = [make_ring(part, *profile) for profile in (
        (0.023, 0.035, -0.001, 0.006),
        (0.023, 0.035, 0.003, 0.006),
        (0.021, 0.033, 0.0062, 0.004),
        (0.018, 0.030, 0.0062, 0.001),
        (0.018, 0.030, 0.002, 0.001),
    )]
    add_walls(part, rings)
    add_part(mesh, colors, part, FITTING)

    # Keep the pale face 2 mm below the lip. Its perimeter overlaps the
    # inside wall by 0.5 mm and follows the same rounded corner centers.
    if rounded:
        lens = bmesh.new()
        back, front = (make_ring(lens, 0.0185, 0.0305, depth, 0.0015)
                       for depth in (0.0022, 0.0042))
        add_walls(lens, (back, front))
        lens.faces.new(front if side == -1 else reversed(front))
        lens.faces.new(reversed(back) if side == -1 else back)
        add_part(mesh, colors, lens, VISIBILITY_TAB)
    else:
        add_box(mesh, colors, (0.037, 0.002, 0.061),
                (x, side * (POST_WIDTH / 2 + 0.0032), height), VISIBILITY_TAB)


def add_lower_rail(mesh, colors, length, center, *, shade_groove=False):
    # Profile in millimetres, tracing one face from bottom to top.
    # The 2.5 mm recess runs through the sleeves, which conceal both ends.
    face = [(16.5, -17), (19.5, -14), (19.5, -4), (17, -2),
            (17, 2), (19.5, 4), (19.5, 14), (16.5, 17)]
    profile = face + [(-depth, height) for depth, height in reversed(face)]
    part = bmesh.new()
    ends = [
        [part.verts.new((x, depth / 1000, LOWER_RAIL_CENTER + height / 1000))
         for depth, height in profile]
        for x in (center - length / 2, center + length / 2)
    ]
    left, right = ends
    part.faces.new(left[::-1])
    part.faces.new(right)
    for index in range(len(profile)):
        following = (index + 1) % len(profile)
        part.faces.new((left[index], left[following], right[following], right[index]))
    add_part(mesh, colors, part, RAIL)
    if shade_groove:
        # Add restrained contact shading at the bottom of the recessed channel.
        for vertex in list(colors)[-2 * len(profile):]:
            if abs(vertex.co.y) < 0.018 and abs(vertex.co.z - LOWER_RAIL_CENTER) < 0.003:
                colors[vertex] = GROOVE


def add_picket_weld(mesh, colors, x, rail_face, direction):
    # A shallow powder-coated fillet seats inside both the rail and picket.
    # Its hidden ends can stay open because they are buried in those parts.
    part = bmesh.new()
    rings = []
    for height, half_x, half_y in ((-0.001, 0.014, 0.0155), (0.004, 0.010, 0.0115)):
        corner = 0.004
        outline = (
            (half_x - corner, -half_y), (half_x, -half_y + corner),
            (half_x, half_y - corner), (half_x - corner, half_y),
            (-half_x + corner, half_y), (-half_x, half_y - corner),
            (-half_x, -half_y + corner), (-half_x + corner, -half_y),
        )
        rings.append([part.verts.new((x + dx, y, rail_face + direction * height))
                      for dx, y in outline])
    rail_ring, picket_ring = rings
    for index in range(len(rail_ring)):
        following = (index + 1) % len(rail_ring)
        face = (rail_ring[index], rail_ring[following],
                picket_ring[following], picket_ring[index])
        part.faces.new(face if direction > 0 else reversed(face))
    add_part(mesh, colors, part, POST, smooth=True)


def add_sleeve_fastener(mesh, colors, x, height, sleeve_width, rotation):
    face_y = -sleeve_width / 2
    # Seat the washer into the sleeve, with its face behind the wrench flats.
    washer = make_cyl(0.010, 0.010, 0.0018, 12, (x, face_y - 0.0005, height),
                      rot=rotation, cap_bot=False)
    add_part(mesh, colors, washer, WASHER)

    # A small chamfer leaves the hex flats visible and catches grazing light.
    head = make_cyl(0.008, 0.008, 0.004, 6, (x, face_y - 0.003, height),
                    rot=rotation, cap_bot=False)
    face_edges = [edge for edge in head.edges
                  if all(vertex.co.y < face_y - 0.0049 for vertex in edge.verts)]
    bmesh.ops.bevel(head, geom=face_edges, offset=0.0008, segments=1, affect='EDGES')
    add_part(mesh, colors, head, FASTENER)


def add_sleeve_cap_nut(mesh, colors, x, height, sleeve_width, rotation):
    face_y = sleeve_width / 2
    # Seat the washer and hex base slightly into their mating surfaces.
    washer = make_cyl(0.010, 0.010, 0.002, 8, (x, face_y + 0.0006, height),
                      rot=rotation, cap_bot=False)
    add_part(mesh, colors, washer, WASHER)
    hex_base = make_cyl(0.008, 0.008, 0.004, 6, (x, face_y + 0.0034, height),
                        rot=rotation, cap_bot=False)
    add_part(mesh, colors, hex_base, FASTENER)

    # The domed end leaves the wrench flats exposed and closes over the bolt.
    dome = make_cyl(0.0062, 0.0045, 0.0048, 8, (x, face_y + 0.0075, height),
                    rot=rotation, cap_bot=False)
    rim = [edge for edge in dome.edges
           if all(vertex.co.y > face_y + 0.0098 for vertex in edge.verts)]
    bmesh.ops.bevel(dome, geom=rim, offset=0.002, segments=1, affect='EDGES')
    add_part(mesh, colors, dome, FASTENER)


def add_sloped_post_cap(mesh, colors, x):
    # A slip-over skirt retains the cap seam. The four broad slopes lead
    # from a small raised top to the overhanging edge.
    part = bmesh.new()
    rings = []
    for height, half_width in ((0.922, 0.0395), (0.930, 0.0395), (0.940, 0.013)):
        corner = 0.924 * half_width
        outline = (
            (corner, -half_width), (half_width, -corner),
            (half_width, corner), (corner, half_width),
            (-corner, half_width), (-half_width, corner),
            (-half_width, -corner), (-corner, -half_width),
        )
        rings.append([part.verts.new((x + dx, y, height)) for dx, y in outline])
    part.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            part.faces.new((lower[i], lower[j], upper[j], upper[i]))
    part.faces.new(rings[-1])
    add_part(mesh, colors, part, FITTING)


def add_formed_foot_cover(mesh, colors, x):
    # An upright skirt meets the pavement. The shoulder slopes up to a
    # short collar around the post, with a narrow facet at the bend.
    part = bmesh.new()
    rings = []
    for height, half_width in ((0, 0.0615), (0.002, 0.0635), (0.006, 0.0635),
                               (0.008, 0.0615), (0.019, 0.041), (0.022, 0.041)):
        corner = half_width - 0.005
        outline = (
            (corner, -half_width), (half_width, -corner),
            (half_width, corner), (corner, half_width),
            (-corner, half_width), (-half_width, corner),
            (-half_width, -corner), (-corner, -half_width),
        )
        rings.append([part.verts.new((x + dx, y, height)) for dx, y in outline])
    part.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            part.faces.new((lower[index], lower[following], upper[following], upper[index]))
    part.faces.new(rings[-1])
    add_part(mesh, colors, part, FITTING)


def main(capped_sleeves=False, foot_gaskets=False, sloped_post_caps=False,
         visibility_inserts=False, rounded_pickets=False, upper_welds=False,
         formed_foot_covers=False, radiused_posts=False, radiused_handrail=False,
         radiused_sleeves=False, matte_powder_coat=False, stainless_fasteners=False,
         stainless_cap_nuts=False, recessed_visibility_inserts=False,
         rounded_visibility_inserts=False, satin_visibility_inserts=False,
         shaded_lower_channel=False, softened_picket_corners=False,
         smooth_picket_normals=False, output=None):
    softened_picket_corners = softened_picket_corners or smooth_picket_normals
    shaded_lower_channel = shaded_lower_channel or softened_picket_corners
    satin_visibility_inserts = satin_visibility_inserts or shaded_lower_channel
    rounded_visibility_inserts = rounded_visibility_inserts or satin_visibility_inserts
    recessed_visibility_inserts = recessed_visibility_inserts or rounded_visibility_inserts
    stainless_cap_nuts = stainless_cap_nuts or recessed_visibility_inserts
    capped_sleeves = capped_sleeves or stainless_cap_nuts
    stainless_fasteners = stainless_fasteners or stainless_cap_nuts
    matte_powder_coat = matte_powder_coat or stainless_fasteners
    radiused_sleeves = radiused_sleeves or matte_powder_coat
    radiused_handrail = radiused_handrail or radiused_sleeves
    radiused_posts = radiused_posts or radiused_handrail
    formed_foot_covers = formed_foot_covers or radiused_posts
    rounded_pickets = rounded_pickets or upper_welds
    clear_scene()
    mesh, colors = bmesh.new(), {}
    side_normals = {} if smooth_picket_normals else None
    fastener_rotation = Matrix.Rotation(pi / 2, 3, "X")
    rear_rotation = Matrix.Rotation(-pi / 2, 3, "X")
    sleeve_segments = 4 if radiused_sleeves else 1
    sleeve_profile = 0.5 if radiused_sleeves else 0.0
    for x in (-POST_SPACING, 0, POST_SPACING):
        # The buried post passes through a low cover at pavement level.
        add_box(mesh, colors, (POST_WIDTH, POST_WIDTH, 1.228), (x, 0, 0.314),
                POST, 0.004, axis=2, bevel_segments=4 if radiused_posts else 1,
                bevel_profile=0.5 if radiused_posts else 0.0)
        # A slip-over cap closes the post. Its overhang and lower edge
        # create a seam while keeping the original top elevation.
        if sloped_post_caps:
            add_sloped_post_cap(mesh, colors, x)
        else:
            add_box(mesh, colors, (0.079, 0.079, 0.018), (x, 0, 0.931), FITTING, 0.003)
        # The inset gasket crosses grade and seats slightly into the cover.
        cover_bottom = 0.006 if foot_gaskets else 0.0
        if foot_gaskets:
            add_box(mesh, colors, (0.117, 0.117, 0.013), (x, 0, 0.0015),
                    GASKET, 0.002, axis=2)
        if formed_foot_covers:
            add_formed_foot_cover(mesh, colors, x)
        else:
            add_box(mesh, colors, (0.127, 0.127, 0.022 - cover_bottom),
                    (x, 0, (0.022 + cover_bottom) / 2),
                    FITTING, 0.002, top_scale=0.69)

    for x in (-POST_SPACING, POST_SPACING):
        for side in (-1, 1):
            if recessed_visibility_inserts:
                add_recessed_visibility_tab(mesh, colors, x, side, rounded=rounded_visibility_inserts)
            else:
                add_visibility_tab(mesh, colors, x, side, wider_insert=visibility_inserts)

    for bay_center in (-POST_SPACING / 2, POST_SPACING / 2):
        span = POST_SPACING - POST_WIDTH
        # A lighter powder coat makes the handrail readable in dim light.
        # Roll the exposed longitudinal corners on the standalone variant.
        # Keep the rail envelope and its fit inside the existing sleeves.
        add_box(mesh, colors, (span - 0.012, 0.064, HANDRAIL_HEIGHT),
                (bay_center, 0, HANDRAIL_CENTER),
                HANDRAIL, 0.012 if sloped_post_caps else 0.006, axis=0,
                bevel_segments=4 if radiused_handrail else (3 if sloped_post_caps else 1),
                bevel_profile=0.5 if radiused_handrail else 0.0)
        add_lower_rail(mesh, colors, span - 0.012, bay_center,
                       shade_groove=sloped_post_caps or shaded_lower_channel)

        # Ease the exposed sleeve corners along the rail axis. Keep the
        # end faces seated against the rail and post.
        for side in (-1, 1):
            x = bay_center + side * (span / 2 - 0.014)
            add_box(mesh, colors, (0.036, 0.071, 0.055), (x, 0, 0.875),
                    FITTING, 0.003, axis=0,
                    bevel_segments=sleeve_segments, bevel_profile=sleeve_profile)
            add_sleeve_fastener(mesh, colors, x, 0.875, 0.071, fastener_rotation)
            add_box(mesh, colors, (0.036, 0.047, 0.042), (x, 0, 0.232),
                    FITTING, 0.003, axis=0,
                    bevel_segments=sleeve_segments, bevel_profile=sleeve_profile)
            add_sleeve_fastener(mesh, colors, x, 0.232, 0.047, fastener_rotation)
            if capped_sleeves:
                add_sleeve_cap_nut(mesh, colors, x, 0.875, 0.071, rear_rotation)
                add_sleeve_cap_nut(mesh, colors, x, 0.232, 0.047, rear_rotation)
        for index in range(-2, 3):
            x = bay_center + index * 0.152
            # A two-facet corner softens the highlight while keeping the
            # broad steel faces planar and the ends embedded in both rails.
            add_box(mesh, colors, (0.022, 0.025, 0.632), (x, 0, 0.548),
                    POST, 0.005 if rounded_pickets else 0.0025, axis=2,
                    bevel_segments=3 if rounded_pickets else (2 if softened_picket_corners else 1),
                    bevel_profile=0.5 if softened_picket_corners else 0.0,
                    smooth_sides=rounded_pickets, side_normals=side_normals)
            if rounded_pickets:
                add_picket_weld(mesh, colors, x, LOWER_RAIL_TOP, direction=1)
            if upper_welds:
                add_picket_weld(mesh, colors, x, HANDRAIL_UNDERSIDE, direction=-1)

    # Powder coat is modeled as a dielectric finish over steel.
    filename = CAPPED_FILENAME if capped_sleeves else FILENAME
    if foot_gaskets:
        filename = GASKET_FILENAME
    if sloped_post_caps:
        filename = SLOPED_CAP_FILENAME
    if visibility_inserts:
        filename = VISIBILITY_FILENAME
    if rounded_pickets:
        filename = ROUNDED_PICKETS_FILENAME
    if upper_welds:
        filename = UPPER_WELDS_FILENAME
    if formed_foot_covers:
        filename = FORMED_COVERS_FILENAME
    if radiused_posts:
        filename = RADIUSED_POSTS_FILENAME
    if radiused_handrail:
        filename = RADIUSED_HANDRAIL_FILENAME
    if radiused_sleeves:
        filename = RADIUSED_SLEEVES_FILENAME
    if matte_powder_coat:
        filename = MATTE_POWDER_COAT_FILENAME
    finishes = ()
    if stainless_fasteners:
        filename = STAINLESS_CAP_NUTS_FILENAME if stainless_cap_nuts else STAINLESS_FASTENERS_FILENAME
        # Exposed steel reflects the surroundings while the coated frame stays matte.
        steel_colors = {FASTENER: (0.70, 0.71, 0.72), WASHER: (0.56, 0.57, 0.58)}
        for vertex, color in colors.items():
            colors[vertex] = steel_colors.get(color, color)
        finishes = (("StainlessFasteners", tuple(steel_colors.values()), 0.42, 1.0),)
    if recessed_visibility_inserts:
        filename = RECESSED_INSERTS_FILENAME
    if rounded_visibility_inserts:
        filename = ROUNDED_INSERTS_FILENAME
    if satin_visibility_inserts:
        filename = SATIN_INSERTS_FILENAME
        # A molded plastic lens has a tighter highlight than the powder-coated rim.
        finishes += (("MoldedVisibilityInsert", (VISIBILITY_TAB,), 0.28, 0.0),)
    if shaded_lower_channel:
        filename = SHADED_CHANNEL_FILENAME
    if softened_picket_corners:
        filename = SOFTENED_PICKETS_FILENAME
    if smooth_picket_normals:
        filename = SMOOTH_PICKETS_FILENAME
    if output is not None:
        filename = str(output.resolve())
    finalize_and_export(filename, mesh, colors,
                        roughness=0.72 if matte_powder_coat else 0.38, metallic=0,
                        illustrative=True, finishes=finishes, side_normals=side_normals)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--capped-sleeves", action="store_true")
    variants.add_argument("--foot-gaskets", action="store_true")
    variants.add_argument("--sloped-post-caps", action="store_true")
    variants.add_argument("--visibility-inserts", action="store_true")
    variants.add_argument("--rounded-pickets", action="store_true")
    variants.add_argument("--upper-welds", action="store_true")
    variants.add_argument("--formed-foot-covers", action="store_true")
    variants.add_argument("--radiused-posts", action="store_true")
    variants.add_argument("--radiused-handrail", action="store_true")
    variants.add_argument("--radiused-sleeves", action="store_true")
    variants.add_argument("--matte-powder-coat", action="store_true")
    variants.add_argument("--stainless-fasteners", action="store_true")
    variants.add_argument("--stainless-cap-nuts", action="store_true")
    variants.add_argument("--recessed-visibility-inserts", action="store_true")
    variants.add_argument("--rounded-visibility-inserts", action="store_true")
    variants.add_argument("--satin-visibility-inserts", action="store_true")
    variants.add_argument("--shaded-lower-channel", action="store_true")
    variants.add_argument("--softened-picket-corners", action="store_true")
    variants.add_argument("--smooth-picket-normals", action="store_true")
    parser.add_argument("--output", type=Path, help="Override the GLB output path")
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(**vars(parser.parse_args(args)))

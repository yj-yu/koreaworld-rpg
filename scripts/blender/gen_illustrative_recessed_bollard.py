"""Generate an unplaced, illustrative Seoul sidewalk bollard.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_recessed_bollard.py
Append `-- --recessed-seal` to export the unplaced pavement-contact variant.
Append `-- --rounded-crown-groove` to export that variant with eased crown edges.
Append `-- --slim-sleeve` to export the rounded variant with a 150 mm sleeve.
Append `-- --molded-grain` to export the slim variant with a surface normal map.
Append `-- --smooth-silhouette` to export the molded variant with 32-sided rings.
"""
import argparse
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, make_pbr_material

FILENAME = "seoul-bollard-illustrative-recessed.glb"
RECESSED_SEAL_FILENAME = "seoul-bollard-illustrative-recessed-seal.glb"
ROUNDED_GROOVE_FILENAME = "seoul-bollard-illustrative-rounded-crown-groove.glb"
SLIM_SLEEVE_FILENAME = "seoul-bollard-illustrative-slim-sleeve.glb"
MOLDED_GRAIN_FILENAME = "seoul-bollard-illustrative-molded-grain.glb"
SMOOTH_SILHOUETTE_FILENAME = "seoul-bollard-illustrative-smooth-silhouette.glb"
# Keep the rounded crown and inset band from reading as polygonal hardware
# in close views.
SIDES = 20
SLEEVE = (0.24, 0.25, 0.26)
# Keep surface wear close to the dark gray of the molded sleeve.
DUSTED_SLEEVE = (0.28, 0.28, 0.27)
DUST_BASE_HEIGHT = 0.047
SLEEVE_BEVEL_TOP = 0.051
DUST_FADE_HEIGHT = 0.19
RUB_TINT = (0.30, 0.31, 0.31)
RUB_PROFILE = {0.24: 0.0, 0.30: 0.42, 0.38: 0.83, 0.45: 1.0, 0.52: 0.0}
COLLAR = (0.17, 0.18, 0.19)
SOCKET_SEAM = (0.11, 0.12, 0.13)
PAVEMENT_SEAL = (0.095, 0.10, 0.105)
SEAL_RECESS = (0.055, 0.060, 0.064)
# A pale warm insert stays distinct from the charcoal sleeve in diffuse light.
BAND = (0.96, 0.90, 0.72)
BAND_JOINT = (0.82, 0.76, 0.58)
BAND_JOINT_WIDTH = 0.003
BAND_BOTTOM = 0.648
BAND_TOP = 0.712
BAND_EDGE_HEIGHT = 0.003
BAND_SEAT_RADIUS = 0.079
BAND_FACE_RADIUS = 0.081
BAND_BEVEL_RADIUS = 0.0804
BAND_BEVEL_HEIGHTS = (
    BAND_BOTTOM + BAND_EDGE_HEIGHT / 2,
    BAND_TOP - BAND_EDGE_HEIGHT / 2,
)
UPPER_BAND_SHOULDER = 0.724
SOCKET_SHOULDER_HEIGHTS = (0.008, 0.012, 0.018)
CROWN_GROOVE_RADII = (0.038, 0.036, 0.034, 0.032)
CROWN_START = 0.817
CROWN_HEIGHT = 0.850
CROWN_OUTER_RADIUS = 0.083
CROWN_FLAT_RADIUS = 0.052
CROWN_STEPS = 6
CROWN_SHOULDER = tuple(
    (
        CROWN_START + (CROWN_HEIGHT - CROWN_START) * math.sin(angle),
        CROWN_FLAT_RADIUS + (CROWN_OUTER_RADIUS - CROWN_FLAT_RADIUS) * math.cos(angle),
        SLEEVE,
    )
    for angle in (math.pi * step / (2 * CROWN_STEPS) for step in range(1, CROWN_STEPS))
)

# Height and radius in meters. The 166 mm sleeve flares into the
# 184 mm socket footprint. The narrow sloped shoulders frame an inset
# visibility band. The upper rings approximate an elliptical crown, tangent
# to the sleeve and to the flat top.
PROFILE = (
    (-0.30, 0.066, COLLAR),
    # Roll the exposed socket shoulder into the taper above the short wall.
    # A dark seal sits just inside the socket lip and extends below grade.
    (0.0, 0.090, PAVEMENT_SEAL),
    (0.004, 0.090, PAVEMENT_SEAL),
    (0.006, 0.092, COLLAR),
    (SOCKET_SHOULDER_HEIGHTS[0], 0.092, COLLAR),
    (SOCKET_SHOULDER_HEIGHTS[1], 0.091, COLLAR),
    (SOCKET_SHOULDER_HEIGHTS[2], 0.087, COLLAR),
    # A shallow annular seam separates the sleeve from its flared socket.
    # Darken the inset wall so the sleeve and socket read as separate parts.
    # The sloped shoulders blend the recess tint back into their lip colors.
    (0.034, 0.078, COLLAR),
    (0.037, 0.071, SOCKET_SEAM),
    (0.043, 0.071, SOCKET_SEAM),
    # Ease the molded lower edge into the straight sleeve above the socket.
    # Carry the pavement dust across both bevel rings before fading it out.
    (DUST_BASE_HEIGHT, 0.0805, DUSTED_SLEEVE),
    (SLEEVE_BEVEL_TOP, 0.083, DUSTED_SLEEVE),
    (DUST_FADE_HEIGHT, 0.083, SLEEVE),
    # Long, softened rub on one side of the molded cover.
    *((height, 0.083, SLEEVE) for height in RUB_PROFILE),
    # Shallow molded seam beneath the visibility band. The sloped sides
    # catch grazing light while the darker floor keeps the recess readable.
    (0.565, 0.083, SLEEVE),
    (0.569, 0.080, COLLAR),
    (0.575, 0.080, COLLAR),
    (0.579, 0.083, SLEEVE),
    (0.636, 0.083, SLEEVE),
    # Leave a dark reveal above and below the raised, chamfered insert.
    (0.644, BAND_SEAT_RADIUS, COLLAR),
    (BAND_BOTTOM, BAND_SEAT_RADIUS, COLLAR),
    (BAND_BEVEL_HEIGHTS[0], BAND_BEVEL_RADIUS, COLLAR),
    (BAND_BOTTOM + BAND_EDGE_HEIGHT, BAND_FACE_RADIUS, COLLAR),
    (BAND_TOP - BAND_EDGE_HEIGHT, BAND_FACE_RADIUS, COLLAR),
    (BAND_BEVEL_HEIGHTS[1], BAND_BEVEL_RADIUS, COLLAR),
    (BAND_TOP, BAND_SEAT_RADIUS, COLLAR),
    (0.716, BAND_SEAT_RADIUS, COLLAR),
    (UPPER_BAND_SHOULDER, 0.083, SLEEVE),
    (CROWN_START, CROWN_OUTER_RADIUS, SLEEVE),
    *CROWN_SHOULDER,
    (CROWN_HEIGHT, CROWN_FLAT_RADIUS, SLEEVE),
    (0.850, 0.045, SLEEVE),
    # An illustrative molding groove catches light inside the crown edge.
    # Keep it shallow with sloped sides and a flat center.
    (0.850, CROWN_GROOVE_RADII[0], SLEEVE),
    (0.848, CROWN_GROOVE_RADII[1], SLEEVE),
    (0.848, CROWN_GROOVE_RADII[2], SLEEVE),
    (0.850, CROWN_GROOVE_RADII[3], SLEEVE),
    (0.850, 0.030, SLEEVE),
)


def split_band_joint(mesh, lower, upper):
    # Place the joint on a rear-facing facet. Split the two shared
    # circumferential edges so both chamfers stay connected to the strip.
    index = len(lower) // 4
    starts = (lower[index], upper[index])
    ends = (lower[index + 1], upper[index + 1])
    edges = [mesh.edges.get((start, end)) for start, end in zip(starts, ends)]
    face, = set(edges[0].link_faces).intersection(edges[1].link_faces)
    joint_ends = []
    for start, end, edge in zip(starts, ends, edges):
        fraction = BAND_JOINT_WIDTH / (end.co - start.co).length
        segment, vertex = bmesh.utils.edge_split(edge, start, fraction)
        # Keep the bevel shading continuous through the color-only tape joint.
        segment.smooth = True
        edge.smooth = True
        joint_ends.append(vertex)
    other, _ = bmesh.utils.face_split(face, *joint_ends)
    return face if starts[0] in face.verts else other


def round_crown_groove(profile):
    rounded = []
    for index, point in enumerate(profile):
        height, radius, color = point
        if radius not in CROWN_GROOVE_RADII:
            rounded.append(point)
            continue
        # Trim each corner along both adjacent segments, then sample a
        # quadratic curve tangent to the top, slope, or floor at each end.
        before, after = profile[index - 1], profile[index + 1]
        for t in (0.0, 0.5, 1.0):
            rounded.append((
                height + 0.35 * ((1 - t)**2 * (before[0] - height)
                                 + t**2 * (after[0] - height)),
                radius + 0.35 * ((1 - t)**2 * (before[1] - radius)
                                 + t**2 * (after[1] - radius)),
                color,
            ))
    return tuple(rounded)


def add_grain_uvs(mesh, profile, rings, radial_scale):
    uv_layer = mesh.loops.layers.uv.new("Grain UV")
    repeats = 10
    tile_length = math.tau * 0.075 / repeats
    # Follow the crown's profile length so the grain wraps smoothly across
    # the rounded shoulder. End the chart inside the dark crown groove.
    crown_distance = {}
    distance = CROWN_START
    previous = (CROWN_START, CROWN_OUTER_RADIUS)
    inner_crown = set()
    for (height, radius, _), ring in zip(profile, rings):
        if height < CROWN_START:
            continue
        distance += math.hypot(height - previous[0], (radius - previous[1]) * radial_scale)
        previous = (height, radius)
        crown_distance.update(dict.fromkeys(ring, distance))
        if radius < 0.033:
            inner_crown.update(ring)
    for face in mesh.faces:
        planar = all(v in inner_crown for v in face.verts) or face.normal.z < -0.9
        angles = [math.atan2(loop.vert.co.y, loop.vert.co.x) for loop in face.loops]
        crosses_seam = max(angles) - min(angles) > math.pi
        for loop, angle in zip(face.loops, angles):
            x, y, z = loop.vert.co
            if planar:
                loop[uv_layer].uv = (x / tile_length, y / tile_length)
            else:
                if crosses_seam and angle < 0:
                    angle += math.tau
                distance = crown_distance.get(loop.vert, z)
                loop[uv_layer].uv = (angle * repeats / math.tau, distance / tile_length)
    return tile_length


def add_molded_grain(material, tile_length):
    size = 32
    rng = random.Random(17)
    heights = [rng.uniform(-0.00010, 0.00010) for _ in range(size * size)]

    def height(x, y):
        return heights[(y % size) * size + x % size]

    pixels = []
    step = tile_length / size
    for y in range(size):
        for x in range(size):
            dx = (height(x - 1, y) - height(x + 1, y)) / (2 * step)
            dy = (height(x, y - 1) - height(x, y + 1)) / (2 * step)
            length = math.sqrt(dx * dx + dy * dy + 1)
            pixels.extend((0.5 + dx / (2 * length), 0.5 + dy / (2 * length),
                           0.5 + 1 / (2 * length), 1.0))
    image = bpy.data.images.new("Molded sleeve grain", width=size, height=size, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(pixels)
    image.pack()
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = image
    normal_map = nodes.new("ShaderNodeNormalMap")
    links.new(texture.outputs["Color"], normal_map.inputs["Color"])
    links.new(normal_map.outputs["Normal"], nodes.get("Principled BSDF").inputs["Normal"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--recessed-seal", action="store_true")
    variant.add_argument("--rounded-crown-groove", action="store_true")
    variant.add_argument("--slim-sleeve", action="store_true")
    variant.add_argument("--molded-grain", action="store_true")
    variant.add_argument("--smooth-silhouette", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    profile = PROFILE
    filename = FILENAME
    molded_grain = args.molded_grain or args.smooth_silhouette
    slim_sleeve = args.slim_sleeve or molded_grain
    rounded_groove = args.rounded_crown_groove or slim_sleeve
    if args.recessed_seal or rounded_groove:
        # Shallow molded reveal in the existing seal. Keep both lips and the
        # grade position so the contact detail fits the original footprint.
        profile = PROFILE[:2] + (
            (0.0012, 0.0875, SEAL_RECESS),
            (0.0028, 0.0875, SEAL_RECESS),
        ) + PROFILE[2:]
        filename = RECESSED_SEAL_FILENAME
    if rounded_groove:
        profile = round_crown_groove(profile)
        filename = ROUNDED_GROOVE_FILENAME
    radial_scale = 1.0
    if slim_sleeve:
        # Keep the profile and height landmarks while narrowing the silhouette.
        radial_scale = 0.075 / CROWN_OUTER_RADIUS
        filename = SLIM_SLEEVE_FILENAME
    if args.molded_grain:
        filename = MOLDED_GRAIN_FILENAME
    sides = SIDES
    if args.smooth_silhouette:
        filename = SMOOTH_SILHOUETTE_FILENAME
        sides = 32
    clear_scene()
    mesh = bmesh.new()
    colors = mesh.loops.layers.color.new("Color")
    sleeve_colors = {}
    angles = [math.tau * i / sides for i in range(sides)]
    rings = []
    for height, radius, color in profile:
        radius *= radial_scale
        ring = [mesh.verts.new((radius * math.cos(angle), radius * math.sin(angle), height))
                for angle in angles]
        # BMesh BYTE_COLOR stores sRGB values. Blender exports linear COLOR_0.
        for angle, vertex in zip(angles, ring):
            tint = color
            if height in (DUST_BASE_HEIGHT, SLEEVE_BEVEL_TOP):
                # Uneven splash and dust collection around the socket. Two
                # broad lobes of different strengths avoid a uniform stripe.
                dust = 0.65 + 0.38 * math.cos(angle - 0.65) + 0.20 * math.cos(2 * angle + 0.5)
                tint = tuple(clean + dust * (worn - clean)
                             for clean, worn in zip(SLEEVE, DUSTED_SLEEVE))
            if height in RUB_PROFILE:
                # Shift the center up the sleeve for a slightly oblique rub.
                center = -math.pi / 2 + 2.4 * (height - 0.38)
                falloff = max(0.0, (math.cos(angle - center) - 0.72) / 0.28)
                wear = RUB_PROFILE[height] * falloff ** 2
                tint = tuple(clean + wear * (worn - clean)
                             for clean, worn in zip(SLEEVE, RUB_TINT))
            sleeve_colors[vertex] = (*tint, 1.0)
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for (height, _, _), lower, upper in zip(profile, rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            face = mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
            face.smooth = True
            face.material_index = int(BAND_BOTTOM <= height < BAND_TOP)
    mesh.faces.new(rings[-1]).smooth = True

    # Blend normals across the band bevel while keeping the recess lip crisp.
    face_heights = (BAND_BOTTOM + BAND_EDGE_HEIGHT, BAND_TOP - BAND_EDGE_HEIGHT)
    edges = {frozenset(edge.verts): edge for edge in mesh.edges}
    for (height, radius, _), ring in zip(profile, rings):
        sleeve_seam = (
            0.0 <= height <= UPPER_BAND_SHOULDER
            and height not in SOCKET_SHOULDER_HEIGHTS
            and height not in BAND_BEVEL_HEIGHTS
            and height not in face_heights
            and height not in (DUST_BASE_HEIGHT, SLEEVE_BEVEL_TOP, DUST_FADE_HEIGHT)
            and height not in RUB_PROFILE
        )
        # Keep the crown and groove floor planar while each wall stays
        # smooth around the circumference.
        groove_edge = not rounded_groove and radius in CROWN_GROOVE_RADII
        if not (sleeve_seam or groove_edge):
            continue
        for i in range(sides):
            edges[frozenset((ring[i - 1], ring[i]))].smooth = False

    band_face_rings = [ring for (height, _, _), ring in zip(profile, rings)
                       if height in face_heights]
    joint = split_band_joint(mesh, *band_face_rings)
    # Use a subtle color step for the tape edge without adding another material.
    for face in mesh.faces:
        if face.material_index:
            tint = BAND_JOINT if face == joint else BAND
            for loop in face.loops:
                loop[colors] = (*tint, 1.0)
        else:
            for loop in face.loops:
                loop[colors] = sleeve_colors[loop.vert]

    sleeve_material = make_pbr_material("Matte sleeve", roughness=0.84, metallic=0.0)
    if molded_grain:
        mesh.normal_update()
        add_molded_grain(sleeve_material, add_grain_uvs(mesh, profile, rings, radial_scale))
    asset = bpy.data.meshes.new("Asset")
    mesh.to_mesh(asset)
    mesh.free()
    # A rough dielectric finish softens the direct glint on the dark sleeve.
    asset.materials.append(sleeve_material)
    # Broaden the direct glint so the recessed band reads as satin sheeting.
    asset.materials.append(make_pbr_material("Satin visibility band", roughness=0.48, metallic=0.0))
    obj = bpy.data.objects.new("Asset", asset)
    bpy.context.collection.objects.link(obj)
    obj["provenance"] = "illustrative"
    obj["placement"] = "unplaced"
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=str(Path(OUT_DIR) / filename),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_texcoords=molded_grain,
        export_extras=True,
        export_animations=False,
    )


if __name__ == "__main__":
    main()

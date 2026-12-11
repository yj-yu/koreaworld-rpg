"""Generate a standalone, illustrative Seoul park bench (front faces glTF +Z).

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_park_bench.py
Append `-- --armrest-caps` to export the capped variant.
Append `-- --chamfered-anchor-heads` to ease the upper edges of the footplate anchors.
Append `-- --center-back-support` to export the center-supported variant.
Append `-- --rounded-seat-edge` to export the rounded front slat variant.
Append `-- --smooth-seat-edge` for continuous shading on the rounded front slat.
Append `-- --smooth-seat-slats` to round and smooth all four seat slats.
Append `-- --seat-support-cap` to export the capped center seat support variant.
Append `-- --back-post-caps` to export the capped backrest post variant.
Append `-- --matte-timber` to export a drier timber finish.
Append `-- --satin-timber` to export a freshly oiled timber finish.
Append `-- --rounded-foot-plates` to export radiused steel mounting plates.
Append `-- --relieved-foot-plates` to export mounting plates with a lower bevel.
Append `-- --button-head-seat-fasteners` to export rounded seat fasteners.
Append `-- --button-head-back-fasteners` to export rounded backrest fasteners.
Append `-- --front-stretcher-gussets` to export the braced front frame.
Append `-- --eased-back-slats` to round the two lower backrest slats.
Append `-- --smooth-back-slats` for continuous shading on all three eased backrest slats.
Append `-- --stainless-fasteners` to distinguish satin fasteners from the coated frame.
Append `-- --sun-faded-seat` to fade the exposed seat and armrest timber.
Append `-- --armrest-fasteners` to show how the timber grips attach to the rails.
Append `-- --foot-plate-welds` to show the fillets around the leg bases.
Append `-- --satin-hardware` to export a satin powder-coated hardware finish.
Append `-- --weathered-grain` to export the grain-roughness variant.
Append `-- --weathered-grain-color` to add directional timber color variation.
Append `-- --smooth-armrest-grips` for continuous shading on the timber grips.
Append `-- --smooth-timber-edges` for continuous shading on all timber edges.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, make_box, make_cyl, make_pbr_material, srgb_to_linear,
)

FILENAME = "park-bench-illustrative-slats.glb"
CAPPED_FILENAME = "park-bench-illustrative-armrest-caps.glb"
CHAMFERED_ANCHORS_FILENAME = "park-bench-illustrative-chamfered-anchor-heads.glb"
SUPPORTED_FILENAME = "park-bench-illustrative-center-back-support.glb"
ROUNDED_SEAT_FILENAME = "park-bench-illustrative-rounded-seat-edge.glb"
SMOOTH_SEAT_FILENAME = "park-bench-illustrative-smooth-seat-edge.glb"
SMOOTH_SEAT_SLATS_FILENAME = "park-bench-illustrative-smooth-seat-slats.glb"
SEAT_SUPPORT_CAP_FILENAME = "park-bench-illustrative-seat-support-cap.glb"
BACK_POST_CAPS_FILENAME = "park-bench-illustrative-back-post-caps.glb"
MATTE_TIMBER_FILENAME = "park-bench-illustrative-matte-timber.glb"
SATIN_TIMBER_FILENAME = "park-bench-illustrative-satin-timber.glb"
ROUNDED_FEET_FILENAME = "park-bench-illustrative-rounded-foot-plates.glb"
RELIEVED_FEET_FILENAME = "park-bench-illustrative-relieved-foot-plates.glb"
BUTTON_HEAD_FILENAME = "park-bench-illustrative-button-head-seat-fasteners.glb"
BACK_BUTTON_HEAD_FILENAME = "park-bench-illustrative-button-head-back-fasteners.glb"
FRONT_GUSSETS_FILENAME = "park-bench-illustrative-front-stretcher-gussets.glb"
EASED_BACK_SLATS_FILENAME = "park-bench-illustrative-eased-back-slats.glb"
SMOOTH_BACK_SLATS_FILENAME = "park-bench-illustrative-smooth-back-slats.glb"
STAINLESS_FASTENERS_FILENAME = "park-bench-illustrative-stainless-fasteners.glb"
SUN_FADED_SEAT_FILENAME = "park-bench-illustrative-sun-faded-seat.glb"
ARMREST_FASTENERS_FILENAME = "park-bench-illustrative-armrest-fasteners.glb"
FOOT_PLATE_WELDS_FILENAME = "park-bench-illustrative-foot-plate-welds.glb"
SATIN_HARDWARE_FILENAME = "park-bench-illustrative-satin-hardware.glb"
WEATHERED_GRAIN_FILENAME = "park-bench-illustrative-weathered-grain.glb"
GRAIN_COLOR_FILENAME = "park-bench-illustrative-weathered-grain-color.glb"
SMOOTH_ARMREST_FILENAME = "park-bench-illustrative-smooth-armrest-grips.glb"
SMOOTH_TIMBER_FILENAME = "park-bench-illustrative-smooth-timber-edges.glb"
WOOD = (
    (0.57, 0.37, 0.22),
    (0.59, 0.39, 0.23),
    (0.55, 0.35, 0.21),
    (0.58, 0.38, 0.22),
)
END_GRAIN = {
    color: tuple(channel * factor for channel, factor in zip(color, (0.84, 0.82, 0.81)))
    for color in WOOD
}
TIMBER_COLORS = set(WOOD) | set(END_GRAIN.values())
# Blend toward warm gray and retain the difference between boards and cut ends.
SUN_FADED = {
    color: tuple(0.62 * channel + 0.38 * gray
                 for channel, gray in zip(color, (0.62, 0.57, 0.49)))
    for color in TIMBER_COLORS
}
TIMBER_COLORS.update(SUN_FADED.values())
COATED_STEEL = (0.22, 0.23, 0.23)
MOLDED_CAP = (0.13, 0.14, 0.14)
FOOT_PLATE = (0.26, 0.27, 0.27)
FOOT_PLATE_AT_GRADE = (0.19, 0.20, 0.20)
FASTENER = (0.29, 0.29, 0.28)
SOCKET_FLOOR = (0.15, 0.15, 0.15)
ANCHOR_HEAD = (0.43, 0.44, 0.43)
WASHER = (0.34, 0.35, 0.35)
STAINLESS_COLORS = {
    FASTENER: (0.57, 0.57, 0.56),
    SOCKET_FLOOR: (0.26, 0.26, 0.26),
    ANCHOR_HEAD: (0.66, 0.67, 0.66),
    WASHER: (0.60, 0.61, 0.61),
}


def make_rounded_foot_plate(x, y, *, relieved=False):
    """Carry the corner radius through the bevels and keep a flat bearing face."""
    plate = bmesh.new()
    half_width, half_depth = 0.0425, 0.045
    radius = 0.009
    corner_centers = (
        (half_width - radius, half_depth - radius),
        (radius - half_width, half_depth - radius),
        (radius - half_width, radius - half_depth),
        (half_width - radius, radius - half_depth),
    )
    rings = []
    lower_rings = ((0, 0.003), (0.004, 0)) if relieved else ((0, 0),)
    for height, inset in (*lower_rings, (0.009, 0), (0.012, 0.003)):
        ring = []
        for corner, (center_x, center_y) in enumerate(corner_centers):
            for segment in range(4):
                angle = math.pi * (corner + segment / 3) / 2
                ring.append(plate.verts.new((
                    x + center_x + (radius - inset) * math.cos(angle),
                    y + center_y + (radius - inset) * math.sin(angle),
                    height,
                )))
        rings.append(ring)

    plate.faces.new(list(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            plate.faces.new((lower[index], lower[following], upper[following], upper[index]))
    plate.faces.new(rings[-1])
    return plate


def add_rail(mesh, colors, start, end, width):
    """Join two frame points with rectangular steel tube."""
    start, end = Vector(start), Vector(end)
    axis = end - start
    rotation = Vector((0, 0, 1)).rotation_difference(axis.normalized()).to_matrix()
    rail = make_box(width, width, axis.length, (start + end) / 2, rotation)
    # Chamfer the tube corners along its length and keep square-cut ends.
    corners = [edge for edge in rail.edges if edge.calc_length() > width * 1.5]
    bmesh.ops.bevel(rail, geom=corners, offset=0.003, segments=1, affect='EDGES')
    add_part(mesh, colors, rail, COATED_STEEL)


def add_foot_plate_weld(mesh, colors, x, y, tube_width):
    """Bridge the plate and chamfered tube with a coated perimeter fillet."""
    weld = bmesh.new()
    rings = []
    # Bury the lower ring in the plate and the upper ring in the tube.
    # The widest ring leaves space beside the plate's anchor heads.
    for height, offset in ((0.0117, 0.002), (0.013, 0.0009), (0.015, -0.0005)):
        half_width = tube_width / 2 + offset
        corner = half_width - 0.003
        outline = (
            (half_width, corner), (corner, half_width),
            (-corner, half_width), (-half_width, corner),
            (-half_width, -corner), (-corner, -half_width),
            (corner, -half_width), (half_width, -corner),
        )
        rings.append([weld.verts.new((x + dx, y + dy, height)) for dx, dy in outline])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            weld.faces.new((lower[index], lower[following], upper[following], upper[index]))
    add_part(mesh, colors, weld, COATED_STEEL)


def add_tube_cap(mesh, colors, end, tube_width, rotation=None):
    """Seat a chamfered polymer cap just inside the steel tube outline."""
    width = tube_width - 0.001
    # Bury 1 mm into the sealed tube proxy and expose 5 mm.
    offset = (0, -0.002, 0) if rotation is None else rotation @ Vector((0, -0.002, 0))
    center = tuple(coordinate + delta for coordinate, delta in zip(end, offset))
    cap = make_box(width, 0.006, width, center, rotation)
    bmesh.ops.bevel(cap, geom=list(cap.edges), offset=0.0018, segments=1, affect='EDGES')
    add_part(mesh, colors, cap, MOLDED_CAP)


def add_stretcher_gusset(mesh, colors, leg_x, depth_edges, rail_height):
    """Bridge a stretcher and leg with an inset steel plate."""
    plate = bmesh.new()
    inward = -math.copysign(1, leg_x)
    # Both square edges overlap their tubes. Clip the exposed tip.
    profile = (
        (0.012, rail_height - 0.100),
        (0.012, rail_height),
        (0.132, rail_height),
        (0.132, rail_height - 0.011),
    )
    front, rear = [
        [plate.verts.new((leg_x + inward * offset, y, z)) for offset, z in profile]
        for y in depth_edges
    ]
    plate.faces.new(front)
    plate.faces.new(list(reversed(rear)))
    for index in range(len(profile)):
        following = (index + 1) % len(profile)
        plate.faces.new((front[index], rear[index], rear[following], front[following]))
    bmesh.ops.recalc_face_normals(plate, faces=list(plate.faces))
    add_part(mesh, colors, plate, COATED_STEEL)


def add_slat(mesh, colors, dims, position, color, rotation=None, *,
             chamfer=0.004, segments=1, grain_axis=0, sun_faded=False, slat_normals=None,
             grain_uv=None):
    slat = make_box(*dims, position, rotation)
    bmesh.ops.bevel(slat, geom=list(slat.edges), offset=chamfer,
                   segments=segments, profile=0.5, affect='EDGES')
    first_vertex = len(mesh.verts)
    first_face = len(mesh.faces)
    add_part(mesh, colors, slat, color)
    mesh.verts.ensure_lookup_table()
    # Tint only the cut ends. The existing bevel interpolates into the long faces.
    axis = Vector((float(grain_axis == 0), float(grain_axis == 1), 0))
    if rotation is not None:
        axis = rotation @ axis
    center = Vector(position)
    end = dims[grain_axis] / 2
    to_local = rotation.transposed() if rotation is not None else Matrix.Identity(3)
    if grain_uv is not None:
        mesh.faces.ensure_lookup_table()
        across = 1 - grain_axis
        # Stagger the same texture across boards. The cut ends keep a uniform
        # roughness sample and retain the existing end-grain tint.
        phase = 0.57 * center.y + 1.31 * center.z
        for index in range(first_face, len(mesh.faces)):
            face = mesh.faces[index]
            face.normal_update()
            normal = to_local @ face.normal
            end_face = abs(normal[grain_axis]) > 0.99
            for loop in face.loops:
                local = to_local @ (loop.vert.co - center)
                loop[grain_uv].uv = (0.5, 0.5) if end_face else (
                    local[grain_axis] / 2 + phase,
                    (local[across] + local.z) / 0.19 + phase,
                )
    if slat_normals is not None:
        inner_extents = [length / 2 - chamfer for length in dims]
    for index in range(first_vertex, len(mesh.verts)):
        vertex = mesh.verts[index]
        if slat_normals is not None:
            # The bevel wraps an inset box. Derive its normal in board space
            # so the large faces stay flat even on the inclined backrest.
            offset = to_local @ (vertex.co - center)
            nearest = Vector(tuple(max(-extent, min(extent, value))
                                   for value, extent in zip(offset, inner_extents)))
            slat_normals[vertex] = (to_local.transposed() @ (offset - nearest)).normalized()
        distance = abs((vertex.co - center).dot(axis))
        if math.isclose(distance, end, abs_tol=1e-6):
            colors[vertex] = END_GRAIN[color]
        # The seat and armrest boards are horizontal. Their bevel vertices
        # carry the fade into the side faces while the underside keeps its stain.
        if sun_faded and vertex.co.z > center.z:
            colors[vertex] = SUN_FADED[colors[vertex]]


def add_socket_head(mesh, colors, surface, orientation=None, *, button_head=False):
    """Model a low-profile fastener with a blind hex socket."""
    head = bmesh.new()
    x, y, surface_z = surface if orientation is None else (0, 0, 0)
    rings = []
    sides = 12 if button_head else 6
    shoulder = ((0.009, 0.0003), (0.0075, 0.0018), (0.005, 0.002)) if button_head else (
        (0.007, 0.002),
    )
    profile = ((0.009, -0.001), *shoulder, (0.0035, 0.002), (0.0035, 0.0008))
    for index, (radius, height) in enumerate(profile):
        ring = []
        for side in range(sides):
            angle = math.tau * side / sides
            # Keep the socket flats straight with a midpoint on each hex edge.
            midpoint = button_head and index >= len(profile) - 2 and side % 2
            distance = radius * math.cos(math.pi / 6) if midpoint else radius
            ring.append(head.verts.new((x + distance * math.cos(angle),
                                        y + distance * math.sin(angle), surface_z + height)))
        rings.append(ring)
    for outer, inner in zip(rings, rings[1:]):
        for side in range(sides):
            next_side = (side + 1) % sides
            head.faces.new((outer[side], outer[next_side], inner[next_side], inner[side]))
    head.faces.new(rings[-1])
    if orientation is not None:
        for vertex in head.verts:
            vertex.co = surface + orientation @ vertex.co
    # Smooth the crown while keeping the recessed drive walls flat.
    add_part(mesh, colors, head, FASTENER, smooth=button_head)
    if button_head:
        mesh.faces.ensure_lookup_table()
        for index in range(len(mesh.faces) - sides - 1, len(mesh.faces)):
            mesh.faces[index].smooth = False
    mesh.verts.ensure_lookup_table()
    vertex_count = len(mesh.verts)
    for index in range(vertex_count - len(rings[-1]), vertex_count):
        colors[mesh.verts[index]] = SOCKET_FLOOR


def add_domed_cap_nut(mesh, colors, center, orientation):
    """Model an illustrative acorn nut with a hex wrenching base."""
    directions = [
        Vector((math.cos(math.tau * side / 12), math.sin(math.tau * side / 12), 0))
        for side in range(12)
    ]
    dome_radius = 0.0085

    def vertex(position):
        result = mesh.verts.new(center + orientation @ position)
        colors[result] = ANCHOR_HEAD
        return result

    def ring(radius, height, hexagonal=False):
        return [
            vertex(direction * (radius * math.cos(math.pi / 6) if hexagonal and side % 2
                                else radius) + Vector((0, 0, height)))
            for side, direction in enumerate(directions)
        ]

    # The open base is buried in the washer. Midpoints keep the hex flats
    # straight while matching the vertex count of the circular crown.
    rings = [ring(0.013, -0.004, True), ring(0.013, 0.0005, True)]
    rings.extend(
        ring(dome_radius * math.cos(angle), 0.002 + dome_radius * math.sin(angle))
        for angle in (0, math.pi / 6, math.pi / 3)
    )
    for index, (lower, upper) in enumerate(zip(rings, rings[1:])):
        for side in range(12):
            following = (side + 1) % 12
            face = mesh.faces.new((lower[side], lower[following], upper[following], upper[side]))
            face.smooth = index >= 2
    tip = vertex(Vector((0, 0, 0.002 + dome_radius)))
    for side in range(12):
        mesh.faces.new((rings[-1][side], rings[-1][(side + 1) % 12], tip)).smooth = True


def add_back_fastener(mesh, colors, slat_center, rotation, x, *, capped, button_head):
    orientation = rotation @ Matrix.Rotation(math.pi / 2, 3, 'X')
    if capped or button_head:
        surface = Vector(slat_center) + rotation @ Vector((x, -0.016, 0))
        add_socket_head(mesh, colors, surface, orientation, button_head=button_head)
    else:
        head = bmesh.new()
        bmesh.ops.create_cone(head, cap_ends=True, segments=8,
                              radius1=0.0085, radius2=0.0065, depth=0.004)
        center = Vector(slat_center) + rotation @ Vector((x, -0.017, 0))
        for vertex in head.verts:
            vertex.co = center + orientation @ vertex.co
        bmesh.ops.recalc_face_normals(head, faces=list(head.faces))
        add_part(mesh, colors, head, FASTENER)

    # Align the rear cap nut with the front head. The post's rear face
    # is about 49 mm behind the slat center along this axis.
    rear_orientation = rotation @ Matrix.Rotation(-math.pi / 2, 3, 'X')
    rear_offset = 0.0515
    if capped:
        # The washer straddles the post face and its center is hidden by
        # the cap nut. Embed the open nut base 1 mm into the washer.
        washer_center = Vector(slat_center) + rotation @ Vector((x, 0.050, 0))
        washer = make_cyl(0.016, 0.016, 0.004, 12, washer_center,
                          rot=rear_orientation, cap_bot=False)
        add_part(mesh, colors, washer, WASHER)
        rear_offset = 0.055
    rear_center = Vector(slat_center) + rotation @ Vector((x, rear_offset, 0))
    if capped:
        add_domed_cap_nut(mesh, colors, rear_center, rear_orientation)
    else:
        nut = make_cyl(0.013, 0.010, 0.008, 6, rear_center,
                       rot=rear_orientation, cap_bot=False)
        add_part(mesh, colors, nut, ANCHOR_HEAD)


def add_grain_finish(material, *, with_color=False):
    """Pack seamless directional maps for the timber's glTF material."""
    width, height = 64, 128
    image = bpy.data.images.new("Weathered timber roughness", width, height, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    pixels = []
    color_pixels = []
    for row in range(height):
        across = math.tau * (row + 0.5) / height
        for column in range(width):
            length = math.tau * (column + 0.5) / width
            grain = across + 0.027 * math.sin(length + 3 * across)
            roughness = (0.63 + 0.085 * math.sin(13 * grain)
                         + 0.055 * math.sin(23 * grain + length)
                         + 0.047 * math.sin(5 * across - 2 * length))
            pixels.extend((roughness, roughness, roughness, 1.0))
            if with_color:
                # Uneven growth bands and a gentle lengthwise drift break up
                # the uniform board tint. Vertex colors still set the palette.
                band = math.sin(9 * grain + 1.25 * math.sin(3 * across + length))
                variation = 0.045 * (1 + band) + 0.020 * (1 + math.sin(4 * grain - length))
                tint = 1.0 - variation
                color_pixels.extend((tint, tint, tint, 1.0))
    image.pixels.foreach_set(pixels)
    image.pack()

    nodes = material.node_tree.nodes
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = image
    channel = nodes.new("ShaderNodeSeparateColor")
    links = material.node_tree.links
    links.new(texture.outputs["Color"], channel.inputs["Color"])
    links.new(channel.outputs["Green"], nodes.get("Principled BSDF").inputs["Roughness"])
    if with_color:
        color_image = bpy.data.images.new("Weathered timber color multiplier", width, height, alpha=False)
        color_image.pixels.foreach_set(color_pixels)
        color_image.pack()
        color_texture = nodes.new("ShaderNodeTexImage")
        color_texture.image = color_image
        links.new(color_texture.outputs["Color"], nodes.get("Principled BSDF").inputs["Base Color"])


def export_bench(mesh, colors, filename, *, stainless_fasteners=False, slat_normals=None):
    # Each board is a separate part with a timber palette color at every vertex.
    for face in mesh.faces:
        face.material_index = int(all(colors[vertex] in TIMBER_COLORS for vertex in face.verts))
        if stainless_fasteners and all(colors[vertex] in STAINLESS_COLORS for vertex in face.verts):
            face.material_index = 2

    asset = bpy.data.meshes.new("Asset")
    mesh.to_mesh(asset)
    attr = asset.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    for vertex in mesh.verts:
        color = colors[vertex]
        if stainless_fasteners:
            color = STAINLESS_COLORS.get(color, color)
        attr.data[vertex.index].color = (*map(srgb_to_linear, color), 1.0)
    if slat_normals:
        normals_by_index = {vertex.index: normal for vertex, normal in slat_normals.items()}
        for face in asset.polygons:
            if all(index in normals_by_index for index in face.vertices):
                face.use_smooth = True
        # A zero vector uses the default corner normal for the rest of the bench.
        asset.normals_split_custom_set([
            normals_by_index.get(loop.vertex_index, (0, 0, 0)) for loop in asset.loops
        ])
    mesh.free()
    hardware_name, hardware_roughness = (
        ("Satin powder-coated hardware", 0.55) if filename == SATIN_HARDWARE_FILENAME
        else ("Matte coated hardware", 0.78)
    )
    # The exposed powder coat is dielectric even though the substrate is steel.
    asset.materials.append(make_pbr_material(hardware_name, roughness=hardware_roughness, metallic=0.0))
    timber_name, timber_roughness = {
        MATTE_TIMBER_FILENAME: ("Matte weathered timber", 0.82),
        SATIN_TIMBER_FILENAME: ("Satin oil-stained timber", 0.46),
    }.get(filename, ("Low-sheen oil-stained timber", 0.62))
    timber = make_pbr_material(timber_name, roughness=timber_roughness, metallic=0.0)
    grain_color = filename == GRAIN_COLOR_FILENAME
    weathered_grain = grain_color or filename == WEATHERED_GRAIN_FILENAME
    if weathered_grain:
        add_grain_finish(timber, with_color=grain_color)
    asset.materials.append(timber)
    if stainless_fasteners:
        asset.materials.append(make_pbr_material("Satin stainless fasteners", roughness=0.52,
                                                 metallic=0.85))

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
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=weathered_grain,
        # glTF multiplies the base-color texture by COLOR_0. Keep the palette
        # even when the Blender Base Color socket is driven by the texture.
        export_vertex_color="ACTIVE" if grain_color else "MATERIAL",
        export_attributes=True,
        export_extras=True,
        export_materials="EXPORT",
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )


def main():
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--armrest-caps", action="store_true")
    variants.add_argument("--chamfered-anchor-heads", action="store_true")
    variants.add_argument("--center-back-support", action="store_true")
    variants.add_argument("--rounded-seat-edge", action="store_true")
    variants.add_argument("--smooth-seat-edge", action="store_true")
    variants.add_argument("--smooth-seat-slats", action="store_true")
    variants.add_argument("--seat-support-cap", action="store_true")
    variants.add_argument("--back-post-caps", action="store_true")
    variants.add_argument("--matte-timber", action="store_true")
    variants.add_argument("--satin-timber", action="store_true")
    variants.add_argument("--rounded-foot-plates", action="store_true")
    variants.add_argument("--relieved-foot-plates", action="store_true")
    variants.add_argument("--button-head-seat-fasteners", action="store_true")
    variants.add_argument("--button-head-back-fasteners", action="store_true")
    variants.add_argument("--front-stretcher-gussets", action="store_true")
    variants.add_argument("--eased-back-slats", action="store_true")
    variants.add_argument("--smooth-back-slats", action="store_true")
    variants.add_argument("--stainless-fasteners", action="store_true")
    variants.add_argument("--sun-faded-seat", action="store_true")
    variants.add_argument("--armrest-fasteners", action="store_true")
    variants.add_argument("--foot-plate-welds", action="store_true")
    variants.add_argument("--satin-hardware", action="store_true")
    variants.add_argument("--weathered-grain", action="store_true")
    variants.add_argument("--weathered-grain-color", action="store_true")
    variants.add_argument("--smooth-armrest-grips", action="store_true")
    variants.add_argument("--smooth-timber-edges", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    slat_normals = {}
    smooth_seat_slats = args.smooth_seat_slats or args.smooth_timber_edges
    smooth_back_slats = args.smooth_back_slats or args.smooth_timber_edges
    smooth_armrest_grips = args.smooth_armrest_grips or args.smooth_timber_edges
    grain_uv = (mesh.loops.layers.uv.new("Timber grain")
                if args.weathered_grain or args.weathered_grain_color else None)

    for x in (-0.67, 0.67):
        for y in (-0.175, 0.205):
            if args.rounded_foot_plates or args.relieved_foot_plates:
                plate = make_rounded_foot_plate(x, y, relieved=args.relieved_foot_plates)
            else:
                plate = make_box(0.085, 0.090, 0.012, (x, y, 0.006))
                # Ease the exposed rim while retaining the flat ground contact.
                top_edges = [edge for edge in plate.edges if all(v.co.z > 0.01 for v in edge.verts)]
                bmesh.ops.bevel(plate, geom=top_edges, offset=0.003, segments=1, affect='EDGES')
            first_plate_vertex = len(mesh.verts)
            add_part(mesh, colors, plate, FOOT_PLATE)
            # Darken the pavement-facing edge. Vertex colors interpolate up
            # the sidewall to the clean chamfer without adding a material.
            mesh.verts.ensure_lookup_table()
            for index in range(first_plate_vertex, len(mesh.verts)):
                vertex = mesh.verts[index]
                if vertex.co.z < 0.0001:
                    colors[vertex] = FOOT_PLATE_AT_GRADE
            # Keep the heads clear of the leg tube and the washers inside the rim.
            for offset in (-0.032, 0.032):
                anchor_y = y + offset
                head_z = 0.014
                if args.armrest_caps:
                    # Expose 2 mm above the plate and bury the open underside.
                    washer = make_cyl(0.010, 0.010, 0.003, 12, (x, anchor_y, 0.0125),
                                      cap_bot=False)
                    add_part(mesh, colors, washer, WASHER)
                    head_z += 0.002
                top_radius = 0.008 if args.chamfered_anchor_heads else 0.007
                head = make_cyl(0.008, top_radius, 0.006, 6, (x, anchor_y, head_z),
                                cap_bot=False)
                if args.chamfered_anchor_heads:
                    # Keep full-height wrench flats below a narrow highlight at the crown.
                    top_edges = [edge for edge in head.edges
                                 if all(vertex.co.z > head_z for vertex in edge.verts)]
                    bmesh.ops.bevel(head, geom=top_edges, offset=0.001, segments=1,
                                   affect='EDGES')
                add_part(mesh, colors, head, ANCHOR_HEAD)
        add_rail(mesh, colors, (x, -0.175, 0.010), (x, -0.155, 0.630), 0.040)
        add_rail(mesh, colors, (x, 0.205, 0.010), (x, 0.205, 0.425), 0.046)
        if args.foot_plate_welds:
            add_foot_plate_weld(mesh, colors, x, -0.175, 0.040)
            add_foot_plate_weld(mesh, colors, x, 0.205, 0.046)
        back_start, back_end = (x, 0.205, 0.397), (x, 0.316, 0.848)
        back_width = 0.044
        add_rail(mesh, colors, back_start, back_end, back_width)
        if args.back_post_caps:
            axis = (Vector(back_end) - Vector(back_start)).normalized()
            rotation = Vector((0, -1, 0)).rotation_difference(axis).to_matrix()
            add_tube_cap(mesh, colors, back_end, back_width, rotation)
        add_rail(mesh, colors, (x, -0.215, 0.415), (x, 0.233, 0.415), 0.036)
        arm_front, arm_rear = (x, -0.178, 0.624), (x, 0.278, 0.624)
        arm_width = 0.042
        add_rail(mesh, colors, arm_front, arm_rear, arm_width)
        if args.armrest_caps:
            add_tube_cap(mesh, colors, arm_front, arm_width)
        # Round the hand-contact edges and retain the flat underside seated in steel.
        grip_center = Vector((x, 0.005, 0.654))
        grip_dims = (0.056, 0.390, 0.022)
        add_slat(mesh, colors, grip_dims, grip_center,
                 WOOD[2], chamfer=0.009, segments=3, grain_axis=1,
                 sun_faded=args.sun_faded_seat, grain_uv=grain_uv,
                 slat_normals=slat_normals if smooth_armrest_grips else None)
        if args.armrest_fasteners:
            # Inset the two heads from the rounded ends and keep them over the steel tube.
            for offset in (-0.135, 0.135):
                surface = grip_center + Vector((0, offset, grip_dims[2] / 2))
                add_socket_head(mesh, colors, surface, button_head=True)

    # Tie the side frames together and carry the center of the four seat boards.
    add_rail(mesh, colors, (-0.67, 0.205, 0.381), (0.67, 0.205, 0.381), 0.032)
    for x in (-0.67, 0.67):
        add_stretcher_gusset(mesh, colors, x, (0.200, 0.210), 0.376)
    add_rail(mesh, colors, (-0.67, -0.135, 0.389), (0.67, -0.135, 0.389), 0.032)
    if args.front_stretcher_gussets:
        for x in (-0.67, 0.67):
            add_stretcher_gusset(mesh, colors, x, (-0.150, -0.142), 0.384)
    support_front = (0, -0.214, 0.412)
    support_width = 0.038
    add_rail(mesh, colors, support_front, (0, 0.213, 0.412), support_width)
    if args.seat_support_cap:
        add_tube_cap(mesh, colors, support_front, support_width)
    if args.center_back_support:
        # Continue the center seat frame up behind the three back slats.
        # Seat the lower end inside the rear stretcher.
        add_rail(mesh, colors, (0, 0.205, 0.381), (0, 0.313, 0.836), 0.038)

    # Slat gaps stay open for drainage and the chamfers catch grazing light.
    seat_center_z = 0.446
    seat_thickness = 0.033
    seat_surface_z = seat_center_z + seat_thickness / 2
    seat_boards = (
        (-0.183, -0.206, 0.010),  # Ease the board that meets the sitter's legs.
        (-0.061, -0.061, 0.004),
        (0.061, 0.061, 0.004),
        (0.183, 0.183, 0.004),
    )
    for index, ((y, head_y, chamfer), color) in enumerate(zip(seat_boards, WOOD)):
        segments = 1
        if index == 0 and (args.rounded_seat_edge or args.smooth_seat_edge or smooth_seat_slats):
            segments = 4
        elif smooth_seat_slats:
            segments = 3
        smooth = smooth_seat_slats or (index == 0 and args.smooth_seat_edge)
        dims = (1.80, 0.105, seat_thickness)
        center = Vector((0, y, seat_center_z))
        add_slat(mesh, colors, dims, center, color,
                 chamfer=chamfer, segments=segments,
                 sun_faded=args.sun_faded_seat,
                 grain_uv=grain_uv,
                 slat_normals=slat_normals if smooth else None)
        for x in (-0.67, 0.67):
            # Each head sits over a support rail, with its open base buried in wood.
            # Move the front pair toward the leading edge to clear the armrest posts.
            add_socket_head(mesh, colors, (x, head_y, seat_surface_z),
                            button_head=args.button_head_seat_fasteners)
    back_rotation = Matrix.Rotation(math.radians(-14), 3, 'X')
    lower_chamfer, lower_segments = (0.006, 2) if (args.eased_back_slats or args.smooth_back_slats) else (0.004, 1)
    back_boards = (
        (0.568, lower_chamfer, lower_segments),
        (0.692, lower_chamfer, lower_segments),
        (0.816, 0.006, 2),  # Round the exposed backrest crown.
    )
    for (z, chamfer, segments), color in zip(back_boards, WOOD[1:]):
        # Set the rear of each slat into the inclined steel back post.
        y = 0.205 + (z - 0.397) * 0.111 / 0.451 - 0.028
        center = (0, y, z)
        add_slat(mesh, colors, (1.80, 0.032, 0.106), center, color, back_rotation,
                 chamfer=chamfer, segments=segments,
                 grain_uv=grain_uv,
                 slat_normals=slat_normals if smooth_back_slats else None)
        for x in (-0.67, 0.67):
            add_back_fastener(mesh, colors, center, back_rotation, x,
                              capped=args.armrest_caps, button_head=args.button_head_back_fasteners)
        if args.center_back_support:
            # The center screws seat into the tube's front wall.
            surface = Vector(center) + back_rotation @ Vector((0, -0.016, 0))
            orientation = back_rotation @ Matrix.Rotation(math.pi / 2, 3, 'X')
            add_socket_head(mesh, colors, surface, orientation)

    filename = FILENAME
    if args.armrest_caps:
        filename = CAPPED_FILENAME
    elif args.chamfered_anchor_heads:
        filename = CHAMFERED_ANCHORS_FILENAME
    elif args.center_back_support:
        filename = SUPPORTED_FILENAME
    elif args.rounded_seat_edge:
        filename = ROUNDED_SEAT_FILENAME
    elif args.smooth_seat_edge:
        filename = SMOOTH_SEAT_FILENAME
    elif args.smooth_seat_slats:
        filename = SMOOTH_SEAT_SLATS_FILENAME
    elif args.seat_support_cap:
        filename = SEAT_SUPPORT_CAP_FILENAME
    elif args.back_post_caps:
        filename = BACK_POST_CAPS_FILENAME
    elif args.matte_timber:
        filename = MATTE_TIMBER_FILENAME
    elif args.satin_timber:
        filename = SATIN_TIMBER_FILENAME
    elif args.rounded_foot_plates:
        filename = ROUNDED_FEET_FILENAME
    elif args.relieved_foot_plates:
        filename = RELIEVED_FEET_FILENAME
    elif args.button_head_seat_fasteners:
        filename = BUTTON_HEAD_FILENAME
    elif args.button_head_back_fasteners:
        filename = BACK_BUTTON_HEAD_FILENAME
    elif args.front_stretcher_gussets:
        filename = FRONT_GUSSETS_FILENAME
    elif args.eased_back_slats:
        filename = EASED_BACK_SLATS_FILENAME
    elif args.smooth_back_slats:
        filename = SMOOTH_BACK_SLATS_FILENAME
    elif args.stainless_fasteners:
        filename = STAINLESS_FASTENERS_FILENAME
    elif args.sun_faded_seat:
        filename = SUN_FADED_SEAT_FILENAME
    elif args.armrest_fasteners:
        filename = ARMREST_FASTENERS_FILENAME
    elif args.foot_plate_welds:
        filename = FOOT_PLATE_WELDS_FILENAME
    elif args.satin_hardware:
        filename = SATIN_HARDWARE_FILENAME
    elif args.weathered_grain:
        filename = WEATHERED_GRAIN_FILENAME
    elif args.weathered_grain_color:
        filename = GRAIN_COLOR_FILENAME
    elif args.smooth_armrest_grips:
        filename = SMOOTH_ARMREST_FILENAME
    elif args.smooth_timber_edges:
        filename = SMOOTH_TIMBER_FILENAME
    export_bench(mesh, colors, filename, stainless_fasteners=args.stainless_fasteners,
                 slat_normals=slat_normals)


if __name__ == "__main__":
    main()

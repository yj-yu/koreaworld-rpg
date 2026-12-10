"""Generate an illustrative Seoul telescopic bollard in its raised position.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_telescopic_bollard.py
Pass -- --flush-grip to export the unplaced manual-lift crown variant.
Pass -- --beveled-grip to export the unplaced crown with chamfered pocket rims.
Pass -- --rolled-lip to export the unplaced rounded socket variant.
Pass -- --satin-band to export the unplaced visibility band finish study.
Pass -- --splash-weathering to export the unplaced shaft finish study.
Pass -- --rounded-band-shoulders to export the unplaced band edge study.
Pass -- --matte-steel to export the unplaced low-gloss steel study.
Pass -- --band-seam to export the unplaced visibility film with a butt joint.
Pass -- --brushed-steel to export the unplaced axial brush finish.
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, make_pbr_material

FILENAME = "seoul-bollard-illustrative-telescopic.glb"
GRIP_FILENAME = "seoul-bollard-illustrative-telescopic-flush-grip.glb"
BEVELED_GRIP_FILENAME = "seoul-bollard-illustrative-telescopic-beveled-grip.glb"
ROLLED_LIP_FILENAME = "seoul-bollard-illustrative-telescopic-rolled-lip.glb"
SATIN_BAND_FILENAME = "seoul-bollard-illustrative-telescopic-satin-band.glb"
SPLASH_FILENAME = "seoul-bollard-illustrative-telescopic-splash-weathering.glb"
ROUNDED_BAND_FILENAME = "seoul-bollard-illustrative-telescopic-rounded-band-shoulders.glb"
MATTE_STEEL_FILENAME = "seoul-bollard-illustrative-telescopic-matte-steel.glb"
BAND_SEAM_FILENAME = "seoul-bollard-illustrative-telescopic-band-seam.glb"
BRUSHED_FILENAME = "seoul-bollard-illustrative-telescopic-brushed-steel.glb"
SIDES = 24
STEEL, SEAL, BAND = range(3)

# Radius and height in meters, followed by the finish on the strip to the
# next ring. The folded profile forms the socket lip and inner wiper reveal.
PROFILE = (
    (0.108, -0.220, STEEL),
    (0.108, -0.002, STEEL),
    (0.105, 0.002, STEEL),
    (0.086, 0.002, STEEL),
    (0.082, 0.001, SEAL),
    (0.080, 0.0005, SEAL),
    (0.073, 0.0005, SEAL),
    (0.073, 0.011, STEEL),
    (0.074, 0.015, STEEL),
    (0.074, 0.672, STEEL),
    (0.073, 0.676, BAND),
    (0.073, 0.735, STEEL),
    (0.074, 0.739, STEEL),
    (0.074, 0.829, STEEL),
    (0.073, 0.842, STEEL),
    (0.069, 0.850, STEEL),
    (0.060, 0.854, STEEL),
)
FINISHES = (
    ("Satin steel", (0.47, 0.50, 0.53), 0.37, 0.78),
    ("Dark socket wiper", (0.022, 0.025, 0.028), 0.83, 0.0),
    ("Amber visibility insert", (0.88, 0.46, 0.060), 0.5, 0.0),
)


def add_grip_crown(vertices, faces, finishes, bevel=0.0):
    """Split the crown into a fixed flush grip and two finger pockets."""
    outer = len(vertices) - SIDES
    inner = len(vertices)
    crown_height = PROFILE[-1][1]
    for x, y, z in vertices[outer:]:
        vertices.append((x * 0.6, y * 0.6, z))
    for i in range(SIDES):
        j = (i + 1) % SIDES
        faces.append((outer + i, outer + j, inner + j, inner + i))
        finishes.append(STEEL)

    # The two chords leave a 19 mm wide strip at crown height.
    faces.append(tuple(inner + i for i in (5, 6, 7, 17, 18, 19)))
    finishes.append(STEEL)
    for perimeter in (range(7, 18), (*range(19, 24), *range(6))):
        opening = [inner + i for i in perimeter]
        if bevel:
            # Offset the convex rim inward by the same amount along every
            # edge, including the straight edge on the grip.
            outline = [Vector(vertices[i][:2]) for i in opening]
            inset = len(vertices)
            for i, corner in enumerate(outline):
                incoming = (corner - outline[i - 1]).normalized()
                outgoing = (outline[(i + 1) % len(outline)] - corner).normalized()
                left = Vector((-incoming.y, incoming.x))
                right = Vector((-outgoing.y, outgoing.x))
                point = corner + (left + right) * (bevel / (1 + left.dot(right)))
                vertices.append((*point, crown_height - bevel))
            for i, top in enumerate(opening):
                j = (i + 1) % len(opening)
                faces.append((top, opening[j], inset + j, inset + i))
                finishes.append(STEEL)
            opening = list(range(inset, inset + len(outline)))
        floor = len(vertices)
        for i in opening:
            x, y, _ = vertices[i]
            vertices.append((x, y, crown_height - 0.018))
        for i, top in enumerate(opening):
            j = (i + 1) % len(opening)
            faces.append((top, opening[j], floor + j, floor + i))
            finishes.append(STEEL)
        faces.append(tuple(range(floor, floor + len(opening))))
        finishes.append(STEEL)


def round_band_shoulders(profile, crisp_rings):
    # The two steel shoulders ease into the shaft and the recessed band.
    # Keep the full amber face and both end radii from the original profile.
    rounded_profile = []
    rounded_crisp_rings = set()
    for index, (radius, height, finish) in enumerate(profile):
        if index in crisp_rings and index not in (9, 10, 11, 12):
            rounded_crisp_rings.add(len(rounded_profile))
        rounded_profile.append((radius, height, finish))
        if index in (9, 11):
            next_radius, next_height, _ = profile[index + 1]
            for step in range(1, 4):
                fraction = step / 4
                ease = (1 - math.cos(math.pi * fraction)) / 2
                rounded_profile.append((
                    radius + (next_radius - radius) * ease,
                    height + (next_height - height) * fraction,
                    finish,
                ))
    return rounded_profile, rounded_crisp_rings


def add_axial_brushing(mesh, material, first_profile_face, profile_face_count):
    """Map a periodic roughness grain onto the raised shaft."""
    width, height = 256, 16
    image = bpy.data.images.new("Axial steel roughness", width, height, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    rng = random.Random(421)
    grain = [rng.uniform(-0.12, 0.12) for _ in range(width)]
    phase = [rng.uniform(0, math.tau) for _ in range(width)]
    pixels = []
    for row in range(height):
        for offset, angle in zip(grain, phase):
            roughness = 0.37
            if 2 <= row <= height - 3:
                roughness += offset + 0.028 * math.sin(angle + row * 0.45)
            pixels.extend((0.0, roughness, 1.0, 1.0))
    image.pixels.foreach_set(pixels)
    image.pack()

    nodes = material.node_tree.nodes
    links = material.node_tree.links
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = image
    channels = nodes.new("ShaderNodeSeparateColor")
    links.new(texture.outputs["Color"], channels.inputs["Color"])
    bsdf = nodes.get("Principled BSDF")
    links.new(channels.outputs["Green"], bsdf.inputs["Roughness"])

    uv = mesh.uv_layers.new(name="Axial brushing")
    shaft_start = first_profile_face + 8 * SIDES
    for polygon in mesh.polygons:
        on_shaft = shaft_start <= polygon.index < profile_face_count
        seam = on_shaft and (polygon.index - first_profile_face) % SIDES == SIDES - 1
        for loop_index in polygon.loop_indices:
            vertex_index = mesh.loops[loop_index].vertex_index
            side = vertex_index % SIDES
            u = 1.0 if seam and side == 0 else side / SIDES
            z = mesh.vertices[vertex_index].co.z
            v = 0.20 + 0.60 * z / PROFILE[-1][1] if on_shaft else 0.5 / height
            uv.data[loop_index].uv = (u, v)


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    variants = ("--flush-grip", "--beveled-grip", "--rolled-lip", "--satin-band", "--splash-weathering",
                "--rounded-band-shoulders", "--matte-steel", "--band-seam", "--brushed-steel")
    if args and (len(args) != 1 or args[0] not in variants):
        raise ValueError(f"Expected at most one variant from {', '.join(variants)}")
    beveled_grip = args == ["--beveled-grip"]
    flush_grip = args == ["--flush-grip"] or beveled_grip
    satin_band = args == ["--satin-band"]
    splash_weathering = args == ["--splash-weathering"]
    matte_steel = args == ["--matte-steel"]
    brushed_steel = args == ["--brushed-steel"]
    profile = PROFILE
    crisp_rings = {0, 2, 3, 5, 6, 7, 9, 10, 11, 12, len(PROFILE) - 1}
    filename = GRIP_FILENAME if flush_grip else FILENAME
    if beveled_grip:
        filename = BEVELED_GRIP_FILENAME
    if satin_band:
        filename = SATIN_BAND_FILENAME
    if matte_steel:
        filename = MATTE_STEEL_FILENAME
    if brushed_steel:
        filename = BRUSHED_FILENAME
    if args == ["--rolled-lip"]:
        # Roll the exposed edge over a 5 mm quarter round. Maintain the
        # socket footprint, top height and inner wiper seat.
        rolled_edge = tuple(
            (0.103 + 0.005 * math.cos(angle), -0.003 + 0.005 * math.sin(angle), STEEL)
            for angle in (math.pi * step / 8 for step in range(5))
        )
        profile = (PROFILE[0], *rolled_edge, *PROFILE[3:])
        offset = len(profile) - len(PROFILE)
        crisp_rings = {0} | {ring + offset for ring in crisp_rings if ring >= 3}
        filename = ROLLED_LIP_FILENAME
    if splash_weathering:
        # The added ring ends the splash gradient on the cylindrical shaft.
        # Keep the original radius and leave the socket and tape profiles intact.
        fade_ring = 9
        profile = (*profile[:fade_ring], (0.074, 0.150, STEEL), *profile[fade_ring:])
        crisp_rings = {ring + (ring >= fade_ring) for ring in crisp_rings}
        filename = SPLASH_FILENAME
    if args == ["--rounded-band-shoulders"]:
        profile, crisp_rings = round_band_shoulders(profile, crisp_rings)
        filename = ROUNDED_BAND_FILENAME
    clear_scene()
    rim = [
        (math.cos(angle), math.sin(angle))
        for angle in (math.tau * i / SIDES for i in range(SIDES))
    ]
    seam_side = None
    if args == ["--band-seam"]:
        # A 3 mm gap exposes the steel substrate where the film ends meet.
        # Split one existing facet so the original silhouette stays intact.
        start, end = (Vector(point) for point in rim[:2])
        half_gap = 0.0015 / (PROFILE[10][0] * (end - start).length)
        seam_side = 1
        rim[1:1] = [tuple(start.lerp(end, 0.5 + offset)) for offset in (-half_gap, half_gap)]
        filename = BAND_SEAM_FILENAME
    sides = len(rim)
    vertices = [
        (radius * x, radius * y, height)
        for radius, height, _ in profile
        for x, y in rim
    ]

    def cap(indices):
        if seam_side is None:
            return [tuple(indices)]
        # Fan from the opposite side so the subdivided facet stays on
        # the boundary without producing collinear cap triangles.
        midpoint = sides // 2
        ordered = indices[midpoint:] + indices[:midpoint]
        return [(ordered[0], a, b) for a, b in zip(ordered[1:], ordered[2:])]

    faces = cap(list(reversed(range(sides))))
    first_profile_face = len(faces)
    finishes = [STEEL] * first_profile_face
    for ring, (_, _, finish) in enumerate(profile[:-1]):
        lower = ring * sides
        upper = lower + sides
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((lower + i, lower + j, upper + j, upper + i))
            finishes.append(STEEL if finish == BAND and i == seam_side else finish)
    profile_face_count = len(faces)
    if flush_grip:
        add_grip_crown(vertices, faces, finishes, bevel=0.002 if beveled_grip else 0.0)
    else:
        crown_faces = cap(list(range(len(vertices) - sides, len(vertices))))
        faces.extend(crown_faces)
        finishes.extend([STEEL] * len(crown_faces))

    mesh = bpy.data.meshes.new("Telescopic bollard")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    if splash_weathering:
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        clean_steel = FINISHES[STEEL][1]
        road_grime = (0.23, 0.19, 0.15)
        for vertex, (x, y, height) in zip(colors.data, vertices):
            coverage = 0.0
            if 0.010 <= height < 0.150:
                angle = math.atan2(y, x)
                variation = 0.68 + 0.20 * math.cos(3 * angle) + 0.12 * math.sin(7 * angle)
                coverage = variation * (0.150 - height) / 0.140
            vertex.color = tuple(
                clean + coverage * (dirty - clean)
                for clean, dirty in zip(clean_steel, road_grime)
            ) + (1.0,)
    for finish, (name, color, roughness, metallic) in enumerate(FINISHES):
        if matte_steel and finish == STEEL:
            # Approximate the broad highlight of bead-blasted steel.
            name, roughness = "Matte steel", 0.58
        if satin_band and finish == BAND:
            # Directional dielectric sheen on the face of the amber film.
            roughness = 0.24
        material = make_pbr_material(name, roughness, metallic)
        nodes = material.node_tree.nodes
        if not (splash_weathering and finish == STEEL):
            nodes.remove(nodes.get("Color Attribute"))
            nodes.get("Principled BSDF").inputs["Base Color"].default_value = (*color, 1.0)
        mesh.materials.append(material)
    for polygon, finish in zip(mesh.polygons, finishes):
        polygon.material_index = finish
        polygon.use_smooth = first_profile_face <= polygon.index < profile_face_count
    if brushed_steel:
        add_axial_brushing(mesh, mesh.materials[STEEL], first_profile_face, profile_face_count)
    # Isolate planar ledges from the long walls to keep the base and tape
    # edges crisp. Leave the rolled crown rings smooth across their bends.
    for edge in mesh.edges:
        first, second = (vertex // sides for vertex in edge.vertices)
        edge.use_edge_sharp = first == second and first in crisp_rings

    obj = bpy.data.objects.new("Illustrative telescopic bollard", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    obj["provenance"] = "illustrative"
    obj["placement"] = "unplaced"
    bpy.ops.export_scene.gltf(
        filepath=str(Path(OUT_DIR) / filename),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_texcoords=brushed_steel,
        export_extras=True,
        export_animations=False,
    )


if __name__ == "__main__":
    main()

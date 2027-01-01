"""Generate an illustrative, unplaced Seoul villa parking hoop in Blender.

Run with Blender --background --python scripts/blender/gen_illustrative_parking_hoop.py.
Append -- --anchor-washers to export the separate unplaced variant.
Append -- --retained-pivots to export the anchor-washer variant with retained pins.
Append -- --visibility-bands to export the retained-pivot variant with red bands.
Blender -Y (glTF +Z) is the approach side. Z=0 is the underside of both feet.
"""

import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-parking-hoop-illustrative.glb"
ANCHOR_VARIANT = "seoul-parking-hoop-illustrative-anchor-washers.glb"
PIVOT_VARIANT = "seoul-parking-hoop-illustrative-retained-pivots.glb"
BAND_VARIANT = "seoul-parking-hoop-illustrative-visibility-bands.glb"
HALF_SPAN = 0.36
BEND = 0.10
PIVOT = 0.068
SHOULDER = 0.43
YELLOW = (0.92, 0.66, 0.15)
CHARCOAL = (0.23, 0.25, 0.25)
ZINC = (0.59, 0.61, 0.60)


def hoop(visibility_bands=False):
    """Sweep one continuous round tube from the left pivot to the right pivot."""
    path = [(-HALF_SPAN, PIVOT, math.pi)]
    # A 1 mm color transition at each edge represents the edge of the tape.
    band_edges = (0.294, 0.295, 0.360, 0.361)
    if visibility_bands:
        path.extend((-HALF_SPAN, z, math.pi) for z in band_edges)
    for center, start in ((-HALF_SPAN + BEND, math.pi),
                          (HALF_SPAN - BEND, math.pi / 2)):
        for step in range(5):
            angle = start - step * math.pi / 8
            path.append((center + BEND * math.cos(angle),
                         SHOULDER + BEND * math.sin(angle), angle))
    if visibility_bands:
        path.extend((HALF_SPAN, z, 0) for z in reversed(band_edges))
    path.append((HALF_SPAN, PIVOT, 0))

    mesh = bmesh.new()
    sides = 10
    radius = 0.026
    rings = []
    for x, z, angle in path:
        ring = []
        for side in range(sides):
            theta = 2 * math.pi * side / sides
            offset = radius * math.cos(theta)
            ring.append(mesh.verts.new((
                x + offset * math.cos(angle), radius * math.sin(theta),
                z + offset * math.sin(angle),
            )))
        rings.append(ring)

    for first, second in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            mesh.faces.new((first[i], first[j], second[j], second[i]))
    mesh.faces.new(rings[0])
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def retained_pivot(mesh, colors, x):
    """Mirror the headed axle so the head is outboard on both feet."""
    outward = math.copysign(1, x)
    pin = bmesh.new()
    # Axial offsets from the hoop leg. The fork ends at ±42 mm.
    profile = ((-0.053, 0.011), (-0.051, 0.013), (-0.048, 0.013),
               (-0.048, 0.0105), (-0.044, 0.0105), (-0.044, 0.013),
               (0.041, 0.013), (0.041, 0.019), (0.047, 0.019), (0.050, 0.016))
    sides = 12
    rings = [
        [pin.verts.new((x + outward * offset, radius * math.cos(angle),
                        PIVOT + radius * math.sin(angle)))
         for angle in (math.tau * side / sides for side in range(sides))]
        for offset, radius in profile
    ]
    for first, second in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            pin.faces.new((first[side], first[following], second[following], second[side]))
    pin.faces.new(rings[0])
    pin.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(pin, faces=list(pin.faces))
    add_part(mesh, colors, pin, ZINC)

    # Dark spring steel clip, open toward the approach side. Its inner
    # edge overlaps the groove floor and the clip clears the fork face.
    clip = bmesh.new()
    sections = []
    for step in range(13):
        angle = math.radians(-60 + 25 * step)
        sections.append([
            clip.verts.new((x - outward * offset, radius * math.cos(angle),
                            PIVOT + radius * math.sin(angle)))
            for offset, radius in ((0.0445, 0.010), (0.0445, 0.017),
                                   (0.0475, 0.017), (0.0475, 0.010))
        ])
    for first, second in zip(sections, sections[1:]):
        for side in range(4):
            following = (side + 1) % 4
            clip.faces.new((first[side], first[following], second[following], second[side]))
    clip.faces.new(sections[0])
    clip.faces.new(sections[-1])
    bmesh.ops.recalc_face_normals(clip, faces=list(clip.faces))
    add_part(mesh, colors, clip, (0.34, 0.36, 0.36))


def main(anchor_washers=False, retained_pivots=False, visibility_bands=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, hoop(visibility_bands), YELLOW, smooth=True)
    if visibility_bands:
        for vertex in mesh.verts:
            if 0.2945 <= vertex.co.z <= 0.3605:
                colors[vertex] = (0.62, 0.052, 0.042)

    axle_rotation = Matrix.Rotation(math.pi / 2, 3, "Y")
    for x in (-HALF_SPAN, HALF_SPAN):
        foot = make_box(0.144, 0.146, 0.012, (x, 0, 0.006))
        if anchor_washers:
            bmesh.ops.bevel(foot, geom=list(foot.edges), offset=0.002,
                            segments=1, affect="EDGES")
        add_part(mesh, colors, foot, CHARCOAL)
        for offset in (-0.036, 0.036):
            ear = make_box(0.012, 0.076, 0.082, (x + offset, 0, 0.050))
            bmesh.ops.bevel(ear, geom=list(ear.edges), offset=0.003,
                            segments=1, affect="EDGES")
            add_part(mesh, colors, ear, CHARCOAL)
        if retained_pivots:
            retained_pivot(mesh, colors, x)
        else:
            pin = make_cyl(0.013, 0.013, 0.092, 8, (x, 0, PIVOT), rot=axle_rotation)
            add_part(mesh, colors, pin, ZINC)
        for dx in (-0.049, 0.049):
            for y in (-0.050, 0.050):
                bolt_x = x + dx
                bolt_z = 0.015
                if anchor_washers:
                    washer = make_cyl(0.012, 0.012, 0.0025, 12,
                                      (bolt_x, y, 0.013), cap_bot=False)
                    add_part(mesh, colors, washer, (0.44, 0.46, 0.46))
                    bolt_z += 0.0025
                bolt = make_cyl(0.009, 0.008, 0.007, 6, (bolt_x, y, bolt_z),
                                cap_bot=False)
                add_part(mesh, colors, bolt, ZINC)

    # A two-sided spot marker mounts to the crossbar through a short bracket.
    add_part(mesh, colors, make_box(0.040, 0.035, 0.066, (0, 0, 0.492)), CHARCOAL)
    sign_rotation = Matrix.Rotation(math.pi / 2, 3, "X")
    marker = make_cyl(0.082, 0.082, 0.015, 20, (0, 0, 0.405), rot=sign_rotation)
    add_part(mesh, colors, marker, (0.69, 0.18, 0.12))
    for y in (-0.008, 0.008):
        bar = make_box(0.110, 0.002, 0.024, (0, y, 0.405))
        add_part(mesh, colors, bar, (0.90, 0.88, 0.80))

    filename = ANCHOR_VARIANT if anchor_washers else FILENAME
    if retained_pivots:
        filename = PIVOT_VARIANT
    if visibility_bands:
        filename = BAND_VARIANT
    finalize_and_export(filename, mesh, colors, roughness=0.67, metallic=0.12,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--anchor-washers", action="store_true")
    variants.add_argument("--retained-pivots", action="store_true")
    variants.add_argument("--visibility-bands", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(anchor_washers=args.anchor_washers or args.retained_pivots or args.visibility_bands,
         retained_pivots=args.retained_pivots or args.visibility_bands,
         visibility_bands=args.visibility_bands)

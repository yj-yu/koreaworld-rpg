"""Generate an original, unplaced Seoul lane delineator study.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_lane_delineator.py
"""
import math
import argparse
import sys
from pathlib import Path

import bmesh
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, make_pbr_material

FILENAME = "seoul-lane-delineator-illustrative.glb"
CROWN_FILENAME = "seoul-lane-delineator-illustrative-recessed-crown.glb"
WASHER_FILENAME = "seoul-lane-delineator-illustrative-anchor-washers.glb"
HARDWARE_FILENAME = "seoul-lane-delineator-illustrative-satin-hardware.glb"
ROUNDER_FILENAME = "seoul-lane-delineator-illustrative-rounder-profile.glb"
RECESSED_BANDS_FILENAME = "seoul-lane-delineator-illustrative-recessed-bands.glb"
ORANGE = (0.94, 0.35, 0.05, 1.0)
SHEETING = (0.91, 0.91, 0.87, 1.0)
ANCHOR = (0.33, 0.34, 0.35, 1.0)
WASHER = (0.48, 0.49, 0.50, 1.0)

# Height, radius, and material for the surface from this ring to the next.
# All dimensions are illustrative and in meters.
POST_BASE = (
    (0.000, 0.096, 0),
    (0.003, 0.100, 0),
    (0.012, 0.100, 0),
    (0.017, 0.094, 0),
    (0.017, 0.063, 0),
    (0.022, 0.055, 0),
    (0.035, 0.047, 0),
    (0.055, 0.043, 0),
)

RAISED_BANDS = (
    (0.511, 0.040, 0),
    (0.513, 0.041, 1),
    (0.571, 0.041, 0),
    (0.573, 0.040, 0),
    (0.637, 0.039, 0),
    (0.639, 0.040, 1),
    (0.697, 0.040, 0),
    (0.699, 0.039, 0),
)

# Molded orange shoulders ease inward to the seated sheeting.
RECESSED_BANDS = (
    (0.511, 0.040, 0),
    (0.512, 0.0398, 0),
    (0.513, 0.0385, 1),
    (0.571, 0.0385, 0),
    (0.572, 0.0398, 0),
    (0.573, 0.040, 0),
    (0.637, 0.039, 0),
    (0.638, 0.0388, 0),
    (0.639, 0.0375, 1),
    (0.697, 0.0375, 0),
    (0.698, 0.0388, 0),
    (0.699, 0.039, 0),
)

POST_CROWN = (
    (0.733, 0.038, 0),
    (0.746, 0.034, 0),
    (0.750, 0.028, 0),
)

# Run inward over the molded rim, then down to a flat recessed floor.
RECESSED_CROWN = (
    (0.750, 0.024, 0),
    (0.748, 0.022, 0),
    (0.740, 0.021, 0),
    (0.737, 0.018, 0),
)


# Four molded gussets blend from the flange into the lower neck.
# The heights match existing rings, so the ribs add no mesh faces.
GUSSET_EXTENSION = {(0.017, 0.063): 0.007, (0.022, 0.055): 0.014, (0.035, 0.047): 0.009}


def lathe(mesh, colors, profile, sides, center, body_color, smooth, gussets=None, flat_top=False,
          material_override=None):
    rings = []
    for height, radius, _ in profile:
        extension = gussets.get((height, radius), 0) if gussets else 0
        ring = []
        for i in range(sides):
            angle = math.tau * i / sides
            # Keep the four diagonal peaks and their 45-degree angular width
            # when sampling the molded neck at a higher resolution.
            distance_to_peak = abs(i % (sides // 4) - sides // 8)
            gusset_weight = max(0, 1 - 16 * distance_to_peak / sides)
            local_radius = radius + extension * gusset_weight
            ring.append(mesh.verts.new((center[0] + local_radius * math.cos(angle),
                                        center[1] + local_radius * math.sin(angle), height)))
        rings.append(ring)

    bottom = mesh.faces.new(reversed(rings[0]))
    for (_, _, material), lower, upper in zip(profile, rings, rings[1:]):
        for i in range(sides):
            face = mesh.faces.new((lower[i - 1], lower[i], upper[i], upper[i - 1]))
            face.smooth = smooth
            face.material_index = material if material_override is None else material_override
    top = mesh.faces.new(rings[-1])
    top.smooth = smooth and not flat_top
    if material_override is not None:
        bottom.material_index = top.material_index = material_override

    if smooth:
        # The bearing surface stays flat between the two soft flange edges.
        for ring in rings[3:5]:
            for i, vertex in enumerate(ring):
                edge = mesh.edges.get((ring[i - 1], vertex))
                edge.smooth = False

    for ring in rings:
        for vertex in ring:
            for loop in vertex.link_loops:
                loop[colors] = SHEETING if loop.face.material_index == 1 else body_color


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--recessed-crown", action="store_true", help="Export the unplaced crown variant")
    variant.add_argument("--anchor-washers", action="store_true", help="Export the unplaced washer variant")
    variant.add_argument("--satin-hardware", action="store_true", help="Export the unplaced satin hardware variant")
    variant.add_argument("--rounder-profile", action="store_true", help="Export the 24-sided body variant")
    variant.add_argument("--recessed-bands", action="store_true", help="Export the recessed sheeting variant")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh = bmesh.new()
    colors = mesh.loops.layers.color.new("Color")
    rounder_profile = args.rounder_profile or args.recessed_bands
    satin_hardware = args.satin_hardware or rounder_profile
    has_washers = args.anchor_washers or satin_hardware
    recessed_crown = args.recessed_crown or has_washers
    bands = RECESSED_BANDS if args.recessed_bands else RAISED_BANDS
    profile = POST_BASE + bands + POST_CROWN
    if recessed_crown:
        profile += RECESSED_CROWN
    filename = CROWN_FILENAME if recessed_crown else FILENAME
    if has_washers:
        filename = WASHER_FILENAME
    if satin_hardware:
        filename = HARDWARE_FILENAME
    if rounder_profile:
        filename = ROUNDER_FILENAME
    if args.recessed_bands:
        filename = RECESSED_BANDS_FILENAME
    lathe(mesh, colors, profile, 24 if rounder_profile else 16, (0, 0), ORANGE, True,
          gussets=GUSSET_EXTENSION, flat_top=recessed_crown)

    # The two forward anchors form a pair across the direction of travel.
    head = ((0.016, 0.008, 0), (0.023, 0.008, 0), (0.025, 0.006, 0))
    if has_washers:
        # Seat the washer into the flange and bury the bottom of the head.
        # Keep the original bolt height and leave a bevel around the washer rim.
        washer = ((0.016, 0.012, 0), (0.0185, 0.012, 0), (0.020, 0.0105, 0))
        head = ((0.019, 0.008, 0), *head[1:])
    hardware_material = 2 if satin_hardware else None
    for center in ((-0.065, -0.040), (0.065, -0.040), (0, 0.079)):
        if has_washers:
            lathe(mesh, colors, washer, 12, center, WASHER, False, material_override=hardware_material)
        lathe(mesh, colors, head, 6, center, ANCHOR, False, material_override=hardware_material)

    asset = bpy.data.meshes.new("Asset")
    mesh.to_mesh(asset)
    mesh.free()
    asset.materials.append(make_pbr_material("Molded body and anchors", roughness=0.72, metallic=0))
    asset.materials.append(make_pbr_material("Pale visibility sheeting", roughness=0.42, metallic=0))
    if satin_hardware:
        asset.materials.append(make_pbr_material("Satin steel hardware", roughness=0.40, metallic=1.0))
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
        export_texcoords=False,
        export_extras=True,
        export_animations=False,
    )


if __name__ == "__main__":
    main()

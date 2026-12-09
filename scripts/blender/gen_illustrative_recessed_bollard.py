"""Generate an unplaced, illustrative Seoul sidewalk bollard.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_recessed_bollard.py
"""
import math
import sys
from pathlib import Path

import bmesh
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, make_pbr_material

FILENAME = "seoul-bollard-illustrative-recessed.glb"
# Keep the rounded crown and inset band from reading as polygonal hardware
# in close views.
SIDES = 16
SLEEVE = (0.24, 0.25, 0.26)
COLLAR = (0.17, 0.18, 0.19)
BAND = (0.87, 0.79, 0.56)
BAND_BOTTOM = 0.645
BAND_TOP = 0.715
UPPER_BAND_SHOULDER = 0.724
SCUFF_HEIGHT = 0.155
SCUFF_LIGHTENING = {0: 0.068, 1: 0.040, 2: 0.012, SIDES - 1: 0.022}

# Height and radius in meters. The 166 mm sleeve flares into the
# 184 mm socket footprint. The narrow sloped shoulders frame an inset
# visibility band. The upper rings approximate an elliptical crown, tangent
# to the sleeve and to the flat top. The last ring keeps the cap center flat.
PROFILE = (
    (-0.30, 0.066, COLLAR),
    # A short socket wall stands clear of grade, with a chamfer above it.
    (0.0, 0.092, COLLAR),
    (0.008, 0.092, COLLAR),
    (0.016, 0.088, COLLAR),
    # A shallow annular seam separates the sleeve from its flared socket.
    # The seam stays above grade so the pavement cannot hide it.
    (0.034, 0.078, COLLAR),
    (0.037, 0.071, COLLAR),
    (0.043, 0.071, COLLAR),
    (0.047, 0.083, SLEEVE),
    # Coplanar sleeve rings keep one low contact scuff localized in height.
    (0.120, 0.083, SLEEVE),
    (SCUFF_HEIGHT, 0.083, SLEEVE),
    (0.208, 0.083, SLEEVE),
    # Shallow molded seam beneath the visibility band. The sloped sides
    # catch grazing light while the darker floor keeps the recess readable.
    (0.565, 0.083, SLEEVE),
    (0.569, 0.080, COLLAR),
    (0.575, 0.080, COLLAR),
    (0.579, 0.083, SLEEVE),
    (0.636, 0.083, SLEEVE),
    (0.644, 0.079, COLLAR),
    (BAND_BOTTOM, 0.079, COLLAR),
    (BAND_TOP, 0.079, COLLAR),
    (0.716, 0.079, COLLAR),
    (UPPER_BAND_SHOULDER, 0.083, SLEEVE),
    (0.817, 0.083, SLEEVE),
    (0.830, 0.081, SLEEVE),
    (0.840, 0.074, SLEEVE),
    (0.847, 0.064, SLEEVE),
    (0.850, 0.052, SLEEVE),
    (0.850, 0.045, SLEEVE),
)


def main():
    clear_scene()
    mesh = bmesh.new()
    colors = mesh.loops.layers.color.new("Color")
    sleeve_colors = {}
    angles = [math.tau * i / SIDES for i in range(SIDES)]
    rings = []
    for height, radius, color in PROFILE:
        ring = [mesh.verts.new((radius * math.cos(angle), radius * math.sin(angle), height))
                for angle in angles]
        # BMesh BYTE_COLOR stores sRGB values. Blender exports linear COLOR_0.
        for i, vertex in enumerate(ring):
            lighten = SCUFF_LIGHTENING.get(i, 0.0) if height == SCUFF_HEIGHT else 0.0
            sleeve_colors[vertex] = (*(channel + lighten for channel in color), 1.0)
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for (height, _, _), lower, upper in zip(PROFILE, rings, rings[1:]):
        for i in range(SIDES):
            j = (i + 1) % SIDES
            face = mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
            face.smooth = True
            face.material_index = int(height == BAND_BOTTOM)
    mesh.faces.new(rings[-1]).smooth = True

    # The sheeting ends at the strip boundary. Give those shared vertices
    # different colors on the strip and on the charcoal recess walls.
    for face in mesh.faces:
        for loop in face.loops:
            loop[colors] = (*BAND, 1.0) if face.material_index else sleeve_colors[loop.vert]

    # Keep the groove and collar shoulders crisp without faceting the sleeve.
    edges = {frozenset(edge.verts): edge for edge in mesh.edges}
    for (height, _, _), ring in zip(PROFILE, rings):
        if 0.047 < height < 0.565:
            continue  # Continuous sleeve normals across the color-only rings.
        if not 0.0 <= height <= UPPER_BAND_SHOULDER:
            continue
        for i in range(SIDES):
            edges[frozenset((ring[i - 1], ring[i]))].smooth = False

    asset = bpy.data.meshes.new("Asset")
    mesh.to_mesh(asset)
    mesh.free()
    # A rough dielectric finish softens the direct glint on the dark sleeve.
    asset.materials.append(make_pbr_material("Matte sleeve", roughness=0.84, metallic=0.0))
    # Broaden the direct glint so the recessed band reads as satin sheeting.
    asset.materials.append(make_pbr_material("Satin visibility band", roughness=0.48, metallic=0.0))
    obj = bpy.data.objects.new("Asset", asset)
    bpy.context.collection.objects.link(obj)
    obj["provenance"] = "illustrative"
    obj["placement"] = "unplaced"
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=str(Path(OUT_DIR) / FILENAME),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_texcoords=False,
        export_extras=True,
        export_animations=False,
    )


if __name__ == "__main__":
    main()

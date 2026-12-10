"""Generate an illustrative Seoul telescopic bollard in its raised position.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_telescopic_bollard.py
"""
import math
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, make_pbr_material

FILENAME = "seoul-bollard-illustrative-telescopic.glb"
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


def main():
    clear_scene()
    vertices = [
        (radius * math.cos(angle), radius * math.sin(angle), height)
        for radius, height, _ in PROFILE
        for angle in (math.tau * i / SIDES for i in range(SIDES))
    ]
    faces = [tuple(reversed(range(SIDES)))]
    finishes = [STEEL]
    for ring, (_, _, finish) in enumerate(PROFILE[:-1]):
        lower = ring * SIDES
        upper = lower + SIDES
        for i in range(SIDES):
            j = (i + 1) % SIDES
            faces.append((lower + i, lower + j, upper + j, upper + i))
            finishes.append(finish)
    faces.append(tuple(range(len(vertices) - SIDES, len(vertices))))
    finishes.append(STEEL)

    mesh = bpy.data.meshes.new("Telescopic bollard")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for name, color, roughness, metallic in FINISHES:
        material = make_pbr_material(name, roughness, metallic)
        nodes = material.node_tree.nodes
        nodes.remove(nodes.get("Color Attribute"))
        nodes.get("Principled BSDF").inputs["Base Color"].default_value = (*color, 1.0)
        mesh.materials.append(material)
    for polygon, finish in zip(mesh.polygons, finishes):
        polygon.material_index = finish
        polygon.use_smooth = len(polygon.vertices) == 4
    # Isolate planar ledges from the long walls to keep the base and tape
    # edges crisp. Leave the rolled crown rings smooth across their bends.
    crisp_rings = {0, 2, 3, 5, 6, 7, 9, 10, 11, 12, len(PROFILE) - 1}
    for edge in mesh.edges:
        first, second = (vertex // SIDES for vertex in edge.vertices)
        edge.use_edge_sharp = first == second and first in crisp_rings

    obj = bpy.data.objects.new("Illustrative telescopic bollard", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    obj["provenance"] = "illustrative"
    obj["placement"] = "unplaced"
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

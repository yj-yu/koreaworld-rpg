# SPDX-License-Identifier: MIT
"""Build an unplaced satin-metal variant of the existing Seoul park bench kit.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_bench_lamp_finish.py
"""

from pathlib import Path

import bpy


def main():
    models = Path(__file__).resolve().parents[2] / "public" / "models"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(models / "park-bench-lamp.glb"))
    asset, = (obj for obj in bpy.context.scene.objects if obj.type == 'MESH')
    mesh = asset.data
    colors = mesh.color_attributes.active_color
    original, = mesh.materials
    satin = original.copy()
    satin.name = "Satin lantern metal"
    shader = next(node for node in satin.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    shader.inputs["Roughness"].default_value = 0.78
    mesh.materials.append(satin)

    colors_per_vertex = colors.domain == 'POINT'
    metal_faces = 0
    for face in mesh.polygons:
        # The existing lantern occupies the right end of the kit. Only its
        # dark and mid bronze colors qualify, leaving the amber glazing alone.
        vertices = [mesh.loops[loop].vertex_index for loop in face.loop_indices]
        on_lantern = all((asset.matrix_world @ mesh.vertices[i].co).x > 0.8 for i in vertices)
        color_indices = vertices if colors_per_vertex else face.loop_indices
        is_bronze = all(colors.data[i].color[0] < 0.35 for i in color_indices)
        if on_lantern and is_bronze:
            face.material_index = 1
            metal_faces += 1

    if not 0 < metal_faces < len(mesh.polygons):
        raise ValueError("Could not isolate the baseline lantern metal")

    asset["provenance"] = "illustrative"
    asset["placement"] = "unplaced"
    bpy.ops.export_scene.gltf(
        filepath=str(models / "park-bench-lamp-illustrative-satin-metal.glb"),
        export_format='GLB',
        export_extras=True,
        export_texcoords=False,
    )


if __name__ == "__main__":
    main()

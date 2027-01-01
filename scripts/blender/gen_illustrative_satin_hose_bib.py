"""Give the unplaced Seoul hose bib's painted wheel its own dielectric finish.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_satin_hose_bib.py
"""
from pathlib import Path

import bpy


def main():
    models = Path(__file__).resolve().parents[2] / "public" / "models"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(models / "seoul-hose-bib-illustrative.glb"))
    (obj,) = bpy.context.scene.objects
    mesh = obj.data
    (stock,) = mesh.materials
    colors = mesh.color_attributes["Color"]

    def is_painted(loop_index):
        vertex_index = mesh.loops[loop_index].vertex_index
        index = vertex_index if colors.domain == "POINT" else loop_index
        red, green, blue, _ = colors.data[index].color_srgb
        return abs(red - 0.39) < 0.01 and abs(green - 0.17) < 0.01 and abs(blue - 0.14) < 0.01

    painted = [face for face in mesh.polygons if all(map(is_painted, face.loop_indices))]
    if len(painted) != 336:
        raise ValueError(f"Expected 336 painted wheel triangles, found {len(painted)}")

    paint = stock.copy()
    paint.name = "Satin painted handwheel"
    (shader,) = (node for node in paint.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Metallic"].default_value = 0.0
    shader.inputs["Roughness"].default_value = 0.62
    mesh.materials.append(paint)
    for face in painted:
        face.material_index = 1

    obj["provenance"] = "illustrative"
    obj["placement"] = "unplaced"
    bpy.ops.export_scene.gltf(
        filepath=str(models / "seoul-hose-bib-illustrative-satin.glb"),
        export_format="GLB",
        export_texcoords=False,
        export_extras=True,
        export_animations=False,
    )


if __name__ == "__main__":
    main()

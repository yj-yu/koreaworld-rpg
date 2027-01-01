"""Generate an unplaced finish study from the existing Seoul wheel stop.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_satin_wheel_stop.py
"""
from pathlib import Path

import bpy


def main():
    models = Path(__file__).resolve().parents[2] / "public" / "models"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(models / "seoul-wheel-stop-illustrative.glb"))

    (obj,) = bpy.context.scene.objects
    mesh = obj.data
    (stock,) = mesh.materials
    colors = mesh.color_attributes["Color"]

    def is_amber(loop_index):
        index = mesh.loops[loop_index].vertex_index if colors.domain == "POINT" else loop_index
        red, green, blue, _ = colors.data[index].color
        return red > 0.65 and green > 0.3 and blue < 0.05

    inserts = [face for face in mesh.polygons if all(map(is_amber, face.loop_indices))]
    if len(inserts) != 40:
        raise ValueError(f"Expected 40 yellow insert triangles, found {len(inserts)}")

    satin = stock.copy()
    satin.name = "Satin visibility insert"
    (shader,) = (node for node in satin.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    # An illustrative dielectric sheen for the inserts under grazing light.
    shader.inputs["Roughness"].default_value = 0.34
    mesh.materials.append(satin)
    for face in inserts:
        face.material_index = 1

    obj["provenance"] = "illustrative"
    obj["placement"] = "unplaced"
    bpy.ops.export_scene.gltf(
        filepath=str(models / "seoul-wheel-stop-illustrative-satin.glb"),
        export_format="GLB",
        export_texcoords=False,
        export_extras=True,
        export_animations=False,
    )


if __name__ == "__main__":
    main()

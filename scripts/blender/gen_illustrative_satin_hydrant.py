"""Generate an illustrative, unplaced finish study from the existing Seoul hydrant.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_satin_hydrant.py
"""
from pathlib import Path

import bpy


def main():
    models = Path(__file__).resolve().parents[2] / "public" / "models"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(models / "seoul-hydrant.glb"))

    (hydrant,) = bpy.context.scene.objects
    (material,) = hydrant.data.materials
    (shader,) = (
        node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"
    )
    # The stock mesh shares this finish across painted and exposed surfaces.
    # Favor the dominant painted shell while retaining the colored hardware.
    shader.inputs["Roughness"].default_value = 0.64
    shader.inputs["Metallic"].default_value = 0.0
    material.name = "Hydrant satin finish"
    hydrant.name = "Illustrative Seoul hydrant (unplaced)"
    hydrant["illustrative"] = True
    hydrant["placement"] = "unplaced"
    bpy.ops.export_scene.gltf(
        filepath=str(models / "seoul-hydrant-illustrative-satin.glb"),
        export_format="GLB",
        export_extras=True,
    )


if __name__ == "__main__":
    main()

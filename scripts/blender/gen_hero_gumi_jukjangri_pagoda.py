"""Build the Jukjang-ri pagoda exterior in meters.

Run Blender in background mode with --python and this file.
Sources and scale assumptions are in audit/regional-landmarks/gumi-jukjangri-pagoda.md.
"""
from pathlib import Path

import bpy
from mathutils.noise import noise_vector

ASSET_ID = "gumi-jukjangri-pagoda"
ROOT = Path(__file__).resolve().parents[2]
# Scale the visual blockout to the dimensional fields in the KHS record.
PLAN_SCALE = 7.07 / 6.90
HEIGHT_SCALE = 10.72 / 10.0
SQUARE = ((-1, -1), (1, -1), (1, 1), (-1, 1))

# Soffit, roof top, body width, eave width, neck width, lower and upper step counts.
ROOFS = (
    (3.91, 5.28, 2.78, 4.72, 2.31, 6, 7),
    (5.84, 6.85, 2.24, 4.08, 1.94, 5, 6),
    (7.32, 8.18, 1.89, 3.54, 1.62, 5, 6),
    (8.54, 9.16, 1.56, 2.99, 1.36, 4, 5),
    (9.36, 9.82, 1.32, 2.52, .91, 3, 5),
)


def stone(name, rings, outline=SQUARE):
    vertices = [(x * span * PLAN_SCALE / 2, y * span * PLAN_SCALE / 2,
                 z * HEIGHT_SCALE)
                for z, span in rings for x, y in outline]
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    for bottom in range(0, len(vertices) - count, count):
        for index in range(count):
            a = bottom + index
            b = bottom + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def pedestal_wall(name, bottom, top, width, panels):
    # Shallow recessed joints between dressed stone panels on all four faces.
    edge = [(-1, -1)]
    for index in range(1, panels):
        joint = 2 * index / panels - 1
        edge.extend([(joint - .009, -1), (joint - .004, -.989),
                     (joint + .004, -.989), (joint + .009, -1)])
    outline = edge + [(-y, x) for x, y in edge]
    outline += [(-x, -y) for x, y in outline]
    stone(name, [(bottom, width), (top, width)], outline)


def first_body():
    width = ROOFS[0][2]
    stone("niche-sill", [(2.43, 2.90), (2.57, 2.90), (2.60, width)])
    # Negative Blender Y becomes local glTF +Z, the niche approach.
    mouth = .39
    recess = ((-1, -1), (-mouth, -1), (-.35, -.94), (-.35, -.57),
              (.35, -.57), (.35, -.94), (mouth, -1), (1, -1),
              (1, 1), (-1, 1))
    stone("recessed-niche", [(2.60, width), (3.62, width)], recess)
    stone("niche-lintel", [(3.62, width), (ROOFS[0][0], width)])


def roof(index, bottom, top, body, eave, neck, soffit_steps, upper_steps):
    height = top - bottom
    rings = [(bottom, body * .98)]
    for step in range(soffit_steps):
        z = bottom + height * .46 * step / soffit_steps
        width = body + (eave * .965 - body) * (step + 1) / soffit_steps
        rings.extend([(z, width), (bottom + height * .46 * (step + 1) / soffit_steps, width)])
    rings.extend([(bottom + height * .46, eave),
                  (bottom + height * .57, eave)])
    for step in range(upper_steps):
        width = eave - (eave - neck) * (step + 1) / upper_steps
        z = bottom + height * (.57 + .43 * step / upper_steps)
        rings.extend([(z, width), (bottom + height * (.57 + .43 * (step + 1) / upper_steps), width)])
    stone(f"stepped-roof-{index}", rings)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    base = stone("footing", [(0, 6.84), (.06, 6.90), (.18, 6.90)])
    pedestal_wall("lower-pedestal", .18, .76, 6.52, 5)
    stone("lower-cap", [(.76, 6.57), (.82, 6.72), (.98, 6.72), (1.24, 5.33)])
    stone("upper-pedestal-seat", [(1.24, 5.17), (1.39, 5.17),
                                  (1.39, 4.93), (1.56, 4.93)])
    pedestal_wall("upper-pedestal", 1.56, 2.22, 4.86, 4)
    stone("upper-cap", [(2.22, 4.88), (2.29, 5.09), (2.40, 5.09), (2.43, 4.89)])
    first_body()
    for index, parameters in enumerate(ROOFS, 1):
        soffit, top, width, *_ = parameters
        if index > 1:
            stone(f"body-{index}", [(ROOFS[index - 2][1], width), (soffit, width)])
        roof(index, *parameters)
    stone("crown-block", [(9.82, .86), (9.89, .96), (9.94, 1.12),
                         (9.98, 1.12), (10, 1.06)])

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    base.name = ASSET_ID
    colors = base.data.color_attributes.new(name="gneiss", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(base.data.vertices, colors.data):
        tone = .29 + .065 * noise_vector(vertex.co * 2).x
        color.color = (tone * 1.08, tone, tone * .86, 1)

    material = bpy.data.materials.new("gneiss")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .91
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    base.data.materials.append(material)
    bpy.ops.export_scene.gltf(
        filepath=str(ROOT / "public/models/heroes" / f"{ASSET_ID}.glb"),
        export_format="GLB", use_selection=True, export_yup=True,
    )


if __name__ == "__main__":
    main()

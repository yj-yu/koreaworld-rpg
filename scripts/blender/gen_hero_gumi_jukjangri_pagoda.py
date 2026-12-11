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


def mesh_stone(name, vertices, faces):
    vertices = [(x * PLAN_SCALE, y * PLAN_SCALE, z * HEIGHT_SCALE)
                for x, y, z in vertices]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def stone(name, rings, outline=SQUARE):
    vertices = [(x * span / 2, y * span / 2, z)
                for z, span in rings for x, y in outline]
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    for bottom in range(0, len(vertices) - count, count):
        for index in range(count):
            a = bottom + index
            b = bottom + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    return mesh_stone(name, vertices, faces)


def pedestal_wall(name, bottom, top, width, panels):
    # Shallow recessed joints between dressed stone panels on all four faces.
    edge = [(-1, -1)]
    for index in range(1, panels):
        joint = 2 * index / panels - 1
        edge.extend([(joint - .009, -1), (joint, -.989), (joint + .009, -1)])
    outline = edge + [(-y, x) for x, y in edge]
    outline += [(-x, -y) for x, y in outline]
    stone(name, [(bottom, width), (top, width)], outline)


def niche_surround(half_opening, floor, ceiling, face_y):
    # Rectangular rings around the opening, ordered from the outer stone
    # face through a square shoulder and a softened inner roll to the reveal.
    profile = (
        (.49, 2.57, 3.68, -1.381),
        (.49, 2.57, 3.68, -1.436),
        (.386, 2.626, 3.623, -1.436),
        (.386, 2.626, 3.623, -1.463),
        (.352, 2.651, 3.604, -1.463),
        (half_opening, floor, ceiling, -1.448),
        (half_opening, floor, ceiling, face_y),
    )
    vertices = [(x, y, z) for half_width, sill, head, y in profile
                for x, z in ((-half_width, sill), (half_width, sill),
                             (half_width, head), (-half_width, head))]
    faces = []
    for ring in range(len(profile) - 1):
        for corner in range(4):
            a = 4 * ring + corner
            b = 4 * ring + (corner + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    mesh_stone("south-niche-surround", vertices, faces)


def first_body():
    width = ROOFS[0][2]
    half_opening, floor, ceiling = .324, 2.676, 3.584
    stone("niche-sill", [(2.43, 2.90), (2.57, 2.90),
                         (2.60, width), (floor, width)])
    # Negative Blender Y becomes local glTF +Z, the niche approach.
    mouth = half_opening / (width / 2)
    recess = ((-1, -1), (-mouth, -1), (-mouth, -.57),
              (mouth, -.57), (mouth, -1), (1, -1),
              (1, 1), (-1, 1))
    stone("recessed-niche", [(floor, width), (ceiling, width)], recess)
    stone("niche-lintel", [(ceiling, width), (ROOFS[0][0], width)])
    niche_surround(half_opening, floor, ceiling, -width / 2)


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

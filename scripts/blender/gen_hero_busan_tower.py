"""Run with blender --background --factory-startup --python this_file.py."""

from math import cos, pi, sin
from pathlib import Path

import bpy

OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes/busan-tower.glb"


def material(name, color, roughness):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = result.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return result


def profile(name, rings, sides, finishes, bands, smooth=False):
    """Build a capped radial profile. Rings are (height, circumradius)."""
    angles = [(i + 0.5) * 2 * pi / sides for i in range(sides)]
    vertices = [(r * cos(a), r * sin(a), z) for z, r in rings for a in angles]
    faces = [tuple(reversed(range(sides)))]
    for level in range(len(rings) - 1):
        lower = level * sides
        upper = lower + sides
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((lower + i, lower + j, upper + j, upper + i))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for finish in finishes:
        mesh.materials.append(finish)
    for face in mesh.polygons[1:-1]:
        face.material_index = bands[(face.index - 1) // sides]
        face.use_smooth = smooth
    return obj


def trim_between(name, bottom, top, width, depth, finish):
    """Place a narrow solid mullion along the sloping glazing."""
    from mathutils import Vector

    lower, upper = Vector(bottom), Vector(top)
    direction = upper - lower
    bpy.ops.mesh.primitive_cube_add(size=1, location=(lower + upper) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()
    obj.dimensions = (width, depth, direction.length)
    obj.data.materials.append(finish)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    concrete = material("Warm white concrete", (0.72, 0.70, 0.63), 0.78)
    stone = material("Buff podium stone", (0.46, 0.41, 0.33), 0.86)
    glass = material("Muted blue gray glass", (0.075, 0.12, 0.15), 0.30)
    spandrel = material("Muted red brown spandrel", (0.28, 0.072, 0.046), 0.68)
    roof = material("Pale gray roof", (0.46, 0.49, 0.48), 0.66)

    # Attached park buildings are outside the tower shell.
    profile("Stepped podium", [(0, 11), (0.35, 11), (0.35, 9.2), (3.4, 9.2),
                              (3.4, 9.65), (3.85, 9.65), (3.85, 7.2), (5.8, 7.2),
                              (5.8, 7.7), (6.3, 7.7)],
            16, [stone, concrete], [0, 0, 0, 1, 1, 1, 0, 1, 1])
    profile("Shaft foot", [(6.3, 5.8), (6.65, 5.8), (6.65, 5.25),
                           (7.35, 5.25), (7.75, 4.25)],
            48, [concrete], [0] * 4)
    profile("Tapered shaft", [(7.75, 4.25), (96.0, 3.8)],
            48, [concrete], [0], smooth=True)
    profile("Observation deck collar", [(96, 3.8), (96.7, 4.0), (97.4, 4.65),
                                        (98.1, 5.6), (99.1, 6.65)],
            48, [concrete], [0] * 4, smooth=True)
    profile("Glazed octagonal observation deck",
            [(99.1, 6.65), (100.25, 7.4), (101.1, 7.65), (102.55, 8),
             (103.0, 8.13), (105.45, 8.75), (107.85, 9.35), (108.45, 9.55)],
            8, [concrete, glass, spandrel], [0, 0, 1, 0, 2, 1, 0])

    # Corner piers and finer bay divisions follow the outward lean of the glass.
    for side in range(8):
        angle = (side + 0.5) * pi / 4
        next_angle = angle + pi / 4
        for fraction in (0, 0.25, 0.5, 0.75):
            x = (1 - fraction) * cos(angle) + fraction * cos(next_angle)
            y = (1 - fraction) * sin(angle) + fraction * sin(next_angle)
            thickness = 0.32 if fraction == 0 else 0.12
            trim_between("Deck mullion", (7.70 * x, 7.70 * y, 101.1),
                         (9.45 * x, 9.45 * y, 108.15), thickness, 0.18, concrete)

    profile("Broad eaves and tiered roof",
            [(108.45, 9.55), (108.7, 10.3), (109.35, 10.45), (109.85, 10.45),
             (110.1, 9.65), (111.1, 6.0), (112.4, 4.1), (114.1, 2.45),
             (114.65, 1.55)],
            8, [concrete, roof], [0, 0, 0, 1, 1, 1, 0, 0])
    profile("Roof finial", [(114.65, 1.55), (115.15, 1.65), (115.6, 1.1),
                           (116.1, 0.9), (116.55, 1.03), (117.15, 0.83),
                           (118.1, 0.56), (119.05, 0.66), (119.65, 0.40),
                           (120, 0.13)],
            16, [concrete], [0] * 9, smooth=True)

    # Join all pieces into one mesh so each material exports as one primitive.
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.view_layer.objects.active = bpy.data.objects["Stepped podium"]
    bpy.ops.object.join()
    bpy.context.object.name = "Observation tower"
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_apply=True)


if __name__ == "__main__":
    main()

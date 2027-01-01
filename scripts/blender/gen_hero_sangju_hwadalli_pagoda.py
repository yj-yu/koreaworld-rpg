"""Build the Hwadalli pagoda from original stone profiles in meters."""

from pathlib import Path

import bpy
from mathutils import Vector, noise

ASSET = (Path(__file__).resolve().parents[2] /
         "public/models/heroes/sangju-hwadalli-pagoda.glb")
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Bottom, roof seat, next course height, body and eave spans, soffit steps.
# The spans and course heights are visual estimates; 6.24 m and 5/5/4 are documented.
STORIES = (
    (2.04, 3.52, 4.19, 1.77, 3.10, 5),
    (4.19, 4.76, 5.37, 1.36, 2.65, 5),
    (5.37, 5.77, 6.24, 1.06, 2.16, 4),
)


def build():
    vertices, faces = [], []
    panel = ((0, 0), (0.15, 0), (0.15, 1), (0.85, 1), (0.85, 0))

    def stone(profile, center=(0, 0), scale=(1, 1), recess=0, bore=False):
        start = len(vertices)
        samples = panel if recess else tuple((index / 12, 0) for index in range(12))
        stride = 4 * len(samples)
        for height, span, lift in profile:
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for fraction, inset in samples:
                    x = (ax + (bx - ax) * fraction) * span / 2
                    y = (ay + (by - ay) * fraction) * span / 2
                    corner = abs(2 * fraction - 1)
                    vertices.append((center[0] + scale[0] * x
                                     - (by - ay) * recess * inset / 2,
                                     center[1] + scale[1] * y
                                     + (bx - ax) * recess * inset / 2,
                                     height + lift * corner ** 4))

        levels = len(profile)
        if bore:
            # Documented central mast socket, 95 mm diameter by 60 mm deep.
            outer = vertices[-stride:]
            height = profile[-1][0]
            for z in (height, height - 0.06):
                for x, y, _ in outer:
                    point = Vector((x, y)).normalized() * 0.0475
                    vertices.append((point.x, point.y, z))
            levels += 2

        faces.append(tuple(reversed(range(start, start + stride))))
        for level in range(levels - 1):
            lower = start + level * stride
            for point in range(stride):
                following = (point + 1) % stride
                faces.append((lower + point, lower + following,
                              lower + stride + following, lower + stride + point))
        end = start + (levels - 1) * stride
        faces.append(tuple(range(end, end + stride)))

    def level_profile(*levels):
        return [(height, width, 0) for height, width in levels]

    stone(level_profile((0, 4.40), (0.18, 4.40), (0.22, 4.26)))
    stone(level_profile((0.22, 4.06), (0.30, 4.04), (0.35, 3.87),
                        (0.41, 3.65), (0.48, 3.60)))

    # Four corner blocks frame four center supports cut into the facing stones.
    slab = level_profile((0.48, 1), (1.73, 1))
    for x, y in CORNERS:
        stone(slab, (x * 1.108, y * 1.108), (1.36, 1.36), recess=0.033)
    for sign in (-1, 1):
        stone(slab, (0, sign * 1.57), (0.84, 0.44))
        stone(slab, (sign * 1.57, 0), (0.44, 0.84))
    stone(level_profile((0.48, 3.01), (1.73, 3.01)))

    # Each capstone quadrant slopes upward toward the square body seat.
    for x, y in CORNERS:
        stone(level_profile((1.73, 1.93), (1.80, 2.13), (1.96, 2.13),
                            (2.01, 2.10)),
              (x * 1.072, y * 1.072))
    stone(level_profile((1.96, 1.94), (2.04, 1.94)))

    for index, (bottom, seat, top, body, eave, steps) in enumerate(STORIES):
        stone(level_profile((bottom, body), (seat, body * 0.983)), recess=0.025)
        rise = top - seat
        roof = []
        for step in range(steps):
            span = body + 0.08 + (eave * 0.86 - body - 0.08) * step / (steps - 1)
            roof.extend(((seat + rise * 0.42 * step / steps, span, 0),
                         (seat + rise * 0.42 * (step + 1) / steps, span, 0)))

        # Keep each eave straight through its middle and lift the four tips.
        lift = 0.13 - 0.02 * index
        next_body = STORIES[index + 1][3] if index < 2 else 0.49
        roof.extend(((seat + rise * 0.49, eave * 0.94, lift * 0.62),
                     (seat + rise * 0.56, eave, lift),
                     (seat + rise * 0.63, eave, lift),
                     (seat + rise * 0.70, eave * 0.95, lift * 0.82),
                     (top - rise * 0.12, next_body + 0.14, 0),
                     (top - rise * 0.07, next_body + 0.06, 0),
                     (top, next_body + 0.06, 0)))
        stone(roof, bore=index == 2)

    mesh = bpy.data.meshes.new("Hwadalli granite blocks")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    attribute = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = attribute
    for point, datum in zip(mesh.vertices, attribute.data):
        coarse = noise.fractal(point.co * 4, 1.0, 2.0, 3)
        grain = noise.noise(point.co * 25)
        tone = 0.39 + 0.09 * coarse + 0.03 * grain
        datum.color = (tone * 1.05, tone, tone * 0.90, 1)

    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attribute.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Hwadalli stone pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              export_animations=False)

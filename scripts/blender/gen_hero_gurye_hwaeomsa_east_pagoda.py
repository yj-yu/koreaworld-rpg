"""Build the East Five-story Stone Pagoda of Hwaeomsa in meters."""

from math import cos, tau, sin
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/heroes/gurye-hwaeomsa-east-pagoda.glb"
# Body height starts, eave undersides, eave widths, body widths and corner lifts.
# All course dimensions are estimates from the heritage photographs.
STORIES = (
    (1.56, 2.87, 2.12, 1.34, 0.008),
    (3.18, 3.72, 1.70, 0.97, 0.009),
    (3.99, 4.46, 1.45, 0.84, 0.011),
    (4.69, 5.08, 1.24, 0.73, 0.026),
    (5.28, 5.62, 1.04, 0.60, 0.031),
)
HEIGHT = 6.4


def build():
    vertices, faces, colors = [], [], []

    def solid(rings, tone):
        sections = []
        for ring in rings:
            sections.append(list(range(len(vertices), len(vertices) + len(ring))))
            for point in ring:
                variation = noise.noise(Vector(point) * 7.3) * 0.055
                value = tone + variation
                vertices.append(point)
                colors.append((value * 1.05, value, value * 0.91, 1))
        faces.append(tuple(reversed(sections[0])))
        for lower, upper in zip(sections, sections[1:]):
            for i in range(len(lower)):
                j = (i + 1) % len(lower)
                faces.append((lower[i], lower[j], upper[j], upper[i]))
        faces.append(tuple(sections[-1]))

    def square(profile, tone):
        # Extra points toward each corner leave the central eave nearly straight.
        outline = (-1, -0.8, 0, 0.8)
        rings = []
        for height, width, lift in profile:
            radius = width / 2
            perimeter = ([(u, -1) for u in outline] + [(1, u) for u in outline]
                         + [(-u, 1) for u in outline] + [(-1, -u) for u in outline])
            rings.append([(x * radius, y * radius, height + lift * abs(x * y) ** 5)
                          for x, y in perimeter])
        solid(rings, tone)

    def paneled_body(bottom, top, lower_width, upper_width, tone, joint):
        # Raised corner posts frame one uninterrupted field. The two shallow
        # vertical joints approximate the separate center slab on each face.
        profile = [(-0.5, 0), (-0.39, 0)]
        if joint:
            profile.extend([(-0.367, 0.027), (-0.361, 0.041), (-0.355, 0.027),
                            (0.355, 0.027), (0.361, 0.041), (0.367, 0.027)])
        else:
            profile.extend([(-0.36, 0.023), (0.36, 0.023)])
        profile.append((0.39, 0))
        rings = []
        for height, width in ((bottom, lower_width), (top, upper_width)):
            ring = []
            for side in range(4):
                for fraction, inset in profile:
                    u, radius = fraction * width, width / 2 - inset
                    x, y = ((u, -radius), (radius, u), (-u, radius), (-radius, -u))[side]
                    ring.append((x, y, height))
            rings.append(ring)
        solid(rings, tone)

    square(((0, 2.80, 0), (0.12, 2.80, 0), (0.13, 2.68, 0),
            (0.23, 2.68, 0), (0.24, 2.58, 0), (0.32, 2.58, 0)), 0.25)
    paneled_body(0.32, 1.10, 2.15, 2.14, 0.40, joint=True)
    square(((1.10, 2.31, 0), (1.18, 2.31, 0), (1.18, 2.56, 0),
            (1.29, 2.56, 0.006), (1.42, 1.52, 0), (1.56, 1.52, 0)), 0.34)
    # The first body is taller and tapers inward. Its starting height is the
    # top of the cap bearing, while the later bodies start at the roof seats.
    for i, (bottom, eave, width, body, lift) in enumerate(STORIES):
        step_height = (0.05, 0.043, 0.038, 0.033, 0.029)[i]
        soffit_base = eave - 4 * step_height
        paneled_body(bottom, soffit_base, body, body * (0.92 if i == 0 else 0.98),
                     0.38 - i * 0.014, joint=i == 0)
        soffit_width = body * (0.92 if i == 0 else 0.98)
        profile = []
        for step in range(4):
            ledge = soffit_width + (width * 0.82 - soffit_width) * (step + 1) / 4
            height = soffit_base + step * step_height
            profile.extend(((height, ledge, 0), (height + step_height, ledge, 0)))
        next_bottom, next_body = ((STORIES[i + 1][0], STORIES[i + 1][3])
                                  if i < 4 else (5.80, 0.39))
        profile.extend(((eave, width, lift), (eave + 0.057, width * 0.991, lift),
                        (next_bottom - 0.072, next_body + 0.13, 0),
                        (next_bottom - 0.043, next_body + 0.13, 0),
                        (next_bottom - 0.043, next_body + 0.047, 0),
                        (next_bottom, next_body + 0.047, 0)))
        square(profile, 0.35 - i * 0.011)

    square(((5.80, 0.41, 0), (5.90, 0.39, 0)), 0.31)
    crown = ((5.90, 0.15), (5.95, 0.18), (6.01, 0.16), (6.04, 0.095),
             (6.22, 0.095), (6.24, 0.13), (6.32, 0.137), (6.37, 0.09), (HEIGHT, 0.03))
    solid([[(r * cos(tau * i / 20), r * sin(tau * i / 20), z)
            for i in range(20)] for z, r in crown], 0.31)

    mesh = bpy.data.meshes.new("East pagoda stonework")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    stone = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for datum, color in zip(stone.data, colors):
        datum.color = color
    mesh.color_attributes.active_color = stone
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.93
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = stone.name
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("East pagoda", mesh))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True,
                              export_animations=False)

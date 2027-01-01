"""Build the Dopiansa pagoda in meters. Run with Blender --background --python.

See audit/regional-landmarks/cheorwon-dopiansa-pagoda.md for scale and references.
"""
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

ASSET_ID = "cheorwon-dopiansa-pagoda"
ROOT = Path(__file__).resolve().parents[2]
SQUARE = ((-1, -1), (1, -1), (1, 1), (-1, 1))
OCTAGON = tuple((cos((i + .5) * pi / 4), sin((i + .5) * pi / 4)) for i in range(8))


def stone(name, rings):
    count = len(rings[0])
    vertices = [vertex for ring in rings for vertex in ring]
    faces = [tuple(reversed(range(count)))]
    for lower in range(0, len(vertices) - count, count):
        for index in range(count):
            a = lower + index
            b = lower + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def courses(name, profile, outline=SQUARE):
    return stone(name, [[(x * width / 2, y * width / 2, z) for x, y in outline]
                        for z, width in profile])


def carved_octagonal_seat():
    # One closed, pointed ansang on each face below the projecting cap.
    # The contour is in face-width fractions and meters above model ground.
    panel = ((.23, .250), (.50, .250), (.77, .250), (.82, .268),
             (.76, .281), (.69, .306), (.57, .312), (.50, .328),
             (.43, .312), (.31, .306), (.24, .281), (.18, .268))
    border = ((0, .23), (.50, .23), (1, .23), (1, .268),
              (1, .31), (1, .35), (.67, .35), (.50, .35),
              (.33, .35), (0, .35), (0, .31), (0, .268))
    vertices, faces, indices = [], [], {}

    def index(x, y, z):
        key = (round(x, 8), round(y, 8), z)
        if key not in indices:
            indices[key] = len(vertices)
            vertices.append(key)
        return indices[key]

    bottom, top = [], []
    for side, (x, y) in enumerate(OCTAGON):
        start = Vector((x, y)) * .82
        end = Vector(OCTAGON[(side + 1) % 8]) * .82
        normal = (start + end).normalized()

        def loop(contour, inset):
            points = []
            for t, z in contour:
                point = start.lerp(end, t) - inset * normal
                points.append(index(point.x, point.y, z))
            return points

        rim = loop(border, 0)
        lip = loop(panel, 0)
        floor = loop([(.5 + (t - .5) * .94, .283 + (z - .283) * .88)
                      for t, z in panel], .012)
        for outer, inner in ((rim, lip), (lip, floor)):
            for i in range(len(panel)):
                j = (i + 1) % len(panel)
                faces.append((outer[i], outer[j], inner[j], inner[i]))
        faces.append(tuple(floor))
        bottom.extend(rim[:2])
        top.extend(reversed(rim[6:10]))

    faces.extend((tuple(reversed(bottom)), tuple(top)))
    mesh = bpy.data.meshes.new("ansang-seat")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)


def lotus(name, profile):
    rings = []
    for z, radius, relief in profile:
        ring = []
        for side, (x, y) in enumerate(OCTAGON):
            next_x, next_y = OCTAGON[(side + 1) % 8]
            for sample in range(12):
                t = sample / 12
                # Two lobes per octagonal face. Fade relief into the stone at both rims.
                swell = radius + relief * sin(2 * pi * t) ** 2
                ring.append((swell * (x + (next_x - x) * t),
                             swell * (y + (next_y - y) * t), z))
        rings.append(ring)
    stone(name, rings)


def roof_ring(z, width, lift=0):
    ring = []
    for side, (x, y) in enumerate(SQUARE):
        next_x, next_y = SQUARE[(side + 1) % 4]
        for index in range(8):
            t = index / 8
            ring.append(((x + (next_x - x) * t) * width / 2,
                         (y + (next_y - y) * t) * width / 2,
                         z + lift * (2 * t - 1) ** 4))
    return ring


def story(index, base, soffit, top, width, eave, steps):
    # Recess the middle of each body face between the integral corner pilasters.
    face = [(-1, -1), (-.74, -1), (-.69, -.96), (.69, -.96), (.74, -1)]
    outline = face + [(-y, x) for x, y in face]
    outline += [(-x, -y) for x, y in outline]
    courses(f"body-{index}", [(base, width), (soffit, width)], outline)

    rings = [roof_ring(soffit, width)]
    for step in range(steps):
        z = soffit + .025 * step
        span = width + (eave * .74 - width) * (step + 1) / steps
        rings.extend((roof_ring(z, span), roof_ring(z + .025, span)))
    edge = soffit + .025 * steps + .045
    rings.extend((roof_ring(edge, eave, .065),
                  roof_ring(edge + .067, eave, .075),
                  roof_ring(edge + .113, eave * .91, .050),
                  roof_ring(top - .035, width * .80, .008),
                  roof_ring(top, width * .76)))
    stone(f"roof-{index}", rings)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    footing = courses("square-footing", [(0, 1.88), (.18, 1.88), (.23, 1.83)])
    carved_octagonal_seat()
    courses("lower-octagonal-cap", [(.35, 1.64), (.365, 1.78), (.393, 1.78),
                                    (.42, 1.72)], OCTAGON)
    lotus("descending-lotus", [(.42, .825, 0), (.455, .846, .025),
                              (.52, .800, .063), (.63, .722, .044), (.69, .658, 0)])
    courses("lower-lotus-seat", [(.69, 1.29), (.725, 1.27), (.725, 1.18),
                                (.76, 1.18)], OCTAGON)
    courses("octagonal-drum", [(.76, 1.15), (1.47, 1.13)], OCTAGON)
    courses("upper-lotus-seat", [(1.47, 1.20), (1.50, 1.20), (1.50, 1.27),
                                (1.54, 1.27)], OCTAGON)
    lotus("ascending-lotus", [(1.54, .650, 0), (1.59, .705, .037),
                             (1.69, .801, .052), (1.75, .842, .025), (1.78, .86, 0)])
    courses("upper-cap", [(1.78, 1.72), (1.84, 1.80), (1.90, 1.80),
                          (1.965, 1.53)], OCTAGON)
    courses("three-step-body-seat", [(1.965, 1.10), (2.01, 1.10), (2.01, 1.01),
                                     (2.055, 1.01), (2.055, .94), (2.10, .94)])
    story(1, 2.10, 2.65, 3.03, .86, 1.43, 4)
    story(2, 3.03, 3.27, 3.59, .66, 1.20, 3)
    story(3, 3.59, 3.77, 3.99, .51, 1.01, 3)
    courses("surviving-crown-base", [(3.99, .38), (4.045, .38), (4.045, .47),
                                    (4.10, .47)])

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = ASSET_ID
    colors = footing.data.color_attributes.new(name="granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(footing.data.vertices, colors.data):
        tone = .34 + .065 * noise_vector(vertex.co * 9).x
        color.color = (tone * 1.04, tone, tone * .91, 1)
    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .91
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    footing.data.materials.append(material)
    bpy.ops.export_scene.gltf(
        filepath=str(ROOT / "public/models/heroes" / f"{ASSET_ID}.glb"),
        export_format="GLB", use_selection=True, export_yup=True,
    )


if __name__ == "__main__":
    main()

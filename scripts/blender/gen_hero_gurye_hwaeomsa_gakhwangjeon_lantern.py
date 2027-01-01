"""Build and optionally review the Gakhwangjeon courtyard lantern."""

import argparse
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree


ROOT = Path(__file__).resolve().parents[2]
ID = "gurye-hwaeomsa-gakhwangjeon-lantern"
PHASE = math.pi / 8
VERTICES = []
FACES = []


def point(position):
    VERTICES.append(tuple(position))
    return len(VERTICES) - 1


def profile(sections, sides=8, petal_depth=0, *, cap_bottom=True, cap_top=True,
            crest_rises=None, petal_courses=None):
    """Connect courses given as (height, radius, roundness)."""
    rings = []
    for course, (height, radius, roundness) in enumerate(sections):
        ring = []
        depth = petal_depth if petal_courses is None or course in petal_courses else 0
        for index in range(sides):
            angle = index * math.tau / sides + PHASE
            local = (angle + PHASE) % (math.pi / 4) - PHASE
            octagon = math.cos(PHASE) / math.cos(local)
            petal = math.cos(8 * (angle - PHASE))
            span = radius * (octagon + roundness * (1 - octagon))
            span += depth * roundness * petal
            rise = crest_rises.get(course, 0) if crest_rises else 0
            crest = max(0, petal)
            span -= 0.12 * rise * crest
            ring.append(point((span * math.cos(angle), span * math.sin(angle),
                               height + rise * crest)))
        rings.append(ring)
    if cap_bottom:
        FACES.append(tuple(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for index in range(sides):
            next_index = (index + 1) % sides
            FACES.append((lower[index], lower[next_index], upper[next_index], upper[index]))
    if cap_top:
        FACES.append(tuple(rings[-1]))



def lower_plinth():
    """Cut paired shallow ansang into the middle course of each octagonal face."""
    profile([(0, 1.39, 0), (0.07, 1.43, 0)])
    profile([(0.31, 1.40, 0), (0.36, 1.35, 0)])
    # Estimates from the visible face, in meters relative to each panel center.
    outline = [(-0.19, 0.105), (0.19, 0.105), (0.17, 0.172),
               (0.145, 0.192), (0.09, 0.197), (0, 0.244),
               (-0.09, 0.197), (-0.145, 0.192), (-0.17, 0.172)]
    for side in range(8):
        angle = side * math.pi / 4
        normal = Vector((math.cos(angle), math.sin(angle), 0))
        tangent = Vector((-normal.y, normal.x, 0))

        def face_point(across, height, depth=0):
            section = (height - 0.07) / 0.24
            radius = 1.43 - 0.03 * section
            return point(normal * (radius * math.cos(PHASE) - depth)
                         + tangent * (across * radius * math.sin(PHASE))
                         + Vector((0, 0, height)))

        for center in (-0.5, 0.5):
            # Match the recess vertices to points along the surrounding flat face.
            boundary = [(-0.5, 0.07), (0.5, 0.07), (0.5, 0.31), (-0.5, 0.31)]
            corners = [face_point(center + x, z) for x, z in boundary]
            outer = [corners[index] for index in (0, 1, 1, 2, 2, 2, 3, 3, 0)]
            lip = [face_point(center + x / 0.54, z) for x, z in outline]
            floor = [face_point(center + 0.85 * x / 0.54, 0.17 + 0.81 * (z - 0.17), 0.024)
                     for x, z in outline]
            for ring, inset in ((outer, lip), (lip, floor)):
                for index in range(len(ring)):
                    following = (index + 1) % len(ring)
                    face = (ring[index], ring[following], inset[following], inset[index])
                    FACES.append(tuple(dict.fromkeys(face)))
            FACES.append(tuple(floor))


def shaft_flowers():
    """Add shaft rosettes as shallow simplified stone relief."""
    steps = 16
    for side in range(8):
        angle = side * math.pi / 4
        normal = Vector((math.cos(angle), math.sin(angle), 0))
        tangent = Vector((-normal.y, normal.x, 0))
        center = Vector((0, 0, 1.73))
        rings = []
        for radius, projection in ((0.102, 0.643), (0.076, 0.669), (0.038, 0.673)):
            ring = []
            for index in range(steps):
                phase = math.tau * index / steps
                lobe = radius * (0.91 + 0.09 * math.cos(6 * phase))
                ring.append(point(center + normal * projection
                                  + tangent * (lobe * math.cos(phase))
                                  + Vector((0, 0, lobe * math.sin(phase)))))
            rings.append(ring)
        for outer, inner in zip(rings, rings[1:]):
            for index in range(steps):
                following = (index + 1) % steps
                FACES.append((outer[index], outer[following], inner[following], inner[index]))
        FACES.append(tuple(rings[-1]))


def chamber():
    """Plain alternating faces and rectangular openings with stone reveals."""
    for side in range(8):
        angle = side * math.pi / 4
        normal = Vector((math.cos(angle), math.sin(angle), 0))
        tangent = Vector((-normal.y, normal.x, 0))
        apothem = 0.80 * math.cos(PHASE)
        edge = 0.80 * math.sin(PHASE)
        width = 0.155
        bottom, sill, lintel, top = 2.59, 2.77, 3.49, 3.72

        def contour(depth, left, right, low, high):
            return [point(normal * depth + tangent * across + Vector((0, 0, height)))
                    for across, height in ((left, low), (right, low),
                                           (right, high), (left, high))]

        inside = 0.47
        outer = contour(apothem, -edge, edge, bottom, top)
        inner_edge = inside * math.tan(PHASE)
        inner = contour(inside, -inner_edge, inner_edge, bottom, top)
        for edge_index in (0, 2):
            next_index = (edge_index + 1) % 4
            FACES.append((outer[next_index], outer[edge_index],
                          inner[edge_index], inner[next_index]))
        if side % 2:
            FACES.extend((tuple(outer), tuple(reversed(inner))))
            continue
        aperture = contour(apothem, -width, width, sill, lintel)
        inner_aperture = contour(inside, -width, width, sill, lintel)
        for index in range(4):
            next_index = (index + 1) % 4
            FACES.extend(((outer[index], outer[next_index], aperture[next_index], aperture[index]),
                          (inner[next_index], inner[index], inner_aperture[index],
                           inner_aperture[next_index]),
                          (aperture[index], aperture[next_index], inner_aperture[next_index],
                           inner_aperture[index])))


def corner_flowers(radius, base, scale):
    """Relief silhouettes rising from the roof's eight corners."""
    outline = [(-0.112, 0), (0.112, 0), (0.105, 0.14), (0.082, 0.31),
               (0.045, 0.42), (0, 0.46), (-0.052, 0.43), (-0.092, 0.35),
               (-0.118, 0.18)]
    for index in range(8):
        angle = PHASE + index * math.pi / 4
        normal = Vector((math.cos(angle), math.sin(angle), 0))
        tangent = Vector((-normal.y, normal.x, 0))
        rims = []
        for depth, shrink in ((-0.15, 0.78), (-0.02, 1), (0.012, 0.77)):
            rims.append([point(normal * (radius + scale * (depth - height * 0.19))
                               + tangent * (across * scale * shrink)
                               + Vector((0, 0, base + height * scale * shrink)))
                         for across, height in outline])
        FACES.append(tuple(reversed(rims[0])))
        for inner, outer in zip(rims, rims[1:]):
            for step in range(len(outline)):
                following = (step + 1) % len(outline)
                FACES.append((inner[step], inner[following], outer[following], outer[step]))
        FACES.append(tuple(rims[-1]))


def build():
    # Overall height is published. Section proportions are visual estimates.
    lower_plinth()
    # The lower lotus has upright ear ornaments on the outer petal shoulders.
    profile([(0.36, 1.27, 0), (0.40, 1.30, 0.45), (0.50, 1.28, 1),
             (0.66, 1.13, 1), (0.81, 0.91, 0.55), (0.87, 0.76, 0)], 64, 0.065, crest_rises={2: 0.23})
    profile([(0.87, 0.73, 0), (0.91, 0.76, 0.55), (1.01, 0.75, 0.65),
             (1.055, 0.70, 0), (1.13, 0.70, 0)], 64, 0.022)
    profile([(1.13, 0.64, 0), (1.23, 0.63, 0), (1.36, 0.54, 0.35),
             (1.48, 0.56, 0.90), (1.56, 0.61, 1), (1.625, 0.635, 1),
             (1.633, 0.644, 1), (1.648, 0.646, 1), (1.657, 0.643, 1),
             (1.78, 0.66, 1), (1.815, 0.653, 1), (1.825, 0.661, 1),
             (1.84, 0.658, 1), (1.85, 0.647, 1), (1.88, 0.64, 1), (1.99, 0.58, 0.85),
             (2.075, 0.53, 0.55), (2.16, 0.60, 0.20), (2.23, 0.65, 0)], 64)
    shaft_flowers()
    # Three shallow bearing courses beneath the upper lotus, with estimated sections.
    profile([(2.23, 0.67, 0), (2.263, 0.67, 0),
             (2.263, 0.73, 0), (2.296, 0.73, 0),
             (2.296, 0.81, 0), (2.33, 0.81, 0)], cap_top=False)
    profile([(2.33, 0.81, 0), (2.43, 1.11, 1), (2.50, 1.14, 0.5), (2.54, 1.13, 0)], 64, 0.052, cap_bottom=False)
    profile([(2.54, 1.11, 0), (2.59, 0.86, 0), (2.65, 0.83, 0)])
    chamber()
    # The survey records two soffit courses. Their section sizes are estimates.
    profile([(3.72, 0.90, 0), (3.765, 0.90, 0),
             (3.765, 1.19, 0), (3.84, 1.19, 0),
             (3.93, 1.53, 0), (4.02, 1.53, 0), (4.09, 1.37, 0),
             (4.14, 1.15, 0), (4.26, 0.79, 0), (4.36, 0.50, 0)])
    corner_flowers(1.53, 3.98, 1)
    profile([(4.33, 0.53, 0), (4.47, 0.49, 0.65), (4.58, 0.36, 0)], 48, 0.025)
    profile([(4.58, 0.31, 0), (4.74, 0.34, 0), (4.77, 0.38, 0)])
    # The circular crown disk overhangs the neck below the smaller canopy.
    profile([(4.77, 0.33, 0), (4.82, 0.40, 0.45), (4.96, 0.43, 1),
             (5.025, 0.20, 0.4), (5.13, 0.20, 1), (5.16, 0.325, 1),
             (5.22, 0.325, 1), (5.26, 0.19, 1)], 48, 0.030, petal_courses=(0, 1, 2, 3))
    profile([(5.26, 0.20, 0), (5.30, 0.39, 0), (5.36, 0.56, 0),
             (5.43, 0.57, 0), (5.46, 0.46, 0), (5.57, 0.18, 0)])
    corner_flowers(0.56, 5.41, 0.43)
    profile([(5.56, 0.18, 1), (5.61, 0.145, 1), (5.66, 0.17, 1),
             (5.73, 0.145, 1), (5.78, 0.16, 1), (5.86, 0.14, 1),
             (5.90, 0.17, 1), (5.96, 0.21, 1), (6.06, 0.215, 1),
             (6.17, 0.17, 1), (6.26, 0.10, 1), (6.36, 0.005, 1)], 40)
    mesh = bpy.data.meshes.new("Carved granite")
    mesh.from_pydata(VERTICES, [], FACES)
    mesh.update()
    obj = bpy.data.objects.new("Gakhwangjeon stone lantern", mesh)
    bpy.context.collection.objects.link(obj)
    color = mesh.color_attributes.new(name="Stone color", type="BYTE_COLOR", domain="POINT")
    for vertex in mesh.vertices:
        mottling = 0.033 * noise.noise_vector(vertex.co * 3.5)[0]
        grain = 0.019 * noise.noise_vector(vertex.co * 30)[1]
        base = 0.36 if vertex.co.z < 1.13 else 0.41
        shade = base + mottling + grain
        color.data[vertex.index].color = (shade, shade * 0.94, shade * 0.83, 1)
    material = bpy.data.materials.new("Granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.90
    attribute = nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = color.name
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.shade_auto_smooth()


def review(path):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(path))
    model = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    assert abs(min(point.z for point in points)) < 1e-5
    assert abs(max(point.z for point in points) - 6.36) < 1e-5
    for axis in (0, 1):
        extent = max(point[axis] for point in points)
        assert abs(extent + min(point[axis] for point in points)) < 1e-5
        assert 1.40 < extent < 1.46, extent

    surface = BVHTree.FromObject(model, bpy.context.evaluated_depsgraph_get())
    for side in range(8):
        angle = side * math.pi / 4
        outward = Vector((math.cos(angle), math.sin(angle), 0))
        for height in (2.82, 3.15, 3.44):
            start = outward * 1.1 + Vector((0, 0, height))
            hit = surface.ray_cast(start, -outward, 1.1)[0]
            assert (hit is None) == (side % 2 == 0), (side, height, hit)
        for height, radius in ((1.23, 0.63), (1.36, 0.54), (1.78, 0.66), (2.075, 0.53)):
            hit = surface.ray_cast(outward * 1.1 + Vector((0, 0, height)), -outward)[0]
            assert hit is not None and abs(hit.xy.length - radius) < 0.05, (side, height, hit)
        for height, radius in ((2.245, 0.67), (2.280, 0.73), (2.313, 0.81),
                               (3.74, 0.90), (3.80, 1.19)):
            start = outward * 1.60 + Vector((0, 0, height))
            hit = surface.ray_cast(start, -outward)[0]
            assert hit is not None and abs(hit.dot(outward) - radius * math.cos(PHASE)) < 1e-5, (
                side, height, hit,
            )
        for height, min_radius, max_radius in (
            (5.12, 0.19, 0.21), (5.19, 0.323, 0.327), (5.25, 0.22, 0.23),
        ):
            start = outward * 0.6 + Vector((0, 0, height))
            hit = surface.ray_cast(start, -outward, 0.6)[0]
            assert hit is not None and min_radius < hit.dot(outward) < max_radius, (
                side, height, hit,
            )
        tangent = Vector((-outward.y, outward.x, 0))

        def inset(across, height):
            start = outward * 1.65 + tangent * across + Vector((0, 0, height))
            hit = surface.ray_cast(start, -outward, 0.55)[0]
            assert hit is not None, (side, across, height)
            face = (1.43 - 0.03 * (height - 0.07) / 0.24) * math.cos(PHASE)
            return face - hit.dot(outward)

        assert abs(inset(0, 0.16)) < 1e-5, side
        for center in (-0.27, 0.27):
            assert abs(inset(center, 0.16) - 0.024) < 1e-5, side
            assert abs(inset(center, 0.218) - 0.024) < 1e-5, side
            assert abs(inset(center + 0.12, 0.218)) < 1e-5, side
    for side in range(8):
        angle = PHASE + side * math.pi / 4
        for offset, expected in ((0, True), (math.pi / 16, False)):
            heading = angle + offset
            outward = Vector((math.cos(heading), math.sin(heading), 0))
            hit = surface.ray_cast(outward * 1.55 + Vector((0, 0, 0.70)), -outward, 0.26)[0]
            assert (hit is not None) == expected, (side, offset, hit)
    print("Verified crown disk and both shoulders on eight bearings, and eight lower lotus crests.")
    print("Verified centered base, 6.36 m height, eave span, chamber, shaft, both roof courses, three lotus bearings and 16 plinth recesses.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world.color = (0.32, 0.32, 0.32)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    bpy.ops.object.light_add(type="SUN", rotation=(0.46, -0.52, -0.42))
    bpy.context.object.data.energy = 2.1
    bpy.context.object.data.angle = 0.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 87
    scene.render.resolution_percentage = 100
    for name, position, target, scale, resolution in (
        ("crown-courtyard", (6, -11, 4.4), (0, 0, 3.17), 7.2, (720, 900)),
        ("crown-detail", (3, -8, 4.40), (0, 0, 5.10), 3.12, (840, 720)),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--review", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    path = ROOT / "public/models/heroes" / (ID + ".glb")
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_yup=True)
    if args.review:
        review(path)


if __name__ == "__main__":
    main()

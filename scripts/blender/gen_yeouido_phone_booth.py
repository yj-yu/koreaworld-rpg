"""Generate one illustrative Seoul payphone booth. SPDX-License-Identifier: MIT.

Run with Blender 5.3: blender -b --python-exit-code 1 -P scripts/blender/gen_yeouido_phone_booth.py
"""
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector


OUT = Path(__file__).resolve().parents[2] / 'public/models/yeouido-phone-booth.glb'

# Linear RGB, chosen for a daylight reading. Keep the roof fascia and
# device screens below the shared street-prop shader's emissive thresholds.
TEAL = (0.055, 0.26, 0.28)
DARK_TEAL = (0.047, 0.11, 0.12)
GRAPHITE = (0.028, 0.032, 0.034)
FLOOR = (0.13, 0.145, 0.15)
FASCIA = (0.53, 0.63, 0.61)
STEEL = (0.40, 0.43, 0.44)
BLUE = (0.075, 0.15, 0.23)
SCREEN = (0.24, 0.33, 0.37)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bm = bmesh.new()
    colors = bm.loops.layers.float_color.new('Color')

    def paint(face, color):
        for loop in face.loops:
            loop[colors] = (*color, 1)

    def box(center, size, color, rotation=None):
        transform = Matrix.Diagonal((*size, 1))
        if rotation is not None:
            transform = rotation.to_matrix().to_4x4() @ transform
        transform.translation = center
        part = bmesh.ops.create_cube(bm, size=1, matrix=transform)
        for face in {face for vert in part['verts'] for face in vert.link_faces}:
            paint(face, color)

    def canopy_section(width, bottom, top, chamfer, front, back, color):
        half = width / 2
        profile = (
            (-half, bottom), (half, bottom), (half, top - chamfer),
            (half - chamfer, top), (-half + chamfer, top), (-half, top - chamfer),
        )
        near, far = [[bm.verts.new((x, y, z)) for x, z in profile] for y in (front, back)]
        paint(bm.faces.new(near), color)
        paint(bm.faces.new(far[::-1]), color)
        for i in range(len(profile)):
            j = (i + 1) % len(profile)
            paint(bm.faces.new((near[j], near[i], far[i], far[j])), color)

    # Footprint center at Z=0 in Blender. An open front faces Blender -Y.
    box((0, 0, 0.025), (0.88, 0.84, 0.05), GRAPHITE)
    box((0, 0.015, 0.056), (0.79, 0.75, 0.02), FLOOR)
    for x in (-0.395, 0.395):
        for y in (-0.35, 0.35):
            box((x, y, 1.049), (0.054, 0.05, 2.00), TEAL)
        for z in (0.19, 1.05):
            box((x, 0.002, z), (0.034, 0.66, 0.044), DARK_TEAL)
        box((x, -0.045, 1.54), (0.025, 0.028, 0.96), TEAL)

    # Glazing reads as openings in the frame with an opaque rear service panel.
    for z in (0.19, 1.05):
        box((0, 0.355, z), (0.73, 0.042, 0.044), DARK_TEAL)
    box((-0.04, 0.356, 1.12), (0.032, 0.035, 1.83), TEAL)
    box((0.173, 0.371, 1.30), (0.35, 0.029, 1.45), STEEL)

    canopy_section(0.868, 2.015, 2.20, 0.046, -0.415, 0.415, DARK_TEAL)
    canopy_section(0.748, 2.049, 2.163, 0.034, -0.418, -0.414, FASCIA)
    box((0, -0.04, 2.005), (0.23, 0.16, 0.024), GRAPHITE)
    box((0, -0.04, 1.99), (0.18, 0.12, 0.008), FASCIA)

    # Interior silhouettes from the close-up. Face the controls toward the opening.
    box((0, 0.247, 1.066), (0.73, 0.23, 0.05), DARK_TEAL)
    box((0.18, 0.257, 1.326), (0.234, 0.157, 0.47), STEEL)
    box((0.18, 0.176, 1.475), (0.174, 0.012, 0.085), GRAPHITE)
    box((0.18, 0.168, 1.475), (0.14, 0.006, 0.063), SCREEN)
    box((0.18, 0.172, 1.242), (0.194, 0.032, 0.094), BLUE)
    box((0.18, 0.154, 1.246), (0.151, 0.006, 0.036), GRAPHITE)
    for row in range(3):
        for col in range(3):
            box((0.155 + col * 0.026, 0.175, 1.397 - row * 0.028), (0.016, 0.012, 0.016), GRAPHITE)

    handset_tilt = Matrix.Rotation(-0.14, 3, 'Y').to_quaternion()
    box((0.034, 0.178, 1.423), (0.035, 0.045, 0.209), GRAPHITE, handset_tilt)
    for x, z in ((0.023, 1.506), (0.045, 1.341)):
        box((x, 0.154, z), (0.046, 0.051, 0.051), GRAPHITE, handset_tilt)
    cable = [(0.046, 0.157, 1.317), (0.016, 0.141, 1.21),
             (0.049, 0.159, 1.176), (0.09, 0.182, 1.205)]
    for a, b in zip(cable, cable[1:]):
        start, end = Vector(a), Vector(b)
        segment = end - start
        box((start + end) / 2, (0.009, 0.009, segment.length + 0.003), GRAPHITE,
            segment.to_track_quat('Z', 'Y'))

    box((-0.206, 0.261, 1.217), (0.173, 0.128, 0.251), BLUE)
    box((-0.206, 0.194, 1.304), (0.138, 0.012, 0.046), SCREEN)
    for row in range(3):
        for col in range(2):
            box((-0.239 + col * 0.066, 0.194, 1.256 - row * 0.046),
                (0.052, 0.011, 0.025), GRAPHITE)

    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    mesh = bpy.data.meshes.new('Asset')
    bm.to_mesh(mesh)
    bm.free()
    material = bpy.data.materials.new('Opaque vertex color')
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = 0.64
    shader.inputs['Metallic'].default_value = 0.10
    vertex_color = material.node_tree.nodes.new('ShaderNodeVertexColor')
    vertex_color.layer_name = 'Color'
    material.node_tree.links.new(vertex_color.outputs['Color'], shader.inputs['Base Color'])
    mesh.materials.append(material)

    booth = bpy.data.objects.new('Yeouido phone booth', mesh)
    bpy.context.collection.objects.link(booth)
    booth.select_set(True)
    bpy.context.view_layer.objects.active = booth
    bpy.ops.export_scene.gltf(
        filepath=str(OUT), export_format='GLB', use_selection=True,
        export_yup=True, export_texcoords=False, export_vertex_color='NAME',
        export_vertex_color_name='Color', export_animations=False,
    )
    mesh.calc_loop_triangles()
    print(f'{OUT.name}: {len(mesh.loop_triangles)} triangles, {OUT.stat().st_size} bytes')


if __name__ == '__main__':
    build()

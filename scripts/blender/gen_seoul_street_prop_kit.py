"""Generate original Seoul-inspired street props. SPDX-License-Identifier: MIT.

Run from Blender: blender -b -P scripts/blender/gen_seoul_street_prop_kit.py
Append -- --preview-dir PATH to render a sheet and save an editable scene.
"""
import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('--preview-dir', type=Path)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
OUT = Path(__file__).resolve().parents[2] / 'public' / 'models'
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, rgb, metal=0, rough=0.55):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    return mat

steel = material('Powder-coated dark teal', (0.025, 0.13, 0.15), 0.42)
zinc = material('Brushed zinc', (0.47, 0.57, 0.57), 0.7)
yellow = material('Marigold safety enamel', (0.96, 0.50, 0.045), 0.19)
cream = material('Warm ceramic enamel', (0.77, 0.73, 0.61), 0.2)
black = material('Recessed graphite', (0.018, 0.024, 0.028), 0.23)
concrete = material('Warm precast concrete', (0.37, 0.32, 0.26))
green = material('Sedge leaves', (0.17, 0.30, 0.08))
green_light = material('Sedge tips', (0.34, 0.42, 0.14))
soil = material('Dry soil', (0.072, 0.042, 0.022))

def box(name, position, dimensions, mat, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new('Edge radius', 'BEVEL')
        mod.width = bevel
        mod.segments = 1
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj

def tube(name, a, b, radius, mat):
    start, end = Vector(a), Vector(b)
    axis = end - start
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=radius, depth=axis.length, location=(start + end) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = axis.to_track_quat('Z', 'Y')
    obj.data.materials.append(mat)

def hoop(x):
    points = [Vector((x, y, z)) for y, z in (
        (-.32, .036), (-.32, .65), (-.22, .82), (.22, .82), (.32, .65), (.32, .036),
    )]
    vertices, faces = [], []
    sides = 8
    normal = Vector((1, 0, 0))
    for i, point in enumerate(points):
        tangent = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        cross = tangent.cross(normal)
        for side in range(sides):
            a = side * (2 * pi / sides)
            vertices.append(point + .033 * (cos(a) * normal + sin(a) * cross))
    for i in range(len(points) - 1):
        for side in range(sides):
            next_side = (side + 1) % sides
            faces.append((i * sides + side, i * sides + next_side,
                          (i + 1) * sides + next_side, (i + 1) * sides + side))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    mesh = bpy.data.meshes.new('Continuous rack hoop')
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new('Rack hoop', mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(zinc)

def rack():
    box('Base rail', (0, 0, .048), (1.75, .24, .096), steel, .018)
    for x in (-.52, 0, .52):
        hoop(x)
        for y in (-.32, .32):
            box('Flanged foot', (x, y, .023), (.115, .115, .046), steel, .01)
            tube('Visibility collar', (x, y, .51), (x, y, .59), .038, yellow)

def locker():
    box('Plinth', (0, 0, .06), (1.26, .48, .12), black, .01)
    box('Locker cabinet', (0, 0, .92), (1.31, .50, 1.68), steel, .025)
    box('Rain cap', (0, 0, 1.79), (1.40, .58, .10), steel, .015)
    for x in (-.43, 0, .43):
        for z in (.33, .70, 1.07, 1.44):
            box('Parcel door', (x, -.263, z), (.397, .035, .343), cream, .008)
            box('Pull handle', (x + .142, -.284, z), (.035, .010, .078), black)
    box('Terminal bezel', (.43, -.286, 1.44), (.23, .044, .22), black, .012)
    box('Terminal indicator', (.43, -.311, 1.472), (.145, .01, .055), yellow, .006)

def planter():
    box('Footing', (0, 0, .025), (1.23, .46, .05), black)
    for y in (-.26, .26):
        box('Long concrete wall', (0, y, .23), (1.34, .10, .45), concrete, .024)
    for x in (-.62, .62):
        box('Short concrete wall', (x, 0, .23), (.10, .43, .45), concrete, .022)
    box('Soil bed', (0, 0, .33), (1.15, .43, .10), soil)
    for clump, x in enumerate((-.41, -.14, .14, .41)):
        vertices, faces = [], []
        for i in range(9):
            a = i * (2 * pi / 9) + clump * .4
            turn = Vector((cos(a), sin(a), 0))
            cross = Vector((-sin(a), cos(a), 0))
            foot = Vector((x, .044 * sin(clump * 2), .375))
            length = .22 + .045 * ((i * 7 + clump) % 5)
            middle = foot + turn * .065 + Vector((0, 0, length * .72))
            tip = foot + turn * (.105 + length * .10) + Vector((0, 0, length))
            j = len(vertices)
            vertices.extend((foot - cross * .012, foot + cross * .012, middle + cross * .020,
                             middle - cross * .020, tip))
            faces.extend(((j, j + 1, j + 2, j + 3), (j + 3, j + 2, j + 4)))
        mesh = bpy.data.meshes.new('Sedge blades')
        mesh.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new('Tuft', mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(green if clump % 2 else green_light)

def asset(name, make, offset):
    prior = set(bpy.context.scene.objects)
    make()
    parts = sorted((o for o in bpy.context.scene.objects if o not in prior), key=lambda o: o.name)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    export_obj = obj.copy()
    export_obj.data = obj.data.copy()
    bpy.context.collection.objects.link(export_obj)
    mesh = export_obj.data
    mesh.name = 'Asset'
    colors = mesh.color_attributes.new(name='PropColor', type='BYTE_COLOR', domain='CORNER')
    palette = [tuple(mat.diffuse_color) for mat in mesh.materials]
    for polygon in mesh.polygons:
        color = palette[polygon.material_index]
        for loop_index in polygon.loop_indices:
            colors.data[loop_index].color = color
    mesh.materials.clear()
    mesh.materials.append(export_material)
    obj.select_set(False)
    export_obj.select_set(True)
    bpy.context.view_layer.objects.active = export_obj
    target = OUT / (name + '.glb')
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True,
                              export_yup=True, export_texcoords=False, export_vertex_color='NAME',
                              export_vertex_color_name='PropColor')
    mesh.calc_loop_triangles()
    print(f'ASSET {name} triangles={len(mesh.loop_triangles)} bytes={target.stat().st_size}')
    bpy.data.objects.remove(export_obj, do_unlink=True)
    bpy.data.meshes.remove(mesh)
    obj.location.x = offset

export_material = material('Vertex-colored street prop', (1, 1, 1), rough=0.65)
asset('bike-rack', rack, -2.05)
asset('parcel-locker', locker, 0)
asset('sedge-planter', planter, 2.05)

def render_preview(preview_dir):
    preview_dir = preview_dir.resolve()
    preview_dir.mkdir(parents=True, exist_ok=True)
    background = material('Studio slate', (.095, .126, .14))
    box('Studio floor', (0, 0, -.075), (200, 200, .15), background)

    def aim(obj, point):
        obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()

    for name, position, power, color, size in (
        ('Key', (-3.4, -4.2, 7.0), 1600, (1.0, .87, .72), 5),
        ('Fill', (4.8, -1.5, 5.0), 950, (.73, .85, 1.0), 5),
        ('Rim', (1.5, 3.4, 4.8), 1350, (.77, .91, 1.0), 4),
    ):
        bpy.ops.object.light_add(type='AREA', location=position)
        light = bpy.context.object
        light.name = name
        light.data.energy, light.data.color, light.data.size = power, color, size
        aim(light, (0, 0, .5))

    bpy.ops.object.camera_add(location=(2.45, -9, 5.6))
    camera = bpy.context.object
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 7.15
    aim(camera, (0, 0, .71))
    scene = bpy.context.scene
    scene.camera = camera
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1400, 760
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(preview_dir / 'preview.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(preview_dir / 'street-props.blend'))
    bpy.ops.render.render(write_still=True)


if args.preview_dir is not None:
    render_preview(args.preview_dir)

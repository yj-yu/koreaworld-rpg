"""Build and optionally review the Mireukdaewon octagonal lantern from original geometry."""

import math
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.noise import noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "chungju-mireukdaewon-lantern"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
TAU = math.tau
STONE = bpy.data.materials.new("Granite")
STONE.diffuse_color = (0.52, 0.49, 0.44, 1)
STONE.use_nodes = True
principled = STONE.node_tree.nodes.get("Principled BSDF")
principled.inputs["Roughness"].default_value = 0.93
color_node = STONE.node_tree.nodes.new("ShaderNodeVertexColor")
color_node.layer_name = "Stone color"
STONE.node_tree.links.new(color_node.outputs["Color"], principled.inputs["Base Color"])


def stone_mesh(name, vertices, faces, tint, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    builder = bmesh.new()
    builder.from_mesh(mesh)
    bmesh.ops.remove_doubles(builder, verts=list(builder.verts), dist=0.00001)
    bmesh.ops.recalc_face_normals(builder, faces=list(builder.faces))
    assert all(edge.is_manifold for edge in builder.edges), name
    builder.to_mesh(mesh)
    builder.free()
    mesh.update()
    for face in mesh.polygons:
        face.use_smooth = smooth and len(face.vertices) == 4
    colors = mesh.color_attributes.new(name="Stone color", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(mesh.vertices, colors.data):
        p = vertex.co
        shade = 0.78 + 0.16 * noise(p * 9.0) + 0.10 * noise(p * 75.0)
        color.color = tuple(channel * shade for channel in tint) + (1.0,)
    mesh.materials.append(STONE)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def ring_stack(name, profile, tint, sectors=8, subdivisions=1, smooth=False, faceted=False):
    """Join closed polygon rings with optional petal relief and corner lift."""
    count = sectors * subdivisions
    vertices = []
    for height, radius, relief, lift in profile:
        for index in range(count):
            angle = TAU * (index / count + 0.5 / sectors)
            corner = abs(2 * (index % subdivisions) / subdivisions - 1)
            leaf = math.sin(math.pi * (index % subdivisions) / subdivisions)
            distance = radius + relief * leaf ** 0.65
            if faceted:
                offset = TAU * ((index % subdivisions) / subdivisions - 0.5) / sectors
                distance *= math.cos(math.pi / sectors) / math.cos(offset)
            vertices.append((distance * math.cos(angle), distance * math.sin(angle),
                             height + lift * corner ** 2))
    faces = [tuple(reversed(range(count)))]
    for base in range(0, len(vertices) - count, count):
        for index in range(count):
            a, b = base + index, base + (index + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    return stone_mesh(name, vertices, faces, tint, smooth)


def chamber():
    """Make a closed stone shell with four clear windows in alternating faces."""
    vertices, faces = [], []
    outer, inner = 0.193, 0.139
    bottom, sill, lintel, top = 1.24, 1.34, 1.60, 1.71

    def point(side, fraction, radius, height):
        start = TAU * (side - 0.5) / 8
        end = start + TAU / 8
        xy = [(1 - fraction) * a(start) + fraction * a(end)
              for a in (math.cos, math.sin)]
        return (radius * xy[0], radius * xy[1], height)

    def panel(*corners):
        start = len(vertices)
        vertices.extend(corners)
        faces.append(tuple(range(start, start + len(corners))))

    levels = [bottom, sill, lintel, top]
    for side in range(8):
        window = side % 2 == 0
        cuts = (0, 0.07, 0.93, 1)
        for row, (low, high) in enumerate(zip(levels, levels[1:])):
            for column, (left, right) in enumerate(zip(cuts, cuts[1:])):
                if window and row == column == 1:
                    continue
                for radius in (outer, inner):
                    panel(point(side, left, radius, low), point(side, right, radius, low),
                          point(side, right, radius, high), point(side, left, radius, high))
        for height in (bottom, top):
            for left, right in zip(cuts, cuts[1:]):
                panel(point(side, left, outer, height), point(side, right, outer, height),
                      point(side, right, inner, height), point(side, left, inner, height))
        if window:
            for fraction in cuts[1:3]:
                panel(point(side, fraction, outer, sill), point(side, fraction, inner, sill),
                      point(side, fraction, inner, lintel), point(side, fraction, outer, lintel))
            for height in (sill, lintel):
                panel(point(side, cuts[1], outer, height), point(side, cuts[2], outer, height),
                      point(side, cuts[2], inner, height), point(side, cuts[1], inner, height))
    stone_mesh("Four-window octagonal chamber", vertices, faces, (0.58, 0.54, 0.46))


def build():
    ring_stack("Square groundstone", [(0, .65, 0, 0), (.045, .64, 0, 0),
               (.075, .58, 0, 0)], (.43, .40, .35), sectors=4)
    ring_stack("Downturned eight-petal seat", [
        (.048, .405, .025, 0), (.080, .410, .040, 0),
        (.120, .376, .053, 0), (.172, .307, .057, 0),
        (.212, .234, .038, 0), (.239, .173, .012, 0),
        (.247, .155, 0, 0)], (.41, .38, .34), subdivisions=10, smooth=True)
    ring_stack("Plain octagonal shaft", [(.238, .151, 0, 0), (.27, .153, 0, 0),
               (.61, .150, 0, 0), (1.02, .146, 0, 0)], (.58, .54, .46))
    ring_stack("Upturned eight-petal seat", [
        (1.01, .159, 0, 0), (1.033, .203, .018, 0),
        (1.084, .243, .035, 0), (1.142, .279, .038, 0),
        (1.194, .305, .016, 0), (1.222, .321, 0, 0),
        (1.247, .310, 0, 0)], (.51, .48, .42), subdivisions=10, smooth=True)
    chamber()
    ring_stack("Shallow roof with raised corners", [
        (1.691, .208, 0, 0), (1.710, .236, 0, 0), (1.710, .333, 0, .011),
        (1.726, .381, 0, .020), (1.763, .385, 0, .020),
        (1.768, .335, 0, .014), (1.803, .255, 0, .008),
        (1.857, .144, 0, .005), (1.890, .108, 0, 0)], (.46, .43, .38), subdivisions=4, faceted=True)
    ring_stack("Low crown seat", [(1.885, .108, 0, 0), (1.909, .124, 0, 0),
               (2.000, .112, 0, 0), (2.021, .073, 0, 0)], (.53, .49, .43))
    ring_stack("Bud finial", [(2.016, .064, 0, 0), (2.049, .067, 0, 0),
               (2.079, .050, .004, 0), (2.103, .075, .003, 0),
               (2.151, .091, .004, 0), (2.207, .081, .004, 0),
               (2.263, .049, .004, 0), (2.300, .016, 0, 0)],
               (.48, .44, .39), subdivisions=2, smooth=True)


def review():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    assert len(meshes) == 1
    obj = meshes[0]
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(v[i] for v in vertices), max(v[i] for v in vertices)) for i in range(3)]
    expected = [(-.45962, .45962), (-.45962, .45962), (0, 2.30)]
    assert all(abs(a - b) < .001 for pair, target in zip(bounds, expected)
               for a, b in zip(pair, target)), bounds
    tree = BVHTree.FromPolygons(vertices, [tuple(p.vertices) for p in obj.data.polygons])
    for side in range(8):
        angle = TAU * side / 8
        radial = Vector((math.cos(angle), math.sin(angle), 0))
        for height in (1.29, 1.47, 1.65):
            hit = tree.ray_cast(radial + Vector((0, 0, height)), -radial, 2)[0]
            assert (hit is None) == (side % 2 == 0 and height == 1.47), (side, height)
    print("Bounds:", bounds, "| Four open windows, four solid facets, all sills and lintels")
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (.35, .38, .43, 1)
    background.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="AREA", location=(2, -3, 4))
    lamp = bpy.context.object
    lamp.data.energy = 320
    lamp.data.size = 2.5
    lamp.rotation_euler = (Vector((0, 0, 1.2)) - lamp.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.resolution_x = 600
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "JPEG"
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    for label, position, aim, scale in (
        ("approach", (0, -6, 1.52), (0, 0, 1.15), 2.68),
        ("chamber-oblique", (2.6, -5, 2.03), (0, 0, 1.59), 1.26),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
build()
bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
bpy.ops.object.join()
bpy.context.object.name = ASSET
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True)
if "--review" in sys.argv:
    review()

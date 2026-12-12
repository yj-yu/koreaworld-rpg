"""Build the Dogye Station water tower. Pass --review to check the exported GLB."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "samcheok-dogye-water-tower"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 8.0
SIDES = 96

# Z and radius in meters. KHS gives the height; other sizes are estimates
# from the elevation thumbnails and the current exterior photographs.
SUPPORT = [(0, 2.25), (.12, 2.25), (2.76, 2.08), (2.92, 2.10),
           (3.12, 2.18), (3.46, 2.37), (3.82, 2.60), (4.13, 2.60)]
TANK = [(4.13, 2.57), (6.90, 2.57), (6.94, 2.61), (7.05, 2.61)]
DOME = [(7.01, 2.56), (7.15, 2.42), (7.36, 2.17), (7.55, 1.84),
        (7.71, 1.46), (7.84, 1.01), (7.95, .53), (HEIGHT, .15)]
DORMER_FLOOR = 7.16
DORMER_RADIUS = .34
HATCH_ANGLE = math.radians(55)
LADDER_RADIUS = 2.76
HANDHOLD_INNER_RADIUS = 2.43
HANDHOLD_TOP = 7.83


def point(tangent, radius, z, angle=0):
    # The entrance faces -Y in Blender and +Z in the GLB.
    c, s = math.cos(angle), math.sin(angle)
    return (tangent * c + radius * s, tangent * s - radius * c, z)


def mesh(name, vertices, faces, material=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    if material:
        obj.data.materials.append(material)
    return obj


def revolve(name, profile, material, smooth_profile=False):
    vertices = [(r * math.cos(math.tau * i / SIDES),
                 r * math.sin(math.tau * i / SIDES), z)
                for z, r in profile for i in range(SIDES)]
    faces = [tuple(reversed(range(SIDES)))]
    for ring in range(len(profile) - 1):
        bottom = ring * SIDES
        for i in range(SIDES):
            j = (i + 1) % SIDES
            faces.append((bottom + i, bottom + j, bottom + SIDES + j, bottom + SIDES + i))
    faces.append(tuple(range(len(vertices) - SIDES, len(vertices))))
    obj = mesh(name, vertices, faces, material)
    for polygon in obj.data.polygons[1:-1]:
        polygon.use_smooth = True
    for edge in obj.data.edges:
        a, b = edge.vertices
        ring = a // SIDES
        edge.use_edge_sharp = ring == b // SIDES and (
            not smooth_profile or ring in (0, len(profile) - 1))
    return obj


def arch(radius, spring, bottom, rise=None):
    rise = radius if rise is None else rise
    jambs = [(-radius, bottom), (radius, bottom)] if bottom < spring else []
    return jambs + [
        (radius * math.cos(math.pi * i / 16), spring + rise * math.sin(math.pi * i / 16))
        for i in range(17)
    ]


def prism(name, outline, near, far, angle, material=None):
    vertices = [point(x, r, z, angle) for r in (near, far) for x, z in outline]
    n = len(outline)
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    faces.extend((i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n))
    return mesh(name, vertices, faces, material)


def cut(obj, cutter):
    modifier = obj.modifiers.new("Recess", "BOOLEAN")
    modifier.object = cutter
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def box(name, size, location, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    return obj


def rod(a, b, radius, material, sides=8):
    direction = Vector(b) - Vector(a)
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=direction.length,
                                      location=(Vector(a) + Vector(b)) / 2)
    obj = bpy.context.object
    obj.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()
    obj.data.materials.append(material)


def ladder_stile(offset, material):
    # Each stile rises past the last rung, turns toward the dome and returns down.
    bend = .065
    path = [(LADDER_RADIUS, .24)]
    for radius, angle_start in ((LADDER_RADIUS - bend, 0),
                                (HANDHOLD_INNER_RADIUS + bend, math.pi / 2)):
        for step in range(4):
            angle = angle_start + step * math.pi / 6
            path.append((radius + bend * math.cos(angle),
                         HANDHOLD_TOP - bend + bend * math.sin(angle)))
    path.append((HANDHOLD_INNER_RADIUS, 7.13))
    vertices = []
    sides = 6
    for i, (radius, z) in enumerate(path):
        before = Vector(path[max(0, i - 1)])
        after = Vector(path[min(len(path) - 1, i + 1)])
        dr, dz = (after - before).normalized()
        for side in range(sides):
            angle = math.tau * side / sides
            normal = .025 * math.sin(angle)
            vertices.append(point(offset + .025 * math.cos(angle),
                                  radius - dz * normal, z + dr * normal, HATCH_ANGLE))
    faces = [tuple(reversed(range(sides)))]
    for start in range(0, len(vertices) - sides, sides):
        for side in range(sides):
            next_side = (side + 1) % sides
            faces.append((start + side, start + next_side,
                          start + sides + next_side, start + sides + side))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    stile = mesh("Rounded ladder stile", vertices, faces, material)
    for face in stile.data.polygons[1:-1]:
        face.use_smooth = True


def surface(name, color, roughness=.90):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    return material


def color_tank(obj, material):
    # Bake streaks into vertex colors so the GLB uses ordinary PBR.
    colors = obj.data.color_attributes.new(name="Concrete", type="BYTE_COLOR", domain="POINT")
    for vertex, color in zip(obj.data.vertices, colors.data):
        x, y, z = vertex.co
        angle = math.atan2(y, x)
        streak = (.012 * math.sin(29 * angle + .7 * z)
                  + .009 * math.cos(19 * angle + .6 * z)
                  + .008 * math.sin(43 * angle - .35 * z))
        value = .070 + .022 * max(0, (6.7 - z) / 2.6) + streak
        color.color = (value, value * .94, value * .83, 1)
    nodes = material.node_tree.nodes
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = colors.name
    material.node_tree.links.new(vertex_color.outputs["Color"],
                                 nodes.get("Principled BSDF").inputs["Base Color"])


def build():
    concrete = surface("support concrete", (.36, .34, .30))
    collar = surface("pale cement repairs", (.60, .57, .51))
    roof = surface("dark roof concrete", (.065, .061, .056))
    metal = surface("aged iron", (.035, .031, .028), .65)
    blue = surface("blue painted steel", (.023, .12, .24), .69)
    dark = surface("shadowed recess", (.009, .010, .010))
    support = revolve("Tapered shaft and flared shoulder", SUPPORT, concrete, smooth_profile=True)
    cut(support, prism("Entrance cutter", arch(.70, 2.04, -.08, .42), 1.86, 2.60, 0))
    frame = prism("Pale entrance surround", arch(.86, 2.05, 0, .57), 1.91, 2.32, 0, collar)
    cut(frame, prism("Inner arch", arch(.66, 2.03, -.07, .41), 1.80, 2.51, 0))
    box("Recessed blue steel door", (1.12, .095, 1.95), (0, -1.98, .975), blue)
    box("Door transom recess", (1.10, .04, .28), (0, -1.93, 2.08), dark)
    box("Door pull", (.035, .06, .18), (.40, -2.05, 1.07), metal)

    revolve("Pale band below the tank", [(3.86, 2.602), (4.13, 2.602)], collar)
    tank_material = surface("weathered tank concrete", (.10, .093, .080))
    tank_profile = [(4.13 + (6.90 - 4.13) * i / 8, 2.57) for i in range(8)] + TANK[1:]
    color_tank(revolve("Cylindrical tank", tank_profile, tank_material), tank_material)
    dome = revolve("Low domed tank roof", DOME, roof, smooth_profile=True)
    for i in range(4):
        angle = math.tau * i / 4
        hood = prism("Concrete dormer hood",
                     arch(.42, DORMER_FLOOR, DORMER_FLOOR - .04),
                     1.79, 2.43, angle, roof)
        outline = arch(DORMER_RADIUS, DORMER_FLOOR, DORMER_FLOOR)
        cut(hood, prism("Dormer opening", outline, 1.71, 2.52, angle))
        cut(dome, prism("Roof aperture", outline, 1.79, 2.62, angle))
        prism("Dark dormer reveal", outline, 1.78, 1.80, angle, dark)
    cut(dome, prism("Maintenance hatch", [(-.24, 7.22), (.24, 7.22),
                                          (.24, 7.78), (-.24, 7.78)],
                    1.70, 2.58, HATCH_ANGLE))
    prism("Maintenance hatch recess", [(-.24, 7.24), (.24, 7.24),
                                       (.24, 7.66), (-.24, 7.66)],
          1.68, 1.72, HATCH_ANGLE, dark)
    for offset in (-.24, .24):
        ladder_stile(offset, metal)
        for z, radius in ((1.1, 2.17), (2.5, 2.10), (4.4, 2.59), (6.6, 2.59)):
            rod(point(offset, radius, z, HATCH_ANGLE),
                point(offset, LADDER_RADIUS, z, HATCH_ANGLE), .021, metal)
    for i in range(21):
        z = .40 + i * .34
        rod(point(-.24, LADDER_RADIUS, z, HATCH_ANGLE),
            point(.24, LADDER_RADIUS, z, HATCH_ANGLE), .020, metal, sides=6)

    # Ensure Blender's exporter sees a COLOR_0 layer on the tank and keep
    # material batches within the asset draw-call budget.
    for material in (concrete, collar, roof, metal, blue, dark):
        parts = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"
                 and len(obj.data.materials) and obj.data.materials[0] == material]
        bpy.ops.object.select_all(action="DESELECT")
        for obj in parts:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    points = [obj.matrix_world @ vertex.co for obj in scene.objects if obj.type == "MESH"
              for vertex in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def probe(x, r, z, angle=0):
        direction = -Vector(point(0, 1, 0, angle))
        hit, location, *_ = scene.ray_cast(depsgraph, point(x, r, z, angle), direction)
        assert hit, (x, r, z, angle)
        return -location.dot(direction)

    assert abs(probe(0, 4, 1.3, math.pi) - 2.17) < .02
    assert abs(probe(0, 4, 4.02, math.pi) - 2.602) < .005
    assert abs(probe(0, 4, 5.6, math.pi) - 2.57) < .005
    assert probe(0, 4, 1.20) < probe(.78, 4, 1.20) - .20
    for i in range(4):
        angle = math.tau * i / 4
        assert 1.77 < probe(0, 3, 7.35, angle) < 1.83
        assert probe(.37, 3, 7.23, angle) > 2.40
        assert probe(0, 3, 7.54, angle) > 2.40
    for offset in (-.24, .24):
        for radius in (2.54, 2.64):
            hit, location, *_ = scene.ray_cast(
                depsgraph, point(offset, radius, 8.1, HATCH_ANGLE), (0, 0, -1))
            assert hit and HANDHOLD_TOP < location.z < HANDHOLD_TOP + .03
        # Start inside the open handhold to test the inner descending leg.
        inward = -Vector(point(0, 1, 0, HATCH_ANGLE))
        hit, location, *_ = scene.ray_cast(
            depsgraph, point(offset, 2.60, 7.45, HATCH_ANGLE), inward)
        assert hit and .01 < -location.dot(inward) - HANDHOLD_INNER_RADIUS < .03
    assert 1.69 < probe(0, 3, 7.52, HATCH_ANGLE) < 1.74
    assert 2.72 < probe(0, 3, 7.20, HATCH_ANGLE) < 2.80
    print("Reimport verified both handhold tops and returns, clear hatch and last rung.")
    print("Reimport verified height, tank and shoulder spans, recessed entry and four arched dormers.")

    scene.view_settings.exposure = .65
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 750
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Overcast daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .90
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.rotation_euler = Vector((3, 5, -6)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.object.data.energy = 2
    bpy.context.object.data.angle = .17
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.005))
    bpy.context.object.data.materials.append(surface("review ground", (.23, .22, .20)))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("ladder-revision-approach", (-9, -19, 4.0), (0, 0, 4.02), 9.8),
        ("ladder-revision-detail", (6, -13, 12), (1.7, -1.2, 7.28), 3.8),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    if "--review" in sys.argv:
        review()

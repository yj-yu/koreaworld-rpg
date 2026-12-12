"""Model Pingmaebawi from published dimensions and approach photos."""
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
NAME = "hwasun-pingmaebawi-dolmen"
GLB = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Blender -Y is the inscription approach. These stations describe an
# irregular plan with a broad front and a narrower rear shoulder.
PLAN = [
    (-3.65, -.45), (-3.44, -1.38), (-2.80, -2.16), (-1.78, -2.41),
    (-.63, -2.49), (.59, -2.50), (1.82, -2.38), (2.77, -2.01),
    (3.40, -1.23), (3.65, -.30), (3.45, .69), (2.84, 1.49),
    (1.96, 2.08), (.82, 2.50), (-.41, 2.38), (-1.52, 2.15),
    (-2.58, 1.50), (-3.30, .72),
]

# Five supports are documented. Positions behind the exposed front stones
# are approximated within the visible cap footprint.
SUPPORTS = [
    (-1.42, -1.82, .47, .59, .41), (-.27, -1.89, .57, .48, .40),
    (-1.47, .84, .64, .52, .43), (.71, 1.20, .61, .54, .43),
    (1.92, -.46, .52, .54, .42),
]


def rock(name, rings):
    sides = len(rings[0])
    vertices = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(sides)))]
    for row in range(len(rings) - 1):
        for side in range(sides):
            current = row * sides + side
            following = row * sides + (side + 1) % sides
            faces.append((current, following, following + sides, current + sides))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def apply(obj, modifier):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)


def capstone():
    rings = []
    # The high shoulder sits left of the carved panel; the crown falls away
    # toward the right. Keep the worked underside comparatively level.
    for sx, sy, offset, height, slope in (
        (.80, .88, .04, .34, .00), (.93, .96, .05, .54, .01),
        (1, 1, 0, 1.26, .01), (.99, 1, 0, 2.16, -.08),
        (.93, 1, -.065, 2.87, -.25), (.76, .98, -.14, 3.53, -.55),
        (.57, .75, -.39, 3.96, -.67), (.33, .51, -.61, 4.19, -.44),
        (.12, .23, -.75, 4.25, -.18),
    ):
        rings.append([
            (x * sx + offset, y * sy,
             height + slope * x / 3.65 + .055 * y * (height > 1)
             + .065 * math.sin(1.7 * x + 2.8 * y) * min(height, 1))
            for x, y in PLAN
        ])
    cap = rock("Worked capstone", rings)
    subdiv = cap.modifiers.new("Stone surface sampling", "SUBSURF")
    subdiv.subdivision_type = "SIMPLE"
    subdiv.levels = 3
    apply(cap, subdiv)
    for vertex in cap.data.vertices:
        p = vertex.co
        envelope = min(1, max(0, (p.z - .36) * 3))
        p += vertex.normal * envelope * (
            .12 * noise.noise(p * 2.2) + .050 * noise.noise(p * 9)
        )
    for axis, span in enumerate((7.3, 5.0, 4.0)):
        low = min(v.co[axis] for v in cap.data.vertices)
        high = max(v.co[axis] for v in cap.data.vertices)
        start = -span / 2 if axis < 2 else .30
        for vertex in cap.data.vertices:
            vertex.co[axis] = start + span * (vertex.co[axis] - low) / (high - low)

    # The published close-up shows a low pediment over a recessed field,
    # with a projecting base ledge. Keep the profile below the modeled crown.
    surround = [
        (.04, 1.41), (1.05, 1.41), (1.05, 1.53), (.96, 1.55),
        (.96, 2.83), (.83, 2.96), (.59, 3.02), (.36, 2.99),
        (.15, 2.86), (.15, 1.55), (.04, 1.53),
    ]
    field = [
        (.26, 1.58), (.83, 1.58), (.85, 1.60), (.85, 1.67),
        (.85, 2.74), (.83, 2.77), (.59, 2.77), (.39, 2.77),
        (.28, 2.75), (.24, 1.67), (.24, 1.60),
    ]

    frame_drop = .17

    def profile(outline, depth):
        return [(x, depth + .07 * (z - 2.2) + .06 * (x - .55), z - frame_drop) for x, z in outline]

    # Use one connected cutter so the shelf and field share their edges.
    cutter = rock("Inscription cutter", [
        [(x, -2.85, z - frame_drop) for x, z in surround],
        profile(surround, -2.35),
        profile(field, -2.35),
        profile(field, -2.22),
    ])
    bm = bmesh.new()
    bm.from_mesh(cutter.data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(cutter.data)
    bm.free()
    recess = cap.modifiers.new("Inscription frame and field", "BOOLEAN")
    recess.object = cutter
    recess.operation = "DIFFERENCE"
    apply(cap, recess)
    bpy.data.objects.remove(cutter, do_unlink=True)
    return cap


def support(index, x, y, rx, ry, height):
    rings = []
    for scale, z in ((.82, 0), (1, .11), (.92, height * .65), (.68, height)):
        ring = []
        for side in range(11):
            angle = math.tau * side / 11
            ripple = 1 + .10 * math.sin(5 * angle + index)
            ring.append((x + rx * scale * ripple * math.cos(angle),
                         y + ry * scale * ripple * math.sin(angle), z))
        rings.append(ring)
    return rock(f"Support {index + 1}", rings)


def build():
    cap = capstone()
    stones = [support(index, *points) for index, points in enumerate(SUPPORTS)]
    for obj in [cap, *stones]:
        mesh = obj.data
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        color = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
        mesh.color_attributes.active_color = color
        for vertex, target in zip(mesh.vertices, color.data):
            p = vertex.co
            variation = noise.noise(p * 3.2) + .5 * noise.noise(p * 14)
            pale = max(0, noise.noise(p * 1.2 + Vector((3, 0, 1))) - .19)
            base = (.107, .084, .074) if obj == cap else (.19, .177, .145)
            target.color = (*(max(.018, c * (1 + .62 * variation) + .34 * pale)
                              for c in base), 1)
        for face in mesh.polygons:
            face.use_smooth = not (obj == cap and face.area > .10 and face.normal.y < -.995)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = cap
    bpy.ops.object.join()

    material = bpy.data.materials.new("Weathered stone")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .91
    attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = "Stone"
    material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    cap.data.materials.append(material)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(v[i] for v in points), max(v[i] for v in points)) for i in range(3)]
    for actual, expected in zip(bounds, ((-3.65, 3.65), (-2.5, 2.5), (0, 4.30))):
        assert all(math.isclose(a, b, abs_tol=.002) for a, b in zip(actual, expected)), bounds
    assert max(points, key=lambda p: p.z).x < -.4
    graph = bpy.context.evaluated_depsgraph_get()
    for x, y, *_ in SUPPORTS:
        hit, location, *_ = scene.ray_cast(graph, (x, y, -.05), (0, 0, 1))
        assert hit and abs(location.z) < .002, location
    hit, location, *_ = scene.ray_cast(graph, (.30, -.80, .05), (0, 0, 1))
    assert hit and .28 < location.z < .46, location
    for z in (1.65, 2.15, 2.55):
        hit, floor, *_ = scene.ray_cast(graph, (.56, -5, z), (0, 1, 0))
        outside, rim, *_ = scene.ray_cast(graph, (-.01, -5, z), (0, 1, 0))
        assert hit and outside and .10 < floor.y - rim.y < .32, (floor, rim)
    def face_depth(x, z):
        hit, point, *_ = scene.ray_cast(graph, (x, -5, z), (0, 1, 0))
        assert hit, (x, z)
        return point.y

    # High center and lower ends of the pediment, plus the wider sill.
    assert math.isclose(face_depth(.59, 2.83), -2.292, abs_tol=.006)
    assert face_depth(.21, 2.74) < face_depth(.59, 2.74) - .01
    assert face_depth(.10, 1.32) > face_depth(.10, 1.40) + .02
    print(f"Verified bounds {bounds}, asymmetric crown, five feet, low void and carved panel.")

    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.79, .86, 1, 1)
    background.inputs[1].default_value = .65
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.005))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.17, .19, .14, 1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(.65, -.70, -.22))
    bpy.context.object.data.energy = 2.2
    bpy.context.object.data.angle = .10
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 900
    scene.render.resolution_y = 620
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for name, eye, target, lens in (
        ("inscription-frame-approach", (0, -13.5, 1.7), (0, 0, 2.03), 46),
        ("inscription-frame-detail", (1.2, -7.0, 2.35), (.55, -2.35, 2.07), 47),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{NAME}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_animations=False)
    if "--review" in sys.argv:
        review()

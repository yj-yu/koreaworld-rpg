"""Build the Ain-ri stone pagoda. Pass -- --review to reimport and check it."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "geumsan-ainri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, colors = [], [], []

    def stone(profile, tint, offset=(0, 0), wear=0):
        """Build a closed stone from (height, half-width, half-depth, corner lift) rings."""
        start = len(vertices)
        # Short diagonal corner edges soften the outline without rounding the faces.
        stations = (-.96, -.76, -.50, -.25, 0, .25, .50, .76, .96)
        outline = [(u, -1) for u in stations]
        outline += [(1, u) for u in stations]
        outline += [(-u, 1) for u in stations]
        outline += [(-1, -u) for u in stations]
        count = len(outline)
        for layer, (z, half_x, half_y, lift) in enumerate(profile):
            for i, (u, v) in enumerate(outline):
                variation = math.sin(i * 1.74 + start * .21)
                edge = min(abs(u), abs(v)) ** 3
                vertices.append((offset[0] + u * (half_x + wear * variation),
                                 offset[1] + v * (half_y + wear * variation),
                                 z + lift * edge + wear * .45 * math.cos(i * 1.3)))
                shade = 1 + .045 * variation + .019 * math.sin(i * 2.2 + layer)
                colors.append((*(c * shade for c in tint), 1))
        faces.append(tuple(reversed(range(start, start + count))))
        for layer in range(len(profile) - 1):
            lo = start + layer * count
            for i in range(count):
                j = (i + 1) % count
                faces.append((lo + i, lo + j, lo + j + count, lo + i + count))
        faces.append(tuple(range(len(vertices) - count, len(vertices))))

    def block(bottom, top, x, y, tint, offset=(0, 0), bevel=.009, wear=0):
        stone([(bottom, x - bevel, y - bevel, 0), (bottom + bevel, x, y, 0),
               (top - bevel, x, y, 0), (top, x - bevel, y - bevel, 0)],
              tint, offset, wear)

    def roof(base, width, seat, courses, shoulders, crown=()):
        """Cut discrete soffit ledges below a curved upper roof surface."""
        profile = []
        for index in range(courses):
            half = seat + index * .025
            z = base + index * .022
            if index:
                profile.append((z, half - .025, half - .025, 0))
            profile.append((z, half, half, 0))
        last = seat + (courses - 1) * .025
        profile.append((base + courses * .022, last, last, 0))
        profile += [(base + courses * .022, width - .045, width - .045, .028),
                    (base + courses * .022 + .018, width, width, .055),
                    (base + courses * .022 + .072, width - .008, width - .008, .061)]
        profile += [(z, span, span, lift) for z, span, lift in (*shoulders, *crown)]
        stone(profile, (.33, .324, .300), wear=.004)

    block(0, .082, .704, .694, (.37, .357, .326))
    block(.082, .452, .491, .491, (.35, .334, .297))
    # Four facing slabs meet at the corners under the single cover stone.
    for axis in range(2):
        for sign in (-1, 1):
            span = (.487, .045) if axis == 1 else (.045, .487)
            offset = (0, sign * .467) if axis == 1 else (sign * .467, 0)
            block(.080, .456, *span, (.42, .392, .348), offset, bevel=.005)
    stone([(.452, .602, .596, 0), (.466, .637, .631, 0),
           (.523, .632, .624, 0), (.563, .524, .521, 0),
           (.605, .342, .341, 0)], (.355, .341, .312), wear=.006)
    stone([(.601, .224, .219, 0), (.641, .258, .254, 0),
           (.798, .266, .254, 0), (.992, .250, .249, 0),
           (1.040, .238, .235, 0)], (.45, .409, .352), wear=.009)

    roof(1.034, .473, .260, 4,
         [(1.216, .401, .036), (1.246, .316, .018), (1.322, .217, 0)])
    block(1.317, 1.544, .192, .190, (.43, .385, .328), bevel=.007, wear=.002)
    roof(1.540, .385, .200, 3,
         [(1.697, .325, .033), (1.726, .240, .013), (1.780, .161, 0)],
         [(1.820, .153, 0), (1.977, .150, 0), (2.0, .132, 0)])

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(ASSET, mesh))
    material = bpy.data.materials.new("weathered-stone")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .95
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = "Stone"
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    attribute = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for entry, color in zip(attribute.data, colors, strict=True):
        entry.color = color
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    assert math.isclose(min(v.z for v in points), 0, abs_tol=.001)
    assert math.isclose(max(v.z for v in points), 2, abs_tol=.003)
    assert math.isclose(max(v.x for v in points) - min(v.x for v in points), 1.408, abs_tol=.001)
    graph = bpy.context.evaluated_depsgraph_get()

    def edge_at(height):
        found, point, *_ = scene.ray_cast(graph, (2, 0, height), (-1, 0, 0))
        assert found, height
        return point.x

    for base, seat, courses in ((1.034, .260, 4), (1.540, .200, 3)):
        for course in range(courses):
            assert math.isclose(edge_at(base + .011 + course * .022),
                                seat + course * .025, abs_tol=.005)
    for height, width in ((1.150, .473), (1.430, .192), (1.640, .385), (1.900, .150)):
        assert math.isclose(edge_at(height), width, abs_tol=.006)
    print("GLB verified: base, 2 m envelope, two eaves, intermediate block, and four/three ledges.")

    bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, -.007))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.23, .218, .188, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.63, .72, .84, 1)
    background.inputs["Strength"].default_value = .45
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.68, .54, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2.4, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 640, 800
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens in (
        ("oblique", (3.1, -4.1, 1.55), (0, 0, .99), 65),
        ("roof-soffits", (1.65, -2.35, .98), (0, 0, 1.49), 69),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

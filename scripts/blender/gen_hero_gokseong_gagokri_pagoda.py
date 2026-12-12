"""Build the standing Gagok-ri pagoda. Use -- --review for export QA."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gokseong-gagokri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 6.20
FOOTING = 3.35
# Body bottom, soffit bottom, roof seat, body span, eave span, corner rise.
STORIES = (
    (1.64, 2.58, 3.10, 1.12, 1.84, .090),
    (3.22, 3.54, 3.99, .89, 1.59, .093),
    (4.10, 4.36, 4.76, .75, 1.37, .086),
    (4.86, 5.08, 5.43, .64, 1.17, .075),
    (5.52, 5.66, 5.85, .54, .99, .065),
)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    vertices, faces, tones = [], [], []

    def face(indices, tone):
        faces.append(tuple(indices))
        tones.append(tone)

    def stone(sections, tone, curved=False):
        profile = (-.98, -.85, -.55, 0, .55, .85, .98) if curved else (-.98, .98)
        edge = [(u, -1) for u in profile]
        outline = []
        for _ in range(4):
            outline.extend(edge)
            edge = [(-y, x) for x, y in edge]
        start = len(vertices)
        count = len(outline)
        face(range(start + count - 1, start - 1, -1), tone)
        for layer, (z, width, lift) in enumerate(sections):
            vertices.extend((x * width / 2, y * width / 2,
                             z + lift * min(abs(x), abs(y)) ** 6) for x, y in outline)
            if layer:
                for i in range(count):
                    j = (i + 1) % count
                    base = start + (layer - 1) * count
                    face((base + i, base + j, base + j + count, base + i + count),
                         tone * (1.0, .98, .96, .99)[i // len(profile)])
        face(range(len(vertices) - count, len(vertices)), tone)

    def body(bottom, top, width, niche):
        # Broad corner pilasters terminate in a shallow recessed field.
        pilaster = .23 * width
        depth = .024 * width
        for side in range(4):
            angle = side * math.pi / 2
            tangent = Vector((math.cos(angle), math.sin(angle), 0))
            normal = Vector((math.sin(angle), -math.cos(angle), 0))
            is_south = side == 0 and niche
            recess = .13 * width
            steps = [(-width / 2, 0), (-pilaster, 0), (-pilaster, depth)]
            if is_south:
                steps.extend(((-recess, depth), (recess, depth)))
            steps.extend(((pilaster, depth), (pilaster, 0), (width / 2, 0)))
            levels = (bottom, bottom + .12 * (top-bottom), top - .13 * (top-bottom), top) if is_south else (bottom, top)

            def panel(left, right, low, high, tone):
                start = len(vertices)
                for (offset, inset), height in ((left, low), (right, low), (right, high), (left, high)):
                    point = tangent * offset + normal * (width / 2 - inset)
                    vertices.append((point.x, point.y, height))
                face(range(start, start + 4), tone)

            for left, right in zip(steps, steps[1:]):
                for row, (low, high) in enumerate(zip(levels, levels[1:])):
                    if is_south and left[0] == -recess and row == 1:
                        back_left, back_right = (-recess, depth + .065), (recess, depth + .065)
                        panel(back_left, back_right, low, high, .69)
                        panel(left, back_left, low, high, .84)
                        panel(back_right, right, low, high, .84)
                        # Horizontal returns are wound explicitly.
                        for height, corners in (
                            (low, (right, back_right, back_left, left)),
                            (high, (left, back_left, back_right, right)),
                        ):
                            start = len(vertices)
                            for offset, inset in corners:
                                point = tangent * offset + normal * (width / 2 - inset)
                                vertices.append((point.x, point.y, height))
                            face(range(start, start + 4), .85)
                    else:
                        panel(left, right, low, high, 1.02)

    stone(((0, FOOTING, 0), (.13, FOOTING, 0), (.19, 3.24, 0)), .81)
    stone(((.19, 2.88, 0), (.53, 2.88, 0)), .92)
    stone(((.53, 2.96, 0), (.58, 3.17, 0), (.74, 3.17, 0),
           (.78, 3.06, 0), (.83, 2.05, 0), (.91, 1.80, 0), (.98, 1.59, 0)), .90)
    body(.98, 1.40, 1.47, False)
    stone(((1.40, 1.52, 0), (1.45, 1.64, 0), (1.48, 1.83, 0),
           (1.60, 1.83, 0), (1.64, 1.22, 0)), .95)

    for index, (bottom, soffit, seat, width, eave, rise) in enumerate(STORIES):
        body(bottom, soffit, width, index > 0)
        courses = 2 if index == 4 else 3
        height = .033 if index == 4 else .060
        sections = []
        for step in range(courses):
            span = width + (eave - width) * (.17 + .16 * step)
            z = soffit + height * step
            sections.extend(((z, span - .028, 0), (z + .017, span, 0),
                             (z + height, span, 0)))
        z = soffit + courses * height
        sections.extend(((z + .018, .94 * eave, .41 * rise),
                         (z + .043, eave, .56 * rise),
                         (z + .098, .978 * eave, rise),
                         (z + .118, .78 * eave, rise * .76),
                         (seat, .46 * eave, 0)))
        stone(sections, .89, curved=True)
        bearing_top = STORIES[index + 1][0] if index < 4 else 5.93
        bearing = (STORIES[index + 1][3] if index < 4 else .39) * 1.18
        stone(((seat, bearing * .94, 0), (seat + .023, bearing, 0),
               (bearing_top - .014, bearing, 0), (bearing_top, bearing * .97, 0)), .99)

    # The county photographs show two rounded stones on a small square cap.
    stone(((5.93, .325, 0), (5.98, .325, 0), (5.98, .385, 0), (6.015, .375, 0)), .98)
    crown_start = len(faces)
    for z, radius, scale in ((6.055, .068, .77), (6.146, .057, .054 / .057)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=radius,
                                             location=(0, 0, z))
        orb = bpy.context.object
        start = len(vertices)
        vertices.extend((v.co.x, v.co.y, z + v.co.z * scale) for v in orb.data.vertices)
        for polygon in orb.data.polygons:
            face((start + i for i in polygon.vertices), 1.03)
        bpy.data.objects.remove(orb, do_unlink=True)

    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="CORNER")
    material = bpy.data.materials.new("granite")
    material.use_nodes = True
    tree = material.node_tree
    shader = tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .92
    node = tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = colors.name
    tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    for polygon, tone in zip(mesh.polygons, tones, strict=True):
        polygon.use_smooth = polygon.index >= crown_start
        for loop in polygon.loop_indices:
            p = mesh.vertices[mesh.loops[loop].vertex_index].co
            grain = 1 + .035 * math.sin(p.x * 19 + p.y * 13 + p.z * 37)
            colors.data[loop].color = (.44 * tone * grain, .398 * tone * grain, .334 * tone * grain, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -FOOTING/2, FOOTING/2), (1, -FOOTING/2, FOOTING/2), (2, 0, HEIGHT)):
        assert math.isclose(min(p[axis] for p in points), low, abs_tol=1e-5)
        assert math.isclose(max(p[axis] for p in points), high, abs_tol=1e-5)
    graph = bpy.context.evaluated_depsgraph_get()

    def depth(x, z):
        hit, point, *_ = scene.ray_cast(graph, Vector((x, -5, z)), Vector((0, 1, 0)))
        assert hit
        return -point.y

    for index, (bottom, soffit, seat, width, eave, rise) in enumerate(STORIES):
        mid = (bottom + soffit) / 2
        assert math.isclose(depth(.19 * width, mid) - depth(0, mid),
                            .065 if index else 0, abs_tol=1e-5)
        courses, step_height = (2, .033) if index == 4 else (3, .060)
        for step in range(courses):
            span = width + (eave - width) * (.17 + .16 * step)
            assert math.isclose(depth(0, soffit + step * step_height + .024),
                                span / 2, abs_tol=1e-5)
        # The broad separate bearing sits above the narrower roof seat.
        bearing = (STORIES[index + 1][3] if index < 4 else .39) * 1.18
        assert math.isclose(depth(0, seat + .029), bearing / 2, abs_tol=1e-5)
        rim = [p for p in points if math.isclose(p.y, -.978 * eave / 2, abs_tol=1e-5)
               and soffit < p.z < seat + .09]
        assert math.isclose(max(p.z for p in rim) - min(p.z for p in rim),
                            rise * .98 ** 6, abs_tol=1e-5)
    print("Reimport QA passed: ground and bounds, five lifted rims and separate bearings, "
          "four south recesses, and 14 soffit courses.")

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.01))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.24, .25, .19, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.62, .73, .86, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.65, .42, -.65)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2.5, .09
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising = True
    scene.cycles.samples = 20
    scene.render.resolution_x, scene.render.resolution_y = 700, 950
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, aim, lens in (
        ("approach", (4.6, -11.4, 2.9), (0, 0, 3.12), 56),
        ("upper-bearings", (2.0, -5.0, 4.7), (0, 0, 4.81), 75),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

"""Build the Seonggeosa pagoda in meters. Pass --review to check the exported GLB."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gwangju-seonggeosa-pagoda"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
# Body bottom, roof underside, roof top, body span, eave span.
# Total height is documented; the intermediate dimensions are visual estimates.
STORIES = (
    (1.54, 2.85, 3.52, 1.27, 2.29),
    (3.52, 4.09, 4.75, 1.13, 1.96),
    (4.75, 5.17, 5.71, 0.96, 1.69),
    (5.71, 6.07, 6.49, 0.77, 1.34),
    (6.49, 6.73, 7.00, 0.59, 1.03),
)
FIRST_SPLIT = 2.17


def flat(*courses):
    return [(height, span, 0) for height, span in courses]


def roof_profile(index):
    _, seat, top, body, eave = STORIES[index]
    rise = top - seat
    lift = min(0.075, rise * 0.13)
    steps = []
    for step in range(4):
        span = body + 0.04 + (eave * 0.82 - body - 0.04) * step / 3
        steps.extend(((seat + rise * 0.42 * step / 4, span, 0),
                      (seat + rise * 0.42 * (step + 1) / 4, span, 0)))
    crown = (
        (top - rise * 0.20, STORIES[index + 1][3] + 0.13, 0),
        (top, STORIES[index + 1][3] + 0.13, 0),
    ) if index < 4 else ((top, eave * 0.90, 0),)
    return steps + [
        (seat + rise * 0.50, eave * 0.93, lift * 0.82),
        (seat + rise * 0.56, eave, lift),
        (seat + rise * 0.68, eave * 0.99, lift),
        (seat + rise * 0.73, eave * 0.91, lift * 0.65),
    ] + list(crown)


def build():
    vertices, faces, colors = [], [], []

    def stone(profile, center=(0, 0), recess=0, tone=0):
        # The inward jogs form the shallow corner-pilaster relief.
        samples = ((0, 0), (0.15, 0), (0.15, 1), (0.85, 1), (0.85, 0)) if recess else (
            (0, 0), (0.12, 0), (0.25, 0), (0.50, 0), (0.75, 0), (0.88, 0))
        stride = 4 * len(samples)
        start = len(vertices)
        for height, span, lift in profile:
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for fraction, inset in samples:
                    x = center[0] + (ax + (bx - ax) * fraction) * span / 2
                    y = center[1] + (ay + (by - ay) * fraction) * span / 2
                    point = Vector((x - (by - ay) * recess * inset / 2,
                                    y + (bx - ax) * recess * inset / 2,
                                    height + lift * abs(2 * fraction - 1) ** 4))
                    vertices.append(point)
                    value = 0.42 + tone + 0.05 * noise.fractal(point * 6, 1.0, 2.0, 3)
                    colors.append((value * 1.04, value, value * 0.86, 1))
        faces.append(tuple(reversed(range(start, start + stride))))
        for level in range(len(profile) - 1):
            lower = start + level * stride
            for point in range(stride):
                following = (point + 1) % stride
                faces.append((lower + point, lower + following,
                              lower + stride + following, lower + stride + point))
        end = start + (len(profile) - 1) * stride
        faces.append(tuple(range(end, end + stride)))

    stone(flat((0, 2.76), (0.10, 2.76), (0.14, 2.67), (0.21, 2.58)))
    stone(flat((0.21, 2.48), (0.94, 2.48), (1.10, 2.44)), recess=0.038)
    # Center pilasters on the four pedestal faces.
    for x, y in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        stone(flat((0.21, 0.38), (1.10, 0.38)),
              (x * 1.046, y * 1.046), tone=-0.018)
    stone(flat((1.10, 2.51), (1.16, 2.51), (1.19, 2.70), (1.29, 2.70),
               (1.34, 1.58), (1.43, 1.58), (1.43, 1.41), (1.54, 1.41)))

    # The first body uses a two-course, five-piece interpretation.
    # A recessed inner bed keeps the visible joints from opening through the tower.
    first_bottom, first_roof, _, first_width, _ = STORIES[0]
    stone(flat((first_bottom, 1.20), (first_roof, 1.20)), tone=-0.12)
    for index, (x, y) in enumerate(CORNERS):
        stone(flat((first_bottom, 0.628), (FIRST_SPLIT - 0.012, 0.628)),
              (x * 0.321, y * 0.321), tone=(index - 1.5) * 0.012)
    stone(flat((FIRST_SPLIT, first_width), (first_roof, 1.25)), recess=0.018)

    for index, (bottom, seat, _, body, _) in enumerate(STORIES):
        if index:
            stone(flat((bottom, body), (seat, body * 0.97)), recess=0.021)
        stone(roof_profile(index), tone=0.015)

    mesh = bpy.data.meshes.new("Seonggeosa granite courses")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = color
    for datum, value in zip(color.data, colors):
        datum.color = value
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.92
    vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = color.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new("Seonggeosa stone pagoda", mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def cast(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, Vector(origin), Vector(direction))
        assert hit, (origin, direction)
        return point

    assert abs(cast((0, 0, 8), (0, 0, -1)).z - 7) < 0.001
    for index, (_, seat, top, _, eave) in enumerate(STORIES):
        profile = roof_profile(index)
        for x, y in ((0, -1), (1, 0), (0, 1), (-1, 0)):
            for step in range(4):
                height, span, _ = profile[step * 2]
                z = height + (top - seat) * 0.42 / 8
                hit = cast((4 * x, 4 * y, z), (-x, -y, 0))
                assert abs(hit.x * x + hit.y * y - span / 2) < 0.001
        eave_z = seat + (top - seat) * 0.62
        assert abs(cast((0, -4, eave_z), (0, 1, 0)).y + eave / 2) < 0.01
        # At the upper lip, the corner rises above the mid-edge top surface.
        edge = eave * 0.95 / 2
        mid = cast((0, -edge, top + 0.05), (0, 0, -1)).z
        tip = cast((edge, -edge, top + 0.05), (0, 0, -1)).z
        assert tip > mid + 0.015, (index, mid, tip)
    face = cast((0.25, -4, 1.95), (0, 1, 0)).y
    vertical_joint = cast((0, -4, 1.95), (0, 1, 0)).y
    course_joint = cast((0.25, -4, FIRST_SPLIT - 0.006), (0, 1, 0)).y
    assert min(vertical_joint, course_joint) > face + 0.025
    print("Verified 7 m crown, five tapered roofs, 80 soffit hits, upturned corners and first-body joints.",
          flush=True)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.world = bpy.data.worlds.new("Daylight")
    if not scene.world.use_nodes:
        scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.72, 0.78, 0.88, 1)
    background.inputs[1].default_value = 0.75
    bpy.ops.object.light_add(type="SUN", rotation=(0.49, -0.57, -0.32))
    bpy.context.object.data.energy = 2.1
    bpy.context.object.data.color = (1.0, 0.90, 0.75)
    views = (
        ("approach", (0, -15, 1.65), (0, 0, 3.45), 52),
        ("body-and-soffits", (3.1, -6.8, 1.7), (0, 0, 2.5), 60),
    )
    scene.render.resolution_x, scene.render.resolution_y = 760, 860
    for label, eye, target, lens in views:
        bpy.ops.object.camera_add(location=eye)
        camera = bpy.context.object
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.camera = camera
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()

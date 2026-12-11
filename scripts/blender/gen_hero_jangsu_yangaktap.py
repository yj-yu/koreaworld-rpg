"""Build the relocated Yangaktap. Pass -- --review to render the exported GLB."""

import sys
from math import hypot
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
NAME = "jangsu-yangaktap"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
CORNERS = ((-1, -1), (1, -1), (1, 1), (-1, 1))
SAMPLES = (0.07, 0.14, 0.27, 0.42, 0.58, 0.73, 0.86, 0.93)
# Lower body contact, soffit start, eave height, upper contact, body half-width, rim half-width.
UPPER_STONES = (
    (1.036, 1.109, 1.229, 1.280, 0.123, 0.293),
    (1.280, 1.357, 1.462, 1.508, 0.116, 0.265),
    (1.508, 1.584, 1.692, 1.744, 0.102, 0.234),
)


def build():
    vertices, faces, colors = [], [], []

    def stone(profile, tone, wear, recessed_face=0, rounded=False):
        # Each ring gives elevation, half-width and rise toward the corners.
        start = len(vertices)
        sides = len(CORNERS) * len(SAMPLES)
        for z, half, rise in profile:
            for side, (ax, ay) in enumerate(CORNERS):
                bx, by = CORNERS[(side + 1) % 4]
                for t in SAMPLES:
                    inset = recessed_face if 0.20 < t < 0.80 else 0
                    x = (ax + (bx - ax) * t) * half + (by - ay) * inset / 2
                    y = (ay + (by - ay) * t) * half - (bx - ax) * inset / 2
                    if rounded:
                        radius = hypot(x, y)
                        x, y = x * half / radius, y * half / radius
                    corner = max(0, 1 - 2 * min(t, 1 - t))
                    mottling = noise.noise(Vector((17 * x, 17 * y, 19 * z)))
                    worn = noise.noise(Vector((9 * x, 9 * y, 4 * z)))
                    scale = 1 + wear * worn
                    height = z + rise * corner**2 + wear * 0.024 * mottling
                    vertices.append((x * scale, y * scale, height))
                    value = tone + 0.057 * mottling + 0.042 * worn
                    colors.append((value * 1.05, value * 1.03, value * 0.91, 1))
        faces.append(tuple(start + k for k in reversed(range(sides))))
        for row in range(len(profile) - 1):
            lower = start + row * sides
            for k in range(sides):
                j = (k + 1) % sides
                faces.append((lower + k, lower + j, lower + j + sides, lower + k + sides))
        top = start + (len(profile) - 1) * sides
        faces.append(tuple(top + k for k in range(sides)))

    stone(((0, .374, 0), (.021, .390, 0), (.117, .386, 0), (.141, .367, 0)), .31, .028)
    stone(((.141, .311, 0), (.154, .320, 0), (.181, .308, 0)), .29, .034)
    stone(((.181, .239, 0), (.208, .252, 0), (.312, .247, 0), (.698, .225, 0),
           (.746, .209, 0)), .30, .035)
    # The relocated-site obliques show a pitched top above a narrow outer edge.
    stone(((.746, .214, 0), (.753, .252, .002), (.770, .344, .012),
           (.787, .355, .020), (.812, .349, .024), (.902, .277, .012),
           (.934, .215, 0)), .34, .064)
    # The separate block above the lowest cap retains faint corner pilasters.
    stone(((.934, .158, 0), (.951, .169, 0), (1.013, .163, 0), (1.036, .153, 0)),
          .32, .039, recessed_face=.009)
    for bottom, soffit, eave, top, body, rim in UPPER_STONES:
        # A single stone connects the downward body to the upward-flaring roof.
        profile = [(bottom, body, 0), (bottom + .015, body * 1.08, 0),
                   (soffit, body * 1.13, 0)]
        for step in range(3):
            width = body * 1.13 + (rim * .86 - body * 1.13) * (step + 1) / 3
            z = soffit + .025 * step
            profile.extend(((z + .004, width, .005), (z + .020, width, .008)))
        profile.extend(((eave - .023, rim * .95, .018), (eave, rim, .031),
                        (eave + .019, rim * .96, .032), (top - .008, rim * .62, .006),
                        (top, rim * .54, 0)))
        stone(profile, .33, .100)
    stone(((1.744, .110, 0), (1.770, .119, 0), (1.823, .101, 0),
           (1.861, .076, 0), (1.884, .030, 0)), .279, .092, rounded=True)

    # Normalize the modeled profile to the published approximate total height.
    low = min(z for _, _, z in vertices)
    height = max(z for _, _, z in vertices) - low
    center = [(min(v[i] for v in vertices) + max(v[i] for v in vertices)) / 2
              for i in range(2)]
    vertices = [(x - center[0], y - center[1], 2 * (z - low) / height)
                for x, y, z in vertices]
    mesh = bpy.data.meshes.new("Yangaktap weathered granite")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    color = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    for entry, rgba in zip(color.data, colors):
        entry.color = rgba
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .87
    vertex_color = nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = color.name
    material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new(NAME, mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB", export_yup=True,
                              use_selection=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 740
    scene.render.resolution_y = 840
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.world = bpy.data.worlds.new("Neutral studio")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.19, .23, .27, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .5

    for position, energy, size in (((-3, -4, 5), 400, 3), ((2, 1, 3), 180, 2)):
        data = bpy.data.lights.new("Softbox", "AREA")
        data.energy, data.shape, data.size = energy, "DISK", size
        light = bpy.data.objects.new("Softbox", data)
        scene.collection.objects.link(light)
        light.location = position
        light.rotation_euler = (Vector((0, 0, 1)) - light.location).to_track_quat("-Z", "Y").to_euler()

    data = bpy.data.cameras.new("Audit camera")
    data.type = "ORTHO"
    camera = bpy.data.objects.new("Audit camera", data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    for name, position, target, scale in (
        ("lowest-roof-approach", (2.4, -3.7, 1.58), (0, 0, 1.00), 2.26),
        ("lowest-roof-revised", (2.4, -3.7, .71), (0, 0, .89), 1.12),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{NAME}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    if "--review" in sys.argv:
        review()

"""Generate the Bongpyeong stele in meters. Pass -- --review to check the export."""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ID = "uljin-bongpyeong-silla-stele"
OUTPUT = ROOT / "public/models/heroes" / f"{ID}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Height, inscribed-face width, transverse offset, front and rear limits, bevel.
# Width anchors and total height come from NRICH. The remaining section data
# approximate the conservation photographs, including the right-side loss.
SECTIONS = [
    (0.00, .545, 0, -.31, .31, .073),
    (.10, .538, -.012, -.35, .42, .065),
    (.29, .478, -.035, -.34, .44, .055),
    (.43, .400, -.049, -.34, .28, .049),
    (.53, .414, -.048, -.34, .22, .042),
    (.61, .391, -.040, -.33, .36, .046),
    (.72, .375, -.025, -.32, .45, .043),
    (1.02, .360, -.013, -.31, .44, .046),
    (1.40, .345, .014, -.32, .41, .050),
    (1.74, .327, .021, -.32, .38, .044),
    (1.94, .320, .013, -.31, .33, .048),
    (2.04, .269, .019, -.30, .19, .066),
]


def build_stone():
    vertices = []
    for index, (height, width, offset, front, rear, bevel) in enumerate(SECTIONS):
        left = offset - width / 2
        right = offset + width / 2
        ring = [
            (left, front), (offset, front + .008), (right, front - .005),
            (right + bevel, front + bevel), (right + bevel * .85, .02),
            (right + bevel * .38, rear - bevel), (right - bevel, rear),
            (offset, rear + .007), (left + bevel, rear - .012),
            (left - bevel * .64, rear - bevel), (left - bevel * .85, -.015),
            (left - bevel * .75, front + bevel),
        ]
        for corner, (x, y) in enumerate(ring):
            ripple = .012 * math.sin(index * 2.2 + corner * 1.9)
            z = height
            if 0 < index < len(SECTIONS) - 1:
                z += ripple
            if index == len(SECTIONS) - 1:
                z -= .11 * (y - front) + .034 * (x - left)
            vertices.append((x, y, z))

    count = len(ring)
    faces = [tuple(reversed(range(count)))]
    for index in range(len(SECTIONS) - 1):
        for corner in range(count):
            a = index * count + corner
            b = index * count + (corner + 1) % count
            faces.extend([(a, b, b + count), (a, b + count, a + count)])
    faces.append(tuple(range(len(vertices) - count, len(vertices))))

    mesh = bpy.data.meshes.new("granite-stele")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    stone = bpy.data.objects.new("granite-stele", mesh)
    bpy.context.collection.objects.link(stone)
    material = bpy.data.materials.new("warm-granite")
    material.diffuse_color = (.41, .36, .28, 1)
    material.use_nodes = True
    material.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = material.diffuse_color
    material.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value = .92
    mesh.materials.append(material)
    # Keep the fracture planes and rolled outer edges visible without texturing.
    for polygon in mesh.polygons:
        polygon.use_smooth = polygon.normal.y < -.85 or abs(polygon.normal.x) > .92


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    stone = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
    coords = [stone.matrix_world @ vertex.co for vertex in stone.data.vertices]
    assert abs(min(v.z for v in coords)) < 1e-6
    assert abs(max(v.z for v in coords) - 2.04) < .001

    def rear_edge(height):
        inverse = stone.matrix_world.inverted()
        origin = inverse @ Vector((0, 2, height))
        direction = inverse.to_3x3() @ Vector((0, -1, 0))
        hit, point, _, _ = stone.ray_cast(origin, direction)
        assert hit, height
        return (stone.matrix_world @ point).y

    notch = rear_edge(.52)
    assert rear_edge(.29) - notch > .18
    assert rear_edge(.75) - notch > .18
    print(f"Reimported stone: 2.04 m high, base at 0 m, notch rear edge {notch:.3f} m")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.world = bpy.data.worlds.new("preview-world")
    scene.world.color = (.16, .16, .16)
    for position, power, size in [
        ((2, -3, 4), 340, 2.5),
        ((-2, 2, 3), 210, 2),
    ]:
        bpy.ops.object.light_add(type="AREA", location=position)
        lamp = bpy.context.object
        lamp.rotation_euler = (Vector((0, 0, 1)) - lamp.location).to_track_quat("-Z", "Y").to_euler()
        lamp.data.energy = power
        lamp.data.shape = "DISK"
        lamp.data.size = size
    scene.render.resolution_x = 720
    scene.render.resolution_y = 840
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    views = [
        ("front-oblique", (1.8, -4.5, 1.65), (0, 0, 1.02), 2.62),
        ("right-notch", (4.0, -.36, .75), (0, .02, .57), 1.31),
    ]
    for name, eye, target, scale in views:
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ID}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"
build_stone()
bpy.ops.export_scene.gltf(
    filepath=str(OUTPUT),
    export_format="GLB",
    export_yup=True,
)
if "--review" in sys.argv:
    review()

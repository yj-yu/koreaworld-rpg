"""Build the Hoeamsa Temple Site sarira pagoda. Use --review to check the exported GLB."""

from math import cos, pi, sin
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yangju-hoeamsa-sarira-pagoda"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 6.0  # Approximate published height, used to set scale.
SIDES = 8
SEGMENTS = 64


def flat_radius(angle):
    """Radial distance to a unit-circumradius octagon with a face toward -Y."""
    half_sector = pi / SIDES
    return cos(half_sector) / cos((angle + half_sector) % (2 * half_sector) - half_sector)


class Stonework:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.tones = []
        self.smooth_faces = []
        self.sharp_edges = set()

    def rings(self, profile, *, octagonal=False, smooth=False, tone=0, shape=None, segments=SEGMENTS, relief_tone=0, sharp_corners=False):
        start = len(self.vertices)
        for level, (height, radius) in enumerate(profile):
            for index in range(segments):
                angle = -pi / 2 + index * 2 * pi / segments
                distance = radius * (flat_radius(angle) if octagonal else 1)
                dz, dr = shape(level, angle) if shape else (0, 0)
                self.vertices.append(((distance + dr) * cos(angle),
                                      (distance + dr) * sin(angle), height + dz))
                self.tones.append(tone + dr * relief_tone)
        self.faces.append(tuple(start + i for i in reversed(range(segments))))
        for level in range(len(profile) - 1):
            lower = start + level * segments
            for index in range(segments):
                following = (index + 1) % segments
                if sharp_corners and index % (segments // SIDES) == segments // (2 * SIDES):
                    self.sharp_edges.add((lower + index, lower + segments + index))
                if smooth:
                    self.smooth_faces.append(len(self.faces))
                self.faces.append((lower + index, lower + following,
                                   lower + segments + following, lower + segments + index))
        top = start + (len(profile) - 1) * segments
        self.faces.append(tuple(top + i for i in range(segments)))

    def course(self, bottom, top, radius, bevel, tone=0, segments=SEGMENTS):
        self.rings(((bottom, radius - bevel), (bottom + bevel, radius),
                    (top - bevel, radius), (top, radius - bevel)),
                   octagonal=True, tone=tone, segments=segments)

    def carved_cap(self, bottom, top, radius):
        # Shallow rhythmic relief suggests the foliate band seen on both caps.
        # The individual scrolls and figures are outside the modeled detail.
        bevel = 0.055
        profile = ((bottom, radius - bevel), (bottom + bevel, radius),
                   (bottom + 0.10, radius), ((bottom + top) / 2, radius),
                   (top - 0.10, radius), (top - bevel, radius), (top, radius - bevel))

        def band(level, angle):
            weight = (0, 0, 0.36, 1, 0.36, 0, 0)[level]
            wave = cos(24 * angle + (level - 3) * pi / 3)
            return 0, 0.018 * weight * wave

        self.rings(profile, octagonal=True, shape=band)

    def animal_course(self, bottom, top, radius):
        # Original profiles in panel coordinates. The dragon
        # winds across the panel, while the running hoofed animal has a compact
        # torso with separated legs and a long swept tail.
        dragon = (
            ((-0.74, 0.60), (-0.51, 0.48), (-0.27, 0.27), (0.01, 0.36),
             (0.30, 0.67), (0.55, 0.62), (0.73, 0.40)),
            ((-0.53, 0.52), (-0.59, 0.73), (-0.40, 0.83)),
            ((-0.21, 0.31), (-0.40, 0.19), (-0.59, 0.20)),
            ((0.22, 0.56), (0.30, 0.37), (0.46, 0.29)),
        )
        hoofed_animal = (
            ((-0.67, 0.58), (-0.50, 0.67), (-0.28, 0.45), (0.18, 0.46), (0.36, 0.53)),
            ((-0.49, 0.63), (-0.47, 0.83), (-0.33, 0.76)),
            ((-0.26, 0.44), (-0.44, 0.23), (-0.68, 0.23)),
            ((0.23, 0.46), (0.09, 0.26), (0.40, 0.16)),
            ((0.31, 0.51), (0.52, 0.62), (0.73, 0.77)),
        )
        clouds = (
            ((-0.79, 0.38), (-0.65, 0.35), (-0.74, 0.26)),
            ((0.05, 0.75), (0.20, 0.82), (0.35, 0.75)),
            ((0.52, 0.19), (0.70, 0.26), (0.77, 0.16)),
        )
        levels = (0, 0.12, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.88, 1)
        profile = [(bottom + (top - bottom) * height,
                    radius - (0.072 if height in (0, 1) else 0))
                   for height in levels]

        def stroke(point, paths, width):
            distance = width
            for path in paths:
                for start, end in zip(path, path[1:]):
                    start = Vector(start)
                    direction = Vector(end) - start
                    offset = point - start
                    fraction = max(0, min(1, offset.dot(direction) / direction.length_squared))
                    distance = min(distance, (offset - fraction * direction).length)
            return 1 - (distance / width) ** 2

        def relief(level, angle):
            if level in (0, len(levels) - 1):
                return 0, 0
            face = round(angle / (pi / 4))
            local = angle - face * pi / 4
            x = sin(local) / cos(local) / (sin(pi / 8) / cos(pi / 8))
            if abs(x) > 0.82 or level in (1, len(levels) - 2):
                return 0, 0
            point = Vector((x, levels[level]))
            animal = dragon if face % 2 else hoofed_animal
            depth = -0.025 + 0.031 * stroke(point, animal, 0.20)
            depth += 0.010 * stroke(point, clouds, 0.13)
            return 0, 1.5 * min(depth, 0) / cos(local)

        self.rings(profile, octagonal=True, smooth=True, shape=relief,
                   segments=80, relief_tone=4.0, sharp_corners=True)

    def pedestal_drum(self, bottom, top, radius):
        def pilasters(level, angle):
            corner = ((1 - cos(8 * angle)) / 2) ** 4
            return 0, (0.027 * corner if level in (1, 2) else 0)

        self.rings(((bottom, radius - 0.026), (bottom + 0.035, radius),
                    (top - 0.035, radius * 0.99), (top, radius - 0.030)),
                   octagonal=True, tone=-0.012, shape=pilasters)

    def guardian_drum(self, bottom, top, radius):
        # Shallow, framed figures on the upper drum. Poses are simplified
        # interpretations of the visible relief, with alternating lean.
        levels = (0, 0.055, 0.15, 0.29, 0.43, 0.57, 0.71, 0.85, 0.945, 1)
        profile = [(bottom + (top - bottom) * height,
                    radius - (0.028 if height in (0, 1) else 0))
                   for height in levels]

        def relief(level, angle):
            face = round(angle / (pi / 4))
            local_angle = angle - face * pi / 4
            x = sin(local_angle) / cos(local_angle) / (sin(pi / 8) / cos(pi / 8))
            height = levels[level]
            if level in (0, len(levels) - 1):
                return 0, 0
            if abs(x) > 0.78 or height in (levels[1], levels[-2]):
                return 0, 0.008

            x = x if face % 2 == 0 else -x
            # Each row defines the center and width of the head, torso,
            # bent legs and loose drapery within the panel.
            center, width = ((-0.20, 0.40), (-0.12, 0.37), (0.04, 0.42),
                             (0.14, 0.58), (0.20, 0.46), (0.02, 0.29))[level - 2]
            figure = max(0, 1 - ((x - center) / width) ** 2)
            streamer = max(0, 1 - ((x + 0.55 - 0.18 * sin(pi * height)) / 0.20) ** 2)
            return 0, -0.013 + 0.038 * figure + 0.013 * streamer

        self.rings(profile, octagonal=True, smooth=True, tone=-0.012, shape=relief, segments=96, relief_tone=3.0)

    def lotus(self, bottom, top, radius, petals):
        profile = ((bottom, radius * 0.90), (bottom + (top - bottom) * 0.23, radius),
                   (bottom + (top - bottom) * 0.74, radius * 0.97),
                   (top, radius * 0.85))

        def relief(level, angle):
            petal = ((1 + cos(petals * angle)) / 2) ** 0.65
            return 0, (0, 0.025, 0.051, 0)[level] * petal

        self.rings(profile, smooth=True, tone=0.01, shape=relief)

    def roof(self):
        # Each raised arris follows the stone hip from the upturned eave to the neck.
        profile = ((4.30, 0.43), (4.34, 0.55), (4.38, 0.62), (4.46, 0.63),
                   (4.49, 0.55), (4.54, 0.45), (4.64, 0.35), (4.80, 0.27),
                   (4.96, 0.22), (5.04, 0.19), (5.07, 0.18))
        lift = (0, 0.030, 0.075, 0.113, 0.105, 0.094, 0.079, 0.065, 0.051, 0.028, 0)
        rib = (0, 0, 0.008, 0.012, 0.022, 0.031, 0.038, 0.034, 0.022, 0.013, 0)

        def hips(level, angle):
            corner = (1 - cos(8 * angle)) / 2
            return lift[level] * corner ** 2, rib[level] * corner ** 5

        self.rings(profile, octagonal=True, smooth=True, tone=-0.025, shape=hips)

    def finish(self):
        mesh = bpy.data.meshes.new("Granite courses")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for index in self.smooth_faces:
            mesh.polygons[index].use_smooth = True
        for edge in mesh.edges:
            if tuple(sorted(edge.vertices)) in self.sharp_edges:
                edge.use_edge_sharp = True
        obj = bpy.data.objects.new("Hoeamsa sarira pagoda", mesh)
        bpy.context.collection.objects.link(obj)

        colors = mesh.color_attributes.new(name="Stone color", type="BYTE_COLOR", domain="POINT")
        for index, position in enumerate(self.vertices):
            point = Vector(position)
            value = 0.32 + self.tones[index] + 0.105 * noise.noise(point * 2.1)
            value += 0.041 * noise.noise(point * 12)
            colors.data[index].color = (value * 1.08, value, value * 0.84, 1)

        material = bpy.data.materials.new("Weathered granite")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.92
        color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
        color_node.layer_name = colors.name
        material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)


def build():
    stone = Stonework()
    stone.course(0, 0.24, 1.51, 0.042, -0.035, segments=16)
    stone.animal_course(0.23, 0.76, 1.29)
    stone.pedestal_drum(0.75, 1.44, 0.98)
    stone.carved_cap(1.43, 1.84, 1.17)
    stone.guardian_drum(1.83, 2.49, 0.82)
    stone.carved_cap(2.48, 2.87, 0.98)
    stone.course(2.86, 3.11, 0.74, 0.050, segments=16)
    stone.course(3.10, 3.24, 0.59, 0.035, segments=16)
    stone.lotus(3.23, 3.52, 0.53, 16)
    stone.rings(((3.48, 0.39), (3.54, 0.46), (3.64, 0.53), (3.77, 0.57),
                 (3.91, 0.59), (4.04, 0.58), (4.17, 0.54), (4.26, 0.47),
                 (4.33, 0.41)), smooth=True, segments=48)
    stone.roof()
    stone.lotus(5.06, 5.40, 0.24, 16)
    stone.rings(((5.38, 0.21), (5.47, 0.22), (5.51, 0.20), (5.56, 0.20),
                 (5.59, 0.19), (5.65, 0.19), (5.68, 0.18), (5.76, 0.18),
                 (5.80, 0.19), (5.84, 0.17), (5.86, 0.13), (5.92, 0.13),
                 (5.97, 0.10), (HEIGHT, 0.035)), smooth=True, segments=24)
    stone.finish()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    mesh, = (obj for obj in scene.objects if obj.type == "MESH")
    heights = [(mesh.matrix_world @ vertex.co).z for vertex in mesh.data.vertices]
    assert abs(min(heights)) < 0.001 and abs(max(heights) - HEIGHT) < 0.001

    def radius_at(height, angle):
        direction = Vector((cos(angle), sin(angle), 0))
        start = 2 * direction + Vector((0, 0, height))
        hit, point, *_ = scene.ray_cast(graph, start, -direction)
        assert hit, (height, angle)
        return point.xy.length

    # Both capstones project past the drum below. The round body swells beyond its seats.
    sections = (0.12, 1.12, 1.63, 2.18, 2.67, 3.52, 3.91, 4.30, 5.65)
    base, lower, lower_cap, upper, upper_cap, seat, belly, shoulder, finial = [
        radius_at(z, 0) for z in sections
    ]
    assert base > lower_cap > upper_cap > belly > finial
    assert lower_cap > lower and upper_cap > upper
    assert belly > seat and belly > shoulder
    assert abs(belly - radius_at(3.91, pi / 8)) < 0.004
    for index in range(SIDES):
        angle = index * pi / 4
        assert radius_at(1.485, angle + pi / 8) > radius_at(1.485, angle) + 0.07
        assert radius_at(4.51, angle + pi / 8) > radius_at(4.51, angle) + 0.09
        # The head projects from a recessed field, bounded by the upright frame.
        face_center = 0.82 * cos(pi / 8)
        assert radius_at(2.39, angle) > face_center + 0.016
        shoulder_angle = angle + (1 if index % 2 == 0 else -1) * pi / 24
        field_angle = angle + (1 if index % 2 == 0 else -1) * pi / 12
        shoulder = radius_at(2.21, shoulder_angle) * cos(pi / 24)
        field = radius_at(2.21, field_angle) * cos(pi / 12)
        assert shoulder > field + 0.012, (index, shoulder, field)
        # Two panel patterns alternate. Compare projection perpendicular to
        # the face so the octagonal plan cannot masquerade as carving depth.
        frame = radius_at(0.5, angle + pi / 8) * cos(pi / 8)
        crest = radius_at(0.23 + 0.53 * 0.44, angle)
        field = radius_at(0.23 + 0.53 * 0.66, angle)
        assert crest - field > 0.030
        shoulder = radius_at(0.23 + 0.53 * 0.55, angle)
        expected_depth = 0.013 if index % 2 else 0.001
        assert abs(frame - shoulder - expected_depth) < 0.002
        assert abs(radius_at(0.23 + 0.53 * 0.88, angle) - frame) < 0.001
    print("Verified alternating relief profiles and upper borders on all eight lower panels.")
    print("Verified eight framed upper pedestal reliefs.")
    print("Verified ground, rounded body, two projecting octagonal caps and eight raised roof hips.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.58, 0.65, 0.76, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(1.22, -0.64, -0.28))
    sun = bpy.context.object
    sun.data.energy = 2.3
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.resolution_x, scene.render.resolution_y = 640, 800
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    views = (
        ("animal-revision-approach", (1.7, -12.2, 2.1), (0, 0, 2.98), 55),
        ("animal-revision-detail", (2.5, -5.2, 1.54), (0, 0, 0.72), 77),
    )
    for name, eye, target, lens in views:
        if name == "animal-revision-detail":
            sun.rotation_euler = (1.30, 0.86, -0.50)
            sun.data.energy = 3
            scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.24, 0.27, 0.31, 1)
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    with TemporaryDirectory() as directory:
        draft = Path(directory) / f"{ASSET}.glb"
        bpy.ops.export_scene.gltf(filepath=str(draft), export_format="GLB",
                                  export_yup=True, export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(draft),
             "-o", str(OUTPUT), "-vp", "14"], check=True)
    if "--review" in sys.argv:
        review()

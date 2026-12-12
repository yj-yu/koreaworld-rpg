"""Build the Borimsa Stupa of Master Bojo. Use -- --review for reimport and renders."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jangheung-borimsa-bojo-stupa"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 4.10  # Academy of Korean Studies, overall height.
HALF_FACE = math.tan(math.pi / 8)
GRANITE = (.36, .33, .285)


def surface(side, offset, depth, height):
    angle = side * math.pi / 4
    sine, cosine = math.sin(angle), math.cos(angle)
    return (depth * sine + offset * cosine, -depth * cosine + offset * sine, height)


class Stone:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def face(self, indices, color):
        self.faces.append(tuple(indices))
        self.colors.append(color)

    def loft(self, rings, color, caps=True):
        start = len(self.vertices)
        width = len(rings[0])
        self.vertices.extend(point for ring in rings for point in ring)
        if caps:
            self.face(reversed(range(start, start + width)), color)
        for layer in range(len(rings) - 1):
            base = start + layer * width
            for index in range(width):
                following = (index + 1) % width
                self.face((base + index, base + following,
                           base + width + following, base + width + index), color)
        if caps:
            self.face(range(len(self.vertices) - width, len(self.vertices)), color)

    def octagon(self, *profile, color=GRANITE):
        self.loft([[surface(side, -HALF_FACE * depth, depth, height)
                    for side in range(8)] for height, depth in profile], color)

    def circle(self, *profile, lobes=0, color=GRANITE):
        rings = []
        for height, radius, relief in profile:
            ring = []
            for index in range(64):
                angle = math.tau * index / 64
                edge = radius + relief * math.cos(lobes * angle)
                ring.append((math.sin(angle) * edge, -math.cos(angle) * edge, height))
            rings.append(ring)
        self.loft(rings, color)

    def panel(self, side, sections, color):
        """Bridge concentric outlines in order, finishing with a solid inset floor."""
        self.loft([[surface(side, x, depth, height) for x, height in outline]
                   for depth, outline in sections], color, caps=False)
        self.face(range(len(self.vertices) - len(sections[-1][1]), len(self.vertices)), color)

    def export(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        material = bpy.data.materials.new("granite")
        material.use_nodes = True
        shader = material.node_tree.nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = .88
        attribute = material.node_tree.nodes.new("ShaderNodeVertexColor")
        attribute.layer_name = "stone-color"
        material.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        colors = mesh.color_attributes.new(name="stone-color", type="BYTE_COLOR", domain="CORNER")
        # Coherent weathering based on position, including across coincident seams.
        for polygon, base in zip(mesh.polygons, self.colors):
            for index in polygon.loop_indices:
                x, y, z = mesh.vertices[mesh.loops[index].vertex_index].co
                tone = .93 + .055 * math.sin(8 * x + 12 * y + 3 * z) * math.cos(18 * z)
                tone += .065 * math.sin(17 * x - 19 * y + 26 * z)
                colors.data[index].color = (*(channel * tone for channel in base), 1)
        bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def recessed_pedestal(stone):
    depth = .394
    extent = depth * HALF_FACE
    rectangle = ((-extent, 1.10), (0, 1.10), (extent, 1.10), (extent, 1.20),
                 (extent, 1.45), (extent, 1.55), (0, 1.55), (-extent, 1.55),
                 (-extent, 1.45), (-extent, 1.20))
    # Near-square ansang with bowed top and bottom and shoulders on the sides.
    shape = ((-.10, -.147), (0, -.126), (.10, -.147), (.112, -.068),
             (.103, .052), (.115, .148), (0, .127), (-.115, .148),
             (-.103, .052), (-.112, -.068))
    for side in range(8):
        sections = [(depth, rectangle)]
        for scale, offset in ((1, 0), (.92, -.012), (.83, 0), (.75, 0), (.66, -.020)):
            sections.append((depth + offset, [(x * scale, 1.325 + z * scale) for x, z in shape]))
        stone.panel(side, sections, GRANITE)


def cloud_scrolls(stone):
    # Paired curling ridges on the round stone below the middle pedestal.
    # The carving is represented by a repeated motif at estimated spacing.
    for index in range(16):
        angle = index * math.tau / 16
        sign = (-1) ** index
        centers = []
        steps = 18
        for step in range(steps + 1):
            t = step / steps
            phase = t * math.tau * 1.25
            radius = .080 * (1 - .91 * t)
            azimuth = angle + sign * radius * math.cos(phase) / .81
            height = .796 + radius * math.sin(phase) + .018 * sign
            depth = .806 + .029 * math.cos(16 * azimuth)
            centers.append(Vector((depth * math.sin(azimuth), -depth * math.cos(azimuth), height)))
        # Keep the ridge cross-section perpendicular to the spiral's tangent.
        oriented = []
        for step, center in enumerate(centers):
            along = centers[min(step + 1, steps)] - centers[max(step - 1, 0)]
            along.normalize()
            radial = Vector((center.x, center.y, 0)).normalized()
            across = along.cross(radial).normalized()
            normal = across.cross(along).normalized()
            width = .015 * math.sin(math.pi * (.12 + .76 * step / steps))
            oriented.append([center + width * (math.cos(i * math.tau / 5) * normal
                                                + math.sin(i * math.tau / 5) * across)
                             for i in range(5)])
        stone.loft(oriented, (.384, .352, .304))


def carved_body(stone):
    depth = .485
    stone.octagon((1.80, .55), (1.85, .55), (1.85, .516),
                  (1.91, .507), (1.93, .521), (1.977, .516), (2.02, .507), (2.05, .516))
    stone.octagon((2.05, depth), (2.72, depth))
    for side in range(8):
        for sign in (-1, 1):
            center = sign * .174
            outline = [(center - .014, 2.05), (center + .014, 2.05),
                       (center + .014, 2.655), (center + .024, 2.655),
                       (center + .024, 2.72), (center - .024, 2.72),
                       (center - .024, 2.655), (center - .014, 2.655)]
            stone.panel(side, ((depth - .001, outline), (depth + .015, outline)), GRANITE)
        if side % 4 == 0:
            # False doors occupy opposing faces.
            outline = [(-.118, 2.08), (.118, 2.08), (.118, 2.54), (-.118, 2.54)]
            opening = [(-.092, 2.10), (.092, 2.10), (.092, 2.515), (-.092, 2.515)]
            stone.panel(side, ((depth - .001, outline), (depth + .013, outline),
                               (depth + .013, opening), (depth + .004, opening)), GRANITE)
        elif side % 4 != 2:
            # Low, simplified standing relief. The placement is relative to the door.
            sign = 1 if side in (1, 5) else -1
            outlines = [(-.061, 2.10), (.066, 2.10), (.046, 2.16), (.058, 2.29),
                        (.036, 2.38), (.067, 2.455), (.040, 2.515), (.008, 2.552),
                        (-.031, 2.521), (-.044, 2.457), (-.081, 2.397),
                        (-.050, 2.314), (-.049, 2.22)]
            center = 2.33
            rings = [(depth + rise, [(x * scale + sign * .009, center + (z - center) * scale)
                                    for x, z in outlines])
                     for scale, rise in ((1, -.001), (.87, .009), (.57, .021), (.29, .017))]
            stone.panel(side, rings, GRANITE)


def roof(stone):
    # A single thick roof stone, with the lift and raised hip at each vertex
    # and connected tile channels running from the shoulder to the eave.
    segments = 48
    profile = ((2.71, .49, 0, 0), (2.75, .53, 0, 0), (2.766, .53, 0, 0),
               (2.78, .565, 0, 0), (2.81, .565, .003, 0),
               (2.845, .67, .022, .012), (2.906, .742, .049, .016),
               (2.974, .75, .068, .009), (3.008, .743, .078, .017),
               (3.034, .64, .081, .034), (3.078, .51, .075, .04),
               (3.146, .37, .057, .034), (3.232, .24, .034, .022),
               (3.304, .133, .008, .009), (3.326, .129, 0, 0))
    rings = []
    for z, depth, lift, wave in profile:
        points = []
        for side in range(8):
            for index in range(segments):
                t = index / segments
                corner = abs(2 * t - 1)
                rib = math.cos(t * math.tau * 12)
                hip = corner ** 18
                bulge = wave * (.48 * rib + .52 * hip)
                points.append(surface(side, (2 * t - 1) * depth * HALF_FACE,
                                      depth, z + lift * corner ** 5 + bulge))
        rings.append(points)
    stone.loft(rings, (.32, .298, .262))
    stone.octagon((3.326, .129), (3.349, .129), (3.349, .107), (3.378, .107))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    stone = Stone()
    stone.octagon((0, .935), (.061, .935), (.093, .891))
    stone.octagon((.093, .821), (.148, .846), (.25, .835), (.342, .787))
    stone.octagon((.342, .784), (.405, .802), (.519, .799), (.629, .756), (.662, .73))
    stone.circle((.662, .708, .009), (.687, .759, .025), (.755, .801, .033),
                 (.829, .806, .039), (.909, .768, .049), (.955, .685, .059),
                 (.991, .442, .025), (1.01, .403, .008), lobes=16)
    cloud_scrolls(stone)
    stone.octagon((.982, .409), (1.018, .414), (1.039, .386), (1.067, .386),
                  (1.067, .407), (1.095, .407), (1.10, .394))
    recessed_pedestal(stone)
    stone.octagon((1.55, .394), (1.575, .414), (1.61, .415))
    stone.circle((1.59, .415, .018), (1.625, .465, .036), (1.673, .513, .050),
                 (1.722, .529, .049), (1.772, .535, .029), (1.802, .544, .008), lobes=8)
    carved_body(stone)
    roof(stone)
    stone.circle((3.347, .086, .004), (3.384, .14, .01), (3.438, .143, .013),
                 (3.476, .114, .009), (3.511, .079, 0), lobes=8)
    stone.circle((3.498, .076, 0), (3.998, .076, 0))
    for height, radius in ((3.565, .129), (3.676, .113), (3.796, .105)):
        stone.circle((height - .038, .073, 0), (height - .024, radius * .88, .008),
                     (height, radius, .009), (height + .025, radius * .90, .005),
                     (height + .038, .076, 0), lobes=8)
    stone.circle((3.827, .074, 0), (3.855, .101, .002), (3.872, .092, .002),
                 (3.909, .109, .003), (3.957, .113, .003), (4.021, .097, .004),
                 (4.074, .061, .002), (HEIGHT, .004, 0), lobes=8)
    stone.export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, low, high in ((0, -.935, .935), (1, -.935, .935), (2, 0, HEIGHT)):
        assert abs(min(point[axis] for point in points) - low) < .0001
        assert abs(max(point[axis] for point in points) - high) < .0001

    graph = bpy.context.evaluated_depsgraph_get()

    def depth(side, offset, height):
        origin = Vector(surface(side, offset, 3, height))
        direction = Vector(surface(side, 0, 1, 0))
        hit, point, *_ = scene.ray_cast(graph, origin, -direction)
        assert hit, (side, offset, height)
        return point.dot(direction)

    for side in range(8):
        # Face center cuts to the inner floor, with intact stone on either side.
        assert abs(depth(side, 0, 1.325) - .374) < .0001
        assert abs(depth(side, .098, 1.325) - .382) < .005
        assert abs(depth(side, .138, 1.325) - .394) < .0001
        assert .73 < depth(side, 0, 2.95) < .76
        assert depth(side, 0, 2.40) < .51

        def roof_top(t):
            position = surface(side, (2 * t - 1) * .71 * HALF_FACE, .71, 3.32)
            hit, point, *_ = scene.ray_cast(graph, Vector(position), Vector((0, 0, -1)))
            assert hit
            return point.z

        assert roof_top(.5) > roof_top(.5 + 1 / 24) + .015
        assert roof_top(.985) > roof_top(.5) + .038
    print("Verified GLB base and height, 24 pedestal hits, and eight roof overhangs, channels and hips.")
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.006))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.17, .155, .13, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("review-daylight")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.76, .83, .95, 1)
    background.inputs[1].default_value = .40
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((-.62, .30, -.52)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 2.25, .13
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 700, 900
    scene.render.image_settings.file_format = "JPEG"
    for name, eye, target, lens in (
        ("approach", (2.7, -7.2, 2.15), (0, 0, 2.05), 50),
        ("eave-and-pedestal", (2.8, -4.5, 3.65), (0, 0, 2.09), 56),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()

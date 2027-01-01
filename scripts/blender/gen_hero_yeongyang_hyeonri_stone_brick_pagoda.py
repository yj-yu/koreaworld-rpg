"""Build the Hyeon-ri stone-brick pagoda. Use -- --review for reimport checks and renders."""

from math import atan2, degrees, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeongyang-hyeonri-stone-brick-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
HEIGHT = 6.98
# Body span, roof lip span, underside of corbel stack, lip center, roof top, body courses.
TIERS = (
    (2.50, 3.32, 1.98, 2.43, 2.70, 12),
    (2.24, 2.93, 3.38, 3.70, 3.95, 5),
    (1.98, 2.59, 4.45, 4.69, 4.93, 4),
    (1.75, 2.28, 5.33, 5.54, 5.74, 3),
    (1.54, 2.04, 6.12, 6.32, 6.54, 3),
)
FOOTING = 2.73
OPENING = .56
FIRST_RISE = (TIERS[0][2] - .15) / TIERS[0][5]
SILL = .15 + FIRST_RISE
LINTEL = .15 + 6 * FIRST_RISE
NICHE_DEPTH = .25

STONE = ((.23, .173, .135), (.29, .202, .145), (.175, .155, .145))
JOINT = (.145, .121, .102)
GRANITE = (.49, .425, .33)
LATTICE = (.28, .16, .077)


class Masonry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.stone_normals = {}
        self.random = Random(2069)

    def block(self, x, y, low, high, width, depth, color, bevel=0):
        start = len(self.vertices)
        rings = [(low, 0), (high, 0)]
        if bevel:
            rings = [(low, bevel), (low + bevel, 0),
                     (high - bevel, 0), (high, bevel)]
        for z, inset in rings:
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                self.vertices.append((x + sx * (width / 2 - inset),
                                      y + sy * (depth / 2 - inset), z))
            shade = self.random.uniform(.93, 1.07)
            self.colors.extend([tuple(c * shade for c in color) + (1,)] * 4)
        self.faces.append(tuple(start + i for i in (3, 2, 1, 0)))
        for level in range(len(rings) - 1):
            a = start + level * 4
            b = a + 4
            for i in range(4):
                j = (i + 1) % 4
                self.faces.append((a + i, a + j, b + j, b + i))
        self.faces.append(tuple(start + 4 * (len(rings) - 1) + i for i in range(4)))

    def stone_face(self, side, left, right, low, high, half, color):
        start = len(self.vertices)
        clip = .009
        outline = (
            (left + clip, low), (right - clip, low), (right, low + clip),
            (right, high - clip), (right - clip, high), (left + clip, high),
            (left, high - clip), (left, low + clip),
        )
        shade = self.random.uniform(.85, 1.15)
        for depth, scale in ((half, shade), (half - .031, shade * .74)):
            for u, z in outline:
                x, y = ((u, -depth), (depth, u), (-u, depth), (-depth, -u))[side]
                self.vertices.append((x, y, z))
                self.colors.append(tuple(c * scale for c in color) + (1,))

        normal = ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))[side]
        self.stone_normals[len(self.faces)] = normal
        self.faces.append(tuple(start + i for i in range(8)))
        for i in range(8):
            j = (i + 1) % 8
            self.stone_normals[len(self.faces)] = normal
            self.faces.append((start + j, start + i, start + i + 8, start + j + 8))

    def course(self, span, low, high, row, recess=0):
        half = span / 2
        core = half - .022
        pocket_back = -half + NICHE_DEPTH
        if recess:
            depth = core - pocket_back
            self.block(0, core - depth / 2, low, high, 2 * core, depth, JOINT)
            width = core - recess
            for side in (-1, 1):
                self.block(side * (core - width / 2), (pocket_back - core) / 2,
                           low, high, width, pocket_back + core, JOINT)
        else:
            self.block(0, 0, low, high, 2 * core, 2 * core, JOINT)

        stone_depth = .031
        for side in range(4):
            edge = half - (stone_depth if (side + row) % 2 else 0)
            runs = [(-edge, edge)]
            if side == 0 and recess:
                runs = [(-edge, -recess), (recess, edge)]
            for left, right in runs:
                count = max(2, round((right - left) / .33))
                pitch = (right - left) / count
                ends = [left] + [
                    left + pitch * (i + self.random.uniform(-.22, .22))
                    for i in range(1, count)
                ] + [right]
                for a, b in zip(ends, ends[1:]):
                    color = self.random.choice(STONE)
                    self.stone_face(side, a + .004, b - .004,
                                    low + .005, high - .005, half, color)

    def niche(self):
        y = -TIERS[0][0] / 2
        for x in (-.35, .35):
            self.block(x, y + .04, SILL, LINTEL, .14, .15, GRANITE, .012)
            # Shallow stylized scrolls on the two stone jambs.
            start = len(self.vertices)
            for i in range(29):
                t = i / 28
                z = SILL + .048 + (LINTEL - SILL - .096) * t
                dx = .034 * sin(t * 5 * pi)
                width = .009 * sin(pi * t) + .002
                self.vertices.extend(((x + dx - width, y - .035, z),
                                      (x + dx, y - .044, z),
                                      (x + dx + width, y - .035, z)))
                self.colors.extend([GRANITE + (1,)] * 3)
            for i in range(28):
                a = start + 3 * i
                self.faces.extend(((a, a + 1, a + 4, a + 3),
                                   (a + 1, a + 2, a + 5, a + 4)))
        self.block(0, y + .052, .23, SILL, .84, .27, GRANITE, .014)
        self.block(0, y + .035, LINTEL, 1.17, .84, .16, GRANITE, .011)
        # The photographed protective grille sits behind the stone frame.
        for i in range(1, 8):
            x = OPENING * (i / 8 - .5)
            self.block(x, y + .094, SILL, LINTEL, .015, .022, LATTICE)
        for i in range(1, 11):
            z = SILL + (LINTEL - SILL) * i / 11
            self.block(0, y + .094, z - .007, z + .007, OPENING, .022, LATTICE)

    def build(self):
        self.block(0, 0, 0, .15, FOOTING, FOOTING, GRANITE, .025)
        low = .15
        row = 0
        for tier, (body, lip, corbel, rim, top, rows) in enumerate(TIERS):
            rise = (corbel - low) / rows
            for i in range(rows):
                bottom = low + i * rise
                high = bottom + rise
                # Run the jambs through whole masonry courses.
                recess = .42 if tier == 0 and 1 <= i < 6 else 0
                self.course(body, bottom, high, row, recess)
                row += 1

            steps = 5 if tier < 2 else 3
            rim_low, rim_high = rim - .041, rim + .041
            for i in range(steps):
                a = corbel + (rim_low - corbel) * i / steps
                b = corbel + (rim_low - corbel) * (i + 1) / steps
                self.course(body + (lip - body) * (i + 1) / (steps + 1), a, b, row)
                row += 1
            self.course(lip, rim_low, rim_high, row)
            next_width = TIERS[tier + 1][0] if tier + 1 < len(TIERS) else .57
            for i in range(3):
                a = rim_high + (top - rim_high) * i / 3
                b = rim_high + (top - rim_high) * (i + 1) / 3
                span = lip + (next_width - lip) * (i + 1) / 4
                self.course(span, a, b, row + i + 1)
            row += 4
            low = top

        self.niche()
        for low, high, span in ((6.54, 6.63, .57), (6.63, 6.72, .45),
                                (6.72, 6.80, .27), (6.80, 6.90, .18),
                                (6.90, HEIGHT, .31)):
            self.block(0, 0, low, high, span, span, GRANITE, .023)

        mesh = bpy.data.meshes.new("Stone masonry")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        normals = [(0, 0, 0)] * len(mesh.loops)
        for index, normal in self.stone_normals.items():
            for loop in mesh.polygons[index].loop_indices:
                normals[loop] = normal
        mesh.normals_split_custom_set(normals)
        colors = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
        for item, color in zip(colors.data, self.colors):
            item.color = color
        material = bpy.data.materials.new("Masonry")
        material.use_nodes = True
        vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        shader = material.node_tree.nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = .93
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new("Hyeon-ri stone-brick pagoda", mesh))


def verify(scene):
    points = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    assert abs(min(p.z for p in points)) < .001
    assert abs(max(p.z for p in points) - HEIGHT) < .001
    for axis in (0, 1):
        assert abs(max(p[axis] for p in points) + min(p[axis] for p in points)) < .001

    graph = bpy.context.evaluated_depsgraph_get()

    def surface(z, side, offset):
        dx, dy = side
        origin = (4 * dx - offset * dy, 4 * dy + offset * dx, z)
        hit, point, *_ = scene.ray_cast(graph, origin, (-dx, -dy, 0))
        assert hit, (z, side, offset)
        return dx * point.x + dy * point.y

    # Sample across each face so a single probe landing on a mortar joint is harmless.
    for side in ((1, 0), (0, -1), (-1, 0), (0, 1)):
        for body, lip, corbel, rim, _top, _rows in TIERS:
            measured = max(surface(rim, side, i * .025) for i in range(-8, 9))
            support = max(surface(corbel - .04, side, i * .025) for i in range(-8, 9))
            assert abs(measured * 2 - lip) < .002
            assert abs(support * 2 - body) < .002
    angle = degrees(atan2(TIERS[-1][3] - TIERS[0][3],
                          (TIERS[0][1] - TIERS[-1][1]) / 2))
    assert abs(angle - 81) < .5

    south = (0, -1)
    z = .63
    face = TIERS[0][0] / 2
    assert abs(surface(z, south, .031) - (face - NICHE_DEPTH)) < .002
    assert abs(surface(z, south, 0) - (face - .083)) < .002
    for x in (-.35, .35):
        assert surface(z, south, x) > face + .03
    for side in ((1, 0), (0, 1), (-1, 0)):
        assert surface(z, side, .031) > face - .024
    print(f"Reimport verified {HEIGHT:.2f} m height, five roofs, {angle:.2f} degree taper and the south niche.")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    verify(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Neutral sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs["Color"].default_value = (.52, .55, .61, 1)
    sky.inputs["Strength"].default_value = .65

    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.55, .34, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2
    sun.data.angle = .18

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "PERSP"
    scene.camera = camera
    for label, location, target, lens, resolution in (
        ("south-oblique", (6.3, -12, 1.65), (0, 0, 3.38), 59, (680, 900)),
        ("niche", (1.6, -4.2, 1.70), (0, -1.2, .73), 57, (850, 650)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    Masonry().build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

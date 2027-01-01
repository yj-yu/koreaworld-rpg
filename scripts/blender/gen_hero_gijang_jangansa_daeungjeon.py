"""Build Jangansa's main hall and optionally render the reimported GLB (-- --review)."""
import math
import random
import sys
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
NAME = "gijang-jangansa-daeungjeon"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
FRONT = -3.35
# Fit the approximate outline of the mapped hall. The height is a photo estimate.
SCALE = (1.18, 1.205, 1.125)
X_POSTS = (-4.80, -1.74, 1.74, 4.80)
Y_POSTS = (FRONT, -1.14, 1.14, -FRONT)
RED = (.22, .075, .048)
GREEN = (.077, .18, .126)
PALE = (.26, .34, .23)
STONE = (.33, .29, .235)
TILE = (.083, .098, .117)


class Geometry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def add(self, points, faces, color):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.colors.extend([(*color, 1)] * len(points))
        self.faces.extend(tuple(start + i for i in face) for face in faces)

    def skin(self, rings, color, *, closed=False, capped=False):
        count = len(rings[0])
        faces = [(j * count + i, j * count + (i + 1) % count,
                  (j + 1) * count + (i + 1) % count, (j + 1) * count + i)
                 for j in range(len(rings) - 1)
                 for i in range(count if closed else count - 1)]
        if capped:
            faces.extend((tuple(reversed(range(count))),
                          tuple(range((len(rings) - 1) * count, len(rings) * count))))
        self.add([point for ring in rings for point in ring], faces, color)

    def box(self, center, size, color):
        x, y, z = center
        w, d, h = (value / 2 for value in size)
        self.skin([[(x + a * w, y + b * d, height)
                    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                   for height in (z - h, z + h)], color, closed=True, capped=True)

    def rod(self, points, radius, color, sides=6):
        path = [Vector(p) for p in points]
        rings = []
        for i, point in enumerate(path):
            tangent = (path[min(i + 1, len(path) - 1)] - path[max(0, i - 1)]).normalized()
            helper = Vector((0, 0, 1)) if abs(tangent.z) < .95 else Vector((0, 1, 0))
            cross = tangent.cross(helper).normalized()
            up = tangent.cross(cross)
            rings.append([point + radius * (cross * math.cos(a) + up * math.sin(a))
                          for a in (j * math.tau / sides for j in range(sides))])
        self.skin(rings, color, closed=True, capped=True)

    def finish(self):
        mesh = bpy.data.meshes.new("Jangansa exterior")
        mesh.from_pydata([scaled(point) for point in self.vertices], [], self.faces)
        colors = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="POINT")
        for attr, color in zip(colors.data, self.colors):
            attr.color = color
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        mesh.color_attributes.active_color = mesh.color_attributes["Finish"]
        obj = bpy.data.objects.new("Daeungjeon", mesh)
        bpy.context.collection.objects.link(obj)
        material = bpy.data.materials.new("Exterior finishes")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        surface = nodes.get("Principled BSDF")
        surface.inputs["Roughness"].default_value = .88
        color = nodes.new("ShaderNodeVertexColor")
        color.layer_name = "Finish"
        material.node_tree.links.new(color.outputs["Color"], surface.inputs["Base Color"])
        mesh.materials.append(material)


def scaled(point):
    return tuple(value * factor for value, factor in zip(point, SCALE))


def pairs(values):
    return zip(values, values[1:])


def platform(g):
    g.box((0, 0, .43), (10.8, 7.9, .86), (.17, .15, .124))
    g.box((0, 0, .84), (10.87, 7.98, .13), STONE)
    rng = random.Random(1771)
    for swapped, length, face in ((False, 10.8, 3.95), (True, 7.9, 5.4)):
        for sign in (-1, 1):
            for row in range(3):
                start = -length / 2
                while start < length / 2 - .08:
                    width = min(length / 2 - start, rng.uniform(.37, .89))
                    along = start + width / 2
                    xy = (sign * face, along) if swapped else (along, sign * face)
                    size = (.14, width - .025) if swapped else (width - .025, .14)
                    tone = rng.uniform(.63, 1.19)
                    g.box((*xy, .147 + row * .263), (*size, .238),
                          tuple(value * tone for value in STONE))
                    start += width
    for step in range(5):
        depth = 1.62 - step * .28
        top = .178 * (step + 1)
        g.box((0, -3.94 - depth / 2, top / 2), (1.99, depth, top), STONE)


def bracket(g, x, y, side):
    # Draw the outer bracket arms in section, with two upturned projections.
    g.box((x, y, 4.05), (.29, .32, .20), RED)
    for layer, reach in enumerate((.39, .70)):
        z = 4.13 + .23 * layer
        # side is the horizontal direction of the projecting arm.
        dx, dy = side
        a = Vector((x, y, z))
        b = a + Vector((dx * reach * .64, dy * reach * .64, .02))
        c = a + Vector((dx * reach, dy * reach, .15))
        g.rod([a, b, c], .089, GREEN)
        g.box(c, (.28, .27, .14), RED)
        g.box((x, y, z + .12), (.49 + layer * .10, .38, .12), PALE)


def frame(g):
    perimeter = [(x, y) for x in X_POSTS for y in (FRONT, -FRONT)]
    perimeter += [(x, y) for x in (X_POSTS[0], X_POSTS[-1]) for y in Y_POSTS[1:-1]]
    for x, y in perimeter:
        g.rod([(x, y, .90), (x, y, 1.04)], .28, STONE, 10)
        g.rod([(x, y, 1.02), (x, y, 3.92)], .203, RED, 12)
    for sign in (-1, 1):
        y = sign * abs(FRONT)
        g.box((0, y, 3.77), (10.00, .37, .25), RED)
        g.box((0, y, 3.95), (10.11, .43, .18), PALE)
        g.box((0, y - sign * .24, 4.23), (9.65, .18, .43), (.09, .098, .072))
        g.box((0, y, 4.52), (10.31, .34, .19), GREEN)
        centers = [(l + r) / 2 for l, r in pairs(X_POSTS)]
        for x in sorted((*X_POSTS, *centers)):
            bracket(g, x, y, (0, sign))
        x = sign * X_POSTS[-1]
        g.box((x, 0, 3.83), (.33, 7.06, .35), RED)
        g.box((x, 0, 4.52), (.34, 7.36, .19), GREEN)
        for y in (*Y_POSTS, *((a + b) / 2 for a, b in pairs(Y_POSTS))):
            bracket(g, x, y, (sign, 0))
        g.box((x, 0, 2.30), (.17, 6.62, 2.73), (.21, .155, .107))
        for low, high in pairs(Y_POSTS):
            g.box((x + sign * .09, (low + high) / 2, 3.40),
                  (.06, high - low - .34, .32), (.43, .385, .293))
    g.box((0, -FRONT, 2.30), (9.52, .18, 2.73), (.20, .122, .079))
    g.box((0, 0, 4.49), (9.6, 6.57, .17), (.102, .093, .067))


DOOR_PATTERNS = (("grid", "cross", "grid"), ("cross", "mixed", "mixed", "cross"),
                 ("grid", "cross", "grid"))


def doors(g):
    g.box((0, FRONT, 1.013), (9.62, .39, .22), RED)
    for (left, right), patterns in zip(pairs(X_POSTS), DOOR_PATTERNS):
        width = (right - left - .46) / len(patterns)
        for i, pattern in enumerate(patterns):
            x = left + .23 + width * (i + .5)
            y = FRONT - .025
            g.box((x, y, 2.31), (width - .016, .10, 2.49), (.28, .19, .105))
            g.box((x, y - .063, 1.37), (width - .13, .029, .37), (.37, .225, .122))
            g.box((x, y - .063, 2.54), (width - .13, .027, 1.79), (.048, .071, .047))
            half = (width - .15) / 2
            # Upper grille and tall lower screen are separated by a timber rail.
            g.box((x, y - .094, 2.98), (width - .048, .048, .055), PALE)
            for low, high in ((1.66, 2.95), (3.01, 3.42)):
                if pattern != "cross":
                    for fraction in (-.8, -.4, 0, .4, .8):
                        g.box((x + fraction * half, y - .092, (low + high) / 2),
                              (.019, .022, high - low), PALE)
                    count = round((high - low) / .13)
                    for i in range(1, count + 1):
                        g.box((x, y - .092, low + i * (high - low) / (count + 1)),
                              (2 * half, .022, .019), PALE)
                if pattern != "grid":
                    count = round((high - low) / .19)
                    for i in range(count):
                        center = low + (i + .5) * (high - low) / count
                        rise = (high - low) / count / 2
                        for sign in (-1, 1):
                            g.rod([(x - half, y - .107, center - sign * rise),
                                   (x + half, y - .107, center + sign * rise)], .012, PALE, 4)
    # The archive dimensions are for the signboard, independent of the hall scale.
    g.box((0, -4.05, 4.54), (1.95 / SCALE[0], .11, .67 / SCALE[2]), (.045, .037, .025))


# x/y half-spans, center height and lift at the four corners.
HIP = ((7.33, 5.22, 4.95, .73), (6.88, 4.84, 4.99, .64),
       (6.12, 4.14, 5.14, .44), (5.20, 3.33, 5.47, .25),
       (4.40, 2.67, 5.90, .14))
GABLE = ((4.38, 1.83, 6.43, .17), (4.37, .92, 6.99, .23),
         (4.37, .055, 7.49, .36))


def roof_point(section, edge, u):
    x, y, height, lift = section
    if edge in (0, 2):
        return (x * u, y * (-1 if edge == 0 else 1), height + lift * abs(u) ** 4)
    return (x * (1 if edge == 1 else -1), y * u, height + lift * abs(u) ** 4)


def tile_path(sections, edge, offset):
    axis = 0 if edge in (0, 2) else 1
    previous = sections[0]
    for section in sections:
        span = section[axis]
        if abs(offset) > span:
            t = (previous[axis] - abs(offset)) / (previous[axis] - span)
            end = tuple(a + t * (b - a) for a, b in zip(previous, section))
            yield roof_point(end, edge, math.copysign(1, offset))
            break
        yield roof_point(section, edge, offset / span)
        previous = section


def roof(g):
    for edge in range(4):
        front_back = edge in (0, 2)
        sections = HIP + GABLE if front_back else HIP
        samples = [i / 24 for i in range(-24, 25)]
        rings = [[roof_point(section, edge, u) for u in samples] for section in sections]
        soffit = [(x, y, z - .145) for x, y, z in rings[0]]
        g.skin([soffit, *rings], TILE)
        g.rod(rings[0], .074, (.114, .128, .150))
        if not front_back:
            # The timber gable closes the end above the hip.
            profile = [roof_point(section, edge - 1, 1 if edge == 1 else -1)
                       for section in (HIP[-1], *GABLE)]
            for a, b in pairs(profile):
                ax, ay, az = a
                bx, by, bz = b
                g.skin([[(ax, -abs(ay), az), (ax, abs(ay), az)],
                        [(bx, -abs(by), bz), (bx, abs(by), bz)]], GREEN)
            for sign in (-1, 1):
                g.rod([(px, sign * abs(py), pz + .033) for px, py, pz in profile],
                      .074, TILE)
        if front_back:
            for u in (-1, 1):
                g.rod([(x, y, z + .045) for x, y, z in
                       (roof_point(section, edge, u) for section in HIP)], .088, TILE)
        span = HIP[0][0 if front_back else 1]
        pitch = .237
        count = int((span - .12) / pitch)
        for i in range(-count, count + 1):
            path = [(x, y, z + .034) for x, y, z in tile_path(sections, edge, i * pitch)]
            g.rod(path, .052, (.123, .142, .166), 5)
            x, y, z = path[0]
            dx, dy = (0, -math.copysign(1, y)) if front_back else (-math.copysign(1, x), 0)
            g.rod([(x, y, z - .18), (x + .93 * dx, y + .93 * dy, z - .24)],
                  .052, (.27, .15, .085), 5)
            g.rod([(x + .33 * dx, y + .33 * dy, z - .31),
                   (x + 1.36 * dx, y + 1.36 * dy, z - .43)], .063, GREEN, 5)
    g.rod([(4.40 * u, 0, 7.55 + .36 * abs(u) ** 4)
           for u in (i / 12 for i in range(-12, 13))], .092, TILE, 8)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    obj, = (item for item in scene.objects if item.type == "MESH")
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]
    assert abs(bounds[2][0]) < 1e-6 and 8.95 < bounds[2][1] < 9.05, bounds
    graph = bpy.context.evaluated_depsgraph_get()

    def ray(start, direction):
        hit, location, *_ = scene.ray_cast(graph, scaled(start), direction)
        assert hit, start
        return Vector(value / factor for value, factor in zip(location, SCALE))

    for x in X_POSTS:
        assert ray((x, -5, 2), (0, 1, 0)).y < FRONT - .18
    for sign in (-1, 1):
        for y in Y_POSTS:
            assert abs(ray((sign * 6, y, 2), (-sign, 0, 0)).x) > X_POSTS[-1] + .18
    for i in range(5):
        front = -3.94 - (1.62 - i * .28)
        tread = ray((.4, front + .10, 2), (0, 0, -1))
        assert abs(tread.z - .178 * (i + 1)) < .002, tread
    center = ray((0, -5.12, 9), (0, 0, -1))
    corner = ray((7.12, -5.12, 9), (0, 0, -1))
    assert corner.z - center.z > .48, (center, corner)
    assert ray((0, .10, 9), (0, 0, -1)).z > 7.40
    for (left, right), patterns in zip(pairs(X_POSTS), DOOR_PATTERNS):
        width = (right - left - .46) / len(patterns)
        for i in range(1, len(patterns)):
            seam = left + .23 + i * width
            assert ray((seam, -5, 2.66), (0, 1, 0)).y > FRONT + 1
            assert ray((seam - .065, -5, 2.66), (0, 1, 0)).y < FRONT
    for sign in (-1, 1):
        low = ray((0, sign * 4.75, 4.50), (0, -sign, 0))
        assert abs(low.y) > abs(FRONT) + .45, low
    print(f"Verified GLB bounds {bounds}, roof sweep, ridge height, perimeter columns, stair treads, door seams and bracket projections.")

    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.79, .86, 1, 1)
    background.inputs[1].default_value = .65
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    bpy.ops.object.light_add(type="SUN", rotation=(.68, -.44, -.22))
    bpy.context.object.data.energy = 2.5
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 920
    scene.render.resolution_y = 600
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    for view, position, target, lens in (
        ("courtyard", (-13, -21, 3.25), (0, 0, 3.75), 45),
        ("doors-and-brackets", (0, -16, 2.9), (0, -3.4, 3.1), 43),
    ):
        camera.location = scaled(position)
        camera.rotation_euler = (Vector(scaled(target)) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{NAME}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    geometry = Geometry()
    platform(geometry)
    frame(geometry)
    doors(geometry)
    roof(geometry)
    geometry.finish()
    with TemporaryDirectory() as directory:
        raw = Path(directory) / "hall.glb"
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB",
                                  export_yup=True, export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(ASSET),
             "-kn", "-km", "-vp", "16"], check=True)
    if "--review" in sys.argv:
        review()

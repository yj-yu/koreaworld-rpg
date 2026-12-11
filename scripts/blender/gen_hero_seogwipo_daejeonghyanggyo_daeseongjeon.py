"""Export the Daejeonghyanggyo shrine hall. Pass -- --review for checks and renders."""
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
NAME = "seogwipo-daejeonghyanggyo-daeseongjeon"
ASSET = ROOT / "public/models/heroes" / f"{NAME}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
GRADE = .80
COLUMNS = (-6.25, -3.75, -1.25, 1.25, 3.75, 6.25)
POST_X = 6.94
POST_Y = 2.90
STONE = (.19, .167, .125)
TIMBER = (.18, .057, .035)
GREEN = (.053, .15, .084)
TILE = (.095, .102, .119)


class Geometry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def solid(self, rings, color, *, cap_bottom=True, cap_top=True, hidden_side=None):
        start = len(self.vertices)
        count = len(rings[0])
        self.vertices.extend(point for ring in rings for point in ring)
        self.colors.extend([(*color, 1)] * (count * len(rings)))
        if cap_bottom:
            self.faces.append(tuple(start + i for i in reversed(range(count))))
        for row in range(len(rings) - 1):
            for i in range(count):
                if i == hidden_side:
                    continue
                a = start + row * count + i
                b = start + row * count + (i + 1) % count
                self.faces.append((a, b, b + count, a + count))
        top = start + (len(rings) - 1) * count
        if cap_top:
            self.faces.append(tuple(top + i for i in range(count)))

    def face(self, points, color):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.colors.extend([(*color, 1)] * len(points))
        self.faces.append(tuple(range(start, start + len(points))))

    def block(self, x, y, sx, sy, low, high, color, bevel=0, *, hidden_side=None):
        profile = ((low, 0), (high, 0))
        if bevel:
            profile = ((low, bevel), (low + bevel, 0),
                       (high - bevel, 0), (high, bevel))
        self.solid([[(x + dx * (sx / 2 - inset), y + dy * (sy / 2 - inset), z)
                     for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                    for z, inset in profile], color, hidden_side=hidden_side)

    def post(self, x, y, profile, color):
        self.solid([[(x + r * math.cos(i * math.tau / 12),
                      y + r * math.sin(i * math.tau / 12), z)
                     for i in range(12)] for z, r in profile], color)

    def tube(self, path, radius, color, sides=6):
        rings = []
        for i, point in enumerate(path):
            tangent = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            side = tangent.cross(Vector((0, 0, 1))).normalized()
            up = tangent.cross(side)
            rings.append([point + radius * (side * math.cos(j * math.tau / sides)
                                            + up * math.sin(j * math.tau / sides))
                          for j in range(sides)])
        self.solid(rings, color)

    def mesh(self):
        mesh = bpy.data.meshes.new("Shrine hall geometry")
        mesh.from_pydata(self.vertices, [], self.faces)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        obj = bpy.data.objects.new("Daeseongjeon exterior", mesh)
        bpy.context.collection.objects.link(obj)
        colors = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="POINT")
        for target, color in zip(colors.data, self.colors):
            target.color = color
        mesh.color_attributes.active_color = colors
        material = bpy.data.materials.new("Exterior finishes")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        surface = nodes.get("Principled BSDF")
        surface.inputs["Roughness"].default_value = .86
        attribute = nodes.new("ShaderNodeVertexColor")
        attribute.layer_name = colors.name
        material.node_tree.links.new(attribute.outputs["Color"], surface.inputs["Base Color"])
        mesh.materials.append(material)


def masonry(g):
    g.block(0, 0, 15.4, 7.70, 0, .72, (.115, .105, .082))
    g.block(0, 0, 15.60, 7.88, .71, GRADE, (.32, .275, .203), .022)
    rng = random.Random(53)
    for row in range(3):
        low = row * .239 + .012
        for sign in (-1, 1):
            for length, transverse in ((15.40, False), (7.66, True)):
                cursor = -length / 2
                while cursor < length / 2 - .04:
                    width = min(rng.uniform(.43, .89), length / 2 - cursor)
                    tone = rng.uniform(.72, 1.33)
                    color = tuple(value * tone for value in STONE)
                    along = cursor + width / 2
                    # The back of each facing stone is buried in the platform core.
                    if transverse:
                        g.block(sign * 7.70, along, .15, width - .018, low, low + .223,
                                color, hidden_side=3 if sign > 0 else 1)
                    else:
                        g.block(along, sign * 3.85, width - .018, .15, low, low + .223,
                                color, hidden_side=0 if sign > 0 else 2)
                    cursor += width
    for x in (-4.85, 0, 4.85):
        for step in range(5):
            depth = 1.40 - step * .249
            g.block(x, -3.92 - depth / 2, 2.43, depth, step * .16,
                    (step + 1) * .16, (.30, .278, .237), .012)
    for sign in (-1, 1):
        for step in range(5):
            depth = 1.16 - step * .206
            g.block(sign * (7.78 + depth / 2), .63, depth, 1.18, step * .16,
                    (step + 1) * .16, (.27, .254, .218), .012)


def side_infill(g, sign):
    x = sign * 6.25
    g.block(x, 0, .16, 5.10, GRADE, 1.66, (.20, .185, .153))
    g.block(x, 0, .21, 5.17, 1.63, 3.14, (.245, .123, .105))
    rng = random.Random(53 + sign)
    posts = (-2.55, -.85, .85, 2.55)
    for start, end in zip(posts, posts[1:]):
        for row in range(3):
            bottom = GRADE + row * .271 + .016
            middle = (start + end) / 2 + rng.uniform(-.22, .22)
            for low, high in ((start + .10, middle), (middle + .023, end - .10)):
                tone = rng.uniform(.68, 1.27)
                color = tuple(value * tone for value in STONE)
                outer = x + sign * rng.uniform(.088, .102)
                points = ((outer, low, bottom), (outer, high, bottom + .012),
                          (outer, high - .018, bottom + .252),
                          (outer, low + .022, bottom + .242))
                g.face(points if sign > 0 else points[::-1], color)
    g.block(x, 0, .26, 5.10, 1.61, 1.69, TIMBER)


def frame(g):
    for y in (-2.55, 2.55):
        for x in COLUMNS:
            g.post(x, y, ((GRADE, .275), (.96, .248)), STONE)
            g.post(x, y, ((.95, .213), (2.2, .192), (3.60, .18)), TIMBER)
            for index, width in enumerate((.40, .55, .68)):
                z = 3.30 + index * .11
                g.block(x, y, width, width + .22, z, z + .115, GREEN, .014)
        g.block(0, y, 13.18, .32, 3.04, 3.28, TIMBER)
        g.block(0, y, 13.55, .34, 3.37, 3.60, GREEN)
    for sign in (-1, 1):
        x = sign * 6.25
        for y in (-.85, .85):
            g.post(x, y, ((GRADE, .215), (.95, .192)), STONE)
            g.post(x, y, ((.94, .17), (3.45, .145)), TIMBER)
        side_infill(g, sign)
        g.block(x, 0, .23, 5.40, 3.03, 3.45, GREEN)
        for y in (-POST_Y, POST_Y):
            # Chamju outside the corner columns carry the projecting eave purlin.
            g.post(sign * POST_X, y, ((GRADE, .145), (.98, .122)), STONE)
            g.post(sign * POST_X, y, ((.97, .110), (3.61, .088)), TIMBER)
            g.block(sign * POST_X, y, .25, .34, 3.56, 3.73, GREEN, .018)

    for y in (-POST_Y, POST_Y):
        g.block(0, y, 14.32, .21, 3.63, 3.79, GREEN)
    for sign in (-1, 1):
        g.block(sign * POST_X, 0, .21, 6.14, 3.63, 3.79, GREEN)
    g.block(0, 2.53, 12.50, .22, .94, 3.24, (.19, .097, .077))

    # Front entrance leaves alternate with raised panels and dark upper screens.
    g.block(0, -2.36, 12.48, .20, .91, 3.10, (.109, .049, .034))
    for index, x in enumerate((-5, -2.5, 0, 2.5, 5)):
        for offset in (-.48, .48):
            g.block(x + offset, -2.48, .90, .10, 1.06, 1.73,
                    GREEN if index % 2 == 0 else (.29, .156, .128), .025)
            g.block(x + offset, -2.48, .90, .10, 1.77, 2.98,
                    GREEN if index % 2 == 0 else (.026, .048, .039), .018)
            for rib in range(6):
                g.block(x + offset - .36 + rib * .144, -2.55, .022, .025, 1.81, 2.94, GREEN)
        g.block(x, -2.54, .063, .072, 1.03, 3.02, TIMBER)
        g.block(x, -2.57, 2.05, .17, 3.17, 3.29, (.27, .119, .059), .013)
    g.block(0, -2.94, 1.43, .14, 3.16, 3.54, (.050, .041, .028), .022)


# Half-width, half-depth, center height, and corner lift of each lower roof ring.
LOWER = ((7.98, 4.13, 3.76, .39), (7.62, 3.76, 3.85, .35),
         (6.76, 3.19, 4.08, .25), (5.60, 2.61, 4.49, .14),
         (4.25, 1.99, 5.10, .04))
UPPER = ((4.25, 1.99, 5.10, .04), (4.18, 1.52, 5.42, .055),
         (4.18, .92, 5.78, .11), (4.18, .055, 6.13, .21))


def roof_ring(section, steps):
    x, y, height, lift = section
    corners = ((-x, -y), (x, -y), (x, y), (-x, y))
    return [Vector((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t,
                    height + lift * abs(2 * t - 1) ** 4))
            for a, b in zip(corners, (*corners[1:], corners[0]))
            for t in (i / steps for i in range(steps))]


def roof(g):
    steps = 16
    rings = [roof_ring(section, steps) for section in LOWER]
    inset = [v + Vector((0, 0, -.15)) for v in rings[0]]
    # Both shells meet at the same ring. Omit the two coincident interior caps.
    g.solid([inset, *rings], TILE, cap_top=False)
    g.solid([roof_ring(section, steps) for section in UPPER], (.083, .089, .104),
            cap_bottom=False)
    for side in range(4):
        front_or_back = side % 2 == 0
        profiles = LOWER + UPPER[1:] if front_or_back else LOWER
        longitudinal = 0 if front_or_back else 1
        half_span = profiles[0][longitudinal]
        pitch = .335
        for i in range(-int(half_span / pitch), int(half_span / pitch) + 1):
            offset = i * pitch
            path = []
            for row, section in enumerate(profiles):
                half_width = section[longitudinal]
                if abs(offset) > half_width:
                    previous = profiles[row - 1]
                    t = (previous[longitudinal] - abs(offset)) / (previous[longitudinal] - half_width)
                    section = tuple(a + t * (b - a) for a, b in zip(previous, section))
                width, depth, height, lift = section
                across = depth if front_or_back else width
                if side in (0, 3):
                    across = -across
                z = height + lift * (abs(offset) / section[longitudinal]) ** 4
                point = (offset, across, z) if front_or_back else (across, offset, z)
                path.append(Vector(point) + Vector((0, 0, .030)))
                if abs(offset) > half_width:
                    break
            g.tube(path, .063, (.126, .136, .155), sides=5)
            # Cut rafter ends read as a separate line beneath the tiled fascia.
            end = path[0] + Vector((0, 0, -.224))
            inward = Vector((0, .74, .015)) if front_or_back else Vector((-.74, 0, .015))
            if side in (2, 3):
                inward.negate()
                inward.z = .015
            g.tube([end, end + inward], .048, (.23, .139, .080), sides=5)
        g.tube([*rings[0][side * steps:(side + 1) * steps], rings[0][((side + 1) % 4) * steps]],
               .086, (.096, .105, .123))
    for corner in range(4):
        g.tube([ring[corner * steps] + Vector((0, 0, .07)) for ring in rings],
               .086, (.115, .126, .145))
    for side in (1, 3):
        for index in (0, steps):
            corner = (side * steps + index) % (4 * steps)
            rake = [roof_ring(section, steps)[corner] + Vector((0, 0, .045))
                    for section in UPPER]
            g.tube(rake, .072, (.14, .15, .17))
    ridge = [Vector((4.24 * u, 0, 6.17 + .23 * abs(u) ** 5))
             for u in (-1, -.91, -.75, -.5, 0, .5, .75, .91, 1)]
    g.tube(ridge, .105, (.13, .139, .159), sides=8)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    obj, = (item for item in scene.objects if item.type == "MESH")
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    bounds = [(min(v[i] for v in points), max(v[i] for v in points)) for i in range(3)]
    assert math.isclose(bounds[2][0], 0, abs_tol=1e-6)
    assert 6.45 < bounds[2][1] < 6.52
    assert math.isclose(bounds[0][0], -bounds[0][1], abs_tol=.001)

    graph = bpy.context.evaluated_depsgraph_get()
    for x in COLUMNS:
        hit, location, *_ = scene.ray_cast(graph, (x, -4, 2.3), (0, 1, 0))
        assert hit and -2.79 < location.y < -2.65, (x, location)
    for sign in (-1, 1):
        for y in (-POST_Y, POST_Y):
            hit, location, *_ = scene.ray_cast(graph, (sign * 8, y, 2.3), (-sign, 0, 0))
            assert hit and 6.99 < abs(location.x) < 7.08, location
    for x in (-4.85, 0, 4.85):
        hit, location, *_ = scene.ray_cast(graph, (x, -6, .08), (0, 1, 0))
        assert hit and math.isclose(location.y, -5.32, abs_tol=.02), location
    center_hit, center, *_ = scene.ray_cast(graph, (0, -4.03, 3), (0, 0, 1))
    corner_hit, corner, *_ = scene.ray_cast(graph, (7.86, -4.03, 3), (0, 0, 1))
    assert center_hit and corner_hit and corner.z - center.z > .25
    for sign in (-1, 1):
        for y in (-1.70, 0, 1.70):
            for z in (1.15, 1.65, 2.10):
                hit, location, *_ = scene.ray_cast(graph, (sign * 8, y, z), (-sign, 0, 0))
                assert hit and 6.33 < abs(location.x) < 6.39, (y, z, location)
            hit, location, *_ = scene.ray_cast(graph, (sign * 8, y, 1.078), (-sign, 0, 0))
            assert hit and math.isclose(abs(location.x), 6.33, abs_tol=.001), (y, location)
        for y in (-.85, .85):
            hit, location, *_ = scene.ray_cast(graph, (sign * 8, y, 1.15), (-sign, 0, 0))
            assert hit and abs(location.x) > 6.40, (y, location)
    print(f"GLB Blender bounds {bounds}. Verified bays, outboard posts, front stairs, swept eave and side infill.")

    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.79, .86, 1, 1)
    background.inputs[1].default_value = .65
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    bpy.ops.object.light_add(type="SUN", rotation=(.66, -.34, -.24))
    bpy.context.object.data.energy = 2.4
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
        ("side-infill-courtyard", (-13, -25, 3.5), (0, 0, 3), 40),
        ("side-infill-detail", (12.8, -9, 2.6), (5.2, -.7, 3.0), 57),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{NAME}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    geometry = Geometry()
    masonry(geometry)
    frame(geometry)
    roof(geometry)
    geometry.mesh()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()

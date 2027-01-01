"""Build the Chupungnyeong tower exterior in meters. Pass --review to verify and render."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeongdong-chupungnyeong-water-tower"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Visual estimates from KHS elevations and park views. Blender -Y exports as GLB +Z.
HALF = 2.10
EAVE = 8.36
APEX = 9.53
TOP = 9.91
PLASTER = (0.48, 0.41, 0.30)
TANK = (0.26, 0.25, 0.23)
CONCRETE = (0.34, 0.32, 0.28)
METAL = (0.075, 0.086, 0.097)
GLASS = (0.041, 0.037, 0.032)
FRAME = (0.14, 0.093, 0.054)


class Exterior:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def patch(self, corners, color, columns=1, rows=1, wear=0):
        start = len(self.vertices)
        a, b, c, d = map(Vector, corners)
        for row in range(rows + 1):
            left = a.lerp(d, row / rows)
            right = b.lerp(c, row / rows)
            for column in range(columns + 1):
                point = left.lerp(right, column / columns)
                shade = 1 + wear * (
                    0.72 * noise.noise_vector(point * 2.1).x
                    + 0.45 * noise.noise_vector(point * 11.0).y
                )
                self.vertices.append(point)
                self.colors.append((*[channel * shade for channel in color], 1))
        for row in range(rows):
            for column in range(columns):
                i = start + row * (columns + 1) + column
                self.faces.append((i, i + 1, i + columns + 2, i + columns + 1))

    def box(self, x1, x2, y1, y2, z1, z2, color):
        p = [
            (x1, y1, z1), (x2, y1, z1), (x2, y2, z1), (x1, y2, z1),
            (x1, y1, z2), (x2, y1, z2), (x2, y2, z2), (x1, y2, z2),
        ]
        for face in ((3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5),
                     (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)):
            self.patch([p[i] for i in face], color)

    def build(self):
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="POINT")
        for entry, color in zip(colors.data, self.colors):
            entry.color = color
        material = bpy.data.materials.new("weathered tower")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.86
        vertex_color = nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(material)


class Facade:
    def __init__(self, mesh, side):
        self.mesh = mesh
        self.side = side

    def point(self, u, out, height):
        v = HALF + out
        x, y = ((u, -v), (v, u), (-u, v), (-v, -u))[self.side]
        return x, y, height

    def panel(self, left, right, bottom, top, depth, color, weathered=False):
        corners = [
            self.point(left, depth, bottom), self.point(right, depth, bottom),
            self.point(right, depth, top), self.point(left, depth, top),
        ]
        density = 8 if weathered else 0
        self.mesh.patch(corners, color, max(1, math.ceil((right - left) * density)),
                        max(1, math.ceil((top - bottom) * density)), 0.58 if weathered else 0)

    def block(self, left, right, bottom, top, inner, outer, color):
        a = self.point(left, inner, bottom)
        b = self.point(right, outer, top)
        self.mesh.box(*sorted((a[0], b[0])), *sorted((a[1], b[1])), bottom, top, color)

    def opening(self, left, right, bottom, top, depth, color):
        a, b, c, d = [self.point(u, depth, z)
                      for u, z in ((left, bottom), (right, bottom), (right, top), (left, top))]
        e, f, g, h = [self.point(u, depth - 0.17, z)
                      for u, z in ((left, bottom), (right, bottom), (right, top), (left, top))]
        for corners in ((a, b, f, e), (b, c, g, f), (c, d, h, g), (d, a, e, h)):
            self.mesh.patch(corners, CONCRETE)
        self.mesh.patch((e, f, g, h), color)

    def sash(self, left, right, bottom, top, depth, panes):
        self.opening(left, right, bottom, top, depth, GLASS)
        for u in (left + (right - left) * i / panes for i in range(panes + 1)):
            self.block(u - 0.018, u + 0.018, bottom, top, depth - 0.16, depth - 0.09, FRAME)
        for z in (bottom, (bottom + top) / 2, top):
            self.block(left, right, z - 0.018, z + 0.018, depth - 0.16, depth - 0.09, FRAME)


def tower_wall(mesh, side):
    face = Facade(mesh, side)
    bottom, top = ((3.30, 4.08), (3.30, 4.08), (2.90, 3.58), (3.30, 4.08))[side]
    if side == 0:
        left, right = -0.81, 0.81
        face.panel(-HALF, left, 0.15, 2.12, 0, PLASTER, True)
        face.panel(right, HALF, 0.15, 2.12, 0, PLASTER, True)
        face.opening(left, right, 0.17, 2.12, 0, (0.19, 0.046, 0.023))
        face.block(left, right, 0.13, 0.17, 0, 0.30, CONCRETE)
        for a, b in ((-1.11, left), (right, 1.11)):
            face.block(a, b, 0.12, 2.12, 0, 0.29, CONCRETE)
        # The projecting head is gently cambered; the door beneath it is rectangular.
        for i in range(8):
            a = -1.11 + i * 2.22 / 8
            b = -1.11 + (i + 1) * 2.22 / 8
            ha, hb = (2.28 + 0.19 * (1 - (u / 1.11) ** 2) for u in (a, b))
            p, q = face.point(a, 0.31, ha), face.point(b, 0.31, hb)
            mesh.patch((face.point(a, 0.31, 2.12), face.point(b, 0.31, 2.12), q, p),
                       CONCRETE)
            mesh.patch((p, q, face.point(b, 0, hb), face.point(a, 0, ha)), CONCRETE)
            mesh.patch((face.point(a, 0, 2.12), face.point(b, 0, 2.12),
                        face.point(b, 0.31, 2.12), face.point(a, 0.31, 2.12)), CONCRETE)
            if i in (0, 7):
                u, h = (a, ha) if i == 0 else (b, hb)
                cap = (face.point(u, 0, 2.12), face.point(u, 0.31, 2.12),
                       face.point(u, 0.31, h), face.point(u, 0, h))
                mesh.patch(cap if i == 0 else cap[::-1], CONCRETE)
        face.panel(-HALF, HALF, 2.12, bottom, 0, PLASTER, True)
    else:
        face.panel(-HALF, HALF, 0.15, bottom, 0, PLASTER, True)
        face.block(-HALF, HALF, 0.14, 0.85, 0, 0.075, CONCRETE)
    face.panel(-HALF, -0.25, bottom, top, 0, PLASTER, True)
    face.panel(0.25, HALF, bottom, top, 0, PLASTER, True)
    face.panel(-HALF, HALF, top, 4.84, 0, PLASTER, True)
    face.sash(-0.25, 0.25, bottom, top, 0, 2)
    for z in (bottom - 0.09, top):
        face.block(-0.47, 0.47, z, z + 0.12, 0, 0.18, CONCRETE)
    face.panel(-HALF, HALF, 5.02, EAVE, 0, TANK, True)


def annex(mesh):
    face = Facade(mesh, 3)
    left, right = -1.73, 1.73
    projection = 0.91
    bottom, top = 0.70, 1.56
    face.block(left - 0.08, right + 0.08, 0, 0.13, 0, projection + 0.07, CONCRETE)
    face.panel(left, right, 0.13, bottom, projection, CONCRETE, True)
    face.panel(left, right, top, 2.57, projection, CONCRETE, True)
    face.panel(left, -0.82, bottom, top, projection, CONCRETE, True)
    face.panel(0.82, right, bottom, top, projection, CONCRETE, True)
    face.panel(-0.045, 0.045, bottom, top, projection, CONCRETE)
    for a, b in ((-0.82, -0.045), (0.045, 0.82)):
        face.sash(a, b, bottom, top, projection, 3)
    face.block(-0.86, 0.86, top, top + 0.08, projection, projection + 0.06, FRAME)
    for u in (left, right):
        corners = (face.point(u, 0, 0.13), face.point(u, projection, 0.13),
                   face.point(u, projection, 2.57), face.point(u, 0, 3.01))
        mesh.patch(corners if u == left else corners[::-1], CONCRETE, 9, 26, 0.6)
    for i in range(40):
        a = -1.81 + i * 3.62 / 40
        b = a + 3.62 / 40
        tone = 0.83 + 0.24 * (0.5 + 0.5 * math.sin(i * 8.77))
        color = tuple(c * tone for c in (0.15, 0.125, 0.094))
        mesh.patch((face.point(a, 1.05, 2.56), face.point(b, 1.05, 2.56),
                    face.point(b, 0, 3.04), face.point(a, 0, 3.04)), color)


def roof(mesh):
    for side in range(4):
        face = Facade(mesh, side)
        for i in range(56):
            a = -2.29 + i * 4.58 / 56
            b = a + 4.58 / 56
            tone = (0.88, 1.03, 1.12, 1.0)[i % 4]
            mesh.patch((face.point(a, 0.19, EAVE), face.point(b, 0.19, EAVE),
                        face.point(b * 0.03, 2.29 * 0.03 - HALF, APEX),
                        face.point(a * 0.03, 2.29 * 0.03 - HALF, APEX)),
                       tuple(c * tone for c in METAL))
        face.panel(-2.29, 2.29, EAVE - 0.045, EAVE, 0.19, METAL)
        mesh.patch((face.point(2.29, 0.19, EAVE - 0.045),
                    face.point(-2.29, 0.19, EAVE - 0.045),
                    face.point(-HALF, 0, EAVE - 0.045),
                    face.point(HALF, 0, EAVE - 0.045)), METAL)
        # A narrow folded cover follows the hip from each corner to the pipe.
        mesh.patch((face.point(2.24, 0.19, EAVE + 0.008),
                    face.point(2.29, 0.19, EAVE + 0.031),
                    face.point(0.085, 0.085 - HALF, APEX + 0.023),
                    face.point(0.05, 0.085 - HALF, APEX + 0.004)), METAL)
        mesh.patch((face.point(-2.29, 0.19, EAVE + 0.031),
                    face.point(-2.24, 0.19, EAVE + 0.008),
                    face.point(-0.05, 0.085 - HALF, APEX + 0.004),
                    face.point(-0.085, 0.085 - HALF, APEX + 0.023)), METAL)
    # Rolled flashing and an open pipe at the apex, visible in the dated aerials.
    profile = [(0.23, APEX - 0.05), (0.23, APEX + 0.04), (0.15, APEX + 0.09),
               (0.13, TOP), (0.099, TOP), (0.099, APEX + 0.025), (0.001, APEX + 0.025)]
    for (r1, z1), (r2, z2) in zip(profile, profile[1:]):
        for i in range(24):
            a, b = (math.tau * index / 24 for index in (i, i + 1))
            mesh.patch([(r * math.cos(t), r * math.sin(t), z)
                        for r, z, t in ((r1, z1, a), (r1, z1, b), (r2, z2, b), (r2, z2, a))],
                       CONCRETE if r2 > 0.10 else METAL)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build():
    mesh = Exterior()
    mesh.box(-2.24, 2.24, -2.24, 2.24, 0, 0.15, CONCRETE)
    mesh.box(-2.17, 2.17, -2.17, 2.17, 4.84, 5.02, CONCRETE)
    for side in range(4):
        tower_wall(mesh, side)
    annex(mesh)
    roof(mesh)
    mesh.build()


def check_geometry():
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, position, *_ = scene.ray_cast(graph, origin, direction)
        if not found:
            raise RuntimeError(f"Expected tower geometry at {origin}")
        return position

    for x, y in ((0, -1.75), (0, 1.75), (-1.75, 0), (1.75, 0)):
        if abs(hit((x, y, 12), (0, 0, -1)).z - 8.64) > 0.04:
            raise RuntimeError("Hip roof differs from the expected silhouette")
    if hit((0.115, 0, 12), (0, 0, -1)).z < 9.90:
        raise RuntimeError("Vent lip is missing")
    if hit((0, 0, 12), (0, 0, -1)).z > 9.60:
        raise RuntimeError("Vent throat is blocked at the lip")
    if abs(hit((0, -6, 1.35), (0, 1, 0)).y + 1.93) > 0.015:
        raise RuntimeError("Entrance leaf is not recessed")
    if abs(hit((-6, 0.40, 1.15), (1, 0, 0)).x + 2.84) > 0.015:
        raise RuntimeError("Annex sash looks flush")
    if abs(hit((-6, 1.25, 1.15), (1, 0, 0)).x + 3.01) > 0.015:
        raise RuntimeError("Annex projection is missing")
    print("Reimported GLB passed hip, hollow vent, inset door and projecting annex checks")


def render(label, location, target, lens):
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=location)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(camera, do_unlink=True)


def review():
    reset()
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    check_geometry()
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 840
    scene.render.resolution_y = 840
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.54, 0.61, 0.71, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.5
    bpy.ops.object.light_add(type="SUN", rotation=(0.58, -0.46, -0.4))
    bpy.context.object.data.energy = 2.2
    bpy.context.object.data.angle = 0.12
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.012))
    ground = bpy.data.materials.new("review ground")
    ground.diffuse_color = (0.23, 0.25, 0.19, 1)
    bpy.context.object.data.materials.append(ground)
    render("park-oblique", (-12.5, -9.5, 3.25), (0, 0, 4.95), 42)
    render("annex-detail", (-7.4, -6.8, 3.7), (-0.8, -0.8, 2.25), 42)
    render("roof-detail", (-7.7, -6.7, 14.6), (0, 0, 7.86), 46)


if __name__ == "__main__":
    reset()
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()

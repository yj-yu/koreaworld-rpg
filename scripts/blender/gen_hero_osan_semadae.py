"""Build the Semadae pavilion in meters, with Blender -Y facing the approach."""

import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET = "osan-semadae"
OUTPUT = ROOT / "public" / "models" / "heroes" / f"{ASSET}.glb"
REVIEW = ROOT / "audit" / "regional-landmarks"
PALETTE = {
    "stone": (0.34, 0.30, 0.25),
    "earth": (0.36, 0.285, 0.195),
    "red": (0.29, 0.061, 0.042),
    "green": (0.067, 0.24, 0.127),
    "teal": (0.065, 0.32, 0.26),
    "gold": (0.60, 0.32, 0.09),
    "tile": (0.095, 0.103, 0.105),
    "ridge": (0.141, 0.145, 0.133),
    "wood": (0.14, 0.076, 0.042),
    "black": (0.038, 0.029, 0.020),
}
POST_X = (-3.62, -1.23, 1.23, 3.62)
POST_Y = (-1.94, 0, 1.94)


class Pavilion:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = Random(140)

    def add(self, vertices, faces, paint, variation=0):
        offset = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(offset + index for index in face) for face in faces)
        shade = 1 + self.random.uniform(-variation, variation)
        self.colors.extend([(*[c * shade for c in PALETTE[paint]], 1)] * len(faces))

    def rings(self, rings, paint, variation=0):
        n = len(rings[0])
        faces = [tuple(reversed(range(n)))]
        for k in range(len(rings) - 1):
            for i in range(n):
                a = k * n + i
                b = k * n + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        faces.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
        self.add([point for ring in rings for point in ring], faces, paint, variation)

    def box(self, center, size, paint, variation=0):
        x, y, z = center
        a, b, c = [side / 2 for side in size]
        self.rings([[(x - a, y - b, h), (x + a, y - b, h),
                     (x + a, y + b, h), (x - a, y + b, h)]
                    for h in (z - c, z + c)], paint, variation)

    def post(self, x, y, profile, sides, paint, variation=0):
        angles = [2 * pi * i / sides for i in range(sides)]
        self.rings([[(x + radius * cos(a), y + radius * sin(a), z)
                     for a in angles] for z, radius in profile], paint, variation)

    def beam(self, path, radius, paint, sides=6):
        path = [Vector(point) for point in path]
        frames = []
        for i, p in enumerate(path):
            tangent = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            u = Vector((0, 0, 1)).cross(tangent).normalized()
            v = tangent.cross(u)
            frames.append([p + radius * (u * cos(2 * pi * k / sides) +
                                          v * sin(2 * pi * k / sides)) for k in range(sides)])
        self.rings(frames, paint)

    def platform(self):
        self.box((0, 0, 0.115), (8.40, 4.61, 0.23), "earth")
        for y in (-2.33, 2.33):
            for i in range(19):
                x = (i - 9) * 0.447
                self.post(x, y, [(0.018, 0.25), (0.13, 0.26), (0.222, 0.195)],
                          6, "stone", 0.28)
        for x in (-4.20, 4.20):
            for i in range(10):
                y = (i - 4.5) * 0.449
                self.post(x, y, [(0.012, 0.24), (0.12, 0.25), (0.218, 0.19)],
                          7, "stone", 0.25)
        self.box((0, -2.60, 0.048), (0.65, 0.29, 0.096), "stone")

    def bracket(self, x, y, axis, sign):
        """Project a colored arm and its smaller bearing block from the frame."""
        profile = [(-0.11, 2.90), (0.13, 2.90), (0.30, 3.00),
                   (0.47, 3.17), (0.49, 3.29), (-0.11, 3.17)]
        rings = []
        for cross in (-0.091, 0.091):
            rings.append([(x + cross, y + sign * reach, z) if axis == 1
                          else (x + sign * reach, y + cross, z) for reach, z in profile])
        if (axis == 1 and sign > 0) or (axis == 0 and sign < 0):
            rings = [ring[::-1] for ring in rings]
        self.rings(rings, "teal")
        dx, dy = (0, 0.38 * sign) if axis == 1 else (0.38 * sign, 0)
        self.box((x + dx, y + dy, 3.255), (0.23, 0.23, 0.07), "gold")

    def frame(self):
        for x in POST_X:
            for y in POST_Y:
                if y == 0 and abs(x) != POST_X[-1]:
                    continue
                self.post(x, y, [(0.23, 0.235), (0.37, 0.208)], 10, "stone", 0.13)
                self.post(x, y, [(0.37, 0.158), (1.37, 0.164), (2.75, 0.132)],
                          12, "red", 0.11)
                self.post(x, y, [(2.56, 0.139), (2.78, 0.147)], 12, "green")
                self.box((x, y, 2.79), (0.39, 0.38, 0.15), "teal")
        for sign in (-1, 1):
            y = sign * POST_Y[-1]
            for x in POST_X:
                self.bracket(x, y, 1, sign)
            for x in (-2.43, -0.43, 0.43, 2.43):
                self.bracket(x, y, 1, sign)
            x = sign * POST_X[-1]
            for y in (-1.94, -0.96, 0, 0.96, 1.94):
                self.bracket(x, y, 0, sign)
            for z, width, height, paint in (
                (2.91, 0.22, 0.23, "green"), (3.07, 0.27, 0.068, "red"),
                (3.28, 0.36, 0.13, "green"), (3.34, 0.39, 0.035, "gold"),
            ):
                self.box((0, sign * 1.94, z), (7.61, width, height), paint)
                self.box((sign * 3.62, 0, z), (width, 4.05, height), paint)
            # Purlins sit on blocking above the bracket frame and carry the rafters.
            self.box((0, sign * 2.02, 3.49), (7.73, 0.25, 0.22), "green")
            self.box((sign * 3.70, 0, 3.57), (0.26, 4.22, 0.38), "green")
            self.box((0, sign * 2.19, 2.97), (1.12, 0.09, 0.39), "gold")
            self.box((0, sign * 2.24, 2.97), (1.02, 0.03, 0.30), "black")
        for x in (-3.62, -1.23, 1.23, 3.62):
            self.box((x, 0, 3.12), (0.21, 4.25, 0.20), "green")

    def sitting_platform(self):
        # The low freestanding timber platform leaves the pavilion perimeter open.
        for x in (-1.10, 1.10):
            for y in (-0.66, 0.66):
                self.box((x, y, 0.40), (0.20, 0.21, 0.34), "wood")
        for i in range(12):
            self.box((0, (i - 5.5) * 0.136, 0.57), (2.53, 0.132, 0.12), "wood", 0.13)
        for i in range(13):
            self.box(((i - 6) * 0.19, 0.73, 0.78), (0.046, 0.055, 0.30), "wood")
        self.box((0, 0.73, 0.94), (2.52, 0.095, 0.081), "wood")

    def roof_panel(self, point, columns, rows):
        """Tile ribs and soffit share a swept eave, with exposed rafter tails."""
        for i in range(columns):
            a = -1 + 2 * i / columns
            b = -1 + 2 * (i + 1) / columns
            coords = (a, a + 0.27 * (b - a), a + 0.54 * (b - a), b)
            vertices = [point(u, j / rows, lift) for j in range(rows + 1)
                        for u, lift in zip(coords, (0, 0.055, 0.063, 0))]
            faces = [(4*j+k, 4*j+k+1, 4*j+k+5, 4*j+k+4)
                     for j in range(rows) for k in range(3)]
            if (Vector(vertices[1]) - Vector(vertices[0])).cross(
                    Vector(vertices[4]) - Vector(vertices[0])).z < 0:
                faces = [face[::-1] for face in faces]
            self.add(vertices, faces, "tile", 0.20)
            self.beam([point((a + b) / 2, 0, -0.17), point((a + b) / 2, 0.69, -0.22)],
                      0.049, "teal")
            self.beam([point((a + b) / 2, 0, -0.01), point((a + b) / 2, 0.019, 0.018)],
                      0.061, "ridge")
        # The underside and fascia conceal the underside of the tile ribs.
        edge = [i / 12 for i in range(-12, 13)]
        vertices = [point(u, j / rows, -0.135) for j in range(rows + 1) for u in edge]
        faces = [(25*j+i, 25*(j+1)+i, 25*(j+1)+i+1, 25*j+i+1)
                 for j in range(rows) for i in range(24)]
        if (Vector(vertices[25]) - Vector(vertices[0])).cross(
                Vector(vertices[1]) - Vector(vertices[0])).z > 0:
            faces = [face[::-1] for face in faces]
        self.add(vertices, faces, "wood")
        self.beam([point(u, 0, -0.084) for u in edge], 0.087, "green")
        self.beam([point(u, 0, -0.157) for u in edge], 0.032, "gold")

    def roof(self):
        half_width, half_depth, ridge_end = 5.03, 3.18, 3.08
        shoulder = 0.58

        def long_face(u, t, sign, lift=0):
            inset = min(t / shoulder, 1)
            x = u * (half_width - (half_width - ridge_end) * inset)
            y = sign * half_depth * (1 - t)
            z = 3.61 + 1.69 * (0.24*t + 0.76*t**1.8)
            end_rise = 0.44 * abs(u)**5 * (1 - t) + 0.17 * u*u*t
            return x, y, z + end_rise + lift

        for sign in (-1, 1):
            self.roof_panel(lambda u, t, lift: long_face(u, t, sign, lift), 42, 12)

            def hip(u, t, lift):
                x, y, z = long_face(sign, t * shoulder, 1)
                return x, y*u, z - 0.32 * (1-u*u) * (1-t) + lift

            self.roof_panel(hip, 24, 7)
            x, y, z = hip(1, 1, 0)
            apex = long_face(sign, 1, 1)
            self.add([(x, -y, z-0.108), (x, y, z-0.108),
                      (apex[0], 0, apex[2]-0.045)], [(0, 1, 2) if sign > 0 else (2, 1, 0)], "red")
            for front in (-1, 1):
                self.beam([long_face(sign, i/24, front, 0.059) for i in range(25)],
                          0.098, "ridge")
        self.beam([long_face(i/20, 1, 1, 0.083) for i in range(-20, 21)], 0.12, "ridge")

    def object(self):
        self.platform()
        self.frame()
        self.sitting_platform()
        self.roof()
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for face, color in zip(mesh.polygons, self.colors):
            for i in face.loop_indices:
                colors.data[i].color = color
        material = bpy.data.materials.new("Pavilion surfaces")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        vertex = nodes.new("ShaderNodeVertexColor")
        vertex.layer_name = colors.name
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.88
        material.node_tree.links.new(vertex.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.scene.collection.objects.link(obj)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def hit(point, direction, distance):
        return scene.ray_cast(depsgraph, point, direction, distance=distance)

    # Rays on the reimported GLB check the silhouette and clear bays.
    ridge = hit((0, 0, 8), (0, 0, -1), 4)[1].z
    ridge_end = hit((3.02, 0, 8), (0, 0, -1), 4)[1].z
    eave_mid = hit((0, -3.12, 7), (0, 0, -1), 4)[1].z
    eave_end = hit((4.88, -3.12, 7), (0, 0, -1), 4)[1].z
    assert 5.45 < ridge < 5.55 and ridge_end - ridge > 0.11
    assert eave_end - eave_mid > 0.26
    for x in POST_X:
        assert hit((x, -3, 1.65), (0, 1, 0), 1.4)[0]
    for a, b in zip(POST_X, POST_X[1:]):
        assert not hit(((a+b)/2, -3, 1.65), (0, 1, 0), 6)[0]
    for y in POST_Y:
        assert hit((5, y, 1.65), (-1, 0, 0), 1.6)[0]
    # Check the stone foot around the thinner red shaft, and the upper arm under the eave.
    for x in POST_X:
        assert hit((x+0.18, -3, 0.28), (0, 1, 0), 1.4)[0]
        assert not hit((x+0.18, -3, 1.65), (0, 1, 0), 1.4)[0]
        assert hit((x, -2.32, 2.96), (0, 0, 1), 0.34)[0]
    print("Semadae GLB verified: curved ridge, swept eave, 3 by 2 open bays, stone feet and projecting arms")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1060
    scene.render.resolution_y = 740
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.color = (0.58, 0.61, 0.65)
    bpy.ops.object.light_add(type="SUN", rotation=(0.48, -0.55, -0.41))
    bpy.context.object.data.energy = 2.7
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.015))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, eye, target, lens in (
        ("approach", (0.6, -14.6, 1.55), (0, 0, 2.57), 37),
        ("oblique", (10.2, -12.1, 4.0), (0, 0, 2.73), 40),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(REVIEW / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    Pavilion().object()
    with TemporaryDirectory() as directory:
        raw = Path(directory) / OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT / "node_modules" / ".bin" / "gltfpack"), "-i", str(raw),
             "-o", str(OUTPUT), "-noq", "-kn", "-km"], check=True)
    if "--review" in sys.argv:
        review()

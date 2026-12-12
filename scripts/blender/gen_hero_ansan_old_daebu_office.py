"""Build the surviving Daebu office exterior. Blender -Y is the entry side."""

import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET = "ansan-old-daebu-office"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"
X, Y = 6.50, 3.40
POSTS = (-X, -3.90, -1.29, 1.29, 3.90, X)
SIDE_POSTS = (-Y, -1.13, 1.13, Y)
PORCH = -4.84
COLORS = {
    "stone": (0.40, 0.38, 0.33),
    "mortar": (0.24, 0.18, 0.135),
    "brick": (0.265, 0.124, 0.073),
    "post": (0.198, 0.138, 0.091),
    "beam": (0.159, 0.094, 0.056),
    "wood": (0.235, 0.150, 0.094),
    "plaster": (0.69, 0.64, 0.53),
    "glass": (0.089, 0.111, 0.105),
    "tile": (0.095, 0.105, 0.106),
    "ridge": (0.072, 0.077, 0.076),
    "cap": (0.47, 0.43, 0.34),
}


class Office:
    def __init__(self):
        self.points = []
        self.faces = []
        self.colors = []
        self.random = Random(127)

    def add(self, points, faces, paint, variation=0):
        offset = len(self.points)
        self.points.extend(points)
        self.faces.extend(tuple(offset + i for i in face) for face in faces)
        shade = self.random.uniform(1 - variation, 1 + variation)
        self.colors.extend([tuple(c * shade for c in COLORS[paint]) + (1,)] * len(faces))

    def box(self, x, y, z, w, d, h, paint, variation=0):
        points = [(x + u*w/2, y + v*d/2, z + a*h/2)
                  for a in (-1, 1) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.add(points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                          (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], paint, variation)

    def tube(self, points, radius, paint, variation=0, end_cap=False):
        path = [Vector(point) for point in points]
        rings = []
        for i, point in enumerate(path):
            tangent = (path[min(i+1, len(path)-1)] - path[max(i-1, 0)]).normalized()
            across = Vector((0, 0, 1)).cross(tangent).normalized()
            up = tangent.cross(across)
            rings.extend(point + radius*(across*cos(k*pi/3) + up*sin(k*pi/3)) for k in range(6))
        faces = []
        for row in range(len(path) - 1):
            for i in range(6):
                a, b = row*6+i, row*6+(i+1)%6
                faces.append((a, b, b+6, a+6))
        self.add(rings, faces, paint, variation)
        self.add(rings[:6], [(5, 4, 3, 2, 1, 0)], "cap" if end_cap else paint)
        self.add(rings[-6:], [(0, 1, 2, 3, 4, 5)], paint)

    def panel(self, place, a, b, windows):
        width = b-a
        mid = (a+b)/2

        def block(u, n, z, w, depth, height, paint):
            x, y = place(u, n)
            dx, _ = place(u+1, n)
            dims = (w, depth) if dx != x else (depth, w)
            self.box(x, y, z, *dims, height, paint)

        block(mid, -0.078, 0.79, width, 0.14, 1.30, "mortar")
        pitch = 0.237
        for row in range(17):
            start = a - pitch*(row % 2)/2
            bottom = 0.16 + row*0.074
            while start < b:
                left = max(a, start) + 0.006
                right = min(b, start+pitch) - 0.006
                if right > left:
                    # The backing supplies the joints and the projecting posts hide the panel edges.
                    corners = [(*place(u, 0.001), z) for u, z in
                               ((left, bottom), (right, bottom), (right, bottom+0.066),
                                (left, bottom+0.066))]
                    self.add(corners, [(0, 1, 2, 3)], "brick", 0.32)
                start += pitch
        block(mid, -0.026, 1.45, width, 0.14, 0.11, "beam")
        block(mid, -0.145, 1.99, width, 0.16, 1.00, "glass" if windows else "plaster")
        if windows:
            for i in range(11):
                u = a + width*i/10
                block(u, 0.006, 1.99, 0.024 if i % 5 else 0.072, 0.073, 1.00, "wood")
            for i in range(5):
                block(mid, 0.002, 1.49+i*0.25, width, 0.068,
                      0.070 if i in (0, 4) else 0.027, "wood")
        block(mid, 0, 2.56, width, 0.18, 0.20, "beam")

    def post(self, x, y):
        self.box(x, y, 0.16, 0.32, 0.32, 0.11, "stone", 0.09)
        self.box(x, y, 1.43, 0.22, 0.23, 2.50, "post", 0.19)
        self.box(x, y, 2.73, 0.37, 0.38, 0.15, "beam")

    def walls(self):
        self.box(0, 0, 0.060, 13.62, 7.32, 0.12, "stone")
        self.box(0, -4.17, 0.057, 3.66, 1.89, 0.114, "stone")
        for x in POSTS:
            for y in (-Y, Y):
                self.post(x, y)
        for sign in (-1, 1):
            for y in SIDE_POSTS[1:-1]:
                self.post(sign*X, y)
            for a, b in zip(SIDE_POSTS, SIDE_POSTS[1:]):
                self.panel(lambda u, n: (sign*(X+n), sign*u), a, b, False)
            for a, b in zip(POSTS, POSTS[1:]):
                if sign == -1 and a == POSTS[2]:
                    continue
                self.panel(lambda u, n: (-sign*u, sign*(Y+n)), a, b, True)
            self.box(sign*X, 0, 2.78, 0.25, 7.12, 0.25, "beam")
            self.box(0, sign*Y, 2.78, 13.33, 0.24, 0.25, "beam")

        for x in (POSTS[2], POSTS[3]):
            self.post(x, PORCH)
            self.box(x, (PORCH-Y)/2, 2.73, 0.21, -PORCH-Y, 0.19, "beam")
        self.box(0, PORCH, 2.71, 2.88, 0.23, 0.23, "beam")
        self.box(0, -Y, 1.36, 2.38, 0.16, 2.46, "beam")
        for i in range(12):
            self.box((i-5.5)*0.182, -Y-0.094, 1.19, 0.177, 0.055, 2.07, "wood", 0.21)
        self.box(0, -Y-0.11, 2.28, 2.37, 0.089, 0.12, "post")

    def slope(self, surface, columns, rows, reverse=False):
        points = [surface(2*i/columns-1, j/rows)
                  for j in range(rows+1) for i in range(columns+1)]
        faces = []
        for j in range(rows):
            for i in range(columns):
                a = j*(columns+1)+i
                quad = (a, a+1, a+columns+2, a+columns+1)
                faces.append(quad[::-1] if reverse else quad)
        self.add(points, faces, "tile")
        for i in range(columns+1):
            u = 2*i/columns-1
            tiles = [(x, y, z+0.041) for x, y, z in
                     (surface(u, j/rows) for j in range(rows+1))]
            self.tube(tiles, 0.049, "tile", 0.12, end_cap=True)
        # Two continuous edge bands and exposed rafter tips under the tile ends.
        for drop, radius in ((0.084, 0.064), (0.202, 0.072)):
            band = [(x, y, z-drop) for x, y, z in
                    (surface(2*i/columns-1, 0) for i in range(columns+1))]
            self.tube(band, radius, "beam")
        for i in range(1, columns, 2):
            u = 2*i/columns-1
            x, y, z = surface(u, 0)
            a, b, c = surface(u, 0.23)
            self.tube([(x, y, z-0.17), (a, b, c-0.24)], 0.054, "wood")

    def roof(self):
        shoulder = 0.42
        end_x = 4.63

        def long_face(sign, u, t):
            edge = end_x + (7.76-end_x)*max(0, 1-t/shoulder)
            lift = 0.29*u**6*(1-t) + 0.30*u*u*t
            return (u*edge, sign*4.55*(1-t), 3.06+2.13*t**1.50+lift)

        for sign in (-1, 1):
            def main_slope(u, t):
                # Both roof planes sample the lower hip seam at identical heights.
                slope_t = 2*t*shoulder if t <= 0.5 else shoulder+(2*t-1)*(1-shoulder)
                return long_face(sign, u, slope_t)

            self.slope(main_slope, 49, 8, reverse=sign > 0)

            def hip(u, t):
                x, y, z = long_face(1, sign, t*shoulder)
                return x, y*u, z-0.25*(1-u*u)

            self.slope(hip, 27, 4, reverse=sign < 0)
            for side in (-1, 1):
                self.tube([long_face(side, sign, i/24) for i in range(25)], 0.090, "ridge")
            gable_edge = [long_face(-1, sign, shoulder+(1-shoulder)*i/12) for i in range(13)]
            gable_edge.extend(long_face(1, sign, 1-(1-shoulder)*i/12) for i in range(1, 13))
            gable_edge.append(hip(0, 1))
            indices = tuple(range(len(gable_edge)))
            self.add(gable_edge, [indices if sign < 0 else indices[::-1]], "wood")
            for i in range(7):
                y = 1.43-i*0.18
                self.box(sign*(end_x+0.012), 0, 4.01+i*0.18, 0.029, 2*y, 0.042, "post")

        self.tube([(x, y, z+0.071) for x, y, z in
                   (long_face(1, i/22, 1) for i in range(-22, 23))], 0.108, "ridge")

        def porch(side, u, t):
            y = -5.04 + (u+1)*1.58
            rise = 0.86*t**1.34
            tip = 0.14*((1-u)/2)**4
            return side*2.07*(1-t), y, 3.02+rise+tip

        for side in (-1, 1):
            self.slope(lambda u, t: porch(side, u, t), 13, 5, reverse=side < 0)
            edge = [porch(side, -1, i/12) for i in range(13)]
            self.tube([(x, y, z-0.102) for x, y, z in edge], 0.095, "wood")
            points = edge + [(0, -5.04, 2.84), (side*2.07, -5.04, 2.84)]
            indices = tuple(range(len(points)))
            self.add(points, [indices if side > 0 else indices[::-1]], "wood")
            for i in range(12):
                x, y, z = porch(side, -1, i/12)
                self.tube([(x, y-0.045, z+0.040), (x, y+0.13, z+0.034)],
                          0.053, "tile", end_cap=True)
        self.tube([(x, y, z+0.056) for x, y, z in
                   (porch(1, i/10, 1) for i in range(-10, 11))], 0.111, "ridge")

    def build(self):
        self.walls()
        self.roof()
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        attribute = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for polygon, color in zip(mesh.polygons, self.colors):
            for loop in polygon.loop_indices:
                attribute.data[loop].color = color
        material = bpy.data.materials.new("Office surfaces")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        color = nodes.new("ShaderNodeVertexColor")
        color.layer_name = attribute.name
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.91
        material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(ASSET, mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def height(x, y):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, y, 7), (0, 0, -1))
        assert hit, (x, y)
        return point.z

    assert height(4.45, 0) - height(0, 0) > 0.20
    assert height(7.45, -4.30) - height(3.0, -4.30) > 0.15
    assert height(0, -4.93) - height(1.57, -4.93) > 0.52

    def entry_hit(x, z):
        hit, point, *_ = scene.ray_cast(depsgraph, (x, -6, z), (0, 1, 0), distance=4)
        assert hit, (x, z)
        return point.y

    assert abs(entry_hit(1.29, 1.56) - (PORCH-0.115)) < 0.025
    assert abs(entry_hit(0.09, 1.56) + 3.52) < 0.035
    for a, b in zip(POSTS, POSTS[1:]):
        if a == POSTS[2]:
            continue
        x = a+0.35*(b-a)
        assert abs(entry_hit(x, 1.1) + Y) < 0.03
        assert entry_hit(x, 1.61) > -Y+0.03
    print("Verified reimported main ridge, lifted corner, projecting gable, entry setback and four brick/window bays")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 700
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.color = (0.65, 0.68, 0.73)
    scene.view_settings.exposure = 0.45
    bpy.ops.object.light_add(type="SUN", rotation=(0.48, 0.52, -0.21))
    bpy.context.object.data.energy = 2.35
    bpy.ops.mesh.primitive_plane_add(size=140, location=(0, 0, -0.016))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, eye, target, lens in (
        ("approach", (0.35, -24, 1.72), (0, -0.6, 2.63), 44),
        ("entry-oblique", (11.5, -16.4, 2.04), (0.45, -1.1, 2.48), 35),
        ("end-gable", (19.0, -0.9, 1.8), (0.35, -0.35, 2.74), 34),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    Office().build()
    with TemporaryDirectory() as directory:
        raw = Path(directory) / OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(OUTPUT), "-vp", "14"], check=True)
    if "--review" in sys.argv:
        review()

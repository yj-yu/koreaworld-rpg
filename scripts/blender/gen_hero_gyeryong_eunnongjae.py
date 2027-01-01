"""Build the Eunnongjae exterior in meters. Blender -Y faces the courtyard."""

import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ASSET = "gyeryong-eunnongjae"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
REVIEW = ROOT / "audit/regional-landmarks"
POSTS = (-4.72, -2.43, -0.12, 2.25, 4.56)
FRONT = -1.85
BACK = 2.15
SETBACK = -0.98
PLINTH = 0.99
STAIR_X = -1.18
COLORS = {
    "mortar": (0.25, 0.23, 0.20),
    "stone": (0.29, 0.28, 0.25),
    "tread": (0.27, 0.265, 0.245),
    "timber": (0.134, 0.073, 0.043),
    "wood": (0.26, 0.151, 0.091),
    "plaster": (0.63, 0.58, 0.49),
    "screen": (0.41, 0.39, 0.34),
    "tile": (0.077, 0.085, 0.092),
    "ridge": (0.086, 0.088, 0.085),
}


class Hall:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = Random(47)

    def add(self, vertices, faces, paint, variation=0):
        offset = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(offset + i for i in face) for face in faces)
        shade = 1 + self.random.uniform(-variation, variation)
        self.colors.extend([tuple(c * shade for c in COLORS[paint]) + (1,)] * len(faces))

    def rings(self, rings, paint, variation=0):
        count = len(rings[0])
        faces = [tuple(reversed(range(count)))]
        for layer in range(len(rings) - 1):
            for i in range(count):
                a = layer * count + i
                b = layer * count + (i + 1) % count
                faces.append((a, b, b + count, a + count))
        faces.append(tuple(range(len(rings) * count - count, len(rings) * count)))
        self.add([p for ring in rings for p in ring], faces, paint, variation)

    def box(self, x, y, z, width, depth, height, paint, variation=0):
        a, b, c = width / 2, depth / 2, height / 2
        self.rings([[(x-a, y-b, h), (x+a, y-b, h),
                     (x+a, y+b, h), (x-a, y+b, h)]
                    for h in (z-c, z+c)], paint, variation)

    def tube(self, points, radius, paint, sides=6):
        points = [Vector(point) for point in points]
        rings = []
        for i, point in enumerate(points):
            direction = (points[min(i+1, len(points)-1)] - points[max(i-1, 0)]).normalized()
            u = Vector((0, 0, 1)).cross(direction).normalized()
            v = direction.cross(u)
            rings.append([point + radius * (u*cos(a) + v*sin(a))
                          for a in (2*pi*k/sides for k in range(sides))])
        self.rings(rings, paint)

    def stone(self, x, y, bottom, top, width, depth, paint):
        angles = [2*pi*(i + 0.5)/8 for i in range(8)]
        shape = [(cos(a)*width*0.54, sin(a)*depth*0.54, self.random.uniform(0.86, 1.12))
                 for a in angles]
        self.rings([[(x+dx*r*s, y+dy*r*s, h) for dx, dy, r in shape]
                    for h, s in ((bottom, 0.86), (bottom+(top-bottom)*0.44, 1), (top, 0.87))],
                   paint, 0.37)

    def groundworks(self):
        self.box(0, 0, PLINTH/2, 10.16, 5.30, PLINTH, "mortar")
        for row in range(4):
            bottom = 0.018 + 0.24*row
            top = bottom + 0.275
            for sign in (-1, 1):
                for i in range(19):
                    x = (i-9)*0.54 + 0.12*(row % 2)
                    self.stone(x, sign*2.55, bottom, top, 0.59, 0.33, "stone")
                for i in range(9):
                    y = (i-4)*0.57 + 0.12*(row % 2)
                    self.stone(sign*4.99, y, bottom, top, 0.33, 0.65, "stone")
        # Recessed bedding behind the individually shaped stones on the stair.
        for i in range(5):
            y = -4.49 + i*0.395
            top = (i+1)*PLINTH/5
            self.box(STAIR_X, y, top/2-0.035, 1.49, 0.395, top-0.07, "mortar")
            for j in range(3):
                self.stone(STAIR_X+(j-1)*0.51, y, max(0, top-0.20), top, 0.59, 0.53, "tread")

    def screen(self, x, y, z, width, height):
        self.box(x, y, z, width, 0.055, height, "screen", 0.05)
        for f in (-0.5, 0, 0.5):
            self.box(x+f*width, y-0.038, z, 0.063, 0.053, height, "timber")
        for f in (-0.5, 0.5):
            self.box(x, y-0.039, z+f*height, width, 0.057, 0.071, "timber")
        for j in range(1, 14):
            self.box(x+width*(j/14-0.5), y-0.033, z, 0.018, 0.025, height, "wood")
        for j in range(1, 9):
            self.box(x, y-0.035, z+height*(j/9-0.5), width, 0.026, 0.019, "wood")

    def frame(self):
        for x in POSTS:
            for y in (FRONT, BACK):
                self.stone(x, y, PLINTH-0.014, 1.14, 0.48, 0.43, "stone")
                self.box(x, y, 2.20, 0.25, 0.24, 2.12, "timber", 0.12)
            self.box(x, 0.15, 3.21, 0.18, 4.62, 0.19, "timber")
        self.box(POSTS[-1]+0.08, 0.16, 2.18, 0.21, 0.20, 2.10, "timber")
        for y in (FRONT, BACK):
            self.box(-0.08, y, 3.16, 9.67, 0.27, 0.27, "timber")
        self.box(-0.08, BACK, 2.17, 9.25, 0.14, 1.94, "plaster")
        for x in (POSTS[0], POSTS[-1]):
            self.box(x, 0.15, 2.17, 0.16, 4.0, 1.96, "plaster")
            self.box(x, 0.15, 1.29, 0.22, 4.0, 0.18, "timber")
        for i, (a, b) in enumerate(zip(POSTS, POSTS[1:])):
            center = (a+b)/2
            width = b-a-0.22
            if i in (1, 2):
                self.box(center, (SETBACK+FRONT)/2-0.09, 1.17, width+0.22,
                         SETBACK-FRONT+0.18, 0.17, "timber")
                self.box(center, SETBACK, 2.12, width+0.21, 0.12, 1.73, "plaster")
                self.screen(center, SETBACK-0.09, 1.91, 1.32, 1.19)
            else:
                self.box(center, FRONT+0.10, 2.20, width, 0.12, 1.97, "plaster")
                self.box(center, FRONT+0.015, 1.34, width, 0.18, 0.16, "timber")
                self.box(center, FRONT+0.015, 1.13, width, 0.17, 0.28, "plaster")
                self.screen(center, FRONT-0.005, 1.97 if i == 0 else 2.36,
                            1.47, 1.25 if i == 0 else 0.79)
            self.box(center, FRONT+0.025, 2.95, width, 0.16, 0.28, "plaster")
        for x in (POSTS[1], POSTS[3]):
            self.box(x, (FRONT+SETBACK)/2, 2.15, 0.14, 0.87, 1.83, "plaster")
        self.box(-0.10, FRONT-0.17, 3.10, 0.88, 0.09, 0.24, "timber")

    def roof_panel(self, point, columns, rows):
        for i in range(columns):
            a = -1 + 2*i/columns
            step = 2/columns
            vertices = [point(a+step*f, j/rows, lift) for j in range(rows+1)
                        for f, lift in ((0, 0), (0.24, 0.05), (0.5, 0.065), (0.76, 0.05), (1, 0))]
            faces = [(5*j+k, 5*j+k+1, 5*j+k+6, 5*j+k+5)
                     for j in range(rows) for k in range(4)]
            if (Vector(vertices[1])-Vector(vertices[0])).cross(
                    Vector(vertices[5])-Vector(vertices[0])).z < 0:
                faces = [face[::-1] for face in faces]
            self.add(vertices, faces, "tile", 0.19)
            u = a + step/2
            self.tube([point(u, 0.008, -0.017), point(u, 0.037, 0.018)], 0.063, "ridge")
            self.tube([point(u, 0, -0.17), point(u, 0.33, -0.20)], 0.045, "wood")
        edge = [i/20 for i in range(-20, 21)]
        strips = [0, 0.22, 0.50, 0.77, 1]
        points = [point(u, t, -0.124) for t in strips for u in edge]
        faces = [(41*j+i, 41*(j+1)+i, 41*(j+1)+i+1, 41*j+i+1)
                 for j in range(len(strips)-1) for i in range(40)]
        if (Vector(points[41])-Vector(points[0])).cross(Vector(points[1])-Vector(points[0])).z > 0:
            faces = [face[::-1] for face in faces]
        self.add(points, faces, "timber")
        self.tube([point(u, 0, -0.091) for u in edge], 0.073, "timber")

    def roof(self):
        shoulder = 0.50

        def long_face(u, t, sign, lift):
            x = u*(5.81 - 2.96*min(1, t/shoulder))
            y = 0.13 + sign*3.02*(1-t)
            z = 3.45 + 1.32*(0.25*t+0.75*t**1.9)
            return x, y, z + abs(u)**4*(0.31*(1-t)+0.17*t) + lift

        for sign in (-1, 1):
            self.roof_panel(lambda u, t, lift: long_face(u, t, sign, lift), 52, 8)

            def hip(u, t, lift):
                x, y, z = long_face(sign, t*shoulder, 1, 0)
                return x, 0.13+(y-0.13)*u, z-0.29*(1-u*u)*(1-t)+lift

            self.roof_panel(hip, 26, 5)
            for side in (-1, 1):
                self.tube([long_face(sign, i/24, side, 0.06) for i in range(25)], 0.096, "ridge")
            left = hip(-1, 1, -0.055)
            right = hip(1, 1, -0.055)
            apex = long_face(sign, 1, 1, -0.042)
            face = (0, 1, 2) if sign > 0 else (2, 1, 0)
            self.add([left, right, apex], [face], "timber")
        self.tube([long_face(i/24, 1, 1, 0.117) for i in range(-24, 25)], 0.121, "ridge")

    def build(self):
        self.groundworks()
        self.frame()
        self.roof()
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for face, color in zip(mesh.polygons, self.colors):
            for index in face.loop_indices:
                colors.data[index].color = color
        material = bpy.data.materials.new("Hall surfaces")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        vertex_color = nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.91
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        obj = bpy.data.objects.new(ASSET, mesh)
        bpy.context.scene.collection.objects.link(obj)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def surface_height(x, y):
        hit, position, *_ = scene.ray_cast(depsgraph, (x, y, 8), (0, 0, -1))
        assert hit
        return position.z

    assert surface_height(2.78, 0.13) - surface_height(0, 0.13) > 0.12
    assert surface_height(5.63, -2.86) - surface_height(0, -2.86) > 0.22
    for x in POSTS:
        assert scene.ray_cast(depsgraph, (x, -3.1, 2.25), (0, 1, 0), distance=1.4)[0]
    for i in range(5):
        y = -4.49 + i*0.395
        assert abs(surface_height(STAIR_X, y-0.10) - (i+1)*PLINTH/5) < 0.014
    for x in (-1.28, 1.07):
        hit, position, *_ = scene.ray_cast(depsgraph, (x, -3.0, 1.9), (0, 1, 0))
        assert hit and SETBACK-0.16 < position.y < SETBACK
    print("Eunnongjae GLB: ridge and eave rise, five front post lines, five rising treads and recessed central screens verified")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.color = (0.66, 0.69, 0.74)
    scene.view_settings.exposure = 0.42
    bpy.ops.object.light_add(type="SUN", rotation=(0.54, -0.52, -0.35))
    bpy.context.object.data.energy = 2.5
    bpy.ops.mesh.primitive_plane_add(size=180, location=(0, 0, -0.016))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, eye, target, lens in (
        ("approach", (-0.8, -18.2, 1.65), (-0.20, -0.25, 2.32), 40),
        ("stairs-oblique", (-5.0, -9.65, 2.01), (-1.18, -2.7, 1.47), 42),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(REVIEW / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    Hall().build()
    with TemporaryDirectory() as directory:
        raw = Path(directory) / OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(OUTPUT), "-vp", "14"], check=True)
    if "--review" in sys.argv:
        review()

"""Build the Suwoongyo bell pavilion in meters, with the stairs at Blender -Y."""

import sys
from math import cos, pi, sin, sqrt
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_osan_semadae import Pavilion

ASSET = "daejeon-suwoongyo-bell-pavilion"
OUTPUT = ROOT / "public" / "models" / "heroes" / f"{ASSET}.glb"
REVIEW = ROOT / "audit" / "regional-landmarks"
DECK = 1.62
WALL_TOP = 3.67
CORNERS = [Vector((cos(i*pi/3), sin(i*pi/3), 0)) for i in range(6)]
COLORS = {
    "granite": (0.39, 0.39, 0.36),
    "joint": (0.23, 0.23, 0.21),
    "steel": (0.31, 0.34, 0.32),
    "bronze": (0.063, 0.095, 0.077),
    "bell": (0.098, 0.072, 0.041),
}


def edge(face, fraction, radius, height):
    point = CORNERS[face].lerp(CORNERS[(face + 1) % 6], fraction) * radius
    point.z = height
    return point


class BellPavilion(Pavilion):
    def add(self, vertices, faces, paint, variation=0):
        if paint not in COLORS:
            super().add(vertices, faces, paint, variation)
            return
        offset = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(offset + index for index in face) for face in faces)
        shade = 1 + self.random.uniform(-variation, variation)
        self.colors.extend([(*(value * shade for value in COLORS[paint]), 1)] * len(faces))

    def hex_course(self, levels, paint):
        self.rings([[edge(face, 0, radius, height) for face in range(6)]
                    for height, radius in levels], paint)

    def platform(self):
        self.hex_course([(0, 3.52), (1.48, 3.52)], "joint")
        for face in range(6):
            for course in range(5):
                cuts = (0, .20, .40, .60, .80, 1) if course % 2 == 0 else (
                    0, .10, .30, .50, .70, .90, 1)
                bottom = course * .296
                for start, end in zip(cuts, cuts[1:]):
                    self.rings([[edge(face, u, radius, height)
                                 for u, radius in ((start+.001, 3.50), (start+.001, 3.59),
                                                   (end-.001, 3.59), (end-.001, 3.50))]
                                for height in (bottom+.003, bottom+.293)], "granite", .10)
        self.hex_course([(1.48, 3.65), (DECK, 3.65)], "granite")

        front_y = edge(4, .5, 3.65, 0).y
        rise = DECK / 11
        for step in range(11):
            height = (step+1)*rise
            depth = (11-step)*.262
            self.box((0, front_y-depth/2+.045, height/2), (1.34, depth, height),
                     "granite", .12)
        for x in (-.78, .78):
            start = front_y - 2.92
            self.rings([[(x-.12, start, 0), (x+.12, start, 0),
                         (x+.12, front_y+.05, 0), (x-.12, front_y+.05, 0)],
                        [(x-.12, start, .25), (x+.12, start, .25),
                         (x+.12, front_y+.05, DECK+.14),
                         (x-.12, front_y+.05, DECK+.14)]], "granite")
            self.box((x, start, .17), (.32, .29, .34), "granite")
        for face in range(6):
            intervals = ((0, .25), (.75, 1)) if face == 4 else ((0, 1),)
            post_locations = (0, .25, .75) if face == 4 else (0, .5)
            for u in post_locations:
                x, y, _ = edge(face, u, 3.51, 0)
                self.post(x, y, [(DECK, .13), (DECK+.48, .13), (DECK+.52, .10)], 8, "granite")
            for a, b in intervals:
                for height in (DECK+.19, DECK+.37):
                    self.beam([edge(face, u, 3.51, height) for u in (a, b)], .026, "steel")

    def frame(self):
        for face, vertex in enumerate(CORNERS):
            x, y, _ = vertex * 2.13
            self.post(x, y, [(DECK, .22), (DECK+.10, .21)], 8, "granite")
            self.post(x, y, [(DECK+.09, .135), (3.62, .117)], 12, "red", .09)

            # Rear shutters are shown open in the rear heritage photograph.
            panels = ((.075, .26), (.74, .925)) if face == 1 else (
                (.075, .34), (.34, .66), (.66, .925))
            for start, end in panels:
                for u in (start, end):
                    x, y, _ = edge(face, u, 2.13, 0)
                    self.post(x, y, [(1.78, .036), (3.38, .036)], 4, "red")
                for height in (1.80, 2.34, 2.86, 3.35):
                    self.beam([edge(face, u, 2.13, height) for u in (start, end)], .042, "red", 4)
                count = round((end-start)*19)
                for i in range(count):
                    u = start + (end-start)*(i+.5)/count
                    x, y, _ = edge(face, u, 2.13, 0)
                    self.post(x, y, [(1.83, .022), (3.32, .022)], 4, "red", .15)
            for i in range(16):
                x, y, _ = edge(face, (i+.5)/16, 2.13, 0)
                self.post(x, y, [(3.39, .022), (3.57, .022)], 4, "red")
            for height, width, paint in ((3.59, .10, "green"), (3.73, .082, "teal")):
                self.beam([edge(face, u, 2.13, height) for u in (0, 1)], width, paint, 4)
            for i in range(11):
                point = edge(face, (i+.5)/11, 2.23, 3.70)
                self.post(point.x, point.y, [(3.69, .024), (3.76, .024)], 6, "gold")
            for u in (0, .5):
                self.bracket_stack(face, u)

        self.post(0, 0, [(3.01, .058), (3.65, .058)], 10, "bronze")
        self.post(0, 0, [(1.98, .62), (2.06, .63), (2.15, .58), (2.54, .52),
                         (2.80, .46), (2.96, .32), (3.01, .13)], 40, "bell", .08)
        for height, radius in ((2.06, .634), (2.19, .581), (2.77, .472)):
            self.post(0, 0, [(height, radius), (height+.032, radius)], 40, "bronze")

    def bracket_stack(self, face, u):
        root = edge(face, u, 2.02, WALL_TOP)
        outward = root.xy.to_3d().normalized()
        cross = Vector((-outward.y, outward.x, 0))
        for tier in range(3):
            altitude = WALL_TOP + tier*.22
            reach = .32 + tier*.22
            # The layered arms rise away from the support, with a separate cap block.
            profile = [(-.14, -.07), (.14, -.07), (reach-.11, .005),
                       (reach, .14), (reach-.13, .12), (-.14, .06)]
            self.rings([[Vector((root.x, root.y, altitude+height)) + outward*run + cross*offset
                         for run, height in reversed(profile)] for offset in (-.078, .078)], "teal")
            tip = root + outward*(reach-.095)
            self.box((tip.x, tip.y, altitude+.15), (.18, .18, .06), "gold")
        if u == 0:
            for sign in (-1, 1):
                self.beam([root, root+outward*.34+cross*(sign*.24)+Vector((0, 0, .30)),
                           root+outward*.70+cross*(sign*.36)+Vector((0, 0, .59))],
                          .085, "green", 6)

    def roof(self):
        for face in range(6):
            def surface(u, t, lift):
                fraction = (u+1)/2
                radius = 4.08*(1-t) + .15*t
                height = 4.26 + 1.91*(.23*t + .77*t**1.85)
                height += .41*abs(u)**4*(1-t)**1.45
                return tuple(edge(face, fraction, radius, height+lift))

            def panel(u, t, lift):
                if lift < -.15:
                    lift -= .24*t
                return surface(u, t, lift)

            self.roof_panel(panel, 22, 9)
            # Close the eave profile with dark tile ends above the painted fascia.
            rim = [i/22 for i in range(-22, 23)]
            vertices = [surface(u, 0, lift) for lift in (-.142, 0) for u in rim]
            self.add(vertices, [(i, i+1, i+46, i+45) for i in range(44)], "tile")
            self.beam([surface(-1, i/20, .065) for i in range(21)], .086, "ridge")
            self.beam([surface(-1, 0, .09), surface(-1, .037, .21),
                       surface(-1, .09, .20)], .105, "ridge")
            self.beam([surface(i/12, 0, -.20) for i in range(-12, 13)], .055, "teal")
            for i in range(17):
                u = -1 + (i+.5)*2/17
                self.beam([surface(u, .075, -.31), surface(u, .106, -.32)],
                          .036, "gold", 8)
        self.post(0, 0, [(6.08, .225), (6.22, .22), (6.30, .125),
                         (6.41, .14), (6.49, .055), (7.04, .035),
                         (7.10, .064), (7.18, .012)], 12, "bronze")
        for sign in (-1, 1):
            self.beam([(0, 0, 6.51), (sign*.13, 0, 6.62), (sign*.15, 0, 6.74),
                       (sign*.09, 0, 6.86), (0, 0, 6.94)], .026, "bronze")

    def object(self):
        self.platform()
        self.frame()
        self.roof()
        mesh = bpy.data.meshes.new(ASSET)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for face, color in zip(mesh.polygons, self.colors):
            for index in face.loop_indices:
                colors.data[index].color = color
        material = bpy.data.materials.new("Pavilion surfaces")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        vertex = nodes.new("ShaderNodeVertexColor")
        vertex.layer_name = colors.name
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .87
        material.node_tree.links.new(vertex.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(ASSET, mesh))


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def height(x, y, start=8):
        found, location, *_ = scene.ray_cast(depsgraph, (x, y, start), (0, 0, -1))
        assert found, (x, y, start)
        return location.z

    assert abs(height(0, 0)-7.18) < .015
    for face in range(6):
        mid = edge(face, .5, 4.02, 0)
        hip = edge(face, 0, 4.02, 0)
        assert height(hip.x, hip.y)-height(mid.x, mid.y) > .27
        assert abs(height(*edge(face, .4, 3.36, 0).xy, start=2.25)-DECK) < .012
    front_y = -3.65*sqrt(3)/2
    for step in range(11):
        y = front_y - (10.5-step)*.262
        assert abs(height(0, y, start=2.25)-DECK*(step+1)/11) < .012
    for face in range(6):
        point = edge(face, .5, 2.73, 0)
        bracket_height = height(point.x, point.y, start=4.33)
        assert 4.10 < bracket_height < 4.32, (face, bracket_height)
    print("Verified six raised roof hips, crown, platform, eleven front treads and six projecting bracket stacks.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 820
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 89
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.color = (.50, .53, .58)
    bpy.ops.object.light_add(type="SUN", rotation=(.46, -.50, -.37))
    bpy.context.object.data.energy = 2.5
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.018))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, eye, target, lens in (
        ("approach", (.35, -17.0, 4.55), (0, -1.20, 3.34), 41),
        ("brackets", (8.1, -11.7, 2.35), (0, -1, 3.83), 52),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(REVIEW / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    BellPavilion().object()
    with TemporaryDirectory() as directory:
        raw = Path(directory) / OUTPUT.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT / "node_modules" / ".bin" / "gltfpack"), "-i", str(raw),
             "-o", str(OUTPUT), "-vp", "16", "-kn", "-km"], check=True)
    if "--review" in sys.argv:
        review()

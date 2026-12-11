"""Build an original exterior shell. Run with Blender in background mode."""

from math import cos, pi
from pathlib import Path
from random import Random

import bpy


OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes/andong-unheung-pagoda.glb"
STONE = (0.29, 0.25, 0.19)
MORTAR = (0.09, 0.083, 0.073)
BRICKS = ((0.16, 0.155, 0.15), (0.115, 0.12, 0.13),
          (0.20, 0.185, 0.16), (0.26, 0.23, 0.17))
TILE = (0.10, 0.099, 0.085)


class Masonry:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = Random(56)

    def face(self, vertices, color):
        first = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.append(tuple(range(first, len(self.vertices))))
        self.colors.append((*color, 1))

    def rings(self, rings, color, center=(0, 0)):
        cx, cy = center
        corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        loops = [[(cx + x * w / 2, cy + y * d / 2, z) for x, y in corners]
                 for z, w, d in rings]
        self.face(loops[0][::-1], color)
        for lower, upper in zip(loops, loops[1:]):
            for i in range(4):
                j = (i + 1) % 4
                self.face((lower[i], lower[j], upper[j], upper[i]), color)
        self.face(loops[-1], color)

    def box(self, x, y, width, depth, bottom, top, color):
        self.rings(((bottom, width, depth), (top, width, depth)), color, (x, y))

    @staticmethod
    def point(side, along, outward, height):
        # The first side faces Blender -Y, which exports as glTF +Z.
        return ((along, -outward, height), (outward, along, height),
                (-along, outward, height), (-outward, -along, height))[side]

    def course(self, width, bottom, top, row, openings):
        half = width / 2
        for side in range(4):
            opening = openings.get(side)
            intervals = [(-half, half)]
            if opening:
                left, right, low, high = opening
                if low - 1e-6 <= bottom and top <= high + 1e-6:
                    intervals = [(-half, left), (right, half)]
            for left, right in intervals:
                # Stagger long faces and include occasional short header faces.
                x = -half - (0.1375 if row % 2 else 0)
                brick = 0
                while x < right:
                    length = 0.125 if (brick + row + side) % 9 == 5 else 0.275
                    a, b = max(left, x), min(right, x + length - 0.007)
                    if b > a + 0.001:
                        depth = half + self.random.uniform(-0.002, 0.002)
                        self.face([self.point(side, u, depth, z) for u, z in
                                   ((a, bottom + 0.003), (b, bottom + 0.003),
                                    (b, top - 0.003), (a, top - 0.003))],
                                  self.random.choices(BRICKS, (40, 31, 21, 8))[0])
                    x += length
                    brick += 1

    def recessed_walls(self, width, bottom, top, openings):
        half = width / 2 - 0.009
        for side in range(4):
            def panel(a, b, low, high, depth):
                self.face([self.point(side, x, depth, z) for x, z in
                           ((a, low), (b, low), (b, high), (a, high))], MORTAR)

            if side not in openings:
                panel(-half, half, bottom, top, half)
                continue
            left, right, low, high = openings[side]
            panel(-half, left, bottom, top, half)
            panel(right, half, bottom, top, half)
            panel(left, right, bottom, low, half)
            panel(left, right, high, top, half)
            back = half - (0.28 if high - low > 0.5 else 0.14)
            panel(left, right, low, high, back)
            for edge in (((left, low), (right, low)), ((right, low), (right, high)),
                         ((right, high), (left, high)), ((left, high), (left, low))):
                (a, za), (b, zb) = edge
                self.face([self.point(side, x, d, z) for x, z, d in
                           ((a, za, half), (b, zb, half),
                            (b, zb, back), (a, za, back))], MORTAR)

    def body(self, level, width, bottom, rows):
        top = bottom + rows * 0.066
        openings = {}
        if level == 0:
            low, high = bottom + 2 * 0.066, bottom + 12 * 0.066
            openings[0] = (-0.38, 0.38, low, high)
            face_y = -width / 2 + 0.03
            sill = low + 0.09
            for x in (-0.3275, 0.3275):
                self.box(x, face_y, 0.105, 0.16, sill, sill + 0.47, STONE)
            self.box(0, face_y, 0.76, 0.18, low, sill, STONE)
            self.box(0, face_y, 0.76, 0.16, sill + 0.47, high, STONE)
        elif level in (1, 2):
            # The AKS record describes two-course niches. The south face on
            # tier two gets the plain relief slab instead.
            sides = (1, 2, 3) if level == 1 else (0,)
            openings = {side: (-0.08, 0.08, bottom + 4 * 0.066, bottom + 6 * 0.066)
                        for side in sides}
        self.recessed_walls(width, bottom, top, openings)
        for row in range(rows):
            self.course(width, bottom + row * 0.066, bottom + (row + 1) * 0.066,
                        row, openings)
        return top

    def roof(self, width, upper, bottom, steps, rise):
        z = bottom
        for step in range(steps):
            span = width + (step + 1) * 0.105
            self.box(0, 0, span - 0.018, span - 0.018, z, z + 0.069, MORTAR)
            self.course(span, z, z + 0.069, step, {})
            z += 0.069
        if not rise:
            return z
        self.rings(((z, span, span), (z + rise, upper, upper)), TILE)
        # Low-poly curved tile ends and ridges follow each sloping roof face.
        count = round(span / 0.23)
        for side in range(4):
            for index in range(count):
                for segment in range(3):
                    patch = []
                    for t, u in ((0, segment), (0, segment + 1),
                                 (1, segment + 1), (1, segment)):
                        half = (span + (upper - span) * t) / 2
                        along = (2 * (index + u / 3) / count - 1) * half
                        height = z + t * rise + 0.012 + 0.052 * cos((u / 3 - 0.5) * pi)
                        patch.append(self.point(side, along, half + 0.026 * (1 - t), height))
                    shade = 0.88 + 0.08 * segment + self.random.uniform(-0.07, 0.07)
                    self.face(patch, tuple(channel * shade for channel in TILE))
        return z + rise

    def export(self):
        mesh = bpy.data.meshes.new("pagoda-masonry")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
        for polygon, color in zip(mesh.polygons, self.colors):
            for loop in polygon.loop_indices:
                colors.data[loop].color = color
        mat = bpy.data.materials.new("brick-stone-and-tile")
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.89
        vertex_color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = colors.name
        mat.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(mat)
        obj = bpy.data.objects.new("unheung-pagoda", mesh)
        bpy.context.collection.objects.link(obj)
        bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    pagoda = Masonry()
    # Reported granite base height is 0.42 m. Widths and subdivisions are estimates.
    for span, low, high in ((4.15, 0, 0.14), (3.91, 0.14, 0.28), (3.67, 0.28, 0.42)):
        pagoda.rings(((low, span, span), (high - 0.025, span, span),
                      (high, span - 0.05, span - 0.05)), STONE)

    # Width, brick courses, corbel steps, tiled slope rise, next body width.
    levels = ((3.34, 27, 7, 0.38, 2.70), (2.70, 16, 7, 0.33, 2.08),
              (2.08, 13, 6, 0.21, 1.58), (1.58, 9, 5, 0.17, 1.13),
              (1.13, 7, 4, 0.00, 0.00))
    z = 0.42
    for index, (width, rows, steps, rise, upper) in enumerate(levels):
        z = pagoda.body(index, width, z, rows)
        if index == 1:
            # Plain inset-face proxy for the documented southern relief slab.
            pagoda.box(0, -width / 2 - 0.008, 0.51, 0.027, z - 0.77, z - 0.24, STONE)
        z = pagoda.roof(width, upper, z, steps, rise)

    # Low surviving cap. The earlier finial is absent in the exterior references.
    assert z < 8.28, "Tier stack must fit below the cap shoulder"
    pagoda.rings(((z, 1.10, 1.06), (8.28, 1.02, 0.98), (8.35, 0.79, 0.75)), TILE)
    pagoda.export()


if __name__ == "__main__":
    main()

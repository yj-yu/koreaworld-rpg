"""Generate the exterior landmark. Run Blender with -b -t 4 -P this file."""

from math import cos, pi, sin
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory

import bpy


ROOT = Path(__file__).resolve().parents[2]
ASSET = ROOT / "public/models/heroes/boeun-beopjusa-palsangjeon.glb"
PALETTE = {
    "stone": (0.32, 0.27, 0.21),
    "wood": (0.25, 0.054, 0.029),
    "green": (0.08, 0.19, 0.12),
    "jade": (0.20, 0.33, 0.23),
    "plaster": (0.49, 0.37, 0.23),
    "screen": (0.11, 0.14, 0.105),
    "tiling": (0.055, 0.07, 0.085),
    "rib": (0.092, 0.109, 0.126),
    "bronze": (0.35, 0.205, 0.068),
}
# Post span, eave span, middle eave height, roof rise, bays per side.
TIERS = (
    (10.9, 14.4, 4.65, 1.36, 5),
    (8.65, 12.55, 8.45, 1.32, 5),
    (6.7, 10.6, 11.92, 1.26, 3),
    (4.85, 8.75, 15.05, 1.23, 3),
    (3.10, 7.0, 17.95, 2.30, 2),
)


def turn(point, side):
    """Rotate a front-face point around the vertical axis."""
    x, y, z = point
    return ((x, y, z), (y, -x, z), (-x, -y, z), (-y, x, z))[side]


class Model:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.smooth_faces = []
        self.random = Random(55)

    def add(self, points, faces, paint, smooth=False):
        offset = len(self.vertices)
        self.vertices.extend(points)
        if smooth:
            self.smooth_faces.extend(range(len(self.faces), len(self.faces) + len(faces)))
        self.faces.extend(tuple(offset + i for i in face) for face in faces)
        variation = self.random.uniform(0.89, 1.11)
        self.colors.extend([tuple(c * variation for c in PALETTE[paint]) + (1,)] * len(points))

    def box(self, center, size, paint, side=0):
        x, y, z = center
        a, b, c = (length / 2 for length in size)
        points = [
            (x-a, y-b, z-c), (x+a, y-b, z-c), (x+a, y+b, z-c), (x-a, y+b, z-c),
            (x-a, y-b, z+c), (x+a, y-b, z+c), (x+a, y+b, z+c), (x-a, y+b, z+c),
        ]
        self.add([turn(point, side) for point in points],
                 [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                  (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], paint)

    def vertical_profile(self, rings, paint, segments=12):
        points = [(r * cos(2*pi*i/segments), r * sin(2*pi*i/segments), z)
                  for z, r in rings for i in range(segments)]
        faces = [tuple(reversed(range(segments)))]
        for j in range(len(rings) - 1):
            for i in range(segments):
                a, b = j * segments + i, j * segments + (i + 1) % segments
                faces.append((a, b, b + segments, a + segments))
        faces.append(tuple(range(len(points) - segments, len(points))))
        self.add(points, faces, paint)

    def export(self):
        mesh = bpy.data.meshes.new("Palsangjeon exterior")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for index in self.smooth_faces:
            mesh.polygons[index].use_smooth = True
        color = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for datum, rgba in zip(color.data, self.colors):
            datum.color = rgba
        material = bpy.data.materials.new("Painted timber, stone and ceramic")
        material.diffuse_color = (0.35, 0.25, 0.16, 1)
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.87
        vertex_color = material.node_tree.nodes.new("ShaderNodeVertexColor")
        vertex_color.layer_name = "Color"
        material.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        obj = bpy.data.objects.new("Boeun Beopjusa Palsangjeon", mesh)
        bpy.context.collection.objects.link(obj)
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        with TemporaryDirectory() as directory:
            raw = Path(directory) / ASSET.name
            bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB",
                                      export_yup=True, export_vertex_color="MATERIAL",
                                      use_selection=True)
            # Quantized attributes are supported by the runtime. Keep the file uncompressed.
            run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(ASSET),
                 "-vp", "14", "-vn", "8", "-kn", "-km"], check=True)


def foundation(model):
    model.box((0, 0, 0.10), (11.88, 11.88, 0.20), "stone")
    model.box((0, 0, 0.55), (11.68, 11.68, 0.90), "stone")
    model.box((0, 0, 1.10), (11.82, 11.82, 0.20), "stone")
    for side in range(4):
        for row in range(2):
            for i in range(6):
                model.box(((i - 2.5) * 1.94, -5.85, 0.39 + row * 0.39),
                          (1.925, 0.075, 0.375), "stone", side)
        for step in range(7):
            # Each block is one tread deep, avoiding coincident faces along the stair sides.
            model.box((0, -7.27 + 0.215 * step, 0.085 * (step + 1)),
                      (1.94, 0.215, 0.17 * (step + 1)), "stone", side)
        for x in (-1.08, 1.08):
            left, right = x - 0.105, x + 0.105
            end, landing = -7.39, -5.88
            cheek = [(left, end, 0), (right, end, 0),
                     (right, landing, 0), (left, landing, 0),
                     (left, end, 0.15), (right, end, 0.15),
                     (right, landing, 1.20), (left, landing, 1.20)]
            model.add([turn(point, side) for point in cheek],
                      [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                       (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "stone")


def timber_stage(model, tier, bottom):
    span, _, eave, _, bays = TIERS[tier]
    half = span / 2
    header = eave - 0.54
    height = header - bottom
    model.box((0, 0, bottom + height / 2), (span - 0.28, span - 0.28, height), "plaster")
    for side in range(4):
        model.box((0, -half, bottom + 0.15), (span, 0.21, 0.28), "wood", side)
        model.box((0, -half, header), (span + 0.25, 0.32, 0.25), "wood", side)
        if tier == 4:
            model.box((0, -half, header + 0.17), (span + 0.33, 0.40, 0.16), "green", side)
        for i in range(bays + 1):
            x = -half + span * i / bays
            if i < bays:  # Each corner post is shared with the adjoining elevation.
                model.box((x, -half, bottom + height/2), (0.29, 0.29, height), "wood", side)
                if tier == 0:
                    model.box((x, -half, bottom + 0.09), (0.42, 0.42, 0.18), "stone", side)
            # Corner bracket arms continue in both directions at shared posts.
            for arm in range(2 + (tier > 0)):
                z = header + 0.12 + arm * 0.115
                model.box((x, -half - 0.17 - arm*0.11, z),
                          (0.22, 0.54 + arm*0.17, 0.115), "green", side)
                model.box((x, -half - 0.30 - arm*0.13, z + 0.065),
                          (0.42, 0.20, 0.075), "jade", side)
        for i in range(bays):
            x = -half + span * (i + 0.5) / bays
            width = span / bays - 0.41
            tall = tier == 0
            panel_height = height * (0.72 if tall else 0.40)
            z = bottom + (0.24 if tall else 0.20) + panel_height / 2
            model.box((x, -half + 0.03, z), (width, 0.14, panel_height), "wood", side)
            model.box((x, -half - 0.05, z + 0.08),
                      (width - 0.15, 0.038, panel_height - 0.31), "screen", side)
            for bar in range(1, 6):
                model.box((x + (bar/6 - 0.5) * (width - 0.15), -half - 0.076, z + 0.08),
                          (0.027, 0.028, panel_height - 0.31), "jade", side)
            for bar in range(1, 3):
                model.box((x, -half - 0.077, z + 0.08 + (bar/3 - 0.5)*(panel_height - 0.31)),
                          (width - 0.15, 0.027, 0.028), "jade", side)
        if tier == 0:
            model.box((0, -half - 0.09, bottom + height * 0.43),
                      (0.10, 0.10, height * 0.76), "wood", side)
            for leaf_x in (-0.13, 0.13):
                model.box((leaf_x, -half - 0.13, bottom + 1.15),
                          (0.055, 0.06, 0.10), "bronze", side)
        if tier == 0 and side == 0:
            model.box((0, -half - 0.25, header - 0.22), (1.38, 0.10, 0.42), "wood", side)
            model.box((0, -half - 0.31, header - 0.22), (1.23, 0.025, 0.29), "screen", side)


def roof(model, tier):
    span, eave_span, z, rise, _ = TIERS[tier]
    outer = eave_span / 2
    inner = TIERS[tier + 1][0] / 2 - 0.12 if tier < 4 else 0.28
    corner_lift = 0.53 - tier * 0.048
    runs = (0, 0.12, 0.30, 0.51, 0.73, 0.89, 1)

    def surface(t, across, offset=0):
        radius = outer + (inner - outer) * t
        height = z + rise * t**1.58 + corner_lift * abs(across)**3.6 * (1 - t)
        return (across * radius, -radius, height + offset)

    for side in range(4):
        segments = 14 if tier == 4 else 18
        points = [turn(surface(t, 2*i/segments-1), side)
                  for t in runs for i in range(segments+1)]
        row = segments + 1
        model.add(points, [(j*row+i, j*row+i+1, (j+1)*row+i+1, (j+1)*row+i)
                           for j in range(len(runs)-1) for i in range(segments)], "tiling", smooth=True)
        # A returning tile lip and soffit follow the same swept eave profile.
        edge = [surface(0, 2*i/segments - 1) for i in range(row)]
        underside = [turn(point, side) for point in edge]
        underside.extend(turn((x, y, h - 0.17), side) for x, y, h in edge)
        underside.extend(turn(((2*i/segments - 1) * span/2, -span/2, z - 0.15), side)
                         for i in range(row))
        for j, paint in enumerate(("rib", "green")):
            model.add(underside[j*row:(j+2)*row],
                      [(i, i+row, i+row+1, i+1) for i in range(segments)], paint)

        # Low-poly roll tiles fan along the slope. Hip caps cover the panel seams.
        rolls = round(eave_span / 0.38)
        for i in range(rolls):
            across = 2*(i+0.5)/rolls - 1
            points = []
            for t in runs:
                radius = outer + (inner - outer) * t
                width = min(0.065, radius / rolls * 0.70)
                points.extend(turn(surface(t, across + dx / radius, h), side)
                              for dx, h in ((-width, 0), (0, 0.069), (width, 0)))
            model.add(points, [(3*j+k, 3*j+k+1, 3*(j+1)+k+1, 3*(j+1)+k)
                               for j in range(len(runs)-1) for k in range(2)], "rib", smooth=True)
        points = []
        for t in runs:
            x, y, height = surface(t, 1)
            points.extend(turn(point, side) for point in
                          ((x - 0.14, y, height + 0.04), (x, y, height + 0.18),
                           (x, y + 0.14, height + 0.04)))
        model.add(points, [(3*j+k, 3*j+k+1, 3*(j+1)+k+1, 3*(j+1)+k)
                           for j in range(len(runs)-1) for k in range(2)], "rib", smooth=True)
        model.box((0, -span / 2 + 0.04, z - 0.285),
                  (span + 0.12, 0.31, 0.30), "green", side)
        rafters = round(span / 0.35)
        for i in range(rafters):
            x = -span / 2 + (i + 0.5) * span / rafters
            model.box((x, -span / 2 - 0.30, z - 0.22),
                      (0.09, 0.66, 0.12), "jade", side)


def finial_stays(model):
    # Four slack stays run from the mast head to projecting hip-end fittings.
    for side in range(4):
        model.box((3.49, -3.49, 18.34), (0.22, 0.22, 0.08), "bronze", side)
        points = []
        steps = 6
        for j in range(steps + 1):
            t = j / steps
            radius = 0.07 + 3.49 * t
            height = 22.56 + (18.37 - 22.56) * t - 2.0 * t * (1 - t)
            for k in range(3):
                angle = 2 * pi * k / 3
                offset = 0.015 * cos(angle)
                points.append(turn((radius + offset, -radius + offset,
                                    height + 0.021 * sin(angle)), side))
        faces = []
        for j in range(steps):
            for k in range(3):
                a = 3 * j + k
                b = 3 * j + (k + 1) % 3
                faces.append((a, b, b + 3, a + 3))
        model.add(points, faces, "bronze", smooth=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    model = Model()
    foundation(model)
    bottom = 1.20
    for tier, (_, _, eave, rise, _) in enumerate(TIERS):
        timber_stage(model, tier, bottom)
        roof(model, tier)
        bottom = eave + rise - 0.10
    model.vertical_profile([(20.15, 0.44), (20.47, 0.44), (20.56, 0.30),
                            (20.78, 0.30), (20.85, 0.21)], "tiling")
    model.vertical_profile([(20.78, 0.14), (22.58, 0.10), (22.70, 0.018)], "bronze")
    for i in range(5):
        z = 21.0 + i * 0.29
        r = 0.27 - i * 0.024
        model.vertical_profile([(z, 0.11), (z + 0.045, r), (z + 0.10, 0.11)], "bronze")
    finial_stays(model)
    model.export()


if __name__ == "__main__":
    main()

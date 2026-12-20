"""Rebuild Yeosu's Sky Tower. Run with blender -b -t 2 -P this_file.py.

Blender Z up, plaza at -Y. The glTF exporter maps it to +Z facing the plaza.
The city and port publish 67 m. Shape and finishes are visual estimates.
"""
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes/yeosu-sky-tower.glb"
SILO = 9.65
SKIRT = -2.5  # Cover the spread of sampled runtime terrain heights.
WHITE, SHADE, SEAM = "cfcec6", "a3a8a7", "727c80"
STEEL, EDGE, DARK = "a5b3b9", "d9dfe2", "333f49"
RED, WINE, LIGHT = "bc2633", "751e30", "e54842"


class Finish:
    """One vertex-painted mesh per physical finish for mobile batching."""

    def __init__(self):
        self.vertices, self.faces, self.tint = [], [], []

    def add(self, pts, faces, color, smooth=False):
        start = len(self.vertices)
        self.vertices.extend(pts)
        for face in faces:
            self.faces.append(tuple(start + i for i in face))
            self.tint.append((color, smooth))

    def box(self, x, y, base, w, d, top, color):
        points = [(x + i*w/2, y + j*d/2, h) for h in (base, top)
                  for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.add(points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                          (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], color)

    def band(self, x, y, z, radius, top, color, n=32, upper=None, cap=False):
        # Separate rim and end faces keep the cylindrical shading continuous.
        ring = [(cos(2*pi*i/n), sin(2*pi*i/n)) for i in range(n)]
        points = [(x + r*a, y + r*b, h)
                  for h, r in ((z, radius), (top, upper or radius)) for a, b in ring]
        self.add(points, [(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)], color, True)
        if cap:
            self.add(points[n:], [range(n)], color)
            self.add(points[:n], [reversed(range(n))], color)

    def build(self, name, rough, metal=0, emission=None):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.vertices, [], self.faces)
        assert not data.validate()
        layer = data.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="CORNER")
        for face, (color, smooth) in zip(data.polygons, self.tint):
            face.use_smooth = smooth
            rgba = [v/255 for v in bytes.fromhex(color)] + [1]
            for index in face.loop_indices:
                layer.data[index].color_srgb = rgba
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        shader = mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Metallic"].default_value = metal
        shader.inputs["Roughness"].default_value = rough
        paint = mat.node_tree.nodes.new("ShaderNodeVertexColor")
        paint.layer_name = layer.name
        mat.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
        if emission:
            shader.inputs["Emission Color"].default_value = (*emission, 1)
            shader.inputs["Emission Strength"].default_value = 1
        data.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(name, data))


wall, metal, red, glass = (Finish() for _ in range(4))


def sweep(part, curve, width, thickness, color):
    """Follow a curved harp line in plan and elevation with a continuous fascia."""
    verts, faces = [], []
    for i, point in enumerate(curve):
        diff = Vector(curve[min(i+1, len(curve)-1)]) - Vector(curve[max(i-1, 0)])
        normal = Vector((-diff.y, diff.x, 0)).normalized()
        verts.extend(Vector(point) + normal * (u*width/2) + Vector((0, 0, v*thickness/2))
                     for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)))
        if i:
            k = i*4
            faces.extend((k-4+j, k-4+(j+1) % 4, k+(j+1) % 4, k+j) for j in range(4))
    k = len(verts)
    faces.extend(((3, 2, 1, 0), (k-4, k-3, k-2, k-1)))
    part.add(verts, faces, color)


def silos():
    for x in (-SILO, SILO):
        wall.band(x, 0, SKIRT, 8.07, .6, SEAM, cap=True)
        wall.band(x, 0, .6, 8, 5.7, SHADE)
        wall.band(x, 0, 5.7, 8, 6.1, SEAM)
        wall.band(x, 0, 6.1, 8, 58.8, WHITE)
        for z in (6.1, 29.1, 55.15):
            wall.band(x, 0, z, 8.04, z+.10, SHADE)
        # Concrete lips, red trim and a glazed lookout wrapping both drums.
        wall.band(x, 0, 58.65, 8, 59.55, SHADE, upper=8.35)
        red.band(x, 0, 59.55, 8.35, 59.9, RED)
        metal.band(x, 0, 59.9, 8.35, 60.45, DARK, upper=7.79)
        glass.band(x, 0, 60.45, 7.79, 64.1, "40606f")
        for i in range(32):
            a = 2*pi*i/32
            metal.box(x+7.8*cos(a), 7.8*sin(a), 60.42, .13, .13, 64.25, STEEL)
        wall.band(x, 0, 64.05, 8.34, 66.22, WHITE, cap=True)
        red.band(x, 0, 66.11, 8.39, 66.34, RED, cap=True)
        metal.band(x, 0, 66.2, 7.90, 66.5, SEAM, cap=True)
        wall.band(x, 0, 66.48, 6.66, 67, WHITE, cap=True)
        # Window strip beside each entry, transoms and exterior kick-plates.
        for i in range(6):
            a = (i-2.5) * pi/16
            def pt(u, z):
                return x + 8.035*sin(u), -8.035*cos(u), z

            a0, a1 = a-pi/32+.007, a+pi/32-.007
            for base, top in ((.68, 3.52), (3.65, 4.94)):
                glass.add([pt(a0, base), pt(a1, base), pt(a1, top), pt(a0, top)],
                          [(0, 1, 2, 3)], "3e5966" if i % 3 else "506877")
            a += pi/32
            metal.box(x+8.05*sin(a), -8.05*cos(a), .59, .12, .12, 5.16, DARK)
    wall.box(0, 0, SKIRT, 10.5, 12.6, 59.77, SHADE)
    metal.box(0, -6.45, .4, 6.5, .45, 59.8, "47616f")
    for x in (-3.3, -1.7, 1.7, 3.3):
        metal.box(x, -6.73, .45, .14, .23, 60, STEEL)
    for i in range(16):
        metal.box(0, -6.73, 5.1+3.5*i, 6.6, .12, 5.24+3.5*i, SEAM)
    for x in (-3.72, 3.72):
        wall.box(x, -6.54, 4.65, .7, .47, 59.07, WHITE)
        red.box(x, -6.79, 4.66, .18, .10, 59.10, RED)
    wall.box(0, 0, 58.95, 16, 13.5, 59.95, WHITE)
    glass.box(0, 0, 59.95, 16, 13.25, 64.4, "354e5c")
    for i in range(-3, 4):
        for side in (-1, 1):
            metal.box(2*i, 6.66*side, 59.92, .12, .12, 64.2, STEEL)
    wall.box(0, 0, 64.1, 16, 13.5, 66.29, WHITE)
    red.box(0, 0, 66.12, 16, 13.56, 66.35, RED)
    wall.box(0, 0, 66.32, 16, 13.3, 66.44, SHADE)


def access():
    # The rear flight enclosure remains open between the red stringers.
    wall.box(-10.3, 8, SKIRT, 7.4, 3.7, 1.2, SEAM)
    for x in (-13.78, -6.82):
        wall.box(x, 8.1, 1, .46, 3.5, 61.0, WINE)
    for i in range(18):
        z = 1.2 + 3.3*i
        end = 3.31 if i % 2 == 0 else -3.31
        wall.box(-10.3, 8.24, z, 7.1, 3.1, z+.17, SHADE)
        slope = [(-10.3-end, 9.63, z+.28), (-10.3+end, 9.63, z+3.58)]
        sweep(wall, slope, .48, .82, RED)
        sweep(metal, [(a, b, h+1.02) for a, b, h in slope], .08, .1, STEEL)
    red.box(-10.3, 8.23, 60.57, 7.54, 3.48, 61.08, RED)
    # Faceted elevator spine on the station side, with glazed end walls.
    wall.box(-17.36, -.38, SKIRT, 2.35, 4.4, 60.05, WINE)
    wall.box(-17.42, -2.56, .45, 2.46, .35, 60.05, RED)
    red.box(-18.34, -2.75, .62, .46, .15, 60.15, RED)
    metal.box(-18.59, -.38, .55, .18, 3.8, 59.55, DARK)
    for j in range(2):
        y = -.38 + (j-.5)*4
        red.box(-18.72, y, .68, .32, .35, 60.04, RED)
    for i in range(18):
        z = 1+i*3.24
        wall.box(-18.73, -.38, z, .23, 4.24, z+.35, RED)
        metal.box(-17.24, -2.77, z+.42, 1.19, .15, z+2.93, DARK)
    wall.box(-17.6, -.38, 59.88, 3.02, 4.6, 60.8, RED)
    # Public doors sit beneath the projecting camellia-coloured soffit.
    metal.box(0, -6.77, SKIRT, 8.25, .78, 4.75, DARK)
    for i in range(6):
        x = (i-2.5)*1.31
        glass.box(x, -7.19, -.23, 1.22, .11, 3.41, "2d4855")
        glass.box(x, -7.19, 3.52, 1.22, .11, 4.35, "465d68")
        metal.box(x, -7.27, -.23, 1.22, .08, .24, STEEL)
        metal.box(x+(.45 if i % 2 == 0 else -.45), -7.33, .87, .06, .08, 1.59, EDGE)
    red.box(0, -8.9, 4.55, 9.45, 5.6, 4.95, RED)
    metal.box(0, -11.68, 4.86, 9.55, .17, 5.05, STEEL)
    for i in range(-3, 4):
        glass.box(i*1.3, -10.6, 4.5, .55, .23, 4.58, "e5d5b4")


def organ():
    # Plan bends around the two silo shoulders. The upper curve dips into
    # the saddle before rising sharply to the eastern end of the harp.
    def profile(t):
        a = (t-.5)*pi*.82
        x = 18.45*sin(a)
        y = -10.92 + 5.56*(2*t-1)**4
        bottom = 8.72 + 4.1*(2*t-1)**2
        top = 21.8 + 13.8*(2*t-.74)**2 + 12.8*t**5 + 6*(1-t)**5
        return x, y, bottom, top

    for i in range(80):
        x, y, lo, hi = profile((i+.5)/80)
        r = .15 + .07*abs(2*i/79-1)
        foot = lo + .35 + (i % 8)*.12
        metal.band(x, y, foot, r, hi, (STEEL, EDGE, "889ca8", "c2cacc")[i % 4], 8)
        # The feet taper into the lower channel.
        metal.band(x, y, lo, r*.58, foot, "677884", 8, upper=r)
    rail = [profile(i/38) for i in range(39)]
    for part, upper, base, width, depth, tone in (
        (metal, True, 0, 1.36, 1.35, STEEL),
        (metal, True, .75, 1.5, .21, EDGE),
        (metal, False, -.47, 1.55, 1.3, DARK),
        (metal, False, .12, 1.65, .25, EDGE),
        (red, False, -1.16, 1.58, .18, LIGHT),
    ):
        sweep(part, [(x, y, (hi if upper else lo)+base) for x, y, lo, hi in rail],
              width, depth, tone)
    for i in range(0, 39, 2):
        x, y, lo, hi = rail[i]
        for h in (lo-.35, hi-.32):
            metal.box(x, (y-4)/2, h-.18, .3, -y-3.8, h+.18, SEAM)
    for i in (0, 38):
        x, y, lo, hi = rail[i]
        metal.band(x, y, lo-.72, .68, hi+.29, STEEL, 12, cap=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    silos()
    access()
    organ()
    wall.build("Silo concrete", .79)
    metal.build("Brushed alloy", .39, .46)
    red.build("Camellia glow", .53, .16, (.73, .028, .024))
    glass.build("Lookout glow", .26, .21, (.34, .27, .18))
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                              export_animations=False, export_vertex_color="ACTIVE")

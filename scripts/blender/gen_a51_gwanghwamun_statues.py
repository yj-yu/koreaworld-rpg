"""
scripts/blender/gen_a51_gwanghwamun_statues.py -- Blender 4.3 Headless Hero Landmark Generator (MIT License)

A51 Jongno-gu Sejong-daero Gwanghwamun Square Twin Monuments:
  1. Seated Bronze King Sejong the Great Statue (37.57295, 126.97687, local lz = -107.6 m)
  2. Standing Bronze Admiral Yi Sun-sin Statue  (37.57102, 126.97695, local lz = +106.6 m)
Anchored at midpoint (37.57198, 126.97691), rotated by ry = +0.029 rad along Sejong-daero.
Zero-JS GLB Hero Asset (`public/models/heroes/gwanghwamun-statues.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["gwanghwamun-statues"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Elevation & Grounding:
  - Midpoint anchor DEM = 37.74 m.
  - King Sejong site DEM = 37.79 m (range 37.70..37.99 m) -> paving DEM +0.127 m, throne starts at +4.38 m.
  - Admiral Yi site DEM  = 38.10 m (range 38.02..38.41 m) -> local plaza deck at y = +0.46 m with -2.50 m granite skirt.
  - Both monuments face South (+Z) down Sejong-daero and stay strictly clear of the east carriageway and west Sejong Center.

Six merged PBR meshes with baked COLOR_0 and no external assets. The armillary
sphere, sundial, water jets and basins are static approximations. The material
names are kept stable for the existing landmark loader and its night transition.

Run from the repository root with Blender and the project Node dependencies:
  blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_a51_gwanghwamun_statues.py
  node tests/gwanghwamun-statues.mjs
"""
import math
import shutil
import subprocess
import tempfile
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
PUBLIC_ID = "models/heroes/gwanghwamun-statues.glb"
OUT_GLB = ROOT / "public" / PUBLIC_ID


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r = ((h >> 16) & 255) / 255.0
    g = ((h >> 8) & 255) / 255.0
    b = (h & 255) / 255.0
    return (
        min(1.0, srgb_to_linear(r) * shade),
        min(1.0, srgb_to_linear(g) * shade),
        min(1.0, srgb_to_linear(b) * shade),
    )


def to_b(lx, ly, lz):
    return (lx, -lz, ly)


# Curated Gwanghwamun Granite, Royal Bronze, Gilt & Fountain Palette
SKIRT_GRANITE   = 0x6c6962  # Deep foundation retaining skirt
GRANITE_MAIN    = 0xd8d3c8  # Pale Korean granite pedestals and dressed stone
GRANITE_LIGHT   = 0xe6e1d6  # Sunlit granite cornices, steps & sculpted rims
GRANITE_MID     = 0xbfb9ad  # Shadowed stone risers, reliefs & fountain basin walls

BRONZE_MAIN     = 0x5c4732  # Royal patinated bronze statue body
BRONZE_LIGHT    = 0x7d6242  # Sun-catching bronze shoulders, robe folds & sword
BRONZE_DARK     = 0x3b2f23  # Deeply recessed armor/robe creases & throne shadow
BRONZE_PATINA   = 0x485146  # Subtle historic verdigris bronze undertone on Turtle Ship & drums

GOLD_MAIN       = 0xc99c3c  # Gilt dragon throne crest, crown & ceremonial plaques
GOLD_BRIGHT     = 0xe4ba55  # Burnished gold highlights on instruments & emblems

WATER_DEEP      = 0x1d475e  # Reflecting fountain pool surface
WATER_JET       = 0xb4d6df  # Stylized sunlit fountain water arcs

DAY_WARM_LED    = 0xe4d5b2  # Warm monument uplight strips by day
DAY_CYAN_LED    = 0x5c94ad  # Subtle fountain basin LED bars by day

SKIRT_Y = -2.50
SEJONG_Z = -107.60
SEJONG_Y = 0.18
YI_Z = 106.60
YI_Y = 0.46


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}
        self.lamp_levels = {}

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        try:
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0); b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0); b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1); t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1); t01 = self._v((x0, y1, z1), r1)
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
        ]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def frustum_box(self, cx, y0, cz, w0, d0, w1, d1, h, hex_c, shade=1.0, cap_top=True, cap_bot=False, wash=None):
        y1 = y0 + h
        hx0, hz0 = w0 * 0.5, d0 * 0.5
        hx1, hz1 = w1 * 0.5, d1 * 0.5
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((cx - hx0, y0, cz - hz0), r0)
        b10 = self._v((cx + hx0, y0, cz - hz0), r0)
        b11 = self._v((cx + hx0, y0, cz + hz0), r0)
        b01 = self._v((cx - hx0, y0, cz + hz0), r0)
        t00 = self._v((cx - hx1, y1, cz - hz1), r1)
        t10 = self._v((cx + hx1, y1, cz - hz1), r1)
        t11 = self._v((cx + hx1, y1, cz + hz1), r1)
        t01 = self._v((cx - hx1, y1, cz + hz1), r1)
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
        ]
        if wash:
            # Leave the back and caps in the shadow-casting stone batch. The
            # three illuminated elevations use the existing lamp batch instead.
            back = faces.pop(1)
            for face in faces:
                wash.stone_course([v.co for v in face], r0, r1)
            faces = [back]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def stone_course(self, corners, low_color, high_color):
        """Subdivide only the lit elevations, and bake a soft throw from below."""
        a, b, c, d = corners
        front = abs(a.y - b.y) < .001
        king = a.y > 0  # Blender negative Y points south in game space.
        count = (18 if king else 8) if front else 4
        lower, upper = [], []
        for i in range(count + 1):
            t = i / count
            for line, p, color in ((lower, a.lerp(b, t), low_color),
                                   (upper, d.lerp(c, t), high_color)):
                v = self._v((p.x, p.z, -p.y), color)
                line.append(v)
                height = max(0, (p.z - (1 if king else 2)) / (3.4 if king else 9))
                lamps = 9 if king else 2
                # The plinth of the admiral has two pools of light at its
                # base. Preserve the change of slope between stone courses.
                falloff = (.143 if king else .40) / (1 + height * 1.51)
                beam = 1 - .57 * (1 - height)**3 * math.cos(lamps * math.tau * t)
                self.lamp_levels[v] = .028 + falloff * beam * (1 if front else .53)
        for i in range(count):
            self.bm.faces.new((lower[i], lower[i+1], upper[i+1], upper[i]))

    def cyl(self, cx, y0, cz, rx0, rz0, rx1, rz1, h, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True, rot=0.0):
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        vb, vt = [], []
        for i in range(segs):
            a = rot + (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            vb.append(self._v((cx + ca * rx0, y0, cz + sa * rz0), r0))
            vt.append(self._v((cx + ca * rx1, y1, cz + sa * rz1), r1))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((vb[j], vb[i], vt[i], vt[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top and rx1 > 1e-4:
            ct = self._v((cx, y1, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ct, vt[j], vt[i])).smooth = False
                except ValueError:
                    pass
        if cap_bot and rx0 > 1e-4:
            cb = self._v((cx, y0, cz), r0)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cb, vb[i], vb[j])).smooth = False
                except ValueError:
                    pass

    def ellipsoid(self, cx, cy, cz, rx, ry, rz, segs, rings, hex_c, shade=1.0, smooth=True):
        c_bot = hex_rgb(hex_c, shade * 0.86)
        c_top = hex_rgb(hex_c, shade * 1.08)
        v_bot = self._v((cx, cy - ry, cz), (*c_bot, 1.0))
        v_top = self._v((cx, cy + ry, cz), (*c_top, 1.0))
        grid = []
        for r in range(1, rings):
            phi = -math.pi * 0.5 + (r / rings) * math.pi
            cp, sp = math.cos(phi), math.sin(phi)
            sh = shade * (0.86 + 0.22 * (sp * 0.5 + 0.5))
            c = hex_rgb(hex_c, sh)
            rgba = (c[0], c[1], c[2], 1.0)
            row = []
            for s in range(segs):
                th = (s / segs) * math.tau
                row.append(self._v((cx + rx * cp * math.cos(th), cy + ry * sp, cz + rz * cp * math.sin(th)), rgba))
            grid.append(row)
        for s in range(segs):
            sn = (s + 1) % segs
            try:
                self.bm.faces.new((v_bot, grid[0][s], grid[0][sn])).smooth = smooth
                self.bm.faces.new((v_top, grid[-1][sn], grid[-1][s])).smooth = smooth
            except ValueError:
                pass
        for r in range(len(grid) - 1):
            for s in range(segs):
                sn = (s + 1) % segs
                try:
                    self.bm.faces.new((grid[r][sn], grid[r][s], grid[r + 1][s], grid[r + 1][sn])).smooth = smooth
                except ValueError:
                    pass

    def tube_path(self, pts, rad, segs, hex_c, shade=1.0, smooth=True, closed=False):
        """Parallel-transport a circular profile without rolling at vertical tangents."""
        points = [Vector(p) for p in pts]
        n = len(pts)
        side = None
        rings = []
        for i, p in enumerate(points):
            before = points[i - 1] if i or closed else p
            after = points[(i + 1) % n] if i + 1 < n or closed else p
            tangent = (after - before).normalized()
            if side is None:
                # Start with the plane normal so closed rings also meet at their seam.
                side = (p - before).cross(after - p) if closed else tangent.orthogonal()
            side = (side - tangent * side.dot(tangent)).normalized()
            cross = tangent.cross(side)
            r = rad[i] if isinstance(rad, (list, tuple)) else rad
            ring = []
            for j in range(segs):
                a = math.tau * j / segs
                offset = side * math.cos(a) + cross * math.sin(a)
                color = hex_rgb(hex_c, shade * (0.96 + 0.1 * offset.y))
                ring.append(self._v(p + offset * r, (*color, 1.0)))
            rings.append(ring)
        self.join_rings(rings, smooth, closed)

    def join_rings(self, rings, smooth=True, closed=False):
        for a, b in zip(rings, rings[1:] + (rings[:1] if closed else [])):
            for i in range(len(a)):
                self.bm.faces.new((a[i - 1], a[i], b[i], b[i - 1])).smooth = smooth
        if not closed:
            self.bm.faces.new(rings[0][::-1])
            self.bm.faces.new(rings[-1])

    def to_object(self, wash=None, row=0):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        color_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        vert_cols = [None] * len(self.bm.verts)
        self.bm.verts.ensure_lookup_table()
        for idx, v in enumerate(self.bm.verts):
            vert_cols[idx] = self.vcols.get(v, (1.0, 1.0, 1.0, 1.0))
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                vi = mesh.loops[li].vertex_index
                color_attr.data[li].color = vert_cols[vi]
        levels = [self.lamp_levels.get(v, 1) for v in self.bm.verts] if self.lamp_levels else None
        self.bm.free()

        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        if self.emissive_rgb and self.emissive_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        if wash:
            # The loader switches off emission in daylight. At night, each loop
            # samples a row in one tiny light ramp at the baked intensity.
            uv = mesh.uv_layers.new(name="Uplight")
            # A golden key from below, steeper side grazing light, and a
            # faint return on the brow. Store all three in the existing UV.
            key = Vector((-.56, -.82, -.35)).normalized()
            fill = Vector((.88, -.22, -.37)).normalized()
            sky = Vector((.17, -.47, .86)).normalized()
            for i, normal in enumerate(mesh.corner_normals):
                index = mesh.loops[i].vertex_index
                tint = 0
                if levels:
                    level = levels[index]
                    if isinstance(level, tuple):
                        level, tint = level
                else:
                    n = normal.vector
                    light = max(0, n.dot(key))
                    rim = max(0, n.dot(fill))
                    ao = max(vert_cols[index][:3]) ** .52
                    bounce = max(0, n.dot(sky))
                    level = min(1, ao * (.026 + .61*light + .36*rim + .135*bounce + .58*light**11))
                uv.data[i].uv = ((round(level*31)+.5)/32, (row+.5-tint)/3)
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = wash
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# Only the overall dimensions and existing anchors are fixed. The profiles, drape,
# portraits, ornament and patina below are original approximations from street views.
# Visual references (no source image data in the model):
# https://en.wikipedia.org/wiki/Statue_of_King_Sejong_(Gwanghwamun)
# https://en.wikipedia.org/wiki/Statue_of_Admiral_Yi_Sun-sin
# https://commons.wikimedia.org/wiki/File:Yi_Sun-sin_statue_and_12.23_Fountain.JPG
# https://commons.wikimedia.org/wiki/File:Nightview_of_the_Gwanghwamun_Square_2024.jpg
ROYAL = 0xd3a05c
GILT = 0xf0c785
OCHRE = 0x9c6a38
PATINA = 0x62645d
EDGE = 0x93856a
SHADE = 0x363b38


class Casting:
    """Author at a local origin in metres, baking into the existing six meshes."""
    def __init__(self, bucket, y, z, scale=1):
        self.bucket = bucket
        self.y = y
        self.z = z
        self.scale = scale

    def point(self, x, y, z):
        return x * self.scale, self.y + y * self.scale, self.z + z * self.scale

    def detail(self, color, centre, radii, shade=1, n=10, m=5):
        self.bucket.ellipsoid(*self.point(*centre), *(v * self.scale for v in radii), n, m, color, shade)

    def line(self, color, pts, radius, shade=1, n=6, loop=False):
        r = [v * self.scale for v in radius] if isinstance(radius, list) else radius * self.scale
        self.bucket.tube_path([self.point(*p) for p in pts], r, n, color, shade, closed=loop)

    def form(self, color, layers, n=16, power=1, folds=0, shade=1):
        """Connect horizontal cross sections with continuous normals and shaded pleats.

        Sections are (height, width radius, depth radius, z, [x, fold amplitude, tone]).
        Power below one squares out the section, e.g. the front plane of the cheeks.
        """
        rings = []
        for y, rx, rz, z, *opts in layers:
            x, amount, tone = opts + [0, 0, 1][len(opts):]
            ring = []
            for i in range(n):
                a = i * math.tau / n
                sx, sz = math.sin(a), math.cos(a)
                dx = math.copysign(abs(sx) ** power, sx)
                dz = math.copysign(abs(sz) ** power, sz)
                wave = math.sin(a * folds + 1.8 * y + 0.76 * math.sin(a * 3 - y)) if folds else 0
                radial = 1 + amount * wave
                # Tint recessed pleats and the back of the casting, even under flat lighting.
                ao = (1 + amount * wave * 2.4) * (0.94 + 0.07 * sz)
                c = hex_rgb(color, shade * tone * ao)
                pos = self.point(x + dx * rx * radial, y, z + dz * rz * radial)
                ring.append(self.bucket._v(pos, (*c, 1)))
            rings.append(ring)
        self.bucket.join_rings(rings)


def portrait(head, royal):
    """Use shared anatomical landmarks with distinct expressions and facial hair."""
    metal, rim, shadow = (ROYAL, GILT, OCHRE) if royal else (PATINA, EDGE, SHADE)
    head.form(metal, [
        (-.47, .11, .17, .10), (-.42, .23, .29, .045), (-.30, .32, .38, .035),
        (-.18, .37, .435, .015), (-.07, .404, .457, 0), (.026, .404, .434, 0),
        (.123, .399, .472, -.008), (.265, .392, .462, -.018), (.42, .32, .38, -.03),
        (.53, .16, .20, -.03)], n=24, power=.82)
    # Nasal root, bridge, bulb, alae and nostrils.
    head.form(metal, [
        (-.183, .038, .041, .47), (-.148, .087, .078, .503), (-.105, .078, .099, .503),
        (.025, .054, .07, .449), (.14, .072, .045, .423)], n=10, shade=1.1)
    for side in (-1, 1):
        def pair(col, path, widths, shade=1, n=6):
            head.line(col, [(x * side, y, z) for x, y, z in path], widths, shade, n)

        head.detail(metal, (.079*side, -.147, .491), (.054, .044, .049), n=8, m=4)
        head.detail(shadow, (.073*side, -.17, .532), (.026, .012, .012), .45, 6, 3)
        pair(metal, [(.37, .051, .03), (.424, .082, .06), (.449, -.008, .082),
                     (.419, -.136, .10), (.37, -.18, .11)], [.06, .057, .053, .051, .038])
        head.detail(shadow, (.423*side, -.027, .109), (.032, .073, .021), .65, 6, 4)
        # Brows descend towards the nasal bridge on the standing figure.
        rise = .022 if royal else -.019
        pair(shadow, [(.044, .082+rise, .458), (.13, .106, .458), (.216, .124, .419),
                      (.286, .119, .363), (.326, .082, .313)], [.013, .034, .032, .023, .007], .78)
        pair(metal, [(.07, .023, .438), (.128, .056, .439), (.199, .055, .405),
                     (.26, .024, .36), (.315, .009, .307)], [.015, .026, .032, .021, .008], 1.17)
        pair(shadow, [(.064, .006, .441), (.117, .021, .442), (.18, .023, .421),
                      (.233, .019, .395), (.277, .013, .347)], [.007, .013, .017, .012, .005], .35, 5)
        pair(metal, [(.076, -.011, .445), (.141, -.019, .445), (.209, -.019, .409),
                     (.276, .008, .355)], [.008, .016, .015, .006], 1.05, 5)
        # Cheek to upper lip transition, moustache and curved ends.
        pair(metal, [(.121, -.143, .445), (.158, -.188, .427), (.203, -.242, .385),
                     (.231, -.297, .32)], [.013, .025, .022, .004], .94)
        pair(shadow, [(.005, -.201, .461), (.068, -.207, .468), (.14, -.239, .429),
                      (.197, -.278, .395), (.228, -.352, .361), (.213, -.415, .345)],
             [.022, .043, .041, .032, .019, .006], .92)
        pair(shadow, [(.35, -.17, .172), (.325, -.32, .173), (.23, -.442, .245), (.124, -.51, .325)],
             [.025, .048, .072, .056], .9)
    head.detail(metal, (0, -.29, .422), (.127, .036, .039), 1.06)
    head.line(shadow, [(-.15, -.251, .415), (-.081, -.268, .451), (0, -.265, .462),
                       (.081, -.268, .451), (.15, -.251, .415)], [.006, .012, .012, .012, .006], .4, 5)
    length = .864 if royal else 1.03
    head.form(shadow, [(-length, .026, .045, .57), (-.744, .11, .086, .519),
                       (-.59, .209, .119, .431), (-.462, .234, .14, .35),
                       (-.387, .175, .109, .37), (-.334, .065, .053, .412)], 18, folds=0)
    for i in range(-3, 4):
        x = i/3
        head.line(metal, [(.123*x, -.389-.048*abs(x), .463-.026*x*x),
                          (.193*x, -.514, .525-.10*x*x), (.16*x, -.652, .569-.07*x*x),
                          (.077*x, -.772, .608-.04*x*x), (.031*x, -length, .585)],
                  [.011, .026, .024, .018, .005], .64+.09*math.sin(i), 5)


def winged_throne(g, y, z):
    """Inset panels, seat, curved arms and open space below the elbows."""
    g.box(0, y, z, 4.10, .11, 3.90, OCHRE)
    g.box(0, y+.11, z+.58, 3.20, .49, 2.64, ROYAL, .79)
    g.box(0, y+.60, z+.58, 3.27, .075, 2.71, GILT)
    for i in (-1.5, -.5, .5, 1.5):
        g.box(i*.78, y+.153, z+1.91, .74, .39, .062, ROYAL, .97, cap_bot=True)
        g.box(i*.78, y+.193, z+1.952, .64, .31, .027, OCHRE, 1.16, cap_bot=True)
        g.ellipsoid(i*.78, y+.35, z+1.976, .188, .134, .031, 8, 3, ROYAL, .79)
    g.box(0, y+.12, z-.77, 3.85, 1.92, 2.16, OCHRE, .83)
    g.box(0, y+1.98, z-.77, 3.94, .17, 2.25, GILT)
    g.box(0, y+2.15, z-1.55, 3.65, 1.39, .33, ROYAL, .82)
    g.box(0, y+3.54, z-1.55, 3.92, .13, .48, GILT, cap_bot=True)
    chair = Casting(g, y, z)
    for s in (-1, 1):
        g.box(s*1.828, y+.12, z-.36, .41, 3.18, 2.85, ROYAL, .85)
        for cy, h in ((.27, 1.63), (2.28, .88)):
            for i in range(3):
                g.box(s*2.045, y+cy, z-1.24+i*.88, .057, h, .795, OCHRE, 1.14, cap_bot=True)
                g.box(s*2.08, y+cy+.055, z-1.24+i*.88, .035, h-.11, .685, ROYAL, .89, cap_bot=True)
            g.box(s*1.832, y+cy, z+1.079, .321, h, .060, OCHRE, cap_bot=True)
        for cy in (2.03, 3.27):
            g.box(s*1.827, y+cy, z-.32, .533, .129, 3.042, GILT, cap_bot=True)
        # Swept ridges and curled finials at the forward end of the armrests.
        chair.line(ROYAL, [(s*1.84, 3.55, -1.64), (s*1.84, 3.45, -.42),
                           (s*1.84, 3.45, .85), (s*1.84, 3.62, 1.297),
                           (s*1.84, 3.728, 1.486)], [.14, .101, .14, .185, .112], n=9)
        for d in (-1, 1):
            chair.line(GILT, [(s*1.84+d*.075, 3.63, 1.38), (s*1.84+d*.168, 3.741, 1.19),
                              (s*1.84+d*.155, 3.839, 1.088)], [.037, .054, .016])
            chair.detail(OCHRE, (s*1.84+d*.132, 3.676, 1.339), (.051, .058, .046), .68, 7, 3)


def royal_lap(king):
    """One continuous robe surface slung between the raised knees, down to the shoes."""
    g = king.bucket
    previous = []
    # In each row, the two Gaussians tension the cloth where it lands on the legs.
    for y, z, half, drop, bulge, tone in [
            (2.80, .23, 1.09, .13, .05, .70), (2.62, .74, 1.21, .17, .03, .78),
            (2.49, 1.22, 1.29, .26, .047, .89), (2.36, 1.556, 1.31, .44, .13, 1.08),
            (2.19, 1.663, 1.32, .45, .16, 1.06), (1.90, 1.699, 1.35, .39, .129, .97),
            (1.55, 1.705, 1.39, .29, .13, 1), (1.14, 1.72, 1.42, .19, .136, .93),
            (.84, 1.752, 1.47, .093, .15, .78), (.804, 1.729, 1.463, .079, .14, 1.03),
            (.797, 1.651, 1.444, .057, .14, .50)]:
        row = []
        for j in range(37):
            t = (j-18)/18
            knee = math.exp(-((abs(t)-.62)/.266)**2)
            wave = math.sin(14*t+1.6*y) + .37*math.sin(28*t-2.1*y) + .51*math.cos(8*abs(t)+6*y)
            back = abs(t)**7
            pos = king.point(half*t, y + drop*knee + .032*wave - .14*back,
                             z + bulge*knee + .053*wave - .743*back)
            ao = tone * (.82 + .18*knee + .136*wave - .155*back)
            row.append(g._v(pos, (*hex_rgb(ROYAL, ao), 1)))
        if previous:
            for i in range(1, len(row)):
                g.bm.faces.new((row[i-1], row[i], previous[i], previous[i-1])).smooth = True
        previous = row


def book_and_hands(king):
    """An open, tilted volume with a visible spine, leaves and supporting fingers."""
    g = king.bucket
    for s in (-1, 1):
        def cover(u, v, h):
            return king.point(1.146 + s*u + .044*v, 3.193 + h + u*.36 - v*.145, 1.62 + v)
        for u, d, h, thick, color, tone in [(.636, .448, 0, .054, OCHRE, .9),
                                        (.593, .405, .054, .097, GILT, .95),
                                        (.586, .399, .151, .023, GILT, 1.21)]:
            a, b, c, e = [cover(x, v, h) for x, v in [(0, d), (u, d), (u, -d), (0, -d)]]
            at, bt, ct, et = [cover(x, v, h+thick) for x, v in [(0, d), (u, d), (u, -d), (0, -d)]]
            # Both faces are visible to the camera at street level and from above.
            for face in [(at, bt, ct, et), (a, e, c, b), (a, b, bt, at), (b, c, ct, bt), (c, e, et, ct)]:
                g.quad(*(face if s>0 else face[::-1]), color, tone)
    king.line(OCHRE, [(1.125, 3.257, 1.175), (1.163, 3.124, 2.073)], .059, .94, 8)
    king.detail(ROYAL, (1.145, 3.145, 1.627), (.23, .129, .291))
    for i in range(4):
        x = 1.039+i*.098
        king.line(ROYAL, [(x, 3.104, 1.699), (x+.026, 3.068, 1.96),
                          (x+.072, 3.094, 2.088), (x+.089, 3.17+.04*i, 2.09)],
                  [.06, .055, .047, .027], 1.08)
    king.line(ROYAL, [(1.01, 3.159, 1.554), (.862, 3.26, 1.624), (.806, 3.324, 1.766)],
              [.099, .069, .055], 1.1)
    # Open right hand with palm turned up, splayed thumb and gently curled fingers.
    king.line(ROYAL, [(-1.343, 3.968, 1.334), (-1.474, 4.10, 1.606),
                     (-1.566, 4.14, 1.719)], [.197, .142, .138], 1.1, 10)
    king.detail(ROYAL, (-1.641, 4.167, 1.836), (.229, .116, .253), 1.09, 12, 6)
    for i, length in enumerate((.246, .319, .354, .317)):
        x = -1.817+.1*i
        y = 4.173+.014*i
        z = 1.943+.027*i
        king.line(ROYAL, [(x, y, z), (x-.062, y+.039, z+.112),
                          (x-.119, y+.138, z+.75*length), (x-.16, y+.207, z+length),
                          (x-.167, y+.211, z+length+.014)],
                  [.067, .055, .049, .038, .018], 1.08, 7)
    king.line(ROYAL, [(-1.493, 4.171, 1.745), (-1.373, 4.234, 1.855),
                      (-1.329, 4.327, 1.935), (-1.295, 4.415, 1.948)],
              [.098, .084, .067, .042], 1.13, 8)


def king_figure(g, y, z):
    winged_throne(g, y, z)
    king = Casting(g, y, z)
    for s in (-1, 1):
        king.form(OCHRE, [(.657, .275, .49, 1.55, .856*s), (.75, .29, .475, 1.59, .856*s),
                           (.86, .261, .439, 1.555, .856*s), (.972, .216, .31, 1.41, .856*s)], power=.75)
        king.form(ROYAL, [(.688, .411, .86, .54, 1.139*s, .05, .66),
                          (1.23, .376, .964, .61, 1.135*s, .081, .82),
                          (2.08, .388, 1.064, .55, 1.14*s, .105, .92),
                          (2.449, .327, .891, .64, .997*s, .044, 1.03),
                          (2.752, .223, .62, .67, .822*s)], n=20, folds=5)
    royal_lap(king)
    king.form(ROYAL, [(2.09, 1.21, .9, .03, 0, .08, .59), (2.60, 1.041, .857, .078, 0, .082, .79),
                      (2.962, 1.01, .784, 0, 0, .026, .77), (3.27, 1.037, .817, -.051, 0, .037, .89),
                      (3.79, 1.11, .868, -.079, 0, .029, 1), (4.119, 1.189, .810, -.106, 0, .018, 1.03),
                      (4.368, 1.027, .683, -.12, 0, .036, 1.05), (4.60, .625, .50, -.07),
                      (4.69, .34, .396, -.064)], n=32, folds=8)
    king.form(OCHRE, [(2.766, 1.119, .924, .03), (2.964, 1.097, .905, .03)], n=24)
    for j in range(-5, 6):
        a = .241*j
        king.detail(GILT, (1.111*math.sin(a), 2.87, .035+.917*math.cos(a)),
                    (.107, .077, .063), .92, 6, 3)
    for s in (-1, 1):
        king.line(GILT, [(.341*s, 4.616, .277), (.411*s, 4.491, .467),
                         (.253*s, 4.225, .719), (.047*s, 4.081, .772)], [.067, .071, .052, .031])
        lift = 1 if s < 0 else 0
        # Split upper sleeve and bell cuff. The latter hangs under the wrist.
        king.form(ROYAL, [(2.31, .268, .37, .122, 1.31*s, .061, .67),
                          (2.63, .39, .612, .171, 1.352*s, .089, .71),
                          (3.218, .445, .697, .14, 1.312*s, .119, .93),
                          (3.855, .452, .678, -.018, 1.224*s, .072, 1),
                          (4.172, .389, .575, -.081, 1.135*s, .035, 1.1),
                          (4.374, .231, .411, -.077, .962*s)], n=20, folds=6)
        king.form(ROYAL, [(2.208+.448*lift, .146, .337, .637, 1.246*s, .082, .72),
                          (2.405+.424*lift, .31, .54, .718, 1.30*s, .13, .85),
                          (2.827+.313*lift, .401, .71, .703, 1.317*s, .112, .89),
                          (3.188+.436*lift, .371, .716, .724, 1.324*s, .094, .96),
                          (3.397+.472*lift, .301, .574, .82, 1.343*s, .079, 1.12),
                          (3.484+.617*lift, .108, .364, .939, 1.345*s)], n=20, folds=6)
        if lift:
            king.line(ROYAL, [(-1.354, 3.432, .632), (-1.346, 3.669, 1.097), (-1.396, 3.904, 1.414),
                              (-1.416, 4.026, 1.531)], [.334, .355, .309, .248], 1.02, 16)
            for i in range(3):
                king.line(ROYAL, [(-1.67, 3.777-i*.196, 1.136-i*.108),
                                  (-1.573, 3.549-i*.19, 1.195-i*.108), (-1.341, 3.386-i*.19, 1.286-i*.108),
                                  (-1.089, 3.436-i*.17, 1.175-i*.108)], [.014, .041, .053, .014], .89)
        cy = 3.154 + .852*lift
        cx = (1.308+.105*lift)*s
        king.detail(OCHRE, (cx, cy, 1.329+.167*lift), (.273, .251, .106), .73, 8, 4)
        king.line(GILT, [(cx+.251*math.cos(a), cy+.221*math.sin(a), 1.37+.166*lift+.035*math.sin(a))
                         for a in (math.tau*j/16 for j in range(16))], .039, n=5, loop=True)
    # Raised roundel, concentric piping and curling relief on the chest.
    king.detail(OCHRE, (0, 3.656, .765), (.585, .58, .123), 1.43, 20, 6)
    for r in (.564, .507):
        king.line(GILT, [(r*math.cos(i*math.tau/24), 3.656+r*math.sin(i*math.tau/24), .812)
                        for i in range(24)], .019, .76, n=4, loop=True)
    # A low, curled relief under the collar. The contours hug the convex
    # roundel, keeping the chased lines visible without casting thick hoops.
    def chase(points, width):
        king.line(ROYAL, [(u, 3.656+v, .772+.123*math.sqrt(max(0, 1-(u*u+v*v)/.338)))
                         for u, v in points], width, 1.11, 4)
    chase([(.32, .062), (.204, -.008), (.081, .039), (-.074, -.143), (-.174, -.157),
           (-.263, -.091), (-.239, .032), (-.103, .13), (.073, .177), (.182, .257),
           (.146, .37), (.008, .418), (-.177, .378), (-.346, .219), (-.414, .033),
           (-.354, -.211), (-.163, -.356), (.114, -.376), (.304, -.274), (.388, -.11),
           (.304, -.14), (.218, -.251), (.093, -.231), (-.01, -.243)],
          [.011, .043, .033, .046, .037, .052, .042, .038, .043, .051, .045,
           .034, .036, .035, .042, .036, .033, .043, .033, .022, .031, .027, .021, .011])
    for side in (-1, 1):
        chase([(side*u, v) for u, v in ((.112, .287), (.179, .179), (.302, .233), (.355, .14),
                                         (.287, .095), (.268, .157))],
              [.018, .029, .019, .023, .017, .009])
        chase([(side*u, v) for u, v in ((.065, -.11), (.119, -.214), (.18, -.18))],
              [.018, .019, .007])
    king.detail(GILT, (.135, 3.73, .888), (.038, .036, .036), .9, 6, 4)
    king.detail(ROYAL, (0, 4.642, -.027), (.348, .391, .369), .85)
    portrait(Casting(g, y+5.125, z+.028, .959), True)
    # Layered cap with the two high, swept wing lobes of the ikseongwan.
    king.form(ROYAL, [(5.322, .423, .489, .011), (5.374, .458, .536, 0),
                     (5.615, .43, .498, -.022), (5.761, .395, .472, -.098),
                     (5.889, .278, .361, -.162), (5.938, .14, .188, -.166)], n=24)
    king.form(OCHRE, [(5.342, .462, .531, .009), (5.406, .463, .541, .009)], n=24)
    king.form(GILT, [(5.4, .465, .543, .009), (5.425, .46, .541, .009)], n=24)
    for s in (-1, 1):
        king.form(ROYAL, [(5.495, .119, .111, -.422, .18*s), (5.731, .21, .186, -.425, .242*s),
                          (6.027, .178, .121, -.316, .257*s), (6.17, .091, .068, -.231, .218*s),
                          (6.20, .038, .036, -.19, .167*s)], n=12, power=.8)
    book_and_hands(king)


def admiral_coat(a):
    """Wind catches the back and the two uneven, overlapping front panels."""
    a.form(PATINA, [(.24, 1.113, .385, -.633, .12, .151, .57), (.434, 1.143, .446, -.608, .136, .128, .8),
                    (1.32, 1.016, .437, -.456, .084, .139, .93), (2.36, .824, .421, -.481, .03, .171),
                    (3.27, .731, .33, -.41, 0, .121), (4.26, .963, .41, -.332, 0, .118),
                    (4.68, .913, .317, -.306, 0, .10), (4.801, .601, .219, -.24, 0, .053)],
           n=32, folds=8)
    a.form(SHADE, [(.404, .98, .512, -.053, 0, .113, .89), (.631, .999, .566, .021, .018, .126),
                   (1.128, .961, .576, .037, .058, .104), (1.82, .92, .618, .025, 0, .082), (2.89, .692, .50, .03),
                   (3.302, .623, .523, .035)], n=32, folds=8)
    for side in (-1, 1):
        previous = []
        edge = []
        hem = []
        # The cloth spirals out from the tied sash. Leave the feet and boot tips clear.
        for j in range(12):
            v = j/11
            row = []
            for i in range(17):
                u = i/16
                t = 1.985*u + .459*(1-v)**2 - .118 + .193*side
                wave = math.sin(19*u + v*1.65 + side) + .37*math.sin(37*u - 1.53*v)
                fall = .462 + .257*(1-u) + .128*side + .213*math.cos(3.52*u) + .057*wave
                # Swept back hem on the side of the trailing leg.
                y = max(.239, fall) * (1-v) + 3.262*v
                w = 1.128 - .478*v**1.6 + .065*wave
                d = .802 - .256*v*v + .068*wave
                x = side * math.sin(t)*w + .069*(1-v) - .081*side*(1-v)
                z = math.cos(t)*d + .013 - .09*side
                if i==0:
                    edge.append((x, y, z))
                if j==0:
                    hem.append((x, y, z))
                shade = (.979+.169*wave) * (.73 if i==1 or j==1 else 1)
                row.append(a.bucket._v(a.point(x, y, z), (*hex_rgb(PATINA, shade), 1)))
            if previous:
                for k in range(1, len(row)):
                    face = (previous[k-1], previous[k], row[k], row[k-1])
                    a.bucket.bm.faces.new(face if side>0 else face[::-1]).smooth = True
            previous = row
        a.line(EDGE, edge, .033, .73, 5)
        a.line(PATINA, hem, .042, .78, 5)
        # Curving panels turn from the waist towards the side of the knee.
        prev = None
        for j in range(8):
            v = j/7
            row = []
            for i in range(9):
                t = i/8
                ang = .092 + 1.089*t + .473*(1-v)**2
                x = side*math.sin(ang)*(1.087-.31*v)
                y = 3.026*v + (1.337+.718*(1-t)**1.8)*(1-v)
                z = math.cos(ang)*(.932-.24*v) + .065 - side*.07
                ao = .59 if i in (0, 8) or j==0 else .97
                row.append(a.bucket._v(a.point(x, y, z), (*hex_rgb(PATINA, ao), 1)))
                if i%2==1 and 0<j<7:
                    a.detail(EDGE, (x, y, z), (.039, .041, .045), .86, 6, 3)
            if prev:
                for k in range(1, len(row)):
                    face = (prev[k-1], prev[k], row[k], row[k-1])
                    a.bucket.bm.faces.new(face if side>0 else face[::-1]).smooth = True
            prev = row
    # Knot and the two tails of the sash.
    for side in (-1, 1):
        a.line(PATINA, [(0, 3.11, .66), (.253*side, 2.72, .718), (.373*side, 2.34, .73),
                        (.478*side, 2.063, .722), (.471*side, 1.835, .727)],
               [.09, .069, .05, .048, .068], 1.29)


def admiral_arms(a):
    # Bends at the elbow leave an actual opening between the left arm and the waist.
    a.line(PATINA, [(-.863, 4.44, .017), (-1.089, 4.066, .056), (-1.207, 3.646, .183),
                   (-1.212, 3.526, .357), (-1.057, 3.369, .495), (-.959, 3.254, .597)],
           [.315, .269, .241, .203, .195, .157], .9, 12)
    a.line(PATINA, [(.863, 4.44, .03), (1.079, 4.18, .046), (1.429, 3.834, .045),
                   (1.445, 3.735, .099), (1.331, 3.467, .218), (1.041, 3.268, .362), (.781, 3.224, .38)],
           [.321, .271, .207, .202, .194, .172, .12], .94, 12)
    for s in (-1, 1):
        # Layered scalloped shoulders over the sleeve with raised rows of bosses.
        for j in range(3):
            x = s*(1.079-.104*j)
            y = 4.028+.19*j
            a.form(PATINA, [(y, .346, .411, .042, x, 0, .72),
                            (y+.05, .357, .423, .043, x, 0, 1.23),
                            (y+.246, .292, .341, .025, x-s*.083, 0, .94),
                            (y+.293, .274, .329, .02, x-s*.123)], n=14, power=.81)
            for k in range(3):
                t = .69*k
                a.detail(EDGE, (x+s*.325*math.sin(t), y+.099, .037+.406*math.cos(t)),
                         (.039, .041, .035), .86, 6, 3)
        a.line(EDGE, [(.35*s, 4.599, .238), (.672*s, 4.656, .311),
                     (.901*s, 4.619, .392), (1.073*s, 4.535, .42)],
               [.044, .073, .057, .023], .75)
    # Both hands are modelled with curled knuckles, thumbs and the exposed wrist.
    a.detail(PATINA, (-.953, 3.223, .605), (.17, .222, .161), 1.1)
    for j in range(4):
        y = 3.36-j*.089
        a.line(PATINA, [(-1.071, y, .636), (-1.04, y, .758), (-.931, y-.017, .777),
                       (-.843, y-.028, .706)], [.051, .058, .049, .033], 1.18)
    a.line(EDGE, [(-.879, 3.394, .56), (-.796, 3.364, .611), (-.802, 3.246, .717)],
           [.067, .073, .05], .84)
    a.detail(PATINA, (.758, 3.187, .378), (.166, .192, .148), 1.05)
    for j in range(4):
        x = .696+j*.069
        a.line(PATINA, [(x, 3.219, .463), (x-.045, 3.107, .521), (x-.066, 2.988+j*.018, .487)],
               [.051, .049, .03], 1.24)
    a.line(PATINA, [(.758, 3.316, .434), (.666, 3.292, .534), (.572, 3.213, .535)],
           [.078, .057, .04], 1.16)


def standing_figure(g, y, z):
    a = Casting(g, y, z)
    a.form(SHADE, [(0, 1.55, 1.362, 0), (.078, 1.526, 1.315, 0),
                   (.133, 1.44, 1.247, 0), (.224, 1.424, 1.207, 0)], power=.55)
    for s in (-1, 1):
        x = .491*s
        f = .375-.152*s
        a.form(PATINA, [(.21, .297, .521, f, x, 0, .65), (.305, .307, .514, f, x),
                        (.402, .291, .45, f-.038, x), (.494, .24, .306, f-.161, x),
                        (.87, .251, .29, f-.221, x), (1.38, .286, .34, f-.251, x)], power=.682)
    admiral_coat(a)
    a.form(PATINA, [(2.993, .761, .588, .046), (3.22, .726, .555, .042), (3.67, .842, .64, .021),
                    (4.049, .929, .683, .013), (4.367, .965, .617, 0),
                    (4.608, .772, .482, -.062), (4.774, .364, .335, -.062)], power=.823, n=22)
    for j in range(4):
        w = .794+.056*j
        d = .619+.033*j
        v = 3.395+.213*j
        a.form(PATINA, [(v, w, d, .051, 0, 0, .67), (v+.045, w+.004, d+.015, .051, 0, 0, 1.159),
                       (v+.203, w+.024, d+.019, .033, 0, 0, .89)], power=.823, n=22)
        for k in range(-4, 5):
            s = k*.273
            a.detail(EDGE, (w*math.copysign(abs(math.sin(s))**.823, s),
                           v+.111, .064+d*math.cos(s)**.823), (.028, .03, .031), .86, 6, 3)
    a.form(SHADE, [(3.029, .816, .646, .03), (3.098, .818, .674, .03), (3.307, .791, .652, .038),
                   (3.368, .777, .626, .03)], power=.773)
    for i in range(-5, 6):
        t = .28*i
        a.detail(EDGE, (.814*math.sin(t), 3.191, .05+.671*math.cos(t)), (.119, .069, .049), .705, 8, 4)
    a.detail(PATINA, (0, 3.19, .731), (.137, .131, .056), 1.04)
    a.detail(EDGE, (0, 3.19, .788), (.079, .072, .032))
    admiral_arms(a)
    for s in (-1, 1):
        a.line(EDGE, [(.34*s, 4.751, .23), (.463*s, 4.593, .43), (.271*s, 4.358, .631),
                     (0, 4.209, .747)], [.068, .082, .07, .04], .79)
        a.form(SHADE, [(4.577, .159, .34, -.04, .365*s, 0, .79),
                       (4.705, .218, .395, -.046, .349*s), (4.941, .163, .399, -.053, .341*s),
                       (5.297, .102, .314, -.04, .32*s)], n=12)
    a.detail(PATINA, (0, 4.783, -.063), (.306, .376, .342), .78)
    portrait(Casting(g, y+5.142, z+.086, .812), False)
    # Crested cap, arched brow rim and narrow seams.
    a.form(PATINA, [(5.293, .456, .515, .027), (5.348, .539, .597, .055),
                    (5.399, .451, .528, .041), (5.63, .411, .447, .008),
                    (5.79, .306, .371, 0), (5.926, .109, .139, 0)], n=24)
    a.form(EDGE, [(5.327, .539, .606, .053), (5.361, .542, .604, .055)], n=24, shade=.78)
    for j in range(8):
        t = j*math.pi*.25
        a.line(EDGE, [(rx*math.sin(t), h, cz+rz*math.cos(t))
                     for rx, rz, h, cz in [(.463, .531, 5.392, .041), (.421, .456, 5.625, .008),
                                       (.31, .381, 5.793, 0), (.122, .145, 5.923, 0)]],
               [.023, .021, .018, .013], .75, 5)
    a.form(EDGE, [(5.874, .139, .146, 0), (6.037, .098, .099, 0),
                 (6.123, .069, .069, 0), (6.257, .047, .047, 0)], n=10, shade=.75)
    a.form(PATINA, [(6.122, .119, .109, -.01), (6.207, .134, .128, -.024),
                    (6.333, .089, .078, -.021), (6.5, .026, .029, .027)], n=14, folds=4)


# Hand-drawn inscription paths on a 10 by 10 grid. Each digit pair is one
# (column, row) of the vertical Hanja inscription.
INSCRIPTIONS = {
    "忠": "1215858212 4046 1709 36384878 4657 7789",
    "武": "1131 0282 505466788988 2343 2327 1525 1518 0847 7181",
    "公": "3104 6184 4418 1877 5689",
    "李": "1181 4043 4104 4184 256545 454939 0787",
    "舜": "8011 1223 4243 8263 05048485 352607 25452608 1727 6585 7579 5668 5888",
    "臣": "81111888 4143 13737616 4648",
    "將": "111535 3039 0636 1609 6152836475 6273 4595 757969 5667",
    "軍": "03018183 2373 2427777424 2575 4049 0888",
    "像": "3104 2329 5133 518163 3435858434 5365 6536 56584939 6638 7657 6789",
}


def lettering(stone, text, x, y, z, size, pitch, slope, vertical=False):
    color = 0x705538 if vertical else 0x322e2a
    for j, letter in enumerate(text):
        offset = pitch*(j-(len(text)-1)*.5)
        cx, cy = (x, y-offset) if vertical else (x+offset, y)
        cz = z - (cy-y)*slope
        for stroke in INSCRIPTIONS[letter].split():
            pts = [((int(i)-4.5)*size*.1, (4.5-int(k))*size*.1)
                   for i, k in zip(stroke[::2], stroke[1::2])]
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                length = math.hypot(x1-x0, y1-y0)
                if length == 0:
                    continue
                weight = size*(.041 if vertical else .052)
                dx, dy = weight*(x1-x0)/length, weight*(y1-y0)/length
                def project(u, v):
                    return cx+u, cy+v, cz-v*slope
                stone.quad(project(x0+dy-dx*.44, y0-dx-dy*.44), project(x1+dy+dx*.44, y1-dx+dy*.44),
                           project(x1-dy+dx*.44, y1+dx+dy*.44), project(x0-dy-dx*.44, y0+dx-dy*.44), color)


# Photographic references for the inset face, dotted vowels, dark instrument
# plinths and recessed lamps. Profiles are approximate and authored in metres.
# https://www.theseoulguide.com/statue-of-king-sejong-the-great/
# https://commons.wikimedia.org/wiki/File:King_sejong_the_great_gwanghwamun_square_police-859145.jpg
# https://commons.wikimedia.org/wiki/File:Gatekeeper_Patrol_(수문장_순라의식)_-_panoramio_-_골뱅이_(1).jpg
def royal_inscription(stone, y, z):
    """Draw 세종대왕 in the early Hangul style on the stone itself, without a font."""
    black = (*hex_rgb(0x262323), 1)
    # Coordinates are relative to the centre of each character, in hundredths
    # of the glyph height. Both large circles in 왕 have hollow counters.
    def point(u, v):
        h = v * .0085
        return stone._v((cx + u*.0085, y + h, z - h*.06), black)

    def oval(u, v, rx=8, ry=8, hollow=False):
        count = 14 if hollow else 8
        def ring(r):
            return [point(u+(rx-r)*math.cos(math.tau*i/count),
                          v+(ry-r)*math.sin(math.tau*i/count)) for i in range(count)]
        outer = ring(0)
        if hollow:
            inner = ring(9)
            for i in range(count):
                stone.bm.faces.new((outer[i-1], outer[i], inner[i], inner[i-1]))
        else:
            stone.bm.faces.new(outer)

    def bar(u, v, x, h):
        a = math.atan2(h-v, x-u) + math.pi*.5
        stone.bm.faces.new([point(i+4.8*math.cos(t), j+4.8*math.sin(t))
                            for i, j, start in ((u, v, a), (x, h, a+math.pi))
                            for t in (start, start+math.pi/3, start+2*math.pi/3, start+math.pi)])

    for letter, cx in zip("세종대왕", (-1.6935, -.5645, .5645, 1.6935)):
        if letter == '세':
            bar(-46, -25, -22, 22)
            bar(-22, 22, 0, -25)
            oval(7, 2)
            bar(21, 31, 21, -31)
            bar(40, 31, 40, -31)
        elif letter == '종':
            bar(-35, 41, 35, 41)
            bar(-33, 11, 0, 32)
            bar(0, 32, 33, 11)
            oval(0, 11, 7, 6)
            bar(-43, -1, 43, -1)
            bar(0, -11, 0, -15)
            oval(0, -33, 22, 19, True)
        elif letter == '대':
            bar(-40, 22, -3, 22)
            bar(-35, 22, -35, -23)
            bar(-35, -23, -3, -23)
            bar(14, 31, 14, -30)
            oval(28, 0)
            bar(42, 31, 42, -30)
        else:
            oval(-27, 30, 21, 18, True)
            oval(-27, 6, 7, 6)
            bar(-49, -5, -2, -5)
            bar(15, 42, 15, -9)
            oval(33, 18)
            bar(0, -13, 0, -17)
            oval(0, -35, 22, 19, True)


def plaza_height(x):
    # Local fit to the paved surface DEM + .127, at the measured break in
    # gradient near world x=-100. Used only by the lamps and buried sockets.
    return .187 - (x+.7)*(.02 if x < -.7 else .01)


def sejong_base(stone, light, y, z):
    """Three stone courses and a splayed, recessed central inscription bay."""
    # At grade the two wings come together at a shallow sill. The shoulder
    # stones turn into the inset as they climb. Front, flanks and corners share
    # positions and have individual shading and night falloff.
    front = z+2.88
    foot, bay_start, crown = y+.29, y+1.25, y+3.32

    shoe = y+.13

    def profile(h, lip=False):
        t = (h-foot)/(crown-foot)
        half = 5.90-1.22*t
        a = 2.23+1.41*t
        face = z + 4.42-1.42*t
        b = z - 7.0 + 1.23*t
        if h == shoe:
            half, face, b = 5.715, z+4.235, z-6.815
        inner = front - .06*(h-y-2.27) if lip else face
        return [(-half, face), (-a, face), (-a+.115, inner), (a-.115, inner),
                (a, face), (half, face), (half, b), (-half, b), (-half, face)]

    def row(h0, h1, tone, lip=False, sill=False, seam=False):
        low, high = profile(h0, lip), profile(h1, lip or sill)
        for i, divisions in enumerate((3, 1, 6, 1, 3, 6, 1, 6)):
            # The unlit back shares the granite material with the buried skirt.
            m = stone if i == 6 else light
            wall = i in (5, 7)
            recess = i in (1, 3) and lip
            # Sample the row of flush lamps only on the shoe and
            # the foot. Above this the individual cones blend into one wash.
            footlight = h0 <= foot
            count = 1 if seam or sill else divisions
            if footlight:
                count = (3, 1, 8, 1, 3, 6, 1, 6)[i]
            panel = i == 2 and lip
            # The middle four monumental blocks have plumb joints. No joint
            # crosses a letter. This bay spans the two upper stone courses.
            if panel and h0 > bay_start:
                continue
            if panel and h0 == bay_start:
                top, top_h = profile(crown, True), crown
            else:
                top, top_h = high, h1

            def vertex(corners, h, u, shade):
                (x0, z0), (x1, z1) = corners[i:i+2]
                x, wz = x0 + u*(x1-x0), z0 + u*(z1-z0)
                if panel and count > 1 and 0 < u < 1:
                    x = (u*count-3)*1.129
                # Penumbra under the overhang and at the inner corners.
                if panel:
                    shade *= 1.05 - .22*(2*u-1)**6
                if recess:
                    shade *= .43 if u == (1 if i == 1 else 0) else .79
                v = m._v((x, h, wz), (*hex_rgb(0xd8d3ca, shade*tone), 1))
                if m is light:
                    ht = max(0, (h-foot)/(crown-foot))
                    # V moves from the stone row toward the existing amber
                    # row. Interpolation is baked into the Sejong masonry UVs
                    # only. The shared 32x3 texture and lamp colour stay fixed.
                    pulse = math.cos(math.tau*((wz-z+7)/1.88 if wall else x/1.2))
                    base = .21+.64*(1-ht)**1.6
                    wash = base + .14*pulse*math.exp(-8*ht)
                    if panel:
                        wash = .45 - .10*(2*u-1)**4 - .13*ht
                    if wall:
                        wash *= .95
                    if recess or seam:
                        wash *= .60
                    if h == shoe:
                        wash *= .32
                    m.lamp_levels[v] = (wash, .86-.64*ht)
                return v

            for j in range(count):
                lo, hi = j/count, (j+1)/count
                shade = .96 if footlight else .963 + .037*math.cos(i*1.76+j*3.2+h0*6.3)
                # Thin, flush grout. The slab and joint use common coordinates,
                # including at grazing angles. No floating decals or z fighting.
                span = count*1.129 if panel else max(.2, math.dist(low[i], low[i+1]))
                w = .016/span if j and not footlight else 0
                for a, b, c in ((lo, lo+w, .32), (lo+w, hi, shade)):
                    if b <= a:
                        continue
                    m.bm.faces.new((vertex(low, h0, a, c*.90), vertex(low, h0, b, c*.90),
                                    vertex(top, top_h, b, c), vertex(top, top_h, a, c)))

    # Grounded shoe with an undercut. The plaza is continuous between this
    # foundation and the three separate instrument plinths.
    stone.box(0, SKIRT_Y, z-1.29, 11.43, y+.13-SKIRT_Y, 11.05, SKIRT_GRANITE, .84, cap_top=False)
    row(shoe, foot, .68)
    row(foot, y+.71, .84)
    row(y+.71, y+.77, .66, sill=True)
    row(y+.77, y+1.23, .87, lip=True)
    row(y+1.23, bay_start, .35, lip=True, seam=True)
    row(bay_start, y+2.30, .95, lip=True)
    row(y+2.30, y+2.32, .32, lip=True, seam=True)
    row(y+2.32, crown, .96, lip=True)
    stone.frustum_box(0, crown, z-1.385, 9.36, 8.77, 9.065, 8.47, .19, GRANITE_MAIN, .91, cap_bot=True)
    # Seat base and dark joints between the granite blocks.
    centre = z-.80
    stone.frustum_box(0, y+3.51, centre, 5.75, 5.26, 5.75, 5.26, .585, GRANITE_MID, .77, wash=light)
    for k in range(-2, 3):
        stone.box(k*.96, y+3.512, centre+2.63, .019, .58, .018, SKIRT_GRANITE, .66)
    stone.box(0, y+4.095, centre, 5.86, .105, 5.35, GRANITE_MAIN, .9)
    royal_inscription(stone, y+2.27, front+.016)
    for k in range(-4, 5):
        x = k*1.2
        light.bm.faces.new([light._v((x+.112*math.sin(a), plaza_height(x)+.016, z+5.53+.112*math.cos(a)),
                                     (*hex_rgb(DAY_WARM_LED, .72), 1))
                            for a in (i*math.tau/8 for i in range(8))])



def admiral_base(stone, light, y, z):
    # Flat squared stonework with a concave return down to the lower terrace.
    stone.box(0, y+.36, z+1, 8.6, .68, 12.4, GRANITE_MAIN)
    stone.box(0, y+1.04, z+.3, 6.8, .58, 7.6, GRANITE_MID)
    for i, (d, d1) in enumerate(((5.415, 4.425), (4.425, 4.042), (4.042, 3.876))):
        stone.frustum_box(0, y+1.62+i*.39, z+(d-3.876)*.25, 4.05, d, 4.05, d1,
                          .39, GRANITE_MAIN, wash=light)
    for j in range(12):
        w = 4.05-.036*j
        h = y+2.79+.613*j
        stone.frustum_box(0, h, z, w, w-.174, w-.036, w-.21, .597, GRANITE_MAIN, .974+.014*math.cos(j*4), wash=light)
        stone.box(0, h+.597, z, w-.062, .016, w-.236, GRANITE_MID)
    stone.box(0, y+10.146, z, 3.407, .244, 3.22, GRANITE_LIGHT)
    stone.box(0, y+10.39, z, 3.176, .11, 3.10, GRANITE_MID)
    lettering(stone, "忠武公李舜臣將軍像", 0, y+6.876, z+1.851, .448, .535, .0294, True)
    for s in (-1, 1):
        light.box(s*2.305, y+1.619, z, .111, .053, 3.45, DAY_WARM_LED)
        light.box(s*1.448, y+1.619, z+3.514, .679, .053, .11, DAY_WARM_LED)
        light.box(s*1.368, y+10.148, z+1.652, .554, .056, .091, DAY_WARM_LED)


def instrument_metal(bucket, x, y, z, profile, facings=16):
    """Spin a section including its inside wall, from the outer foot to the well."""
    rings = []
    for r, h, tint, shade in profile:
        color = (*hex_rgb(tint, shade), 1)
        rings.append([bucket._v((x+r*math.sin(i*math.tau/facings), y+h,
                                 z+r*math.cos(i*math.tau/facings)), color) for i in range(facings)])
    bucket.join_rings(rings)


def instruments(stone, bronze, gold, z):
    # Viewed north: dial on the left, celestial rings on the right.
    # https://www.theseoulguide.com/wp-content/uploads/2013/09/king_sejong_and_gwanghwamun_gate_on_gwanghwamun_square_in_seoul.jpg
    # Preserve the existing three socket locations. Dimensions and detail of
    # the displays approximate the photos. The instruments are static.
    def plinth(x, z, w):
        y = plaza_height(x)
        stone.box(x, y-.19, z, w-.12, .265, w-.12, 0x282522, .75, cap_top=False)
        stone.frustum_box(x, y+.075, z, w-.12, w-.12, w, w, .091, 0x413d37, cap_top=False)
        stone.box(x, y+.166, z, w, .112, w, 0x252622, cap_top=False)
        stone.frustum_box(x, y+.278, z, w, w, w-.035, w-.035, .019, 0x46433d)
        return y + .297

    # Angbuilgu. A raised, hollow bowl with four curved legs, a lip that
    # stands proud of the casting and a shadow pointer inside it.
    x, cx = -3.7, 3.7
    y = plinth(x, z, 1.58)
    for s in (-1, 1):
        bronze.box(x+s*.426, y, z, .114, .058, .94, BRONZE_LIGHT)
        for t in (-1, 1):
            bronze.tube_path([(x+s*r, y+h, z+t*r) for r, h in
                              ((.427, .04), (.437, .141), (.409, .262), (.439, .424), (.481, .625))],
                             [.057, .037, .050, .043, .065], 5, 0xac7f49)
    instrument_metal(bronze, x, y, z, [
        (.074, .091, BRONZE_DARK, .65), (.28, .14, BRONZE_MAIN, .95), (.431, .26, 0x93683a, 1),
        (.536, .44, 0xa6733e, 1), (.55, .576, 0x926437, .77), (.749, .594, BRONZE_MAIN, 1),
        (.75, .637, 0xd2a663, 1.16), (.521, .637, BRONZE_LIGHT, 1.12), (.461, .403, BRONZE_MAIN, .84),
        (.312, .249, 0x93683a, .82), (.09, .146, BRONZE_MAIN, .77)])
    gold.tube_path([(x, y+.227, z+.302), (x, y+.61, z-.148)], [.039, .011], 5, GOLD_MAIN)

    # Cheugugi. Split stone block, drip lip and two bronze collars on an open
    # barrel. Its rim stays below the inscription at pedestrian eye height.
    gz = z+.40
    y = plinth(0, gz, 1.36)
    stone.box(0, y, gz, .58, .422, .58, 0xb2aea4, .95, cap_top=False)
    stone.frustum_box(0, y+.422, gz, .58, .58, .531, .531, .042, GRANITE_MAIN)
    instrument_metal(bronze, 0, y+.46, gz, [
        (.191, 0, BRONZE_DARK, 1), (.194, .07, 0xb49259, 1), (.176, .081, 0x967243, .78),
        (.176, .403, BRONZE_LIGHT, 1), (.189, .416, 0xb7975f, 1), (.189, .45, BRONZE_MAIN, 1),
        (.177, .46, 0x926734, 1), (.177, .544, 0x9b7848, .95), (.191, .557, GOLD_MAIN, .95),
        (.19, .58, GOLD_BRIGHT, 1), (.152, .58, BRONZE_LIGHT, 1), (.152, .084, BRONZE_DARK, .42)], 12)

    # Honcheoneui. Inclined concentric hoops, a central globe and four
    # supports that leave the lower hemisphere visible at street level.
    y = plinth(cx, z, 1.75)
    cy = y+.966
    for s in (-1, 1):
        bronze.box(cx+s*.55, y, z, .143, .053, 1.23, BRONZE_LIGHT)
        for t in (-1, 1):
            bronze.tube_path([(cx+s*r, y+h, z+t*r) for r, h in
                              ((.55, .04), (.59, .206), (.536, .58), (.556, .94))],
                             [.061, .038, .051, .068], 5, 0x916731)
    for radius, tilt, bearing, thickness, col in [
            (.797, 0, 0, .057, 0xd2a663), (.711, 90, 0, .037, 0x957142),
            (.703, 90, 90, .031, BRONZE_LIGHT), (.565, 38, 22, .028, GOLD_MAIN),
            (.47, 65, -39, .027, 0xb8945b)]:
        t, a = math.radians(tilt), math.radians(bearing)
        u = Vector((math.cos(a), 0, math.sin(a)))
        v = Vector((-math.sin(a)*math.cos(t), math.sin(t), math.cos(a)*math.cos(t)))
        points = [Vector((cx, cy, z)) + radius*(math.cos(p)*u+math.sin(p)*v)
                  for p in (math.tau*k/20 for k in range(20))]
        bronze.tube_path(points, thickness, 4, col, closed=True)
    bronze.tube_path([(cx, cy-.426, z+.544), (cx, cy+.426, z-.544)], .023, 5, BRONZE_MAIN)
    gold.ellipsoid(cx, cy, z, .155, .155, .155, 10, 5, 0xcc9655)



def bronze_patina(gold):
    """Bake the open-sky fraction of the casting before joining the admiral.

    This gives deep folds and the space underneath the book enough contrast
    under flat mobile lighting. Only the regular vertex colour is exported.
    """
    from mathutils.bvhtree import BVHTree
    bm = gold.bm
    bm.normal_update()
    tree = BVHTree.FromBMesh(bm)
    directions = []
    for i in range(48):
        h, a = (i+.5)/24-1, i*math.pi*(3-math.sqrt(5))
        r = math.sqrt(1-h*h)
        directions.append(Vector((r*math.cos(a), r*math.sin(a), h)))
    for vertex in bm.verts:
        normal = vertex.normal
        origin = vertex.co + normal*.006
        total = occlusion = 0
        for direction in directions:
            weight = normal.dot(direction)
            if weight <= 0:
                continue
            total += weight
            distance = tree.ray_cast(origin, direction, 1.4)[3]
            if distance is not None:
                occlusion += weight*(1-distance/1.4)**.7
        shade = 1 - .155*round(4*occlusion/max(total, .001))
        r, g, b, _ = gold.vcols[vertex]
        gold.vcols[vertex] = (r*shade, g*shade, b*shade, 1)



def build_king_sejong(granite, bronze, gold, em_warm):
    """
    Seated Bronze King Sejong the Great Monument at (0, SEJONG_Y, SEJONG_Z), facing South (+Z).
    Total height above plaza = 10.4 m (4.2 m tiered Korean granite pedestal + 6.2 m seated bronze statue).
    Includes front Joseon scientific instruments terrace: Honcheoneui, Cheugugi, Angbuilgu.
    """
    zc = SEJONG_Z
    yb = SEJONG_Y

    sejong_base(granite, em_warm, yb, zc)
    king_figure(gold, yb + 4.20, zc - 0.85)
    bronze_patina(gold)
    instruments(granite, bronze, gold, zc+7.20)


def build_admiral_yi(granite, bronze, gold, water, em_warm, em_cyan):
    """
    Standing Bronze Admiral Yi Sun-sin Monument at (0, YI_Y, YI_Z), facing South (+Z).
    Total height above plaza = 17.0 m (10.5 m squared Korean granite pillar & tiered base + 6.5 m bronze Admiral).
    Includes Turtle Ship (Geobukseon), twin Joseon war drums, and the 12.23 Fountain.
    """
    zc = YI_Z
    yb = YI_Y

    # Deep -2.50 m granite retaining skirt & broad stepped fountain plaza (16.4 m x 22.0 m)
    granite.box(0.0, SKIRT_Y, zc + 1.8, 16.4, yb - SKIRT_Y + 0.14, 22.0, SKIRT_GRANITE, 0.94, cap_top=True)
    granite.box(0.0, yb + 0.14, zc + 1.6, 15.6, 0.22, 20.8, GRANITE_MAIN, 1.00, cap_top=True)

    # Reflecting Fountain Pool Coping & Mirror Water Basin wrapping the South/East/West apron
    granite.box(0.0, yb + 0.36, zc + 10.7, 14.8, 0.42, 0.95, GRANITE_LIGHT, 1.04, cap_top=True)
    for sx in (-1.0, 1.0):
        granite.box(sx * 7.05, yb + 0.36, zc + 2.4, 0.90, 0.42, 17.4, GRANITE_LIGHT, 1.03, cap_top=True)
    granite.box(0.0, yb + 0.36, zc - 6.0, 14.8, 0.42, 0.95, GRANITE_LIGHT, 1.03, cap_top=True)
    # Recessed calm reflecting water surface
    water.box(0.0, yb + 0.36, zc + 2.4, 13.2, 0.28, 15.8, WATER_DEEP, 1.00, cap_top=True)

    # Irregular fine jets around the side of the island, still a single water draw.
    for sx in (-1.0, 1.0):
        for i in range(18):
            dz = zc - 2.28 + .659*i
            x = sx*(5.147 + .427*math.sin(1.72*i))
            h = 1.36 + .525*math.sin(.539*i) + .341*math.cos(2.3*i)
            for j in (-1, 1):
                dx = sx*.179*j
                water.tube_path([(x, yb+.631, dz), (x+dx*.3, yb+.637+h*.43, dz+.058*j),
                                 (x+dx*.71, yb+.627+h*.79, dz+.089*j),
                                 (x+dx, yb+.619+h*(1+j*.084), dz+.123*j)],
                                [.036, .022, .034, .011], 4, WATER_JET, .916+j*.147)
        em_cyan.box(sx * 5.85, yb + 0.65, zc + 3.2, 0.22, 0.06, 12.6, DAY_CYAN_LED, 1.04, cap_top=True)
    em_cyan.box(0.0, yb + 0.65, zc + 9.45, 11.4, 0.06, 0.22, DAY_CYAN_LED, 1.04, cap_top=True)

    admiral_base(granite, em_warm, yb, zc)

    # Standing bronze on the stone cap.
    ys = yb + 10.50
    standing_figure(bronze, ys, zc)
    bronze.cyl(-0.96, ys + 0.35, zc + 0.58, 0.09, 0.09, 0.07, 0.07, 2.75, 6, BRONZE_LIGHT, 1.10)
    gold.cyl(-0.96, ys + 2.86, zc + 0.58, 0.22, 0.14, 0.22, 0.14, 0.12, 6, GOLD_BRIGHT, 1.10)
    gold.cyl(-0.96, ys + 3.12, zc + 0.58, 0.11, 0.11, 0.11, 0.11, 0.36, 6, GOLD_MAIN, 1.06)

    # Base sculptures, Bronze Turtle Ship (Geobukseon) + Twin Joseon War Drums (Jeongo)
    zt_ship = zc + 5.45
    granite.box(0.0, yb + 1.04, zt_ship, 2.35, 0.58, 4.15, GRANITE_LIGHT, 1.04, cap_top=True)
    bronze.frustum_box(0.0, yb + 1.62, zt_ship, 1.55, 3.20, 1.88, 3.60, 0.62, BRONZE_PATINA, 1.02, cap_top=True)
    bronze.ellipsoid(0.0, yb + 2.26, zt_ship, 0.96, 0.58, 1.75, 10, 4, BRONZE_PATINA, 1.06)
    bronze.tube_path([(0.0, yb + 2.10, zt_ship + 1.60), (0.0, yb + 2.55, zt_ship + 2.05), (0.0, yb + 2.48, zt_ship + 2.32)],
                     [0.24, 0.22, 0.16], 6, BRONZE_LIGHT, 1.08)
    gold.ellipsoid(0.0, yb + 2.52, zt_ship + 2.32, 0.18, 0.16, 0.22, 6, 3, GOLD_MAIN, 1.08)
    for sx in (-1.0, 1.0):
        for oz in (-0.9, -0.3, 0.3, 0.9):
            bronze.box(sx * 1.12, yb + 1.80, zt_ship + oz, 0.55, 0.07, 0.09, BRONZE_DARK, 0.98, cap_top=True)

    for sx in (-1.0, 1.0):
        dx = sx * 3.35
        dz = zc + 2.65
        granite.box(dx, yb + 1.04, dz, 1.35, 0.35, 1.35, GRANITE_MAIN, 1.02, cap_top=True)
        bronze.box(dx, yb + 1.39, dz, 0.28, 0.85, 0.82, BRONZE_DARK, 0.96, cap_top=True)
        drum_pts = [(dx - 0.45, yb + 2.35, dz), (dx, yb + 2.35, dz), (dx + 0.45, yb + 2.35, dz)]
        bronze.tube_path(drum_pts, [0.46, 0.56, 0.46], 8, BRONZE_PATINA, 1.05)
        gold.ellipsoid(dx, yb + 2.35, dz, 0.48, 0.44, 0.44, 6, 3, GOLD_MAIN, 1.04)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite = BucketBuilder("Granite_Pedestal_Pool",     roughness=0.78, metallic=0.04)
    bronze  = BucketBuilder("Bronze_Statues_Sculptures", roughness=0.44, metallic=0.33,
                            emissive_rgb=(1, 1, 1), emissive_strength=2.125)
    gold    = BucketBuilder("Gold_Gilt_Relief",          roughness=0.39, metallic=0.39,
                            emissive_rgb=(1, 1, 1), emissive_strength=1.875)
    water   = BucketBuilder("Fountain_Water_Pool",       roughness=0.12, metallic=0.56)
    em_warm = BucketBuilder("Night_Glow_Warm_Uplights",  roughness=0.78, metallic=0.04,
                            emissive_rgb=(1, 1, 1), emissive_strength=2.15)
    em_cyan = BucketBuilder("Night_Glow_Fountain_Cyan",  roughness=0.18, metallic=0.08,
                            emissive_rgb=(0.32, 0.80, 1.00), emissive_strength=1.80)

    build_king_sejong(granite, bronze, gold, em_warm)
    build_admiral_yi(granite, bronze, gold, water, em_warm, em_cyan)

    # One sRGB ramp per finish (aged metal, gilding, stone) in one embedded PNG.
    wash = bpy.data.images.new("Uplight", width=32, height=3, alpha=False)
    palette = []
    # Cooler highlights on the ridges. Leave the neutral stone row and
    # the amber spill at the foot of the inscription on their old exposure.
    for row, tint in enumerate(((1, .865, .62), (1, .808, .49), (1, .944, .844))):
        for i in range(32):
            t = i / 31
            value = t ** (.69 if row == 0 else .72 if row == 1 else .55)
            glint = .59 * (1 - (1-t)**2) if row < 2 else 0
            palette.extend([(c + glint * (1-c)) * value for c in tint] + [1])
    wash.pixels[:] = palette
    wash.pack()
    objs = [granite.to_object(), bronze.to_object(wash, 0), gold.to_object(wash, 1),
            water.to_object(), em_warm.to_object(wash, 2), em_cyan.to_object()]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[gwanghwamun-statues] Built {len(objs)} meshes, {total_tris} tris:")
    for o in objs:
        print(f"  - {o.name}: {len(o.data.polygons)} tris, {len(o.data.vertices)} verts")

    # Compress before marking because meshopt may move or re-index vertices.
    with tempfile.TemporaryDirectory() as temp:
        raw = Path(temp) / "gwanghwamun-statues.glb"
        bpy.ops.export_scene.gltf(
            filepath=str(raw),
            export_format="GLB",
            export_yup=True,
            export_apply=True,
            export_normals=True,
            export_attributes=True,
            export_materials="EXPORT",
            export_texcoords=True,
            export_tangents=False,
            export_lights=False,
            export_cameras=False,
            export_animations=False,
        )
        subprocess.run(["node", "scripts/compress-heroes.mjs", raw], cwd=ROOT, check=True)
        subprocess.run(["node", "scripts/watermark-assets.mjs", "--file", raw, "--id", PUBLIC_ID],
                       cwd=ROOT, check=True)
        OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(raw, OUT_GLB)
    size = OUT_GLB.stat().st_size
    print(f"[gwanghwamun-statues] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()

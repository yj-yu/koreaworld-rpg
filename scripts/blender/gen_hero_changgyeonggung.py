"""
scripts/blender/gen_hero_changgyeonggung.py, headless Blender generator (MIT License)

Changgyeonggung royal axis (창경궁 홍화문, 옥천교, 명정문, 조정, 명정전), Waryong-dong, Jongno-gu.
Output: public/models/heroes/changgyeonggung.glb

Local frame: metres, +Z faces east along the axis, +X north (landmarks-meta ry 1.6388).
  Honghwamun      centre ( 0.45,  65.3)   Myeongjeongmun  centre (-0.9,  9.4)
  Okcheongyo      z 33 to 45              Myeongjeongjeon centre (-0.4, -65.3)

What is known, and from where
  - Honghwamun: rebuilt 1616, two storeys, 3 x 2 bays (13.35 x 6.48 m), hipped roof (ujingak) on
    both storeys, multi-bracket (dapo) eaves, three pairs of board doors on the middle column row
    with a red spindle screen (hongsal) above, plastered ridges with chwidu, dragon heads and
    figures, a stair on the north side, board shutters above.
    (Encyclopedia of Korean Culture E0064520, dapsa.kr 2250)
  - Myeongjeongjeon: rebuilt 1616, single storey, 5 x 3 bays (18.03 x 9.64 m), hip and gable roof,
    two terraces about 2.5 m high, brick dado under the lattice at the front ends and the sides, no
    stone railing. (Encyclopedia of Korean Culture E0055322)
  - Myeongjeongmun: 3 x 2 bays, hip and gable roof, dapo eaves, hongsal above the doors, corridors
    on both sides (dapsa.kr 2250).
  - Okcheongyo: 1484, two arches, deck in three lanes, pierced stone railings (dapsa.kr 2250).
  - Eave outlines, ridge, column and bracket heights of the two 1616 buildings and the bridge rails
    follow the Korea Heritage Service models shipped in public/models/khs, which replace these parts
    at close range, so the change of model stays quiet.
Estimates: every size of Myeongjeongmun and its south corridor stub, bracket and rafter counts, stone
coursing, colours, paving pattern, stream bed. Rank stones are uninscribed.

Constraints kept for the runtime (src/surface-highlights.js royalTablets): the whole-model corner
(-13.575, -7.4, -74.5285) and the largest z 73.6 fix the quantisation frame, and the dark boards of
Myeongjeongmun (z 13.705) and Myeongjeongjeon (z -59.41) receive their lettering by position. The
Honghwamun board sits where the real one hangs and has modelled strokes (弘化門, right to left).
The walkway follows the walking platforms in src/landmarks/palace-grounds.js.

4 meshes, 4 draw calls, no textures, vertex colours only:
  Stone_Granite, Timber_Dancheong, Roof_Giwa, Night_Emissive (warm at night only).

Usage (repository root):
  python scripts/blender/gen_hero_changgyeonggung.py [-- output.glb]   (needs node_modules/.bin/gltfpack)
"""
import json
import math
import os
import random
import sys
from pathlib import Path
from subprocess import run
import bpy
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_output import export_hero

ROOT = Path(__file__).resolve().parents[2]

MIN_X, MIN_Y, MIN_Z, MAX_Z = -13.575, -7.4, -74.5285, 73.6


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    return tuple(min(1.0, srgb_to_linear(((h >> s) & 255) / 255.0) * shade) for s in (16, 8, 0))


# Three.js local (lx, ly, lz) -> Blender (x, y, z) so export_yup=True yields exact (lx, ly, lz)
def to_b(lx, ly, lz):
    return (lx, -lz, ly)


# Weathered palette. The runtime paint pass reads hue: stone stays nearly neutral, beams clearly green.
STONE, STONE_LT, STONE_DK, JOINT = 0x9c978b, 0xaba69a, 0x7d796f, 0x524f48
PAVE, PATH, BED = 0x8b877d, 0x9c978c, 0x50574f
RED, RED_DK, RED_WALL, BOARD = 0x743126, 0x552019, 0x9a4b3f, 0x642820
GREEN, TEAL, LEAF, PINK, BLUE = 0x4a7d67, 0x24493f, 0x6d9a83, 0xb98672, 0x4b7a7b
OCHRE, INK, WHITE = 0xa98650, 0x191816, 0xd9d3c2
LATTICE, WOOD, HANJI, BRICK = 0x8d6d49, 0x7a6142, 0xd3c6a8, 0xb1a899
TILE, TILE_DK, PLASTER, FIGURE, BRONZE = 0x5a5c5c, 0x37393b, 0xa7a297, 0x43423f, 0x2f3230
# Lamp strips are paint coloured by day, only their glow shows after dark.
EM_WARM, EM_WINDOW = 0x3d6b58, 0xd3c199
rnd = random.Random(1616)


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def add_quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def add_tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_bottom=False, cap_top=True):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        self.add_quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        self.add_quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.92)
        self.add_quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.88)
        self.add_quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.94)
        if cap_top:
            self.add_quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.05)
        if cap_bottom:
            self.add_quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True):
        """8-vertex shared box for compact decorative posts, mullions, rafters & brackets."""
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.03)
        r0 = (c0[0], c0[1], c0[2], 1.0)
        r1 = (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0); b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0); b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1); t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1); t01 = self._v((x0, y1, z1), r1)
        faces = [(b01, b11, t11, t01), (b10, b00, t00, t10), (b00, b01, t01, t00), (b11, b10, t10, t11)]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        for vs in faces:
            try:
                self.bm.faces.new(vs)
            except ValueError:
                pass

    def cylinder(self, cx, y0, cz, r0, r1, h, segs, hex_c, shade=1.0, cap_top=False, cap_bot=False):
        y1 = y0 + h
        c = hex_rgb(hex_c, shade)
        b_ring, t_ring = [], []
        for i in range(segs):
            a = (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            s = 0.90 + 0.12 * abs(ca)
            rc = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
            b_ring.append(self._v((cx + ca * r0, y0, cz + sa * r0), rc))
            t_ring.append(self._v((cx + ca * r1, y1, cz + sa * r1), rc))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                f = self.bm.faces.new((b_ring[j], b_ring[i], t_ring[i], t_ring[j]))
                f.smooth = True
            except ValueError:
                pass
        if cap_top:
            tc = (min(1.0, c[0] * 1.04), min(1.0, c[1] * 1.04), min(1.0, c[2] * 1.04), 1.0)
            ct = self._v((cx, y1, cz), tc)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ct, t_ring[j], t_ring[i]))
                except ValueError:
                    pass
        if cap_bot:
            bc = (c[0] * 0.78, c[1] * 0.78, c[2] * 0.78, 1.0)
            cb = self._v((cx, y0, cz), bc)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cb, b_ring[i], b_ring[j]))
                except ValueError:
                    pass

    def quad(self, pts, cols, smooth=False):
        """Quad or triangle with one colour, or one (hex, shade) per corner."""
        if isinstance(cols, tuple) and not isinstance(cols[0], tuple):
            cols = [cols] * len(pts)
        vs = [self._v(p, (*hex_rgb(*c), 1.0)) for p, c in zip(pts, cols)]
        f = self.bm.faces.new(vs)
        f.smooth = smooth

    def strip(self, a, b, ca, cb):
        """Smooth strip between two point rows, separate from its neighbours. Collapsed ends give triangles."""
        def row(pts, cs):
            return [self._v(p, (*hex_rgb(*c), 1.0)) for p, c in zip(pts, cs)]
        ra, rb = row(a, ca), row(b, cb)
        for i in range(len(a) - 1):
            for tri, pts in (((ra[i], rb[i], rb[i + 1]), (a[i], b[i], b[i + 1])),
                             ((ra[i], rb[i + 1], ra[i + 1]), (a[i], b[i + 1], a[i + 1]))):
                if min(math.dist(pts[0], pts[1]), math.dist(pts[1], pts[2]), math.dist(pts[0], pts[2])) < 1e-3:
                    continue
                self.bm.faces.new(tri).smooth = True

    def slab(self, x0, x1, y0, y1, z0, z1, hex_c, shade=1.0, faces='fbrlt'):
        """Box with only the named faces: f +Z, b -Z, r +X, l -X, t top, u under."""
        q = {
            'f': (((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), 1.0),
            'b': (((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)), .93),
            'r': (((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)), .95),
            'l': (((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)), .9),
            't': (((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)), 1.04),
            'u': (((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), .72)}
        for f in faces:
            pts, s = q[f]
            self.quad(pts, (hex_c, shade * s))

    def ridge(self, pts, half_w, h, hex_c, cap=None, ends=True):
        """Standing plaster ridge along a path: two faces and a tile cap."""
        n = len(pts)
        L, R = [], []
        for i, p in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
            dx, dz = b[0] - a[0], b[2] - a[2]
            m = math.hypot(dx, dz) or 1.0
            nx, nz = -dz / m * half_w, dx / m * half_w
            L.append((p[0] + nx, p[1], p[2] + nz))
            R.append((p[0] - nx, p[1], p[2] - nz))
        up = lambda p: (p[0], p[1] + h, p[2])
        cap = cap or hex_c
        for i in range(n - 1):
            self.quad((L[i], L[i + 1], up(L[i + 1]), up(L[i])), (hex_c, .94))
            self.quad((R[i + 1], R[i], up(R[i]), up(R[i + 1])), (hex_c, 1.0))
            self.quad((up(L[i]), up(L[i + 1]), up(R[i + 1]), up(R[i])), (cap, .95))
        if ends:
            self.quad((R[0], L[0], up(L[0]), up(R[0])), (hex_c, .9))
            self.quad((L[-1], R[-1], up(R[-1]), up(L[-1])), (hex_c, .9))

    def spike(self, x, y, z, r, h, hex_c, lean=(0, 0)):
        """Three sided figure, a silhouette for roof beasts and post caps."""
        tip = (x + lean[0], y + h, z + lean[1])
        c = [(x + r * math.cos(a), y, z + r * math.sin(a)) for a in (0.5, 2.6, 4.7)]
        for i in range(3):
            self.quad((c[(i + 1) % 3], c[i], tip), (hex_c, .85 + .15 * i))

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.verts.ensure_lookup_table()
        cols = [self.vcols.get(v, (0.5, 0.5, 0.5, 1.0)) for v in self.bm.verts]
        self.bm.to_mesh(mesh)
        self.bm.free()

        col_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for vi, rgba in enumerate(cols):
            col_attr.data[vi].color = rgba
        mesh.color_attributes.active_color = col_attr

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        if self.emissive_rgb is not None:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


class Side:
    """One face of a rectangular ring. a runs to the right seen from outside, d outward."""
    def __init__(self, cx, cz, turn):
        self.cx, self.cz, self.turn = cx, cz, turn

    def __call__(self, a, d, y):
        x, z = ((a, d), (d, -a), (-a, -d), (-d, a))[self.turn]
        return (self.cx + x, y, self.cz + z)


def ring(cx, cz):
    return [Side(cx, cz, t) for t in range(4)]


def span(n, a0, a1):
    return [a0 + (a1 - a0) * i / n for i in range(n + 1)]


class Roof:
    """Curved tiled roof. The hips meet because both faces share one height profile and one corner lift.

    A, B: eave half sizes along x and z. At: half length at the top. Bt: 0 for a ridge, or the half
    depth of the storey standing on a lower roof. ta: share of the slope at which the end face stops
    (1 for a hipped roof, less for a hip and gable roof).
    """
    def __init__(self, cx, cz, A, B, At, Bt, ta, ye, yt, lift, pull=.22, bow=.3):
        self.__dict__.update(locals())

    def half(self, turn, t):
        a = self.A + (self.At - self.A) * min(1, t / self.ta)
        b = self.B + (self.Bt - self.B) * t
        return (b, a) if turn % 2 else (a, b)

    def end(self, turn, x):
        x = abs(x)
        if turn % 2:
            return max(0, min(self.ta, (self.B - x) / (self.B - self.Bt)))
        return 1 if x <= self.At + 1e-6 else max(0, self.ta * (self.A - x) / (self.A - self.At))

    def level(self, t):
        return self.ye + (self.yt - self.ye) * ((1 - self.bow) * t + self.bow * t * t)

    def at(self, turn, x, t, dy=0.0, out=0.0):
        along, d = self.half(turn, t)
        c = min(1, abs(x) / along) if along > 1e-6 else 1
        d -= self.pull * (1 - c * c) * (1 - t) ** 2
        y = self.level(t) + self.lift * c ** 2.4 * (1 - t) ** 1.6
        return Side(self.cx, self.cz, turn)(x, d + out, y + dy)

    def tiles(self, roof, pitch, segs):
        """Folded tile field: every second edge is a cover tile roll standing above the pan tiles."""
        for turn in range(4):
            along = self.half(turn, 0)[0]
            n = int(along / (pitch / 2))
            xs = [i * pitch / 2 for i in range(-n, n + 1)]
            marks = {round(x, 5): (i % 2) for i, x in zip(range(-n, n + 1), xs)}
            extra = [-along, along] + ([-self.At, self.At] if turn % 2 == 0 and self.ta < 1 else [])
            for e in extra:
                xs = [x for x in xs if abs(x - e) > pitch * .2] + [e]
            xs.sort()
            for x0, x1 in zip(xs, xs[1:]):
                t0, t1 = self.end(turn, x0), self.end(turn, x1)
                if self.ta < 1 and turn % 2 == 0:       # do not smear a strip across the verge
                    mid = abs(x0 + x1) / 2
                    if mid > self.At:
                        t0, t1 = min(t0, self.ta), min(t1, self.ta)
                # Row count depends on the edge alone, so neighbouring strips meet without slits.
                counts = [max(1, math.ceil(te * segs - .25)) for te in (t0, t1)]
                rows = []
                for x, te, m in ((x0, t0, counts[0]), (x1, t1, counts[1])):
                    crest = marks.get(round(x, 5), 0)
                    rows.append(([self.at(turn, x, te * k / m, .075 * crest) for k in range(m + 1)],
                                 [(TILE, (1.12 if crest else .5) * (.93 + .1 * k / m)) for k in range(m + 1)]))
                for pts, cols in rows:
                    while len(pts) <= max(counts):
                        pts.append(pts[-1])
                        cols.append(cols[-1])
                roof.strip(rows[0][0], rows[1][0], rows[0][1], rows[1][1])

    def eaves(self, roof, timber, Ai, Bi, yi, gap, n=8):
        """Tile edge, flying rafter board, soffit and rafters running in to the bracket ring."""
        for turn in range(4):
            along = self.half(turn, 0)[0]
            inner = Side(self.cx, self.cz, turn)
            ai, di = (Bi, Ai) if turn % 2 else (Ai, Bi)
            xs = span(n if turn % 2 == 0 else max(4, n * 2 // 3), -along, along)
            for x0, x1 in zip(xs, xs[1:]):
                e = lambda dy, out: (self.at(turn, x0, 0, dy, out), self.at(turn, x1, 0, dy, out))
                a, b = e(0, 0)
                c, d = e(-.15, -.03)
                roof.quad((c, d, b, a), (TILE_DK, 1.0))
                k0 = k1 = (along - .05) / along
                f = self.at(turn, x0 * k0, 0, -.15, -.05)
                g = self.at(turn, x1 * k1, 0, -.15, -.05)
                h = (f[0], f[1] - .15, f[2])
                i = (g[0], g[1] - .15, g[2])
                timber.quad((h, i, g, f), (PINK, .82))
                p, q = inner(x0 * ai / along, di, yi), inner(x1 * ai / along, di, yi)
                timber.quad((p, q, i, h), ((RED_DK, .55), (RED_DK, .55), (RED_DK, .9), (RED_DK, .9)))
            m = int(2 * along / gap)
            for x in span(m, -along + gap * .6, along - gap * .6):
                s = x * (along - .2) / along
                o = self.at(turn, s, 0, -.29, -.1)
                j = inner(x * ai / along, di, yi - .02)
                w = Side(0, 0, turn)(.075, 0, 0)
                off = lambda p, k, dy: (p[0] + w[0] * k, p[1] + dy, p[2] + w[2] * k)
                drop = .15
                timber.quad((off(o, -1, 0), off(o, 0, -drop), off(j, 0, -drop), off(j, -1, 0)), (GREEN, .75))
                timber.quad((off(o, 0, -drop), off(o, 1, 0), off(j, 1, 0), off(j, 0, -drop)), (GREEN, .95))
                timber.quad((off(o, -1, 0), off(o, 0, -drop), off(o, 1, 0)), (PINK, 1.0))

    def hips(self, roof, segs, h, w, figures, main=True):
        for turn in (0, 2):
            for s in (-1, 1):
                T = [self.ta * k / segs for k in range(segs + 1)]
                pts = [self.at(turn, s * self.half(turn, t)[0], t, -.02) for t in T]
                roof.ridge(pts, w, h, PLASTER, TILE_DK)
                # Eave corner dragon tip, dragon head and a short file of figures.
                a, b = pts[0], pts[1]
                m = math.hypot(b[0] - a[0], b[2] - a[2])
                ux, uz = (a[0] - b[0]) / m, (a[2] - b[2]) / m
                roof.spike(a[0] + ux * .02, a[1] - .1, a[2] + uz * .02, .15, .34, FIGURE, (ux * .16, uz * .16))
                for i in range(figures):
                    f = (.45 + i * .5) / m
                    k = min(int(f), segs - 1)
                    g = f - k
                    p = [pts[k][c] + (pts[k + 1][c] - pts[k][c]) * g for c in range(3)]
                    big = i == figures - 1
                    roof.spike(p[0], p[1] + h - .01, p[2], .17 if big else .1, .46 if big else .32, FIGURE,
                               (ux * .1, uz * .1))
        if self.Bt == 0 and main:
            hw = self.At
            line = [(self.cx + x, self.yt - .1 + .16 * (x / hw) ** 2, self.cz) for x in span(6, -hw, hw)]
            roof.ridge(line, w * 1.05, h * 1.25, PLASTER, TILE_DK)
            for s in (-1, 1):                               # chwidu: beaked ridge end, curling inwards
                x, y, z = self.cx + s * (hw + .02), self.yt - .15, self.cz
                prof = [(.32, 0), (.34, .72), (.14, 1.16), (-.22, 1.3), (-.12, .98), (-.3, .62), (-.36, 0)]
                for sz in (-.13, .13):
                    f = [(x + s * px, y + py, z + sz) for px, py in prof]
                    for tri in ((0, 1, 6), (1, 5, 6), (1, 2, 5), (2, 4, 5), (2, 3, 4)):
                        roof.quad([f[i] for i in tri], (FIGURE, 1.0))
                for i in (0, 1, 2, 3, 4):
                    p, q = prof[i], prof[i + 1]
                    roof.quad([(x + s * p[0], y + p[1], z - .13), (x + s * p[0], y + p[1], z + .13),
                               (x + s * q[0], y + q[1], z + .13), (x + s * q[0], y + q[1], z - .13)], (FIGURE, 1.2))

    def gables(self, roof, timber, h, w):
        """Boarded gable, barge boards and the plastered verge ridges above the end skirts."""
        for s in (-1, 1):
            T = [self.ta + (1 - self.ta) * k / 3 for k in range(4)]
            xe = self.cx + s * self.At
            xw = xe - s * .1
            top = [(self.half(0, t)[1], self.level(t)) for t in T]
            for k in range(3):
                (d0, y0), (d1, y1) = top[k], top[k + 1]
                timber.quad(((xw, y0 - .12, self.cz + d0), (xw, y0 - .12, self.cz - d0),
                             (xw, y1 - .12, self.cz - d1), (xw, y1 - .12, self.cz + d1)), (RED, .8))
                for z in (-1, 1):
                    a, b = (xe + s * .03, y0, self.cz + z * d0), (xe + s * .03, y1, self.cz + z * d1)
                    timber.quad((a, b, (b[0], b[1] - .36, b[2]), (a[0], a[1] - .36, a[2])), (RED_DK, 1.15))
            for z in (-1, 1):
                roof.ridge([(xe - s * .02, y - .03, self.cz + z * d) for d, y in top], w, h, PLASTER, TILE_DK)
                d, y = top[0]
                roof.spike(xe - s * .1, y + h - .05, self.cz + z * d, .2, .5, FIGURE, (0, z * .16))
            # Battens on the boarding.
            for z in span(6, -.66, .66):
                d = z * top[0][0]
                yb = top[0][1] - .1
                ytp = self.level(1 - abs(d) / self.B) - .4
                if ytp > yb + .2:
                    timber.quad(((xw + s * .03, yb, self.cz + d - .04), (xw + s * .03, yb, self.cz + d + .04),
                                 (xw + s * .03, ytp, self.cz + d + .04), (xw + s * .03, ytp, self.cz + d - .04)), (RED, 1.15))


def lintel(timber, cx, cz, xs, zs, y0, y1, out=.14):
    """Painted tie beam and plate around the column heads: patterned ends, green field."""
    W, D = xs[-1], zs[-1]
    for turn, sd in enumerate(ring(cx, cz)):
        cols, d, reach = (zs, W + out, D + out) if turn % 2 else (xs, D + out, W + out)
        ym = y0 + (y1 - y0) * .72
        for a0, a1 in zip(cols, cols[1:]):
            e = .24 * (a1 - a0) if a1 - a0 < 2.4 else .72
            for b0, b1, c in ((a0, a0 + e, (BLUE, .8)), (a0 + e, a1 - e, (GREEN, .95)), (a1 - e, a1, (BLUE, .8))):
                timber.quad((sd(b0, d, y0), sd(b1, d, y0), sd(b1, d, ym), sd(b0, d, ym)), c)
        timber.quad((sd(-reach, d, y0), sd(-reach, d - .3, y0), sd(reach, d - .3, y0), sd(reach, d, y0)), (TEAL, .8))
        r2 = reach + .1
        timber.quad((sd(-r2, d + .1, ym), sd(r2, d + .1, ym), sd(r2, d + .1, y1), sd(-r2, d + .1, y1)), (LEAF, .8))
        timber.quad((sd(-r2, d + .1, ym), sd(-reach, d, ym), sd(reach, d, ym), sd(r2, d + .1, ym)), (TEAL, .7))
        timber.quad((sd(-r2, d + .1, y1), sd(r2, d + .1, y1), sd(r2 - .4, d - .3, y1), sd(-r2 + .4, d - .3, y1)), (TEAL, .8))


def dapo(timber, cx, cz, xs, zs, y0, y1, out, between, back=TEAL, close=False):
    """Stepped multi-bracket eave: three corbelled courses, with sets on and between the columns."""
    W, D, N = xs[-1], zs[-1], 3
    dy, step = (y1 - y0) / N, out / N
    for turn, sd in enumerate(ring(cx, cz)):
        cols, d, half = (zs, W, D) if turn % 2 else (xs, D, W)
        for k in range(N):
            o, ya = step * k, y0 + dy * k
            r0, r1 = half + o, half + o + step
            timber.quad((sd(-r0, d + o, ya), sd(r0, d + o, ya), sd(r0, d + o, ya + dy), sd(-r0, d + o, ya + dy)),
                        (back if k == 0 else TEAL, .85 + .05 * k))
            timber.quad((sd(-r1, d + o + step, ya + dy), sd(-r0, d + o, ya + dy), sd(r0, d + o, ya + dy),
                         sd(r1, d + o + step, ya + dy)), (TEAL, .55))
        sets = []
        for a0, a1 in zip(cols, cols[1:]):
            m = max(1, round((a1 - a0) / between))
            sets += [a0 + (a1 - a0) * i / m for i in range(m)]
        sets.append(cols[-1])
        for n, a in enumerate(sets):
            edge = n in (0, len(sets) - 1)
            for k in range(0 if close else 1, N):
                o, ya = d + step * k, y0 + dy * k
                w = (.2 + .13 * k) * min(1, between / 1.2)
                f, yb, yc = o + step * .72, ya + dy * .3, ya + dy * .72
                col = (LEAF, .95) if (k + n) % 2 else (GREEN, 1.0)
                if not edge:
                    # Cross arm, tapered underneath like a boat.
                    timber.quad((sd(a - w * .6, f, yb), sd(a + w * .6, f, yb), sd(a + w, f, yc), sd(a - w, f, yc)), col)
                    if close:
                        timber.quad((sd(a - w * .6, o, yb), sd(a + w * .6, o, yb), sd(a + w * .6, f, yb), sd(a - w * .6, f, yb)), (TEAL, .9))
                        timber.quad((sd(a - w, f, yc), sd(a + w, f, yc), sd(a + w, o, yc), sd(a - w, o, yc)), (LEAF, .8))
                # Ox-tongue, pointing out and slightly up.
                h = .075
                tip = sd(a, f + .42, yc + .07) if not edge else \
                    sd(a + (1 if a > 0 else -1) * (step * k + .3), f + .16, yc + .04)
                root = [sd(a - h, o, ya + dy * .12), sd(a + h, o, ya + dy * .12), sd(a + h, o, ya + dy * .62), sd(a - h, o, ya + dy * .62)]
                timber.quad((root[0], root[1], tip), (GREEN, .8))
                timber.quad((root[1], root[2], tip), (LEAF, 1.1))
                timber.quad((root[3], root[0], tip), (LEAF, .85))


def column(stone, timber, x, z, y0, y1, r=.24, base=.2, n=8):
    """Round post on a dressed base that swells out to the paving."""
    stone.cylinder(x, y0 - .02, z, r + .2, r + .04, base + .02, n, STONE_LT)
    timber.cylinder(x, y0 + base - .03, z, r, r * .9, y1 - y0 - base + .03, n, RED, 1.0)


def ashlar(stone, p0, p1, y0, y1, rows, size, out, hex_c=STONE):
    """Coursed blocks in front of a dark joint plane. The wall runs p0 to p1 seen left to right from outside."""
    dx, dz = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dz)
    ux, uz = dx / L, dz / L
    P = lambda a, y, o: (p0[0] + ux * a + uz * o * -1, y, p0[1] + uz * a + ux * o)
    stone.quad((P(0, y0, 0), P(L, y0, 0), P(L, y1, 0), P(0, y1, 0)), (JOINT, 1.0))
    h = (y1 - y0) / rows
    for r in range(rows):
        n = max(1, round(L / size))
        cuts = [0] + sorted((i + (.5 if r % 2 else 0) + rnd.uniform(-.17, .17)) * L / n
                            for i in range(0 if r % 2 else 1, n)) + [L]
        for a, b in zip(cuts, cuts[1:]):
            g = .016
            stone.quad((P(a + g, y0 + r * h + g, out), P(b - g, y0 + r * h + g, out),
                        P(b - g, y0 + r * h + h - g, out), P(a + g, y0 + r * h + h - g, out)),
                       (hex_c, rnd.uniform(.84, 1.1)))


def podium(stone, x0, x1, z0, z1, skirt, ground, top, rows, size, cap=.17, sides='fblr', close_sides='fblr'):
    """Coursed platform: deep plain skirt, visible courses, projecting curb and paved top."""
    wall = {'f': ((x0, z1), (x1, z1)), 'r': ((x1, z1), (x1, z0)), 'b': ((x1, z0), (x0, z0)), 'l': ((x0, z0), (x0, z1))}
    for s in sides:
        a, b = wall[s]
        stone.quad(((a[0], skirt, a[1]), (b[0], skirt, b[1]), (b[0], ground, b[1]), (a[0], ground, a[1])), (STONE_DK, .9))
        if top - cap - ground > .05 and s in close_sides:
            ashlar(stone, a, b, ground, top - cap, rows, size, .03)
        elif top - cap - ground > .05:
            stone.quad(((a[0], ground, a[1]), (b[0], ground, b[1]), (b[0], top - cap, b[1]), (a[0], top - cap, a[1])), (STONE, .9))
        ashlar(stone, a, b, top - cap, top, 1, size * 1.15, .05, STONE_LT)
    o = .05
    j = top - .022                                          # wide enough apart to stay stable at long range
    stone.quad(((x0 - o, j, z1 + o), (x1 + o, j, z1 + o), (x1 + o, j, z0 - o), (x0 - o, j, z0 - o)), (JOINT, 1.0))
    w = .42
    for a, b, c, d in ((x0 - o, x1 + o, z1 - w, z1 + o), (x0 - o, x1 + o, z0 - o, z0 + w),
                       (x0 - o, x0 + w, z0 + w, z1 - w), (x1 - w, x1 + o, z0 + w, z1 - w)):
        stone.quad(((a, top + .008, d), (b, top + .008, d), (b, top + .008, c), (a, top + .008, c)), (STONE_LT, .98))
    return (x0 + w, x1 - w, z0 + w, z1 - w)


def flags(stone, x0, x1, z0, z1, y, nx, nz, hex_c=PAVE, g=.014):
    """Flagstones over the joint plane of a podium."""
    zs = span(nz, z0, z1)
    for j in range(nz):
        w = (x1 - x0) / nx
        cuts = [x0] + [x0 + w * (i + .5 * (j % 2)) for i in range(1 - (j % 2), nx) if x0 + w * (i + .5 * (j % 2)) > x0 + .1] + [x1]
        for a, b in zip(cuts, cuts[1:]):
            stone.quad(((a + g, y, zs[j + 1] - g), (b - g, y, zs[j + 1] - g), (b - g, y, zs[j] + g), (a + g, y, zs[j] + g)),
                       (hex_c, rnd.uniform(.86, 1.08)))


def door_row(timber, cx, z, bays, y0, y1, ytop, open_deg=84, close=False):
    """Board doors on the middle column row, swung to the court side, below a red spindle screen."""
    for b0, b1 in bays:
        w = b1 - b0
        timber.slab(cx + b0, cx + b1, y1, y1 + .2, z - .13, z + .13, RED_DK, 1.2, 'fbu')
        timber.slab(cx + b0, cx + b1, ytop - .14, ytop, z - .1, z + .1, RED_DK, 1.2, 'fbu')
        n = max(5, int(w / (.42 if close else .55)))
        for x in span(n, b0 + .1, b1 - .1)[1:-1]:
            timber.slab(cx + x - .025, cx + x + .025, y1 + .2, ytop - .14, z - .025, z + .025, RED, 1.1, 'fblr' if close else 'fb')
        for s, hinge in ((1, b0 + .06), (-1, b1 - .06)):
            L, th = w / 2 - .08, .05
            a = math.radians(open_deg)
            ux, uz = s * math.cos(a), -math.sin(a)
            nx, nz = -uz * s, ux * s
            P = lambda l, y, o: (cx + hinge + ux * l + nx * o, y, z + uz * l + nz * o)
            for o, sh in ((th, .95), (-th, .85)):
                timber.quad((P(0, y0, o), P(L, y0, o), P(L, y1, o), P(0, y1, o)), (BOARD, sh))
                for y in (.12, .5, .88) if not close else (.1, .37, .64, .91):
                    yy = y0 + (y1 - y0) * y
                    q = o * 1.7
                    timber.quad((P(.03, yy - .06, q), P(L - .03, yy - .06, q), P(L - .03, yy + .06, q), P(.03, yy + .06, q)), (RED_DK, 1.25))
            timber.quad((P(L, y0, -th), P(L, y0, th), P(L, y1, th), P(L, y1, -th)), (RED_DK, 1.0))
            timber.quad((P(0, y1, -th), P(L, y1, -th), P(L, y1, th), P(0, y1, th)), (RED_DK, 1.0))


def wall_panels(timber, sd, bays, d, y0, y1, t=.07):
    """Red end wall in two panels per bay, framed by rails, both faces."""
    for a0, a1 in bays:
        ym = y0 + (y1 - y0) * .46
        for o in (t, -t):
            timber.quad((sd(a0, d + o, y0), sd(a1, d + o, y0), sd(a1, d + o, y1), sd(a0, d + o, y1)), (RED_DK, 1.05))
            e = o * 1.35
            for ya, yb in ((y0 + .2, ym - .1), (ym + .1, y1 - .2)):
                timber.quad((sd(a0 + .36, d + e, ya), sd(a1 - .36, d + e, ya), sd(a1 - .36, d + e, yb), sd(a0 + .36, d + e, yb)), (RED_WALL, .95))


def ceiling(timber, x0, x1, z0, z1, y, n):
    timber.quad(((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)), (GREEN, .5))
    for x in span(n, x0, x1)[1:-1]:
        timber.slab(x - .13, x + .13, y - .26, y, z0, z1, GREEN, .8, 'lru')


# Strokes of the Honghwamun board, seen from the east: x right, y up, in a unit square per character.
GLYPHS = {
    '門': [(.06, .02, .06, .95), (.94, .06, .94, .95), (.06, .93, .4, .93), (.6, .93, .94, .93), (.4, .56, .4, .95),
          (.6, .56, .6, .95), (.06, .75, .4, .75), (.6, .75, .94, .75), (.06, .57, .4, .57), (.6, .57, .94, .57), (.8, .04, .94, .1)],
    '化': [(.36, .96, .06, .5), (.24, .72, .24, .03), (.56, .95, .56, .1), (.92, .74, .56, .47), (.56, .1, .95, .08), (.95, .06, .95, .27)],
    '弘': [(.06, .92, .42, .92), (.42, .94, .42, .66), (.1, .66, .42, .66), (.1, .68, .1, .4), (.08, .4, .44, .4), (.44, .42, .4, .05),
          (.4, .07, .24, .12), (.76, .94, .56, .14), (.56, .13, .92, .2), (.78, .42, .97, .04)]}


def write(timber, text, cx, cy, z, size, gap):
    x = cx - (len(text) - 1) * gap / 2
    for ch in text:
        for x0, y0, x1, y1 in GLYPHS[ch]:
            m = math.hypot(x1 - x0, y1 - y0)
            nx, ny = -(y1 - y0) / m * .045, (x1 - x0) / m * .045
            q = [(x0 + nx, y0 + ny), (x0 - nx, y0 - ny), (x1 - nx, y1 - ny), (x1 + nx, y1 + ny)]
            timber.quad([(x + (u - .5) * size, cy + (v - .5) * size, z) for u, v in q], (WHITE, 1.0))
        x += gap


def tablet(timber, x, y, zf, w, h, back):
    """Dark board with its face exactly at zf, in a proud frame reaching back to the building."""
    e = .13
    timber.quad(((x - w / 2, y - h / 2, zf), (x + w / 2, y - h / 2, zf), (x + w / 2, y + h / 2, zf), (x - w / 2, y + h / 2, zf)), (INK, 1.0))
    for x0, x1, y0, y1, f in ((-w / 2 - e, w / 2 + e, h / 2, h / 2 + e, 'ftu'), (-w / 2 - e, w / 2 + e, -h / 2 - e, -h / 2, 'ftu'),
                              (-w / 2 - e, -w / 2, -h / 2, h / 2, 'flr'), (w / 2, w / 2 + e, -h / 2, h / 2, 'flr')):
        timber.slab(x + x0, x + x1, y + y0, y + y1, back, zf + .05, 0x35302a, 1.0, f)


def glow_line(em, cx, cz, W, D, y):
    """Night wash hidden on top of the plate, behind the brackets of the front and rear."""
    for s in (-1, 1):
        em.slab(cx - W, cx + W, y, y + .06, cz + s * D - .05, cz + s * D + .05, EM_WARM, 1.0, 'fb')


def build_honghwamun(stone, timber, roof, em):
    gx, gz, floor, base = .45, 65.3, -4.3, -4.48        # base: zero level of the heritage model
    X, Z = [-6.675, -2.225, 2.225, 6.675], [-3.24, 0, 3.24]
    # East forecourt slab closes the model at MAX_Z, west slab meets the walkway.
    stone.slab(gx - 6.4, gx + 6.4, MIN_Y, -4.595, gz + 4.45, MAX_Z, JOINT, 1.0, 'flrt')
    flags(stone, gx - 6.4, gx + 6.4, gz + 4.5, MAX_Z, -4.565, 6, 2)
    stone.slab(gx - 6.4, gx + 6.4, MIN_Y, -4.355, gz - 8.1, gz - 4.45, JOINT, 1.0, 'blrt')
    flags(stone, gx - 6.4, gx + 6.4, gz - 8.1, gz - 4.5, -4.325, 6, 2)
    box = podium(stone, gx - 8.85, gx + 8.85, gz - 4.45, gz + 4.45, MIN_Y, floor - .27, floor, 1, 1.5, cap=.27)
    flags(stone, *box, floor + .008, 6, 3)

    y1, y2, y3 = 4.25 + base, 4.98 + base, 6.25 + base
    for x in X:
        for z in Z:
            column(stone, timber, gx + x, gz + z, floor, y1 + .1, .27, n=6)
    lintel(timber, gx, gz, X, Z, y1, y2)
    dapo(timber, gx, gz, X, Z, y2, y3, 1.25, 1.5)
    door_row(timber, gx, gz, [(a + .25, b - .25) for a, b in zip(X, X[1:])], floor + .05, floor + 3.35, y1 + .1)
    ceiling(timber, gx + X[0] - .2, gx + X[3] + .2, gz + Z[0] - .2, gz + Z[2] + .2, y2 + .12, 9)
    for turn in (1, 3):
        wall_panels(timber, Side(gx, gz, turn), [(-3.0, -.24), (.24, 3.0)], 6.675, floor + .02, y1)

    low = Roof(gx, gz, 10.0, 6.2, 5.15, 1.62, 1, 6.2 + base, 8.42 + base, 1.02)
    low.tiles(roof, 1.13, 2)
    low.eaves(roof, timber, 7.75, 4.35, y3, 1.3, n=6)
    low.hips(roof, 2, .42, .17, 4)
    # Plaster course where the lower roof meets the upper wall.
    for turn, sd in enumerate(ring(gx, gz)):
        a, d = (1.72, 5.25) if turn % 2 else (5.25, 1.72)
        roof.quad((sd(-a, d, 8.2 + base), sd(a, d, 8.2 + base), sd(a, d, 8.74 + base), sd(-a, d, 8.74 + base)), (PLASTER, .97))
        roof.quad((sd(-a, d, 8.74 + base), sd(a, d, 8.74 + base), sd(a, d - .25, 8.74 + base), sd(-a, d - .25, 8.74 + base)), (TILE_DK, 1.0))

    # Upper storey: board shutters, two or three to a bay, each with a pale painted roundel.
    U, V = [-5.0, -2.225, 2.225, 5.0], [-1.45, 1.45]
    yu, yb, yc, yd = 8.6 + base, 9.12 + base, 9.62 + base, 10.95 + base
    for turn, sd in enumerate(ring(gx, gz)):
        a, d = (1.5, 5.05) if turn % 2 else (5.05, 1.5)
        timber.quad((sd(-a, d, yu), sd(a, d, yu), sd(a, d, yb), sd(-a, d, yb)), (BOARD, .95))
        cells = [(-1.45, 0), (0, 1.45)] if turn % 2 else [(-5, -3.62), (-3.62, -2.22), (-2.22, -.74), (-.74, .74), (.74, 2.22), (2.22, 3.62), (3.62, 5)]
        for p, q in cells:
            m, o = (p + q) / 2, d + .035
            timber.quad((sd(p + .13, o, yu + .1), sd(q - .13, o, yu + .1), sd(q - .13, o, yb - .03), sd(p + .13, o, yb - .03)), (RED, 1.0))
            c = [sd(m + .115 * math.cos(t), o + .02, yu + .33 + .115 * math.sin(t)) for t in span(5, .31, math.tau + .31)[:-1]]
            timber.quad(c, (WHITE, .95))
        for p in (U if turn % 2 == 0 else V):
            timber.quad((sd(p - .14, d + .09, yu), sd(p + .14, d + .09, yu), sd(p + .14, d + .09, yb + .05), sd(p - .14, d + .09, yb + .05)), (RED, .9))
    lintel(timber, gx, gz, U, V, yb, yc)
    dapo(timber, gx, gz, U, V, yc, yd, 1.05, 1.4)
    top = Roof(gx, gz, 7.3, 3.9, 3.25, 0, 1, 11.05 + base, 13.62 + base, .82, bow=.42)
    top.tiles(roof, 1.13, 2)
    top.eaves(roof, timber, 5.9, 2.4, yd, 1.3, n=6)
    top.hips(roof, 3, .4, .17, 4)
    # Board in front of the upper beam, as on the heritage model.
    zf = gz + 2.02
    tablet(timber, gx, 4.98, zf, 2.3, .74, gz + 1.6)
    write(timber, '門化弘', gx, 4.98, zf + .015, .56, .74)

    # Boarded stair to the upper floor against the north end, west bay.
    x0, x1, zt, zb, yt = gx + 7.0, gx + 7.95, gz - 3.1, gz - .4, 3.0 + base
    P = lambda x, t, dy: (x, floor + (yt - floor) * t + dy, zb + (zt - zb) * t)
    for x in (x0, x1):
        for x2 in (x - .04, x + .04):
            timber.quad((P(x2, 0, 0), P(x2, 1, 0), P(x2, 1, .36), P(x2, 0, .36)), (RED, .9))
        timber.quad((P(x - .03, 0, 1.0), P(x - .03, 1, 1.0), P(x + .03, 1, 1.0), P(x + .03, 0, 1.0)), (RED, 1.0))
        timber.quad((P(x, 0, .92), P(x, 1, .92), P(x, 1, 1.0), P(x, 0, 1.0)), (RED, 1.0))
        for t in (0, .5, 1):
            z = zb + (zt - zb) * t
            timber.slab(x - .05, x + .05, floor, floor + (yt - floor) * t + 1.0, z - .05, z + .05, RED_DK, 1.1, 'fblr')
    for i in range(9):
        y, z = floor + (yt - floor) * (i + .7) / 9, zb + (zt - zb) * (i + .6) / 9
        timber.slab(x0, x1, y, y + .05, z - .16, z + .16, WOOD, .9, 'ftu')
    timber.slab(x0 - .1, x1 + .1, yt + .05, yt + .13, gz - 3.8, gz - 3.1, WOOD, .8, 'fblrtu')
    glow_line(em, gx, gz, 6.4, 3.42, y2 + .02)
    glow_line(em, gx, gz, 4.7, 1.62, yc + .02)
    em.slab(gx - 1.6, gx + 1.6, y2 + .04, y2 + .1, gz - .3, gz + .3, EM_WARM, 1.0, 'u')


WALK = [(17.0, -.47), (23.0, -.55), (33.0, -.88), (45.0, -2.68), (58.0, -4.2)]     # platforms in palace-grounds.js


def walk_y(z):
    for (a, ya), (b, yb) in zip(WALK, WALK[1:]):
        if z <= b:
            return ya + (yb - ya) * (z - a) / (b - a)
    return WALK[-1][1]


def build_okcheongyo_and_approach(stone):
    """Three-lane walkway and the twin-arch bridge, tilted with the ground like the approach itself."""
    shift = lambda z: -.6 + 1.05 * (z - 17) / 41
    for (a, ya), (b, yb) in zip(WALK, WALK[1:]):
        if a == 33.0:
            continue
        n = round((b - a) / 1.7)
        zs = span(n, a, b)
        for side in (-1, 1):
            xa, xb = shift(a) + side * 3.1, shift(b) + side * 3.1
            pts = ((xa, ya - 1.5, a), (xb, yb - 1.5, b), (xb, yb, b), (xa, ya, a))
            stone.quad(pts if side < 0 else pts[::-1], (STONE_DK, .9))
        stone.quad(((shift(a) - 3.1, ya - .042, a), (shift(b) - 3.1, yb - .042, b), (shift(b) + 3.1, yb - .042, b), (shift(a) + 3.1, ya - .042, a)), (JOINT, 1.0))
        for k, (z0, z1) in enumerate(zip(zs, zs[1:])):
            for x0, x1, dy, c in ((-3.1, -1.08, -.012, PAVE), (-1.12, 1.12, .035, PATH), (1.08, 3.1, -.012, PAVE)):
                g = .015
                s0, s1 = shift(z0 + g), shift(z1 - g)
                stone.quad(((x0 + s1 + g, walk_y(z1 - g) + dy, z1 - g), (x1 + s1 - g, walk_y(z1 - g) + dy, z1 - g),
                            (x1 + s0 - g, walk_y(z0 + g) + dy, z0 + g), (x0 + s0 + g, walk_y(z0 + g) + dy, z0 + g)), (c, rnd.uniform(.9, 1.08)))

    # Bridge, half width 3.88 (heritage model scaled as placed in palace-detail.js).
    H, z0, z1 = 3.88, 33.0, 45.0
    Y = lambda z, dy=0: walk_y(z) + dy
    stone.quad(((-H, Y(z0, -.03), z0), (-H, Y(z1, -.03), z1), (H, Y(z1, -.03), z1), (H, Y(z0, -.03), z0)), (JOINT, 1.0))
    zs = span(8, z0, z1)
    for a, b in zip(zs, zs[1:]):
        for x0, x1, dy, c in ((-3.55, -1.26, 0, PAVE), (-1.3, 1.3, .06, PATH), (1.26, 3.55, 0, PAVE)):
            g = .014
            stone.quad(((x0 + g, Y(b - g, dy), b - g), (x1 - g, Y(b - g, dy), b - g), (x1 - g, Y(a + g, dy), a + g), (x0 + g, Y(a + g, dy), a + g)), (c, rnd.uniform(.9, 1.08)))
    # Spandrels with two real openings, vault soffits, pier and arch rings.
    arcs = [(36.1, 1.95), (41.9, 1.95)]
    low = -5.2
    N = 8
    for side in (-1, 1):
        x = side * H
        put = lambda pts, col: stone.quad([(x, y, z) for z, y in (pts if side < 0 else pts[::-1])], col)
        put([(z0, low), (arcs[0][0] - arcs[0][1], low), (arcs[0][0] - arcs[0][1], Y(34.15)), (z0, Y(z0))], (STONE, .9))
        put([(arcs[0][0] + arcs[0][1], low), (arcs[1][0] - arcs[1][1], low), (39.95, Y(39.95)), (38.05, Y(38.05))], (STONE, .95))
        put([(arcs[1][0] + arcs[1][1], low), (z1, low), (z1, Y(z1)), (43.85, Y(43.85))], (STONE, .9))
        for c, r in arcs:
            spring = Y(c) - 2.35
            ring_pts = [(c - r * math.cos(t), spring + r * .97 * math.sin(t)) for t in span(N, 0, math.pi)]
            for (za, ya), (zb, yb) in zip(ring_pts, ring_pts[1:]):
                put([(za, ya), (zb, yb), (zb, Y(zb)), (za, Y(za))], (STONE, rnd.uniform(.86, 1.02)))
                k = lambda z, y, q: (x + side * .06, spring + (y - spring) * q, c + (z - c) * q)
                q4 = [k(za, ya, 1), k(zb, yb, 1), k(zb, yb, 1.13), k(za, ya, 1.13)]
                stone.quad(q4 if side < 0 else q4[::-1], (STONE_LT, rnd.uniform(.9, 1.1)))
                if side < 0:
                    stone.quad(((-H, ya, za), (H, ya, za), (H, yb, zb), (-H, yb, zb)), (STONE_DK, .75))
    for z in (z0, z1, 34.15, 38.05, 39.95, 43.85):
        stone.quad(((-H, low, z), (H, low, z), (H, Y(z) - (0.03 if z in (z0, z1) else 2.3), z), (-H, Y(z) - (.03 if z in (z0, z1) else 2.3), z)), (STONE_DK, .8))
    # Guardian face block over the pier on each side, uncarved.
    for side in (-1, 1):
        stone.slab(min(side * H, side * (H + .16)), max(side * H, side * (H + .16)), Y(39) - 1.4, Y(39) - .8, 38.72, 39.28, STONE_LT, .9, 'fbtu' + ('r' if side > 0 else 'l'))
    stone.slab(-7.5, 7.5, -4.15, -4.1, 34.2, 43.8, BED, 1.0, 't')

    # Pierced railing: posts with bud caps, lotus struts, panel band and handrail.
    posts = span(5, z0 + .22, z1 - .22)
    for side in (-1, 1):
        x = side * 3.62
        for lo, hi, w, c in ((-.2, .16, .26, STONE), (.68, .86, .15, STONE_LT)):
            for xx, flip in ((x - w, 1), (x + w, -1)):
                q = ((xx, Y(z0, lo), z0), (xx, Y(z1, lo), z1), (xx, Y(z1, hi), z1), (xx, Y(z0, hi), z0))
                stone.quad(q[::flip], (c, .95))
            stone.quad(((x - w, Y(z0, hi), z0), (x - w, Y(z1, hi), z1), (x + w, Y(z1, hi), z1), (x + w, Y(z0, hi), z0)), (c, 1.05))
            if lo > 0:
                stone.quad(((x - w, Y(z0, lo), z0), (x + w, Y(z0, lo), z0), (x + w, Y(z1, lo), z1), (x - w, Y(z1, lo), z1)), (c, .7))
        for i, z in enumerate(posts):
            end = i in (0, 5)
            w, h = (.23, 1.22) if end else (.17, 1.0)
            stone.slab(x - w, x + w, Y(z, -.05), Y(z, h), z - w, z + w, STONE_LT, 1.0)
            stone.cylinder(x, Y(z, h), z, w * 1.15, .03, .34 if end else .24, 5, STONE_LT, .95)
        for a, b in zip(posts, posts[1:]):
            m = (a + b) / 2
            stone.cylinder(x, Y(m, .1), m, .11, .2, .6, 5, STONE_LT, 1.0)
            for c in ((a + m) / 2, (m + b) / 2):              # panel ends leave a rounded opening
                for s in (-1, 1):
                    q = [(x, Y(c + s * .56, .16), c + s * .56), (x, Y(c + s * .2, .16), c + s * .2), (x, Y(c + s * .36, .42), c + s * .36),
                         (x, Y(c + s * .2, .68), c + s * .2), (x, Y(c + s * .56, .68), c + s * .56)]
                    stone.quad((q[0], q[1], q[2]), (STONE, .95))
                    stone.quad((q[0], q[2], q[3], q[4]), (STONE, .95))


def build_myeongjeongmun(stone, timber, roof, em):
    mx, mz, floor, skirt = -.9, 9.4, -.45, -3.4
    X, Z = [-5.35, -1.95, 1.95, 5.35], [-3.7, 0, 3.7]
    stone.slab(mx - 5.7, mx + 5.7, skirt, -.066, mz - 7.6, mz - 4.9, JOINT, 1.0, 'blrt')
    flags(stone, mx - 5.7, mx + 5.7, mz - 7.6, mz - 4.95, -.036, 6, 2)
    stone.slab(mx - 5.7, mx + 5.7, skirt, -.736, mz + 4.9, mz + 7.6, JOINT, 1.0, 'flrt')
    flags(stone, mx - 5.7, mx + 5.7, mz + 4.95, mz + 7.6, -.706, 6, 2)
    box = podium(stone, mx - 6.3, mx + 6.3, mz - 4.95, mz + 4.95, skirt, floor - .5, floor, 1, 1.8, cap=.24)
    flags(stone, *box, floor + .008, 7, 5)

    y1, y2, y3 = floor + 3.72, floor + 4.36, floor + 5.7
    for x in X:
        for z in Z:
            column(stone, timber, mx + x, mz + z, floor, y1 + .1, .25, n=7)
    lintel(timber, mx, mz, X, Z, y1, y2)
    dapo(timber, mx, mz, X, Z, y2, y3, 1.2, 1.5, close=True)
    door_row(timber, mx, mz, [(a + .23, b - .23) for a, b in zip(X, X[1:])], floor + .05, floor + 2.95, y1 + .05, close=True)
    ceiling(timber, mx + X[0] - .2, mx + X[3] + .2, mz + Z[0] - .2, mz + Z[2] + .2, y2 + .1, 7)
    for turn in (1, 3):
        wall_panels(timber, Side(mx, mz, turn), [(-3.47, -.22), (.22, 3.47)], 5.35, floor + .02, y1)

    top = Roof(mx, mz, 8.62, 6.25, 5.5, 0, .5, y3 + .02, y3 + 3.55, .85)
    top.tiles(roof, .678, 3)
    top.eaves(roof, timber, 6.5, 4.85, y3, .7)
    top.hips(roof, 3, .4, .15, 4)
    top.gables(roof, timber, .4, .15)
    tablet(timber, mx, 3.7, 13.705, 2.34, .8, mz + 3.9)

    # South corridor stub: the gate stands between corridors. The north one belongs to palace-changgyeonggung.
    a, b, zc, D, yf, ye = mx - 9.25, mx - 5.65, mz + .4, 3.0, .05, 2.75
    podium(stone, a, mx - 6.35, zc - 3.6, zc + 3.6, skirt, floor - .1, yf, 1, 1.4, cap=.22, sides='fbl')
    stone.quad(((a + .42, yf + .008, zc + 3.18), (mx - 6.4, yf + .008, zc + 3.18), (mx - 6.4, yf + .008, zc - 3.18), (a + .42, yf + .008, zc - 3.18)), (PAVE, .95))
    for x in (a + .45, a + 2.4):
        for z in (-D, D):
            column(stone, timber, x, zc + z, yf, ye, .17, .14, 6)
    timber.slab(a + .42, a + .5, yf + .1, ye, zc - D, zc + D, RED_WALL, .9, 'lr')
    for z in (-D, D):
        timber.slab(a + .2, b, ye - .3, ye, zc + z - .1, zc + z + .1, GREEN, .85, 'fbu')
    timber.slab(b - .9, b - .84, yf, ye, zc - D, zc + D, RED_WALL, .85, 'l')
    yr = ye + 1.75
    n = 8
    xs = span(n, a - .25, b + .1)
    for s in (-1, 1):
        prof = [(D + 1.0, ye - .12), (D * .52, ye + .72), (0, yr)]
        for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
            r = [[(x, y + .06 * ((i + k) % 2), zc + s * d) for d, y in prof] for k, x in enumerate((x0, x1))]
            c = [[(TILE, 1.1 if (i + k) % 2 else .52)] * 3 for k in (0, 1)]
            if s > 0:
                roof.strip(r[0], r[1], c[0], c[1])
            else:
                roof.strip(r[1], r[0], c[1], c[0])
        d, y = prof[0]
        z = zc + s * d
        q = ((xs[0], y - .2, z), (xs[-1], y - .2, z), (xs[-1], y + .02, z), (xs[0], y + .02, z))
        roof.quad(q if s > 0 else q[::-1], (TILE_DK, 1.0))
        timber.quad(((xs[0], y - .2, z), (xs[-1], y - .2, z), (xs[-1], ye, zc + s * (D - .1)), (xs[0], ye, zc + s * (D - .1))), (RED_DK, .8))
        timber.quad(((xs[0] + .02, prof[1][1] - .3, zc + s * prof[1][0]), (xs[0] + .02, prof[1][1], zc + s * prof[1][0]), (xs[0] + .02, prof[0][1], z), (xs[0] + .02, prof[0][1] - .2, z)), (RED_DK, 1.1))
        timber.quad(((xs[0] + .02, prof[1][1] - .3, zc + s * prof[1][0]), (xs[0] + .02, prof[1][1], zc + s * prof[1][0]), (xs[0] + .02, yr, zc), (xs[0] + .02, yr - .34, zc)), (RED_DK, 1.1))
    timber.quad(((a + .45, ye - .1, zc - D), (a + .45, ye - .1, zc + D), (a + .45, yr - .1, zc)), (WHITE, .7))
    roof.ridge([(xs[0], yr - .05, zc), (xs[-1], yr - .05, zc)], .15, .4, PLASTER, TILE_DK)

    glow_line(em, mx, mz, 5.1, 3.88, y2 + .02)
    em.slab(mx - 1.5, mx + 1.5, y2 + .03, y2 + .09, mz - .3, mz + .3, EM_WARM, 1.0, 'u')


COURT = [(-53.5, .68, -.45), (-44.0, .42, -.52), (-32.0, .40, -.60), (-20.0, .44, -.70), (-8.0, .36, -.80), (2.5, .18, -.88)]


def court(z):
    for (a, ya, xa), (b, yb, xb) in zip(COURT, COURT[1:]):
        if z <= b + 1e-6:
            t = (z - a) / (b - a)
            return ya + (yb - ya) * t, xa + (xb - xa) * t
    return COURT[-1][1], COURT[-1][2]


def build_royal_courtyard(stone):
    """Rough flagstones, a raised three-lane royal way and twelve pairs of rank stones."""
    half, way = 11.5, 2.6
    for (a, ya, xa), (b, yb, xb) in zip(COURT, COURT[1:]):
        for s in (-1, 1):
            q = ((xa + s * half, ya - .9, a), (xb + s * half, yb - .9, b), (xb + s * half, yb, b), (xa + s * half, ya, a))
            stone.quad(q if s < 0 else q[::-1], (STONE_DK, .88))
        stone.quad(((xa - half, ya - .03, a), (xb - half, yb - .03, b), (xb + half, yb - .03, b), (xa + half, ya - .03, a)), (JOINT, 1.0))
    rows = span(18, COURT[0][0], COURT[-1][0])
    g = .028
    for j, (a, b) in enumerate(zip(rows, rows[1:])):
        (ya, xa), (yb, xb) = court(a + g), court(b - g)
        for s in (-1, 1):
            cuts = [way + .28] + [way + .28 + (half - way - .28) * (i + rnd.uniform(-.22, .22)) / 4 for i in range(1, 4)] + [half]
            for u, v in zip(cuts, cuts[1:]):
                u, v = (u + g, v - g) if s > 0 else (-v + g, -u - g)
                stone.quad(((xb + u, yb, b - g), (xb + v, yb, b - g), (xa + v, ya, a + g), (xa + u, ya, a + g)), (PAVE, rnd.uniform(.82, 1.12)))
        for u, v, dy in ((-way, -.85, .05), (-.9, .9, .1), (.85, way, .05)):
            stone.quad(((xb + u, yb + dy, b - g), (xb + v, yb + dy, b - g), (xa + v, ya + dy, a + g), (xa + u, ya + dy, a + g)), (PATH, rnd.uniform(.92, 1.08)))
        if j % 2 == 0:
            (yc, xc) = court(rows[j + 2] - g)
            for s in (-1, 1):
                u, v = sorted((s * way, s * (way + .24)))
                c = rows[j + 2] - g
                stone.quad(((xc + u, yc + .1, c), (xc + v, yc + .1, c), (xa + v, ya + .1, a + g), (xa + u, ya + .1, a + g)), (STONE_LT, rnd.uniform(.9, 1.05)))
    # Rank stones, twelve to a side (24 in all).
    for z in span(11, -45.0, -8.0):
        y, x = court(z)
        for s in (-1, 1):
            r = x + s * 4.6
            stone.slab(r - .3, r + .3, y - .05, y + .14, z - .2, z + .2, STONE, .95, 'fbt')
            stone.slab(r - .17, r + .17, y + .14, y + .86, z - .09, z + .09, STONE_LT, 1.05)


def lattice_leaf(timber, em, sd, a0, a1, d, y0, y1, dado, nv, nh):
    """One lattice leaf: frame, boarded foot, paper lit at night and glazing bars in front of it."""
    f = .07
    timber.quad((sd(a0, d, y0), sd(a1, d, y0), sd(a1, d, y1), sd(a0, d, y1)), (LATTICE, .9))
    yp = y0 + dado
    if dado:
        timber.quad((sd(a0 + f, d + .02, y0 + f), sd(a1 - f, d + .02, y0 + f), sd(a1 - f, d + .02, yp - f), sd(a0 + f, d + .02, yp - f)), (WOOD, .8))
    em.quad((sd(a0 + f, d + .02, yp + f), sd(a1 - f, d + .02, yp + f), sd(a1 - f, d + .02, y1 - f), sd(a0 + f, d + .02, y1 - f)), (EM_WINDOW, .62))
    b, o = .014, d + .04
    for x in span(nv + 1, a0 + f, a1 - f)[1:-1]:
        timber.quad((sd(x - b, o, yp + f), sd(x + b, o, yp + f), sd(x + b, o, y1 - f), sd(x - b, o, y1 - f)), (LATTICE, .8))
    for y in span(nh + 1, yp + f, y1 - f)[1:-1]:
        timber.quad((sd(a0 + f, o, y - b), sd(a1 - f, o, y - b), sd(a1 - f, o, y + b), sd(a0 + f, o, y + b)), (LATTICE, .8))


def build_myeongjeongjeon(stone, timber, roof, em):
    sx, sz, skirt = -.4, -65.3, -1.8
    yl, floor = 1.75, 2.64
    X, Z = [-9.02, -6.1, -2.25, 2.25, 6.1, 9.02], [-4.82, -1.65, 1.65, 4.82]
    # Lower terrace. Its south and west faces are the model corner used by the runtime frame.
    xw, xe, zr, zf = MIN_X + .05, sx + 13.1, MIN_Z + .05, sz + 8.95
    podium(stone, xw, xe, zr, zf, skirt, .55, yl, 2, 2.9, cap=.22, close_sides='f')
    for a, b, c, d, nx, nz in ((xw + .42, xe - .42, sz + 7.35, zf - .42, 11, 1), (xw + .42, sx - 11.3, zr + .42, sz + 7.35, 1, 6), (sx + 11.3, xe - .42, zr + .42, sz + 7.35, 1, 6)):
        flags(stone, a, b, c, d, yl + .008, nx, nz)
    box = podium(stone, sx - 11.25, sx + 11.25, sz - 7.3, sz + 7.3, yl, yl + .01, floor, 1, 2.5, cap=.24, close_sides='f')
    for a, b, c, d, nx, nz in ((box[0], box[1], sz + 5.0, box[3], 10, 1), (box[0], sx - 9.1, box[2], sz + 5.0, 1, 6), (sx + 9.1, box[1], box[2], sz + 5.0, 1, 6)):
        flags(stone, a, b, c, d, floor + .008, nx, nz, STONE_DK)

    # Front stair in two flights, 5 m wide, with a plain ramp stone and curved cheek stones.
    for zt, zb, yt, yb, n in ((sz + 7.35, sz + 8.75, floor, yl, 4), (sz + 9.0, sz + 11.8, yl, .5, 5)):
        for i in range(n):
            z, y = zt + (zb - zt) * (i + 1) / n, yt - (yt - yb) * (i + 1) / (n + 1)
            for x0, x1 in ((-2.95, -.55), (.55, 2.95)):
                stone.slab(sx + x0, sx + x1, yb - .1, y, zt, z, STONE_LT, .92 + .05 * (i % 2), 'ft')
        for x0, x1 in ((-3.25, -2.95), (2.95, 3.25), (-1.0, -.75), (.75, 1.0), (-.55, .55)):
            wide = x1 - x0 > .5
            lift = .02 if wide else .2
            prof = [(zt, yt + lift), (zt + (zb - zt) * .55, yt + lift - (yt - yb) * (.55 if wide else .36)), (zb + .05, yb + (.04 if wide else .16))]
            for (za, ya), (zc, yc) in zip(prof, prof[1:]):
                stone.quad(((sx + x0, yc, zc), (sx + x1, yc, zc), (sx + x1, ya, za), (sx + x0, ya, za)), (STONE_LT, 1.1 if wide else 1.0))
                for x, fl in ((x0, 1), (x1, -1)):
                    stone.quad(((sx + x, yb - .4, za), (sx + x, yb - .4, zc), (sx + x, yc, zc), (sx + x, ya, za))[::fl], (STONE, .92))
            stone.quad(((sx + x0, yb - .5, zb + .05), (sx + x1, yb - .5, zb + .05), (sx + x1, prof[2][1], zb + .05), (sx + x0, prof[2][1], zb + .05)), (STONE, .97))

    # Iron water jars at the front corners.
    for s in (-1, 1):
        x, z = sx + s * 10.4, sz + 6.3
        timber.cylinder(x, floor + .02, z, .36, .52, .5, 8, BRONZE, 1.0)
        timber.cylinder(x, floor + .52, z, .52, .44, .05, 8, BRONZE, 1.4, cap_top=True)

    y1, y2, y3 = 6.98 + .16, 7.74, 9.1
    for i, x in enumerate(X):
        for j, z in enumerate(Z):
            if i in (0, 5) or j in (0, 3):
                column(stone, timber, sx + x, sz + z, floor, y1 + .1, .27, n=5)
    # Dark core behind the frames.
    timber.slab(sx - 8.94, sx + 8.94, floor, y1, sz - 4.74, sz + 4.74, RED_DK, .7, 'fblr')
    for turn, sd in enumerate(ring(sx, sz)):
        cols, d = (Z, 9.02) if turn % 2 else (X, 4.82)
        for a0, a1 in zip(cols, cols[1:]):
            a, b = a0 + .27, a1 - .27
            inner = a0 * a1 < 0 or (len(cols) == 6 and abs(a0 + a1) < 9)
            yt = y1 - .62
            for ya, yb in ((floor, floor + .16), (yt, yt + .16), (y1 - .16, y1)):
                timber.quad((sd(a, d + .06, ya), sd(b, d + .06, ya), sd(b, d + .06, yb), sd(a, d + .06, yb)), (RED, .85))
            yb = floor + .16
            if not inner:
                stone.quad((sd(a, d + .1, floor), sd(b, d + .1, floor), sd(b, d + .1, floor + .78), sd(a, d + .1, floor + .78)), (BRICK, 1.0))
                timber.quad((sd(a, d + .12, floor + .78), sd(b, d + .12, floor + .78), sd(b, d + .12, floor + .96), sd(a, d + .12, floor + .96)), (RED, .95))
                yb = floor + .96
            front = turn == 0
            n = (4 if inner else 2) if front else 1
            for k in range(n):
                p, q = a + (b - a) * k / n, a + (b - a) * (k + 1) / n
                lattice_leaf(timber, em, sd, p + .02, q - .02, d + .03, yb + .02, yt - .02, .85 if inner else 0, 2 if front else 1, 3 if front else 2)
            em.quad((sd(a + .1, d + .03, yt + .2), sd(b - .1, d + .03, yt + .2), sd(b - .1, d + .03, y1 - .2), sd(a + .1, d + .03, y1 - .2)), (EM_WINDOW, .6))
            for x in span(7 if front else 3, a + .1, b - .1)[1:-1]:
                timber.quad((sd(x - .02, d + .05, yt + .18), sd(x + .02, d + .05, yt + .18), sd(x + .02, d + .05, y1 - .18), sd(x - .02, d + .05, y1 - .18)), (LATTICE, .8))
    lintel(timber, sx, sz, X, Z, y1, y2)
    dapo(timber, sx, sz, X, Z, y2, y3, 1.3, 1.7, back=RED)
    top = Roof(sx, sz, 12.95, 8.5, 8.95, 0, .5, y3 + .02, 13.5, 1.0)
    top.tiles(roof, 1.13, 2)
    top.eaves(roof, timber, 10.4, 6.2, y3, 1.5, n=7)
    top.hips(roof, 2, .46, .17, 4)
    top.gables(roof, timber, .46, .17)
    tablet(timber, sx, 7.74, -59.41, 2.96, 1.04, sz + 5.0)
    glow_line(em, sx, sz, 8.7, 5.0, y2 + .02)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stone = BucketBuilder("Stone_Granite", roughness=0.86, metallic=0.02)
    timber = BucketBuilder("Timber_Dancheong", roughness=0.68, metallic=0.05)
    roof = BucketBuilder("Roof_Giwa", roughness=0.78, metallic=0.06)
    em = BucketBuilder("Night_Emissive", roughness=0.35, metallic=0.05,
                       emissive_rgb=(1.0, 0.78, 0.44), emissive_strength=1.65)
    parts = (stone, timber, roof, em)
    count = lambda: sum(sum(len(f.verts) - 2 for f in b.bm.faces) for b in parts)
    for name, make in (('honghwamun', lambda: build_honghwamun(*parts)),
                        ('okcheongyo', lambda: build_okcheongyo_and_approach(stone)),
                        ('myeongjeongmun', lambda: build_myeongjeongmun(*parts)),
                        ('court', lambda: build_royal_courtyard(stone)),
                        ('myeongjeongjeon', lambda: build_myeongjeongjeon(*parts))):
        before = count()
        make()
        print(f'[changgyeonggung] {name}: {count() - before} triangles')
    pts = [v.co for b in parts for v in b.bm.verts]
    low = (min(p.x for p in pts), min(p.z for p in pts), min(-p.y for p in pts), max(-p.y for p in pts))
    print('[changgyeonggung] total', count(), 'frame', [round(v, 4) for v in low])
    # The runtime writes the hall boards by quantised position, so this frame must not move.
    assert all(abs(a - b) < 1e-3 for a, b in zip(low, (MIN_X, MIN_Y, MIN_Z, MAX_Z)))
    for b in parts:
        b.to_object()
    bpy.ops.export_scene.gltf(
        filepath=str(out), export_format="GLB", export_yup=True, export_apply=True, export_normals=True,
        export_attributes=True, export_materials="EXPORT", export_texcoords=False, export_tangents=False,
        export_lights=False, export_cameras=False, export_animations=False)


def pack(out):
    """Quantise on one shared 16 bit grid, which the runtime lettering decodes, then meshopt."""
    raw = Path(out).with_suffix('.raw.glb')
    build(raw)
    try:
        run([ROOT / 'node_modules/.bin/gltfpack', '-i', raw, '-o', out, '-cc', '-kn', '-km', '-vp', '16'], check=True)
    finally:
        raw.unlink()
    data = Path(out).read_bytes()
    nodes = json.loads(data[20:20 + int.from_bytes(data[12:16], 'little')])['nodes']
    frames = {(*n['translation'], n['scale'][0]) for n in nodes if 'mesh' in n}
    print('[changgyeonggung] frame', frames)
    assert len(frames) == 1 and all(abs(a - b) < t for a, b, t in zip(
        frames.pop(), (-13.5749998, -7.4, -74.5285492, .00226029661), (1e-3, 1e-3, 1e-3, 1e-7)))


if __name__ == "__main__":
    export_hero(pack, 'changgyeonggung')

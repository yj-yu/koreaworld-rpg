"""노량진 수산시장, the market building opened in March 2016 (Blender 4 or later, MIT License).

  /tmp/bv/bin/python scripts/blender/gen_a67_noryangjin_fish_market.py -- raw.glb
  blender -b --python-exit-code 1 -P scripts/blender/gen_a67_noryangjin_fish_market.py
Without -- the model goes to public/models/heroes (meshopt, scripts/compress-heroes.mjs).

Place: centre 37.5147164, 126.9377367, ry .197 (long axis 11.3 degrees north of east).
Earlier versions stood 260 m further east, on the old market plot, now a football field.

What the sources say (looked at 2026-12, nothing copied or embedded):
  - OpenStreetMap through Overture Maps 2026-12-16 (ODbL): outline and 6 levels. A long bar of
    281 m by 59 m. Its west part is set 11 m further north, joined by a slanted south wall.
    The north wall of the west part was moved 2 m out to match the roof in the satellite picture.
  - Satellite picture (Esri World Imagery): the pale metal roof is one folded band. The west
    and east parts are high. Between them the band dives to a timber roof garden with
    planting beds and a white box. Wells, louvre rows, a court, a crossing frame, an east terrace.
  - Height: the shadow of the high parts is about 74 to 77 m long, of the low part about 42 m,
    and the roof leans by about 27 m where the 60 m building next door leans by 43 m.
    Both give about 41 m for the high parts and 24 m for the garden. An estimate.
  - https://www.sunjin.co.kr/en/?p=31328 : shaped after swimming fish, building integrated
    solar panels of 1,630 m2, a courtyard at the centre, a roof garden.
  - https://m.go.seoul.co.kr/news/2012/07/12/20120712014010 : 6 floors above ground and
    2 below, 118,346 m2, 853 car spaces above ground, roof garden, deck and restaurants.
  - https://10mag.com/?p=51864 : chrome coloured, meant to recall a swimming dolphin.
Estimates: storey heights, facades (docks, curtain wall, fins of the parking floors),
where the doors are, and all night lights. No exterior photograph could be opened.

  - Road view of the south lane (Kakao, 24 June 2026, only looked at): the lower storeys of the
    south side. East of x = 36 grey panels, a strip of high windows, a band of louvres, smooth
    panels and glass, with the gates South 1, 2 and 3. West of it an open loading deck ten metres
    deep behind white columns A02 to A15, bays 01 to 36, a white beam with the bay numbers, and
    the auction hall behind it without doors. West of x = -31 these two storeys reach the lane
    too, with a deck on their roof. East of the tower a low annex with cars on its roof.

Openings: the gates and the bays are holes. The halls behind them are built by
public/markets/noryangjin.js while somebody is near.

Ground: y = 0 is the terrain at the centre. The game terrain is 1.7 m higher at the middle of
the south wall and falls by up to 6.8 m along the north wall, so the skirt reaches y = -8.5
and the lower storey shows on the north side.

6 meshes, 6 draw calls, vertex colours only. The two *_Glow meshes light after dusk.
By day the glow panes are plain dark glass.
"""
import math
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_output import export_hero  # noqa: E402

DECK = 24.0                                     # roof garden level
F1, F2, F3 = 1.4, 8.2, 14.0                     # trading floor, restaurants, parking
FLOOR, SKIRT = 3.6, -8.5
METAL, METAL_DK, METAL_LT = 0xa8b0b5, 0x7f888e, 0xc6ccce
FRAME, DARK, INK = 0x7d868c, 0x20282d, 0x151b1f
PANES = (0x33424a, 0x3d4d55, 0x2c3a42, 0x47575e, 0x344850)
CONC, CONC_DK, CONC_LT = 0xa3a39d, 0x6d6e6b, 0xbdbcb5
TIMBER, TIMBER_DK, SOIL, LEAF = 0x9a7a58, 0x84674a, 0x5d4d3b, 0x5b6b3f


def lin(h, shade=1.0):
    def f(c):
        c /= 255
        return min(1.0, (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) * shade)
    return (f(h >> 16 & 255), f(h >> 8 & 255), f(h & 255), 1.0)


class Bucket:
    def __init__(self, name, rough, metal, glow=None):
        self.name, self.rough, self.metal, self.glow = name, rough, metal, glow
        self.v, self.f, self.c = [], [], []

    def face(self, pts, out, col, shade=1.0):
        """One flat polygon, wound so that its normal follows the vector out."""
        n = [0, 0, 0]
        for a, b in zip(pts, pts[1:] + pts[:1]):
            n[0] += (a[1] - b[1]) * (a[2] + b[2])
            n[1] += (a[2] - b[2]) * (a[0] + b[0])
            n[2] += (a[0] - b[0]) * (a[1] + b[1])
        if sum(p * q for p, q in zip(n, out)) < 0:
            pts = pts[::-1]
        i = len(self.v)
        self.v += [(x, -z, y) for x, y, z in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.c += [lin(col, shade)] * len(pts)

    def box(self, x0, x1, y0, y1, z0, z1, col, shade=1.0, skip=''):
        for key, out, pts in (
            ('s', (0, 0, 1), [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]),
            ('n', (0, 0, -1), [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]),
            ('e', (1, 0, 0), [(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)]),
            ('w', (-1, 0, 0), [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)]),
            ('t', (0, 1, 0), [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]),
            ('b', (0, -1, 0), [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)])):
            if key not in skip:
                self.face(pts, out, col, shade)

    def build(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        ca = me.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        for d, c in zip(ca.data, self.c):
            d.color = c
        me.color_attributes.render_color_index = 0
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        b = nt.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = self.rough
        b.inputs['Metallic'].default_value = self.metal
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Color'
        nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
        if self.glow:
            b.inputs['Emission Color'].default_value = (*self.glow[0], 1)
            b.inputs['Emission Strength'].default_value = self.glow[1]
        me.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, me))


class Side:
    """A wall seen from the street: u runs to the right, d points out."""

    def __init__(self, key, x, z, ux, uz, w):
        self.key, self.x, self.z, self.ux, self.uz, self.w = key, x, z, ux, uz, w
        self.n = (-uz, 0, ux)

    def p(self, u, y, d):
        return (self.x + u * self.ux + d * self.n[0], y, self.z + u * self.uz + d * self.n[2])

    def rect(self, m, a, b, lo, hi, d, col, shade=1.0):
        m.face([self.p(a, lo, d), self.p(b, lo, d), self.p(b, hi, d), self.p(a, hi, d)], self.n, col, shade)

    def bar(self, m, a, b, lo, hi, d0, d1, col, shade=1.0, faces='flrtb'):
        """A proud member. Only the faces that can be seen are made."""
        if 'f' in faces:
            self.rect(m, a, b, lo, hi, d1, col, shade)
        for k, u, s in (('l', a, -1), ('r', b, 1)):
            if k in faces:
                m.face([self.p(u, lo, d0), self.p(u, lo, d1), self.p(u, hi, d1), self.p(u, hi, d0)],
                       (s * self.ux, 0, s * self.uz), col, shade * .86)
        for k, y, s in (('b', lo, -1), ('t', hi, 1)):
            if k in faces:
                m.face([self.p(a, y, d0), self.p(b, y, d0), self.p(b, y, d1), self.p(a, y, d1)],
                       (0, s, 0), col, shade * (1.04 if s > 0 else .7))


# Wall corners, seen from above: along the south front to the east, back along the north.
XW = -137.4                             # OSM has -140.3. The lane round the corner needs the room
PLAN = [(XW, 17.8), (-62.1, 17.8), (-31.5, 33.6), (140.3, 33.6), (140.3, -24.7), (-34.0, -24.7), (-34.0, -36.0), (XW, -36.0)]
KEYS = ['SW', 'D', 'S', 'E', 'N', 'NS', 'NW', 'W']
# Along each wall: (metres from its left end, roof edge, lower edge of the metal)
FOLD = {
    'SW': [(0, 40.2, 30.0), (30, 41.2, 32.4), (58, 41.2, 29.4), (75.3, 41.2, 30.6)],
    'D': [(0, 41.2, 30.6), (34.44, 25.6, 19.6)],
    'S': [(0, 25.6, 19.6), (47.5, 25.6, 18.4), (69, 41.2, 28.0), (104, 41.2, 32.0), (142, 41.2, 29.0), (171.8, 40.6, 31.0)],
    'E': [(0, 40.6, 31.0), (58.3, 40.6, 30.0)],
    'N': [(0, 40.6, 30.0), (48, 41.2, 32.6), (100, 41.2, 28.6), (122, 25.4, 18.4), (166, 25.0, 19.0), (174.3, 28.2, 20.8)],
    'NS': [(0, 28.2, 20.8), (11.3, 28.2, 20.8)],
    'NW': [(0, 28.2, 20.8), (34, 41.2, 28.4), (66, 41.2, 32.0), (103.4, 40.2, 30.0)],
    'W': [(0, 40.2, 30.0), (53.8, 40.2, 30.0)],
}


def make_sides():
    out = {}
    for i, k in enumerate(KEYS):
        (x, z), (x2, z2) = PLAN[i], PLAN[(i + 1) % len(PLAN)]
        w = math.hypot(x2 - x, z2 - z)
        out[k] = Side(k, x, z, (x2 - x) / w, (z2 - z) / w, w)
    return out


SIDES = make_sides()


def lerp(pts, q):
    q = min(max(q, pts[0][0]), pts[-1][0])
    for a, b in zip(pts, pts[1:]):
        if q <= b[0]:
            t = (q - a[0]) / (b[0] - a[0])
            return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t


def fold(key, u):
    return lerp(FOLD[key], u)


def noise(*k):
    return math.sin(sum(a * b for a, b in zip(k, (12.9898, 78.233, 37.719)))) * 43758.5453 % 1


def flat(m, x0, x1, z0, z1, y, col, shade=1.0):
    m.face([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], (0, 1, 0), col, shade)


# Doors at street level: wall, from, to, sill, main entrance or not
DOORS = [('SW', 24, 36, .15, False)]
XP, XH, XE = -97.0, 36.0, 140.3           # west end of the podium, docks to panels, east end of the tower
GATES = (49.0, 80.0, 101.0)             # South 1, 2 and 3
GW, GH = 1.9, 2.75                      # half the width and the height of a gate


def hidden(key, u):
    """Lower storeys that stand behind the podium, or that lower() makes."""
    return key in ('S', 'D') or key == 'SW' and u > XP - XW or key == 'E'


def facades(steel, concrete, glass, amber):
    for k, s in enumerate(SIDES.values()):
        north = s.key in ('N', 'NW')
        n = max(2, round(s.w / 5.6))
        m = s.w / n
        gaps = [(a, b) for w, a, b, *_ in DOORS if w == s.key]
        # Trading floor and restaurants: panes between proud mullions
        for i in range(n):
            a, b = i * m, (i + 1) * m
            if hidden(s.key, a + .1):
                continue
            for r, (lo, hi) in enumerate(((F1, 5.4), (5.4, F2), (F2 + .6, F3))):
                if north and r < 1:
                    continue
                q = noise(i + 1, r + 1, k + 1)
                s.rect(amber if q > (.5 if r == 2 else .6) else glass, a, b, lo, hi, 0, PANES[int(q * 977) % 5], .8 + .3 * noise(i, k, r + 5))
            for d in (0, .5):
                u = a + d * m
                reveal = 'f' if d else 'flr'
                if not d or not north:
                    s.bar(steel, u - .06, u + .06, 5.4 if north else F1, F2, 0, .06 if d else .2, FRAME, 1, reveal)
                s.bar(steel, u - .06, u + .06, F2 + .6, F3, 0, .06 if d else .2, FRAME, 1, reveal)
        full = {'S': 0, 'D': 0, 'E': 0, 'SW': XP - XW}.get(s.key, s.w)
        if not north and full:
            s.bar(concrete, 0, full, F1 - .1, F1 + .5, 0, .24, CONC_DK, 1, 'ft')
        if full:
            s.bar(steel, 0, full, 5.3, 5.5, 0, .14, FRAME, 1, 'ftb')
            s.bar(steel, -.3, full + .3, F2, F2 + .6, 0, .34, METAL, 1, 'ftb')
            s.bar(steel, 0, full, 10.2, 10.32, 0, .12, FRAME, 1, 'f')
        # Main columns every 11 m or so
        c = max(1, round(s.w / 11.2))
        for i in range(c + 1):
            u = min(max(s.w * i / c, .4), s.w - .4)
            if hidden(s.key, u):
                continue
            s.bar(concrete, u - .45, u + .45, SKIRT, F3, 0, .36, CONC_LT, 1, 'flr')
        if north:
            # Loading docks at the height of a lorry bed. The ground falls to the west,
            # where the lower storey has open bays instead.
            low = s.key == 'NW'
            sill, head = (-5.6, -.6) if low else (-.5, 4.2)
            s.rect(concrete, 0, s.w, -.0 if low else head, 5.4, 0, CONC)
            for i in range(c):
                for j in (0, 1):
                    u = s.w * i / c + .95 + j * (s.w / c - 1.1) / 2
                    s.bar(steel, u - .2, u + 4.5, sill, head + .3, 0, .16, DARK, 1, 'flrt')
                    up = noise(i, j, 4) > .62
                    lo = sill
                    if up:
                        s.rect(amber, u, u + 4.3, sill, sill + 3.3, .25, INK, 1.4)
                        lo = sill + 3.3
                    for q in range(1 if up else 3):
                        h = (head - lo) / (1 if up else 3)
                        s.rect(steel, u, u + 4.3, lo + q * h, lo + (q + 1) * h, .27, METAL_DK, .84 + .16 * (q % 2))
                    s.bar(concrete, u + .3, u + 4.0, sill - .5, sill - .1, 0, .28, INK, 1, 'ft')
            s.bar(steel, 0, s.w, head + .55, head + .8, .1, 3.0, METAL, 1, 'flrtb')
            if low:
                for i in range(c):
                    u = s.w * i / c + 1.2
                    s.bar(steel, u, u + s.w / c - 2.4, 1.6, 4.4, 0, .1, METAL_DK, .9, 'flrtb')
                    for q in range(5):
                        s.rect(steel, u + .15, u + s.w / c - 2.55, 1.8 + q * .52, 2.05 + q * .52, .12, DARK)
        # Parking floors: deep dark decks behind parapets and upright metal fins
        g = max(2, round(s.w / 7.5))
        whole = {}
        for i in range(g):
            a, b = i * s.w / g, (i + 1) * s.w / g
            hi = max(fold(s.key, a)[1], fold(s.key, b)[1]) + .5
            f = 0
            while F3 + f * FLOOR < hi:
                y = F3 + f * FLOOR
                if y + 1.1 < hi:
                    whole.setdefault(f, []).append(i)
                else:
                    s.rect(concrete, a, b, y, hi, 0, CONC, .94 + .02 * f)
                if y + 1.1 < hi:
                    s.rect(glass, a, b, y + 1.1, min(y + FLOOR, hi), -.5, 0x394247, .75 + .5 * noise(i, f, k))
                    if noise(i, f, k + 9) > .5 and y + FLOOR < hi:
                        s.rect(amber, a + 1.2, b - 1.2, y + 3.2, y + 3.36, -.45, 0x4a5257)
                f += 1
        # Parapets run on as one strip as far as the metal lets them
        for f, run in whole.items():
            y = F3 + f * FLOOR
            for i in run:
                if i - 1 not in run:
                    e = i
                    while e + 1 in run:
                        e += 1
                    s.bar(concrete, i * s.w / g, (e + 1) * s.w / g, y, y + 1.1, -.5, 0, CONC, .94 + .02 * f, 'ft')
        s.bar(steel, -.45, s.w + .45, F3 - .4, F3 + .1, 0, .62, METAL, 1, 'ftb')
        g = max(3, round(s.w / 3.7))
        for i in range(1, g):
            u = s.w * i / g
            s.bar(steel, u - .07, u + .07, F3 + .1, fold(s.key, u)[1] + .3, .12, .55, METAL_LT, .9 + .14 * noise(i, k), 'flr')
        for u in (0, s.w):
            s.bar(concrete, u if not u else u - .8, u + .8 if not u else u, F3, min(fold(s.key, u)[0] - 1, 34), -.5, .02, CONC_LT, 1, 'flr')
        # Foundation down the slope
        if full:
            s.rect(concrete, 0, full, SKIRT, F1 if not north else 5.4, -.02, CONC_DK, .95)
    for w, a, b, y, main in DOORS:
        portal(SIDES[w], a, b, y, main, steel, concrete, glass, amber)


PANEL, PANEL_LT, WHITE, YELLOW, BLUE = 0x85898b, 0xc9cdd0, 0xd9d9d4, 0xd8b21e, 0x2f86c4


def louvre_band(steel, s, a, b, lo, hi):
    """Dark blades in frames, half a metre proud of the panels."""
    n = max(1, round((b - a) / 3))
    s.bar(steel, a, b, lo, hi, 0, .5, 0x24282b, 1, 'flrtb')
    for i in range(n + 1):
        u = a + (b - a) * i / n
        s.bar(steel, max(a, u - .06), min(b, u + .06), lo, hi, .5, .58, PANEL_LT, 1, 'flr')
    for q in range(5):
        y = lo + .14 + q * (hi - lo - .2) / 5
        s.rect(steel, a, b, y, y + .1, .53, PANEL, 1.05)
    for y in (lo, hi - .08):
        s.bar(steel, a, b, y, y + .08, .5, .6, PANEL_LT, 1, 'ftb')


def panels(steel, s, a, b, lo, hi, col, joint, d=0, rows=1):
    """Smooth metal panels: every one a little different, a dark joint between them."""
    n = max(1, round((b - a) / joint))
    for i in range(n):
        u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        for q in range(rows):
            y, z = lo + (hi - lo) * q / rows, lo + (hi - lo) * (q + 1) / rows
            s.rect(steel, u + .015, v - .015, y + .015, z - .015, d + .01, col, .96 + .07 * noise(i, q, lo))
    s.rect(steel, a, b, lo, hi, d, DARK)


def curtain(steel, glass, amber, s, a, b, lo, hi):
    n = max(1, round((b - a) / 2.9))
    for i in range(n):
        u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        for q in range(2):
            y, z = lo + (hi - lo) * q / 2, lo + (hi - lo) * (q + 1) / 2
            k = noise(i + 3, q + 1, 7)
            s.rect(amber if k > .5 else glass, u, v, y, z, 0, 0x5d7f8c if k < .3 else 0x4b6c7a, .8 + .3 * k)
        s.bar(steel, u - .03, u + .03, lo, hi, 0, .06, FRAME, 1, 'flr')
    for y in (lo + (hi - lo) * .33, lo + (hi - lo) * .66):
        s.bar(steel, a, b, y - .03, y + .03, 0, .06, FRAME, 1, 'ftb')


def lower(steel, concrete, glass, amber):
    """The two lower storeys of the south side, the podium in the west and the annex in the east."""
    s = Side('S', XP, 33.6, 1, 0, XE - XP)
    u = lambda x: x - XP
    # Panels with the three gates
    h, a = u(XH), u(XH)
    for g in GATES + (None,):
        b = u(g) - GW if g else s.w
        panels(steel, s, a, b, F1 - .25, 3.5, PANEL, 3, 0, 2)
        s.rect(concrete, a, b, SKIRT, F1 - .25, 0, CONC_DK)
        if a > u(70):
            panels(steel, s, a, b, 4.5, 4.9, PANEL, 3)
            n = max(1, round((b - a) / 2.4))
            for i in range(n):
                p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
                s.rect(amber if i % 3 else glass, p + .08, q - .08, 3.5, 4.5, -.02, PANES[i % 5])
                s.bar(steel, q - .08, min(q + .08, b), 3.5, 4.5, -.02, .05, FRAME, 1, 'flr')
        else:
            panels(steel, s, a, b, 3.5, 4.9, PANEL, 3)
        if g:
            c = u(g)
            a = c + GW
            s.rect(concrete, b, a, SKIRT, F1, 0, CONC_DK)
            panels(steel, s, b, a, F1 + GH, 4.9, PANEL, 2)
            for p in (b - .9, a):                                          # cheeks of the porch
                s.bar(steel, p, p + .9, F1 - 1.2, F1 + GH + .3, 0, .55, 0x9ba0a3, 1, 'flrt')
            s.bar(steel, b, a, F1 + GH, F1 + GH + .3, 0, .55, 0x9ba0a3, 1, 'fb')
            s.bar(steel, b - .2, a + .2, F1 + GH + .42, F1 + GH + .6, 0, 1.5, PANEL_LT, 1, 'flrtb')
            for p in (b, a):                                               # reveals through the wall
                steel.face([s.p(p, F1, 0), s.p(p, F1, -.7), s.p(p, F1 + GH, -.7), s.p(p, F1 + GH, 0)], (1 if p == b else -1, 0, 0), METAL_DK)
            steel.face([s.p(b, F1 + GH, 0), s.p(a, F1 + GH, 0), s.p(a, F1 + GH, -.7), s.p(b, F1 + GH, -.7)], (0, -1, 0), METAL_DK)
    louvre_band(steel, s, h, s.w, 5.0, 6.3)
    s.rect(steel, h, s.w, 4.9, 5.0, 0, DARK)
    panels(steel, s, h, s.w, 6.3, 8.7, PANEL_LT, 4, 0, 1)
    panels(steel, s, 0, h, 5.4, 8.7, PANEL_LT, 4, 0, 2)
    curtain(steel, glass, amber, s, 0, s.w, 8.7, F3 - .4)
    s.bar(steel, -.1, u(-31.5), F3 - .4, F3 + 1.1, 0, .2, PANEL_LT, 1, 'ft')
    # Loading deck: columns, soffit with beams, the beam with the numbers
    zb = 23.6
    concrete.face([(XP, 6.4, zb), (XH, 6.4, zb), (XH, 6.4, 33.6), (XP, 6.4, 33.6)], (0, -1, 0), CONC, .62)
    steel.face([(XP, 5.4, 33.6), (XH, 5.4, 33.6), (XH, 5.4, 33.2), (XP, 5.4, 33.2)], (0, -1, 0), CONC_DK)
    concrete.face([(XP, 5.4, 33.2), (XH, 5.4, 33.2), (XH, 6.4, 33.2), (XP, 6.4, 33.2)], (0, 0, -1), CONC, .6)
    concrete.box(XP, XH, 4.0, 6.4, zb - .4, zb, 0xc8c8c2, .9, 't')
    concrete.box(XP, XH, 5.75, 6.4, 28.2, 28.7, CONC, .7, 'tew')
    for n in range(2, 16):
        x = 23 + (n - 14) * 10
        concrete.box(x - .5, x + .5, 1.6, 6.4, 32.3, 33.3, WHITE, 1, 'tb')
        concrete.box(x - .52, x + .52, -1.5, 1.6, 32.28, 33.32, 0x9a9b99, 1, 'b')
        for o in (-.53, .45):                                              # yellow and black corners
            for q in range(6):
                y = .25 + q * .28
                steel.box(x + o, x + o + .08, y, y + .28, 33.26, 33.35, YELLOW if q % 2 else INK, 1, 'tbn')
        if n < 15:
            for z0, z1 in ((zb, 28.2), (28.7, 32.4)):
                for o in (0, 3.33, 6.66):
                    concrete.box(x + o - .22, x + o + .22, 5.8, 6.4, z0, z1, CONC, .72, 'tns')
    e = Side('', XH, 33.6, 0, -1, 10)
    e2 = Side('', XP, zb, 0, 1, 10)
    for q in (e, e2):                                                      # end walls of the deck, seen from inside it
        q.n = (-1, 0, 0) if q is e else (1, 0, 0)
        q.rect(concrete, 0, 10, SKIRT, 6.4, 0, 0x5f6467)
    w = Side('', XP, 17.8, 0, 1, 15.8)                                     # west end of the podium
    panels(steel, w, 0, 15.8, 5.4, F3 + 1.1, PANEL_LT, 4, 0, 2)
    w.rect(concrete, 0, 15.8, SKIRT, 5.4, 0, CONC)
    concrete.face([(XP, F3, 17.8), (-62.1, F3, 17.8), (-31.5, F3, 33.6), (XP, F3, 33.6)], (0, 1, 0), CONC, .85)
    # East wall of the tower above the annex
    t = SIDES['E']
    panels(steel, t, 0, t.w, 8.2, F3 - .4, PANEL_LT, 4)
    # Annex
    x1, z0, z1, top = 175.0, -43.0, 33.6, 9.3
    s = Side('', XE, z1, 1, 0, x1 - XE)
    doors = ((149.0, False), (167.5, True))
    s.rect(concrete, 0, s.w, SKIRT, -.4, 0, CONC_DK)
    panels(steel, s, 0, s.w, -.4, 3.3, PANEL, 3, 0, 3)
    panels(steel, s, 0, s.w, 3.3, 4.9, PANEL, 3)
    louvre_band(steel, s, 0, 30, 5.0, 6.3)
    panels(steel, s, 0, s.w, 4.9, top, PANEL, 4, 0, 3)
    for x, steps in doors:
        c, y = x - XE, .1 if not steps else -.5
        s.bar(steel, c - 2.5, c + 2.5, y - 1.6, y + 3.3, 0, .5, 0x9ba0a3, 1, 'flrt')
        for q in range(4):
            s.rect(amber if q % 3 else glass, c - 1.9 + q * .95 + .03, c - .95 + q * .95 - .03, y + .1, y + 2.6, .53, PANES[q])
        s.rect(steel, c - 1.9, c + 1.9, y + 1.0, y + 1.12, .55, 0x2b6fb3)
        s.bar(steel, c - 2.7, c + 2.7, y + 3.45, y + 3.65, 0, 1.7, PANEL_LT, 1, 'flrtb')
        for q in range(3 if steps else 1):
            s.bar(concrete, c - 2.2, c + 2.2, y - 2, y - .16 * q, .5, .9 + .35 * q, CONC_LT, 1 - .04 * q, 'flrt')
    for a in (3.5, 13, 21):
        for q in range(2):
            s.rect(amber if q else glass, a + q * 1.6, a + q * 1.6 + 1.5, 3.4, 4.5, .04, PANES[q])
    s = Side('', x1, z1, 0, -1, z1 - z0)
    s.n = (1, 0, 0)
    s.rect(concrete, 0, s.w, SKIRT, -1.4, 0, CONC_DK)
    panels(steel, s, 0, s.w, -1.4, top, PANEL, 4, 0, 5)
    for i in range(12):                                                    # outdoor units along the foot of the wall
        s.bar(steel, 8 + i * 5.2, 9 + i * 5.2, -1.2, .1, 0, .5, WHITE, 1, 'flrt')
        s.rect(steel, 8.2 + i * 5.2, 8.8 + i * 5.2, -.9, -.2, .52, DARK)
    s = Side('', x1, z0, -1, 0, x1 - XE)
    s.n = (0, 0, -1)
    s.rect(concrete, 0, s.w, SKIRT, -1.4, 0, CONC_DK)
    panels(steel, s, 0, s.w, -1.4, top, PANEL, 4, 0, 4)
    s = Side('', XE, z0, 0, 1, 18.3)
    s.n = (-1, 0, 0)
    panels(steel, s, 0, s.w, SKIRT, top, PANEL, 4, 0, 4)
    flat(concrete, XE, x1, z0, z1, 8.3, CONC, .82)
    for x in (XE + .25, x1 - .02):
        steel.face([(x, 8.3, z0), (x, 8.3, z1), (x, top, z1), (x, top, z0)], (-1 if x > 150 else 1, 0, 0), PANEL)
    for z, o in ((z0 + .02, 1), (z1 - .02, -1)):
        steel.face([(XE, 8.3, z), (x1, 8.3, z), (x1, top, z), (XE, top, z)], (0, 0, o), PANEL)
    for i in range(23):                                                    # parking lines
        z = -38 + i * 2.6
        for a in (146, 163):
            flat(concrete, a, a + 5, z, z + .12, 8.32, 0xe6e6e0)
    # The long blue banner over the east end
    t.rect(steel, 1.5, t.w - 1.5, 33.2, 39.2, TOP + .06, BLUE, 1.0)
    for i in range(12):
        a = 1.5 + i * (t.w - 3) / 12
        t.rect(steel, a, a + (t.w - 3) / 12, 33.2, 34.2 + .7 * noise(i, 5), TOP + .08, 0x1c5f9e)


def portal(s, a, b, y, main, steel, concrete, glass, amber):
    """A flush porch with real doors. Its floor meets the pavement."""
    d, top = .42, y + (5.2 if main else 3.9)
    s.bar(steel, a - .35, b + .35, y - 2.0, top + .5, 0, d, DARK, 1, 'flrt')
    n = round((b - a) / 2.4)
    w = (b - a) / n
    for i in range(n):
        u = a + i * w
        door = n < 6 and i in (1, 2) or n >= 6 and i % 3 != 0
        s.rect(amber if i % 2 else glass, u + .06, u + w - .06, y + .12 if door else y + .5, y + 2.6, d + .03, PANES[(i + 2) % 5], 1.15)
        s.rect(glass if i % 3 else amber, u + .06, u + w - .06, y + 2.8, top, d + .03, PANES[i % 5], 1.05)
        if door:
            s.rect(steel, u + w / 2 - .05, u + w / 2 + .05, y + .1, y + 2.6, d + .06, METAL_DK)
            for o in (-.26, .2):
                s.bar(steel, u + w / 2 + o, u + w / 2 + o + .06, y + .9, y + 1.9, d + .06, d + .13, METAL_LT, 1, 'flr')
        s.bar(steel, u - .07, u + .07, y, top, d, d + .12, METAL_DK, 1, 'flr')
    s.bar(steel, b - .07, b + .07, y, top, d, d + .12, METAL_DK, 1, 'flr')
    s.bar(steel, a - .8, b + .8, top + .1, top + .55, 0, .75, METAL, 1.02, 'flrtb')


TOP, LOW, RIM = 2.2, 1.3, .7


def miter(i, d):
    """Plan corner i pushed out by d along both walls."""
    a, b = SIDES[KEYS[i - 1]], SIDES[KEYS[i]]
    k = 1 + a.n[0] * b.n[0] + a.n[2] * b.n[2]
    return (PLAN[i][0] + d * (a.n[0] + b.n[0]) / k, PLAN[i][1] + d * (a.n[2] + b.n[2]) / k)


def ring(roof, steel, cyan):
    """The folded metal band round the whole building: leaning fascia, light line, rim."""
    for i, key in enumerate(KEYS):
        s = SIDES[key]
        cuts = [p[0] for p in FOLD[key]]
        us = []
        for a, b in zip(cuts, cuts[1:]):
            r = max(1, round((b - a) / 6))
            us += [a + (b - a) * t / r for t in range(r)]
        us.append(cuts[-1])

        def edge(u, d, y):
            if u == us[0]:
                p = miter(i, d)
            elif u == us[-1]:
                p = miter((i + 1) % len(PLAN), d)
            else:
                p = s.p(u, 0, d)[::2]
            return (p[0], y, p[1])

        for j, (a, b) in enumerate(zip(us, us[1:])):
            (ta, la), (tb, lb) = fold(key, a), fold(key, b)
            sh = .97 + .06 * (j % 2)
            out = (s.n[0], -.1, s.n[2])
            md = LOW + (TOP - LOW) * .55
            ma, mb = ta * .5 + la * .5, tb * .5 + lb * .5
            roof.face([edge(a, LOW, la), edge(b, LOW, lb), edge(b, md, mb), edge(a, md, ma)], out, METAL, sh * .94)
            roof.face([edge(a, md, ma), edge(b, md, mb), edge(b, TOP, tb), edge(a, TOP, ta)], out, METAL, sh * 1.04)
            steel.face([edge(a, -.5, la + .3), edge(b, -.5, lb + .3), edge(b, LOW, lb), edge(a, LOW, la)], (0, -1, 0), METAL_DK)
            cyan.face([edge(a, LOW + .03, la + .05), edge(b, LOW + .03, lb + .05), edge(b, LOW + .08, lb + .25), edge(a, LOW + .08, la + .25)],
                      s.n, METAL_DK)
            roof.face([edge(a, TOP, ta), edge(b, TOP, tb), edge(b, TOP - RIM, tb), edge(a, TOP - RIM, ta)], (0, 1, 0), METAL_LT)
            roof.face([edge(a, TOP - RIM, ta), edge(b, TOP - RIM, tb), edge(b, TOP - RIM, tb - .8), edge(a, TOP - RIM, ta - .8)],
                      (-s.n[0], 0, -s.n[2]), METAL_DK)


E = TOP - RIM                          # field edge outside the wall plane


def field(roof, key, u0, u1, inner, step=6, drop=.25, wall=None, wallcol=METAL_DK, col=METAL, y=None):
    """Standing seam roof from the edge band inward to the line inner(u) (metres behind the
    wall), level across, following the fold along the wall. wall = level its back drops to."""
    s = SIDES[key]
    cuts = sorted({u0, u1} | {p[0] for p in FOLD[key] if u0 < p[0] < u1})
    us = []
    for a, b in zip(cuts, cuts[1:]):
        r = max(1, round((b - a) / step))
        us += [a + (b - a) * t / r for t in range(r)]
    us.append(cuts[-1])
    for j, (a, b) in enumerate(zip(us, us[1:])):
        ya, yb = (fold(key, q)[0] - drop for q in (a, b))
        ia, ib = -inner(a), -inner(b)
        roof.face([s.p(a, ya, E), s.p(b, yb, E), s.p(b, yb, ib), s.p(a, ya, ia)], (0, 1, 0), col, .96 + .07 * (j % 2))
        if wall is not None and ya > wall + .05:
            roof.face([s.p(a, ya, ia), s.p(b, yb, ib), s.p(b, max(wall, yb - 2.2), ib), s.p(a, max(wall, ya - 2.2), ia)],
                      (-s.n[0], 0, -s.n[2]), METAL_LT, .97)
            if min(ya, yb) - 2.2 > wall:
                y = wall
                while y < max(ya, yb) - 2.2:
                    for lo, hi, col2 in ((y, y + 3.0, wallcol), (y + 3.0, y + 4.2, CONC_LT)):
                        a0, a1, b0, b1 = (min(q, t) for t in (ya - 2.2, yb - 2.2) for q in (lo, hi))
                        if a1 > a0 or b1 > b0:
                            roof.face([s.p(a, a0, ia), s.p(b, b0, ib), s.p(b, b1, ib), s.p(a, a1, ia)],
                                      (-s.n[0], 0, -s.n[2]), col2, .85 + .15 * (j % 2))
                    y += 4.2


def tree(m, x, y, z, h, r, seed):
    ps = [(x + r * math.cos(t * 1.2566 + seed), y + h * .42, z + r * math.sin(t * 1.2566 + seed)) for t in range(5)]
    for t in range(5):
        p, q = ps[t], ps[(t + 1) % 5]
        o = ((p[0] + q[0]) / 2 - x, .3, (p[2] + q[2]) / 2 - z)
        m.face([p, q, (x, y + h, z)], o, LEAF, .8 + .35 * noise(seed, t))
        m.face([p, q, (x, y + .2, z)], (o[0], -.3, o[2]), LEAF, .6)


def glazed(glass, concrete, amber, a, b, out, y0, y1, seed):
    """Inner wall of a court: floors of window bands between slabs."""
    r = max(2, round(math.dist(a, b) / 5.5))
    f = max(1, round((y1 - y0) / 4.2))
    h = (y1 - y0) / f
    for lv in range(f):
        y = y0 + lv * h
        for i in range(r):
            p, q = [(a[0] + (b[0] - a[0]) * t / r, a[1] + (b[1] - a[1]) * t / r) for t in (i, i + 1)]
            glass_or = amber if noise(i, lv, seed) > .72 else glass
            glass_or.face([(p[0], y, p[1]), (q[0], y, q[1]), (q[0], y + h * .72, q[1]), (p[0], y + h * .72, p[1])], out,
                          PANES[(i + lv * 2) % 5], 1.1)
        concrete.face([(a[0], y + h * .72, a[1]), (b[0], y + h * .72, b[1]), (b[0], y + h, b[1]), (a[0], y + h, a[1])], out, CONC_LT)


def louvres(steel, x0, x1, z0, z1, y, step, col=METAL_DK):
    r = round((z1 - z0) / step)
    w = (z1 - z0) / r
    for i in range(r):
        z = z0 + w * i
        steel.face([(x0, y + .5, z), (x1, y + .5, z), (x1, y + .06, z + w * .8), (x0, y + .06, z + w * .8)], (0, 1, .4), col, .9)
        steel.face([(x0, y + .5, z), (x1, y + .5, z), (x1, y + .06, z), (x0, y + .06, z)], (0, 0, -1), DARK)


def well(steel, concrete, x0, x1, z0, z1, y, r, deep=1.7, rows=2):
    """Plant court: raised kerb, dark floor, units with fans."""
    for a, b, c, d in ((x0 - .4, x1 + .4, z0 - .4, z0), (x0 - .4, x1 + .4, z1, z1 + .4), (x0 - .4, x0, z0, z1), (x1, x1 + .4, z0, z1)):
        concrete.box(a, b, y - deep, y + .75, c, d, CONC_LT, 1, 'b')
    flat(steel, x0, x1, z0, z1, y - deep, DARK)
    for i in range(r):
        for j in range(rows):
            w, h = (x1 - x0) / r, (z1 - z0) / rows
            a, c = x0 + i * w + .5, z0 + j * h + .5
            steel.box(a, a + w - 1, y - deep, y - deep + 2.1, c, c + h - 1, METAL, .9 + .14 * noise(i, j), 'b')
            flat(steel, a + .5, a + w - 1.5, c + .5, c + h - 1.5, y - deep + 2.14, INK)


def rooftop(roof, steel, concrete, glass, amber):
    hi = 40.95                                          # field of the high parts
    # High west part: band roofs on three sides, plant between them
    field(roof, 'NW', 0, 103.4 + E, lambda u: 17.5)
    field(roof, 'SW', -E, 75.3, lambda u: 18.8)
    for i in range(4):
        z0, z1 = -18.5 + 17.5 * i / 4, -18.5 + 17.5 * (i + 1) / 4
        roof.face([(XW - E, 39.95, z0), (-131, hi, z0), (-131, hi, z1), (XW - E, 39.95, z1)], (0, 1, 0), METAL, .97 + .06 * (i % 2))
        roof.face([(-131, hi, z0), (-114, hi, z0), (-114, hi, z1), (-131, hi, z1)], (0, 1, 0), METAL, .9 + .05 * (i % 2))
    # South range goes on behind the garden, with its own south and end walls
    flat(roof, -62.1, -23, -1, 17.8, hi, METAL, .97)
    up, dn = 41.6, DECK
    concrete.box(-62.1, -22.7, hi, up, 17.5, 17.9, CONC_LT, 1, 'b')
    concrete.box(-23.0, -22.6, hi, up, -1.2, 17.5, CONC_LT, 1, 'b')
    concrete.box(-75, -22.7, hi, up, -1.3, -.9, CONC_LT, 1, 'b')
    glazed(glass, concrete, amber, (-61, 17.8), (-23, 17.8), (0, 0, 1), dn, hi, 1)
    glazed(glass, concrete, amber, (-23, 17.8), (-23, -1), (1, 0, 0), dn, hi, 2)
    glazed(glass, concrete, amber, (-75, -1), (-23, -1), (0, 0, -1), dn, hi, 3)
    # Deep light court of the west part and the plant terrace beside it
    fl = 16.0
    for a, b, o in (((-114, -18.5), (-100, -18.5), (0, 0, 1)), ((-114, -1), (-100, -1), (0, 0, -1)),
                    ((-114, -18.5), (-114, -1), (1, 0, 0)), ((-100, -18.5), (-100, -1), (-1, 0, 0))):
        glazed(glass, concrete, amber, a, b, o, fl, hi, 4)
    flat(concrete, -114, -100, -18.5, -1, fl, 0x55603c)
    flat(concrete, -100, -75, -18.5, -1, hi, CONC)
    concrete.box(-97.5, -88, hi, hi + 2.6, -16.5, -10.5, CONC_LT, 1, 'b')
    steel.box(-86, -78.5, hi, hi + 1.9, -16.3, -13.0, METAL_LT, 1, 'b')
    steel.box(-86, -78.5, hi, hi + 1.6, -11.0, -8.6, METAL, 1, 'b')
    glazed(glass, concrete, amber, (-75, -18.5), (-75, -1), (1, 0, 0), dn, hi, 5)
    # North west band above the inner court: its back wall follows the slope
    s = SIDES['NW']
    for i in range(7):
        a, b = 5 + i * 5.14, 5 + (i + 1) * 5.14
        ya, yb = (fold('NW', q)[0] - .25 for q in (a, b))
        concrete.face([s.p(a, ya, -17.5), s.p(b, yb, -17.5), s.p(b, dn, -17.5), s.p(a, dn, -17.5)], (0, 0, 1), CONC_LT, .9 + .1 * (i % 2))
    ya = fold('NW', 0)[0] - .25
    roof.face([(-34 + E, ya, -36 - E), (-34 + E, ya, -18.5), (-34 + E, dn, -18.5), (-34 + E, dn, -36 - E)], (1, 0, 0), METAL_DK, 1.1)
    roof.face([(-34, ya, -36 - E), (-34 + E, ya, -36 - E), (-34 + E, ya, -18.5), (-34, ya, -18.5)], (0, 1, 0), METAL)
    ya = fold('NW', 5)[0] - .25
    concrete.face([(-39, ya, -18.5), (-32.5, 27.95, -18.5), (-32.5, dn, -18.5), (-39, dn, -18.5)], (0, 0, 1), CONC_LT)
    # Solar panel rows on the north west band, plant wells on the south range
    louvres(steel, -127, -72, -34.5, -20.5, hi + .02, 2.33, 0x4b5966)
    for i in range(4):
        steel.box(-126.6 + i * 2.7, -124.6 + i * 2.7, hi, hi + 1.5, -15.5, -4, METAL, .9 + .04 * i, 'b')
    well(steel, concrete, -126.5, -81, 4.2, 15.8, hi, 8)
    well(steel, concrete, -55, -25.5, 4.6, 15.4, hi, 5)
    for x in (-70, -64):
        concrete.box(x - .3, x + .3, hi, hi + .7, -.8, 17.4, CONC_DK, 1, 'b')

    # Garden: boards between the two high parts, cut by the slanting south roof
    def south(x):
        return 31.4 if x < 16 else 31.4 - (x - 16) * 17.6 / 30
    n = 24
    for i in range(n):
        a, b = -23 + 69 * i / n, -23 + 69 * (i + 1) / n
        for x0, x1 in (((a, 16), (16, b)) if a < 16 < b else ((a, b),)):
            concrete.face([(x0, dn, -20.6), (x1, dn, -20.6), (x1, dn, south(x1)), (x0, dn, south(x0))], (0, 1, 0), TIMBER if i % 2 else TIMBER_DK)
    concrete.face([(-59, dn, 17.8), (-23, dn, 17.8), (-23, dn, 31.4), (-32, dn, 31.4)], (0, 1, 0), TIMBER)
    concrete.face([(-75, dn, -18.5), (-23, dn, -18.5), (-23, dn, -1), (-75, dn, -1)], (0, 1, 0), CONC, .8)
    flat(concrete, -34, -23, -20.6, -18.5, dn, CONC, .8)
    # beds
    for i in range(7):
        x = -20 + i * 5.2 if i < 3 else 14.5 + (i - 3) * 6.6
        z0, z1 = (-17, -1.5) if i < 3 else (-3.4, south(x + 2.4) - 3.2)
        concrete.box(x, x + 2.4, dn, dn + .5, z0, z1, CONC_LT, 1, 'bt')
        flat(concrete, x, x + 2.4, z0, z1, dn + .5, SOIL)
        for j in range(4):
            z = z0 + 1.6 + j * (z1 - z0 - 3.2) / 3
            tree(concrete, x + 1.2, dn + .5, z, 1.4 + 1.8 * noise(i, j), .9 + .3 * noise(j, i), i * 5 + j)
    for i in range(6):
        tree(concrete, -40 + i * 8.6, dn, 27.6 + 1.4 * noise(i, 2), 1.6 + 1.2 * noise(i, 6), 1.1, i)
    # White box with a glazed south front, stair well beside it
    concrete.box(-3.0, 9.6, dn, dn + 5.2, 1.0, 21.4, 0xdfe0dc, 1, 'b')
    concrete.box(-3.4, 10.0, dn + 5.2, dn + 5.6, .6, 21.8, 0xe8e9e5, 1)
    for i in range(4):
        (amber if i % 2 else glass).face([(-2.4 + i * 2.9, dn + .1, 21.45), (.3 + i * 2.9, dn + .1, 21.45), (.3 + i * 2.9, dn + 3.4, 21.45),
                                          (-2.4 + i * 2.9, dn + 3.4, 21.45)], (0, 0, 1), PANES[i])
    for z in (4, 9.5, 15):
        amber.face([(9.65, dn + .1, z), (9.65, dn + .1, z + 3.6), (9.65, dn + 3.4, z + 3.6), (9.65, dn + 3.4, z)], (1, 0, 0), PANES[3])
    concrete.box(-3, 8.2, dn, dn + 1.1, -9, .2, CONC_LT, 1, 'bt')
    flat(glass, -2.6, 7.8, -8.6, -.2, dn + .9, INK)
    for i in range(3):
        steel.box(-1.5 + i * 6, 2.5 + i * 6, dn, dn + 2.2, -19.8, -16.2, METAL, 1, 'b')
        flat(steel, -.9 + i * 6, 1.9 + i * 6, -19.2, -16.8, dn + 2.24, INK)
    # Low and rising north band, south east band with its slanted edge
    field(roof, 'N', 0, 174.3, lambda u: 4.1 if u > 123.3 else 4.1 + (123.3 - u) * 13.6 / 22 if u > 101.3 else 17.7, wall=dn, wallcol=0x46555c)
    field(roof, 'S', 47.5, 171.8, lambda u: 2.2 + (u - 47.5) * 17.6 / 30 if u < 77.5 else 19.8, wall=dn, wallcol=0x46555c)
    field(roof, 'S', 0, 47.5, lambda u: 2.2, wall=dn)
    field(roof, 'D', 0, 34.44, lambda u: 1.6, step=9, wall=dn)

    # Planted court of the east part
    v0, v1, zn, zs = 46.0, 104.0, -7.0, 13.8
    fl = 11.6
    for a, b, o in (((v0, zn), (v1, zn), (0, 0, 1)), ((v0, zs), (v1, zs), (0, 0, -1)), ((v0, zn), (v0, zs), (1, 0, 0)), ((v1, zn), (v1, zs), (-1, 0, 0))):
        glazed(glass, concrete, amber, a, b, o, fl, dn, 7)
    flat(concrete, v0, v1, zn, zs, fl, 0x55603c)
    for i in range(10):
        tree(concrete, v0 + 5 + i * 5.3, fl, -3.5 + 14 * noise(i, 3), 4 + 3.5 * noise(i, 8), 2.4, i)
    s = Side('', v0 - .3, zs, 0, -1, zs - zn)
    s.rect(glass, 0, s.w, dn, dn + 1.1, 0, 0x5b7076)
    s.bar(steel, 0, s.w, dn + 1.08, dn + 1.16, -.05, .05, METAL_LT, 1, 'fltr')
    # Crossing frame, then the terrace and the plant court at the east end
    roof.box(v1, v1 + 4, dn, hi, zn, zs, METAL, 1, 'bns')
    flat(concrete, v1 + 4, 136.5, zn, zs, 37.4, CONC_LT, .96)
    flat(roof, 136.5, 140.3 + E, zn, zs, 40.35, METAL)
    for z, o in ((zn, 1), (zs, -1)):
        concrete.face([(v1 + 4, 37.4, z), (136.5, 37.4, z), (136.5, hi, z), (v1 + 4, hi, z)], (0, 0, o), CONC_LT)
    concrete.face([(136.5, 37.4, zn), (136.5, 37.4, zs), (136.5, 40.35, zs), (136.5, 40.35, zn)], (-1, 0, 0), CONC_LT, .95)
    flat(concrete, 110, 134.5, zn + 1.2, 1.5, 37.46, TIMBER)
    for i in range(2):
        steel.box(112 + i * 6, 116.4 + i * 6, 37.4, 39.9, 6, 11, METAL, 1, 'b')
        flat(steel, 112.6 + i * 6, 115.8 + i * 6, 6.6, 10.4, 39.94, INK)
    # Louvre strip and pipes on the north band, ribbed skylight on the south one
    louvres(steel, 48, 103, -21.4, -17.0, hi + .02, 1.47)
    louvres(steel, 84.5, 95, 15.5, 31.5, hi + .02, 2.0)


def scene():
    roof = Bucket('Wave_Ocean_Roof', .46, .42)
    steel = Bucket('White_Steel_Trusses', .44, .40)
    concrete = Bucket('Concrete_Plinth_Skirt', .84, .02)
    glass = Bucket('Auction_Hall_Glass', .16, .35)
    amber = Bucket('Market_Amber_Glow', .18, .30, ((1.0, .72, .36), 1.35))
    cyan = Bucket('Wave_Cyan_LED_Glow', .30, .20, ((.42, .82, 1.0), 1.7))
    facades(steel, concrete, glass, amber)
    lower(steel, concrete, glass, amber)
    ring(roof, steel, cyan)
    rooftop(roof, steel, concrete, glass, amber)
    return roof, steel, concrete, glass, amber, cyan


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    total = 0
    for b in scene():
        t = sum(len(f) - 2 for f in b.f)
        total += t
        print(f'{b.name}: {t} triangles')
        b.build()
    print('total', total)
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_texcoords=False,
                              export_lights=False, export_cameras=False, export_animations=False)


if __name__ == '__main__':
    export_hero(build, 'noryangjin-fish-market')

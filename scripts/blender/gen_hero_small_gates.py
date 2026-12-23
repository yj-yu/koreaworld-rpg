"""Four smaller gates of the Seoul City Wall: Changuimun, Sukjeongmun, Hyehwamun, Gwanghuimun.

python scripts/blender/gen_hero_small_gates.py palace-gate-changuimun [-- /tmp/raw.glb]

With -- write the uncompressed file for a look. Without it, compress and replace
public/models/heroes/<id>.glb. The two shared pictures stay external (tex/).

Known facts
  All four: one arched passage in a stone base, a three by two bay timber pavilion with a
  hipped (ujingak) roof on top.
  Changuimun: pair of phoenixes carved above the arch and lotus-leaf spouts (general knowledge,
  not re-checked against a source here), pavilion of 1741-42, two-winged (iikgong) brackets, brick parapet without gun
  loops (Encyclopedia of Korean Culture E0055516, sidae.com 2015120216228091667).
  Sukjeongmun: pavilion of 1976, plaque in Hanja written from left to right
  (Encyclopedia E0031852, nocutnews.co.kr 1030356).
  Hyehwamun: rebuilt 1992-94, winged brackets, painted phoenixes on the passage ceiling
  (Encyclopedia E0063653, metroseoul.co.kr 20240709500375). A board after the 1744 original
  replaced the modern one in November 2019 (go.seoul.co.kr 20191125500041).
  Gwanghuimun: arch moved 15 m and pavilion rebuilt in 1975 (Encyclopedia E0005355).
Estimates
  Every dimension (footprint and passage follow the existing collision boxes, which come from
  the Overture outline), stone sizes and tones, brackets, railings, door leaves, parapets of the
  three gates other than Changuimun, spouts, plaque colours, the reading direction of the
  Changuimun and Gwanghuimun boards, and the drawing of the phoenixes.
  The terrain under Changuimun rises 8 m along the passage (the real road cut is missing from
  the elevation data), so its vault climbs in steps.
Lettering and birds are original stroke paths, not traced from pictures.
"""
import json
import math
import random
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/blender'))
import bpy  # noqa: E402
import gen_palaces as G  # noqa: E402

# ang: direction of the wall axis u. bu, bv: half size of the base. out: side of v facing
# away from the city. cols, eave: half sizes. lat, lon, y0: model origin on the terrain.
GATES = {
    'palace-gate-changuimun': dict(
        ang=55.9, bu=10.86, bv=8.33, deck=11.62, bottom=-8.68, out=-1, cols=(4.55, 3.25), eave=(6.36, 5.05),
        hc=2.95, rise=4.0, course=.73, tones=(0xdcd5c8, 0xcec7b9, 0xc3bbad, 0xe4ded2, 0xcabfad), old=.16,
        text='彰義門', rtl=True, brick=True, loops=False, lotus=True, bird=True,
        lat=37.592612, lon=126.966521, y0=121.81),
    'palace-gate-sukjeongmun': dict(
        ang=51.9, bu=11.35, bv=5.58, deck=6.28, bottom=-4.71, out=-1, cols=(5.05, 2.45), eave=(6.83, 3.95),
        hc=2.75, rise=3.35, course=.52, tones=(0xeae6dd, 0xe0dbd1, 0xd7d1c6, 0xf0ece4, 0xddd5c7), old=.08,
        text='肅靖門', rtl=False, brick=False, loops=True, lotus=False, bird=False,
        lat=37.595532, lon=126.981084, y0=209.54),
    'palace-gate-hyehwamun': dict(
        ang=58.0, bu=10.92, bv=6.68, deck=5.06, bottom=-3.48, out=-1, cols=(4.75, 3.1), eave=(6.42, 4.85),
        hc=2.85, rise=3.8, course=.50, tones=(0xebe7df, 0xe1ddd4, 0xd8d3c9, 0xf1eee7, 0xe0d8cb), old=.05,
        text='惠化門', rtl=True, brick=False, loops=False, lotus=False, bird=True,
        lat=37.587962, lon=127.003869, y0=50.19),
    'palace-gate-gwanghuimun': dict(
        ang=-79.8, bu=14.89, bv=8.41, deck=6.29, bottom=-3.24, out=1, cols=(7.6, 4.3), eave=(9.9, 6.5),
        hc=3.35, rise=4.9, course=.66, tones=(0xe4dfd4, 0xd6d0c3, 0xc8c0b1, 0xece7dd, 0xcfc5b4), old=.16,
        text='光熙門', rtl=True, brick=False, loops=True, lotus=False, bird=False,
        lat=37.564355, lon=127.009974, y0=32.26),
}
R = 2.28                # clear half width, just inside the 2.3 m of the collision boxes
JOINT = 0x8b8375
RED, RED_D, GREEN, GREEN_D = 0x7f3022, 0x5a231a, 0x47705e, 0x2c5246
OCHRE, IRON, LIME = 0xb98f4c, 0x3d3a37, 0xd9d3c6
TILE, TILE_D = 0x565b60, 0x3b4045

# Brush paths on a 100-unit square, y down.
GLYPH = {
    '門': [[(13, 11), (11, 91)], [(13, 13), (41, 9), (40, 43)], [(17, 27), (39, 24)], [(13, 43), (41, 39)],
          [(58, 10), (57, 43)], [(58, 12), (89, 9), (89, 87), (76, 82)], [(59, 27), (86, 24)], [(58, 43), (88, 39)]],
    '化': [[(35, 8), (24, 28), (6, 48)], [(25, 32), (24, 92)], [(56, 8), (54, 78), (60, 86), (88, 85), (92, 66)],
          [(86, 24), (72, 40), (40, 58)]],
    '光': [[(50, 5), (49, 42)], [(20, 16), (32, 33)], [(82, 12), (67, 33)], [(7, 47), (93, 42)],
          [(38, 47), (33, 68), (8, 91)], [(59, 46), (57, 80), (64, 87), (88, 85), (92, 68)]],
    '彰': [[(33, 4), (35, 12)], [(12, 16), (56, 13)], [(23, 19), (28, 28)], [(46, 17), (41, 28)], [(6, 32), (62, 29)],
          [(16, 40), (16, 67)], [(16, 40), (52, 38), (51, 66)], [(17, 53), (50, 51)], [(16, 67), (51, 65)],
          [(6, 79), (62, 75)], [(34, 67), (34, 96)], [(90, 8), (80, 20), (66, 30)], [(93, 34), (82, 48), (66, 59)],
          [(96, 61), (82, 80), (62, 94)]],
    '義': [[(33, 3), (40, 11)], [(66, 2), (59, 11)], [(17, 14), (84, 12)], [(23, 23), (77, 21)], [(7, 33), (94, 31)],
          [(50, 13), (50, 32)], [(42, 38), (14, 45)], [(5, 54), (95, 51)], [(29, 43), (29, 90), (20, 85)],
          [(8, 75), (47, 66)], [(58, 37), (64, 67), (80, 87), (92, 91), (93, 79)], [(84, 58), (70, 76), (50, 91)],
          [(74, 38), (82, 45)]],
    '肅': [[(50, 3), (50, 38)], [(24, 11), (76, 9), (75, 31)], [(7, 21), (93, 19)], [(24, 32), (75, 31)],
          [(15, 42), (14, 70), (6, 93)], [(15, 42), (85, 40), (85, 94)], [(28, 50), (28, 90)], [(29, 60), (44, 59)],
          [(28, 74), (44, 72)], [(44, 47), (44, 94)], [(57, 47), (57, 94)], [(57, 60), (72, 58)], [(57, 74), (72, 72)],
          [(72, 50), (72, 90)]],
    '靖': [[(21, 5), (25, 14)], [(5, 22), (42, 19)], [(14, 30), (18, 58)], [(35, 28), (28, 58)], [(3, 72), (44, 63)],
          [(52, 16), (94, 13)], [(56, 27), (90, 25)], [(48, 39), (97, 36)], [(72, 4), (72, 38)],
          [(57, 48), (56, 94)], [(57, 48), (89, 46), (89, 93), (80, 89)], [(58, 61), (88, 59)], [(57, 74), (88, 72)]],
    '惠': [[(10, 13), (90, 10)], [(25, 21), (25, 48)], [(25, 21), (76, 19), (75, 47)], [(26, 34), (75, 32)],
          [(25, 48), (75, 46)], [(50, 3), (50, 58)], [(12, 60), (86, 55)], [(80, 49), (88, 60)],
          [(16, 71), (10, 88)], [(30, 68), (34, 90), (66, 91), (72, 78)], [(48, 66), (54, 77)], [(80, 67), (90, 82)]],
    '熙': [[(16, 6), (15, 62)], [(16, 7), (52, 5)], [(17, 25), (46, 24), (46, 43)], [(31, 7), (31, 24)],
          [(17, 43), (46, 42)], [(31, 43), (31, 61)], [(15, 62), (54, 60)], [(62, 9), (90, 7), (89, 33)],
          [(63, 33), (89, 32)], [(62, 9), (62, 58), (70, 64), (92, 62), (94, 50)],
          [(15, 74), (8, 91)], [(35, 75), (38, 89)], [(59, 74), (64, 88)], [(81, 72), (92, 89)]],
}
# One phoenix in flight, head at the right end. Later strokes lie over earlier ones.
BIRD = [
    ([(36, 60), (20, 46), (-2, 30)], 8, 0x9a4231), ([(36, 62), (16, 58), (-10, 52)], 8, 0xb8954e),
    ([(38, 64), (18, 72), (-8, 74)], 8, 0x9a4231), ([(42, 64), (28, 80), (8, 96)], 8, 0x3f6483),
    ([(58, 58), (72, 68), (92, 72)], 15, 0x3f6483), ([(52, 60), (64, 78), (84, 92)], 15, 0x4f7f6a),
    ([(44, 56), (30, 40), (8, 12)], 15, 0x3f6483), ([(50, 54), (42, 32), (28, 0)], 16, 0x4f7f6a), ([(56, 52), (54, 28), (50, -6)], 15, 0x3f6483),
    ([(30, 62), (52, 62), (68, 48), (78, 28), (88, 26)], 19, 0xb0603c), ([(82, 25), (92, 25), (103, 32)], 7, 0xb8954e),
    ([(84, 24), (76, 14), (62, 14)], 6, 0x9a4231), ([(86, 23), (84, 10), (74, 2)], 6, 0xb8954e),
]


def shade(c, k):
    r, g, b = ((c >> s) & 255 for s in (16, 8, 0))
    f = lambda x: max(0, min(255, round(x * k)))
    return f(r) << 16 | f(g) << 8 | f(b)


class Gate:
    def __init__(self, key):
        self.key = key
        self.g = g = GATES[key]
        self.rng = random.Random(key)
        self.F = G.Frame(0, 0, math.radians(g['ang']))
        self.ground = self.terrain()

    # Terrain relative to the origin, on the grid the game walks on.
    def terrain(self):
        g, F = self.g, self.F
        self.gu = [-g['bu'] + 2 * g['bu'] * i / 24 for i in range(25)]
        self.gv = [-g['bv'] + 2 * g['bv'] * j / 20 for j in range(21)]
        ox, oz = (g['lon'] - 126.978) * 88237.38, (37.5665 - g['lat']) * 110950
        pts = [F.p(u, 0, v) for v in self.gv for u in self.gu]
        r = subprocess.run(['node', 'scripts/palaces/sample-dem.mjs'], cwd=ROOT, check=True, text=True, capture_output=True,
                           input=json.dumps([[x + ox, z + oz] for x, _, z in pts]))
        h = [q - g['y0'] for q in json.loads(r.stdout)]
        return [h[j * 25:j * 25 + 25] for j in range(21)]

    def at(self, u, v):
        x = (u + self.g['bu']) / (2 * self.g['bu']) * 24
        z = (v + self.g['bv']) / (2 * self.g['bv']) * 20
        i, j = max(0, min(23, int(x))), max(0, min(19, int(z)))
        a, b, H = x - i, z - j, self.ground
        return (H[j][i] * (1 - a) + H[j][i + 1] * a) * (1 - b) + (H[j + 1][i] * (1 - a) + H[j + 1][i + 1] * a) * b

    # ── masonry ──
    def tone(self, k=1):
        g, r = self.g, self.rng
        c = g['tones'][4] if r.random() < g['old'] else r.choice(g['tones'][:4])
        return shade(c, k * r.uniform(.95, 1.05))

    def stone(self, pts, uv01, hint, k=1, col=None):
        """One dressed stone. The atlas holds six with their joints: use one of them whole."""
        a, b, v0 = self.rng.choice([(162, 471, .5), (471, 812, .5), (812, 1186, .5), (27, 368, 0), (368, 684, 0), (684, 1051, 0)])
        G.ATL.poly(pts, col or self.tone(k), [G.uvr('ashlar', (a + (b - a) * u) / 1024, v0 + .5 * v) for u, v in uv01], hint)

    def rows(self, y0, y1):
        n = max(1, round((y1 - y0) / self.g['course']))
        w = [self.rng.uniform(.86, 1.14) for _ in range(n)]
        s, y, out = sum(w), y0, []
        for q in w:
            out.append((y, y + (y1 - y0) * q / s))
            y = out[-1][1]
        return out

    def cuts(self, a, b, lo=.62, hi=1.18):
        """Uneven stone lengths from a to b, never leaving a sliver."""
        k, d = self.g['course'] / .55, 1 if b > a else -1
        x, out = a, [a]
        while abs(b - x) > hi * k * 1.25:
            x += d * self.rng.uniform(lo, hi) * k
            out.append(x)
        if abs(b - x) > hi * k * .95:
            out.append((x + b) / 2)
        return out + [b]

    def plain(self, P, a, b, y0, y1, hint, low):
        """Wall P(x, y) between a and b. One big face under the ground, coursed stones above."""
        if low > y0:
            G.ATL.poly([P(a, y0), P(b, y0), P(b, low), P(a, low)], JOINT, None, hint)
        for r0, r1 in self.rows(max(low, y0), y1):
            c = self.cuts(a, b, .8, 1.5)
            for x0, x1 in zip(c, c[1:]):
                k = 1 - .10 * max(0, 1 - (r0 - low) / 1.4) - (.07 if r1 > y1 - .05 else 0)
                self.stone([P(x0, r0), P(x1, r0), P(x1, r1), P(x0, r1)], [(0, 0), (1, 0), (1, 1), (0, 1)], hint, k)

    def facade(self, s, spring):
        g, F = self.g, self.F
        v, bu, top, hint, rad = s * g['bv'], g['bu'], g['deck'], F.d(0, s), R + .40
        P = lambda x, y: F.p(x, y, v)
        n = 6
        low = min(self.at(-bu + 2 * bu * i / 40, v) for i in range(41)) - .5
        for side in (-1, 1):
            G.ATL.poly([P(side * R, g['bottom']), P(side * bu, g['bottom']), P(side * bu, low), P(side * R, low)], JOINT, None, hint)
        crown = spring + rad
        arc = lambda x: spring + math.sqrt(max(0, rad * rad - x * x))
        edge = lambda y: rad if y <= spring else math.sqrt(max(0, rad * rad - (y - spring) ** 2))
        bands = self.rows(low, spring) + self.rows(spring, top)
        for r0, r1 in bands:
            k = 1 - .10 * max(0, 1 - (r0 - low) / 1.6) - (.07 if r1 > top - .05 else 0)
            if r0 >= crown:
                c = self.cuts(-bu, bu)
                for x0, x1 in zip(c, c[1:]):
                    self.stone([P(x0, r0), P(x1, r0), P(x1, r1), P(x0, r1)], [(0, 0), (1, 0), (1, 1), (0, 1)], hint, k)
                continue
            for side in (-1, 1):
                e0 = edge(r0)
                e1 = edge(r1) if r1 < crown else 0
                c = self.cuts(side * max(e0, .4), side * bu)
                for i, (x0, x1) in enumerate(zip(c, c[1:])):
                    if i:
                        self.stone([P(x0, r0), P(x1, r0), P(x1, r1), P(x0, r1)], [(0, 0), (1, 0), (1, 1), (0, 1)], hint, k)
                        continue
                    # The stone against the ring follows its curve. The voussoirs cover the cut edge.
                    q = [(side * e1, r1), (x1, r1), (x1, r0), (x0, r0)]
                    if e0 > e1:
                        q += [(side * (e0 + (e1 - e0) * j / n), arc(e0 + (e1 - e0) * j / n)) for j in range(1, n)]
                        if r1 >= crown:
                            q.append((0, crown))
                    w = x1 - side * e1
                    self.stone([P(*p) for p in q], [((p[0] - side * e1) / w, (p[1] - r0) / (r1 - r0)) for p in q], hint, k)

    def ring(self, s, spring):
        """Two tall jamb stones a side, then thirteen voussoirs with a deeper keystone."""
        F, v = self.F, s * self.g['bv']
        foot = min(self.at(u, v) for u in (-3, -1.5, 0, 1.5, 3)) - .6
        for side in (-1, 1):
            mid = foot + (spring - foot) * .52
            for y0, y1 in ((foot, mid), (mid, spring)):
                a, b, o = side * R, side * (R + .62), v + s * .05
                q = [(a, y0), (b, y0), (b, y1), (a, y1)]
                self.stone([F.p(x, y, o) for x, y in q], [(0, 0), (1, 0), (1, 1), (0, 1)], F.d(0, s), 1.03)
                G.ATL.poly([F.p(a, y0, v), F.p(a, y0, o), F.p(a, y1, o), F.p(a, y1, v)], self.tone(.85), None, F.d(-side, 0))
                self.stone([F.p(b, y0, v - s * .05), F.p(b, y0, o), F.p(b, y1, o), F.p(b, y1, v - s * .05)],
                           [(.4, .2), (.6, .2), (.6, .8), (.4, .8)], F.d(side, 0), .9)
        n = 13
        for i in range(n):
            t0, t1 = math.pi * i / n, math.pi * (i + 1) / n
            key = i == n // 2
            ro, o = R + (.80 if key else .62), v + s * (.12 if key else .05)
            col = self.tone(1.05)
            pt = lambda t, r, z: F.p(r * math.cos(t), spring + r * math.sin(t), z)
            tm = (t0 + t1) / 2
            # In two halves, so the inner edge reads as a curve
            for a, b, u in ((t0, tm, 0), (tm, t1, .5)):
                self.stone([pt(a, R, o), pt(b, R, o), pt(b, ro, o), pt(a, ro, o)], [(0, u), (0, u + .5), (1, u + .5), (1, u)], F.d(0, s), col=col)
                up = (F.d(math.cos(tm), 0)[0], math.sin(tm), F.d(math.cos(tm), 0)[2])
                G.ATL.poly([pt(a, ro, v - s * .05), pt(b, ro, v - s * .05), pt(b, ro, o), pt(a, ro, o)], shade(col, .9), None, up)
                G.ATL.poly([pt(a, R, v), pt(b, R, v), pt(b, R, o), pt(a, R, o)], shade(col, .8), None, tuple(-q for q in up))
            for t, sg in ((t0, -1), (t1, 1)):
                dn = F.d(-math.sin(t) * sg, 0)
                if key:
                    G.ATL.poly([pt(t, R, v), pt(t, ro, v), pt(t, ro, o), pt(t, R, o)], shade(col, .85), None, (dn[0], math.cos(t) * sg, dn[2]))

    def passage(self):
        """Side walls, stone vaults and a boarded bay for the leaves. Returns the two spring heights."""
        g, F = self.g, self.F
        bv, out = g['bv'], g['out']
        slope = self.key.endswith('changuimun')
        far = lambda a, b: max(self.at(u, a + (b - a) * j / 4) for u in (-2, 0, 2) for j in range(5))
        near = lambda a, b: min(self.at(u, a + (b - a) * j / 4) for u in (-2, 0, 2) for j in range(5))
        # parts: v0, v1 (v0 < v1), crown, boarded
        if slope:
            e = [-bv, -6.1, -3.9, -1.3, 1.1, 3.4, 5.8, bv]
            parts = [[a, b, far(a, b) + (3.6 if i else 3.75), i == 2] for i, (a, b) in enumerate(zip(e, e[1:]))]
            parts[2][2] = parts[1][2] - .15
        else:
            crown = min(g['deck'] - .95, 4.75)
            a, b = sorted((out * (bv - 2.7), out * (bv - 5.3)))
            parts = [[-bv, a, crown, False], [a, b, crown + .42, True], [b, bv, crown, False]]
        n = 26                                           # same facets as the arch ring
        for i, (a, b, crown, board) in enumerate(parts):
            low = near(a, b) - .4
            sp = crown if board else crown - R
            for side in (-1, 1):
                W = lambda x, y: F.p(side * R, y, x)
                self.plain(W, a, b, g['bottom'], sp, F.d(-side, 0), low)
            m = max(1, round((b - a) / 1.25))
            if board:
                for j in range(6):
                    u0, u1 = -R + 2 * R * j / 6, -R + 2 * R * (j + 1) / 6
                    G.ATL.poly([F.p(u0, crown, a), F.p(u1, crown, a), F.p(u1, crown, b), F.p(u0, crown, b)],
                               0x86705a if j % 2 else 0x7a6450, None, (0, -1, 0))
                for z in (a + .14, b - .14):
                    self.beam((-R, z), (R, z), crown - .30, crown, .13, 'band', 2)
                if g['bird'] and not g['lotus']:
                    self.birds(crown - .03, (a + b) / 2, b - a)
            else:
                for q in range(n):
                    t0, t1 = math.pi * q / n, math.pi * (q + 1) / n
                    c = [a] + [a + (b - a) * (j + (.5 if q // 2 % 2 else 0)) / m for j in range(0 if q // 2 % 2 else 1, m)] + [b]
                    tm = (t0 + t1) / 2
                    d = F.d(-math.cos(tm), 0)
                    for z0, z1 in zip(c, c[1:]):
                        self.stone([F.p(R * math.cos(t), sp + R * math.sin(t), z) for t, z in ((t0, z0), (t0, z1), (t1, z1), (t1, z0))],
                                   [(0, 0), (1, 0), (1, 1), (0, 1)], (d[0], -math.sin(tm), d[2]), .86)
        # Upright faces where neighbouring bays differ in height
        def head(p, u):
            return p[2] if p[3] else p[2] - R + math.sqrt(max(0, R * R - u * u))
        for p, q in zip(parts, parts[1:]):
            m = 26                                       # shares its corners with the vault
            for j in range(m):
                u0, u1 = -R * math.cos(math.pi * j / m), -R * math.cos(math.pi * (j + 1) / m)
                h0, h1, k0, k1 = head(p, u0), head(p, u1), head(q, u0), head(q, u1)
                s = 1 if h0 + h1 < k0 + k1 else -1       # faces the higher bay
                G.ATL.poly([F.p(u0, h0, p[1]), F.p(u1, h1, p[1]), F.p(u1, k1, p[1]), F.p(u0, k0, p[1])], shade(self.g['tones'][2], .8), None, F.d(0, s))
        # Paving laid on the terrain, so nobody wades in it
        rows = round(2 * bv / 1.05)
        for j in range(rows):
            z0, z1 = -bv + 2 * bv * j / rows, -bv + 2 * bv * (j + 1) / rows
            c = [-R, -1.35, -.2, .95, R]                   # shared joints: the slabs are not level
            for u0, u1 in zip(c, c[1:]):
                self.stone([F.p(u, self.at(u, z) + .06, z) for u, z in ((u0, z0), (u1, z0), (u1, z1), (u0, z1))],
                           [(0, 0), (1, 0), (1, 1), (0, 1)], (0, 1, 0), .88)
        self.leaves(next(p for p in parts if p[3]))
        return parts[0][2] - R, parts[-1][2] - R

    def leaves(self, part):
        """Two plank leaves swung back against the walls, on stone pivots."""
        F, out = self.F, self.g['out']
        a, b, crown, _ = part
        w = min(R - .04, b - a - .34)
        z0 = (b - .3) if out > 0 else (a + .3)           # hinge next to the outer arch
        z1 = z0 - out * w
        lo, hi = max(self.at(s * R, z) for s in (-1, 1) for z in (z0, z1)) + .16, crown - .34
        for side in (-1, 1):
            ui, uo = side * (R - .17), side * (R - .05)
            for j in range(3):
                y0, y1 = lo + (hi - lo) * j / 3, lo + (hi - lo) * (j + 1) / 3
                G.ATL.poly([F.p(ui, y0, z0), F.p(ui, y0, z1), F.p(ui, y1, z1), F.p(ui, y1, z0)], 0xc4aba0,
                           G.quad_uv('gate', .01, .49), F.d(-side, 0))
            for z, s in ((z0, out), (z1, -out)):
                G.ATL.poly([F.p(ui, lo, z), F.p(uo, lo, z), F.p(uo, hi, z), F.p(ui, hi, z)], RED_D, None, F.d(0, s))
            for y, s in ((lo, -1), (hi, 1)):
                G.ATL.poly([F.p(ui, y, z0), F.p(uo, y, z0), F.p(uo, y, z1), F.p(ui, y, z1)], RED_D, None, (0, s, 0))
            u0, u1 = sorted((ui - side * .025, uo))
            v0, v1 = sorted((z0, z1))
            for f in (.12, .5, .88):                     # iron straps
                y = lo + (hi - lo) * f
                G.box(F, u0, u1, v0 + .02, v1 - .02, y - .06, y + .06, IRON, sides=(1, 1, side < 0, side > 0), bottom=True)
            u0, u1 = sorted((side * (R - .42), side * R))
            G.box(F, u0, u1, z0 - .2, z0 + .2, lo - .9, lo - .02, self.tone(.95))
            # Ring handle
            y = lo + (hi - lo) * .42
            z = z1 + out * .3
            G.box(F, *sorted((ui - side * .05, ui)), z - .09, z + .09, y - .09, y + .09, OCHRE, sides=(1, 1, side < 0, side > 0), bottom=True)

    # ── strokes ──
    def ribbon(self, P, pts, w, col, hint):
        """Flat brush stroke with mitred corners. P maps the 100-unit square into the model."""
        n = len(pts)
        L = []
        for i, (x, y) in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
            d = [(b[0] - a[0]), (b[1] - a[1])]
            q = math.hypot(*d) or 1
            t = w * (.62 if i == n - 1 else .5 if i else .56)
            if i == n - 1 and n > 2:
                t *= .6
            L.append((x - d[1] / q * t, y + d[0] / q * t, x + d[1] / q * t, y - d[0] / q * t))
        for a, b in zip(L, L[1:]):
            G.ATL.poly([P(a[0], a[1]), P(b[0], b[1]), P(b[2], b[3]), P(a[2], a[3])], col, None, hint)

    def feather(self, P, pts, w, col, hint):
        """Curved stroke, narrow at the root, fullest past the middle, ending in a point."""
        q = []
        for i in range(len(pts) - 1):
            a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
            for t in (0, .5):
                q.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
        q.append(pts[-1])
        L, n = [], len(q) - 1
        for i, (x, y) in enumerate(q):
            a, b = q[max(0, i - 1)], q[min(n, i + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            body = (.6, .95, 1.1, 1, .8, .58, .45, .45, .3)[i] if w > 18 else .45 + .9 * math.sin(math.pi * .8 * i / n)
            m, h = math.hypot(dx, dy), w * .5 * body
            L.append(((x - dy / m * h, y + dx / m * h), (x + dy / m * h, y - dx / m * h)))
        for a, b in zip(L, L[1:-1]):
            G.ATL.poly([P(*a[0]), P(*b[0]), P(*b[1]), P(*a[1])], col, None, hint)
        G.ATL.poly([P(*L[-2][0]), P(*q[-1]), P(*L[-2][1])], col, None, hint)

    def birds(self, y, v, d):
        F, s = self.F, min(1.9, d - .5)
        for k in (-1, 1):
            for i, (pts, w, col) in enumerate(BIRD):
                self.feather(lambda a, b: F.p(k * (.14 + (100 - a) / 100 * s), y - i * .008, v + k * (b / 100 - .5) * s), pts, w, col, (0, -1, 0))

    def carved_birds(self, s, y):
        """Pair of phoenixes in low relief above the arch of Changuimun."""
        F, v = self.F, s * (self.g['bv'] + .03)
        for k in (-1, 1):
            for i, (pts, w, _) in enumerate(BIRD):
                self.feather(lambda a, b: F.p(k * (.40 + (100 - a) / 100 * 1.15), y + (1 - b / 100) * 1.15, v + s * i * .008), pts, w, (0xb9b1a2, 0xc6beaf, 0xaea697)[i % 3], F.d(0, s))

    # ── top of the base ──
    def crown(self):
        g, F = self.g, self.F
        bu, bv, y = g['bu'], g['bv'], g['deck']
        # Projecting ledge under the parapet
        for s in (-1, 1):
            for a, b in ((0, 1),):
                c = self.cuts(-bu, bu, 1.2, 1.9)
                for x0, x1 in zip(c, c[1:]):
                    v0, v1 = sorted((s * (bv - .7), s * (bv + .11)))
                    G.box(F, x0 + .006, x1 - .006, v0, v1, y - .20, y, self.tone(1.02), sides=(s > 0, s < 0, x1 == bu, x0 == -bu), bottom=True)
        # Deck in grey brick pavers
        G.ATL.poly([F.p(-bu, y - .02, -bv + .6), F.p(bu, y - .02, -bv + .6), F.p(bu, y - .02, bv - .6), F.p(-bu, y - .02, bv - .6)],
                   0xa8a296, [G.uvr('ashlar', a, b) for a, b in ((0, 0), (bu / 2, 0), (bu / 2, 1), (0, 1))], (0, 1, 0))
        gap = 1.1
        for s in (-1, 1):
            self.parapet((-bu, s * (bv - .30)), (bu, s * (bv - .30)), (0, s))
            for t in (-1, 1):
                self.parapet((s * (bu - .30), t * gap), (s * (bu - .30), t * (bv - .60)), (s, 0))
                # Threshold posts of the wall walk
                u, v = s * (bu - .30), t * (gap - .16)
                G.box(F, u - .3, u + .3, v - .16, v + .16, y - .02, y + 1.36, self.tone(1.0))
        for s in (-1, 1):
            n = 4
            for i in range(n):
                u = -bu + 2 * bu * (i + .5) / n
                self.spout(u, s)

    def parapet(self, a, b, n):
        g, F, y = self.g, self.F, self.g['deck']
        L = math.dist(a, b)
        du, dv = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        k = max(1, round(L / 2.6))
        th, h = .27, .98
        for i in range(k):
            t0, t1 = L * i / k + .012, L * (i + 1) / k - .012
            for s in (1, -1):
                off = th * s
                P = lambda t, z: F.p(a[0] + du * t + n[0] * off, y + z, a[1] + dv * t + n[1] * off)
                hint = F.d(n[0] * s, n[1] * s)
                rows = 3 if g['brick'] else 2
                for r in range(rows):
                    z0, z1 = h * r / rows, h * (r + 1) / rows
                    m = 1
                    for q in range(m):
                        x0, x1 = t0 + (t1 - t0) * q / m, t0 + (t1 - t0) * (q + 1) / m
                        o = self.rng.random()
                        col = shade(0xb9b5ae if g['brick'] else self.tone(), self.rng.uniform(.93, 1.05))
                        G.ATL.poly([P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)], col,
                                   G.quad_uv('ashlar', o, o + (2.0 if g['brick'] else 1.1)), hint)
                if g['loops'] and s * (n[0] * a[0] + n[1] * a[1]) > 0:
                    for f in (.2, .5, .8):
                        t, z = t0 + (t1 - t0) * f, .42 if f == .5 else .5
                        Q = lambda t, z: F.p(a[0] + du * t + n[0] * (off + s * .012), y + z, a[1] + dv * t + n[1] * (off + s * .012))
                        G.ATL.poly([Q(t - .11, z), Q(t + .11, z), Q(t + .11, z + .26), Q(t - .11, z + .26)], 0x2e2a26, None, hint)
            for t, s in ((t0, -1), (t1, 1)):
                G.ATL.poly([F.p(a[0] + du * t + n[0] * e, y + z, a[1] + dv * t + n[1] * e) for e, z in ((-th, 0), (th, 0), (th, h), (-th, h))],
                           JOINT, None, F.d(du * s, dv * s))
            # Hipped capstone, dripping past both faces
            col = self.tone(.86 if g['brick'] else 1.02)
            C = lambda t, e, z: F.p(a[0] + du * t + n[0] * e, y + z, a[1] + dv * t + n[1] * e)
            for s in (1, -1):
                e = s * .36
                G.ATL.poly([C(t0, e, h), C(t1, e, h), C(t1, e, h + .12), C(t0, e, h + .12)], col, None, F.d(n[0] * s, n[1] * s))
                w = F.d(n[0] * s, n[1] * s)
                G.ATL.poly([C(t0, e, h + .12), C(t1, e, h + .12), C(t1, 0, h + .30), C(t0, 0, h + .30)], col, None, (w[0], 1, w[2]))
                G.ATL.poly([C(t0, e, h), C(t1, e, h), C(t1, s * th, h), C(t0, s * th, h)], shade(col, .7), None, (0, -1, 0))
            for t, s in ((t0, -1), (t1, 1)):
                G.ATL.poly([C(t, -.36, h), C(t, .36, h), C(t, .36, h + .12), C(t, 0, h + .30), C(t, -.36, h + .12)], shade(col, .85), None, F.d(du * s, dv * s))

    def spout(self, u, s):
        """Stone gutter throwing rain clear of the wall. Changuimun has them as lotus leaves."""
        g, F = self.g, self.F
        y, v = g['deck'] - .52, s * g['bv']
        col = self.tone(1.05)
        if g['lotus']:
            n, o = 10, v + s * .30
            c = F.p(u, y + .02, o + s * .10)
            rim = [(u + .36 * math.cos(2 * math.pi * i / n) * (1.0 if i % 2 else .88), y + .02 + .34 * math.sin(2 * math.pi * i / n) * (1.0 if i % 2 else .88))
                   for i in range(n)]
            for i in range(n):
                p, q = rim[i], rim[(i + 1) % n]
                G.ATL.poly([F.p(p[0], p[1], o), F.p(q[0], q[1], o), c], shade(col, 1.03 if i % 2 else .93), None, F.d(0, s))
                w = F.d(p[0] + q[0] - 2 * u, 0)
                G.ATL.poly([F.p(p[0], p[1], o), F.p(q[0], q[1], o), F.p(u + (q[0] - u) * .5, y + (q[1] - y) * .5, v), F.p(u + (p[0] - u) * .5, y + (p[1] - y) * .5, v)],
                           shade(col, .82), None, (w[0], (p[1] + q[1]) / 2 - y, w[2]))
            hole = o + s * .115
            G.ATL.poly([F.p(u + .09 * math.cos(math.pi * i / 3), y + .02 + .09 * math.sin(math.pi * i / 3), hole) for i in range(6)], 0x38332d, None, F.d(0, s))
            return
        o = v + s * .55
        for u0, u1 in ((u - .19, u - .09), (u + .09, u + .19)):
            G.box(F, u0, u1, *sorted((v, o)), y - .12, y + .12, col, sides=(s > 0, s < 0, 1, 1), bottom=True)
        G.box(F, u - .09, u + .09, *sorted((v, o)), y - .12, y - .03, shade(col, .8), sides=(s > 0, s < 0, 0, 0), bottom=True)
        G.ATL.poly([F.p(u + a, y + b, v + s * .012) for a, b in ((-.09, -.03), (.09, -.03), (.09, .12), (-.09, .12))], 0x38332d, None, F.d(0, s))

    # ── timber ──
    def beam(self, a, b, y0, y1, th, reg, k, col=None):
        """Horizontal timber from a to b in (u, v), th half thick, painted on both faces."""
        F, L = self.F, math.dist(a, b)
        du, dv = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        P = lambda e, s, y: F.p(e[0] - dv * th * s, y, e[1] + du * th * s)
        for s in (1, -1):
            G.ATL.poly([P(a, s, y0), P(b, s, y0), P(b, s, y1), P(a, s, y1)], col or 0xcfc9bd, G.quad_uv(reg, 0, k), F.d(-dv * s, du * s))
        G.ATL.poly([P(a, 1, y0), P(b, 1, y0), P(b, -1, y0), P(a, -1, y0)], GREEN_D, None, (0, -1, 0))
        G.ATL.poly([P(a, 1, y1), P(b, 1, y1), P(b, -1, y1), P(a, -1, y1)], GREEN_D, None, (0, 1, 0))
        for e, s in ((a, -1), (b, 1)):
            G.ATL.poly([P(e, 1, y0), P(e, -1, y0), P(e, -1, y1), P(e, 1, y1)], GREEN, None, F.d(du * s, dv * s))

    def blade(self, base, d, prof, th, col, edge):
        """Bracket arm cut from a plank: outline prof (out, y) set at base in direction d."""
        F = self.F
        n = (-d[1], d[0])
        P = lambda q, s: F.p(base[0] + d[0] * q[0] + n[0] * th * s, q[1], base[1] + d[1] * q[0] + n[1] * th * s)
        for s in (1, -1):
            G.ATL.poly([P(q, s) for q in prof], col, None, F.d(n[0] * s, n[1] * s))
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(prof, prof[1:] + prof[:1]))
        for p, q in zip(prof, prof[1:] + prof[:1]):
            ex, ey = q[1] - p[1], p[0] - q[0]
            if area < 0:
                ex, ey = -ex, -ey
            if p[0] <= 0 and q[0] <= 0:
                continue
            w = F.d(d[0] * ex, d[1] * ex)
            G.ATL.poly([P(p, 1), P(q, 1), P(q, -1), P(p, -1)], edge, None, (w[0], ey, w[2]))

    def pavilion(self):
        g, F = self.g, self.F
        a, b = g['cols']
        deck = g['deck']
        # Stone platform, two steps at the ends, timber floor
        fl = deck + .36
        ea, eb = a + .75, b + .75
        for s in (-1, 1):
            for lo, hi, P, h in ((-ea, ea, lambda x, y, s=s: F.p(x, y, s * eb), F.d(0, s)), (-eb, eb, lambda x, y, s=s: F.p(s * ea, y, x), F.d(s, 0))):
                c = self.cuts(lo, hi, 1.1, 1.7)
                for x0, x1 in zip(c, c[1:]):
                    self.stone([P(x0, deck - .05), P(x1, deck - .05), P(x1, fl), P(x0, fl)], [(0, 0), (1, 0), (1, 1), (0, 1)], h, 1.02)
            G.box(F, *sorted((s * ea, s * (ea + .34))), -.8, .8, deck - .05, deck + .17, self.tone(), sides=(1, 1, 1, 1))
        G.ATL.poly([F.p(-ea, fl, -eb), F.p(ea, fl, -eb), F.p(ea, fl, eb), F.p(-ea, fl, eb)], 0xb3ab9d,
                   [G.uvr('ashlar', p, q) for p, q in ((0, 0), (ea / 2, 0), (ea / 2, 1), (0, 1))], (0, 1, 0))
        wood = fl + .34
        G.box(F, -a, a, -b, b, wood - .22, wood, 0x6d4a33, topreg='floorwood', topcol=0xb9a68c)
        # Columns on dressed bases
        us = [-a, -a * .36, a * .36, a]
        vs = [-b, 0, b]
        top = fl + g['hc']
        r = .17 + .012 * b
        ring = [(u, v) for u in us for v in vs if abs(u) == a or v]
        for u, v in ring:
            G.taper(F, u, v, fl, fl + .16, r + .20, r + .20, r + .11, r + .11, self.tone(1.05))
            G.column(F, u, v, fl + .16, top + .02, r, 0x823224, 12)
        # Lintels, bracket course, purlins
        h1, h2, h3 = top - .36, top + .62, top + .92
        rim = [((-a, s * b), (a, s * b), us, (0, s)) for s in (-1, 1)] + [((s * a, -b), (s * a, b), vs, (s, 0)) for s in (-1, 1)]
        for p, q, st, n in rim:
            for x0, x1 in zip(st, st[1:]):
                A, B = ((x0, p[1]), (x1, p[1])) if n[1] else ((p[0], x0), (p[0], x1))
                self.beam(A, B, h1, top, .13, 'band', 1)
                # Flat lintel board, then lotus blocks on a recessed plaster strip
                self.beam(A, B, top, top + .09, .24, 'white', 1, GREEN)
                m = 2 if n[1] and x0 * x1 < 0 or not n[1] else 1
                for i in range(m):
                    t = (i + 1) / (m + 1)
                    c = (A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t)
                    for sg in (1, -1):
                        z = .075 * sg
                        o = [(-.13, .09), (.13, .09), (.16, .22), (.36, .40), (.30, .50), (.14, .46), (.12, .62), (-.12, .62), (-.14, .46), (-.30, .50), (-.36, .40), (-.16, .22)]
                        G.ATL.poly([F.p(c[0] + (w if n[1] else 0) + n[0] * z, top + y, c[1] + (w if n[0] else 0) + n[1] * z) for w, y in o],
                                   0x5d8a74, None, F.d(n[0] * sg, n[1] * sg))
                        G.ATL.poly([F.p(c[0] + (w if n[1] else 0) + n[0] * z * 1.2, top + y, c[1] + (w if n[0] else 0) + n[1] * z * 1.2) for w, y in
                                    ((0, .24), (.09, .33), (0, .42), (-.09, .33))], 0xb0503a, None, F.d(n[0] * sg, n[1] * sg))
                self.beam(A, B, top + .09, h2, .03, 'white', 1, 0x9a6a50)
                self.beam(A, B, h2, h2 + .13, .09, 'white', 1, GREEN)
            # Purlin runs past the corners
            e = .15
            P0, P1 = ((p[0] - e * abs(n[1]), p[1] - e * abs(n[0])), (q[0] + e * abs(n[1]), q[1] + e * abs(n[0])))
            self.beam(P0, P1, h2 + .13, h3 + .10, .15, 'band', len(st) - 1)
        # Winged arms: two tiers on every column, a beam end above
        low = [(0, top - .30), (.34, top - .30), (.50, top - .20), (.66, top - .02), (.84, top + .05), (.66, top + .14), (.42, top + .16), (0, top + .16)]
        up = [(0, top + .20), (.46, top + .20), (.64, top + .30), (.80, top + .46), (1.00, top + .50), (.80, top + .60), (.5, top + .62), (0, top + .62)]
        head = [(0, h2), (.42, h2), (.52, h2 + .05), (.46, h2 + .14), (.30, h2 + .2), (0, h2 + .32)]
        for u, v in ring:
            ds = ([(1 if u > 0 else -1, 0)] if abs(u) == a else []) + ([(0, 1 if v > 0 else -1)] if v else [])
            if len(ds) == 2:
                ds.append((ds[0][0] * .7071, ds[1][1] * .7071))
            for d in ds:
                self.blade((u, v), d, low, .065, 0x5d8a74, 0xc8bda2)
                self.blade((u, v), d, up, .065, 0x4a6f8a, 0xc8bda2)
                self.blade((u, v), d, head, .12, 0x47705e, 0xa5533c)
                if len(ds) > 1 or not v:
                    continue
                i = (-d[0], -d[1])                       # short inner arm
                self.blade((u, v), i, [(0, top - .24), (.3, top - .24), (.55, top + .1), (.55, top + .3), (0, top + .3)], .06, 0x5d8a74, 0x9b927c)
            G.taper(F, u, v, top + .09, top + .20, r * .8, r * .8, r + .12, r + .12, 0xb58a48)
        # Cross beams under the open roof
        for u in us[1:3]:
            self.beam((u, -b), (u, b), h2 - .22, h2 + .18, .17, 'band', 2)
            self.beam((u, -b * .5), (u, b * .5), h2 + 1.15, h2 + 1.45, .13, 'band', 1)
            for s in (-1, 1):
                G.box(F, u - .1, u + .1, s * b * .5 - .16, s * b * .5 + .16, h2 + .18, h2 + 1.2, GREEN, top=False)
            G.box(F, u - .1, u + .1, -.16, .16, h2 + 1.45, h2 + 1.45 + g['rise'] * .3, GREEN, top=False)
        # Low rail between the columns, open at the end steps
        for p, q, st, n in rim:
            for x0, x1 in zip(st, st[1:]):
                if n[0] and x0 >= 0 and n[0] > 0:
                    continue
                self.rail((x0, p[1]) if n[1] else (p[0], x0), (x1, p[1]) if n[1] else (p[0], x1), n, wood, r)
        self.roof(h3 + .10)
        self.board(top, h3)

    def rail(self, A, B, n, y, r):
        F, L = self.F, math.dist(A, B)
        d = ((B[0] - A[0]) / L, (B[1] - A[1]) / L)
        def bar(t0, t1, w, y0, y1, col):
            p, q = [(A[0] + d[0] * t, A[1] + d[1] * t) for t in (t0, t1)]
            u0, u1 = sorted((p[0], q[0]))
            v0, v1 = sorted((p[1], q[1]))
            if n[1]:
                G.box(F, u0, u1, v0 - w, v1 + w, y0, y1, col, sides=(1, 1, t1 - t0 < 1, t1 - t0 < 1), bottom=True)
            else:
                G.box(F, u0 - w, u1 + w, v0, v1, y0, y1, col, sides=(t1 - t0 < 1, t1 - t0 < 1, 1, 1), bottom=True)
        t0, t1 = r, L - r
        bar(t0, t1, .055, y + .02, y + .12, RED)
        bar(t0, t1, .035, y + .40, y + .47, RED)
        bar(t0, t1, .06, y + .72, y + .81, RED)
        k = max(2, min(4, round((t1 - t0) / 1.05)))
        for i in range(1, k):
            t = t0 + (t1 - t0) * i / k
            bar(t - .04, t + .04, .04, y + .12, y + .72, RED_D)
        for s in (1, -1):                                # boards with a cloud-shaped slot
            for i in range(k):
                x0, x1 = t0 + (t1 - t0) * i / k + .05, t0 + (t1 - t0) * (i + 1) / k - .05
                P = lambda t, h, o: F.p(A[0] + d[0] * t + n[0] * o * s, y + h, A[1] + d[1] * t + n[1] * o * s)
                G.ATL.poly([P(x0, .12, .012), P(x1, .12, .012), P(x1, .40, .012), P(x0, .40, .012)], 0x6f8f78, None, F.d(n[0] * s, n[1] * s))
                m = (x0 + x1) / 2
                G.ATL.poly([P(m + w, .26 + h, .02) for w, h in ((-.19, 0), (-.12, -.06), (.12, -.06), (.19, 0), (.10, .055), (0, .03), (-.10, .055))],
                           0x2d2a26, None, F.d(n[0] * s, n[1] * s))

    def board(self, top, h3):
        """Name board leaning out under the eave, on the side away from the city."""
        g, F, s = self.g, self.F, self.g['out']
        w, h = 1.12, .84
        y0, v0 = top - .66, s * (g['cols'][1] + .80)
        lean = .20
        def P(x, y, o=0):                                # x to the reader's right, y up from the foot
            return F.p(s * x, y0 + y, v0 + s * (lean * y / h + o))
        G.ATL.poly([P(-w, 0), P(w, 0), P(w, h), P(-w, h)], 0x1d1b1a, None, F.d(0, s))
        G.ATL.poly([P(-w, 0, -.08), P(w, 0, -.08), P(w, h, -.08), P(-w, h, -.08)], 0x4a3024, None, F.d(0, -s))
        f = .13
        for x0, x1, a, b in ((-w - f, w + f, h, h + f), (-w - f, w + f, -f, 0), (-w - f, -w, 0, h), (w, w + f, 0, h)):
            q = [(x0, a), (x1, a), (x1, b), (x0, b)]
            G.ATL.poly([P(x, y, .05) for x, y in q], 0x3f6d5a, None, F.d(0, s))
            G.ATL.poly([P(x, y, -.09) for x, y in q], RED_D, None, F.d(0, -s))
            for (p, r_), nn in zip(zip(q, q[1:] + q[:1]), ((0, -1), (1, 0), (0, 1), (-1, 0))):
                dd = F.d(s * nn[0], 0)
                G.ATL.poly([P(*p, .05), P(*r_, .05), P(*r_, -.09), P(*p, -.09)], 0x7d3526, None, (dd[0], nn[1], dd[2]))
            xm, ym = (x0 + x1) / 2, (a + b) / 2
            ex, ey = ((x1 - x0) / 2 - .06, .018) if x1 - x0 > .5 else (.018, (b - a) / 2 - .02)
            G.ATL.poly([P(xm - ex, ym - ey, .062), P(xm + ex, ym - ey, .062), P(xm + ex, ym + ey, .062), P(xm - ex, ym + ey, .062)], OCHRE, None, F.d(0, s))
        text = g['text'][::-1] if g['rtl'] else g['text']
        c = .60
        for i, ch in enumerate(text):
            x0 = -w + .10 + i * (2 * w - .20 - c) / 2
            for pts in GLYPH[ch]:
                self.ribbon(lambda x, y: P(x0 + x / 100 * c, (h - c) / 2 + (1 - y / 100) * c, .022), pts, 7.5 if ch in '肅靖義彰熙惠' else 10, 0xe6dfcd, F.d(0, s))
        for x in (-w * .6, w * .6):                      # iron hangers
            p, q = P(x, h + .1, -.02), F.p(s * x, top + .2, s * (g['cols'][1] + .75))
            d = F.d(.02, 0)
            G.ATL.poly([tuple(p[i] - d[i] for i in range(3)), tuple(p[i] + d[i] for i in range(3)), tuple(q[i] + d[i] for i in range(3)), tuple(q[i] - d[i] for i in range(3))],
                       IRON, None, F.d(0, s))

    def roof(self, seat):
        """Hipped roof. Ribs of round tiles and two rows of rafters are real shapes."""
        g, F, rng = self.g, self.F, self.rng
        A, B = g['eave']
        a, b = g['cols']
        H = g['rise']
        xg = A - B * .88
        lift = .30 + .028 * A
        gp = lambda t: .60 * t + .40 * t * t
        tw = (B - b) / B
        ye = seat + .20 - H * gp(tw)

        def Y(s, t):
            return ye + H * gp(t) + lift * abs(s) ** 3 * (1 - t) ** 2

        def on(short, sg, x, t, dy=0):
            """Point at x along the eave of one slope, t of the way up."""
            w = B * (1 - t) if short else A + (xg - A) * t
            s = max(-1, min(1, x / w)) if w > 1e-6 else 0
            y = Y(s, t) + dy
            return F.p(sg * (A + (xg - A) * t), y, x) if short else F.p(x, y, sg * B * (1 - t))

        tiles, sp = shade(0x8f949a, 1.0), 1.35 / 4
        for short in (False, True):
            E = B if short else A
            run = (A - xg) if short else B
            slope = math.hypot(run, H) / 1.35
            ns, nt = (10 if short else 16), 5
            for sg in (-1, 1):
                out = F.d(sg, 0) if short else F.d(0, sg)
                W = lambda t: B * (1 - t) if short else A + (xg - A) * t
                for j in range(nt):
                    t0, t1 = j / nt, (j + 1) / nt
                    for i in range(ns):
                        s0, s1 = -1 + 2 * i / ns, -1 + 2 * (i + 1) / ns
                        q = [(s0 * W(t0), t0), (s1 * W(t0), t0), (s1 * W(t1), t1), (s0 * W(t1), t1)]
                        if short and j == nt - 1:
                            q = q[:3]
                        up = (out[0] * .3, 1, out[2] * .3)
                        G.GIWA.poly([on(short, sg, x, t) for x, t in q], tiles, [(x / 1.35, t * slope) for x, t in q], up)
                        # Red boards over the rafters, seen from below and from inside
                        if j < nt:
                            G.ATL.poly([on(short, sg, x, t, -.17) for x, t in q], 0x74402f if t0 * run < run * tw * 1.2 else 0x5b4034, None, (0, -1, 0))
                # Eave edge: tile ends over a green batten
                for i in range(ns):
                    x0, x1 = -E + 2 * E * i / ns, -E + 2 * E * (i + 1) / ns
                    G.ATL.poly([on(short, sg, x0, 0, -.10), on(short, sg, x1, 0, -.10), on(short, sg, x1, 0), on(short, sg, x0, 0)], 0x4b5055, None, out)
                    G.ATL.poly([on(short, sg, x0, 0, -.17), on(short, sg, x1, 0, -.17), on(short, sg, x1, 0, -.10), on(short, sg, x0, 0, -.10)], GREEN, None, out)
                # Round tile ribs
                k = int((E - .12) / sp)
                for i in range(-k, k):
                    x = (i + .5) * sp
                    tm = (E - abs(x)) / (E - (0 if short else xg)) if abs(x) > (0 if short else xg) else 1
                    if tm < .06:
                        continue
                    seg = 3 if tm > .5 else 2 if tm > .25 else 1
                    c = shade(0xa3a8ae, rng.uniform(.93, 1.06))
                    prof = [(-.08, 0), (0, .085), (.08, 0)]           # shaded round
                    for j in range(seg):
                        t0, t1 = tm * j / seg, tm * (j + 1) / seg
                        for (o0, h0), (o1, h1) in zip(prof, prof[1:]):
                            m = F.d(0, o0 + o1) if short else F.d(o0 + o1, 0)
                            G.GIWA.poly([on(short, sg, x + o0, t0, h0), on(short, sg, x + o1, t0, h1), on(short, sg, x + o1, t1, h1), on(short, sg, x + o0, t1, h0)],
                                        c, [(.112, t0 * slope), (.138, t0 * slope), (.138, t1 * slope), (.112, t1 * slope)], (m[0] * 8, .4, m[2] * 8), smooth=True)
                    # Round end tile
                    y = lambda o, h: tuple(p + q * .02 for p, q in zip(on(short, sg, x + o, 0, h), out))
                    G.ATL.poly([y(.085 * math.cos(math.pi * q / 2), .085 * math.sin(math.pi * q / 2)) for q in range(4)], 0x6d7277, None, out)
                # Rafters: long round ones, flying ones above and in front. They fan out at the corners.
                rs = .46 * max(1, A / 8.4)
                k = int((E - .15) / rs)
                C = b if short else a
                o = (A - a) if short else (B - b)
                ti = o / run
                for i in range(-k, k + 1):
                    xe = i * rs
                    xi = max(-C, min(C, xe))
                    for e0, e1, hw, drop, th, col, tip in ((.26, 1.12, .055, .29, .12, 0x4c7a66, 0xb8563e), (.02, .52, .045, .175, .10, 0x5a8873, 0xd3c9ae)):
                        t0, t1 = ti * e0, ti * e1
                        x0, x1 = (xe + (xi - xe) * min(1, e) for e in (e0, e1))
                        x0, x1 = (max(.08 - W(t), min(W(t) - .08, x)) for x, t in ((x0, t0), (x1, t1)))   # stay inside the hip
                        q0 = lambda dx, dy: on(short, sg, x0 + dx, t0, -drop + dy)
                        q1 = lambda dx, dy: on(short, sg, x1 + dx, t1, -drop + dy)
                        G.ATL.poly([q0(-hw, -th / 2), q0(hw, -th / 2), q1(hw, -th / 2), q1(-hw, -th / 2)], col, None, (0, -1, 0))
                        for w in (-hw, hw):
                            G.ATL.poly([q0(w, -th / 2), q1(w, -th / 2), q1(w, th / 2), q0(w, th / 2)], shade(col, .85), None, F.d(0, w) if short else F.d(w, 0))
                        G.ATL.poly([q0(-hw, -th / 2), q0(hw, -th / 2), q0(hw, th / 2), q0(-hw, th / 2)], tip, None, out)
        # Hip rafters
        for su in (-1, 1):
            for sv in (-1, 1):
                pts = [(su * (A + (xg - A) * t), Y(1, t) - .22, sv * B * (1 - t)) for t in (0, tw * .5, tw * 1.05)]
                self.bar(pts, .11, -.24, .06, GREEN, None)
        # Lime-coated main ridge, sagging in the middle, with its owl-tail ends
        yr = ye + H
        n = 8
        line = [(-xg - .1 + (2 * xg + .2) * i / n, yr - .12 + .20 * abs(2 * i / n - 1) ** 2.2, 0) for i in range(n + 1)]
        self.bar(line, .19, 0, .62, LIME, TILE)
        for s in (-1, 1):
            y = yr + .02
            prof = [(-.42, y), (.30, y), (.36, y + .55), (.52, y + .85), (.40, y + 1.12), (.14, y + 1.24), (.20, y + 1.02), (.02, y + .86), (-.26, y + .74), (-.42, y + .6)]
            self.fin((s * xg, 0), (s, 0), prof, .20, TILE)
        # Hip ridges, dragon head, small guardians
        for su in (-1, 1):
            for sv in (-1, 1):
                P = lambda t, dy=0: (su * (A + (xg - A) * t), Y(1, t) + dy, sv * B * (1 - t))
                self.bar([P(t) for t in (.40, .55, .70, .85, .99)], .16, -.03, .44, LIME, TILE)
                self.bar([P(t) for t in (.01, .14, .27, .42)], .13, -.03, .22, LIME, TILE)
                q = math.hypot(A - xg, B)
                d = (su * (A - xg) / q, sv * B / q)
                c = P(.40)
                y = c[1]
                self.fin((c[0], c[2]), d, [(-.2, y + .1), (.18, y + .1), (.42, y + .34), (.36, y + .52), (.12, y + .56), (.02, y + .78), (-.1, y + .56), (-.2, y + .5)], .13, TILE)
                for i in range(5):
                    c = P(.045 + .062 * i, .20)
                    self.guard(c, d, .34)
                c = P(0)
                self.fin((c[0], c[2]), d, [(-.12, c[1] - .20), (.16, c[1] - .20), (.30, c[1] + .02), (.12, c[1] + .10), (-.12, c[1] + .10)], .09, TILE)

    def bar(self, line, hw, y0, y1, col, cap):
        """Box swept along (u, y, v) points."""
        F = self.F
        d = (line[-1][0] - line[0][0], line[-1][2] - line[0][2])
        L = math.hypot(*d)
        n = (-d[1] / L, d[0] / L)
        P = lambda p, s, h: F.p(p[0] + n[0] * hw * s, p[1] + h, p[2] + n[1] * hw * s)
        for p, q in zip(line, line[1:]):
            for s in (1, -1):
                G.ATL.poly([P(p, s, y0), P(q, s, y0), P(q, s, y1), P(p, s, y1)], col, None, F.d(n[0] * s, n[1] * s))
            G.ATL.poly([P(p, 1, y1), P(q, 1, y1), P(q, -1, y1), P(p, -1, y1)], cap or col, None, (0, 1, 0))
            if cap is None:
                G.ATL.poly([P(p, 1, y0), P(q, 1, y0), P(q, -1, y0), P(p, -1, y0)], shade(col, .8), None, (0, -1, 0))
            else:                                        # tile course overhanging the lime
                for s in (1, -1):
                    w = 1.28 * s
                    G.ATL.poly([P(p, w, y1), P(q, w, y1), P(q, w, y1 + .07), P(p, w, y1 + .07)], cap, None, F.d(n[0] * s, n[1] * s))
                    G.ATL.poly([P(p, w, y1 + .07), P(q, w, y1 + .07), P(q, 0, y1 + .13), P(p, 0, y1 + .13)], cap, None, (0, 1, 0))
                    G.ATL.poly([P(p, w, y1), P(q, w, y1), P(q, s, y1), P(p, s, y1)], TILE_D, None, (0, -1, 0))
        for p, s in ((line[0], -1), (line[-1], 1)):
            G.ATL.poly([P(p, 1, y0), P(p, -1, y0), P(p, -1, y1), P(p, 1, y1)], shade(col, .9), None, F.d(d[0] * s, d[1] * s))

    def fin(self, base, d, prof, th, col):
        F, n = self.F, (-d[1], d[0])
        P = lambda q, s: F.p(base[0] + d[0] * q[0] + n[0] * th * s, q[1], base[1] + d[1] * q[0] + n[1] * th * s)
        for s in (1, -1):
            G.ATL.poly([P(q, s) for q in prof], col, None, F.d(n[0] * s, n[1] * s))
        for p, q in zip(prof, prof[1:] + prof[:1]):      # outlines run anticlockwise
            w = F.d(d[0] * (q[1] - p[1]), d[1] * (q[1] - p[1]))
            G.ATL.poly([P(p, 1), P(q, 1), P(q, -1), P(p, -1)], shade(col, .85), None, (w[0], p[0] - q[0], w[2]))

    def guard(self, c, d, h):
        F, n = self.F, (-d[1], d[0])
        prev = None
        for o, y, r in ((0, 0, .30), (-.02, .55, .22), (.08, 1.0, .06)):
            ring = [F.p(c[0] + h * (d[0] * (o + r * p) + n[0] * r * q * .7), c[1] + h * y, c[2] + h * (d[1] * (o + r * p) + n[1] * r * q * .7))
                    for p, q in ((1, 0), (0, 1), (-1, 0), (0, -1))]
            if prev:
                for i in range(4):
                    p, q = ((1, 1), (-1, 1), (-1, -1), (1, -1))[i]
                    j = (i + 1) % 4
                    G.ATL.poly([prev[i], prev[j], ring[j], ring[i]], TILE, None, F.d(d[0] * p + n[0] * q, d[1] * p + n[1] * q))
            prev = ring

    def build(self):
        g, F = self.g, self.F
        s0, s1 = self.passage()
        for s, spring in ((-1, s0), (1, s1)):
            self.facade(s, spring)
            self.ring(s, spring)
        if g['lotus']:
            self.carved_birds(g['out'], (s0 if g['out'] < 0 else s1) + R + .95)
        for s in (-1, 1):
            low = min(self.at(s * g['bu'], -g['bv'] + 2 * g['bv'] * i / 20) for i in range(21)) - .5
            self.plain(lambda x, y: F.p(s * g['bu'], y, x), -g['bv'], g['bv'], g['bottom'], g['deck'], F.d(s, 0), low)
        self.crown()
        self.pavilion()


def share_textures(path):
    """Point the two pictures at tex/ and drop the placeholders."""
    b = path.read_bytes()
    n = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + n])
    for im in j['images']:
        im.pop('bufferView', None)
        im.update(uri='tex/' + im['name'] + '.jpg', mimeType='image/jpeg')
    t = json.dumps(j, separators=(',', ':')).encode()
    t += b' ' * (-len(t) % 4)
    rest = b[20 + n:]
    path.write_bytes(struct.pack('<4sII', b'glTF', 2, 20 + len(t) + len(rest)) + struct.pack('<I4s', len(t), b'JSON') + t + rest)


def export(key, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    Gate(key).build()
    for name, pic, acc, rough in (('palace_atlas', 'palace-atlas', G.ATL, .78), ('palace_giwa', 'palace-giwa', G.GIWA, .72)):
        im = bpy.data.images.new(pic, 8, 8)
        im.pack()
        ob = G.make_obj(name, acc, G.material('Palace_' + pic.split('-')[1].title(), im, rough))
        print(name, sum(len(p.vertices) - 2 for p in ob.data.polygons), 'triangles')
    out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_apply=True, export_vertex_color='MATERIAL')
    share_textures(out)


if __name__ == '__main__':
    key = next(a for a in sys.argv[1:] if a in GATES)
    if '--' in sys.argv:
        export(key, Path(sys.argv[sys.argv.index('--') + 1]).resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:
            shutil.copytree(ROOT / 'public/models/heroes/tex', Path(tmp) / 'tex')
            out = Path(tmp) / (key + '.glb')
            export(key, out)
            subprocess.run(['node', 'scripts/compress-heroes.mjs', str(out)], cwd=ROOT, check=True)
            shutil.copyfile(out, ROOT / 'public/models/heroes' / out.name)

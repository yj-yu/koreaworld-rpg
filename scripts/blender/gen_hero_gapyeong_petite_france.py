"""Petite France: twenty French style houses stepping down to the lake.

Metres. World plan is (x, z), x east and z south, so Blender y = -z. Each
house has its own centre, turn and floor level from the terrain. In a house
+u runs downhill and v runs along the slope. Outlines come from the map of
the game. The northern row, the house by the road and the round pleated
canopy were read from a satellite picture. Storeys, windows, wall colours
and lighting are estimates.
"""
from math import cos, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

WHITE, CREAM, YELLOW, PINK, MINT, PEACH = 'ece8de', 'e9dfc8', 'e6cf94', 'dfb4a8', 'bfcfb0', 'e3c39c'
TILE, RUST, STONE, WOOD = 'c07448', 'b0663f', '9d978b', '6a4a36'
RED, GREEN, NAVY, TEAL, BROWN = '9b4438', '55705a', '46607a', '5c8488', '7b5a43'
# id: centre x, z, turn, floor level, wall, roof, shutter, timber frame, wings (u0, u1, v0, v1, storeys, ridge)
HOUSES = {
    'a': (-7.2, -45, 55.3, 13.6, CREAM, TILE, GREEN, 0, [(-3.3, 3.3, -5.5, 5.5, 1, 'v')]),
    'b': (43.3, -61.3, 135.5, 5.4, CREAM, RUST, GREEN, 0, [(-3.4, 3.4, -7.6, 7.6, 2, 'v')]),
    'c': (-15.3, -27.2, 57.9, 10.5, YELLOW, RUST, BROWN, 0, [(-2.6, 6, -10.2, 5.3, 3, 'v'), (-7.6, -2, -1.1, 4.8, 2, 'u'), (-5.2, 0, 3, 9.8, 2, 'v')]),
    'd': (-34, -19.7, 78.6, 14, MINT, RUST, RED, 0, [(-4.5, 4.5, -3.7, 3.7, 1, 'u')]),
    'e': (7.4, -23.4, 16.9, 4.2, PINK, TILE, WHITE, 0, [(-5.5, .7, -3.5, 3.3, 3, 'v'), (.2, 4.7, -2.1, 4.5, 2, 'u')]),
    'f': (-28.6, -1.8, 66.1, 7.1, CREAM, TILE, RED, 1, [(-1.9, 4.7, -6.4, 6.8, 2, 'v'), (-6.2, -1, -2.8, 2.1, 2, 'u')]),
    'g': (-11.2, -7, 52, 3.5, MINT, RUST, WHITE, 0, [(-2.6, 4.1, -.9, 4.2, 3, 'v'), (-4.2, .9, -5.7, 0, 2, 'v')]),
    'h': (-3, -8.5, 31.6, 2.4, WHITE, TILE, TEAL, 1, [(-2.2, 5.2, .3, 6.8, 3, 'u'), (-4.2, 1.2, -5.5, 1, 2, 'v')]),
    'i': (6.5, -.9, 34.9, -.8, PEACH, TILE, NAVY, 0, [(1.1, 9.8, -4.7, 2.1, 2, 'u'), (-4.4, 2.5, -2.7, 4, 2, 'v')]),
    'j': (17.5, -10.8, 5.9, -.8, WHITE, TILE, GREEN, 0, [(-.8, 4.8, -5, 10, 2, 'v'), (-5, 1.4, -8.5, -2.5, 2, 'u')]),
    'k': (19.6, 11.1, 42.3, -5.5, YELLOW, TILE, NAVY, 0, [(-5.2, 2.3, -6, 1, 2, 'v'), (-1.2, 4.1, 0, 5.1, 2, 'v')]),
    'm': (-29.5, 19.4, 17.9, 3.2, WHITE, RUST, RED, 1, [(0, 5.5, -9.8, 3, 3, 'v'), (-4, .8, -9.8, -3.4, 2, 'u'), (-4.8, 3, 2.2, 8, 3, 'u')]),
    'n': (-51.5, 58.5, 42.8, 1.2, CREAM, TILE, BROWN, 0, [(-4.6, 14.4, 4, 9.8, 2, 'u'), (13.8, 19.6, 3, 9.4, 1, 'v')]),
    'o': (-25.6, 53.7, 42.3, -6.4, MINT, RUST, GREEN, 0, [(0, 8.3, -12.6, 3, 3, 'v'), (0, 10.8, 2.6, 16.4, 3, 'v'), (-18.3, .4, -7.8, -2.6, 2, 'u'), (-14.2, -9.2, -3, 13.4, 2, 'v')]),
    'p': (2.3, -56.4, 37.6, 14, YELLOW, TILE, NAVY, 0, [(-2.8, 3, -8.6, 8.6, 2, 'v')]),
    'q': (6.4, -50.4, 37.6, 11.4, PEACH, RUST, GREEN, 0, [(-2.1, 2.1, -2.1, 2.1, 1, 'u')]),
    'r': (2, -39.7, 25, 9.8, WHITE, TILE, RED, 1, [(-2.4, 2.4, -2.4, 2.4, 2, 'u')]),
    's': (5.9, -77, 30, 17.2, MINT, RUST, BROWN, 0, [(-3.4, 3.4, -4, 4, 2, 'v')]),
    't': (2.9, -69.5, 30, 16.6, PINK, TILE, WHITE, 0, [(-2.6, 2.6, -2.7, 2.7, 1, 'u')]),
    'w': (14.9, -88, 29.4, 16, CREAM, TILE, TEAL, 1, [(-2.6, 2.7, -9.6, 9.4, 2, 'v'), (.5, 4.4, 5, 9.4, 1, 'u')]),
}
STOREY = 2.95


class House:
    def __init__(self, k, spec):
        self.k = k
        (self.x, self.z, turn, self.y, self.wall, self.tile, self.accent, self.timber, self.wings) = spec
        self.c, self.s = cos(radians(turn)), sin(radians(turn))

    def at(self, u, v):
        return self.x+u*self.c-v*self.s, self.z+u*self.s+v*self.c

    def p(self, u, v, h):
        x, z = self.at(u, v)
        return x, -z, h

    def box(self, mat, color, u0, u1, v0, v1, lo, hi, bottom=False):
        return self.k.mass(mat, color, [self.at(u0, v0), self.at(u1, v0), self.at(u1, v1), self.at(u0, v1)], lo, hi, bottom)

    def covered(self, own, u, v, h):
        return any(j != own and w[0] < u < w[1] and w[2] < v < w[3] and h < self.y+w[4]*STOREY+.8
                   for j, w in enumerate(self.wings))

    def wing(self, j):
        k, (u0, u1, v0, v1, n, ridge) = self.k, self.wings[j]
        y0, eave = self.y, self.y+n*STOREY+.25
        self.box(k.s, STONE, u0-.12, u1+.12, v0-.12, v1+.12, y0-6.5, y0+.35)
        self.box(k.s, self.wall, u0, u1, v0, v1, y0, eave)
        for side, (a, b) in {'u+': ((u1, v1), (u1, v0)), 'u-': ((u0, v0), (u0, v1)),
                             'v+': ((u0, v1), (u1, v1)), 'v-': ((u1, v0), (u0, v0))}.items():
            self.front(j, side, k.edge(self.at(*a), self.at(*b)), a, b, n)
        self.roof(u0, u1, v0, v1, eave, ridge)
        # Chimney near one end of the ridge.
        um, vm = (u0+u1)/2, (v0+v1)/2
        span = (v1-v0 if ridge == 'u' else u1-u0)/2
        cu, cv = (u0+1.2, vm+.9) if ridge == 'u' else (um-.9, v0+1.2)
        top = eave+span*.85+.75
        self.box(k.s, 'b9a596', cu-.4, cu+.4, cv-.3, cv+.3, eave, top)
        self.box(k.s, RUST, cu-.48, cu+.48, cv-.38, cv+.38, top, top+.14, True)

    def front(self, j, side, bay, a, b, n):
        """Windows with shutters, a door where the floor meets the slope."""
        k, y0 = self.k, self.y
        cols = max(1, int(bay.width/2.7))
        du = bay.width/cols
        # The corner line of dressed stones and the band between storeys.
        bay.panel(k.s, WHITE, 0, bay.width, y0+n*STOREY-.12, y0+n*STOREY+.25, .05)
        if self.timber:
            for f in range(1, n):
                h = y0+f*STOREY
                bay.panel(k.s, WOOD, 0, bay.width, h-.12, h+.1, .04)
                bay.panel(k.s, WOOD, 0, bay.width, h+STOREY-.3, h+STOREY-.12, .06)
                for i in range(cols+1):
                    bay.panel(k.s, WOOD, min(max(0, i*du-.09), bay.width-.18), .18, h, h+STOREY-.2, .035)
                for i in range(0, cols, max(1, cols-1)):
                    q = [(i*du+.1, h+.1), (i*du+.3, h+.1), (i*du+du*.24, h+2.6), (i*du+du*.24-.2, h+2.6)]
                    k.s.face(WOOD, [bay.at(u, w, .03) for u, w in q])
        for i in range(cols):
            t = (i+.5)/cols
            u, v = a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t
            eu, ev = {'u+': (.4, 0), 'u-': (-.4, 0), 'v+': (0, .4), 'v-': (0, -.4)}[side]
            m = (i+.5)*du
            for f in range(-1 if side == 'u+' else 0, n):
                lo = y0+f*STOREY+.95
                if self.covered(j, u+eu, v+ev, lo) or (side == 'u-' and f == 0):
                    continue
                if f == -1:
                    if i % 2 == 0:
                        bay.panel(k.s, WHITE, m-.55, 1.1, lo-.1, lo+1, .16)
                        bay.panel(k.g, '465058', m-.43, .86, lo, lo+.88, .18)
                    continue
                if f == 0 and side[0] == 'v' and i == cols//2:
                    self.door(bay, m)
                    continue
                lit = k.rng.random() < .33
                # Open shutters are one board behind the white window frame.
                bay.panel(k.s, self.accent, m-.98, 1.96, lo-.03, lo+1.45, .05)
                bay.panel(k.s, WHITE, m-.52, 1.04, lo-.08, lo+1.5, .065)
                bay.panel(k.l if lit else k.g, '8a8573' if lit else k.rng.choice(['4d636d', '566d77', '475b65']),
                          m-.42, .84, lo, lo+1.4, .08)
                if f == 1 and i % 3 == 0 and side == 'u+':
                    bay.ledge(k.s, k.rng.choice([RED, 'b06a72', GREEN]), m-.5, 1, lo-.3, lo-.06, .28)

    def door(self, bay, m):
        k, y0 = self.k, self.y
        arch = [(m+.75*cos(pi*i/8), y0+2.15+.55*sin(pi*i/8)) for i in range(9)]
        k.s.face(WHITE, [bay.at(u, h, .07) for u, h in [(m-.75, y0), (m+.75, y0)]+arch])
        arch = [(m+.58*cos(pi*i/8), y0+2.1+.45*sin(pi*i/8)) for i in range(9)]
        k.s.face(self.accent if self.accent != WHITE else BROWN, [bay.at(u, h, .1) for u, h in [(m-.58, y0), (m+.58, y0)]+arch])
        bay.panel(k.g, '465058', m-.36, .72, y0+1.15, y0+2.1, .12)
        bay.ledge(k.l, 'f0e2c0', m+.9, .18, y0+2, y0+2.35, .2)
        for i in range(2):
            bay.ledge(k.s, 'b1ab9f', m-1.1, 2.2, y0-3, y0-.02-.2*i, .8+.4*i)

    def roof(self, u0, u1, v0, v1, eave, ridge):
        """Steep gable with rows of tiles, boards at the edges and dormers."""
        k, o, t = self.k, .5, .85
        face = lambda c, q, mat=k.s: mat.face(c, q)
        if ridge == 'u':
            lo, hi, mid, half = u0-o, u1+o, (v0+v1)/2, (v1-v0)/2
            f = lambda a, d, h: self.p(a, mid+d, h)
        else:
            lo, hi, mid, half = v0-o, v1+o, (u0+u1)/2, (u1-u0)/2
            f = lambda a, d, h: self.p(mid-d, a, h)
        top = eave+half*t+.18
        h = lambda d: top-abs(d)*t
        for s in (1, -1):
            ends = (lo, hi) if s == 1 else (hi, lo)
            e = s*(half+o)
            # Seen from outside the +d side runs from lo to hi.
            rows = max(3, round(half/1.2))
            for r in range(rows):
                d0, d1 = e*(1-r/rows), e*(1-(r+1)/rows)
                shade = self.tile if r % 2 else bytes(max(0, c-9) for c in bytes.fromhex(self.tile)).hex()
                lift = .06
                face(shade, [f(ends[0], d0, h(d0)+lift), f(ends[1], d0, h(d0)+lift), f(ends[1], d1, h(d1)), f(ends[0], d1, h(d1))])
                face('8a5236',
                         [f(ends[0], d0, h(d0)-(.12 if r == 0 else 0)), f(ends[1], d0, h(d0)-(.12 if r == 0 else 0)),
                          f(ends[1], d0, h(d0)+lift), f(ends[0], d0, h(d0)+lift)])
            face('c9c0b0', [f(ends[1], e, h(e)-.12), f(ends[0], e, h(e)-.12), f(ends[0], 0, top-.12), f(ends[1], 0, top-.12)])
        for a, s in ((hi, 1), (lo, -1)):
            g = a-s*o
            tri = [f(g, half, eave), f(g, -half, eave), f(g, 0, eave+half*t)]
            face(self.wall, tri if s == 1 else tri[::-1])
            for side in (1, -1):
                q = [f(a, side*(half+o), h(half+o)-.16), f(a, 0, top-.16), f(a, 0, top+.05), f(a, side*(half+o), h(half+o)+.06)]
                face(WHITE, q if (side == 1) == (s == 1) else q[::-1])
            # Round attic window in the gable.
            if half > 2.4:
                for r, c, m, off in ((.5, WHITE, k.s, .04), (.37, '475b65', k.g, .06)):
                    ring = [f(g+s*off, r*cos(2*pi*i/10), eave+half*t*.42+r*sin(2*pi*i/10)) for i in range(10)]
                    face(c, ring[::-1] if s == 1 else ring, m)
        if hi-lo > 9:
            count = 2
            for i in range(count):
                a = lo+(hi-lo)*(i+.75)/(count+.5)
                self.dormer(f, h, a, half*.62)

    def dormer(self, f, h, a, d):
        k = self.k
        for s in (1, -1):
            front, base = s*(d+.45), h(d+.45)
            top, back = base+1.25, s*(d-1.05)
            def quad(mat, color, pts):
                q = [f(*p) for p in pts]
                mat.face(color, q if s == 1 else q[::-1])
            quad(k.s, self.wall, [(a-.65, front, base), (a+.65, front, base), (a+.65, front, top), (a, front, top+.55), (a-.65, front, top)])
            quad(k.l if k.rng.random() < .3 else k.g, '56666c', [(a-.38, front+s*.03, base+.15), (a+.38, front+s*.03, base+.15), (a+.38, front+s*.03, top-.05), (a-.38, front+s*.03, top-.05)])
            quad(k.s, self.wall, [(a+.65, front, base), (a+.65, back, top), (a+.65, front, top)])
            quad(k.s, self.wall, [(a-.65, back, top), (a-.65, front, base), (a-.65, front, top)])
            over = front+s*.2
            quad(k.s, self.tile, [(a, over, top+.62), (a+.85, over, top-.08), (a+.85, back, top-.08), (a, back-s*.6, top+.62)])
            quad(k.s, self.tile, [(a-.85, over, top-.08), (a, over, top+.62), (a, back-s*.6, top+.62), (a-.85, back, top-.08)])


def canopy(k, x, z, y):
    """Open air stage below a round pleated canopy on slim posts."""
    n, start, end = 18, radians(135), radians(342)
    pt = lambda a, r, h: (x+r*cos(a), -(z+r*sin(a)), h)
    k.mass(k.s, 'bdb6a6', [(x+8*cos(2*pi*i/20), z+8*sin(2*pi*i/20)) for i in range(20)], y-4, y)
    for i in range(n):
        a, b = start+(end-start)*i/n, start+(end-start)*(i+1)/n
        m = (a+b)/2
        for p, q, tone in ((a, m, 'e6dfca'), (m, b, 'd3cbb4')):
            lift = lambda t: .42 if t == m else 0
            ring = [pt(p, 1.5, y+4.7), pt(p, 7.3, y+3+lift(p)), pt(q, 7.3, y+3+lift(q)), pt(q, 1.5, y+4.7)]
            k.s.face(tone, ring[::-1])
            k.s.face('b5ad98', [(u, v, h-.05) for u, v, h in ring])
        # Curved seat steps below, facing the stage in the middle.
        for r, h in ((6.6, .9), (5.4, .5)):
            q = lambda t, rr, hh: pt(t, rr, y+hh)
            k.s.face('a89f8f' if i % 2 else 'b1a898', [q(a, r, h), q(b, r, h), q(b, r-1.2, h), q(a, r-1.2, h)][::-1])
            k.s.face('8f877a', [q(a, r-1.2, 0), q(b, r-1.2, 0), q(b, r-1.2, h), q(a, r-1.2, h)][::-1])
        if i % 3 == 0:
            k.s.face('8f877a', [pt(a, 6.7, y), pt(b, 6.7, y), pt(b, 6.7, y+.9), pt(a, 6.7, y+.9)])
            c = pt(a, 7.1, 0)
            k.box(k.s, '5a5148', c[0]-.07, c[0]+.07, -c[1]-.07, -c[1]+.07, y, y+3.05)
    k.box(k.s, '5a5148', x-.12, x+.12, z-.12, z+.12, y, y+4.7)
    # Small stage house at the open side.
    sx, sz = x+2.5, z+5.6
    k.box(k.s, CREAM, sx-2.4, sx+2.4, sz-1.8, sz+1.8, y-4, y+2.9)
    k.box(k.s, 'd9d2c0', sx-2.7, sx+2.7, sz-2.1, sz+2.1, y+2.9, y+3.15, True)
    k.box(k.l, 'f0e2c0', sx-1.6, sx+1.6, sz-1.84, sz-1.8, y+2.2, y+2.4)


def square(k, x, z, y):
    """Small paved square with the yellow lattice tower model of the village."""
    ring = lambda r, n=12: [(x+r*cos(2*pi*(i+.5)/n), z+r*sin(2*pi*(i+.5)/n)) for i in range(n)]
    k.mass(k.s, 'bdb6a6', ring(3.4), y-5, y)
    k.mass(k.s, 'a89f8f', ring(2.6), y, y+.03)
    gold, half = 'd9b04a', lambda h: 1.75*(1-h/9.2)**1.7+.12     # The legs curve inward.
    levels = [0, 1.1, 2.4, 4.1, 6.2, 8.6]
    for h0, h1 in zip(levels, levels[1:]):
        a0, a1, w = half(h0), half(h1), .13 if h0 < 3 else .08
        for i in range(4):
            c = [(cos(pi/4+(i+j)*pi/2)*2**.5, sin(pi/4+(i+j)*pi/2)*2**.5) for j in (0, 1)]
            def side(p, q):
                (u0, r0, s0), (u1, r1, s1) = p, q
                at = lambda u, r, h: (x+r*(c[0][0]*(1-u)+c[1][0]*u), -(z+r*(c[0][1]*(1-u)+c[1][1]*u)), h)
                e0, e1 = w/(2*r0), w/(2*r1)
                pts = [at(u0-e0, r0, s0), at(u0+e0, r0, s0), at(u1+e1, r1, s1), at(u1-e1, r1, s1)]
                k.s.face(gold, pts)
                k.s.face(gold, pts[::-1])
            side((.04, a0, y+h0), (.04, a1, y+h1))
            side((.96, a0, y+h0), (.96, a1, y+h1))
            if h0:
                side((.04, a0, y+h0), (.96, a1, y+h1))
                side((.96, a0, y+h0), (.04, a1, y+h1))
    for h in (2.4, 4.1, 8.6):
        r = half(h)+.16
        k.box(k.s, 'e0bb5a', x-r, x+r, z-r, z+r, y+h-.1, y+h+.12)
    k.box(k.l, 'f0dc9a', x-.06, x+.06, z-.06, z+.06, y+8.7, y+9.6)
    for a in range(4):
        px, pz = x+3*cos(a*pi/2+.8), z+3*sin(a*pi/2+.8)
        k.box(k.s, '3a4246', px-.05, px+.05, pz-.05, pz+.05, y, y+3)
        k.box(k.l, 'f0e2c0', px-.16, px+.16, pz-.16, pz+.16, y+3, y+3.42)
        k.box(k.s, '3a4246', px-.2, px+.2, pz-.2, pz+.2, y+3.42, y+3.52)


if __name__ == '__main__':
    k = Kit('Village', 2008, (.82, .6, .33))
    for spec in HOUSES.values():
        house = House(k, spec)
        for j in range(len(house.wings)):
            house.wing(j)
    canopy(k, -7.2, 21.6, -1.6)
    square(k, 2, 13, -1.2)
    k.save('gapyeong-petite-france')

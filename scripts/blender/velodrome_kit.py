"""Open cycling tracks with banked ends. Used by the velodromes of Bucheon and Jeonju.

Metres, Blender +y north, origin at the pivot of the place. Everything is drawn
in the turned frame of the track (local y along the straights, `turn` in degrees
counterclockwise). Each place gives the half widths and half lengths of its bands
and the edge of its terraces as read off the satellite picture. Banking, seat
heights, walls and masts are estimates.
"""
from math import atan2, cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as house
from gyeonggi_stadium_kit import DARK, PALE, STEEL, Placed

F, BASE = 1.0, -6


def between(table, y):
    """Value of a list of (y, value) at y, straight lines between the entries."""
    for (a, u), (b, v) in zip(table, table[1:]):
        if y <= b:
            return u+(v-u)*max(0, y-a)/(b-a)
    return table[-1][1]


class Velodrome:
    """centre: middle of the oval. straight: half length of the straights. inner, outer: (half width, half length) of the
    banked track, apron: the same for the flat strip inside it. low, high: rise of the outer edge on straights and in the bends."""

    def __init__(self, turn, centre, straight, apron, inner, outer, low=1.6, high=5.2, seed=1):
        self.turn, self.centre, self.straight = radians(turn), centre, straight
        self.apron, self.inner, self.outer, self.low, self.high = apron, inner, outer, low, high
        self.rng, self.edges = Random(seed), []
        s, n = straight, 14
        self.stations = [(1, 0, -s+2*s*i/5) for i in range(5)]+[(cos(pi*i/n), sin(pi*i/n), s) for i in range(n+1)]
        self.stations += [(-1, 0, s-2*s*i/5) for i in range(1, 6)]+[(-cos(pi*i/n), -sin(pi*i/n), -s) for i in range(1, n)]

    def begin(self):
        house.start()
        self.mats = house.finishes('Concrete, track and turf')
        self.stone, self.steel, self.glow = [Placed(m, self.turn, 0, 0) for m in self.mats]

    def world(self, p):
        c, s = cos(self.turn), sin(self.turn)
        return p[0]*c-p[1]*s, p[0]*s+p[1]*c

    def ring(self, k, f):
        """Station k, f 0 at the inner edge of the track and 1 at the outer edge, below 0 toward the apron."""
        a, b = (self.apron, self.inner) if f < 0 else (self.inner, self.outer)
        t = f+1 if f < 0 else f
        w, l = a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t
        c, s, y = self.stations[k % len(self.stations)]
        return self.centre[0]+w*c, self.centre[1]+y+(l-self.straight)*s

    def rise(self, k):
        t = min(1, max(0, (abs(self.ring(k, 1)[1]-self.centre[1])-self.straight*.35)/(self.straight*.9)))
        return self.low+(self.high-self.low)*t*t*(3-2*t)

    def lift(self, k, f):
        """The bank gets steeper toward the outside. Straight between thirds, so painted lines lie on the drawn faces."""
        t = min(2, int(max(0, f)*3))
        a, b = (t/3)**1.25, ((t+1)/3)**1.25
        return F+self.rise(k)*(a+(b-a)*(max(0, f)*3-t))

    def side(self, y, east):
        """Outer edge of the track beside y."""
        pts = [self.ring(k, 1) for k in range(len(self.stations))]
        pts = sorted((p[1], p[0]) for p in pts if (p[0] > self.centre[0]) == east)
        return between(pts, y)

    def band(self, color, f0, f1, up=0):
        for k in range(len(self.stations)):
            p = [(*self.ring(j, f), self.lift(j, f)+up) for j, f in ((k, f1), (k+1, f1), (k+1, f0), (k, f0))]
            self.stone.face(color if isinstance(color, str) else color[k % len(color)], p)

    def track(self, surface, apron, inside=None, lines=(('2f3436', .06), ('b0463a', .2), ('4a6fa8', .42)), rail='d6d8d4', wall='bdbab1'):
        """Apron, banked surface in three steps, the painted lines, the rail and the wall behind the bank."""
        self.band(apron, -1, 0)
        for i in range(3):
            self.band(inside if inside and i == 0 else surface, i/3, (i+1)/3)
        for c, f in lines:
            self.band(c, f, f+.018, .09)
        for k in range(len(self.stations)):
            (x0, y0), (x1, y1) = self.ring(k, 1), self.ring(k+1, 1)
            (u0, v0), (u1, v1) = self.ring(k, 1.05), self.ring(k+1, 1.05)
            a, b = self.lift(k, 1), self.lift(k+1, 1)
            self.stone.face(rail, [(x1, y1, b), (x0, y0, a), (x0, y0, a+1.1), (x1, y1, b+1.1)])
            self.stone.face(PALE, [(x1, y1, b+1.1), (x0, y0, a+1.1), (u0, v0, a+1.1), (u1, v1, b+1.1)])
            self.stone.face(wall, [(u0, v0, BASE), (u1, v1, BASE), (u1, v1, b+1.1), (u0, v0, a+1.1)])

    def infield(self, color):
        cx, cy = self.centre
        n = len(self.stations)
        for k in range(n):
            self.stone.face(color, [(cx, cy, F), (*self.ring(k, -1), F), (*self.ring(k+1, -1), F)])

    def loop(self, color, x, y, w, l, width, up=.1, fill=None):
        """Flat painted oval with half width w and half length l."""
        n, s = 20, l-w

        def p(i, r):
            t = 2*pi*i/n
            return x+r*cos(t), y+(s if i % n < n/2 else -s)+r*sin(t), F+up
        for i in range(n):
            # stations double at the joints between bend and straight
            self.stone.face(color, [p(i, w), p(i+1, w), p(i+1, w-width), p(i, w-width)] if i % (n//2) != n//2-1 else
                            [p(i, w), (x+w*cos(2*pi*(i+1)/n), p(i, w)[1]-w*sin(2*pi*i/n), F+up), (x+(w-width)*cos(2*pi*(i+1)/n), p(i, w)[1]-w*sin(2*pi*i/n), F+up), p(i, w-width)])
        for sg in (1, -1):
            q = [(sg*w, -s), (sg*w, s), (sg*(w-width), s), (sg*(w-width), -s)]
            self.stone.face(color, [(x+a, y+b, F+up) for a, b in (q if sg > 0 else q[::-1])])
        if fill:
            r = w-width
            arc = [(x+r*cos(pi*i/10), y+s+r*sin(pi*i/10), F+up) for i in range(11)]
            self.stone.face(fill, arc+[(2*x-a, 2*y-b, c) for a, b, c in arc])

    def terrace(self, edge, height, rows, colors, wall=PALE, gap=.9, step=4.4):
        """Seat rows between the track and an outer edge given as (y, x). colors(y, row) gives the choice for a block."""
        y0, y1, east = edge[0][0], edge[-1][0], edge[0][1] > self.centre[0]
        n, sg = max(1, round((y1-y0)/step)), 1 if edge[0][1] > self.centre[0] else -1
        ys = [y0+(y1-y0)*i/n for i in range(n+1)]
        near = lambda y: self.side(y, east)+sg*gap
        x = lambda y, f: near(y)+(between(edge, y)-near(y))*f
        full = max(abs(between(edge, y)-near(y)) for y in ys)
        low = lambda y: F+1.4+between(sorted((self.ring(k, 1)[1], self.rise(k)) for k in range(len(self.stations))), y)*.55
        # thin ends of a terrace stay low
        top = lambda y: low(y)+max(.6, (height-low(y))*(abs(between(edge, y)-near(y))/full)**.7)

        def quad(mat, color, a, b, f0, h0, f1, h1):
            p = [(x(a, f0), a, h0(a)), (x(a, f1), a, h1(a)), (x(b, f1), b, h1(b)), (x(b, f0), b, h0(b))]
            mat.face(color, p if sg > 0 else p[::-1])
        for i, (a, b) in enumerate(zip(ys, ys[1:])):
            quad(self.stone, wall, a, b, 0, lambda y: BASE, 0, low)
            for r in range(rows):
                f, g = .9*r/rows, .9*(r+1)/rows
                h = lambda y, r=r: low(y)+(top(y)-low(y))*r/rows
                up = lambda y, r=r: low(y)+(top(y)-low(y))*(r+1)/rows
                aisle = b-.9
                c = self.rng.choice(colors((a+b)/2, r))
                quad(self.stone, c, a, aisle, f, h, g, h)
                quad(self.stone, 'b9b7af', aisle, b, f, h, g, h)
                quad(self.stone, '96948c', a, b, g, h, g, up)
            quad(self.stone, 'c3c1b9', a, b, .9, top, 1, top)
            # the parapet shows on both faces
            quad(self.stone, wall, a, b, 1, top, 1, lambda y: top(y)+1.1)
            p = [(x(b, 1)+sg*.25, b), (x(a, 1)+sg*.25, a)]
            hi = [top(b)+1.1, top(a)+1.1]
            q = [(*p[0], BASE), (*p[1], BASE), (*p[1], hi[1]), (*p[0], hi[0])]
            self.stone.face(wall if i % 2 else 'c0bdb4', q[::-1] if sg > 0 else q)
            q = [(x(a, 1), a, hi[1]), (*p[1], hi[1]), (*p[0], hi[0]), (x(b, 1), b, hi[0])]
            self.stone.face(PALE, q if sg > 0 else q[::-1])
        for y, flip in ((y0, 0), (y1, 1)):
            q = [(x(y, 0), y, BASE), (x(y, 1)+sg*.25, y, BASE), (x(y, 1)+sg*.25, y, top(y)+1.1), (x(y, 0), y, low(y))]
            self.stone.face(wall, q if (sg > 0) != bool(flip) else q[::-1])
        self.edges.append((ys, x, low, top, sg))
        return top

    def shelter(self, x0, x1, y0, y1, h, bays, color, fold=1.3, slope=.5, post=None):
        """Folded roof on posts at the back, ridges running from the wall toward the track. x0 is the back."""
        d = (y1-y0)/bays
        H = lambda x: h+slope*abs(x-x0)/8
        for i in range(bays):
            a, m, b = y0+d*i, y0+d*(i+.5), y0+d*(i+1)
            for p, q, c, hp, hq in ((a, m, color[0], 0, fold), (m, b, color[1], fold, 0)):
                f = [(x0, p, H(x0)+hp), (x1, p, H(x1)+hp), (x1, q, H(x1)+hq), (x0, q, H(x0)+hq)]
                f = f if x1 > x0 else f[::-1]
                self.steel.face(c, f)
                self.steel.face('a9adad', [(u, v, w-.12) for u, v, w in f[::-1]])
            for x in (x0, x1):
                e = [(x, a, H(x)-.2), (x, b, H(x)-.2), (x, m, H(x)+fold)]
                self.steel.face('dcdad3', e if x > min(x0, x1) else e[::-1])
        for i in range(bays+1):
            y, w = y0+d*i, .4
            self.steel.box(STEEL, x0+(x1-x0)*.08, y, w, w, BASE, H(x0)+.1)
            self.steel.box(STEEL, x0+(x1-x0)*(post or .6), y, w*.8, w*.8, F+3, H(x0+(x1-x0)*(post or .6))+.1)
            self.steel.box(STEEL, (x0+x1)/2, y, abs(x1-x0), .3, H(x0)-.35, H(x0)-.02)

    def house(self, x, y, w, d, h, wall, roof, glazing='4d636d'):
        """Small block with a window band, for judges, boxes and sheds."""
        self.stone.box(wall, x, y, w, d, BASE if h > 4 else F, h)
        self.stone.box(roof, x, y, w+.5, d+.5, h, h+.35)
        self.steel.box(glazing, x, y, w+.08, d*.86, h-2.3, h-.9)

    def masts(self, places, height=24):
        for px, py in places:
            d = atan2(self.centre[1]-py, self.centre[0]-px)
            stone, steel, glow = [Placed(m, self.turn+d-pi/2, *self.world((px, py))) for m in self.mats]
            steel.box('9aa1a4', 0, 0, .7, .7, BASE, height*.5)
            steel.box('9aa1a4', 0, 0, .45, .45, height*.5, height)
            for r in range(3):
                steel.box('6d7478', 0, .5, 5, .4, height-4+r*1.4, height-3.8+r*1.4)
                glow.box('f4f1e4', 0, .75, 4.7, .12, height-3.8+r*1.4, height-3+r*1.4)

    def board(self, x, y, width=14, h=9, tall=5):
        d = atan2(self.centre[1]-y, self.centre[0]-x)
        stone, steel, glow = [Placed(m, self.turn+d-pi/2, *self.world((x, y))) for m in self.mats]
        steel.box(DARK, 0, 0, width, 1.1, h, h+tall)
        glow.box('5b6b72', 0, .6, width-1.2, .12, h+.6, h+tall-.6)
        for u in (-width*.34, width*.34):
            steel.box(STEEL, u, -.2, .6, .6, BASE, h+.2)

    def save(self, name):
        house.export(name, self.mats)

    def site(self, extra=()):
        """Outline, collision and floor, x east and z south."""
        from shapely.geometry import Polygon
        from shapely.ops import unary_union
        out = lambda p: [round(self.world(p)[0], 1), round(-self.world(p)[1], 1)]
        n, coll, shapes = len(self.stations), [], [Polygon([self.ring(k, 1.06) for k in range(len(self.stations))])]
        for k in range(0, n, 2):
            q = [self.ring(k, .55), self.ring(k+2, .55), self.ring(k+2, 1.06), self.ring(k, 1.06)]
            coll.append(dict(pts=[out(p) for p in q], h=round(self.lift(k+1, 1)+1.1, 1)))
        for ys, x, low, top, sg in self.edges:
            shapes.append(Polygon([(x(y, 0)-sg*1.5, y) for y in ys]+[(x(y, 1)+sg*.3, y) for y in ys[::-1]]).buffer(0))
            for a, b in zip(ys[::2], ys[2::2]+([ys[-1]] if len(ys) % 2 == 0 else [])):
                m = (a+b)/2
                for f0, f1, h in ((0, .5, (low(m)*3+top(m))/4), (.5, 1, top(m)+1.1)):
                    coll.append(dict(pts=[out((x(a, f0), a)), out((x(b, f0), b)), out((x(b, f1), b)), out((x(a, f1), a))], h=round(h, 1)))
        for x, y, w, d, h in extra:
            q = [(x-w/2, y-d/2), (x+w/2, y-d/2), (x+w/2, y+d/2), (x-w/2, y+d/2)]
            coll.append(dict(pts=[out(p) for p in q], h=h))
            shapes.append(Polygon(q))
        hull = unary_union(shapes).buffer(1).buffer(-1).simplify(.6)
        return dict(outline=[out(p) for p in list(hull.exterior.coords)[:-1]], coll=coll,
                    plat=[dict(pts=[out(self.ring(k, .3)) for k in range(0, n, 2)], h=round(F+.03, 2))])

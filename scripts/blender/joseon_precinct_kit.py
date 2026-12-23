"""Burial courts, walls and paving laid out from measured plans, for the royal tombs.

Builds on joseon_tomb_kit. A Site court has its own centre and turn, a wall that
follows any line in plan and a grass foot that runs out into the terrain, so a
court can sit where the satellite picture shows it, off the axis of the hall.
Metres, court frame: +b away from the front, a to the right of a visitor.
"""
from math import atan2, ceil, cos, hypot, pi, sin

import joseon_tomb_kit as kit
from joseon_tomb_kit import (BANK, BRICK, COLL, GRANITE, GRANITE_DARK, GRASS, PAVING, STONE, TILE, TILE_LIT,
                             TURF, Court, Kit, at, bar, shade, walk)


def cut(poly, lo, hi):
    """Part of a convex plan with lo <= b <= hi."""
    for level, keep in ((lo, 1), (hi, -1)):
        out = []
        for p, q in zip(poly, poly[1:]+poly[:1]):
            u, v = (p[1]-level)*keep, (q[1]-level)*keep
            if u >= 0:
                out.append(p)
            if (u < 0) != (v < 0):
                t = u/(u-v)
                out.append((p[0]+(q[0]-p[0])*t, level))
        poly = out
    return poly


def ccw(poly):
    area = sum(p[0]*q[1]-q[0]*p[1] for p, q in zip(poly, poly[1:]+poly[:1]))
    return poly if area > 0 else poly[::-1]


class Site(Court):
    """wall is an open line in model metres round the back, from the left front to the
    right front, front the distance of the grass edge before the mound centre."""
    def __init__(self, ground, x, y, r, wall, front, turn=0, edges=(), slope=.06, step=.4, margin=1.3,
                 clear=.1, rise=(99, 0)):
        self.g, self.x, self.y, self.r, self.turn = ground, x, y, r, turn
        self.c, self.s = cos(turn), sin(turn)
        wall = [((p-x)*self.c+(q-y)*self.s, (q-y)*self.c-(p-x)*self.s) for p, q in wall]
        self.line, self.slope, self.step = wall, slope, step
        self.edges, self.z = [-e for e in edges], 0
        # Behind the mound the turf climbs from distance rise[0] at slope rise[1].
        self.rise = rise
        half = max(abs(p[0]) for p in wall)+margin
        # Plan of the levelled court: the wall line pushed outward, then the front.
        back = []
        for i, p in enumerate(wall):
            q, s = wall[max(i-1, 0)], wall[min(i+1, len(wall)-1)]
            d = hypot(s[0]-q[0], s[1]-q[1])
            back.append((p[0]-(s[1]-q[1])/d*margin, p[1]+(s[0]-q[0])/d*margin))
        self.plan = ccw([(-half, -front), (half, -front)] + back[::-1])
        self.front = -front
        spots = [(a, b) for b in range(int(-front), int(max(p[1] for p in back))+1, 2) for a in (-half*.8, 0, half*.8)]
        need = sorted(self.ground(a, b)+clear-self.surf(b) for a, b in spots)
        self.z = need[-1]
        print('court level', round(self.z, 2), 'front above ground', round(self.surf(-front)-self.ground(0, -front), 2))

    def surf(self, b):
        return super().surf(b)+self.rise[1]*max(0, b-self.rise[0])

    def world(self, a, b):
        return self.x+a*self.c-b*self.s, self.y+a*self.s+b*self.c

    def ground(self, a, b):
        return self.g(*self.world(a, b))

    def put(self, a, b, turn=0):
        at(*self.world(a, b), self.surf(b), self.turn+turn)

    def solid(self, pts, h):
        COLL.append(([[u, -v] for u, v in (self.world(*p) for p in pts)], h, None))

    def block(self, a, b, w, d, h):
        self.solid([(a-w/2, b-d/2), (a+w/2, b-d/2), (a+w/2, b+d/2), (a-w/2, b+d/2)], self.surf(b)+h)

    def plane(self, pts, z, slope=0, b0=0, along=(0, 1), a0=0):
        """Walkable plane z + slope*distance from a0, b0 in the given court direction."""
        dx, dy = along[0]*self.c-along[1]*self.s, along[0]*self.s+along[1]*self.c
        x, y = self.world(a0, b0)
        walk([self.world(*p) for p in pts], z, slope*dy, y, slope*dx, x)

    def build(self, stone):
        far = max(p[1] for p in self.plan)
        cuts = [min(p[1] for p in self.plan), *sorted(self.edges), 0, *[self.rise[0]][:self.rise[0] < far], far]
        at(self.x, self.y, 0, self.turn)
        for lo, hi in zip(cuts, cuts[1:]):
            part = cut(self.plan, lo, hi)
            n = max(1, round((hi-lo)/5))
            for i in range(n):
                strip = cut(part, lo+(hi-lo)*i/n, lo+(hi-lo)*(i+1)/n)
                e = [(a, b, self.surf(min(max(b, lo+1e-4), hi-1e-4))) for a, b in strip]
                stone.face(shade(TURF, .02), e)
            self.plane(part, self.surf(lo+1e-4), (self.surf(hi-1e-4)-self.surf(lo+1e-4))/(hi-lo), lo)
        # Dressed curb stones on each step of the court.
        for e in self.edges:
            xs = [p[0] for p in cut(self.plan, e-.01, e+.01)]
            a, w = min(xs), max(xs)-min(xs)
            n = round(w/1.9)
            for i in range(n):
                stone.box(shade(GRANITE, .08), a+w*(i+.5)/n, e+.16, w/n-.02, .34, self.surf(e-.01)-.3, self.surf(e+.01)+.03)
        self.foot(stone)
        at()

    def foot(self, stone):
        """Grass slope from the edge of the court down into the terrain."""
        top = []
        for p, q in zip(self.plan, self.plan[1:]+self.plan[:1]):
            n = max(1, ceil(hypot(q[0]-p[0], q[1]-p[1])/5))
            marks = sorted({i/n for i in range(n)} | {(e+k-p[1])/(q[1]-p[1]) for e in [*self.edges, self.rise[0]] for k in (-.01, .01)
                            if (p[1]-e)*(q[1]-e) < 0})
            top += [(p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t) for t in marks]
        m = len(top)
        nor, run = [], []
        for i, (a, b) in enumerate(top):
            u, v = top[i-1], top[(i+1) % m]
            d = hypot(v[0]-u[0], v[1]-u[1])
            nor.append(((v[1]-u[1])/d, -(v[0]-u[0])/d))
            r = .6
            while r < 26 and self.surf(b)-r/BANK > self.ground(a+nor[i][0]*r, b+nor[i][1]*r)-.25:
                r += .3
            run.append(r)
        for _ in range(9):
            run = [max(run[i], (run[i-1]+2*run[i]+run[(i+1) % m])/4) for i in range(m)]
        rows = []
        for (a, b), (u, v), r in zip(top, nor, run):
            x, y = a+u*r, b+v*r
            z0, z1 = self.surf(b), min(self.ground(x, y)-.3, self.surf(b)-.4)
            # The upper part is rounded, as turf banks are.
            rows.append([(a, b, z0), (a+u*r*.22, b+v*r*.22, z0+(z1-z0)*.13), (a+u*r*.6, b+v*r*.6, z0+(z1-z0)*.56), (x, y, z1)])
        for p, q in zip(rows, rows[1:]+rows[:1]):
            if hypot(p[0][0]-q[0][0], p[0][1]-q[0][1]) < .05:
                stone.face(GRASS, [p[0], p[3], q[3], q[0]])
                continue
            for k in range(3):
                stone.face(shade(GRASS, .03), [p[k], p[k+1], q[k+1], q[k]])
            mid = [(p[k][j]+q[k][j])/2 for k in (0, 3) for j in range(3)]
            dx, dy = mid[3]-mid[0], mid[4]-mid[1]
            d = hypot(dx, dy)
            self.plane([p[0][:2], p[3][:2], q[3][:2], q[0][:2]], mid[2], (mid[5]-mid[2])/d, mid[1], (dx/d, dy/d), mid[0])

    def enclosure(self, stone, wood, h=1.8, k=.27):
        """Gokjang along the wall line: rubble foot, brick body and tiled cap."""
        at(self.x, self.y, 0, self.turn)
        L = self.line
        n = len(L)
        side = []
        for i in range(n):
            p, q = L[max(i-1, 0)], L[min(i+1, n-1)]
            d1 = atan2(L[i][1]-p[1], L[i][0]-p[0]) if i else None
            d2 = atan2(q[1]-L[i][1], q[0]-L[i][0]) if i < n-1 else None
            d1, d2 = d2 if d1 is None else d1, d1 if d2 is None else d2
            t = (d1+d2)/2 if abs(d1-d2) < pi else (d1+d2)/2+pi
            f = 1/max(.4, cos((d1-d2)/2))
            side.append((-sin(t)*f, cos(t)*f))
        for i in range(n-1):
            (ax, ay), (bx, by) = L[i], L[i+1]
            za, zb = self.surf(ay), self.surf(by)
            for f in (-1, 1):
                p = lambda j, w, z: (L[j][0]+side[j][0]*w*f, L[j][1]+side[j][1]*w*f, (za, zb)[j-i]+z)
                parts = max(1, round(hypot(bx-ax, by-ay)/2.4))
                for m in range(parts):
                    for lo, hi, c in ((-.7, .5, 'a19a8d'), (.5, 1.0, BRICK), (1.0, h, '9b8a78')):
                        e = [[u+(v-u)*t for u, v in zip(p(i, k, z), p(i+1, k, z))] for t, z in
                             ((m/parts, lo), ((m+1)/parts, lo), ((m+1)/parts, hi), (m/parts, hi))]
                        stone.face(shade(c, .07), e if f < 0 else e[::-1])
                q = [p(i, .62, h-.04), p(i+1, .62, h-.04), p(i+1, 0, h+.36), p(i, 0, h+.36)]
                wood.face(TILE, q if f < 0 else q[::-1])
                q = [p(i, .62, h-.05), p(i+1, .62, h-.05), p(i+1, 0, h), p(i, 0, h)]
                stone.face('80715f', q[::-1] if f < 0 else q)
            bar(wood, TILE_LIT, [(ax, ay, za+h+.3), (bx, by, zb+h+.3)], .24, .16)
            d = hypot(bx-ax, by-ay)
            u, v = -(by-ay)/d*k, (bx-ax)/d*k
            self.solid([(ax+u, ay+v), (ax-u, ay-v), (bx-u, by-v), (bx+u, by+v)], max(za, zb)+h+.3)
        for j, f in ((0, 1), (n-1, -1)):
            (a, b), (u, v), z = L[j], side[j], self.surf(L[j][1])
            q = [(a+u*k*f, b+v*k*f), (a-u*k*f, b-v*k*f)]
            stone.face(BRICK, [(*q[0], z-.7), (*q[1], z-.7), (*q[1], z+h), (*q[0], z+h)])
            stone.face('9b8a78', [(*q[0], z+h), (*q[1], z+h), (a, b, z+h+.32)])
        at()

    def mound(self, stone, h, sides=20, base=0, r=None, a=0, b=0):
        """Turf dome, optionally off the court centre for a pair of mounds."""
        x, y = self.world(a, b)
        keep, n = (self.x, self.y), len(COLL)
        self.x, self.y = x, y
        z, self.z = self.z, self.z+self.surf(b)-self.surf(0)
        super().mound(stone, h, sides, base, r)
        self.x, self.y, self.z = *keep, z
        if r:
            COLL[n:] = [([[x+r*.92*cos(pi*i/4+pi/8), -(y+r*.92*sin(pi*i/4+pi/8))] for i in range(8)], z+base+h*.9, None)]


def strip(stone, ground, x, w, y0, y1, up, color, bend=0, length=3.4, spread=.08):
    """Stone lane on the ground from y0 up to y1. bend moves it sideways per metre."""
    n = max(1, round((y1-y0)/length))
    for i in range(n):
        a, b = y0+(y1-y0)*i/n, y0+(y1-y0)*(i+1)/n-.03
        q = [(x+(y-y1)*bend+s*w/2, y, ground(x+(y-y1)*bend+s*w/2, y)+up) for s, y in ((-1, a), (1, a), (1, b), (-1, b))]
        stone.face(shade(color, spread), q)
        for j, k in ((0, 3), (2, 1), (1, 0))[:2 if i else 3]:
            p, e = q[k], q[j]
            stone.face(GRANITE_DARK, [(*p[:2], p[2]-.6), (*e[:2], e[2]-.6), e, p])


def lanes(stone, ground, y0, y1, plan, bend=0):
    """plan lists x, width, height above ground and colour of each lane."""
    for x, w, up, color in plan:
        strip(stone, ground, x, w, y0, y1, up, color, bend)
    lo, hi = min(p[0]-p[1]/2 for p in plan), max(p[0]+p[1]/2 for p in plan)
    walk([(lo+(y0-y1)*bend, y0), (hi+(y0-y1)*bend, y0), (hi, y1), (lo, y1)], None)


def yard(stone, ground, x0, x1, y0, y1, up=.08, color='a39c8f', cell=1.9, holes=()):
    """Rough thin stones laid round the hall. holes are left out, as x0, x1, y0, y1."""
    nx, ny = round((x1-x0)/cell), round((y1-y0)/cell)
    for i in range(nx):
        for j in range(ny):
            a, b = x0+(x1-x0)*i/nx, y0+(y1-y0)*j/ny
            c, d = a+(x1-x0)/nx, b+(y1-y0)/ny
            if any(a >= h[0]-.1 and c <= h[1]+.1 and b >= h[2]-.1 and d <= h[3]+.1 for h in holes):
                continue
            stone.face(shade(color, .1), [(u, v, ground(u, v)+up) for u, v in ((a, b), (c, b), (c, d), (a, d))])
    e = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for p, q in zip(e, e[1:]+e[:1]):
        n = max(1, round(hypot(q[0]-p[0], q[1]-p[1])/6))
        for i in range(n):
            u, v = [(p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t) for t in (i/n, (i+1)/n)]
            stone.face(GRANITE_DARK, [(*u, ground(*u)-.5), (*v, ground(*v)-.5), (*v, ground(*v)+up), (*u, ground(*u)+up)])


def gate(wood, stone, ground, x, y, span=3.8, h=7.2, turn=0):
    at(x, y, min(ground(x-span/2, y), ground(x+span/2, y)), turn)
    kit.red_gate(wood, stone, span, h)
    at()
    for s in (-1, 1):
        u, v = x+s*span/2*cos(turn), y+s*span/2*sin(turn)
        kit.solid_at(u-.42, u+.42, v-.42, v+.42, ground(x, y)+h-.6)


def bow_square(stone, ground, x, y, w=1.9):
    """The square where the king bowed, right of the gate."""
    stone.box(GRANITE, x, y, w, w, ground(x, y)-.8, ground(x, y)+.28)

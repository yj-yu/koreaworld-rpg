"""Suwon Hyanggyo. Metres, ridge of the main halls runs east to west.

School in front, shrine behind, on two terraces of a slope that falls about
12 m to the south. Bay counts and roof types follow the encyclopedia entry,
positions the mapped roofs. Member sizes, heights, walls, stairs and colours
are estimates.
"""
from math import cos, pi, radians, sin

from gen_hero_suwon_station import Kit

TILE, RIB, VERGE = '3f4548', '4d5457', 'c6c3b9'
WOOD, RED, GREEN, PLASTER, PAPER = '6d4c37', '7a3b2e', '4c6a58', 'ddd6c6', 'cfc6ae'
GRANITE, GRAN2, EARTH = 'a8a297', '979186', 'a39a88'
UPPER, LOWER = 5.6, .6          # Court levels above the origin.


class Hall:
    """Building in its own frame: a along the ridge, front toward -b."""
    def __init__(self, k, x, z, floor, turn=0):
        self.k, self.x, self.y, self.h = k, x, -z, floor
        self.c, self.s = cos(radians(turn)), sin(radians(turn))

    def at(self, a, b, h):
        return self.x+a*self.c-b*self.s, self.y+a*self.s+b*self.c, self.h+h

    def face(self, color, pts, mat=None):
        (mat or self.k.s).face(color, [self.at(*p) for p in pts])

    def box(self, color, a0, a1, b0, b1, lo, hi, mat=None, bottom=False):
        q = [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
        for (a, b), (c, d) in zip(q, q[1:]+q[:1]):
            self.face(color, [(a, b, lo), (c, d, lo), (c, d, hi), (a, b, hi)], mat)
        self.face(color, [(*p, hi) for p in q], mat)
        if bottom:
            self.face(color, [(*p, lo) for p in reversed(q)], mat)

    def post(self, a, b, h, r, color):
        self.box(GRANITE, a-r*1.7, a+r*1.7, b-r*1.7, b+r*1.7, -.02, .16)
        ring = [(a+r*cos(i*pi/4), b+r*sin(i*pi/4)) for i in range(8)]
        for p, q in zip(ring, ring[1:]+ring[:1]):
            self.face(color, [(*p, .16), (*q, .16), (*q, h), (*p, h)])

    def roof(self, L, D, eave, rise, hip=0, lift=.28, pitch=.7):
        """Curved tile roof. hip > 0 adds the skirt of a hip-and-gable end."""
        H, R = L/2, D/2
        ds = [0, R*.3, R*.65, R]
        if hip:
            ds = [0, hip, R*.7, R]

        def top(d):
            return eave+rise*(.78*d/R+.22*(d/R)**2.4)

        def half(d):
            return max(H-d, H-hip) if hip else H

        def up(a, d):
            return top(d)+lift*max(0, abs(a)/H-.45)**2*3.3*(1-d/R)**2

        us = [i/4 for i in range(-4, 5)]
        for sg in (-1, 1):
            for d0, d1 in zip(ds, ds[1:]):
                for u0, u1 in zip(us, us[1:]):
                    p = [(u*half(d), sg*(R-d), up(u*half(d), d)) for u, d in ((u0, d0), (u1, d0), (u1, d1), (u0, d1))]
                    under = [(a, b, h-.2) for a, b, h in p]
                    if sg > 0:
                        p.reverse()
                    else:
                        under.reverse()
                    self.face(TILE, p)
                    if d0 < R*.6:
                        self.face('6a4a3a', under)
            for u0, u1 in zip(us, us[1:]):        # eave edge
                q = [(u0*H, sg*R, up(u0*H, 0)-.2), (u1*H, sg*R, up(u1*H, 0)-.2), (u1*H, sg*R, up(u1*H, 0)+.05), (u0*H, sg*R, up(u0*H, 0)+.05)]
                self.face('5b6163', q if sg < 0 else q[::-1])
            n = int(L/pitch)
            for i in range(n+1):
                a = -H+.12+(L-.24)*i/n
                end = R if abs(a) <= half(R) else H-abs(a)
                st = [d for d in ds if d < end-.05]+[end]
                self.rib([(a, sg*(R-d), up(a, d)) for d in st], (1, 0))
            for i in range(int(L/1.3)):           # rafter ends below the eave
                a = -H+.4+i*1.3
                if abs(a) < H-.3:
                    b0, b1, h0, h1 = sg*(R-.12), sg*(R-1.25), up(a, 0)-.22, up(a, 1.2)-.24
                    for s in (-1, 1):
                        q = [(a+s*.06, b0, h0), (a, b0, h0-.13), (a, b1, h1-.13), (a+s*.06, b1, h1)]
                        self.face('8b5b40', q if s*sg > 0 else q[::-1])
        for sg in (-1, 1):
            if hip:
                dh = [d for d in ds if d <= hip+1e-6]
                for d0, d1 in zip(dh, dh[1:]):
                    for u0, u1 in zip(us[::2], us[2::2]):
                        # The same lift as the long eaves, so that corners meet.
                        p = [(sg*(H-d), u*(R-d), top(d)+lift*.9983*max(0, abs(u)-.45)**2/.3025*(1-d/R)**2) for u, d in ((u0, d0), (u1, d0), (u1, d1), (u0, d1))]
                        u_ = [(a, b, h-.2) for a, b, h in p]
                        self.face(TILE, p if sg > 0 else p[::-1])
                        self.face('6a4a3a', u_[::-1] if sg > 0 else u_)
                        if d0 == 0:
                            e = [(a, b, h-g) for a, b, h, g in ((*p[0], .2), (*p[1], .2), (*p[1], -.05), (*p[0], -.05))]
                            self.face('5b6163', e if sg > 0 else e[::-1])
                m = int(D/pitch)
                for i in range(1, m):
                    b = -R+D*i/m
                    e = min(hip, R-abs(b))
                    if e > .3:
                        f = lambda d: top(d)+lift*max(0, abs(b)/(R-d)-.45)**2/.3025*(1-d/R)**2
                        self.rib([(sg*(H-d), b, f(d)) for d in (0, e/2, e)], (0, 1))
                for s in (-1, 1):                  # hip ridges
                    self.ridge([(sg*(H-d), s*(R-d), up(H, d) if d < hip else top(d)) for d in (0, hip*.5, hip)], .13, .3)
            a = sg*((H-hip) if hip else H-.35)
            d0 = hip
            steps = [d for d in ds if d >= d0]
            for x0, x1 in zip(steps, steps[1:]):
                for s in (-1, 1):
                    q = [(a, s*(R-x0), top(d0)-(0 if hip else .1)), (a, s*(R-x1), top(d0)-(0 if hip else .1)), (a, s*(R-x1), top(x1)+.02), (a, s*(R-x0), top(x0)+.02)]
                    self.face(PLASTER if hip else WOOD, q if s*sg < 0 else q[::-1])
            e = sg*half(hip) if hip else sg*H
            for s in (-1, 1):                      # verge ridges and barge boards
                self.ridge([(e-sg*.1, s*(R-d), up(e, d) if not hip else top(d)) for d in steps], .12, .24)
                for x0, x1 in zip(steps, steps[1:]):
                    q = [(e, s*(R-x0), up(e, x0)-.42), (e, s*(R-x1), up(e, x1)-.42), (e, s*(R-x1), up(e, x1)+.02), (e, s*(R-x0), up(e, x0)+.02)]
                    self.face(RED, q if s*sg < 0 else q[::-1])
        r = H-hip if hip else H
        self.box(VERGE, -r, r, -.17, .17, top(R)-.1, top(R)+.34)
        self.box(TILE, -r-.05, r+.05, -.2, .2, top(R)+.34, top(R)+.5)
        for s in (-1, 1):
            self.box(TILE, *sorted((s*r, s*(r-.3))), -.2, .2, top(R)+.5, top(R)+.78)
        return top

    def rib(self, path, side):
        """Row of round cover tiles as a low two-sided strip."""
        w = .085
        for p, q in zip(path, path[1:]):
            for s in (-1, 1):
                f = [(p[0]+s*w*side[0], p[1]+s*w*side[1], p[2]), (p[0], p[1], p[2]+.085), (q[0], q[1], q[2]+.085), (q[0]+s*w*side[0], q[1]+s*w*side[1], q[2])]
                n = (f[1][0]-f[0][0])*(f[3][1]-f[0][1])-(f[1][1]-f[0][1])*(f[3][0]-f[0][0])
                self.face(RIB, f if n > 0 else f[::-1])

    def ridge(self, path, w, h):
        for p, q in zip(path, path[1:]):
            dx, dy = q[0]-p[0], q[1]-p[1]
            m = (dx*dx+dy*dy)**.5 or 1
            nx, ny = -dy/m*w, dx/m*w
            a = [(p[0]-nx, p[1]-ny), (q[0]-nx, q[1]-ny), (q[0]+nx, q[1]+ny), (p[0]+nx, p[1]+ny)]
            z = [p[2]-.05, q[2]-.05, q[2]-.05, p[2]-.05]
            t = [p[2]+h, q[2]+h, q[2]+h, p[2]+h]
            self.face(TILE, [(*a[i], t[i]) for i in range(4)])
            for i in range(4):
                j = (i+1) % 4
                self.face(VERGE if i in (0, 2) else TILE, [(*a[i], z[i]), (*a[j], z[j]), (*a[j], t[j]), (*a[i], t[i])])

    def infill(self, a0, a1, b, h, kind, out):
        """One bay of a long wall. out is -1 for the front, 1 for the back."""
        def flat(color, u0, u1, lo, hi, d, mat=None):
            q = [(u0, b+out*d, lo), (u1, b+out*d, lo), (u1, b+out*d, hi), (u0, b+out*d, hi)]
            self.face(color, q if out < 0 else q[::-1], mat)
        if kind == 'open':
            return
        flat(PLASTER, a0, a1, .1, h, 0)
        flat(WOOD, a0, a1, .1, .34, .05)
        flat(WOOD, a0, a1, h-.5, h-.34, .05)
        w = a1-a0
        if kind == 'wall':
            flat(WOOD, a0, a1, h*.45, h*.45+.14, .05)
        elif kind == 'plank':                      # shrine doors
            flat(RED, a0+.12, a1-.12, .34, h-.5, .06)
            for i in range(9):
                flat('5e2c23', a0+.12+(w-.24)*i/8-.02, a0+.12+(w-.24)*i/8+.02, .34, h-.5, .08)
            flat(GREEN, a0+.12, a1-.12, 1, 1.1, .09)
        else:                                      # papered lattice doors
            n = 2
            for i in range(n):
                u0, u1 = a0+.14+(w-.28)*i/n, a0+.14+(w-.28)*(i+1)/n
                flat(WOOD, u0+.02, u1-.02, .34, h-.5, .06)
                flat(PAPER, u0+.09, u1-.09, .95, h-.6, .08, self.k.l if kind == 'lit' else self.k.s)
                for j in range(1, 3):
                    u = u0+(u1-u0)*j/3
                    flat('5a3e2d', u-.018, u+.018, .95, h-.6, .1)
                for j in range(1, 4):
                    v = .95+(h-1.55)*j/4
                    flat('5a3e2d', u0+.09, u1-.09, v, v+.035, .1)

    def side(self, a, b0, b1, h, sg):
        q = [(a, b0, .1), (a, b1, .1), (a, b1, h), (a, b0, h)]
        self.face(PLASTER, q if sg > 0 else q[::-1])
        for lo, hi in ((.1, .34), (h*.5, h*.5+.14), (h-.4, h-.2)):
            e = [(a+sg*.05, b0, lo), (a+sg*.05, b1, lo), (a+sg*.05, b1, hi), (a+sg*.05, b0, hi)]
            self.face(WOOD, e if sg > 0 else e[::-1])


def base(o, a, b, drop, steps=()):
    """Dressed stone platform with coursed blocks on the front."""
    o.box(GRANITE, -a, a, -b, b, -drop, 0)
    rows = max(1, round(drop/.45)) if drop < 2.6 else 5
    for r in range(rows):
        h = -.03-(r+1)*.45
        if -h > drop:
            break
        n = int(a/.8)
        for i in range(n):
            u = -a+.02+i*2*a/n+(r % 2)*.2
            v = min(u+2*a/n-.03, a)
            c = o.k.rng.choice([GRANITE, GRAN2, 'b3ada1', '9f998d'])
            o.face(c, [(u, -b-.02, h), (v, -b-.02, h), (v, -b-.02, h+.42), (u, -b-.02, h+.42)])
    for a0, w, rise in steps:
        n = round(rise/.2)
        for i in range(n):
            o.box(GRAN2 if i % 2 else 'b3ada1', a0-w/2, a0+w/2, -b-.3*(i+1), -b-.3*i, -drop, -rise*(i+1)/(n+1))


def shrine(k):
    """Daeseongjeon, five bays by three, gable roof and open front aisle."""
    o = Hall(k, -8.8, -35.3, 7.5)
    base(o, 8.1, 5.9, 4, ((-4.4, 1.5, 1.9), (4.4, 1.5, 1.9)))
    h, w, f, m, r = 3.7, 14.4, -4.6, -1.7, 4.6
    xs = [-w/2+i*w/5 for i in range(6)]
    for x in xs:
        for b in (f, m, r):
            o.post(x, b, h, .22, RED)
        for b in (f, r):                           # wing brackets
            s = -1 if b < 0 else 1
            o.box(GREEN, x-.14, x+.14, *sorted((b-s*.4, b+s*.75)), h-.05, h+.2)
            o.box('a5683d', x-.1, x+.1, *sorted((b, b+s*.95)), h+.2, h+.4)
    for i in range(5):
        o.infill(xs[i]+.2, xs[i+1]-.2, m, h, 'plank', -1)
        o.infill(xs[i]+.2, xs[i+1]-.2, r, h, 'wall', 1)
    for sg in (-1, 1):
        o.side(sg*w/2, m, r, h, sg)
        o.side(sg*(w/2-.02), m, r, h, -sg)
    for b in (f, m, r):
        o.box(GREEN, -w/2-.5, w/2+.5, b-.15, b+.15, h-.12, h+.28, bottom=True)
        o.box('a5683d', -w/2, w/2, b-.17, b+.17, h-.28, h-.14, bottom=True)
    o.box('8d6a4c', -w/2, w/2, f, m, .02, .1)
    for i in (1, 2, 3):
        x = xs[i]+w/10
        o.box('d9c08e', x-.14, x+.14, f+.4, f+.68, h-.75, h-.35, k.l, True)
    for s in (-1, 1):
        o.box(WOOD, *sorted((s*(w/2+.1), s*(w/2-.1))), f, r, h+.2, h+1.6)
    o.roof(17.6, 13.8, h+.62, 3.5)


def school(k):
    """Myeongnyundang, five bays by two, hip-and-gable roof."""
    o = Hall(k, -7.4, 12, LOWER+.9)
    base(o, 4.9, 3.7, 2.6, ((-2.6, 1.3, .9), (2.6, 1.3, .9)))
    h, w, d = 2.9, 8.6, 5.4
    xs = [-w/2+i*w/5 for i in range(6)]
    for x in xs:
        for b in (-d/2, d/2):
            o.post(x, b, h, .15, WOOD)
    for i, kind in enumerate(('lit', 'door', 'door', 'door', 'lit')):
        o.infill(xs[i]+.13, xs[i+1]-.13, -d/2, h, kind, -1)
        o.infill(xs[i]+.13, xs[i+1]-.13, d/2, h, 'door' if i in (1, 2, 3) else 'wall', 1)
    for sg in (-1, 1):
        o.post(sg*w/2, 0, h, .15, WOOD)
        o.side(sg*w/2, -d/2, d/2, h, sg)
    for b in (-d/2, d/2):
        o.box(WOOD, -w/2-.3, w/2+.3, b-.12, b+.12, h-.2, h+.2, bottom=True)
    o.roof(10.9, 8.4, h+.3, 2.5, 1.7, .3)

    o.face('4a3f31', [(-1.3, -d/2-.35, h-.62), (1.3, -d/2-.35, h-.62), (1.3, -d/2-.12, h-.12), (-1.3, -d/2-.12, h-.12)])   # blank board


def wing(k, x, z, floor, turn, length, depth, n, drop, kinds, wall=2.5, color=WOOD):
    """Side hall with a plain gable roof."""
    o = Hall(k, x, z, floor, turn)
    w, d = length-1.5, depth-2
    base(o, length/2-.35, depth/2-.5, drop, ((0, 1.3, .5),))
    xs = [-w/2+i*w/n for i in range(n+1)]
    for x in xs:
        for b in (-d/2, d/2):
            o.post(x, b, wall, .13, color)
    for i in range(n):
        o.infill(xs[i]+.12, xs[i+1]-.12, -d/2, wall, kinds[i % len(kinds)], -1)
        o.infill(xs[i]+.12, xs[i+1]-.12, d/2, wall, 'wall', 1)
    for sg in (-1, 1):
        o.side(sg*w/2, -d/2, d/2, wall, sg)
        o.box(WOOD, *sorted((sg*(w/2-.08), sg*(w/2+.08))), -d/2, d/2, wall-.1, wall+.75)
    for b in (-d/2, d/2):
        o.box(color, -w/2-.2, w/2+.2, b-.1, b+.1, wall-.18, wall+.16, bottom=True)
    o.roof(length, depth, wall+.22, depth*.27, lift=.18)


def gate(k, x, z, floor, w, d, drop):
    """Three doors under a raised middle roof."""
    o = Hall(k, x, z, floor)
    base(o, w/2+.35, d/2+.35, drop, ((0, w*.7, .4),))
    mid = w*.19
    xs = [-w/2, -mid, mid, w/2]
    for x in xs:
        tall = 3.5 if abs(x) < w*.3 else 2.6
        for b in (-d/2, d/2):
            o.post(x, b, tall, .15, RED)
    for i in range(3):
        a0, a1, h = xs[i]+.14, xs[i+1]-.14, 3.4 if i == 1 else 2.5
        if i == 1:       # Middle leaves stand open against the side walls.
            for s, a in ((1, a0), (-1, a1)):
                o.box(RED, *sorted((a, a+s*.08)), 0, d/2+.35, .15, h-.5)
        else:
            o.infill(a0, a1, 0, h, 'plank', -1)
            o.infill(a0, a1, 0, h, 'plank', 1)
        o.box(GREEN, a0-.2, a1+.2, -.12, .12, h-.5, h-.15, bottom=True)
        for b in (-d/2, d/2):
            o.box(RED, a0-.2, a1+.2, b-.1, b+.1, h-.2, h+.15, bottom=True)
    o.box('d9c08e', -.14, .14, -d/2-.05, -d/2+.23, 2.75, 3.15, k.l, True)
    for s in (-1, 1):
        o.side(s*w/2, -d/2, d/2, 2.5, s)
        for x in (s*mid,):
            o.box(PLASTER, x-.06, x+.06, -d/2, d/2, 2.5, 3.6)
        side = Hall(k, o.x+s*(w/2+mid)/2, -o.y, floor)
        side.roof(w/2-mid+.9, d+1.7, 2.75, 1.25, lift=.1)
    o.roof(2*mid+1.3, d+2, 3.8, 1.45, lift=.14)


def ground(z):
    """Mean height of the slope at z, measured from the terrain model."""
    pts = [(-48, 8.3), (-36, 6.4), (-24, 4.7), (-12, 2.4), (0, .1), (12, -2.1), (24, -4.3), (36, -5.8), (48, -7)]
    for (a, h), (b, g) in zip(pts, pts[1:]):
        if z <= b:
            return h+(g-h)*max(0, z-a)/(b-a)
    return pts[-1][1]


def terraces(k):
    # Two courts, held by fieldstone walls, each with a central stair.
    k.box(k.s, EARTH, -27, 11, -29.5, -11.5, -2, UPPER, False)
    k.box(k.s, EARTH, -27, 11, -2, 19, -7, LOWER, False)
    for x0, x1, z, lo, hi in ((-27, 11, -11.5, .6, UPPER), (-27, 11, 19, -4.6, LOWER)):
        bay = k.edge((x0, z), (x1, z))
        rows = int((hi-lo)/.5)
        for r in range(rows):
            u = -.4*(r % 2)
            while u < bay.width:
                w = k.rng.uniform(1.2, 2.3)
                a, b = max(u, 0), min(u+w-.05, bay.width)
                if b > a:
                    bay.panel(k.s, k.rng.choice([GRANITE, GRAN2, '8d877b', 'b0a99b']), a, b-a, hi-.5*(r+1)+.03, hi-.5*r-.02, .06)
                u += w
        bay.ledge(k.s, 'b7b1a5', 0, bay.width, hi-.02, hi+.14, .25)
    for z, top, bottom in ((-11.5, UPPER, LOWER), (19, LOWER, -4.75)):
        n = round((top-bottom)/.2)
        for i in range(n):
            h = top-(i+1)*(top-bottom)/(n+1)
            k.box(k.s, 'b3ada1' if i % 2 else GRAN2, -9.7, -5.9, z+.28*i, z+.28*(i+1), bottom-1.6, h, False)
        for x in (-10, -5.6):
            q = [(x-.2, -z, top+.12), (x+.2, -z, top+.12), (x+.2, -z-.28*n, bottom+.2), (x-.2, -z-.28*n, bottom+.2)]
            k.s.face('bdb7ab', q[::-1])
            for s in (-1, 1):
                e = [(x+s*.2, -z, bottom-1.6), (x+s*.2, -z-.28*n, bottom-1.6), (x+s*.2, -z-.28*n, bottom+.2), (x+s*.2, -z, top+.12)]
                k.s.face(GRANITE, e[::-1] if s > 0 else e)
    # Paved walk in the upper court, lamps beside the stairs.
    for i in range(7):
        z = -28+i*1.9
        k.box(k.s, 'b5afa3', -10, -7.6, z, z+1.75, UPPER, UPPER+.04, False)
    for x, z, h in ((-11.4, -13.3, UPPER), (-4.2, 17.6, LOWER), (-11.4, 17.6, LOWER), (-13.6, 31, -5.3)):
        k.box(k.s, GRANITE, x-.2, x+.2, z-.2, z+.2, h-.3, h+.9, False)
        k.box(k.l, 'e2cf9f', x-.17, x+.17, z-.17, z+.17, h+.9, h+1.25)
        k.box(k.s, TILE, x-.36, x+.36, z-.36, z+.36, h+1.25, h+1.42)


def fence(k, a, b, fixed=None):
    """Stone and mortar wall under a small tile roof, stepped down the slope."""
    (x0, z0), (x1, z1) = a, b
    length = abs(x1-x0)+abs(z1-z0)
    n = max(1, round(length/4))
    for i in range(n):
        p = (x0+(x1-x0)*i/n, z0+(z1-z0)*i/n)
        q = (x0+(x1-x0)*(i+1)/n, z0+(z1-z0)*(i+1)/n)
        mid = (p[1]+q[1])/2
        g = ground(mid) if fixed is None else fixed
        along = abs(x1-x0) > abs(z1-z0)
        X = sorted((p[0], q[0])) if along else [p[0]-.25, p[0]+.25]
        Z = [p[1]-.25, p[1]+.25] if along else sorted((p[1], q[1]))
        k.box(k.s, k.rng.choice(['b9b09e', 'b3aa98']), *X, *Z, g-1.6, g+1.75, False)
        for r in range(2):                         # courses of dark stone
            for s in (-1, 1):
                if along:
                    f = k.edge((X[0], Z[1]), (X[1], Z[1])) if s > 0 else k.edge((X[1], Z[0]), (X[0], Z[0]))
                else:
                    f = k.edge((X[1], Z[1]), (X[1], Z[0])) if s > 0 else k.edge((X[0], Z[0]), (X[0], Z[1]))
                f.panel(k.s, '8c8578', 0, f.width, g+.2+r*.6, g+.5+r*.6, .02)
        # Small gable cap.
        if along:
            c, e0, e1 = mid, Z[0]-.25, Z[1]+.25
            k.s.face(TILE, [(X[0], -e1, g+1.7), (X[1], -e1, g+1.7), (X[1], -c, g+2.1), (X[0], -c, g+2.1)])
            k.s.face(TILE, [(X[1], -e0, g+1.7), (X[0], -e0, g+1.7), (X[0], -c, g+2.1), (X[1], -c, g+2.1)])
        else:
            c, e0, e1 = p[0], X[0]-.25, X[1]+.25
            k.s.face(TILE, [(e1, -Z[1], g+1.7), (e1, -Z[0], g+1.7), (c, -Z[0], g+2.1), (c, -Z[1], g+2.1)])
            k.s.face(TILE, [(e0, -Z[0], g+1.7), (e0, -Z[1], g+1.7), (c, -Z[1], g+2.1), (c, -Z[0], g+2.1)])
            for z, s in ((Z[0], -1), (Z[1], 1)):
                t = [(e0, -z, g+1.7), (e1, -z, g+1.7), (c, -z, g+2.1)]
                k.s.face('b9b09e', t if s > 0 else t[::-1])


FENCES = [((-27.6, -45.5), (11.6, -45.5)), ((-27.6, -45.5), (-27.6, 35.5)), ((11.6, 35.5), (11.6, -45.5)), ((-27.6, 35.5), (-12.4, 35.5)), ((-2.9, 35.5), (11.6, 35.5))]


if __name__ == '__main__':
    k = Kit('Suwon Hyanggyo', 1795, (.62, .46, .24))
    terraces(k)
    shrine(k)
    wing(k, 4.8, -23.2, UPPER+.5, -90, 11.1, 6.6, 3, 1, ('plank',), color=RED)
    wing(k, -22, -22.5, UPPER+.5, 90, 10.2, 7, 3, 1, ('plank',), color=RED)
    gate(k, -7.8, -14.2, UPPER+.3, 8, 2.6, 1)
    school(k)
    wing(k, 5.8, 7.5, LOWER+.5, -90, 17.2, 6.7, 6, 1, ('door', 'lit', 'door'))
    wing(k, -20.5, 10.7, LOWER+.5, 90, 13, 6.1, 5, 1, ('lit', 'door'))
    gate(k, -7.65, 35.5, -5.2, 8.6, 3, 1.6)
    for a, b in FENCES:
        fence(k, a, b)
    fence(k, (-26.9, -11.2), (-12.6, -11.2), UPPER)
    fence(k, (-3, -11.2), (11, -11.2), UPPER)
    for m in (k.s, k.g, k.l):        # Put the origin at the level of the outer gate.
        m.vertices[:] = [(x, y, h+6.6) for x, y, h in m.vertices]
    k.save('hyanggyo-suwon')

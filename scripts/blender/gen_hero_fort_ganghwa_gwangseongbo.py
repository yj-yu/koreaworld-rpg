"""Gwangseongbo on Ganghwa: the Anhaeru gate and the walled dondae beside it.

World frame: blender x east, y north, origin between the gate and the fort.
Outlines follow the mapped walls. The sunk pointed court, its paths and the
grass rampart follow a satellite picture, the gate front, the closed pavilion
and the stair a tourism photo. Heights and masonry are estimates.
Run with --site to print the collision and the walkable floors as JSON.
The masonry, roof and stair helpers also serve the other Ganghwa forts.
"""
from math import atan2, ceil, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import json
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect

HEROES = Path(__file__).resolve().parents[2] / 'public/models/heroes'
GRANITE = ['a39d90', '979286', 'aca598', '8b877d', '9f9786', '7f7c74', 'b2aca0']
GATE = ['c2b391', 'b8a988', 'cbbd9c', 'b0a285', 'c7b894', 'a89c82']
BRICK = ['8f8a7e', '857f73', '9a9486', '7b766b']
TILE, PLASTER, OXIDE, JADE, OCHRE = '3a3e41', 'cfcabd', '6b3228', '3f6656', 'a8874f'
rng = Random(1679)


def shade(color, k):
    return ''.join(f'{min(255, int(int(color[i:i+2], 16)*k)):02x}' for i in (0, 2, 4))


class Mat(Finish):
    """A finish drawn in a movable local frame."""
    spin, shift = 0., (0., 0., 0.)

    def face(self, color, points):
        c, s = cos(self.spin), sin(self.spin)
        dx, dy, dz = self.shift
        super().face(color, [(x*c-y*s+dx, x*s+y*c+dy, z+dz) for x, y, z in points])

    def toward(self, color, points, target):
        """A face turned so that its front looks at the target."""
        a, b, c = (Vector(p) for p in points[:3])
        if (b-a).cross(c-a).dot(Vector(target)-a) < 0:
            points = points[::-1]
            color = color if isinstance(color, str) else color[::-1]
        self.face(color, points)


def frame(spin, shift, *mats):
    for m in mats:
        m.spin, m.shift = spin, shift


class Site:
    """Collects what the player bumps into and stands on, z to the south."""
    def __init__(self, spin=0.):
        self.coll, self.plat, self.spin = [], [], spin

    def turn(self, x, y):
        c, s = cos(self.spin), sin(self.spin)
        return x*c-y*s, x*s+y*c

    def pts(self, points):
        return [[round(x, 2), round(-y, 2)] for x, y in (self.turn(*p) for p in points)]

    def block(self, points, h, low=None):
        self.coll.append({'pts': self.pts(points), 'h': round(h, 2), **({} if low is None else {'low': round(low, 2)})})

    def floor(self, points, h):
        self.plat.append({'pts': self.pts(points), 'h': round(h, 2)})

    def plane(self, points, f):
        """f = (height at the origin, slope to the east, slope to the north)."""
        e, n = self.turn(f[1], f[2])
        self.plat.append({'pts': self.pts(points), 'slope': [round(f[0], 3), round(-n, 4), 0, round(e, 4), 0]})

    def dump(self):
        print(json.dumps({'coll': self.coll, 'plat': self.plat}))


class Ground:
    """Coarse terrain, rows from north to south, relative to the origin."""
    def __init__(self, x0, z0, step, datum, rows):
        self.x0, self.z0, self.step = x0, z0, step
        self.rows = [[v-datum for v in map(float, r.split())] for r in rows.strip().splitlines()]

    def __call__(self, x, y):
        u, v = (x-self.x0)/self.step, (-y-self.z0)/self.step
        i = max(0, min(len(self.rows[0])-2, int(u)))
        j = max(0, min(len(self.rows)-2, int(v)))
        a, b = max(0, min(1, u-i)), max(0, min(1, v-j))
        r, s = self.rows[j], self.rows[j+1]
        return (r[i]*(1-a)+r[i+1]*a)*(1-b) + (s[i]*(1-a)+s[i+1]*a)*b


def plane_at(f, p):
    return f[0] + f[1]*p[0] + f[2]*p[1]


def masonry(mat, bay, f, lo, hi, holes=(), course=.52, stone=1.25, tones=GRANITE):
    """Coursed blocks on one straight face. Heights follow the plane f."""
    rows = {lo, hi} | {h for o in holes for h in o[2:4] if lo < h < hi}
    n = max(1, round((hi-lo)/course))
    for k in range(1, n):
        h = lo+(hi-lo)*k/n
        if all(abs(h-r) > course*.4 for r in rows):
            rows.add(h)
    rows = sorted(rows)
    for r, (a, b) in enumerate(zip(rows, rows[1:])):
        cuts = {0, bay.width} | {u for o in holes if o[2] < (a+b)/2 < o[3] for u in o[:2]}
        m = max(1, round(bay.width/stone))
        for k in range(m):
            u = (k+.5*(r % 2)+rng.uniform(-.14, .14))*bay.width/m
            if all(abs(u-c) > stone*.3 for c in cuts):
                cuts.add(u)
        cuts = sorted(cuts)
        for u, v in zip(cuts, cuts[1:]):
            if any(o[0] < (u+v)/2 < o[1] and o[2] < (a+b)/2 < o[3] for o in holes):
                continue
            c = rng.choice(tones)
            quad = []
            for x, h in ((u, a), (v, a), (v, b), (u, b)):
                p = bay.at(x, 0)
                quad.append((p[0], p[1], plane_at(f, p)+h))
            mat.face([shade(c, .72)]*2+[c]*2, quad)


def prism(mat, color, a, b, w, h, up=0, taper=1.):
    """A bar from a to b, w wide and h high, its axis on the lower edge."""
    a, b = Vector(a), Vector(b)
    t = (b-a).normalized()
    side = Vector((-t.y, t.x, 0))
    side = side.normalized() if side.length > 1e-6 else Vector((1, 0, 0))
    top = side.cross(t) if side.cross(t).z >= 0 else t.cross(side)
    ends = [[p+side*s*w/2*k+top*(up+v*h*k) for s, v in ((-1, 0), (1, 0), (1, 1), (-1, 1))]
            for p, k in ((a, 1), (b, taper))]
    mid = (a+b)/2+top*(up+h/2)
    p, q = ends
    for quad in [p, q]+[[p[i-1], p[i], q[i], q[i-1]] for i in range(4)]:
        c = sum(quad, Vector())/4
        mat.toward(color, [tuple(v) for v in quad], c+(c-mid))


def sweep(mat, color, path, w, h, up=0):
    for a, b in zip(path, path[1:]):
        prism(mat, color, a, b, w, h, up)


def post(mat, color, x, y, levels, n=10):
    for (z0, r0), (z1, r1) in zip(levels, levels[1:]):
        for i in range(n):
            a, b = 2*pi*i/n, 2*pi*(i+1)/n
            mat.face(color, [(x+r*cos(t), y+r*sin(t), z) for r, t, z in
                             ((r0, a, z0), (r0, b, z0), (r1, b, z1), (r1, a, z1))])
    z, r = levels[-1]
    mat.face(color, [(x+r*cos(2*pi*i/n), y+r*sin(2*pi*i/n), z) for i in range(n)])


def flight(mat, site, top, d, width, hi, lo, tread=.31, rise=.19):
    """Stone steps from the point top down along the unit direction d."""
    n = max(1, ceil((hi-lo)/rise-.01))
    rise, sx, sy = (hi-lo)/n, -d[1]*width/2, d[0]*width/2
    def at(t, s):
        return (top[0]+d[0]*t+sx*s, top[1]+d[1]*t+sy*s)
    for k in range(n):
        z, a, b = hi-rise*k, k*tread, (k+1)*tread
        c = rng.choice(GRANITE)
        core = (*at((a+b)/2, 0), z-1)
        base = lo-.7
        mat.face(shade(c, 1.05), [(*at(t, s), z) for t, s in ((a, -1), (b, -1), (b, 1), (a, 1))])
        mat.toward(shade(c, .8), [(*at(b, -1), z-rise), (*at(b, 1), z-rise), (*at(b, 1), z), (*at(b, -1), z)],
                   (*at(b+1, 0), z))
        for s in (-1, 1):
            mat.toward(shade(c, .85), [(*at(a, s), base), (*at(b, s), base), (*at(b, s), z), (*at(a, s), z)],
                       (*at((a+b)/2, 3*s), z))
    run = n*tread
    k = (hi-lo)/run
    quad = [at(-.05, -1), at(run, -1), at(run, 1), at(-.05, 1)]
    site.plane(quad, (hi+k*(top[0]*d[0]+top[1]*d[1]), -k*d[0], -k*d[1]))
    if hi-lo > 1.2:
        for i in range(3):
            a, b = run*i/4, run*(i+1)/4
            if hi-k*b > .05:
                site.block([at(a, -1), at(b, -1), at(b, 1), at(a, 1)], hi-k*b)
    return run


def ray(poly, c, t):
    """Distance from c to the outline in the direction t."""
    dx, dy, best = cos(t), sin(t), 0
    for (ax, ay), (bx, by) in zip(poly, poly[1:]+poly[:1]):
        ex, ey = bx-ax, by-ay
        det = dx*ey-dy*ex
        if abs(det) < 1e-9:
            continue
        s = ((ax-c[0])*ey-(ay-c[1])*ex)/det
        u = ((ax-c[0])*dy-(ay-c[1])*dx)/det
        if s > 0 and -1e-6 <= u <= 1+1e-6:
            best = max(best, s)
    return best


def dondae(stone, lamps, site, ground, f, outer, inner, c, n, marks, walk=3., wall=1.05, keep=(), cannon=None, every=1.8,
           tones=GRANITE, turf=None, brick=None, block=1.25):
    """A ring of stone with a walk on top, a parapet, gun chambers and a gate.

    marks maps an angle in degrees to 'gate', 'port' or 'stair'.
    keep lists the angles of sharp corners, every spaces the musket holes.
    turf greens the top of a broad rampart and leaves a stone coping on the court side.
    brick gives the parapet its own tones and thin courses.
    """
    angles = sorted({round(2*pi*i/n, 4) for i in range(n)})
    for k in keep:
        t = k % (2*pi)
        angles = [a for a in angles if abs(a-t) > pi/n]+[t]
    angles = sorted(angles)
    out = [(c[0]+ray(outer, c, t)*cos(t), c[1]+ray(outer, c, t)*sin(t)) for t in angles]
    inn = [(c[0]+ray(inner, c, t)*cos(t), c[1]+ray(inner, c, t)*sin(t)) for t in angles]
    use = {}
    for deg, kind in marks.items():
        t = deg*pi/180 % (2*pi)
        i = max((k for k, a in enumerate(angles) if a <= t), default=len(angles)-1)
        use[i] = kind
    low = min(ground(*p)-plane_at(f, p) for p in out)
    m = len(angles)
    # Courtyard of trodden decomposed granite with a worn grass edge.
    for i in range(m):
        a, b = inn[i], inn[(i+1) % m]
        mid = [((p[0]*2+c[0])/3, (p[1]*2+c[1])/3) for p in (a, b)]
        for color, pts in (((['a08f6e']*3), [c, *mid]), (['a08f6e', '76804f', '76804f', 'a08f6e'], [mid[0], a, b, mid[1]])):
            stone.face(color, [(*p, plane_at(f, p)) for p in pts])
    site.plane(inn, f)
    for i in range(m):
        j, kind = (i+1) % m, use.get(i)
        a, b, p, q = out[i], out[j], inn[i], inn[j]
        o, w = Bay(a, b), Bay(q, p)
        mid = Vector(((a[0]+b[0]+p[0]+q[0])/4, (a[1]+b[1]+p[1]+q[1])/4))
        fm = plane_at(f, mid)
        lo = min(ground(*a)-plane_at(f, a), ground(*b)-plane_at(f, b), -.3)-.6
        ho = hi = ()
        if kind == 'gate':
            ho = [(o.width/2-1.05, o.width/2+1.05, 0, 2.35)]
            hi = [(w.width/2-1.05, w.width/2+1.05, 0, 2.35)]
        elif kind == 'port':
            ho = [(o.width/2-.42, o.width/2+.42, .62, 1.3)]
            hi = [(w.width/2-.85, w.width/2+.85, 0, 1.75)]
        masonry(stone, o, f, lo, walk, ho, stone=block, tones=tones)
        masonry(stone, w, f, -.3, walk, hi, stone=block, tones=tones[:5])
        if ho:
            s, t = ho[0], hi[0]
            def corner(bay, u, h):
                e = bay.at(u, 0)
                return (e[0], e[1], plane_at(f, e)+h)
            A = [corner(o, u, h) for u, h in ((s[0], s[2]), (s[1], s[2]), (s[1], s[3]), (s[0], s[3]))]
            B = [corner(w, u, h) for u, h in ((t[1], t[2]), (t[0], t[2]), (t[0], t[3]), (t[1], t[3]))]
            centre = sum(map(Vector, A+B), Vector())/8
            for k in range(4):
                stone.toward(['5b5850', '5b5850', '8b867a', '8b867a'], [A[k-1], A[k], B[k], B[k-1]], centre)
            # One long lintel over each opening.
            for bay, (u, v, _, h) in ((o, s), (w, t)):
                e, g = corner(bay, u-.35, h), corner(bay, v+.35, h)
                n2 = bay.out*.05
                prism(stone, 'b9b2a3', (e[0]+n2.x, e[1]+n2.y, e[2]), (g[0]+n2.x, g[1]+n2.y, g[2]), .34, .42)
        # The walk and the parapet in short runs with musket loops.
        th = .5
        e, g = [(x+(X-x)*th/hypot(X-x, Y-y), y+(Y-y)*th/hypot(X-x, Y-y)) for (x, y), (X, Y) in ((a, p), (b, q))]
        up = lambda s, h: (s[0], s[1], plane_at(f, s)+walk+h)
        if turf:
            def rim(s, t, w):
                l = hypot(t[0]-s[0], t[1]-s[1])
                return s[0]+(t[0]-s[0])*w/l, s[1]+(t[1]-s[1])*w/l
            E, G = rim(p, a, 1.5), rim(q, b, 1.5)
            m0, m1 = [((v[0]+w[0])/2, (v[1]+w[1])/2) for v, w in ((e, E), (g, G))]
            stone.face([turf[0], turf[0], turf[1], turf[1]], [up(e, 0), up(g, 0), up(m1, -.12), up(m0, -.12)])
            stone.face([turf[1], turf[1], turf[0], turf[0]], [up(m0, -.12), up(m1, -.12), up(G, 0), up(E, 0)])
            stone.face(shade('c3b79d', rng.uniform(.93, 1.05)), [up(E, .03), up(G, .03), up(q, .03), up(p, .03)])
        else:
            stone.face(['8c8a72', '8c8a72', '9a9280', '9a9280'], [up(e, 0), up(g, 0), up(q, 0), up(p, 0)])
        runs = max(1, round(o.width/every))
        back = Bay(g, e)
        for k in range(runs):
            u, v = k/runs, (k+1)/runs
            F = [Vector(a).lerp(Vector(b), t) for t in (u, v)]
            K = [Vector(e).lerp(Vector(g), t) for t in (u, v)]
            gap = (F[1]-F[0]).normalized()*.05
            F, K = [F[0]+gap, F[1]-gap], [K[0]+gap, K[1]-gap]
            tone = rng.choice(brick or ['a8a294', '9b9588', 'b1ab9d', '928d82'])
            stone.face([shade(tone, .75)]*2+[tone]*2, [up(F[0], 0), up(F[1], 0), up(F[1], wall), up(F[0], wall)])
            stone.face([shade(tone, .75)]*2+[tone]*2, [up(K[1], 0), up(K[0], 0), up(K[0], wall), up(K[1], wall)])
            if brick:
                # A dark joint marks the thin courses of the outer face.
                n3 = o.out*.012
                for h in (wall*.5,):
                    v0, v1 = F[0]+Vector((n3.x, n3.y)), F[1]+Vector((n3.x, n3.y))
                    stone.face(shade(tone, .62), [up(v0, h), up(v1, h), up(v1, h+.045), up(v0, h+.045)])
            for s, t in ((F[0], K[0]), (K[1], F[1])):
                stone.face('6a665e', [up(t, 0), up(s, 0), up(s, wall), up(t, wall)])
            stone.face('c0baac', [up(F[0], wall), up(F[1], wall), up(K[1], wall), up(K[0], wall)])
            for bay, x in ((o, (u+v)/2*o.width), (back, (1-(u+v)/2)*back.width)):
                loop = [bay.at(x+s, 0, .012) for s in (-.13, .13)]
                stone.face('26251f', [up(loop[0], .42), up(loop[1], .42), up(loop[1], .7), up(loop[0], .7)])
        # Collision and walks.
        site.plane([a, b, q, p], (f[0]+walk, f[1], f[2]))
        site.block([a, b, g, e], fm+walk+wall)
        if kind == 'gate':
            def cut(s, t):
                return [Vector(a).lerp(Vector(b), s), Vector(a).lerp(Vector(b), t), Vector(p).lerp(Vector(q), t), Vector(p).lerp(Vector(q), s)]
            s, t = .5-1.1/w.width, .5+1.1/w.width
            site.coll.pop()
            site.block(cut(0, s), fm+walk)
            site.block(cut(t, 1), fm+walk)
            site.block([a, b, g, e], fm+walk+wall, fm+2.4)
            site.block(cut(s, t), fm+walk, fm+2.4)
            passage = cut(s, t)
            site.plane(passage, f)
            d = o.out
            door = (Vector(a)+Vector(b))/2
            hi_, far = plane_at(f, door), door+d*1.2
            drop = ground(*far)-.05
            for lamp in (-1.45, 1.45):
                e2 = o.at(o.width/2+lamp, 0, .16)
                lamps.box('ffdca0', e2[0], e2[1], .2, .2, hi_+1.75, hi_+2.05)
            if hi_-drop > .1:
                flight(stone, site, door, d, 2.6, hi_, drop)
        else:
            site.block([a, b, q, p], fm+walk)
        if kind == 'stair':
            top = (Vector(p)+Vector(q))/2
            d = w.out
            foot = top+d*4.6
            flight(stone, site, top, d, 1.8, plane_at(f, top)+walk, plane_at(f, foot)-.02, .29)
        if kind == 'port' and cannon:
            gun(cannon, (Vector(p)+Vector(q))/2+w.out*1.25, -w.out, plane_at(f, (Vector(p)+Vector(q))/2))


def gun(mat, at, d, z, size=1.):
    """A muzzle loader on a low timber carriage, pointing along d."""
    d, s = Vector(d), size
    side = Vector((-d.y, d.x))
    at = Vector(at)
    def p(t, u, h):
        q = at+d*t*s+side*u*s
        return (q.x, q.y, z+h*s)
    for u in (-.27, .27):
        prism(mat, '5a4130', p(-.75, u, .2), p(.55, u, .2), .12*s, .34*s)
        for t in (-.5, .35):
            q, r = p(t, u*1.32, .19), p(t, u*1.7, .19)
            n = 10
            for k in range(n):
                a, b = 2*pi*k/n, 2*pi*(k+1)/n
                rim = [Vector((d.x*cos(v), d.y*cos(v), sin(v)))*.19*s for v in (a, b)]
                mat.toward('3a2c22', [q, tuple(Vector(q)+rim[0]), tuple(Vector(q)+rim[1])], tuple(Vector(q)*2-Vector(r)))
                mat.toward('4b382a', [r, tuple(Vector(r)+rim[0]), tuple(Vector(r)+rim[1])], tuple(Vector(r)*2-Vector(q)))
                mat.toward('2f261f', [tuple(Vector(e)+v) for e, v in ((q, rim[0]), (r, rim[0]), (r, rim[1]), (q, rim[1]))],
                           tuple(Vector(q)+(rim[0]+rim[1])*3))
    # Barrel rings from the breech to the muzzle.
    n, prev = 10, None
    axis = Vector((d.x, d.y, .06)).normalized()
    lift = Vector((-d.x*.06, -d.y*.06, 1))
    for t, r in ((-.95, .05), (-.93, .17), (-.6, .19), (-.58, .165), (.1, .145), (.12, .165), (.2, .165), (.22, .135), (1.0, .11), (1.02, .14), (1.12, .14), (1.12, .06), (.9, .055)):
        c = Vector(p(0, 0, .66))+axis*t*s
        ring = [c+(Vector((side.x, side.y, 0))*cos(2*pi*k/n)+lift*sin(2*pi*k/n))*r*s for k in range(n)]
        if prev:
            for k in range(n):
                mat.face('2b2f30', [tuple(prev[k-1]), tuple(prev[k]), tuple(ring[k]), tuple(ring[k-1])][::-1])
        prev = ring


def tree(mat, x, y, z, h, lean, pads, bark, leaf, seed):
    """A bent trunk with a few flat clouds of needles or leaves."""
    r = Random(seed)
    path = [Vector((x+lean[0]*t**1.6+.25*sin(5*t), y+lean[1]*t**1.6, z-.5+(h+.5)*t)) for t in (0, .2, .4, .6, .8, .97)]
    for k, (a, b) in enumerate(zip(path, path[1:])):
        prism(mat, bark, a, b, .5*(1-k*.15)*h/11, .5*(1-k*.15)*h/11, -.2, .85)
    for t, dx, dy, w in pads:
        root = path[min(4, int(t*5))]
        c = Vector((x+lean[0]*t+dx, y+lean[1]*t+dy, z+h*t+.4))
        prism(mat, bark, root, c, .14, .14, 0, .5)
        n, rings = 9, []
        for hh, k in ((-.2, .5), (0, 1.), (.24, .75), (.4, .3)):
            rings.append([c+Vector((cos(2*pi*i/n)*w*k*r.uniform(.86, 1.14), sin(2*pi*i/n)*w*k*r.uniform(.86, 1.14), hh*w)) for i in range(n)])
        for q, (lo, hi) in enumerate(zip(rings, rings[1:])):
            for i in range(n):
                tone = shade(leaf, r.uniform(.8, 1.05)*(.7+.2*q))
                mat.face(tone, [tuple(v) for v in (lo[i-1], lo[i], hi[i], hi[i-1])])
        mat.face(shade(leaf, 1.15), [tuple(v) for v in rings[-1]])
        mat.face(shade(leaf, .45), [tuple(v) for v in rings[0]][::-1])


def shelter(mat, site, x, y, z, spin, size=(2.1, 1.6), post_h=2.5, rise=1.43):
    """Small tiled roof on four posts over one gun."""
    keep = mat.spin, mat.shift
    frame(spin, (x, y, z), mat)
    a, b = size
    mat.box('a29c8e', 0, 0, 2*a+1, 2*b+1, -1.2, .16)
    for u in (-a, a):
        for v in (-b, b):
            post(mat, OXIDE, u, v, [(.16, .13), (post_h, .12)], 8)
            c, s = cos(spin), sin(spin)
            site.block(rect(x+u*c-v*s, y+u*s+v*c, .3, .3), z+post_h)
    for v in (-b, b):
        prism(mat, JADE, (-a-.3, v, post_h-.22), (a+.3, v, post_h-.22), .18, .26)
    for u in (-a, a):
        prism(mat, JADE, (u, -b-.3, post_h-.22), (u, b+.3, post_h-.22), .18, .26)
    gun(mat, (0, 0), (1, 0), .16, 1.35)
    Roof(a+1.15, b+1.15, a*.7, .45, post_h+.12, post_h+.12+rise, .3, .2).build(mat, (a, b, post_h+.05), .42, .6, ridge_h=.3)
    frame(*keep, mat)


class Roof:
    """Hip and gable tiled roof with lifted corners, centred on the frame."""
    def __init__(self, hw, hd, g, tg, eave, ridge, lift, flare=.35, curve=1.45):
        self.__dict__.update(hw=hw, hd=hd, g=g, tg=tg, eave=eave, ridge=ridge, lift=lift, flare=flare, curve=curve)

    def half(self, t):
        return self.g+(self.hw-self.g)*max(0, t-self.tg)/(1-self.tg)

    def z(self, s, t):
        low = max(0, t-self.tg)/(1-self.tg)
        return self.eave+(self.ridge-self.eave)*(1-t)**self.curve+self.lift*abs(s)**3.2*low**1.6

    def front(self, s, t, sign=1):
        """s runs along the eave, t from the ridge down to the eave."""
        k = self.flare*abs(s)**3*max(0, t-self.tg)/(1-self.tg)
        return (s*(self.half(t)+k), -sign*(t*self.hd+k), self.z(s, t))

    def side(self, s, t, sign=1):
        k = self.flare*abs(s)**3*max(0, t-self.tg)/(1-self.tg)
        return (sign*(self.half(t)+k), s*(t*self.hd+k), self.z(s, t))

    def build(self, mat, wall, spacing=.45, rafters=.6, gable=OXIDE, ridge_h=.5):
        ts = [self.tg*k/3 for k in range(3)]+[self.tg+(1-self.tg)*k/5 for k in range(6)]
        up = lambda p, h: (p[0], p[1], p[2]+h)
        for surface, tt, half, reach in ((self.front, ts, self.half, self.hw), (self.side, ts[3:], lambda t: t*self.hd, self.hd)):
            n = round(2*reach/spacing)
            for sign in (1, -1):
                sky = (0, 0, 99)
                S = [-1+k/5 for k in range(11)]
                for a, b in zip(tt, tt[1:]):
                    for s, r in zip(S, S[1:]):
                        mat.toward(shade(TILE, .72), [surface(s, a, sign), surface(r, a, sign), surface(r, b, sign), surface(s, b, sign)], sky)
                # Round cover tiles, each row straight down the slope.
                for k in range(n+1):
                    x = -reach+.12+(2*reach-.24)*k/n
                    row = [t for t in tt if half(t) >= abs(x)]
                    if len(row) < 2:
                        continue
                    if row[0] > tt[0]:
                        # Start on the hip.
                        lo, hi = tt[tt.index(row[0])-1], row[0]
                        for _ in range(12):
                            m = (lo+hi)/2
                            lo, hi = (m, hi) if half(m) < abs(x) else (lo, m)
                        row = [hi]+row if row[0]-hi > .02 else row
                    pts = [surface(max(-1, min(1, x/half(t))), t, sign) for t in row]
                    along = Vector(surface(.1, 1, sign))-Vector(surface(-.1, 1, sign))
                    along = along.normalized()*.085
                    c = shade(TILE, rng.uniform(.95, 1.3))
                    for p, q in zip(pts, pts[1:]):
                        crest = [up(p, .1), up(q, .1)]
                        for m in (-1, 1):
                            e = [(v[0]+m*along.x, v[1]+m*along.y, v[2]) for v in (p, q)]
                            mat.toward([shade(c, .7)]*2+[c]*2, [e[0], e[1], crest[1], crest[0]], sky)
                    p = pts[-1]
                    out = (p[0]*3, p[1]*3, p[2])
                    mat.toward('8b8a80', [(p[0]-along.x, p[1]-along.y, p[2]-.06), (p[0]+along.x, p[1]+along.y, p[2]-.06),
                                          (p[0]+along.x, p[1]+along.y, p[2]+.05), up(p, .12), (p[0]-along.x, p[1]-along.y, p[2]+.05)], out)
                # Eave edge, boarding and two tiers of painted rafters.
                wx, wd, wz = wall
                half_wall = wx if surface == self.front else wd
                other = wd if surface == self.front else wx
                def foot(s):
                    return (s*half_wall, -sign*other, wz) if surface == self.front else (sign*other, s*half_wall, wz)
                for s, r in zip(S, S[1:]):
                    e, g = surface(s, 1, sign), surface(r, 1, sign)
                    far = (e[0]*3, e[1]*3, e[2])
                    mat.toward('7a766c', [e, g, up(g, -.1), up(e, -.1)], far)
                    mat.toward(OXIDE, [up(e, -.1), up(g, -.1), up(g, -.22), up(e, -.22)], far)
                    mat.toward(['6a3a2c', '6a3a2c', '432a22', '432a22'], [up(e, -.22), up(g, -.22), foot(r), foot(s)], (0, 0, -99))
                m = round(2*reach/rafters)
                for k in range(m+1):
                    s = (-1+2*k/m)*.985
                    e, a = Vector(up(surface(s, 1, sign), -.36)), Vector(foot(s))
                    prism(mat, JADE, a.lerp(e, .55)-Vector((0, 0, .02)), a.lerp(e, .97), .1, .1)
                    prism(mat, '8c4a37', a-Vector((0, 0, .06)), a.lerp(e, .68)-Vector((0, 0, .11)), .13, .13)
        # Gables, set back under the verge.
        for sign in (-1, 1):
            x = sign*(self.g-.28)
            hy = self.tg*self.hd
            cols = 8
            for k in range(cols):
                a, b = -hy+2*hy*k/cols, -hy+2*hy*(k+1)/cols
                top = [self.z(0, abs(v)/self.hd)-.05 for v in (a, b)]
                base = self.z(0, self.tg)-.05
                mat.toward(shade(gable, rng.uniform(.8, 1.05)), [(x, a, base), (x, b, base), (x, b, top[1]), (x, a, top[0])], (x*9, 0, base))
            for m in (-1, 1):
                line = [(sign*(self.g-.05), m*t*self.hd, self.z(0, t)) for t in ts[:4]]
                sweep(mat, shade(gable, .8), [up(p, -.32) for p in line], .1, .34)
                sweep(mat, PLASTER, [(sign*(self.g-.22), y, z) for _, y, z in line], .3, .3)
                sweep(mat, TILE, [(sign*(self.g-.22), y, z+.3) for _, y, z in line], .36, .1)
                hip = [self.front(m*1., self.tg+(1-self.tg)*k/5*.97, sign) for k in range(6)]
                sweep(mat, PLASTER, hip, .26, .26)
                sweep(mat, TILE, [up(p, .26) for p in hip], .32, .1)
        k = [-1+j/4 for j in range(9)]
        line = [(s*self.g, 0, self.ridge-.05+.22*abs(s)**2.4) for s in k]
        sweep(mat, PLASTER, line, .34, ridge_h*.7)
        sweep(mat, TILE, [up(p, ridge_h*.7) for p in line], .42, .12)
        for s in (-1, 1):
            mat.box('565a5b', s*self.g, 0, .3, .5, self.ridge, self.ridge+.22+ridge_h+.2)


def save(name, site, *mats):
    if '--site' in sys.argv:
        return site.dump()
    for m in mats:
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(HEROES/f'{name}.glb'), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)


def start(glow=(.8, .52, .24)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    return (Mat('Granite and timber', .86, .0), Mat('Roof tile and paint', .72, .02),
            Mat('Lantern glow', .5, .0, glow))


# Mapped points are x east, z south of the old position; the origin moved here.
CX, CZ = -28, -6
def local(points):
    return [(x-CX, CZ-z) for x, z in points]


OUTER = local([(-44.5, -24.9), (-46.1, -20.2), (-49.7, 1.9), (-26.3, 8), (-21.8, 10.5), (-15.2, 9.6), (-12, .9), (-10.6, -6.6), (-10, -13.9),
               (-10.4, -19.1), (-11.5, -26.1), (-13.4, -32.2), (-15.5, -36), (-18.7, -39), (-22.3, -40.3), (-26.9, -40.9),
               (-31.6, -39.9), (-36.1, -36.8), (-41.4, -30.7)])[::-1]
# Wall head round the sunk court, read from the picture. The last points close the south side.
INNER = [(8.2, -6.7), (10.3, 0), (10.9, 9), (9.4, 15.8), (7, 22), (5.2, 24.4), (-1.1, 20), (-6.2, 12.9), (-9.1, 5.6), (-10.4, -2.6)]
GROUND = Ground(-55-CX, -45-CZ, 10, 24.53, '''
17.1 17.6 17.9 17.8 17.2 15.6 14.7
19.6 20.2 20.5 20.3 19.8 18.8 17.3
21.7 22.0 22.3 22.5 22.3 21.2 19.3
22.9 22.9 23.4 24.1 24.3 23.3 21.2
23.0 23.1 23.8 24.8 25.5 24.9 23.2
23.5 23.9 24.7 25.6 26.3 26.0 24.7
24.0 24.7 25.4 26.0 26.6 26.6 25.9
24.0 24.8 25.5 26.1 26.7 27.0 26.6
24.0 25.2 26.0 26.5 26.9 27.2 27.2''')
FLOOR = (.23, .061, -.079)


def anhaeru(stone, wood, lamps, site):
    """Arched stone base with a three by two bay pavilion on top."""
    W, D, H, R, SPRING = 15.9, 9.4, 4.7, 1.65, 2.05
    spin, shift = atan2(-13.6, 8.2), (-14.3-CX, CZ-20.2, 2.27)
    frame(spin, shift, stone, wood, lamps)
    level = (0, 0, 0)
    def world(points):
        c, s = cos(spin), sin(spin)
        return [(x*c-y*s+shift[0], x*s+y*c+shift[1]) for x, y in points]
    n, ring = 12, .52
    def edge(h, r):
        return r if h <= SPRING else (max(0, r*r-(h-SPRING)**2))**.5
    for sign in (1, -1):
        face = Bay((-W/2*sign, -D/2*sign), (W/2*sign, -D/2*sign))
        rows = [-1.6+.63*k for k in range(int((H+1.6)/.63)+1)]
        rows[-2] = SPRING+R+ring-.08  # one course ends on the crown of the arch
        for r, (a, b) in enumerate(zip(rows, rows[1:])):
            for side in (-1, 1):
                ends = [edge(h, R+ring-.08) for h in (a, b)]
                m = 5
                for k in range(m):
                    u, v = k/m, (k+1)/m
                    if k and k % 2 == r % 2:
                        u -= .04
                        v += .02
                    x = [ends[0]+(W/2-ends[0])*min(1, u), ends[0]+(W/2-ends[0])*min(1, v), ends[1]+(W/2-ends[1])*min(1, v), ends[1]+(W/2-ends[1])*min(1, u)]
                    c = rng.choice(GATE)
                    quad = [face.at(W/2+side*t, h) for t, h in zip(x, (a, a, b, b))]
                    stone.toward([shade(c, .72)]*2+[c]*2, quad, face.at(W/2, 1, 9))
        # Wedge stones of the arch, slightly proud.
        arch = [(R, -1.4), (R, SPRING*.5)]+[(R*cos(pi*k/n), SPRING+R*sin(pi*k/n)) for k in range(n+1)]+[(-R, SPRING*.5), (-R, -1.4)]
        q = (R+ring)/R
        outer = [(R+ring, -1.4), (R+ring, SPRING*.5)]+[(x*q, SPRING+(h-SPRING)*q) for x, h in arch[2:-2]]+[(-R-ring, SPRING*.5), (-R-ring, -1.4)]
        for k in range(len(arch)-1):
            c = shade('cfc1a2', .9+.14*(k % 2))
            quad = [face.at(W/2+x, h, .06) for x, h in (outer[k], outer[k+1], arch[k+1], arch[k])]
            stone.toward(c, quad, face.at(W/2, 1, 9))
            rim = [face.at(W/2+x, h, d) for (x, h), d in ((outer[k], .06), (outer[k+1], .06), (outer[k+1], -.02), (outer[k], -.02))]
            stone.toward(shade(c, .7), rim, face.at(W/2, 40, .02))
        if sign == 1:
            for k in range(len(arch)-1):
                a, b = arch[k], arch[k+1]
                for j in range(5):
                    y0, y1 = -D/2-.06+(D+.12)*j/5, -D/2-.06+(D+.12)*(j+1)/5
                    c = shade(rng.choice(GRANITE), .72)
                    stone.toward(c, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], (0, (y0+y1)/2, 1.4))
    for sign in (1, -1):
        masonry(stone, Bay((sign*W/2, -sign*D/2), (sign*W/2, sign*D/2)), level, -2, H, course=.63, tones=GATE)
    # Paved way through the arch, and an apron on each side.
    for k in range(9):
        y0, y1 = -D/2-1.8+(D+3.6)*k/9, -D/2-1.8+(D+3.6)*(k+1)/9
        for s in (-1, 1):
            stone.face(shade(rng.choice(GRANITE), .85), [(min(0, s*R), y0, .02), (max(0, s*R), y0, .02), (max(0, s*R), y1, .02), (min(0, s*R), y1, .02)])
    for s in (-1, 1):
        stone.toward('7d776b', [(-R, s*(D/2+1.8), .02), (R, s*(D/2+1.8), .02), (R, s*(D/2+1.8), -1.5), (-R, s*(D/2+1.8), -1.5)], (0, s*99, 0))
        for t in (-1, 1):
            stone.toward('7d776b', [(t*R, s*D/2, .02), (t*R, s*(D/2+1.8), .02), (t*R, s*(D/2+1.8), -1.5), (t*R, s*D/2, -1.5)], (t*99, 0, 0))
    way = world([(-R, -D/2-1.8), (R, -D/2-1.8), (R, D/2+1.8), (-R, D/2+1.8)])
    site.floor(way, shift[2]+.02)
    for s in (-1, 1):
        site.block(world([(s*R, -D/2), (s*W/2, -D/2), (s*W/2, D/2), (s*R, D/2)][::s]), shift[2]+H)
    site.block(world([(-R, -D/2), (R, -D/2), (R, D/2), (-R, D/2)]), shift[2]+H, shift[2]+2.9)
    # Terrace slab and a tile capped parapet, open where the stair arrives.
    stone.face('9b9484', [(*p, H) for p in rect(0, 0, W, D)])
    site.floor(world(rect(0, 0, W, D)), shift[2]+H)
    for x0, y0, x1, y1 in ((-W/2+.3, -D/2+.28, W/2-.3, -D/2+.28), (-W/2+.3, D/2-.28, W/2-.3, D/2-.28),
                           (-W/2+.28, -D/2, -W/2+.28, D/2), (W/2-.28, -D/2+2.8, W/2-.28, D/2)):
        L = hypot(x1-x0, y1-y0)
        m = round(L/1.6)
        for k in range(m):
            a, b = [(x0+(x1-x0)*t, y0+(y1-y0)*t) for t in ((k+.03)/m, (k+.97)/m)]
            c = rng.choice(BRICK)
            prism(stone, c, (*a, H), (*b, H), .5, .95)
            prism(stone, TILE, (*a, H+.95), (*b, H+.95), .66, .14)
            mid = Vector(((a[0]+b[0])/2, (a[1]+b[1])/2, H+.45))
            prism(stone, '24231f', mid-Vector((.02 if y0 == y1 else 0, .02 if x0 == x1 else 0, 0))*7, mid+Vector((.02 if y0 == y1 else 0, .02 if x0 == x1 else 0, 0))*7, .52, .26)
        t = Vector((x1-x0, y1-y0)).normalized()
        nrm = Vector((-t.y, t.x))*.25
        a, b = Vector((x0, y0)), Vector((x1, y1))
        site.block(world([a-nrm, b-nrm, b+nrm, a+nrm]), shift[2]+H+1.05, shift[2]+H-.3)
    front_stair(stone, wood, site, W, D, H, spin, shift)
    pavilion(wood, lamps, site, world, H, shift[2])
    frame(0, (0, 0, 0), stone, wood, lamps)


def front_stair(stone, wood, site, W, D, H, spin, shift):
    """Broad steps that run down from the south end of the terrace, flush with the front."""
    def world(points):
        c, s = cos(spin), sin(spin)
        return [(x*c-y*s+shift[0], x*s+y*c+shift[1]) for x, y in points]
    width, n, tread = 2.7, 22, .32
    y0, y1, x0 = -D/2, -D/2+width, W/2
    for k in range(n):
        z, x = H-H/n*(k+1), x0+tread*k
        c = rng.choice(GATE)
        a, b = (x, y0+.42), (x+tread, y1-.42)
        stone.face(shade(c, 1.08), [(a[0], a[1], z), (b[0], a[1], z), (b[0], b[1], z), (a[0], b[1], z)])
        stone.face(shade(c, .72), [(x, a[1], z), (x, b[1], z), (x, b[1], z+H/n), (x, a[1], z+H/n)])
    foot = x0+tread*n
    # Side walls under a sloping stone rail, large blocks as on the gate.
    for y, out in ((y0, -1), (y0+.42, 1), (y1-.42, -1), (y1, 1)):
        m, rows = 6, 5
        for i in range(m):
            for j in range(rows):
                u, v = [x0+(foot-x0)*t/m for t in (i, i+1)]
                top = [H*(1-(q-x0)/(foot-x0))+.72 for q in (u, v)]
                lo = -2.2
                q = [(u, y, lo+(top[0]-lo)*j/rows), (v, y, lo+(top[1]-lo)*j/rows), (v, y, lo+(top[1]-lo)*(j+1)/rows), (u, y, lo+(top[0]-lo)*(j+1)/rows)]
                if abs(y) != D/2 and y != y1 and j < rows-1:
                    continue
                c = rng.choice(GATE)
                stone.toward([shade(c, .85)]*2+[c]*2, q, (u, y+out*9, 0))
    for y in (y0+.21, y1-.21):
        prism(stone, 'cdbf9f', (x0-.1, y, H+.72), (foot, y, .72), .56, .16)
        stone.box('c4b594', foot+.2, y, .5, .56, -2.2, .95)
    quad = world([(x0, y0), (foot, y0), (foot, y1), (x0, y1)])
    d, k = world([(1, 0)])[0], H/(foot-x0)
    d = (d[0]-shift[0], d[1]-shift[1])
    p = world([(x0, y0)])[0]
    site.plane(quad, (shift[2]+H+k*(p[0]*d[0]+p[1]*d[1]), -k*d[0], -k*d[1]))
    for j in range(3):
        a, b = x0+(foot-x0)*j/4, x0+(foot-x0)*(j+1)/4
        site.block(world([(a, y0), (b, y0), (b, y1), (a, y1)]), shift[2]+H*(3-j)/4)
    for y in (y0+.21, y1-.21):
        for j in range(4):
            a, b = x0+(foot-x0)*j/4, x0+(foot-x0)*(j+1)/4
            site.block(world([(a, y-.25), (b, y-.25), (b, y+.25), (a, y+.25)]), shift[2]+H*(4-j)/4+.8, shift[2]+H*(3-j)/4-.4)
    # Small red gate at the head of the steps.
    x = W/2-.3
    for y in (y0+.35, y1-.35):
        post(wood, '9a3b2b', x, y, [(H, .13), (H+2.25, .12)], 8)
        site.block(world(rect(x, y, .3, .3)), shift[2]+H+2.3, shift[2]+H-.2)
    prism(wood, '9a3b2b', (x, y0+.1, H+2.1), (x, y1-.1, H+2.1), .2, .25)
    prism(wood, JADE, (x, y0, H+2.35), (x, y1, H+2.35), .3, .22)
    for s in (-1, 1):
        for i in range(8):
            a, b = y0-.45+(width+.9)*i/8, y0-.45+(width+.9)*(i+1)/8
            c = shade(TILE, 1.25 if i % 2 else .85)
            wood.toward(c, [(x, a, H+3.2), (x, b, H+3.2), (x+s*1.05, b, H+2.55), (x+s*1.05, a, H+2.55)], (x, a, 99))
        wood.toward('6a3a2c', [(x, y0-.45, H+3.1), (x, y1+.45, H+3.1), (x+s*1.05, y1+.45, H+2.45), (x+s*1.05, y0-.45, H+2.45)], (x, 0, -99))
        wood.toward('7a766c', [(x+s*1.05, y0-.45, H+2.45), (x+s*1.05, y1+.45, H+2.45), (x+s*1.05, y1+.45, H+2.57), (x+s*1.05, y0-.45, H+2.57)], (x+s*9, 0, H+2.5))
    prism(wood, TILE, (x, y0-.5, H+3.12), (x, y1+.5, H+3.12), .3, .26)
    for y, s in ((y0-.4, -1), (y1+.4, 1)):
        wood.toward('9a3b2b', [(x-.95, y, H+2.5), (x+.95, y, H+2.5), (x, y, H+3.15)], (x, s*99, H))


def pavilion(wood, lamps, site, world, H, lift):
    xs, ys, P = (-4.7, -1.7, 1.7, 4.7), (-2.6, 0, 2.6), 2.85
    for x in xs:
        for y in ys:
            if y == 0 and abs(x) < 2:
                continue
            wood.box('a8a192', x, y, .62, .62, H, H+.16)
            post(wood, OXIDE, x, y, [(H+.16, .19), (H+P, .165)])
            site.block(world(rect(x, y, .4, .4)), lift+H+P, lift+H-.3)
            for h, w in ((P-.05, .5), (P+.14, .85)):
                wood.box(JADE, x, y, w, .2, H+h, H+h+.17)
                wood.box(OCHRE if h > P else JADE, x, y, .2, w, H+h, H+h+.17)
    for y in (-2.6, 2.6):
        prism(wood, OXIDE, (-4.7, y, H+P-.42), (4.7, y, H+P-.42), .2, .3)
        prism(wood, JADE, (-5, y, H+P+.3), (5, y, H+P+.3), .24, .3)
        for a, b in zip(xs, xs[1:]):
            prism(wood, OCHRE, (a+.2, y, H+P-.07), (b-.2, y, H+P-.07), .08, .3)
            wood.box(JADE, (a+b)/2, y, .3, .3, H+P-.1, H+P+.3)
    for x in (-4.7, 4.7):
        prism(wood, OXIDE, (x, -2.6, H+P-.42), (x, 2.6, H+P-.42), .2, .3)
        prism(wood, JADE, (x, -2.9, H+P+.3), (x, 2.9, H+P+.3), .24, .3)
    for x in xs[1:3]:
        prism(wood, OXIDE, (x, -2.6, H+P-.05), (x, 2.6, H+P-.05), .3, .36)
    wood.face('55382b', [(*p, H+P+.62) for p in rect(0, 0, 9.4, 5.2)][::-1])
    # Painted plank walls close the pavilion. Each bay has a sill, doors and a panel frieze.
    def bay(a, b, out):
        w = Bay(a, b)
        n = max(3, round(w.width/.62))
        q = lambda u, v, lo, hi, d: [w.at(u, H+lo, d), w.at(v, H+lo, d), w.at(v, H+hi, d), w.at(u, H+hi, d)]
        red = '9c3426'
        for i in range(n):
            u, v = w.width*(i+.1)/n, w.width*(i+.9)/n
            pair = ('b08a3c', '5f8f63')
            for lo, hi, c in ((.1, .68, pair[i % 2]), (.84, P-.78, shade(red, .78)), (P-.62, P-.1, pair[1-i % 2])):
                wood.toward(c, q(u, v, lo, hi, 0), out)
            wood.toward(red, q(max(0, u-w.width*.2/n), u, .1, P-.1, .01), out)
        for lo, hi in ((.66, .86), (P-.8, P-.6)):
            wood.toward(JADE, q(0, w.width, lo, hi, .03), out)
    for y in (-2.6, 2.6):
        for a, b in zip(xs, xs[1:]):
            bay((a, y), (b, y), ((a+b)/2, y*99, H))
    for x in (-4.7, 4.7):
        for a, b in zip(ys, ys[1:]):
            bay((x, a), (x, b), (x*99, (a+b)/2, H))
    site.block(world(rect(0, 0, 9.4, 5.2)), lift+H+P, lift+H-.3)
    # A blank name board under the eave on both sides.
    for s in (-1, 1):
        wood.box('1f4650', 0, s*2.9, 1.9, .1, H+P-.35, H+P+.35)
        for x in (-3.2, 3.2):
            lamps.box('ffd99a', x, s*2.3, .3, .3, H+P-.72, H+P-.3)
    Roof(6.75, 4.6, 4.5, .5, H+P+.62, H+P+3.4, .62).build(wood, (4.8, 2.7, H+P+.6), .54)


def court(stone, wood, site):
    """Paved paths of the sunk court and the plinth with three guns of different size."""
    def flat(points, color, up):
        stone.toward(color, [(*p, plane_at(FLOOR, p)+up) for p in points], (0, 0, 99))
    def path(line, w):
        for a, b in zip(line, line[1:]):
            a, b = Vector(a), Vector(b)
            m = max(1, round((b-a).length/1.3))
            n = Vector((a.y-b.y, b.x-a.x)).normalized()*w/2
            for i in range(m):
                p, q = a.lerp(b, (i+.03)/m), a.lerp(b, (i+.97)/m)
                flat([p-n, q-n, q+n, p+n], shade('8b8779', rng.uniform(.85, 1.12)), .04)
    q = [(-.7, 13), (4.8, 9), (1.7, 4), (-4, 7.7)]
    path([(-3.2, 14.6), *q[1:3], (-4.3, 7.4), (-3.2, 14.6)], 1.2)
    path([(3, 10.6), (3.7, 15.5), (5.1, 20.6)], 1)
    path([(4.6, 8.8), (6.3, 10.2), (9.3, 10.9)], 1.2)
    path([(1.7, 4), (4, .8), (5.2, -4.2)], 1.2)
    path([(-1.4, 5.8), (-1.8, 0), (-2.5, -4.6)], 1.5)
    # Low plinth in the middle of the paths.
    c = Vector((.35, 8.5))
    turn = -.66
    u, v = Vector((cos(turn), sin(turn))), Vector((-sin(turn), cos(turn)))
    base = [c+u*x+v*y for x, y in ((-2.2, -1.7), (2.2, -1.7), (2.2, 1.7), (-2.2, 1.7))]
    top = plane_at(FLOOR, c)+.42
    for a, b in zip(base, base[1:]+base[:1]):
        masonry(stone, Bay(a, b), (0, 0, 0), top-.9, top, tones=GATE)
    stone.face('b5a98d', [(*p, top) for p in base])
    site.block(base, top)
    site.floor(base, top)
    for x, size in ((-1.35, 1.1), (.15, .85), (1.4, .62)):
        gun(wood, c+u*x-v*.15, v, top, size)
        g = c+u*x
        site.block([g-u*.4-v*1.1, g+u*.4-v*1.1, g+u*.4+v*1.1, g-u*.4+v*1.1], top+.9*size)


def main():
    stone, wood, lamps = start()
    site = Site()
    dondae(stone, lamps, site, GROUND, FLOOR, OUTER, INNER, (-1, 9.5), 34,
           {264: 'gate', 4: 'port', 67: 'port', 112: 'port', 296: 'port', 228: 'stair'},
           keep=[atan2(y-9.5, x+1) for x, y in local([(-49.7, 1.9), (-15.2, 9.6)])+[INNER[0], INNER[5], INNER[-1]]],
           tones=GATE, turf=('8a7a55', '7b7a4e'), brick=['c0b190', 'b3a585', 'c9bb9b', 'a99c80'], block=1.75)
    court(stone, wood, site)
    anhaeru(stone, wood, lamps, site)
    save('fort-ganghwa-gwangseongbo', site, stone, wood, lamps)


if __name__ == '__main__':
    main()

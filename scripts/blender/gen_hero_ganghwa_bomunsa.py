"""Bomunsa on Seongmodo: the courtyard with its main hall, cave rock and deck hall.

World frame: blender x east, y north, z 0 = ground at the origin.
Hall positions, turns and roof sizes follow aerial pictures, bays and colours
follow photographs. Metre heights and terrace levels are estimates.
Run with --site to print the collision and the walkable floors as JSON.
The Hall helper also serves the other temples and pavilions of this set.
"""
from math import cos, hypot, pi, radians, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import Bay, Site, Vector, masonry, post, prism, rect, save, shade, start

RED, GREEN, DARKGREEN, CREAM, GOLD, YELLOW = '7e3127', '4f8272', '35604f', 'cfc8b4', 'b08d45', 'c39a4c'
SLATE, MORTAR, STONE, PALE = '444749', 'aaa79c', '9d978a', 'b7b2a6'
UP, DOWN = (0, 0, 999), (0, 0, -999)


class Place(Site):
    """Collision and floors in world metres, moved with the current frame."""
    shift = (0., 0., 0.)

    def turn(self, x, y):
        a, b = super().turn(x, y)
        return a+self.shift[0], b+self.shift[1]

    def block(self, points, h, low=None):
        super().block(points, h+self.shift[2], None if low is None else low+self.shift[2])

    def floor(self, points, h):
        super().floor(points, h+self.shift[2])

    def ramp(self, points, top, run, hi, lo, d):
        """Walkable slope that falls from hi at top to lo after run along d."""
        k = (hi-lo)/run
        (e, n), (px, py) = Site.turn(self, *d), self.turn(*top)
        z = hi+self.shift[2]
        self.plat.append({'pts': self.pts(points), 'slope': [round(z+k*(px*e+py*n), 3), round(k*n, 4), 0, round(-k*e, 4), 0]})


def at(site, mats, spin, x, y, z):
    for m in mats:
        m.spin, m.shift = spin, (x, y, z)
    site.spin, site.shift = spin, (x, y, z)


def bar(mat, side, top, a, b, w, h, ends=False):
    """A ridge or rail without its hidden underside."""
    a, b = Vector(a), Vector(b)
    t = (b-a).normalized()
    s = Vector((-t.y, t.x, 0)).normalized()*w/2
    up = Vector((0, 0, h))
    mid = (a+b)/2+up/2
    mat.toward(top, [a-s+up, b-s+up, b+s+up, a+s+up], mid+up*9)
    for k in (-1, 1):
        mat.toward(side, [a+s*k, b+s*k, b+s*k+up, a+s*k+up], mid+s*k*99)
    if ends:
        for p, q in ((a, b), (b, a)):
            mat.toward(side, [p-s, p+s, p+s+up, p-s+up], p+(p-q)*9)


def line(mat, side, top, path, w, h, ends=True):
    for i, (a, b) in enumerate(zip(path, path[1:])):
        bar(mat, side, top, a, b, w, h)
    if ends:
        for p, q in ((path[0], path[1]), (path[-1], path[-2])):
            p, q = Vector(p), Vector(q)
            s = Vector((q.y-p.y, p.x-q.x, 0)).normalized()*w/2
            u = Vector((0, 0, h))
            mat.toward(side, [p-s, p+s, p+s+u, p-s+u], p+(p-q)*99)


class Tiles:
    """Tiled roof whose rows are folded into the surface itself.

    hw, hd: half size at the eaves. g: half length of the ridge. tg: where
    the gable foot sits, 0 ridge to 1 eave. A plain gable has g = hw.
    """
    def __init__(self, hw, hd, eave, ridge, g=None, tg=.5, lift=.7, flare=.35, curve=1.4):
        self.plain = g is None
        self.hw, self.hd, self.eave, self.ridge = hw, hd, eave, ridge
        self.g, self.tg = (hw, 1.) if self.plain else (g, tg)
        self.lift, self.flare, self.curve = lift, flare, curve

    def low(self, t):
        return 0 if self.plain else max(0, t-self.tg)/(1-self.tg)

    def half(self, t):
        return self.g+(self.hw-self.g)*self.low(t)

    def z(self, s, t):
        k = t if self.plain else self.low(t)**1.5
        return self.eave+(self.ridge-self.eave)*max(0, 1-t)**self.curve+self.lift*abs(s)**3*k

    def front(self, x, t, sign=1):
        s = max(-1, min(1, x/self.half(t)))
        k = self.flare*abs(s)**3*self.low(t)
        return (x+k*(1 if s > 0 else -1), -sign*(t*self.hd+k), self.z(s, t))

    def side(self, y, t, sign=1):
        s = max(-1, min(1, y/max(.01, t*self.hd)))
        k = self.flare*abs(s)**3*self.low(t)
        return (sign*(self.half(t)+k), y+k*(1 if s > 0 else -1), self.z(s, t))

    def rows(self, mat, surface, reach, first, start, segs, spacing, sign, color, tile):
        n = max(4, 2*round(reach/spacing))
        xs = [-reach+reach*k/n for k in range(2*n+1)]
        ts = [first+(1-first)*k/segs for k in range(segs+1)]
        for i, (a, b) in enumerate(zip(xs, xs[1:])):
            pa, pb = [], []
            for t in ts:
                for x, p, crest in ((a, pa, i % 2), (b, pb, 1-i % 2)):
                    v = surface(x, max(t, start(x)), sign)
                    p.append((v[0], v[1], v[2]+crest*tile))
            tone = shade(color, self.rng.uniform(.88, 1.12)) if i % 2 == 0 else tone
            c = (tone, shade(tone, 1.45))
            ca, cb = c[i % 2], c[1-i % 2]
            for p0, p1, q0, q1 in zip(pa, pa[1:], pb, pb[1:]):
                quad, col = [p0], [ca]
                for v, cc in ((p1, ca), (q1, cb), (q0, cb)):
                    if hypot(*(m-k for m, k in zip(v[:2], quad[-1][:2]))) > .02 and hypot(*(m-k for m, k in zip(v[:2], quad[0][:2]))) > .02:
                        quad.append(v)
                        col.append(cc)
                if len(quad) > 2:
                    mat.toward(col, quad, UP)
            # Round end tile over the eave.
            if i % 2 == 0 and self.caps:
                e = [surface(x, 1, sign) for x in (a+.02, b, b, 2*b-a-.02)]
                far = (e[1][0]*9, e[1][1]*9, e[1][2])
                mat.toward(MORTAR, [(*e[0][:2], e[0][2]-.1), (*e[3][:2], e[3][2]-.1), (*e[3][:2], e[3][2]+.02), (*e[1][:2], e[1][2]+tile+.02), (*e[0][:2], e[0][2]+.02)], far)

    def build(self, mat, wall, color=SLATE, spacing=.55, segs=3, rafters=.9, rear=3.2, tile=.14, caps=True, gable=RED, eaves=DARKGREEN, ridge_h=.5, side=MORTAR, seed=1, parts=4, trim=RED):
        self.rng, self.caps = Random(seed), caps
        hw, hd, g, tg = self.hw, self.hd, self.g, self.tg
        low = lambda x: 0 if self.plain or abs(x) <= g else tg+(1-tg)*(abs(x)-g)/(hw-g)
        for sign in (1, -1):
            # The back slope gets wider rows, few people see it.
            self.rows(mat, self.front, hw, 0, low, segs+(0 if self.plain else 1), spacing*(1 if sign == 1 else rear), sign, color, tile)
            if not self.plain:
                self.rows(mat, self.side, hd, tg, lambda y: max(tg, abs(y)/hd), max(1, segs-1), spacing, sign, color, tile)
        # Eave boards, soffit and rafters.
        wx, wd, wz = wall
        for surface, reach, across, faces in ((self.front, hw, wx, (1, -1)), (self.side, hd, wd, () if self.plain else (1, -1))):
            for sign in faces:
                def foot(x):
                    k = max(-1, min(1, x/reach))*across
                    return Vector((k, -sign*wd, wz) if surface == self.front else (sign*wx, k, wz))
                xs = [-reach+2*reach*k/parts for k in range(parts+1)]
                for a, b in zip(xs, xs[1:]):
                    p, q = (Vector(surface(x, 1, sign)) for x in (a, b))
                    d, d2 = Vector((0, 0, .1)), Vector((0, 0, .34))
                    far = (p+q)*9
                    far.z = p.z
                    mat.toward(shade(trim, 1.1), [p-d, q-d, q-d2, p-d2], far)
                    mat.toward([shade(eaves, .9)]*2+[shade(eaves, .55)]*2, [p-d2, q-d2, foot(b), foot(a)], DOWN)
                m = round(2*reach/rafters) if rafters and not (surface == self.front and sign < 0) else 0
                for k in range(m):
                    x = -reach*.97+1.94*reach*k/(m-1)
                    tip, root = Vector(surface(x, 1, sign))-Vector((0, 0, .46)), foot(x)-Vector((0, 0, .1))
                    tip = root.lerp(tip, .97)
                    s = Vector((root.y-tip.y, tip.x-root.x, 0)).normalized()*.08
                    h = Vector((0, 0, .16))
                    mat.toward(eaves, [root-s, root+s, tip+s, tip-s], DOWN)
                    for j in (-1, 1):
                        mat.toward(shade(eaves, 1.15), [root+s*j, tip+s*j, tip+s*j+h], root+s*j*999)
                    mat.toward('c98f5a', [tip-s, tip+s, tip+s+h, tip-s+h], tip+(tip-root)*99)
        # Gables with a white barge line, then the ridges.
        up = lambda p, h: (p[0], p[1], p[2]+h)
        for sign in (-1, 1):
            x = sign*(wx+.03 if self.plain else g-.35)
            reach = min(tg*hd, wd) if self.plain else tg*hd
            ys = [-reach+2*reach*k/parts for k in range(parts+1)]
            base = self.z(0, tg)-.3 if not self.plain else wz-.1
            for a, b in zip(ys, ys[1:]):
                top = [max(base, self.z(0, abs(v)/hd)-.12) for v in (a, b)]
                mat.toward(shade(gable, self.rng.uniform(.88, 1.05)), [(x, a, base), (x, b, base), (x, b, top[1]), (x, a, top[0])], (x*99, 0, base))
            for m in (-1, 1):
                rake = [(sign*(g-.03), m*t*hd, self.z(1 if self.plain else 0, t)) for t in [tg*k/2 for k in range(3)]]
                for p, q in zip(rake, rake[1:]):
                    mat.toward(shade(trim, .8), [up(p, -.42), up(q, -.42), up(q, .02), up(p, .02)], (x*99, 0, p[2]))
                    mat.toward(eaves, [up(p, -.42), up(q, -.42), (x, q[1], q[2]-.42), (x, p[1], p[2]-.42)], DOWN)
                line(mat, side, color, [(p[0]-sign*.2, p[1], p[2]+.04) for p in rake], .3, ridge_h*.62)
                if not self.plain:
                    line(mat, side, color, [up(self.front(m*self.half(t)*.999, t, sign), .03) for t in [tg+(1-tg)*k/2*.96 for k in range(3)]], .28, ridge_h*.6)
        top = [(k*g, 0, self.z(abs(k) if self.plain else 0, 0)-.03+.16*k*k) for k in (-1, -.5, 0, .5, 1)]
        line(mat, side, color, top, .36, ridge_h)
        for s in (-1, 1):
            mat.box(shade(color, 1.1), s*(g-.05), 0, .3, .46, top[0][2], top[0][2]+ridge_h+.32)


def bracket(mat, x, y, out, z, h, reach, w=.34, tones=(GREEN, '7f9a72')):
    """An outward stepping bracket set as a splayed block with a red tip."""
    o = Vector((*out, 0)).normalized()
    s = Vector((-o.y, o.x, 0))
    c = Vector((x, y, z))
    for k, (r0, r1, ww) in enumerate(((.12, .55, .6), (.5, 1, 1))):
        a, b = c+Vector((0, 0, h*k*.5)), c+Vector((0, 0, h*(k*.5+.42)))
        p0, p1, q0, q1 = a+o*reach*r0, b+o*reach*r1, s*w*.3*ww, s*w*ww
        mat.toward(tones[k], [p0-q0, p0+q0, p1+q1, p1-q1], c+o*99-Vector((0, 0, 40)))
        for j in (-1, 1):
            mat.toward(shade(tones[k], .75), [a+q0*j, p0+q0*j, p1+q1*j, b+q1*j], c+s*j*99)
        mat.toward('a5533a', [p1-q1, p1+q1, p1+q1+Vector((0, 0, h*.1)), p1-q1+Vector((0, 0, h*.1))], c+o*99)


def leaf(wood, lamps, bay, u, w, lo, hi, kind, out=.04):
    """One door or window leaf. kind: grid, paper, flower, boards, open."""
    if kind == 'boards':
        bay.panel(wood, YELLOW, u, w, lo, hi, out)
        return
    frame = {'grid': DARKGREEN, 'flower': GREEN, 'paper': '6b4a35', 'open': RED}[kind]
    bay.panel(wood, frame, u, w-.03, lo, hi, out)
    foot = lo+(hi-lo)*.24
    if kind == 'open':
        bay.panel(wood, '1d1916', u+.02, w-.07, lo+.05, hi-.05, out+.01)
        return
    bay.panel(wood, shade(frame, 1.25), u+.07, w-.17, lo+.08, foot-.06, out+.012)
    bay.panel(lamps, 'cbbf9e' if kind != 'flower' else '93a88a', u+.07, w-.17, foot, hi-.07, out+.012)
    if kind == 'flower':
        r = Random(int(u*97))
        nx, nz = 2, 4
        for i in range(nx):
            for j in range(nz):
                cx, cz = u+.07+(w-.17)*(i+.5)/nx, foot+(hi-.07-foot)*(j+.5)/nz
                q = .11
                c = r.choice(['b98a3c', 'a8503c', 'd0c9b0', '4f7f94', '5a8a55'])
                wood.face(c, [bay.at(cx+a, cz+b, out+.03) for a, b in ((-q, 0), (0, -q), (q, 0), (0, q))])
        return
    if kind == 'paper':
        bay.panel(wood, shade(frame, .9), u+w/2-.04, .05, foot, hi-.07, out+.025)
        return
    n = 2
    for i in range(1, n):
        x = u+.07+(w-.17)*i/n
        bay.panel(wood, shade(frame, .9), x-.018, .036, foot, hi-.07, out+.025)
    for j in range(1, 3):
        z = foot+(hi-.07-foot)*j/3
        bay.panel(wood, shade(frame, .9), u+.07, w-.17, z-.018, z+.018, out+.025)


def steps(stone, site, x, y, d, width, hi, lo, n=None, tread=.32, rails=True, color=PALE):
    """Straight flight from the platform edge (x, y), falling along d."""
    n = n or max(1, round((hi-lo)/.18))
    s = Vector((-d[1], d[0]))*width/2
    p = lambda t, k, z: (x+d[0]*t+s.x*k, y+d[1]*t+s.y*k, z)
    r = (hi-lo)/n
    for i in range(n):
        z, a, b = hi-r*i, i*tread, (i+1)*tread
        c = shade(color, .94+.1*(i % 2))
        stone.toward(shade(c, 1.06), [p(a, -1, z), p(b, -1, z), p(b, 1, z), p(a, 1, z)], UP)
        stone.toward(shade(c, .74), [p(b, -1, z-r), p(b, 1, z-r), p(b, 1, z), p(b, -1, z)], p(999, 0, z))
    run = n*tread
    for k in (-1, 1) if rails else ():
        q = .16/(width/2)
        for m, far in ((k*(1+2*q), 99), (k, -99)):
            stone.toward(shade(color, .9), [p(0, m, lo-.8), p(run+.1, m, lo-.8), p(run+.1, m, lo+.25), p(0, m, hi+.25)], p(run/2, k*far, 0))
        stone.toward(shade(color, 1.05), [p(0, k, hi+.25), p(run+.1, k, lo+.25), p(run+.1, k*(1+2*q), lo+.25), p(0, k*(1+2*q), hi+.25)], UP)
        stone.toward(shade(color, .9), [p(run+.1, k, lo-.8), p(run+.1, k*(1+2*q), lo-.8), p(run+.1, k*(1+2*q), lo+.25), p(run+.1, k, lo+.25)], p(999, 0, 0))
    quad = [p(-.05, -1, 0)[:2], p(run, -1, 0)[:2], p(run, 1, 0)[:2], p(-.05, 1, 0)[:2]]
    site.ramp(quad, (x, y), run, hi, lo, d)
    if hi-lo > .9:
        for i in range(3):
            a, b = run*i/4, run*(i+1)/4
            site.block([p(a, -1, 0)[:2], p(b, -1, 0)[:2], p(b, 1, 0)[:2], p(a, 1, 0)[:2]], hi-(hi-lo)*(i+1)/4)
    return run


def plinth(stone, site, x, y, w, d, top, lo, course=1.4, block=4, tones=('9d978a', '958f83', 'a7a195', '8d877c'), cap='b1ab9e'):
    plan = rect(x, y, w, d)
    for a, b in zip(plan, plan[1:]+plan[:1]):
        masonry(stone, Bay(a, b), (0, 0, 0), lo, top-.18, course=course, stone=block, tones=list(tones))
        Bay(a, b).panel(stone, cap, 0, hypot(b[0]-a[0], b[1]-a[1]), top-.18, top, .05)
        Bay(a, b).panel(stone, cap, 0, hypot(b[0]-a[0], b[1]-a[1]), top-.18, top)
    e = rect(x, y, w+.1, d+.1)
    stone.face(cap, [(*p, top) for p in e])
    site.block(plan, top)
    site.floor(plan, top)


def balustrade(stone, a, b, z, posts=2.2, color=PALE, h=.85):
    a, b = Vector(a), Vector(b)
    n = max(1, round((b-a).length/posts))
    for k in range(n+1):
        p = a.lerp(b, k/n)
        stone.box(shade(color, 1.05), p.x, p.y, .2, .2, z, z+h+.12)
    for lo, hi in ((z+h-.16, z+h), (z+.3, z+.4)):
        u = Vector((0, 0, lo))
        prism(stone, color, a.to_3d()+u, b.to_3d()+u, .12, hi-lo)


def hall(mats, site, w, d, nx, ny, roof, colh=3.2, floor=.0, fronts=None, sides='boards', back='plaster', brackets=1, reach=.8,
         bh=.75, col=.19, open_=False, board=True, paint=(RED, GREEN), tiles=None, sill=.12, blocked=True):
    """Columns, walls, brackets and roof. The front looks along local -y."""
    stone, wood, lamps = mats
    X = [-w/2+w*k/nx for k in range(nx+1)]
    Y = [-d/2+d*k/ny for k in range(ny+1)]
    top = floor+colh
    rim = [(x, y) for x in X for y in Y if abs(x) > w/2-.01 or abs(y) > d/2-.01]
    for x, y in rim:
        stone.box(shade(STONE, .95), x, y, col*3, col*3, floor, floor+.1)
        n = 8 if col > .2 else 6
        for i in range(n):
            a, b = 2*pi*i/n, 2*pi*(i+1)/n
            wood.face(shade(paint[0], .9+.05*(i % 3)), [(x+r*cos(u), y+r*sin(u), z) for r, u, z in
                                                        ((col, a, floor+.1), (col, b, floor+.1), (col*.86, b, top), (col*.86, a, top))])
    plan = [(-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2)]
    for i, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        bay = Bay(a, b)
        n = nx if i % 2 == 0 else ny
        u = [bay.width*k/n for k in range(n+1)]
        bay.ledge(wood, paint[1], -.35, bay.width+.7, top-.3, top, .14)
        if not open_:
            bay.panel(wood, shade(CREAM, .93), 0, bay.width, top-.95, top-.3)
            bay.ledge(wood, paint[0], 0, bay.width, floor, floor+sill+.14, .1)
            bay.ledge(wood, paint[0], 0, bay.width, top-.72, top-.6, .09)
            for k in range(n):
                p, q = u[k]+col, u[k+1]-col
                kind = (fronts[k] if fronts else 'grid') if i == 0 else sides if i % 2 else back
                lo, hi = floor+sill+.14, top-.72
                if kind == 'plaster':
                    bay.panel(wood, CREAM, p, q-p, lo, hi)
                    bay.panel(wood, paint[0], p, q-p, (lo+hi)/2-.06, (lo+hi)/2+.06, .04)
                elif kind == 'boards':
                    bay.panel(wood, YELLOW, p, q-p, lo, (lo+hi)/2, .02)
                    bay.panel(wood, CREAM, p, q-p, (lo+hi)/2, hi, .02)
                    bay.panel(wood, paint[0], p, q-p, (lo+hi)/2-.06, (lo+hi)/2+.06, .05)
                    bay.panel(wood, paint[0], (p+q)/2-.06, .12, lo, hi, .05)
                else:
                    m = max(2, 2*round((q-p)/2/(1.2 if kind == 'paper' else .85)))
                    for j in range(m):
                        leaf(wood, lamps, bay, p+(q-p)*j/m, (q-p)/m, lo, hi, kind)
        if brackets:
            wood.box(shade(paint[1], .62), 0, 0, w+.1, d+.1, top, top+bh) if i == 0 else None
            m = n*(brackets+1) if i != 2 else n
            if min(brackets, bh) < 1 and i != 0:
                m = n
            for k in range(m+1):
                p = bay.at(bay.width*k/m, 0)
                o = bay.out if 0 < k < m else (bay.out-bay.u if k == 0 else bay.out+bay.u)
                if k < m:
                    bracket(wood, p[0], p[1], (o.x, o.y), top+.02, bh, reach*(1 if 0 < k else 1.25))
        beam = d/2+reach*.92 if i % 2 == 0 else w/2+reach*.92
        if brackets:
            q = bay.at(0, 0, reach*.9), bay.at(bay.width, 0, reach*.9)
            e = bay.u*reach*.9
            prism(wood, paint[1], (q[0][0]-e.x, q[0][1]-e.y, top+bh-.08), (q[1][0]+e.x, q[1][1]+e.y, top+bh-.08), .18, .2)
    e = reach*.95 if brackets else .1
    z = top+(bh+.08 if brackets else 0)
    roof.build(wood, (w/2+(0 if roof.plain else e), d/2+e, z), **(tiles or {}))
    if board:
        y0, h0 = -d/2-e*.8-.05, top+.1
        wood.toward(GOLD, [(-1., y0, h0), (1., y0, h0), (1., y0-.25, h0+.85), (-1., y0-.25, h0+.85)], (0, -99, 0))
        wood.toward('22262a', [(-.9, y0-.05, h0+.08), (.9, y0-.05, h0+.08), (.9, y0-.26, h0+.77), (-.9, y0-.26, h0+.77)], (0, -99, 0))
    if blocked and not open_:
        site.block(rect(0, 0, w+.3, d+.3), roof.ridge-.6)
    elif open_:
        for x, y in rim:
            site.block(rect(x, y, col*2, col*2), top)
    return top


def pagoda(stone, site, x, y, z, storeys, base=2.4, scale=1., color='c3beb1', tiers=2):
    """Square stone pagoda: stepped base, bodies and thin upturned roofs."""
    b, h = base*scale, z-1.8
    for k in range(tiers):
        t = z+.55*scale*(k+1)
        stone.box(shade(color, .9+.05*k), x, y, b*(1.25-.28*k), b*(1.25-.28*k), h, t-.12*scale)
        stone.box(color, x, y, b*(1.35-.28*k), b*(1.35-.28*k), t-.12*scale, t)
        h = t
    site.block(rect(x, y, b*1.35, b*1.35), z+5*scale)
    w = b*.58
    for k in range(storeys):
        bh = scale*(.95 if k == 0 else .5-.03*k)
        stone.box(shade(color, .92), x, y, w, w, h, h+bh)
        r, t = w*.92, h+bh
        lo, hi = rect(x, y, 2*r, 2*r), rect(x, y, w*.8, w*.8)
        for i in range(4):
            j = (i+1) % 4
            mid = [(lo[i][m]+lo[j][m])/2 for m in (0, 1)]
            far = ((mid[0]-x)*99+x, (mid[1]-y)*99+y, t)
            stone.toward(shade(color, .8), [(*lo[i], t), (*lo[j], t), (*lo[j], t+.2*scale), (*mid, t+.1*scale), (*lo[i], t+.2*scale)], far)
            stone.toward(shade(color, 1.04), [(*lo[i], t+.2*scale), (*mid, t+.1*scale), (*lo[j], t+.2*scale), (*hi[j], t+.42*scale), (*hi[i], t+.42*scale)], UP)
        stone.toward(shade(color, .65), [(*p, t) for p in lo], DOWN)
        h, w = t+.42*scale, w*.84
    post(stone, color, x, y, [(h, .2*scale), (h+.25*scale, .3*scale), (h+.35*scale, .12*scale), (h+.6*scale, .22*scale), (h+.75*scale, .08*scale), (h+1.3*scale, .03)], 8)


def lantern(stone, lamps, x, y, z, s=1., color='bdb8ab'):
    stone.box(shade(color, .9), x, y, .95*s, .95*s, z-.5, z+.25*s)
    post(stone, color, x, y, [(z+.25*s, .38*s), (z+.4*s, .2*s), (z+1.2*s, .17*s), (z+1.35*s, .42*s), (z+1.5*s, .42*s)], 8)
    lamps.box('b9a884', x, y, .46*s, .46*s, z+1.5*s, z+2.*s)
    for i in range(4):
        a, b = pi/4+pi/2*i, pi/4+pi/2*(i+1)
        stone.box(color, x+.27*s*cos(a), y+.27*s*sin(a), .14*s, .14*s, z+1.5*s, z+2.*s)
    post(stone, color, x, y, [(z+2.*s, .74*s), (z+2.12*s, .72*s), (z+2.5*s, .16*s), (z+2.62*s, .22*s), (z+2.85*s, .04*s)], 8)


def deck_hall(mats, site):
    """Three red galleries over a yellow ground floor, a hall on their roof."""
    stone, wood, lamps = mats
    W, D, GAL = 30.6, 23.6, 3.05
    plan = rect(0, 0, W, D)
    lo = -18
    stone.face('b9b1a0', [(*p, 0) for p in plan])
    site.floor(plan, 0)
    core = rect(0, .6, W-3, D-2.4)
    foot = -3*GAL
    for i, (a, b) in enumerate(zip(core, core[1:]+core[:1])):
        bay = Bay(a, b)
        n = round(bay.width/3.3)
        for k in range(3):
            z0, z1 = -(k+1)*GAL, -k*GAL
            bay.panel(wood, 'a9784b', 0, bay.width, z0, z1)
            if i == 2:
                continue
            for j in range(n):
                u = bay.width*(j+.5)/n
                bay.panel(wood, '5b3527', u-1.15, 2.3, z0+.15, z1-.5, .03)
                bay.panel(lamps, 'c2b38f', u-1.03, 2.06, z0+.75, z1-.62, .05)
                bay.panel(wood, '5b3527', u-.04, .08, z0+.75, z1-.62, .06)
    for i, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        bay = Bay(a, b)
        if i == 2:
            bay.panel(stone, 'a09a8c', 0, bay.width, lo, 0)
            continue
        n = round(bay.width/3.4)
        for k in range(3):
            z0 = -(k+1)*GAL
            bay.ledge(wood, '8a3a2c', 0, bay.width, z0-.3, z0, .05)
            bay.panel(wood, shade(RED, 1.1), 0, bay.width, z0+.95, z0+1.07)
            bay.panel(wood, shade(RED, .8), 0, bay.width, z0+.12, z0+.8, -.03)
            for j in range(n+1):
                u = min(bay.width-.34, max(.06, bay.width*j/n-.14))
                f = [bay.at(u, 0, -.32), bay.at(u, 0, -.04), bay.at(u+.28, 0, -.04)]
                for e, g in zip(f, f[1:]):
                    wood.face(RED, [(*e[:2], z0), (*g[:2], z0), (*g[:2], z0+GAL-.3), (*e[:2], z0+GAL-.3)])
        bay.ledge(wood, '8a3a2c', 0, bay.width, -.34, 0, .08)
        bay.panel(wood, YELLOW, 0, bay.width, foot-3.4, foot-.3)
        bay.panel(stone, 'a39c8d', 0, bay.width, lo, foot-3.4)
        for j in range(n):
            u = bay.width*(j+.5)/n
            bay.panel(wood, '6b3a2a', u-1., 2., foot-3., foot-.75, .03)
            bay.panel(lamps, 'c2b38f', u-.88, 1.76, foot-2.1, foot-.87, .05)
        # Tiled verge around the deck, then its rail.
        q = [bay.at(-.7, -.05, .75), bay.at(bay.width+.7, -.05, .75), bay.at(bay.width, .42), bay.at(0, .42)]
        wood.toward([shade(SLATE, .9)]*2+[SLATE]*2, q, UP)
        wood.toward(DARKGREEN, [q[0], q[1], bay.at(bay.width, -.2), bay.at(0, -.2)], DOWN)
    site.block(plan, 0)
    # The hall stands toward the east side of the deck, as seen from above.
    c, s = cos(site.spin), sin(site.spin)
    x, y = 1.2, 1.
    sx, sy, sz = site.shift
    at(site, mats, site.spin, sx+x*c-y*s, sy+x*s+y*c, sz)
    plinth(stone, site, 0, 0, 24.5, 15.2, .55, -.02, course=1.2, block=3)
    hall(mats, site, 21., 11., 7, 3, Tiles(13.4, 8.6, 4.9, 10.4, 9., .5, .9), 3.5, .55, ['paper']*7, sides='boards', brackets=1, reach=1., bh=.8,
         tiles=dict(spacing=1.6, rafters=0, segs=2, seed=5))


def rock(stone, site, x, y, z, a, b, h, spin):
    """The pale boulder over the cave shrine."""
    r = Random(68)
    n, rings = 12, []
    bump = [r.uniform(.88, 1.1) for _ in range(n)]
    c, s = cos(spin), sin(spin)
    for t, k in ((-3., 1.02), (.0, 1.), (.32, .98), (.66, .84), (.88, .55), (.96, .28)):
        ring = []
        for i in range(n):
            u = 2*pi*i/n
            f = k*bump[i]*r.uniform(.95, 1.05)
            px, py = a*cos(u)*f, b*sin(u)*f
            ring.append((x+px*c-py*s, y+px*s+py*c, z+(t*h if t > 0 else t)*r.uniform(.93, 1.05)))
        rings.append(ring)
    for j, (lo, hi) in enumerate(zip(rings, rings[1:])):
        for i in range(n):
            tone = shade(r.choice(['b7ab98', 'aa9e8c', 'c0b5a3', '9f9484']), .8 if j < 1 else 1)
            for tri in ((lo[i-1], lo[i], hi[i]), (lo[i-1], hi[i], hi[i-1])):
                stone.toward(tone, tri, tuple(Vector((x, y, z))+(sum(map(Vector, tri), Vector())/3-Vector((x, y, z-4)))*9))
    for i in range(n):
        stone.toward(['b9ae9c']*3, [rings[-1][i-1], rings[-1][i], (x, y, z+h)], UP)
    site.block([p[:2] for p in rings[2]], z+h*.62)


def cave(mats, site):
    """Three granite arches at the foot of the boulder, facing local -y."""
    stone, wood, lamps = mats
    front = Bay((-5.4, 0), (5.4, 0))
    R, H, spring = 1.15, 4.1, 1.7
    n = 8
    for k in range(3):
        c = 1.8+3.6*k
        arc = [(c+R*cos(pi*i/n), spring+R*sin(pi*i/n)) for i in range(n+1)]
        edge = [(c+R, 0)]+arc+[(c-R, 0)]
        outer = [(c+1.8, 0), (c+1.8, spring)]+[(c+1.8*max(-1, min(1, 1.45*cos(pi*i/n))), min(H, spring+2.4*min(1, 1.45*sin(pi*i/n)))) for i in range(1, n)]+[(c-1.8, spring), (c-1.8, 0)]
        for i in range(len(edge)-1):
            tone = shade('9a958a', 1.06 if i % 2 else .95)
            stone.toward(tone, [front.at(*edge[i]), front.at(*outer[i]), front.at(*outer[i+1]), front.at(*edge[i+1])], (0, -99, 1))
            stone.toward(shade(tone, .7), [front.at(*edge[i]), front.at(*edge[i+1]), front.at(*edge[i+1], -.9), front.at(*edge[i], -.9)], front.at(c, 1.2, -.4))
        front.panel(wood, '27211c', c-R-.1, 2*R+.2, 0, spring+R+.1, -.9)
        front.panel(lamps, 'c4b28c', c-.7, 1.4, .3, 2.1, -.87)
        for u in (c-.72, c-.03, c+.66):
            front.panel(wood, '5b3527', u, .07, .1, 2.2, -.85)
    stone.box('958f83', 0, 1.5, 10.8, 2.9, H, H+.35)
    for x in (-5.4, -1.8, 1.8, 5.4):
        post(stone, 'a7a297', x, -.25, [(0, .55), (.35, .5), (.4, .38), (2.5, .34), (2.7, .5), (3., .5)], 8)
        stone.box('a7a297', x, -.2, .9, .9, 3., H+.15)
    for x in (-5.41, 5.41):
        stone.toward('8f897d', [(x, 0, -2), (x, 3, -2), (x, 3, H), (x, 0, H)], (x*99, 0, 0))
    plinth(stone, site, 0, -.4, 12.4, 3.4, .02, -2.5)
    steps(stone, site, 0, -2.1, (0, -1), 9., .02, -.45, rails=False)
    site.block(rect(0, 1.6, 11, 3), H)


def court(stone, site):
    """The packed earth yard with its retaining wall toward the slope."""
    plan = [(-41., -4.5), (-26., -11.8), (-9., -20.6), (22.6, -33.5), (27.5, -21.6), (14., -8.), (-13.5, 3.2), (-36., 5.5)]
    stone.face('b09c78', [(*p, 0) for p in plan])
    for i, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        bay = Bay(a, b)
        if i < 4:
            masonry(stone, bay, (0, 0, 0), -9 if i else -6.5, .0, course=1.5, stone=3.4)
            if i < 2:
                for k in range(2):
                    bay.ledge(stone, ('b1ab9e', SLATE)[k], 0, bay.width, .7*k, .7+.18*k, .3+.12*k)
        else:
            bay.panel(stone, '9c8a69', 0, bay.width, -6, 0)
    site.floor(plan, 0)
    site.block(plan, 0)


def main():
    mats = stone, wood, lamps = start((.36, .235, .11))
    site = Place(0)
    go = lambda deg, x, y, z: at(site, mats, radians(deg), x, y, z)
    COURT = .55
    go(0, 0, 0, COURT)
    court(stone, site)
    # Main hall on its high granite terrace.
    go(-23.5, 3.6, 11.6, COURT)
    plinth(stone, site, 0, -.4, 25.6, 18.8, 2.7, -3.2, course=.95, block=2.4, tones=('a29d92', 'a8a398', '9b968b', 'aca79c'), cap='b9b4a8')
    x, y = 12.8, -9.8
    for s in (-1, 1):
        balustrade(stone, (s*x, y+.15), (s*5.6, y+.15), 2.7)
        balustrade(stone, (s*(x-.15), y), (s*(x-.15), 6.), 2.7)
        lantern(stone, lamps, s*8.4, y-1.6, .02, 1.25)
        # Dark carved panels are plain slabs here.
        for k in range(3):
            Bay((-x, y), (x, y)).panel(stone, '87837a', (1.1+2.*k) if s < 0 else 25.6-1.1-1.6-2.*k, 1.6, .7, 2.2, .04)
    for u in (-3.7, 0, 3.7):
        steps(stone, site, u, y, (0, -1), 3.35, 2.7, 0, 15)
    hall(mats, site, 19.6, 11.4, 5, 3, Tiles(13.6, 9.6, 8.55, 13.8, 9.2, .5, 1.15, .5), 4.1, 2.7, ['flower']*5, brackets=2, reach=1.35, bh=1.35, col=.26,
         tiles=dict(spacing=.95, rafters=1.35, segs=3, ridge_h=.6, seed=3, parts=8))
    # Deck hall below the yard.
    go(-23.5, 7.4, -42.2, COURT)
    deck_hall(mats, site)
    # Boulder and cave shrine.
    go(0, 0, 0, 0)
    rock(stone, site, -10.8, 42.5, 10.2, 12., 9.2, 7.2, radians(-12))
    go(-14, -10.8, 31.2, 7.)
    cave(mats, site)
    # Hall on the bank west of the boulder, facing southeast.
    go(48.5, -43.2, 47.5, 12.6)
    plinth(stone, site, 0, 0, 17.6, 10.8, 0, -6)
    steps(stone, site, 0, -5.4, (0, -1), 2.4, 0, -2.4, 13)
    hall(mats, site, 13.6, 7., 5, 2, Tiles(9.4, 5.9, 4.3, 8.3, 6.4, .5, .8), 3.1, 0, ['paper']*5, brackets=1, tiles=dict(spacing=1.85, rafters=0, rear=2, segs=2, seed=7))
    # Small shrine behind the main hall.
    go(-42, 1.8, 30.4, 8.6)
    plinth(stone, site, 0, 0, 13., 8.2, 0, -3.5)
    hall(mats, site, 10.4, 5.6, 3, 2, Tiles(6.9, 4.7, 3.9, 7.1), 2.9, 0, ['paper']*3, sides='plaster', brackets=1, tiles=dict(spacing=1.85, rafters=0, rear=2, segs=2, seed=8))
    # Corner building of the office: two wings that meet at a right angle.
    go(-23.5, 28.8, -4.2, COURT)
    plinth(stone, site, 0, 0, 21.5, 9.6, .5, -4)
    hall(mats, site, 18.4, 6.6, 6, 2, Tiles(11., 5.3, 3.9, 7.4, 8.4, .5, .6), 3., .5, ['paper', 'open']+['paper']*4, sides='boards', brackets=0, board=False,
         tiles=dict(spacing=1.85, rafters=0, rear=2, segs=2, seed=9))
    go(66.5, 30., -15., COURT)
    plinth(stone, site, 0, 0, 17.6, 9.4, .45, -5.5)
    hall(mats, site, 14.6, 6.4, 5, 2, Tiles(9.4, 5.2, 3.9, 7.7, 6.9, .5, .7), 3., .45, ['paper']*5, sides='boards', back='paper', brackets=0, board=False,
         tiles=dict(spacing=1.85, rafters=0, rear=2, segs=2, seed=10))
    # Open pavilion at the west end of the yard.
    go(-24, -38.3, 2., COURT)
    plinth(stone, site, 0, 0, 10, 6.6, .4, -5)
    hall(mats, site, 8., 4.6, 3, 1, Tiles(6.6, 4.6, 4.4, 7.3, 4.3, .5, .7), 3., .4, open_=True, brackets=0,
         tiles=dict(spacing=1.4, rafters=0, rear=1, segs=2, seed=11))
    wood.box('6d7d6d', 0, 0, 1.5, 1.5, 1., 2.7)
    stone.box('8d887d', 0, 0, 1.2, 1.2, .4, 1.)
    site.block(rect(0, 0, 1.5, 1.5), 2.7)
    go(-23.5, 0, 0, 0)
    c, s = cos(radians(23.5)), sin(radians(23.5))
    px, py = -15.8, 11.8
    pagoda(stone, site, px*c-py*s, px*s+py*c, 1.9, 5, 2.6, 1.12)
    save('ganghwa-bomunsa', site, *mats)


if __name__ == '__main__':
    main()

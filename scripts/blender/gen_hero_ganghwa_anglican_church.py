"""Ganghwa Anglican church of 1900: a two tier timber basilica on a hilltop.

Drawn with the front towards local -y, then turned to face southwest.
Four by ten bays, a nave twice as wide as an aisle, brick between the posts,
a clerestory on every side and two gates in line are documented.
Metre sizes, joinery, stairs and colours are estimates.
The skirt, wall and small gate helpers also serve other timber sites.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import (
    JADE, OCHRE, OXIDE, PLASTER, TILE, Bay, Roof, Site, Vector, flight, frame, masonry, post, prism, rect, save, shade,
    start)

SPIN = -.737
WOOD = '5b2f25'
BRICK = ['8e4a39', '96513f', '864434', '9c5945', '7c3f31']
FLAT = (0, 0, 0)
r = Random(1900)


def rafter(mat, color, a, b, w=.12, h=.12):
    """A bar seen from below: two sides, the underside and the outer end."""
    a, b = Vector(a), Vector(b)
    k = Vector((a.y-b.y, b.x-a.x, 0)).normalized()*w/2
    z = Vector((0, 0, h))
    mid = (a+b)/2
    mat.toward(shade(color, .7), [tuple(v) for v in (a-k, b-k, b+k, a+k)], (mid.x, mid.y, -99))
    for s in (k, -k):
        mat.toward(color, [tuple(v) for v in (a+s, b+s, b+s+z, a+s+z)], tuple(mid+s*99))
    mat.toward(shade(color, 1.2), [tuple(v) for v in (b-k, b+k, b+k+z, b-k+z)], tuple(b*2-a))


def ribs(mat, pts, w):
    """One row of cover tiles down the slope, closed by a pale end tile."""
    up = lambda p, h: (p[0], p[1], p[2]+h)
    c, sky = shade(TILE, r.uniform(.95, 1.3)), (0, 0, 99)
    for p, q in zip(pts, pts[1:]):
        for m in (-1, 1):
            mat.toward([shade(c, .7)]*2+[c]*2, [tuple(p+w*m), tuple(q+w*m), up(q, .12), up(p, .12)], sky)
    p = pts[-1]
    mat.toward('8b8a80', [up(p-w, -.06), up(p+w, -.06), up(p, .13)], (p.x*4, p.y*4, p.z))


def cap(mat, path, w, h, t=.1):
    """Plastered ridge with a wider tile course on top, closed at both ends."""
    path = [Vector(p) for p in path]
    d = path[-1]-path[0]
    k = Vector((-d.y, d.x, 0)).normalized()
    z = Vector((0, 0, 1))
    loops = [[tuple(p+k*x+z*y) for x, y in ((-w/2, -.03), (-w/2, h), (-w*.64, h), (-w*.64, h+t), (w*.64, h+t), (w*.64, h), (w/2, h), (w/2, -.03))] for p in path]
    for a, b in zip(loops, loops[1:]):
        for i, tone in ((0, PLASTER), (2, TILE), (3, shade(TILE, 1.15)), (4, TILE), (6, PLASTER)):
            mid = sum(map(Vector, (a[i], a[i+1], b[i], b[i+1])), Vector())/4
            core = (Vector(a[0])+Vector(a[7])+Vector(b[0])+Vector(b[7]))/4+z*h/2
            mat.toward(tone, [a[i], b[i], b[i+1], a[i+1]], tuple(mid*2-core))
    for a, far in ((loops[0], path[0]-d), (loops[-1], path[-1]+d)):
        mat.toward(PLASTER, [a[0], a[1], a[6], a[7]], tuple(far))
        mat.toward(TILE, a[2:6], tuple(far))


class Tiled(Roof):
    """The shared hip and gable form, drawn with fewer triangles."""
    def build(self, mat, wall, spacing=.6, rafters=.9, gable=OXIDE, ridge_h=.35):
        up = lambda p, h: (p[0], p[1], p[2]+h)
        low = [self.tg, (1+self.tg)/2, 1]
        ts, S, sky = [0, *low], [-1, -.88, -.5, 0, .5, .88, 1], (0, 0, 99)
        for f, tt, half, reach in ((self.front, ts, self.half, self.hw), (self.side, low, lambda t: t*self.hd, self.hd)):
            for sign in (1, -1):
                for a, b in zip(tt, tt[1:]):
                    for s, q in zip(S, S[1:]):
                        mat.toward(shade(TILE, .74), [f(s, a, sign), f(q, a, sign), f(q, b, sign), f(s, b, sign)], sky)
                w = (Vector(f(.1, 1, sign))-Vector(f(-.1, 1, sign))).normalized()*.09
                w.z = 0
                n = round(2*reach/spacing)
                for k in range(n+1):
                    x = (-1+2*k/n)*(reach-.1)
                    t0 = tt[0] if abs(x) <= half(tt[0]) else max(tt[0], self.tg)
                    if abs(x) > half(t0):
                        lo, hi = t0, 1
                        for _ in range(12):
                            m = (lo+hi)/2
                            lo, hi = (m, hi) if half(m) < abs(x) else (lo, m)
                        t0 = hi
                    line = [t0]+[t for t in tt if t > t0+.04]
                    ribs(mat, [Vector(f(max(-1, min(1, x/half(t))), t, sign)) for t in line], w)
                front = f == self.front
                a0, b0 = (wall[0], wall[1]) if front else (wall[1], wall[0])
                foot = lambda s: (s*a0, -sign*b0, wall[2]) if front else (sign*b0, s*a0, wall[2])
                for s, q in zip(S, S[1:]):
                    e, g = f(s, 1, sign), f(q, 1, sign)
                    far = (e[0]*4, e[1]*4, e[2])
                    mat.toward(['5a3226', '5a3226', '7a766c', '7a766c'], [up(e, -.24), up(g, -.24), g, e], far)
                    mat.toward(['6a3a2c', '6a3a2c', '3c261f', '3c261f'], [up(e, -.24), up(g, -.24), foot(q), foot(s)], (0, 0, -99))
                m = round(2*reach/rafters)
                for k in range(m+1):
                    s = (-1+2*k/m)*.985
                    e, a = Vector(up(f(s, 1, sign), -.38)), Vector(foot(s))-Vector((0, 0, .1))
                    rafter(mat, '8c4a37' if k % 2 else JADE, a, a.lerp(e, .96))
        for sign in (-1, 1):
            x, hy = sign*(self.g-.28), self.tg*self.hd
            base = self.z(0, self.tg)-.05
            for k in range(6):
                a, b = -hy+hy*k/3, -hy+hy*(k+1)/3
                top = [self.z(0, abs(v)/self.hd)-.05 for v in (a, b)]
                mat.toward(shade(gable, r.uniform(.85, 1.05)), [(x, a, base), (x, b, base), (x, b, top[1]), (x, a, top[0])], (x*9, 0, base))
            for m in (-1, 1):
                line = [(sign*(self.g-.12), m*t*self.hd, self.z(0, t)) for t in (0, self.tg*.5, self.tg)]
                hip = [self.front(m, t, sign) for t in low[:2]+[.97]]
                cap(mat, line, .28, .24)
                cap(mat, hip, .28, .24)
                for p, q in zip(line, line[1:]):
                    prism(mat, shade(gable, .8), up(p, -.32), up(q, -.32), .12, .32)
        line = [(s*self.g, 0, self.ridge-.05+.24*s*s) for s in (-1, -.55, 0, .55, 1)]
        cap(mat, line, .32, ridge_h*.7, .12)
        for s in (-1, 1):
            mat.box('565a5b', s*self.g, 0, .28, .46, self.ridge, self.ridge+.4+ridge_h)


def skirt(mat, inner, outer, hi, lo, lift, spacing=.8, rafters=1.5, flare=.25):
    """Lean-to tiled roof around a taller body, four hips, lifted corners."""
    def at(side, s, t):
        half = [inner[0]+(outer[0]-inner[0])*t, inner[1]+(outer[1]-inner[1])*t]
        k = flare*abs(s)**4*t
        a, b = (0, 1) if side < 2 else (1, 0)
        sign = 1 if side % 2 else -1
        p = [0, 0, lo+(hi-lo)*(1-t)**1.2+lift*abs(s)**4*t]
        p[a], p[b] = s*(half[a]+k), sign*(half[b]+k)
        return Vector(p)
    sky, S, T = (0, 0, 99), [-1, -.85, -.6, -.3, 0, .3, .6, .85, 1], [0, .5, 1]
    for side in range(4):
        half = [(inner[side//2]+(outer[side//2]-inner[side//2])*t) for t in T]
        up = lambda p, h: (p[0], p[1], p[2]+h)
        for s, q in zip(S, S[1:]):
            for a, b in zip(T, T[1:]):
                mat.toward(shade(TILE, .75), [tuple(at(side, *v)) for v in ((s, a), (q, a), (q, b), (s, b))], sky)
            e, g = at(side, s, 1), at(side, q, 1)
            far = (e.x*4, e.y*4, e.z)
            mat.toward('7a766c', [tuple(e), tuple(g), up(g, -.1), up(e, -.1)], far)
            mat.toward(WOOD, [up(e, -.1), up(g, -.1), up(g, -.24), up(e, -.24)], far)
            i, j = at(side, s, .25), at(side, q, .25)
            mat.toward(['5c3227', '5c3227', '38241d', '38241d'], [up(e, -.24), up(g, -.24), up(j, -.35), up(i, -.35)], (0, 0, -99))
        n = round(2*half[-1]/spacing)
        for k in range(n+1):
            x = (-1+2*k/n)*(half[-1]-.1)
            t0 = max(0, (abs(x)-half[0])/(half[-1]-half[0]))
            line = [t0]+[t for t in T if t > t0+.05]
            pts = [at(side, x/(half[0]+(half[-1]-half[0])*t), t) for t in line]
            ribs(mat, pts, Vector((.09, 0, 0)) if side < 2 else Vector((0, .09, 0)))
        m = round(2*half[-1]/rafters)
        for k in range(m+1):
            s = (-1+2*k/m)*.985
            rafter(mat, '7f4a38', up(at(side, s, .4), -.42), up(at(side, s, .97), -.37))
    for a in (-1, 1):
        for side in (0, 1):
            cap(mat, [at(side, a, t) for t in (0, .5, .97)], .24, .2)
    # Flashing course where the roof meets the wall.
    for sign in (-1, 1):
        prism(mat, PLASTER, (-inner[0]-.05, sign*(inner[1]+.05), hi-.02), (inner[0]+.05, sign*(inner[1]+.05), hi-.02), .22, .16)
        prism(mat, PLASTER, (sign*(inner[0]+.05), -inner[1]-.05, hi-.02), (sign*(inner[0]+.05), inner[1]+.05, hi-.02), .22, .16)


def capped_wall(stone, tile, site, a, b, lo, hi, thick=.5, tones=('b3a48c', 'a89a83', 'bcae96', '9c907c'), stone_=2.2):
    """Rubble and earth courtyard wall under a little tiled roof."""
    a, b = Vector(a), Vector(b)
    side = Vector(((b-a).y, -(b-a).x)).normalized()*thick/2
    for p, q, s in ((a, b, side), (b, a, -side)):
        masonry(stone, Bay(p+s, q+s), FLAT, lo, hi, course=.62, stone=stone_, tones=list(tones))
    for p, d in ((a, a-b), (b, b-a)):
        stone.toward(tones[1], [(*(p-side), lo), (*(p+side), lo), (*(p+side), hi), (*(p-side), hi)], (*(p+d), hi))
    for s in (side, -side):
        eave = s*1.75
        tile.toward([shade(TILE, .8)]*2+[TILE]*2, [(*(a+eave), hi-.04), (*(b+eave), hi-.04), (*b, hi+.27), (*a, hi+.27)], (*((a+b)/2+eave*9), hi+9))
        tile.toward('6d6a62', [(*(a+eave), hi-.12), (*(b+eave), hi-.12), (*(b+eave), hi-.03), (*(a+eave), hi-.03)], (*((a+b)/2+eave*9), hi))
        tile.toward('5a564e', [(*(a+eave), hi-.12), (*(b+eave), hi-.12), (*(b+s), hi-.1), (*(a+s), hi-.1)], (*((a+b)/2), -99))
    prism(tile, '55595a', (*a, hi+.23), (*b, hi+.23), .2, .15)
    site.block([a-side, b-side, b+side, a+side], hi+.2)


def leaf(wood, bay, x, w, lo, hi, ring=False):
    """A plank door leaf, some with a painted disc and cross."""
    bay.panel(wood, '6d3a2b', x, w, lo, hi, .03)
    for u in (x+.02, x+w/2-.03, x+w-.08):
        bay.panel(wood, WOOD, u, .06, lo, hi, .05)
    for h in (lo+.1, (lo+hi)/2, hi-.2):
        bay.panel(wood, WOOD, x, w, h, h+.1, .055)
    if ring:
        c, z, R, n = x+w/2, lo+(hi-lo)*.66, w*.3, 12
        for k in range(n):
            t, u = 2*pi*k/n, 2*pi*(k+1)/n
            wood.face('9d3a2c' if k < n/2 else '3b5a78', [bay.at(c, z, .07), bay.at(c+R*cos(t), z+R*sin(t), .07), bay.at(c+R*cos(u), z+R*sin(u), .07)])


def church(stone, wood, lamps, site, top):
    X, Y = [-4.8, -2.4, 0, 2.4, 4.8], [-12+2.4*k for k in range(11)]
    floor, head = top+.55, top+3.75
    # Hilltop platform, plinth and front steps.
    for w, d, lo, hi in ((15.4, 29.4, top-4.2, top), (11.6, 26., top, floor)):
        plan = rect(0, 0, w, d)
        for a, b in zip(plan, plan[1:]+plan[:1]):
            masonry(stone, Bay(a, b), FLAT, lo, hi, course=.6 if hi == top else .28, stone=2.2 if hi == top else 2.6)
        stone.face('a39a88' if hi == top else 'aca494', [(*p, hi) for p in plan])
        site.floor(plan, hi)
        site.block(plan, hi)
    flight(stone, site, (0, -13), (0, -1), 5.4, floor, top)
    flight(stone, site, (0, -14.7), (0, -1), 4.6, top, -1.27)
    # Aisle walls: brick between posts, casements, plaster above.
    plan = [(X[0], Y[0]), (X[-1], Y[0]), (X[-1], Y[-1]), (X[0], Y[-1])]
    for side, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        bay = Bay(a, b)
        n = 4 if side % 2 == 0 else 10
        bay.panel(wood, '40251e', 0, bay.width, floor, head)
        for k in range(n):
            p, w = k*2.4+.16, 2.08
            mid = k == (4 if side == 1 else 5)
            if side == 0 or (side % 2 and mid):
                # Front bays and the arched side doors.
                door = floor+(2.35 if side == 0 else 2.1)
                for j in (0, 1):
                    leaf(wood, bay, p+.14+j*.9, .9, floor+.12, door, side == 0 and k in (1, 2))
                if side == 0:
                    bay.panel(lamps, 'd2bf98', p+.14, 1.8, door+.12, head-.42, .03)
                    for u in range(1, 6):
                        bay.panel(wood, WOOD, p+.14+.3*u-.02, .04, door+.12, head-.42, .05)
                else:
                    bay.panel(stone, BRICK[0], p, .14, floor, door, .06)
                    bay.panel(stone, BRICK[0], p+w-.14, .14, floor, door, .06)
                    N = 8
                    for j in range(N):
                        t, u = pi*j/N, pi*(j+1)/N
                        c, R = p+w/2, .9
                        mat = [bay.at(c+R*cos(v), door+.62*sin(v), .04) for v in (t, u)]
                        lamps.face('c4b48f', [bay.at(c, door, .04), *mat])
                        stone.face('b7ab96', [bay.at(c+q*cos(v), door+q*.68*sin(v), .08) for v, q in ((t, .9), (t, 1.08), (u, 1.08), (u, .9))])
                continue
            # Flemish bond is suggested by alternating long and short bricks.
            sill, lintel, top_ = floor+1., floor+2.3, head-.42
            rows = 7
            for j in range(rows):
                lo, hi = floor+(top_-floor)*j/rows, floor+(top_-floor)*(j+1)/rows
                spans = [(p, p+w)] if hi <= sill+.05 or lo >= lintel-.05 else [(p, p+.46), (p+w-.46, p+w)]
                for u, v in spans:
                    m = 2 if v-u > 1 else 1
                    for i in range(m):
                        s, t = u+(v-u)*i/m, u+(v-u)*(i+1)/m
                        c = r.choice(BRICK)
                        bay.panel(stone, [shade(c, .9)]*2+[c]*2, s, t-s-.015, lo, hi-.018, .045)
            glass = lamps if r.random() < .5 else wood
            tone = 'b9ab8c' if glass is lamps else '76847f'
            bay.panel(glass, tone, p+.5, 1.08, sill+.06, lintel-.06, .02)
            for u in (p+.44, p+w/2-.045, p+w-.53):
                bay.panel(wood, '6b3a2c', u, .09, sill-.04, lintel+.04, .07)
            for h in (sill-.04, sill+.44, sill+.86, lintel-.05):
                bay.panel(wood, '6b3a2c', p+.44, 1.2, h, h+.06, .065)
        for h, t, c, out in ((floor, .14, WOOD, .09), (head-.4, .18, WOOD, .1), (head-.2, .2, JADE, .13)):
            bay.ledge(wood, c, 0, bay.width, h, h+t, out)
    for x in X:
        for y in Y:
            if abs(x) > 4 or abs(y) > 11:
                stone.box('8f8979', x, y, .5, .5, floor, floor+.12)
                post(wood, WOOD, x, y, [(floor+.12, .17), (head, .15)], 6)
    # Five narrow couplet boards on the front posts, left blank.
    front = Bay(plan[0], plan[1])
    for x in X:
        front.panel(wood, '23282a', x+4.8-.14, .28, floor+.75, head-.62, .2)
        front.panel(wood, 'b7ad98', x+4.8-.09, .18, floor+.82, head-.69, .205)
    # Lower roof, clerestory with a window in every bay, upper roof.
    ledge, crown = top+5.35, top+7.25
    skirt(wood, (2.62, 9.82), (6.05, 13.25), ledge, head+.1, .3)
    body = [(-2.4, -9.6), (2.4, -9.6), (2.4, 9.6), (-2.4, 9.6)]
    for a, b in zip(body, body[1:]+body[:1]):
        bay = Bay(a, b)
        bay.panel(wood, PLASTER, 0, bay.width, ledge-.3, crown)
        n = round(bay.width/2.4)
        for k in range(n):
            p = k*2.4
            lit = r.random() < .6
            bay.panel(lamps if lit else wood, 'd4c39c' if lit else '7c8985', p+.3, 1.8, ledge+.42, crown-.42, .03)
            for u in (.24, .84, 1.44, 2.07):
                bay.panel(wood, '6b3a2c', p+u, .09, ledge+.36, crown-.36, .06)
            for h in (ledge+.36, ledge+.93, crown-.42):
                bay.panel(wood, '6b3a2c', p+.24, 1.92, h, h+.06, .055)
            bay.panel(wood, WOOD, p-.12, .24, ledge, crown, .08)
        bay.panel(wood, WOOD, bay.width-.12, .12, ledge, crown, .08)
        bay.ledge(wood, WOOD, 0, bay.width, ledge+.12, ledge+.28, .1)
        bay.ledge(wood, JADE, 0, bay.width, crown-.26, crown, .14)
    frame(SPIN+pi/2, FLAT, wood)
    roof = Tiled(11., 3.85, 9.55, .5, crown+.08, top+10.55, .42, .28, 1.3)
    roof.build(wood, (9.7, 2.5, crown), spacing=.75, rafters=1.5, gable='7d3c2e', ridge_h=.45)
    frame(SPIN, FLAT, wood)
    # Blank name board, round gable ornament and the copper cross.
    y = -9.55+.24
    wood.box('1f2326', 0, -9.6-.32, 2.1, .1, crown-.62, crown-.02)
    n = 14
    for k in range(n):
        t, u = 2*pi*k/n, 2*pi*(k+1)/n
        wood.face('c7b27c', [(0, y-.04, top+9.35)]+[(.36*cos(v), y-.04, top+9.35+.36*sin(v)) for v in (t, u)])
    wood.box('7d3c2e', 0, y-.07, .09, .06, top+9.05, top+9.65)
    wood.box('7d3c2e', 0, y-.07, .58, .06, top+9.31, top+9.4)
    z = top+10.95
    wood.box('6f8f80', 0, -9.3, .15, .15, z, z+1.35)
    wood.box('6f8f80', 0, -9.3, .85, .15, z+.75, z+.9)
    site.block(rect(0, 0, 9.9, 24.3), top+9.)


def gate(stone, wood, lamps, site, y, base, w, d, rise, bell=False):
    """Three bay gate, the middle roof raised when rise is positive."""
    third = w/3
    world = lambda x, v=0: (x*cos(SPIN)-(y+v)*sin(SPIN), x*sin(SPIN)+(y+v)*cos(SPIN))
    stone.box('a29a8a', 0, y, w+1., d+1., base-1.6, base+.2)
    site.floor(rect(0, y, w+1., d+1.), base+.2)
    z, head = base+.2, base+2.75
    for x in (-w/2, -third/2, third/2, w/2):
        top = head+(rise if abs(x) < w/3 else 0)
        for v in (-d/2, d/2):
            stone.box('8f8979', x, y+v, .44, .44, z, z+.14)
            post(wood, WOOD, x, y+v, [(z+.14, .16), (top, .14)], 6)
            site.block(rect(x, y+v, .36, .36), top)
    for s in (-1, 1):
        x0 = s*(third/2+third/2)
        lo, hi = x0-third/2+.14, x0+third/2-.14
        if bell and s == -1:
            # The bell bay stays open behind low rails.
            for v in (-d/2, d/2):
                for h in (.35, .95):
                    prism(wood, WOOD, (lo, y+v, z+h), (hi, y+v, z+h), .1, .12)
            for k in range(5):
                wood.box(WOOD, lo+(hi-lo)*(k+.5)/5, y-d/2, .07, .07, z, z+.95)
            c = (x0, y)
            prism(wood, WOOD, (x0, y-d/2, head-.25), (x0, y+d/2, head-.25), .2, .24)
            post(wood, '4d5a50', *c, [(z+.75, .4), (z+.85, .42), (z+1.25, .37), (z+1.65, .32), (z+1.85, .2), (z+1.9, .06)], 12)
            post(wood, '3a4038', *c, [(z+1.88, .05), (head-.2, .05)], 6)
            site.block(rect(x0, y, third-.3, d+.1), head)
        else:
            for a, b in (((lo, y-d/2), (hi, y-d/2)), ((hi, y+d/2), (lo, y+d/2))):
                bay = Bay(a, b)
                bay.panel(wood, PLASTER, 0, bay.width, z, head-.1)
                masonry(stone, Bay(bay.at(0, 0, .05)[:2], bay.at(bay.width, 0, .05)[:2]), FLAT, z, z+1.05, course=.3, stone=.7)
                bay.ledge(wood, WOOD, 0, bay.width, z+1.05, z+1.17, .08)
                bay.panel(wood, WOOD, bay.width/2-.06, .12, z+1.1, head-.1, .05)
            for x in (lo, hi):
                e = Bay((x, y+(d/2 if x == lo else -d/2)), (x, y-(d/2 if x == lo else -d/2)))
                e.panel(wood, shade(PLASTER, .9), 0, d, z, head)
            site.block(rect(x0, y, third-.1, d+.1), head)
        for v in (-d/2, d/2):
            prism(wood, JADE, (lo-.3, y+v, head-.22), (hi+.3, y+v, head-.22), .18, .24)
        for x in (lo-.14, hi+.14):
            prism(wood, JADE, (x, y-d/2-.2, head-.2), (x, y+d/2+.2, head-.2), .16, .2)
    # Open door leaves in the middle bay.
    top = head+rise
    for s in (-1, 1):
        x = s*(third/2-.1)
        q = Bay((x, y+(d/2 if s > 0 else .1)), (x, y+(.1 if s > 0 else d/2)))
        q.panel(wood, '6d3a2b', 0, q.width, z+.1, z+2.2, .02)
        back = Bay((x+.06*s, y+(.1 if s > 0 else d/2)), (x+.06*s, y+(d/2 if s > 0 else .1)))
        back.panel(wood, WOOD, 0, back.width, z+.1, z+2.2)
    for v in (-d/2, d/2):
        prism(wood, JADE, (-third/2, y+v, top-.24), (third/2, y+v, top-.24), .18, .26)
        prism(wood, WOOD, (-third/2, y+v, z+2.3), (third/2, y+v, z+2.3), .16, .16)
        bay = Bay((-third/2, y+v), (third/2, y+v)) if v < 0 else Bay((third/2, y+v), (-third/2, y+v))
        for k in range(9):
            bay.panel(wood, '6b3a2c', .2+(third-.4)*k/8-.02, .04, z+2.4, top-.2, .03)
    e = world(0)
    lamps.box('ffdca0', 0, y, .3, .3, top-.75, top-.35)
    plate = head+.05
    # Ceilings close the roofs from below.
    wood.box('54392b', 0, y, w-.1, d-.1, head-.04, head+.02)
    wood.box('54392b', 0, y, third-.1, d-.1, top-.04, top+.02)
    if rise:
        for s in (-1, 1):
            frame(SPIN, (*world(s*third, 0), 0), wood)
            Tiled(third/2+.75, d/2+.85, third/2+.05, .6, plate, plate+1.3, .22, .16, 1.2).build(wood, (third/2, d/2, plate), .85, 1.4, ridge_h=.28)
        frame(SPIN, (*e, 0), wood)
        Tiled(third/2+.95, d/2+1., third/2+.2, .6, plate+rise, plate+rise+1.5, .3, .2, 1.25).build(wood, (third/2, d/2, plate+rise), .6, 1.1, ridge_h=.34)
    else:
        frame(SPIN, (*e, 0), wood)
        Tiled(w/2+.95, d/2+1., w/2-.1, .55, plate, plate+1.6, .32, .2, 1.25).build(wood, (w/2, d/2, plate), .72, 1.3, ridge_h=.34)
    frame(SPIN, FLAT, wood)


def main():
    stone, wood, lamps = start((.55, .38, .17))
    site = Site(SPIN)
    frame(SPIN, FLAT, stone, wood, lamps)
    church(stone, wood, lamps, site, .75)
    # Small lower court between the church steps and the road, both gates in line.
    # Its east side is cut back where the lane bends round the hill.
    court, y0, y1 = -1.25, -26.4, -14.8
    plan = [(-7.6, y0), (3.7, y0), (5., -21.), (7.6, y1), (-7.6, y1)]
    stone.face('a89c83', [(*p, court) for p in plan])
    for a, b in zip(plan, plan[1:3]+plan[3:4]):
        masonry(stone, Bay(a, b), FLAT, court-3.2, court, course=.65, stone=1.9)
    masonry(stone, Bay(plan[4], plan[0]), FLAT, court-3.2, court, course=.65, stone=1.9)
    site.floor(plan, court)
    site.block(plan, court)
    gate(stone, wood, lamps, site, -20.5, court, 7.2, 2.4, 0, bell=True)
    gate(stone, wood, lamps, site, -25., court, 6.6, 2.2, .75)
    capped_wall(stone, wood, site, (-7.3, -25.), (-3.6, -25.), court-.1, court+1.55)
    capped_wall(stone, wood, site, (-7.3, -24.7), (-7.3, -16.4), court-.1, court+1.55)
    capped_wall(stone, wood, site, (3.7, -24.7), (4.7, -20.9), court-.1, court+1.55)
    capped_wall(stone, wood, site, (4.7, -20.3), (6.7, -16.4), court-.1, court+1.55)
    capped_wall(stone, wood, site, (-6.9, -20.5), (-3.9, -20.5), court-.1, court+1.45)
    capped_wall(stone, wood, site, (3.8, -20.5), (4.5, -20.5), court-.1, court+1.45)
    flight(stone, site, (0, y0), (0, -1), 4., court, -3.2, .3, .17)
    save('ganghwa-anglican-church', site, stone, wood, lamps)


if __name__ == '__main__':
    main()

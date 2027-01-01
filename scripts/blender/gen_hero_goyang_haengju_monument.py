"""Summit of Haengju Fortress: battle monument, eight sided pavilion, stele
pavilion and the visitor hall with crossed gables.

World frame: blender x east, y north, z 0 = ground at the origin.
Outlines of the pavilion and the hall are mapped, both follow photographs.
The monument follows its aerial view and its long shadow only.
Run with --site to print the collision and the walkable floors as JSON.
"""
from math import cos, pi, radians, sin, tan
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ganghwa_bomunsa import (
    CREAM, DARKGREEN, DOWN, GOLD, GREEN, MORTAR, RED, UP, Bay, Place, Tiles, Vector, at, bracket, hall, line, plinth, post, prism, rect,
    save, shade, start, steps)

WHITE, TILE = 'd6d0c0', '4b4d4c'


class Cone(Tiles):
    """Roof over a regular polygon with lifted corners, n sides, radius r."""
    def __init__(self, n, r, eave, peak, lift=.8, curve=1.5):
        self.n, self.r, self.inner = n, r, r*cos(pi/n)
        self.eave, self.peak, self.lift, self.curve, self.plain = eave, peak, lift, curve, False

    def surface(self, k):
        a = 2*pi*k/self.n-pi/2
        c, s = cos(a), sin(a)

        def f(x, t, sign=1):
            w = max(.01, t*self.r*sin(pi/self.n))
            q = max(-1, min(1, x/w))
            out = t*self.inner+.25*abs(q)**3*t**3
            z = self.eave+(self.peak-self.eave)*max(0, 1-t)**self.curve+self.lift*abs(q)**3*t**2
            return (c*out-s*x*(1+.03*t*abs(q)**3), s*out+c*x*(1+.03*t*abs(q)**3), z)
        return f

    def build(self, mat, wall_r, wall_z, spacing, segs, rafters=.5, tile=.13, color=TILE, seed=4):
        self.rng, self.caps = Random(seed), True
        half = self.r*sin(pi/self.n)
        up = lambda p, h: (p[0], p[1], p[2]+h)
        for k in range(self.n):
            f = self.surface(k)
            self.rows(mat, f, half, .04, lambda x: min(1, abs(x)/half), segs, spacing, 1, color, tile)
            a = 2*pi*k/self.n-pi/2
            c, s = cos(a), sin(a)
            wall = lambda x: Vector((c*wall_r*cos(pi/self.n)-s*x*wall_r/self.r, s*wall_r*cos(pi/self.n)+c*x*wall_r/self.r, wall_z))
            xs = [-half+2*half*i/4 for i in range(5)]
            for u, v in zip(xs, xs[1:]):
                p, q = Vector(f(u, 1)), Vector(f(v, 1))
                mat.toward(DARKGREEN, [up(p, -.08), up(q, -.08), up(q, -.32), up(p, -.32)], (c*99, s*99, p.z))
                mat.toward([shade(DARKGREEN, .9)]*2+[shade(DARKGREEN, .5)]*2, [up(p, -.32), up(q, -.32), wall(v), wall(u)], DOWN)
            m = round(2*half/rafters)
            for i in range(m+1):
                x = half*(-.95+1.9*i/m)
                tip, root = Vector(up(f(x, .97), -.42)), wall(x)-Vector((0, 0, .06))
                e = Vector((-s, c, 0))*.07
                mat.toward(GREEN, [root-e, root+e, tip+e, tip-e], DOWN)
                mat.toward('b9744f', [tip-e, tip+e, tip+e+Vector((0, 0, .14)), tip-e+Vector((0, 0, .14))], tip*99)
                for j in (-1, 1):
                    mat.toward(shade(DARKGREEN, 1.2), [root+e*j, tip+e*j, tip+e*j+Vector((0, 0, .14))], root+e*j*999)
            hip = [up(f(half*t, t), .02) for t in (.05, .3, .55, .8, .985)]
            line(mat, MORTAR, color, hip, .26, .28)
            mat.box(shade(color, .8), hip[-1][0], hip[-1][1], .32, .32, hip[-1][2]+.1, hip[-1][2]+.55)


def pavilion(mats, site):
    """Deogyangjeong: eight red columns on three round-cut steps."""
    stone, wood, lamps = mats
    ring = lambda r, n=8: [(r*cos(2*pi*(i+.5)/n-pi/2), r*sin(2*pi*(i+.5)/n-pi/2)) for i in range(n)]
    for k in range(3):
        r, z = 6.7-.42*k, .17+.17*k
        plan = ring(r)
        for a, b in zip(plan, plan[1:]+plan[:1]):
            Bay(a, b).panel(stone, shade('aaa496', .95), 0, (Vector(a)-Vector(b)).length, -5 if k == 0 else z-.17, z)
        inner = ring(r-.42)
        for a, b, p, q in zip(plan, plan[1:]+plan[:1], inner, inner[1:]+inner[:1]):
            stone.face(shade('b9b3a6', .97+.03*k), [(*a, z), (*b, z), (*q, z), (*p, z)])
        if k == 2:
            stone.face('beb8ab', [(*p, z) for p in inner])
        site.floor(plan, z)
    floor, top = .51, 4.35
    cols = ring(4.35)
    for x, y in cols:
        post(stone, 'aba597', x, y, [(floor, .4), (floor+.2, .3)], 8)
        post(wood, RED, x, y, [(floor+.2, .22), (top-.75, .21)], 8)
        post(wood, GREEN, x, y, [(top-.75, .225), (top, .225)], 8)
        site.block(rect(x, y, .5, .5), top)
    for i, (a, b) in enumerate(zip(cols, cols[1:]+cols[:1])):
        bay = Bay(a, b)
        for lo, hi, w, tone in ((top-.42, top-.08, .2, DARKGREEN), (top-.08, top+.1, .36, RED), (top+.72, top+.9, .24, GREEN)):
            prism(wood, tone, (*a, lo), (*b, lo), w, hi-lo)
        bay.panel(wood, shade(DARKGREEN, .8), 0, bay.width, top+.1, top+.72)
        Bay(b, a).panel(wood, shade(DARKGREEN, .7), 0, bay.width, top+.1, top+.72)
        for u in (0, .33, .67):
            p = bay.at(bay.width*u, 0)
            o = bay.out if u else Vector(a)
            bracket(wood, p[0], p[1], (o.x, o.y), top+.12, .72, .85 if u else 1.1, .4)
        # Carved wing under each beam end.
        for u, k in ((.25, 1), (bay.width-.25, -1)):
            for side in (1, -1):
                f = [bay.at(u, top-.42), bay.at(u+k*.8, top-.42), bay.at(u, top-.95)]
                wood.toward('8a9a5a', f, bay.at(u, top, side*99))
        # Stone benches between the columns, open toward the entrance.
        if i not in (0, 4, 7):
            m = Vector(a).lerp(Vector(b), .5)*.93
            for q in (-.6, .6):
                c = m+bay.u*q
                stone.box('8f897c', c.x, c.y, .26, .26, floor, floor+.36)
            prism(stone, 'b6b0a3', (*(m-bay.u*1.05), floor+.36), (*(m+bay.u*1.05), floor+.36), .5, .13)
    roof = Cone(8, 6.65, 5.55, 8.2, .75)
    roof.build(wood, 4.75, top+.95, .55, 4)
    post(wood, MORTAR, 0, 0, [(7.9, .5), (8.3, .45), (8.45, .22), (8.65, .36), (8.85, .3), (9.1, .05)], 8)
    wood.toward(GOLD, [(-1.02, -4.9, top+.05), (1.02, -4.9, top+.05), (1.02, -5.15, top+.98), (-1.02, -5.15, top+.98)], (0, -99, 4))
    wood.toward('26282a', [(-.92, -4.97, top+.13), (.92, -4.97, top+.13), (.92, -5.18, top+.9), (-.92, -5.18, top+.9)], (0, -99, 4))


def monument(stone, site):
    """White stone shaft with sweeping sides on a paved terrace."""
    plinth(stone, site, 0, 0, 17.5, 9.6, .5, -4, course=.8, block=2.2, tones=('b2aca0', 'a8a296', 'bab4a8'), cap='c4bfb2')
    steps(stone, site, 0, -4.8, (0, -1), 6.5, .5, -.4, 5, .34)
    r = Random(1970)
    for i in range(7):
        for j in range(4):
            a, b, c, d = -8.6+17.2*i/7, -8.6+17.2*(i+1)/7, -4.7+9.4*j/4, -4.7+9.4*(j+1)/4
            stone.face(shade('bdb7aa', r.uniform(.92, 1.06)), [(a, c, .52), (b, c, .52), (b, d, .52), (a, d, .52)])
    cy, top = 1.2, 15.2
    stone.box('b3ada1', 0, cy, 6., 4., .5, .85)
    stone.box('bfb9ad', 0, cy, 5.4, 3.4, .85, 1.2)
    rings = []
    for k in range(13):
        t = k/12
        w, d = .5+1.7*(1-t)**2.6+.18*(1-t), .36+.95*(1-t)**2.4+.14*(1-t)
        rings.append([(sx*w, cy+sy*d, 1.2+(top-1.2)*t) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        for i in range(4):
            j = (i+1) % 4
            m = [Vector(a[i]).lerp(Vector(a[j]), .5), Vector(b[i]).lerp(Vector(b[j]), .5)]
            for p, q, u, v in ((a[i], m[0], m[1], b[i]), (m[0], a[j], b[j], m[1])):
                tone = shade('dcd8ce', r.uniform(.95, 1.03))
                stone.toward([shade(tone, .95)]*2+[tone]*2, [p, q, u, v], (p[0]*99, (p[1]-cy)*99, p[2]))
    stone.toward('dcd8ce', rings[-1], UP)
    # A plain dark panel stands where the inscription is.
    stone.box('8f8b82', 0, cy-1.75, 2.2, .3, 1.2, 2.7)
    # Low flanking walls and two blank tablets on the terrace.
    for s in (-1, 1):
        stone.box('c6c1b5', s*6.1, 3.6, 4.2, .55, .5, 2.1)
        stone.box('9a958a', s*6.1, 3.3, 3.5, .08, .8, 1.85)
        stone.box('b3ada1', s*5.6, -2.6, 1.7, .8, .5, .85)
        stone.box('d0cbc0', s*5.6, -2.6, 1.3, .35, .85, 2.35)
        site.block(rect(s*6.1, 3.6, 4.2, .6), 2.1)
        site.block(rect(s*5.6, -2.6, 1.7, .8), 2.35)
    site.block(rect(0, cy, 5.4, 3.4), 6)


def skirt(mat, outer, inner, lo, hi, pitch=.75, color=TILE):
    """Lower roof: a band of tile rows between two outlines."""
    r = Random(9)
    for i, (a, b) in enumerate(zip(outer, outer[1:]+outer[:1])):
        p, q = inner[i], inner[(i+1) % len(inner)]
        a, b, p, q = (Vector(v) for v in (a, b, p, q))
        n = max(1, round((b-a).length/pitch))
        out = Bay(a, b).out
        for k in range(n):
            tone = shade(color, r.uniform(.88, 1.12))
            u, m, v = k/n, (k+.5)/n, (k+1)/n
            for s, t, za, zb in ((u, m, 0, .12), (m, v, .12, 0)):
                quad = [(*a.lerp(b, s), lo+za), (*a.lerp(b, t), lo+zb), (*p.lerp(q, t), hi+zb), (*p.lerp(q, s), hi+za)]
                mat.toward([shade(tone, 1.4 if z else .9) for z in (za, zb, zb, za)], quad, UP)
        far = (*((a+b)/2+out*99), lo)
        mat.toward(WHITE, [(*a, lo), (*b, lo), (*b, lo-.38), (*a, lo-.38)], far)
        mat.toward(shade(WHITE, .7), [(*a, lo-.38), (*b, lo-.38), (*q, lo-.3), (*p, lo-.3)], DOWN)
        w = (a-p).length
        if w > .1:
            line(mat, MORTAR, color, [(*a.lerp(p, .02), lo+.08), (*a.lerp(p, .5), (lo+hi)/2+.05), (*p, hi+.08)], .26, .24)


def cross(w, d, a, b):
    """Plus outline: a wide bar w by b and a long bar a by d, centred."""
    w, d, a, b = w/2, d/2, a/2, b/2
    return [(-a, -d), (a, -d), (a, -b), (w, -b), (w, b), (a, b), (a, d), (-a, d), (-a, b), (-w, b), (-w, -b), (-a, -b)]


def visitor_hall(mats, site):
    """White concrete columns, lower tiled roof and two crossed gables."""
    stone, wood, lamps = mats
    base = cross(24.2, 27.6, 14.8, 19.6)
    for k, g in enumerate((0, .35)):
        plan = [(x-(g if x > 0 else -g), y-(g if y > 0 else -g)) for x, y in base]
        z = .22+.22*k
        for a, b in zip(plan, plan[1:]+plan[:1]):
            bay = Bay(a, b)
            bay.panel(stone, 'b5afa2', 0, bay.width, -7 if k == 0 else z-.22, z)
            if k == 0:
                stone.face('bbb5a8', [bay.at(0, z), bay.at(bay.width, z), bay.at(bay.width, z, -.36), bay.at(0, z, -.36)])
        # The plus outline is laid out as three plain rectangles.
        for u, v in (((-14.8/2+g, -27.6/2+g), (14.8/2-g, 27.6/2-g)), ((-24.2/2+g, -19.6/2+g), (-14.8/2+g, 19.6/2-g)), ((14.8/2-g, -19.6/2+g), (24.2/2-g, 19.6/2-g))):
            q = [(u[0], u[1]), (v[0], u[1]), (v[0], v[1]), (u[0], v[1])]
            if k:
                stone.face('c1bbae', [(*p, z) for p in q])
                site.floor(q, z)
    site.block(base, .44)
    floor, top = .44, 4.1
    steps(stone, site, 0, -13.8, (0, -1), 6., .44, -.02, 3, .36)
    core = cross(17.6, 20.6, 10.4, 13.4)
    r = Random(5)
    for i, (a, b) in enumerate(zip(core, core[1:]+core[:1])):
        bay = Bay(a, b)
        bay.panel(wood, WHITE, 0, bay.width, floor, top+.2)
        n = max(1, round(bay.width/2.5))
        w = bay.width/n
        for k in range(n):
            u = w*k+.28
            bay.panel(wood, '5a4131', u, w-.56, floor+.05, top-.65, .03)
            for j in range(3):
                x = u+.09+(w-.74)*j/3
                bay.panel(lamps, shade('8b8468', r.uniform(.85, 1.1)), x, (w-.74)/3-.05, floor+.75, top-.8, .045)
                bay.panel(wood, '6d4f39', x, (w-.74)/3-.05, floor+.15, floor+.65, .045)
            bay.panel(wood, '5a4131', u, w-.56, top-1.45, top-1.35, .06)
        site.block([bay.at(0, 0)[:2], bay.at(bay.width, 0)[:2], bay.at(bay.width, 0, -.3)[:2], bay.at(0, 0, -.3)[:2]], top)
    rim = cross(21.6, 25., 13.2, 17.2)
    for a, b in zip(rim, rim[1:]+rim[:1]):
        bay = Bay(a, b)
        n = 3 if bay.width > 13 else max(1, round(bay.width/3.3))
        prism(wood, WHITE, (*a, top-.1), (*b, top-.1), .34, .45)
        for k in range(n):
            x, y, _ = bay.at(bay.width*k/n, 0)
            post(wood, WHITE, x, y, [(floor, .3), (floor+.12, .24), (top-.1, .22)], 8)
            site.block(rect(x, y, .45, .45), top)
    skirt(wood, cross(25.6, 29., 17., 21.), cross(18., 21.2, 11.4, 14.2), 4.55, 6.1)
    for a, b in zip(*(lambda c: (c, c[1:]+c[:1]))(cross(18., 21.2, 11.4, 14.2))):
        bay = Bay(a, b)
        bay.panel(wood, WHITE, 0, bay.width, 5.9, 6.75)
    # Crossed gables with grey brick fields.
    style = dict(color=TILE, spacing=.75, segs=2, rafters=0, rear=1, gable='77756f', eaves='bdb7a8', trim=WHITE, parts=4)
    sx, sy, sz = site.shift
    Tiles(11.4, 7., 6.65, 11.2, lift=.35).build(wood, (9.6, 5.9, 6.7), seed=31, **style)
    at(site, mats, site.spin+pi/2, sx, sy, sz)
    Tiles(13., 7., 6.65, 11.2, lift=.35).build(wood, (11.2, 5.9, 6.7), seed=32, **style)
    at(site, mats, site.spin-pi/2, sx, sy, sz)
    for s in (0, 1):
        post(wood, MORTAR, 0, 0, [(11.2, .4), (11.8, .34), (12.05, .16), (12.4, .05)], 8) if s else None
    y0 = -12.9
    wood.toward('24272a', [(-1.2, y0, top-.85), (1.2, y0, top-.85), (1.2, y0-.1, top-.1), (-1.2, y0-.1, top-.1)], (0, -99, 4))


def main():
    mats = stone, wood, lamps = start((.36, .235, .11))
    site = Place(0)
    go = lambda deg, x, y, z: at(site, mats, radians(deg), x, y, z)
    go(-38, -1.2, 1.6, .7)
    monument(stone, site)
    go(-24, -23.7, -58.9, GROUND_PAVILION)
    pavilion(mats, site)
    go(-7.5, 12.3, 60.3, GROUND_HALL)
    visitor_hall(mats, site)
    # Tiled shelter of the older stele, below the terrace.
    go(-38, -11.4, -18.6, GROUND_STELE)
    plinth(stone, site, 0, 0, 5.6, 5., .45, -3.5, tones=('a39d90', '979286', 'aca598'))
    steps(stone, site, 0, -2.5, (0, -1), 1.8, .45, -.3, 4)
    hall(mats, site, 3.6, 3., 1, 1, Tiles(3.4, 3.1, 4.2, 6.3, 1.5, .5, .6), 2.9, .45, open_=True, brackets=1, reach=.6, bh=.55, col=.16,
         tiles=dict(spacing=.5, rafters=.55, segs=2, seed=35, color=TILE))
    stone.box('8d887d', 0, 0, 1.5, .9, .45, .95)
    stone.box('55565a', 0, 0, .95, .28, .95, 2.7)
    site.block(rect(0, 0, 1.5, .9), 2.7)
    save('goyang-haengju-monument', site, *mats)


GROUND_PAVILION, GROUND_HALL, GROUND_STELE = -9.4, 2.7, -4.1


if __name__ == '__main__':
    main()

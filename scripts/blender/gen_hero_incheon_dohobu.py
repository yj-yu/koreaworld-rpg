"""Office of the Incheon Dohobu, rebuilt in 2001 on the slope below Munhaksan.

World frame: blender x east, y north, origin in the lower part of the rear
courts. Places, turns, roof sizes, courts, terraces and paths follow a
satellite picture and the map outlines. The records give a guest hall about
30 m long with a raised centre and two wings, a head office hall and a range
of gates and side halls. Bays, heights, joinery and colours are estimates.
"""
from math import pi
from pathlib import Path
import sys


sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_ganghwa_anglican_church as church
import gen_hero_ganghwa_goryeo_palace as old
from gen_hero_fort_ganghwa_gwangseongbo import Bay, Ground, Mat, Site, flight, frame, masonry, rect, save, start
from gen_hero_ganghwa_goryeo_palace import Spot, Vector, fence, gatehouse, hall, shade

old.GROUND = GROUND = Ground(-40, -55, 5, 34.6, '''
47.6 47.6 47.6 47.9 48.2 48.6 49.0 49.6 50.2 51.1 52.0 52.9 53.7 54.2 54.5 54.3 53.8 53.1 52.4
46.4 46.4 46.5 46.8 47.2 47.5 48.0 48.4 49.0 49.6 50.3 51.0 51.7 52.1 52.5 52.4 52.0 51.4 50.7
45.5 45.6 45.7 45.9 46.2 46.6 47.0 47.4 47.8 48.2 48.7 49.1 49.7 50.1 50.5 50.5 50.2 49.8 49.2
44.6 44.6 44.7 44.9 45.1 45.5 45.8 46.1 46.4 46.7 47.0 47.3 47.6 48.0 48.3 48.3 48.1 47.7 47.2
43.7 43.7 43.7 43.8 44.0 44.3 44.5 44.7 44.9 45.0 45.2 45.4 45.6 45.9 46.1 46.1 45.9 45.5 45.0
42.8 42.7 42.7 42.8 42.9 43.0 43.1 43.2 43.2 43.3 43.3 43.5 43.6 43.7 43.8 43.7 43.5 43.1 42.6
41.9 41.9 41.9 41.9 41.9 41.9 41.8 41.8 41.8 41.7 41.7 41.7 41.7 41.7 41.7 41.5 41.3 40.9 40.6
41.2 41.2 41.2 41.2 41.1 40.9 40.7 40.6 40.5 40.3 40.2 40.0 39.9 39.8 39.6 39.4 39.2 39.0 38.7
40.6 40.6 40.6 40.5 40.3 40.0 39.8 39.5 39.3 39.0 38.8 38.5 38.2 37.9 37.7 37.5 37.4 37.3 37.2
39.8 39.8 39.7 39.5 39.2 38.8 38.5 38.1 37.8 37.5 37.2 36.9 36.5 36.2 35.9 35.7 35.6 35.7 35.7
38.9 38.8 38.6 38.4 37.9 37.4 37.0 36.6 36.3 36.0 35.6 35.3 34.9 34.4 34.0 33.9 34.0 34.2 34.4
37.9 37.6 37.4 36.9 36.3 35.8 35.2 34.9 34.6 34.3 34.0 33.6 33.2 32.7 32.4 32.3 32.5 32.8 33.2
36.7 36.5 36.1 35.5 34.9 34.2 33.6 33.3 33.0 32.8 32.4 32.0 31.6 31.3 31.0 30.9 31.2 31.6 32.0
35.6 35.2 34.8 34.2 33.4 32.7 32.1 31.8 31.5 31.3 31.0 30.6 30.2 29.9 29.7 29.7 30.0 30.4 31.0
34.3 34.0 33.5 32.9 32.1 31.4 30.8 30.5 30.3 30.0 29.6 29.3 29.0 28.8 28.7 28.9 29.2 29.6 30.0
32.7 32.4 32.0 31.4 30.8 30.2 29.7 29.3 28.9 28.6 28.3 28.0 27.9 27.8 27.8 28.0 28.3 28.6 29.0
30.9 30.6 30.3 29.9 29.5 29.1 28.6 28.1 27.6 27.2 27.0 26.8 26.8 26.9 27.0 27.2 27.5 27.7 27.9
29.1 28.8 28.5 28.4 28.2 28.0 27.6 27.0 26.4 25.9 25.7 25.7 25.9 26.1 26.4 26.6 26.7 26.8 26.9
27.7 27.3 27.1 27.1 27.1 27.0 26.7 26.1 25.4 24.9 24.8 24.9 25.2 25.5 25.8 26.0 26.0 26.0 26.1
26.6 26.2 25.9 25.9 26.1 26.1 25.9 25.3 24.7 24.3 24.2 24.3 24.7 25.1 25.4 25.5 25.5 25.5 25.5
26.1 25.7 25.4 25.3 25.4 25.5 25.3 24.9 24.4 24.1 24.0 24.1 24.4 24.7 25.1 25.2 25.2 25.1 25.3
25.8 25.4 25.2 25.1 25.1 25.1 24.9 24.6 24.2 23.9 23.8 23.9 24.1 24.5 24.8 25.0 25.0 25.0 25.1
25.7 25.4 25.2 25.1 25.0 24.9 24.6 24.3 24.0 23.8 23.7 23.8 23.9 24.3 24.7 24.9 25.0 25.0 25.0''')
FLAT = old.FLAT
SAND, PATH, STEP = 'b9a88b', '8a8479', 'b7b0a3'


# Ten roofs share one model here, so ridges, rafters and tile rows use fewer faces.
def slim_cap(mat, path, w, h, t=.1):
    path = [Vector(p) for p in path]
    d = path[-1]-path[0]
    k, up = Vector((-d.y, d.x, 0)).normalized(), Vector((0, 0, 1))
    if len(path) > 3:
        path = [path[0], path[len(path)//2], path[-1]]
    for a, b in zip(path, path[1:]):
        for s in (-1, 1):
            e = k*w*.5*s
            mat.toward(old.PLASTER, [a+e, b+e, b+e*1.2+up*h, a+e*1.2+up*h], (a+b)/2+k*s*99)
        e = k*w*.62
        mat.toward(old.TILE, [a-e+up*(h+t), b-e+up*(h+t), b+e+up*(h+t), a+e+up*(h+t)], (a+b)/2+up*99)
    for a, s in ((path[0], -1), (path[-1], 1)):
        mat.toward(old.PLASTER, [a-k*w*.5, a+k*w*.5, a+k*w*.6+up*(h+t), a-k*w*.6+up*(h+t)], a+d*s)


def slim_rafter(mat, color, a, b, w=.14, h=.12):
    a, b = Vector(a), Vector(b)
    k, z = Vector((a.y-b.y, b.x-a.x, 0)).normalized()*w/2, Vector((0, 0, h))
    mat.toward(shade(color, .85), [a-k, b-k, b+k, a+k], (a+b)/2-z*999)
    mat.toward(shade(color, 1.2), [b-k, b+k, b+k+z, b-k+z], b*2-a)


def slim_ribs(mat, pts, w):
    church.keep_ribs(mat, [pts[0], pts[-1]] if len(pts) == 3 else pts, w)


def slim_masonry(mat, bay, f, lo, hi, holes=(), course=.52, stone=1.25, **kw):
    if hi-lo > 1.4:        # one long row for the part in the ground
        bay.panel(mat, '8b867b', 0, bay.width, lo, hi-1.2)
        lo = hi-1.2
    masonry(mat, bay, f, lo, hi, holes, max(course, .6), max(stone, 1.2)*1.7, **kw)


def slim_leaf(wood, bay, x, w, lo, hi, ring=False):
    for k in range(2):
        bay.panel(wood, ('6d3a2b', '63352a')[k], x+w*k/2, w/2, lo, hi, .03)
    for h in (lo+.2, hi-.4):
        bay.panel(wood, old.WOOD, x, w, h, h+.12, .055)


class SlimGabled(old.Gabled):
    def build(self, mat, wall, spacing=.6, rafters=.9, **kw):
        super().build(mat, wall, max(spacing, 2.4), max(rafters, 5), **kw)


def slim_ledge(bay, mat, color, x, w, base, top, depth):
    """A beam on a wall without its hidden back."""
    p, q = bay.at(x, 0)[:2], bay.at(x+w, 0)[:2]
    e, f = bay.at(x, 0, depth)[:2], bay.at(x+w, 0, depth)[:2]
    mat.face(color, [(*e, base), (*f, base), (*f, top), (*e, top)])
    mat.face(shade(color, 1.1), [(*e, top), (*f, top), (*q, top), (*p, top)])
    mat.face(shade(color, .7), [(*p, base), (*q, base), (*f, base), (*e, base)])


def slim_box(mat, color, x, y, w, d, lo, hi):
    """Posts stand between a base and a beam, so they need no ends."""
    for bay in map(Bay, rect(x, y, w, d), rect(x, y, w, d)[1:]+rect(x, y, w, d)[:1]):
        bay.panel(mat, color, 0, bay.width, lo, hi)
    if hi-lo < 1.5 or w > 1:
        mat.face(color, [(*p, hi) for p in rect(x, y, w, d)])
    if w > 1:
        mat.face(shade(color, .8), [(*p, lo) for p in reversed(rect(x, y, w, d))])


Bay.ledge, Mat.box = slim_ledge, slim_box
church.keep_ribs = church.ribs
for module in (old, church):
    module.cap, module.rafter, module.ribs = slim_cap, slim_rafter, slim_ribs
    module.masonry, module.leaf = slim_masonry, slim_leaf
old.Gabled = SlimGabled


def bank(stone, a, b, y, hi=.2):
    """Low stone edge along a terrace, following the ground."""
    n = max(1, round((b-a)/7))
    for k in range(n):
        u, v = a+(b-a)*k/n, a+(b-a)*(k+1)/n
        p, q = GROUND(u, y+.5)+hi, GROUND(v, y+.5)+hi
        stone.face(shade('a49c8d', old.r.uniform(.9, 1.08)), [(u, y, p-1.4), (v, y, q-1.4), (v, y, q), (u, y, p)])
        stone.face('b5ad9e', [(u, y, p), (v, y, q), (v, y+.45, q), (u, y+.45, p)])


def drape(stone, site, x0, x1, y0, y1, color, up, cell=5., skip=()):
    """Trodden sand or paving that follows the terrain."""
    nx, ny = max(1, round((x1-x0)/cell)), max(1, round((y1-y0)/cell))
    for i in range(nx):
        for j in range(ny):
            a, b = x0+(x1-x0)*i/nx, y0+(y1-y0)*j/ny
            c, d = a+(x1-x0)/nx, b+(y1-y0)/ny
            if any(a >= s[0] and c <= s[1] and b >= s[2] and d <= s[3] for s in skip):
                continue
            q = [(a, b), (c, b), (c, d), (a, d)]
            stone.face(shade(color, old.r.uniform(.97, 1.03)), [(*p, GROUND(*p)+up) for p in q])
    site.plat.append({'pts': site.pts([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 'd': up})


def put(site, mats, x, y, level, spin=0.):
    return Spot(site, spin, (x, y, level), *mats, land=GROUND)


def stairs(stone, site, x, y0, y1, w):
    """Broad steps up a terraced bank, y0 at the foot."""
    lo, hi = GROUND(x, y0)+.1, GROUND(x, y1)+.12
    n = max(1, round((hi-lo)/.19))
    flight(stone, site, (x, y1), (0, -1), w, hi, lo, (y1-y0)/n, .19)
    for s in (-1, 1):
        a = x+s*(w/2+.2)
        q = [(a-.2, y0), (a+.2, y0), (a+.2, y1), (a-.2, y1)]
        z = [lo+.22, lo+.22, hi+.22, hi+.22]
        stone.face(STEP, [(*p, h) for p, h in zip(q, z)])
        for i, j in ((0, 1), (1, 2), (3, 0)):
            stone.face(shade(STEP, .8), [(*q[i], z[i]-1.2), (*q[j], z[j]-1.2), (*q[j], z[j]), (*q[i], z[i])])


def gate(stone, wood, lamps, site, mats, x, y, level):
    """Three doors in a row under a stepped roof, on a low stone pad."""
    g = put(site, mats, x, y, level)
    pad = rect(0, 0, 9.6, 4.6)
    for a, b in zip(pad, pad[1:]+pad[:1]):
        masonry(stone, Bay(a, b), FLAT, -2.6, 0, course=.9, stone=2.4)
    stone.face('a39b8b', [(*p, 0) for p in pad])
    g.floor(pad, 0)
    low = GROUND(x, y-3.6)+.1-level
    if low < -.15:
        flight(stone, g, (0, -2.3), (0, -1), 8.4, 0, low, .36, .17)
    gatehouse(stone, wood, lamps, g)
    g.close()


def main():
    stone, wood, lamps = start((.5, .33, .15))
    site, mats = Site(0), (stone, wood, lamps)
    AX, BX = -9.4, 24.6
    plain = dict(over=1.0, high=1.9, plinth=.5, deep=1.9, spacing=2.4, rafters=4.2, steps=())

    # Guest hall: a raised centre between two lower wings on one terrace.
    g = put(site, mats, AX, 35.4, 10.3)
    hall(stone, wood, lamps, g, [-4.2, -1.45, 1.45, 4.2], [-2.7, 2.7], .95, 4.55, ('ddd', 'w', 'www', 'w'), over=1.35,
         high=3.0, gabled=True, round_=True, plinth=1.2, deep=1.9, spacing=1.6, rafters=2., steps=((0, 3.2),), brackets=2)
    for s in (-1, 1):
        a, b = (s*5.35, s*13.7)
        X = sorted([a, a+(b-a)/3, a+(b-a)*2/3, b])
        side = ('dod' if s > 0 else 'dod', 'w', 'www', 'w')
        hall(stone, wood, lamps, g, X, [-2.4, 2.4], .7, 3.65, side, over=1.2, high=2.35, gabled=True, round_=True,
             plinth=.9, deep=1.9, spacing=2.4, rafters=3., steps=((s*9.5, 2.),))
    g.close()

    # Head office hall, five bays with an open floor in the middle.
    g = put(site, mats, 26.4, 23.0, 6.0)
    X = [-6.6, -4.0, -1.35, 1.35, 4.0, 6.6]
    hall(stone, wood, lamps, g, X, [-3., -1.2, 3.], .9, 4.3, ('ddodd', 'ww', 'wdwdw', 'ww'), over=1.6, high=3.3,
         round_=True, plinth=1.1, deep=1.9, spacing=2.4, rafters=2.2, steps=((-1.8, 2.8),))
    g.close()

    # Gates of the two rear courts. The eastern one sits in a long range of rooms.
    gate(stone, wood, lamps, site, mats, AX-.8, -4.7, GROUND(AX, -4.7)+.45)
    e = max(GROUND(BX+d, -3.4) for d in (-4, 0, 4))+.25
    gate(stone, wood, lamps, site, mats, BX, -5.1, e)
    for a, b, n in ((13.6, 19.0, 2), (30.2, 38.6, 3)):
        m = (a+b)/2
        g = put(site, mats, m, -5.1, GROUND(m, -5.1)+.1)
        hall(stone, wood, lamps, g, [a-m+(b-a)*k/n for k in range(n+1)], [-1.5, 1.5], .45, 2.85,
             ('wdw'[:n], 'w', 'dwd'[:n], 'w'), gabled=True, **{**plain, 'high': 1.6, 'over': .8})
        g.close()

    # Small shrine in the west corner of the guest court.
    g = put(site, mats, -25.2, 12.3, GROUND(-25.2, 12.3)+.35)
    hall(stone, wood, lamps, g, [-2.4, 0, 2.4], [-1.6, 1.6], .5, 2.9, ('dd', 'w', 'ww', 'w'), gabled=True,
         **{**plain, 'high': 1.6, 'steps': ((0, 1.8),)})
    g.close()

    # Court below the eastern gate: main hall, west range, link and low east end.
    level = GROUND(29.3, -22.4)+.45
    g = put(site, mats, 29.8, -23.2, level)
    hall(stone, wood, lamps, g, [-5.7, -2.9, 0, 2.9, 5.7], [-3.1, 0, 3.1], .8, 4.0, ('dood', 'ww', 'dwwd', 'ww'), over=1.6,
         high=3.4, plinth=.8, deep=1.9, spacing=2.4, rafters=3.4, steps=((0, 3.),))
    g.close()
    g = put(site, mats, 39.4, -24.2, level)
    hall(stone, wood, lamps, g, [-2.6, 0, 2.6], [-1.6, 1.6], .5, 2.8, ('wd', 'w', 'ww', 'w'), gabled=True, **plain)
    g.close()
    g = put(site, mats, 20.4, -22.2, level)
    hall(stone, wood, lamps, g, [-2.4, 0, 2.4], [-1.7, 1.7], .5, 2.9, ('oo', 'o', 'ww', 'o'), gabled=True, **plain)
    g.close()
    g = put(site, mats, 14.2, -15.3, GROUND(14.2, -15.3)+.45, pi/2)
    hall(stone, wood, lamps, g, [-6.6, -3.9, -1.3, 1.3, 3.9, 6.6], [-2.6, 2.6], .6, 3.4, ('dwddw', 'w', 'wwwww', 'w'), over=1.35,
         high=2.7, plinth=.6, deep=1.9, spacing=1.7, rafters=3.6, steps=((0, 2.),))
    g.close()

    # Guards' hall in the lower square, its ridge down the slope and its front west.
    g = put(site, mats, -.4, -24.4, GROUND(-.4, -24.4)+.6, -pi/2)
    hall(stone, wood, lamps, g, [-4.2, -1.4, 1.4, 4.2], [-2.8, 2.8], .7, 3.6, ('dod', 'w', 'www', 'w'), over=1.35, high=2.8,
         gabled=True, plinth=.7, deep=1.9, spacing=2.4, rafters=3., steps=((0, 2.4),))
    g.close()

    # Sand courts, slab paths, terraced banks with their stairs.
    drape(stone, site, -31.6, 6.8, -3.6, 31, SAND, .1, skip=((-28, 2, 29.5, 40),))
    drape(stone, site, 8, 40.6, -3, 34, SAND, .1)
    drape(stone, site, -35, 5.4, -33, -7.4, SAND, .1)
    drape(stone, site, 6.6, 41, -30, -7.8, SAND, .1)
    drape(stone, site, -27, -13, -48, -33, 'a7a196', .1)
    drape(stone, site, AX-1.6, AX+1.6, -2.2, 16.4, PATH, .15, 3.1)
    drape(stone, site, AX-1.6, AX+1.6, 24.7, 29.4, PATH, .15, 3.1)
    drape(stone, site, BX-1.3, BX+1.3, -2.7, 8.6, PATH, .15, 2.8)
    drape(stone, site, BX-1.3, BX+1.3, 15.4, 17.7, PATH, .15, 2.4)
    drape(stone, site, BX-1.3, BX+1.3, -16.5, -8.2, PATH, .15, 2.6)
    for x, y0, y1, w, a, b in ((AX, 16.4, 24.7, 3.4, -31.6, 6.8), (BX, 8.6, 15.4, 3.2, 8, 40.6), (AX-1.5, -17.5, -13.5, 4.4, -35, 5.4)):
        stairs(stone, site, x, y0, y1, w)
        for y in (y0+.4, y1-.2):
            bank(stone, a, x-w/2-.4, y)
            bank(stone, x+w/2+.4, b, y)

    # Tile capped walls round the rear courts and the yard.
    S = -4.6
    fence(stone, wood, site, [(-15, S), (-32.4, S), (-33, 20), (-32.4, 46.5), (6.2, 46.5)], step=12)
    fence(stone, wood, site, [(-5.4, S), (7.3, S), (7.3, 46.5)], step=11)
    fence(stone, wood, site, [(7.3, 36), (41.2, 36), (41.2, S), (39.6, S)], step=12)
    fence(stone, wood, site, [(7.3, S), (13, S)], step=12)
    fence(stone, wood, site, [(6, -14), (6, -28.4), (22, -28.4)], 1.5, 12)
    fence(stone, wood, site, [(27, -28.4), (42, -28.4), (42, S)], 1.5, 12)
    frame(0, FLAT, *mats)
    save('incheon-dohobu', site, *mats)


if __name__ == '__main__':
    main()

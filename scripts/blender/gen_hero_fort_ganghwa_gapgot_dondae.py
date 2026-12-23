"""Gapgot Dondae on Ganghwa: a long low rampart down the slope to the strait.

World frame: blender x east, y north. The wall follows the mapped line up to
the last few metres before the road. Its section, the raised gun platform in
the bend and the gun shelter are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import (
    GRANITE, Bay, Ground, Site, Vector, flight, gun, masonry, plane_at, rng, save, shade, shelter, start)

CZ = 24  # The origin sits by the gun platform, the lowest part of the wall.
LINE = [(x, CZ-z) for x, z in [
    (-30.4, 26.7), (-24.7, 29.8), (-19, 32.9), (-14.8, 33.8), (-12.2, 32.9), (-11.5, 30), (-10.3, 26.5), (-7.7, 25.1), (-3.2, 25.3),
    (2, 28.95), (7.2, 32.6), (11.3, 26), (5.3, 22.5), (-.6, 19), (-2, 15.7), (-1.8, 11.7), (0, 7.5), (1.6, 3.7), (3.2, -2),
    (2.7, -7), (2, -11.9), (.4, -18), (-1.3, -23.4), (-2.2, -30.9), (-2.2, -34.9), (.8, -38.7), (7, -42.7), (13.2, -46.6), (19.3, -50.5)]]
DATUM = 8.46
GROUND = Ground(-35, -55-CZ, 10, DATUM, '''
18.6 20.0 20.7 20.6 19.9 18.7 17.2
16.7 18.0 18.7 18.6 18.3 17.6 16.5
15.0 16.1 16.7 16.8 16.8 16.5 15.8
13.5 14.3 14.9 15.4 15.5 15.4 15.1
12.2 12.8 13.3 13.7 14.0 14.2 14.0
11.0 11.6 11.8 11.9 12.4 12.7 12.8
10.1 10.4 10.5 10.5 10.6 10.9 11.4
9.4 9.6 9.4 9.2 9.4 9.8 10.1
8.7 8.9 8.7 8.3 8.7 8.9 8.9
8.1 8.3 8.2 8.0 8.1 8.3 8.2''')
THICK, BODY, WALL = 1.3, 1.45, 1.05
DECK = 9.95-DATUM
BATTERY = range(8, 13)  # Segments round the raised gun platform.


def embrasure(k, runs):
    """The parapet run left open for the gun of segments 9, 10 and 11."""
    return {9: 0, 10: runs//2, 11: runs-1}.get(k)


def inward(k, width):
    """The line moved to the land side by width at vertex k."""
    a, b, c = (Vector(LINE[max(0, min(len(LINE)-1, i))]) for i in (k-1, k, k+1))
    n = Vector((0, 0))
    for e in (b-a, c-b):
        if e.length:
            n += Vector((-e.y, e.x)).normalized()
    n.normalize()
    e = (c-b if c != b else b-a).normalized()
    return b+n*width/max(.6, abs(n.dot(Vector((-e.y, e.x)))))


def segment(stone, site, k):
    a, b = LINE[k], LINE[k+1]
    p, q = inward(k, THICK), inward(k+1, THICK)
    e, g = inward(k, .5), inward(k+1, .5)
    raised = k in BATTERY
    ha, hb = (DECK, DECK) if raised else (GROUND(*a)+BODY, GROUND(*b)+BODY)
    d = Vector(b)-Vector(a)
    s = (hb-ha)/d.length
    u = d.normalized()
    f = (ha-s*(u.x*a[0]+u.y*a[1]), s*u.x, s*u.y)
    lo = -BODY-.8 if not raised else -2.9
    masonry(stone, Bay(a, b), f, lo, 0, course=.38, stone=.85)
    masonry(stone, Bay(q, p), f, lo, 0, course=.45, stone=1.05)
    up = lambda s, h: (s[0], s[1], plane_at(f, s)+h)
    stone.face('979079', [up(e, 0), up(g, 0), up(q, 0), up(p, 0)])
    outer = Bay(a, b)
    runs = max(1, round(outer.width/1.5))
    for r in range(runs):
        mid = (r+.5)/runs
        if r == embrasure(k, runs):
            continue  # An embrasure for one gun.
        F = [Vector(a).lerp(Vector(b), t) for t in (r/runs, (r+1)/runs)]
        K = [Vector(e).lerp(Vector(g), t) for t in (r/runs, (r+1)/runs)]
        gap = u*.05
        F, K = [F[0]+gap, F[1]-gap], [K[0]+gap, K[1]-gap]
        tone = rng.choice(GRANITE)
        for pair in ((F[0], F[1]), (K[1], K[0]), (K[0], F[0]), (F[1], K[1])):
            stone.face([shade(tone, .75)]*2+[tone]*2, [up(pair[0], 0), up(pair[1], 0), up(pair[1], WALL), up(pair[0], WALL)])
        stone.face('bab3a4', [up(F[0], WALL), up(F[1], WALL), up(K[1], WALL), up(K[0], WALL)])
        for bay, x in ((outer, mid*outer.width), (Bay(g, e), (1-mid)*Bay(g, e).width)):
            hole = [bay.at(x+t, 0, .012) for t in (-.13, .13)]
            stone.face('26251f', [up(hole[0], .4), up(hole[1], .4), up(hole[1], .68), up(hole[0], .68)])
    for i, (m, n) in ((k, (a, p)), (k+1, (b, q))):
        if i in (0, len(LINE)-1):
            quad = [up(m, lo), up(n, lo), up(n, 0), up(m, 0)]
            stone.toward('8b8579', quad, up(Vector(m)+u*(9 if i else -9), 0))
    top = (ha+hb)/2
    site.block([a, b, q, p], top)
    site.block([a, b, g, e], top+WALL)
    site.plane([a, b, q, p], f)


def main():
    stone, wood, lamps = start()
    site = Site()
    for k in range(len(LINE)-1):
        segment(stone, site, k)
    # The bend in the wall holds a paved platform with three guns.
    west = [(-5.6, CZ-20.4), (-7.4, CZ-23.9)]
    floor = [inward(k, .55) for k in range(8, 14)]+west
    c = sum((Vector(p) for p in floor), Vector((0, 0)))/len(floor)
    for a, b in zip(floor, floor[1:]+floor[:1]):
        m, n = (c+Vector(a))/2, (c+Vector(b))/2
        stone.face(['a89c80', 'a89c80', 'b0a68c'], [(*m, DECK+.02), (*n, DECK+.02), (*c, DECK+.02)])
        stone.face(['8f9168', '8f9168', 'a89c80', 'a89c80'], [(*a, DECK+.02), (*b, DECK+.02), (*n, DECK+.02), (*m, DECK+.02)])
    site.floor(floor, DECK+.02)
    edge = [floor[-3], *west[:1], west[1], floor[0]]
    for a, b in zip(edge, edge[1:]):
        masonry(stone, Bay(a, b), (0, 0, 0), DECK-2.4, DECK, course=.45, stone=1)
    d = Vector(west[1])-Vector(west[0])
    out = Vector((d.y, -d.x)).normalized()
    mid = (Vector(west[0])+Vector(west[1]))/2
    site.block([west[0], west[1], floor[0], floor[-3]], DECK)
    flight(stone, site, mid, out, 2.2, DECK, GROUND(*(mid+out*1.2))-.03)
    for k in (9, 10, 11):
        bay = Bay(LINE[k], LINE[k+1])
        runs = max(1, round(bay.width/1.5))
        x, y, _ = bay.at((embrasure(k, runs)+.5)/runs*bay.width, 0, -1.9)
        gun(wood, (x, y), bay.out, DECK+.02, 1.15)
    # A roofed gun beside the wall, aimed across the strait.
    x, y = -6.5, CZ+5.5
    shelter(wood, site, x, y, max(GROUND(x+i, y+j) for i in (-2.6, 2.6) for j in (-2, 2))+.02, -.1, (2.4, 1.8), 2.7)
    # Low lamps on the inner face of the wall.
    for k in range(1, len(LINE)-1, 4):
        x, y = inward(k, THICK+.12)
        z = GROUND(x, y)
        lamps.box('ffdca0', x, y, .2, .2, z+.45, z+.7)
    save('fort-ganghwa-gapgot-dondae', site, stone, wood, lamps)


if __name__ == '__main__':
    main()

"""Gapgot Dondae on Ganghwa: a long low rampart down the slope to the strait.

World frame: blender x east, y north. The wall follows the mapped line up to
the last few metres before the road. Its section and the raised gun platform
in the bend are estimates. The eight sided pavilion Iseopjeong stands on the
hill where a satellite picture shows it and follows a tourism photo.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import (
    GRANITE, JADE, TILE, Bay, Ground, Site, Vector, flight, gun, masonry, plane_at, post, prism, rng, save, shade, start)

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


def clip(ring, axis, limit, keep):
    """The part of a ring on one side of a line, keep is 1 above or -1 below."""
    out = []
    for a, b in zip(ring, ring[1:]+ring[:1]):
        u, v = (a[axis]-limit)*keep, (b[axis]-limit)*keep
        if u >= 0:
            out.append(a)
        if u*v < 0:
            t = u/(u-v)
            out.append((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t))
    return out


def pavilion(stone, wood, site, x, y):
    """Two storey octagonal pavilion with a white balcony and a tiled roof."""
    def ring(rad, n=8):
        return [(x+rad*cos(2*pi*(k+.5)/n), y+rad*sin(2*pi*(k+.5)/n)) for k in range(n)]
    at3 = lambda p, h: (p[0], p[1], h)
    pairs = lambda q: list(zip(q, q[1:]+q[:1]))
    base = ring(5.3)
    low = min(GROUND(*p) for p in base)
    z = max(GROUND(*p) for p in base)+.35
    for a, b in pairs(base):
        stone.face(['8d887c', '8d887c', 'aaa598', 'aaa598'], [at3(a, low-.5), at3(b, low-.5), at3(b, z), at3(a, z)])
        stone.face('b9b4a6', [at3(a, z), at3(b, z), (x, y, z)])
    site.block(base, z)
    site.floor(base, z)
    for k in (0, 3):
        d = Vector((cos(pi*k/4), sin(pi*k/4)))
        foot = Vector((x, y))+d*4.88
        flight(stone, site, foot, d, 3, z, min(GROUND(*(foot+d*.9)), z-.2)-.02, .32)
    deck, wall = z+3.75, 6.9
    for px, py in ring(3.75):
        post(stone, '9c978b', px, py, [(z, .45), (z+.16, .42)], 8)
        post(wood, '7a3427', px, py, [(z+.16, .29), (z+wall-.75, .28), (z+wall-.7, .28)], 8)
        post(wood, JADE, px, py, [(z+wall-.72, .3), (z+wall-.35, .31)], 8)
        site.block([(px-.3, py-.3), (px+.3, py-.3), (px+.3, py+.3), (px-.3, py+.3)], z+wall)
    # The stair rises along the back and comes up through the floor.
    hole = (x-1.2, x+2.35, y+.95, y+2.2)
    outer = ring(5.05)
    parts = [clip(outer, 1, hole[2], -1), clip(outer, 1, hole[3], 1)]
    middle = clip(clip(outer, 1, hole[2], 1), 1, hole[3], -1)
    parts += [clip(middle, 0, hole[0], -1), clip(middle, 0, hole[1], 1)]
    for p in parts:
        stone.toward('8a7a66', [at3(v, deck) for v in p], (x, y, deck+99))
        stone.toward('5d3a30', [at3(v, deck-.3) for v in p], (x, y, deck-99))
        site.block(p, deck, deck-.3)
        site.floor(p, deck)
    well = [(hole[0], hole[2]), (hole[1], hole[2]), (hole[1], hole[3]), (hole[0], hole[3])]
    for a, b in pairs(well):
        stone.toward('6b5a4c', [at3(a, deck-.3), at3(b, deck-.3), at3(b, deck), at3(a, deck)], (x+.6, y+1.57, deck))
    flight(stone, site, Vector((hole[1], y+1.575)), Vector((-1, 0)), 1.15, deck, z, .28)
    for v in (hole[2], hole[3]):
        prism(wood, '3b3732', (hole[0], v, deck+.85), (hole[1], v, deck+.85), .06, .06)
        for u in (hole[0], (hole[0]+hole[1])/2, hole[1]):
            prism(wood, '3b3732', (u, v, deck), (u, v, deck+.88), .05, .05)
    inner = ring(4.88)
    for (a, b), (p, q) in zip(pairs(outer), pairs(inner)):
        m = lambda t: Vector(a).lerp(Vector(b), t)
        n = (m(.5)-Vector((x, y))).normalized()
        out = at3(m(.5)+n*9, deck)
        # White edge beam, thin top rail, and dark lattice bars between them.
        for h0, h1 in ((-.38, .28), (.62, .78)):
            stone.face(['c9c8c2', 'c9c8c2', 'e4e3dd', 'e4e3dd'], [at3(a, deck+h0), at3(b, deck+h0), at3(b, deck+h1), at3(a, deck+h1)])
            stone.face('d6d5cf', [at3(q, deck+max(0, h0)), at3(p, deck+max(0, h0)), at3(p, deck+h1), at3(q, deck+h1)])
            stone.face('eceae3', [at3(a, deck+h1), at3(b, deck+h1), at3(q, deck+h1), at3(p, deck+h1)])
        for k in range(1, 8):
            c = m(k/8)-n*.08
            stone.toward('3d342e', [at3(c+(m(1)-m(0)).normalized()*s, deck+h) for s, h in ((-.05, .28), (.05, .28), (.05, .62), (-.05, .62))], out)
        for h in (1.02, 1.24):
            prism(wood, 'b9b7ad', at3(m(0)-n*.1, deck+h), at3(m(1)-n*.1, deck+h), .05, .05)
        prism(stone, 'e6e4de', at3(a, deck-.45), at3(a, deck+.9), .3, .3, -.15)
        prism(wood, 'b9b7ad', at3(a, deck+.9), at3(a, deck+1.28), .06, .06, -.03)
        site.block([a, b, q, p], deck+1.2, deck-.4)
    # Painted beams, boarding and the tiled roof with lifted hips.
    top = z+wall
    for (a, b), (p, q) in zip(pairs(ring(3.92)), pairs(ring(3.6))):
        for h0, h1, c in ((-.75, -.3, JADE), (-.3, .0, '5b4a3a'), (.0, .45, '4d8468')):
            wood.face([shade(c, .8)]*2+[c]*2, [at3(a, top+h0), at3(b, top+h0), at3(b, top+h1), at3(a, top+h1)])
        wood.face(shade(JADE, .8), [at3(q, top-.75), at3(p, top-.75), at3(p, top), at3(q, top)])
        wood.toward('4a3f34', [at3(a, top-.75), at3(b, top-.75), at3(q, top-.75), at3(p, top-.75)], (x, y, top-99))
        for k in range(4):
            c = Vector(a).lerp(Vector(b), (k+.5)/4)
            e = (Vector(b)-Vector(a)).normalized()*.22
            wood.toward(['a8874f', '6b3228'][k % 2], [at3(v*1.002-Vector((x, y))*.002, top+h) for v, h in ((c-e, .1), (c+e, .1), (c+e, .36), (c-e, .36))], at3(c*2-Vector((x, y)), top))
    wood.toward('77603f', [at3(p, top-.05) for p in ring(3.6)], (x, y, top-99))
    ts = (1, .86, .68, .46, .24, .06)
    def skin(k, s, t):
        """s runs along one eave from -1 to 1, t from the peak to the eave."""
        mid = pi*(k+1)/4
        rad = 5.65*t
        half = (rad+.3*abs(s)**3*t**3)*.4142*s
        corner = .3*abs(s)**3*t**3
        h = top+.62+2.15*(1-t)**1.45+.42*abs(s)**3*max(0, t-.3)**1.5
        return (x+(rad+corner)*cos(mid)-half*sin(mid), y+(rad+corner)*sin(mid)+half*cos(mid), h)
    up = lambda p, h: (p[0], p[1], p[2]+h)
    for k in range(8):
        S = (-1, -.6, 0, .6, 1)
        for t, u in zip(ts, ts[1:]):
            for a, b in zip(S, S[1:]):
                wood.toward(shade(TILE, .75), [skin(k, a, t), skin(k, b, t), skin(k, b, u), skin(k, a, u)], (x, y, top+99))
        for j in range(11):
            v = -.92+1.84*j/10
            row = [t for t in ts if abs(v) <= t]
            if abs(v) not in row and abs(v) > ts[-1]:
                row.append(abs(v))
            c = shade(TILE, rng.uniform(.95, 1.35))
            mid = pi*(k+1)/4
            side = Vector((-sin(mid), cos(mid), 0))*.1
            pts = [Vector(skin(k, v/t, t)) for t in row]
            for a, b in zip(pts, pts[1:]):
                for m in (-1, 1):
                    wood.toward([shade(c, .7)]*2+[c]*2, [tuple(a+side*m), tuple(b+side*m), up(b, .11), up(a, .11)], (x, y, top+99))
            a = pts[0]
            wood.toward('8b8a80', [up(a-side, -.08), up(a+side, -.08), up(a, .13)], tuple(a+(a-Vector((x, y, a.z)))))
        for a, b in zip(S, S[1:]):
            e, g = skin(k, a, 1), skin(k, b, 1)
            far = (e[0]*2-x, e[1]*2-y, e[2])
            wood.toward('5a5d5a', [e, g, up(g, -.12), up(e, -.12)], far)
            wood.toward(JADE, [up(e, -.12), up(g, -.12), up(g, -.3), up(e, -.3)], far)
            foot = [Vector(skin(k, v, .62)) for v in (a, b)]
            wood.toward([JADE, JADE, '2f5144', '2f5144'], [up(e, -.3), up(g, -.3), (foot[1].x, foot[1].y, top+.35), (foot[0].x, foot[0].y, top+.35)], (x, y, top-99))
        for j in range(8):
            v = -.9+1.8*j/7
            a, b = up(skin(k, v, .99), -.38), Vector(skin(k, v, .72))
            prism(wood, ['4d8468', '8c4a37'][j % 2], (b.x, b.y, top+.3), a, .13, .12)
        hip = [skin(k, 1, t) for t in ts]
        for a, b in zip(hip, hip[1:]):
            prism(wood, '6a6c69', up(a, .02), up(b, .02), .26, .28)
        prism(wood, '7d7f7b', up(hip[0], .02), up(hip[0], .4), .2, .2, -.1, .7)
    z1 = skin(0, 0, .06)[2]
    post(wood, '4f6b62', x, y, [(z1-.15, .5), (z1+.2, .55), (z1+.35, .34), (z1+.55, .42), (z1+.85, .4), (z1+1.05, .18), (z1+1.15, .22), (z1+1.25, .07), (z1+1.65, .03)], 8)
    # A low table and two stone benches on the ground floor.
    wood.box('4a4038', x-.3, y-.9, 2.2, 1.5, z+.42, z+.52)
    for u in (-1.2, .6):
        wood.box('3b332d', x+u, y-.9, .14, 1.3, z, z+.42)
    for v in (-2.35, .4):
        stone.box('a8a396', x-.3, y+v, 1.7, .4, z+.32, z+.44)
        for u in (-.9, .3):
            stone.box('8f8a7e', x+u, y+v, .22, .3, z, z+.32)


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
    pavilion(stone, wood, site, -21.9, CZ+21.5)
    # Low lamps on the inner face of the wall.
    for k in range(1, len(LINE)-1, 4):
        x, y = inward(k, THICK+.12)
        z = GROUND(x, y)
        lamps.box('ffdca0', x, y, .2, .2, z+.45, z+.7)
    save('fort-ganghwa-gapgot-dondae', site, stone, wood, lamps)


if __name__ == '__main__':
    main()

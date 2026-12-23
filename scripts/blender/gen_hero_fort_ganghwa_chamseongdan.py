"""Chamseongdan altar on the summit of Manisan.

World frame: blender x east, y north. A round drystone enclosure holds the
lower court, a square altar stands on its west side and is climbed by stone
steps from the court. The plan follows the mapped walls. The bedrock, the old
marker stone, the bronze burner on its granite block, the steps at the north
part of the front and the brown stone follow a tourism photo. Level differences
and stone sizes are estimates, 21 steps follow the usual description.
"""
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import Bay, Ground, Site, Vector, flight, masonry, prism, save, shade, start, tree
from mathutils.geometry import tessellate_polygon

ROUGH = ['a8997c', '94866c', 'b7a889', '857a64', 'c2b496', '9f9072', 'b0a384', '8c7f66']
DATUM = 456.2
COURT, TOP = 2.1, 6.75
RIM = COURT+1.3
GROUND = Ground(-20, -25, 5, DATUM, '''
453.6 455.5 457.4 458.9 460.1 461.1 461.7 461.9
454.2 456.1 457.8 459.3 460.4 461.2 461.7 461.8
454.6 456.3 457.9 459.3 460.3 461.0 461.4 461.4
454.6 456.2 457.7 458.9 459.8 460.4 460.7 460.7
453.6 455.1 456.4 457.4 458.1 458.6 458.9 458.8
452.3 453.6 454.7 455.6 456.2 456.6 456.8 456.7
450.6 451.7 452.7 453.5 454.1 454.4 454.6 454.5
447.8 448.8 449.8 450.6 451.3 451.7 452.0 452.0
444.8 445.8 446.8 447.6 448.3 448.9 449.2 449.4''')
# One wall outline from the north entrance round the outside and back inside.
OUTSIDE = [(.6, -6.25), (-.5, -6.6), (-10.8, -8.6), (-13.8, -9.6), (-15.2, -8.9), (-15.9, -7.4), (-16.4, -5.7), (-16.1, -4.1), (-15, -2.3), (-12.8, -1.1),
           (-6.5, 1.3), (-5.3, 2.4), (-4.1, 3.9), (-3.6, 5.7), (-1.8, 7.8), (-.1, 9.3), (1.9, 10.7), (5, 10.2), (7.8, 8.9), (9.1, 6.4),
           (11.1, 4.8), (11.5, 1.9), (9.3, -2.3), (6.3, -4.4), (2.4, -5.66)]
INSIDE = [(1.95, -3.8), (3.3, -3.4), (4.5, -3.2), (5.1, -2.5), (5.4, -1.1), (5.1, .4), (5.3, 1.4), (5.9, 3.3), (6.2, 5.5), (5.3, 6.9), (3, 7.4),
          (1.5, 7.5), (-.2, 6.6), (-1.3, 5.6), (-2.6, 3), (-3.5, 1.3), (-5.8, -.8), (-6.6, -1.4), (-4.6, -6), (-2.9, -5.2), (.15, -4.3)]
flip = lambda points: [(x, -z) for x, z in points]
STEPS = 1.35  # The flight meets the north part of the front.
SQUARE, SPIN, HALF = (-9.25, 4.45), -.392, 3.3


def rubble(mat, bay, lo, hi, course=.36, stone=.62):
    masonry(mat, bay, (0, 0, 0), lo, hi, course=course, stone=stone, tones=ROUGH)


def cap(mat, points, z, color):
    r = Random(5)
    for tri in tessellate_polygon([[Vector((*p, 0)) for p in points]]):
        mat.toward([shade(color, r.uniform(.92, 1.06)) for _ in tri], [(*points[i], z) for i in tri], (points[tri[0]][0], points[tri[0]][1], z+9))


def altar(stone, site):
    c, s = cos(SPIN), sin(SPIN)
    def turn(u, v):
        return SQUARE[0]+u*c-v*s, SQUARE[1]+u*s+v*c
    ring = lambda h: [turn(u*h, v*h) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    # Slightly battered courses, each a little smaller than the one below.
    rows, z0 = 14, COURT-1.4
    for k in range(rows):
        a, b = z0+(TOP-.3-z0)*k/rows, z0+(TOP-.3-z0)*(k+1)/rows
        plan = ring(HALF+.42*(1-k/rows))
        for p, q in zip(plan, plan[1:]+plan[:1]):
            rubble(stone, Bay(p, q), a, b, 1, .68)
        stone.face('6f6a5e', [(*p, b) for p in plan])
    # A rim of long dressed slabs and a paved top.
    rim = ring(HALF+.06)
    for p, q in zip(rim, rim[1:]+rim[:1]):
        masonry(stone, Bay(p, q), (0, 0, 0), TOP-.3, TOP, course=.3, stone=1.5, tones=['a8a08d', 'b0a895', '9c9584'])
    r, n = Random(9), 6
    for i in range(n):
        for j in range(n):
            u, v = (i/n*2-1)*(HALF+.06), (j/n*2-1)*(HALF+.06)
            w = 2*(HALF+.06)/n
            stone.face(shade('a59d8a', r.uniform(.85, 1.08)), [(*turn(a, b), TOP) for a, b in ((u, v), (u+w, v), (u+w, v+w), (u, v+w))])
    site.floor(rim, TOP)
    site.block(rim, TOP)
    # Twenty one steps down to the court between two low side walls.
    top, d = turn(HALF, STEPS), (c, s)
    run = flight(stone, site, top, d, 1.9, TOP, COURT, .27, (TOP-COURT)/21)
    side = (-s, c)
    for m in (-1, 1):
        a = Vector((top[0]+side[0]*m*1.17, top[1]+side[1]*m*1.17))
        parts = 9
        for k in range(parts):
            p, q = [a+Vector(d)*run*t/parts for t in (k, k+1)]
            h = TOP-(TOP-COURT)*(k+.4)/parts
            tone = shade(ROUGH[(k*3+m) % len(ROUGH)], 1.05)
            prism(stone, tone, (*p, COURT-.5), (*q, COURT-.5), .42, h-COURT+.62)


def boulder(stone, x, y, z, size, turn, seed):
    """Worn bedrock: a low dome with a pushed outline."""
    r = Random(seed)
    n, rings = 11, ((1, -.5), (.93, .3), (.72, .7), (.4, .95), (.0, 1))
    push = [r.uniform(.82, 1.15) for _ in range(n)]
    def at(k, i):
        q, h = rings[k]
        a = 2*pi*i/n
        u, v = size[0]*q*push[i % n]*cos(a), size[1]*q*push[(i*2) % n]*sin(a)
        return (x+u*cos(turn)-v*sin(turn), y+u*sin(turn)+v*cos(turn), z+size[2]*(h+.1*sin(5*a+k)*(q > 0)))
    for k in range(len(rings)-1):
        for i in range(n):
            q = [at(k, i), at(k, i+1), at(k+1, i+1), at(k+1, i)]
            c = shade(r.choice(['b3a68c', 'a3977f', 'bdb198', '978b74']), r.uniform(.9, 1.05))
            for t in ([q[0], q[1], q[2]], [q[0], q[2], q[3]]) if k < 3 else ([q[0], q[1], q[2]],):
                stone.toward(c, t, (t[0][0]*2-x, t[0][1]*2-y, z+size[2]*4))


def lathe(mat, x, y, rows, n, color):
    for (r0, z0), (r1, z1) in zip(rows, rows[1:]):
        for i in range(n):
            a, b = 2*pi*i/n, 2*pi*(i+1)/n
            p = [(x+q*cos(t), y+q*sin(t), h) for q, t, h in ((r0, a, z0), (r0, b, z0), (r1, b, z1), (r1, a, z1))]
            mat.face(color, p)


def burner(stone, wood, site, x, y, spin):
    """Three legged bronze burner on a granite block with a ring of flat stones."""
    r = Random(31)
    for rad, h, n in ((2.15, .16, 13), (1.5, .32, 9)):
        for i in range(n):
            a, b = 2*pi*(i+.04)/n, 2*pi*(i+.96)/n
            q = [r.uniform(.9, 1.08)*rad for _ in range(2)]
            ring = [(x+q[0]*cos(a), y+q[0]*sin(a)), (x+q[1]*cos(b), y+q[1]*sin(b)), (x+rad*.45*cos(b), y+rad*.45*sin(b)), (x+rad*.45*cos(a), y+rad*.45*sin(a))]
            c = shade(r.choice(ROUGH), 1.08)
            stone.face(c, [(*p, COURT+h) for p in ring])
            stone.face(shade(c, .8), [(*ring[1], COURT-.1), (*ring[0], COURT-.1), (*ring[0], COURT+h), (*ring[1], COURT+h)][::-1])
    c, s = cos(spin), sin(spin)
    block = [(x+u*c-v*s, y+u*s+v*c) for u, v in ((-.62, -.55), (.62, -.55), (.62, .55), (-.62, .55))]
    z = COURT+1.12
    for a, b in zip(block, block[1:]+block[:1]):
        stone.face(['b3aa95', 'b3aa95', 'c9c1ac', 'c9c1ac'], [(*a, COURT+.2), (*b, COURT+.2), (*b, z), (*a, z)])
    stone.face('cfc8b4', [(*p, z) for p in block])
    site.block(block, z+1)
    bronze = '3d4640'
    lathe(wood, x, y, [(.1, z+.34), (.36, z+.42), (.47, z+.6), (.47, z+.72), (.38, z+.84), (.44, z+.88), (.44, z+.92), (.3, z+.98), (.24, z+1.08), (.09, z+1.16), (.07, z+1.24), (0, z+1.27)], 12, bronze)
    lathe(wood, x, y, [(.49, z+.63), (.5, z+.66), (.49, z+.69)], 12, '566159')
    for i in range(3):
        a = 2*pi*i/3+.4
        p = [(x+q*cos(a), y+q*sin(a), h) for q, h in ((.3, z+.48), (.42, z+.25), (.36, z+.0))]
        for u, v, w in ((p[0], p[1], .13), (p[1], p[2], .1)):
            prism(wood, bronze, u, v, w, w, -w/2)
    for m in (-1, 1):
        u = (x+m*.46*c, y+m*.46*s)
        prism(wood, bronze, (*u, z+.8), (x+m*.54*c, y+m*.54*s, z+1.18), .16, .06)


def main():
    stone, wood, lamps = start()
    site = Site()
    outside, inside = flip(OUTSIDE), flip(INSIDE)
    wall = outside+inside
    for i, a in enumerate(wall):
        b = wall[(i+1) % len(wall)]
        out = i < len(outside)-1
        lo = min(GROUND(*a), GROUND(*b), COURT)-.8 if out else COURT-.6
        # Coping stones stand a little uneven, so the top is not ruled.
        rubble(stone, Bay(a, b), lo, RIM, .4 if out else .33, .72 if out else .6)
    cap(stone, wall, RIM, '9a8c6f')
    r = Random(17)
    for ring, step in ((outside, 1), (inside, 1)):
        for a, b in zip(ring, ring[1:]):
            bay = Bay(a, b)
            n = max(1, round(bay.width/.85))
            for k in range(n):
                p, q = [bay.at(bay.width*(k+t)/n, RIM-.05, -.26) for t in (.03, .97)]
                prism(stone, shade(r.choice(ROUGH), 1.06), p, q, .5, r.uniform(.14, .3))
    site.block(wall, RIM)
    boulder(stone, -4.6, 1.15, COURT, (2.1, 1.15, 1.75), -.45, 3)
    boulder(stone, -2.5, -.35, COURT, (1.7, 1.0, .8), -.5, 8)
    site.block([(-6, 1), (-3.6, .1), (-3, 1.3), (-5.3, 2.4)], COURT+1.6)
    boulder(stone, 3.9, -4.6, COURT-.05, (1.3, .7, .22), .3, 12)
    # The marker stone leans a little against the rock.
    a = Vector((-1.55, -.75, COURT+.35))
    prism(stone, 'b6aa92', a, a+Vector((-.05, .04, 1.45)), .5, .2, -.1)
    prism(stone, 'a99d85', a+Vector((-.05, .04, 1.45)), a+Vector((-.055, .045, 1.62)), .5, .2, -.1, .55)
    site.block([(-1.85, -1), (-1.25, -1), (-1.25, -.5), (-1.85, -.5)], COURT+2)
    burner(stone, wood, site, 1.9, -1.1, -.35)
    # Trodden court with scattered flat stones.
    cap(stone, inside, COURT, 'b5a17c')
    for i in range(26):
        x, y, w = r.uniform(-1.5, 5), r.uniform(-6.5, 3.2), r.uniform(.25, .5)
        ring = [(x+w*cos(t)*r.uniform(.8, 1.1), y+w*sin(t)*r.uniform(.8, 1.1), COURT+.02+.004*i) for t in (0, 1.2, 2.4, 3.7, 5)]
        stone.face(shade('a19a88', r.uniform(.85, 1.1)), ring)
    site.floor(inside, COURT)
    altar(stone, site)
    # The path comes in through the gap on the north side, one step down.
    a, b = Vector(outside[0]), Vector(outside[-1])
    mid = (Vector(inside[0])+Vector(inside[-1]))/2
    head = (a+b)/2
    out = (head-mid).normalized()
    level = GROUND(*(head+out*.3))+.04
    foot = head-out*.7
    gap = [a, b, inside[0], inside[-1]]
    stone.toward('9c937f', [(*p, level) for p in (a+out*.3, b+out*.3, b-out*.7, a-out*.7)], (*foot, 99))
    site.floor([a+out*.3, b+out*.3, b-out*.7, a-out*.7], level)
    flight(stone, site, foot, -out, 1.7, level, COURT, .3)
    # The old hornbeam that grows on the north side.
    x, y = -4.6, 9.2
    pads = [(.42, 1.7, .4, 1.3), (.45, -1.8, -.3, 1.4), (.55, .5, -1.5, 1.5), (.62, -.6, 1.5, 1.5), (.7, 1.6, -.6, 1.5), (.74, -1.4, .4, 1.6), (.84, .9, .8, 1.5), (.97, 0, 0, 1.6)]
    z = GROUND(x, y)
    tree(wood, x, y, z, 5.2, (.5, -.3), pads, '6f665b', '5f7a3f', 4)
    site.block([(x-.25, y-.25), (x+.25, y-.25), (x+.25, y+.25), (x-.25, y+.25)], max(z+3, 1))
    # Two small floor lamps at the foot of the steps.
    for m in (-1, 1):
        x, y = SQUARE[0]+cos(SPIN)*8.9-sin(SPIN)*m*1.7, SQUARE[1]+sin(SPIN)*8.9+cos(SPIN)*m*1.7
        lamps.box('ffe2b0', x, y, .16, .16, COURT, COURT+.3)
    save('fort-ganghwa-chamseongdan', site, stone, wood, lamps)


if __name__ == '__main__':
    main()

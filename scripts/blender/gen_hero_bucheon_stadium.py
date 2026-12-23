"""Bucheon Stadium: an oval bowl on a hillside under one continuous ring roof.

Metres, Blender +y north. Track, blue apron, stands and roof follow a satellite
view: a grey green ring 18 to 22 m wide, ruled by radial ribs and ring purlins,
pale and blue seats, a red temporary stand along the east side of the pitch
and a smaller one behind the north goal. Heights, trusses, facade and entrances are
estimates. The field sits above level 0 because the hill to the east is 14 m
higher than the street on the west side.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_goyang_stadium as bowl
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import Bay, rect, solid
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start

FIELD, BASE, WALK = 7.6, -4, 14.6
CONCRETE, PALE, STEEL, DARK = 'b4b1a9', 'cfcdc6', 'c3c8ca', '3b444b'
ROOFING = ['5e6b69', '637170', '59655f', '67736f']
LOWER, UPPER = ['cfd0cf', 'c6c8c8', 'd6d6d3'], ['b9c3cc', 'aebac6', 'c4ccd2']
SECTORS = 40
N = 2*SECTORS
ANGLES = [((i//2)+(.86 if i % 2 else 0))*2*pi/SECTORS for i in range(N)]


def at(a, f, h):
    """f 0 is the edge of the track, 1 the outer wall of the stands."""
    p = bowl.oval(a, 58.5, 95, 2.4)
    q = bowl.oval(a, 102, 131, 2.1)
    return p[0]+(q[0]-p[0])*f, p[1]+(q[1]-p[1])*f-3*f, h


def eave(a, inner, h):
    q = bowl.oval(a, *((78, 113, 2.1) if inner else (100, 131, 2.08)))
    return q[0], q[1]-4, h


def crest(a):
    return 21.6+2*cos(a)**2


def pair(i):
    return ANGLES[i], ANGLES[(i+1) % N]+(2*pi if i == N-1 else 0)


def strip(mat, color, i, f0, h0, f1, h1):
    """Quad of one station between two radii. Faces up or toward the pitch."""
    a, b = pair(i)
    k = lambda h, t: h(t) if callable(h) else h
    mat.face(color, [at(a, f0, k(h0, a)), at(a, f1, k(h1, a)), at(b, f1, k(h1, b)), at(b, f0, k(h0, b))])


def tier(i, f0, f1, h0, h1, rows, tones, rng):
    c = rng.choice(tones) if i % 2 == 0 else 'a3a19b'
    k0, k1 = [h if callable(h) else (lambda t, h=h: h) for h in (h0, h1)]
    for r in range(rows):
        a, b = f0+(f1-f0)*r/rows, f0+(f1-f0)*(r+1)/rows
        lo = lambda t, r=r: k0(t)+(k1(t)-k0(t))*r/rows
        hi = lambda t, r=r: k0(t)+(k1(t)-k0(t))*(r+1)/rows
        strip(stone, c, i, a, lo, b-.01, lambda t: lo(t)+.3)
        strip(stone, '85847f', i, b-.01, lambda t: lo(t)+.3, b, hi)


def stands(rng):
    for i in range(N):
        strip(stone, PALE, i, 0, FIELD-.5, 0, FIELD+1.6)
        tier(i, .01, .2, FIELD+1.6, FIELD+4.2, 2, LOWER, rng)
        tier(i, .2, .42, FIELD+4.2, WALK, 2, UPPER, rng)
        strip(stone, CONCRETE, i, .42, WALK, .5, WALK)
        lit = i % 2 == 0 and rng.random() < .4
        strip(glow if lit else stone, 'c3b694' if lit else '686f73', i, .5, WALK, .5, WALK+2.2)
        strip(stone, PALE, i, .47, WALK+2.2, .47, WALK+3.3)
        tier(i, .47, .93, WALK+3.3, crest, 3, UPPER, rng)
        strip(stone, CONCRETE, i, .93, crest, 1, crest)


def facade(rng):
    slab = 8.2
    for i in range(N):
        a, b = pair(i)
        out = lambda mat, c, f0, h0, f1, h1: strip(mat, c, i, f1, h1, f0, h0)
        wide = i % 2 == 0
        # Street level: concrete plinth, then shop fronts and offices behind the piers.
        out(stone, '918e86', 1, BASE, 1, .6)
        lit = wide and rng.random() < .35
        out(glow if lit else steel if wide else stone, '9a8f72' if lit else rng.choice(['4d626c', '455963', '586e78']) if wide else CONCRETE,
            .97, .6, .97, slab-1)
        strip(stone, 'a19e96', i, .97, .6, 1, .6)
        strip(stone, '6d6b66', i, 1.03, slab-1, .97, slab-1)
        out(stone, PALE, 1.03, slab-1, 1.03, slab)
        # Open concourse with a rail, the seating tier leans out above it.
        strip(stone, CONCRETE, i, .84, slab, 1.03, slab)
        out(steel if wide else stone, rng.choice(['53656e', '4a5c66']) if wide else CONCRETE, .84, slab, .84, slab+4.6)
        out(stone, '8f8d87', .84, slab+4.6, .985, lambda t: crest(t)-2.2)
        out(steel, 'aeb7bb' if (i//2) % 2 else 'a3adb2', .985, lambda t: crest(t)-2.2, 1, lambda t: crest(t)+1.1)
        strip(steel, PALE, i, .97, lambda t: crest(t)+1.1, 1, lambda t: crest(t)+1.1)
        strip(stone, PALE, i, .97, crest, .97, lambda t: crest(t)+1.1)
        beam(steel, STEEL, at(a, 1.02, slab+1.1), at(b, 1.02, slab+1.1), .07, .3, (0, 1), False)
        if not wide:
            continue
        for k in (1, 2):
            # Window posts at street level.
            p, q = at(a+(b-a)*k/3-.0012, .974, 0), at(a+(b-a)*k/3+.0012, .974, 0)
            steel.face('a5adb0', [(*p[:2], .6), (*q[:2], .6), (*q[:2], slab-1), (*p[:2], slab-1)])
        strip(steel, 'a5adb0', i, .974, 3.7, .974, 3.85)
        # Raking concrete frame under every aisle.
        t = a-.014
        c, s = -sin(t)*.4, cos(t)*.4
        prof = [at(t, .845, slab+.1), at(t, 1.025, BASE), at(t, 1.025, slab), at(t, .95, slab+3.2), at(t, 1.0, crest(t)-1.2), at(t, .96, crest(t)-1.8), at(t, .845, slab+4.4)]
        for d in (-1, 1):
            side = [(p[0]+d*c, p[1]+d*s, p[2]) for p in prof]
            side = side[2:]+side[:1]
            stone.face('c4c1b9', side if d > 0 else side[::-1])
            low = [(x+d*c, y+d*s, z) for x, y, z in (at(t, .97, BASE), at(t, 1.025, BASE), at(t, 1.025, slab-1), at(t, .97, slab-1))]
            stone.face('c4c1b9', low if d > 0 else low[::-1])
        for p, q in ((prof[1], prof[2]), (prof[2], prof[3]), (prof[3], prof[4])):
            stone.face(PALE, [(p[0]-c, p[1]-s, p[2]), (p[0]+c, p[1]+s, p[2]), (q[0]+c, q[1]+s, q[2]), (q[0]-c, q[1]-s, q[2])])


def roof(rng):
    """One ring of dark metal sheeting. The inner edge is the higher one."""
    low, high = (lambda t: crest(t)+3.6), (lambda t: crest(t)+9.6)
    lerp = lambda p, q, k, dz=0: tuple(p[j]+(q[j]-p[j])*k+(dz if j == 2 else 0) for j in range(3))
    for i in range(SECTORS):
        a, b = 2*pi*i/SECTORS, 2*pi*(i+1)/SECTORS
        o0, o1, n0, n1 = eave(a, 0, low(a)), eave(b, 0, low(b)), eave(a, 1, high(a)), eave(b, 1, high(b))
        for k in range(4):
            u, v = k/4, (k+1)/4
            steel.face(ROOFING[(i*3+k) % 4], [lerp(o0, n0, u), lerp(o1, n1, u), lerp(o1, n1, v), lerp(o0, n0, v)])
        under = [(x, y, z-.35) for x, y, z in (n0, n1, o1, o0)]
        steel.face('a9aeb0', under)
        steel.face('d2d6d7', [(*o0[:2], o0[2]-.9), (*o1[:2], o1[2]-.9), o1, o0])
        steel.face('d2d6d7', [(*n1[:2], n1[2]-.9), (*n0[:2], n0[2]-.9), n0, n1])
        # Solar panels on the west side of the ring.
        if abs(cos(a+pi/SECTORS)) > .5:
            for u, v in ((.1, .46), (.52, .9)):
                p = [lerp(lerp(o0, n0, w), lerp(o1, n1, w), s, .16) for w, s in ((u, .06), (u, .94), (v, .94), (v, .06))]
                steel.face('27303f', p)
                for s in (.35, .65):
                    g = [lerp(lerp(o0, n0, w), lerp(o1, n1, w), s+d, .18) for w, d in ((u, -.012), (u, .012), (v, .012), (v, -.012))]
                    steel.face('7d868f', g)
        for k in (0, .33, .66, .97):       # ring purlins above the sheeting
            p = [lerp(o0, n0, k, .24), lerp(o1, n1, k, .24), lerp(o1, n1, k+.016, .24), lerp(o0, n0, k+.016, .24)]
            steel.face('a4b0ac', p)
        # Seams on the sheeting, a roof truss, a raking mast and its tie.
        beam(steel, 'd6dbd8', lerp(o0, n0, -.12, .5), lerp(o0, n0, 1, .4), .5, .8, (0, 1, 3), False)
        foot = at(a, .97, crest(a)+.9)
        tip = lerp(o0, n0, .92, -.35)
        root = lerp(o0, n0, .18, -.35)
        belly = lerp(o0, n0, .45, -3.1)
        beam(steel, STEEL, foot, (root[0], root[1], root[2]), .55, .5, (1, 2, 3), False)
        beam(steel, STEEL, foot, belly, .4, .4, (1, 2, 3), False)
        beam(steel, STEEL, belly, tip, .36, .4, (1, 2, 3), False)
        # Ring truss with floodlights along the inner edge.
        c0, c1 = lerp(n0, o0, .04, -2.1), lerp(n1, o1, .04, -2.1)
        beam(steel, STEEL, c0, c1, .36, .36, (0, 2, 3), False)
        m = lerp(n0, n1, .5, -.8)
        beam(steel, 'b3b9bc', c0, m, .18, .18, (1, 3), False)
        beam(steel, 'b3b9bc', m, c1, .18, .18, (1, 3), False)
        if i % 2 == 0:
            m = lerp(c0, c1, .5)
            glow.box('f2eedd', m[0], m[1], 1.7, 1.7, m[2]-.75, m[2]-.3)


def pitchside():
    """Temporary stands on the field, technical boxes, the west tribune and score board."""
    def seats(x0, x1, y0, y1, face, tone):
        for k in range(6):
            lo, hi = k/6, (k+1)/6
            z = FIELD+1+.55*k
            if face == 'x':
                a, b = x0+(x1-x0)*lo, x0+(x1-x0)*hi
                r = min(a, b), max(a, b), y0, y1
            else:
                a, b = y0+(y1-y0)*lo, y0+(y1-y0)*hi
                r = x0, x1, min(a, b), max(a, b)
            steel.box(tone[k % 2], (r[0]+r[1])/2, (r[2]+r[3])/2, r[1]-r[0], r[3]-r[2], FIELD, z)
    RED, ROSE = ['b2454c', 'a63d45'], ['c98a90', 'bd7e85']
    for j in range(5):
        x = -18+7*j
        seats(x, x+6.8, 57.5, 68, 'y', RED if j in (0, 4) else ROSE if j % 2 else ['dcd9d8', 'cfcccc'])
    for j in range(6):
        y = 48-17*j
        seats(38.5, 47, y-16.6, y, 'x', ROSE if 0 < j < 5 else RED)
    for j in range(5):
        y = 36.5-15.8*j
        seats(47.2, 57, y-15.4, y, 'x', RED)
    # Covered strip of the track on the west side.
    stone.face('b59488', [(-49.5, -60, FIELD+.07), (-42, -60, FIELD+.07), (-42, 73, FIELD+.07), (-49.5, 73, FIELD+.07)])
    for y in (-14, 14):
        solid(steel, 'dfe3e4', rect(-40.2, y, 2, 9), FIELD+.1, FIELD+2.3)
        steel.box('56707c', -39.1, y, .1, 8.6, FIELD+.3, FIELD+2)
    for j in range(-4, 5):
        x = at(pi, .47, 0)[0]
        steel.box('53656f', x-1.2, 7.4*j, 3.4, 7, WALK+3, WALK+6.2)
        glow.box('c9bb94', x+.56, 7.4*j, .1, 6, WALK+3.9, WALK+5.6)
        steel.box(PALE, x-1, 7.4*j, 4.4, 7.3, WALK+6.2, WALK+6.5)
    # Score board hung from the ring truss at the south end.
    y = eave(-pi/2, 1, 0)[1]+1.2
    for x in (-8, 8):
        steel.box(STEEL, x, y-.9, .5, .5, 27, 30.4)
    steel.box(DARK, 0, y, 25, 1.4, 20.6, 28.2)
    glow.box('5b6b72', 0, y+.75, 23.6, .12, 21.3, 27.5)


def approaches():
    """Broad stairs from the street on the west side to the open concourse."""
    slab = 8.2
    for t in (pi*.86, pi, pi*1.14):
        p, o = at(t, 1.02, 0), at(t, 1.4, 0)
        d = ((o[0]-p[0])**2+(o[1]-p[1])**2)**.5
        ux, uy = (o[0]-p[0])/d, (o[1]-p[1])/d
        w, n, run = 5, 16, 15
        drop = slab/n
        for k in range(n):
            r0, r1 = run*k/n, run*(k+1)/n
            z = slab-drop*k
            q = [(p[0]+ux*r-uy*s*w, p[1]+uy*r+ux*s*w) for r, s in ((r0, 1), (r0, -1), (r1, -1), (r1, 1))]
            solid(stone, 'bcb9b1' if k % 2 else 'aeaba3', q, BASE, z)
        for s in (-1, 0, 1):
            a = (p[0]-uy*s*(w-.2), p[1]+ux*s*(w-.2), slab+1)
            b = (a[0]+ux*run, a[1]+uy*run, drop+1)
            beam(steel, STEEL, a, b, .09, .09, (0, 1, 3))
            for k in range(3):
                u = (k+.5)/3
                x, y, z = [a[j]+(b[j]-a[j])*u for j in range(3)]
                steel.box(STEEL, x, y, .07, .07, z-1.5, z)
        # Entrance canopy over the gate at the head of the stairs.
        q = [(p[0]+ux*r-uy*s*(w+2), p[1]+uy*r+ux*s*(w+2)) for r, s in ((-8, 1), (-8, -1), (2.5, -1), (2.5, 1))]
        solid(steel, 'dcdfde', q, slab+3.9, slab+4.4, bottom=True)
        g = Bay(at(t, .845, 0)[:2], (at(t, .845, 0)[0]-uy, at(t, .845, 0)[1]+ux))
        for k in range(-3, 3):
            g.panel(glow, 'cdbd94', 1.5*k+.08, 1.34, slab+.1, slab+3.2, .35)


if __name__ == '__main__':
    start()
    mats = stone, steel, glow = kit.finishes('Concrete, seats and turf')
    rng = Random(1995)
    stands(rng)
    facade(rng)
    roof(rng)
    # The pitch and running track of the Goyang model fit here at the same size.
    bowl.stone, bowl.steel, bowl.FIELD, bowl.at = stone, steel, FIELD, at
    bowl.ANGLES = [(a, 1) for a in ANGLES]
    bowl.field()
    rim = [at(a, 0, 0)[:2] for a in ANGLES]
    for p, q in zip(rim, rim[1:]+rim[:1]):
        for k in range(3):
            u, v = .62+.38*k/3, .62+.38*(k+1)/3
            stone.face('7690b8', [(p[0]*u, p[1]*u, FIELD+.012), (p[0]*v, p[1]*v, FIELD+.012), (q[0]*v, q[1]*v, FIELD+.012), (q[0]*u, q[1]*u, FIELD+.012)])
    turn = [(47.6*cos(pi*k/20), (42.2 if k < 21 else -42.2)+47.6*sin(pi*k/20)) for k in list(range(21))+list(range(20, 41))]
    stone.face('b86a55', [(*p, FIELD+.018) for p in turn])
    pitchside()
    approaches()
    export('bucheon-stadium', mats)

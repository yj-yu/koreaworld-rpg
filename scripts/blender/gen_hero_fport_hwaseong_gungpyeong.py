"""Gungpyeong harbour, Hwaseong: fish market halls, the south mole and the anchor shaped fishing pier.

Run node scripts/regional-landmarks/build-bespoke.mjs fport-hwaseong-gungpyeong.
Hall outlines come from the map. The four vaulted halls, the green middle
blocks, the white barrel canopies, the violet roofs of the west hall, the
mole and the pier plan follow a satellite picture. Heights, fronts, pile
spacing, deck level and rails are estimates.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_market_port_kit import At, Finish, export, frame, grid, shade, shopfront, start, text, windows

# Every 20 m, 120 m out from the centre of the west hall.
GROUND = [[-.6, -.8, -1, -1.3, -1.6, -1.8, -1.8, -1.8, -1.5, -.8, .1, .6, -.2], [-.5, -.6, -.9, -1.1, -1.4, -1.6, -1.7, -1.6, -.1, -.5, -.6, -1.1, -1.1],
          [-.3, -.4, -.6, -.9, -1.1, -1.4, -1.5, -1.4, .2, -2.2, -2.5, -1.6, -.4], [-.2, -.2, -.4, -.7, -1, -1.1, -1.3, -1.2, -.3, -3.4, -3.5, -1.1, .7],
          [-.1, -.1, -.3, -.5, -.7, -.9, -.9, -.1, -.5, -2.1, -2.2, -.5, 1.1], [0, 0, -.1, -.3, -.4, -.5, -.5, -.1, .3, .3, .4, 1.1, 2.4],
          [0, 2.3, 2.3, .4, -.1, -.1, 0, .4, 1.5, 1.9, 1.9, 2.2, 2.7], [2.8, 3.5, 3.6, 2.1, .1, -.1, .6, 2, 2.6, 2.8, 2.4, 1.9, 1.9],
          [-.1, 3.5, 4, 2.9, 1.3, .1, 0, 1.4, 2.6, 2.8, 1.9, 1.5, 1.7], [-.2, 3.2, 3.9, 2.9, 1.5, -.4, -1, .1, 1.4, 1.7, .8, .3, .7],
          [-.2, 3.2, 3.9, 2.9, 1.2, -1.7, -2.3, -.9, -.4, -.5, -1.4, -1.4, -.6], [-.3, 0, 3.9, 2.8, .6, -2, -2.5, -1.7, -1.7, -1.7, -2.3, -2.7, -1.9],
          [-.3, 0, 3.9, 3.6, 1.2, -1.3, -2.1, -2.1, -2.1, -2.1, -2.5, -3.2, -3]]
WALL, WHITE, CONC, STEEL = 'dfe2e0', 'f1f2f4', 'b4b1a6', 'dfe4e4'
VIOLET, NORTH, SOUTH, GREEN = '5c6398', '3f7da6', '83aebd', '3f9a66'
TURN = -.0495                       # the market stands three degrees off the grid
CX, CY, HW, HD = 65, 20.5, 40.6, 39.6
HEAD, TOP, EAVE, CROWN = 5.7, 6.6, 9.9, 12.6
MOLE = 3.8
rng = Random(193)


def ground(x, y):
    return grid(GROUND, 20, x, -y)


def loc(x, z):
    """Point of the picture (x east, z south) in the turned frame of the market."""
    x, y = x-CX, -z-CY
    return x*cos(TURN)+y*sin(TURN), -x*sin(TURN)+y*cos(TURN)


def spot(cx, cy, turn, u, v):
    return cx+u*cos(turn)-v*sin(turn), cy+u*sin(turn)+v*cos(turn)


def ribbed(s, color, x0, x1, y0, y1, z0, z1, n):
    """Sheet roof sloping along Y with raised seams, and its edges."""
    for i in range(n):
        a, b = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n
        s.face(shade(color, 1.05 if i % 2 else .95), [(a, y0, z0), (b, y0, z0), (b, y1, z1), (a, y1, z1)])
        s.bar(shade(color, 1.25), (b-.05, y0, z0+.05), (b-.05, y1, z1+.05), .07)
    s.face('e4e6e4', [(x0, y0, z0-.35), (x1, y0, z0-.35), (x1, y0, z0+.02), (x0, y0, z0+.02)])
    s.face('e4e6e4', [(x1, y1, z1-.35), (x0, y1, z1-.35), (x0, y1, z1+.02), (x1, y1, z1+.02)])
    s.face('d5d8d6', [(x1, y0, z0-.35), (x1, y1, z1-.35), (x1, y1, z1), (x1, y0, z0)])
    s.face('d5d8d6', [(x0, y1, z1-.35), (x0, y0, z0-.35), (x0, y0, z0), (x0, y1, z1)])
    s.face('9a9fa0', [(x0, y1, z1-.35), (x1, y1, z1-.35), (x1, y0, z0-.35), (x0, y0, z0-.35)])


def west_hall():
    """Older hall on the quay, an L of two violet metal roofs around a low yard."""
    cx, cy, w, d = .2, .05, 42.4, 24
    s, g, l = frame((solid, sheet, glow), cx, cy, TURN)
    s.box(WALL, 0, -6, w-1.5, 10.5, -4, 8)
    s.box(WALL, -9.6, 5.9, w/2-1.2, 10.6, -4, 7)
    s.box('c9c4b4', 11.6, 6, w/2-3, 11, -4, 3.3)
    ribbed(s, VIOLET, -w/2+4, w/2+.4, -d/2-1, .6, 8.1, 9.3, 10)
    ribbed(s, shade(VIOLET, 1.12), -w/2-.4, -w/2+4, -d/2-1, 5.2, 7.7, 8.6, 2)
    ribbed(s, shade(VIOLET, .94), -w/2-.4, 2.2, .5, d/2+.6, 8.2, 7, 6)
    ribbed(s, 'b69f7c', 2.6, w/2-.2, .7, d/2+.2, 3.7, 3.4, 6)
    for x in (4, 10, 16):
        s.box('c9cdcd', x, 6.5, 1.3, 1, 3.4, 4.4)
    for q, a, off, n, kinds in ((0, w, d/2, 7, 'dgdgd'), (pi/2, 11.6, w/2, 2, 'gw'), (-pi/2, d, w/2, 5, 'wgwsg'), (pi, w/2, d/2, 4, 'sgsw')):
        shift = {pi/2: (0, -6.2), pi: (-10.6, 0)}.get(q, (0, 0))
        u, v = off*sin(q)+shift[0], -off*cos(q)+shift[1]
        x, y = spot(cx, cy, TURN, u, v)
        t = TURN+q
        fr = frame((solid, sheet, glow), x, y, t)
        top = 8 if q in (0, pi/2) else 7
        shopfront(fr, a, n, 3.7, 4.5, WALL, lambda k: ground(x+k*cos(t), y+k*sin(t)), rng, kinds, -4, awning=(VIOLET, 'e8ebe9') if q == 0 else None, reach=2)
        fr[0].box(WALL, 0, .3, a, .6, 4.5, top)
        windows(fr, a-1, n, 5.3, 6.7 if top > 7 else 6.3, rng, .3, w=.78)
        fr[0].box('b9685a' if q == 0 else 'c9cdca', 0, -.05, a, .1, 3.85, 4.4)


def vault(u, v, w, d, color, side):
    """One market hall under a curved metal roof, ridge running north to south."""
    s, g, l = frame((solid, sheet, glow), *spot(CX, CY, TURN, u, v), TURN)
    s.box(WALL, 0, 0, w-1, d-1, -5, EAVE)
    n = 10
    arc = [(-w/2-.4+(w+.8)*i/n, EAVE+(CROWN-EAVE)*(1-(2*i/n-1)**2)) for i in range(n+1)]
    for k, ((a, p), (b, q)) in enumerate(zip(arc, arc[1:])):
        for j in range(3):
            y0, y1 = [(-.5+t/3)*(d+1) for t in (j, j+1)]
            s.face(shade(color, rng.uniform(.94, 1.06)), [(a, y0, p), (b, y0, q), (b, y1, q), (a, y1, p)])
        s.bar(shade(color, 1.2), (a, -d/2-.5, p+.04), (a, d/2+.5, p+.04), .07)
        for e in (-1, 1):
            y = e*(d/2+.5)
            z = [(a, y, p-.4), (b, y, q-.4), (b, y, q+.03), (a, y, p+.03)]
            s.face('e6e8e7', z if e < 0 else z[::-1])
            # Fan of glass under the curve of each gable.
            y = e*(d/2-.4)
            z = [(a, y, EAVE-.5), (b, y, EAVE-.5), (b, y, q-.1), (a, y, p-.1)]
            m = l if k in (3, 6) else g
            m.face(['c7a874']*4 if m is l else ['6a8794']*2+['4a6472']*2, z if e < 0 else z[::-1])
            s.box(STEEL, a, y+e*.05, .12, .12, EAVE-.5, p)
    s.bar('eef1f1', (0, -d/2, CROWN+.08), (0, d/2, CROWN+.08), .3, .16)
    for y in (-d*.16, 0, d*.16):
        s.tube('6f8790', 0, y, .5, CROWN, CROWN+.55, 8)
        s.tube('8ba0a8', 0, y, .75, CROWN+.55, CROWN+.8, 8, .2)
    for q, a, off in ((0, w, d/2), (pi/2, d, w/2), (pi, w, d/2), (-pi/2, d, w/2)):
        fr = frame((solid, sheet, glow), *spot(CX, CY, TURN, u+(off-.5)*sin(q), v-(off-.5)*cos(q)), TURN+q)
        windows(fr, a-1.2, round(a/5.6), TOP+.7, EAVE-.75, rng, .3, w=.86)
    # Dark steel lattice braces the side that faces the middle court.
    x = side*(w/2+.4)
    for j in range(6):
        a, b = -d/2+d*j/6, -d/2+d*(j+1)/6
        s.bar('39444b', (x, a, EAVE-.1), (x+side*3.2, b, TOP+.3), .13)
        s.bar('39444b', (x, b, EAVE-.1), (x+side*3.2, b, TOP+.3), .09)
    s.bar('39444b', (x+side*3.2, -d/2, TOP+.3), (x+side*3.2, d/2, TOP+.3), .14)


def middle(u, v, w, d, flip):
    """Two storey block between the vaults with a green deck on top."""
    s, g, l = frame((solid, sheet, glow), *spot(CX, CY, TURN, u, v), TURN)
    top = 9.7
    s.box('d8dbd6', 0, 0, w, d, -5, top)
    s.face(GREEN, [(-w/2+.3, -d/2+.3, top+.02), (w/2-.3, -d/2+.3, top+.02), (w/2-.3, d/2-.3, top+.02), (-w/2+.3, d/2-.3, top+.02)])
    for x, y, a, b in ((0, -d/2+.12, w, .24), (0, d/2-.12, w, .24), (-w/2+.12, 0, .24, d), (w/2-.12, 0, .24, d)):
        s.box('e9ebe8', x, y, a, b, top, top+.95)
    s.box('dcd9c8', 0, d/2-1.6, w+1, 3, top+.95, top+1.25)
    s.box('cfd4cc', w*.3, -d*.24*flip, 2.6, 7.5, top, top+2.6)
    s.box('b9beb8', w*.3, -d*.24*flip, 2.9, 7.8, top+2.6, top+2.8)
    s.box('ded6cc', w*.22, d*.2*flip, 5.6, 4.4, top, top+.5)
    for i in range(6):
        s.tube('b5574c', w*.22-1.9+1.9*(i % 3), d*.2*flip-1+2*(i//3), .5, top+.5, top+.62, 6)
    s.tube('4f8fb8', -w*.3, d*.24*flip, 1.5, top, top+1.9, 10)
    s.tube('6ba6c9', -w*.3, d*.24*flip, 1.5, top+1.9, top+2.4, 10, .3)
    for q, a, off in ((0, w, d/2), (pi/2, d, w/2), (pi, w, d/2), (-pi/2, d, w/2)):
        fr = frame((solid, sheet, glow), *spot(CX, CY, TURN, u+off*sin(q), v-off*cos(q)), TURN+q)
        windows(fr, a-1.5, round(a/4.6), TOP+.6, top-.7, rng, .35, w=.86)


def barrel(u, v, w, l, along, hood):
    """White translucent barrel canopy. along is 0 for one running east to west."""
    t = TURN+(0 if along == 0 else pi/2)
    s, g, lamp = frame((solid, sheet, glow), *spot(CX, CY, TURN, u, v), t)
    n, z0, r = 7, TOP-1.9 if hood else TOP, w/2
    arc = [(-r*cos(pi*i/n), z0+r*.95*sin(pi*i/n)) for i in range(n+1)]
    for (a, p), (b, q_) in zip(arc, arc[1:]):
        s.face([WHITE, WHITE, 'e3e6ee', 'e3e6ee'], [(-l/2, b, q_), (-l/2, a, p), (l/2, a, p), (l/2, b, q_)])
        if hood:
            s.face('c9cdd3', [(-l/2, a, p-.08), (-l/2, b, q_-.08), (l/2, b, q_-.08), (l/2, a, p-.08)])
        # A steel hoop closes the sheet at both ends.
        for e in (-1, 1):
            k = .93
            x = e*(l/2+.02)
            q = [(x, a*k, z0+(p-z0)*k), (x, a*1.02, z0+(p-z0)*1.02), (x, b*1.02, z0+(q_-z0)*1.02), (x, b*k, z0+(q_-z0)*k)]
            s.face('aab2b9', q if e > 0 else q[::-1])
    if hood:
        for x in (-l/2+.3, l/2-.3):
            for y in (-r, r):
                s.tube(STEEL, x, y, .1, -4, z0, 6, cap=False)
    else:
        for e in (-1, 1):
            q = [(e*l/2, y, z) for y, z in arc]
            g.face('7f97a4', q[::-1] if e > 0 else q)


def market():
    """Ground floor of fish stalls that ties the four halls together."""
    s, g, l = frame((solid, sheet, glow), CX, CY, TURN)
    s.box(WALL, 0, 0, 2*HW-1.5, 2*HD-1.5, -5, TOP-.05)
    s.box('ccd2d2', 0, 0, 2*HW-.4, 2*HD-.4, TOP-.05, TOP)
    # Glass and metal lanes on the low roof, a violet one across the middle.
    lanes = [(-HW+.5, -HW+4, 'a9bcc4'), (-15.6, -9.4, '8ba3ad'), (9.4, 13.5, 'b3a894'), (HW-7, HW-.5, 'a9bcc4')]
    for x0, x1, c in lanes:
        n = 12
        for i in range(n):
            a, b = [-HD+.4+(2*HD-.8)*t/n for t in (i, i+1)]
            g.face(shade(c, .92+.12*(i % 2)), [(x0, a, TOP+.05), (x1, a, TOP+.05), (x1, b, TOP+.05), (x0, b, TOP+.05)])
            s.box('dfe3e3', (x0+x1)/2, a, x1-x0, .1, TOP, TOP+.14)
    mid = loc(65, -22)[1]
    for a, b in ((-HW+.4, -9), (9.4, HW-.4)):
        ribbed(s, VIOLET, a, b, mid-4.2, mid, TOP+.1, TOP+.9, 6)
        ribbed(s, VIOLET, a, b, mid, mid+4.2, TOP+.9, TOP+.1, 6)
        l.box('cfc3e6', (a+b)/2, mid, b-a, .3, TOP+.95, TOP+1.08)
    for q, a, off, n, kinds in ((0, 2*HW, HD, 13, 'dgdsg'), (pi/2, 2*HD, HW, 13, 'gsgsg'), (pi, 2*HW, HD, 13, 'gsgsg'), (-pi/2, 2*HD, HW, 13, 'sgsgd')):
        x, y = spot(CX, CY, TURN, off*sin(q), -off*cos(q))
        t = TURN+q
        fr = frame((solid, sheet, glow), x, y, t)
        shopfront(fr, a, n, HEAD, TOP, WALL, lambda k: max(.9, ground(x+k*cos(t), y+k*sin(t))), rng, kinds, -5)
        fr[0].box('3a6f9c', 0, -.05, a, .1, HEAD+.12, TOP-.12)
    c = spot(CX, CY, TURN, 7, -HD-.16)
    text(solid.mat, 'f3f4ef', '궁평항 수산물직판장', (*c, TOP-.44), .6, (cos(TURN), sin(TURN)), (sin(TURN), -cos(TURN)))
    for x, z, w, d, color, side in ((39.3, -43, 20, 30.4, NORTH, 1), (87.5, -40.2, 24.2, 30.4, shade(NORTH, .93), -1),
                                    (37.6, -1.2, 20, 30.4, SOUTH, 1), (84.8, 2.4, 24.2, 30.4, 'a2bcc2', -1)):
        vault(*loc(x, z), w, d, color, side)
    middle(*loc(62.6, -42.2), 15.6, 27, -1)
    middle(*loc(60.8, 2.6), 15.6, 29, 1)
    # Canopies stand where the picture shows them.
    for x in (34.4, 44.8, 60.4, 75.6, 89.9):
        barrel(loc(x, 17)[0], -HD+1.2, 5.4, 6, 1, True)
    for x in (38.6, 48.8, 79, 94):
        barrel(loc(x, -60)[0], HD-1.2, 5, 6, 1, True)
    for z in (-50.5, -36.8, -7.8, 7.4):
        barrel(-HW+1.4, loc(25, z)[1], 5, 5.4, 0, True)
    for z in (-48.7, -34.7, -4.3, 10):
        barrel(HW-2.4, loc(103, z)[1], 5, 5.4, 0, True)
    for x in (36.6, 77.7, 92.5):
        barrel(loc(x, -22)[0], mid, 5.4, 10.4, 1, False)


# South mole, x east and z south. Pairs of points across it, from the quay out.
MOLE_LINE = [((-26, -2), (-26, 21)), ((-66, -2), (-66, 23.5)), ((-157, -3), (-157, 24)), ((-286, -4), (-286, 21.5)), ((-308, -5), (-314.6, 20.2)),
             ((-321, 7), (-334, 13.3)), ((-349, -7), (-351.3, 1.4)), ((-373, -17), (-366.4, -10.4)), ((-398, -30), (-392, -22)), ((-412, -44), (-406, -33))]


def mole():
    """Concrete quay and lane behind a wave wall, rubble on the sea side."""
    s = solid
    for k, ((a, b), (c, d)) in enumerate(zip(MOLE_LINE, MOLE_LINE[1:])):
        z0, z1 = (.25, MOLE) if k == 0 else (MOLE, MOLE)
        a, b, c, d = [(x, -z) for x, z in (a, b, c, d)]
        l = hypot(c[0]-a[0], c[1]-a[1])
        n = max(1, round(l/18))
        for i in range(n):
            t0, t1 = i/n, (i+1)/n
            mix = lambda p, q, t: tuple(p[j]+(q[j]-p[j])*t for j in (0, 1))
            p, q, r, e = mix(a, c, t0), mix(b, d, t0), mix(b, d, t1), mix(a, c, t1)
            h0, h1 = z0+(z1-z0)*t0, z0+(z1-z0)*t1
            m0, m1 = mix(p, q, .62), mix(e, r, .62)
            s.face(shade('c9bfa9', rng.uniform(.95, 1.04)), [(*e, h1), (*m1, h1), (*m0, h0), (*p, h0)])
            s.face(shade('a9a79f', rng.uniform(.96, 1.03)), [(*m1, h1), (*r, h1), (*q, h0), (*m0, h0)])
            s.face([shade(CONC, .75)]*2+[CONC]*2, [(*e, -6), (*p, -6), (*p, h0), (*e, h1)])
            # Rubble slope, broken into uneven stones.
            def out(p, q):
                w = hypot(q[0]-p[0], q[1]-p[1])
                return (q[0]-p[0])/w, (q[1]-p[1])/w
            n0, n1 = out(p, q), out(e, r)
            m = 3
            def foot(j):
                """Top, middle and toe of the slope at one line. The jitter depends on the place only."""
                c, h, d = mix(q, r, j/m), h0+(h1-h0)*j/m, mix(n0, n1, j/m)
                k = sin(c[0]*7.3+c[1]*3.1)
                return [(c[0]+d[0]*g, c[1]+d[1]*g, z) for g, z in ((0, h-.1), (2.4+k*.5, min(h-.3, 2)-.4*k), (9+k, -6))]
            for j in range(m):
                u, v = foot(j), foot(j+1)
                s.face(shade('b8ad97', rng.uniform(.78, 1.1)), [v[0], v[1], u[1], u[0]])
                s.face(shade('8d8674', rng.uniform(.75, 1.1)), [v[1], v[2], u[2], u[1]])
            nrm = n0
            # Wave wall on the sea edge, open where the pier leaves.
            if not (k == 5 and t0 > .55 or k == 6 and t0 < .2):
                s.bar('d8d3c4', (q[0]-nrm[0]*.3, q[1]-nrm[1]*.3, h0+.45), (r[0]-nrm[0]*.3, r[1]-nrm[1]*.3, h1+.45), .5, 1)
    x, z = MOLE_LINE[-1][0], MOLE_LINE[-1][1]
    s.face(CONC, [(x[0], -x[1], -6), (z[0], -z[1], -6), (z[0], -z[1], MOLE), (x[0], -x[1], MOLE)][::-1])
    # Bollards, lamps and painted parking marks on the quay.
    for i in range(10):
        s.tube('4b5154', -75-i*20, 3.2, .24, MOLE, MOLE+.55, 8, .3)
    for i in range(8):
        x = -72-i*32
        s.tube('e3e6e5', x, -19, .09, MOLE, MOLE+7, 6, .05)
        s.bar('e3e6e5', (x, -19, MOLE+6.9), (x, -17.4, MOLE+7.1), .08)
        glow.box('fff0cf', x, -17.2, .3, .7, MOLE+7, MOLE+7.1)
    for i in range(9):
        x = -170-i*13
        s.face('4f9a62' if i % 3 else '4a5a72', [(x, -14, MOLE+.03), (x+7, -14, MOLE+.03), (x+10, -9, MOLE+.03), (x+3, -9, MOLE+.03)])


# Fishing pier in the picture: a bent landing, a straight stem and a bow with two round ends.
STEM = [(-352.4, 0.2), (-357.8, 11.5), (-357.8, 98.5)]
BOW, BOWR = (-357.7, 150.1), 50.4
DECK, PW = 4.05, 5.4


def bow(a, r=BOWR):
    return BOW[0]+r*sin(a), -BOW[1]+r*cos(a)


def pier():
    s = solid
    boards = ['a39a8c', '968d80', 'aba294']

    def slab(a, b, k):
        """One deck panel between two cross lines, with its edge beams."""
        s.face(boards[k % 3], [(*a[0], DECK), (*a[1], DECK), (*b[1], DECK), (*b[0], DECK)])
        s.face('5c5a55', [(*b[0], DECK-.5), (*b[1], DECK-.5), (*a[1], DECK-.5), (*a[0], DECK-.5)])
        for i, j in ((0, 1), (1, 0)):
            p, q = (a[i], b[i]) if i else (b[i], a[i])
            s.face('7b8084', [(*p, DECK-.5), (*q, DECK-.5), (*q, DECK), (*p, DECK)])
        # A paler strip marks the wheel guard on both edges.
        for i in (0, 1):
            p, q = a[i], b[i]
            s.bar('c4bdb0', (*p, DECK+.08), (*q, DECK+.08), .22, .16)

    def rails(p, q):
        for t in (.58, 1.12):
            s.bar(STEEL, (*p, DECK+t), (*q, DECK+t), .07 if t > 1 else .035)
        s.box(STEEL, *p, .08, .08, DECK, DECK+1.12)

    def piles(p, q):
        for t in (.12, .88):
            x, y = p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t
            s.tube('5f6f77', x, y, .32, -9, DECK-.5, 6, cap=False)
        s.bar('6f7f86', (*p, DECK-.72), (*q, DECK-.72), .4, .45)

    cross = []
    x0, x1 = -357.8-PW/2, -357.8+PW/2
    cross.append(((-356.6, 1.6), (-350.4, -2.4)))
    cross.append(((-362.4, -10.4), (x1+.2, -14.6)))
    n = 11
    for i in range(n+1):
        y = -15-83*i/n
        cross.append(((x0, y), (x1, y)))
    for k, (a, b) in enumerate(zip(cross, cross[1:])):
        slab(b, a, k)
        for i in (0, 1):
            rails(a[i], b[i])
        if k % 2:
            piles(*a)
    lamps(cross[3:13:3])
    half = .735
    n = 14
    ring = [[bow(-half+2*half*i/n, BOWR+e*PW/2) for e in (-1, 1)] for i in range(n+1)]
    for k, (a, b) in enumerate(zip(ring, ring[1:])):
        slab(b, a, k)
        rails(a[0], b[0])
        if k not in (6, 7):
            rails(a[1], b[1])
        if k % 2 == 0:
            piles(*a)
    lamps(ring[2:14:3])
    for a in (-half-.09, half+.09):
        c = bow(a)
        m, r = 10, 6.6
        ring_ = [(c[0]+r*cos(2*pi*i/m), c[1]+r*sin(2*pi*i/m)) for i in range(m)]
        s.face('a39a8c', [(*p, DECK+.01) for p in ring_])
        s.face('5c5a55', [(*p, DECK-.5) for p in ring_[::-1]])
        for i in range(m):
            p, q = ring_[i], ring_[(i+1) % m]
            s.face('7b8084', [(*p, DECK-.5), (*q, DECK-.5), (*q, DECK+.01), (*p, DECK+.01)])
            mid = ((p[0]+q[0])/2, (p[1]+q[1])/2)
            if abs(hypot(mid[0]-BOW[0], mid[1]+BOW[1])-BOWR) < 2.6 and abs(atan2(mid[0]-BOW[0], mid[1]+BOW[1])) < abs(a):
                continue
            rails(p, q)
            if i % 2 == 0:
                s.tube('5f6f77', c[0]+(p[0]-c[0])*.8, c[1]+(p[1]-c[1])*.8, .32, -9, DECK-.5, 6, cap=False)
        for i in range(3):
            t = atan2(c[1]+BOW[1], c[0]-BOW[0])+(i-1)*.7
            x, y = c[0]+4.4*cos(t), c[1]+4.4*sin(t)
            s.tube('8a6a48', x, y, .5, DECK, DECK+.45, 8)


def lamps(lines):
    for k, (a, b) in enumerate(lines):
        p, q = (a, b) if k % 2 else (b, a)
        x, y = p[0]+(q[0]-p[0])*.06, p[1]+(q[1]-p[1])*.06
        u, v = p[0]+(q[0]-p[0])*.3, p[1]+(q[1]-p[1])*.3
        solid.tube('e8ebea', x, y, .07, DECK, DECK+4.2, 6, .05)
        solid.bar('e8ebea', (x, y, DECK+4.15), (u, v, DECK+4.35), .06)
        glow.box('fff0cf', u, v, .4, .4, DECK+4.25, DECK+4.33)


def build():
    global solid, sheet, glow
    start()
    mats = [Finish('Painted steel, concrete and timber', .6, .05), Finish('Harbour glazing', .28, .15), Finish('Stall and pier glow', .5, 0, (.8, .62, .36))]
    solid, sheet, glow = [At(m) for m in mats]
    west_hall()
    market()
    mole()
    pier()
    for m in mats:
        m.build()


if __name__ == '__main__':
    build()
    export('fport-hwaseong-gungpyeong.glb')

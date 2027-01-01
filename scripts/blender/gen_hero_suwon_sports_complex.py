"""Suwon Sports Complex main stadium: open athletics bowl of 1971, east to west.

Metres, true orientation, origin at the centre of the pitch. Measured on Esri
World Imagery (viewed only): the rim and the front row, seat rows, aisles and
openings, the blue track and pits, the white portable stand in the west, the
green folded roof and the white block over the south stand, the white deck of
the house behind it, the board in the east and the feet and shadows of the four
slab light towers. Tier heights, facade, house front and tower profile are
estimates. The field is set above level 0 because the surveyed ground around
the bowl is uneven.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start

F, BASE = 8, -6
CONC, PALE, DARK, WHITE, STEEL = 'b3b0a7', 'cfcdc5', '454d51', 'e9ebe9', 'c2c8ca'
rng = Random(1971)
# Read off the picture, metres east and north of the pitch centre. The rim is
# moved back by the lean of the picture.
def read(px, dx, dy):
    return [((x-600)/4.8+dx, (600-y)/4.8+dy) for x, y in px[::-1]]


RIM = read([(600, 158), (700, 166), (800, 187), (880, 215), (950, 250), (1010, 290), (1060, 340), (1100, 395), (1130, 450),
            (1148, 520), (1152, 600), (1145, 680), (1130, 740), (1105, 795), (1070, 850), (1030, 895), (970, 940), (880, 980),
            (790, 1005), (690, 1018), (600, 1022), (470, 1015), (405, 1003), (330, 985), (255, 955), (180, 915), (120, 865),
            (70, 790), (35, 700), (22, 620), (28, 520), (50, 440), (90, 370), (150, 300), (215, 250), (300, 205), (400, 175),
            (500, 162)], 3.4, 1.4)
FRONT = read([(600, 302), (750, 308), (850, 326), (940, 365), (985, 410), (1030, 480), (1062, 550), (1072, 610), (1062, 690),
              (1040, 760), (1010, 812), (975, 845), (930, 868), (850, 890), (760, 908), (680, 916), (600, 918), (470, 908),
              (400, 895), (320, 870), (240, 838), (200, 812), (165, 765), (140, 710), (122, 650), (119, 590), (127, 510),
              (150, 455), (215, 392), (260, 365), (350, 335), (440, 315)], .6, .3)
SECTORS = 48
STATIONS = [(2*pi*(k+t)/SECTORS, kind) for k in range(SECTORS) for t, kind in ((0, 1), (.86, 0))]
N = len(STATIONS)


def reach(ring, a):
    """Distance from the centre to a closed line in one direction."""
    c, s = cos(a), sin(a)
    for (x0, y0), (x1, y1) in zip(ring, ring[1:]+ring[:1]):
        dx, dy = x1-x0, y1-y0
        d = c*dy-s*dx
        if abs(d) > 1e-9:
            t, u = (x0*dy-y0*dx)/d, (x0*s-y0*c)/d
            if t > 0 and -1e-9 <= u <= 1+1e-9:
                return t
    raise ValueError(a)


REACH = [(reach(FRONT, a), reach(RIM, a)) for a, _ in STATIONS]


def crest(a):
    return F+8.6+2.8*sin(a)**2


def at(i, f, h):
    a = STATIONS[i % N][0]
    p, q = REACH[i % N]
    r = p+(q-p)*f
    return r*cos(a), r*sin(a), h(a) if callable(h) else h


def strip(mat, color, i, f0, h0, f1, h1):
    mat.face(color, [at(i, f0, h0), at(i, f1, h1), at(i+1, f1, h1), at(i+1, f0, h0)])


def bowl():
    rows = 9
    pale, cool, bare = ['c9ccd0', 'd2d4d5', 'c2c6cb'], ['b3bbcb', 'bdc4d1', 'aab3c5'], ['a8adb1', 'b1b5b7', '9fa5a9']
    for i, (a, kind) in enumerate(STATIONS):
        strip(stone, PALE, i, 0, F-.5, 0, F+1.4)
        strip(stone, CONC, i, 0, F+1.4, .05, F+1.4)
        tones = cool if abs(a-pi/2) < .62 else bare if pi*1.13 < a < pi*1.93 else pale
        # Openings to the concourse stand in two rows, every third block.
        door = (3, 6)[(i//2) // 3 % 2] if kind and (i//2) % 3 == 1 else None
        for k in range(rows):
            f, g = .05+.86*k/rows, .05+.86*(k+1)/rows
            lo = lambda t, k=k: F+1.4+(crest(t)-F-1.9)*(k/rows)**1.12
            hi = lambda t, k=k: F+1.4+(crest(t)-F-1.9)*((k+1)/rows)**1.12
            m = f+(g-f)*.58
            # Pale seat bench in front, darker foot space behind it.
            strip(stone, rng.choice(tones) if kind else '9c9b95', i, f, lambda t: lo(t)+.3, m, lambda t: lo(t)+.3)
            strip(stone, '85868a' if kind else '9c9b95', i, m, lambda t: lo(t)+.1, g, lambda t: lo(t)+.1)
            strip(stone, '77787a', i, g, lambda t: lo(t)+.1, g, lambda t: hi(t)+.3)
            if k == door:
                p, q = at(i, m, lo), at(i+1, m, lo)
                x, y = p[0]+(q[0]-p[0])*.5, p[1]+(q[1]-p[1])*.5
                c, s, e = cos(a), sin(a), lo(a)
                box = [(x+c*u-s*v, y+s*u+c*v) for u, v in ((-1.1, -1.3), (1.6, -1.3), (1.6, 1.3), (-1.1, 1.3))]
                solid(stone, 'c4c2ba', box, e, e+1.35)
                stone.face('26292b', [(*u, e+1.36) for u in [(x+c*u-s*v, y+s*u+c*v) for u, v in ((-.9, -1), (1.3, -1), (1.3, 1), (-.9, 1))]])
        top = lambda t: crest(t)-.3
        strip(stone, CONC, i, .91, top, .975, top)
        strip(stone, PALE, i, .975, top, .975, lambda t: crest(t)+.7)
        strip(stone, PALE, i, .975, lambda t: crest(t)+.7, 1, lambda t: crest(t)+.7)


def facade():
    """Concrete frame outside: plinth, open arcade, blank band and ribs."""
    for i, (a, kind) in enumerate(STATIONS):
        out = lambda mat, c, f0, h0, f1, h1: strip(mat, c, i, f1, h1, f0, h0)
        out(stone, '99968d', 1, BASE, .995, 2.4)
        out(stone, '8c8981', .995, 2.4, .995, 2.9)
        lit = kind and rng.random() < .22
        # Dark galleries behind the frame, on two levels.
        for lo, hi in ((2.9, 7.3), (8.2, 12)):
            strip(stone, '77756e', i, .95, lo, .995, lo)
            out(glow if lit and lo < 3 else metal, 'bfae88' if lit and lo < 3 else rng.choice(['4c565b', '434c51', '555f63']), .95, lo, .95, hi)
            strip(stone, '6b6963', i, .995, hi, .95, hi)
        out(stone, CONC, .995, 7.3, .995, 8.2)
        out(stone, rng.choice([PALE, 'c9c7bf', 'd3d1ca']), .995, 12, 1, lambda t: crest(t)+.7)
        for h in (9.2,):
            p, q = at(i+1, .993, h), at(i, .993, h)
            beam(metal, STEEL, p, q, .07, .07, (0, 1, 3), False)
        if kind == 0:
            x, y, _ = at(i, 1, 0)
            c, s = cos(a), sin(a)
            w, d = (.5, 1.2)
            lean = lambda r, h: [(x+c*(r+u)-s*v, y+s*(r+u)+c*v, h) for u, v in ((d, -w), (d, w), (-1.6, w), (-1.6, -w))]
            for lo, hi in zip([lean(0, BASE), lean(0, 6)], [lean(0, 6), lean(-.6, crest(a)+1)]):
                for k in (0, 1, 3):
                    stone.face(PALE if k == 0 else 'bab7ae', [lo[k], lo[(k+1) % 4], hi[(k+1) % 4], hi[k]])
            stone.face(PALE, lean(-.6, crest(a)+1))


def field():
    def oval(half, r, n=14):
        pts = [(half+r*cos(t), r*sin(t)) for t in [-pi/2+pi*k/n for k in range(n+1)]]
        return pts+[(-x, -y) for x, y in pts]
    flat = lambda m, c, pts, h: m.face(c, [(*p, F+h) for p in pts])
    flat(stone, 'b9b2a4', [(REACH[i][0]*1.004*cos(a), REACH[i][0]*1.004*sin(a)) for i, (a, _) in enumerate(STATIONS)], 0)
    lines = [oval(42.2, 46.3), oval(42.2, 36.5)]
    for k in range(len(lines[0])):
        p, q, u, v = lines[0][k-1], lines[0][k], lines[1][k], lines[1][k-1]
        stone.face('4a7cc6' if k % 2 else '4e81cb', [(*p, F+.05), (*q, F+.05), (*u, F+.05), (*v, F+.05)])
    for lane in range(5):
        r = 36.56+2.44*lane
        a, b = oval(42.2, r, 8), oval(42.2, r+.12, 8)
        for k in range(len(a)):
            stone.face('dfe4ea', [(*a[k-1], F+.075), (*b[k-1], F+.075), (*b[k], F+.075), (*a[k], F+.075)][::1])
    flat(stone, '5b89c9', oval(42.2, 36.5), .03)
    flat(stone, '4c7ec8', rect(-38, -41.6, 77, 9.4), .04)
    for k in range(14):
        flat(stone, '4a6236' if k % 2 else '50693a', rect(-52.5+7.5*(k+.5), 0, 7.5, 68), .06)
    chalk = lambda x, y, w, d: flat(stone, 'e8ebe4', rect(x, y, w, d), .1)
    for y in (-33.9, 33.9):
        chalk(0, y, 105, .16)
    for x in (-52.4, 0, 52.4):
        chalk(x, 0, .16, 68)
    for s in (-1, 1):
        for dx, dy in ((16.5, 20.16), (5.5, 9.16)):
            chalk(s*(52.5-dx), 0, .16, 2*dy)
            for y in (-dy, dy):
                chalk(s*(52.5-dx/2), y, dx, .16)
        for y in (-3.66, 3.66):
            metal.box(WHITE, s*52.5, y, .13, .13, F, F+2.44)
        metal.box(WHITE, s*52.5, 0, .13, 7.4, F+2.38, F+2.5)
    for k in range(20):
        t0, t1 = 2*pi*k/20, 2*pi*(k+1)/20
        stone.face('e8ebe4', [(r*cos(t), r*sin(t), F+.1) for r, t in ((9.07, t0), (9.23, t0), (9.23, t1), (9.07, t1))])
    # White portable stand behind the west goal.
    for k in range(10):
        x = -57.9-1.33*k
        for j in range(5):
            stone.box(rng.choice(['e6e8e6', 'dde0df', 'eceeec']), x, -20.6+9.8*j, .8, 9.3, F+.75+.42*k, F+.95+.42*k)
            stone.face('aab0b4', [(x-.93, -25.2+9.8*j, F+.72+.42*k), (x-.4, -25.2+9.8*j, F+.72+.42*k), (x-.4, -16+9.8*j, F+.72+.42*k), (x-.93, -16+9.8*j, F+.72+.42*k)])
        metal.box('80898d', x-.6, -1, .06, 48.6, F, F+.75+.42*k)
    for y in (-25.6, 23.6):
        for k in range(5):
            beam(metal, STEEL, (-57.3-13.3*k/4, y, F+1.2+4*k/4), (-57.3-13.3*k/4, y, F), .09, .09, (0, 1, 2, 3), False)
        beam(metal, STEEL, (-57.3, y, F+1.9), (-70.9, y, F+6.1), .09, .09)
    beam(metal, STEEL, (-70.9, 23.6, F+6.1), (-70.9, -25.6, F+6.1), .09, .09)
    # Long jump runway with two pits, boards and shelters beside the pitch.
    flat(stone, '6d93c4', rect(1, 54.2, 60, 1.5), .06)
    for x in (-34, 37):
        flat(stone, 'c9a266', rect(x, 53, 10, 6.8), .08)
    for y, x0, x1, n in ((39.2, -52, 53, 21), (51.4, -53, 55, 12)):
        for k in range(n):
            u, w = x0+(x1-x0)*(k+.5)/n, (x1-x0)/n-.25
            metal.box(rng.choice(['2f3d52', '34455c', '2b3442']), u, y, w, .16, F+.05, F+1)
    for x, w, c in ((-17.5, 14.5, '39424b'), (14, 14.5, '39424b'), (-37, 11.5, '8d989f'), (34, 11.5, '8d989f')):
        metal.box('dfe3e3', x, -47.7, w, .12, F+.1, F+2)
        metal.box(c, x, -46.8, w, 2.1, F+1.95, F+2.08)
        for k in range(4):
            metal.box(STEEL, x-w/2+.2+(w-.4)*k/3, -46, .08, .08, F+.05, F+1.95)
        for k in range(8):
            stone.box('5877a8', x-w/2+1+(w-2)*k/7, -47.1, .5, .5, F+.1, F+.55)


def main_stand():
    """House of three floors behind the south stand, white block and green roof on top."""
    # Outer line of the house from west to east, then back along the rim.
    back = [(-63, -81.5), (-54, -87), (-43, -91.4), (-27, -93.4), (0, -94.6), (29, -93), (45, -90.6), (55.5, -87.6), (60.5, -84)]
    ring = [(57.5, -74.5), (40, -79.5), (20, -82.5), (0, -83.5), (-24, -82), (-38, -79.5), (-52, -75), (-60, -72.5)]
    top = F+9.2
    solid(stone, CONC, back+ring, BASE, .1)
    solid(stone, 'ddd9cf', back+ring, .1, top)
    for a, b in zip(back, back[1:]):
        bay = Bay(a, b)
        n = max(2, round(bay.width/4))
        w = bay.width/n
        brick = a[0] < -43 or a[0] > 44
        for lo, hi in ((.5, 4.6), (5.7, 8.7), (9.8, 12.6), (13.5, 16)):
            for k in range(n):
                on = rng.random() < (.45 if lo < 1 else .25)
                bay.panel(metal, rng.choice(['4a5b63', '52656d', '43535a']), w*k+.35, w-.7, lo, hi, .03)
                if on:
                    bay.panel(glow, 'c9b88f', w*k+.45, w-.9, hi-1.3, hi-.15, .05)
                bay.panel(metal, 'aeb4b5', w*(k+.5)-.04, .08, lo, hi, .07)
            bay.ledge(stone, '8f4f43' if brick else 'e6e3db', 0, bay.width, hi+.25, hi+.6, .55)
        for k in range(n+1):
            bay.ledge(stone, 'e6e3db', min(bay.width-.5, max(0, w*k-.25)), .5, BASE, top, .45)
        # White parapet around the deck, with a low steel rail.
        bay.ledge(stone, 'eeeae1', 0, bay.width, top, top+.75, .5)
        for h in (1, 1.3):
            bay.panel(metal, STEEL, 0, bay.width, top+h, top+h+.06, .2)
    # Red-brown stair flights at both ends of the deck.
    for x0, x1, y0, y1 in ((-61, -46, -79.6, -84.5), (55, 40, -82, -87.2)):
        for k in range(9):
            u, v = (k+.5)/9, top+.9-.09*k
            stone.box(('8d4a3f', '9a5547')[k % 2], x0+(x1-x0)*u, y0+(y1-y0)*u, abs(x1-x0)/9+.1, 2.6, top-.1, v)
    # Entrance hood, doors and steps in the middle of the house.
    x, y = -1, -94.6
    for s in (-1, 1):
        for d in (1.5, 4.6):
            stone.box(PALE, x+8*s, y-d, .7, .7, BASE, 4.7)
    stone.box(WHITE, x, y-2.6, 20, 6, 4.7, 5.3)
    for k in range(5):
        glow.box('f0e2bd', x-7.2+3.6*k, y-2.6, 1.4, .5, 4.62, 4.7)
    for k in range(3):
        stone.box('a6a39a', x, y-2.8-.18*(3-k), 21+.8*(2-k), 5.6+.36*(2-k), BASE, .17*(k+1)-.12)
    door = Bay((x-7, y-.6), (x+7, y-.6))
    for k in range(7):
        door.panel(metal, '55707b', 2*k+.05, 1.9, .4, 3.4)
        door.panel(glow, 'd2be92', 2*k+.05, 1.9, 3.4, 4.3)
    # White block at the west end of the roof, with press windows to the pitch.
    solid(stone, 'eceae4', rect(-31.2, -80, 13, 15.6), F+5, F+14.2)
    stone.box('f4f3ee', -31.2, -80, 13.7, 16.2, F+14.2, F+14.7)
    front = Bay((-24.9, -72.18), (-37.5, -72.18))
    for k in range(5):
        front.panel(glow if k == 2 else metal, 'c8b98f' if k == 2 else '4e6069', 12.6*k/5+.15, 12.6/5-.3, F+9.6, F+12.6, .04)
    # Green roof of folded sheet on raking frames. Ridges and valleys meet in a zigzag.
    x0, x1, yb, yf, n = -23.6, 20.4, -84.6, -70.8, 8
    zb, zf = F+13.6, F+16.4
    ym = (yb+yf)/2
    green = ['5fae4e', '6bbb58', '54a045', '64b352']
    for k in range(n):
        u, v = x0+(x1-x0)*k/n, x0+(x1-x0)*(k+1)/n
        m, zm = (u+v)/2, (zb+zf)/2
        p, q, r, t, c = (u, yb, zb), (v, yb, zb), (v, yf, zf), (u, yf, zf), (m, ym, zm+1)
        for j, tri in enumerate(((p, q, c), (q, r, c), (r, t, c), (t, p, c))):
            metal.face(green[j], tri)
            metal.face('9fb79b', [(a, b, h-.12) for a, b, h in tri][::-1])
        beam(metal, '8fcf7d', (u, yb, zb+.12), (u, yf, zf+.12), .16, .14, (0, 1, 3), False)
        for y, z in ((yf, zf), (yb, zb)):
            f = 1 if y == yf else -1
            q2 = [(u, y+f*.03, z-.55), (v, y+f*.03, z-.55), (v, y+f*.03, z+.16), (u, y+f*.03, z+.16)]
            metal.face('e6eae4', q2 if f < 0 else q2[::-1])
            metal.face('bfc6c0', [(a, y-f*.05, h) for a, _, h in q2][::1 if f > 0 else -1])
        # Frames: rear post, front post in the stand, beam with a stay.
        if k % 2 == 0 or k == n-1:
            e = u if k < n-1 else v
            for yy, z in ((yb+1, zb), (ym+1.5, (zb+zf)/2+.2)):
                metal.box(WHITE, e, yy, .36, .36, F+6, z)
            beam(metal, WHITE, (e, yb, zb-.1), (e, yf, zf-.1), .26, .5, (0, 1, 2, 3), True)
            beam(metal, WHITE, (e, ym+1.5, F+11.4), (e, yf-2.2, zf-.7), .18, .2)
        glow.box('f4ecd2', m, yf-1.2, 2.4, .35, zf-.42, zf-.28)
    for x, f in ((x0, -1), (x1, 1)):
        q = [(x, yb, zb-.55), (x, yf, zf-.55), (x, yf, zf+.16), (x, yb, zb+.16)]
        metal.face('e6eae4', q if f > 0 else q[::-1])
    # Guest seats and the glazed box under the roof.
    solid(stone, WHITE, rect(-1.6, -82.4, 42, 3.4), F+8, F+12.4)
    front = Bay((19.4, -80.68), (-22.6, -80.68))
    for k in range(14):
        on = k % 5 == 1
        front.panel(glow if on else metal, 'c8b98f' if on else '4e6069', 3*k+.12, 2.76, F+9.4, F+11.9, .04)


def towers():
    """Four slab light towers outside the rim and the board in the east."""
    for x, y in ((84, 76.5), (-77.5, 82), (-82, -78), (80, -87)):
        r = hypot(x, y)
        c, s = x/r, y/r
        ring = lambda w, d, o=0: [(x+c*(u+o)-s*v, y+s*(u+o)+c*v) for u, v in ((-d, -w), (d, -w), (d, w), (-d, w))]
        levels = [(BASE, 3.2, 1.5), (F+4, 3.1, 1.35), (F+18, 2.7, 1.1), (F+31.5, 2.4, .9)]
        for (h0, w0, d0), (h1, w1, d1) in zip(levels, levels[1:]):
            a, b = ring(w0, d0), ring(w1, d1)
            for k in range(4):
                j = (k+1) % 4
                stone.face(('c6c2b7', 'bdb9ae', 'c6c2b7', 'b5b1a6')[k], [(*a[k], h0), (*a[j], h0), (*b[j], h1), (*b[k], h1)])
        # Grooves on both broad faces, floors inside show as thin slots.
        for f in (-1, 1):
            for v in (-1, 1):
                q = [(x+c*f*(1.37-.45*t)-s*(v+w), y+s*f*(1.37-.45*t)+c*(v+w), F+4.5+26*t) for w, t in ((-.12, 0), (.12, 0), (.12, 1), (-.12, 1))]
                stone.face('8f8c84', q if f > 0 else q[::-1])
        # Head: a deep lamp tray that leans over the field, with a service deck.
        solid(stone, 'cfccc3', ring(6.6, 1.5, -.4), F+31.5, F+32, bottom=True)
        side = lambda d, h, o=0: (x-c*o-s*d, y-s*o+c*d, h)
        z = F+32
        lean = .9
        A, B = [side(-6.3, z, .5), side(6.3, z, .5), side(6.3, z+6.2, .5+lean), side(-6.3, z+6.2, .5+lean)], [side(-6.3, z, -.2), side(6.3, z, -.2), side(6.3, z+6.2, -.2+lean), side(-6.3, z+6.2, -.2+lean)]
        metal.face('596265', A[::-1])
        metal.face('6e777a', B)
        for i in range(4):
            j = (i+1) % 4
            metal.face('9aa2a4', [A[i], A[j], B[j], B[i]])
        for r_ in range(5):
            for k in range(8):
                d, h = -5.4+1.54*k, z+.4+1.15*r_
                o = .56+lean*(h-z)/6.2
                glow.face('f2f0e4', [side(d+.52, h, o), side(d-.52, h, o), side(d-.52, h+.85, o+.12), side(d+.52, h+.85, o+.12)])
        for d in (-6.4, 0, 6.4):
            metal.box(STEEL, *side(d, 0, -1.6)[:2], .1, .1, F+32, F+33.1)
        beam(metal, STEEL, side(-6.4, F+33.1, -1.6), side(6.4, F+33.1, -1.6), .08, .08)
    x, y0 = 109, -9.6
    for y in (-8, 0, 8):
        metal.box(STEEL, x+.8, y0+y, .5, .5, F+4, F+10)
    metal.box('d9dcdb', x, y0, 1.6, 21.5, F+9.6, F+17.4)
    metal.face('20262a', [(x-.82, y0+10, F+10.2), (x-.82, y0-10, F+10.2), (x-.82, y0-10, F+16.8), (x-.82, y0+10, F+16.8)])
    metal.box(WHITE, x-.1, y0, 1.9, 22, F+17.4, F+17.8)


def finishes():
    global stone, metal, glow
    stone = Finish('Weathered concrete and seats', .86, 0)
    metal = Finish('Painted steel and glazing', .45, .2)
    glow = Finish('Stadium glow', .5, 0, (.8, .68, .48))
    return stone, metal, glow


if __name__ == '__main__':
    start()
    mats = finishes()
    bowl()
    facade()
    field()
    main_stand()
    towers()
    export('suwon-sports-complex', mats)

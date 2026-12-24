"""International passenger terminal of Pyeongtaek and Dangjin port, opened 2024.

Metres, local x toward the city side and z toward the south hall, turned by the
placement. The plan with its narrow waist, the roof that dips at the waist and
climbs to the hall, the sunken pale roof with plant, solar fields, white
rolled roof ends, the terrace on the quay side and the covered walks follow the
satellite picture. The hall height follows a news report on pipes 24 to 26 m
up, the lower part follows its shadow. Facades, floors and lamps are estimates.
"""
from math import ceil
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_national_maritime_museum import Site

WHITE, PALE, GREY, ROOF, BLUE, SAND, DARK, SOLAR, BASEC = 'eef0ee', 'd9dcda', '9aa1a4', 'b0b8bb', '7f949f', 'e2d6bf', '3a444a', '39414c', '94928b'
GLASS = ['56727f', '648290', '4b6572', '6f8c98']
BASE, NORTH, SOUTH = -3, -83, 103
CENTRE = (-11, 10)
WEST = [(-83, -41.3), (34, -41.3), (40, -40.3), (45, -38.2), (51, -33), (57, -28.6), (62, -27), (68, -26.6), (75, -27.3), (103, -27.8)]
EAST = [(-83, 20), (38, 20), (44, 19.4), (52, 17.5), (60, 16), (66, 15.6), (75, 16.4), (85, 17.6), (103, 17.8)]
TOP = [(-83, 20.2), (-70, 20.8), (-58, 20), (-39, 19.6), (-30, 20.5), (-20, 20), (-6, 19.6), (6, 20.5), (18, 20), (26, 19.4), (32, 17.8), (38, 15),
       (44, 11.6), (48, 12.4), (53, 15.6), (58, 19.8), (63, 24.2), (67, 27), (71, 28.2), (80, 28.6), (92, 28.4), (103, 27.8)]
FLOOR = [(18, 17.2), (26, 16.6), (34, 14.4), (42, 11.9)]           # valley between the rolled ends
IN_W = [(18, -22), (24, -21.6), (30, -19.6), (34, -16.6), (38, -14.4), (44, -13.4)]
IN_E = [(18, 3), (24, 3.2), (30, 2), (34, .6), (38, -.6), (44, -1.4)]


def at(line, z):
    if z <= line[0][0]:
        return line[0][1]
    for a, b in zip(line, line[1:]):
        if z <= b[0]:
            return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])
    return line[-1][1]


def cuts(a, b, step):
    n = max(1, ceil((b-a)/step))
    return [a+(b-a)*i/n for i in range(n+1)]


def sheet(k, color, zs, x0, x1, h, seams=False):
    """Roof strip between two edges, one flat panel for each station."""
    for i, (a, b) in enumerate(zip(zs, zs[1:])):
        q = [(x0(a), -a, h(a)), (x0(b), -b, h(b)), (x1(b), -b, h(b)), (x1(a), -a, h(a))]
        k.s.face(color if isinstance(color, str) else color[i % len(color)], q)
        if seams:
            q = [(x0(a), -a, h(a)+.1), (x0(a+.22), -a-.22, h(a+.22)+.1), (x1(a+.22), -a-.22, h(a+.22)+.1), (x1(a), -a, h(a)+.1)]
            k.s.face('8a959a', q)


def roofs(k):
    top = lambda z: at(TOP, z)
    w, e = lambda z: at(WEST, z), lambda z: at(EAST, z)
    both = lambda c: (lambda z: c)
    sheet(k, ROOF, cuts(-83, -58, 6.3), w, e, top)
    for z0, z1, tint in ((-58, -39, 'a9b4b8'), (-39, -19.5, ROOF), (-19.5, -5, 'a6b3b8'), (-5, 18, ROOF)):
        sheet(k, tint, cuts(z0, z1, 7), w, both(-22), top)
        sheet(k, tint, cuts(z0, z1, 7), both(4.4), e, top)
    sheet(k, ROOF, [-58, -56], both(-22), both(4.4), top)
    zs = [18, 24, 28, 31, 34, 37, 40, 42, 44]
    tone = ['b3babc', 'c0c5c5', 'd9dcda', 'eef0ee', 'f3f4f2', 'f3f4f2', 'eef0ee', 'eef0ee']
    sheet(k, tone, zs, w, lambda z: at(IN_W, z), top)
    sheet(k, tone, zs, lambda z: at(IN_E, z), e, top)
    sheet(k, 'a9b1b2', [18, 22, 26, 34, 42, 44.2], lambda z: at(IN_W, z), lambda z: at(IN_E, z), lambda z: at(FLOOR, z))
    for line, s in ((IN_W, 1), (IN_E, -1)):          # cheeks of the valley
        for a, b in zip(zs, zs[1:]):
            q = [(at(line, a), -a, at(FLOOR, a)-1), (at(line, b), -b, at(FLOOR, b)-1), (at(line, b), -b, top(b)), (at(line, a), -a, top(a))]
            k.s.face('cdd1cf', q[::-1] if s < 0 else q)
    sheet(k, [BLUE, '7a8f9a'], [44, 46.5, 49, 51.5, 54, 56.5, 59, 61.5, 64, 66.5, 68.5], w, e, top, True)
    sheet(k, ['aab3b4', 'adb6b7'], [68.5, 71, 75, 80, 86, 92, 98, 103], w, e, top)
    # Sunken pale roof with its walls and the plant at the south end.
    lo = 16.6
    k.box(k.s, SAND, -22, 4.4, -56, 18, lo-1, lo)
    for a, b in (((-22, 20), (-22, -56)), ((4.4, -56), (4.4, 20)), ((-22, -56), (4.4, -56))):
        f = k.edge(b, a)
        f.panel(k.s, 'c5cac8', 0, f.width, lo-1, 20.05)
        g = k.edge(a, b)
        g.panel(k.s, WHITE, 0, g.width, 19.4, 20.7, .05)
    k.box(k.s, 'c2c6c4', -21.6, 3.6, 10.6, 20, lo, lo+.6)
    k.box(k.s, 'cdd1cf', -21.6, 3.6, 19.6, 20.2, lo, 19.4)
    for x in (-18.4, -9.6):
        k.box(k.s, 'b7bcbb', x, x+7.4, 13.6, 19, lo, lo+2.6)
        k.box(k.s, '6b7478', x+.2, x+7.2, 11.2, 13.4, lo, lo+1.4)
        for i in (0, 1):
            k.box(k.s, DARK, x+.7+i*3.5, x+3.2+i*3.5, 15, 17.6, lo+2.6, lo+2.9)
    for z in (-46, -28, -10):
        k.box(k.s, 'cfc6b4', -21.4, -20.2, z, z+2, lo, lo+1)
    # Solar fields.
    fields = [(-40.4, -31, -82, -61), (-24, -3, -82, -61), (-.6, 18.6, -82, -61), (-40, -24, -38.6, -22), (6.4, 18.4, -38.6, -20.4),
              (-40, -24, -4.6, 17), (6.4, 18.4, -4.6, 17)]
    for x0, x1, z0, z1 in fields:
        n = max(3, round((z1-z0)/2.6))
        for i in range(n):
            a, b = z0+(z1-z0)*i/n, z0+(z1-z0)*(i+.88)/n
            k.s.face(SOLAR if i % 2 else '3f4856', [(x0, -a, top(a)+.25), (x0, -b, top(b)+.25), (x1, -b, top(b)+.25), (x1, -a, top(a)+.25)])


def verge(k, line, s):
    """White edge that runs along the wave of the roof."""
    zs = sorted({z for z, _ in line} | {z for z, _ in TOP} | {49.5, 55, 60.5, 65})
    for a, b in zip(zs, zs[1:]):
        p, q = (at(line, a), a), (at(line, b), b)
        ha, hb = at(TOP, a), at(TOP, b)
        o = lambda pt, d: (pt[0]+s*d, -pt[1])
        faces = [[(*o(p, .55), ha-1.1), (*o(q, .55), hb-1.1), (*o(q, .55), hb+.45), (*o(p, .55), ha+.45)],
                 [(*o(p, .55), ha+.45), (*o(q, .55), hb+.45), (*o(q, -.35), hb+.45), (*o(p, -.35), ha+.45)],
                 [(*o(p, -.35), ha+.45), (*o(q, -.35), hb+.45), (*o(q, -.35), hb-.1), (*o(p, -.35), ha-.1)],
                 [(*o(p, 0), ha-1.1), (*o(q, 0), hb-1.1), (*o(q, .55), hb-1.1), (*o(p, .55), ha-1.1)]]
        for f in faces:
            k.s.face(WHITE, f[::-1] if s > 0 else f)


def wall(k, line, s, city):
    """Side wall below the wave: glass toward the city, panels toward the quay."""
    zs = [z for z in cuts(-83, 34, 5.85)]+[38, 41.5, 45, 49, 53, 57, 61, 65, 69]+cuts(69, 103, 5.7)[1:]
    for i, (a, b) in enumerate(zip(zs, zs[1:])):
        p, q = (at(line, a), a), (at(line, b), b)
        f = k.edge(q, p) if s > 0 else k.edge(p, q)
        ha, hb = at(TOP, a)-1, at(TOP, b)-1
        if s > 0:
            ha, hb = hb, ha
        low = min(ha, hb)
        hall = a >= 41
        f.panel(k.s, BASEC, 0, f.width, BASE, .5)
        if hall or city:
            rows = [r for r in (.5, 4.2, 6, 10.2, 12, 16.2, 18, 22, 25.8) if r < low-1]+[low]
            for j, (lo, hi) in enumerate(zip(rows, rows[1:])):
                spandrel = not hall and j % 2
                if spandrel:
                    f.panel(k.s, '8d9a9f', 0, f.width, lo, hi, .02)
                    continue
                for m in (0, 1):
                    on = k.rng.random() < (.32 if j == 0 else .13)
                    f.panel(k.l if on else k.g, 'a49f8c' if on else k.rng.choice(GLASS), m*f.width/2, f.width/2, lo, hi, .02)
                f.ledge(k.s, 'c9cecd', 0, f.width, hi-.09, hi+.09, .14)
            if ha != hb:
                k.g.face(GLASS[i % 4], [f.at(0, low), f.at(f.width, low), f.at(f.width, hb), f.at(0, ha)] if hb > ha else [f.at(0, low), f.at(f.width, low), f.at(0, ha)])
            for m in (1, 2, 3):
                f.panel(k.s, 'bfc6c6', m*f.width/4-.05, .1, .5, low, .07)
            f.ledge(k.s, WHITE, 0, .34, .1, ha, .8 if city else .5)
        else:
            k.s.face('ccd0ce' if i % 2 else 'd2d5d3', [f.at(0, .5), f.at(f.width, .5), f.at(f.width, hb), f.at(0, ha)])
            for h in (6.2, 12.2):
                if h < low:
                    f.panel(k.s, GREY, 0, f.width, h-.08, h+.08, .04)
            for h, on in ((7.4, .25), (13.4, .2)):
                l = k.rng.random() < on
                if h+3.2 > low:
                    continue
                for m in range(3):
                    f.panel(k.l if l and m == 1 else k.g, 'a49f8c' if l and m == 1 else GLASS[(i+m) % 4], .3+m*(f.width-.6)/3, (f.width-.6)/3-.1, h, h+3, .04)
            if i % 3 == 1:
                f.panel(k.s, '7f898c', .7, f.width-1.4, .1, 4.6, .05)
                for h in (1.4, 2.6, 3.8):
                    f.panel(k.s, '6d777b', .7, f.width-1.4, h, h+.08, .08)
            else:
                f.panel(k.g, GLASS[i % 4], .5, f.width-1, 2.6, 4.8, .04)
            f.panel(k.s, 'b4b9b7', 0, .12, .5, min(ha, low), .05)
    verge(k, line, s)


def ends(k):
    """Glazed hall front in the south and the closed north end."""
    x0, x1 = at(WEST, 103), at(EAST, 103)
    f = k.edge((x0, 103), (x1, 103))
    h = at(TOP, 103)
    n, rows = 14, [.4, 4.6, 8.6, 12.6, 16.6, 20.6, h-1.2]
    du = (f.width-2)/n
    f.panel(k.s, WHITE, 0, f.width, BASE, h)
    for r, (lo, hi) in enumerate(zip(rows, rows[1:])):
        for i in range(n):
            on = k.rng.random() < (.5 if r == 0 else .2)
            f.panel(k.l if on else k.g, 'a49f8c' if on else k.rng.choice(GLASS), 1+i*du, du, lo, hi, .04)
        f.ledge(k.s, 'cfd4d3', 1, f.width-2, hi-.12, hi+.12, .22)
    for i in range(n+1):
        big = i % 2 == 0
        f.ledge(k.s, WHITE if big else 'c6cccb', 1+i*du-(.22 if big else .06), .44 if big else .12, .1, h-1, .7 if big else .2)
    f.ledge(k.s, WHITE, -.5, f.width+1, h-1.2, h+.45, 1.3)
    for u in (-.4, f.width-.6):
        f.ledge(k.s, WHITE, u, 1, BASE, h, 1.1)
    # Porch over the south doors.
    k.box(k.s, WHITE, x0+1.5, x1-1.5, 103, 109.6, 5, 5.7)
    k.box(k.s, 'c3c7c5', x0+1.8, x1-1.8, 103, 109.3, 5.65, 5.74)
    for i in range(6):
        x = x0+4+i*7.5
        k.box(k.s, PALE, x-.3, x+.3, 107.6, 108.2, BASE, 5)
        k.box(k.l, 'efe4c8', x+2.4, x+5, 105.4, 105.8, 4.9, 5.02)
    for i in range(4):
        f.panel(k.l, 'b3ad98', 6+i*9, 6.4, .3, 3.4, .08)
        for m in range(5):
            f.panel(k.s, 'c6cccb', 6+i*9+m*1.58, .08, .3, 3.4, .12)
    # North end.
    g = k.edge((20, NORTH), (-41.3, NORTH))
    h = at(TOP, NORTH)
    g.panel(k.s, 'd0d3d1', 0, g.width, .5, h)
    g.panel(k.s, BASEC, 0, g.width, BASE, .5, .03)
    g.ledge(k.s, WHITE, -.55, g.width+1.1, h-1.1, h+.45, .55)
    for y in (7.4, 13.4):
        for i in range(12):
            on = k.rng.random() < .2
            g.panel(k.l if on else k.g, 'a49f8c' if on else k.rng.choice(GLASS), 1+i*4.95, 4.6, y, y+3, .04)
    for y in (6.2, 12.2):
        g.panel(k.s, GREY, 0, g.width, y-.08, y+.08, .04)
    for i in range(4):
        g.panel(k.s, '7f898c', 6+i*13.5, 6, .1, 4.8, .05)


def walks(k):
    """Covered walks to the bus stops and the terrace on the quay side."""
    strips = [(20.3, 41.5, 40, 45), (16, 41.5, 66, 71), (41.5, 45, 5, 77), (45, 55, 33, 41), (55, 58.6, 13, 66)]
    for i, (x0, x1, z0, z1) in enumerate(strips):
        h = 4.2+.04*i
        k.box(k.s, WHITE, x0, x1, z0, z1, h, h+.45)
        cx, cz = (x0+x1)/2, (z0+z1)/2
        if x1-x0 > z1-z0:
            k.box(k.l, 'efe4c8', x0+1, x1-1, cz-.08, cz+.08, h-.06, h)
        else:
            k.box(k.l, 'efe4c8', cx-.08, cx+.08, z0+1, z1-1, h-.06, h)
    for x, z in POSTS:
        k.box(k.s, 'c9cdcb', x-.14, x+.14, z-.14, z+.14, BASE, 4.3)
    k.box(k.s, 'cdbdb0', -46, -36.6, 47, 88, 4.4, 4.9)
    k.box(k.s, WHITE, -45, -40.6, 45.6, 72, 7.9, 8.2)
    for z in (49, 58, 67):
        k.box(k.s, 'c9cdcb', -44.6, -44.3, z, z+.3, 4.9, 7.9)
        k.box(k.s, 'c9cdcb', -41.4, -41.1, z, z+.3, 4.9, 7.9)
    k.box(k.s, PALE, -36.6, -26.8, 58, 66, 4.4, 4.9)
    for z in (49, 58, 67, 76, 86):
        for x in (-45.4, -37.8):
            k.box(k.s, 'b9bdbb', x, x+.6, z, z+.6, BASE, 4.4)
    for a, b in (((-46, 47), (-46, 88)), ((-46, 88), (-36.6, 88)), ((-36.6, 88), (-36.6, 66))):
        k.rail(k.edge(a, b), 0, k.edge(a, b).width, 4.9, 4.5)


POSTS = ([(x, z) for x in (25, 33) for z in (40.4, 44.6, 66.4, 70.6)]+[(44.6, z) for z in (6, 15, 24, 32, 43, 73)]
         + [(58.2, z) for z in (14, 24, 34, 44, 54, 65)]+[(55.4, z) for z in (14, 24, 44, 54, 65)])


if __name__ == '__main__':
    k = Site('Port terminal', 2024, (.78, .68, .48))
    roofs(k)
    wall(k, EAST, 1, True)
    wall(k, WEST, -1, False)
    ends(k)
    walks(k)
    for m in (k.s, k.g, k.l):
        m.vertices = [(x-CENTRE[0], y+CENTRE[1], h) for x, y, h in m.vertices]
    k.save('pyeongtaek-port-terminal')

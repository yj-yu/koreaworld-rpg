"""Uijeongbu Station: the oval concourse above the tracks and the store block.

Metres. Plan points are (x, z), x east and z south, so Blender y = -z.
Outlines and main heights follow the public map parts of the station. The
sunken hall roof, the ribbed half round metal roof, the roof plant, the roof
garden, the roof parking and the glass link follow satellite pictures. The
panel layout, glazing, columns, stairs and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

WHITE, IVORY, PALE, GREY, DARK, INK = 'e4e4df', 'd9d6cc', 'c6c8c6', '9ba1a4', '59636a', '2e3940'
DRUM = [(40.1, 12.5), (38, 18.2), (35.4, 23.4), (31.5, 28.4), (27.2, 33.3), (22.9, 37.1), (17.2, 40),
        (11, 42.3), (4.2, 43.6), (-2.7, 43.7), (-8.4, 43.1), (-14, 41.5), (-19.8, 38.7), (-25.9, 34.6),
        (-30.7, 30.2), (-35, 25.3), (-37.8, 20.7)]
RING = [(46.4, 13.3), (45, 18.5), (41.5, 26), (35.6, 33.1), (29.5, 38.4), (21.7, 42.9), (13.9, 45.9),
        (5.8, 47.6), (-2.4, 48.1), (-10.8, 47.5), (-19.8, 45.3), (-29, 41.2), (-36.1, 36.1), (-41.9, 28.9),
        (-44.4, 23.7)]
HALL = [(-45.5, -17.5), (-34.2, -18.7), (31.3, -25.8), (55, -28.3), (49.1, -12), (40.4, 11.8), (-25.5, 19.5)]
EASTWING = [(31.3, -25.8), (55, -28.3), (44, 1.8), (34.4, 2.8)]
WESTWING = [(-45.5, -17.5), (-34.2, -18.7), (-25.7, -15.6), (-23.3, 9.2), (-30.7, 9.9)]
DECK = [(-39.7, 32.1), (-43.4, 34.3), (-38.4, 83.8), (-34.9, 88), (-34.9, 66), (51.8, 57.6), (48.3, 48.4),
        (45, 21.8), (47, 12.8), (40.4, 11.8), (-25.5, 19.5), (-40.5, 20.9)]
WALK = [(31.3, -25.8), (44.9, -27), (45.7, -18.5), (49.1, -12), (55, -8.7), (55.4, 3.8), (56.5, 15),
        (57, 56), (39.6, 57), (34.4, 2.8)]
STORE = [(-34.9, 65.9), (-28, 138.2), (64.7, 129.5), (57.7, 57.1)]
ANNEX = [(-24.7, 137.8), (-22.7, 166.7), (61.8, 158.8), (59.1, 130)]
SOUTH = [(-26.3, 167.1), (-19.1, 239), (71.2, 230.3), (69.5, 212.3), (66, 212.7), (60.9, 158.9)]


def lerp(a, b, t):
    return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)


def coping(k, bays, top, h=.7, out=.25, color=WHITE):
    for b in bays:
        b.ledge(k.s, color, 0, b.width, top-h, top+.12, out)


def ringwall(k, pts, w, lo, hi, color):
    """Parapet along the inside of an outline."""
    n = len(pts)
    cx, cz = sum(p[0] for p in pts)/n, sum(p[1] for p in pts)/n
    for a, b in zip(pts, pts[1:]+pts[:1]):
        r = ((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
        m = (-(b[1]-a[1])/r*w, (b[0]-a[0])/r*w)
        if (cx-a[0])*m[0]+(cz-a[1])*m[1] < 0:
            m = (-m[0], -m[1])
        k.mass(k.s, color, [a, b, (b[0]+m[0], b[1]+m[1]), (a[0]+m[0], a[1]+m[1])], lo, hi)


class Local:
    """Boxes in the turned grid of the store and the car park."""
    def __init__(self, k, origin):
        self.k, self.o = k, origin

    def pt(self, u, v):
        return self.o[0]+u*.9957+v*.0925, self.o[1]-u*.0925+v*.9957

    def box(self, mat, color, u0, u1, v0, v1, lo, hi):
        return self.k.mass(mat, color, [self.pt(u0, v0), self.pt(u1, v0), self.pt(u1, v1), self.pt(u0, v1)], lo, hi, False)


def concourse(k):
    # Trapezoid hall across the tracks with one raised prow at each end.
    ringwall(k, HALL, .6, 20.5, 22.1, 'c2bfb6')
    ringwall(k, EASTWING, .5, 28, 28.9, WHITE)
    ringwall(k, WESTWING, .5, 28, 28.9, WHITE)
    # Thin screen wall that joins both prows along the north edge.
    k.mass(k.s, WHITE, [(-34.2, -18.7), (31.3, -25.8), (31.4, -25.1), (-34.1, -18)], 21.5, 28)
    k.mass(k.s, 'b7b4aa', [(-12, -18.6), (0, -19.9), (.2, -18), (-11.8, -16.7)], 20.4, 21.6)
    k.box(k.s, 'a4acb0', 16, 23, 2, 6, 20.4, 22.4)
    k.mass(k.s, '8f8d86', [(1.6, -21), (1.9, -21), (5.3, 15), (5, 15)], 20.4, 20.75)
    for b in k.mass(k.s, 'a39e92', HALL, 10, 20.5):
        n = max(1, round(b.width/3.4))
        if b.width > 12:
            k.glazing(b, .6, b.width-.6, 11.2, 20.4, n, 3, .3, w=.13)
        for i in range(0, n+1, 3):
            b.ledge(k.s, WHITE, min(max(0, i*b.width/n-.3), b.width-.6), .6, 10, 21, .4)
        b.ledge(k.s, WHITE, 0, b.width, 20.4, 22.1, .5)
        b.panel(k.l, 'e8dcc0', .4, b.width-.8, 10.15, 10.4, .05)
    for wing in (EASTWING, WESTWING):
        bays = k.mass(k.s, 'cfc6b2', wing, 20.4, 28)
        for b in bays:
            n = max(1, round(b.width/2.8))
            k.glazing(b, .5, b.width-.5, 23, 26.6, n, 1, .35)
        coping(k, bays, 28, 1, .45)
    # Glazed drum seen from the road, with a white disc of roof around it.
    for b in k.mass(k.s, GREY, DRUM, 6, 19.4):
        if b.width > 20:
            continue
        k.glazing(b, 0, b.width, 7, 16.4, 3, 4, .38, w=.1)
        b.ledge(k.s, WHITE, 0, b.width, 6, 7, .35)
        b.panel(k.l, 'e8dcc0', 0, b.width, 11.3, 11.6, .16)
        b.ledge(k.s, WHITE, 0, b.width, 18, 19.6, .5)
    back = [(40, 11), (-39, 20)]
    k.mass(k.s, 'a9b6bd', RING+back, 16.5, 17.9)
    # Ribbed metal roof that falls from the hall to the round front.
    line = ((40.4, 11.8), (-37.8, 20.7))
    dx, dz = line[1][0]-line[0][0], line[1][1]-line[0][1]
    size = (dx*dx+dz*dz)**.5
    dx, dz = dx/size, dz/size
    arc = [(40.4, 11.8)]+DRUM
    foot = []
    for x, z in arc:
        t = min(size, max(0, (x-line[0][0])*dx+(z-line[0][1])*dz))
        foot.append((line[0][0]+dx*t, line[0][1]+dz*t))
    for i in range(len(arc)-1):
        a, b, c, d = arc[i], arc[i+1], foot[i+1], foot[i]
        k.s.face('b3bfc6', [(d[0], -d[1], 21.6), (c[0], -c[1], 21.6), (b[0], -b[1], 19.7), (a[0], -a[1], 19.7)])
    for j in range(1, 12):
        t = j*6.6
        x, z = line[0][0]+dx*t, line[0][1]+dz*t
        reach = 0
        for a, b in zip(arc, arc[1:]):
            p, q = [(e[0]-line[0][0])*dx+(e[1]-line[0][1])*dz for e in (a, b)]
            if p <= t < q:
                e = lerp(a, b, (t-p)/(q-p))
                reach = ((e[0]-x)**2+(e[1]-z)**2)**.5
        if reach < 3:
            continue
        for s0, s1, c in ((-.18, .18, '5d686e'), (.18, .3, 'ccd5da')):
            q = [(x+dx*s1, z+dz*s1, 21.64), (x+dx*s0, z+dz*s0, 21.64),
                 (x+dx*s0-dz*reach, z+dz*s0+dx*reach, 19.74), (x+dx*s1-dz*reach, z+dz*s1+dx*reach, 19.74)]
            if q[2][1] < z:
                q = q[:2]+[(x+dx*s0+dz*reach, z+dz*s0-dx*reach, 19.74), (x+dx*s1+dz*reach, z+dz*s1-dx*reach, 19.74)]
            k.s.face(c, [(u, -v, h) for u, v, h in q])


def glass_link(k):
    """Glazed bridge from the raised walk to the lift house on the square."""
    for b in k.mass(k.g, '7fa39d', [(51.5, -5.6), (73, -6.6), (73, 4), (52.5, 5)], 5.4, 9.6):
        n = max(2, round(b.width/2.1))
        for i in range(n+1):
            b.ledge(k.s, WHITE, min(i*b.width/n, b.width-.12), .12, 5.4, 9.6, .1)
        for h in (5.4, 7.6, 9.4):
            b.ledge(k.s, WHITE, 0, b.width, h, h+.18, .12)
        b.panel(k.l, 'e8dcc0', 0, b.width, 9.1, 9.3, .05)
    for b in k.mass(k.g, '7b9c98', [(73, -7.6), (88, -8.6), (88.6, 2), (73.6, 3)], -1, 10.4):
        n = max(4, round(b.width/1.9))
        for i in range(n+1):
            b.ledge(k.s, WHITE, min(i*b.width/n, b.width-.14), .14, -1, 10.4, .12)
        for i in range(5):
            b.ledge(k.s, WHITE, 0, b.width, 2.5+i*1.95, 2.64+i*1.95, .12)
    for i in range(8):
        x = 73.4+i*2.05
        k.mass(k.s, WHITE, [(x, -7.8), (x+.14, -7.8), (x+.7, 2.4), (x+.56, 2.4)], 10.4, 10.55)
    for j in range(5):
        z = -7.4+j*2.3
        k.mass(k.s, WHITE, [(73.2, z), (88.2, z-1), (88.2, z-.86), (73.2, z+.14)], 10.4, 10.53)
    for z in (-4.5, 2.5):
        k.box(k.s, GREY, 61.6, 62.4, z-.4, z+.4, -2, 5.4, False)


def decks(k):
    for b in k.mass(k.s, PALE, DECK, 9.5, 11):
        b.ledge(k.s, WHITE, 0, b.width, 9.6, 11.05, .2)
        if b.width > 8:
            k.rail(b, 0, b.width, 11, 4)
    for b in k.mass(k.s, PALE, WALK, 4.6, 5.9):
        b.panel(k.l, 'e8dcc0', 0, b.width, 4.66, 4.82, .04)
        if b.width > 4.5 and b.start.y < 26.2:
            k.rail(b, 0, b.width, 5.9, 4)
    # Wide public stairs from the north plaza to the raised walk.
    for i in range(18):
        k.box(k.s, 'c3c1b9' if i % 2 else 'afada5', 33, 43.5, -39.8+i*.75, -39.05+i*.75, -1, .33*(i+1))
    for x in (32.7, 38.1, 43.5):
        k.mass(k.s, GREY, [(x, -39.8), (x+.25, -39.8), (x+.25, -26.4), (x, -26.4)], 3.2, 3.45)
    # Glass doors that lead inside from the raised walk.
    k.box(k.g, '5d747d', 40.5, 47.5, -5, 11, 5.9, 9.5)
    for z in (-3, 1, 5, 9):
        k.box(k.l, 'e8dcc0', 47.5, 47.6, z-1.2, z+1.2, 8.3, 9)
        k.box(k.s, WHITE, 47.5, 47.7, z-1.5, z-1.35, 5.9, 9.4)
    # Low staff wing on the west side.
    for b in k.mass(k.s, IVORY, [(-50.1, -17.7), (-46.3, 13), (-40.3, 12.4), (-41.4, 1.4), (-38.6, -18.2)], -3, 6):
        n = int(b.width/3.2)
        if n > 3:
            k.glazing(b, .8, b.width-.8, 1, 4.4, n, 1, .3)
        b.ledge(k.s, WHITE, 0, b.width, 5.5, 6.15, .2)


def store(k):
    bays = k.mass(k.s, 'a09a8d', STORE, 9.5, 67.4)
    ringwall(k, STORE, .7, 67.4, 69.2, 'c4c4bf')
    floors = [11+i*5.3 for i in range(12)]
    for j, b in enumerate(bays):
        n = round(b.width/4.5)
        du = b.width/n
        glass = {'n': (3, 9), 'long': (n-7, n-1)}['n' if b.width > 85 else 'long']
        for i in range(n):
            inside = glass[0] <= i < glass[1]
            for r in range(11):
                lo = floors[r]
                if inside:
                    continue
                c = k.rng.choice([IVORY, WHITE, 'd3d0c6', 'dedbd1'])
                b.panel(k.s, c, i*du+.06, du-.12, lo+.06, min(lo+5.24, 68), .07)
                if r in (0, 1, 9, 10) and i % 2 == 0 and lo+4 < 68:
                    k.glazing(b, i*du+.6, (i+1)*du-.6, lo+1.2, lo+4, 2, 1, .4, depth=.1)
        # Tall glazed bay where the escalators and restaurants look out.
        g0, g1 = glass[0]*du, glass[1]*du
        k.glazing(b, g0+.3, g1-.3, 11, 66, (glass[1]-glass[0])*2, 11, .32, depth=.25, w=.16)
        for u in (g0-.3, g1-.3):
            b.ledge(k.s, WHITE, u, .6, 9.5, 68, .9)
        for h in floors[2::3]:
            b.ledge(k.s, WHITE, g0, g1-g0, h-.3, h+.3, .7)
        b.ledge(k.s, WHITE, 0, b.width, 66.3, 69.2, .45)
        b.panel(k.l, 'd9c79c', 0, b.width, 65.9, 66.2, .12)
        b.ledge(k.s, WHITE, 0, b.width, 9.4, 11, .7)
    # Lift and plant houses at the four corners.
    for q in ([(-33.6, 72.1), (-31.7, 91.6), (-20.7, 90.6), (-22.7, 71)],
              [(39.9, 68.2), (41.5, 83.3), (58.6, 81.6), (57.4, 66.6)],
              [(49.8, 109.4), (50.8, 120.3), (63, 119.2), (61.8, 108.3)],
              [(-28.5, 122.5), (-27.1, 137), (-16.3, 136.2), (-17.8, 121.4)]):
        ph = k.mass(k.s, 'c3b7a4', q, 67.4, 76)
        for b in ph:
            for h in (71, 72.4, 73.8):
                b.panel(k.s, GREY, .8, b.width-1.6, h, h+.7, .05)
        coping(k, ph, 76, .5, .15)
    g = Local(k, STORE[0])
    top = 67.4
    # Two rows of cooling towers with round fans, and a bank of louvres.
    for v, us in ((15, (19, 33.5, 48)), (27, (19, 33.5, 48))):
        for u in us:
            g.box(k.s, 'd3d4cf', u, u+13, v, v+4.6, top+.8, top+4.2)
            g.box(k.s, '6c7376', u+.2, u+12.8, v+.2, v+4.4, top, top+.8)
            for i in range(3):
                x, z = g.pt(u+2.3+i*4.2, v+2.3)
                k.s.face('4b5357', [(x+1.6*cos(pi*j/4), -z+1.6*sin(pi*j/4), top+4.23) for j in range(8)])
    for i in range(8):
        g.box(k.s, 'dadad5', 18+i*2, 19.4+i*2, 35, 39.4, top+.5, top+1.8)
    # Insulated ducts in bent runs.
    pipe = lambda u0, u1, v0, v1, h=1.6, c='d6d0c0': g.box(k.s, c, u0, u1, v0, v1, top+.5, top+h)
    for u, v in ((24, 47), (41, 45), (68, 30)):
        g.box(k.s, '9aa1a4', u-1, u+3, v+2, v+13, top, top+3.6)
        for q in ((u+4, u+14, v+1, v+2.6), (u+4, u+5.6, v+2.6, v+13), (u+5.6, u+12, v+11.4, v+13), (u+10.4, u+12, v+5, v+11.4),
                  (u+7, u+10.4, v+5, v+6.6)):
            pipe(*q)
        g.box(k.s, 'e0ddd2', u+13, u+15, v+4, v+10, top, top+2.6)
    # Service courts along the west and east edges.
    for v in (20, 34, 45, 55):
        g.box(k.s, 'cfccc2', 1, 16, v, v+.5, top, top+2.6)
        g.box(k.s, '8d6f5c', 4, 11, v+3, v+6.5, top, top+1.7)
    g.box(k.s, 'cfccc2', 16, 16.5, 5, 71, top, top+2.6)
    g.box(k.s, 'cfccc2', 63.5, 64, 5, 71, top, top+2.6)


def parking(k):
    """Decks behind open bands of louvres south of the store."""
    for pts, lo, hi, step in ((ANNEX, 10, 49.9, 4.3), (SOUTH, 10, 40, 3.75)):
        for b in k.mass(k.s, DARK, pts, lo, hi-1.2):
            h = lo
            while h < hi-1.3:
                b.ledge(k.s, IVORY if (h-lo) % (2*step) < .1 else PALE, 0, b.width, h, h+step*.48, .35)
                top, m = min(h+step, hi-1.3), max(1, round(b.width/16))
                for i in range(m):
                    b.panel(k.s, '4d565c' if (i+int(h)) % 3 else '434b51', i*b.width/m, b.width/m, h+step*.48, top, .03)
                b.panel(k.l, '8f8a7a', 1, b.width-2, h+step*.82, h+step*.9, .06)
                h += step
            b.ledge(k.s, WHITE, 0, b.width, hi-1.3, hi, .45)
            n = max(1, round(b.width/16))
            for i in range(n+1):
                b.ledge(k.s, WHITE, min(max(0, i*b.width/n-.35), b.width-.7), .7, lo, hi-1, .55)
    k.mass(k.s, 'aaa294', ANNEX, 48.6, 48.75)
    garden(k)
    roof_cars(k)
    # Round ramp house beside the last block.
    for b in k.mass(k.s, IVORY, [(66.3, 212.7), (69.5, 212.3), (71.2, 230.3), (62, 231.1), (60.5, 217)], 40, 43.5):
        b.ledge(k.s, WHITE, 0, b.width, 43, 43.6, .2)


def garden(k):
    """Roof garden between the store and the car park."""
    top = 48.7
    ringwall(k, ANNEX, .5, top, 51.4, 'c4c4bf')
    k.mass(k.s, 'b9b3a6', [(-1.6, 136.2), (-.9, 136.2), (1.8, 163.6), (1.1, 163.6)], top, 52)
    k.box(k.s, 'd9d8d2', -17, -8, 142, 148, top, 51.2)
    k.box(k.s, 'cbb9a2', -19, -4, 156, 159, top, 50.6)
    k.mass(k.s, 'b7ada0', [(2, 137), (58.6, 131.6), (60.8, 157.6), (2.8, 163)], top-.2, top+.08)
    beds = [[(2.6, 145), (16, 146), (21, 153), (19, 161), (3.6, 162.4)], [(20, 161), (23, 152), (37, 146), (60, 143), (60, 157), (22, 160.8)],
            [(34, 139), (44, 133.4), (58, 132.4), (59.5, 141), (38, 144)]]
    for i, bed in enumerate(beds):
        k.mass(k.s, '6f7a4c', bed, top, top+.6)
        x0, x1 = min(p[0] for p in bed), max(p[0] for p in bed)
        z0, z1 = min(p[1] for p in bed), max(p[1] for p in bed)
        for _ in range((9, 20, 10)[i]):
            x, z, r = k.rng.uniform(x0+2.5, x1-2.5), k.rng.uniform(z0+3, z1-3), k.rng.uniform(1.3, 2.6)
            h, c = k.rng.uniform(1.8, 3.6), k.rng.choice(['4f6a34', '5d7639', '6b7d3c', '486030', '8a5a34'])
            low = [(x+r*cos(pi*j/3), -z+r*sin(pi*j/3), top+h*.45) for j in range(6)]
            up = [(x+r*.55*cos(pi*j/3), -z+r*.55*sin(pi*j/3), top+h) for j in range(6)]
            foot = [(x+r*.5*cos(pi*j/3), -z+r*.5*sin(pi*j/3), top+.5) for j in range(6)]
            for j in range(6):
                n = (j+1) % 6
                k.s.face(c, [low[j], low[n], up[n], up[j]])
                k.s.face(c, [foot[j], foot[n], low[n], low[j]])
            k.s.face(c, up)
    # Seats below pale sunshades next to the store.
    for x in (8, 14, 24, 30):
        k.box(k.s, 'e6e4dc', x, x+4.4, 139.4, 142, top+2.3, top+2.45)
        for u in (.3, 4):
            k.box(k.s, GREY, x+u, x+u+.1, 140.6, 140.7, top, top+2.3, False)


def roof_cars(k):
    """Parking on the top deck, with marked bays and a covered ramp."""
    g = Local(k, SOUTH[0])
    top = 38.8
    ringwall(k, SOUTH, .4, top, 40, 'c4c4bf')
    k.mass(k.s, 'a19d95', [(-25.6, 167.8), (60.2, 159.8), (65.3, 213.4), (68.8, 213), (70.4, 229.6), (-18.5, 238.2)], top-.2, top+.05)
    paint = ['b9bcbe', 'd9dad8', '33383c', '4a5056', '8b9094', 'e4e4e0', '2a2d31', '6d3b38']

    def bays(u0, u1, v, color, full):
        for i in range(int((u1-u0)/2.5)):
            u = u0+i*2.5
            q = [g.pt(u+.06, v+5), g.pt(u+2.44, v+5), g.pt(u+2.44, v), g.pt(u+.06, v)]
            k.s.face(color, [(x, -z, top+.09) for x, z in q])
            if k.rng.random() < full:
                c = k.rng.choice(paint)
                g.box(k.s, c, u+.35, u+2.15, v+.3, v+4.7, top+.35, top+1.0)
                g.box(k.s, '3a444b', u+.45, u+2.05, v+1.2, v+3.7, top+1.0, top+1.5)
    bays(11, 71, 4.5, 'd8c98f', .08)
    bays(12, 72, 17.5, '9c9f9f', .9)
    bays(12, 72, 22.8, '8ea0a6', .4)
    bays(12, 72, 34, '8ea0a6', .5)
    bays(12, 72, 39.3, '8ea0a6', .35)
    for v in range(12, 44, 3):
        for u in (1, 80):
            if k.rng.random() < .7:
                g.box(k.s, k.rng.choice(paint), u+.4, u+4.8, v+.4, v+2.2, top+.35, top+1.05)
                g.box(k.s, '3a444b', u+1.3, u+3.8, v+.5, v+2.1, top+1.05, top+1.5)
    for b in g.box(k.s, '7d8080', 22, 58, 49, 69, top, top+4.4):
        for i in range(int(b.width/1.5)):
            b.panel(k.s, '5d6265', .3+i*1.5, .7, top+.6, top+3.9, .04)
    for i in range(12):
        g.box(k.s, '93979a', 22.5+i*3, 24.6+i*3, 49.5, 68.5, top+4.4, top+4.6)


def ground(k):
    """The street and tracks pass between columns. Shops close both sides."""
    for z in (-22, -8, 6):
        for x in (-35, -20.5, -5.5, 13.5, 27, 42):
            if x == 42 and z > 0:
                continue
            k.box(k.s, 'a9aba9', x-.6, x+.6, z-.6, z+.6, -4, 10, False)
    for x, z in ((-31, 14), (-10, 14), (26, 12.5), (36, 54), (-36, 54), (-12, 52), (14, 52)):
        k.box(k.s, 'a9aba9', x-.7, x+.7, z-.7, z+.7, -4, 9.6, False)
    for z in range(74, 236, 18):
        for x in (-20, 0, 22, 42):
            k.box(k.s, 'a3a5a3', x+(z-66)*.06-.7, x+(z-66)*.06+.7, z-.7, z+.7, -4, 10, False)
        k.box(k.l, 'd8d2c0', 10, 10.3, z+3, z+12, 9.7, 9.85)
    east = k.mass(k.s, 'bcb6aa', [(45, 58.6), (57.7, 57.1), (64.7, 129.5), (52, 131)], -3, 9.5)
    west = k.mass(k.s, 'bcb6aa', [(-34.9, 65.9), (-25, 65), (-18.5, 137.3), (-28, 138.2)], -3, 9.5)
    for b in east+west:
        n = max(2, round(b.width/4))
        k.glazing(b, .5, b.width-.5, .15, 5.6, n, 2, .62, w=.14, mull=DARK)
        k.glazing(b, .5, b.width-.5, 6.4, 9, n, 1, .3, w=.14, mull=DARK)
        b.ledge(k.s, WHITE, 0, b.width, 5.6, 6.3, .35)
    # Entrance hood toward the east square.
    a, c = (58.9, 70), (61, 92)
    door = k.edge(c, a)
    door.ledge(k.s, WHITE, 0, door.width, 6.2, 6.9, 5)
    door.panel(k.l, 'e8dcc0', .5, door.width-1, 6.3, 6.55, 5.03)
    for i in range(6):
        u = 3+i*(door.width-6)/6
        door.panel(k.l, 'b5a684', u+.1, 2.5, .15, 2.6, .12)
        for v in (u, u+1.3, u+2.6):
            door.ledge(k.s, INK, v, .1, 0, 3, .2)
        door.ledge(k.s, INK, u, 2.7, 2.6, 3, .2)
    for i in range(5):
        x, y, _ = door.at(2+i*(door.width-4)/4, 0, 4.4)
        k.box(k.s, GREY, x-.18, x+.18, -y-.18, -y+.18, -1, 6.2, False)


if __name__ == '__main__':
    k = Kit('Uijeongbu station', 1911, (.72, .56, .34))
    ground(k)
    decks(k)
    concourse(k)
    glass_link(k)
    store(k)
    parking(k)
    k.save('uijeongbu-station')

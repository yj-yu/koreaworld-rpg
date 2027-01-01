"""Hoam Museum of Art, Yongin: a blue-tiled hall on an arched granite base.

Metres, local +x along the front, Blender -y faces the garden. The outline and
the central projection follow the mapped building. Tiled roofs in a ring round
a sunken roof court with plant, the higher roof over the middle, the long
balustrade and the side flights follow satellite pictures. One floor under
tiles on a stone base with a giant arch is from published descriptions.
Heights, bays, arches, window lattice, roof pitch and lamps are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay
from gen_hero_tomb_namyangju_hongyureung import bar, finish, post, shade, start

W, D, PORCH = 66.4, 31.2, 22.3
FRONT, OUT = -D/2, -D/2-6.9          # Main front and front of the projection.
BASE, DECK = -4, 6.2
STONE, JOINT, CAP, DARK = 'b9b2a4', '8f887b', 'cbc5b8', '2c373b'
HEAD, WALL, TIMBER = 'c8beab', 'd9d2c2', '6b4a3a'


def arch(bay, u, half, spring, depth, back, color, n=8, mat=None):
    """Reveal, ring of wedge stones and back wall of one arched opening at u."""
    crown = [(u-half*cos(pi*i/n), spring+half*sin(pi*i/n)) for i in range(n+1)]
    path = [(u-half, 0)]+crown+[(u+half, 0)]
    for p, q in zip(path, path[1:]):
        stone.face('8d8678', [bay.at(*p, 0), bay.at(*p, -depth), bay.at(*q, -depth), bay.at(*q, 0)])
    if back:
        (mat or stone).face(color, [bay.at(x, z, -depth) for x, z in [path[-1]]+crown[::-1]+[path[0]]])
    for i in range(n):
        a, b = pi*i/n+.012, pi*(i+1)/n-.012
        ring = [(u-r*cos(t), spring+r*sin(t)) for r, t in
                ((half, b), (half, a), (half+.52, a), (half+.52, b))]
        stone.face(shade(CAP, .05), [bay.at(x, z, .07) for x, z in ring][::-1])
        stone.face(JOINT, [bay.at(*ring[2], .07), bay.at(*ring[2], 0), bay.at(*ring[3], 0), bay.at(*ring[3], .07)][::-1])


def pierced(bay, openings, top, n=8, blocks=True):
    """Ashlar wall with arched holes. openings: centre, half width, spring."""
    edge = 0
    for u, half, spring in openings+[(bay.width, 0, 0)]:
        a, b = edge, u-half
        rows = 6
        for r in range(rows if blocks else 1):
            lo, hi = (top*r/rows, top*(r+1)/rows) if blocks else (0, top)
            cols = max(1, round((b-a)/2.6))
            for i in range(cols):
                bay.panel(stone, shade(STONE, .07), a+(b-a)*i/cols, (b-a)/cols, lo if r else BASE, hi)
        if half:
            bay.panel(stone, STONE, u-half, 2*half, BASE, 0)
            for i in range(n):
                x0, x1 = (u-half*cos(pi*k/n) for k in (i, i+1))
                z0, z1 = (spring+half*sin(pi*k/n) for k in (i, i+1))
                stone.face(shade(STONE, .04), [bay.at(x0, z0), bay.at(x1, z1), bay.at(x1, top), bay.at(x0, top)])
        edge = u+half


def window(bay, u, half, spring, depth, lit):
    """Glazing bars and a lamp glow behind an arched window."""
    for x in (u-half/2.6, u+half/2.6):
        bay.panel(timber, '3a3f40', x-.05, .1, 0, spring+half*.86, .05-depth)
    for z in (.02, 1.1, spring):
        bay.panel(timber, '3a3f40', u-half, 2*half, z, z+.12, .06-depth)
    if lit:
        bay.panel(glow, 'c9b48a', u-half+.1, 2*half-.2, spring-.75, spring-.1, .03-depth)


def rail(p, q, z0, z1=None, step=3.6, last=True):
    """Stone balustrade between two points, level or sloping."""
    z1 = z0 if z1 is None else z1
    bay = Bay(p, q)
    n = max(1, round(bay.width/step))
    for i in range(n+last):
        t = i/n
        x, y = (p[k]+(q[k]-p[k])*t for k in (0, 1))
        z = z0+(z1-z0)*t
        stone.box(CAP, x, y, .3, .3, z-.3, z+1.1)
        stone.box(STONE, x, y, .4, .4, z+1.1, z+1.22)
    for h, thick in ((.84, .16), (.2, .14)):
        bar(stone, CAP, [(*p, z0+h), (*q, z1+h)], .2, thick)


def base():
    left = [(-W/2+3.1+4.9*i, 1.35, 2.3) for i in range(3)]
    bays = [Bay((-W/2, FRONT), (-PORCH/2, FRONT)), Bay((PORCH/2, FRONT), (W/2, FRONT))]
    for k, bay in enumerate(bays):
        ops = [(x+W/2 if k == 0 else bay.width-(x+W/2), h, s) for x, h, s in left]
        ops.sort()
        pierced(bay, ops, DECK-.5)
        for i, (u, h, s) in enumerate(ops):
            arch(bay, u, h, s, .7, True, '3d4f56', mat=timber)
            window(bay, u, h, s, .7, i in (1, 2) or k)
    for a, b in (((W/2, FRONT), (W/2, D/2)), ((-W/2, D/2), (-W/2, FRONT))):
        bay = Bay(a, b)
        ops = [(3.6+6*i, 1.35, 2.3) for i in range(5)]
        pierced(bay, ops, DECK-.5, 6)
        for i, (u, h, s) in enumerate(ops):
            arch(bay, u, h, s, .7, True, '3d4f56', 6, timber)
            window(bay, u, h, s, .7, i % 2)
    back = Bay((W/2, D/2), (-W/2, D/2))
    pierced(back, [], DECK-.5)
    for i in range(9):
        back.panel(timber, '40525a', 5+6.8*i, 2, 3.7, 5.1, .03)
    # Moulded edge of the deck, then the paving.
    for x, y, w, d in ((0, 0, W, D), (0, (FRONT+OUT)/2, PORCH, FRONT-OUT)):
        stone.box(CAP, x, y, w+.5, d+.5, DECK-.5, DECK-.12)
        stone.box(shade(CAP), x, y, w+.2, d+.2, DECK-.12, DECK)


def porch():
    """Great arch in the middle with steep flights over small arches beside it."""
    h, foot, run = PORCH/2, PORCH/2+6.6, FRONT-OUT
    face = Bay((-h, OUT), (h, OUT))
    small = [h-7.4, h+7.4]
    pierced(face, [(small[0], 1.5, 2.2), (h, 2.7, 2.75), (small[1], 1.5, 2.2)], DECK-.5, 12)
    for u in small:
        arch(face, u, 1.5, 2.2, .9, True, '3d4f56', 12, timber)
        window(face, u, 1.5, 2.2, .9, True)
    arch(face, h, 2.7, 2.75, 3.4, False, '', 12)
    # Glazed doors deep in the arch.
    y = OUT+3.4
    door = Bay((-2.7, y), (2.7, y))
    crown = [(2.7-2.7*cos(pi*i/12), 2.75+2.7*sin(pi*i/12)) for i in range(13)]
    timber.face('36474e', [door.at(x, z) for x, z in [(0, 0), (5.4, 0)]+crown[::-1]])
    glow.face('d6c296', [door.at(x, z, .03) for x, z in [(.3, 2.95), (5.1, 2.95)]+[(2.7+(x-2.7)*.88, 2.95+(z-2.75)*.86) for x, z in crown[::-1]][1:-1]])
    for i in range(7):
        u = .05+i*.87
        door.panel(timber, 'a08a5e' if i in (2, 3, 4) else '5b5a52', u, .09, 0, 2.75+max(0, 7.29-(u+.045-2.7)**2)**.5-.03, .07)
    for z in (0, 2.62):
        door.panel(timber, '6b6350', 0, 5.4, z, z+.2, .09)
    stone.face(CAP, [(-2.7, OUT, .03), (2.7, OUT, .03), (2.7, y, .03), (-2.7, y, .03)])
    n = 18
    for s in (-1, 1):
        # Side wall under the flight, cut to the slope, with a small arch.
        for yy, f in ((OUT, 1), (FRONT-.02, -1)):
            if f < 0:
                continue
            a, b = ((-foot, yy), (-h, yy)) if s < 0 else ((h, yy), (foot, yy))
            bay = Bay(a, b)
            w = bay.width
            top = lambda u: .35+(DECK-.5-.35)*(u/w if s < 0 else 1-u/w)
            c, r = (w-2.0, 1.1) if s < 0 else (2.0, 1.1)
            xs = sorted({0, w, c-r, c+r} | {c-r*cos(pi*i/8) for i in range(9)} | {w*i/6 for i in range(7)})
            for u, v in zip(xs, xs[1:]):
                if v-u < 1e-6:
                    continue
                low = lambda q: 1.5+max(0, r*r-(q-c)**2)**.5 if c-r-1e-6 <= (u+v)/2 <= c+r+1e-6 else BASE
                stone.face(shade(STONE, .06), [bay.at(u, low(u)), bay.at(v, low(v)), bay.at(v, top(v)), bay.at(u, top(u))])
            bay.panel(stone, STONE, c-r, 2*r, BASE, 0)
            arch(bay, c, r, 1.5, 1.6, True, '4c4a43')
        for i in range(n):
            u, z = foot-(foot-h)*(i+.5)/n, DECK*(i+1)/(n+1)
            stone.box(shade(CAP, .06), s*u, (OUT+FRONT)/2, (foot-h)/n+.01, run-.7, max(0, z-.9), z)
        for yy in (OUT+.17,):
            bar(stone, CAP, [(s*(foot+.1), yy, .05), (s*h, yy, DECK-.45)], .5, .45)
            rail((s*foot, yy), (s*h, yy), .35, DECK, 1.9, False)
        stone.box(CAP, s*(foot+.35), OUT+.2, .8, .8, BASE, 1.5)
        glow.box('f0dfb4', s*(foot+.35), OUT+.2, .42, .42, 1.5, 2.05)
        stone.box(STONE, s*(foot+.35), OUT+.2, .85, .85, 2.05, 2.2)
        # Edge of the deck beside the stair head stays open.
        rail((s*(PORCH/2+.1), FRONT+.2), (s*W/2-s*.2, FRONT+.2), DECK)
        rail((s*(W/2-.2), FRONT+.2), (s*(W/2-.2), D/2-.2), DECK, step=3.9)
    rail((-h, OUT+.2), (h, OUT+.2), DECK, step=1.9)


def slope(p, q, u, v, z0, z1, lift=0, rows=3, color='6d7776'):
    """Tiled plane from the eave p-q up to the line u-v, seen from outside."""
    length = ((q[0]-p[0])**2+(q[1]-p[1])**2)**.5
    n = max(2, round(length/1.15))
    curve = lambda t: .68*t+.32*t*t

    def pt(i, r, up=0):
        a, t = i/n, r/rows
        lo = [p[k]+(q[k]-p[k])*a for k in (0, 1)]
        hi = [u[k]+(v[k]-u[k])*a for k in (0, 1)]
        return (*[lo[k]+(hi[k]-lo[k])*t for k in (0, 1)], z0+(z1-z0)*curve(t)+lift*abs(2*a-1)**7*(1-t)**2+up)
    for i in range(n):
        for r in range(rows):
            timber.face(shade(color, .07), [pt(i, r), pt(i+1, r), pt(i+1, r+1), pt(i, r+1)])
            # A raised roll of cover tiles beside every channel.
            m = lambda e, h, rr: pt(i+.5+e*.1, rr, h)
            timber.face('7e8886', [m(-1, 0, r), m(0, .13, r), m(0, .13, r+1), m(-1, 0, r+1)])
            timber.face('5d6766', [m(0, .13, r), m(1, 0, r), m(1, 0, r+1), m(0, .13, r+1)])


def corners(x, y, cy=0):
    return [(-x, cy-y), (x, cy-y), (x, cy+y), (-x, cy+y)]


def ridge(points, z, w=.5, closed=True):
    for a, b in zip(points, points[1:]+(points[:1] if closed else [])):
        za, zb = (z, z) if not isinstance(z, tuple) else z
        bar(timber, 'aaa79c', [(*a, za), (*b, zb)], w, .62)


def colonnade(a, y0, y1, nx, ny, head, sides='nsew'):
    xs = [-a+2*a*i/nx for i in range(nx+1)]
    ys = [y0+(y1-y0)*i/ny for i in range(ny+1)]
    spots = {(x, y0) for x in xs if 's' in sides} | {(x, y1) for x in xs if 'n' in sides}
    spots |= {(x, y) for x in (-a, a) for y in ys if 'e' in sides}
    for x, y in sorted(spots):
        post(timber, stone, x, y, DECK, head, .36, color=HEAD, sides=8)
    for color, d, lo, hi in ((HEAD, .42, -.55, 0), ('8a7a63', .3, -.85, -.62), (HEAD, .6, .12, .4)):
        for y, on in ((y0, 's'), (y1, 'n')):
            if on in sides:
                timber.box(color, 0, y, 2*a+.9, d, head+lo, head+hi)
        for x in (-a, a):
            timber.box(color, x, (y0+y1)/2, d, y1-y0+.9, head+lo, head+hi)
    for i in range(2*nx+1):
        for y, f, on in ((y0, -1, 's'), (y1, 1, 'n')):
            if on in sides:
                timber.box(HEAD, -a+a*i/nx, y+f*.35, .28, 1.5, head+.4, head+.72)


def hall():
    """Ranges of rooms round a sunken roof court, with a higher middle roof."""
    a, b, head = 30.6, 13, DECK+4.5
    colonnade(a, -b, b, 13, 5, head)
    eave, z0, top = corners(33.6, 16), head+1.05, 16.3
    timber.box('b3a78f', 0, 0, 66.2, 31, head+.72, z0)
    high, inner = corners(26.8, 8.9), corners(23.2, 5.8)
    court = top-2.9
    for i in range(4):
        j = (i+1) % 4
        slope(eave[i], eave[j], high[i], high[j], z0, top, .55)
        slope(inner[j], inner[i], high[j], high[i], court+.5, top, rows=1, color='7a827f')
        bar(timber, 'aaa79c', [(*eave[i], z0+.7), (*high[i], top+.2)], .45, .5)
        side = Bay(eave[i], eave[j])
        side.panel(timber, 'b9ab92', 0, side.width, z0-.28, z0, .01)
    ridge(high, top+.2)
    # Small gablets in the outer slopes of the two short ranges.
    for x, y, f in ((-31, 1.4, -1), (31, 1.4, 1)):
        g = Bay((x, y+1.7), (x, y-1.7)) if f < 0 else Bay((x, y-1.7), (x, y+1.7))
        timber.face('cfc4ad', [g.at(0, z0+1.2, .6), g.at(g.width, z0+1.2, .6), g.at(g.width/2, z0+3, .6)])
        for u0, u1, turn in ((-.3, g.width/2, 0), (g.width/2, g.width+.3, 1)):
            h0, h1 = (z0+1.05, z0+3.15) if not turn else (z0+3.15, z0+1.05)
            timber.face('6d7776', [g.at(u0, h0, .8), g.at(u1, h1, .8), g.at(u1, h1, -4), g.at(u0, h0, -4)])
            timber.face('8a7a63', [g.at(u1, h1, .8), g.at(u0, h0, .8), g.at(u0, h0, -.2), g.at(u1, h1, -.2)])
    plant(court)
    # Middle roof: deeper, higher and carried forward over the long arch.
    pa, y0 = 9.7, OUT+3.4
    colonnade(pa, y0, FRONT+2.4, 5, 2, head+.6, 'se')
    ex, ys, yn, z1, ztop = 11.4, OUT+1.9, -5.4, head+1.65, 18.4
    timber.box('b3a78f', 0, (ys+FRONT)/2+2, 2*ex-.5, FRONT-ys+4, z1-.32, z1)
    yr = ys+7.4
    rx = 8.7
    slope((-ex, ys), (ex, ys), (-rx, yr), (rx, yr), z1, ztop, .45, 4)
    slope((ex, yn), (-ex, yn), (rx, yr), (-rx, yr), court+.8, ztop, 0, 4)
    slope((ex, ys), (ex, yn), (rx, yr), (rx, yr+.3), z1, ztop, .3, 3)
    slope((-ex, yn), (-ex, ys), (-rx, yr+.3), (-rx, yr), z1, ztop, .3, 3)
    ridge([(-rx, yr), (rx, yr)], ztop+.2, closed=False)
    for f in (-1, 1):
        bar(timber, 'aaa79c', [(f*ex, ys, z1+.6), (f*rx, yr, ztop+.2)], .45, .5)
    p, q = a-2.6, b-2.6
    ring = [(-p, -q), (p, -q), (p, q), (-p, q)]
    for k in range(4):
        wall = Bay(ring[k], ring[(k+1) % 4])
        n = 13 if k % 2 == 0 else 5
        wall.panel(timber, WALL, 0, wall.width, DECK, head+.8)
        for i in range(n):
            u, w = wall.width*i/n, wall.width/n
            wall.panel(timber, HEAD, u-.2, .4, DECK, head+.4, .06)
            if k == 2 and i % 3 != 1:
                continue
            m = glow if k == 0 and 3 < i < 9 or (i*3+k) % 5 == 0 else timber
            z0, z1 = DECK+.1, head-.5
            wall.panel(timber, TIMBER, u+.45, w-.9, z0, z1, .04)
            wall.panel(m, 'c6b48d' if m is glow else '4e5f63', u+.6, w-1.2, z0+.95, z1-.15, .07)
            wall.panel(timber, '7c5a45', u+.6, w-1.2, z0+.12, z0+.8, .07)
            for j in range(1, 5):
                wall.panel(timber, TIMBER, u+.6+(w-1.2)*j/5-.04, .08, z0+.8, z1, .1)
            for z in (1.7, 2.5):
                wall.panel(timber, TIMBER, u+.6, w-1.2, z0+z, z0+z+.08, .1)
    return ztop


def plant(z):
    """Air handling units and ducts that fill the roof court."""
    stone.box('8c8b85', 0, 0, 46.4, 11.6, z-.4, z)
    for x, y, w, d, h, c in ((-18.5, .5, 3.6, 8.4, 1.9, 'c9cac5'), (-18, -2.6, 5, 4, 2.5, 'd6d6d0'), (-10, 2.4, 6, 3, 1.5, 'aeb1ae'),
                             (-1, 1.2, 9.6, 5.6, 1.2, 'bfc0ba'), (-.6, .8, 6, 2.6, 2.4, 'e2e2dc'), (9.4, -.4, 5, 2, 2.1, 'e0e0da'),
                             (8.8, 2.2, 6.4, 1.4, 1.6, 'b4b7b4'), (17.6, 1.6, 6, 2.6, 1.8, 'a9adab'), (18.6, -2.4, 7.4, 1.6, 1.7, 'd9d9d3'),
                             (21.6, 1.4, 1.4, 6.4, 2, 'd2d3cd'), (-7, -1.4, 2.6, 2, 2.2, 'c4c6c1'), (13.6, -.8, 1.8, 5, 1.4, 'd6d6d0')):
        stone.box(shade(c, .04), x, y, w, d, z, z+h)
        stone.box('70767a', x, y, w*.7, d*.7, z+h, z+h+.14)


if __name__ == '__main__':
    timber, stone, glow = start((.8, .6, .35))
    base()
    porch()
    print('TOP', hall())
    finish('yongin-hoam-museum', timber, stone, glow)

"""Gwangju City Hall, Gyeonggi: a glass slab on pilotis with a curved underside.

Metres, turned by meta.ry. Local x runs along the slab, z toward the front
square. The wave of the glass front, the open deck on columns, the stone
podium with tall amber blinds and the glazed council wing follow photographs.
Roofs, parapets and the round assembly hall follow an aerial view. Storey
height, the rear and the small fittings are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit
from gen_hero_yongin_city_hall import coping, pane, ribbon, ring

STONE = ['d2cabd', 'cdc5b7', 'd7d0c4', 'c8c0b2']
BODY, TRIM, JOINT, PALE, METAL, DARK, PAVE = 'd0c8ba', 'dedad0', 'a29b8e', 'd6d8d5', 'aab2b3', '2b363a', 'b7b1a5'
TEAL, SPAN = ['35707c', '3f7d88', '2d646f', '4a8791', '38757f'], ['5d8078', '688a80', '557770', '71907f']
AMBER = ['b59a5c', 'a98f54', 'bfa56a', '9d8854']
BASE, ROOF, FL = -7, 42, 4.1
X0, X1, Z0, Z1 = -58, 31, -20.5, 1
DECK = 8.4


def soffit(x):
    """Underside of the slab: low in the west, a wave, then high."""
    t = min(1, max(0, (x+31)/28))
    return 13.3+4.1*t*t*(3-2*t)


def blocks(k, b, u0, u1, lo, hi, w=1.6, h=.62):
    """Stone courses with staggered joints."""
    b.panel(k.s, JOINT, u0, u1-u0, lo, hi, .02)
    for r in range(max(1, round((hi-lo)/h))):
        dh = (hi-lo)/max(1, round((hi-lo)/h))
        n = max(1, round((u1-u0)/w/2.5))
        for i in range(n):
            du = (u1-u0)/n
            b.panel(k.s, k.rng.choice(STONE), u0+i*du+.02, du-.04, lo+r*dh+.02, lo+(r+1)*dh-.02, .04)


def curtain(k, b, flip, n):
    """Teal glass: a vision band and an olive spandrel per storey."""
    du = b.width/n
    x = lambda u: X0+u if not flip else X1-u
    for i in range(n):
        u, v = i*du, (i+1)*du
        su, sv = soffit(x(u)), soffit(x(v))
        for f in range(7):
            for lo, hi, colors in ((ROOF-(f+1)*FL, ROOF-(f+1)*FL+1.25, SPAN), (ROOF-(f+1)*FL+1.25, ROOF-f*FL, TEAL)):
                if hi <= min(su, sv)+.05:
                    continue
                a, c = max(lo, su), max(lo, sv)
                big = not flip and 4 <= i < 14 and 1 <= f < 4
                on = colors is TEAL and not big and k.rng.random() < .16
                color = k.rng.choice(['24525c', '295a64'] if big else ['46777c', '4e7f80'] if on else colors)
                (k.l if on else k.g).face(color, [b.at(u, min(a, hi), .06), b.at(v, min(c, hi), .06), b.at(v, hi, .06), b.at(u, hi, .06)])
        if i:
            b.panel(k.s, '7fa0a3', u-.045, .09, max(su, 13.3), ROOF, .16)
    for f in range(7):
        for h in (ROOF-(f+1)*FL, ROOF-(f+1)*FL+1.25):
            for i in range(n):
                if h > max(soffit(x(i*du)), soffit(x((i+1)*du))):
                    b.panel(k.s, '8fabac', i*du, du, h-.04, h+.05, .12)


def slab(k):
    n = 26
    xs = [X0+(X1-X0)*i/n for i in range(n+1)]
    for a, b in zip(xs, xs[1:]):
        p, q = soffit(a), soffit(b)
        k.s.face('b9bcb8', [(a, -Z0, p), (b, -Z0, q), (b, -Z1, q), (a, -Z1, p)])
        for z, o in ((Z1, 1), (Z0, -1)):
            e = [(a, -z-o*.25, p-.18), (b, -z-o*.25, q-.18), (b, -z-o*.25, q+.22), (a, -z-o*.25, p+.22)]
            k.s.face('c9d0ce', e if o > 0 else e[::-1])
        k.s.face(DARK, [(a, -Z1, p), (b, -Z1, q), (b, -Z1, ROOF), (a, -Z1, ROOF)])
        k.s.face(DARK, [(a, -Z0, ROOF), (b, -Z0, ROOF), (b, -Z0, q), (a, -Z0, p)])
    k.s.face('a89a83', [(x, -z, ROOF) for x, z in ((X0, Z1), (X1, Z1), (X1, Z0), (X0, Z0))])
    front, back = k.edge((X0, Z1), (X1, Z1)), k.edge((X1, Z0), (X0, Z0))
    curtain(k, front, False, 46)
    curtain(k, back, True, 30)
    for b, lo in ((k.edge((X0, Z0), (X0, Z1)), 13.3), (k.edge((X1, Z1), (X1, Z0)), 17.4)):
        b.panel(k.s, BODY, 0, b.width, lo, ROOF)
        for f in range(7 if lo < 14 else 6):
            h = ROOF-(f+1)*FL
            for u0, u1 in ((.3, 4.2), (17.2, 21.2)) if lo < 14 else ((.3, 21.2),):
                for i in range(round((u1-u0)/2)):
                    w = (u1-u0)/round((u1-u0)/2)
                    pane(k, b, u0+i*w, w-.08, h+1.2, h+FL-.1, .05, .15)
                    b.panel(k.g, k.rng.choice(SPAN), u0+i*w, w-.08, h+.05, h+1.12, .05)
        b.ledge(k.s, TRIM, 0, b.width, lo-.2, lo+.2, .2)
    for b in (front, back, k.edge((X0, Z0), (X0, Z1)), k.edge((X1, Z1), (X1, Z0))):
        coping(k, b, ROOF, .9, .2)


def under(k):
    """Glazed storeys and the open deck between podium and slab."""
    k.box(k.s, 'c5cac6', -53, -8.5, -17.5, -3, 0, 13.4)
    for b in (k.edge((-53, -3), (-8.5, -3)), k.edge((-8.5, -17.5), (-53, -17.5))):
        k.glazing(b, 0, b.width, DECK, 13.3, 20, 5, .3, 'c6cecb', .06, .09)
    e = k.edge((-8.5, -3), (-8.5, -17.5))
    k.glazing(e, 0, e.width, DECK, 13.3, 7, 4, .35, 'c6cecb', .06, .09)
    # The gap up to the rising soffit.
    for i in range(11):
        a, b = -30.5+i*2, -28.5+i*2
        k.s.face('c2ccca', [(a, 3, 13.3), (b, 3, 13.3), (b, 3, soffit(b)), (a, 3, soffit(a))])
        k.s.face('c2ccca', [(b, 17.5, 13.3), (a, 17.5, 13.3), (a, 17.5, soffit(a)), (b, 17.5, soffit(b))])
    k.s.face('c2ccca', [(-8.5, 3, 13.3), (-8.5, 17.5, 13.3), (-8.5, 17.5, soffit(-8.5)), (-8.5, 3, soffit(-8.5))])
    # Stair and lift core at the east end.
    k.box(k.s, 'd5d8d4', 13, 30, -18, -2.4, 0, 17.4)
    for b in (k.edge((13, -2.4), (30, -2.4)), k.edge((30, -18), (13, -18)), k.edge((13, -18), (13, -2.4))):
        k.glazing(b, 0, b.width, DECK, 17.4, max(3, round(b.width/2.2)), 8, .22, 'dfe3e0', .06, .1)
    # Columns of the open deck and the bridge across it.
    for x in (-3, 5.6):
        for z in (-1.2, -9.8, -18.4):
            k.mass(k.s, 'c4c6c2', ring(x, z, .75, 16), 0, soffit(x))
    k.box(k.s, 'c4c9c6', -8.5, 13, -12.5, -8.5, 12.6, 13.2)
    for z, s in ((-8.5, 1), (-12.5, -1)):
        b = k.edge((-8.5, z), (13, z)) if s > 0 else k.edge((13, z), (-8.5, z))
        k.rail(b, 0, b.width, 13.2, 3)
    for i in range(8):
        k.box(k.l, 'efe3c8', -7+i*2.6, -6.2+i*2.6, -5.4, -4.6, soffit(-7+i*2.6)-.12, soffit(-7+i*2.6)-.05)


def podium(k):
    k.box(k.s, 'b9ae9c', X0, X1, Z0, -2.4, BASE, DECK)
    k.box(k.s, 'b9ae9c', 13.6, 31.05, -3, -2.3, BASE, 5.1)
    k.box(k.s, BODY, -27, 6.6, -2.4, 11, BASE, DECK)
    k.box(k.s, 'c4b7a2', -26.5, 6.2, -2.4, 10.4, DECK, DECK+.05)
    for b in (k.edge((X1, Z0), (X0, Z0)), k.edge((X0, Z0), (X0, -2.4))):
        blocks(k, b, 0, b.width, .2, DECK-.1, 3.2, 1.35)
        coping(k, b, DECK, .5, .12)
        for f in (.6, 4.4):
            n = int(b.width/6)
            for i in range(n):
                pane(k, b, 2+i*(b.width-2)/n, 3.4, f+1, f+2.9, .08)
                b.ledge(k.s, TRIM, 1.9+i*(b.width-2)/n, 3.6, f+.85, f+1, .18)
    # West hall with the roof garden, stone above tall amber blinds.
    west = [(-66, -2.4), (-27, -2.4), (-23, 11.5), (-29.5, 31), (-43, 31), (-66, 28.5)]
    walls = k.mass(k.s, PALE, west, BASE, 8.9)
    k.mass(k.s, 'a88f6d', west, 8.9, 8.98, False)
    for b in walls:
        if b.width < 1 or (b.start.y > 0 and b.at(b.width, 0)[1] > 0):
            continue
        w = b.width
        blocks(k, b, 0, w, 6.9, 8.9)
        b.ledge(k.s, TRIM, 0, w, 6.75, 6.95, .3)
        coping(k, b, 8.9, 1, .12)
        n = max(1, round(w/1.7))
        for i in range(n):
            on = k.rng.random() < .3
            b.panel(k.l if on else k.g, k.rng.choice(AMBER) if k.rng.random() < .8 else '6d8478', i*w/n, w/n, -1.5, 4.7, .05)
            b.panel(k.g, k.rng.choice(AMBER+['6d8478']), i*w/n, w/n, 4.7, 6.75, .05)
        for i in range(n+1):
            b.panel(k.s, '9aa39f', min(max(i*w/n-.05, 0), w-.1), .1, -1.5, 6.75, .16)
        b.panel(k.s, '9aa39f', 0, w, 4.62, 4.76, .15)
        b.ledge(k.s, 'b1a998', 0, w, BASE, -1.5, .15)
    # Roof of the west hall: dark membrane triangle, planters, raised kerbs.
    k.mass(k.s, 'dfe2e0', [(-59, 1.4), (-28, 1.4), (-29.5, 10.4), (-59, 6.6)], 8.9, 9.7)
    k.mass(k.g, '41606e', [(-57.5, 1.7), (-28.6, 1.7), (-30.2, 9.8)], 9.7, 9.76, False)
    for x, w in ((-56, 4.4), (-50.6, 4.2), (-46, 4.6)):
        k.box(k.s, BODY, x, x+w, 12, 18, 8.95, 9.5)
        k.box(k.s, '6b7a4d', x+.25, x+w-.25, 12.25, 17.75, 9.5, 9.85)
    k.box(k.s, TRIM, -66, -42, 21, 22.2, 8.9, 10)
    k.box(k.s, 'dedad0', -66, -30.4, 27, 28, 8.9, 10.1)
    # Upper terrace front: stone band on columns with a dark open storey.
    a, b = (-23.5, 11), (6.6, 13.4)
    k.mass(k.s, TRIM, [a, b, (b[0], b[1]-2.4), (a[0], a[1]-2)], 6.9, 9.4)
    f = k.edge(a, b)
    blocks(k, f, 0, f.width, 6.95, 9.3)
    under_ = k.edge((-23.5, 11.05), (6.6, 11.05))
    under_.panel(k.g, DARK, 0, under_.width, 4.8, 6.9, .02)
    for i in range(12):
        pane(k, under_, 1+i*2.45, 2.2, 5, 6.7, .06, .2)
    for x in (-12, -4.4, 4.2):
        k.mass(k.s, 'c4c6c2', ring(x, 11.8, .55, 12), 4.8, 6.9)
    # Entrance hall with a planted roof.
    x0, x1, z1 = -24.6, -.4, 24.4
    k.box(k.s, BODY, x0, x1, 11, z1, BASE, 4.9)
    k.box(k.s, 'a88f6d', x0, x1, 11, z1, 4.9, 4.96)
    for x, w in ((-22.6, 4), (-16.6, 3.4), (-9.6, 5)):
        k.box(k.s, '6b7a4d', x, x+w, 13.4, 18, 4.96, 5.5)
    south, east = k.edge((x0, z1), (x1, z1)), k.edge((x1, z1), (x1, 11))
    for e in (south, east):
        blocks(k, e, 0, e.width, 2.75, 5)
        coping(k, e, 5, .5, .1)
        e.ledge(k.s, 'b1a998', 0, e.width, BASE, .06, .1)
    n = 14
    w = south.width/n
    for i in range(n):
        door = 1 <= i < 5
        on = door or k.rng.random() < .25
        south.panel(k.l if on else k.g, 'a59c84' if door else k.rng.choice(AMBER), i*w, w, .08, 2.7, .05)
        south.panel(k.s, 'c5ccca', i*w, .1, .06, 2.75, .15)
    south.panel(k.s, 'c5ccca', w, 4*w, 2.2, 2.3, .16)
    for i in range(6):
        pane(k, east, .8+i*2, 1.8, .9, 2.5, .05)
    k.box(k.s, METAL, x0+.6, -8, z1, z1+2.6, 2.95, 3.12)
    k.box(k.g, '6f8e92', x0+.7, -8.1, z1+.1, z1+2.5, 3.12, 3.16)
    for i in range(7):
        k.box(k.s, METAL, x0+.8+i*2.55, x0+.92+i*2.55, z1, z1+2.6, 2.75, 2.95)
    k.box(k.s, PAVE, x0, x1+7, z1, z1+4.6, BASE, .05)
    # Broad stair from the square to the deck.
    n = 26
    for i in range(n):
        lo = .05+i*(DECK-.05)/n
        k.box(k.s, 'cfc8bb' if i % 2 else 'c4bdaf', 0, 6.4, z1+.6-(i+1)*.44, z1+.6-i*.44, max(0, lo-.6), lo+(DECK-.05)/n, False)
    k.box(k.s, 'c4bdaf', 0, 6.4, 13.1, 13.6, BASE, DECK)
    for x in (.05, 3.2, 6.3):
        for i in range(5):
            z, h = z1+.2-i*2.6, .3+i*1.93
            k.box(k.s, METAL, x-.03, x+.03, z-.03, z+.03, h, h+1)
        k.s.face(METAL, [(x-.04, -z1, 1.35), (x+.04, -z1, 1.35), (x+.04, -13.6, 9.4), (x-.04, -13.6, 9.4)])
    # Skylight on the deck, flagpoles on the roof garden.
    k.box(k.s, TRIM, .6, 6.2, .8, 9.4, DECK, DECK+1.2)
    k.box(k.g, '3f5c66', 1.2, 5.6, 1.4, 8.2, DECK+1.2, DECK+1.3)
    for i in range(4):
        x = -47+i*3.4
        k.box(k.s, 'dfe2e0', x-.05, x+.05, 29.2, 29.3, 8.9, 18.5+(.8 if i == 1 else 0))


def council(k):
    """Glazed wing on columns with the jar shaped assembly hall in its roof."""
    top, x0, x1, z0, z1 = 18, 9, 38.6, 13, 58.6
    # Upper glass storeys lean out toward the roof edge on the square side.
    k.box(k.s, DARK, x0+3.4, x1-.6, z0, z1-.6, 6.4, top-.6)
    k.box(k.s, PALE, x0, x1, z0, z1, top-.8, top)
    k.box(k.s, 'c9ccc8', 6.4, x1, z0, z1, 5.4, 6.4)
    k.s.face('b9bcb8', [(x, -z, 5.39) for x, z in ((6.4, z0), (x1, z0), (x1, z1), (6.4, z1))])
    n, m = 21, 4
    p = lambda j, h, d=0: (6.4+(x0-6.4)*(h-6.4)/(top-7.2)-d, -(z0+(z1-z0)*j/n), h)
    for j in range(n):
        for r in range(m):
            lo, hi = 6.4+r*2.7, 6.4+(r+1)*2.7
            on = k.rng.random() < .16
            (k.l if on else k.g).face(k.rng.choice(['5a7472', '64807c'] if on else ['4d6a6b', '587677', '456062', '628082']), [p(j, lo), p(j+1, lo), p(j+1, hi), p(j, hi)])
            if j == 0:
                k.s.face('a9b8b5', [p(0, hi-.05, .06), p(n, hi-.05, .06), p(n, hi+.05, .06), p(0, hi+.05, .06)])
    for j in range(n+1):
        z = -(z0+(z1-z0)*j/n)
        k.s.face('a9b8b5', [(6.34, z+.05, 6.4), (6.34, z-.05, 6.4), (x0-.06, z-.05, top-.8), (x0-.06, z+.05, top-.8)])
    k.g.face('4d6a6b', [(6.4, -z1, 6.4), (x0+3.4, -z1, 6.4), (x0+3.4, -z1, top-.8), (x0, -z1, top-.8)])
    k.g.face('4d6a6b', [(x0+3.4, -z0, 6.4), (6.4, -z0, 6.4), (x0, -z0, top-.8), (x0+3.4, -z0, top-.8)])
    # South and east faces.
    south, east = k.edge((x0+3.4, z1), (x1, z1)), k.edge((x1, z1), (x1, z0))
    blocks(k, south, 0, south.width, 6.4, top, 2.6, 1.45)
    for i in range(5):
        for h in (8, 12.2):
            pane(k, south, 2.4+i*4.8, 2.6, h, h+2.2, .08)
            south.ledge(k.s, TRIM, 2.3+i*4.8, 2.8, h-.15, h, .16)
    for f in (6.4, 10.2, 14):
        ribbon(k, east, 0, east.width, f, 2.5, .2, .8, 3.8)
        east.panel(k.s, BODY, 0, east.width, f, f+.8, .03)
    for e in (k.edge((x0, z0), (x0, z1)), k.edge((x0, z1), (x1, z1)), east, k.edge((x1, z0), (x0, z0))):
        coping(k, e, top, .5, .15)
    # Recessed ground storey and columns.
    k.box(k.s, '8a5f4c', 13.5, x1-1.5, z0+.3, z1-3, BASE, 5.4)
    w, s = k.edge((13.5, z0+.3), (13.5, z1-3)), k.edge((13.5, z1-3), (x1-1.5, z1-3))
    for b in (w, s):
        n = round(b.width/2.6)
        for i in range(n):
            if i % 5 == 4:
                continue
            pane(k, b, i*b.width/n+.1, b.width/n-.2, -1.9, 4.2, .05, .35)
            b.panel(k.s, 'a9b8b5', i*b.width/n+.02, .1, -2, 4.3, .12)
        b.panel(k.s, 'a9b8b5', 0, b.width, 1.1, 1.22, .13)
    for i in range(7):
        k.mass(k.s, 'c4c6c2', ring(8.4, 17+i*6.6, .55, 12), BASE, 5.4)
        k.box(k.l, 'efe3c8', 10.4, 11, 20+i*6, 20.6+i*6, 5.3, 5.37)
    for i in range(4):
        k.mass(k.s, 'c4c6c2', ring(15+i*7, z1-1.2, .55, 12), BASE, 5.4)
    k.box(k.s, PAVE, 6.8, x1, z0-.2, z1, BASE, -2.6)
    # Roof levels and the assembly hall: shoulder and mouth of a wide jar.
    k.box(k.s, 'b9bfbd', 23, 35.6, 15.4, 27.6, top, top+.5)
    k.box(k.s, TRIM, 23, 35.8, 27.6, 28, top, top+1.6)
    k.box(k.s, TRIM, 22.6, 23, 15.4, 28, top, top+1.6)
    k.box(k.s, PALE, 21.6, 34, -3, 15.4, 5, top+1)
    k.box(k.s, TRIM, 21.6, 34, 14.9, 15.4, top+1, top+1.7)
    k.box(k.s, PALE, X1, 34.4, Z0, -3, BASE, top)
    e = k.edge((34.4, -3), (34.4, Z0))
    ribbon(k, e, 1, e.width-1, 6.4, 2.6)
    ribbon(k, e, 1, e.width-1, 11, 2.6)
    k.box(k.s, METAL, 25, 30, 3, 10, top+1, top+1.8)
    c = (22.6, 43.4)
    prof = [(8.1, top), (8, top+.8), (7.4, top+1.7), (6.3, top+2.5), (5, top+3), (4.5, top+3.9), (4.1, top+3.9), (4, top+3.2)]
    n = 36
    for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
        a, b = ring(*c, r0, n), ring(*c, r1, n)
        for i in range(n):
            j = (i+1) % n
            k.s.face('ecebe5' if h0 < top+2.4 else 'e2e1da', [(a[j][0], -a[j][1], h0), (a[i][0], -a[i][1], h0), (b[i][0], -b[i][1], h1), (b[j][0], -b[j][1], h1)])
    k.mass(k.s, 'bdb7a6', ring(*c, 4.05, n), top+3, top+3.2, False)
    k.box(k.g, '7d958c', c[0]-1.2, c[0]+1.2, c[1]-1.2, c[1]+1.2, top+3.2, top+3.7)


def roof(k):
    """Solar field, odd shaped plant rooms, pergola."""
    for z in (-16.4, -9.6):
        for i in range(12):
            x = -52+i*2.05
            k.g.face(['35495a', '3b5063'][i % 2], [(x, -z-6.1, ROOF+.7), (x+2.05, -z-6.1, ROOF+.7), (x+2.05, -z, ROOF+2.1), (x, -z, ROOF+2.1)])
        k.s.face('8a9396', [(-52, -z, ROOF+1.95), (-27.4, -z, ROOF+1.95), (-27.4, -z-6.1, ROOF+.55), (-52, -z-6.1, ROOF+.55)])
        for i in range(7):
            k.box(k.s, METAL, -52+i*4, -51.88+i*4, z+.1, z+.22, ROOF, ROOF+2)
    for plan, h in (([(-24.4, -4), (-20.8, -14.6), (-8.8, -10.6), (-9.8, -5.6), (-17, -5.6), (-17.4, -4)], 4), ([(-7.8, -13), (-6.2, -17.4), (7.8, -17.4), (7.8, -11.2), (-2.4, -11)], 3.4)):
        for b in k.mass(k.s, TRIM, plan, ROOF, ROOF+h):
            if b.width > 3:
                for j in range(4):
                    b.panel(k.s, '848d8d', .6, b.width-1.2, ROOF+1+j*.45, ROOF+1.25+j*.45, .03)
        k.mass(k.s, 'b3aa98', plan, ROOF+h, ROOF+h+.05, False)
    k.mass(k.s, 'cfc5b0', [(11, -18), (26, -18), (24.6, -3.6), (11, -8)], ROOF, ROOF+.12)
    for i in range(9):
        k.box(k.s, 'e2dfd6', 13+i*1.6, 13.25+i*1.6, -19.4, -15.4, ROOF+3, ROOF+3.2)
    for x in (13, 25.8):
        for z in (-19.3, -15.5):
            k.box(k.s, 'e2dfd6', x, x+.22, z-.1, z+.1, ROOF, ROOF+3)
    k.box(k.s, TRIM, -57.6, -54, -20, -12, ROOF, ROOF+3)
    for x, z in ((-50, -1), (-15, -1.5), (27, -2)):
        k.box(k.s, METAL, x-.05, x+.05, z-.05, z+.05, ROOF, ROOF+4.6)


if __name__ == '__main__':
    k = Kit('City hall', 2009, (.76, .6, .38))
    for part in (slab, under, podium, council, roof):
        part(k)
    k.save('gwangju-gg-city-hall')

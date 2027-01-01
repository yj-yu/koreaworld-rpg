"""Icheon City Hall: a glass slab with slanted south end, a drum and low wings.

Metres, turned by meta.ry. Local x points to the front park, z to the south.
Roof plans, the white frame lines, the slanted end of the glass front, the
oval drum, the council wing and the planted terrace follow an aerial view.
Storeys are known, their heights, the west side and window detail are not.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit
from gen_hero_yongin_city_hall import coping, pane, ribbon, ring

STONE = ['d9d3c6', 'd4cdbf', 'ddd8cc', 'cfc8ba']
BODY, TRIM, PALE, METAL, DARK, GREEN, GREEN2, PAVE = 'd6d0c3', 'e6e3da', 'dcdcd6', 'a8b0b2', '2e3a40', '6a8a6b', '4f8a62', 'bab3a6'
BLUE, LIT = ['47667a', '507287', '3f5c6f', '5a7b8e', '4c6c80'], ['7f8c8a', '8c9691']
BASE, FL, ROOF = -6, 4.15, 37.4
W0, E0, N0 = -22.4, -2, -39


def end(h):
    """South end of the slab: it leans out by about nine metres."""
    return 34.6+8.9*max(0, h-6.5)/(ROOF-6.5)


def glass_wall(k, x, north, bands, out):
    """Long side of the slab. out = 1 faces east, -1 west."""
    z0 = north
    n = 38
    dz = (end(ROOF)-z0)/n
    P = lambda z, h, d=.05: (x+out*d, -z, h)
    def quad(mat, color, za, zb, lo, hi, d, zc=None, zd=None):
        zc, zd = zb if zc is None else zc, za if zd is None else zd
        p = [P(za, lo, d), P(zb, lo, d), P(zc, hi, d), P(zd, hi, d)]
        mat.face(color, p[::-1] if out > 0 else p)
    for f in range(9):
        lo, hi = f*FL, (f+1)*FL
        for i in range(n):
            za, zb = z0+i*dz, z0+(i+1)*dz
            for a, b, sp in ((lo, lo+.95, 1), (lo+.95, hi, 0)):
                ea, eb = end(a)-.3, end(b)-.3
                if za >= ea-.2:
                    continue
                zc, zd = min(zb, eb), za
                on = not sp and k.rng.random() < .2
                stone = bands and end(a)-13 < (za+zb)/2 < end(a)-4.5 and a >= 6
                color = k.rng.choice(['b9c2c4', 'c4cbcb', 'aeb9bd'] if stone else ['6f8794', '7b929d'] if sp else LIT if on else BLUE)
                quad(k.s if stone else k.l if on else k.g, color, za, min(zb, ea), a, b, .05, zc, zd)
            if i and (bands or i % 3 == 0) and za < end(lo):
                quad(k.s, 'b5c0c4', za-.05, za+.05, lo, hi, .13)
        quad(k.s, 'c9d0d0', z0, end(lo)-.3, lo-.06, lo+.08, .16)
    # White edge along the slant and at the north corner.
    quad(k.s, TRIM, end(6.5)-.9, end(6.5), 6.5, ROOF, .4, end(ROOF), end(ROOF)-.9)
    for e in (0, -.9):
        side = [P(end(6.5)+e, 6.5, 0), P(end(6.5)+e, 6.5, .4), P(end(ROOF)+e, ROOF, .4), P(end(ROOF)+e, ROOF, 0)]
        k.s.face(TRIM, side if (out < 0) == (e == 0) else side[::-1])
    k.box(k.s, TRIM, min(x, x+out*.4), max(x, x+out*.4), z0, z0+1.2, 0 if out < 0 else 12, ROOF-.7 if out < 0 else 18.3)


def slab(k):
    lo, hi = 6.5, ROOF
    # The body is a prism with a slanted end over the terrace.
    A = lambda x, z, h: (x, -z, h)
    k.box(k.s, DARK, W0, E0, N0, end(0), BASE, lo)
    k.s.face('cfcfc8', [A(W0, end(lo), lo), A(E0, end(lo), lo), A(E0, end(hi), hi), A(W0, end(hi), hi)])
    k.s.face(BODY, [A(E0, N0, lo), A(W0, N0, lo), A(W0, N0, hi), A(E0, N0, hi)])
    k.s.face(DARK, [A(E0, end(lo), lo), A(E0, N0, lo), A(E0, N0, hi), A(E0, end(hi), hi)])
    k.s.face(DARK, [A(W0, N0, lo), A(W0, end(lo), lo), A(W0, end(hi), hi), A(W0, N0, hi)])
    k.s.face(GREEN, [A(W0, end(hi), hi), A(E0, end(hi), hi), A(E0, N0, hi), A(W0, N0, hi)])
    glass_wall(k, E0, N0, True, 1)
    glass_wall(k, W0, N0, False, -1)
    # Slanted south face: glass strips between white bands.
    n = 8
    S = lambda x, h, d=.06: (x, -end(h)-d, h-d*.3)
    for r in range(1, 9):
        a, b = max(6.7, r*FL+.9), (r+1)*FL-.1
        for i in range(n):
            x0, x1 = W0+1+i*(E0-W0-2)/n, W0+1+(i+1)*(E0-W0-2)/n
            on = k.rng.random() < .25
            (k.l if on else k.g).face(k.rng.choice(LIT if on else BLUE), [S(x0+.06, a), S(x1-.06, a), S(x1-.06, b), S(x0+.06, b)])
    north = k.edge((E0, N0), (W0, N0))
    for f in range(3, 9):
        for i in range(4):
            pane(k, north, 1.6+i*4.6, 3.4, f*FL+1, f*FL+3.1, .05)
            north.ledge(k.s, TRIM, 1.5+i*4.6, 3.6, f*FL+.85, f*FL+1, .16)
    # Roof frame and the louvred eaves of the south end.
    zs = end(ROOF)
    k.box(k.s, TRIM, W0-.4, E0+.4, N0-.4, N0+1, ROOF-.7, ROOF+1.2)
    k.box(k.s, TRIM, W0-.4, W0+.9, N0+1, zs, ROOF-.7, ROOF+1.2)
    k.box(k.s, TRIM, E0-.9, E0+.4, N0+1, zs, ROOF-.7, ROOF+1.2)
    k.box(k.s, TRIM, W0-.4, E0+.4, zs, zs+.4, ROOF-.7, ROOF+1.2)
    k.box(k.s, TRIM, W0-.4, E0+.4, zs+2, zs+2.4, ROOF-.5, ROOF)
    for i in range(5):
        x = W0-.4+i*5.2
        k.box(k.s, TRIM, x, min(x+.4, E0+.4), zs+.4, zs+2, ROOF-.5, ROOF)
        if i < 4:
            for j in range(3):
                k.box(k.s, METAL, x+.4, x+5.2, zs+.6+j*.5, zs+.7+j*.5, ROOF-.4, ROOF-.1)
    # White frame round the upper five storeys of the front.
    k.box(k.s, TRIM, E0, E0+1.1, N0, 19.6, 18.3, 19.7)
    k.box(k.s, TRIM, E0, E0+1.1, N0, N0+1.1, 19.7, ROOF+1.2)
    k.box(k.s, TRIM, E0, E0+1.1, N0+1.1, 19.6, ROOF-.3, ROOF+1.2)
    for i in range(1, 10):
        z = N0+i*5.85
        k.box(k.s, 'd0d5d3', E0+.15, E0+.6, z-.12, z+.12, 19.7, ROOF-.3)
    # Plant yard on the west half of the roof.
    k.box(k.s, BODY, -24.4, W0, -7, zs-.4, BASE, ROOF+1.2)
    west = k.edge((-24.4, -7), (-24.4, zs-.4))
    for f in range(9):
        ribbon(k, west, .8, west.width-.8, f*FL, 3.6, .2, fin=False)
    k.box(k.s, GREEN2, -24, -17, -6.6, 7.6, ROOF+1.2, ROOF+1.26)
    k.box(k.s, PALE, -24, -16.4, 8, 23.4, ROOF, ROOF+3.2)
    for i in range(4):
        x, z = -22.6+(i % 2)*3.2, 10.2+(i//2)*6.4
        k.box(k.s, METAL, x, x+2.6, z, z+4.6, ROOF+3.2, ROOF+4.6)
        k.mass(k.s, DARK, ring(x+1.3, z+2.3, 1, 8), ROOF+4.6, ROOF+4.7, False)
    yard = k.edge((-16.4, 23.4), (-16.4, 8))
    for i in range(6):
        yard.panel(k.s, '8a9494', .6+i*2.4, 1.9, ROOF+.8, ROOF+2.6, .04)
    k.box(k.s, GREEN2, -24, -17, 23.8, 32.4, ROOF+1.2, ROOF+1.26)
    k.box(k.s, TRIM, -24, -12, 32.8, 37.6, ROOF, ROOF+.8)
    k.box(k.g, '37474f', -23.6, -12.4, 33.2, 37.2, ROOF+.8, ROOF+.86)
    k.box(k.s, BODY, -12, -7.4, -14, -8, ROOF, ROOF+3)
    k.box(k.s, METAL, -9.8, -9.7, -11, -10.9, ROOF+3, ROOF+6.6)


def front(k):
    """Three storey front block, its glass porch and the steps to the park."""
    x1, z0, z1 = 4, -32, 4
    k.box(k.s, BODY, E0, x1, z0, z1, BASE, 12)
    k.box(k.s, '9fa8a6', E0, x1, z0, z1, 12, 12.06)
    k.box(k.s, TRIM, x1-1.1, x1+.35, z0, z1, 11.4, 12.9)
    k.box(k.s, TRIM, E0+.1, E0+1.2, z0, z1, 12, 12.9)
    k.box(k.s, TRIM, E0, x1+.35, z0-.1, z0+.8, 11.4, 12.95)
    e = k.edge((x1, z1), (x1, z0))
    k.glazing(e, .4, e.width-.4, 5.6, 11.4, 20, 3, .28, 'd5dad8', .05, .1)
    k.glazing(e, 24.6, e.width-.4, .5, 5.4, 6, 2, .3, 'd5dad8', .05, .1)
    e.ledge(k.s, TRIM, 0, e.width, 5.35, 5.65, .3)
    # Porch: glass roof on white ribs, sloping to the park.
    a, b = -19.6, 3.4
    n = 12
    for i in range(n+1):
        z = a+i*(b-a)/n
        k.s.face(TRIM, [(x1, -z+.09, 5.15), (10.6, -z+.09, 4.1), (10.6, -z+.09, 4.4), (x1, -z+.09, 5.5)][::-1])
        k.s.face(TRIM, [(x1, -z-.09, 5.15), (10.6, -z-.09, 4.1), (10.6, -z-.09, 4.4), (x1, -z-.09, 5.5)])
        k.s.face(TRIM, [(x1, -z-.09, 5.5), (10.6, -z-.09, 4.4), (10.6, -z+.09, 4.4), (x1, -z+.09, 5.5)])
        if i < n:
            z2 = a+(i+1)*(b-a)/n
            for j in range(3):
                p, q = x1+j*2.2, x1+(j+1)*2.2
                hp, hq = 5.48-j*.366, 5.48-(j+1)*.366
                k.g.face(k.rng.choice(BLUE), [(p, -z2, hp), (q, -z2, hq), (q, -z, hq), (p, -z, hp)])
                k.g.face('6f8794', [(p, -z, hp-.05), (q, -z, hq-.05), (q, -z2, hq-.05), (p, -z2, hp-.05)])
    k.box(k.s, TRIM, 10.4, 10.9, a-.2, b+.2, 3.9, 4.5)
    for i in range(6):
        z = a+.4+i*(b-a-.8)/5
        k.mass(k.s, TRIM, ring(10.65, z, .24, 10), 0, 3.9)
        k.box(k.l, 'efe3c8', 6.6, 7.2, z+1.6, z+2.2, 4.72, 4.78)
    # Lobby doors under the porch.
    du = 1.56
    for i in range(14):
        u = 1.4+i*du
        door = 4 <= i < 10
        on = door or k.rng.random() < .4
        e.panel(k.l if on else k.g, 'a7a08c' if on else k.rng.choice(BLUE), u, du, .08, 2.7, .05)
        e.panel(k.g, k.rng.choice(BLUE), u, du, 2.8, 5.35, .05)
        e.ledge(k.s, 'cfd5d3', u-.05, .1, 0, 5.35, .14)
        if door:
            e.panel(k.s, 'e6e6e0', u+(1.3 if i % 2 else .2), .06, .8, 1.8, .14)
    e.ledge(k.s, 'cfd5d3', 1.4, 14*du, 2.68, 2.82, .14)
    k.box(k.s, PAVE, x1, 13, a-1, b+.8, BASE, .06)
    for i in range(8):
        k.box(k.s, 'c6bfb1' if i % 2 else PAVE, 13+i*.36, 13.36+i*.36, a-1, b+.8, BASE if i == 7 else -.4-.16*(i+1), .06-.16*(i+1))


def drum(k):
    """Oval drum with ribbon windows and a dark crescent in the roof."""
    cx, cz, a, b, top, n = 6.2, 15.4, 5.8, 12, 20, 40
    oval = lambda s=1: [(cx+a*s*cos(2*pi*i/n), cz+b*s*sin(2*pi*i/n)) for i in range(n)]
    pts = oval()
    k.mass(k.s, 'cfcac0', pts, BASE, top)
    for i in range(n):
        e = k.edge(pts[(i+1) % n], pts[i])
        if pts[i][0] < E0+2 and pts[i][1] < 25 or pts[i][1] < 3.9 and pts[i][0] < 4:
            continue
        for f in range(5):
            lo = f*4
            pane(k, e, .1, e.width-.2, lo+1, lo+3.1, .05, .22)
            e.ledge(k.s, TRIM, 0, e.width, lo+.82, lo+1, .3)
            e.ledge(k.s, TRIM, 0, e.width, lo+3.1, lo+3.25, .3)
            e.panel(k.s, k.rng.choice(STONE), .02, e.width-.04, lo+3.25, lo+4.8, .06)
        if i % 4 == 0:
            e.ledge(k.s, 'dcd9d0', 0, .16, .3, top, .38)
    ring_ = oval(1.05)
    k.mass(k.s, TRIM, ring_, top-.4, top+.9)
    k.mass(k.s, 'd3cdbf', oval(.97), top+.9, top+1, False)
    # Crescent skylight on the park side.
    out = [(cx+.2+a*.78*cos(t), cz-.5+b*.74*sin(t)) for t in [-1.15+i*2.3/14 for i in range(15)]]
    inn = [(cx+.2+a*.3*cos(t)*.9, cz-.5+b*.74*sin(t)) for t in [1.15-i*2.3/14 for i in range(15)]]
    k.mass(k.s, METAL, out+inn, top+.9, top+1.5)
    for i in range(14):
        p, q, r, s = out[i], out[i+1], inn[13-i], inn[14-i]
        k.g.face(k.rng.choice(['31414b', '3a4c57']), [(x, -z, top+1.56) for x, z in (s, r, q, p)])


def council(k):
    """Council wing across the north end, three storeys."""
    x0, x1, z0, z1, h = -20, 24.6, -59.6, -41, 12.6
    k.box(k.s, BODY, x0, x1, z0, z1, BASE, h)
    k.box(k.s, GREEN, x0, x1, z0, z1, h, h+.05)
    north, west, east, south = k.edge((x1, z0), (x0, z0)), k.edge((x0, z0), (x0, z1)), k.edge((x1, z1), (x1, z0)), k.edge((x0, z1), (x1, z1))
    for f in range(3):
        ribbon(k, north, 1, north.width-1, f*4.1, 3.2, .22, fin=False)
        ribbon(k, west, .8, west.width-.8, f*4.1, 2.9, .22)
        ribbon(k, south, 39.4, 44, f*4.1, 2.3)
    k.glazing(east, 1.2, 7.8, .3, 11.8, 4, 6, .3, 'd5dad8', .06)
    k.glazing(east, 8.6, 17.2, .3, 11.8, 5, 6, .3, 'd5dad8', .06)
    for u in (0, 7.8, 17.4):
        east.ledge(k.s, TRIM, u, 1.1 if u else 1, 0, h, .7)
    for b in (north, west, east, south):
        coping(k, b, h, .9, .3)
    k.box(k.s, TRIM, 24.6, 29.2, -57, -56.4, BASE, 3.4)
    k.box(k.s, TRIM, 28.6, 29.2, -56.4, -49.4, BASE, 3.4)
    # Lift head, sunken court and planted square on the roof.
    k.box(k.s, TRIM, -1.6, 4.4, -56, -46.4, h, h+1)
    k.box(k.g, '34444c', -1.6, 4.4, -56, -46.4, h+1, h+1.05)
    for i in range(3):
        k.box(k.s, METAL, -1, 3.8, -53.6+i*2.4, -53.4+i*2.4, h+1.05, h+1.25)
    k.box(k.s, TRIM, -12.2, -2.4, -57, -45, h, h+.8)
    k.box(k.s, GREEN2, -12.2, -2.4, -57, -45, h+.8, h+.86)
    k.box(k.s, BODY, -12.4, -9.8, -52, -48.6, h+.8, h+3.6)
    # Lower block beside the forecourt.
    k.box(k.s, BODY, -2, 18.8, -41, -31.8, BASE, 9.4)
    k.box(k.s, GREEN2, -2, 18.8, -41, -31.8, 9.4, 9.45)
    s, e = k.edge((4, -31.8), (18.8, -31.8)), k.edge((18.8, -31.8), (18.8, -41))
    for b in (s, e):
        k.glazing(b, .6, b.width-.6, .4, 8.6, round(b.width/1.8), 4, .3, 'd5dad8', .05, .1)
        coping(k, b, 9.4, .8, .25)


def terrace(k):
    """Planted roof terrace and glazed gallery at the south end."""
    x0, x1, z0, z1, h = -20, 7.8, 27, 60, 6.5
    k.box(k.s, BODY, x0, x1, z0, z1, BASE, h)
    k.box(k.s, 'd9c9ae', x0, 1, z0, z1, h, h+.06)
    k.box(k.s, '4b5658', 2.4, x1, z0, z1, h, h+.06)
    k.box(k.s, TRIM, 1, 2.4, z0, z1, h, h+1)
    east, south, west = k.edge((x1, z1), (x1, z0)), k.edge((x0, z1), (x1, z1)), k.edge((x0, z0), (x0, z1))
    k.glazing(east, .5, east.width-.5, .3, 5.9, 18, 3, .3, 'd5dad8', .05, .1)
    ribbon(k, south, 1, south.width-1, 0, 2.7)
    ribbon(k, west, 9, west.width-1, 0, 2.7)
    for b in (south, west):
        b.panel(k.s, BODY, 0, b.width, 3.4, h, .03)
    for b in (east, south, west):
        coping(k, b, h, 1, .3)
    for x, z in ((-1.6, 38), (-2, 46.6), (-2.6, 56.4), (-14.4, 56), (-16.6, 48.2)):
        k.box(k.s, 'c9c1b0', x-1.9, x+1.9, z-1.9, z+1.9, h, h+.6)
        k.box(k.s, '66573f', x-.12, x+.12, z-.12, z+.12, h+.6, h+2.2, False)
        for r, a, b in ((1.5, 1.9, 2.8), (1.9, 2.8, 3.7), (1.2, 3.7, 4.4)):
            k.mass(k.s, k.rng.choice(['5d7647', '6a8351', '56703f']), ring(x+k.rng.uniform(-.2, .2), z, r, 7), h+a, h+b)
    for x, z in ((-9, 41), (-9, 50)):
        k.box(k.s, '8f7657', x, x+3, z, z+.6, h+.06, h+.5)
    # Slanted props under the leaning end.
    for x in (-19, -12.2, -5.4):
        k.mass(k.s, TRIM, ring(x, 36.4, .4, 10), h, 12)


if __name__ == '__main__':
    k = Kit('City hall', 2008, (.76, .6, .38))
    for part in (slab, front, drum, council, terrace):
        part(k)
    k.save('icheon-city-hall')

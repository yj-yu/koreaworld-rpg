"""Uijeongbu City Hall main building: two office slabs, court and low wings.

Metres, turned by meta.ry. The front with the porch faces east. Its three
storeys, recessed glass behind square columns, finned top row, blind ends with
slit windows, green roof edges, set back top storey, display board and cooling
towers follow a street photo, heights scaled from the plan length. Plan, glass
roofed court, roof garden, solar roof and skylight follow an aerial view and
public map outlines. The other three sides, the west slab and lighting are
estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_anyang_city_hall import coping, hole, pane
from gen_hero_suwon_station import Kit

PATINA, BRONZE = '71867a', ('3b3c38', '43433d', '35393a')
CREAM, TRIM, BAND, JOINT, ROOF, GREEN, DARK, GREY, PAVE = 'dedad0', 'e8e5dc', 'cdc9be', 'a9a69c', 'c9cbc8', '5f8a4c', '333d42', 'a7abaa', 'b9b3a7'
BASE, FL = -5, 4.1


def backing(k, b, u0, u1, a0, du, n, lo, h):
    """Wall face between the windows of one storey."""
    b.panel(k.s, CREAM, u0, u1-u0, lo+3.05, min(lo+FL+1.15, h-.4), .012)
    if lo == 0:
        b.panel(k.s, CREAM, u0, u1-u0, .45, 1.15, .012)
    for i in range(n+1):
        a, c = max(a0+i*du-.55, u0) if i else u0, a0+i*du+.55 if i < n else u1
        b.panel(k.s, CREAM, a, c-a, lo+1.15, lo+3.05, .012)


def block(k, x0, x1, z0, z1, h, roof=ROOF, sides='nesw', floors=0, bay=3.7, low=0):
    """Cream mass with windows in pairs under a pale sill band."""
    k.box(k.s, CREAM, x0, x1, z0, z1, BASE, h)
    k.box(k.s, roof, x0+.1, x1-.1, z0+.1, z1-.1, h-.2, h+.04)
    walls = {'s': ((x0, z1), (x1, z1)), 'e': ((x1, z1), (x1, z0)), 'n': ((x1, z0), (x0, z0)), 'w': ((x0, z0), (x0, z1))}
    out = {}
    for s in 'nesw':
        b = out[s] = k.edge(*walls[s])
        coping(k, b, h, .3)
        b.ledge(k.s, 'b3ab9a', 0, b.width, BASE, .5, .18)
        if s not in sides:
            continue
        n = max(1, round((b.width-1.6)/bay))
        du = (b.width-1.6)/n
        for f in range(floors):
            lo = f*FL
            if lo+3 < low:
                continue
            for i in range(n):
                a = .8+i*du+.55
                w = du-1.1
                pane(k, b, a, w, lo+1.15, lo+3.05, .04)
                b.panel(k.s, 'd5d8d6', a+w/2-.04, .08, lo+1.15, lo+3.05, .07)
                b.panel(k.s, 'd5d8d6', a, w, lo+2.4, lo+2.46, .07)
            b.ledge(k.s, TRIM, .3, b.width-.6, lo+.95, lo+1.15, .2)
            b.panel(k.s, BAND, .3, b.width-.6, lo+3.05, lo+3.3, .02)
            backing(k, b, 0, b.width, .8, du, n, lo, h)
        for i in range(n+1):
            if floors:
                b.ledge(k.s, CREAM, min(max(.8+i*du-.35, 0), b.width-.7), .7, max(.8, low), h-.5, .24)
    return out


def cap(k, x0, x1, z0, z1, h, out=.45):
    """Green metal edge around a flat roof."""
    a, b, c, d = x0-out, x1+out, z0-out, z1+out
    for q in ((a, b, c, c+out+.3), (a, b, d-out-.3, d), (a, a+out+.3, c+out+.3, d-out-.3), (b-out-.3, b, c+out+.3, d-out-.3)):
        k.box(k.s, PATINA, *q, h-.02, h+.22, True)


def glass_row(k, b, u0, u1, lo, hi, step, d=.04):
    """Bronze glass divided by dark posts."""
    n = max(1, round((u1-u0)/step))
    du = (u1-u0)/n
    for i in range(n):
        on = k.rng.random() < .22
        b.panel(k.l if on else k.g, '7e786a' if on else k.rng.choice(BRONZE), u0+i*du, du, lo, hi, d)
        if i:
            b.panel(k.s, '2f3130', u0+i*du-.04, .08, lo, hi, d+.03)


def front(k):
    """East front, u measured from the south corner."""
    x, x0, u0, u1 = 26.8, 25.4, 6.65, 46
    z = lambda u: 30-u
    for a, c in ((0, u0), (u1, 53.5)):
        k.box(k.s, CREAM, x0, x, z(c), z(a), BASE, 13.5)
    for lo, hi, d in ((BASE, .3, x), (3.15, 5.35, 26.1), (7.35, 9.35, x), (11.3, 13.5, x), (9.35, 11.3, 26.3)):
        k.box(k.s, CREAM, x0, d, z(u1), z(u0), lo, hi)
    cols = (9.5, 15.3, 21.3, 30.4, 36.6, 42.8)
    for c in cols:
        k.box(k.s, TRIM, x0, x, z(c+.45), z(c-.45), .3, 7.35)
    deep, top, face = (k.edge((d, 30), (d, -23.5)) for d in (x0, 26.3, x))
    stops = (u0-.45, *cols, u1+.45)
    for i, (a, c) in enumerate(zip(stops, stops[1:])):
        glass_row(k, deep, a+.45, c-.45, 5.35, 7.35, 1.55)
        if i != 3:
            glass_row(k, deep, a+.45, c-.45, .3, 3.15, 1.55)
    glass_row(k, top, u0, u1, 9.35, 11.3, .743)
    for i in range(26):
        u = 8+i*1.486
        k.box(k.s, TRIM, 26.3, 27.2, z(u+.16), z(u-.16), 8.75, 11.65)
    for a, c in ((0, 53.5),):
        face.ledge(k.s, TRIM, a, c, 12.3, 12.5, .15)
    face.ledge(k.s, TRIM, u0, u1-u0, 7.35, 7.55, .12)
    face.ledge(k.s, 'b3ab9a', 0, u0, BASE, .5, .1)
    face.ledge(k.s, 'b3ab9a', u1, 53.5-u1, BASE, .5, .1)
    for a in (1.15, 5.15, 46.85, 51.35):
        for lo in (5.8, 9.6):
            face.panel(k.g, BRONZE[0], a, .55, lo, lo+1.95, .04)
            face.ledge(k.s, TRIM, a-.12, .79, lo-.14, lo, .1)
    for a, c in ((.1, u0-.2), (u1+.1, 53.4-u1)):
        for lo in (1.6, 2.7, 3.8, 4.9, 8.6, 11.9):
            face.panel(k.s, 'c3bfb4', a, c, lo, lo+.03, .012)
    face.ledge(k.s, TRIM, 0, 53.5, 13, 14.2, .25)
    k.s.face(JOINT, [face.at(53.5, 14.2), face.at(0, 14.2), face.at(0, 13.5), face.at(53.5, 13.5)])


def main_slab(k):
    block(k, 5, 25.4, -23.5, 30, 13.5, 'd2d4d2', 'nsw', 3)
    k.box(k.s, 'd2d4d2', 25.4, 26.7, -23.4, 29.9, 13.3, 13.54)
    front(k)
    cap(k, 5, 26.8, -23.5, 30, 14.2)
    # Set back top storey on the court side with the display board.
    k.box(k.s, CREAM, 5.6, 14.8, -19.8, 20, 13.5, 17.2)
    k.box(k.s, 'e6e7e4', 5.7, 14.7, -19.7, 19.9, 17.2, 17.25)
    cap(k, 5.6, 14.8, -19.8, 20, 17.2, .3)
    k.box(k.s, 'dfe2e0', 14, 14.5, -8.6, 13, 17.7, 20.2)
    k.edge((14.5, 13), (14.5, -8.6)).panel(k.g, '1d2022', 1.9, 17.8, 17.85, 20.05, .04)
    for a in range(6):
        k.box(k.s, GREY, 14.1, 14.3, -8+a*4.1, -7.8+a*4.1, 17.2, 17.7)
        k.box(k.s, GREY, 12.6, 14, -8+a*4.1, -7.9+a*4.1, 17.25, 17.35)
    side = k.edge((5.6, -19.8), (5.6, 20))
    for i in range(10):
        pane(k, side, 1.5+i*3.8, 2.4, 14.8, 16.2, .04)
    for x, z, w, d, h in ((7, -12, 2, 1.6, 1), (8.2, -4, 1.6, 3, 1.4), (7.4, 6, 3, 2, 1.1), (8.5, 14, 2.4, 2, 1.3)):
        k.box(k.s, GREY, x, x+w, z, z+d, 17.25, 17.25+h)
    for x in (14.6, 21):
        k.box(k.s, 'e6e8e7', x, x+4.4, 23.2, 27.6, 14.1, 16.9)
        for i in range(3):
            k.box(k.s, GREY, x+.02+i*1.9, x+.3+i*1.9, 23.6, 27.2, 13.5, 14.1)
        for s in (k.edge((x, 27.6), (x+4.4, 27.6)), k.edge((x+4.4, 27.6), (x+4.4, 23.2))):
            for i in range(5):
                s.panel(k.s, 'aab0b0', .3, 3.8, 14.4+i*.42, 14.5+i*.42, .03)
        ring = [(x+2.2+1.7*cos(2*pi*i/16), 25.4+1.7*sin(2*pi*i/16)) for i in range(16)]
        k.mass(k.s, 'eceeec', ring, 16.9, 17.6)
        k.mass(k.g, DARK, [(x+2.2+1.4*cos(2*pi*i/16), 25.4+1.4*sin(2*pi*i/16)) for i in range(16)], 17.6, 17.64)


def west_slab(k):
    block(k, -18, -2.4, -19.9, 26.2, 12.6, 'cfd1cf', 'nesw', 3)
    cap(k, -18, -2.4, -19.9, 26.2, 13.3)
    # The roof is cut by a recess with a white framed skylight.
    k.box(k.s, 'd9dbd8', -17, -3.4, -18.6, -1.2, 12.6, 13.8)
    k.box(k.s, 'd9dbd8', -17, -3.4, 7, 25.2, 12.6, 13.8)
    for z in (13.6,):
        k.box(k.s, GREY, -17, -3.4, z, z+.25, 13.8, 14)
    k.box(k.s, TRIM, -16.6, -3.8, 1.8, 6.8, 12.6, 13.5)
    k.box(k.g, '4b626b', -15.8, -4.6, 2.6, 6, 13.5, 13.6)
    for i in range(12):
        k.box(k.s, 'f0f1ee', -15.8+i*.99, -15.55+i*.99, 2.6, 6, 13.6, 13.72)
    k.box(k.s, 'f0f1ee', -15.8, -4.6, 4.2, 4.4, 13.72, 13.8)
    for x, z in ((-11, -10), (-6, 20), (-13, 17)):
        k.box(k.s, GREY, x, x+1.4, z, z+1.4, 13.8, 14.6)


def court(k):
    """Glass roof between the slabs, and walls that close the court."""
    k.box(k.s, CREAM, -2.4, 5, -5.6, -5, BASE, 10)
    k.box(k.s, CREAM, -2.4, 5, 9.8, 10.4, BASE, 10)
    for a, b in (((5, -5.6), (-2.4, -5.6)), ((-2.4, 10.4), (5, 10.4))):
        k.glazing(k.edge(a, b), .4, 7, .4, 9.4, 4, 5, .4, depth=.05)
    for i in range(6):
        for j in range(12):
            k.box(k.g, k.rng.choice(['5d747d', '6b828a', '54696f']), -2.35+i*1.23, -1.2+i*1.23, -5.5+j*1.32, -4.28+j*1.32, 10, 10.1, False)
    for i in range(7):
        k.box(k.s, 'dfe2e0', -2.45+i*1.23, -2.35+i*1.23, -5.6, 10.4, 9.9, 10.2)
    for j in range(13):
        k.box(k.s, 'dfe2e0', -2.4, 5, -5.62+j*1.32, -5.52+j*1.32, 9.9, 10.16)


def wings(k):
    # North wing with the roof garden.
    block(k, -3.8, 22.5, -44, -23.5, 5.6, '6f9a58', 'new', 1, 3.8)
    k.box(k.s, CREAM, -3.8, 5, -23.5, -19.9, BASE, 5.6)
    k.box(k.s, 'b8ab93', -2.4, 21.2, -27.6, -25.8, 5.64, 5.7)
    k.box(k.s, 'b8ab93', 9, 10.8, -41, -27.6, 5.64, 5.7)
    x, z = 9.9, -39
    k.box(k.s, 'a58a68', x-1.9, x+1.9, z-1.9, z+1.9, 5.64, 5.95)
    for a in (x-1.6, x+1.45):
        for b in (z-1.6, z+1.45):
            k.box(k.s, '8c6c4c', a, a+.15, b, b+.15, 5.95, 8.2)
    p = [(x-2.3, -z-2.3, 8.2), (x+2.3, -z-2.3, 8.2), (x+2.3, -z+2.3, 8.2), (x-2.3, -z+2.3, 8.2)]
    for a, b in zip(p, p[1:]+p[:1]):
        k.s.face('b0553c', [a, b, (x, -z, 9.7)])
    k.s.face('8c6c4c', p[::-1])
    for x0, x1, z0, z1 in ((-2.6, 7.4, -42.6, -36), (12.4, 21, -42.6, -36), (-2.6, 7.4, -34, -29), (12.4, 21, -34, -29)):
        k.box(k.s, '8a8273', x0, x1, z0, z1, 5.64, 6)
        k.box(k.s, GREEN, x0+.3, x1-.3, z0+.3, z1-.3, 6, 6.35)
    # South wing under solar panels.
    block(k, -2.8, 22.3, 30, 50.5, 5.6, 'b0b2b0', 'esw', 1, 3.8)
    k.box(k.s, CREAM, -2.8, 5, 26.2, 30, BASE, 5.6)
    n = 8
    for r in range(n):
        z = 31.4+r*2.3
        for i in range(12):
            a = 2.2+i*1.62
            q = [(a, -z-2.15, 6.9), (a+1.62, -z-2.15, 6.9), (a+1.62, -z, 7.7), (a, -z, 7.7)]
            k.g.face(k.rng.choice(['28323c', '2c3742', '252e38']), q)
            k.s.face('8d9496', [(p[0], p[1], p[2]-.02) for p in reversed(q)])
        k.box(k.s, 'c5cacb', 2.1, 21.7, z-.05, z+.05, 7.58, 7.7)
        k.box(k.s, 'c5cacb', 2.1, 21.7, z+2.1, z+2.2, 6.75, 6.88)
        for a in (2.6, 8.6, 14.8, 21):
            k.box(k.s, GREY, a, a+.1, z, z+.1, 5.6, 7.6)


def porch(k):
    """Porch with a planted roof and a drive in front of the doors."""
    x0, x1, z0, z1 = 26.8, 38.3, 0, 8.6
    k.box(k.s, TRIM, x0, x1, z0, z1, 3.75, 5.1)
    k.box(k.s, GREEN, x0+.3, x1-.3, z0+.3, z1-.3, 5.1, 5.15)
    cap(k, x0, x1, z0, z1, 5.1, .15)
    for x in (31, 37):
        for z in (z0+.8, z1-.8):
            k.box(k.s, CREAM, x-.45, x+.45, z-.45, z+.45, BASE, 3.75)
            k.box(k.s, 'b3ab9a', x-.55, x+.55, z-.55, z+.55, BASE, .7)
    k.box(k.s, PAVE, x0, 31.8, z0-2, z1+2, BASE, .3)
    for i in range(2):
        d, h = .38*i, .16-.14*i
        k.box(k.s, 'c8c3b8', 31.8+d, 32.18+d, z0-2.38-d, z1+2.38+d, -.6, h)
        k.box(k.s, 'c8c3b8', x0, 31.8+d, z0-2.38-d, z0-2-d, -.6, h)
        k.box(k.s, 'c8c3b8', x0, 31.8+d, z1+2+d, z1+2.38+d, -.6, h)
    for i in range(3):
        k.box(k.l, 'efe3c8', 29+i*3.2, 29.8+i*3.2, 3, 3.8, 3.7, 3.77)
    b = k.edge((25.4, 8.25), (25.4, .05))
    k.box(k.s, '2b2d2c', 25.4, 25.55, .05, 8.25, .3, 3.15)
    for i in range(4):
        a = i*2.05
        b.panel(k.l, 'a59c84', a+.08, 1.89, .35, 2.45, .3)
        b.panel(k.g, '4c4a44', a+.08, 1.89, 2.55, 3.1, .3)
        for c in (a, a+1):
            b.ledge(k.s, 'd5d8d6', c, .08, .3, 3.15, .36)
    b.ledge(k.s, 'd5d8d6', 0, b.width, 2.44, 2.55, .38)
    # Covered bridge to the annex in the west.
    k.box(k.s, TRIM, -37.4, -18, 4, 6.6, 4.6, 5)
    k.box(k.s, 'e9ebe9', -37.4, -18, 3.8, 6.8, 7.6, 7.85)
    for s in (k.edge((-37.4, 6.6), (-18, 6.6)), k.edge((-18, 4), (-37.4, 4))):
        k.glazing(s, 0, s.width, 5, 7.6, 9, 1, .3, depth=0)
        Bay = type(s)
        Bay(s.at(s.width, 0, -.1)[:2], s.at(0, 0, -.1)[:2]).panel(k.g, '566d77', 0, s.width, 5, 7.6)
    k.box(k.s, TRIM, -37.7, -37.4, 3.8, 6.8, BASE, 7.85)
    for x in (-34, -28, -22):
        k.box(k.s, CREAM, x-.25, x+.25, 5, 5.6, BASE, 4.6)


if __name__ == '__main__':
    k = Kit('City hall', 1995, (.76, .6, .38))
    main_slab(k)
    west_slab(k)
    court(k)
    wings(k)
    porch(k)
    k.save('uijeongbu-city-hall')

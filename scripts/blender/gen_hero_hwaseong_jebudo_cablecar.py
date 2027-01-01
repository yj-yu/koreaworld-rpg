"""Jebu station of the sea cable car between Jeongok port and Jebudo.

World frame: blender x east, y north, z 0 = ground at the origin.
The outline is mapped. The sea front, the south wall by the forecourt, the roof
and the glass wing follow photographs. Other walls and all heights are estimates.
Run with --site to print the collision as JSON.
"""
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ganghwa_bomunsa import DOWN, UP, Bay, Place, at, bar, post, prism, rect, save, shade, start

METAL, FRAME, WALL, DARK = '8b9097', '8f9da3', 'bdb4a6', '2b2f33'
BLUE, STEEL, PYLON = '3f7fa6', 'a9afb0', '9dbfc6'
W, L = 10.95, 19.55                 # half width and half length of the cable hall
TOP, EDGE, DECK, ROOF = 16., 7.8, 3.4, 12.
BASE = 2.0                          # forecourt above the origin
WING = [(-16.9, 7.9), (-18.1, -31.2), (2.8, -31.9), (3.9, -2.9), (7.6, -1.6), (9., .7)]


def clip(poly, n, c):
    """The part of a convex polygon where n.p <= c."""
    out = []
    for p, q in zip(poly, poly[1:]+poly[:1]):
        a, b = (n[0]*v[0]+n[1]*v[1]-c for v in (p, q))
        if a <= 0:
            out.append(p)
        if a*b < 0:
            t = a/(a-b)
            out.append((p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t))
    return out


def lozenges(mat, side, seed):
    """Slanted metal sheets with dark joints on one long wall."""
    rng = Random(seed)
    x = side*(W+.35)
    outline = [(-L-.05, EDGE), (L, EDGE), (L, TOP), (-L-1.35, TOP)]
    put = lambda color, pts, o: mat.toward(color, [(x+side*o, y, z) for y, z in pts], (side*99, 0, 9))
    put(shade(METAL, .72), outline, 0)
    a = radians(56)
    u, v = (cos(a), sin(a)), (-sin(a), cos(a))
    step, long = 1.9, 5.2
    for i in range(-20, 24):
        strip = clip(clip(outline, v, (i+1)*step-.035), (-v[0], -v[1]), -i*step-.035)
        if len(strip) < 3:
            continue
        for j in range(-8, 12):
            lo = (j+(i*.37) % 1)*long
            cell = clip(clip(strip, u, lo+long-.035), (-u[0], -u[1]), -lo-.035)
            if len(cell) > 2:
                put(shade(METAL, 1+rng.uniform(-.045, .045)), cell, .03)


def slits(wall, lamps, bay, places):
    """Tall dark windows with a dark sheet below, as on the forecourt side."""
    for k, u in enumerate(places):
        bay.panel(wall, '4b4640', u, 1.05, DECK+.15, 5.4, .03)
        bay.panel(lamps if k % 3 == 1 else wall, '3b4146' if k % 3 != 1 else '6a5a42', u+.06, .93, 5.4, EDGE, .05)


def glazing(wall, lamps, bay, u0, u1, lo, hi, n, lit=0):
    """Dark shop front behind upright bars."""
    bay.panel(wall, DARK, u0, u1-u0, lo, hi, .02)
    if lit:
        bay.panel(lamps, '7a6546', u0+.4, u1-u0-.8, hi-lit, hi-.12, .04)
    for i in range(n+1):
        bay.panel(wall, '5d5147', u0+(u1-u0)*i/n-.06, .12, lo, hi, .1)


def cable_hall(wall, metal, lamps):
    corners = [(-W, -L), (W, -L), (W, L), (-W, L)]
    front, north, back, south = (Bay(a, b) for a, b in zip(corners, corners[1:]+corners[:1]))
    # Long walls: beige sheets below, slanted metal above.
    for bay in (north, back, south):
        bay.panel(wall, '8f8a82', 0, bay.width, -5.5, 0, 0)
        bay.panel(wall, WALL, 0, bay.width, 0, EDGE if bay is not back else TOP, 0)
        bay.panel(wall, 'a59c8f', 0, bay.width, DECK-.25, DECK, .16)
    back.panel(metal, METAL, 0, back.width, EDGE, TOP, .2)
    for u in range(2, 21, 3):
        back.panel(metal, shade(METAL, .75), u, .06, EDGE, TOP, .23)
    slits(wall, lamps, south, (2*L-s-1.05 for s in (1.6, 4.3, 8., 10.4, 13., 16.6)))
    slits(wall, lamps, north, (1.6, 4.3, 8., 10.4, 13., 16.6, 21., 24., 29., 33.))
    glazing(wall, lamps, south, 2*L-14.5, 2*L-1.2, 0, DECK-.35, 11, .5)
    glazing(wall, lamps, back, 5, 17, 0, DECK-.35, 6)
    for side in (-1, 1):
        lozenges(metal, side, 5+side)
        x = side*(W+.35)
        wall.toward(shade(WALL, .6), [(x, -L-.05, EDGE), (x, L, EDGE), (side*W, L, EDGE), (side*W, -L-.05, EDGE)], DOWN)
    # Leaning metal frame round the opening.
    lean = lambda z: -L-.05-(z-EDGE)*1.3/(TOP-EDGE)
    X, a, b, head = W+.35, -9.3, 9.4, 12.7
    for pts in ([(-X, EDGE), (a, EDGE), (a, head), (-X, head)], [(b, EDGE), (X, EDGE), (X, head), (b, head)], [(-X, head), (X, head), (X, TOP), (-X, TOP)]):
        metal.toward(FRAME, [(x, lean(z), z) for x, z in pts], (0, -99, 9))
    metal.toward(shade(FRAME, .6), [(a, lean(head), head), (b, lean(head), head), (b, -L+1, head), (a, -L+1, head)], DOWN)
    for x, s in ((a, 1), (b, -1)):
        metal.toward(shade(FRAME, .75), [(x, lean(EDGE), EDGE), (x, lean(head), head), (x, -L+.6, head), (x, -L+.6, EDGE)], (s*99, 0, 9))
        metal.toward(shade(FRAME, .6), [(-s*X, lean(EDGE), EDGE), (x, lean(EDGE), EDGE), (x, -L+.6, EDGE), (-s*X, -L+.6, EDGE)], DOWN)
    # Beige walls beside the cable opening.
    m0, m1 = W-9.2, W+4.2
    front.panel(wall, '8f8a82', 0, 2*W, -5.5, 0, 0)
    for u0, u1 in ((0, m0), (m1, 2*W)):
        front.panel(wall, WALL, u0, u1-u0, 0, head, 0)
    for z in range(1, 13):
        front.panel(wall, shade(WALL, .84), m1, 2*W-m1, z, z+.05, .02)
    front.panel(wall, '8c8478', m1+1, 3.9, 8.65, 10.85, .05)
    front.panel(wall, BLUE, m1+1.12, 3.66, 8.77, 10.73, .08)
    front.panel(wall, '2c5a7a', m1+2.9, .08, 8.77, 10.73, .1)
    # The dark hall behind: floor, sides, back and ceiling.
    y0, y1, x0, x1 = -L, -L+15, -9.2, 4.2
    wall.toward('77756f', [(x0, y0, DECK), (x1, y0, DECK), (x1, y1, DECK), (x0, y1, DECK)], UP)
    wall.toward('3c3a38', [(x0, y0, head), (x1, y0, head), (x1, y1, head), (x0, y1, head)], DOWN)
    wall.toward('4b4742', [(x0, y1, DECK), (x1, y1, DECK), (x1, y1, head), (x0, y1, head)], (0, -99, 9))
    for x, s in ((x0, 1), (x1, -1)):
        wall.toward([('8d857a'), ('4b4742'), ('45413d'), ('7f776d')], [(x, y0, DECK), (x, y1, DECK), (x, y1, head), (x, y0, head)], (s*99, 0, 9))
        for y in (y0+3, y0+6.5, y0+10):
            wall.toward('2f3336', [(x+s*.04, y, 7.8), (x+s*.04, y+1.6, 7.8), (x+s*.04, y+1.6, 10.6), (x+s*.04, y, 10.6)], (s*99, 0, 9))
    for y in (y0+3, y0+8, y0+13):
        lamps.toward('d9d2bd', [(-7.5, y, head-.05), (2.5, y, head-.05), (2.5, y+.35, head-.05), (-7.5, y+.35, head-.05)], DOWN)
    lamps.toward('8b7a5c', [(x0+1, y1-.06, DECK+.1), (x1-1, y1-.06, DECK+.1), (x1-1, y1-.06, DECK+2.6), (x0+1, y1-.06, DECK+2.6)], (0, -99, 9))
    front.panel(wall, '4a4845', m0, m1-m0, DECK-1.3, DECK, .25)
    front.panel(wall, '9a968d', m0, m1-m0, DECK, DECK+.14, .3)
    glazing(wall, lamps, front, m0, m1, 0, DECK-1.3, 9, .5)
    # Roof: pale sheets, a low edge and the solar field.
    z = TOP-.35
    metal.toward('b9b6ae', [(-X, lean(TOP), z), (X, lean(TOP), z), (X, L, z), (-X, L, z)], UP)
    for x in range(-9, 10, 3):
        metal.toward('a19e96', [(x-.05, lean(TOP), z+.03), (x+.05, lean(TOP), z+.03), (x+.05, L, z+.03), (x-.05, L, z+.03)], UP)
    rim = [(-X+.12, lean(TOP)+.12), (X-.12, lean(TOP)+.12), (X-.12, L), (-X+.12, L)]
    for p, q in zip(rim, rim[1:]+rim[:1]):
        bar(metal, FRAME, 'aab0b2', (*p, z), (*q, z), .24, .4)
    for x in (-9.4, .4):
        for y in (-11., 2.6):
            w, d, h = 8.8, 12.6, z+.35
            metal.toward('b7bcc0', [(x, y, h), (x+w, y, h), (x+w, y+d, h), (x, y+d, h)], UP)
            for i in range(5):
                for j in range(6):
                    u, v = x+.05+i*w/5, y+.05+j*d/6
                    metal.toward('1f2c42' if (i+j) % 2 else '24334b', [(u, v, h+.03), (u+w/5-.1, v, h+.03), (u+w/5-.1, v+d/6-.1, h+.03), (u, v+d/6-.1, h+.03)], UP)
            metal.toward('4a4d50', [(x, y, z), (x+w, y, z), (x+w, y, h), (x, y, h)], (0, -99, 9))


def cabin(metal, lamps, x, y, z):
    """Hanging cabin in dark blue with a wood coloured floor."""
    ring = lambda r, h: [(x-r, y-r, h), (x+r, y-r, h), (x+r, y+r, h), (x-r, y+r, h)]
    levels = [(.72, z, '9a7f55'), (.8, z+.25, '27407c'), (1., z+1.1, '6e8ba0'), (.8, z+2.1, '27407c'), (.72, z+2.25, None)]
    for (r, a, color), (s, b, _) in zip(levels, levels[1:]):
        p, q = ring(r, a), ring(s, b)
        for i in range(4):
            metal.toward(color, [p[i-1], p[i], q[i], q[i-1]], (x+(p[i-1][0]+p[i][0]-2*x)*9, y+(p[i-1][1]+p[i][1]-2*y)*9, z+1))
    metal.toward('d5d7d6', ring(.72, z+2.25), UP)
    metal.toward('5c4a33', ring(.72, z), DOWN)
    for i in range(4):
        p, q = ring(1.02, z+1.1)[i], ring(.8, z+2.1)[i]
        prism(metal, '27407c', p, q, .1, .1)
    prism(metal, STEEL, (x, y, z+2.25), (x, y, z+3.7), .12, .12)


def machinery(metal, lamps):
    """Blue column in front of the opening with its wheel beams and catwalk."""
    cx, cy, h = -2.1, -L-1.9, 9.9
    post(metal, PYLON, cx, cy, [(-2, .55), (h, .5)], 14)
    for y in (cy, cy+4.5, cy+9):
        prism(metal, STEEL, (cx-4.4, y, h), (cx+4.4, y, h), .35, .5)
    for s in (-1, 1):
        x = cx+s*3.9
        prism(metal, 'c3c8c8', (x, cy-1.6, h+.55), (x, cy+11, h+.4), .3, .35)
        prism(metal, '7f868a', (x+s*.75, cy-1.2, h-.35), (x+s*.75, cy+11, h-.35), .7, .08)
        prism(metal, STEEL, (x+s*1.1, cy-1.2, h+.75), (x+s*1.1, cy+11, h+.75), .06, .06)
        for k in range(12):
            y = cy-1.4+k*1.05
            metal.box('33383b', x+s*.28, y, .14, .62, h+.1, h+.66)
        for k in range(6):
            prism(metal, STEEL, (x+s*1.1, cy-1.2+k*2.4, h-.3), (x+s*1.1, cy-1.2+k*2.4, h+.75), .05, .05)
        prism(metal, STEEL, (cx, cy, h-2.2), (x, cy, h), .22, .22)
        prism(metal, STEEL, (cx+s*1.5, cy, h+.5), (cx+s*1.5, cy, h+2.2), .16, .16)
        cabin(metal, lamps, x, cy+(5.4 if s < 0 else 8.6), DECK+.55)
    prism(metal, STEEL, (cx-3.4, cy, h+2.1), (cx+3.4, cy, h+2.1), .16, .16)


def glass_wing(wall, metal, lamps):
    """Lower wing: blue glass to the sea and a deck with artificial grass."""
    rng = Random(9)
    sides = [Bay(a, b) for a, b in zip(WING, WING[1:]+WING[:1])]
    west, south, east, turn, step = sides[:5]
    for bay in (west, south, east, turn, step):
        bay.panel(wall, '8f8a82', 0, bay.width, -6, 0, 0)
        bay.panel(wall, 'cfcac0', 0, bay.width, 0, ROOF+.45, 0)
    for bay in (east,):
        n = round(bay.width/1.9)
        bay.panel(metal, '27587a', 0, bay.width, 4.5, ROOF, .08)
        for i in range(n):
            for j in range(4):
                h = (ROOF-4.5)/4
                bay.panel(metal, shade(BLUE, rng.choice((.86, .94, 1., 1.06, 1.16))), bay.width*i/n+.04, bay.width/n-.08, 4.5+h*j+.04, 4.5+h*(j+1)-.04, .11)
    glazing(wall, lamps, east, 1.5, east.width-1.5, 0, 3.1, 14, .6)
    for bay in (west, south):
        n = round(bay.width/3.2)
        for i in range(n):
            for lo in (1.2, 5.2, 8.8):
                bay.panel(lamps if (i*5+int(lo)) % 7 == 2 else wall, '6a5a42' if (i*5+int(lo)) % 7 == 2 else '39454e', bay.width*(i+.5)/n-.8, 1.6, lo, lo+1.9, .04)
        bay.panel(metal, METAL, 0, bay.width, ROOF-.5, ROOF+.45, .12)
    wall.face('6f8a4c', [(*p, ROOF) for p in WING])
    wall.toward('a58a68', [(-3.5, -30.6, ROOF+.05), (2., -30.6, ROOF+.05), (2.9, -3.6, ROOF+.05), (-3.5, -3.6, ROOF+.05)], UP)
    for bay in sides[:5]:
        a, b = bay.at(0, -.2), bay.at(bay.width, -.2)
        bar(metal, STEEL, 'c9cdcd', (*a[:2], ROOF+1.2), (*b[:2], ROOF+1.2), .08, .08)
        bar(metal, STEEL, 'c9cdcd', (*a[:2], ROOF+.8), (*b[:2], ROOF+.8), .05, .05)
        n = max(1, round(bay.width/2.6))
        for i in range(n):
            p = bay.at(bay.width*i/n, -.2)
            prism(metal, STEEL, (p[0], p[1], ROOF+.4), (p[0], p[1], ROOF+1.2), .07, .07)
    metal.box('b9bcba', -12.5, -12., 5.5, 6.5, ROOF, ROOF+3.1)
    Bay((-9.75, -15.2), (-9.75, -8.8)).panel(wall, '39454e', 1, 4.4, ROOF+.1, ROOF+2.4, .04)


def main():
    mats = wall, metal, lamps = start((.62, .5, .34))
    site = Place(0)
    at(site, mats, 0, 0, 0, BASE)
    glass_wing(wall, metal, lamps)
    site.block(WING, ROOF)
    at(site, mats, radians(120.4), 4.8, 9.56, BASE)
    cable_hall(wall, metal, lamps)
    machinery(metal, lamps)
    site.block(rect(0, 0, 2*W, 2*L), TOP)
    site.block(rect(-2.1, -L-1.9, 1.1, 1.1), 11)
    save('hwaseong-jebudo-cablecar', site, *mats)


if __name__ == '__main__':
    main()

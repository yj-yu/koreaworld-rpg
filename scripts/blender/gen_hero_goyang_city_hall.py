"""Goyang City Hall: old office bar with coloured ribs and the banded council.

Metres, plan points are (x, z), x east and z south. Plans follow public map
outlines. The front of the bar (twelve bays, grey piers, ribbed spandrels in
muted colours, timber band, raked perforated screen, timber pylons) follows a
photograph. Roofs, the banded council with its round green terrace and the
link follow aerial views. Rear walls, heights and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit
from gen_hero_hwaseong_city_hall import oval, pane
from gen_hero_gimpo_city_hall import cells, wall

METAL, SEAM, WHITE, SHADE, GREY, STONE = 'b9bfc0', '9aa1a3', 'dfe0dc', 'c6c8c4', '8d9393', 'a6a49d'
TIMBER, SLAT, BAND, GREEN, DECK, FRAME = '6d523b', '54402f', 'd8d6ce', '5f9377', '6b594b', 'd6dad9'
RIBS = ['a9a07c', 'c3a99b', '94a38a', 'b8a585', '8fa6a0', 'c0b39f', 'a8b096']
WEST, SPLIT, EAST, NORTH, SOUTH = -7.6, 26.1, 49.9, -12.2, 10
BASE, FLOOR, RISE = -5, -.9, 3.6
LOW, HIGH = FLOOR+3*RISE+.9, FLOOR+4*RISE+.9
COUNCIL, FOOT = 21.6, -9


def bay_front(k, b, u, w, f, ribs):
    """One bay of one storey: sashes with a transom, then a ribbed spandrel."""
    lo = FLOOR+f*RISE
    foot, head = (.25, 2.7) if f == 0 else (.75, 2.45)
    n = 4
    for i in range(n):
        pane(k, b, u+i*w/n, w/n, lo+foot, lo+head, .03, .25)
    for i in range(n+1):
        b.panel(k.s, FRAME, min(max(u+i*w/n-.05, u), u+w-.1), .1, lo+foot, lo+head, .08)
    for h in (foot, foot+(head-foot)*.62, head-.08):
        b.panel(k.s, FRAME, u, w, lo+h, lo+h+.08, .07)
    b.ledge(k.s, SEAM, u, w, lo+foot-.12, lo+foot, .22)
    if not ribs:
        b.panel(k.s, METAL, u, w, lo+head, lo+RISE+.55, .025)
    else:
        tone = k.rng.choice(RIBS)
        dark = ''.join('%02x' % int(int(tone[i:i+2], 16)*.78) for i in (0, 2, 4))
        b.panel(k.s, tone, u, w, lo+head, lo+RISE+.63, .1)
        for i in range(9):
            b.panel(k.s, dark, u+.2+i*w/9, .13, lo+head, lo+RISE+.63, .115)


def office_bar(k):
    low = [(SPLIT, NORTH), (EAST, NORTH), (EAST, SOUTH), (SPLIT, SOUTH)]
    high = [(WEST, NORTH), (SPLIT, NORTH), (SPLIT, SOUTH), (WEST, SOUTH)]
    for pts, hi, floors in ((low, LOW, 3), (high, HIGH, 4)):
        for b in wall(k, pts, BASE, hi, METAL, 'b7babb' if floors == 3 else DECK, .25):
            south, north = b.out.y < -.9, b.out.y > .9
            if not (south or north):
                if b.width > 15 and (b.out.x > 0) == (floors == 3):
                    for f in range(floors):
                        for i in range(4):
                            a, lo = 2+i*5.2, FLOOR+f*RISE+1
                            cells(k, b, METAL, a-1.6, a+3.6, 1, 1, lo-1, RISE)
                            pane(k, b, a, 1.9, lo, lo+1.5, .03)
                            b.ledge(k.s, WHITE, a-.12, 2.14, lo-.14, lo, .15)
                    b.panel(k.s, METAL, 0, b.width, hi-1, hi, .012)
                continue
            n = 5 if floors == 3 else 7
            du = b.width/n
            cells(k, b, METAL, 0, b.width, n, floors, FLOOR, RISE, hi)
            for f in range(floors):
                for i in range(n):
                    bay_front(k, b, i*du+.36, du-.72, f, south and f < floors-1)
            for i in range(n+1):
                a = min(max(i*du-.36, 0), b.width-.72)
                b.ledge(k.s, METAL, a, .72, BASE, hi-.3, .42)
                for f in range(1, floors*2):
                    b.panel(k.s, SEAM, a, .72, FLOOR+f*RISE/2, FLOOR+f*RISE/2+.04, .43)
            b.panel(k.s, STONE, 0, b.width, BASE, FLOOR+.2, .1)
    # Timber band across the taller part, wrapped round its west end.
    b = k.edge((WEST-1.3, SOUTH), (SPLIT, SOUTH))
    lo, hi = FLOOR+2*RISE+2.5, FLOOR+3*RISE+.7
    b.ledge(k.s, TIMBER, 0, b.width, lo, hi, .75)
    for i in range(1, 7):
        b.panel(k.s, SLAT, 0, b.width, lo+i*(hi-lo)/7, lo+i*(hi-lo)/7+.04, .765)
    for x0, x1 in ((WEST-2.6, WEST+.2), (EAST-.2, EAST+3)):
        for f in k.mass(k.s, TIMBER, [(x0, SOUTH-3.4), (x1, SOUTH-3.4), (x1, SOUTH+.4), (x0, SOUTH+.4)], BASE, LOW-.4 if x0 > 0 else hi):
            for i in range(1, int(f.width/.45)):
                f.panel(k.s, SLAT, i*.45, .05, FLOOR-.6, LOW-.4 if x0 > 0 else hi, .015)
        k.mass(k.s, SLAT, [(x0-.15, SOUTH-3.55), (x1+.15, SOUTH-3.55), (x1+.15, SOUTH+.55), (x0-.15, SOUTH+.55)], (LOW if x0 > 0 else hi+.4)-.4, (LOW if x0 > 0 else hi+.4)-.15)


def screens(k):
    """Raked perforated screen over the west part and pickets on the east."""
    z = -(SOUTH-.6)
    x0, x1, h0, h1 = WEST+.4, SPLIT-.2, HIGH+.8, HIGH+3.9
    n = 14
    at = lambda i: (x0+(x1-x0)*i/n, h0+(h1-h0)*i/n)
    for i in range(n):
        (a, p), (b, q) = at(i), at(i+1)
        k.s.face('cdd2d2', [(a, z, HIGH), (b, z, HIGH), (b, z, q), (a, z, p)])
        k.s.face('a4abac', [(b, z+.12, HIGH), (a, z+.12, HIGH), (a, z+.12, p), (b, z+.12, q)])
        k.s.face(SEAM, [(a, z, p), (b, z, q), (b, z+.12, q), (a, z+.12, p)])
        k.s.face(SEAM, [(a, z-.02, HIGH+.7), (a+.07, z-.02, HIGH+.7), (a+.07, z-.02, p), (a, z-.02, p)])
        for r in range(1, int((q-HIGH-.8)/.42)+1):
            for j in range(3):
                u, h = a+.35+j*.75, HIGH+.75+r*.42
                k.g.face('6f7a7e', [(u, z-.02, h), (u+.34, z-.02, h), (u+.34, z-.02, h+.14), (u, z-.02, h+.14)])
        if i % 3 == 1:
            k.mass(k.s, GREY, [(a, SOUTH-3), (a+.12, SOUTH-3), (a+.12, SOUTH-.7), (a, SOUTH-.7)], HIGH+.8, HIGH+.95)
            k.mass(k.s, GREY, [(a, SOUTH-3), (a+.12, SOUTH-3), (a+.12, SOUTH-2.9), (a, SOUTH-2.9)], HIGH, HIGH+.95)
    b = k.edge((SPLIT+.2, SOUTH-.4), (EAST, SOUTH-.4))
    for i in range(34):
        u = i*b.width/34
        b.panel(k.s, 'c5caca', u, .07, LOW+.7, LOW+1.1+.75*i/34, .1)
        k.edge((EAST-u, SOUTH-.44), (EAST-u-.1, SOUTH-.44)).panel(k.s, SEAM, 0, .07, LOW+.7, LOW+1.85-.75*i/34, 0)
    b.ledge(k.s, SEAM, 0, b.width, LOW+1.05, LOW+1.13, .12)


def bar_roof(k):
    # Penthouse, tank and masts on the taller part.
    for b in wall(k, [(12.6, NORTH+.3), (SPLIT+3, NORTH+.3), (SPLIT+3, -.6), (12.6, -.6)], LOW-.2, HIGH+3.4, WHITE, 'd9dad6', .15):
        for i in range(max(1, int(b.width/4))):
            if b.out.y > .9 or b.out.x > .9:
                continue
            pane(k, b, 1.2+i*4, 1.8, HIGH+1.1, HIGH+2.3, .03, .1)
    k.mass(k.s, GREY, [(20.4, -10), (23, -10), (23, -5.6), (20.4, -5.6)], HIGH+3.4, HIGH+4.5)
    k.mass(k.s, '8fa79b', [(13, -.5), (25.6, -.5), (25.6, 2.6), (13, 2.6)], HIGH, HIGH+.5)
    k.mass(k.s, WHITE, oval(9, -8.8, 2.5, 2.5, 18), HIGH, HIGH+2.9)
    k.mass(k.s, 'cfd1cd', oval(9, -8.8, 1.5, 1.5, 14), HIGH+2.9, HIGH+3.3)
    k.mass(k.s, '8a7461', [(-1.5, -8), (4.6, -8), (4.6, -7.4), (-1.5, -7.4)], HIGH, HIGH+.45)
    k.mass(k.s, 'c3c6c4', [(WEST+.5, -11.6), (-2.6, -11.6), (-2.6, -1.4), (WEST+.5, -1.4)], HIGH, HIGH+2.2)
    k.mass(k.s, WHITE, [(WEST+.4, -1.4), (-2.4, -1.4), (-2.4, -1.1), (WEST+.4, -1.1)], HIGH, HIGH+2.7)
    for x, h in ((15, 23.2), (17.6, 23.2), (20.2, 23.2)):
        k.mass(k.s, 'e3e5e4', oval(x, 4.6, .07, .07, 6), HIGH, h)
    for dx, dz in ((0, 0), (.7, 0), (.35, .6)):
        k.mass(k.s, 'b9705a', oval(22.6+dx, 1.4+dz, .05, .05, 5), HIGH, 25.4)
    for i in range(9):
        h = HIGH+1+i
        k.mass(k.s, 'd9dad6' if i % 2 else 'b9705a', [(22.6, 1.4), (23.3, 1.4), (22.95, 2)], h, h+.07)
    for i in range(6):
        k.mass(k.s, 'cdd1cf', [(30+i*1.7, -9), (31.2+i*1.7, -9), (31.2+i*1.7, -8), (30+i*1.7, -8)], LOW, LOW+1.1)
    for x in (34, 41.6):
        k.mass(k.s, SEAM, [(x, NORTH+.5), (x+.08, NORTH+.5), (x+.08, SOUTH-.6), (x, SOUTH-.6)], LOW+.03, LOW+.1)


def entrance(k):
    x0, x1 = 12.2, 25.4
    k.mass(k.s, METAL, [(x0, SOUTH), (x1, SOUTH), (x1, SOUTH+4.6), (x0, SOUTH+4.6)], 2.35, 3.5)
    b = k.edge((x0, SOUTH+4.6), (x1, SOUTH+4.6))
    b.panel(k.s, '8d6548', .15, b.width-.3, 2.5, 3.35, .04)
    for h in (2.4, 3.42):
        b.panel(k.s, '5b4230', 0, b.width, h, h+.07, .06)
    for i in range(4):
        k.mass(k.l, 'f0e4c8', [(x0+1+i*3.2, SOUTH+2), (x0+2.4+i*3.2, SOUTH+2), (x0+2.4+i*3.2, SOUTH+2.6), (x0+1+i*3.2, SOUTH+2.6)], 2.28, 2.37)
    for x in (x0+.5, 18.4, x1-1.1):
        k.mass(k.s, '6b5a50', [(x, SOUTH+3.5), (x+.6, SOUTH+3.5), (x+.6, SOUTH+4.1), (x, SOUTH+4.1)], BASE, 2.35)
    for i in range(4):
        d = i*.38
        k.mass(k.s, 'b7b4ab', [(x0-d, SOUTH), (x1+d, SOUTH), (x1+d, SOUTH+4.7+d), (x0-d, SOUTH+4.7+d)], BASE, FLOOR+.14-i*.15)
    b = k.edge((x0+1, SOUTH+.5), (x1-1, SOUTH+.5))
    k.mass(k.g, '32393b', [(x0+1, SOUTH-.2), (x1-1, SOUTH-.2), (x1-1, SOUTH+.48), (x0+1, SOUTH+.48)], BASE, 2.35)
    n = 6
    for i in range(n):
        w = b.width/n
        b.panel(k.l, 'a89f88', i*w+.08, w-.16, FLOOR+.2, 1.5, .03)
        for a in (i*w, i*w+w/2-.04):
            b.ledge(k.s, FRAME, a, .08, FLOOR+.15, 2.35, .1)
    b.ledge(k.s, FRAME, 0, b.width, 1.5, 1.62, .12)


def ribbons(k, pts, lo, hi, floors, rise, first, roof, lit=.25):
    """Deep pale floor bands with dark ribbon windows between them."""
    for b in wall(k, pts, FOOT, hi, BAND, roof, .5):
        n = max(1, round(b.width/2.6))
        for f in range(floors):
            h = first+f*rise
            if b.width > 2:
                for i in range(n):
                    pane(k, b, i*b.width/n, b.width/n, h+1.05, h+2.7, .04, lit)
                    b.panel(k.s, SEAM, i*b.width/n, .08, h+1.05, h+2.7, .07)
            b.ledge(k.s, BAND, 0, b.width, h+2.7, min(h+rise+.86, hi-.3), .5)
            b.panel(k.s, SHADE, 0, b.width, h+2.7, h+2.82, .515)
            b.ledge(k.s, SHADE, 0, b.width, h+.86, h+1.05, .5)
        b.ledge(k.s, 'bdbab1', 0, b.width, FOOT, first+.86, .5)


def council(k):
    tower = [(-32, -4), (-23, 4), (-30.5, 13.4), (-16.5, 24.1), (-25.7, 36.8), (-47.9, 19.2), (-47.7, 16.2)]
    ribbons(k, tower, FOOT, COUNCIL, 7, 3.6, -4.2, 'b9bdba')
    # Rounded lower end toward the car park, planted on top.
    end = [(-16.5, 24.1), (-10.8, 28.4)]+[(-16.8+6.9*cos(a), 34.4+6.9*sin(a)) for a in [(-20+i*17)*pi/180 for i in range(9)]]+[(-25.7, 36.8)]
    ribbons(k, end, FOOT, 9.6, 3, 3.6, -1.2, GREEN, .3)
    k.mass(k.s, '6f8f62', [(-17.6, 26.4), (-12.6, 30.4), (-12, 34), (-14.6, 38.2), (-18.6, 38.6), (-22.8, 35)], 9.6, 9.95)
    # Link to the office bar.
    ribbons(k, [(-32, -4), (-23.8, -14.6), (-7.6, -15), (-7.4, -4.5), (-16.7, -4.3), (-23, 4)], FOOT, 16.4, 4, 3.6, .9, 'c3c6c4')
    wall(k, [(-30.4, -4.2), (-22.2, 3), (-22.9, 3.9), (-31.2, -3.3)], COUNCIL-1, COUNCIL+2.8, WHITE, WHITE, .1)
    # Roof: machine room, planted stripe, light grey deck and tanks.
    for pts, h, tone in (([(-35, 3), (-27.4, 9.2), (-31, 13.8), (-38.6, 7.6)], 3.2, 'd5d7d3'), ([(-33.4, 17.6), (-23.2, 25.6), (-28.4, 32.4), (-38.6, 24.4)], .8, '9ba596'), ([(-45, 16.4), (-40.6, 11), (-37.2, 13.8), (-41.6, 19.2)], 1.6, 'dcdcd6')):
        for b in k.mass(k.s, tone, pts, COUNCIL, COUNCIL+h):
            if h > 3:
                for i in range(int(b.width/3)):
                    b.panel(k.g, '4a5458', .8+i*3, 1.6, COUNCIL+1.2, COUNCIL+2.4, .03)
    for x, z in ((-33, 1.4), (-30, 3.8)):
        k.mass(k.s, 'eceeeb', oval(x, z, 1.25, 1.25, 14), COUNCIL, COUNCIL+2.2)
    for i in range(5):
        x, z = -36.4+i*2.3, 23.4+i*1.8
        k.mass(k.s, 'b6bfb3', [(x, z), (x+4.6, z-6.1), (x+4.75, z-5.98), (x+.15, z+.12)], COUNCIL+.8, COUNCIL+.9)
    # Lift block in the court with a green roof.
    for b in wall(k, [(-21.6, 15.2), (-15.4, 20), (-11.6, 15.2), (-17.8, 10.4)], FOOT, 10.4, 'dcd9cf', GREEN, .15):
        for f in range(3):
            lo = FLOOR+f*3.5
            cells(k, b, 'dcd9cf', 0, b.width, 1, 1, lo, 3.5)
            pane(k, b, b.width/2-.7, 1.4, lo+1.1, lo+2.6, .03)
            b.ledge(k.s, SHADE, b.width/2-.85, 1.7, lo+.95, lo+1.1, .16)
        b.panel(k.s, 'dcd9cf', 0, b.width, FLOOR+10.5, 10.4, .012)


if __name__ == '__main__':
    k = Kit('City hall', 1983, (.76, .6, .38))
    office_bar(k)
    screens(k)
    bar_roof(k)
    entrance(k)
    council(k)
    k.save('goyang-city-hall')

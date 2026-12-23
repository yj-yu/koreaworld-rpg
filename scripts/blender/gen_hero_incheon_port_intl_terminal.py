"""Incheon Port International Passenger Terminal, Songdo.

Metres, plan points (x, z) with x east and z south, so Blender y = -z. Long
white roof ribbons run side by side along the quay and split at the north
end around a roof garden. Their plan, the bus loop and the striped car park
cover follow the satellite picture. Heights, the rise and fall of each
ribbon, glazing, doors and lighting are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_national_maritime_museum import (CHALK, DARK, GREY, INK, PALE, WHITE, Site,
                                                        inset, lerp, spline)

BASE, DECK = -3, 8
CREAM, SAND = 'dedcd3', 'c9c4b6'


def pic(x0, z0, scale, dx=0, dz=0):
    return lambda pts: [((x-600)/scale+x0+dx, (z-600)/scale+z0+dz) for x, z in pts]


# Three overlapping views, moved so that the origin is the middle of the site.
ALL = pic(-75, -5, 2.143)
N, S = pic(4.6, -82.9, 5.455), pic(-57.3, 83.9, 5.455)
HI, LO = (-4, -4), (-2.5, -2.5)      # tall roofs lean south-east in the picture


def move(pts, d):
    return [(x+d[0], z+d[1]) for x, z in pts]


def even(pts, n):
    """Resample a line to n equal parts."""
    seg = [hypot(b[0]-a[0], b[1]-a[1]) for a, b in zip(pts, pts[1:])]
    total, out, i, run = sum(seg), [], 0, 0
    for k in range(n+1):
        t = total*k/n
        while i < len(seg)-1 and run+seg[i] < t:
            run += seg[i]
            i += 1
        out.append(lerp(pts[i], pts[i+1], min(1, (t-run)/seg[i])))
    return out


# North to south, west edge and east edge of every ribbon.
MAIN = (move(ALL([(1012, 246)])+N([(1100, 180), (950, 268), (800, 360), (700, 420), (640, 490), (590, 560), (550, 640),
                                   (520, 720), (430, 880), (350, 1000)])+S([(740, 0), (640, 160), (560, 280),
                                   (490, 420), (440, 520), (400, 585)]), HI),
        move(ALL([(1026, 308)])+N([(1040, 410), (915, 495), (800, 565), (740, 625), (705, 690), (690, 725), (640, 870),
                                   (540, 1020)])+S([(925, 0), (800, 180), (700, 330), (630, 480), (565, 610),
                                   (530, 690)]), HI))
MID = (move(N([(690, 725), (640, 870), (540, 1020)])+S([(925, 0), (800, 180), (700, 330), (630, 480), (565, 610)]), HI),
       move(N([(765, 755), (700, 870), (600, 1040)])+S([(980, 0), (870, 180), (760, 380), (700, 520), (688, 600)]), LO))
CITY = (move(N([(1135, 475), (1055, 560), (850, 675), (800, 700), (770, 765), (700, 900), (620, 1060)])
             + S([(1040, 0), (900, 240), (780, 420), (700, 540), (675, 610), (620, 735)]), LO),
        move(ALL([(1022, 420)])+N([(1200, 605), (1080, 680), (960, 755), (915, 790), (890, 835), (870, 920)])
             + S([(1180, 60), (1080, 270), (985, 430), (900, 545), (850, 650), (748, 782)]), LO))
QUAY = N([(530, 640), (440, 720), (390, 775), (330, 850), (240, 950), (160, 1060)])+S([(470, 250), (385, 400),
                                                                                      (345, 480), (300, 600), (250, 708)])
PLINTH = [(x-75, z-5) for x, z in [
    (-4, -3.8), (-65.2, 110.1), (-41.7, 122.9), (-19, 134), (20, 134), (33.2, 117.8), (53.6, 111.6), (62.1, 102.1),
    (110.6, 11.7), (130, -24.3), (119.4, -39), (127.6, -52.1), (189.8, -90), (167.2, -110.9), (150, -100.7),
    (146.6, -118.8), (189, -146.6), (180.8, -174.8), (89.3, -122.5), (69.1, -106.1), (54.4, -82.3), (43, -88.3)]]


def wave(n, lo, hi, turns, phase):
    return [lo+(hi-lo)*(.5+.5*cos(2*pi*turns*i/n+phase)) for i in range(n+1)]


def ribbon(k, edges, n, high, floor, step=4.6, rows=3, walls=(True, True), lit=.17, band=1.5):
    """Undulating roof with folded white rims over a set back glass wall."""
    w, e = (even(p, n) for p in edges)
    top = list(high)
    # Roof with a slight ridge, seams follow the panels of the picture.
    mid = [lerp(a, b, .5) for a, b in zip(w, e)]
    crown = [h+.7 for h in top]
    for i in range(n):
        c = [CREAM, 'd9d7cd', 'e2e0d8', 'd5d3c9'][(i*7) % 4]
        s = t = slice(i, i+2)
        k.strip(k.s, c, c, w[s], top[t], mid[s], crown[t])
        k.strip(k.s, c, c, mid[s], crown[t], e[s], top[t])
    for line, hs, on in ((w, top, walls[0]), (e[::-1], top[::-1], walls[1])):
        ds = [h-band for h in hs]
        rim = inset(line, -.25)
        k.strip(k.s, WHITE, WHITE, rim, ds, rim, [h+.35 for h in hs])
        k.strip(k.s, WHITE, WHITE, rim, [h+.35 for h in hs], inset(line, .5), [h+.35 for h in hs])
        back = inset(line, 1.7)
        k.strip(k.s, GREY, PALE, back, ds, rim, ds)
        if not on:
            k.strip(k.s, PALE, WHITE, back, floor, back, ds)
            continue
        k.strip(k.l, 'e3d2aa', 'e3d2aa', back, [d-.35 for d in ds], back, [d-.05 for d in ds],
                skip=lambda i: i % 2)
        for i in range(n):
            b = k.edge(back[i], back[i+1])
            hi = min(ds[i], ds[i+1])-.4
            m = max(1, round(b.width/step))
            k.glazing(b, 0, b.width, floor, hi, m, rows, lit, w=.18)
            b.panel(k.s, WHITE, 0, b.width, hi, hi+.06, .02)
            # The strip between the straight glass and the waved rim.
            k.s.face(WHITE, [b.at(0, hi), b.at(b.width, hi), b.at(b.width, ds[i+1]), b.at(0, ds[i])])
            b.ledge(k.s, WHITE, b.width/2-.3, .6, floor, hi, .9)
    # Folded ends: a deep white frame around glass.
    for a, b, h in ((e[0], w[0], top[0]), (w[-1], e[-1], top[-1])):
        f = k.edge(a, b)
        f.panel(k.s, WHITE, 0, f.width, h-band, h+.35, .05)
        k.s.face(WHITE, [f.at(0, h+.34, .05), f.at(f.width, h+.34, .05), f.at(f.width/2, h+.75, .05)])
        for u in (0, f.width-1.1):
            f.ledge(k.s, WHITE, u, 1.1, floor, h, .5)
        f.ledge(k.s, WHITE, 0, f.width, h-1.1, h+.35, 1.4)
        k.glazing(f, 1.1, f.width-1.1, floor, h-band, max(3, round((f.width-2)/3)), 4, .4, depth=-.3, w=.2)
    return w, e


def plinth(k):
    """Ground floor with baggage halls, service doors and the public front."""
    for b in k.mass(k.s, CHALK, PLINTH, BASE, DECK):
        city = b.out.x > .6 and b.width > 20
        n = max(1, round(b.width/6))
        du = b.width/n
        for i in range(n):
            u = i*du
            if city:
                k.glazing(b, u+.4, u+du-.4, .2, 5.4, 3, 2, .5, w=.12)
                b.ledge(k.s, WHITE, u-.3 if i else 0, .6, 0, 7, .6)
            elif b.width > 9:
                kind = (i*5) % 3
                if kind == 1:
                    b.panel(k.s, '7f898d', u+.8, du-1.6, .1, 4.6, .05)
                    for h in (1.2, 2.3, 3.4):
                        b.panel(k.s, '6c767b', u+.8, du-1.6, h, h+.1, .08)
                else:
                    k.glazing(b, u+.8, u+du-.8, 3.2, 5.6, 3, 1, .3, depth=.05)
        b.ledge(k.s, WHITE, 0, b.width, 7, DECK+1, .4)
        b.panel(k.s, DARK, 0, b.width, 6.6, 7, .06)
        if city:
            b.ledge(k.s, WHITE, 0, b.width, 5.7, 6.2, 3.4)
            b.panel(k.l, 'e3d2aa', .5, b.width-1, 5.76, 5.95, 3.44)
    k.flat(k.s, SAND, PLINTH, DECK+.02)


def quay(k):
    """Curved terrace over the quay road and its ribbed blue canopy."""
    line = spline(QUAY, 2)
    west = MAIN[0][8:]
    n = len(line)-1
    inner = even(west, n)
    k.strip(k.s, 'b5a68b', 'b5a68b', line, 13.4, inner, 13.4)
    for i in range(n):
        b = k.edge(line[i], line[i+1])
        k.glazing(b, 0, b.width, DECK, 12.2, max(1, round(b.width/2.6)), 1, .35, w=.14)
        b.ledge(k.s, WHITE, 0, b.width, 12.2, 14.5, .7)
        b.panel(k.l, 'e3d2aa', 0, b.width/2, 12, 12.18, .04)
    end = k.edge(QUAY[-1], west[-1])
    end.panel(k.s, WHITE, 0, end.width, DECK, 14.5)
    k.glazing(end, 1, end.width-1, DECK+.6, 12.4, 7, 1, .4, depth=.05)
    for i in range(2, n-2, 3):
        c = lerp(line[i], inner[i], .45)
        r = 1.6+.5*(i % 2)
        k.mass(k.s, '5f7048', [(c[0]+r*2*cos(a*pi/3+1), c[1]+r*2.4*sin(a*pi/3+1)) for a in range(6)], 13.3, 13.7)
    # Ribs of the canopy at first floor level toward the ships.
    b = PLINTH[21]
    p, q = (PLINTH[1][0]+8, PLINTH[1][1]-15), (b[0]-1, b[1]+2)
    e = k.edge(q, p)
    for i in range(54):
        e.ledge(k.s, '9fb0bd' if i % 2 else 'b4c2cc', 2+i*e.width*.98/54, 1.5, 6.6, 6.9, 5.6)
    e.ledge(k.s, WHITE, 0, e.width, 7, 7.6, 1)
    for i in range(1, 13):
        x, y, _ = e.at(i*e.width/13, 0, 5.2)
        k.box(k.s, PALE, x-.25, x+.25, -y-.25, -y+.25, BASE, 6.7, False)


def garden(k):
    """Roof garden in the fork of the ribbons."""
    west = [p for p in N([(1040, 410), (915, 495), (800, 565), (740, 625), (705, 690), (690, 725)])]
    ring = west + N([(765, 755), (800, 700), (850, 675), (1055, 560)])
    ring = move(ring, LO)
    k.mass(k.s, 'b09a7a', ring, DECK, 15)
    w = k.edge(ring[-1], ring[0])
    k.glazing(w, .5, w.width-.5, DECK, 13.6, 6, 2, .4, depth=.05)
    k.rail(w, 0, w.width, 15, 3)
    bed = move(N([(730, 665), (750, 620), (790, 590), (835, 575), (850, 595), (835, 630), (790, 655)]), LO)
    k.mass(k.s, '7e5a48', bed, 15, 15.35)
    k.mass(k.s, '66804c', move(N([(700, 715), (735, 700), (795, 690), (760, 750)]), LO), 15, 15.3)
    k.mass(k.s, '857a68', move(N([(975, 460), (1030, 425), (1050, 558), (972, 588)]), LO), 15, 18.6)
    for x, z in ((900, 570), (935, 525), (953, 560)):
        (a, b), = move(N([(x, z)]), LO)
        k.box(k.s, '5e4a3a', a-1.2, a+1.2, b-.8, b+.8, 15, 15.6)


def ramp(k):
    """Bus road: climbs from the north, runs along the city front, loops south."""
    line = spline(ALL([(1112, 548), (1080, 505), (1030, 483), (975, 487), (930, 506), (900, 535), (882, 580),
                       (862, 640), (830, 712), (800, 775), (768, 835), (735, 905), (705, 965), (668, 1002),
                       (622, 1018), (580, 1000), (553, 955), (556, 910), (590, 876), (640, 855), (690, 842)]), 3)
    n = len(line)-1
    h = [min(DECK, max(.25, i/17*DECK)) for i in range(n+1)]
    w = 4.4
    a, b = inset(line, w), inset(line, -w)
    k.strip(k.s, '85868a', '8c8d90', b, h, a, h)
    lo = [v-1.1 for v in h]
    k.strip(k.s, GREY, GREY, a, lo, b, lo)
    for p, q in ((a[::-1], inset(a, -.35)[::-1]), (b, inset(b, .35))):
        t = h[::-1] if p is not b else h
        k.strip(k.s, PALE, WHITE, p, [v-1.1 for v in t], p, [v+1 for v in t])
        k.strip(k.s, WHITE, WHITE, p, [v+1 for v in t], q, [v+1 for v in t])
        k.strip(k.s, PALE, PALE, q[::-1], t[::-1], q[::-1], [v+1 for v in t[::-1]])
    for i in range(12, n-3, 3):
        x, z = line[i]
        k.box(k.s, 'a9aaa8', x-.8, x+.8, z-.8, z+.8, BASE, h[i]-1, False)
    for i in range(4, n, 6):
        x, z = inset(line, w-.15)[i]
        k.box(k.s, GREY, x-.08, x+.08, z-.08, z+.08, h[i]+1, h[i]+8)
        k.box(k.l, 'efe3c4', x-.6, x+.6, z-.18, z+.18, h[i]+7.9, h[i]+8.05)
    return a, b, h


def cover(k):
    """White slatted cover above the parking inside the loop."""
    left = even(S([(690, 800), (560, 840), (470, 885), (430, 940), (415, 1000), (425, 1050), (460, 1105), (515, 1140)]), 40)
    # Slats run parallel, cut by the straight east edge and the curved west edge.
    a, b = S([(702, 795), (520, 1142)])
    ax, az = b[0]-a[0], b[1]-a[1]
    for i in range(1, 20):
        t = i/20
        e = (a[0]+ax*t, a[1]+az*t)
        d = (-.9, -.38)      # slat direction toward the west-north-west
        best = min(left, key=lambda v: abs((v[0]-e[0])*d[1]-(v[1]-e[1])*d[0]) + (0 if v[0] < e[0]-1 else 99))
        L = max(1.5, hypot(best[0]-e[0], best[1]-e[1]))
        s = hypot(*d)
        f = (e[0]+d[0]/s*L, e[1]+d[1]/s*L)
        px, pz = ax/hypot(ax, az)*.72, az/hypot(ax, az)*.72
        k.mass(k.s, WHITE, [(e[0]-px, e[1]-pz), (e[0]+px, e[1]+pz), (f[0]+px, f[1]+pz), (f[0]-px, f[1]-pz)], 5.4, 5.75)
    for t in (.05, .35, .65, .95):
        x, z = a[0]+ax*t, a[1]+az*t
        k.box(k.s, PALE, x-.25, x+.25, z-.25, z+.25, BASE, 5.4, False)
    k.mass(k.s, PALE, [a, b, (b[0]+.5, b[1]), (a[0]+.5, a[1])], 5, 5.45)


if __name__ == '__main__':
    k = Site('Port terminal', 2020, (.75, .62, .42))
    plinth(k)
    quay(k)
    ribbon(k, MAIN, 34, wave(34, 27.5, 35, 2.1, .2), DECK, rows=4)
    ribbon(k, MID, 18, wave(18, 21.5, 25.5, 1.2, 2.4), DECK, rows=3, walls=(False, True))
    ribbon(k, CITY, 32, wave(32, 21, 27, 2.1, 1.1), DECK, rows=3)
    # Lifted entrance roof on the south deck and the wedge on the city side.
    c = move(S([(530, 652), (676, 686), (702, 602), (572, 596)]), LO)
    k.mass(k.s, CREAM, c, 27.3, 28.2)
    k.mass(k.g, '4d626c', [lerp(p, (sum(v[0] for v in c)/4, sum(v[1] for v in c)/4), .12) for p in c], DECK, 27.3)
    v = move(S([(885, 402), (962, 412), (985, 440), (928, 578), (845, 486)]), LO)
    k.mass(k.s, 'cfccc1', v, 20, 28.4)
    garden(k)
    ramp(k)
    cover(k)
    k.save('incheon-port-intl-terminal')

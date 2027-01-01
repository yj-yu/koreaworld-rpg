"""Motgol market, Suwon: one bent, narrow food lane under a vaulted roof.

Run node scripts/regional-landmarks/build-bespoke.mjs suwon-motgol-market.
The lane follows the mapped footway from the car park tower to Paldalmun-ro
and drops about three metres. The shops themselves stay as map buildings.
The roof follows a satellite picture: a closed barrel of dark ribbed steel,
about five metres wide. Its height, bays, gates and stalls are estimates.
"""
from bisect import bisect_right
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_market_port_kit import At, Finish, export, grid, shade, start, text

# Metres east and south of the centre, from the upper gate to the lower one.
LANE = [(-40.4, -46.05), (-9, -6.4), (5.2, 18), (13.7, 30.3), (37.3, 55.1), (41.2, 59.4), (43, 65)]
GROUND = [[-.7, .6, 1, 1, 1.2, 2.9, 5.6], [-.1, .9, 1, 1, 1.1, 1.8, 4.2], [-.5, .9, 1, .6, .6, 1.3, 2.8],
          [-.2, .6, .7, 0, -.2, .3, 1.8], [-.1, .1, 0, -.6, -1, -.7, .7], [-.3, .5, .2, -.6, -1.3, -1.8, -.5],
          [0, .9, .9, -.4, -1.7, -2, -2]]
WHITE, STEEL, SHEET = 'd9dcda', '8d9698', '7f8380'
SIGNS = ['2f6f4e', 'b2543a', 'c59a35', '3c6590', 'e4e0d2', '7d4a5f', '4f7d78', 'c97b3d']
PRODUCE = ['6d8f3c', 'b5452f', 'd08a35', 'd9c15a', '8a5a34', 'e3dccb', '4c6b34', 'a9382d', 'c7a07a']
rng = Random(88)

pts = [(x, -z) for x, z in LANE]
legs = [hypot(b[0]-a[0], b[1]-a[1]) for a, b in zip(pts, pts[1:])]
marks = [sum(legs[:i]) for i in range(len(pts))]
TOTAL = marks[-1]


def heading(s):
    """Direction of the lane, turning over two metres at each bend."""
    k = min(len(legs)-1, max(0, bisect_right(marks, s)-1))

    def d(i):
        a, b = pts[i], pts[i+1]
        return atan2(b[1]-a[1], b[0]-a[0])
    for j, side in ((k, -1), (k+1, 1)):
        if 0 < j < len(legs) and abs(s-marks[j]) < 2:
            t = (s-marks[j]+2)/4
            return d(j-1)*(1-t)+d(j)*t
    return d(k)


def at(s, off=0):
    """Point on the ground, off metres to the left (north-east) of the lane."""
    k = min(len(legs)-1, max(0, bisect_right(marks, s)-1))
    a, b, t = pts[k], pts[k+1], (s-marks[k])/legs[k]
    h = heading(s)
    x, y = a[0]+(b[0]-a[0])*t-sin(h)*off, a[1]+(b[1]-a[1])*t+cos(h)*off
    return x, y, floor(s)


def floor(s):
    k = min(len(legs)-1, max(0, bisect_right(marks, s)-1))
    a, b, t = pts[k], pts[k+1], (s-marks[k])/legs[k]
    return grid(GROUND, 20, a[0]+(b[0]-a[0])*t, -a[1]-(b[1]-a[1])*t)


# Free width beside the lane, measured from the map every four metres: right, left.
FREE = [(7, 8), (6.8, 2), (6.6, 1.4), (6.6, .6), (6.4, 4.4), (8, 4.2), (4.4, 3.6), (4.2, 3.6), (4.2, 2.2), (2.8, 2.2), (2.8, 2.2), (2.6, 2.4),
        (3, 2.4), (3.4, 8), (3.2, 2.2), (3, 2.2), (4, 2), (4.2, 8), (4.4, 1.6), (4, 1.8), (3.4, 2.2), (3.4, 2.2), (3.2, 3.2), (3, 2.4), (2, 3.4),
        (2.2, 2.2), (2.4, 8), (2.4, 8), (2.6, 8), (2.6, 8), (3.2, 8), (4.2, 8), (2.6, 8), (2.6, 8), (2.4, 4.8)]


def free(s, side):
    k = min(len(FREE)-1, max(0, round(s/4)))
    return min(FREE[i][0 if side < 0 else 1] for i in range(max(0, k-(s < k*4)), min(len(FREE), k+1+(s > k*4))))


LEFT, RIGHT, EAVE, CROWN = 2.5, -3.1, 5.3, 7.5
MID, HALF = (LEFT+RIGHT)/2, (LEFT-RIGHT)/2


def section(n=6, r=0.0):
    return [(MID+(HALF+r)*cos(pi*i/n), EAVE+(CROWN-EAVE+r)*sin(pi*i/n)) for i in range(n+1)]


def roof():
    n = round(TOTAL/5)
    stops = [.75+(TOTAL-1.5)*i/n for i in range(n+1)]
    skin, rib = section(), section(r=-.12)
    for a, b in zip(stops, stops[1:]):
        # Ribbed steel sheets outside, a pale lining inside.
        for j in range(5):
            u, v = a+(b-a)*j/5, a+(b-a)*(j+1)/5
            for i in range(6):
                q = [(*at(s, skin[k][0])[:2], floor(s)+skin[k][1]) for s, k in ((u, i), (u, i+1), (v, i+1), (v, i))]
                c = shade(SHEET, (1.12, .9, 1.04, .86, 1)[j]*(1.06 if i in (2, 3) else 1))
                sheet.face([shade(c, .8), shade(c, .8), c, c], q)
        for i in range(6):
            q = [(*at(s, skin[k][0])[:2], floor(s)+skin[k][1]-.3) for s, k in ((b, i), (b, i+1), (a, i+1), (a, i))]
            sheet.face('dfe3de', q)
        for off, h0 in ((LEFT, EAVE), (RIGHT, EAVE)):
            p, q = at(a, off), at(b, off)
            solid.bar(STEEL, (p[0], p[1], p[2]+h0), (q[0], q[1], q[2]+h0), .16, .26)
        for off in (skin[2][0], skin[4][0]):
            p, q = at(a, off), at(b, off)
            solid.bar(WHITE, (p[0], p[1], p[2]+skin[2][1]-.4), (q[0], q[1], q[2]+skin[2][1]-.4), .09)
    for s in stops:
        for i in range(6):
            q = [(*at(s, rib[k][0])[:2], floor(s)+rib[k][1]) for k in (i, i+1)]
            solid.bar(WHITE, q[0], q[1], .11, .15)
        p, q = at(s, LEFT), at(s, RIGHT)
        solid.bar(WHITE, (p[0], p[1], p[2]+EAVE), (q[0], q[1], q[2]+EAVE), .07)
        for side, off in ((1, 2.32), (-1, -2.55)):
            if free(s, side) >= abs(off)-.12:
                x, y, z = at(s, off)
                At(solid.mat, x, y, heading(s)).tube(STEEL, 0, 0, .085, z-1.1, z+EAVE, 6, cap=False)
                posts.append((round(x, 2), round(-y, 2), round(z+EAVE, 2)))
    # Round lamps hang in pairs under the ties.
    for a, b in zip(stops, stops[1:]):
        for off in (-1.35, .75):
            x, y, z = at((a+b)/2, off)
            f = At(glow, x, y, heading((a+b)/2), z)
            f.tube('fff0cf', 0, 0, .19, 4.12, 4.32, 6, .1)
            f.face('fff0cf', [(.19*cos(-2*pi*i/6), .19*sin(-2*pi*i/6), 4.12) for i in range(6)])
            At(solid.mat, x, y, 0, z).tube(STEEL, 0, 0, .015, 4.32, EAVE+1.5, 3, cap=False)


def fronts():
    """Awnings, blank sign panels and goods in front of the shops."""
    s, k = 5.0, 0
    while s < TOTAL-5:
        for side in (1, -1):
            room = min(free(s-1.3, side), free(s+1.3, side))
            if side > 0 and 41 < s < 53 or side > 0 and 66 < s < 69:
                continue
            x, y, z = at(s, 0)
            f, fs, fg = [At(m.mat, x, y, heading(s)+(pi if side > 0 else 0), z) for m in (solid, sheet, glow)]
            # Local +Y points into the lane from this shop row.
            back = -min(room, 3.6)
            c = SIGNS[(k*3+(side > 0)*2) % len(SIGNS)]
            if room >= 2:
                f.box(c, 0, back+.09, 3, .14, 3.15, 3.85)
                fg.box('f3ead4', 0, back+.18, 2.2, .05, 3.32, 3.68)
                stripe = ['e7e3d8', shade(c, 1.12)]
                reach = min(1.1, 1.75+back+1.0) if back > -2.3 else min(1.3, -back-1.15)
                for i in range(5):
                    u0, u1 = -1.5+i*.6, -.9+i*.6
                    f.tilt(stripe[i % 2], [(u0, back, 3.08), (u0, back+reach, 2.62), (u1, back+reach, 2.62), (u1, back, 3.08)][::-1], .03)
            if room >= 3.0 and s < TOTAL-17 and not (side < 0 and abs(s-marks[3]) < 6):
                depth = min(1.05, room-2.35)
                y0 = -2.35-depth/2
                f.box('8b8f90', 0, y0, 2.7, depth, -.9, .62)
                f.box('cfcac0', 0, y0, 2.8, depth+.02, .62, .68)
                for i in range(4):
                    p = rng.choice(PRODUCE)
                    u = -1.02+i*.68
                    f.box('3f6f86' if i % 2 else 'b03e35', u, y0, .56, depth*.8, .68, .84, False)
                    f.tube(p, u, y0, .24, .84, 1.06, 6, .07)
                q = [(-1.4, y0-depth/2), (1.4, y0-depth/2), (1.4, y0+depth/2), (-1.4, y0+depth/2)]
                stalls.append(([[round(v, 2) for v in (lambda w: (w[0], -w[1]))(f.p((*p, 0)))] for p in q], round(z+.95, 2)))
            if room >= 2.2 and k % 2 == (side > 0):
                f.box(shade(c, .9), 1.62, back+.55, .09, .8, 3.0, 4.3)
        s += 4
        k += 1


def gate(s, face, words):
    """Portal at a lane mouth. face is 1 when it looks back along the lane."""
    x, y, z = at(s)
    f, fs, fg = [At(m.mat, x, y, heading(s)+(0 if face > 0 else pi), z) for m in (solid, sheet, glow)]
    a, b = (RIGHT-.15, LEFT+.1) if face > 0 else (-LEFT-.4, -RIGHT+.15)
    m, w = (a+b)/2, b-a
    for y0 in (a, b):
        f.box('4d6b4a', 0, y0, .42, .42, -1.2, 6.2)
        f.box('d9d2bd', 0, y0, .56, .56, -1.2, .7)
        p = f.p((0, y0, 0))
        gates.append((round(p[0], 2), round(-p[1], 2), round(z+6.2, 2)))
    f.box('4d6b4a', 0, m, .5, w+.5, 5.55, 6.9)
    f.box('efe9d8', -.27, m, .08, w-.1, 5.72, 6.72)
    # Shallow crown with a round disc, the pond that gave the lane its name.
    ring = [(m+(w/2+.25)*cos(pi*i/10), 6.9+1.35*sin(pi*i/10)) for i in range(11)]
    for u, flip in ((-.2, 1), (.2, 0)):
        q = [(u, p, h) for p, h in ring]
        f.face('5f8a5c', q[::-1] if flip else q)
    for p, q in zip(ring, ring[1:]):
        f.face('d8c27a', [(-.24, *p), (.24, *p), (.24, *q), (-.24, *q)])
    disc = [(m+.62*cos(2*pi*i/16), 7.52+.55*sin(2*pi*i/16)) for i in range(16)]
    f.face('3f7f93', [(-.23, p, h) for p, h in disc[::-1]])
    for r, c, d in ((.42, 'a8cfd0', .245), (.26, '3f7f93', .26), (.12, 'e6efe6', .275)):
        f.face(c, [(-d, m+r*cos(2*pi*i/12), 7.52-r*.88*sin(2*pi*i/12)) for i in range(12)])
    h = heading(s)+(0 if face > 0 else pi)
    out = (-cos(h), -sin(h))
    c = f.p((-.33, m, 6.22))
    text(solid.mat, '27462f', words, c, .74, (-out[1], out[0]), out)
    for i in range(6):
        fg.box('ffe3a8', -.36, a+.5+(w-1)*i/5, .1, .28, 6.78, 6.86)


def build():
    global solid, sheet, glow
    start()
    mats = [Finish('Painted steel, awnings and goods', .6, .05), Finish('Ribbed roof sheet', .45, .35), Finish('Market lamp glow', .5, 0, (.8, .62, .36))]
    solid, sheet, glow = [At(m) for m in mats]
    roof()
    fronts()
    gate(.35, 1, '못골종합시장')
    gate(TOTAL-.35, -1, '못골종합시장')
    for m in mats:
        m.build()


posts, stalls, gates = [], [], []
if __name__ == '__main__':
    build()
    if '--plan' in sys.argv:
        import json
        print('PLAN', json.dumps({'posts': posts, 'stalls': stalls, 'gates': gates}))
    else:
        export('suwon-motgol-market.glb')

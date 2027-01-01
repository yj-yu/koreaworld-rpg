"""Cheongganjeong: three by two bays raised on twelve tall stone pillars above the shore.

python3 scripts/blender/gen_hero_pavilion_goseong_cheongganjeong.py
Front (+Z) is the long side that looks out to the East Sea.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit
from gen_hero_sokcho_yeonggeumjeong import roof
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, bracket, parts, post

G = 'cheonggan'
XS, YS = (-4.2, -1.45, 1.45, 4.2), (-2.6, 0, 2.6)
FLOOR, TOP = 2.72, 5.75
PALETTE.update(wood=(.31, .062, .040), jade=(.030, .20, .145), trim=(.13, .30, .25), stone=(.46, .43, .37),
               ochre=(.55, .24, .07), tile=(.085, .092, .10), ridge=(.16, .165, .165), deck=(.27, .15, .085))


def grounds(k):
    # Stone-edged terrace; its foot is buried because the knoll falls to the sea.
    k.box('8b8a80', 0, -4, 0, 13.4, 4.06, 10.0, skip='b', vary=.03)
    for s in (-1, 1):
        for i in range(13):
            k.box('a19c8e', -6.15+i*1.025, -.35, s*5.0, 1.0, .47, .42, vary=.14, skip='b')
        for i in range(9):
            k.box('a19c8e', s*6.7, -.35, -4.35+i*1.09, .42, .47, 1.06, vary=.14, skip='b')
    for i in range(12):
        for j in range(9):
            k.quad('a9a496', *[(-6.4+i*1.066+u, .064, -4.75+j*1.055+v) for u, v in
                   ((.02, 1.03), (1.045, 1.03), (1.045, .02), (.02, .02))], vary=.10)
    # Boundary balusters like those round the real knoll, open at the stair.
    for s in (-1, 1):
        for a, b in (((-6.6, 4.9), (6.6, 4.9)),) if s > 0 else (((-6.6, -4.9), (-1.5, -4.9)), ((1.5, -4.9), (6.6, -4.9))):
            k.rail('9a958a', [(a[0], .1, a[1]), (b[0], .1, b[1])], h=.72, post=1.32, r=.06, bars=1)
        k.rail('9a958a', [(s*6.6, .1, -4.9), (s*6.6, .1, 4.9)], h=.72, post=1.4, r=.06, bars=1)
    for i in range(6):  # Approach steps on the landward side
        k.box('a7a294', 0, -4, -5.3-i*.36, 2.9, 4-.12-i*.16, .37, skip='b', vary=.08)


def substructure(k):
    for x in XS:
        for y in YS:
            # Dressed octagonal granite shafts with a broad footing and chamfered head.
            k.box('8f8a7d', x, .05, -y, .98, .16, .98, vary=.1, skip='b')
            k.lathe('b0a899', x, -y, [(.37, .2), (.355, .5), (.315, 2.1), (.33, 2.36)], 8, phase=pi/8, vary=.10,
                    smooth=False, top=False, shade=[.72]*8+[1]*8+[1]*8+[.7]*8)
    # Floor frame: girders, joists and boards seen from beneath.
    for y in YS:
        k.box('5c2417', 0, 2.34, -y, 9.3, .28, .30)
    for x in XS:
        k.box('5c2417', x, 2.36, 0, .28, .25, 6.1)
    for i in range(13):
        k.box('6b3a26', -4.8+i*.8, 2.56, 0, .13, .12, 7.0, skip='t')
    k.box('7a5236', 0, 2.66, 0, 10.6, .05, 7.4)
    for i in range(24):
        k.box('8d6644', -5.06+i*.44, FLOOR-.02, 0, .43, .035, 7.3, skip='b', vary=.16)
    for s in (-1, 1):
        k.box('6b2115', 0, 2.52, s*3.68, 10.7, .24, .12)
        k.box('6b2115', s*5.32, 2.52, 0, .12, .24, 7.4)


def railing(k):
    """Gyeja railing: leaning curved uprights carrying a round handrail."""
    def run(a, b, out):
        n = max(2, round(((b[0]-a[0])**2+(b[1]-a[1])**2)**.5/.62))
        for h, w, t, color in ((.05, .10, .13, '2a6b58'), (.36, .06, .06, '7d2a1c')):
            k.beam(color, (a[0], FLOOR+h, a[1]), (b[0], FLOOR+h, b[1]), w, t)
        for i in range(n):  # Pierced panels
            p = [a[j]+(b[j]-a[j])*(i+.1)/n for j in (0, 1)]
            q = [a[j]+(b[j]-a[j])*(i+.9)/n for j in (0, 1)]
            k.quad('3c8270' if i % 2 else '34735f', (p[0], FLOOR+.12, p[1]), (q[0], FLOOR+.12, q[1]),
                   (q[0], FLOOR+.33, q[1]), (p[0], FLOOR+.33, p[1]))
        for i in range(n+1):
            x, z = (a[j]+(b[j]-a[j])*i/n for j in (0, 1))
            path = [(0, .0), (.13, .18), (.10, .42), (.17, .66)]
            for (o0, h0), (o1, h1) in zip(path, path[1:]):
                k.beam('7d2a1c', (x+out[0]*o0, FLOOR+h0, z+out[1]*o0), (x+out[0]*o1, FLOOR+h1, z+out[1]*o1), .07, .10)
        k.tube('8d3220', [(a[0]+out[0]*.17, FLOOR+.70, a[1]+out[1]*.17),
                          (b[0]+out[0]*.17, FLOOR+.70, b[1]+out[1]*.17)], .055, 7, caps=True)
    run((-5.1, 3.5), (5.1, 3.5), (0, 1))
    run((-5.1, -3.5), (-1.1, -3.5), (0, -1))
    run((1.1, -3.5), (5.1, -3.5), (0, -1))
    run((5.1, 3.5), (5.1, -3.5), (1, 0))
    run((-5.1, 3.5), (-5.1, -3.5), (-1, 0))


def stair(k):
    # Steep timber stair to the middle bay of the landward side.
    n = 14
    for i in range(n):
        y = FLOOR-(i+1)*(FLOOR-.06)/(n+1)
        k.box('86603f', 0, y, -3.75-i*.235, 1.8, .06, .27, vary=.1)
    for s in (-1, 1):
        k.beam('6b2115', (s*.98, FLOOR-.12, -3.7), (s*.98, .12, -3.75-n*.235), .12, .34, caps=True)
        k.rail('7d2a1c', [(s*.98, FLOOR, -3.72), (s*.98, .15, -3.75-n*.235)], h=.85, post=1.0, r=.03, bars=1)


def frame():
    for x in XS:
        for y in YS:
            if abs(x) < 2 and y == 0:
                continue  # Two centre posts stop at the floor, leaving one open hall
            post(G, 'wood', x, y, [(FLOOR, .19, .19), (FLOOR+1.1, .195, .195), (TOP, .155, .155)], 10)
            if abs(y) > 2:
                bracket(G, x, y, TOP, -1 if y < 0 else 1, 1, 2)
            if abs(x) > 4:
                bracket(G, x, y, TOP, -1 if x < 0 else 1, 0, 2)
    for y in (-2.6, 2.6):
        for z, h, c in ((TOP-.2, .30, 'jade'), (TOP-.01, .08, 'ochre'), (TOP+.10, .14, 'trim'), (TOP+.40, .26, 'jade')):
            box(G, c, (0, y, z), (8.8, .25, h))
        for i in range(15):
            for c, r, o in (('ochre', .11, .135), ('jade', .065, .142)):
                box(G, c, (-3.9+i*.557, y+(o if y > 0 else -o), TOP-.2), (2*r, .012, 2*r))
        for x in (-2.83, 0, 2.83):  # Flower boards between the beams
            box(G, 'ochre', (x, y, TOP+.23), (.5, .20, .16))
    for x in (-4.2, 4.2):
        for z, h, c in ((TOP-.2, .30, 'jade'), (TOP-.01, .08, 'ochre'), (TOP+.10, .14, 'trim'), (TOP+.40, .26, 'jade')):
            box(G, c, (x, 0, z), (.25, 5.6, h))
    for x in XS[1:-1]:
        box(G, 'wood', (x, 0, TOP+.35), (.26, 5.4, .30))
        box(G, 'wood', (x, 0, TOP+.85), (.20, 2.9, .24))


def soffit(k):
    """Boarded underside with round rafters, closing the view into the tiles."""
    xi, zi, yi, xo, zo, yo = 4.05, 2.45, TOP+1.0, 6.25, 4.65, TOP+.60
    k.quad('5a2a1c', (-xi, yi, -zi), (xi, yi, -zi), (xi, yi, zi), (-xi, yi, zi))
    for s in (-1, 1):
        k.quad('4f3a2c', (-xi, yi, s*zi), (xi, yi, s*zi), (xo, yo, s*zo), (-xo, yo, s*zo))
        k.quad('4f3a2c', (s*xi, yi, -zi), (s*xi, yi, zi), (s*xo, yo, zo), (s*xo, yo, -zo))
        for i in range(19):
            t = -1+2*i/18
            k.beam('8b3a25' if i % 2 else '7d3220', (t*xi, yi-.06, s*zi), (t*(xi+1.6), yo-.05, s*zo), .11)
            k.box('2f8069', t*(xi+1.6), yo-.11, s*(zo+.01), .12, .12, .03, skip='bk' if s > 0 else 'bf')
        for i in range(13):
            t = -1+2*i/12
            k.beam('8b3a25' if i % 2 else '7d3220', (s*xi, yi-.06, t*zi), (s*xo, yo-.05, t*(zi+1.6)), .11)
    for i in range(1, 6):  # Ceiling joists
        k.box('6b3a26', -xi+i*2*xi/6, yi-.16, 0, .14, .15, 2*zi, skip='t')


def plaques(k):
    # Original block strokes for the three characters, read from right to left.
    for z, y, w in ((2.98, TOP+.18, 2.3),):
        k.box('5a1d12', 0, y-.10, z, w, .78, .08)
        k.box('14110e', 0, y-.04, z+.045, w-.16, .66, .02)
    marks = (  # x, y, u, v in a 10 unit cell, y down
        (.70, [(1, 1, 2, 2), (0, 4, 1.4, 5), (0, 9.5, 2, 6.5), (3.4, 1.4, 9.6, 1.4), (4, 3, 9, 3), (3, 4.6, 10, 4.6),
               (6.4, 0, 6.4, 4.6), (4.4, 5.8, 4.4, 10), (8.8, 5.8, 8.8, 10), (4.4, 5.8, 8.8, 5.8), (4.4, 7.4, 8.8, 7.4), (4.4, 8.8, 8.8, 8.8)]),
        (0, [(1, 1, 2, 2), (0, 4, 1.4, 5), (0, 9.5, 2, 6.5), (3.4, .6, 3.4, 10), (3.4, .6, 5.8, .6), (3.4, 3, 5.8, 3), (5.8, .6, 5.8, 3),
             (9.8, .6, 9.8, 10), (7.4, .6, 9.8, .6), (7.4, 3, 9.8, 3), (7.4, .6, 7.4, 3), (5, 4.4, 5, 8.6), (8.2, 4.4, 8.2, 8.6),
             (5, 4.4, 8.2, 4.4), (5, 6.5, 8.2, 6.5), (5, 8.6, 8.2, 8.6)]),
        (-.70, [(5, 0, 5, 1), (.6, 1.2, 9.4, 1.2), (3, 2.2, 7, 2.2), (3, 3.8, 7, 3.8), (3, 2.2, 3, 3.8), (7, 2.2, 7, 3.8),
                (.4, 5, 9.6, 5), (.4, 5, .4, 6.2), (9.6, 5, 9.6, 6.2), (2, 6.6, 8, 6.6), (5, 6.6, 5, 10), (5, 10, 3.6, 9.4)]))
    for cx, lines in marks:
        for i, (a, b, u, v) in enumerate(lines):
            x0, y0, x1, y1 = cx+(a-5)*.052, TOP+.39-b*.050, cx+(u-5)*.052, TOP+.39-v*.050
            k.beam('e9e2cc', (x0, y0, 3.045+(i % 5)*.001), (x1, y1, 3.045+(i % 5)*.001), .035, .012, up=(0, 0, 1), caps=True)


if __name__ == '__main__':
    k = Kit(12)
    grounds(k)
    substructure(k)
    railing(k)
    stair(k)
    frame()
    roof(G, (0, 0), 6.55, 4.95, 4.15, 2.05, TOP+.72, TOP+1.95, TOP+3.65, pitch=.60)
    k.absorb(parts[G])
    soffit(k)
    plaques(k)
    for x in (-2.8, 0, 2.8):  # Hanging lanterns light the hall after dark
        k.box('ffdf9c', x, TOP-.50, 0, .26, .32, .26, mat='glow')
        k.beam('3a2a20', (x, TOP-.2, 0), (x, TOP+.9, 0), .03)
    for x in (-6.0, 6.0):
        k.box('4a4f50', x, .1, 4.4, .16, .55, .16)
        k.box('ffe3ae', x, .65, 4.4, .17, .16, .17, mat='glow')
    k.darken(lambda x, y, z: .72 if .3 < y < 2.7 and abs(z) < 3.4 and abs(x) < 5 else 1)
    k.export('pavilion-goseong-cheongganjeong', rough=.86, emission=(1, .80, .50))

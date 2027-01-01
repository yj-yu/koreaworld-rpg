"""Daepo port: the ring of curved two-row market buildings, the harbour footbridge and moored boats.

python3 scripts/blender/gen_hero_fport_sokcho_daepo.py
Metres, +Y up, x east, z south, origin at the centre of the round basin, y = 0 at 3 m above the sea.
Plan and bearings are read from a satellite picture; heights, bays and colours are estimates.
"""
from math import cos, hypot, pi, radians, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit

WHITE, GREY, STEEL = 'eceeec', 'b7bcbc', '8c979d'
DEM = 3.0
# bearing from, to, ground height, roof colour, wall colour. Bearings run clockwise from north.
BLOCKS = ((272, 302, 5.9, 'dfe2e0', 'e6dcc6'), (305.5, 320.5, 7.0, 'e4e6e4', 'dfd2bd'),
          (324, 343, 6.0, 'd3d9da', 'e9e3d2'), (351, 381, 5.1, 'd9dddc', 'e3d5bf'),
          (384.5, 411.5, 6.0, 'c9cfcf', 'eadfc8'), (418, 437.5, 3.2, 'dcdfdd', 'e2dccb'))
R0, R1, R2, R3 = 102, 112.6, 116.6, 126.5
AWN = ('c8463a', '2f7fb5', 'e0a33a', '3a8c62', 'd9683f', '5a6fb0')


def pol(r, b, y=0):
    a = radians(b)
    return (r*sin(a), y, -r*cos(a))


def block(k, n, spec):
    b0, b1, ground, roof, wall = spec
    y = ground-DEM+.1
    bays = max(3, round(radians(b1-b0)*R0/6.4))
    step = (b1-b0)/bays

    def strip(color, r, i, lo, hi, u0=0, u1=1, out=0, **kw):
        """Upright panel on the arc of radius r."""
        a, b = b0+step*(i+u0), b0+step*(i+u1)
        q = [pol(r+out, a, y+lo), pol(r+out, b, y+lo), pol(r+out, b, y+hi), pol(r+out, a, y+hi)]
        k.quad(color, *q, **kw)

    def deck(color, ra, rb, i, ya, yb, u0=0, u1=1, **kw):
        a, b = b0+step*(i+u0), b0+step*(i+u1)
        k.quad(color, pol(ra, a, y+ya), pol(ra, b, y+ya), pol(rb, b, y+yb), pol(rb, a, y+yb), **kw)

    for i in range(bays):
        top = 7.6
        for r, out in ((R0, -1), (R3, 1)):
            strip(wall, r, i, -4 if out < 0 else -5, top, vary=.05)
            lit = (i+n) % 3 != 1
            # Shop mouth, sign band, two upper windows.
            strip('ffd79a' if lit and out < 0 else '3c4447', r, i, .1, 2.9, .06, .94, out*.05, mat='glow' if lit and out < 0 else 'matte', vary=.1)
            strip(AWN[(i*2+n) % 6] if out < 0 else GREY, r, i, 3.15, 3.95, .05, .95, out*.07, vary=.08)
            for u in (.10, .55):
                strip('ffe2ae' if (i*3+n+u*10) % 7 < 1 else '46565f', r, i, 4.7, 6.5, u, u+.35, out*.06,
                      mat='glow' if (i*3+n+u*10) % 7 < 1 else 'matte', vary=.12)
            strip(WHITE, r, i, top-.35, top+.35, out=out*.1)
        # Striped awnings and wet trays on the harbour side.
        for j in range(4):
            deck(AWN[(i+n) % 6] if j % 2 else 'f0ece0', R0-.05, R0-2.1, i, 3.15, 2.6, .06+j*.22, .06+(j+1)*.22)
        deck('9fb7bf' if i % 2 else 'c9ccc6', R0-.9, R0-1.9, i, .95, .8, .12, .88, vary=.12)
        strip('b9bdb9', R0-1.9, i, -.6, .8, .12, .88, vary=.05)
        # Flat roofs, and the lower glazed passage between the two rows.
        deck(roof, R0, R1, i, top, top, vary=.05)
        deck(roof, R2, R3, i, top, top, vary=.05)
        rm = (R1+R2)/2
        deck('7fa9b6', R1, rm, i, top+.2, top+1.5, vary=.08)
        deck('9cc0ca', rm, R2, i, top+1.5, top+.2, vary=.08)
        k.beam(WHITE, pol(R1, b0+step*i, y+top+.25), pol(rm, b0+step*i, y+top+1.6), .16)
        k.beam(WHITE, pol(rm, b0+step*i, y+top+1.6), pol(R2, b0+step*i, y+top+.25), .16)
        if n == 4:  # the block with orange sun sails on its roof terraces
            for ra, rb, us in ((R0+1.2, R0+8.6, (.04, .53)), (R2+1.8, R3-1.4, (.04, .53))):
                for u in us:
                    a, b, m = (b0+step*(i+v) for v in (u, u+.43, u+.215))
                    lo, hi, rr = y+top+2.3, y+top+3.1, (ra+rb)/2
                    k.mesh('e07a35', [pol(ra, a, lo), pol(ra, b, lo), pol(rb, b, lo), pol(rb, a, lo), pol(rr, m, hi)],
                           [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], vary=.08, shade=[.85]*4+[1.1])
                    k.beam(WHITE, pol(rr, m, y+top), pol(rr, m, hi), .09)
        elif i % 2:
            r, b = (R0+4.5, R2+4)[i//2 % 2], b0+step*(i+.5)
            k.at(*pol(r, b, 0), -radians(b))
            k.box(GREY, 0, y+top, 0, 2.2, 1.3, 1.4, skip='b', vary=.1)
            k.at()
    for b in (b0, b1):  # end walls and the round vault mouth
        for ra, rb in ((R0, R1), (R2, R3)):
            k.quad(wall, pol(ra, b, y-4.5), pol(rb, b, y-4.5), pol(rb, b, y+7.6), pol(ra, b, y+7.6), vary=.05)
            s = .12 if b == b1 else -.12
            k.quad('46565f', pol(ra+3, b+s, y+4.6), pol(rb-3, b+s, y+4.6), pol(rb-3, b+s, y+6.4), pol(ra+3, b+s, y+6.4))
        s = .06 if b == b1 else -.06
        k.quad('ffdf9f', pol(R1, b+s, y), pol(R2, b+s, y), pol(R2, b+s, y+3.4), pol(R1, b+s, y+3.4), mat='glow')
        k.quad('2f6f9c', pol(R1, b, y+3.4), pol(R2, b, y+3.4), pol(R2, b, y+7.8), pol(R1, b, y+7.8))


def sails(k):
    """White tent links that bridge the gaps between neighbouring blocks."""
    for a, b, ground in ((302, 305.5, 6.4), (320.5, 324, 6.5), (381, 384.5, 5.5), (411.5, 418, 4.5), (268, 272, 5.6)):
        y = ground-DEM+7.6
        ra, rb = (R1-3.5, R2+3.5)
        pts = [pol(ra, a-.4, y+1.7), pol(ra, b+.4, y+1.7), pol(rb, b+.4, y+1.7), pol(rb, a-.4, y+1.7),
               pol((ra+rb)/2, (a+b)/2, y+3.4)]
        k.mesh('f7f7f4', pts, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], smooth=True, shade=[.86]*4+[1])
        for p in pts[:4]:
            k.tube(WHITE, [(p[0], y-11, p[2]), p], .14, 5)


def px(x, y):
    return (x-565)/3.4375, (y-500)/3.4375


DECK = [px(*p) for p in ((886, 492), (885, 540), (876, 588), (862, 630), (850, 661), (832, 697), (808, 733), (775, 773), (742, 808))]
TOP = 4.6


def bridge(k):
    """Curved white footbridge over the harbour mouth, hung from a raking twin mast."""
    n = len(DECK)
    side = []
    for i, p in enumerate(DECK):
        a, b = DECK[max(0, i-1)], DECK[min(n-1, i+1)]
        d = hypot(b[0]-a[0], b[1]-a[1])
        side.append(((b[1]-a[1])/d*1.8, -(b[0]-a[0])/d*1.8))
    rail = {1: [], -1: []}
    for i in range(n-1):
        (a, b), (u, v) = DECK[i:i+2], side[i:i+2]
        c = [(a[0]+u[0], a[1]+u[1]), (b[0]+v[0], b[1]+v[1]), (b[0]-v[0], b[1]-v[1]), (a[0]-u[0], a[1]-u[1])]
        k.prism('a7a59c', c, TOP-.35, TOP, side=WHITE, bottom=True)
        for s in (1, -1):
            p = (a[0]+s*u[0], TOP, a[1]+s*u[1])
            q = (b[0]+s*v[0], TOP, b[1]+s*v[1])
            k.tube(WHITE, [(p[0], TOP-.5, p[2]), (q[0], TOP-.5, q[2])], .34, 6)
            k.rail(WHITE, [p, q], post=2.4, bars=2)
            k.quad('bfe4ff', (p[0], TOP-.75, p[2]), (q[0], TOP-.75, q[2]), (q[0], TOP-.62, q[2]), (p[0], TOP-.62, p[2]), mat='glow')
    x, z = DECK[4]
    k.lathe('c3c8c6', x, z, [(2.2, TOP-.7), (4.4, TOP-.25), (4.4, TOP+.04)], 16, smooth=False)
    for x, z in (DECK[2], DECK[4], DECK[6]):  # piers in the water
        k.lathe('c9cbc7', x, z, [(1.3, -8), (1.3, -2.6), (.7, -2.4), (.55, TOP-.6)], 10)
    # Mast: two legs astride the south landing lean over the deck and meet.
    head = (*px(790, 772),)
    head = (head[0], TOP+21, head[1])
    for foot in (px(716, 832), px(764, 826)):
        k.tube(WHITE, [(foot[0], -5, foot[1]), (foot[0], TOP-3, foot[1]), head], [.75, .7, .4], 8)
    k.lathe(WHITE, head[0], head[2], [(.5, head[1]-.6), (.12, head[1]+1.2)], 8)
    for i in range(2, 8):
        for s in (1, -1):
            for t in (0, .5) if i < 7 else (0,):
                p = [DECK[i][j]+(DECK[i+1][j]-DECK[i][j])*t+s*(side[i][j]+(side[i+1][j]-side[i][j])*t) for j in (0, 1)]
                k.tube('dfe4e6', [head, (p[0], TOP+.1, p[1])], .045, 3, smooth=False)
    # Landings with a lift shaft and a stair that folds back to the quay.
    for i, away, floor in ((0, -1, -1.8), (n-1, 1, -2.6)):
        x, z = DECK[i]
        k.lathe('c9cbc7', x, z+away*2.4, [(3.2, -7), (3.2, TOP-.05)], 14, smooth=False)
        k.box('8fb4c0', x-1.5, TOP, z+away*3.4, 2.2, 3.1, 2.2, skip='b', vary=.05)
        k.box(WHITE, x-1.5, TOP+3.1, z+away*3.4, 2.8, .22, 2.8)
        steps = 15
        drop = (TOP-floor)/steps
        for j in range(steps):
            k.box('bcbab1', x+1.5+(3+j*.42 if away < 0 else -(5+j*.42)), TOP-(j+1)*drop-.3, z+away*3.0, .44, .3, 2.2, skip='l' if away < 0 else 'r')
        x0 = x+1.5+(2.8 if away < 0 else -4.8)
        x1 = x0+(6.3 if away < 0 else -6.3)
        for s in (-1.1, 1.1):
            k.beam(WHITE, (x0, TOP-.3, z+away*3+s), (x1, floor-.2, z+away*3+s), .12, .4)
            k.rail(WHITE, [(x0, TOP, z+away*3+s), (x1, floor, z+away*3+s)], post=1.8, bars=2)


def boat(k, x, z, yaw, size=1, hull='2f7fb5'):
    """Small coastal fishing boat, wheelhouse aft."""
    k.at(x, 0, z, yaw)
    s, y = size, -3.0
    ring = lambda w, l, h: [(-w*s, y+h, l*.45*s), (w*s, y+h, l*.45*s), (w*s, y+h, -l*.2*s), (0, y+h+.35*(h > .5), -l*.55*s), (-w*s, y+h, -l*.2*s)]
    a, b, c = ring(.85, 6.6, -.4), ring(1.35, 8, .75), ring(1.42, 8.2, 1.0)
    for p, q, col in ((a, b, hull), (b, c, 'eef0ee')):
        k.mesh(col, p+q, [(i, (i+1) % 5, 5+(i+1) % 5, 5+i) for i in range(5)])
    k.quad('5b9ec4', *[(p[0]*.94, p[1]-.25, p[2]*.94) for p in c])
    k.box('f2f3f0', 0, y+.7, 1.7*s, 1.7*s, 1.9, 2.0*s, skip='b')
    k.box('33434c', 0, y+1.6, 1.7*s, 1.74*s, .55, 2.04*s, skip='tb')
    k.box(hull, 0, y+2.6, 1.6*s, 2.0*s, .12, 2.6*s)
    k.beam(STEEL, (0, y+2.7, 1.5*s), (0, y+5.4, 1.5*s), .08)
    k.beam(STEEL, (0, y+1, -2*s), (0, y+3.4, -2*s), .07)
    k.box('fff0c8', 0, y+3.3, -2*s, .3, .16, .16, mat='glow')
    k.at()


if __name__ == '__main__':
    k = Kit(17)
    for n, spec in enumerate(BLOCKS):
        block(k, n, spec)
    sails(k)
    bridge(k)
    for i in range(7):  # the row moored side by side in the south west, then a few along the south quay
        x, z = px(384+i*11.5, 700+i*6.5)
        boat(k, x, z, radians(208)+pi, 1+.1*(i % 3), ('2f7fb5', '3f93c8', '2b6a9e')[i % 3])
    for x, y, a, c in ((568, 762, 90, '3a8c62'), (610, 764, 90, '2f7fb5'), (668, 759, 92, 'b5414f'), (330, 632, 150, '3f93c8')):
        x, z = px(x, y)
        boat(k, x, z, radians(a), 1.25, c)
    k.darken(lambda x, y, z: .8 if hypot(x, z) > 99 and y < .6 else 1)
    k.export('fport-sokcho-daepo', rough=.75)

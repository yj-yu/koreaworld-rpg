"""Yeoyudang, the rebuilt house of Jeong Yak-yong in Namyangju.

Run node scripts/regional-landmarks/build-bespoke.mjs folk-namyangju-jeongyakyong.
Metres, Blender -Y is the garden side in the south. Two L-shaped tiled ranges
stand around one yard: the inner quarters to the north and west, the men's
quarters to the south and east. Roof outlines come from map data, their exact
places and the yard edge from a satellite picture. Heights,
bay division, doors and the yard walls are estimates.
"""
from math import pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay
from gen_hero_tomb_namyangju_hongyureung import (
    GRANITE, GRANITE_DARK, TILE, at, bar, finish, roof, shade, start)

WOOD, WOOD_DARK, PLASTER, FLOOR = '7a5b41', '5b432f', 'd5cdbb', '8d6d4d'
# Eaves sit this far outside the wall line.
OUT = 1.0


def tiled(wood, x0, x1, y0, y1, eave, rise, gable, end=.38):
    """Roof over an outline, with its ridge along the longer side."""
    w, d = x1-x0, y1-y0
    at((x0+x1)/2, (y0+y1)/2, 0, 0 if w > d else pi/2)
    top = roof(wood, max(w, d), min(w, d), eave, rise, gable, end, .52, .24, mortar='565a5b',
               board='8f8068', rows=5, soffit='8a6a4a', rafter='8d6d4d')
    at()
    return top


def wall(wood, stone, paper, p, q, z, top, kinds):
    """One side of a range. Kinds: d paper doors, w small window, p plaster,
    o open wooden floor, k kitchen boards, f plaster over a stone fire wall."""
    bay = Bay(p, q)
    n = len(kinds)
    w = bay.width/n
    # The next side of the range supplies the last corner post.
    for i in range(n):
        x, y = bay.at(w*i, 0)[:2]
        stone.box(GRANITE, x, y, .42, .42, z-.5, z-.32)
        wood.box(WOOD, x, y, .22, .22, z-.32, top)
    bay.ledge(wood, WOOD, 0, bay.width, top-.24, top, .13)
    for i, kind in enumerate(kinds):
        a, b = w*i+.11, w-.22
        if kind == 'o':
            bay.ledge(wood, FLOOR, a, b, z-.06, z+.02, .1)
            bay.panel(wood, WOOD_DARK, a, b, z-.3, z-.06, -.05)
            continue
        # Clay plinth between the post stones.
        for c in range(3):
            bay.panel(stone, shade('8c8377', .1), a+b*c/3, b/3-.02, z-.5, z-.04, .03)
        bay.panel(wood, WOOD, 0 if not i else w*i, w, z-.04, z+.1, .07)
        if kind == 'k':
            for c in range(6):
                bay.panel(wood, shade(WOOD_DARK, .14), a+b*c/6, b/6-.02, z+.1, top-.24, .02)
            continue
        bay.panel(stone, PLASTER, a, b, z+.1, top-.24)
        bay.panel(wood, WOOD, a, b, z+1.95, z+2.05, .05)
        if kind == 'f':
            for r in range(3):
                for c in range(4):
                    bay.panel(stone, shade('9b8d7c', .12), a+b*c/4, b/4-.03, z-.3+.4*r, z+.07+.4*r, .1)
            bay.panel(stone, 'b9ad98', a, b, z-.35, z+.92, .08)
        elif kind != 'p':
            ww = min(b-.3, 1.5) if kind == 'd' else .85
            lo, hi = (z+.12, z+1.93) if kind == 'd' else (z+.75, z+1.6)
            u = a+(b-ww)/2
            bay.panel(wood, WOOD_DARK, u-.08, ww+.16, lo-.08, hi+.07, .05)
            for leaf in range(2):
                lw = ww/2
                bay.panel(paper, 'd8cfb8', u+lw*leaf+.05, lw-.1, lo, hi, .08)
                for j in (1, 2, 3):
                    bay.panel(wood, WOOD, u+lw*leaf+.05+(lw-.1)*j/4-.012, .024, lo, hi, .1)
                for j in range(1, 6 if kind == 'd' else 4):
                    t = lo+(hi-lo)*j/(6 if kind == 'd' else 4)
                    bay.panel(wood, WOOD, u+lw*leaf+.05, lw-.1, t-.012, t+.012, .1)


def terrace(stone, x0, x1, y0, y1, base, top):
    """Low retaining edge of rough stones under a range."""
    plan = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for a, b in zip(plan, plan[1:]+plan[:1]):
        bay = Bay(a, b)
        n = max(2, round(bay.width/.95))
        bay.panel(stone, '6f685d', 0, bay.width, base, top)
        for i in range(n):
            for lo, hi in ((top-1.0, top-.5), (top-.47, top-.03)):
                bay.panel(stone, shade(GRANITE_DARK, .16), bay.width*i/n+.02, bay.width/n-.04, lo, hi, .03)
    stone.face('a59b88', [(*p, top) for p in plan])


def floors(wood, x0, x1, y0, y1, z, top):
    wood.box(FLOOR, (x0+x1)/2, (y0+y1)/2, x1-x0-.1, y1-y0-.1, z-.12, z)
    wood.box('a99b84', (x0+x1)/2, (y0+y1)/2, x1-x0-.1, y1-y0-.1, top-.1, top-.02)


def inner_quarters(wood, stone, paper):
    ground, z, top = .95, 1.5, 3.95
    terrace(stone, -11.0, 5.1, 4.3, 12.0, -.9, ground)
    terrace(stone, -11.0, -4.2, -1.9, 4.5, -.9, ground-.004)
    x0, x1, y0, y1 = -10.8+OUT, 4.9-OUT, 4.5+OUT, 11.8-OUT
    wx, wy = -4.4-OUT, -1.6+OUT
    floors(wood, x0, x1, y0, y1, z, top)
    floors(wood, x0, wx, wy, y0, z, top)
    # Yard side of the main range: open hall between the two warm rooms.
    wall(wood, stone, paper, (wx, y0), (x1, y0), z, top, 'doodd')
    wall(wood, stone, paper, (x1, y0), (x1, y1), z, top, 'wf')
    wall(wood, stone, paper, (x1, y1), (x0, y1), z, top, 'wfddpf')
    wall(wood, stone, paper, (x0, y1), (x0, wy), z, top, 'fpkw')
    wall(wood, stone, paper, (x0, wy), (wx, wy), z, top, 'wf')
    wall(wood, stone, paper, (wx, wy), (wx, y0), z, top, 'dk')
    top1 = tiled(wood, -10.8, 4.9, 4.5, 11.8, top+.05, 2.05, 1.7)
    tiled(wood, -10.75, -4.45, -1.6, 9.0, top-.08, 1.75, 1.5)
    chimney(stone, -2.2, 12.6, .7)
    return top1


def mens_quarters(wood, stone, paper):
    ground, z, top = .1, .65, 3.1
    terrace(stone, -8.5, 10.4, -11.6, -4.3, -1.9, ground)
    terrace(stone, 4.7, 10.4, -4.5, 2.5, -1.7, ground-.004)
    x0, x1, y0, y1 = -8.2+OUT, 10.1-OUT, -11.2+OUT, -4.5-OUT
    ex, ey = 4.9+OUT, 2.25-OUT
    floors(wood, x0, x1, y0, y1, z, top)
    floors(wood, ex, x1, y1, ey, z, top)
    # Garden front, with the open floor in the middle and a narrow porch.
    wall(wood, stone, paper, (x0, y0), (x1, y0), z, top, 'ddoodwd')
    wall(wood, stone, paper, (x1, y0), (x1, ey), z, top, 'dwkpf')
    wall(wood, stone, paper, (x1, ey), (ex, ey), z, top, 'w')
    wall(wood, stone, paper, (ex, ey), (ex, y1), z, top, 'dkd')
    wall(wood, stone, paper, (ex, y1), (x0, y1), z, top, 'wdoodp')
    wall(wood, stone, paper, (x0, y1), (x0, y0), z, top, 'wf')
    wood.box(FLOOR, -4.6, y0-.45, 5.0, .7, z-.08, z+.01)
    for x in (-7, -4.6, -2.2):
        wood.box(WOOD_DARK, x, y0-.72, .12, .12, ground, z-.08)
    for x, y in ((-1, y0-1.0), (-4.6, y0-1.1), (-1, y1+.6)):
        stone.box(shade(GRANITE), x, y, 1.5, .5, ground-.4, ground+.27)
    tiled(wood, -8.2, 10.1, -11.2, -4.5, top+.05, 1.9, 1.6)
    tiled(wood, 4.9, 10.05, -7.8, 2.25, top-.08, 1.25, 1.1)
    # Plain name board under the eaves, without lettering.
    wood.box('2f2b27', 0, y0-.2, 1.5, .08, top-.5, top-.02)
    chimney(stone, 11.0, -1.9, -.5)


def chimney(stone, x, y, z):
    for i in range(4):
        stone.box(shade('8d7a68', .1), x, y, .75, .75, z-1.2 if not i else z+.42*i, z+.42*(i+1)-.03)
    stone.box(TILE, x, y, 1.0, 1.0, z+1.68, z+1.8)
    stone.box(TILE, x, y, .55, .55, z+1.8, z+2.05)


def yard_walls(wood, stone):
    """Stone and clay walls with a tiled coping, stepped down the slope."""
    runs = [((-13.6, -13), (-13.6, 16.8), -.05, 1.78), ((-13.6, 16.8), (12.8, 16.8), 1.78, .33),
            ((12.8, 16.8), (12.8, 5.2), .33, -.2)]
    for (xa, ya), (xb, yb), ha, hb in runs:
        n = max(2, round((abs(xb-xa)+abs(yb-ya))/3.6))
        for i in range(n):
            u, v = i/n, (i+1)/n
            p = (xa+(xb-xa)*u, ya+(yb-ya)*u)
            q = (xa+(xb-xa)*v, ya+(yb-ya)*v)
            h = ha+(hb-ha)*(u+v)/2
            cx, cy = (p[0]+q[0])/2, (p[1]+q[1])/2
            w, d = (abs(q[0]-p[0])+.02 or .5, .46) if ya == yb else (.46, abs(q[1]-p[1])+.02)
            stone.box('a4967f', cx, cy, w, d, h-1.6, h+1.5)
            for a, b in ((p, q), (q, p)):
                bay = Bay(a, b)
                for r in range(3):
                    m = 3
                    for c in range(m):
                        o = .12*(r % 2)
                        bay.panel(stone, shade('8a8177', .16), bay.width*c/m+.04+o, bay.width/m-.2,
                                  h+.05+.45*r, h+.4+.45*r, .25)
            for s in (-1, 1):
                off = (s*.42, 0) if ya != yb else (0, s*.42)
                quad = [(p[0]+off[0], p[1]+off[1], h+1.5), (q[0]+off[0], q[1]+off[1], h+1.5),
                        (*q, h+1.82), (*p, h+1.82)]
                left = (q[0]-p[0])*off[1]-(q[1]-p[1])*off[0] > 0
                wood.face(TILE, quad[::-1] if left else quad)
                wood.face('6a5c4c', (quad[:2]+[(*q, h+1.5), (*p, h+1.5)])[::1 if left else -1])
            bar(wood, '565c60', [(*p, h+1.8), (*q, h+1.8)], .2, .12)


if __name__ == '__main__':
    wood, stone, paper = start((.55, .4, .22))
    print('top', inner_quarters(wood, stone, paper))
    mens_quarters(wood, stone, paper)
    yard_walls(wood, stone)
    finish('folk-namyangju-jeongyakyong', wood, stone, paper)

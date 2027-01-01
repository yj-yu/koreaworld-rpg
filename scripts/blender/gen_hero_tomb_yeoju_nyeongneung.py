"""Nyeongneung, the tombs of King Hyojong and Queen Inseon in Yeoju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-yeoju-nyeongneung.
Two railed mounds on one ridge, the queen below and in front of the king, and
only the upper court has a screen wall (Academy of Korean Studies). Both mounds,
the five sided back of the wall, the rows of stones, the bridge and the small
house west of the path stand where satellite pictures show them. The red gate
place, mound heights and all building heights are estimates.
"""
from math import cos, hypot, pi, sin

from joseon_tomb_kit import (BRICK, Court, Ground, TILE, TILE_LIT, approach, at, bar, hall, keepers_house, make, shade,
                             small_stones, stele_house)

RING = [(kind, 45*i+22.5) for i, kind in enumerate(('sheep', 'tiger')*4)]

GROUND = Ground(-30, -110, [
    [-0.4, -1.9, -2.7, -3.7, -4.3, -4.2, -3.6, -2.8, -2], [0.3, -1.3, -2.4, -3.2, -3.6, -3.5, -3, -2, -0.5],
    [1.1, -0.5, -1.8, -2.6, -3, -2.9, -2.3, -1.2, 0.7], [1.7, -0.2, -1.5, -2.1, -2.3, -2.2, -1.4, -0.1, 1.9],
    [2.1, 0, -1.2, -1.7, -1.7, -1.5, -0.6, 1, 3.1], [2.5, 0.7, -0.6, -1.3, -1.5, -1.1, 0.1, 1.8, 4.1],
    [3, 1, -0.3, -1.2, -1.4, -0.6, 0.8, 2.7, 4.9], [3.4, 1.3, -0.1, -1, -1.2, -0.2, 1.4, 3.4, 5.4],
    [3.8, 1.9, 0.5, -0.4, -0.7, -0.1, 1.4, 3.3, 5.3], [4.3, 2.3, 0.8, -0.1, -0.5, -0.3, 0.9, 2.8, 5.1],
    [4.6, 2.4, 0.9, 0, -0.6, -0.7, 0.2, 2.1, 4.6], [4.6, 2.5, 1, 0, -0.6, -0.7, -0.1, 1.6, 3.9],
    [4.2, 2.2, 0.7, -0.3, -0.9, -0.9, -0.1, 1.5, 3.5], [3.6, 1.7, 0.2, -0.8, -1.3, -1, 0, 1.8, 3.4],
    [3, 1.1, -0.1, -0.9, -1.4, -0.9, 0.4, 2, 3.3], [2.5, 0.7, -0.2, -0.8, -0.9, -0.2, 1, 2.4, 3.7],
    [2.1, 0.7, -0.2, -0.4, 0.1, 0.9, 1.9, 3.1, 4.3], [2, 0.7, 0.1, 0.2, 1.2, 2.4, 3.5, 4.5, 5],
    [2.6, 1.4, 1, 1.4, 2.5, 3.8, 5, 5.8, 5.8], [3.9, 3.1, 3, 3.2, 4, 5.1, 6.2, 6.8, 6.5],
    [4.9, 4.5, 4.6, 5.1, 5.8, 6.7, 7.5, 7.4, 6.6], [5.6, 5.6, 6.1, 7, 7.8, 8.4, 8.4, 7.8, 6.8],
    [6.3, 6.7, 7.7, 8.9, 9.6, 9.9, 9.3, 8.4, 7.3], [7.3, 8.2, 9.5, 10.7, 11.3, 11.3, 10.6, 9.5, 8.3],
    [8.7, 10, 11.3, 12.4, 12.8, 12.6, 11.7, 10.5, 9.4], [10.5, 11.8, 13, 13.8, 14.1, 13.7, 12.5, 11.3, 10.2],
    [12, 13.3, 14.4, 15.1, 15.2, 14.5, 13.3, 12, 10.9], [13.5, 14.6, 15.7, 16.3, 15.9, 15, 13.7, 12.6, 11.6],
    [15.3, 16.2, 16.8, 17, 16.4, 15.2, 13.9, 12.9, 12.1], [17, 17.2, 17.3, 17.3, 16.7, 15.7, 14.4, 13.3, 12.4]])


def back_wall(court, stone, wood, line, h=1.75):
    """Tile capped wall along a line of points round the back of a mound."""
    court.put(0, 0)
    k = .27
    for (ax, ay), (bx, by) in zip(line, line[1:]):
        length = hypot(bx-ax, by-ay)
        ux, uy = (bx-ax)/length, (by-ay)/length
        n = max(2, round(length/3.2))
        for f in (-1, 1):
            ox, oy = -uy*k*f, ux*k*f
            for i in range(n):
                p = [(ax+ux*length*t/n+ox, ay+uy*length*t/n+oy) for t in (i, i+1)]
                if f > 0:
                    p.reverse()
                for lo, hi, c in ((-.6, .55, 'a19a8d'), (.55, 1.05, BRICK), (1.05, h, '9b8a78')):
                    stone.face(shade(c, .07), [(*p[0], lo), (*p[1], lo), (*p[1], hi), (*p[0], hi)])
            e = [(ax-ux*.2-uy*.62*f, ay-uy*.2+ux*.62*f), (bx+ux*.2-uy*.62*f, by+uy*.2+ux*.62*f)]
            m = [(ax-ux*.2, ay-uy*.2), (bx+ux*.2, by+uy*.2)]
            q = [(*e[0], h-.04), (*e[1], h-.04), (*m[1], h+.36), (*m[0], h+.36)]
            wood.face(TILE, q if f < 0 else q[::-1])
        bar(wood, TILE_LIT, [(ax, ay, h+.3), (bx, by, h+.3)], .24, .16)
        steps = max(1, round(length/2.4))
        for i in range(steps):
            t = (i+.5)/steps
            court.block(ax+(bx-ax)*t, ay+(by-ay)*t, abs(bx-ax)/steps+.5, abs(by-ay)/steps+.5, h+.3)
    for (x, y), (u, v), s in ((line[0], line[1], -1), (line[-1], line[-2], 1)):
        d = hypot(u-x, v-y)
        nx, ny = (v-y)/d*k*s, -(u-x)/d*k*s
        stone.face(BRICK, [(x-nx, y-ny, -.6), (x+nx, y+ny, -.6), (x+nx, y+ny, h+.1), (x-nx, y-ny, h+.1)])
    at()


def build(wood, stone, paper):
    hall(wood, stone, paper, GROUND, (3.5, 4.2, 3.5), 6.6, (5.4, 7.4), 3, deck=1.5, wall_h=3.2,
         rise=2.9, plaster='c9b28c', east=(.25, .75), west=(.55,), rib=.88, leaves=3)
    small_stones(stone, GROUND, 5.8, 7.8)
    stele_house(wood, stone, GROUND, 22.2, 6.7, 3.4, 3.6, rise=1.5)
    keepers_house(wood, stone, paper, GROUND, -14, -30.5, 9.4, 3, pi/2)
    approach(wood, stone, GROUND, -85, -13, (5.1, -9), gate_h=7.6, bridge=-49.3, span=4.0)
    queen = Court(GROUND, 17, 73, 5.5, back=10.6, edges=(11.6,), front=17, half=12)
    king = Court(GROUND, 2.6, 157, 5.1, back=14.8, edges=(12.6,), front=19, half=12.6)
    for court, h, table, light in ((queen, 3.2, -11.6, -13.8), (king, 3.4, -9, -12.4)):
        court.build(stone)
        court.mound(stone, h, 16)
        court.railing(stone, court.r+.9)
        court.table(stone, 0, table, 2.7, 1.6)
        for s in (-1, 1):
            court.pillar(stone, s*6.7, -8.7, 2.6)
        court.lantern(stone, 0, light, 1.0, square=True)
        court.ring_beasts(stone, [b for b in RING if b[1] < 200 or b[1] > 330], 8.9, .8)
    queen.guards(stone, -13.6, 6.6, 2.2, y_armed=-18, k=.9)
    king.guards(stone, -13.4, 6.7, 2.3, y_armed=-19.2, k=.95)
    back_wall(king, stone, wood, [(-10.6, -12.2), (-10.4, 2.6), (-9, 8.4), (-4.6, 13.7), (2.6, 13.7), (7.8, 10), (10.6, 3), (10.9, -11)])


if __name__ == '__main__':
    make('tomb-yeoju-nyeongneung', build)

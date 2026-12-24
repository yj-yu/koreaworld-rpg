"""Second office tower of the internet company in Jeongja-dong, Bundang (1784).

Metres, plan points (x, z) with x east and z south, so Blender y = -z. Twin
of the older green tower: the same height and curtain wall, in grey metal.
Site outline and height come from map data, the roof garden, solar rows,
landing pad and east wing from the satellite picture. Window bays, louvre
positions, lobby, link and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_national_maritime_museum import CHALK, DARK, GREY, INK, PALE, WHITE, Site

BASE, LOBBY, SKY, TOP = -4, 14, 129.5, 135
X0, X1, Z0, Z1 = -50, 14.5, -15.5, 38       # tower
E0, E1, N0, N1, WING = 24.5, 49, -37, 29, 21  # east wing
CLOSED = ['aeb4b5', 'a3aaac', 'b9bdbc']
HALF = ['7c878b', '87918f', '727e83']
OPEN = ['3d4b53', '46545b', '37454d']


def louvred(k, b, lo, hi, floors, bays, rng, corner=.9):
    """Double glass wall. Louvres between its layers stand open or closed."""
    dh, du = (hi-lo)/floors, (b.width-2*corner)/bays
    state = [rng.random() for _ in range(bays)]
    for f in range(floors):
        z = lo+f*dh
        for i in range(bays):
            # Neighbours above and beside tend to agree, so patches appear.
            state[i] = .62*state[i]+.2*state[i-1]+.18*rng.random()+rng.uniform(-.16, .16)
            s = state[i]
            u = corner+i*du
            if s > .6:
                b.panel(k.s, rng.choice(CLOSED), u, du, z+.32, z+dh, .02)
            elif s > .42:
                b.panel(k.s, rng.choice(HALF), u, du, z+.32, z+dh, .02)
            else:
                on = rng.random() < .3
                b.panel(k.l if on else k.g, '7a8382' if on else rng.choice(OPEN), u, du, z+.32, z+dh, .02)
        b.panel(k.s, 'c9cdcd', 0, b.width, z, z+.32, .05)
        if f % 4 == 0:
            b.ledge(k.s, WHITE, 0, b.width, z-.05, z+.35, .28)
    for i in range(bays+1):
        b.panel(k.s, 'cfd3d3' if i % 2 == 0 else '8e979a', min(corner+i*du, b.width-corner)-.07, .14, lo, hi, .1)
    for u in (0, b.width-corner):
        b.panel(k.s, WHITE, u, corner, lo-.4, hi+1.5, .08)


def tower(k):
    rng = Random(1784)
    core = k.box(k.s, GREY, X0, X1, Z0, Z1, LOBBY-.8, TOP-1.5)
    for b in core:
        louvred(k, b, LOBBY, SKY, 25, 18 if b.width > 60 else 15, rng)
        # Open screen around the roof plant.
        for i in range(46):
            b.panel(k.s, 'dfe2e1' if i % 2 else '98a1a3', .9+i*(b.width-1.8)/46, (b.width-1.8)/46, SKY+.35, TOP-1.6, .02)
        b.ledge(k.s, WHITE, 0, b.width, TOP-1.6, TOP, .35)
    # Lobby set back behind round columns.
    lob = k.box(k.s, DARK, X0+3.2, X1-3.2, Z0+3.2, Z1-3.2, BASE, LOBBY-.8, False)
    for b in lob:
        n = round(b.width/3)
        k.glazing(b, 0, b.width, .15, 5.6, n, 2, .55, depth=.05, w=.14)
        k.glazing(b, 0, b.width, 6.5, LOBBY-1.2, n, 2, .45, depth=.05, w=.14)
        b.ledge(k.s, CHALK, 0, b.width, 5.6, 6.5, .5)
        b.panel(k.l, 'e8dfc8', 0, b.width, LOBBY-1.2, LOBBY-.95, .1)
    k.box(k.s, 'a9a9a5', X0, X1, Z0, Z1, BASE, .12)
    for i in range(8):
        for z in (Z0+1.2, Z1-1.2):
            column(k, X0+1.2+i*(X1-X0-2.4)/7, z)
    for i in range(1, 6):
        for x in (X0+1.2, X1-1.2):
            column(k, x, Z0+1.2+i*(Z1-Z0-2.4)/6)
    k.s.face('c9cbc8', [(X0, -Z0, LOBBY-.82), (X1, -Z0, LOBBY-.82), (X1, -Z1, LOBBY-.82), (X0, -Z1, LOBBY-.82)])
    # Doors on the plaza between the two towers.
    door = lob[0] if lob[0].out.y > .9 else next(b for b in lob if b.out.y > .9)
    for u in (24, 34):
        door.ledge(k.s, WHITE, u-1, 8, 3.2, 3.5, 5.6)
        door.panel(k.l, 'e8dfc8', u-.8, 7.6, 3.24, 3.42, 5.62)
        for i in range(5):
            door.ledge(k.s, INK, u+i*1.5, .1, .15, 3.2, .3)
        door.ledge(k.g, '51626b', u+1.2, 3.4, .15, 3.1, 1.6)


def column(k, x, z, r=.62, lo=BASE, hi=LOBBY-.8):
    k.mass(k.s, 'd4d6d3', [(x+r*cos(i*pi/4), z+r*sin(i*pi/4)) for i in range(8)], lo, hi, False)


def roof(k):
    # Positions measured on the roof itself: eight picture points a metre.
    R = lambda px, py: (X0+(px-443)/8*1.003, Z0+(py-638)/8*.973)

    def slab(mat, c, x0, y0, x1, y1, lo, hi):
        (a, b), (d, e) = R(x0, y0), R(x1, y1)
        return k.box(mat, c, a, d, b, e, lo, hi)
    deck = TOP-4
    k.box(k.s, 'cfd2d0', X0, X1, Z0, Z0+1.5, deck, TOP)
    k.box(k.s, 'cfd2d0', X0, X1, Z1-1.5, Z1, deck, TOP)
    k.box(k.s, 'cfd2d0', X0, X0+1.5, Z0, Z1, deck, TOP)
    k.box(k.s, 'cfd2d0', X1-1.5, X1, Z0, Z1, deck, TOP)
    inner = [(X0+1.5, Z0+1.5), (X1-1.5, Z0+1.5), (X1-1.5, Z1-1.5), (X0+1.5, Z1-1.5)]
    k.flat(k.s, '7a7f80', inner, TOP-1.45)
    h = TOP-1.45
    for i in range(12):
        y = 656+i*33.5
        slab(k.g, '39434c', 476, y+12, 574, y+30, h+.2, h+1)
        slab(k.s, PALE, 476, y+4, 574, y+10, h+.2, h+.9)
    # Raised square with landing pad, solar field and rows of cooling fins.
    for b in slab(k.s, CHALK, 588, 660, 811, 934, h, TOP+3.2):
        for i in range(20):
            b.panel(k.s, 'a2a9aa', .4+i*(b.width-.8)/20, (b.width-.8)/40, h+1.8, TOP+2.7, .05)
        b.ledge(k.s, WHITE, 0, b.width, TOP+2.8, TOP+3.4, .2)
    t = TOP+3.2
    slab(k.s, '5d6467', 602, 672, 798, 920, t, t+.05)
    for i in range(11):
        slab(k.s, 'd9d6ca', 604, 680+i*22, 684, 690+i*22, t, t+.8)
    slab(k.s, '7c8080', 692, 668, 774, 756, t, t+1.1)
    slab(k.g, '3c5f7e', 696, 768, 776, 872, t+.6, t+.9)
    for i in range(1, 5):
        slab(k.s, 'b4c2c9', 696+i*16-.6, 768, 696+i*16+.6, 872, t+.9, t+.94)
    cx, cz = R(733, 712)
    ring = [(cx+r*cos(a*pi/12), cz+r*sin(a*pi/12)) for r in (4.1, 3.75) for a in range(24)]
    for a in range(24):
        b = (a+1) % 24
        k.flat(k.s, 'd8d9d2', [ring[a], ring[b], ring[b+24], ring[a+24]], t+1.14)
    for x0, x1, z0, z1 in ((-1.4, -.9, -1.7, 1.7), (.9, 1.4, -1.7, 1.7), (-.9, .9, -.25, .25)):
        k.flat(k.s, 'd8d9d2', [(cx+x0, cz+z0), (cx+x1, cz+z0), (cx+x1, cz+z1), (cx+x0, cz+z1)], t+1.15)
    # Plant and solar rows on the east side.
    for q, c, u in (((820, 658, 868, 708), 'c8cbca', 1.4), ((884, 656, 930, 696), 'b6bbbb', 1.8), ((816, 716, 926, 742), '8f9698', 1.2),
                    ((818, 808, 928, 884), '4a5154', .5), ((600, 976, 728, 1046), '33393c', .15), ((640, 936, 720, 974), 'e2ddd0', .8),
                    ((600, 936, 638, 974), '9c6f45', .8)):
        slab(k.s, c, *q, h, h+u)
    for i in range(6):
        slab(k.s, 'dfe1df', 858+(i % 2)*30, 812+(i//2)*24, 872+(i % 2)*30, 828+(i//2)*24, h+.5, h+1.9)
    for i in range(3):
        slab(k.s, 'b9bdbc', 826, 750+i*18, 924, 758+i*18, h, h+1)
    for i in range(9):
        slab(k.g, '66737b', 740, 892+i*18, 928, 902+i*18, h+.3, h+.9)


def wing(k):
    rng = Random(28)
    for b in k.box(k.s, CHALK, E0, E1, N0, N1, BASE, WING):
        n = round(b.width/3.3)
        k.glazing(b, .8, b.width-.8, .15, 5.2, n, 2, .5, depth=.05, w=.14)
        louvred(k, b, 6, WING-1.2, 3, n, rng, .8)
        b.ledge(k.s, WHITE, 0, b.width, 5.2, 6, .5)
        b.ledge(k.s, WHITE, 0, b.width, WING-1.2, WING+.9, .4)
        b.panel(k.l, 'e8dfc8', .8, b.width-1.6, 4.95, 5.18, .12)
    k.box(k.s, WHITE, E0, E1, N0, N1, WING, WING+.9)
    k.flat(k.s, '77694d', [(E0+1.8, N0+2), (E1-3, N0+2), (E1-3, N1-3.4), (E0+1.8, N1-3.4)], WING+.95)
    for i in range(14):
        x, z = rng.uniform(E0+4, E1-6), rng.uniform(N0+4, N1-8)
        w, d = rng.uniform(1.5, 3.4), rng.uniform(1.5, 4)
        k.flat(k.s, rng.choice(['6d6a45', '80704f', '6a6040']), [(x-w, z), (x, z-d), (x+w, z-.4), (x+.5, z+d)], WING+.97)
    k.box(k.s, CHALK, E0, E0+4, N0+45, N0+55.5, WING, WING+3.4)
    k.box(k.s, 'd6d3c9', E0+6.6, E0+16.6, N0+44, N0+54.8, WING, WING+3.6)
    k.box(k.s, 'c2bfb4', E0+7.4, E0+15.8, N0+44.8, N0+54, WING+3.6, WING+3.66)
    k.box(k.s, WHITE, E0+.4, E0+1.6, N0+22, N0+42, WING+.9, WING+2)
    # Glass link from the lobby and a covered way along the street.
    for b in k.box(k.s, CHALK, X1-3.2, E0, 4, 20, 5.6, 12.5):
        if b.width > 8:
            k.glazing(b, .4, b.width-.4, 6.6, 11.8, 5, 2, .5, depth=.05)
        b.ledge(k.s, WHITE, 0, b.width, 11.8, 12.9, .3)
    street = k.edge((E1, N1), (E1, N0))
    street.ledge(k.s, WHITE, 6, 54, 5.5, 5.9, 2.8)
    # Low planted edge on the road side.
    for z in (-12, 4, 20):
        k.box(k.s, 'b1b1ab', X0-5, X0-3.4, z, z+11, -1, .6)
        k.box(k.s, '55683f', X0-4.8, X0-3.6, z+.2, z+10.8, .6, 1.15)


if __name__ == '__main__':
    k = Site('Tower 1784', 1784, (.8, .74, .6))
    tower(k)
    roof(k)
    wing(k)
    k.save('bundang-1784')

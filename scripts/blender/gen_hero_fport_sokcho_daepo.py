"""Daepo harbour seafood market: four linked market halls along the quay.

python3 scripts/blender/gen_hero_fport_sokcho_daepo.py
Front (+Z) opens to the harbour basin.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit

HALL, GAP, DEEP, EAVE = 17.0, 2.6, 13.0, 4.6
WHITE, DARK, STEEL = 'e9ebe8', '333b40', '93a0a5'
WORDS = (('오징어', '대게', '멍게'), ('생선', '새우', '조개'), ('문어', '오징어', '생선'), ('대게', '멍게', '새우'))
ROOF = ('2f6f93', '3b7f8f', '2f6f93', '3b7f8f')


def quay(k):
    k.box('8f908a', 0, -4, 2.5, 82, 4.12, 34, skip='b')
    for i in range(27):  # Slab joints and wet patches on the apron
        for j in range(4):
            k.quad('a2a39c', *[(-40.3+i*3+u, .135, 8.0+j*2.6+v) for u, v in ((.03, 2.57), (2.97, 2.57), (2.97, .03), (.03, .03))],
                   vary=.10)
    for i in range(27):
        k.box('bcbdb5', -40+i*3.08, .12, 19.0, 3.0, .24, .9, vary=.07, skip='b')
        if i % 2:
            k.box('d8b02c', -40+i*3.08, .36, 19.0, 1.5, .012, .5, skip='bfklr')
    for i in range(9):
        x = -36+i*9
        k.lathe('2b3338', x, 18.2, [(.28, .12), (.20, .28), (.18, .55), (.30, .64), (.27, .76), (0, .80)], 9, top=False)
        k.box('26292b', x+3, -.9, 19.5, .5, 1.1, .22, skip='k')  # Rubber fender


def hall(k, n):
    x0 = (n-1.5)*(HALL+GAP)
    k.at(x0, .12, -4.5)
    w, d = HALL, DEEP
    k.box('c9c8c0', 0, 0, 0, w+.3, .14, d+.3, skip='b')
    # Rear and side walls, tiled dado inside and out.
    k.box('dddcd3', 0, .14, -d/2+.12, w, EAVE, .24, skip='b')
    for s in (-1, 1):
        k.box('dddcd3', s*(w/2-.12), .14, 0, .24, EAVE, d, skip='b')
        k.box('5f91a5', s*(w/2+.012), .14, 0, .03, 1.1, d-.1, skip='bk')
        for i in range(2):
            k.window(s*(w/2+.02), 1.7, -3+i*5, 2.4, 1.6, s*pi/2, lit='ffe2b0' if i == n % 2 else None, bars=(1, 0))
        k.quad('b9cfd6', *[(s*(w/2-.25), y, z) for y, z in ((.14, -d/2+.3), (.14, d/2), (1.7, d/2), (1.7, -d/2+.3))])
    k.quad('b9cfd6', (-w/2+.2, .14, -d/2+.26), (w/2-.2, .14, -d/2+.26), (w/2-.2, 2.2, -d/2+.26), (-w/2+.2, 2.2, -d/2+.26))
    for i in range(3):
        k.window(-w/2+3.2+i*5.3, 1.8, -d/2-.02, 2.6, 1.5, pi, lit='ffe2b0' if i % 2 else None, bars=(1, 0))
    # Portal frames and the shallow barrel roof, ribbed sheet with thickness.
    rise, over, seg = 2.5, 1.5, 8

    def arc(t):
        a = (t-.5)*1.9
        z = (d/2+over)*sin(a)/sin(.95)
        return EAVE+.14+rise*(cos(a)-cos(.95))/(1-cos(.95)), z
    ribs = 14
    for r in range(ribs):
        xa, xb = -w/2-.5+(w+1)*r/ribs, -w/2-.5+(w+1)*(r+1)/ribs
        pts = [(x, y+(.07 if m else 0), z) for y, z in map(arc, (i/seg for i in range(seg+1))) for x, m in ((xa, 0), ((xa+xb)/2, 1), (xb, 0))]
        k.mesh(ROOF[n], pts, [(3*i+m+3, 3*i+m+4, 3*i+m+1, 3*i+m) for i in range(seg) for m in (0, 1)], vary=.07, smooth=True)
    for i in range(seg):
        (ya, za), (yb, zb) = arc(i/seg), arc((i+1)/seg)
        k.quad('b7bcb8', (-w/2-.5, ya-.16, za), (w/2+.5, ya-.16, za), (w/2+.5, yb-.16, zb), (-w/2-.5, yb-.16, zb), shade=[.62]*4)
        for s in (-1, 1):  # Verge trim
            k.beam(WHITE, (s*(w/2+.5), ya-.06, za), (s*(w/2+.5), yb-.06, zb), .10, .26)
            if -d/2 < za < d/2 or -d/2 < zb < d/2:
                k.quad('cfd3cd', (s*(w/2-.05), EAVE, max(za, -d/2)), (s*(w/2-.05), EAVE, min(zb, d/2)),
                       (s*(w/2-.05), yb-.1, min(zb, d/2)), (s*(w/2-.05), ya-.1, max(za, -d/2)))
    for z in (-d/2-over+.05, d/2+over-.05):
        k.box(WHITE, 0, EAVE-.14, z, w+1, .30, .12)
    for i in range(5):
        x = -w/2+.3+i*(w-.6)/4
        k.box(STEEL, x, .14, d/2-.1, .26, EAVE-.1, .26, skip='bt')
        k.box(STEEL, x, .14, 0, .22, EAVE+1.6, .22, skip='bt')
        k.beam(STEEL, (x, EAVE-.1, -d/2+.2), (x, EAVE-.1, d/2-.1), .16, .30)
        k.beam(STEEL, (x, EAVE, d/2-.1), (x, EAVE+2.1, 0), .14)
        k.beam(STEEL, (x, EAVE, -d/2+.2), (x, EAVE+2.1, 0), .14)
    # Name fascia over the open front.
    k.box('1f5678', 0, EAVE-.95, d/2+.12, w, .82, .14)
    k.text('ffffff', ('대포항', '수산시장', '대포항', '수산시장')[n], -3.6, EAVE-.82, d/2+.20, .56, mat='glow')
    k.text('ffffff', ('가동', '나동', '다동', '라동')[n], 5.4, EAVE-.82, d/2+.20, .56, mat='glow')
    # Striped awnings over each stall, then the stalls themselves.
    cloth = (('c8402f', 'eeeae0'), ('2c6f9e', 'eeeae0'), ('d9962c', 'eeeae0'))
    for s in range(4):
        cx = -w/2+.3+(s+.5)*(w-.6)/4
        sw = (w-.6)/4-.3
        for i in range(7):
            u0, u1 = cx-sw/2+sw*i/7, cx-sw/2+sw*(i+1)/7
            c = cloth[(s+n) % 3][i % 2]
            k.quad(c, (u0, 2.45, d/2+1.75), (u1, 2.45, d/2+1.75), (u1, 3.45, d/2+.22), (u0, 3.45, d/2+.22))
            k.mesh(c, [(u0, 2.45, d/2+1.75), (u0, 2.22, d/2+1.76), ((u0+u1)/2, 2.13, d/2+1.76), (u1, 2.22, d/2+1.76),
                       (u1, 2.45, d/2+1.75)], [(0, 1, 2, 3, 4)], shade=[.88]*5)
        for u in (-sw/2, sw/2):
            k.beam(STEEL, (cx+u, 2.42, d/2+1.7), (cx+u, 3.3, d/2+.2), .04)
        stall(k, cx, d/2+.1, sw, n*4+s)
        k.box('fff1c8', cx, 3.72, d/2-1.0, 1.5, .08, .16, mat='glow')
        k.beam(DARK, (cx, 2.1, d/2+.9), (cx, 2.95, d/2+.9), .02)
        k.lathe('ffe9b0', cx, d/2+.9, [(.04, 2.14), (.12, 2.00), (0, 1.86)], 5, mat='glow', top=False)
    for i, word in enumerate(WORDS[n]):
        x = -w/2+2.3+i*(w-4.6)/2
        k.box(('c8402f', '2c6f9e', '3a7a52')[i], x, 1.35, d/2-3.2, 2.5, .7, .06)
        k.text('ffffff', word, x, 1.46, d/2-3.16, .46)
    k.at()


def stall(k, x, z, w, seed):
    """Stacked live tanks, a sloping ice table and the day's crates."""
    rng = k.rng
    # Tanks at the back, water lit from inside.
    for t in range(2):
        y = .14+t*.92
        k.box('55656c', x, y, z-1.15, w, .16, .85, skip='b')
        k.quad(('5fc4d2', '4fb2c8', '74cdd4')[(seed+t) % 3], (x-w/2+.05, y+.18, z-.72), (x+w/2-.05, y+.18, z-.72),
               (x+w/2-.05, y+.82, z-.72), (x-w/2+.05, y+.82, z-.72), mat='glow')
        for i in range(3):
            k.box(STEEL, x-w/2+.03+i*(w-.06)/2, y+.14, z-.72, .05, .72, .06, skip='bkt')
        k.box(STEEL, x, y+.82, z-.74, w, .05, .10)
        k.quad('8fa3a8', (x-w/2, y+.86, z-.72), (x+w/2, y+.86, z-.72), (x+w/2, y+.86, z-1.55), (x-w/2, y+.86, z-1.55))
        for i in range(5 if t else 0):  # Fish against the glass
            fx, fy = x-w/2+.4+i*(w-.7)/4, y+.34+rng.uniform(0, .3)
            q = rng.choice((-1, 1))*.16
            k.mesh('46555a', [(fx-q, fy, z-.70), (fx, fy-.06, z-.70), (fx+q, fy, z-.70), (fx, fy+.06, z-.70),
                              (fx-q*1.6, fy+.07, z-.70), (fx-q*1.6, fy-.07, z-.70)], [(0, 1, 2, 3), (0, 4, 5)], vary=.3)
    # Display table: tubs of shellfish and flat fish on ice.
    k.mesh('dfe6e8', [(x-w/2, .95, z+.1), (x+w/2, .95, z+.1), (x+w/2, .72, z+1.25), (x-w/2, .72, z+1.25)], [(3, 2, 1, 0)])
    k.box('7f8f95', x, .14, z+1.2, w, .60, .06, skip='b')
    for s in (-1, 1):
        k.quad('7f8f95', (x+s*w/2, .14, z+.1), (x+s*w/2, .14, z+1.25), (x+s*w/2, .74, z+1.25), (x+s*w/2, .95, z+.1))
    for i in range(5):
        cx = x-w/2+.38+i*(w-.76)/4
        color = ('c4502f', '2f77a8', 'b8382c', '3e8f5a', 'd8a43a')[(i+seed) % 5]
        for j, cz in enumerate((z+.38, z+.92)):
            y = .88-(cz-z-.1)*.20
            if (i+j+seed) % 3:
                k.lathe(color, cx, cz, [(.17, y-.02), (.23, y+.14), (.20, y+.14)], 6, top=False, vary=.08)
                k.lathe(rng.choice(('8a4a35', 'c98463', '3c3b3a', 'b9b09a')), cx, cz, [(.20, y+.10), (.10, y+.19)], 5,
                        vary=.2, smooth=False)
            else:
                for q in range(2):
                    fx = cx-.10+q*.20
                    k.mesh('9aa7ac', [(fx-.05, y+.06, cz), (fx, y+.09, cz-.24), (fx+.05, y+.06, cz), (fx, y+.09, cz+.22),
                                      (fx-.07, y+.05, cz+.32), (fx+.07, y+.05, cz+.32)], [(0, 3, 2, 1), (3, 4, 5)], vary=.2)


def apron(k):
    # Tables with parasols, styrofoam boxes, nets, floats and hand carts.
    for i in range(8):
        x, z = -33+i*9.4, 11.0+(i % 2)*1.3
        k.lathe(WHITE, x, z, [(.05, .13), (.05, .80)], 6, top=False)
        k.lathe('d9dcd9', x, z, [(.52, .82), (.52, .87)], 9)
        for j in range(4):
            a = j*pi/2+.5
            sx, sz = x+.95*cos(a), z+.95*sin(a)
            k.lathe(('c8402f', '2c6f9e')[i % 2], sx, sz, [(.20, .13), (.17, .57)], 5)
        k.beam(STEEL, (x, .8, z), (x, 2.7, z), .045)
        for j in range(8):
            a, b = j*tau/8, (j+1)*tau/8
            c = (('c8402f', 'eeeae0'), ('2c6f9e', 'eeeae0'))[i % 2][j % 2]
            k.mesh(c, [(x, 2.75, z), (x+1.5*cos(a), 2.25, z+1.5*sin(a)), (x+1.5*cos(b), 2.25, z+1.5*sin(b))], [(0, 2, 1)])
    for i in range(12):
        x, z = k.rng.uniform(-39, 39), k.rng.uniform(15.2, 17.2)
        for j in range(k.rng.choice((1, 2, 3))):
            k.box(k.rng.choice(('e9ecec', 'e9ecec', '3b77a6', 'c9642f')), x, .13+j*.33, z, .72, .32, .46, k.rng.uniform(-.15, .15),
                  vary=.05, skip='b')
    for i in range(6):  # Heaped nets with floats
        x, z = -30+i*12.5, 16.4
        k.lathe(('2f6d5e', '3a5f86', '7a4a33')[i % 3], x, z, [(1.15, .13), (.95, .45), (.45, .76)], 7, smooth=False,
                vary=.05, shade=[k.rng.uniform(.6, 1.2) for _ in range(21)])
        for j in range(3):
            a = j*tau/3
            k.lathe('e58a2c', x+.95*cos(a), z+.95*sin(a), [(.03, .40), (.12, .48), (.12, .56), (0, .64)], 5, top=False)
    for i in range(6):  # Lamp columns along the quay
        x = -37.5+i*15
        k.lathe('4a565c', x, 17.6, [(.16, .12), (.09, .6), (.06, 6.2)], 8)
        for s in (-1, 1):
            k.beam('4a565c', (x, 6.0, 17.6), (x+s*1.2, 6.35, 17.6), .07)
            k.box('4a565c', x+s*1.35, 6.33, 17.6, .7, .10, .30)
            k.box('fff0cc', x+s*1.35, 6.28, 17.6, .6, .05, .24, mat='glow')


def links(k):
    # Covered passages between the halls with translucent roofs.
    for n in range(3):
        x = (n-1)*(HALL+GAP)
        k.box('c9d6da', x, 4.35, -4.5, GAP+.2, .10, DEEP-1)
        for z in (-10, -4.5, 1.0):
            k.box(STEEL, x, 4.2, z, GAP, .16, .12)
        k.box('fff0cc', x, 4.12, -4.5, .16, .06, DEEP-3, mat='glow')
        for s in (-1, 1):  # Roof plant and downpipes
            k.box('7f8b90', x+s*(GAP/2-.12), .12, 1.7, .12, 4.4, .12, skip='bt')


if __name__ == '__main__':
    k = Kit(27)
    quay(k)
    for n in range(4):
        hall(k, n)
    links(k)
    apron(k)
    k.export('fport-sokcho-daepo', rough=.75, emission=(1, .90, .72))

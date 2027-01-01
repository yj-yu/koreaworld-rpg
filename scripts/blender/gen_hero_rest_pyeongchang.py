"""Pyeongchang Service Area, Gangneung bound: flat roofed hall behind the car park with a green roof deck, folded canopy and photo spot.

python3 scripts/blender/gen_hero_rest_pyeongchang.py
node scripts/regional-landmarks/gangwon/finish.mjs rest-pyeongchang

Metres, +Y up, the car park and expressway lie towards +Z. The plan is traced from the air.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_rest_hoengseong import Kit, glazing, lamp, seams, sign, slab, stall, table, tint  # noqa: E402

WHITE, DARK, PINE, STONE = 'e2e3df', '474e54', 'a87a4f', '8c877d'
X0, X1, Z0, Z1 = -35.4, 28.4, -12.4, 7.0
ROOF, DECK = 'b3a99c', '4a9a58'


def shell(k):
    k.box(X0, X1, -6, .25, Z0, Z1, STONE, 'bt', vary=.03)
    # Rear and sides: ribbed dark sheet above a stone plinth.
    k.box(X0, X1, .25, 1.3, Z0, Z1 - 2, STONE, 'bts', foot='6d685f')
    k.box(X0 + .1, X1 - .1, 1.3, 7.2, Z0 + .1, Z1 - 2, DARK, 'bts', foot='3d4449')
    for i in range(40):
        a = X0 + .8 + i * (X1 - X0 - 1.6) / 39
        k.box(a - .05, a + .05, 1.3, 6.4, Z0, Z0 + .12, tint(DARK, 1.18), 'bts')
    for i in range(10):
        a = X0 + 3.2 + i * 6.5
        k.box(a - 1.3, a + 1.3, 3.2, 4.4, Z0 - .04, Z0 + .02, '5f747f', 'bts')
    for s, x in ((-1, X0), (1, X1)):
        for i in range(12):
            z = Z0 + 1 + i * 1.75
            k.box(x - .06, x + .06, 1.3, 6.9, z - .05, z + .05, tint(DARK, 1.18), 'bt')
    # Flat roof with a parapet; the pale clerestory, huts and green deck stand as seen from the air.
    k.face([(X0, 7.4, Z1 - 2), (X1, 7.4, Z1 - 2), (X1, 7.4, Z0), (X0, 7.4, Z0)], ROOF, (0, 1, 0))
    for x0, x1, z0, z1 in ((X0, X1, Z0, Z0 + .3), (X0, X0 + .3, Z0, Z1 - 2), (X1 - .3, X1, Z0, Z1 - 2)):
        k.box(x0, x1, 7.2, 8, z0, z1, 'c9c4b8', 'b')
    for x0, x1, z0, z1 in ((-28, 10.4, -11.4, .4), (12, 22, -3.4, 1.5)):
        k.face([(x0, 7.46, z1), (x1, 7.46, z1), (x1, 7.46, z0), (x0, 7.46, z0)], DECK, (0, 1, 0))
    k.box(X0 + .3, -18, 7.4, 8.4, -3, Z1 - 2, 'b8b0a6', 'b')
    k.box(-16.5, 11, 7.4, 9.1, -.6, 4.4, 'cfd0c2', 'b', top='c6c9b6')
    for i in range(18):
        a = -16 + i * 1.5
        k.box(a, a + 1.2, 7.9, 8.8, -.66, -.6, '4d636e', 'bts')
        k.beam((a, 9.14, 4.4), (a, 9.14, -.6), .06, .08, 'dcddd0', ends=False)
    k.box(-5.2, 6.2, 7.4, 10, -11.2, -2.4, 'd9d6d2', 'b', top='b7a6ba')
    for i in range(5):
        k.box(-4.6 + i * 2.1, -2.9 + i * 2.1, 8, 9.5, -2.4, -2.34, '4d636e', 'bnt')
    k.box(11.5, 23.4, 7.4, 9, -9.4, -4.2, 'c5c3b4', 'b', top='d5d2bf')
    k.rail([(-28, 7.46, -11.3), (-5.4, 7.46, -11.3)], 'c3c7c6', step=2.4, bars=2)
    for x in (-24, -20, -14, -10):
        table(k, x, -6, 7.46)
    for x, z in ((25.5, -6), (25.5, -2), (-31.5, -8), (-28.5, -4.6)):
        k.box(x - 1.1, x + 1.1, 7.4, 8.9, z - .8, z + .8, 'b4b8b7', 'b', vary=.05)
    # Long blue sheet canopy over the service yard behind the hall.
    seams(k, -41, 12, -18.6, 3.6, -12.3, 4.7, '3f63a8', 2.2, .15, soffit='8d9398')
    for i in range(9):
        k.box(-40.6 + i * 6.5, -40.4 + i * 6.5, -3, 3.6, -18.4, -18.2, 'a7adb0', 'bt')
    # Deep front eaves with a white edge and pine soffit.
    k.box(X0 - .6, X1 + .6, 8.3, 8.9, Z1 - 2, Z1 + 3, '5a6064', 's', foot='b58d61')
    k.box(X0 - .6, X1 + .6, 8.1, 9, Z1 + 3, Z1 + 3.22, WHITE, '', foot='c9cbc7')
    k.box(X0 - .6, X1 + .6, 8.03, 8.1, Z1 + 2.9, Z1 + 3.24, 'f1dcaa', 'n', glow=True)
    for i in range(16):
        a = X0 + .4 + i * 4.18
        k.box(a - .08, a + .08, 8.05, 8.3, Z1 - 1.9, Z1 + 2.9, '94693f', 'tns')


def front(k):
    z = Z1 - 2
    # White portal frames divide the hall into three rooms.
    for x in (X0 + .3, -9.2, 11, X1 - .3):
        k.box(x - .3, x + .3, .25, 8.3, z - .1, Z1 + 1.4, WHITE, 'btn', foot='bdbfba')
    # Food court.
    glazing(k, X0 + .6, -9.5, .25, 3.3, z, 12, (2.35,), lit=.8, room='978a68')
    k.box(X0 + .6, -9.5, 3.3, 3.85, z, z + .5, WHITE, 'nwe')
    glazing(k, X0 + .6, -9.5, 3.85, 7.9, z, 9, (5.9,), lit=.5)
    # Entrance bay with doors, sign wall and pine battens.
    k.box(-8.9, 10.7, 3.6, 8, z - .1, z + .1, PINE, 'btn', foot='8a623d')
    for i in range(48):
        a = -8.7 + i * .405
        k.box(a - .07, a + .07, 3.7, 7.9, z + .1, z + .28, tint(PINE, 1.05 if i % 3 else .8), 'btn')
    glazing(k, -8.9, 10.7, .25, 3.6, z, 10, (2.6,), lit=.9, room='a4946d')
    for x in (-4, 5.8):
        k.box(x - 2.2, x + 2.2, .25, 2.9, z, z + 2.2, '43606f', 'bts', foot='2a3c46')
        glazing(k, x - 2.2, x + 2.2, .25, 2.7, z + 2.2, 4, (1.15,), lit=1, room='b3a272')
        k.box(x - 2.5, x + 2.5, 2.7, 3.15, z, z + 2.7, WHITE, 'n', top='a9adab')
        for s in (-.18, .18):
            k.box(x + s - .03, x + s + .03, 1, 1.9, z + 2.34, z + 2.44, 'e0e3e1', 'n')
        k.box(x - 1.8, x + 1.8, .25, .29, z + 2.3, z + 4, '3c3e40', 'b')
    sign(k, '평창휴게소', .9, 5.05, z + .5, 1.75, 'f4f1e6', True, 1.2, .12)
    # Snack counters and the restroom block at the east end.
    k.box(11.3, X1 - .6, .25, 7.9, z - .1, z, STONE, 'btn')
    boards = ['35618d', '9a4534', '3a7458']
    for i in range(3):
        stall(k, 13.2 + i * 4, 3.6, z + .02, boards[i], boards[i])
    k.box(11.3, X1 - .6, 4.4, 4.7, z, z + 2.6, WHITE, 'n', top='a9adab')
    for i in range(6):
        for j in range(3):
            a, y = 11.4 + i * 2.72, 4.75 + j * 1.04
            k.face([(a, y, z + .03), (a + 2.66, y, z + .03), (a + 2.66, y + .98, z + .03), (a, y + .98, z + .03)], '9a948a', vary=.1)
    for x, c in ((24.6, '2c5b94'), (26.7, 'a9414a')):
        k.box(x - .8, x + .8, .25, 2.9, z + .02, z + .14, '24282b', 'bn', foot='17191b')
        k.box(x - .9, x + .9, 2.95, 3.75, z + .02, z + .22, c, 'bn')
        k.box(x - .1, x + .1, 3.08, 3.38, z + .22, z + .26, 'f3f2ea', 'bn', glow=True)
        k.lathe([(.001, 3.44), (.075, 3.51), (.001, 3.59)], 'f3f2ea', 6, x, z + .25, glow=True)


def terrace(k):
    # Level deck held by a stone wall where the ground falls to the west.
    z1 = 14.4
    slab(k, X0 - 1, X1 + 2, Z1 - 2, z1, .22, 'b3aea3', (20, 3), 5)
    for i in range(17):
        for j in range(3):
            a = X0 - 1 + i * 2.05 + (j % 2) * .6
            k.box(a, a + 1.98, -.32 - j * .62, .1 - j * .62, z1, z1 + .05, STONE, 'btn', vary=.14)
    for x0, x1 in ((X0 - .8, -9), (8, 13)):
        k.rail([(x0, .22, z1 - .2), (x1, .22, z1 - .2)], 'c3c7c6', step=2, bars=3)
    k.rail([(X0 - .8, .22, z1 - .2), (X0 - .8, .22, Z1 - 1.8)], 'c3c7c6', step=2, bars=3)
    k.steps(-8.8, 7.8, z1, z1 + 2.8, -1.6, .22, 9, 'bdb8ac', -5)
    for x in (-8.9, -.5, 7.9):
        k.beam((x, .95 + .22, z1), (x, -.62, z1 + 2.8), .06, .06, 'c9cdcc')
        for t in (0, 1):
            y = .22 - 1.62 * t
            k.post(x, z1 + 2.8 * t, .035, y, y + .95, 'c9cdcc', 6, False)
    # Ramp for wheelchairs along the east half.
    k.face([(8.2, .22, z1), (8.2, .22, z1 + 1.8), (27, -.7, z1 + 1.8), (27, -.7, z1)], '9f9a90', (0, 1, 0))
    k.face([(8.2, -4, z1 + 1.8), (27, -4, z1 + 1.8), (27, -.7, z1 + 1.8), (8.2, .22, z1 + 1.8)], '8a857b', (0, 0, 1))
    k.face([(27, -4, z1 + 1.8), (27, -4, z1), (27, -.7, z1), (27, -.7, z1 + 1.8)], '8a857b', (1, 0, 0))
    k.face([(8.2, -4, z1), (8.2, -4, z1 + 1.8), (8.2, .22, z1 + 1.8), (8.2, .22, z1)], '8a857b', (-1, 0, 0))
    for x in (-26.5, -21, -15.5):
        table(k, x, 11.6, .22)
        k.post(x, 11.6, .03, .9, 2.95, 'd8d8d2', 5, False)
        k.lathe([(1.6, 2.5), (.02, 3.1)], 'dfe3e4', 8, x, 11.6)
        k.lathe([(.02, 3.05), (1.6, 2.47)], '7f8587', 8, x, 11.6)
    for x in (-12, 10):
        k.box(x - 1.1, x + 1.1, .22, .75, 12.3, 13.2, '7c776d', 'b')
        for i in range(5):
            k.lathe([(.0, .7), (.34, .95), (.2, 1.3), (0, 1.42)], ['4b7040', '5a7c48', '3f6238'][i % 3], 6, x - .85 + i * .42, 12.75)
    # Free standing letters of the county's altitude slogan, for photographs.
    k.box(12.6, 27.6, .22, .5, 11, 12.1, 'e8e8e3', 'b', top='d3d5d1')
    with k.at(20.1, 11.5, 0, .5):
        for i, ch in enumerate('HAPPY700'):
            c = '2f6fa8' if i < 5 else 'c8553d'
            sign(k, ch, (i - 3.5) * 1.75, 0, .16, 1.9, c, False, 1, .17, .32)
            sign(k, ch, (i - 3.5) * 1.75, 0, -.16, 1.9, tint(c, .7), False, 1, .17)
    for x in (-19.8, 9.6):
        lamp(k, x, 13.6, .22, 6, 1.2)


def folded(k):
    """White folded canopy between the car park and the hall, with a covered link."""
    n, z0, z1 = 5, 19.6, 25.6
    for i in range(n):
        a, b = 6.5 + i * 4.3, 6.5 + (i + 1) * 4.3
        m = (a + b) / 2
        for x, o in ((a, -1), (b, 1)):
            k.face([(x, 1.5, z1), (m, 2.7, z1 + 1), (m, 3, z0), (x, 1.7, z0)], 'e6e7e4', (o * .4, 1, 0), vary=.03)
            k.face([(x, 1.45, z1), (m, 2.65, z1 + 1), (m, 2.95, z0), (x, 1.65, z0)], 'aeb2b2', (-o * .4, -1, 0))
    for i in range(n + 1):
        for z in (z0 + .3, z1 - .3):
            k.box(6.42 + i * 4.3, 6.58 + i * 4.3, -4, 1.6, z - .08, z + .08, 'c3c7c6', 'bt')
    k.box(8.6, 10.4, 2.9, 3.05, 12, z0 + .4, 'd5d8d6', '')
    for x in (8.7, 10.3):
        k.box(x - .06, x + .06, -3, 2.9, 17.6, 17.72, 'c3c7c6', 'bt')


if __name__ == '__main__':
    kit = Kit('Pyeongchang Service Area', (.95, .78, .5), seed=23)
    shell(kit)
    front(kit)
    terrace(kit)
    folded(kit)
    kit.save('rest-pyeongchang')

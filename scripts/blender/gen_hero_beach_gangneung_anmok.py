"""Anmok Beach, Gangneung: timber deck of the coffee street with cup, kiosk and vending row.

python3 scripts/blender/gen_hero_beach_gangneung_anmok.py
node scripts/regional-landmarks/gangwon/finish.mjs beach-gangneung-anmok

+Z faces the sea, the coffee street runs along x behind the deck. The layout is an estimate.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint  # noqa: E402

DECK, WOOD, DARK, STEEL, CREAM = .75, 'a97e58', '6b4b34', '7f8b91', 'ece5d6'


def planks(k):
    x0, x1, z0, z1 = -32, 32, -5, 5
    rng = k.rng
    # Boards run along the shore in staggered lengths.
    for j in range(34):
        z = z0 + j * (z1 - z0) / 34
        cuts = [x0] + sorted(rng.uniform(x0 + 6, x1 - 6) for _ in range(5)) + [x1]
        for a, b in zip(cuts, cuts[1:]):
            if b - a < .4:
                continue
            c = tint(WOOD, rng.uniform(.82, 1.12))
            k.face([(a + .015, DECK, z + .27), (b - .015, DECK, z + .27), (b - .015, DECK, z + .02), (a + .015, DECK, z + .02)], c)
    k.face([(x0, DECK - .03, z1), (x1, DECK - .03, z1), (x1, DECK - .03, z0), (x0, DECK - .03, z0)], '4a3626')
    k.box(x0, x1, -4, DECK - .06, z0, z1 - .5, '8b8377', 'bt', foot='6d665c')
    for x, w in ((x0, 0), (x1, 0)):
        k.box(x - .08, x + .08, DECK - .32, DECK + .01, z0, z1, DARK, 'b')
    k.box(x0, x1, DECK - .32, DECK + .01, z0 - .08, z0 + .04, DARK, 'b')
    # Broad seat steps to the sand. Ramps close both ends.
    for i in range(4):
        y = DECK - .26 * (i + 1)
        for s in range(8):
            a = -24 + s * 6
            k.box(a + .03, a + 5.97, y - .1, y, z1 + i * .75, z1 + .78 + i * .75, tint(WOOD, .92), 'b', vary=.07)
        k.box(-24, 24, y - .1 if i < 3 else -4, y - .1 + .001 if i < 3 else y - .1, z1 + i * .75, z1 + .7 + i * .75, '5a4331', 'bt')
        k.box(-24, 24, y, y + .26 - .1, z1 + i * .75 - .06, z1 + i * .75 + .01, '574130', 'bnt')
    for s in (-1, 1):
        a, b = sorted((s * 24, s * 32))
        k.box(a, b, -4, DECK - .06, z1 - .5, z1, '8b8377', 'bnt', foot='6d665c')
        k.rail([(a + .1, DECK, z1 - .15), (b - .1, DECK, z1 - .15)], 'dfe3e1', 1.1, 1.6, 4, .07)
        k.rail([(s * 31.85, DECK, z1 - .15), (s * 31.85, DECK, z0 + .15)], 'dfe3e1', 1.1, 1.7, 4, .07)
        for i in range(3):
            q = s * (24.06 + .0 * i)
            k.box(min(q, q + s * .3), max(q, q + s * .3), -1, DECK - .26 * (i + 1) + .2, z1 + i * .75, z1 + (i + 1) * .75, '8b8377', 'b')


def cup(k, x, z):
    """Large plain cup on a saucer, a photo spot without any emblem."""
    with k.at(x, z, -.35, DECK):
        k.lathe([(2.1, 0), (2.1, .16), (0, .16)], 'b7b0a2', 28)
        k.lathe([(1.0, .16), (1.55, .24), (1.86, .42), (1.86, .48), (1.5, .34), (0, .3)], 'f3efe6', 32)
        out = [(.62, .3), (.66, .42), (.98, .62), (1.24, 1.05), (1.36, 1.6), (1.4, 2.15), (1.4, 2.22), (1.3, 2.22), (1.27, 1.95)]
        k.lathe([(r, y, tint('f6f2e9', .82 + .18 * min(1, y / 1.6))) for r, y in out], 'f6f2e9', 32)
        k.lathe([(1.28, 1.98, '6b3f22'), (.75, 2.0, 'a8713f'), (.35, 2.01, 'e2c79c'), (0, 2.02, 'efdcb8')], '6b3f22', 32)
        # Leaf pattern in the milk foam.
        for i in range(4):
            y = -.7 + i * .38
            for s in (1, -1):
                k.face([(0, 2.05, y), (s * (.62 - .1 * i), 2.05, y - .22), (s * (.5 - .1 * i), 2.05, y - .02), (0, 2.05, y + .2)], 'f1e2c4', (0, 1, 0))
        # Handle as a swept tube.
        m = 12
        path = [(1.28 + .72 * sin(pi * t) * (1 - .15 * t), 1.95 - 1.15 * t) for t in [i / m for i in range(m + 1)]]
        for (a, b), (c, d) in zip(path, path[1:]):
            k.beam((a, b, 0), (c, d, 0), .24, .22, 'efeadf', ends=False)
        # Steam in bent rods.
        for i, dx in enumerate((-.45, 0, .45)):
            pts = [(dx + .14 * sin(4 * t + i), 2.3 + 1.1 * t, 0) for t in [j / 7 for j in range(8)]]
            for a, b in zip(pts, pts[1:]):
                k.beam(a, b, .07, .07, 'e4e8e8', ends=False)
        k.box(-.75, .75, .16, .5, 1.75, 1.95, '5b4636', 'b')


def sign(k):
    """Free standing place letters facing the street and the sea."""
    with k.at(-17.5, -3.6, 0, DECK):
        k.box(-3.6, 3.6, 0, .32, -.35, .35, 'cfcabd', 'b')
        for yaw in (0, pi):
            with k.at(0, 0, yaw):
                letters(k, '안목해변', 0, .42, .14, 1.45, '2f6f96', yaw == 0, .13)
        for i in range(4):
            c = -2.44 + i * 1.624
            k.box(c - .66, c + .66, .32, .42, -.1, .1, STEEL, 'b')
            for d in (-.45, .45):
                k.box(c + d - .03, c + d + .03, .4, 1.6, -.1, -.04, 'a9b3b7', 'b')


def kiosk(k):
    """Glass fronted coffee stand with a roof terrace rail."""
    with k.at(17, -1.9, 0, DECK):
        w, d, h = 4.4, 2.5, 3.2
        k.box(-w, w, 0, h, -d, d, 'e9e4d8', 'bt', foot='cfc8b8')
        for s in (1, -1):
            with k.at(0, 0, 0 if s > 0 else pi):
                for i in range(6):
                    a = -w + .3 + i * 1.38
                    k.face([(a, .5, d + .03), (a + 1.28, .5, d + .03), (a + 1.28, 2.45, d + .03), (a, 2.45, d + .03)],
                           ['6a5a48', '6a5a48', 'c9b48f', 'c9b48f'], glow=True)
                    k.box(a - .05, a + .03, .1, 2.6, d, d + .1, '3b3f42', 'nb')
                    k.box(a, a + 1.28, 1.75, 1.8, d + .03, d + .08, '3b3f42', 'nb')
                k.box(-w, w, .1, .5, d, d + .06, 'a4774f', 'nb', vary=.05)
                for i in range(26):
                    a = -w + i * .345
                    k.box(a, a + .04, .1, .5, d + .06, d + .08, '7d583a', 'nbt')
                k.box(-w, w, 2.6, 3.2, d, d + .1, '4a3526', 'n')
                letters(k, '커피거리', 0, 2.64, d + .12, .46, 'fbe7c0', True, .1)
                # Striped awning.
                for i in range(16):
                    a = -w + i * .55
                    c = ['f0ebdf', '3f7f86'][i % 2]
                    k.face([(a, 2.08, d + 1.35), (a + .55, 2.08, d + 1.35), (a + .55, 2.58, d + .1), (a, 2.58, d + .1)], [c, c, tint(c, .85), tint(c, .85)], (0, 1, 0))
                    k.face([(a, 1.88, d + 1.35), (a + .55, 1.88, d + 1.35), (a + .55, 2.08, d + 1.35), (a, 2.08, d + 1.35)], c)
                    k.face([(a, 2.05, d + 1.33), (a + .55, 2.05, d + 1.33), (a + .55, 2.55, d + .1), (a, 2.55, d + .1)], tint(c, .5), (0, -1, 0))
                for x in (-w + .1, w - .1):
                    k.beam((x, 1.9, d + .05), (x, 2.08, d + 1.3), .05, .05, '3b3f42')
        k.box(-w - .3, w + .3, h, h + .16, -d - .3, d + .3, '3f4447', '', top='9da19b')
        k.rail([(-w, h + .16, -d), (w, h + .16, -d), (w, h + .16, d), (-w, h + .16, d), (-w, h + .16, -d)], 'e4e7e5', 1.05, 1.6, 3, .06)
        for x in (-w, w):
            s = 1 if x > 0 else -1
            with k.at(x, 0, s * pi / 2):
                k.box(-1.1, 1.1, .7, 2.3, 0, .05, 'c9c2b2', 'nb')
                k.box(-.95, .95, .85, 2.15, .05, .07, '3a4043', 'nb')
                for j in range(5):
                    k.box(-.8, .1 + .13 * (j % 3), 1.05 + j * .2, 1.1 + j * .2, .07, .075, 'd9d4c6', 'nb')
        # Outdoor stair to the terrace.
        for i in range(17):
            k.box(w + .35 + i * .25, w + .62 + i * .25, 3.14 - i * .19, 3.2 - i * .19, -d, -d + 1, 'a4774f', '')
        for q in (-d, -d + 1):
            k.beam((w + .3, 3.1, q), (w + 4.6, -.02, q), .07, .2, '3b3f42')
            k.beam((w + .3, 4.25, q), (w + 4.6, 1.05, q), .05, .05, 'e4e7e5')
            for i in range(0, 18, 4):
                k.box(w + .4 + i * .25, w + .45 + i * .25, 3.1 - i * .19, 4.2 - i * .187, q - .025, q + .025, 'e4e7e5', 'b')


def vending(k):
    """The coffee machines that started the street, in a plain row under a small roof."""
    with k.at(0, -4, 0, DECK):
        for i in range(6):
            x = -3.4 + i * 1.12
            c = ['8a2f2a', '2f5f7d', 'd9d5ca', '6b4a34', '3c6b54', 'b9822f'][i]
            k.box(x, x + .95, .06, 1.85, -.42, .36, c, 'b', foot=tint(c, .75))
            k.box(x + .07, x + .88, .98, 1.72, .36, .38, 'f0e8d2', 'nb', glow=True)
            for a in range(4):
                for b in range(2):
                    k.box(x + .13 + a * .18, x + .25 + a * .18, 1.1 + b * .3, 1.28 + b * .3, .38, .4, ['7a4a2c', '3a2a20', 'b98a5a'][(a + b + i) % 3], 'nb')
            k.box(x + .3, x + .68, .42, .7, .36, .37, '1f2326', 'nb')
            k.box(x + .74, x + .82, .74, .92, .36, .39, 'c2c7c9', 'nb')
        for x in (-3.7, 3.6):
            k.box(x - .05, x + .05, 0, 2.5, -.5, -.4, DARK, 'b')
            k.beam((x, 2.4, -.45), (x, 2.55, .95), .09, .12, DARK)
        k.face([(-3.95, 2.44, -.6), (3.85, 2.44, -.6), (3.85, 2.66, 1.1), (-3.95, 2.66, 1.1)], '7d8f92', (0, 1, 0))
        k.face([(-3.95, 2.38, -.6), (3.85, 2.38, -.6), (3.85, 2.6, 1.1), (-3.95, 2.6, 1.1)], '6a4f3a', (0, -1, 0))
        k.box(-3.95, 3.85, 2.5, 2.68, 1.08, 1.14, DARK, '')


def furniture(k):
    # Parasol tables.
    for i, (x, z) in enumerate(((-28, 1.5), (-23.5, 2.2), (-10.8, 1.8), (9.8, 2.6), (23.5, 2.6), (27.8, 1.2))):
        with k.at(x, z, .4 * i, DECK):
            c = ['c8553d', 'efe9dc', '3f7f86'][i % 3]
            k.lathe([(.32, 0), (.3, .07), (.03, .1), (.03, 2.45)], STEEL, 8)
            k.lathe([(0, .7), (.45, .71), (.45, .75), (0, .75)], 'd8cbb4', 14)
            for j in range(8):
                a, b = tau * j / 8, tau * (j + 1) / 8
                e = c if j % 2 == 0 else tint(c, 1.12)
                p, q = (1.35 * sin(a), 2.02, 1.35 * cos(a)), (1.35 * sin(b), 2.02, 1.35 * cos(b))
                k.face([p, q, (0, 2.5, 0)], e, (0, 1, 0))
                k.face([p, q, (0, 2.44, 0)], tint(c, .55), (0, -1, 0))
                k.face([(p[0], 1.88, p[2]), (q[0], 1.88, q[2]), q, p], tint(e, .9))
            for j in range(3):
                a = tau * j / 3
                with k.at(.85 * sin(a), .85 * cos(a), a):
                    k.box(-.2, .2, .42, .47, -.2, .2, 'b98d62', '')
                    k.box(-.2, .2, .47, .85, .16, .2, 'b98d62', 'b')
                    for u in (-.16, .16):
                        for v in (-.16, .16):
                            k.box(u - .018, u + .018, 0, .42, v - .018, v + .018, '4a5054', 'bt')
    # Two swing benches that look at the sea.
    for x in (-6, 5.2):
        with k.at(x, 3.2, 0, DECK):
            for s in (-1.15, 1.15):
                k.beam((s, 0, -.7), (s, 2.35, 0), .11, .11, 'f0f1ee')
                k.beam((s, 0, .7), (s, 2.35, 0), .11, .11, 'f0f1ee')
            k.beam((-1.35, 2.4, 0), (1.35, 2.4, 0), .13, .13, 'f0f1ee')
            for s in (-.8, .8):
                k.beam((s, 2.35, 0), (s, .52, .18), .025, .025, '9aa3a6', ends=False)
                k.beam((s, 2.35, 0), (s, .95, -.3), .025, .025, '9aa3a6', ends=False)
            for j in range(4):
                k.box(-.85, .85, .48, .52, -.22 + j * .12, -.12 + j * .12, WOOD, '')
                k.box(-.85, .85, .6 + j * .12, .69 + j * .12, -.29, -.25, WOOD, '')
    # Lamps with a sail shaped arm.
    for x in (-30, -13, 11, 29):
        k.lathe([(.14, DECK), (.14, DECK + .3), (.07, DECK + .4), (.05, 5.6)], 'e8eae7', 8, x, -4.5)
        for i in range(6):
            t, u = i / 6, (i + 1) / 6
            f = lambda v, x=x: (x, 5.55 - .5 * v + .75 * sin(pi * v * .55), -4.5 + 1.7 * v)  # noqa: E731
            k.beam(f(t), f(u), .07, .07, 'e8eae7', ends=False)
        k.box(x - .14, x + .14, 5.62, 5.7, -3.1, -2.6, 'e8eae7', '')
        k.box(x - .11, x + .11, 5.58, 5.62, -3.07, -2.63, 'fff0cf', 't', glow=True)
    # Pines in boxes on the street side, and a viewer on the rail.
    for i, x in enumerate((-25, -9.5, 7.2)):
        k.box(x - 1, x + 1, DECK, DECK + .5, -4.8, -3.2, 'a4774f', 'b', vary=.05)
        k.box(x - .9, x + .9, DECK + .5, DECK + .52, -4.7, -3.3, '5f5140', 'b')
        k.pine(x, -4, 4.4 + .5 * i, (.5, .6), .95, 21 + i, DECK + .4)
    k.lathe([(.2, DECK), (.07, DECK + .12), (.07, DECK + 1.15)], '4f6673', 8, 28, 4.3)
    k.box(27.8, 28.2, DECK + 1.15, DECK + 1.45, 4.05, 4.6, '4a7d9a', '')
    for s in (-.09, .09):
        k.box(28 + s - .06, 28 + s + .06, DECK + 1.22, DECK + 1.38, 4.6, 4.76, '22282c', '')
    # Kerb strip toward the coffee street.
    for i in range(32):
        k.box(-32 + i * 2 + .02, -30.02 + i * 2, -2, .25, -6.6, -5.06, ['b4aea2', 'a7a196', 'bdb7ab'][i % 3], 'b', vary=.05)
    k.box(-32, 32, .25, .5, -5.55, -5.06, 'b4aea2', 'b')


if __name__ == '__main__':
    kit = Kit('Anmok Beach', (.72, .56, .34), .78, 0, 9)
    planks(kit)
    cup(kit, -2.6, -.6)
    sign(kit)
    kiosk(kit)
    vending(kit)
    furniture(kit)
    kit.save('beach-gangneung-anmok')

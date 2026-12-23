"""Haeamjeong hall among the Chuam limestone crags, and the Neungpadae pavilion on the hill.

python3 scripts/blender/gen_hero_donghae_chuam_haeamjeong.py
North up: +X east, +Z south. The hall is the origin and faces the lawn to the south.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_chuam_chotdaebawi import GREY, PALE as LIME, WARM, splinter
from gen_hero_donghae_mukho_lighthouse import Kit

ID = 'donghae-chuam-haeamjeong'
TILE, RIDGE, OLD, OLD_DARK, BOARD = '43474d', '6c6f72', '86654a', '5b422f', '6d5038'
RED, GREEN, OCHRE, PALE = '7d3426', '4c7a63', 'b98842', 'd8d0b8'


def tile_roof(k, hl, hd, rh, gd, eave, crest, wall_x, wall_z, *, wood=OLD, soffit=OLD_DARK, gable=BOARD, tip=PALE, pitch=.34, lift=.38, tile=TILE, rafter=.42):
    """Hipped-and-gabled giwa roof: raised tile rows, ridges, bargeboards and round rafters."""
    def height(t):
        return eave + (crest - eave) * (.62 * t + .38 * t * t)

    def front(x, z):
        t = (hd - z) / hd
        s = min(1, (hd - z) / (hd - gd))
        reach = hl + (rh - hl) * s
        return height(t) + lift * (1 - s) ** 2 * min(1, abs(x) / reach) ** 4 + .22 * min(1, abs(x) / reach) ** 4 * max(0, (gd - z) / gd)

    def side(x, z):
        s = (hl - x) / (hl - rh)
        reach = hd + (gd - hd) * s
        return height(s * (hd - gd) / hd) + lift * (1 - s) ** 2 * min(1, abs(z) / reach) ** 4
    rows = [hd, hd - (hd - gd) * .5, gd, gd * .5, 0]
    for s in (-1, 1):
        for a, b in zip(rows, rows[1:]):
            ra, rb = (hl + (rh - hl) * min(1, (hd - z) / (hd - gd)) for z in (a, b))
            for i in range(8):
                u, v = i / 4 - 1, (i + 1) / 4 - 1
                q = [(u * ra, front(u * ra, a), s * a), (v * ra, front(v * ra, a), s * a), (v * rb, front(v * rb, b), s * b), (u * rb, front(u * rb, b), s * b)]
                k.quad(tile, q[::s], vary=.05)
        n = int(hl / pitch)
        for i in range(-n, n + 1):
            x = i * pitch
            stop = 0 if abs(x) <= rh else hd - (hl - abs(x)) / (hl - rh) * (hd - gd)
            zs = [hd + .05] + [z for z in rows[1:] if z > stop + .05] + [stop]
            for a, b in zip(zs, zs[1:]):
                p, q = (x, front(x, min(a, hd)) + .1, s * a), (x, front(x, b) + .1, s * b)
                for d in (-.085, .085):
                    k.quad(tile, [(p[0] + d, p[1] - .1, p[2]), p, q, (q[0] + d, q[1] - .1, q[2])], vary=.09)
        for sx in (-1, 1):
            m = [(hl, hd), ((hl + rh) / 2, (hd + gd) / 2), (rh, gd), (rh - .02, 0)]
            for (xa, za), (xb, zb) in zip(m, m[1:]):
                k.beam(RIDGE, (sx * xa, front(xa, za) + .1, s * za), (sx * xb, front(xb, zb) + .12, s * zb), .2, .2)
    for sx in (-1, 1):
        xs = [hl, (hl + rh) / 2, rh]
        for a, b in zip(xs, xs[1:]):
            ra, rb = (hd + (gd - hd) * (hl - x) / (hl - rh) for x in (a, b))
            for i in range(4):
                u, v = i / 2 - 1, (i + 1) / 2 - 1
                k.quad(tile, [(sx * a, side(a, u * ra), u * ra), (sx * a, side(a, v * ra), v * ra), (sx * b, side(b, v * rb), v * rb), (sx * b, side(b, u * rb), u * rb)][::-sx], vary=.05)
        n = int(hd / pitch)
        for i in range(-n, n + 1):
            z = i * pitch
            stop = rh if abs(z) <= gd else hl - (hd - abs(z)) / (hd - gd) * (hl - rh)
            p, q = (sx * (hl + .05), side(hl, z) + .1, z), (sx * stop, side(stop, z) + .1, z)
            for d in (-.085, .085):
                k.quad(tile, [(p[0], p[1] - .1, z + d), p, q, (q[0], q[1] - .1, z + d)], vary=.09)
        # Boarded gable set back under the rake.
        x = sx * (rh - .3)
        k.add(gable, [(x, front(rh, gd) - .1, -gd), (x, front(rh, gd) - .1, gd), (x, front(rh, gd / 2), gd / 2), (x, front(rh, 0), 0), (x, front(rh, gd / 2), -gd / 2)], [(0, 1, 2, 3, 4)], shade=lambda *_: .7)
        for s in (-1, 1):
            k.beam(wood, (sx * (rh - .06), front(rh, gd) - .06, s * gd), (sx * (rh - .06), crest - .02, 0), .07, .3)
    k.beam(RIDGE, (-rh, crest + .3, 0), (0, crest + .1, 0), .26, .36)
    k.beam(RIDGE, (rh, crest + .3, 0), (0, crest + .1, 0), .26, .36)
    # Soffit, eave edge and rafters.
    y = eave + .1
    for s in (-1, 1):
        k.quad(soffit, [(-hl, eave - .05 + lift * .7, s * hd), (0, eave - .03, s * hd), (hl, eave - .05 + lift * .7, s * hd), (wall_x, y, s * wall_z), (-wall_x, y, s * wall_z)][::-s], shade=lambda *_: .62)
        k.quad(soffit, [(s * hl, eave - .05 + lift * .7, -hd), (s * hl, eave - .03, 0), (s * hl, eave - .05 + lift * .7, hd), (s * wall_x, y, wall_z), (s * wall_x, y, -wall_z)][::s], shade=lambda *_: .62)
        for run, across in ((hl, False), (hd, True)):
            n = round(run / rafter)
            for i in range(-n, n + 1):
                t = i / n * .96
                up = lift * abs(t) ** 4 * .8
                far, near = (hd, wall_z) if not across else (hl, wall_x)
                w = (wall_x if not across else wall_z) / run
                a, b = (t * run, eave - .1 + up, s * (far - .1)), (t * run * w, y - .1, s * near)
                if across:
                    a, b = (a[2], a[1], a[0]), (b[2], b[1], b[0])
                k.beam(wood, a, b, .1, .1, ends=False)
                if tip != wood:
                    out = (0, s) if not across else (s, 0)
                    c = a[0] + out[0] * .02, a[2] + out[1] * .02
                    k.quad(tip, [(c[0] + u * .06 * out[1], a[1] + v * .06, c[1] - u * .06 * out[0]) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])


def hall(k):
    """Three by two bays of old unpainted pine on a low stone base, lattice doors all round the front."""
    k.push(0, 0, 0, -.05)
    w, d, h, f = 5.9, 3.9, 2.55, .42
    k.box('a39a88', 0, -3, 0, w + 1.9, 3 + f, d + 1.8, vary=.05)
    for i in range(9):
        for s in (-1, 1):
            k.box('958d7d', -3.5 + i * .87, -.4, s * (d / 2 + .9), .82, .8, .14, vary=.13)
    k.box('8f8778', 0, -.3, d / 2 + 1.25, 1.5, .5, .5)
    xs, zs = [-w / 2 + w * i / 3 for i in range(4)], [-d / 2, 0, d / 2]
    for x in xs:
        for z in zs:
            if z == 0 and abs(x) < w / 2 - .1:
                continue
            k.lathe('8b8474', x, z, [(f - .05, .3), (f + .16, .24)], 7, smooth=False)
            k.lathe(OLD, x, z, [(f + .14, .17), (f + h, .15)], 8, caps=(False, False), vary=.1, shade=lambda a, y, c: .78 if y > f + 1 else 1)
            k.box(OLD, x, f + h - .1, z, .42, .28, .42, top=1.25, bottom=True)
    for s in (-1, 1):
        for y, t, q in ((f + .3, .16, .16), (f + h - .32, .24, .16), (f + h + .16, .24, .24)):
            k.box(OLD, 0, y, s * d / 2, w, t, q, bottom=True)
            k.box(OLD, s * w / 2, y, 0, q, t, d, bottom=True)

    def doors(cx, cz, turn, wide, lit):
        k.push(cx, 0, cz, turn)
        k.box(OLD_DARK, 0, f + .46, -.03, wide, h - .8, .06)
        for i in range(2):
            x = (i - .5) * wide / 2
            k.box(OLD, x, f + .5, .02, wide / 2 - .06, .46, .05)
            k.quad('ffdca0' if lit else 'cdbf9f', [(x - wide * .21, f + 1.0, .035), (x + wide * .21, f + 1.0, .035), (x + wide * .21, f + h - .4, .035), (x - wide * .21, f + h - .4, .035)], glow=lit, vary=.05)
            for j in range(4):
                k.box(OLD, x + (j - 1.5) * wide * .14, f + .98, .05, .05, h - 1.36, .04)
            for y in (f + 1.3, f + 1.62, f + 1.94):
                k.box(OLD, x, y, .055, wide * .44, .045, .04)
        k.pop()
    for i in range(3):
        doors(xs[i] + w / 6, d / 2, 0, w / 3 - .34, i == 1)
        k.box('c9bda0', xs[i] + w / 6, f + .46, -d / 2, w / 3 - .3, h - .8, .1)
    for s in (-1, 1):
        doors(s * w / 2, d / 4, s * pi / 2, d / 2 - .34, False)
        k.box('c9bda0', s * w / 2, f + .46, -d / 4, .1, h - .8, d / 2 - .3)
    # Name boards under the eave, without lettering.
    for x, b in ((-1.96, 1.2), (0, 1.0), (1.96, 1.2)):
        k.box('2d2723', x, f + h - .26, d / 2 + .34, b, .42, .06, bottom=True)
    tile_roof(k, w / 2 + 1.05, d / 2 + 1.0, w / 2 - .35, .95, f + h + .22, f + h + 2.05, w / 2, d / 2, tip=OLD)
    k.pop()


def neungpadae(k):
    """Red and green open pavilion on tall stone feet, with an outward-curving balustrade."""
    k.push(79.5, 2.3, 20.3, pi / 2 - .2)
    w, d, h, f = 6.6, 4.4, 2.6, 1.15
    k.box('aaa294', 0, -3, 0, w + 4.5, 3.1, d + 4.5, vary=.04)
    xs, zs = [-w / 2 + w * i / 3 for i in range(4)], [-d / 2, 0, d / 2]
    for x in xs:
        for z in zs:
            if z == 0 and abs(x) < w / 2 - .1:
                continue
            k.box('b5afa3', x, .05, z, .5, .75, .5, top=.72)
            k.lathe(RED, x, z, [(.8, .18), (f + h, .16)], 8, caps=(False, False))
            k.box(GREEN, x, f + h - .12, z, .5, .32, .5, top=1.35, bottom=True)
    k.box('6f5138', 0, f - .12, 0, w + 1.1, .12, d + 1.1, bottom=True)
    for s in (-1, 1):
        k.box(RED, 0, f - .42, s * (d / 2 + .5), w + 1.1, .36, .1, bottom=True)
        k.box(RED, s * (w / 2 + .5), f - .42, 0, .1, .36, d + 1.1, bottom=True)
        for y, t, q, c in ((f + h - .34, .28, .16, GREEN), (f + h - .05, .07, .26, OCHRE), (f + h + .17, .24, .24, RED)):
            k.box(c, 0, y, s * d / 2, w, t, q, bottom=True)
            k.box(c, s * w / 2, y, 0, q, t, d, bottom=True)
        for i in range(12):
            t = (i % 6 + .5) / 6 - .5
            if i < 6:
                k.quad(OCHRE if i % 2 else PALE, [(t * w - .16, f + h - .28, s * (d / 2 + .09)), (t * w + .16, f + h - .28, s * (d / 2 + .09)), (t * w + .16, f + h - .12, s * (d / 2 + .09)), (t * w - .16, f + h - .12, s * (d / 2 + .09))][::s])
    ring = [(w / 2 + .5, -d / 2 - .5), (w / 2 + .5, d / 2 + .5), (.8, d / 2 + .5)], [(-.8, d / 2 + .5), (-w / 2 - .5, d / 2 + .5), (-w / 2 - .5, -d / 2 - .5), (w / 2 + .5, -d / 2 - .5)]
    for run in ring:
        k.tube('8d4a34', [(x * 1.04, f + .72, z * 1.05) for x, z in run], .055, 5)
        for (xa, za), (xb, zb) in zip(run, run[1:]):
            k.beam(RED, (xa, f + .3, za), (xb, f + .3, zb), .06, .42, ends=False)
            n = round(hypot(xb - xa, zb - za) / .6)
            for i in range(n + 1):
                x, z = xa + (xb - xa) * i / n, za + (zb - za) * i / n
                k.beam(RED, (x, f, z), (x * 1.045, f + .7, z * 1.055), .1, .12, ends=False)
    for i in range(3):
        k.box('a39c8e', 0, -.1, d / 2 + 1.9 - i * .42, 1.5, .42 + i * .3, .44)
    k.box('2b2422', 0, f + h - .3, d / 2 + .42, 1.5, .56, .07, bottom=True)
    tile_roof(k, w / 2 + 1.35, d / 2 + 1.3, w / 2 - .5, 1.05, f + h + .24, f + h + 2.35, w / 2, d / 2, wood=GREEN, soffit='7c4a33', gable=RED, tip=OCHRE, pitch=.44)
    k.pop()


# x, z, crown above the lawn, radius, squash, turn
CRAGS = ((6.5, -27.6, 2.4, 4.6, .7, .6), (.7, -20.5, 3.4, 4.6, .7, .5), (11, -33, 1.2, 3.8, .8, 1), (15, -19.5, 4.0, 4.4, .7, -.5),
         (22.5, -19.6, 3.4, 4.2, .7, -.6), (27.6, -26, 1.4, 3.8, .8, .2), (19.6, -11.4, 3.2, 3.4, .7, -.8), (28.4, -9.5, 3.0, 4.4, .7, -.4),
         (36, -18, 2.4, 4.8, .8, .4), (37, .7, 1.8, 3.4, .7, .8), (-12.6, -6.4, 3.4, 2.8, .8, .5), (-17.6, .8, 2.2, 2.6, .8, .2), (-22, -6, 2.6, 3.4, .8, .7),
         (-20, -19.6, 1.8, 4.6, .8, .3), (-31, -20, 1.2, 4.8, .7, .1), (46, -21, 3.0, 5.0, .7, .3), (57, -20, 4.4, 5.6, .7, .5), (70, -25, 4.6, 5.4, .8, .4), (87, -14, 5.4, 5.6, .8, .6))


def build():
    k = Kit(ID, 22)
    hall(k)
    neungpadae(k)
    for i, (x, z, h, r, sz, yaw) in enumerate(CRAGS):
        lean = .3 * cos(i * 2.2), .3 * sin(i * 2.2)
        splinter(k, (LIME, GREY, LIME, WARM)[i % 4], x, z, [(-7, r * 1.15, 0, 0), (-1.6, r * 1.02, 0, 0), (h * .45, r * .82, *lean), (h, r * .42, lean[0] * 2, lean[1] * 2)], 11, seed=40 + i, rough=.2, jag=.28, sz=sz, yaw=yaw, dark=.5)
    # Standing stones beside the hall, the marker slab and the path across the lawn.
    for i, (x, z, r, h) in enumerate(((-6.4, 1.6, 1.0, 2.9), (-7.8, 3.2, .9, 1.5), (-9.6, 4.6, 1.7, 2.6), (3.4, 3.7, .4, .6), (7.4, -3.6, 1.2, 1.8))):
        splinter(k, LIME, x, z, [(-2, r * 1.1, 0, 0), (h * .5, r, .1, 0), (h, r * .5, .15, 0)], 7, seed=70 + i, rough=.2, jag=.12, dark=.6)
    k.box('8c8a84', -2.4, -.2, 4.3, .5, 1.1, .16, top=.96)
    for i in range(9):
        z = 5.6 + i * 1.32
        k.box('a9a08e', 1.8 + .06 * (i % 2), -1.6, z, 2.1, 1.98 + .008 * (z - 5), 1.24, vary=.09)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()

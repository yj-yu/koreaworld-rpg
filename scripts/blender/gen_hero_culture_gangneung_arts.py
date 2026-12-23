"""Gangneung Arts Center: the 2017 cube of fritted glass beside the older tiled-roof culture hall.

python3 scripts/blender/gen_hero_culture_gangneung_arts.py
node scripts/regional-landmarks/gangwon/finish.mjs culture-gangneung-arts

+Z faces the entrance court and the road. The architects describe a plain modern volume,
a cube of light with a stone pattern in fritted glass, next to the traditional hall.
All dimensions and elevations are estimates.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint  # noqa: E402

FRIT = ['d9dcd9', 'cdd2d1', 'e2e4e0', 'c2c9ca', 'd3d6d0']
STONE, STEEL, TIMBER = 'b3aca0', '7f8b92', '8a4a35'


def cube(k):
    x, z, h, base = 23, 22, 21, 5.4
    k.box(-x, x, -6, .05, -z, z, '8f8a80', 'b', foot='6e6a62')
    k.box(-x + .2, x - .2, base, h - .1, -z + .2, z - 2.75, '39444c', 'bt')
    for a, b, lo, hi in ((-x + .2, -11.5, base, h), (11.5, x - .2, base, h), (-11.5, 11.5, base, base + 1.95), (-11.5, 11.5, base + 11.7, h)):
        k.box(a, b, lo, hi - .1, z - 2.75, z - .2, '39444c', 'bn')
    faces = [(0, 0, z, 2 * x), (pi / 2, x, 0, 2 * z), (-pi / 2, -x, 0, 2 * z), (pi, 0, -z, 2 * x)]
    for s, (yaw, ox, oz, length) in enumerate(faces):
        with k.at(ox, oz, yaw):
            n = 20
            w = length / n
            rows = 8
            hh = (h - base) / rows
            for r in range(rows):
                y = base + r * hh
                for i in range(n):
                    a = -length / 2 + i * w
                    # The front opens in a tall framed window onto the foyer.
                    if s == 0 and 5 <= i < 15 and 1 <= r < 6:
                        continue
                    t = k.rng.random()
                    c = FRIT[(i * 7 + r * 3 + s) % 5]
                    lit = t < (.42 if s < 3 else .12)
                    d = .02 + .03 * ((i + r) % 2)
                    lo, hi = tint(c, .9 + .012 * r), tint(c, 1.02)
                    k.face([(a + .035, y + .035, d), (a + w - .035, y + .035, d), (a + w - .035, y + hh - .035, d), (a + .035, y + hh - .035, d)],
                           [lo, tint(lo, .97), hi, tint(hi, .97)], glow=lit)
                    # Veins printed across neighbouring panes.
                    if (i * 5 + r * 11 + s) % 3 != 2:
                        u0, u1 = k.rng.uniform(.05, .5), k.rng.uniform(.5, .95)
                        v0, v1 = k.rng.uniform(.05, .45), k.rng.uniform(.5, .95)
                        if (i + r) % 2:
                            v0, v1 = v1, v0
                        p, q = (a + u0 * w, y + v0 * hh), (a + u1 * w, y + v1 * hh)
                        e = k.rng.uniform(.04, .11)
                        k.face([(p[0], p[1] - e, d + .012), (q[0], q[1] - e * .4, d + .012), (q[0], q[1] + e * .4, d + .012), (p[0], p[1] + e, d + .012)],
                               '9aa4a6', (0, 0, 1))
            for i in range(0, n + 1, 5):
                a = -length / 2 + i * w
                k.box(a - .05, a + .05, base, h, 0, .2, 'eef0ee', 'nb')
            k.box(-length / 2 - .22, length / 2 + .22, h - .12, h + .5, -.6, .24, 'e6e8e5', '')
            k.box(-length / 2 - .22, length / 2 + .22, base - .5, base, -.2, .24, 'c8ccca', '')
            # Ground floor behind the overhang.
            if s == 3:
                k.box(-length / 2, length / 2, .05, base - .5, -.4, 0, STONE, 'bt')
                for i in (-12, 0, 12):
                    k.box(i - 2, i + 2, .05, 3.8, 0, .06, '5c666c', 'nb')
                continue
            dz = -3.2 if s == 0 else -1.2
            k.face([(-length / 2 + 1, .05, dz), (length / 2 - 1, .05, dz), (length / 2 - 1, base - .5, dz), (-length / 2 + 1, base - .5, dz)],
                   ['6d6a5d', '6d6a5d', 'cfbf98', 'cfbf98'], glow=True)
            k.face([(-length / 2, base - .5, dz), (length / 2, base - .5, dz), (length / 2, base - .5, 0), (-length / 2, base - .5, 0)], 'bcbdb6', (0, -1, 0))
            m = 15
            for i in range(m + 1):
                a = -length / 2 + 1 + i * (length - 2) / m
                k.box(a - .05, a + .05, .05, base - .5, dz, dz + .18, STEEL, 'nbt')
            for y in (.05, 2.7):
                k.box(-length / 2 + 1, length / 2 - 1, y, y + .14, dz, dz + .16, STEEL, 'nb')
            for i in range(5):
                a = -length / 2 + 1.2 + i * (length - 2.4) / 4
                k.lathe([(.42, .05), (.42, base - .5)], 'd6d7d1', 12, a, -.75)
    # Foyer window: reveal, galleries, balustrades and hanging lamps.
    w, y0, y1 = 11.5, base + (h - base) / 8, base + 6 * (h - base) / 8
    with k.at(0, z, 0):
        k.face([(-w, y0, -2.6), (w, y0, -2.6), (w, y1, -2.6), (-w, y1, -2.6)], ['8d6f4c', '8d6f4c', 'd7ba86', 'd7ba86'], glow=True)
        for a, b, o in ((-w, -w, 1), (w, w, -1)):
            k.face([(a, y0, -2.6), (a, y0, .1), (a, y1, .1), (a, y1, -2.6)], 'e4e2da', (o, 0, 0))
        k.face([(-w, y1, -2.6), (w, y1, -2.6), (w, y1, .1), (-w, y1, .1)], 'cfcdc4', (0, -1, 0))
        k.face([(-w, y0, -2.6), (w, y0, -2.6), (w, y0, .1), (-w, y0, .1)], 'a88a66', (0, 1, 0))
        for y in (y0 + 3.2, y0 + 6.4):
            k.box(-w, w, y, y + .3, -2.6, -.9, 'e8e6de', '')
            k.box(-w, w, y + .3, y + 1.25, -.98, -.94, 'a8bcc2', 'b')
            k.box(-w, w, y + 1.25, y + 1.32, -1.02, -.9, 'd8dcdb', '')
        for i in range(12):
            k.box(-9 + i * .8, -8.2 + i * .8, y0 + .27 * i, y0 + .27 * (i + 1), -1.9, -1.1, 'c7b08c', '')
        for i in range(23):
            a = -w + i * 2 * w / 22
            k.box(a - .045, a + .045, y0, y1, -.1, .16, 'eef0ee' if i % 2 == 0 else 'b9c1c3', 'nb')
        for i in range(9):
            a = -8 + i * 2
            y = y1 - 1.2 - .7 * (i % 3)
            k.box(a - .012, a + .012, y, y1, -1.7, -1.676, '6c7478', 'bt')
            k.lathe([(0, y - .3), (.3, y - .12), (.22, y + .1), (0, y + .16)], 'fff0cf', 8, a, -1.69, glow=True)
        for a, b, c, d in ((-w - .3, w + .3, y0 - .3, y0), (-w - .3, w + .3, y1, y1 + .3), (-w - .3, -w, y0, y1), (w, w + .3, y0, y1)):
            k.box(a, b, c, d, 0, .5, 'f0f1ee', '')
        letters(k, '강릉아트센터', -8.2, h - 1.62, .1, 1.35, '22323c', True, .14)
    # Roof: recessed stage house, plant and solar rows.
    k.face([(-x, h + .3, z), (x, h + .3, z), (x, h + .3, -z), (-x, h + .3, -z)], '9ba19e', (0, 1, 0))
    k.box(-11, 11, h + .3, h + 4.6, -17, -5, 'c9cdca', 'b', top='8f9693')
    for i in range(18):
        k.box(-11 + i * 1.25, -10.9 + i * 1.25, h + .3, h + 4.6, -5, -4.92, 'aab1b1', 'nb')
    for i in range(6):
        for j in range(2):
            a, b = -18 + i * 6, 2 + j * 7
            k.face([(a, h + .6, b + 3), (a + 5, h + .6, b + 3), (a + 5, h + 1.7, b), (a, h + 1.7, b)], '2f4964', (0, 1, 0))
            k.face([(a, h + .5, b + 3), (a + 5, h + .5, b + 3), (a + 5, h + 1.6, b), (a, h + 1.6, b)], '6c7478', (0, -1, 0))
            for q in (a + .3, a + 4.6):
                k.box(q, q + .1, h + .3, h + 1.6, b + .05, b + .15, STEEL, 'b')
    for i in range(4):
        k.box(14, 17, h + .3, h + 2, -16 + i * 4, -13.4 + i * 4, 'b9bfbe', 'b')


def giwa(k, hw, hd, y, rise, ridge, segs=5, pitch=1.6):
    """Concave hipped tile roof with corrugated courses. Eave corners lift."""
    def prof(t):
        return rise * (.55 * t + .45 * t * t)
    inner = (hw - (hd - 0), 0)
    for face in range(4):
        long = face % 2 == 0
        L, D = (hw, hd) if long else (hd, hw)
        yaw = face * pi / 2
        n = round(2 * L / pitch)
        top = (hw - hd) if hw > hd else 0
        reach = D if long else hd
        end = ridge if long else 0
        with k.at(0, 0, yaw):
            def pt(i, t, up=0):
                u = -1 + 2 * i / n
                edge = L + (end - L) * t
                lift = .9 * abs(u) ** 4 * (1 - t) ** 2
                zz = D + ((0 if long else ridge_at) - D) * t
                return u * edge, y + prof(t) + lift + up, zz
            ridge_at = 0 if long else ridge_z(hw, hd, ridge)
            for i in range(n):
                c = ['3d444b', '454d55', '383f46', '414951'][(i * 3 + face) % 4]
                for s in range(segs):
                    a, b = s / segs, (s + 1) / segs
                    kk = .82 + .3 * b
                    m = [tuple((p + q) / 2 for p, q in zip(pt(i, t), pt(i + 1, t))) for t in (a, b)]
                    m = [(p[0], p[1] + .2 * (1 - .4 * t), p[2]) for p, t in zip(m, (a, b))]
                    k.face([pt(i, a), m[0], m[1], pt(i, b)], tint(c, kk * 1.12), (0, 1, 0))
                    k.face([m[0], pt(i + 1, a), pt(i + 1, b), m[1]], tint(c, kk * .8), (0, 1, 0))
                p, q = pt(i, 0), pt(i + 1, 0)
                k.face([(p[0], p[1] - .42, p[2] - .1), (q[0], q[1] - .42, q[2] - .1), q, p], '6b5548', (0, 0, 1))
                k.face([(p[0], p[1] - .42, p[2] - .1), (q[0], q[1] - .42, q[2] - .1), (q[0] * .9, y - .1, D - 3), (p[0] * .9, y - .1, D - 3)], '5a3f33', (0, -1, 0))
                m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)
                k.box(m[0] - .1, m[0] + .1, m[1] - .34, m[1] - .12, m[2] - 2, m[2] - .02, '93705a', 't')
            # Hip ridge down the right hand corner.
            pts = [pt(n, s / segs, .22) for s in range(segs + 1)]
            for p, q in zip(pts, pts[1:]):
                k.beam(p, q, .5, .5, '2f353b', ends=False)
            k.beam(pts[0], tuple(v + d for v, d in zip(pts[0], (.35, .4, .35))), .4, .5, 'c9c4b8')
    return y + rise


def ridge_z(hw, hd, ridge):
    return ridge


def old_hall(k):
    """The former culture hall, a masonry auditorium under one large tiled roof."""
    with k.at(62, -6, .225):
        w, d, h = 16.5, 27, 10.4
        k.box(-w - 1, w + 1, -8, .5, -d - 1, d + 1, '8f897e', 'b', foot='6f6a61')
        k.box(-w, w, .5, h, -d, d, 'd5cbb8', 'bt', foot='b5aa97')
        for yaw, length, off, n in ((0, 2 * w, d, 7), (pi / 2, 2 * d, w, 11), (-pi / 2, 2 * d, w, 11), (pi, 2 * w, d, 7)):
            with k.at(0, 0, yaw):
                bw = length / n
                for i in range(n + 1):
                    a = -length / 2 + i * bw
                    k.box(a - .38, a + .38, .5, h - .9, off, off + .5, TIMBER, 'nb', foot='6f3b2b')
                    k.box(a - .55, a + .55, .5, 1.1, off, off + .68, 'a79f92', 'nb')
                    k.box(a - 1.0, a + 1.0, h - 1.5, h - 1.1, off, off + .7, '3f6a5c', 'n')
                    k.box(a - .7, a + .7, h - 1.1, h - .7, off, off + 1.0, '8e4534', 'n')
                k.box(-length / 2, length / 2, h - .9, h - .2, off, off + .45, '3f6a5c', 'n')
                k.box(-length / 2, length / 2, h - 2.1, h - 1.75, off, off + .3, '8e4534', 'n')
                for i in range(n):
                    a = -length / 2 + (i + .5) * bw
                    door = yaw == 0 and i in (2, 3, 4)
                    lo, hi = (.6, 4.2) if door else (2.2, 5.0)
                    lit = door or i % 3 == 0
                    k.box(a - bw * .33, a + bw * .33, lo - .15, hi + .15, off, off + .12, '5f3a2b', 'nb')
                    k.face([(a - bw * .3, lo, off + .14), (a + bw * .3, lo, off + .14), (a + bw * .3, hi, off + .14), (a - bw * .3, hi, off + .14)],
                           ['8d7f60', '8d7f60', 'd9c79b', 'd9c79b'] if lit else ['37474f', '37474f', '6b838c', '6b838c'], glow=lit)
                    for j in range(1, 4):
                        q = a - bw * .3 + j * bw * .15
                        k.box(q - .04, q + .04, lo, hi, off + .14, off + .2, '5f3a2b', 'nbt')
                    for y in ((lo + hi) / 2, hi - .6):
                        k.box(a - bw * .3, a + bw * .3, y - .04, y + .04, off + .14, off + .2, '5f3a2b', 'nb')
                    k.box(a - bw * .33, a + bw * .33, 6, 7.6, off, off + .08, 'c4b8a3', 'nb')
        # Main roof turned so its ridge follows the long axis.
        with k.at(0, 0, pi / 2, 0):
            top = giwa(k, d + 3, w + 3, h + .1, 8.2, 13.5)
            k.box(-13.9, 13.9, top - .3, top + .75, -.45, .45, '2f353b', 'b')
            k.box(-13.9, 13.9, top + .1, top + .22, -.5, .5, 'c9c4b8', 'bt')
            for s in (-1, 1):
                k.box(s * 13.9 - .4, s * 13.9 + .4, top - .3, top + 1.7, -.5, .5, '2f353b', 'b')
        # Front terrace and steps.
        k.box(-9, 9, -6, .45, d + 1, d + 6, 'a49d91', 'b')
        k.steps(-9, 9, d + 6, d + 9, -1.4, .45, 11, STONE, -6)
        for s in (-1, 1):
            k.box(s * 9.4 - .4, s * 9.4 + .4, -6, 1.3, d + 1, d + 9, 'bbb4a7', 'b')


def link(k):
    """Low stone wing between the halls with a gallery window strip."""
    with k.at(38, 0, .225):
        k.box(-4.5, 4.5, -7, 8.6, -21, 21, 'bcb6a9', 'b', top='8f9693', foot='99938a')
        for s in (1, -1):
            for i in range(14):
                for y in (1.4, 5.2):
                    a = -20 + i * 2.95
                    k.box(s * 4.5 - .05, s * 4.5 + .05, y, y + 2.1, a, a + 2.1, '4c626d', 'bt', glow=(i + int(y)) % 3 == 0)
        with k.at(0, 21, 0):
            k.face([(-3.9, .3, .05), (3.9, .3, .05), (3.9, 7.4, .05), (-3.9, 7.4, .05)], ['6d6a5d', '6d6a5d', 'c9ba94', 'c9ba94'], glow=True)
            for i in range(7):
                k.box(-3.95 + i * 1.3, -3.85 + i * 1.3, .3, 7.4, .05, .22, STEEL, 'nb')
            for y in (2.8, 5.1):
                k.box(-3.9, 3.9, y, y + .12, .05, .2, STEEL, 'nb')
            k.box(-5, 5, 7.4, 7.8, 0, 2.4, 'e6e8e5', '')
        k.box(-4.7, 4.7, 8.6, 9.1, -21.2, 21.2, 'd8d6cd', '')


def court(k):
    """Entrance court with broad steps, light posts, benches and pines."""
    for i in range(-12, 12):
        for j in range(5):
            k.box(i * 2 + .02, i * 2 + 1.98, -.3, .04, 22.3 + j * 2, 24.26 + j * 2, ['b9b3a7', 'aba599', 'c3bdb1', 'a09a8f'][(i * 3 + j) % 4], 'bnwes' if j < 4 else 'bnwe', vary=.04)
    k.box(-24, 24, -6, -.02, 22, 32.3, '8f8a80', 'bt', foot='6e6a62')
    k.steps(-18, 18, 32.3, 35, -1.5, .04, 9, 'bdb7ab', -6)
    for s in (-1, 1):
        k.box(s * 21 - 3, s * 21 + 3, -6, .5, 32.3, 35, 'a7a094', 'b')
        k.box(s * 21 - 2.7, s * 21 + 2.7, .5, .56, 32.5, 34.8, '5e7a44', 'b')
        k.pine(s * 21.2, 33.6, 6 + s * .5, (.4 * s, .3), 1, 30 + s, .5)
    k.beam((0, .3, 32.3), (0, -1.3, 35), .06, .06, STEEL)
    for i in range(6):
        for z in (25.2, 30.6):
            k.box(-15.2 + i * 6, -14.8 + i * 6, .04, .9, z - .2, z + .2, 'd2d5d1', 'b')
            k.box(-15.22 + i * 6, -14.78 + i * 6, .7, .82, z - .22, z + .22, 'fff0cf', 'bt', glow=True)
    for x in (-19, 19):
        k.box(x - 1.6, x + 1.6, .04, .5, 25, 25.7, 'c7c2b6', 'b')
        k.box(x - 1.55, x + 1.55, .5, .56, 25.02, 25.68, 'a4774f', 'b')
    # Poster stands with plain colour fields.
    for i, c in enumerate(('b5533c', '35607e', 'c79a3f')):
        with k.at(-20.5 + i * 2.4, 29.3, .15):
            k.box(-.85, .85, .04, 2.6, -.09, .09, '4a5257', 'b')
            k.box(-.72, .72, .5, 2.45, .09, .11, c, 'nb')
            k.box(-.5, .2, .8, .95, .11, .12, 'f0ead9', 'nb')
            k.box(-.5, .4, 1.05, 1.15, .11, .12, 'f0ead9', 'nb')


if __name__ == '__main__':
    kit = Kit('Gangneung Arts Center', (.6, .54, .42), .6, .03, 17)
    cube(kit)
    link(kit)
    old_hall(kit)
    court(kit)
    kit.save('culture-gangneung-arts')

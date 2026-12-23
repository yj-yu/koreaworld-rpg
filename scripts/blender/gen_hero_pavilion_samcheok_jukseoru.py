"""Jukseoru pavilion over natural bedrock, Samcheok. python3 scripts/blender/gen_hero_pavilion_samcheok_jukseoru.py

+Z is the garden front. The plan is drawn on a 15 by 5.4 m module and then widened by WIDEN, so the
roof covers the 21.5 by 10.5 m seen from above.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit, noise
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, bracket, parts
from gen_hero_donghae_chuam_haeamjeong import tile_roof

ID = 'pavilion-samcheok-jukseoru'
XS = [-7.35 + 2.1 * i for i in range(8)]
YS = (-2.7, 0, 2.7)
FLOOR = 3.05
HEAD = 5.75
RED, GREEN, OCHRE, PALE, DECK, INK = '7d3426', '4c7a63', 'b98842', 'd8d0b8', '7a5a3c', '2b2422'
STONE = '8f897c'
WIDEN = 1.17


def bedrock(x, z):
    """Top of the uneven limestone outcrop under the posts."""
    return .95 + .55 * noise(x * .33 + 4, z * .5) + .35 * noise(x * .9, z * 1.1, 3) + .05 * x - .1 * z


def rocks(k):
    # The outcrop is one continuous faceted shelf, broken by taller joints at its edges.
    nx, nz = 20, 10
    def at(i, j):
        x, z = -10.6 + i * 1.08, -5.9 + j * 1.26
        edge = min(i, nx - i, (j) * 1.3, (nz - j) * 1.3)
        y = bedrock(x, z) + .22 * noise(x * 1.9, z * 1.9, 8)
        y = y if edge > 2.5 else y * edge / 2.5 - (2.5 - edge) * 1.1
        return x + .25 * noise(i * 2.1, j, 5), y, z + .25 * noise(i, j * 2.1, 9)
    grid = [[at(i, j) for i in range(nx + 1)] for j in range(nz + 1)]
    for j in range(nz):
        for i in range(nx):
            a, b, c, d = grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]
            for f in ([(a, c, b), (a, d, c)] if (i + j) % 2 else [(a, d, b), (b, d, c)]):
                y = sum(p[1] for p in f) / 3
                k.add(STONE, f, [(0, 1, 2)], vary=.1,
                      shade=lambda x, yy, z, y=y: .68 + .26 * min(1.3, max(0, yy + .3)) + .12 * noise(x * 2.3, yy, z * 2.3))
    # Cliff blocks on the river side and boulders by the two entrances.
    for x, z, r, h, s in ((-9.6, -5.6, 1.7, 1.7, 1), (-6.4, -6.5, 2.0, 1.3, 2), (-2.6, -6.3, 1.6, 1.9, 3), (1.4, -6.7, 2.1, 1.2, 4),
                          (5.2, -6.2, 1.7, 1.7, 5), (8.8, -5.9, 2.0, 2.2, 6), (11.2, -2.8, 1.5, 2.4, 7), (11.4, .9, 1.3, 1.7, 8),
                          (-11.2, 2.9, 1.2, 1.5, 9), (8.8, 5.3, 1.2, 1.2, 10), (-6.2, 5.0, .9, .7, 11), (2.4, 5.5, .8, .6, 12)):
        k.rock('857f73', x, z, [(-4.5, r * 1.35), (-.4, r * 1.15), (h * .45, r), (h * .85, r * .8), (h, r * .5)], 7, seed=s, rough=.34)


def timber(k):
    def post(x, z, y0, y1, r, belly=1.06):
        k.lathe(RED, x, z, [(y0, r), (y0 + (y1 - y0) * .4, r * belly), (y1, r * .92)], 6, caps=(False, False),
                shade=lambda a, y, c: .72 + .28 * min(1, (y - y0) * .9))
    # Lower posts of many lengths: bare rock and set stones alternate under them.
    for i, x in enumerate(XS):
        for z in YS:
            if z == 0 and i in (2, 4, 5):
                continue
            top = bedrock(x, z)
            if (i + YS.index(z)) % 2:
                k.lathe('a29b8d', x, z, [(top - .7, .42), (top + .12, .38), (top + .2, .3)], 6, smooth=False, start=i, vary=.1)
                top += .16
            post(x, z, top - .75, FLOOR - .3, .2)
    for z in YS:
        k.box(RED, 0, FLOOR - .42, z, 15.5, .3, .26, bottom=True)
    for x in XS:
        k.box(RED, x, FLOOR - .3, 0, .2, .22, 7.1, bottom=True)
        for s in (-1, 1):
            k.box(PALE, x, FLOOR - .29, s * 3.56, .19, .2, .02)
    # Well-pattern floor: long sleepers with short boards let in between them.
    k.box('5c4630', 0, FLOOR - .1, 0, 16.5, .08, 7.05, bottom=True)
    for i in range(16):
        x = -7.725 + i * 1.03
        k.box('6c4f35', x - .515, FLOOR - .02, 0, .16, .05, 7.0)
        for j in range(7):
            z = -3 + j * 1.0
            k.quad(DECK, [(x + a * .43, FLOOR + .02, z + b * .485) for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1))],
                   vary=.18, shade=lambda a, b, c, z=z: .8 if c < z else 1)
    for s in (-1, 1):
        k.box(RED, 0, FLOOR - .2, s * 3.5, 16.6, .24, .12, bottom=True)
        k.box(RED, s * 8.25, FLOOR - .2, 0, .12, .24, 7.1, bottom=True)
    # Upper posts, painted lintels and flower blocks.
    for x in XS:
        for z in YS:
            if z == 0 and abs(x) < 7:
                continue
            post(x, z, FLOOR + .02, HEAD, .18)
    for z in (-2.7, 2.7):
        s = 1 if z > 0 else -1
        for y, h, c, d in ((HEAD - .34, .3, GREEN, .2), (HEAD - .04, .07, OCHRE, .32), (HEAD + .03, .1, RED, .42),
                           (HEAD + .66, .24, GREEN, .22), (HEAD + .9, .06, OCHRE, .24)):
            k.box(c, 0, y, z, 15.2, h, d, bottom=True)
        for i in range(7):
            x = XS[i] + 1.05
            for dx in (-.72, .72):
                k.quad(OCHRE, [(x + dx + a, HEAD - .19 + b, z + s * .106) for a, b in ((-.12, 0), (0, -.1), (.12, 0), (0, .1))][::s])
                k.quad(PALE, [(x + dx + a * .5, HEAD - .19 + b * .5, z + s * .109) for a, b in ((-.12, 0), (0, -.1), (.12, 0), (0, .1))][::s])
            k.box(PALE, x, HEAD + .14, z, 1.62, .5, .04)
            k.lathe(GREEN, x, z, [(HEAD + .13, .2), (HEAD + .36, .26), (HEAD + .62, .13)], 5, sz=.5, smooth=False)
    for x in (-7.35, 7.35):
        for y, h, c, d in ((HEAD - .34, .3, GREEN, .2), (HEAD - .04, .07, OCHRE, .32), (HEAD + .66, .24, GREEN, .22)):
            k.box(c, x, y, 0, d, h, 5.6, bottom=True)
    # Tie beams, short king posts and the ridge plate seen from the open floor.
    for x in XS:
        k.box(RED, x, HEAD + .55, 0, .3, .36, 5.9, bottom=True)
        k.box(RED, x, HEAD + 1.45, 0, .24, .26, 2.8, bottom=True)
        for z in (-1.3, 1.3):
            k.box(GREEN, x, HEAD + .9, z, .3, .56, .3)
        k.box(GREEN, x, HEAD + 1.7, 0, .5, .72, .16)
    k.box(RED, 0, HEAD + 2.35, 0, 13.5, .22, .24, bottom=True)
    for z in (-1.3, 1.3):
        k.box(RED, 0, HEAD + 1.68, z, 14.4, .22, .22, bottom=True)
    # Rafters of the open ceiling.
    for i in range(13):
        x = -7.1 + i * 1.18
        for s in (-1, 1):
            k.beam(OCHRE if i % 2 else 'a97a3d', (x, HEAD + 1.95, s * 1.25), (x, HEAD + 1.0, s * 3.2), .1, .1, ends=False)
            k.beam('a97a3d', (x, HEAD + 2.6, s * .06), (x, HEAD + 1.93, s * 1.35), .1, .1, ends=False)


def railing(k):
    """Gyeja railing with outward curved stiles. The two gable ends stay open at the entrances."""
    runs = [((-8.2, 3.45), (8.2, 3.45), (0, 1)), ((-8.2, -3.45), (8.2, -3.45), (0, -1))]
    for s in (-1, 1):
        runs += [((s * 8.2, -3.45), (s * 8.2, -1.0), (s, 0)), ((s * 8.2, 1.0), (s * 8.2, 3.45), (s, 0))]
    for a, b, (nx, nz) in runs:
        length = abs(b[0] - a[0]) + abs(b[1] - a[1])
        n = max(2, round(length / 1.35))
        for y, out, w, h, c in ((.05, .0, .1, .1, RED), (.3, .015, .05, .06, GREEN), (.62, .1, .12, .06, RED)):
            k.beam(c, (a[0] + nx * out, FLOOR + y, a[1] + nz * out), (b[0] + nx * out, FLOOR + y, b[1] + nz * out), w, h)
        k.beam('8d4a34', (a[0] - .1 * abs(nz) + nx * .17, FLOOR + .8, a[1] - .1 * abs(nx) + nz * .17),
               (b[0] + .1 * abs(nz) + nx * .17, FLOOR + .8, b[1] + .1 * abs(nx) + nz * .17), .09, .09)
        for i in range(n + 1):
            x, z = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
            pts = [(x + nx * o, FLOOR + y, z + nz * o) for y, o in ((-.12, .06), (.24, .12), (.78, .17))]
            for p, q in zip(pts, pts[1:]):
                k.beam(RED, p, q, .07, .09, ends=False)
        for i in range(n):
            t = (i + .5) / n
            x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            k.box(GREEN, x, FLOOR + .1, z, .62 if nz else .03, .19, .03 if nz else .62)
            o = .02
            k.quad(INK, [(x + nx * o + nz * a * .09, FLOOR + .19 + b * .05, z + nz * o - nx * a * .09)
                         for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])


# Block strokes on a 10 by 10 grid, drawn for this board.
GLYPHS = {
    '竹': [(2.6, 0, 1, 3.4), (1.6, 2.4, 4.6, 2.4), (2.9, 2.4, 2.9, 9.6), (7.2, 0, 5.8, 3.4), (6.3, 2.4, 9.6, 2.4), (7.9, 2.4, 7.9, 9.8), (7.9, 9.8, 6.9, 9)],
    '西': [(.4, 1, 9.6, 1), (3.7, 1, 3.5, 5), (6.3, 1, 6.3, 5), (6.3, 5, 8.2, 5), (1.2, 3.2, 1.2, 9.4), (8.8, 3.2, 8.8, 9.4), (1.2, 3.2, 8.8, 3.2), (1.2, 9.2, 8.8, 9.2), (3.5, 5, 2, 6.4)],
    '樓': [(0, 3, 3.3, 3), (1.7, 0, 1.7, 10), (1.7, 3.3, 0, 7.3), (4.4, .8, 9, .8), (4.4, .8, 4.4, 3.4), (9, .8, 9, 3.4), (3.6, 2.1, 9.8, 2.1),
          (4.4, 3.4, 9, 3.4), (6.7, 0, 6.7, 5.9), (4.3, 4.5, 9.1, 4.5), (4.3, 5.9, 9.1, 5.9), (3.4, 7.1, 10, 7.1), (6, 6.3, 4.9, 8.1), (4.9, 8.1, 9.5, 10), (8.6, 7.1, 3.7, 10)],
}


def plaque(k):
    y, z = HEAD + .02, 3.36
    k.box(RED, 0, y - .06, z, 2.5, 1.02, .1, bottom=True)
    k.box(INK, 0, y + .02, z + .055, 2.3, .86, .02)
    for i, g in enumerate('樓西竹'):
        cx = (i - 1) * .72
        for n, (a, b, c, d) in enumerate(GLYPHS[g]):
            k.beam(PALE, (cx + (a - 5) * .056, y + .45 + (5 - b) * .066, z + .075 + n * .0004),
                   (cx + (c - 5) * .056, y + .45 + (5 - d) * .066, z + .075 + n * .0004), .008, .042)
    for s in (-1, 1):
        k.beam(RED, (s * .9, y + .9, z), (s * .9, y + 1.1, z - .45), .05, .05)


def absorb(k, group):
    """Take the shared Z-up timber and tile parts into this model."""
    verts, polys, colors, soft = parts.pop(group)
    matte = k.layers[False]
    base = len(matte[0])
    matte[0].extend((x, z, -y) for x, y, z in verts)
    for f, c, s in zip(polys, colors, soft):
        matte[1].append(tuple(i + base for i in f))
        matte[2].append([tuple(c[:3])] * len(f))
        matte[3].append(s)


def build():
    PALETTE.update(tile=(.085, .094, .108), ridge=(.17, .175, .18), jade=(.075, .19, .135), trim=(.2, .33, .26),
                   wood=(.2, .04, .024), ochre=(.45, .24, .07))
    k = Kit(ID, 11)
    rocks(k)
    timber(k)
    railing(k)
    plaque(k)
    for x in XS:
        for s in (-1, 1):
            bracket(ID, x, s * 2.7, HEAD + .1, s, 1, 1)
    for s in (-1, 1):
        for z in (-2.7, 0, 2.7):
            bracket(ID, s * 7.35, z, HEAD + .1, s, 0, 1)
    absorb(k, ID)
    tile_roof(k, 9.15, 4.55, 6.6, 1.95, HEAD + .8, HEAD + 3.3, 7.35, 2.7, wood=GREEN, soffit='5d4a39', gable=RED, tip=OCHRE, pitch=.56, lift=.45, tile='5b5e61', rafter=.62)
    # Ridge tiles stand proud of the crest, with end blocks on the ridge and the descending ridges.
    for s in (-1, 1):
        k.box('5e6164', s * 6.6, HEAD + 3.55, 0, .3, .62, .34, top=.8)
        # Stepping stones from the garden to each open end.
        for i in range(5):
            k.box('a39c8e', s * (8.75 + i * .42), .2 - i * .4 - .5, .1 * s, .5, FLOOR - 1.3 * (i > 9) - .75 - i * .22, 1.9 - .1 * (i % 2), vary=.12)
    verts = k.layers[False][0]
    verts[:] = [(x * WIDEN, y, z * WIDEN) for x, y, z in verts]
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()

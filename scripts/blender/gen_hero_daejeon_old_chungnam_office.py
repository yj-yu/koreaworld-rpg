"""Old Chungnam office, Daejeon. Run through the daejeon-oldtown generator.

The mapped U and its windows stay in JS. This is the small public entrance in
Blender. Units are metres, +Y up and +Z out onto the forecourt. Jjan's 2024
front / oblique and VisitKorea's front show stepped brick reveals, the glazed
wall lamps, roof planting, shades and stone returns. Counts, colours, relief,
the timber divisions and gradients are an interpretation at walking scale.
"""
from contextlib import contextmanager
import json
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402

k = Kit('Former Chungnam Office', seed=1932)
box, beam, face = k.box, k.beam, k.face
brick, sand, dark = 'b58d57', 'd0af7b', '735637'
stone, cap, iron = '9e988d', 'c9c1b2', '393833'
# Export walk surfaces and pier bounds from the dimensions used below.
floors, walls = [], []


@contextmanager
def close():
    """Use the second Blender mesh for details which disappear at a distance."""
    base, k.matte = k.matte, k.lamp
    try:
        yield
    finally:
        k.matte = base


def panel(x0, x1, y0, y1, z, rgb):
    face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], rgb)


def grade():
    # The old platform ended above ground. Let the paving die into either
    # terrain before the car park. No terrain cut and no collision on a road.
    for x0, x1, dx, anchor in ((-22.6, -6.2, .11, -6.2), (-6.2, 6.2, 0, 0), (6.2, 22.6, -.11, 6.2)):
        for z0, z1, dz in ((19.05, 28.9, 0), (28.9, 49.5, -.0925)):
            floors.append([x0, x1, z0, z1, .3, dx, dz, anchor, 28.9])

            def level(x, z):
                return .3 + dx * (x - anchor) + dz * (z - 28.9)

            def slab(l, r, f, b, colour, lift=0):
                face([(x, level(x, z) + lift, z) for x, z in [(l, f), (l, b), (r, b), (r, f)]], colour)
            # Keep a few vertices across the porch for the soft pools of light.
            xs = [x0, x1] if dx else [x0, -4.6, -3.7, -1.25, 0, 1.25, 3.7, 4.6, x1]
            zs = [z0, z1] if dx else ([z0, 30, 33.1, 38.1, z1] if dz else [z0, 22, 23.88, 25.4, 27.8, z1])
            for l, r in zip(xs, xs[1:]):
                for f, b in zip(zs, zs[1:]):
                    slab(l, r, f, b, tint('beb9ae' if not dx and not dz else 'aaa69d', k.rng.uniform(.975, 1.02)))
            with close():
                # Saw cuts and narrow granite strips. Break each at the crest.
                for n in range(1, 11):
                    z = z0 + n * 1.24
                    if z < z1 - .03:
                        slab(x0, x1, z, z + .026, '837f73', .005)
                    x = x0 + n * 1.24
                    if x < x1 - .03:
                        slab(x, x + .024, z0, z1, '827c71', .008)
                if dx == 0:
                    for s in (-1, 1):
                        x = s * 3.48
                        slab(x - .12, x + .12, z0, z1, '68645b', .011)
                        slab(x - .045, x + .045, z0, z1, 'b4ab96', .014)
    for l, r in ((-40, -13), (13, 40)):
        floors.append([l, r, 20.4, 23.6, .3, 0, 0, 0, 0])
    # Four dressed stone risers and the vestibule threshold.
    floors.append([-3.72, 3.72, 20.7, 22.28, .90, 0, 0, 0, 0])
    floors.append([-3.72, 3.72, 22.28, 23.88, .45, 0, -.375, 0, 23.88, .15])
    for i in range(4):
        z, y = 23.88 - .4 * i, .45 + .15 * i
        box(-3.72, 3.72, y - .15, y, z - .4, z, '88867f', 'bn', top='cfcabe', foot='625e54')
        with close():
            panel(-3.72, 3.72, y - .035, y, z + .008, 'dfd6bf')
            box(-3.72, 3.72, y, y + .009, z - .095, z - .062, '79766a', 'bnswe')
            for u in (-2.48, -1.24, 0, 1.24, 2.48):
                box(u - .01, u + .01, y, y + .007, z - .396, z - .012, stone, 'bnswe')
    box(-3.72, 3.72, .30, .9, 20.72, 22.28, 'bbb4a5', 'bns', top='bfb8ad')
    with close():
        box(-2.08, 2.08, .9, .912, 21.07, 21.82, '524e47')
        for i in range(7):
            box(-2.04, 2.04, .912, .917, 21.15 + i * .09, 21.183 + i * .09, '676159', 'bnsew')


def vestibule():
    # Pilasters and coffered plaster soffit. The thin intermediate light
    # frames have a single luminous downward face, not an extra light.
    box(-5.4, 5.4, 4.58, 6.31, 20.68, 28.4, brick, 'nt', foot='9e7747')
    box(-5.6, 5.6, 6.31, 6.55, 20.7, 28.6, '8a8273', 'n', top='817f73')
    box(-3.95, 3.95, 4.534, 4.58, 20.72, 27.1, 'e7ded0', 'tn')
    with close():
        for z in (21.96, 24.38, 26.72):
            box(-3.99, 3.99, 4.31, 4.534, z - .145, z + .145, 'd6d2c8', 't', foot='eae1cf')
        for x in (-3.57, -1.19, 1.19, 3.57):
            for a, b in ((20.75, 21.815), (22.105, 24.235), (24.525, 26.575)):
                box(x - .11, x + .11, 4.35, 4.534, a, b, 'dfdacf', 'tns')
        for x in (-2.38, 0, 2.38):
            for z in (23.15, 25.56):
                box(x - .225, x + .225, 4.47, 4.535, z - .21, z + .21, '696050', 't')
                box(x - .18, x + .18, 4.452, 4.47, z - .163, z + .163, 'fff3bf', 't', foot='fff9df')
    box(-3.79, 3.79, .9, 4.58, 20.69, 20.865, '433023', 'nbt')
    panel(-3.6, 3.6, 3.49, 4.24, 20.886, ['886744'] * 2 + ['c6af7d'] * 2)
    for x in (-2.3, 0, 2.3):
        with close():
            box(x - 1.145, x + 1.145, 3.35, 3.49, 20.86, 21.046, '725136', 'n')
            box(x - 1.145, x + 1.145, 4.22, 4.33, 20.86, 21.046, '795c3f', 'n')
            for off in (-.57, 0, .57):
                box(x + off - .024, x + off + .024, 3.49, 4.22, 20.885, 20.98, '493322', 'nbt')
        for s in (-1, 1):
            p = x + .548 * s
            glass = '344851' if x else '23333e'
            panel(p - .465, p + .465, 1.13, 2.78, 20.916, [glass] * 2 + ['536676'] * 2)
            panel(p - .465, p + .465, 2.78, 3.28, 20.916, ['384f5b'] * 2 + ['677a86'] * 2)
            with close():
                for u in (p - .503, p + .503):
                    box(u - .034, u + .034, .92, 3.35, 20.86, 20.973, '7c5432', 'nbt')
                for y in (1.08, 2.78, 3.3):
                    box(p - .497, p + .497, y - .046, y + .046, 20.86, 20.981, '65432e', 'n')
                panel(p - .48, p + .48, .94, 1.076, 20.961, '997344')
                u = x + s * .182
                k.post(u, 21.043, .024, 1.76, 2.31, 'd7b57d', n=6)
                for y in (1.8, 2.27):
                    box(u - .017, u + .017, y - .018, y + .018, 20.9, 21.04, 'a0794c', 'ns')
    for x in (-3.49, -1.15, 1.15, 3.49):
        box(x - .069, x + .069, .91, 4.41, 20.86, 21.061, '6e4e32', 'nb')

def lamps(x):
    # Warm frosted glass inside a dark bronze frame, with pointed cap.
    z = 28.8
    box(x - .112, x + .112, 3.58, 4.12, 28.39, 28.49, iron, 'n')
    box(x - .042, x + .042, 3.61, 3.685, 28.48, z, iron, '')
    k.lathe([(0, 3.59), (.215, 3.705), (.15, 3.75)], iron, 8, x, z)
    k.lathe([(.136, 3.735, 'ffd086'), (.187, 4.10, 'fff5d2')], sand, 8, x, z)
    k.lathe([(.22, 4.087), (.222, 4.145), (.045, 4.294), (0, 4.36)], iron, 8, x, z)
    with close():
        for i in range(8):
            a = tau * i / 8
            beam((x + .153 * sin(a), 3.73, z + .153 * cos(a)),
                 (x + .205 * sin(a), 4.1, z + .205 * cos(a)), .023, .023, iron, ends=False)


def portal():
    for s in (-1, 1):
        x = s * 4.64
        for a, b in ((20.7, 22), (26.8, 28.4)):
            walls.append([x - .95, x + .95, a - .15, b + (.23 if b > 25 else .15), 6.55])
            box(x - .95, x + .95, .3, .865, a - .15, b + .15, stone, 'bt', foot='77716b')
            box(x - .92, x + .92, .865, 1.02, a - .12, b + .12, cap, 'b')
            box(x - .8, x + .8, 1.02, 4.58, a, b, brick, 'bt', foot='926f49')
            with close():
                for i in range(1, 6):
                    xx = x - .8 + .27 * i
                    panel(xx - .009, xx + .009, 1.04, 4.58, b + .008, 'a47d52')
                for j in range(19):
                    y = 1.055 + j * .19
                    panel(x - .79, x + .79, y, y + .016, b + .013, '946e48')
        wall = [3.65, 4.24, 22.1, 23.92, 1.14]
        if s < 0:
            wall[:2] = [-4.24, -3.65]
        walls.append(wall)
        l, r = wall[:2]
        box(l, r, .3, 1.05, 22.1, 23.88, stone, 'bt', foot='68645e')
        box(l - .022, r + .022, 1.05, 1.14, 22.08, 23.92, cap)
        lamps(s * 4.72)

    # Three nested rectangular soldier courses. Reveal walls and returns
    # project farther as the opening widens. Continuous at the corners.
    for i, brick_tone in enumerate(('b39363', 'bb935e', 'c9a36a')):
        a, h, z = 3.695 + .145 * i, 4.292 + .144 * i, 28.44 + i * .094
        d = .125
        box(-a - d, a + d, h, h + d, 26.815 if not i else 28.34, z, brick_tone, 'n')
        for s in (-1, 1):
            x = s * (a + d / 2)
            box(x - d / 2, x + d / 2, 1.02, h, 26.818 if not i else 28.35, z, brick_tone, 'bt')
            with close():
                for j in range(14):
                    y = 1.036 + .23 * j + (.07 if i == 1 else 0)
                    panel(x - d / 2, x + d / 2, y, y + .016, z + .007, dark)
        with close():
            for j in range(-15, 16):
                x = a * j / 15.5
                panel(x - .009, x + .009, h, h + d, z + .007, dark)
    with close():
        for i in range(6):
            y = 4.84 + i * .163
            panel(-5.398, 5.398, y, y + .016, 28.41, '926a42')
            for j in range(-14, 15):
                x = (j + i % 2 * .5) * .355
                panel(x - .008, x + .008, y + .016, y + .161, 28.41, '9b7846')
        for i in range(34):
            x = (i - 16.5) * .312
            box(x - .082, x + .082, 5.74, 6.025, 28.39, 28.521, sand, 'nt', foot='967649')
        box(-5.45, 5.45, 6, 6.1, 20.7, 28.568, 'cca970', 'n')
        box(-5.62, 5.62, 6.428, 6.516, 20.7, 28.62, 'b9b195', 'n')


def garden():
    # A low trimmed bed and two round crowns overlapping the parapet.
    box(-5.43, 5.43, 6.55, 6.84, 24.7, 28.48, '415931', top='63743d')
    for s in (-1, 1):
        x = 3.68 * s
        k.post(x, 26.38, .183, 6.79, 7.32, '5a4536', n=7)
        k.lathe([(.14, 7.1, '253f23'), (1.63, 7.16, '334825'), (1.934, 7.51, '476325'),
                 (1.685, 8.43, '608033'), (1.02, 9.065, '839644'), (0, 9.294, '9ba954')],
                '486329', 12, x, 26.38, vary=.14)
        with close():
            for ring, r, n, y, w in ((0, 1.57, 10, 7.43, .54), (1, 1.15, 8, 8.25, .63)):
                for i in range(n):
                    a = tau * i / n + .24 * ring
                    h = y + k.rng.uniform(-.12, .16)
                    k.lathe([(w * .27, h - .24, '394e28'), (w, h, '5a772c'),
                             (w * .75, h + .38, '70863a'), (0, h + .56, '85963b')],
                            '698035', 5, x + sin(a) * r, 26.38 + cos(a) * r, vary=.16)
    # The opened upper casements catch the sky above the roof garden.
    for x in (-2.4, 0, 2.4):
        p = [(x - .847, 10.03, 20.8), (x - .847, 9.29, 21.53),
             (x + .847, 9.29, 21.53), (x + .847, 10.03, 20.8)]
        face(p, ['5d6c72', '879aa4', '879aa4', '576870'], (0, 1, 0))
        with close():
            for i in range(4):
                beam(p[i], p[i - 1], .057, .061, iron)
            beam((x, 10.03, 20.8), (x, 9.29, 21.53), .045, .04, iron)
            for u in (x - .837, x + .837):
                beam((u, 9.27, 20.76), (u, 9.29, 21.53), .032, .03, '8f856d')

def returns():
    # A pair of stone cheeks terminating in pots. Leave the route through
    # the portico and from both sides open between the piers.
    for s in (-1, 1):
        l, r = (4.05, 6.14) if s > 0 else (-6.14, -4.05)
        box(l, r, .3, .965, 28.46, 28.89, stone, 'bt', foot='79776e')
        box(l - .01, r + .01, .965, 1.06, 28.435, 28.92, cap)
        walls.append([l - .01, r + .01, 28.43, 28.92, 1.06])
        with close():
            for i in range(1, 4):
                u = l + i * .51
                panel(u, u + .016, .3, .965, 28.9, '706e68')
        x, z = s * 5.52, 29.635
        k.lathe([(.29, .155, '5c5043'), (.372, .218), (.54, .728),
                 (.558, .814, 'bb9671'), (0, .814, '423f2b')], '997656', 10, x, z)
        k.lathe([(.534, .8, '445830'), (.41, 1.052, '80913e'), (0, 1.132, '7d8932')],
                '718141', 8, x, z, vary=.1)
        walls.append([x - .54, x + .54, z - .54, z + .54, 1.13])
        with close():
            for i in range(11):
                a = i / 11 * tau
                y = k.rng.uniform(.94, 1.175)
                k.lathe([(.056, y - .08), (.119, y), (0, y + .1)],
                        k.rng.choice(('d19232', 'e4be42', 'd8b76b')), 5,
                        x + sin(a) * .39, z + cos(a) * .39, vary=.09)


def ornament():
    # VisitKorea's front elevation has one circular medallion beneath each
    # tall window and a lintel with a hairline projecting drip.
    with close():
        # The warm mortar is below the window frames, not painted across the glass.
        for i in range(65):
            y = 1 + i * .19
            colour = tint('967245', k.rng.uniform(.95, 1.058))
            panel(-11.8, 11.8, y, y + .022, 20.714, colour)
            if y < 10.47:
                for l, r in ((-41.4, -11.8), (11.8, 41.4)):
                    panel(l, r, y, y + .02, 19.114, colour)
        for s in (-1, 1):
            for i in range(8):
                x, z, h, w, head = (s * (14 + i * 4.2), 19.1, 5.75, .775, 8.4) if i < 7 else (
                    s * 8.9, 20.7, 5.85, .875, 9.35)
                box(x - w - .15, x + w + .15, head, head + .101, z, z + .115, 'ad8655', 'n')
                cy = h - .577
                face([(x + .152 * cos(tau * j / 8), cy + .152 * sin(tau * j / 8), z + .12)
                      for j in range(8)], '574432')
                face([(x + .09 * cos(tau * j / 8), cy + .09 * sin(tau * j / 8), z + .13)
                      for j in range(8)], '766349')


def extract(surface):
    surface.build()
    mesh = bpy.data.objects[surface.name].data
    mesh.calc_loop_triangles()
    colours = mesh.color_attributes['Finish'].data
    rows = []
    for v in mesh.vertices:
        x, z, y = v.co
        i, j, h = v.normal
        rows.append([round(c, 6) for c in (x, y, -z, i, h, -j, *colours[v.index].color[:3])])
    return [rows, [i for t in mesh.loop_triangles for i in t.vertices]]


if __name__ == '__main__':
    grade()
    vestibule()
    box(-3.86, 3.86, 4.306, 4.58, 26.84, 28.393, '967849', 't')
    portal()
    garden()
    returns()
    ornament()
    data = {'parts': [extract(k.matte), extract(k.lamp)], 'floors': floors, 'walls': walls}
    Path(sys.argv[sys.argv.index('--') + 1]).write_text(json.dumps(data, separators=(',', ':')))

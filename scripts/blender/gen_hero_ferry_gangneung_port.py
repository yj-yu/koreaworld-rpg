"""Gangneung harbour landing, in metres, +Z towards the basin.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_hero_ferry_gangneung_port.py
Uses the existing map pivot and the shoreline adjustment of the original asset.
See contributions/assets/ferry-gangneung-port.json for reference dates and estimates.
"""
from math import cos, pi, sin, tau
from pathlib import Path
from subprocess import run
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit, ROOT
from gen_hero_fport_gangneung_jumunjin import text

SHIFT, DECK = 24.2, .22
WEST, EAST, EDGE = -31, 19.6, SHIFT + 17
X, Z = -9.6, SHIFT + 9.4
CHERRY, DARK_RED = '984840', '63332f'
PORCELAIN, STEEL, NAVY = 'f2f0e9', 'c2c8c5', '194b71'
BRONZE, INK, WARM = 'bd8150', '253d46', 'fff0d5'
SHELTERS = ((4.45, 33.8, 2.32), (9.45, 33.8, 2.57))


def panel(k, color, left, right, bottom, top, z, **opts):
    k.quad(color, [(left, bottom, z), (right, bottom, z), (right, top, z), (left, top, z)], **opts)


def reflect(k, left, right, bottom, top, z, n, fine, door=False):
    # Two reflected bands across the same window. Recessed seals stay dark.
    d = (right - left) / n
    if not fine:
        for i in range(n):
            a, b = left + i*d, left + (i+1)*d
            u, v = bottom + .33*(top-bottom) - .20*i/n, bottom + .33*(top-bottom) - .20*(i+1)/n
            k.quad('294553', [(a, bottom, z), (b, bottom, z), (b, v, z), (a, u, z)])
            k.quad(('80b2be', '6b9bab', '7094a6', '80aeb8')[i % 4],
                   [(a, u, z), (b, v, z), (b, top, z), (a, top, z)],
                   shade=lambda x, y, z: .66 + .51*(y-bottom)/(top-bottom))
        return
    # Reflections cross the individual panes but stop at their seals.
    if top-bottom > 1:
        for i in range(n):
            if i % 3 != 1:
                u = left + (.07 if i % 2 else .26)*d + i*d
                h = top-bottom
                for w in (.0, .142):
                    t = u + d*w
                    stripe = d*(.094 if not w else .031)
                    y = top - .63 if door else top - .53
                    k.quad('8eb4bd', [(t, y-.32*h, z+.006), (t+stripe, y-.32*h, z+.006),
                                     (t+stripe+.37*d, y, z+.006), (t+.37*d, y, z+.006)])
    panel(k, INK, left-.05, right+.05, bottom-.04, top+.05, z-.011)
    for u in (bottom, top):
        k.box(STEEL, (left+right)/2, max(0, u-.04), z+.031, right-left+.14, .078, .14, bottom=True)
    for i in range(n+1):
        u = left + i*d
        k.box('cad2d1' if door else 'bccac9', u, bottom, z+.025, .072, top-bottom, .108)
    if door:
        for u in (-.16, .16):
            k.box(INK, u, .82, z+.091, .055, .76, .056)
            k.box(BRONZE, u, .86, z+.13, .04, .69, .04)
        for i in range(n):
            a = left+i*d+.08
            panel(k, PORCELAIN, a, a+d-.16, 1.17, 1.22, z+.012)
        k.box(INK, 0, 2.33, z+.045, right-left+.1, .105, .13, bottom=True)
        k.box('18282d', 0, 2.36, z+.137, .32, .15, .115)
    elif top-bottom > 1.2:
        k.box(INK, (left+right)/2, top-.42, z+.03, right-left, .05, .06)


def entrance(k, sea, fine):
    # In the local frame outward is always +Z. Land and sea doors
    # share a clear central bay. The ticket shelf is on the land side.
    reflect(k, -2.28, 2.28, .04, 2.75, 3.14, 4, fine, True)
    if not fine:
        k.box(INK, 0, .005, 3.05, 5.10, 3.21, .14)
        k.box(DARK_RED, 0, 2.8, 3.24, 5.10, 3.05, .60, bottom=True)
        for x in (-2.43, 2.43):
            k.box('555857', x, .01, 3.30, .24, 2.83, .49)
    else:
        k.box(INK, 0, 2.73, 3.36, 4.76, .08, .58, bottom=True)
        k.box(STEEL, 0, .002, 3.29, 4.8, .016, .23)
        for x in (-2.44, 2.44):
            k.box(BRONZE, x, .06, 3.565, .144, 2.74, .038)
            k.box(WARM, x, .36, 3.595, .035, 2.13, .021, glow=True)
        for i in range(5):
            z = 3.47 + .075*i
            k.quad('3b4c51', [(-2.17, .012, z), (-2.17, .012, z+.045),
                               (2.17, .012, z+.045), (2.17, .012, z)])
    for s in (-1, 1):
        ticket = not sea and s > 0
        c = s*6.15
        reflect(k, c-3.05, c+3.05, .99 if ticket else .41, 2.66, 3.535, 4, fine)
        if ticket and fine:
            # Pair of counter hatches behind a projecting ledge.
            k.box('635c57', c, .12, 3.6, 6.15, .80, .20)
            k.box('ccb69b', c, .91, 3.76, 6.23, .095, .60, bottom=True)
            for u in (c-1.52, c+1.52):
                k.box(INK, u, 1.01, 3.67, .57, .04, .19)
                k.box('d8c49f', u, 1.11, 3.57, 1.97, .057, .065)
                k.box('233139', u, 2.13, 3.64, 1.74, .115, .069)
                k.box(WARM, u, 2.16, 3.68, 1.55, .048, .022, glow=True)
                k.tube(INK, [(u, 1.56, 3.535), (u, 1.56, 3.726)], .112, 10)
                k.tube('a1a4a1', [(u, 1.56, 3.729), (u, 1.56, 3.747)], .074, 8)
                for v in (-.051, -.023, .005, .033):
                    panel(k, '39413f', u-.049, u+.049, 1.56+v, 1.572+v, 3.752)
                for dx in (-1.01, 1.01):
                    k.box('a88e6b', u+dx, 1.02, 3.60, .046, 1.14, .094)
                    k.beam(INK, (u+dx, .53, 3.59), (u+dx, .93, 4.012), .048, .055)
            for i in range(13):
                x = c-3+.5*i
                panel(k, '373e3f', x-.012, x+.012, .15, .91, 3.71)
        if fine:
            k.box(DARK_RED, c, 2.68, 3.61, 6.50, .15, .24, bottom=True)
            if not ticket:
                k.box('c6c9bc', c, .28, 3.63, 6.35, .10, .28)
    if sea:
        # Long sloping white shelter against the dark red wall.
        def roof(z):
            return 4.16 - .48*(z-3.5)
        if not fine:
            k.prism(PORCELAIN,
                    [(-9.88, 3.50), (9.88, 3.50), (9.88, 5.42), (-9.88, 5.42)],
                    lambda x, z: roof(z)-.11, lambda x, z: roof(z), bottom=True)
            for u in (-9.6, -3.2, 3.2, 9.6):
                k.box(STEEL, u, 0, 5.16, .116, roof(5.16)-.10, .116)
        else:
            for i in range(13):
                u = 1.6*(i-6)
                k.beam('c0c5c1', (u, 4.17, 3.51), (u, 3.25, 5.43), .045, .034)
                if not i % 4:
                    k.beam(STEEL, (u, 2.56, 5.16), (u, 3.66, 4.24), .07, .07)
                    k.box(INK, u, 0, 5.16, .22, .28, .22)
                if i % 2 == 1:
                    k.box(WARM, u, 3.52, 4.34, 1.05, .036, .105, glow=True, bottom=True)
            k.box('667577', 0, 3.09, 5.405, 19.82, .115, .14)
            k.box(PORCELAIN, 0, 3.11, 5.49, 19.84, .14, .05)
    elif not fine:
        k.box(NAVY, 0, 3.04, 4.35, 12, .18, 2.10, bottom=True)
        k.box(PORCELAIN, 0, 3.21, 5.21, 9.28, 1.19, .19, bottom=True)
        k.box(INK, 0, 4.4, 5.21, 9.43, .065, .26)
        text(k, '강릉항 여객터미널', 0, 3.405, 5.326, .82, NAVY, weight=.118)
    else:
        k.box('d8c096', 0, 3.005, 4.42, 11.72, .039, 1.88, bottom=True)
        k.box('d2c6a6', 0, 3.067, 5.411, 11.9, .05, .028)
        for i in (-5, -3, -1, 1, 3, 5):
            k.box(WARM, i, 2.982, 4.36, 1.48, .032, .11, glow=True, bottom=True)
            k.beam(STEEL, (i, 4.33, 3.54), (i, 3.20, 5.29), .042, .042)
        for i in range(-9, 10):
            k.box('5e5548', .62*i, 2.972, 4.42, .028, .035, 1.82)


def hall(k, fine):
    k.push(X, DECK, Z)
    if not fine:
        for u in (-6.825, 6.825):
            k.box(CHERRY, u, -.022, 0, 8.55, 5.87, 7,
                  shade=lambda x, y, z: .73 if y < .1 else 1.06)
        k.box(CHERRY, 0, 2.9, 0, 5.1, 2.95, 6.05)
        k.box(PORCELAIN, 0, 5.85, 0, 21.3, 2.27, 5.96)
        k.box('dbded9', 0, 8.12, 0, 21.9, .145, 6.56, bottom=True)
    for turn in (0, pi):
        k.push(yaw=turn)
        entrance(k, turn == 0, fine)
        reflect(k, -8.86, 8.86, 6.03, 7.59, 3.01, 12, fine)
        if fine:
            k.box('b4b8b0', 0, 5.78, 3.51, 22.52, .087, .37)
            for i in range(-8, 9):
                k.box('c0beba', 1.25*i, 5.86, 3.45, .04, .54, .04)
            for y in (6.09, 6.40):
                k.box('b6c5be', 0, y, 3.45, 20.1, .044, .044)
            for u in (-10.45, 10.45):
                k.box('a2594e', u, .015, 3.54, 1.08, 5.76, .14)
                k.box('642f2b', u, .015, 3.61, .69, 5.7, .036)
                for dx in (-.25, -.08, .08, .25):
                    k.box('b36456', u+dx, .015, 3.655, .06, 5.7, .065)
            for i in range(-12, 13):
                x = .8*i
                if turn == 0 or abs(x) > 2.6:
                    panel(k, DARK_RED, x-.015, x+.015, 2.85, 5.79, 3.55)
            k.box(DARK_RED, 0, 4.9, 3.55, 19.9, .047, .065)
            if turn == pi:
                for u in (-7.78, 7.78):
                    k.box('7f433e', u, 4.59, 3.6, 3.16, .82, .16)
                    for j in range(6):
                        k.box(INK, u, 4.63+j*.12, 3.69, 2.93, .069, .05)
        k.pop()
    for s in (-1, 1):
        k.push(11.1*s, 0, 0, s*pi/2)
        for u in (-1.31, 1.31):
            reflect(k, u-.43, u+.43, 2.42, 3.21, .032, 1, fine)
            if fine:
                k.box('665553', u, 1.42, .042, .86, .96, .059)
                for i in range(6):
                    panel(k, DARK_RED, u-.396, u+.396, 1.48+i*.14, 1.55+i*.14, .077)
        if fine:
            k.box('abaaa2', 0, 5.78, 0, 7.22, .087, .26)
            for i in range(-4, 5):
                u = .78*i
                panel(k, DARK_RED, u-.014, u+.014, .04, 5.76, .02)
            k.box('adbbb9', 0, 6.68, -.414, 2.38, .81, .12)
            for i in range(6):
                k.box('5b7275', 0, 6.74+i*.117, -.337, 2.10, .069, .05)
            for i in range(-3, 4):
                u = .8*i
                panel(k, 'a7b5b1', u-.009, u+.009, 5.90, 8.10, -.439)
            k.tube('86817a', [(-3.23, 0, .075), (-3.23, 5.78, .075)], .074, 6)
        k.pop()
    if fine:
        for i in range(-11, 12):
            u = i*.92
            k.box('c0cbc6', u, 8.26, 0, .046, .05, 6.3)
        for s in (-1, 1):
            k.box('c4cac0', 0, 8.26, 3.18*s, 21.75, .05, .12)
    k.pop()

def waiting(k, fine):
    # Two open-sided waiting roofs. Fixed centre lines run between the legs.
    for x, z, radius in SHELTERS:
        k.push(x, DECK, z)
        if not fine:
            k.lathe('ebefed', 0, 0, [(2.49, radius), (2.57, radius), (3.55, .35), (3.70, .064)],
                    12, smooth=False, caps=(True, True), start=pi/12)
            k.lathe('628482', 0, 0, [(2.40, radius), (2.495, radius)], 12, smooth=False,
                    caps=(False, False), start=pi/12)
            for s in (-1, 1):
                for t in (-1, 1):
                    k.box(STEEL, s*1.41, 0, t*1.41, .099, 2.52, .099)
        else:
            for i in range(12):
                a = i*tau/12 + pi/12
                k.beam('cad4cb', (.22*cos(a), 3.64, .22*sin(a)),
                       (radius*cos(a), 2.58, radius*sin(a)), .037, .044, ends=False)
            k.lathe('d9ab69', 0, 0, [(3.60, .20), (3.80, .08)], 8)
            k.lathe(NAVY, 0, 0, [(2.28, .35), (2.49, .24)], 8, caps=(True, False))
            k.lathe(WARM, 0, 0, [(2.24, .29), (2.279, .29)], 8, glow=True, caps=(True, False))
            for s in (-1, 1):
                for t in (-1, 1):
                    k.box(INK, s*1.41, 0, t*1.41, .171, .25, .171)
                    k.beam(STEEL, (s*1.41, 1.97, t*1.41), (s*.83, 2.49, t*1.41), .054, .055)
            # One slatted seat between the east posts, clear of the crosswalk.
            for u in (1.04, 1.19, 1.34):
                k.box('b5885f', u, .389, 0, .13, .07, 2.39)
            for v in (-.8, .8):
                k.box(INK, 1.21, .0, v, .4, .40, .086)
            for h in (.59, .79):
                k.box('a77656', 1.38, h, 0, .072, .15, 2.78)
        k.pop()
    k.push(13.6, DECK, SHIFT+4.6)
    if not fine:
        k.box('739586', 0, -.03, 0, 4.80, 2.83, 5.00)
        k.box('5ba58f', 0, 2.80, 0, 5.16, .23, 5.33, bottom=True)
        k.box(INK, 0, .0, 2.54, 1.78, 2.30, .114)
    else:
        k.push(yaw=pi)
        k.box('477468', 0, .045, 2.511, 4.77, .19, .094)
        k.box('55776f', 0, 1.05, 2.52, 2.57, 1.05, .11)
        for j in (-1, 1):
            panel(k, '355762', .62*j-.574, .62*j+.574, 1.108, 2.04, 2.593)
            k.box('c3c5b8', 1.222*j, .99, 2.612, .075, 1.13, .082)
        for y in (1.04, 2.13):
            k.box('c3c5b8', 0, y, 2.62, 2.65, .069, .184, bottom=True)
        for j in range(-5, 6):
            u = .405*j
            panel(k, '68907e', u-.025, u+.025, .28, 2.66, 2.517)
        k.pop()
        for side in (-1, 1):
            for j in range(-6, 7):
                k.box('8ea99b', side*2.40, .08, .37*j, .047, 2.57, .044)
            k.box(PORCELAIN, .88*side, 0, 2.606, .07, 2.39, .08)
            k.box('426d68', .42*side, .09, 2.63, .79, 2.14, .05)
            panel(k, '476270', .42*side-.30, .42*side+.30, 1.40, 2.14, 2.664)
            k.box(STEEL, .12*side, .95, 2.692, .04, .35, .071)
        k.box(PORCELAIN, 0, 2.32, 2.61, 1.86, .09, .09)
        k.box('d4d8cc', 0, 2.46, 2.72, 2.37, .113, .49, bottom=True)
        k.box(WARM, 0, 2.434, 2.75, .6, .035, .092, glow=True, bottom=True)
    k.pop()


def port_ring(k, u):
    # Orange rescue ring with four contrasting bands, seen from land.
    k.push(u, 1.035, EDGE-.55)
    for s in (-1, 1):
        k.box(INK, .23*s, .212, .155, .054, .068, .299)
    for i in range(16):
        a, b = tau*i/16, tau*(i+1)/16
        k.beam(PORCELAIN if i % 4 == 0 else 'db572d',
               (.365*cos(a), .365*sin(a), 0), (.365*cos(b), .365*sin(b), 0),
               .125, .135, ends=False)
    k.pop()


def quay(k, fine):
    width, cx, start = EAST-WEST, (WEST+EAST)/2, SHIFT+1.5
    if not fine:
        # Both terrain modes descend to sea level under the platform.
        # The concrete abutment continues below the water line.
        k.box('777670', cx, -3.46, (start+EDGE)/2, width, 3.675, EDGE-start,
              shade=lambda x, y, z: .32 if y < -1 else .84)
        k.prism('b5b1a6', [(WEST, 22.1), (EAST, 22.1), (EAST, start), (WEST, start)],
                -.08, lambda x, z: DECK+.06*(z-start))
        for i in range(18):
            a, b = WEST+width*i/18, WEST+width*(i+1)/18
            for j in range(6):
                c, d = start+(EDGE-start)*j/6, start+(EDGE-start)*(j+1)/6
                k.quad('b8b5ab', [(a, DECK, c), (a, DECK, d), (b, DECK, d), (b, DECK, c)], vary=.069)
        for x in (WEST+.13, EAST-.13):
            k.rail(STEEL, [(x, DECK, start+.13), (x, DECK, EDGE-.14)], 1.09, 2.06, rows=(1, .52))
        # Light guard on the unoccupied berth. Rubber buffers below it.
        k.rail('c2cbca', [(WEST+.13, DECK, EDGE-.24), (EAST-.13, DECK, EDGE-.24)],
               1.09, 3.17, rows=(1, .52), t=.071)
        for j in range(9):
            u = WEST + width*(j+.5)/9
            k.lathe('2c3336', u, EDGE+.29, [(-3.19, .51), (-.23, .48)], 8, sz=.75)
        for u in (WEST+2, EAST-2):
            k.tube('606f73', [(u, DECK, 29.2), (u, 5.16, 29.2), (u, 5.54, 30.67)], .075, 6)
            k.box('3d5259', u, 5.42, 30.85, .38, .14, .9, bottom=True)
            k.box(WARM, u, 5.39, 30.85, .29, .04, .77, glow=True, bottom=True)
        return
    # Fine contraction joints, shoreline edge marks and inset warning strip.
    for i in range(1, 18):
        u = WEST+width*i/18
        k.quad('8d8e88', [(u, .225, start), (u, .225, EDGE), (u+.024, .225, EDGE), (u+.024, .225, start)])
    for j in range(1, 6):
        v = start+(EDGE-start)*j/6
        k.quad('888b85', [(WEST, .226, v), (WEST, .226, v+.024), (EAST, .226, v+.024), (EAST, .226, v)])
    for i in range(48):
        a = WEST+i*width/48
        k.box('e4b252' if i % 2 else '4a5459', a+.52, .217, EDGE-.17, 1.04, .13, .345)
    for i in range(26):
        u = WEST + i*width/26
        for v in (25.82, 39.96):
            k.quad('d5a545', [(u, .233, v), (u, .233, v+.117), (u+1.90, .233, v+.117), (u+1.90, .233, v)])
    for x in (WEST+2, EAST-2):
        k.lathe('3d474b', x, 29.2, [(DECK, .17), (.62, .16), (.75, .078)], 8, smooth=False)
    for x in (-25, -3, 14.6):
        k.lathe('313c40', x, 40.51, [(DECK, .29), (.31, .29), (.37, .19), (.73, .19), (.78, .3), (.87, .3)],
                8, smooth=False)
        k.lathe('d9ad57', x, 40.51, [(.87, .29), (.9, .26)], 8, smooth=False)
    for x in (-19.8, 8.9):
        port_ring(k, x)
    for i in range(19):
        u = WEST+i*width/19
        panel(k, '595e5e', u, u+width/19-.022, -2.94, -2.24, EDGE+.036)
        k.box('8f8e86', u+.026, -2.95, EDGE+.054, .052, 2.98, .11)
    for i in range(9):
        u = WEST+width*(i+.5)/9
        k.box('464b4a', u, -.27, EDGE+.008, .94, .29, .235)
        for dx in (-.32, .32):
            k.beam('424e4d', (u+dx, -.12, EDGE+.14), (u+dx*.6, -.68, EDGE+.59), .042, .045)


def build():
    k = Kit('ferry-gangneung-port', 39)
    for fine in (False, True):
        for part in (hall, waiting, quay):
            part(k, fine)
            print(part.__name__, 'close' if fine else 'standard', k.tris())
        if not fine:
            # The shared Blender exporter keeps the face order within each draw.
            counts = [3 * sum(len(poly)-2 for poly in layer[1]) for layer in k.layers.values()]
    k.export()
    run(['node', str(ROOT / 'scripts/regional-landmarks/gangwon/quay-light.mjs'), *map(str, counts)],
        check=True, cwd=ROOT)


if __name__ == '__main__':
    build()

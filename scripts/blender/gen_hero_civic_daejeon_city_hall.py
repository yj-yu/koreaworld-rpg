"""Daejeon Metropolitan City Hall. Build from the repository root with
node scripts/regional-landmarks/chungcheong/daejeon-civic.mjs civic-daejeon-city-hall

Local +Z faces the south plaza. The municipal view of 2017-05-29 shows
six paired bays per tower, the tall head windows, six-bay arcades and
their alignment with the main entrance:
https://commons.wikimedia.org/wiki/File:Daejeon_City_Government_Hall_(17052901).jpg
The red walk, parallel canopy beams, side rooflights and solar arrays
follow the undated Esri World Imagery view at 36.350415, 127.385031.
The towers line up with the door after allowing for roof lean. Height,
bay depths, remote elevations, finishes, entry hardware and lights are
estimates. No imagery, logos or temporary banners are included.
"""
from copy import copy
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402
from gen_hero_jeju_dream_tower import Surface  # noqa: E402

ID = 'civic-daejeon-city-hall'
ENTRY, FRONT = -17.75, 8.5
PODIUM = [(-75, 14), (-31, 14), (-31, FRONT), (-4.5, FRONT), (-4.5, 14),
          (46.1, 14), (46.1, 3), (62.9, 3), (62.1, -37.3), (-60, -37.7),
          (-60, -12), (-75, -12)]
TOWERS = [(-50, -22.3), (-13.2, 16)]
BACK, SOUTH = -32.3, .8
DECK, CROWN, ROOF = 20.5, 84.1, 91.7
STONE, PALE, SILVER, SHADE = 'c4c1b9', 'e0dfd8', 'aab1b0', '878886'
BLACK, DARK, STEEL, GREEN = '252e34', '38444a', '566166', '74a892'
UP, DOWN, OUT = (0, 1, 0), (0, -1, 0), (0, 0, 1)


def finish(kit, name, rough, metal, glow=None):
    # All copies share a local coordinate frame and the seeded palette.
    k = copy(kit)
    k.matte = Surface(name, rough, metal, glow)
    return k


def wall(k, x0, x1, y0, y1, z, c):
    k.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], c, OUT)


def plate(k, a, b, p, q, y, c, out=UP):
    k.face([(a, y, p), (b, y, p), (b, y, q), (a, y, q)], c, out)


def edge(p, q):
    dx, dz = q[0] - p[0], q[1] - p[1]
    return K.at(p[0], p[1], atan2(-dz, dx)), hypot(dx, dz)


def bays(a, b, n):
    pitch = (b - a) / n
    for i in range(n):
        yield i, a + i * pitch, a + (i + 1) * pitch


def mullion(x, bottom, top, front, w=.106, color=STEEL):
    wall(M, x - w / 2, x + w / 2, bottom, top, front, color)


def line(x0, x1, height, front, w=.092, color=STEEL):
    wall(M, x0, x1, height - w / 2, height + w / 2, front, color)


def pier(x0, x1, y0, y1, back, front, c=STONE):
    K.box(x0, x1, y0, y1, back, front, c, 'bnt', foot=tint(c, .87))


def course(x0, x1, y0, y1, back, front, c=STONE):
    K.box(x0, x1, y0, y1, back, front, c, 'nwe', foot=tint(c, .88), top=PALE)


def office_grid(width, n, base, top, levels, detailed):
    """Recessed sash pairs behind a stone grid. The main grid remains
    continuous when the packer hides window bars below a pixel wide."""
    step, pitch = (top - base) / levels, width / n
    shaft = min(1.21, pitch * .3)
    wall(G, 0, width, base, top, -.40, ['263940'] * 2 + ['435b62'] * 2)
    for r in range(levels):
        y = base + r * step
        course(0, width, y, y + step * .36, -.40, -.06, 'bab9b2')
        line(0, width, y + step * .747, -.28, .137, 'aab7b6')
        if detailed:
            line(0, width, y + step * .385, -.07, .085, 'a4a39d')
            line(0, width, y + step * .235, -.038, .033, '989891')
        for i, a, b in bays(0, width, n):
            if detailed:
                # Recessed shadow line and individual lower sash weather strip.
                u, v = a + shaft / 2, b - shaft / 2
                wall(M, u, v, y + step - .174, y + step, -.226, '202c30')
                wall(M, u, v, y + step * .36, y + step * .36 + .137, -.214, '697378')
                line(u, v, y + step * .72, -.196, .063, BLACK)
            lit = K.rng.random()
            if lit < .25:
                wall(W if lit < .11 else C, a + shaft * .34, b - shaft * .34,
                     y + step * .36, y + step, -.366, '425451' if lit < .11 else '435c66')
            elif detailed and lit > .71:
                # The blinds group a few lights without repeating a checkerboard.
                lo = y + step * K.rng.uniform(.44, .76)
                wall(G, a + shaft * .36, b - shaft * .36, lo, y + step, -.362,
                     ['798c89'] * 2 + ['526260'] * 2)
    for i in range(n + 1):
        u = pitch * i
        a, b = max(0, u - shaft / 2), min(width, u + shaft / 2)
        pier(a, b, base, top, -.4, .057, 'cecac1')
        if detailed:
            mullion(a + .035, base, top, .08, .05, 'a3a29c')
            mullion(b - .035, base, top, .08, .05, PALE)
        if i != n:
            mid = u + pitch / 2
            mullion(mid, base, top, -.192, .214, 'b7bcb5')
            if detailed:
                mullion(mid - .075, base, top, -.17, .036, '737d7e')
                for x in (u + shaft * .56, u + pitch - shaft * .56):
                    M.box(x - .064, x + .064, base, top, -.33, -.147, STEEL, 'btn')
                    mullion(x + .019, base, top, -.125, .041, SILVER)


def cornice(width, low, high, back, front, color):
    """Mitre the four corners so the shadow return closes at the roof."""
    wall(K, -front, width + front, low, high, front, color)
    for y, normal, c in ((high, UP, PALE), (low, DOWN, SHADE)):
        K.face([(-front, y, front), (width + front, y, front),
                (width + back, y, back), (-back, y, back)], c, normal)
    if high > ROOF:
        K.face([(-back, low, back), (width + back, low, back),
                (width + back, high, back), (-back, high, back)], STONE, (0, 0, -1))


def tower_head(width, n, main):
    """At the crown only the middle pair keeps its full-height light grid."""
    course(0, width, CROWN, CROWN + .79, -.44, .08)
    cornice(width, 89.97, 91.32, -.44, .15, 'd1d0c8')
    cornice(width, 91.32, 91.68, -.10, .32, 'dcdcd6')
    wall(G, 0, width, CROWN + .79, 89.97, -.39, '344754')
    for i, a, b in bays(0, width, n):
        u, v = a + .53, b - .53
        if i == 0:
            pier(0, .53, CROWN + .79, 89.97, -.39, .13, 'd4d1c8')
        pier(v, min(width, b + .53), CROWN + .79, 89.97, -.39, .13, 'd4d1c8')
        if i in (n // 2 - 1, n // 2):
            for t in (1 / 3, 2 / 3):
                mullion(u + t * (v - u), CROWN + .8, 89.97, -.23, .115, SILVER)
            for j in range(1, 6):
                line(u, v, CROWN + .8 + .845 * j, -.21, .102, SILVER)
        else:
            wall(K, u, v, CROWN + .79, 87.69, -.17, ['bdbbb4'] * 2 + ['d2d1cb'] * 2)
            wall(K, u, v, 88.43, 89.97, -.17, 'd7d5cf')
            if main:
                line(u, v, 87.73, -.13, .105, PALE)
                line(u, v, 88.47, -.13, .105, SHADE)
        for x in (u, v):
            mullion(x, CROWN + .81, 89.95, .146, .074, '999c9a')
    cornice(width, 91.68, 92.5, -.90, .38, 'd8d9d2')
    line(0, width, 90.93, .178, .057, 'a5a5a1')


def highrise(x0, x1):
    # The footprint sits entirely on the low building. The lower outer
    # edge is consequently the same polygon as the pedestrian collision.
    for p, q, n, detailed in (((x0, SOUTH), (x1, SOUTH), 6, True),
                              ((x1, SOUTH), (x1, BACK), 7, False),
                              ((x1, BACK), (x0, BACK), 6, False),
                              ((x0, BACK), (x0, SOUTH), 7, False)):
        frame, width = edge(p, q)
        with frame:
            office_grid(width, n, DECK, CROWN, 16, detailed)
            tower_head(width, n, detailed)
    plate(K, x0, x1, BACK, SOUTH, ROOF, GREEN)
    for a, b in ((x0 + .6, x0 + 1.68), (x1 - 1.68, x1 - .6)):
        K.box(a, b, ROOF, 92.39, BACK + .7, SOUTH - .7, PALE)
    for z in (BACK + .57, SOUTH - 1.58):
        K.box(x0 + 1.65, x1 - 1.65, ROOF, 92.39, z, z + 1.02, PALE)


def link():
    a, b = TOWERS[0][1], TOWERS[1][0]
    for x, z, yaw in ((a, -3.1, 0), (b, -26.2, pi)):
        with K.at(x, z, yaw):
            w = b - a
            wall(G, 0, w, DECK, 85, 0, ['355260'] * 2 + ['253e4a'] * 2)
            for i, u, v in bays(0, w, 6):
                if i:
                    mullion(u, DECK, 85, .15, .115, '809397')
                for j in range(16):
                    y = DECK + j * 3.99
                    if (i + 2 * j) % 13 < 3:
                        wall(C, u, v, y, y + 3.76, .028, '4a6970')
            for j in range(16):
                y = DECK + j * 3.99
                line(0, w, y + .1, .16, .154, STEEL)
                line(0, w, y + 2.58, .16, .097, '728589')
                if j % 3 == 1:
                    course(0, w, y + .12, y + .58, .02, .31, 'a3b1b1')
            course(0, w, 84.12, 85.49, -.3, .33, 'bcbdb7')
    K.box(a, b, 84.72, 85.47, -26.21, -3.09, 'a3aea6', top=GREEN)


def plant(x0, x1, z0, z1, y, h):
    K.box(x0, x1, y, y + h, z0, z1, 'b7bcb6', top='d2d6d1')
    for i in range(5):
        line(x0 + .22, x1 - .22, y + .26 + h * .14 * i, z1 + .025, .095, '636c6c')


def summit():
    for i, (a, b) in enumerate(TOWERS):
        for x in (a + 3.3, a + 9.7):
            end = -14 if i == 0 else -2.5
            K.box(x, x + .46, ROOF, 92.14, BACK + 3, end, 'dedfd9')
        for z in (-28.6, -19.8, -11.8):
            end = a + 14 if i == 0 and z > -21 else b - 3.5
            K.box(a + 3.7, end, ROOF, 92.11, z, z + .37, PALE)
    # A physical landing pad mark on the west tower.
    x, z = -32.6, -9.3
    K.box(x - 6.25, x + 6.25, 91.7, 93.3, z - 6.25, z + 6.25, PALE, top=GREEN)
    for i in range(36):
        p, q = i * tau / 36, (i + 1) * tau / 36
        K.face([(x + r * cos(t), 93.36, z + r * sin(t))
                for r, t in ((4, p), (4, q), (4.66, q), (4.66, p))], 'f2f3ee', UP)
    for a, b, p, q in ((-2.1, -1.3, -2.6, 2.6), (1.3, 2.1, -2.6, 2.6), (-1.3, 1.3, -.42, .42)):
        plate(K, x + a, x + b, z + p, z + q, 93.39, 'f2f3ee')
    plant(-.5, 5.1, -19, -15, ROOF, 2.3)
    K.post(-6.54, -25.7, .16, ROOF, 101, SILVER, 8)
    K.post(-6.54, -25.7, .29, 99.98, 100.3, 'cc8971', 8, glow=True)


def arcade(a, b):
    """Two banks of tall openings frame the south vestibule."""
    wall(G, a, b, .2, 20.05, -.57, ['32434a'] * 2 + ['40545a'] * 2)
    course(a, b, -5, .27, -.58, .02, '787b7b')
    course(a, b, 3.34, 4.76, -.59, .02)
    course(a, b, 13.34, 14.78, -.59, .03)
    course(a, b, 18.12, DECK, -.59, .08)
    line(a, b, 3.68, .049, .047, SHADE)
    line(a, b, 14.23, .049, .043, SHADE)
    line(a, b, 19.2, .12, .04, SHADE)
    for i, u, v in bays(a, b, 6):
        # Long reveals, a stone sill, paired metal transoms and shorter
        # recessed panes on the ground and upper levels.
        if not i:
            pier(u, u + .57, .2, DECK, -.60, .16, PALE)
        pier(v - .57, min(b, v + .57), .2, DECK, -.60, .16, PALE)
        left, right = u + .56, v - .56
        for x in (left, right):
            mullion(x, .31, 20.18, .181, .048, 'a6a69e')
            # Stone returns on either side of the deep tall slot.
            offset = .088 if x == left else -.088
            M.box(x + offset - .042, x + offset + .042, .32, 18.12, -.49, -.34, STEEL, 'btn')
            for h in (5.05, 8.39, 11.82):
                K.box(x + offset - .044, x + offset + .044, h, h + .51,
                      -.326, -.268, 'd6dbd2', 'n', True)
        for y in (4.35, 9.21, 14.08, 18.73):
            line(v - .57, min(b, v + .57), y, .18, .028, SHADE)
        for h in (1.27, 2.75, 5.82, 7.31, 8.8, 10.29, 11.78, 13.27, 15.87, 17.36):
            line(v - .55, min(b, v + .55), h, .179, .027, 'a8a9a2')
        wall(L if i in (1, 4) else C, left, right, .28, 3.35, -.51, '6b7472')
        if i % 3 != 2:
            wall(W if i % 2 else C, left, right, 4.76, 13.34, -.51, '42535b')
        if i in (1, 2):
            wall(W, left, right, 14.76, 18.12, -.51, '687477')
        mid = (u + v) / 2
        for h, t in ((.27, 3.34), (4.76, 13.34), (14.78, 18.12)):
            M.box(mid - .055, mid + .055, h, t, -.48, -.31, STEEL, 'btn')
        for h in (2.41, 6.2, 9.12, 12.17, 16.81):
            line(left, right, h, -.344, .105, '7d888a')
            line(left, right, h - .091, -.351, .065, BLACK)
        for h in (4.85, 13.21, 14.83):
            line(left, right, h, -.335, .14, BLACK)
        for h in (3.39, 4.75, 13.38, 14.76):
            M.box(left, right, h - .065, h + .035, -.05, .14, SILVER, 'nwe')
        # Window ledge and small inset base below each bay.
        K.box(left, right, .21, .37, -.48, .07, '9e9e94', 'nwe')
        for offset in (.21, .84):
            line(left, right, 3.38 + offset, .046, .037, 'a7a69f')


def side_bays(width, n, detailed=False):
    pitch = width / n
    wall(G, 0, width, .32, DECK, -.35, ['374852'] * 2 + ['647879'] * 2)
    for i in range(n + 1):
        x = i * pitch
        w = min(.59, .143 * pitch)
        pier(max(0, x - w), min(width, x + w), .2, DECK, -.37, .05)
        if i < n:
            mullion(x + pitch / 2, .25, DECK, -.174, .18, 'b3b4af')
    course(0, width, -5, .37, -.36, 0, '7d827f')
    for r, (lo, hi, head) in enumerate(((.38, 3.51, 4.92), (4.92, 8.43, 10.1),
                                        (10.1, 13.53, 15), (15, 18.18, DECK))):
        course(0, width, hi, head, -.35, 0)
        line(0, width, hi - .94, -.212, .134, '899795')
        if detailed:
            line(0, width, head - .44, .022, .036, '979695')
            line(0, width, lo + .14, -.095, .15, BLACK)
            for i, a, b in bays(0, width, n):
                line(a + .62, b - .62, hi - .114, -.18, .18, '2d3539')
                mullion(a + .681, lo + .25, hi - .23, -.148, .114, STEEL)
                mullion(b - .681, lo + .25, hi - .23, -.148, .114, STEEL)
        for i, a, b in bays(0, width, n):
            if K.rng.random() < .27:
                wall(W if (r + i) % 3 else C, a + .4, b - .4, lo, hi, -.315, '5e7379')
            elif detailed and (r + i) % 3 == 0:
                wall(G, a + .4, b - .4, hi - 1.33, hi, -.314, 'a1a59b')


def vestibule():
    """Set the glass on the recessed edge of the existing collision polygon."""
    with K.at(ENTRY, FRONT):
        wall(G, -13.25, 13.25, .09, DECK, -.275, ['385661'] * 2 + ['536c73'] * 2)
        # The upper block sits above a full-width glazed skirt.
        course(-13.25, 13.25, 12.02, 13.38, -.29, .19)
        course(-13.25, 13.25, 19.32, DECK, -.29, .19, PALE)
        pier(-5.86, 5.86, 13.38, 19.32, -.32, .16, 'd0cdc4')
        for u in (-13.25, -6.4, 5.86, 12.71):
            pier(u, u + .54, 0, DECK, -.36, .23, PALE)
        for s in (-1, 1):
            u, v = sorted((s * 6.37, s * 12.71))
            wall(C, u, v, 13.38, 19.32, -.228, '60797b')
            for i in range(4):
                x = u + (i + .5) * (v - u) / 4
                mullion(x, .28, 19.32, -.056, .14, 'aab5b4')
            for y in (1.1, 2.83, 4.88, 7.68, 10.91, 16.68):
                line(u, v, y, -.031, .15, SILVER)
            pier((u + v) / 2 - .225, (u + v) / 2 + .225, 0, 12.02, -.265, .176, 'd3d3cd')
            wall(C, u, v, 0, 4.84, -.21, '657675')
            for i in (0, 1, 2):
                x = u + .15 + (v - u) * i / 3
                wall(G, x, x + 1.97, 9.91, 11.97, -.19, '627574')
        for y in (14.85, 16.33, 17.81):
            line(-5.86, 5.86, y, .18, .031, 'adaea5')
        for x in (-4.4, -2.2, 0, 2.2, 4.4):
            mullion(x, 13.38, 19.32, .183, .031, 'acaca4')
        # A rhythm of narrow lights above an inset central lobby.
        for i, a, b in bays(-5.86, 5.86, 6):
            wall(W if i in (1, 4) else G, a, b, 4.26, 12.02, -.22, '52636c')
            M.box(a - .072, a + .072, 4.27, 12.02, -.20, .10, SILVER, 'btn')
            mullion((a + b) / 2, 4.27, 12.02, -.12, .064, STEEL)
        for y in (5.46, 7.19, 8.83, 10.58):
            line(-5.86, 5.86, y, .036, .133, SILVER)
        course(-5.86, 5.86, 3.44, 4.27, -.24, .37, 'd5d5cf')
        K.box(-13.25, 13.25, -5, .06, -.55, .01, '767870', 'bn')
        for s in (-1, 1):
            a, b = sorted((s * 4.83, s * 5.86))
            wall(C, a, b, .06, 3.44, 0, '61797c')
        for i, a, b in bays(-4.83, 4.83, 6):
            # The door glass itself is at z=8.5. Only hardware projects.
            c = '797967' if i in (1, 4) else '667a7b'
            wall(L if i in (1, 4) else W, a, b, .06, 2.86, 0,
                 [tint(c, .57)] * 2 + [tint(c, 1.13)] * 2)
            wall(G, a, b, 2.86, 3.44, 0, '536568')
            wall(M, a, b, 1.05, 1.17, .019, 'cdd2c8')
            wall(M, a, b, 1.21, 1.24, .024, 'a3b3a8')
            line(a, b, .15, .035, .13, SILVER)
            if i in (1, 2, 3, 4):
                x = b - .138 if i % 2 == 0 else a + .138
                M.box(x - .027, x + .027, .71, 1.65, .10, .16, 'dbded8', '')
                for y in (.73, 1.58):
                    M.box(x - .024, x + .024, y, y + .043, 0, .12, SILVER, 'ns')
        for x in (-4.83, -3.22, -1.61, 0, 1.61, 3.22, 4.83):
            M.box(x - .056, x + .056, .06, 3.44, -.025, .119, STEEL, 'btn')
            mullion(x - .018, .10, 3.4, .14, .051, SILVER)
        M.box(-4.93, 4.93, 2.76, 2.94, -.1, .16, STEEL, 'n')
        M.box(-5.9, 5.9, 3.29, 3.47, -.15, .58, '6d7879', 'n')
        K.box(-4.81, 4.81, 3.255, 3.301, .27, .42, 'e4d9bc', 't', True)
        for x in (-3.22, 0, 3.22):
            M.box(x - .21, x + .21, 2.774, 2.91, .16, .258, BLACK, 'n')
            M.box(x - .125, x + .125, 2.814, 2.879, .24, .274, '658087', 'n')
        for x in (-4.83, -1.61, 1.61, 4.83):
            mullion(x + .071, .14, 2.76, .065, .039, '9aaba7')
            mullion(x - .071, .14, 2.76, .065, .039, '9aaba7')


def low_building():
    K.face([(x, DECK, z) for x, z in PODIUM], '9e9e90', UP)
    for i, (p, q) in enumerate(zip(PODIUM, PODIUM[1:] + PODIUM[:1])):
        frame, w = edge(p, q)
        with frame:
            if i == 0:
                side_bays(17.6, 4, True)
                arcade(17.6, w)
            elif i == 4:
                arcade(0, 26.4)
                with K.at(26.4, 0):
                    side_bays(17.6, 4, True)
                K.box(44, w, -5, DECK, -.5, .08, 'c6c3ba', 'btn')
                for x in (45.08, 46.72, 48.36, 50):
                    mullion(x, .38, DECK, .109, .085, '9e9f9c')
                for j in range(7):
                    line(44, w, 3.03 * j + .36, .105, .045, SHADE)
            elif i != 2:
                side_bays(w, max(1, round(w / 4.62)), i in (1, 3, 5, 6))
            K.box(0, w, DECK, DECK + .73, -.54, .15, 'c7c6bf', 'bwe', top=PALE)
            line(0, w, DECK + .08, .21, .11, SHADE)
    K.box(-74.9, -60, -5, 8, -37.7, -12, STONE, 'bse', top='647959')
    K.box(-74.9, -60, 8, 8.55, -37.7, -37.2, STONE)
    K.box(-74.9, -74.4, 8, 8.55, -37.2, -12, STONE)
    vestibule()


def walk_glass(a, b, p, q, n):
    """Low side rooflights are kept flush with the walkable forecourt."""
    K.box(a, b, -5, .118, p, q, '8b9492', top='b6bcb9')
    for i, u, v in bays(p + .26, q - .26, n):
        for x, lo, hi in bays(a + .28, b - .28, 2):
            plate(G, lo + .046, hi - .046, u + .083, v - .083, .152,
                  ['365358', '57777c', '426366', '29474f'])
        plate(M, a + .21, b - .21, u - .046, u + .046, .177, 'ced4d0')
    for x in (a + .15, (a + b) / 2, b - .15):
        plate(M, x - .072, x + .072, p, q, .164, SILVER)


def approach():
    with K.at(ENTRY, 0):
        K.box(-6.25, 6.25, -5, .06, FRONT, 35, 'a39c91', top='a44a3b')
        for i in range(-3, 4):
            x = i * 1.5
            plate(K, x - .012, x + .012, 9.18, 34.94, .077, '874539')
        for i in range(17):
            z = 10.2 + i * 1.5
            plate(K, -5.98, 5.98, z, z + .024, .078, '814235')
        # Threshold and trench drain. The actual opposing leaves retain
        # a two-leaf centre opening, with the sump below the pavement.
        plate(M, -5.78, 5.78, FRONT, 9.66, .084, '4c5352')
        for i in range(7):
            z = FRONT + .138 * (i + 1)
            plate(M, -5.73, 5.73, z, z + .026, .102, '828988')
        for z in (17.74, 34.64):
            plate(M, -6.05, 6.05, z, z + .18, .093, '545651')
        for s in (-1, 1):
            a, b = sorted((6.37 * s, 13.05 * s))
            walk_glass(a, b, 14.6, 34.9, 7)
            u, v = sorted((5.90 * s, 6.37 * s))
            K.box(u, v, -5, .18, FRONT, 35, SHADE, top=PALE)
            # Posts line up on the curbs, outside the clear approach.
            x = s * 6.15
            M.post(x, 17.12, .243, .18, 5.63, 'afb5b2', 12, cap=False)
            M.post(x, 17.12, .326, .18, .52, '687475', 12)
            M.post(x, 17.12, .329, 5.36, 5.65, SILVER, 12)
            M.beam((x, 5.13, 17.12), (x, 6.07, 15.99), .135, .14, SILVER)
        for z in (8.86, 16.86):
            K.box(-6.65, 6.65, 5.57, 6.12, z, z + .5, 'c5c6c2', '')
            line(-6.65, 6.65, 5.7, z + .53, .07, STEEL)
        for i in range(8):
            x = -5.74 + 1.64 * i
            K.box(x - .36, x + .36, 6.12, 6.68, 8.61, 17.57, 'e0dfd9', '')
            M.box(x - .293, x + .293, 6.207, 6.54, 17.56, 17.61, 'bfc5c1', 'n')
            for z in (10.2, 13.1, 15.87):
                M.box(x - .176, x + .176, 6.063, 6.121, z - .221, z + .221, '707774', 't')
                K.box(x - .105, x + .105, 6.042, 6.066, z - .16, z + .16, 'e4d9b1', 't', True)
            if i == 7:
                continue
            plate(G, x + .36, x + 1.28, FRONT, 17.34, 6.588, '60787f')
            plate(G, x + .36, x + 1.28, FRONT, 17.34, 6.553, '758286', DOWN)
            for j in range(4):
                z = 10.22 + 1.73 * j
                M.box(x + .35, x + 1.29, 6.476, 6.625, z, z + .081, '82898b', 'we')
    walk_glass(-.5, 19.98, 15.5, 21, 2)
    for i in range(1, 6):
        x = -.5 + i * 3.41
        plate(M, x - .063, x + .063, 15.53, 20.97, .19, PALE)


def apron():
    # A stone margin follows the surveyed podium, with the east walk
    # stopping inside the existing plaza footprint. No additional stairs.
    for a, b, z0, z1 in ((-75, -31, 14, 15.4), (-4.5, 46.1, 14, 25.72),
                         (46.1, 47.4, 3, 25.72), (47.4, 62.89, 3, 5.32)):
        K.box(a, b, -5, .043, z0, z1, '98958e', top='b9bab4')
        for i, x, _ in bays(a, b, max(1, round((b - a) / 2.19))):
            plate(K, x, x + .022, z0, z1, .059, '787974')
    for i in range(6):
        z = 14.87 + i * 1.68
        plate(K, -4.5, 46.1, z, z + .023, .069, '8a8c86')
    # Narrow drainage rails are inset in the approach, with continuous
    # covers underneath. Individual slits disappear at distance.
    for x in (-23.32, -12.32):
        plate(M, x - .076, x + .076, 10, 34.55, .084, '555b5c')
        for i in range(74):
            z = 10.14 + i * .33
            plate(M, x - .059, x + .059, z, z + .086, .096, '949a96')
    for s in (-1, 1):
        x = ENTRY + 5.664 * s
        for i in range(4):
            z = 19.54 + i * 4.28
            plate(M, x - .154, x + .154, z, z + .42, .099, STEEL)
            plate(L, x - .099, x + .099, z + .059, z + .361, .111, 'c7b38a')


def terrace():
    for a, b, p, q in ((-57, -38, 3, 11.8), (-3.8, 13.2, 3, 11.8), (-73.3, -60.7, -8.8, 2.2)):
        K.box(a, b, DECK, DECK + .61, p, q, STEEL, top='303e48')
        for i, x, right in bays(a + .036, b - .036, round((b - a) / 2)):
            for j, z, end in bays(p, q, 3):
                G.face([(x, 21.28, z), (right - .063, 21.28, z),
                        (right - .063, 21.16, end - .05), (x, 21.16, end - .05)],
                       '2d4059', UP, vary=.082)
            plate(M, x, x + .038, p, q, DECK + .83, 'a3a9ae')
    K.box(-30.4, -5.2, DECK, 21, 1.4, 7.6, '82886b', top='77925c')
    plant(-22.4, -13.1, 2.6, 6.8, 21, 1.7)
    # Alternate planting strips, paths and the beam trellis on the east.
    for a, b, p, q, c in ((17, 22, -35, 10, '647948'), (23, 28.5, -35, -8, 'a5836a'),
                          (29.4, 35.6, -35, 1, '708354'), (36.5, 40, -36, -9, 'a48266'),
                          (23, 28.5, -7, 9, '566e4f'), (36, 42, -4, 9, '9c7d62')):
        K.box(a, b, DECK, 20.95, p, q, c)
        for x in (a, b):
            K.box(x - .19, x + .19, DECK, 21.24, p, q, PALE)
        if c.startswith(('5', '6', '7')):
            for i, z, end in bays(p + .38, q - .38, 5):
                K.box(a + .41, b - .43, 20.95, 21.39 + K.rng.uniform(0, .24), z, end - .27,
                      c, vary=.095, top='879962')
    for i in range(8):
        K.box(40.6, 60.5, 23.1, 24.1, -36 + 3.6 * i, -35.1 + 3.6 * i, 'd6d5c9', '')
    for x in (40.6, 50.1, 59.6):
        K.box(x, x + .9, 22.3, 23.1, -36, -10, 'cccac0', '')
        for z in (-36, -23.4, -11):
            K.box(x, x + .9, DECK, 22.3, z, z + .9, 'c4c1b8', 'bt')


def build(destination):
    global K, G, M, C, W, L
    K = Kit('Daejeon civic stone', glow=(.92, .80, .54), rough=.76, seed=113)
    G = finish(K, 'Curtain glazing', .18, .32)
    M = finish(K, 'Window frames', .38, .46)
    C = finish(K, 'Cool windows glow', .21, .29, (.075, .104, .119))
    W = finish(K, 'Warm windows glow', .23, .24, (.245, .177, .091))
    L = finish(K, 'Entrance glow', .26, .21, (.46, .323, .166))
    low_building()
    for x0, x1 in TOWERS:
        highrise(x0, x1)
    link()
    summit()
    approach()
    apron()
    terrace()
    for finish_part in (K.matte, G.matte, M.matte, C.matte, W.matte, L.matte, K.lamp):
        finish_part.build()
    bpy.ops.export_scene.gltf(filepath=str(destination), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_texcoords=False, export_animations=False)


if __name__ == '__main__':
    target = Path(__file__).resolve().parents[2] / 'public/models/heroes' / (ID + '.glb')
    if '--' in sys.argv:
        target = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
    build(target)

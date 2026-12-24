"""Very large shopping mall beside Union Park in Hanam. Architecture only.

Metres, X east, Y north, origin in the middle of the building. The outline is
the mapped one. The two river shaped skylights with their white shells, the
round and the diamond roof lights, pool deck, sports courts, white hall with
eight roof lights, curved white ribbon in the east and the plant yards follow
a satellite view. The wall of small moving panels over the main entrance in
the southwest follows a press text. Heights are judged from shadows. All other
walls, doors and lighting are plain estimates.
"""
from math import cos, hypot, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_anyang_city_hall import pane
from gen_hero_hanam_city_hall import parapet
from gen_hero_suwon_station import Kit

WHITE, PALE, PANEL, TRIM, JOINT, GREY, DARK = 'f0f1ee', 'dcdfde', 'c9cecf', 'e4e6e4', 'a3aaac', 'a3a9aa', '333d42'
ROOF, SAND, DUCT = '8b9090', 'd3bd95', ('b9bfbe', 'a9b0b0', 'c6cac8', '959d9e')
BASE, SHOP, DECK, TOP = -6, 6, 20, 24
TURN = radians(17.2)
OUT = [(-171, -112.8), (-210.7, -126.8), (-254.3, -3.5), (-175, 24.4), (-179, 35.6), (-183.2, 35.4), (-190.6, 56.8), (-105.8, 86.2), (-104.5, 82.6),
       (-76.1, 92.4), (-77.8, 97.2), (-61.6, 102.8), (-60.7, 100.3), (8.1, 123.9), (9.2, 120.8), (25.4, 126.3), (24.8, 128.2), (76.5, 145.7), (84.4, 122.3),
       (80.2, 120.9), (93.2, 82.5), (102.1, 85.5), (120.4, 31.6), (127.6, 29.7), (132, 26.3), (134.3, 21.4), (134.5, 16.6), (132.2, 8.6), (128.6, 1.9),
       (122.3, -5.7), (114.5, -14), (103.7, -21.8), (93.8, -27.6), (86, -30.6), (78.7, -31.7), (71.3, -30.5), (66.9, -26.4), (65.1, -21.5), (65.9, -14.6),
       (67, -10.7), (63.9, -.9), (4.5, -21.6), (18.5, -61.3), (3, -69.5), (-28.5, -80.5), (-94.5, -101.8), (-98.7, -89.9), (-102.3, -91.1), (-99.3, -99.5), (-126.9, -109.2), (-130.7, -98.6)]
OUT = [(x+60, z-10) for x, z in OUT]


def q(a, b):
    """Point of the satellite view, .339 m a pixel, moved from roof to ground."""
    return (a*.33917-202, b*.33917-155.7)


def pts(*p):
    return [q(*a) for a in p]


def uv(x, z, u, v):
    """Offset along and across the long axis."""
    c, s = cos(TURN), sin(TURN)
    return (x+u*c-v*s, z+u*s+v*c)


def slab(k, mat, color, a, u0, u1, v0, v1, lo, hi, bottom=False):
    return k.mass(mat, color, [uv(*a, u, v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], lo, hi, bottom)


def even(line, n):
    s = [0]
    for a, b in zip(line, line[1:]):
        s.append(s[-1]+hypot(b[0]-a[0], b[1]-a[1]))
    out, j = [], 0
    for i in range(n+1):
        d = s[-1]*i/n
        while j < len(line)-2 and s[j+1] < d:
            j += 1
        t = (d-s[j])/(s[j+1]-s[j])
        out.append(tuple(p+(r-p)*t for p, r in zip(line[j], line[j+1])))
    return out


def inside(x, z):
    hit = False
    for (a, b), (c, d) in zip(OUT, OUT[1:]+OUT[:1]):
        if (b > z) != (d > z) and x < (c-a)*(z-b)/(d-b)+a:
            hit = not hit
    return hit


def walls(k):
    """Glass street level, panelled storeys with slots, white top edge."""
    k.mass(k.s, PANEL, OUT, BASE, DECK-.1)
    bays = [k.edge(a, b) for a, b in zip(OUT, OUT[1:]+OUT[:1])]
    for o, b in enumerate(bays):
        w = b.width
        b.ledge(k.s, TRIM, 0, w, TOP-1.1, TOP+.9, .35)
        k.s.face(JOINT, [b.at(w, TOP+.9), b.at(0, TOP+.9), b.at(0, DECK), b.at(w, DECK)])
        m, d = max(1, round(w/12)), 11 if w > 13 else 4
        for i in range(m):
            h = DECK-.03*(1+o % 2)
            k.s.face(ROOF, [b.at(i*w/m, h, -d), b.at(i*w/m, h), b.at((i+1)*w/m, h), b.at((i+1)*w/m, h, -d)])
        moving = b.width > 80 and b.start.x < -190
        n = max(1, round(w/11.5))
        du = w/n
        curved = b.start.x > 120 and b.start.y > -22 and w < 14
        for i in range(n):
            u = i*du
            if curved:
                # Round end in the east: tall glass between white fins.
                for h0, h1 in ((.6, 5.6), (6.2, 11.6), (12.2, 17.4), (18, TOP-1.1)):
                    pane(k, b, u, du, h0, h1, .03, .3)
                for h in (0, 5.6, 11.6, 17.4):
                    b.panel(k.s, PALE, u, du, h, h+.6, .05)
                b.ledge(k.s, WHITE, u, .4, .6, TOP-1.1, .5)
                continue
            lit = k.rng.random() < .45
            b.panel(k.l if lit else k.g, '8f8c7c' if lit else k.rng.choice(('4d6269', '455a62')), u, du, .3, SHOP-1, .03)
            b.panel(k.s, 'c3c8c8', u+du/2-.06, .12, .3, SHOP-1, .06)
            b.panel(k.s, TRIM, u, .7, BASE, SHOP-1, .12)
            b.panel(k.s, PALE, u, du, SHOP-1, SHOP, .1)
            if moving:
                continue
            for r in range(3):
                lo = SHOP+r*(TOP-1.1-SHOP)/3
                hi = lo+(TOP-1.1-SHOP)/3
                b.panel(k.s, k.rng.choice(('ccd1d2', 'c5cbcc', 'd3d7d7', 'bfc6c8')), u, du, lo, hi, .03)
                if r:
                    b.panel(k.s, JOINT, u, du, lo-.05, lo+.05, .045)
            b.panel(k.s, JOINT, u, .08, SHOP, TOP-1.1, .05)
            if i % 3 == 1:
                a = u+1.2
                pane(k, b, a, 1.6, SHOP+2, TOP-3, .06, .4)
                pane(k, b, a+3, 1.6, SHOP+2, TOP-3, .06, .4)
        b.panel(k.s, 'a59b8c', 0, w, BASE, .3, .14)
        if moving:
            # Wind driven panels: a shimmering field in many close greys.
            cols, rows = 36, 8
            for r in range(rows):
                for c in range(cols):
                    f = sin(c*.33+r*.55)+sin(c*.13-r*.8)+k.rng.random()*.9-.45
                    tone = ('a9b5ba', 'bcc6ca', 'cfd7d9', 'e2e7e8')[min(3, max(0, int((f+2.2)/1.15)))]
                    glowing = f > 1.25
                    b.panel(k.l if glowing else k.s, '93a0a4' if glowing else tone, 2+c*(w-4)/cols, (w-4)/cols, SHOP+(TOP+1.5-SHOP)*r/rows, SHOP+(TOP+1.5-SHOP)*(r+1)/rows, .7)
            b.ledge(k.s, WHITE, 1.6, w-3.2, TOP+1.5, TOP+2, 1)
            b.ledge(k.s, WHITE, 1.6, w-3.2, SHOP-.5, SHOP, 2.4)
            for u in (1.6, w-2):
                b.ledge(k.s, WHITE, u, .4, SHOP, TOP+1.5, 1)
            for i in range(8):
                u = w*.36+i*2.9
                b.panel(k.l, 'a59c84', u, 2.7, .1, 3.2, .3)
                b.ledge(k.s, 'bfc5c6', u-.14, .12, .1, 4.8, .4)
            b.ledge(k.s, 'bfc5c6', w*.36, 23, 3.2, 3.4, .42)


def yard(k, corners, cols, rows, seed_tone=0, h=DECK+2.6):
    """Plant yard: grey floor, upstand and rows of air handling boxes."""
    p = pts(*corners)
    k.mass(k.s, '7d8384', p, DECK-.1, h, False)
    a, b, c, d = p
    for i in range(cols):
        for j in range(rows):
            if k.rng.random() < .36:
                continue
            s, t = (i+.5)/cols, (j+.5)/rows
            x = (a[0]*(1-s)+b[0]*s)*(1-t)+(d[0]*(1-s)+c[0]*s)*t
            z = (a[1]*(1-s)+b[1]*s)*(1-t)+(d[1]*(1-s)+c[1]*s)*t
            u, v = k.rng.uniform(1.6, 3.6), k.rng.uniform(1.1, 2.4)
            slab(k, k.s, k.rng.choice(DUCT), (x, z), -u, u, -v, v, h, h+k.rng.uniform(.9, 2.6))


def river(k, north, south, n, rise, white, seed):
    """Vaulted skylight between two curved edges with a white shell on part of it."""
    a, b = even(pts(*north), n), even(pts(*south), n)
    cut = (0, .18, .36, .52, .7, .86, 1)
    base = TOP+.2

    def at(i, t):
        end = min(1, sin(pi*(i+.35)/(n+.7))*2.4)
        return (a[i][0]+(b[i][0]-a[i][0])*t, -(a[i][1]+(b[i][1]-a[i][1])*t), base+rise*end*sin(pi*t)**.8 if 0 < t < 1 else base)

    for i in range(n):
        for j, (s, t) in enumerate(zip(cut, cut[1:])):
            p = [at(i, t), at(i+1, t), at(i+1, s), at(i, s)]
            if white(i/n, (s+t)/2):
                k.s.face(('f3f4f1', 'eceeeb')[i % 2], p)
            else:
                lit = (i*7+j*3+seed) % 9 == 0
                tone = k.rng.choice(('566765', '5d6f6d', '50615f')) if t < .55 else k.rng.choice(('6c8896', '7592a0', '64808e'))
                (k.l if lit else k.g).face('7a8c8c' if lit else tone, p)
                m = [tuple(u+(v-u)*.07 for u, v in zip(p[0], p[1])), tuple(u+(v-u)*.07 for u, v in zip(p[3], p[2]))]
                k.s.face('c5cbca', [tuple(v+(.05 if w == 2 else 0) for w, v in enumerate(r)) for r in (p[0], m[0], m[1], p[3])])
        for e, f in ((a, 1), (b, 0)):
            u, v = e[i], e[i+1]
            g = k.edge(u, v) if not f else k.edge(v, u)
            g.panel(k.s, PALE, 0, g.width, DECK-.1, base, .02)
            g.ledge(k.s, WHITE, 0, g.width, base-.3, base+.25, .4)
    for e, f in ((0, 0), (n, 1)):
        g = k.edge(a[e], b[e]) if not f else k.edge(b[e], a[e])
        g.panel(k.s, PALE, 0, g.width, DECK-.1, base, .02)


def shell(k, outer, inner, lo, hi, top=None):
    """White collar rising to a many sided pane of dark glass."""
    p, r = pts(*outer), pts(*inner)
    k.mass(k.s, PALE, p, DECK-.1, lo, False)
    n = len(p)
    for i in range(n):
        j = (i+1) % n
        a, b, c, d = p[i], p[j], r[j], r[i]
        m, l = [((u[0]*.45+v[0]*.55), (u[1]*.45+v[1]*.55)) for u, v in ((a, d), (b, c))]
        mid = lo+(hi-lo)*.75
        for f in ([(*a, lo), (*b, lo), (*l, mid), (*m, mid)], [(*m, mid), (*l, mid), (*c, hi), (*d, hi)]):
            k.s.face(('f3f4f1', 'e9ece9')[i % 2], [(x, -z, h) for x, z, h in reversed(f)])
    cx, cz = sum(a[0] for a in r)/n, sum(a[1] for a in r)/n
    for i in range(n):
        a, b = r[i], r[(i+1) % n]
        (k.l if i % 3 == 0 else k.g).face('5f706f' if i % 3 == 0 else '4f605f', [(b[0], -b[1], hi), (a[0], -a[1], hi), (cx, -cz, hi+(top or .8))])
        g = [(a[0], -a[1], hi+.06), (a[0]+.35, -a[1]+.35, hi+.06), (cx, -cz, hi+(top or .8)+.06)]
        k.s.face(PALE, g)


def roofs(k):
    k.mass(k.s, ROOF, OUT, DECK-.3, DECK-.1, False)
    # Small tiles, so that no large face is lost under the plant yards.
    for i in range(-19, 19):
        for j in range(-15, 15):
            c = [uv(0, 0, u, v) for u, v in ((i*12, j*12), (i*12+12, j*12), (i*12+12, j*12+12), (i*12, j*12+12))]
            if sum(inside(*p) for p in c) > 2:
                k.s.face(ROOF, [(x, -z, DECK) for x, z in reversed([p for p in c if inside(*p)])])
    # Western car deck with bays, canopies and the diamond roof light.
    k.mass(k.s, 'bfa79b', pts((165, 105), (298, 150), (222, 410), (75, 362)), DECK-.1, DECK+.08, False)
    for a, m in (((112, 340), 14), ((196, 165), 9)):
        for i in range(m):
            x, z = q(a[0]+i*8, a[1]+i*2.5)
            slab(k, k.s, 'e6e2da', (x, z), 0, .15, 0, 5, DECK+.08, DECK+.12)
    for y in (0, 34):
        slab(k, k.s, DUCT[0], q(172, 122+y), 0, 38, 0, 7, DECK+3, DECK+3.25, True)
        for u in (2, 13, 24, 35):
            slab(k, k.s, GREY, q(172, 122+y), u, u+.3, 3.3, 3.6, DECK, DECK+3)
    shell(k, ((168, 232), (212, 246), (240, 264), (231, 296), (166, 338), (138, 272)), ((180, 252), (208, 260), (222, 272), (214, 290), (182, 304), (170, 276)), DECK+1, DECK+5.5)
    # Plant yards.
    yard(k, ((145, 55), (268, 96), (262, 116), (136, 74)), 6, 1)
    yard(k, ((112, 118), (133, 124), (56, 356), (34, 350)), 1, 9)
    yard(k, ((40, 372), (262, 445), (252, 484), (30, 412)), 11, 2)
    yard(k, ((318, 130), (380, 150), (358, 262), (290, 240)), 3, 4)
    yard(k, ((468, 222), (640, 285), (600, 375), (440, 318)), 8, 5)
    yard(k, ((752, 418), (912, 474), (905, 492), (742, 436)), 9, 1)
    yard(k, ((290, 408), (540, 492), (520, 580), (262, 482)), 11, 4)
    yard(k, ((556, 505), (716, 558), (735, 630), (535, 585)), 8, 3)
    yard(k, ((848, 562), (930, 598), (885, 675), (812, 660)), 4, 4)
    yard(k, ((250, 510), (520, 612), (545, 660), (228, 566)), 11, 2)
    yard(k, ((660, 668), (822, 722), (822, 762), (640, 712)), 7, 2)
    yard(k, ((860, 752), (1010, 806), (990, 852), (842, 802)), 7, 3)
    yard(k, ((932, 432), (1110, 470), (1030, 495), (918, 484)), 6, 2)
    yard(k, ((990, 385), (1090, 420), (1110, 458), (1000, 425)), 5, 2)
    yard(k, ((1048, 612), (1086, 624), (1060, 696), (1024, 684)), 2, 4)
    # White frames over the middle yard.
    for i in range(9):
        x, z = q(558+i*20.6, 462+i*6.6)
        slab(k, k.s, WHITE, (x, z), 0, .3, 0, 15.5, DECK+6, DECK+6.3, True)
    for v in (0, 5, 10, 15.2):
        slab(k, k.s, WHITE, q(558, 462), 0, 59, v, v+.3, DECK+6, DECK+6.3, True)
    for u in (0, 29, 58.6):
        for v in (0, 15.2):
            slab(k, k.s, WHITE, q(558, 462), u, u+.3, v, v+.3, DECK+2, DECK+6)
    # White hall with eight slanted roof lights beside the pool.
    p = pts((498, 134), (778, 234), (756, 306), (472, 208))
    parapet(k, k.mass(k.s, PALE, p, DECK-.1, 27, False), 27, .5, .2)
    k.mass(k.s, 'f4f4f0', p, 26.8, 27.05, False)
    for i in range(8):
        x, z = q(505+i*29.8, 164+i*10.6)
        slab(k, k.s, TRIM, (x, z), -2.6, 2.6, 0, 13.2, 27, 27.7)
        slab(k, k.l if i % 3 == 0 else k.g, '6a7876' if i % 3 == 0 else '55645f', (x, z), -2.1, 2.1, .5, 12.7, 27.7, 27.85)
    slab(k, k.s, WHITE, q(730, 272), 0, 13, 0, 10.5, DECK, 28.6)
    # Ribbed metal roof and the flat raised block.
    p = pts((400, 108), (474, 132), (432, 246), (366, 226))
    parapet(k, k.mass(k.s, PALE, p, DECK-.1, 27.5, False), 27.5, .6, .2)
    for i in range(8):
        slab(k, k.s, ('787d7c', '848988')[i % 2], q(401+i*8.6, 112+i*2.7), 0, 2.9, .6, 38, 27.5, 27.75)
    p = pts((770, 530), (848, 556), (806, 664), (736, 634))
    parapet(k, k.mass(k.s, PALE, p, DECK-.1, 27, False), 27, .5, .2)
    k.mass(k.s, 'c2c3bd', p, 26.8, 27.04, False)
    k.mass(k.g, '5b6f7c', pts((756, 594), (800, 608), (792, 632), (748, 618)), 27, 27.2, False)
    # Pool deck.
    k.mass(k.s, SAND, pts((640, 268), (755, 308), (778, 236), (808, 246), (775, 372), (914, 424), (905, 460), (742, 410), (620, 350)), DECK-.1, DECK+.1, False)
    for p in (((776, 238), (811, 246), (800, 290), (782, 292)), ((782, 292), (800, 290), (778, 374), (800, 388), (798, 398), (766, 384), (758, 366), (768, 340), (782, 318)),
              ((818, 392), (912, 424), (904, 440), (836, 418), (820, 404))):
        k.mass(k.s, WHITE, pts(*p), DECK, DECK+.6, False)
        c = pts(*p)
        cx, cz = sum(a[0] for a in c)/len(c), sum(a[1] for a in c)/len(c)
        k.mass(k.g, '5da3b5', [(cx+(x-cx)*.93, cz+(z-cz)*.93) for x, z in c], DECK+.6, DECK+.66, False)
    for cx, cz, r, c, h in ((698, 340, 6.5, WHITE, 1), (698, 338, 3, '5da3b5', 1.1), (655, 298, 4.5, '8f959c', 2.6)):
        x, z = q(cx, cz)
        k.mass(k.s, c, [(x+r*cos(i*pi/8), z+r*.7*sin(i*pi/8)) for i in range(16)], DECK, DECK+h, False)
    for i in range(4):
        x, z = q(650+i*20, 345+i*7)
        slab(k, k.s, 'f0ece2', (x, z), 0, 2.4, 0, 2.4, DECK+2.4, DECK+2.55, True)
        slab(k, k.s, GREY, (x, z), 1.1, 1.25, 1.1, 1.25, DECK, DECK+2.4)
    # Sports courts with fences.
    for p, c in ((((1042, 486), (1092, 502), (1064, 576), (1014, 562)), '4e8a45'), (((945, 624), (1012, 642), (990, 702), (926, 682)), 'a8675b'), (((926, 682), (990, 702), (962, 768), (902, 746)), '44527e')):
        f = k.mass(k.s, c, pts(*p), DECK, DECK+.12, False)
        for b in f:
            m = max(1, round(b.width/6))
            for i in range(m+1):
                b.ledge(k.s, GREY, min(i*b.width/m, b.width-.12), .12, DECK, DECK+5, .12)
            b.panel(k.s, 'e8e8e2', .5, b.width-1, DECK+4.9, DECK+5, .1)
        mid = pts(*p)
        cx, cz = sum(a[0] for a in mid)/4, sum(a[1] for a in mid)/4
        slab(k, k.s, WHITE, (cx, cz), -8, 8, -.08, .08, DECK+.12, DECK+.16)


def skylights(k):
    river(k, ((302, 332), (318, 300), (350, 286), (398, 298), (425, 324), (470, 350), (560, 384), (610, 384), (660, 385), (710, 405), (742, 432), (800, 466), (860, 494), (905, 508)),
          ((303, 356), (330, 385), (365, 402), (420, 422), (480, 446), (550, 466), (620, 482), (690, 505), (760, 530), (830, 552), (898, 572)), 26, 6.5,
          lambda s, t: (s < .16 and t > .3) or (s < .5 and .36 < t < .72) or (.5 <= s < .66 and .52 < t < .72), 2)
    river(k, ((340, 490), (400, 518), (470, 553), (560, 588), (640, 618), (740, 648), (820, 670), (886, 684)),
          ((342, 512), (366, 556), (430, 588), (520, 614), (560, 640), (640, 658), (730, 684), (800, 706), (840, 728), (876, 716)), 24, 5.5,
          lambda s, t: t > .44 and s < .88, 5)
    shell(k, ((902, 522), (930, 502), (965, 494), (1022, 504), (1030, 530), (1012, 580), (945, 612), (904, 582)),
          ((932, 526), (950, 510), (972, 504), (1006, 512), (1012, 530), (998, 552), (962, 572), (938, 556)), TOP+2, TOP+7, 1.2)


def ribbon(k):
    """White curved roof edge around the round east end."""
    mid = even(pts((972, 408), (964, 372), (974, 350), (1000, 340), (1050, 350), (1092, 378), (1130, 416), (1156, 455), (1158, 482), (1146, 504), (1122, 506)), 22)
    n = len(mid)
    left, right = [], []
    for i in range(n):
        a, b = mid[max(i-1, 0)], mid[min(i+1, n-1)]
        s = hypot(b[0]-a[0], b[1]-a[1])
        w = 5.2*min(1, .55+.2*min(i, n-1-i))
        nx, nz = (b[1]-a[1])/s, -(b[0]-a[0])/s
        left.append((mid[i][0]+nx*w, mid[i][1]+nz*w))
        right.append((mid[i][0]-nx*w, mid[i][1]-nz*w))
    for i in range(n-1):
        k.mass(k.s, ('f2f3f0', 'e9ebe8')[i % 2], [left[i], left[i+1], right[i+1], right[i]], 28.6, 30.2)
        g = k.edge(right[i], right[i+1])
        for e in (k.edge(right[i], right[i+1]), k.edge(left[i+1], left[i])):
            if e.at(0, 0, 1)[0]**2 >= 0:
                e.panel(k.g, '5a6d73', 0, e.width, TOP, 28.6, -.8)
                e.panel(k.s, WHITE, 0, .25, TOP, 28.6, -.7)
        g = k.edge(left[i+1], left[i])
        g.panel(k.l, 'd9d2bd', 0, g.width, 28.3, 28.6, .02)
    k.mass(k.s, 'a8957c', pts((985, 366), (1030, 362), (1080, 392), (1115, 440), (990, 392)), DECK, TOP, False)


def entrances(k):
    """White portal in the south and canopies over the doors along the street."""
    a = q(560, 650)
    slab(k, k.s, WHITE, a, 0, 24, 6, 28, 23.2, 25.7, True)
    for u in (0, 22.8):
        slab(k, k.s, WHITE, a, u, u+1.2, 22, 28, BASE, 23.2, True)
    slab(k, k.g, '4d6670', a, 1.2, 22.8, 18, 25, BASE, 23.2)
    face = k.edge(uv(*a, 1.2, 25), uv(*a, 22.8, 25))
    for i in range(9):
        w = face.width/8
        if i < 8:
            face.panel(k.l, 'a59c84', i*w+.1, w-.2, .2, 3.1, .05)
            face.panel(k.l if i % 2 else k.g, '80877f' if i % 2 else '566d77', i*w+.1, w-.2, 4, 8, .05)
        face.ledge(k.s, 'cfd4d4', min(i*w, face.width-.14), .14, .2, 23.1, .15)
    for h in (3.2, 8.2, 13, 17.5):
        face.panel(k.s, 'cfd4d4', 0, face.width, h, h+.25, .1)
    for p0, p1 in ((OUT[6], OUT[7]), (OUT[12], OUT[13]), (OUT[16], OUT[17]), (OUT[1], OUT[2])):
        b = k.edge(p0, p1)
        n = 2 if b.width > 60 else 1
        for i in range(n):
            u = b.width*(i+.5)/n-7
            b.ledge(k.s, WHITE, u, 14, 4.4, 4.9, 3.6)
            for j in range(4):
                b.panel(k.l, 'a59c84', u+1+j*3.05, 2.9, .3, 3.2, .16)


if __name__ == '__main__':
    k = Kit('Mall', 2016, (.8, .72, .56))
    walls(k)
    roofs(k)
    skylights(k)
    ribbon(k)
    entrances(k)
    k.save('hanam-starfield')

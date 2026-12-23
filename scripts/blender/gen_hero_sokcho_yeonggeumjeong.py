"""Yeonggeumjeong: the pavilion over the sea, its 50 m footbridge and the pavilion on the rock.

python3 scripts/blender/gen_hero_sokcho_yeonggeumjeong.py
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit
from gen_hero_sokcho_abai_gaetbae import rock
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, bracket, parts, post
import gen_hero_namwon_gwanghallu as giwa

TILED_SLOPE, TUBE = giwa.tiled_slope, giwa.tube


def roof(*args, pitch=.75):
    """The shared hip-and-gable roof with a coarser tile pitch for wide sites."""
    def tube(group, color, path, radius, sides=5, variation=0):
        TUBE(group, color, path[::2] if len(path) > 10 else path, radius, sides, variation)

    giwa.tiled_slope = lambda g, s, w, d, _=0: TILED_SLOPE(g, s, w, d, pitch=pitch)
    giwa.tube = tube
    try:
        giwa.roof(*args)
    finally:
        giwa.tiled_slope, giwa.tube = TILED_SLOPE, TUBE


HILL, SEA = (-29.5, 13.0), (29.5, -13.0)
CREST, DECK = 8.0, 3.7
PALETTE.update(wood=(.33, .055, .035), jade=(.034, .235, .169), stone=(.42, .40, .36),
               tile=(.075, .082, .092), ridge=(.15, .155, .16))


def ground(x):
    return -.043*x


def mound(x, z):
    d = hypot((x-HILL[0])/1.05, (z-HILL[1])/.92)
    a = atan2(z-HILL[1], x-HILL[0])
    r = d/(1+.10*sin(3*a+1)+.05*sin(7*a))
    if r < 5.6:
        return CREST-.1
    h = max(0, (CREST-.1)*(1-(r-5.6)/8.4)**.8) if r < 14 else 0
    # A cutting keeps the rock below the stair treads.
    along, across = stair_line(x, z)
    if along > 3.5 and abs(across) < 2.6:
        h = min(h, max(0, 7.6-(along-4.4)*.79))
    return h


def stair_line(x, z):
    u, v = x-HILL[0], z-HILL[1]
    return u*sin(.35)+v*cos(.35), u*cos(.35)-v*sin(.35)


def shelf(k):
    """Wave-cut granite: a broken rock floor with sea water standing in the hollows."""
    nx, nz, x0, x1, z0, z1 = 47, 27, -46, 46, -27, 29
    level = []
    for j in range(nz+1):
        for i in range(nx+1):
            x, z = x0+(x1-x0)*i/nx, z0+(z1-z0)*j/nz
            # The rounded rim of the shelf is cut irregularly and dips below the ground.
            edge = max(((x-0)/45)**4, 0)+((z-0)/27)**4
            n = (.55*sin(x*.41+z*.23)+.45*sin(z*.57-x*.19+2)+.35*sin(x*1.13+1.7*sin(z*.7)))
            n += k.rng.uniform(-.35, .35)
            top = .55+.55*n-max(0, edge-.72)*7
            m = mound(x, z)
            if m > 0:
                top = max(top, m+(k.rng.uniform(-.55, .45) if m < CREST-.2 else 0))
            level.append((x, z, top, m))
    pts, shade, wet = [], [], []
    for x, z, top, m in level:
        pool = top < .22 and top > -1.2
        wet.append(pool)
        pts.append((x, ground(x)+(.22 if pool else top), z))
        shade.append(k.rng.uniform(.85, 1.2)*(.75+.25*min(1, max(0, top))))
    stone, water = [], []
    n = nx+1
    for j in range(nz):
        for i in range(nx):
            a, b, c, d = j*n+i, (j+1)*n+i, (j+1)*n+i+1, j*n+i+1
            if all(level[q][2] < -1.6 for q in (a, b, c, d)):
                continue
            target = water if sum(wet[q] for q in (a, b, c, d)) >= 3 else stone
            target += [(a, b, c), (a, c, d)] if (i+j) % 2 else [(a, b, d), (b, c, d)]
    k.mesh('5d5b57', pts, stone, shade=shade)
    k.mesh('2a5a62', pts, water, shade=[1]*len(pts), smooth=True)


def bridge(k):
    a = (HILL[0]+12.6, HILL[1]-6.0)
    dx, dz = SEA[0]-a[0], SEA[1]-a[1]
    length = hypot(dx, dz)-6.6
    yaw = atan2(-dz, dx)
    k.at(a[0], 0, a[1], yaw)
    half = 1.6
    k.box('b9b8b0', length/2, DECK-.42, 0, length, .42, 2*half, vary=.02)
    for s in (-1, 1):
        k.box('cfcec6', length/2, DECK, s*(half-.10), length, .16, .26, skip='b')
        k.box('8b8a83', length/2, DECK-.62, s*(half-.5), length, .22, .35, skip='t')
    for i in range(24):
        k.box('a4a49c', length*(i+.5)/24, DECK, 0, length/24-.06, .025, 2*half-.5, skip='blrfk', vary=.09)
    for i in range(7):  # Paired piers with crossheads and stained feet
        x = 3+i*(length-6)/6
        k.box('aaa9a1', x, DECK-1.05, 0, .9, .45, 2*half+.2)
        for z in (-.95, .95):
            k.lathe('a3a299', x, z, [(.62, -3.2), (.62, .15), (.40, .2), (.36, DECK-1.0)], 10,
                    shade=[.45]*10+[.5]*10+[.7]*10+[1]*10)
    for s in (-1, 1):
        n = 20
        z = s*(half-.10)
        for i in range(n+1):
            x = length*i/n
            k.box('e4e6e4', x, DECK+.14, z, .13, 1.0, .13, skip='b')
            if i % 6 == 2:
                k.lathe('dfe4e6', x, z, [(.05, DECK+1.1), (.04, DECK+2.6)], 6, top=False)
                k.lathe('fff0cc', x, z, [(.02, DECK+2.55), (.17, DECK+2.68), (.17, DECK+2.86), (.02, DECK+3.0)],
                        8, mat='glow')
        for y, t in ((1.12, .10), (.80, .05), (.46, .05)):
            k.box('eef0ee', length/2, DECK+y, z, length, t, t)
    # Broad stairs from the shelf up to the shore end.
    for i in range(18):
        y = DECK-(i+1)*(DECK-.75)/18
        k.box('aeada5', -.17-i*.33, -2.5, 0, .33, y+2.5, 3.0, skip='b', vary=.05)
    for s in (-1, 1):
        k.rail('eef0ee', [(0, DECK, s*1.45), (-18*.33, .75, s*1.45)], h=1.05, post=1.5, bars=2)
    k.at()
    return yaw


def pavilion_square(k, yaw):
    """Four-sided timber pavilion on a raised stone terrace over the rocks."""
    group = 'sea'
    parts.pop(group, None)
    k.at(SEA[0], 0, SEA[1], yaw-pi/2)  # Front faces back along the bridge
    # Terrace with bevelled corners on stub piers.
    c = 2.0
    r = 7.0
    plan = [(-r+c, r), (r-c, r), (r, r-c), (r, -r+c), (r-c, -r), (-r+c, -r), (-r, -r+c), (-r, r-c)]
    k.prism('b4b2a8', plan, DECK-.55, DECK, bottom=True)
    k.prism('c6c4ba', [(x*.985, z*.985) for x, z in plan], DECK, DECK+.05)
    for i in range(8):
        for q in ((.35, 1) if i % 2 else (0,)):
            x0, z0 = plan[i]
            x1, z1 = plan[(i+1) % 8]
            x, z = x0+(x1-x0)*q, z0+(z1-z0)*q
            k.lathe('99978e', x*.86, z*.86, [(.62, -4), (.60, .2), (.44, .3), (.44, DECK-.5)], 10,
                    shade=[.45]*20+[.7]*10+[1]*10, top=False)
    for i in range(8):
        p, q = plan[i], plan[(i+1) % 8]
        if i == 0:  # Bridge side stays open in the middle
            k.rail('eef0ee', [(p[0], DECK, p[1]), (-1.7, DECK, p[1])], bars=2, post=1.2)
            k.rail('eef0ee', [(1.7, DECK, p[1]), (q[0], DECK, q[1])], bars=2, post=1.2)
        else:
            k.rail('eef0ee', [(p[0]*.985, DECK, p[1]*.985), (q[0]*.985, DECK, q[1]*.985)], bars=2, post=1.5)
    base = DECK+.42
    k.box('8f8d84', 0, DECK, 0, 9.0, .22, 8.2, vary=.03)
    k.box('a09e94', 0, DECK+.22, 0, 8.3, .20, 7.5, vary=.03)
    for i in range(18):
        k.box('8a6848', -3.9+i*.46, base, 0, .45, .04, 7.2, skip='b', vary=.16)
    xs, ys, top = (-3.55, -1.18, 1.18, 3.55), (-3.15, 0, 3.15), base+3.15
    for x in xs:
        for y in ys:
            if abs(x) < 2 and y == 0:
                continue
            post(group, 'stone', x, y, [(base-.02, .30, .30), (base+.20, .27, .27)], 8)
            post(group, 'wood', x, y, [(base+.18, .175, .175), (top, .15, .15)], 10)
            if abs(y) > 3:
                bracket(group, x, y, top, -1 if y < 0 else 1, 1, 2)
            if abs(x) > 3:
                bracket(group, x, y, top, -1 if x < 0 else 1, 0, 1)
    for y in (-3.15, 3.15):
        for z, h, color in ((top-.18, .26, 'jade'), (top+.05, .10, 'ochre'), (top+.36, .24, 'jade')):
            box(group, color, (0, y, z), (7.4, .24, h))
        for i in range(12):  # Painted diamonds on the lintel
            box(group, 'trim' if i % 2 else 'ochre', (-3.2+i*.58, y*1.04, top-.18), (.26, .03, .12))
    for x in (-3.55, 3.55):
        for z, h, color in ((top-.18, .26, 'jade'), (top+.05, .10, 'ochre'), (top+.36, .24, 'jade')):
            box(group, color, (x, 0, z), (.24, 6.5, h))
    # Low balustrade between posts, open at the bridge side.
    for y in (-3.15, 3.15):
        for z in (.12, .55):
            for x in ((-2.35, 2.35) if y < 0 else (0,)):  # Front middle bay is the entry
                box(group, 'wood', (x, y, base+z), (2.3 if y < 0 else 6.9, .09, .08))
        for i in range(13):
            if y < 0 and abs(-3.0+i*.5) < 1.1:
                continue
            box(group, 'wood', (-3.0+i*.5, y, base+.33), (.07, .07, .40))
    roof(group, (0, 0), 5.35, 4.85, 3.0, 1.9, top+.55, top+1.65, top+3.05)
    k.absorb(parts[group])
    k.quad('6b3a2a', *[(x, top+.62, z) for x, z in ((-4.7, -4.2), (4.7, -4.2), (4.7, 4.2), (-4.7, 4.2))])
    k.box('6b1f16', 0, top-.02, 3.42, 1.9, .60, .08)
    k.box('16130f', 0, top+.03, 3.47, 1.75, .50, .03)
    k.text('efe6cc', '영금정', 0, top+.09, 3.50, .38, mat='glow')
    for x in (-1.18, 1.18):
        k.box('ffdf9c', x, top-.42, 0, .30, .34, .30, mat='glow')
        k.beam('3a2a20', (x, top-.1, 0), (x, top+.6, 0), .04)
    k.at()


def pavilion_octagon(k):
    """Eight-post pavilion with a pointed tiled roof on the crest."""
    x0, z0 = HILL
    k.at(x0, 0, z0, .35)
    y = CREST
    group = 'hill'
    parts.pop(group, None)
    octo = lambda r, a0=pi/8: [(r*sin(a0+i*tau/8), r*cos(a0+i*tau/8)) for i in range(8)]
    k.prism('8d8b83', octo(5.0), y-1.8, y+.30, vary=.03)
    k.prism('a3a197', octo(4.5), y+.30, y+.52, vary=.03)
    k.prism('8a6848', octo(4.0), y+.52, y+.56)
    base, top = y+.52, y+3.75
    ring = octo(3.55)
    for i, (x, z) in enumerate(ring):
        post(group, 'stone', x, -z, [(base, .30, .30), (base+.24, .26, .26)], 8)
        post(group, 'wood', x, -z, [(base+.2, .18, .18), (top, .155, .155)], 10)
        x1, z1 = ring[(i+1) % 8]
        for h, t, color in ((top-.32, .28, '1f6b57'), (top-.02, .12, 'c98a2e'), (top+.12, .26, '1f6b57')):
            k.beam(color, (x, h, z), (x1, h, z1), .22, t)
        for t in (.28, .5, .72):  # Bracket blocks under the eaves
            u, w = x+(x1-x)*t, z+(z1-z)*t
            k.beam('c98a2e', (u*.97, top+.28, w*.97), (u*1.16, top+.42, w*1.16), .14, .20, caps=True)
        k.beam('2f8069', (x*.95, top+.30, z*.95), (x*1.22, top+.50, z*1.22), .20, .26, caps=True)
        if i not in (0,):
            for h in (.14, .62):
                k.beam('7d2a1c', (x, base+h, z), (x1, base+h, z1), .09)
            for j in range(1, 7):
                u, w = x+(x1-x)*j/7, z+(z1-z)*j/7
                k.beam('7d2a1c', (u, base+.1, w), (u, base+.62, w), .06)
    k.absorb(parts[group])
    # Concave eight-sided tiled roof, lifted at the corners.
    R, H, courses, rows = 5.35, 2.75, 7, 4

    def surface(i, u, t):
        r = R*(1-t)+.22*t
        a, b = octo(r)[i], octo(r)[(i+1) % 8]
        lift = .34*abs(2*u-1)**3*(1-t)**2
        return Vec(a[0]+(b[0]-a[0])*u, top+.42+H*t**1.45+lift, a[1]+(b[1]-a[1])*u)
    for i in range(8):
        for c in range(courses):
            pts = [surface(i, (c+f)/courses, r/rows) for r in range(rows+1) for f in (0, .5, 1)]
            pts = [(p[0], p[1]+(.075*(1-.7*(q//3)/rows) if q % 3 == 1 else 0), p[2]) for q, p in enumerate(pts)]
            k.mesh('3b4148', pts, [(3*r+f, 3*r+f+1, 3*r+f+4, 3*r+f+3) for r in range(rows) for f in (0, 1)],
                   vary=.18, smooth=True)
            a, b = surface(i, c/courses, 0), surface(i, (c+1)/courses, 0)
            k.quad('565d63', (a[0], a[1]-.16, a[2]), (b[0], b[1]-.16, b[2]), b, a)
            m = surface(i, (c+.5)/courses, 0)
            n = surface(i, (c+.5)/courses, .3)
            k.beam('2f8069', (m[0]*.99, m[1]-.22, m[2]*.99), (n[0], n[1]-.32, n[2]), .10, caps=True)
        path = [surface(i, 0, r/5) for r in range(6)]
        k.tube('6a6f72', [(p[0], p[1]+.10, p[2]) for p in path], .11, 5)
        a, b = surface(i, 0, .02), surface(i, 1, .02)
        k.quad('7a4632', (a[0], a[1]-.2, a[2]), (0, top+1.2, 0), (b[0], b[1]-.2, b[2]))
    k.lathe('6a6f72', 0, 0, [(.42, top+H+.35), (.36, top+H+.62), (.20, top+H+.72), (.30, top+H+.95),
                             (.18, top+H+1.2), (0, top+H+1.45)], 10, top=False)
    k.box('ffdf9c', 0, top-.35, 0, .36, .40, .36, mat='glow')
    k.beam('3a2a20', (0, top, 0), (0, top+1.2, 0), .05)
    k.at()
    # Rock stair with handrails, climbing the landward face.
    k.at(x0, 0, z0, .35)
    n = 26
    for i in range(n):
        h = y+.30-(i+1)*(y-.9)/n
        k.box('a5a399', 0, h-1.6, 4.85+i*.36, 2.0, 1.6, .37, skip='b', vary=.06)
    for s in (-1, 1):
        k.rail('d9dbd7', [(s*1.0, y+.3, 4.9), (s*1.0, .95, 4.9+n*.36)], h=1.0, post=1.4, bars=2)
    ring = octo(4.75)
    for i in range(8):
        if i == 7:
            continue
        a, b = ring[i], ring[(i+1) % 8]
        k.rail('d9dbd7', [(a[0], y+.3, a[1]), (b[0], y+.3, b[1])], h=.95, post=1.3, bars=2)
    k.at()


def Vec(x, y, z):
    return (x, y, z)


if __name__ == '__main__':
    k = Kit(21)
    shelf(k)
    yaw = bridge(k)
    pavilion_square(k, yaw)
    pavilion_octagon(k)
    for i in range(26):  # Loose blocks round both footings
        cx, cz = (SEA if i % 2 else HILL)
        a, r = k.rng.uniform(0, tau), k.rng.uniform(7.4, 13.5)
        x, z = cx+r*cos(a), cz+r*sin(a)
        if abs(stair_line(x, z)[1]) < 2.8 and stair_line(x, z)[0] > 0:
            continue
        rock(k, x, ground(x)+mound(x, z)*.93-.25, z, k.rng.uniform(.6, 1.7), color='57544f')
    k.export('sokcho-yeonggeumjeong', rough=.85, emission=(1, .80, .50))

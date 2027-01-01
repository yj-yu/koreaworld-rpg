"""Yeonggeumjeong: the octagonal pavilion on the granite reef, its footbridge from the shore, and
the octagonal pavilion on the knoll behind.

python3 scripts/blender/gen_hero_sokcho_yeonggeumjeong.py
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit
from gen_hero_sokcho_abai_gaetbae import rock
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, parts, post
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


HILL, SEA, SHORE = (-23.6, 8.2), (27.6, -13.9), (-30.5, -15.6)
CREST, DECK, LAND = 8.0, 4.0, 1.75
GRANITE = 'a08b74'
PALETTE.update(wood=(.33, .055, .035), jade=(.034, .235, .169), stone=(.42, .40, .36),
               tile=(.075, .082, .092), ridge=(.15, .155, .16))


def ground(x):
    return -.043*x


def stair_line(x, z):
    u, v = x-HILL[0], z-HILL[1]
    return u*sin(-.6)+v*cos(-.6), u*cos(-.6)-v*sin(-.6)


def mound(x, z):
    """Height of the wooded knoll above the local ground."""
    d = hypot((x-HILL[0])/1.02, (z-HILL[1])/1.0)
    a = atan2(z-HILL[1], x-HILL[0])
    r = d/(1+.10*sin(3*a+1)+.05*sin(7*a))
    if r < 5.6:
        return CREST-.1-ground(x)
    h = max(0, (CREST-.1)*(1-(r-5.6)/10)**.8) if r < 15.6 else 0
    along, across = stair_line(x, z)
    if along > 3.5 and abs(across) < 2.6:
        h = min(h, max(0, 7.6-(along-4.4)*.79))
    return h


def reef(x, z):
    """The bare granite whaleback under the sea pavilion, split by slanting joints."""
    u, v = x-21, z-5
    d = max(abs(u*.93+v*.2)/17, abs(v)/23)
    if d >= 1:
        return 0
    top = 2.9*(1-d**3)+1.0*max(0, 1-hypot(x-SEA[0], z-SEA[1])/9)
    joint = (x*.86-z*.50+1.6*sin(z*.17))*.17  # thick slabs dipping to the south east
    return max(0, top*(.72+.40*(joint % 1))+.25*sin(z*.33+joint))


def shelf(k):
    """Granite reef, knoll and the gravel and tide pools that lie between them."""
    nx, nz, x0, x1, z0, z1 = 40, 25, -42, 42, -23, 30
    pts, rgb, level = [], [], []
    for j in range(nz+1):
        for i in range(nx+1):
            x, z = x0+(x1-x0)*i/nx, z0+(z1-z0)*j/nz
            m, r = mound(x, z), reef(x, z)
            n = .5*sin(x*.41+z*.23)+.4*sin(z*.57-x*.19+2)
            h = .12+.18*n
            if x < -40 or x > 40 or z < -21.5 or z > 28.5 or (z < -9 and x < 2 and m <= 0):
                h = -1.5
            pond = hypot((x+3.5)/7.5, (z-9)/14)+.12*n
            kind = 'pool' if pond < 1 else 'gravel'
            if m > .3:
                h, kind = m+(k.rng.uniform(-.4, .3) if m < 7 else 0), 'knoll' if m < 6.5 else 'crest'
            elif r > .35:
                h, kind = r+k.rng.uniform(-.08, .08), 'rock'
            level.append(h)
            pts.append((x, ground(x)+(max(h, .10) if kind == 'pool' and h > -1 else h), z))
            t = k.rng.uniform(.88, 1.12)
            joint = (x*.86-z*.50+1.6*sin(z*.17))*.17 % 1
            rgb.append({'gravel': (.30*t, .25*t, .19*t), 'pool': (.035, .085, .085),
                        'knoll': (.17*t, .13*t, .075*t) if (x+z) % 7 > 2.4 else (.09*t, .11*t, .035*t),
                        'crest': (.36*t, .33*t, .28*t),
                        'rock': tuple(c*t*(.5+.6*min(1, joint*2.2)) for c in
                                      ((.40, .30, .21) if n > -.3 else (.27, .235, .20)))}[kind])
    faces, n = [], nx+1
    for j in range(nz):
        for i in range(nx):
            a, b, c, d = j*n+i, (j+1)*n+i, (j+1)*n+i+1, j*n+i+1
            if max(level[q] for q in (a, b, c, d)) < -1:
                continue
            faces += [(a, b, c), (a, c, d)] if (i+j) % 2 else [(a, b, d), (b, c, d)]
    used = sorted({q for f in faces for q in f})
    index = {q: i for i, q in enumerate(used)}
    verts, polys, colors, soft = k.parts['matte']
    base = len(verts)
    verts.extend(pts[q] for q in used)
    colors.extend(rgb[q] for q in used)
    polys.extend(tuple(base+index[q] for q in f) for f in faces)
    soft.extend([False]*len(faces))


def bridge(k):
    """Pale girder footbridge from the shore, one pier with a round bay, pierced end wall."""
    dx, dz = SEA[0]-SHORE[0], SEA[1]-SHORE[1]
    length, yaw = hypot(dx, dz)-3.4, atan2(-dz, dx)
    k.at(SHORE[0], 0, SHORE[1], yaw)
    y = lambda x: LAND+(DECK-LAND)*x/length
    half, mid = 1.55, 26.9

    def span(color, a, b, z0, z1, lo, hi, **kw):
        pts = [(x, y(x)+q, z) for q in (lo, hi) for x, z in ((a, z1), (b, z1), (b, z0), (a, z0))]
        k.mesh(color, pts, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], **kw)
    span('c3c6c2', -2.5, length, -half, half, -.42, 0)
    span('aeb3b1', 0, length, -.95, .95, -1.35, -.42)
    for i in range(18):
        a = length*i/18
        k.quad('8f918b', *[(x, y(x)+.02, z) for x, z in ((a, -1.25), (a, 1.25), (a+length/18-.07, 1.25), (a+length/18-.07, -1.25))], vary=.1)
    ring = [(mid+3.1*cos(tau*i/14), 3.1*sin(tau*i/14)) for i in range(14)]
    k.prism('c3c6c2', ring, y(mid)-.6, y(mid)+.03, bottom=True)
    # Pier with its round footing on the reef edge.
    k.lathe('aeb3b1', mid, 0, [(2.0, -2.5), (2.0, .2), (.85, .3), (.78, y(mid)-1.6), (1.5, y(mid)-.6)], 12,
            shade=[.6]*24+[.85]*12+[1]*24, top=False)
    # End wall under the last span, with one large and one small opening.
    for a, b in ((length-9.5, length-8.7), (length-5.2, length-4.4), (length-1.6, length+.4)):
        lean = 1.2 if a < length-9 else 0
        k.mesh('b9bdbb', [(x+q, h, z) for h, q in ((-.5, lean), (y(b)-1.2, 0)) for x, z in ((a, .8), (b, .8), (b, -.8), (a, -.8))],
               [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], shade=[.7]*4+[1]*4)
    k.box('b9bdb9', length-4.2, -.4, 0, 9.4, 1.7, 1.6, skip='b')
    # Stone balustrades with turned finials, swinging round the bay.
    n = 27
    for s in (-1, 1):
        for i in range(n):
            a, b = length*i/n, length*(i+1)/n
            if abs((a+b)/2-mid) < 2.6:
                continue
            for q, h, w in ((.92, .14, .2), (.12, .1, .16)):
                k.beam('d9dcd8', (a, y(a)+q, s*1.42), (b, y(b)+q, s*1.42), w, h)
            for t in (.33, .67):
                x = a+(b-a)*t
                k.box('ccd0cc', x, y(x)+.1, s*1.42, .16, .8, .09, skip='btlr')
        for i in range(0, n+1, 2):
            x = length*i/n
            if abs(x-mid) < 2.6:
                continue
            k.box('e3e6e2', x, y(x), s*1.42, .24, 1.1, .24, skip='bt')
            k.lathe('e3e6e2', x, s*1.42, [(.17, y(x)+1.1), (.15, y(x)+1.24), (0, y(x)+1.44)], 4, top=False)
    for s in (-1, 1):
        arc = [(mid+2.95*cos(t), y(mid), s*2.95*sin(t)) for t in [.5+(pi-1)*i/6 for i in range(7)]]
        for p, q in zip(arc, arc[1:]):
            for g, h, w in ((.92, .14, .2), (.12, .1, .16)):
                k.beam('d9dcd8', (p[0], p[1]+g, p[2]), (q[0], q[1]+g, q[2]), w, h)
            m = [(u+v)/2 for u, v in zip(p, q)]
            k.box('ccd0cc', m[0], m[1]+.1, m[2], .12, .8, .12, skip='bt')
        for p in arc[::2]:
            k.box('e3e6e2', p[0], p[1], p[2], .24, 1.1, .24, skip='b')
            k.lathe('e3e6e2', p[0], p[2], [(.17, p[1]+1.1), (.15, p[1]+1.24), (0, p[1]+1.44)], 4, top=False)
    for x in (1, 14, 40):  # low lamps set in the balustrade
        for s in (-1, 1):
            k.box('fff0cc', x, y(x)+.55, s*1.33, .3, .16, .03, mat='glow')
    k.box('8f7a6a', -3.4, -2, 0, 5.4, 2+LAND-.03, 7, skip='b')  # paved apron at the shore gate
    k.at()


def pavilion_octagon(k, x0, z0, y, yaw, sea):
    """Eight-post pavilion with a pointed tiled roof, on the knoll or on tall posts over the reef."""
    k.at(x0, 0, z0, yaw)
    group = 'sea' if sea else 'hill'
    parts.pop(group, None)
    octo = lambda r, a0=pi/8: [(r*sin(a0+i*tau/8), r*cos(a0+i*tau/8)) for i in range(8)]
    if sea:
        k.prism('a3a197', octo(4.5), y+.2, y+.52, side='7d2a1c', bottom=True, vary=.03)
    else:
        k.prism('8d8b83', octo(5.0), y-1.8, y+.30, vary=.03)
        k.prism('a3a197', octo(4.5), y+.30, y+.52, vary=.03)
    k.prism('8a6848' if not sea else 'a9a79d', octo(4.0), y+.52, y+.56)
    base, top = y+.52, y+3.75
    ring = octo(3.55)
    for i, (x, z) in enumerate(ring):
        if sea:  # The posts run down past the deck to the rock
            k.tube('8f2418', [(x, y-3.4, z), (x, top, z)], .2, 7)
            k.lathe('a3a197', x, z, [(.42, y-4), (.36, y-1.9)], 8)
        else:
            post(group, 'stone', x, -z, [(base, .30, .30), (base+.24, .26, .26)], 8)
            post(group, 'wood', x, -z, [(base+.2, .18, .18), (top, .155, .155)], 8)
        x1, z1 = ring[(i+1) % 8]
        for h, t, color in ((top-.32, .28, '1f6b57'), (top-.02, .12, 'c98a2e'), (top+.12, .26, '1f6b57')):
            k.beam(color, (x, h, z), (x1, h, z1), .22, t)
        for t in (.3, .7):  # Bracket blocks under the eaves
            u, w = x+(x1-x)*t, z+(z1-z)*t
            k.beam('c98a2e', (u*.97, top+.28, w*.97), (u*1.16, top+.42, w*1.16), .14, .20, caps=True)
        k.beam('2f8069', (x*.95, top+.30, z*.95), (x*1.22, top+.50, z*1.22), .20, .26, caps=True)
        if not sea and i:
            for h in (.14, .62):
                k.beam('7d2a1c', (x, base+h, z), (x1, base+h, z1), .09)
            for j in range(1, 5):
                u, w = x+(x1-x)*j/5, z+(z1-z)*j/5
                k.beam('7d2a1c', (u, base+.1, w), (u, base+.62, w), .06)
    if sea:  # Red balustrade round the deck edge, open to the bridge
        for i in range(8):
            a, b = octo(4.35)[i], octo(4.35)[(i+1) % 8]
            if i == 7:
                continue
            for h in (.22, .55, .92):
                k.beam('8f2418', (a[0], base+h, a[1]), (b[0], base+h, b[1]), .08, .09)
            for j in range(5):
                u, w = a[0]+(b[0]-a[0])*j/5, a[1]+(b[1]-a[1])*j/5
                k.beam('8f2418', (u, y+.4, w), (u, base+(1.05 if j == 0 else .9), w), .14 if j == 0 else .06)
    k.absorb(parts.get(group, ([], [], [], [])))
    # Concave eight-sided tiled roof, lifted at the corners.
    R, H, courses, rows = 5.35, 2.75, 5, 2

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
            k.beam('2f8069', (m[0]*.99, m[1]-.22, m[2]*.99), (n[0], n[1]-.32, n[2]), .10)
        path = [surface(i, 0, r/3) for r in range(4)]
        k.tube('6a6f72', [(p[0], p[1]+.10, p[2]) for p in path], .11, 4)
        a, b = surface(i, 0, .02), surface(i, 1, .02)
        k.quad('7a4632', (a[0], a[1]-.2, a[2]), (0, top+1.2, 0), (b[0], b[1]-.2, b[2]))
    k.lathe('6a6f72', 0, 0, [(.42, top+H+.35), (.36, top+H+.62), (.20, top+H+.72), (.30, top+H+.95),
                             (.18, top+H+1.2), (0, top+H+1.45)], 10, top=False)
    k.box('ffdf9c', 0, top-.35, 0, .36, .40, .36, mat='glow')
    k.beam('3a2a20', (0, top, 0), (0, top+1.2, 0), .05)
    k.at()
    if sea:
        return
    # Stair with handrails, climbing the landward face.
    k.at(x0, 0, z0, yaw)
    n = 26
    for i in range(n):
        h = y+.30-(i+1)*(y-.9)/n
        k.box('a5a399', 0, h-1.6, 4.85+i*.36, 2.0, 1.6, .37, skip='bk', vary=.06)
    for s in (-1, 1):
        k.rail('d9dbd7', [(s*1.0, y+.3, 4.9), (s*1.0, .95, 4.9+n*.36)], h=1.0, post=2.4, bars=1)
    ring = octo(4.75)
    for i in range(8):
        if i == 7:
            continue
        a, b = ring[i], ring[(i+1) % 8]
        k.rail('d9dbd7', [(a[0], y+.3, a[1]), (b[0], y+.3, b[1])], h=.95, post=1.9, bars=1)
    k.at()


def Vec(x, y, z):
    return (x, y, z)


if __name__ == '__main__':
    k = Kit(21)
    shelf(k)
    bridge(k)
    pavilion_octagon(k, *SEA, DECK-.52, -pi/2-.03, True)
    pavilion_octagon(k, *HILL, CREST, -.6, False)
    for i in range(14):  # Loose boulders along the foot of the knoll and off the reef
        if i % 2:
            a, r = k.rng.uniform(-1.2, 1.9), k.rng.uniform(14.5, 17)
            x, z = HILL[0]+r*cos(a), HILL[1]+r*sin(a)
        else:
            a = k.rng.uniform(0, tau)
            x, z = 21+17.5*cos(a), 5+22*sin(a)
        if abs(z-SHORE[1]) < 4 or z > 28:
            continue
        rock(k, x, ground(x)-.15, z, k.rng.uniform(.8, 1.9), color='8f7d69')
    k.export('sokcho-yeonggeumjeong', rough=.85, emission=(1, .80, .50))

"""Goyang Stadium: athletics bowl with white tent roofs over the two long sides.

Metres, local z along the pitch (Blender -y), turned by ry in the placement
file. Pitch, track and outer edge follow the map. The plan of both roofs,
their bays, masts and the seat colours follow a satellite picture. Tier
heights, roof heights, cables and the facade are estimates. The field sits above level 0
because the surveyed ground around the bowl is uneven.
"""
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start

FIELD, BASE, GATE = 5.4, -10, .04
CONCRETE, PALE, STEEL, DARK, MEMBRANE = 'bab7ae', 'd2d0c8', 'c6cbcd', '3b464e', 'f1f2ef'
SEATS = [['5d8f79', '68997f', '548470'], ['a8a08e', 'b1a996', '9f9786'], ['98968c', 'a19f95', '8f8d84']]


def stations():
    """Angles round the bowl. Each sector is two seat blocks and an aisle."""
    out = []
    for q in range(4):
        a, b = q*pi/2+(GATE if q % 2 else 0), (q+1)*pi/2-(0 if q % 2 else GATE)
        for i in range(8):
            u, v = a+(b-a)*i/8, a+(b-a)*(i+1)/8
            out += [(u, 1), (u+(v-u)*.47, 1), (u+(v-u)*.94, 0)]
        if q % 2 == 0:
            out.append((b, 2))
    return out


ANGLES = stations()
N = len(ANGLES)


def oval(a, rx, ry, power):
    c, s = cos(a), sin(a)
    r = (abs(c/rx)**power+abs(s/ry)**power)**(-1/power)
    return r*c, r*s


def at(a, f, h):
    p, q = oval(a, 61, 101, 2.7), oval(a, 109, 127, 2.05)
    return p[0]+(q[0]-p[0])*f, p[1]+(q[1]-p[1])*f, h


def crest(a):
    return 18.6+8.4*cos(a)**2


def strip(mat, color, i, f0, h0, f1, h1):
    """Quad of one station between two radii. Faces up or toward the pitch."""
    a, b = ANGLES[i][0], ANGLES[(i+1) % N][0]+(2*pi if i == N-1 else 0)
    k = lambda h, t: h(t) if callable(h) else h
    mat.face(color, [at(a, f0, k(h0, a)), at(a, f1, k(h1, a)), at(b, f1, k(h1, b)), at(b, f0, k(h0, b))])


def tiers(rng):
    for i, (angle, kind) in enumerate(ANGLES):
        gate = kind == 2
        # Seat colours change in broad waves round the bowl.
        turn = angle % (2*pi)
        tone = SEATS[0] if 1.45 < turn < 2.5 or (i//3) % 7 == 3 else SEATS[1] if (i//3) % 3 else SEATS[2]
        seat = lambda: rng.choice(tone) if kind == 1 else 'aeaca5'
        if not gate:
            strip(stone, PALE, i, 0, FIELD-.4, 0, FIELD+1.5)
        rows = 5
        for k in range(2 if gate else 0, rows):
            f, g = .02+.4*k/rows, .02+.4*(k+1)/rows
            lo, hi = FIELD+1.5+6.3*k/rows, FIELD+1.5+6.3*(k+1)/rows
            if k == (2 if gate else 0):
                strip(stone, PALE, i, f, FIELD+4.5 if gate else lo-.2, f, lo)
            strip(stone, seat(), i, f, lo, g-.014, lo+.25)
            strip(stone, '8f8f8b', i, g-.014, lo+.25, g, hi)
        top = FIELD+7.8
        strip(stone, CONCRETE, i, .42, top, .5, top)
        # Back wall of the concourse with openings and lit kiosks.
        lit = kind == 1 and rng.random() < .5
        strip(glow if lit else stone, 'cdbf9c' if lit else '6d7274', i, .5, top, .5, top+2.1)
        strip(stone, PALE, i, .5, top+2.1, .47, top+2.4)
        strip(stone, PALE, i, .47, top+2.4, .47, top+3.4)
        for k in range(rows):
            f, g = .47+.41*k/rows, .47+.41*(k+1)/rows
            lo = lambda t, k=k: top+3.4+(crest(t)-1.2-top-3.4)*k/rows
            hi = lambda t, k=k: top+3.4+(crest(t)-1.2-top-3.4)*(k+1)/rows
            strip(stone, seat(), i, f, lo, g-.012, lambda t: lo(t)+.25)
            strip(stone, '8f8f8b', i, g-.012, lambda t: lo(t)+.25, g, hi)
        strip(stone, CONCRETE, i, .88, lambda t: crest(t)-1.2, .95, lambda t: crest(t)-1.2)
        strip(stone, PALE, i, .95, lambda t: crest(t)-1.2, .95, crest)
        strip(stone, PALE, i, .95, crest, .985, crest)


def facade(rng):
    mid = lambda t: 8+.35*(crest(t)-8)
    for i, (angle, kind) in enumerate(ANGLES):
        gate = kind == 2
        b = ANGLES[(i+1) % N][0]+(2*pi if i == N-1 else 0)
        out = lambda mat, c, f0, h0, f1, h1: strip(mat, c, i, f1, h1, f0, h0)
        if not gate:
            out(stone, '9c988e', 1, BASE, 1, .5)
            lit = rng.random() < .3
            out(glow if lit else steel, '8d8568' if lit else rng.choice(['4d636d', '435964', '566d77']), .97, .5, .97, 5)
        # First floor concourse slab, open gallery, then pale metal cladding.
        out(stone, PALE, 1.0, 5 if not gate else FIELD+4.5, 1.0, 6.1 if not gate else FIELD+5.6)
        lo = 6.1 if not gate else FIELD+5.6
        strip(stone, PALE, i, .9, lo, 1.0, lo)
        if not gate:
            strip(stone, '8d8a83', i, 1.0, 5, .97, 5)
            out(stone, 'a8a49a', 1.0, .5, .97, .5)
        out(steel, rng.choice(['53666f', '4a5d67']), .93, lo, .93, mid)
        strip(stone, '8d8a83', i, 1.0, mid, .93, mid)
        out(steel, 'b9c3c7' if i % 3 else 'a4b2b9', 1.0, mid, .985, lambda t: crest(t)-.9)
        out(stone, PALE, .985, lambda t: crest(t)-.9, .985, crest)
        for k in (.33, .66):
            h = lambda t, k=k: mid(t)+(crest(t)-.9-mid(t))*k
            out(steel, '7e8c93', 1.0-.01*k+.002, h, 1.0-.01*k+.002, lambda t: h(t)+.22)
        if kind == 1:
            # Window posts in the shop fronts and on the gallery.
            m = (angle+b)/2
            for f, h0, h1 in ((.976, .5, 5), (.936, lo, mid(m))):
                p, q = at(m-.0012, f, 0), at(m+.0012, f, 0)
                steel.face('aab3b7', [(*p[:2], h0), (*q[:2], h0), (*q[:2], h1), (*p[:2], h1)])
        # Gallery rail.
        for h in (1.05,):
            beam(steel, STEEL, at(angle, .995, lo+h), at(b, .995, lo+h), .07, .07, (0, 1, 3), False)
        if kind != 0:
            # Raking concrete fins carry the upper tier.
            t = angle
            c, s = -sin(t), cos(t)
            pts = [at(t, 1.035, BASE), at(t, 1.035, 1), at(t, 1.005, crest(t)+.4), at(t, .975, crest(t)+.4), at(t, .975, BASE)]
            for k in range(5):
                p, q = pts[k-1], pts[k]
                if k in (0, 4):
                    continue
                stone.face(PALE, [(p[0]-.35*c, p[1]-.35*s, p[2]), (p[0]+.35*c, p[1]+.35*s, p[2]),
                                  (q[0]+.35*c, q[1]+.35*s, q[2]), (q[0]-.35*c, q[1]-.35*s, q[2])])
            for d in (-.35, .35):
                side = [(p[0]+d*c, p[1]+d*s, p[2]) for p in pts]
                stone.face('c2bfb6', side[::-1] if d < 0 else side)


def gates():
    """Open tunnels through both ends, with ramps down to the ground outside."""
    for s, far, low in ((-1, 136, -2.5), (1, 134, -4)):
        # s is the Blender y direction. The south gate is at negative y.
        w, inner = 3.95, 101
        ramp = [(-w, s*inner, FIELD), (w, s*inner, FIELD), (w, s*far, low), (-w, s*far, low)]
        stone.face('a7a49b', ramp if s > 0 else ramp[::-1])
        for x in (-1, 1):
            p = [(x*w, s*inner, BASE), (x*w, s*inner, FIELD+4.6), (x*w, s*126.8, FIELD+4.6), (x*w, s*126.8, BASE)]
            stone.face('c4c1b8', p if x*s > 0 else p[::-1])
            # Wing walls beside the outer ramp.
            a, b = sorted((s*126.6, s*far))
            plan = rect(x*(w+.25), (a+b)/2, .5, b-a)
            near = FIELD+(low-FIELD)*(126.6-inner)/(far-inner)
            hs = [near+1 if abs(y) < 127 else low+1 for _, y in plan]
            for k in range(4):
                j = (k+1) % 4
                stone.face(PALE, [(*plan[k], BASE), (*plan[j], BASE), (*plan[j], hs[j]), (*plan[k], hs[k])])
            stone.face(PALE, [(*plan[k], hs[k]) for k in range(4)])
        roof = [(-w, s*inner, FIELD+4.5), (w, s*inner, FIELD+4.5), (w, s*126.8, FIELD+4.5), (-w, s*126.8, FIELD+4.5)]
        stone.face('8f8c85', roof[::-1] if s > 0 else roof)
        for y in (106, 113, 120):
            glow.box('f1e3c2', 0, s*y, 4, .3, FIELD+4.36, FIELD+4.46)


def roofs():
    """Tent roofs on raking masts: a deep one in the west, a slimmer one east.

    Ribs run from the rim towards the pitch. Between two ribs the membrane
    rises to a crown and bulges out at the front edge.
    """
    bays, end = 12, 101
    for side in (-1, 1):
        def rear(y, side=side):
            x = side*110*(1-(abs(y)/128.5)**2.05)**(1/2.05)
            return x, y, 18.6+8.4*x*x/(x*x+y*y)+4.4

        def front(y, side=side):
            k = (y/end)**2
            x = side*(47+6*k if side < 0 else 75-9*k)
            return x, y*.965, rear(y)[2]+(8.6-6.2*k if side < 0 else 6.6-4.6*k)

        def lerp(p, q, k, up=0):
            return tuple(a+(b-a)*k for a, b in zip(p, q))[:2]+(p[2]+(q[2]-p[2])*k+up,)

        ys = [end*(2*i/bays-1) for i in range(bays+1)]
        rows = [0, .22, .5, .78, 1]
        for i in range(bays):
            y0, y1 = ys[i], ys[i+1]
            ym = (y0+y1)/2
            # Rear and front edges of the bay, five stations across it.
            line = []
            for k in range(5):
                y, hump = y0+(y1-y0)*k/4, (0, .72, 1, .72, 0)[k]
                r, f = rear(y), front(y)
                f = (f[0]-side*2.3*hump, f[1], f[2]-.5*hump)
                line.append([lerp(r, f, a, hump*(1.1+1.6*sin(pi*min(1, a*1.05)))) for a in rows])
            for k in range(4):
                for a in range(4):
                    q = [line[k][a], line[k][a+1], line[k+1][a+1], line[k+1][a]]
                    q = q if side < 0 else q[::-1]
                    tone = MEMBRANE if k in (1, 2) else 'e2e5e4'
                    steel.face(tone, q)
                for a in (0, 2):
                    q = [line[k][a], line[k][a+2], line[k+1][a+2], line[k+1][a]]
                    steel.face('cfd3d1', [(x, y, z-.25) for x, y, z in (q[::-1] if side < 0 else q)])
                # Edge cable tube at the front.
                beam(steel, STEEL, line[k][4], line[k+1][4], .22, .22, ends=False)
            beam(steel, STEEL, rear(y0), rear(y1), .55, .6)
            if 1 <= i < bays-1:
                q = lerp(rear(ym), front(ym), .86, -.9)
                glow.box('f4f0e2', q[0], q[1], 1.2, 2.4, q[2]-.45, q[2])
        for n, y in enumerate(ys):
            r, f = rear(y), front(y)
            # Rib, raking mast behind the rim and the stay over the membrane.
            beam(steel, 'dfe3e2', (*r[:2], r[2]+.1), (*f[:2], f[2]+.1), .4, .75)
            foot = at(atan2(y/127, r[0]/109), .97, crest(atan2(y, r[0]))-.4)
            out = (r[0]*1.075, r[1]*1.075, r[2]+6.5)
            if 0 < n < bays:
                beam(steel, 'e6e9e8', foot, out, .6, .6)
                beam(steel, STEEL, foot, lerp(r, f, .4, -.5), .4, .4)
                beam(steel, 'dfe3e2', out, lerp(r, f, .62, .4), .14, .14, ends=False)
                beam(steel, STEEL, out, (r[0]*1.06, r[1]*1.06, .4), .12, .12, ends=False)
            else:
                solid(stone, PALE, rect(r[0]*.99, r[1]*.99, 2, 2, .5), BASE, r[2]-.4)


def field():
    def track(r, n=14):
        # Straights of 84.4 m joined by half circles.
        return [(r*cos(pi*i/n), 42.2+r*sin(pi*i/n)) for i in range(n+1)]+[(-r*cos(pi*i/n), -42.2-r*sin(pi*i/n)) for i in range(n+1)]

    solid(stone, '6f9562', [at(a, 0, 0)[:2] for a, _ in ANGLES], FIELD-.6, FIELD)
    for r0, r1, c, h in ((37.2, 47.6, 'b05c48', .03),):
        a, b = track(r0), track(r1)
        for i in range(len(a)):
            stone.face(c, [(*b[i-1], FIELD+h), (*b[i], FIELD+h), (*a[i], FIELD+h), (*a[i-1], FIELD+h)])
    for k in range(5):
        a, b = track(37.4+2.44*k), track(37.52+2.44*k)
        for i in range(len(a)):
            stone.face('d8cfc6', [(*b[i-1], FIELD+.05), (*b[i], FIELD+.05), (*a[i], FIELD+.05), (*a[i-1], FIELD+.05)])
    for i in range(12):
        y = -54+9*i
        stone.face('5d7f45' if i % 2 else '68894e', [(-35.5, y, FIELD+.03), (35.5, y, FIELD+.03), (35.5, y+9, FIELD+.03), (-35.5, y+9, FIELD+.03)])

    def line(x0, y0, x1, y1):
        stone.face('dfe2da', [(x0, y0, FIELD+.06), (x1, y0, FIELD+.06), (x1, y1, FIELD+.06), (x0, y1, FIELD+.06)])
    w = .14
    for s in (-1, 1):
        line(s*34-w, -52.5, s*34+w, 52.5)
        line(-34, s*52.5-w, 34, s*52.5+w)
        for x, d in ((20.15, 16.5), (9.15, 5.5)):
            y0, y1 = sorted((s*52.5, s*(52.5-d)))
            line(-x-w, y0, -x+w, y1)
            line(x-w, y0, x+w, y1)
            line(-x, s*(52.5-d)-w, x, s*(52.5-d)+w)
        for x in (-3.72, 3.72):
            steel.box('e4e6e4', x, s*52.5, .12, .12, FIELD, FIELD+2.5)
        steel.box('e4e6e4', 0, s*52.5, 7.56, .12, FIELD+2.44, FIELD+2.56)
    line(-34, -w, 34, w)
    ring = [[(r*cos(2*pi*i/28), r*sin(2*pi*i/28), FIELD+.06) for i in range(29)] for r in (9.02, 9.28)]
    for i in range(28):
        stone.face('dfe2da', [ring[1][i], ring[1][i+1], ring[0][i+1], ring[0][i]])


def extras():
    # Main stand: glazed boxes over the concourse and the entrance hall outside.
    for y in range(-3, 4):
        x = at(pi, .455, 0)[0]
        steel.box('566a74', x-.6, y*7, 2.4, 6.6, FIELD+7.8, FIELD+10.9)
        glow.box('c9b78c', x+.65, y*7, .12, 5.8, FIELD+8.7, FIELD+10.4)
        steel.box(PALE, x-.2, y*7, 3.4, 6.9, FIELD+10.9, FIELD+11.2)
    for s, w in ((-1, 34), (1, 22)):
        x = s*109
        stone.box('b1ada3', x+s*4, 0, 12, w, BASE, .32)
        solid(steel, 'dcdfde', rect(x+s*4.5, 0, 13, w+3), 5.1, 5.8, bottom=True)
        for k in range(5):
            stone.box(PALE, x+s*9.3, (k-2)*w/4.4, .8, .8, .3, 5.1)
        for k in range(3):
            glow.box('f1e3c2', x+s*5.5, (k-1)*w/3.2, .5, w/4, 5.03, 5.1)
        glow.box('a99f86', x-s*1.6, 0, .3, w-2, .4, 4.9)
        for k in range(9):
            steel.box(DARK, x-s*1.4, (k-4)*(w-2)/8, .2, .16, .3, 5)
    # Score board over the north end.
    steel.box(DARK, 13, 120.5, 24, 1.6, 21.6, 30)
    glow.box('55646b', 13, 119.6, 22.4, .2, 22.4, 29.2)
    for x in (4, 22):
        steel.box(STEEL, x, 121.5, .8, .8, 17, 30)


if __name__ == '__main__':
    start()
    mats = stone, steel, glow = kit.finishes('Concrete, seats and turf')
    rng = Random(2003)
    tiers(rng)
    facade(rng)
    gates()
    roofs()
    field()
    extras()
    export('goyang-stadium', mats)

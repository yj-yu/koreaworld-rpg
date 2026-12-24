"""Incheon Football Stadium: a crescent roof round three stands, open to the north.

Metres, +X east, Blender +Y north. The pitch axis leans 14 degrees off north.
The outer roof edge follows the mapped outline. A wide white shell and an inner
grey translucent band, the seat stand behind the north goal, the small turf
court on the plaza and the red strip round the pitch follow satellite
pictures. The ground falls away to the south, so shops show below the stands.
Heights, tiers, facade, corner terraces and lights are estimates.
"""
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start

PITCH, BASE = 3.4, -11
TILT = radians(14)
PALE, CONCRETE, STEEL, DARK = 'd6d5cf', 'b3b1aa', 'd0d5d7', '34404a'
WHITE, SHEET = ['e9ebea', 'f1f2f1'], ['aeb2c2', 'b8bbca']
TIP = radians(119.3)
SPAN = radians(540-2*119.3)
BAYS = 44


def turn(u, v, h):
    """Pitch frame (across, along) to the map frame."""
    c, s = cos(TILT), sin(TILT)
    return u*c-v*s, u*s+v*c, h


def ring(a, rx, north, south, power=1):
    c, s = cos(a), sin(a)
    f = lambda q: abs(q)**power*(1 if q > 0 else -1)
    return rx*f(c), (north if s > 0 else south)*f(s)


def at(a, f, h):
    """f is 0 at the front row, 1 at the back wall, 1.06 at the roof edge."""
    p, q = ring(a, 43.5, 62, 64, .5), ring(a, 74, 112, 96)
    return turn(p[0]+(q[0]-p[0])*f, p[1]+(q[1]-p[1])*f, h)


def edge(a, h, inner=False, out=0):
    x, y = ring(a, 57, 117, 90) if inner else ring(a, 78+out, 117+out, 101+out)
    return turn(x, y, h)


def shell_edge(a, h):
    """Line where the white shell ends and the grey sheets begin."""
    c, k = cos(a), cos(a)**2
    x, y = ring(a, 57+((-5 if c < 0 else 5)*k), 117, 94)
    return turn(x, y, h)


def drip(a, h):
    """Inner roof edge, close to the touch line on the west side."""
    c, s = cos(a), sin(a)
    x = (41 if c < 0 else 46)*(1 if c > 0 else -1)*abs(c)**(.35 if s > 0 else .62)
    return turn(x, 117*s if s > 0 else -69*abs(s)**.8, h)


def angle(i):
    return TIP+SPAN*i/BAYS


def side(a):
    """1 on the two long sides, 0 behind the south goal and at the tips."""
    return max(0, cos(a)**2)


def eave(a):
    s = sin(a)
    return 20.5+7.5*side(a)**.8-(3.5*max(0, s)**3)


def crest(a):
    return PITCH+9.5+9.5*side(a)**1.2


def kind(i):
    a = angle(i+.5) % (2*pi)
    return 'deck' if sin(a) > .5 else 'south' if sin(a) < -.72 else 'side'


def strip(mat, color, i, f0, h0, f1, h1, a=None, b=None):
    a = angle(i) if a is None else a
    b = angle(i+1) if b is None else b
    k = lambda h, t: h(t) if callable(h) else h
    mat.face(color, [at(a, f0, k(h0, a)), at(a, f1, k(h1, a)), at(b, f1, k(h1, b)), at(b, f0, k(h0, b))])


def stands(rng):
    # Blue seats that darken toward the front, with a few black blocks.
    tones = [['2b538f', '335d9b', '264a82'], ['27313d', '2f3b48', '222b36'], ['5f7f9f', '6a8aa8', '567695']]
    for i in range(BAYS):
        k = kind(i)
        a, b = angle(i), angle(i+1)
        if k == 'deck':
            # Corner terrace under the roof tip, with a glazed restaurant.
            strip(stone, 'a9a69e', i, .2, PITCH+5, 1, PITCH+5)
            strip(stone, '9d9a92', i, .02, PITCH, .2, PITCH)
            strip(stone, CONCRETE, i, .2, PITCH-.4, .2, PITCH+5)
            strip(steel, STEEL, i, .2, PITCH+5, .2, PITCH+6.1)
            strip(glow if i % 2 else steel, 'a89a78' if i % 2 else '587080', i, .55, PITCH+5, .55, PITCH+8.6)
            strip(steel, PALE, i, .5, PITCH+8.6, .97, PITCH+8.6)
            strip(steel, PALE, i, .5, PITCH+8.1, .5, PITCH+8.6)
            strip(stone, '8d8b86', i, .97, PITCH+8.1, .5, PITCH+8.1)
            strip(steel, '5d7480', i, .97, PITCH+8.6, .97, PITCH+5)
            continue
        strip(stone, PALE, i, 0, PITCH-.4, 0, PITCH+1.1)
        rows = 12
        jump = 2.9 if k == 'side' else 0
        split = 6
        f, run = .01, (.9-.01-(.07 if jump else 0))/rows
        for j in range(rows):
            up = 0 if j < split else jump
            low = lambda t, j=j, up=up: PITCH+1.1+(crest(t)-1.2-jump-PITCH-1.1)*(j/rows)**1.15+up
            high = lambda t, j=j, up=up: PITCH+1.1+(crest(t)-1.2-jump-PITCH-1.1)*((j+1)/rows)**1.15+up
            if j == split and jump:
                z = lambda t: PITCH+1.1+(crest(t)-1.2-jump-PITCH-1.1)*(j/rows)**1.15
                strip(stone, CONCRETE, i, f, z, f+.07, z)
                f += .07
                box = i % 4 < 2 and cos(a) < 0
                strip(glow if box else stone, '9f9372' if box else '6b7379', i, f, z, f, lambda t: z(t)+jump)
            tone = tones[1] if (i+j//4) % 7 == 0 else tones[2] if (i//2+j//6) % 5 == 0 else tones[0]
            m = a+(b-a)*.92
            strip(stone, rng.choice(tone), i, f, low, f+run-.012, lambda t: low(t)+.32, a, m)
            strip(stone, '9c9b97', i, f, low, f+run-.012, lambda t: low(t)+.32, m, b)
            strip(stone, '84868a', i, f+run-.012, lambda t: low(t)+.32, f+run, high)
            f += run
        strip(stone, CONCRETE, i, .9, lambda t: crest(t)-1.2, .985, lambda t: crest(t)-1.2)
        strip(stone, PALE, i, .985, lambda t: crest(t)-1.2, .985, crest)
        strip(stone, PALE, i, .985, crest, 1, crest)
    for i in range(1, BAYS):
        # End walls where the stands meet the terraces.
        ks = kind(i-1), kind(i)
        if 'deck' in ks and ks[0] != ks[1]:
            t = angle(i)
            h = crest(t)
            pts = [at(t, 0, PITCH-.4), at(t, 1, PITCH-.4), at(t, 1, h), at(t, .985, h), at(t, .9, h-1.2), at(t, 0, PITCH+1.1)]
            stone.face('aaa8a1', pts)


def facade(rng):
    deck = PITCH+5
    for i in range(BAYS):
        a, b = angle(i), angle(i+1)
        k = kind(i)
        out = lambda mat, c, f0, h0, f1, h1, a=None, b=None: strip(mat, c, i, f1, h1, f0, h0, a, b)
        # Two levels of shops in the base, then the open concourse.
        lit = rng.random() < .55
        for lo, hi in ((BASE, -3.2), (-2.5, PITCH-.6), (PITCH, deck-.7)):
            shop = lit and lo > BASE
            out(glow if shop else steel, rng.choice(['a08f6b', '94876a']) if shop else rng.choice(['46606e', '3f5764', '4d6875']), .97, lo, .97, hi)
        for lo, hi in ((-3.2, -2.5), (PITCH-.6, PITCH), (deck-.7, deck)):
            out(stone, PALE, 1.03, lo, 1.03, hi)
            strip(stone, '8a8983', i, 1.03, lo, .97, lo)
            strip(stone, 'a5a39c', i, .97, hi, 1.03, hi)
        for h in (.6, 1.1):
            beam(steel, STEEL, at(a, 1.025, deck+h), at(b, 1.025, deck+h), .07, .07, (0, 1, 3), False)
        for t in ((a+b)/2, a+(b-a)*.25, a+(b-a)*.75):
            p, q = at(t-.0009, .974, 0), at(t+.0009, .974, 0)
            steel.face('c2c9cc', [(*q[:2], BASE), (*p[:2], BASE), (*p[:2], deck-.7), (*q[:2], deck-.7)])
        if k != 'deck':
            back = [(1, crest), (.88, lambda t: deck+(crest(t)-deck)*.45), (.8, deck)]
            for (f0, h0), (f1, h1) in zip(back, back[1:]):
                strip(stone, 'a7a59e' if f0 == 1 else '8f8d87', i, f0, h0, f1, h1)
        # Slim raking column up to the ring beam.
        foot, knee, head = at(a, 1.0, BASE), at(a, 1.03, deck), edge(a, eave(a)-1.4, out=-1.4)
        beam(stone, PALE, foot, knee, .8, .8, ends=False)
        beam(steel, 'e3e6e6', knee, head, .5, .7, ends=False)
        if k != 'deck':
            beam(steel, 'c9ced0', at(a, .97, crest(a)-.6), edge(a, eave(a)-.9, out=-7), .32, .4, ends=False)


def roof():
    """White shell, folded down over the ring beam, and grey sheets inside it."""
    def section(a):
        h = eave(a)
        o, n, w = edge(a, 0), drip(a, 0), shell_edge(a, 0)
        if sin(a) > .5:
            n = w
        long = lambda q: ((o[0]-q[0])**2+(o[1]-q[1])**2)**.5
        lerp = lambda q, t, z: (o[0]+(q[0]-o[0])*t, o[1]+(q[1]-o[1])*t, z)
        up = lambda d: h+.5+6.6*sin(min(1, d/42)*pi/2)
        d, e = long(w), long(n)
        skirt = edge(a, h-4.6*(.35+.65*side(a)), out=-1.9)
        return [skirt, edge(a, h-1.6), lerp(w, .08, up(d*.08)), lerp(w, .5, up(d*.5)), (*w[:2], up(d)),
                (*[(p+q)/2 for p, q in zip(w[:2], n[:2])], up((d+e)/2)), (*n[:2], up(e))]
    # The sheets start square across the roof, north of the pitch.
    cuts = [TIP+SPAN*i/BAYS for i in range(BAYS+1)]
    for i in range(BAYS):
        a, b = cuts[i], cuts[i+1]
        inner = sin((a+b)/2) < .5
        p, q = section(a), section(b)
        if inner:                       # keep a clean end where the sheets begin
            for r, t in ((p, a), (q, b)):
                if sin(t) > .5:
                    n = drip(t, 0)
                    r[6] = (*n[:2], r[4][2]+1.2)
                    r[5] = tuple((x+y)/2 for x, y in zip(r[4], r[6]))
        rows = 6 if inner else 4
        for k in range(rows):
            m = [tuple((x+y)/2 for x, y in zip(p[j], q[j])) for j in (k, k+1)]
            for half in (0, 1):
                c = 'dfe3e3' if k < 1 else WHITE[i % 2] if k < 4 else SHEET[half]
                if k < 4 and half:
                    continue
                e = (p[k], q[k], q[k+1], p[k+1]) if k < 4 else (p[k], m[0], m[1], p[k+1]) if not half else (m[0], q[k], q[k+1], m[1])
                steel.face(c, [e[1], e[0], e[3], e[2]])
        low = lambda r, d=.7: (r[0], r[1], r[2]-d)
        for k, j in ((0, 2), (2, 4), (4, 6))[:3 if inner else 2]:
            steel.face('ccd1d3' if k < 4 else 'bcc7d2', [p[k] if k == 0 else low(p[k]), q[k] if k == 0 else low(q[k]), low(q[j]), low(p[j])])
        up = lambda r: (r[0], r[1], r[2]+.1)
        beam(steel, 'eef0f0', up(p[rows]), up(q[rows]), .5, 1.1)
        if inner:
            beam(steel, '8d94a0', p[4], q[4], .3, .25, (1, 2, 3), False)
        beam(steel, STEEL, p[0], q[0], .35, .4, ends=False)
        # Tapered rib under the sheets.
        chain = [(r[0], r[1], r[2]-d) for r, d in ((p[2], 2.3), (p[4], 2.0), (p[rows], .8))][:3 if inner else 2]
        for r, t in zip(chain, chain[1:]):
            beam(steel, 'e3e6e6', r, t, .28, .9, (1, 2, 3), False)
        if i % 2 and inner:
            m = [(r+t)/2 for r, t in zip(p[5], p[6])]
            glow.box('f4f0e2', m[0], m[1], 1.5, 1.5, m[2]-1.9, m[2]-1.4)
        if inner != (sin((cuts[i-1]+a)/2) < .5) or inner != (sin((b+b+b-a)/2) < .5):
            r = p if inner and sin(a) > .4 and i < BAYS/2 else q
            if inner:                   # end fascia of the sheets
                f = [r[4], r[6], low(r[6], .9), low(r[4], .9)]
                steel.face('eef0f0', f)
                steel.face('eef0f0', f[::-1])
    for i, flip in ((0, 0), (BAYS, 1)):
        p = section(angle(i))[:5]
        f = p+[(r[0], r[1], r[2]-.7) for r in (p[4], p[2])]
        steel.face('e6eaeb', f if flip else f[::-1])


def field():
    def quad(c, u0, v0, u1, v1, h):
        stone.face(c, [turn(u, v, h) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))])

    outline = [at(angle(i), .03, PITCH) for i in range(BAYS+1)]+[turn(26, 66, PITCH), turn(-26, 66, PITCH)]
    c, s = cos(TILT), sin(TILT)
    flat = [(x*c+y*s, y*c-x*s) for x, y, _ in outline]
    hold = [turn(max(-37, min(37, u)), max(-56.5, min(56.5, v)), PITCH) for u, v in flat]
    for i in range(len(outline)):       # red strip between turf and stands
        j = (i+1) % len(outline)
        stone.face('a5584a', [outline[i], outline[j], hold[j], hold[i]])
    for q in ((-37, -56.5, 37, -56), (-37, 56, 37, 56.5), (-37, -56, -36, 56), (36, -56, 37, 56)):
        quad('4d7038', *q, PITCH+.01)
    for i in range(14):
        quad('5b7f43' if i % 2 else '678b4d', -36, -56+8*i, 36, -48+8*i, PITCH+.03)
    w = .07

    def line(u0, v0, u1, v1):
        quad('e6e8e2', min(u0, u1)-w, min(v0, v1)-w, max(u0, u1)+w, max(v0, v1)+w, PITCH+.06)
    line(-34, 0, 34, 0)
    for s in (-1, 1):
        line(s*34, -52.5, s*34, 52.5)
        line(-34, s*52.5, 34, s*52.5)
        for x, d in ((20.15, 16.5), (9.15, 5.5)):
            line(-x, s*(52.5-d), x, s*(52.5-d))
            line(-x, s*52.5, -x, s*(52.5-d))
            line(x, s*52.5, x, s*(52.5-d))
        for x in (-3.72, 3.72):
            beam(steel, 'eceeee', turn(x, s*52.5, PITCH), turn(x, s*52.56, PITCH+2.5), .12, .12, ends=False)
        beam(steel, 'eceeee', turn(-3.78, s*52.5, PITCH+2.5), turn(3.78, s*52.5, PITCH+2.5), .12, .12)
        # Team shelters on the west touch line.
        a, b = turn(-39.4, s*11-4, PITCH+2.3), turn(-39.4, s*11+4, PITCH+2.3)
        beam(steel, 'a9c0cc', a, b, 1.6, .12)
        beam(steel, 'a9c0cc', (*turn(-40.1, s*11-4, 0)[:2], PITCH+2.2), (*turn(-40.1, s*11+4, 0)[:2], PITCH+2.2), .1, 2.2)
    for i in range(24):
        c = [turn(r*cos(t*pi/12), r*sin(t*pi/12), PITCH+.06) for r, t in ((9.08, i), (9.22, i), (9.22, i+1), (9.08, i+1))]
        stone.face('e6e8e2', c)


def north(rng):
    """Seat stand behind the goal, the plaza with a small turf court, score board."""
    rows, v0, deep = 9, 60.5, 1.42
    blocks = [(-29.5, -22), (-21, -13.5), (-12.5, -5), (-4, 3.5), (4.5, 12), (13, 20.5)]
    top = PITCH+1.0+.5*(rows-1)
    for k in range(rows):
        v, h = v0+deep*k, PITCH+1.0+.5*k
        for n, (a, b) in enumerate(blocks):
            tone = ['2b538f', '335d9b'] if n == 3 or (n == 4 and k > 3) else ['3b4550', '46505a']
            stone.face(rng.choice(tone), [turn(x, y, h+z) for x, y, z in ((a, v+.15, .3), (b, v+.15, .3), (b, v+.85, .34), (a, v+.85, .34))])
            stone.face('2f363e', [turn(x, v+.15, z) for x, z in ((a, h), (b, h), (b, h+.3), (a, h+.3))])
        stone.face('a5a49e', [turn(x, y, h) for x, y in ((-30.5, v), (29, v), (29, v+deep), (-30.5, v+deep))])
        stone.face('8d8f90', [turn(x, v, z) for x, z in ((-30.5, h-.5 if k else PITCH-.3), (29, h-.5 if k else PITCH-.3), (29, h), (-30.5, h))])
    # Pale covered block at the east end of the stand.
    stone.face('d3d1da', [turn(x, y, z) for x, y, z in ((21.5, v0, PITCH+1.5), (28.8, v0, PITCH+1.5), (28.8, v0+deep*rows, top+.6), (21.5, v0+deep*rows, top+.6))])
    v1 = v0+deep*rows
    beam(steel, 'dfe2e2', turn(-30.5, v1, top+1), turn(29, v1, top+1), .12, .12, ends=False)
    for u in range(-30, 30, 3):
        beam(steel, 'dfe2e2', turn(u, v1, top), turn(u, v1, top+1), .08, .08, ends=False)
    for x, flip in ((-30.5, 0), (29, 1)):
        f = [turn(x, v1, PITCH-.4), turn(x, v0, PITCH-.4), turn(x, v0, PITCH+1), turn(x, v1, top)]
        stone.face('b0aea6', f[::-1] if flip else f)
    # Back of the stand, down to the plaza.
    f = [turn(x, v1, z) for x, z in ((29, PITCH-.4), (-30.5, PITCH-.4), (-30.5, top), (29, top))]
    stone.face('b9b7af', f)
    for u in range(-27, 27, 6):
        steel.face('4a5a62', [turn(x, v1+.05, z) for x, z in ((u+4, PITCH), (u, PITCH), (u, PITCH+2.8), (u+4, PITCH+2.8))])
    # Paved forecourt between the roof tips. The court lies on its axis.
    def flat(c, u0, v0, u1, v1, h):
        stone.face(c, [turn(u, v, PITCH+h) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))])
    c = [turn(u, v, PITCH) for u, v in ((-38, 73), (38, 73), (32, 101), (19, 107.5), (-26, 107.5), (-32, 101))]
    x0, y0, x1, y1 = -18, 79, 10, 105.5
    hole = [turn(u, v, PITCH) for u, v in ((x0, y0), (x1, y0), (x1, (y0+y1)/2), (x1, y1), (x0, y1), (x0, (y0+y1)/2))]
    for i in range(6):
        j = (i+1) % 6
        stone.face('b0aca3' if i % 2 else 'aaa69d', [c[i], c[j], hole[j], hole[i]])
        if i:
            stone.face('98958d', [(*c[i][:2], BASE), (*c[j][:2], BASE), c[j], c[i]])
    w = (y1-y0)/6
    for k in range(6):
        flat('315f41' if k % 2 else '2b563a', x0, y0+w*k, x1, y0+w*(k+1), .02)
    for a, b, d, e in ((x0+1, y0+1, x1-1, y0+1.1), (x0+1, y1-1.1, x1-1, y1-1), (x0+1, y0+1, x0+1.1, y1-1), (x1-1.1, y0+1, x1-1, y1-1), (x0+1, 92.2, x1-1, 92.3)):
        flat('d9ddd6', a, b, d, e, .05)
    for u0, v0_, u1, v1_ in ((-32, 77, -21, 84), (13, 77, 25, 87)):
        flat('9c7c5c', u0, v0_, u1, v1_, .06)
        for u, v in ((u0+3, v0_+3), (u1-3, v0_+4.5)):
            stone.box('4f6b3a', *turn(u, v, 0)[:2], 2, 2, PITCH, PITCH+1.1)
    # Mesh fence round the court.
    corners = [turn(u, v, 0) for u, v in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    for i in range(4):
        p, q = corners[i-1], corners[i]
        for h in (1.2, 4):
            beam(steel, '4f7a5a', (*p[:2], PITCH+h), (*q[:2], PITCH+h), .08, .08, ends=False)
        for k in range(5):
            m = [p[e]+(q[e]-p[e])*k/5 for e in (0, 1)]
            beam(steel, '4f7a5a', (*m, PITCH), (*m, PITCH+4), .1, .1, ends=False)
    # Score board in the north-east corner, turned to the pitch.
    a, b = turn(20, 81, 0), turn(35, 75, 0)
    beam(steel, DARK, (*a[:2], PITCH+13.5), (*b[:2], PITCH+13.5), 1.2, 8.6)
    d = ((b[0]-a[0]), (b[1]-a[1]))
    n = (d[0]**2+d[1]**2)**.5
    o = (d[1]/n*.68, -d[0]/n*.68)
    pt = lambda t, z: (a[0]+d[0]*t+o[0], a[1]+d[1]*t+o[1], z)
    glow.face('56686f', [pt(.03, PITCH+9.6), pt(.97, PITCH+9.6), pt(.97, PITCH+17.4), pt(.03, PITCH+17.4)])
    for t in (.2, .8):
        m = (a[0]+d[0]*t, a[1]+d[1]*t)
        beam(steel, STEEL, (*m, PITCH-.5), (*m, PITCH+10), .8, .8, ends=False)


if __name__ == '__main__':
    start()
    mats = stone, steel, glow = kit.finishes('Concrete, seats and turf')
    rng = Random(2012)
    stands(rng)
    facade(rng)
    roof()
    field()
    north(rng)
    export('incheon-football-stadium', mats)

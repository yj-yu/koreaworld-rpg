"""Shared small parts for the market and harbour sites of Suwon, Yangpyeong, Hwaseong and Yeongheung.

Blender metres, X east, Y north. Each site script owns its plan, layout and look.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import Finish, export, shade, start  # noqa: F401


class At:
    """A finish seen from a turned and shifted frame."""
    def __init__(self, mat, x=0, y=0, turn=0, z=0):
        self.mat, self.x, self.y, self.z = mat, x, y, z
        self.c, self.s = cos(turn), sin(turn)

    def p(self, q):
        return (self.x+q[0]*self.c-q[1]*self.s, self.y+q[0]*self.s+q[1]*self.c, self.z+q[2])

    def face(self, color, pts):
        self.mat.face(color, [self.p(q) for q in pts])

    def both(self, color, pts):
        self.face(color, pts)
        self.face(color, pts[::-1])

    def box(self, color, x, y, w, d, lo, hi, bottom=True):
        a, b, c, e = x-w/2, x+w/2, y-d/2, y+d/2
        q = [(a, c), (b, c), (b, e), (a, e)]
        self.prism(color, q, lo, hi, bottom)

    def prism(self, color, plan, lo, hi, bottom=True, top=None):
        """Counterclockwise plan. lo may be a list with one height per corner."""
        n = len(plan)
        lows = lo if isinstance(lo, list) else [lo]*n
        for i in range(n):
            j = (i+1) % n
            self.face(color, [(*plan[i], lows[i]), (*plan[j], lows[j]), (*plan[j], hi), (*plan[i], hi)])
        self.face(top or color, [(*p, hi) for p in plan])
        if bottom:
            self.face(color, [(*p, z) for p, z in zip(plan[::-1], lows[::-1])])

    def bar(self, color, a, b, w, h=None):
        """Square bar between two points, no end caps."""
        h = h or w
        dx, dy, dz = (b[k]-a[k] for k in range(3))
        l = hypot(dx, dy)
        L = hypot(l, dz) or 1
        u = (-dy/l, dx/l, 0) if l > 1e-6 else (1, 0, 0)
        v = (-dx/l*dz/L, -dy/l*dz/L, l/L) if l > 1e-6 else (0, 1 if dz > 0 else -1, 0)
        r = [[tuple(p[k]+i*u[k]*w/2+j*v[k]*h/2 for k in range(3)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for p in (a, b)]
        for i in range(4):
            j = (i+1) % 4
            self.face(color, [r[0][i], r[0][j], r[1][j], r[1][i]])

    def tube(self, color, x, y, r, lo, hi, n=8, r1=None, cap=True):
        r1 = r if r1 is None else r1
        p = [(cos(2*pi*i/n), sin(2*pi*i/n)) for i in range(n)]
        for i in range(n):
            a, b = p[i], p[(i+1) % n]
            self.face(color, [(x+r*a[0], y+r*a[1], lo), (x+r*b[0], y+r*b[1], lo), (x+r1*b[0], y+r1*b[1], hi), (x+r1*a[0], y+r1*a[1], hi)])
        if cap:
            self.face(color, [(x+r1*a, y+r1*b, hi) for a, b in p])

    def tilt(self, color, pts, t):
        """Thin slab from four points seen counterclockwise from above."""
        low = [(x, y, z-t) for x, y, z in pts]
        self.face(color, pts)
        self.face(shade(color, .72), low[::-1])
        for i in range(len(pts)):
            j = (i+1) % len(pts)
            self.face(shade(color, .88), [low[i], low[j], pts[j], pts[i]])


# Hangul as straight strokes in a unit square, (x0, y0, x1, y1) with y up.
_O = [(.5+.44*cos(a*pi/4+pi/8), .5+.46*sin(a*pi/4+pi/8)) for a in range(8)]
RING = [(*_O[i], *_O[(i+1) % 8]) for i in range(8)]
CONS = {
    'ㄱ': [(.08, .9, .9, .9), (.86, .9, .8, .05)], 'ㄴ': [(.14, .95, .14, .1), (.14, .1, .95, .1)],
    'ㄷ': [(.1, .9, .92, .9), (.14, .9, .14, .1), (.1, .1, .92, .1)],
    'ㄹ': [(.1, .92, .88, .92), (.88, .92, .88, .52), (.12, .52, .88, .52), (.12, .52, .12, .1), (.12, .1, .94, .1)],
    'ㅁ': [(.12, .9, .88, .9), (.88, .9, .88, .1), (.12, .1, .88, .1), (.12, .9, .12, .1)],
    'ㅂ': [(.14, .95, .14, .1), (.86, .95, .86, .1), (.14, .55, .86, .55), (.14, .1, .86, .1)],
    'ㅅ': [(.52, .95, .08, .08), (.5, .6, .92, .08)], 'ㅇ': RING,
    'ㅈ': [(.08, .9, .92, .9), (.52, .88, .08, .08), (.5, .56, .92, .08)],
    'ㅊ': [(.3, 1, .7, 1), (.08, .78, .92, .78), (.52, .78, .08, .05), (.5, .5, .92, .05)],
    'ㅋ': [(.08, .9, .9, .9), (.86, .9, .8, .05), (.1, .5, .84, .5)],
    'ㅌ': [(.1, .92, .92, .92), (.14, .92, .14, .1), (.14, .52, .88, .52), (.1, .1, .92, .1)],
    'ㅍ': [(.06, .9, .94, .9), (.3, .9, .33, .1), (.7, .9, .67, .1), (.06, .1, .94, .1)],
    'ㅎ': [(.32, 1, .68, 1), (.08, .8, .92, .8)] + [(x0, y0*.62, x1, y1*.62) for x0, y0, x1, y1 in RING]}
LEAD = 'ㄱ ㄲ ㄴ ㄷ ㄸ ㄹ ㅁ ㅂ ㅃ ㅅ ㅆ ㅇ ㅈ ㅉ ㅊ ㅋ ㅌ ㅍ ㅎ'.split()
TAIL = ' ㄱ ㄲ ㄳ ㄴ ㄵ ㄶ ㄷ ㄹ ㄺ ㄻ ㄼ ㄽ ㄾ ㄿ ㅀ ㅁ ㅂ ㅄ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' ')
TALL = {0: [(.3, 1, .3, 0), (.3, .5, .9, .5)], 4: [(.7, 1, .7, 0), (.1, .5, .7, .5)], 20: [(.6, 1, .6, 0)],
        5: [(.45, .95, .45, .05), (.85, 1, .85, 0), (.05, .5, .45, .5)], 6: [(.7, 1, .7, 0), (.1, .65, .7, .65), (.1, .35, .7, .35)]}
WIDE = {8: [(0, .1, 1, .1), (.5, .1, .5, .9)], 13: [(0, .85, 1, .85), (.5, .85, .5, 0)], 18: [(0, .5, 1, .5)]}
PAIR = {'ㄺ': 'ㄹㄱ'}


def glyph(ch):
    """Strokes of one syllable."""
    code = ord(ch)-0xac00
    c, v, t = LEAD[code//588], code//28 % 21, TAIL[code % 28]
    lo = .4 if t else .02
    out = []

    def put(strokes, x0, y0, x1, y1):
        out.extend((x0+a*(x1-x0), y0+b*(y1-y0), x0+p*(x1-x0), y0+q*(y1-y0)) for a, b, p, q in strokes)
    if v in TALL:
        put(CONS[c], .04, lo+.06, .58, .94)
        put(TALL[v], .62, lo, 1, 1)
    else:
        mid = lo+(1-lo)*.42
        put(CONS[c], .16, mid+.02, .84, 1)
        put(WIDE[v], .02, lo+.02, .98, mid)
    for k, part in enumerate(PAIR.get(t, t)):
        n = len(PAIR.get(t, t))
        put(CONS[part], .16+k*.7/n, 0, .16+(k+1)*.7/n-(.05 if n > 1 else 0), .33)
    return out


def text(mat, color, words, centre, size, right, out, w=.09, gap=1.12):
    """Flat lettering standing on a vertical plane. right and out are horizontal unit vectors."""
    n = sum(.5 if ch == ' ' else 1 for ch in words)
    u = -n*size*gap/2
    for ch in words:
        if ch != ' ':
            for k, (x0, y0, x1, y1) in enumerate(glyph(ch)):
                a, b = ((u+x0*size, (y0-.5)*size), (u+x1*size, (y1-.5)*size))
                l = hypot(b[0]-a[0], b[1]-a[1]) or 1
                e = ((b[0]-a[0])/l*w*size/2, (b[1]-a[1])/l*w*size/2)
                n_ = (-e[1], e[0])
                q = [(a[0]-e[0]-n_[0], a[1]-e[1]-n_[1]), (b[0]+e[0]-n_[0], b[1]+e[1]-n_[1]),
                     (b[0]+e[0]+n_[0], b[1]+e[1]+n_[1]), (a[0]-e[0]+n_[0], a[1]-e[1]+n_[1])]
                d = .002*k
                mat.face(color, [(centre[0]+right[0]*s+out[0]*d, centre[1]+right[1]*s+out[1]*d, centre[2]+t) for s, t in q])
        u += size*gap*(.5 if ch == ' ' else 1)


def grid(heights, step, x, z):
    """Bilinear ground height. heights is a square grid centred on the origin, rows south."""
    n = len(heights)
    i, j = min(n-1.001, max(0, x/step+(n-1)/2)), min(n-1.001, max(0, z/step+(n-1)/2))
    a, b = int(i), int(j)
    u, v = i-a, j-b
    return ((heights[b][a]*(1-u)+heights[b][a+1]*u)*(1-v)+(heights[b+1][a]*(1-u)+heights[b+1][a+1]*u)*v)


def along(line):
    """Yield (point, next point, direction, length) for each leg of a line."""
    for a, b in zip(line, line[1:]):
        l = hypot(b[0]-a[0], b[1]-a[1])
        yield a, b, atan2(b[1]-a[1], b[0]-a[0]), l


def frame(mats, x, y, turn, z=0):
    return [At(m.mat if isinstance(m, At) else m, x, y, turn, z) for m in mats]


def shopfront(mats, width, count, head, top, wall, sills, rng, kinds='sgsd', foot=-5, trim='6f787b', awning=None, reach=1.6):
    """One storey of bays along local X, outside towards -Y. sills gives the ground at a local x.

    kinds: s rolled shutter, g glazing with a door, d open stall with lit back, w plain wall.
    """
    solid, sheet, glow = mats
    b = width/count
    depth = .7
    solid.box(wall, 0, depth/2, width, depth, head, top)
    for i in range(count+1):
        x = -width/2+b*i
        solid.box(wall, min(width/2-.2, max(-width/2+.2, x)), depth/2, .4, depth, foot, head)
    for i in range(count):
        x0, x1 = -width/2+b*i+.2, -width/2+b*(i+1)-.2
        x, w, g = (x0+x1)/2, x1-x0, max(-4.5, min(head-1.2, sills((x0+x1)/2)))
        k = kinds[i % len(kinds)]
        solid.face('4e5355', [(x0, 0, g-.6), (x1, 0, g-.6), (x1, 0, g+.12), (x0, 0, g+.12)])
        solid.face('8c8e8b', [(x0, 0, g+.12), (x1, 0, g+.12), (x1, depth, g+.12), (x0, depth, g+.12)])
        if k == 's':
            c = rng.choice(['a9b0b2', '9fa9ad', 'b7b9b5'])
            n = 3
            for j in range(n):
                lo, hi = g+.12+(head-g-.12)*j/n, g+.12+(head-g-.12)*(j+1)/n
                solid.face([shade(c, .8)]*2+[c]*2, [(x0, .4, lo), (x1, .4, lo), (x1, .33, hi), (x0, .33, hi)])
        elif k == 'g':
            m = 3 if w > 3 else 2
            for j in range(m):
                a, e = x0+w*j/m, x0+w*(j+1)/m
                c = rng.choice(['4d6670', '56727b', '46606b', '5f7a80'])
                lit = rng.random() < .4
                (glow if lit else sheet).face(['b99b6c' if lit else c]*2+['caa973' if lit else shade(c, .7)]*2, [(a, .3, g+.12), (e, .3, g+.12), (e, .3, head), (a, .3, head)])
                solid.box(trim, a, .26, .07, .1, g+.12, head)
            solid.box(trim, x, .26, w, .1, min(g+2.3, head-.3), min(g+2.38, head-.22))
        elif k == 'd':
            glow.face(['8f7a55']*2+['e0c88f']*2, [(x0, depth-.02, g+.12), (x1, depth-.02, g+.12), (x1, depth-.02, head), (x0, depth-.02, head)])
            # Tanks and trays stand in the mouth of the stall.
            for j in range(3):
                u = x0+w*(j+.5)/3
                solid.box(rng.choice(['3e6f8f', '4f86a3', '356382']), u, .1, w/3-.1, .7, g+.05, g+.75)
                solid.box('c8dde0' if j % 2 else 'dfe3df', u, .1, w/3-.24, .56, g+.75, g+.82)
        else:
            solid.face(shade(wall, .9), [(x0, .12, g), (x1, .12, g), (x1, .12, head), (x0, .12, head)])
        if awning and k in 'sgd':
            for j in range(3):
                a, e = x0+w*j/3, x0+w*(j+1)/3
                c = awning[(i+j) % len(awning)]
                solid.tilt(c, [(a, 0, head-.05), (a, -reach, head-.55), (e, -reach, head-.55), (e, 0, head-.05)], .04)


def windows(mats, width, count, lo, hi, rng, chance=.35, trim='5b6669', w=.75, y=0):
    """Framed windows set on the wall plane, outside towards -Y."""
    solid, sheet, glow = mats
    b = width/count
    for i in range(count):
        x, h = -width/2+b*(i+.5), b*w/2
        lit = rng.random() < chance
        c = rng.choice(['4f6974', '5b7780', '46606c', '637d85'])
        solid.box(trim, x, y-.03, 2*h+.16, .1, lo-.08, hi+.08)
        for s in (-1, 1):
            a, e = (x-h, x-.03) if s < 0 else (x+.03, x+h)
            (glow if lit else sheet).face(['bf9f6c' if lit else shade(c, 1.1)]*2+['d8b884' if lit else shade(c, .75)]*2, [(a, y-.1, lo), (e, y-.1, lo), (e, y-.1, hi), (a, y-.1, hi)])


def yacht(solid, sheet, length, hull, mast, base=0, cradle=0):
    """Sailing yacht along local X, bow towards +X. base is the underside of the hull."""
    L, B = length, length*.31
    st = [(-.5, .74, .34, .62), (-.2, 1, .12, .56), (.12, .92, .06, .56), (.36, .5, .16, .64), (.5, .03, .42, .74)]
    H = L*.2
    ring = [[(u*L, -w*B/2, base+t*H*1.45), (u*L, -w*B*.36, base+k*H+.02), (u*L, 0, base+k*H*.55), (u*L, w*B*.36, base+k*H+.02), (u*L, w*B/2, base+t*H*1.45)] for u, w, k, t in st]
    for a, b in zip(ring, ring[1:]):
        for i in range(4):
            c = hull if i in (0, 3) else '7a3f3a'
            solid.face(c, [a[i+1], a[i], b[i], b[i+1]][::-1])
        solid.face('e9e7de', [a[0], b[0], b[4], a[4]])
    solid.face(hull, ring[0][::-1])
    d = base+.58*1.45*H
    solid.prism('eef0ee', [(-.2*L, -.24*B), (.17*L, -.18*B), (.22*L, 0), (.17*L, .18*B), (-.2*L, .24*B)], d, d+.075*L, False)
    for s in (-1, 1):
        q = [(-.16*L, s*.245*B, d+.02*L), (.14*L, s*.2*B, d+.02*L), (.14*L, s*.2*B, d+.055*L), (-.16*L, s*.245*B, d+.055*L)]
        sheet.face('2f4653', q if s < 0 else q[::-1])
    m = .07*L
    solid.tube('d5d9da', m, 0, .07, d, d+mast, 6, .045)
    solid.bar('d5d9da', (m, 0, d+.13*L), (-.36*L, 0, d+.12*L), .1)
    solid.bar('3b5f86', (m-.1, 0, d+.15*L), (-.35*L, 0, d+.14*L), .24)
    for s in (-1, 1):
        solid.bar('c4c9cb', (m, 0, d+mast*.62), (m, s*.3*B, d+mast*.6), .04)
        solid.bar('9aa2a5', (m, s*.3*B, d+mast*.6), (m, s*.45*B, d), .02)
    solid.bar('9aa2a5', (m, 0, d+mast*.95), (.49*L, 0, d+.12), .03)
    solid.bar('9aa2a5', (m, 0, d+mast*.97), (-.49*L, 0, d+.1), .02)
    if cradle:
        solid.box('b9c2c6', .02*L, 0, .16*L, .07*B, base-.9, base+.08*H)
        for u in (-.24, .25):
            for s in (-1, 1):
                solid.bar('4a6f8f', (u*L, s*.36*B, base-cradle), (u*L, s*.32*B, base+.42*H), .12)
            solid.box('4a6f8f', u*L, 0, .14, .9*B, base-cradle, base-cradle+.14)
        solid.box('4a6f8f', 0, 0, .52*L, .14, base-cradle, base-cradle+.14)

"""Small parts shared by the Incheon port, beach and market models.

Every place keeps its own plan and shape. This holds signs, lamps, rails,
curved roofs and the paint order only. Metres, Blender axes.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import Bay, Finish, export, shade, start, turned  # noqa: F401
from gen_hero_gangneung_skybay import rect, solid  # noqa: F401

# Hangul letters as strokes in a unit box, y up. RING is a round stroke.
RING = 'ring'
LEAD = {
    'ㄱ': [(0, 1, 1, 1), (1, 1, 1, 0)], 'ㄴ': [(0, 1, 0, 0), (0, 0, 1, 0)],
    'ㄷ': [(0, 1, 1, 1), (0, 1, 0, 0), (0, 0, 1, 0)],
    'ㄹ': [(0, 1, 1, 1), (1, 1, 1, .5), (0, .5, 1, .5), (0, .5, 0, 0), (0, 0, 1, 0)],
    'ㅁ': [(0, 1, 1, 1), (0, 0, 1, 0), (0, 1, 0, 0), (1, 1, 1, 0)],
    'ㅂ': [(0, 1, 0, 0), (1, 1, 1, 0), (0, .5, 1, .5), (0, 0, 1, 0)],
    'ㅅ': [(.5, 1, 0, 0), (.5, .7, 1, 0)], 'ㅇ': [RING],
    'ㅈ': [(0, 1, 1, 1), (.5, 1, 0, 0), (.5, .7, 1, 0)],
    'ㅊ': [(.3, 1.2, .7, 1.2), (0, .9, 1, .9), (.5, .9, 0, 0), (.5, .6, 1, 0)],
    'ㅋ': [(0, 1, 1, 1), (1, 1, 1, 0), (0, .5, 1, .5)],
    'ㅌ': [(0, 1, 1, 1), (0, .5, 1, .5), (0, 0, 1, 0), (0, 1, 0, 0)],
    'ㅍ': [(0, 1, 1, 1), (0, 0, 1, 0), (.28, 1, .28, 0), (.72, 1, .72, 0)],
    'ㅎ': [(.3, 1.2, .7, 1.2), (0, .85, 1, .85), RING],
}
LEADS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
VOWELS = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
TAILS = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
UPRIGHT = {'ㅏ': [(.3, 1, .3, 0), (.3, .5, 1, .5)], 'ㅐ': [(.2, 1, .2, 0), (.2, .5, .9, .5), (.9, 1, .9, 0)],
           'ㅓ': [(.8, 1, .8, 0), (0, .5, .8, .5)], 'ㅕ': [(.8, 1, .8, 0), (0, .66, .8, .66), (0, .34, .8, .34)],
           'ㅔ': [(.5, 1, .5, 0), (-.1, .5, .5, .5), (1, 1, 1, 0)], 'ㅣ': [(.6, 1, .6, 0)]}
FLAT = {'ㅗ': [(0, 0, 1, 0), (.5, 0, .5, 1)], 'ㅛ': [(0, 0, 1, 0), (.3, 0, .3, 1), (.7, 0, .7, 1)],
        'ㅜ': [(0, 1, 1, 1), (.5, 1, .5, 0)], 'ㅠ': [(0, 1, 1, 1), (.3, 1, .3, 0), (.7, 1, .7, 0)], 'ㅡ': [(0, .5, 1, .5)]}


def syllable(ch):
    """Strokes of one syllable in a unit square."""
    n = ord(ch)-0xac00
    lead, vowel, tail = LEADS[n//588], VOWELS[n % 588//28], TAILS[n % 28]
    lo = .4 if tail != ' ' else .02
    out = []

    def put(part, x0, y0, x1, y1):
        h = min(1, 1/max([1]+[s[1] for s in part if s != RING]))
        for s in part:
            if s == RING:
                top = .62 if len(part) > 1 else 1
                out.append((RING, x0, y0, x1, y0+(y1-y0)*top))
            else:
                out.append(tuple((x0+(x1-x0)*v, y0+(y1-y0)*v*h)[i % 2] for i, v in enumerate(s)))
    if vowel == 'ㅘ':
        put(LEAD[lead], .05, lo+.24, .55, .96)
        put(FLAT['ㅗ'], 0, lo, .62, lo+.17)
        put(UPRIGHT['ㅏ'], .68, lo, 1, 1)
    elif vowel in FLAT:
        put(LEAD[lead], .14, lo+(1-lo)*.46, .86, .97)
        put(FLAT[vowel], 0, lo+.02, 1, lo+(1-lo)*.32)
    else:
        put(LEAD[lead], .02, lo+.03, .52, .95)
        put(UPRIGHT[vowel], .62, lo, 1, 1)
    if tail != ' ':
        put(LEAD[tail], .18, .02, .9, .29)
    return out


def sign(mat, color, bay, u, z, size, text, depth=.05, pitch=1.18, weight=.12):
    """Flat raised letters on a wall. u is the left edge along the bay."""
    w = size*weight/2
    for k, ch in enumerate(text):
        if ch == ' ':
            continue
        o = u+k*size*pitch
        for s in syllable(ch):
            if s[0] == RING:
                _, x0, y0, x1, y1 = s
                cx, cy, rx, ry = (x0+x1)/2*size, (y0+y1)/2*size, (x1-x0)/2*size, (y1-y0)/2*size
                r = min(rx, ry*1.25)
                p = [(cos(pi*i/4), sin(pi*i/4)) for i in range(9)]
                for a, b in zip(p, p[1:]):
                    mat.face(color, [bay.at(o+cx+a[0]*(r-w), z+cy+a[1]*(ry-w), depth), bay.at(o+cx+a[0]*(r+w), z+cy+a[1]*(ry+w), depth),
                                     bay.at(o+cx+b[0]*(r+w), z+cy+b[1]*(ry+w), depth), bay.at(o+cx+b[0]*(r-w), z+cy+b[1]*(ry-w), depth)])
            else:
                x0, y0, x1, y1 = (v*size for v in s)
                d = hypot(x1-x0, y1-y0)
                a, b = (x1-x0)/d*w, (y1-y0)/d*w
                x0, y0, x1, y1 = x0-a, y0-b, x1+a, y1+b
                mat.face(color, [bay.at(o+x, z+y, depth) for x, y in
                                 ((x0+b, y0-a), (x1+b, y1-a), (x1-b, y1+a), (x0-b, y0+a))])


def sign_width(size, text, pitch=1.18):
    return size*(pitch*(len(text)-1)+1)


def sheet(mat, top, bottom, points):
    """A roof or board seen from both sides. Points run counterclockwise from above."""
    mat.face(top, points)
    mat.face(bottom, [(x, y, z-.04) for x, y, z in points[::-1]])


def beam(mat, color, a, b, w=.12, h=.16, ends=False):
    """Box between two points, w across and h deep, for rafters and sloping rails."""
    d = hypot(b[0]-a[0], b[1]-a[1])
    nx, ny = (-(b[1]-a[1])/d*w/2, (b[0]-a[0])/d*w/2) if d > .001 else (w/2, 0)
    p = [(a[0]-nx, a[1]-ny), (b[0]-nx, b[1]-ny), (b[0]+nx, b[1]+ny), (a[0]+nx, a[1]+ny)]
    z = [a[2], b[2], b[2], a[2]]
    lo, hi = [(*q, k-h/2) for q, k in zip(p, z)], [(*q, k+h/2) for q, k in zip(p, z)]
    mat.face(color, hi)
    mat.face(shade(color, .75), lo[::-1])
    mat.face(color, [lo[0], lo[1], hi[1], hi[0]])
    mat.face(color, [lo[2], lo[3], hi[3], hi[2]])
    if ends:
        mat.face(color, [lo[3], lo[0], hi[0], hi[3]])
        mat.face(color, [lo[1], lo[2], hi[2], hi[1]])


def post(mat, color, x, y, r, lo, hi, n=8):
    turned(mat, color, x, y, [(r, lo), (r, hi)], n, pi/n)


def rail(mat, color, points, z, h=1.1, gap=2, bars=2):
    """Posts and level bars along a line of plan points."""
    for a, b in zip(points, points[1:]):
        d = hypot(b[0]-a[0], b[1]-a[1])
        n = max(1, round(d/gap))
        for i in range(n+1):
            mat.box(color, a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n, .07, .07, z, z+h)
        for k in range(bars):
            t = z+h*(1-k/bars)-.03
            beam(mat, color, (*a, t), (*b, t), .05, .05)


def lamp(metal, glow, x, y, h, color='4d565c', arm=.9, turn=0, base=-1):
    """Slim street lamp with one flat head."""
    dx, dy = cos(turn), sin(turn)
    post(metal, color, x, y, .07, base, h, 6)
    beam(metal, color, (x, y, h-.05), (x+dx*arm, y+dy*arm, h+.05), .08, .08)
    metal.box(color, x+dx*arm, y+dy*arm, .5, .5, h+.02, h+.12)
    glow.box('ffe9c0', x+dx*arm, y+dy*arm, .4, .4, h-.02, h+.02)


def bench(paint, x, y, w, d, z=0, color='8a6b4c'):
    paint.box('8d9294', x, y, w*.8, d*.6, z-.1, z+.36)
    paint.box(color, x, y, w, d, z+.36, z+.45)


def windows(bay, glass, frame, glow, rng, u0, u1, lo, hi, step, tints, lit=.25, line='c9ced0', depth=.03, bar=None, flat=False):
    """Glazed band with mullions and a few lit rooms. flat keeps them as strips."""
    def mullion(u):
        if flat:
            bay.panel(frame, line, u, .09, lo, hi, depth+.04)
        else:
            bay.ledge(frame, line, u, .09, lo, hi, depth+.09)
    n = max(1, round((u1-u0)/step))
    w = (u1-u0)/n
    for i in range(n):
        on = rng.random() < lit
        c = rng.choice(tints)
        bay.panel(glow if on else glass, [shade(c, 1.12)]*2+[shade(c, .78)]*2, u0+i*w, w, lo, hi, depth)
        mullion(u0+i*w-.04)
    mullion(u1-.05)
    for z in ([] if bar is None else [bar]):
        bay.panel(frame, line, u0, u1-u0, z, z+.08, depth+.05)

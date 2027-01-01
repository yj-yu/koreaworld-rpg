"""Goseong unification observatory tower: a hollow D of white panels over a two-storey stone base.

python3 scripts/blender/gen_hero_peace_goseong_unification.py
Metres, +Y up, x east, +Z the plaza side. Form read from photographs, plan from a satellite picture.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit, VOWELS

VOWELS.setdefault(14, ((.12, .05, .60, .42), [(0, .56, .72, .56), (.36, .56, .36, 1), (.94, 0, .94, 1), (.70, .74, .94, .74)]))
WHITE, PANEL, STONE, STONE2, GLASS, DARK = 'f0f2f1', 'dfe3e3', 'b3aba0', 'a39b91', '4f6b70', '39434a'
TZ0, TZ1 = -9.0, 2.2   # depth of the raised D
L = 2.35               # height of one stone course


def tiled(k, x0, x1, y0, y1, z, nx, ny, color=STONE, s=1):
    """Stone cladding on a wall facing +Z (s=1) or -Z, each slab its own shade."""
    for i in range(nx):
        for j in range(ny):
            a, b = x0+(x1-x0)*i/nx, x0+(x1-x0)*(i+1)/nx
            c, d = y0+(y1-y0)*j/ny, y0+(y1-y0)*(j+1)/ny
            k.quad(color, (a, c, z), (b, c, z), (b, d, z), (a, d, z), vary=.07)


def strip_window(k, x0, x1, y0, y1, z, n, lit=(), rows=1):
    for i in range(n):
        a, b = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n
        q = [(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)]
        if i in lit:
            k.quad('ffe0a6', *q, mat='glow')
        else:
            k.mesh(GLASS, q, [(0, 1, 2, 3)], vary=.12, shade=[.7, .7, 1.25, 1.25])
        k.box('e3e6e4', a, y0, z+.03, .09, y1-y0, .1, skip='btk')
    k.box('e3e6e4', x1, y0, z+.03, .09, y1-y0, .1, skip='btk')
    for j in range(rows+1):
        k.box('e3e6e4', (x0+x1)/2, y0+(y1-y0)*j/rows-.05, z+.03, x1-x0, .1, .1, skip='klr')


def base(k):
    # Paved apron.
    k.box('a49a8b', 0, -6, 1, 46, 6.06, 25, skip='b')
    for i in range(7):  # broad steps where the plaza falls away to the south west
        k.box('b0a697', -7, -6, 13.7+i*.45, 32, 5.8-i*.28, .45, skip='bk', vary=.04)
    # Ground floor, recessed below the long white-edged band.
    k.box(STONE2, -3.6, .06, -2.2, 34.6, 4.3, 17.6, skip='bf')
    z = 6.6
    tiled(k, -20.9, 13.7, .06, 4.36, z, 17, 3, STONE2)
    strip_window(k, -17.6, -14.8, .4, 3.3, z+.05, 4, (1,), 2)
    strip_window(k, -13.6, -10.0, .4, 3.3, z+.05, 5, (0, 3), 2)
    k.box('cfd2ce', -19.4, .06, z+.05, 1.3, 2.4, .1, skip='kb')
    # Glazed doors in a deep dark entrance with a small draught lobby.
    k.quad(DARK, (-9.0, .06, z+.06), (-3.0, .06, z+.06), (-3.0, 3.7, z+.06), (-9.0, 3.7, z+.06))
    for x in (-8.2, -6.9, -5.6, -4.3):
        k.quad('ffdf9f', (x, .2, z+.09), (x+1.05, .2, z+.09), (x+1.05, 2.7, z+.09), (x, 2.7, z+.09), mat='glow')
        k.box('dfe3e3', x-.1, .06, z+.12, .1, 3.0, .12, skip='kb')
    k.box('dcdedb', -7.4, .06, z+1.4, 1.8, 2.5, 1.7, skip='b')
    k.quad(GLASS, (-8.1, .3, z+2.27), (-6.7, .3, z+2.27), (-6.7, 2.3, z+2.27), (-8.1, 2.3, z+2.27))
    # Wide outdoor picture panel, a plain shore scene of flat bands.
    for y0, y1, c in ((.75, 1.6, 'c9b68c'), (1.6, 2.0, '5f8a4e'), (2.0, 2.7, '3f87ad'), (2.7, 3.9, 'a9cde2')):
        k.quad(c, (-1.9, y0, z+.3), (7.0, y0, z+.3), (7.0, y1, z+.3), (-1.9, y1, z+.3), vary=.03)
    k.box('8c3f2c', 2.55, .06, z+.5, 9.4, .45, 1.0, skip='b')
    k.box('e9ebe8', 2.55, .62, z+.15, 9.2, 3.4, .2, skip='kb')
    for x in (8.6, 11.0):
        k.window(x, 1.0, z+.05, 1.1, 2.3, bars=(0, 1))
    # Open portal at the stair end.
    k.box(STONE, 14.4, .06, 6.9, .9, 4.4, 1.4, skip='b')
    k.quad('59656a', (15.0, .06, 2), (20.2, .06, 2), (20.2, 4.3, 2), (15.0, 4.3, 2), vary=0)
    # Terrace band: a long parapet that runs down to the ground at each end.
    zf, y0, y1 = 9.4, 4.3, 5.9
    k.box('8f887e', -2.0, y0, 4.1, 41, .35, 10.6, vary=0)
    k.box('b5aa9a', -2.0, y0+.35, 4.1, 41, .05, 10.4, skip='b')
    n = 20
    for i in range(n):
        a, b = -22.4+38.6*i/n, -22.4+38.6*(i+1)/n
        k.quad(STONE, (a, y0-.35, zf), (b, y0-.35, zf), (b, y1, zf), (a, y1, zf), vary=.07)
        k.quad('8f887e', (a, y0-.35, zf), (a, y1, zf-.35), (b, y1, zf-.35), (b, y0-.35, zf-.35))
    k.box('cbc6bc', -3.1, y1, zf-.18, 38.8, .1, .45)
    # Left end slopes away; right end becomes the solid stair cheek.
    k.prism(STONE, [(-22.4, zf), (-22.4, zf-.4), (-27.4, zf-.4), (-27.4, zf)], 0, .01, top=False)
    k.mesh(STONE, [(-22.4, 3.9, zf), (-22.4, y1, zf), (-28.2, .8, zf), (-28.2, 0, zf), (-22.4, 3.9, zf-.4), (-22.4, y1, zf-.4), (-28.2, .8, zf-.4), (-28.2, 0, zf-.4)],
           [(0, 1, 2, 3), (7, 6, 5, 4), (1, 5, 6, 2)], vary=.03)
    for i in range(7):
        a, b = 16.2+i*1.45, 16.2+(i+1)*1.45
        t = lambda x: y1-(x-16.2)*.535
        k.mesh(STONE, [(a, 0 if i > 2 else 4.0-(a-16.2)*.0, zf), (b, 0 if i > 2 else 4.0, zf), (b, t(b), zf), (a, t(a), zf)], [(0, 1, 2, 3)], vary=.07)
        k.quad('cbc6bc', (a, t(a), zf), (b, t(b), zf), (b, t(b), zf-.4), (a, t(a), zf-.4))
    # Stair behind the cheek, down to the plaza in the east.
    for i in range(26):
        k.box('c1bbb0', 16.4+i*.38, -1, 6.9, .39, 1+4.65-(i+1)*4.6/26, 4.2, skip='bkl', vary=.05)
    k.rail(DARK, [(16.3, 4.7, 5.0), (26.2, .1, 5.0)], post=1.6, bars=2)
    # Second storey with its window rows and red louvre screen.
    k.box(STONE2, -8.3, 4.6, -3.6, 25.4, 4.6, 14.6, skip='bf')
    z = 3.7
    tiled(k, -21, 4.4, 4.6, 9.2, z, 13, 3)
    strip_window(k, -20.2, -9.6, 5.6, 7.9, z+.05, 11, (2, 3, 7))
    k.box('6f3227', -5.9, 5.5, z+.1, 6.8, 2.5, .16, skip='kb')
    for i in range(23):
        k.box('8f4433', -9.15+i*.295, 5.5, z+.24, .12, 2.5, .14, skip='kbt')
    k.window(-1.0, 5.9, z+.05, .9, 1.3, bars=(0, 0))
    strip_window(k, 1.0, 3.9, 5.6, 7.9, z+.05, 2, (1,))
    tiled(k, -21, 4.4, 4.6, 9.2, -10.95, 6, 2, s=-1)
    k.box('d6d2c8', -8.3, 9.2, -3.6, 25.8, .18, 15.0)
    k.rail('c9cecd', [(-21.1, 9.35, -10.9), (-21.1, 9.35, 3.75), (4.3, 9.35, 3.75)], post=1.7, bars=3)
    k.rail('c9cecd', [(-2.0, y1, zf-.2), (16.0, y1, zf-.2)], h=.5, post=2, bars=1)
    # Metal name letters on the terrace band.
    k.text('8a6536', '고성통일전망타워', -5.9, 4.2, zf+.12, 1.3, weight=.17)
    k.text('ffdf9f', '고성통일전망타워', -5.9, 4.2, zf+.06, 1.3, weight=.08, mat='glow')


def arc(cx, cy, r, a0, a1, n):
    return [(cx+r*cos(a0+(a1-a0)*i/n), cy+r*sin(a0+(a1-a0)*i/n)) for i in range(n+1)]


def tower(k):
    # Outer edge of the ribbon from the free west end, round the east side and back onto the base.
    outer = [(-15.8, 31.6), (-14.6, 32.3), (-8, 32.9), (0, 33.45), (6.4, 33.85)] + arc(10.0, 27.6, 6.4, 1.75, .12, 7) + \
        [(16.4, 22.5), (15.6, 17.0)] + arc(8.4, 16.0, 7.0, -.02, -1.75, 7) + [(3.2, 8.9)]
    inner = [(-15.8, 30.7), (-14.6, 31.1), (-8, 31.6), (0, 32.1), (6.0, 32.2)] + arc(9.0, 27.4, 4.6, 1.75, .12, 7) + \
        [(13.6, 22.4), (12.9, 17.3)] + arc(7.6, 16.3, 5.0, -.02, -1.75, 7) + [(3.2, 10.6)]
    zf, zb = TZ1+.5, TZ0-.5
    m = 4
    for i in range(len(outer)-1):
        p, q, u, v = outer[i], outer[i+1], inner[i], inner[i+1]
        for j in range(m):  # metal panels across the outside, rounded at both edges
            a, b = zf+(zb-zf)*j/m, zf+(zb-zf)*(j+1)/m
            k.quad(WHITE, (p[0], p[1], a), (q[0], q[1], a), (q[0], q[1], b), (p[0], p[1], b), vary=.05)
        k.quad('c9cfcf', (u[0], u[1], zb), (v[0], v[1], zb), (v[0], v[1], zf), (u[0], u[1], zf), vary=.04)
        for z, s in ((zf, 1), (zb, -1)):
            mp, mq = [((c[0]+d[0])/2, (c[1]+d[1])/2) for c, d in ((p, u), (q, v))]
            for c0, c1, d0, d1, t0, t1 in ((p, q, mp, mq, 0, .55), (mp, mq, u, v, .55, .35)):
                k.quad(PANEL if t0 else WHITE, (c0[0], c0[1], z+s*t0), (c1[0], c1[1], z+s*t0), (d1[0], d1[1], z+s*t1), (d0[0], d0[1], z+s*t1), vary=.04)
    k.quad(PANEL, (-15.8, 30.7, zb), (-15.8, 30.7, zf), (-15.8, 31.6, zf), (-15.8, 31.6, zb))
    # Viewing hall inside the upper arm: glass band, deep white sill and dark soffit.
    sill = lambda x: 26.6+.035*(x+15.8)
    top = lambda x: 30.75+.075*(x+15.8)
    ends = [-15.6, -12.4, -9.2, -6.0, -2.8, .4, 3.6, 6.8, 9.6]
    for i, (a, b) in enumerate(zip(ends, ends[1:])):
        ya, yb = sill(a), sill(b)
        for z, s in ((TZ1, 1), (TZ0, -1)):
            k.quad(WHITE, (a, ya, z), (b, yb, z), (b, yb+1.55, z+.25*s), (a, ya+1.55, z+.25*s), vary=.03)
            tb = top(b) if i < 7 else top(b)-.9
            for e, f in ((0, .5), (.5, 1)):
                x0, x1 = a+(b-a)*e, a+(b-a)*f
                y0, y1 = ya+1.55, top(a)+(tb-top(a))*f if i == 7 else top(x1)
                yy = top(x0)
                q = [(x0, y0, z), (x1, yb+1.55, z), (x1, y1, z), (x0, yy, z)]
                lit = (i*2+int(e*2)) % 5 == 1
                k.mesh('ffe0a6' if lit else GLASS, q, [(0, 1, 2, 3)], mat='glow' if lit else 'matte', vary=.1, shade=[.8, .8, 1.3, 1.3])
                k.beam('e9eceb', (x0, y0, z+s*.05), (x0, yy, z+s*.05), .1)
            k.beam('e9eceb', (a, (ya+1.55+top(a))/2, z+s*.05), (b, (yb+1.55+tb)/2, z+s*.05), .08)
        k.quad('7d8585', (a, ya, TZ0), (b, yb, TZ0), (b, yb, TZ1), (a, ya, TZ1), vary=.04)
    k.quad(GLASS, (-15.6, 28.1, TZ0), (-15.6, 28.1, TZ1), (-15.6, 30.8, TZ1), (-15.6, 30.8, TZ0))
    k.quad(WHITE, (-15.6, 26.6, TZ0), (-15.6, 26.6, TZ1), (-15.6, 28.1, TZ1), (-15.6, 28.1, TZ0))
    for i in range(5):
        k.beam('e9eceb', (-15.65, 28.1, TZ0+i*2.8), (-15.65, 30.8, TZ0+i*2.8), .1)
    # Glass lift shaft with crossed bracing.
    x0, x1, z0, z1 = -12.9, -8.3, -6.6, -1.6
    levels = [9.3+i*2.9 for i in range(7)]
    faces = (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1)))
    for a, b in faces:
        for y, w in zip(levels, levels[1:]):
            w = min(w, 26.7)
            k.quad('5f8286', (a[0], y, a[1]), (b[0], y, b[1]), (b[0], w, b[1]), (a[0], w, a[1]), vary=.14)
            o = .06
            nx, nz = (b[1]-a[1]), -(b[0]-a[0])
            d = hypot(nx, nz)
            ox, oz = -nx/d*o, -nz/d*o
            for p, q in (((a, y), (b, w)), ((b, y), (a, w))):
                k.beam('b9cccd', (p[0][0]+ox, p[1], p[0][1]+oz), (q[0][0]+ox, q[1], q[0][1]+oz), .13)
            k.beam('dfe6e5', (a[0]+ox, y, a[1]+oz), (b[0]+ox, y, b[1]+oz), .2)
        k.beam('dfe6e5', (a[0], 9.2, a[1]), (a[0], 26.7, a[1]), .26)
    k.quad('ffe9bd', (-11.4, 9.4, z1+.09), (-9.8, 9.4, z1+.09), (-9.8, 12, z1+.09), (-11.4, 12, z1+.09), mat='glow')
    # Lower gallery: level at the shaft, then climbing into the hall; an outdoor lookout to the west.
    zs = (-6.8, -1.2)
    low = [(-8.9, 21.3), (-3.6, 21.3), (3.4, 26.9)]
    up = [(-8.9, 24.0), (-4.6, 24.0), (-1.0, 26.9)]
    for i in range(2):
        (a, b), (c, d) = low[i:i+2], up[i:i+2]
        for z in zs:
            k.quad(WHITE, (*a, z), (*b, z), (*d, z), (*c, z), vary=.02)
        k.quad('8b9292', (*a, zs[0]), (*b, zs[0]), (*b, zs[1]), (*a, zs[1]))
        k.quad(PANEL, (*c, zs[0]), (*d, zs[0]), (*d, zs[1]), (*c, zs[1]))
    k.quad(GLASS, (-7.6, 24.1, -1.6), (-2.2, 24.1, -1.6), (.8, 26.7, -1.6), (-7.6, 26.7, -1.6))
    k.box(WHITE, -14.4, 21.3, -4.1, 3.4, 1.3, 5.6)
    k.rail('6b7678', [(-12.9, 22.6, -1.4), (-16.0, 22.6, -1.4), (-16.0, 22.6, -6.8), (-12.9, 22.6, -6.8)], post=.9, bars=2)
    # Tall east pier: stone wedge with a glass front that leans back towards the ribbon.
    a, b, c, d = (6.0, 9.2), (13.2, 9.2), (13.6, 26.9), (6.0, 26.9)
    for z, s in ((-7.6, -1), (-.6, 1)):
        for i in range(6):
            t, u = i/6, (i+1)/6
            for e, f, col in ((0, .42, GLASS), (.42, .72, STONE), (.72, 1, STONE2)):
                g = lambda q, w: (a[0]+(b[0]-a[0])*w+(c[0]-b[0])*q*w, a[1]+(c[1]-a[1])*q, z+s*1.6*(1-q)*(w > .4))
                q = [g(t, e), g(t, f), g(u, f), g(u, e)]
                k.mesh(col, q, [(0, 1, 2, 3)], vary=.09)
                if col == GLASS:
                    k.beam('dbe1e0', (q[0][0], q[0][1], z+s*.05), (q[1][0], q[1][1], z+s*.05), .1)
        for w in (0, .14, .28, .42):
            k.beam('dbe1e0', (a[0]+7.2*w, 9.2, z+s*.05), (a[0]+7.2*w, 26.9, z+s*.05), .1)
    k.quad(GLASS, (6, 9.2, -7.6), (6, 9.2, -.6), (6, 26.9, -.6), (6, 26.9, -7.6))
    for i in range(7):
        k.beam('dbe1e0', (5.95, 9.2+i*2.95, -7.6), (5.95, 9.2+i*2.95, -.6), .12)
    k.box(STONE, 10.6, 4.6, -4.1, 11.6, 4.75, 10.2, skip='b', vary=.03)


def fittings(k):
    for x in (-17.8, -15.4, -12.0, -9.6, 7.6, 12.4):
        k.lathe('6d5b4c', x, 8.1, [(.32, .06), (.5, .62)], 8)
        k.lathe('b5384a' if int(x) % 2 else '4f7a3c', x, 8.1, [(.5, .62), (.42, .95), (0, 1.1)], 7, top=False)
    for x in (-18, 18):
        k.beam(DARK, (x, .06, 12.6), (x, 5.0, 12.6), .13)
        k.box('fff0cc', x, 4.9, 12.6, .5, .3, .5, mat='glow')


if __name__ == '__main__':
    k = Kit(31)
    base(k)
    tower(k)
    fittings(k)
    k.darken(lambda x, y, z: .62 if .1 < y < 4.32 and 6.5 < z < 7.4 and x < 14 else .8 if y < .06 else 1)
    k.export('peace-goseong-unification', rough=.6, emission=(1, .9, .7))

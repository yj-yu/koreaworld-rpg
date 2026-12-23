"""Goseong Unification observatory tower, the 34 m D-shaped building of 2018.

python3 scripts/blender/gen_hero_peace_goseong_unification.py
Front (+Z) is the arrival plaza; the terrace behind looks north along the coast.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit

WHITE, PANEL, STEEL, DARK = 'eef0ef', 'dfe3e4', '9aa5aa', '333c42'
L, R, H, T, HALF = -20.4, 20.4, 34.0, 2.1, 9.6
FLOORS = (.0, 11.2, 21.6)


def outline(inset=0, n=22):
    """The letter D: straight stem at the left, bowed side at the right."""
    x0, y0, y1 = L+inset, 0+(inset if inset else -.0), H-inset
    cx, rx, ry, cy = -2.5, R-inset+2.5, (y1-y0)/2, (y0+y1)/2
    arc = []
    for i in range(n+1):
        a = -pi/2+pi*i/n
        c, s = cos(a), sin(a)
        arc.append((cx+rx*abs(c)**.80, cy+ry*(abs(s)**.86)*(1 if s >= 0 else -1)))
    arc[0], arc[-1] = (cx, y0), (cx, y1)
    base = [(x0+(cx-x0)*i/8, y0) for i in range(9)]
    top = [(cx-(cx-x0)*i/8, y1) for i in range(1, 9)]
    stem = [(x0, y1-(y1-y0)*i/12) for i in range(1, 12)]
    return base+arc[1:]+top+stem


def ribbon(k):
    outer, inner = outline(), outline(T)
    n = len(outer)
    for i in range(n):
        j = (i+1) % n
        a, b, c, d = outer[i], outer[j], inner[j], inner[i]
        shade = 1 if i % 2 else .955
        for s in (-1, 1):  # Flat faces of the D with thin panel joints
            z = s*HALF
            pts = [(a[0], a[1], z), (b[0], b[1], z), (c[0], c[1], z), (d[0], d[1], z)]
            k.quad(WHITE, *(pts if s < 0 else pts[::-1]), shade=[shade]*4)
            k.beam('b7bfc2', (a[0], a[1], z+s*.012), (d[0], d[1], z+s*.012), .05, .02, up=(0, 0, 1))
        for m in range(5):  # Cassette panels over the curved edge, five across
            z0, z1 = -HALF+m*HALF*.4+.03, -HALF+(m+1)*HALF*.4-.03
            q = 1+.05*sin(i*2.3+m*1.7)
            k.quad(PANEL, (a[0], a[1], z0), (a[0], a[1], z1), (b[0], b[1], z1), (b[0], b[1], z0), shade=[q]*4)
        soffit = c[1] > 20
        k.quad('cfd4d4', (d[0], d[1], -HALF), (c[0], c[1], -HALF), (c[0], c[1], HALF), (d[0], d[1], HALF),
               shade=[.78 if soffit else 1]*4)
        if d[1] > 1.5:  # Line of light set in the inner lip on both faces
            for s in (-1, 1):
                k.beam('fff3dc', (d[0], d[1], s*(HALF+.02)), (c[0], c[1], s*(HALF+.02)), .09, .05, up=(0, 0, 1), mat='glow')


def span(y, inset=T):
    """Clear width inside the ribbon at height y."""
    pts = outline(inset, 60)
    xs = [a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]) for a, b in zip(pts, pts[1:]+pts[:1])
          if (a[1]-y)*(b[1]-y) <= 0 and a[1] != b[1]]
    return (min(xs), max(xs)) if xs else (0, 0)


def reach(x):
    """Lowest and highest clear point inside the ribbon at x."""
    pts = outline(T, 60)
    ys = [a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]) for a, b in zip(pts, pts[1:]+pts[:1])
          if min(a[0], b[0]) <= x <= max(a[0], b[0]) and a[0] != b[0]]
    return (min(ys), max(ys)) if ys else (H/2, H/2)


def glazing(k):
    pitch = 1.7
    ceil = H-T
    levels = list(FLOORS[1:])+[ceil]
    for s in (-1, 1):
        z = s*(HALF-1.25)
        # Curtain wall of the raised floors.
        for lo, hi in zip(levels, levels[1:]):
            y0, y1 = lo+.45, hi-.15
            steps = 3
            for r in range(steps):
                ya, yb = y0+(y1-y0)*r/steps, y0+(y1-y0)*(r+1)/steps
                la, ra = span(ya)
                m = round((R-L-2*T)/pitch)
                for i in range(m):
                    x0, x1 = L+T+i*pitch, min(L+T+(i+1)*pitch, R-T-.02)
                    # Columns run straight up and are cut by the bow of the D.
                    (b0, t0), (b1, t1) = reach(x0), reach(x1)
                    b0, b1, t0, t1 = max(ya, b0), max(ya, b1), min(yb, t0), min(yb, t1)
                    if t0-b0 < .05:
                        continue
                    if t1 < b1:
                        b1 = t1 = (b1+t1)/2
                    pts = [(x0, b0, z), (x1, b1, z), (x1, t1, z), (x0, t0, z)]
                    lit = (i*7+r*3+int(lo)) % 6 == 0
                    if lit:
                        k.quad('ffdfae', *(pts if s > 0 else pts[::-1]), mat='glow')
                    else:
                        sky = 1+.35*sin(i*.9+r+lo)
                        k.mesh('3f6d80', pts if s > 0 else pts[::-1], [(0, 1, 2, 3)], shade=[.7*sky, .7*sky, 1.25*sky, 1.25*sky])
                    k.beam(STEEL, (x0, b0, z+s*.05), (x0, t0, z+s*.05), .07, .14, up=(0, 0, 1))
                k.box(STEEL, (la+ra)/2, ya-.04, z+s*.05, ra-la, .08, .12, skip='lr')
        # Slab edges with slim balustrades: the galleries in front of the glass.
        for y in FLOORS[1:]:
            a, b = span(y)
            k.box('e2e5e4', (a+b)/2, y-.35, s*(HALF-.65), b-a, .42, 1.25)
            k.box(DARK, (a+b)/2, y-.42, s*(HALF-.70), b-a-.2, .07, 1.0)
            k.rail(WHITE, [(a+.1, y+.07, s*(HALF-.18)), (b-.1, y+.07, s*(HALF-.18))], h=1.1, post=2.1, r=.03, bars=3)
    for y in FLOORS[1:]:
        a, b = span(y)
        k.box('bfc4c3', (a+b)/2, y-.38, 0, b-a, .40, 2*HALF-2.4, skip='lr')


def ground_floor(k):
    # Lobby is set back beneath the raised floors, with an open terrace round it.
    y1 = FLOORS[1]-.4
    for s in (-1, 1):
        z = s*5.9
        for i in range(17):
            x0 = -17.6+i*1.72
            pts = [(x0, T+.05, z), (x0+1.72, T+.05, z), (x0+1.72, y1, z), (x0, y1, z)]
            door = s > 0 and i in (7, 8, 9)
            lit = i % 4 == 1 or door
            if lit:
                k.quad('ffdfae', *(pts if s > 0 else pts[::-1]), mat='glow')
            else:
                k.mesh('3a6272', pts if s > 0 else pts[::-1], [(0, 1, 2, 3)], shade=[.7, .7, 1.2, 1.2])
            k.box(STEEL, x0, T, z+s*.05, .09, y1-T, .14, skip='bt')
        for h in (T+2.7, T+5.6):
            k.box(STEEL, -3, h, z+s*.05, 29.2, .10, .14, skip='lr')
        for x in (-15.5, -9.2, 4.4, 10.7):  # Round white piers carry the front of the floors
            k.lathe(WHITE, x, s*8.2, [(.52, T-.05), (.48, T+.4), (.48, y1)], 14, top=False)
    for x, s in ((-17.6, -1), (11.6, 1)):
        k.box('c9cdca', x, T, 0, .3, y1-T, 11.8, skip='bt')
    # Automatic doors under a thin canopy.
    k.box(WHITE, -2.4, T+2.95, 8.2, 8.4, .28, 4.4)
    k.box('fff3dc', -2.4, T+2.92, 8.2, 7.2, .03, .22, mat='glow')
    for i in range(4):
        k.box(DARK, -5.0+i*1.72, T, 6.02, .10, 2.7, .10, skip='b')
    k.box('274a5d', -2.4, T+3.24, 10.25, 7.4, .82, .10)
    k.text(WHITE, '통일전망대', -2.4, T+3.37, 10.32, .56)


def site(k):
    # Podium, paving, broad stair, ramp and the northern viewing terrace.
    k.box('a5a69e', 0, -6, 0, 45, 6.02+.02, 27, skip='b', vary=.02)
    for i in range(15):
        for j in range(4):
            for s in (-1, 1):
                z0 = 9.75+j*.93 if s > 0 else -9.75-(j+1)*.93
                k.quad('c3c2b8', *[(-22.4+i*3+u, .055, z0+v) for u, v in ((.03, .90), (2.97, .90), (2.97, .03), (.03, .03))], vary=.07)
    for i in range(12):
        k.box('b9b8ae', -2.4, i*T/13, 14.4-i*.38, 13, T/13, .39, skip='b', vary=.04)
    k.box('b9b8ae', -2.4, 0, 9.2, 13, T-.02, 1.3, skip='b')
    for x in (-8.9, -2.4, 4.1):
        k.rail(STEEL, [(x, T, 9.8), (x, .1, 14.4)], h=.95, post=1.3, bars=1)
    # North deck with coin telescopes and a glass balustrade.
    k.box('b9b8ae', -2, -6, -16.5, 34, 6+T-.05, 8.2, skip='b')
    k.box('8f7a62', -2, T-.05, -14.0, 34, .07, 13.0)
    for i in range(16):
        k.box('9b866c', -2, T+.02, -8.1-i*.78, 33.6, .012, .72, skip='bfklr', vary=.12)
    edge = [(-19, -9.8), (-19, -20.4), (15, -20.4), (15, -9.8)]
    k.rail(WHITE, [(x, T+.02, z) for x, z in edge], h=1.15, post=2.0, r=.032, bars=1)
    for p, q in zip(edge, edge[1:]):
        k.quad('a9c4cc', (p[0], T+.12, p[1]), (q[0], T+.12, q[1]), (q[0], T+1.0, q[1]), (p[0], T+1.0, p[1]))
    for i in range(7):
        x = -16.5+i*4.8
        k.lathe('4b5960', x, -19.6, [(.24, T+.02), (.08, T+.12), (.07, T+1.12)], 10, top=False)
        k.box('2f6f8e', x, T+1.12, -19.6, .26, .36, .34)
        k.tube('dfe4e4', [(x, T+1.36, -19.2), (x, T+1.40, -20.05)], .13, 10, caps=True)
        k.box('b9b8ae', x, T, -19.1, .7, .22, .5, skip='b')
    # Information boards, benches, lamps and three plain flagpoles.
    for i in range(3):
        x = -9+i*7
        for u in (-.9, .9):
            k.box(DARK, x+u, T, -18.4, .07, 1.0, .07)
        k.mesh('d5dad6', [(x-1.1, T+.95, -18.1), (x+1.1, T+.95, -18.1), (x+1.1, T+1.25, -18.75), (x-1.1, T+1.25, -18.75)], [(0, 1, 2, 3)])
    for x in (-19, -14, 9, 14, 18):
        k.box('8c6745', x, .50, 12.2, 2.1, .09, .5, vary=.1)
        for u in (-.8, .8):
            k.box(DARK, x+u, .05, 12.2, .09, .46, .42)
    for x in (-20.5, 20.5):
        for z in (12.6,):
            k.lathe('566268', x, z, [(.14, .05), (.07, .5), (.05, 4.6)], 8)
            k.box('fff3dc', x, 4.6, z, .30, .34, .30, mat='glow')
            k.box('566268', x, 4.94, z, .42, .07, .42)
    for i in range(3):
        x = 11.5+i*1.9
        k.lathe('d9dddd', x, 11.0, [(.16, .05), (.06, .4), (.035, 11.5), (.09, 11.6), (0, 11.75)], 8, top=False)


if __name__ == '__main__':
    k = Kit(34)
    ribbon(k)
    glazing(k)
    ground_floor(k)
    site(k)
    k.export('peace-goseong-unification', rough=.55, emission=(1, .86, .64))

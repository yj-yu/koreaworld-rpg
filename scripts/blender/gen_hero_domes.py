"""Gocheok Sky Dome and KSPO Dome (Olympic Gymnastics Arena). One mesh, one material each.

python scripts/blender/gen_hero_domes.py gocheok-dome|kspo-dome [out.glb]   (Blender 4.2+ as a module)
python scripts/blender/gen_hero_domes.py --walls   prints Gocheok coll and plat for landmarks-meta.json

Plan: the mapped outline in src/districts.js for Gocheok with its white roof field from OpenStreetMap way
842076947, and way 75956855 for the KSPO Dome (ODbL). Gocheok 67.59 m from Seoul
Facilities Corporation, https://www.sisul.or.kr/open_content/skydome/introduce/intro.jsp
KSPO height follows KSPO_DOME_SPEC. Glazing, steps, panel joints and lighting are estimates.
North entry, lettering and curved soffit: https://www.guro.go.kr/www/contents.do?key=2973
East elevation: https://data.si.re.kr/photo/06G00805Db32000
Photographs for visual reference only. No logos, commercial banners or third-party fonts.
Gocheok: the membrane oval, the three overlapping edges of the skin, the white strips and the swell of the shell
were fitted by eye to a satellite view that leans 34 degrees. The curve of the section and the doors are estimates.
"""
import math
import re
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_stadiums import Plan, concrete, lines, mix, sweep
from hero_pbr import ROOT, Atlas, Model, export, noise, rgb

TAU = math.tau
rng = np.random.default_rng(2015)

def plaza_materials(a):
    # Deep curtain wall. Muted reflections of the sky, opposite buildings,
    # horizontal slab edges, frames and a different light level behind each pane.
    r = a.regions['glass']
    x, y = r.X, r.Y
    t = y % 3.33 / 3.33
    col = (x//1.5).astype(int)
    level = (y//3.33).astype(int)
    panes = rng.uniform(.72, 1.17, (4, 16))
    pane = panes[level, col]
    skyline = rng.uniform(.16, .62, 16)[col]+.03*np.cos(x*2)
    r.color[:] = rgb('#2c4c57') + (rgb('#98c0c5')-rgb('#2c4c57'))*(.40*t+.37*(t > skyline))[..., None]
    r.shade(pane*(.9+.1*np.cos(x*4.19)))
    r.rough[:], r.metal[:], r.height[:] = .19, .23, 0
    r.glow[:] = rgb('#ffd7a3')*((.31+.49*t**2)*np.where(pane > .86, 1., .38))[..., None]
    for j in range(3):
        h = 3.33*j
        r.paint(0, h+2.63, 24, h+3.3, '#213741', 0, .4, .2, '#17222c')
        r.paint(0, h+2.48, 24, h+2.56, '#334954', .06, .4, .3, '#26251e')
        for i in range(16):
            u = i*1.5
            if panes[j, i] > .82:
                r.paint(u+.24, h+2.23, u+1.2, h+2.30, '#93a7a8', 0, .3, .2, '#fff0cb')
            r.paint(u, h, u+.085, h+3.33, '#a1b2b5', .1, .33, .38, '#2e3e45')
        r.paint(0, h, 24, h+.09, '#9aacb0', .07, .37, .32, '#36424d')
    # Louvred parapet on the service deck.
    r = concrete(a.region('screen', 0, 906, 256, 118, (9., 4.)), '#a9b2b3', .012, .08)
    r.rough[:], r.metal[:] = .5, .25
    r.shade(.80+.18*np.cos(2*math.pi*r.Y/.19))
    r.height[:] = .016*np.sin(2*math.pi*r.Y/.19)
    lines(r, 'x', 1.5, .53, .055, .03)
    r.light(.14+.32*np.exp(-r.Y), '#ffddaf')
    # Shaded bays at street level under the raised spectator deck.
    r = a.region('arcade', 512, 768, 512, 144, (18., 5.)).fill('#25353e', .66)
    for i in range(3):
        x = i*6.
        r.paint(x+.2, .2, x+5.8, 4.1, '#12212c', -.15, glow='#262520')
        r.paint(x+.2, 3.5, x+5.8, 3.92, '#465156', -.12, glow='#514635')
        r.paint(x+1.3, 3.43, x+4.7, 3.52, '#7b8685', -.1, glow='#ffedca')
        r.paint(x, 0, x+.48, 5, '#9a9c97', .2, glow='#423f33')
        for j in range(4):
            u = x+.8+1.18*j
            r.paint(u, .1, u+1.12, 2.65, '#345363', -.11, .25, .1, '#5c4f40')
            r.paint(u, 1.34, u+1.12, 1.45, '#b1aa90', -.08, .6, .1, '#796450')
    r.shade(1-.48*(r.Y/5)**3)
    # Paired entry doors, transom, kick plates, push bars and safety strips.
    r = a.region('door', 512, 912, 208, 112, (6., 3.)).fill('#20343f', .18, .2)
    for i in range(6):
        x = i*.995
        r.paint(x+.035, .17, x+.95, 2.38, '#416070', -.025, glow='#745943')
        r.paint(x+.035, 2.48, x+.95, 2.94, '#586775', -.035, glow='#b69460')
        r.paint(x, 0, x+.07, 3, '#a4abaa', .045, .4, .5, '#3c3e3f')
        u = x+(.83 if i % 2 == 0 else .12)
        r.paint(u, .74, u+.055, 1.43, '#ebebdd', .05, .28, .67, '#96805b')
    r.paint(0, 1.49, 6, 1.56, '#c9d8d8', glow='#c5b69d')
    r.paint(0, 2.4, 6, 2.46, '#aab8b8', .04, glow='#3b4040')
    for i, (name, tone, lit) in enumerate([
        ('letter', '#193646', '#fffdf1'), ('return', '#27323a', '#353c49'),
        ('fin', '#a9c8d2', '#6f96c1'), ('edge', '#e6edf1', '#819fc2'),
        ('trim', '#566571', '#222d3e'), ('stone', '#d2cfc5', '#514e47')
    ]):
        r = a.region(name, 720+i*48, 912, 48, 112, (1., 3.)).fill(tone, .39, .24)
        r.glow[:] = rgb(lit)
        if name == 'fin':
            r.shade(.7+.28*np.cos(TAU*r.X))
            r.glow *= (.64+.36*np.cos(TAU*r.Y/3))[..., None]
    # Original baseball motif for the two pairs of vertical hangings.
    # Only the location and scale follow event photos, the artwork is illustrative.
    for i, color in enumerate(('#721733', '#123550')):
        r = a.region('banner'+str(i), 256+i*128, 906, 128, 118, (3., 8.)).fill(color, .78)
        x, y = r.X-1.5, r.Y
        r.color[(y+.54*x) % 5 < .06] = rgb('#bd9154')
        r.color[(y < .22) | (y > 7.78)] = rgb('#d7b879')
        radius = np.hypot(x, y-4.8)
        r.color[(radius > 1.19) & (radius < 1.25)] = rgb('#f2dfb6')
        r.color[radius < 1.08] = rgb('#fcf6eb')
        seam = np.abs(x)-.49-.41*(y-4.8)**2
        r.color[(radius < 1.07) & ((abs(seam) < .035) | ((abs(seam) < .13) & ((y+.5*abs(x)) % .18 < .075)))] = rgb('#992344')
        for h in (1.75, 2.08, 2.41):
            r.color[np.abs(y-h-.74*abs(x)) < .07] = rgb('#ebcc90')
        fold = np.cos(x*12+y*.22)
        r.height[:] = .025*fold
        r.shade(.87+.085*fold)
        r.light(.64, '#ffe7cc')


def paint(gocheok):
    a = Atlas(1024, 1024, 4)
    # Metal skin: folded panels 1.5 m wide in staggered lengths, each a slightly different silver.
    r = concrete(a.region('skin', 0, 0, 512, 512, (24., 30.)), '#c3c8cb', .006, .10, 10)
    r.rough[:], r.metal[:] = (.37, .42) if gocheok else (.42, .35)
    for i in range(16):
        y = -rng.uniform(0, 4)
        while y < 30:
            h = rng.uniform(3.5, 7.5)
            cut = r.rect(i*1.5, max(y, 0), i*1.5+1.5, min(y+h, 30))
            r.color[cut] *= 1+rng.normal(0, .022 if gocheok else .045)
            r.color[r.rect(i*1.5, max(y, 0), i*1.5+1.5, max(y, 0)+.05)] *= .72
            y += h
    q = (r.X % 1.5)/1.5
    if gocheok:
        # Fine folded aluminium, soft facets and countersunk horizontal joints.
        r.height[:] += .054*np.abs(q-.5)*2
        r.color[q < .05] *= .79
        # Staggered fine joints and the narrow rolled edges of the shell.
        joints = (r.Y+1.35*(r.X//1.5 % 2)) % 2.7 < .061
        r.color[joints] *= .88
        r.height[joints] -= .006
        r.height[:] += .0017*np.cos(2*TAU*r.X/.33)
        r.shade(.98+.02*np.cos(TAU*q)-.11*np.exp(-r.Y/1.8))
        r.rough[:] += .055*np.sin(TAU*q)
        # Uplights fan out across each successive pair of panels. The lamps
        # and letters stay much brighter than the reflected light on the skin.
        spread = .31+.087*r.Y
        beam = np.exp(-(((r.X+1.5) % 3-1.5)/spread)**2)
        r.light(.038+(.72*beam+.075)*np.exp(-r.Y/6.4), '#adcaff')
    else:
        r.height[:] += .16*np.abs(q-.5)*2
        r.color[q < .07] *= .62
        r.light(.14+.55*np.exp(-r.Y/7), '#9cc8ff')
    # Standing seam roof.
    r = concrete(a.region('roof', 512, 0, 256, 512, (24., 48.)), '#bfc5c8', .006, .10, 5)
    r.rough[:], r.metal[:] = .5, .3
    lines(r, 'x', 1.5, .80, .06, .05)
    lines(r, 'y', 8., .82, .08, .03)
    r.light(np.full(r.X.shape, .036 if gocheok else .07), '#bcd8ff')
    # White fabric, seams between strips, brighter at night because light comes through.
    r = concrete(a.region('fabric', 768, 0, 256, 512, (12., 48.)), '#eceeec', .005, .07, 6)
    r.rough[:] = .6
    lines(r, 'x', 3., .90, .06, .02)
    lines(r, 'y', 12., .86, .10, .02)
    r.light(np.full(r.X.shape, .11 if gocheok else .34), '#dfeaff')
    # Lobby glazing, three storeys.
    r = a.region('glass', 0, 512, 512, 224, (24., 10.)).fill('#2f3d45', .09)
    if gocheok:
        plaza_materials(a)
    else:
        t = (r.Y % 3.33)/3.33
        r.color[:] = rgb('#27333a')+(rgb('#89a0aa')-rgb('#27333a'))*(t[..., None]**1.3)*.7
        pane = 1+rng.normal(0, .08, (4, 17))
        r.shade(pane[np.clip((r.Y//3.33).astype(int), 0, 3), np.clip((r.X//1.5).astype(int), 0, 16)])
        r.glow[:] = rgb('#ffe5bb')*((.32+.34*t)*np.where(pane[np.clip((r.Y//3.33).astype(int), 0, 3), np.clip((r.X//1.5).astype(int), 0, 16)] > .96, 1, .5))[..., None]
        for x in np.arange(0, 24.1, 1.5):
            r.paint(max(x-.05, 0), 0, x+.05, 10, '#a8afb1', .06, .4, .4, '#15171a')
        for y in (0, 3.2, 6.55, 9.8):
            r.paint(0, y, 24, y+.26, '#b4b9ba', .06, .45, .3, '#1a1c1f')
        for x in (4.5, 10.5, 16.5, 22.5):
            r.paint(x-1.4, 0, x+1.4, 2.5, '#1d272c', -.1, .1, 0, '#ffe9c8')
            r.paint(x-.05, 0, x+.05, 2.5, '#a8afb1', 0, .4, .4, '#15171a')
    # Granite of the plinth, paving, white steel, dark, lamps.
    r = concrete(a.region('wall', 0, 736, 512, 170, (24., 8.)), '#b5afa4', .03)
    lines(r, 'x', 1.2, .74, .03)
    lines(r, 'y', .6, .74, .03)
    r.shade(1-.25*np.exp(-r.Y/.6))
    r.light(np.full(r.X.shape, .12), '#ffe9cf')
    r = concrete(a.region('paving', 512, 512, 256, 256, (12., 12.)), '#aaa59b', .03, .16, 1)
    lines(r, 'x', .6, .8, .02, .005)
    lines(r, 'y', .6, .8, .02, .005)
    r.light(np.full(r.X.shape, .12), '#ffe9cf')
    r = concrete(a.region('step', 768, 512, 256, 128, (12., 5.)), '#b8b1a5', .03, .14, 1)
    lines(r, 'x', 1.2, .8, .02, .005)
    r.light(np.full(r.X.shape, .14), '#ffe9cf')
    if gocheok:
        r.light(.22+.29*np.cos(math.pi*r.X/3)**8, '#ffebcc')
    r = concrete(a.region('steel', 768, 640, 64, 64, (2., 2.)), '#dfe3e4', .008, .10)
    r.rough[:] = .4
    r.light(np.full(r.X.shape, .42), '#e6f0ff')
    r = concrete(a.region('soffit', 832, 640, 192, 64, (12., 4.)), '#b7bab9', .008, .08)
    lines(r, 'x', 1.5, .72, .06)
    r.light(np.full(r.X.shape, .55), '#fff0d8')
    if gocheok:
        for x in np.arange(1, 12., 2.):
            r.paint(x-.28, 1.65, x+.28, 2.25, '#687577', -.10, .44, .3, '#453d36')
            r.paint(x-.19, 1.74, x+.19, 2.16, '#eee5cd', -.09, .42, .0, '#fff2d3')
    a.region('lamp', 768, 704, 64, 64, (1., 1.)).fill('#eef0ee', .4).glow[:] = rgb('#cfe8ff')
    a.region('dark', 832, 704, 64, 64, (1., 1.)).fill('#2f2d2a', .9)
    return a


def smooth(values, order):
    """Low-pass a closed sequence, keeping `order` harmonics."""
    f = np.fft.rfft(values)
    f[order+1:] = 0
    return np.fft.irfft(f, len(values))


def around(knots, n):
    """Closed smooth curve through (degrees, value) knots, sampled at n directions."""
    a, v = np.array(knots, float).T
    a, v = np.r_[a-360, a, a+360], np.tile(v, 3)
    return smooth(np.interp(np.arange(n)*360/n, a, v), 9)


def gocheok_shell():
    """Directions run clockwise seen from above: 0 east, 90 south, 180 west, 270 north."""
    src = (ROOT/'src/districts.js').read_text()
    src = src[src.index('GOCHEOK_DOME_FOOTPRINT'):]
    outline = [(37.49+float(a), 126.86+float(b)) for a, b in re.findall(r'\[(0\.\d+), (0\.\d+)\]', src[:src.index('.map(')])]
    pts = [((lo-126.867048)*88237.38, -(la-37.498196)*110950) for la, lo in outline]
    n = 96
    P = Plan(np.arange(n)*TAU/n, (0., 5.), 0.)
    full = P.polygon(pts)
    reach = lambda loop: np.hypot(*(loop-P.c).T)
    # Widest line of the shell: the outline without its kinks, swelling over the stream side.
    swell = around(SWELL, n)
    wide = P.c+P.dirs*(smooth(reach(full), 4)+swell)[:, None]
    # The membrane is a clean ellipse, 126 by 103 m, its long axis 8 degrees off north.
    axis = math.radians(8)
    along, across = np.array([math.sin(axis), -math.cos(axis)]), np.array([math.cos(axis), math.sin(axis)])
    centre = np.array([-2., 13.])
    ring = []
    for d in P.dirs:
        e = np.linspace(0, TAU, 1441)
        p = centre+np.cos(e)[:, None]*63*along+np.sin(e)[:, None]*51.5*across-P.c
        ring.append(P.c+p[np.argmax(p@d/np.hypot(*p.T))])
    ring = np.array(ring)
    square = around(SQUARE, n)

    def surf(t):
        """t 0 at the widest line, 1 at the membrane ring."""
        a = np.asarray(t)*math.radians(83)
        c, s = np.cos(a)**square, np.sin(a)**square
        c0, s0 = math.cos(math.radians(83))**square, math.sin(math.radians(83))**square
        k = (c-c0)/(1-c0)
        return ring+(wide-ring)*k[:, None], WAIST+(RIM-WAIST)*s/s0
    scale = float(re.search(r'GOCHEOK_DOME_PLINTH_SCALE = ([\d.]+)', src).group(1))
    return dict(P=P, full=full, wall=np.array(pts)*scale, wide=wide, ring=ring, surf=surf,
                lines=[around(k, n) for k in STEPS], centre=centre, along=along, across=across)


# Read from the satellite view by projecting the shell with its lean, .68 m east and .13 m north per metre of height.
WAIST, RIM = 26.5, 58.
SWELL = [(0, 7), (25, 8), (45, 6), (65, 2), (90, 0), (135, 0), (180, 0), (225, 1), (270, 4), (300, 8), (325, 10), (345, 9)]
SQUARE = [(0, .8), (90, .9), (180, .95), (270, .9)]
# The three overlapping edges of the skin, as degrees and distance from the widest line (0) to the membrane (1).
STEPS = [[(0, .16), (25, .16), (48, .28), (71, .43), (90, .55), (105, .5), (116, .44), (128, .32), (150, .18), (180, .13), (205, .18),
          (225, .3), (244, .41), (259, .47), (270, .48), (285, .45), (304, .42), (315, .39), (335, .26)],
         [(0, .38), (25, .4), (48, .54), (71, .66), (90, .74), (112, .66), (135, .44), (155, .3), (180, .27), (200, .32),
          (221, .46), (236, .62), (248, .67), (270, .70), (289, .69), (311, .62), (322, .58), (338, .47)],
         [(0, .75), (11, .74), (26, .76), (45, .84), (60, .89), (90, .9), (115, .82), (135, .68), (146, .56), (161, .45), (172, .4), (184, .4),
          (195, .48), (210, .62), (229, .81), (244, .87), (266, .9), (292, .9), (307, .88), (326, .85), (341, .82)]]
# How far each edge stands out, m, and where it carries a white strip.
PROUD = [[(0, .3), (60, .7), (100, 1.), (130, .7), (170, .3), (225, .6), (270, 1.1), (315, .9), (340, .4)],
         [(0, .6), (45, .3), (90, .3), (180, .3), (221, .9), (270, .9), (311, 1.), (338, 1.)],
         [(0, 1.), (45, .9), (80, .4), (120, .5), (160, 1.), (215, 1.), (270, .8), (300, .5), (326, .9)]]
STRIP = [[(244, 315)], [(219, 250), (312, 342)], [(132, 232), (326, 412)]]


def drape(m, rows, region, vs, width=24, shade=1., colour=None):
    """Closed bands through rows of (points, normals) with shading that stays smooth across the rows."""
    n = len(rows[0][0])
    outer = rows[0][0]
    along = np.r_[0, np.cumsum(np.linalg.norm(np.roll(outer, -1, 0)-outer, axis=1))]
    along *= max(1, round(along[-1]/width))/along[-1]
    for (p, a), (q, b), v0, v1 in zip(rows, rows[1:], vs, vs[1:]):
        for i in range(n):
            k = (i+1) % n
            u0, u1 = along[i], along[i+1]
            cuts = [u0]+list(range(math.ceil(u0+1e-6), math.ceil(u1-1e-6)))+[u1]
            for c, d in zip(cuts, cuts[1:]):
                f, g, base = (c-u0)/(u1-u0), (d-u0)/(u1-u0), math.floor((c+d)/2)
                quad = [mix(p[i], p[k], g), mix(p[i], p[k], f), mix(q[i], q[k], f), mix(q[i], q[k], g)]
                nn = [mix(a[i], a[k], g), mix(a[i], a[k], f), mix(b[i], b[k], f), mix(b[i], b[k], g)]
                m.face(quad, colour(i) if colour else region, [(d-base, v0), (c-base, v0), (c-base, v1), (d-base, v1)],
                       [x/np.linalg.norm(x) for x in nn], shade)


def gocheok_letters(m, shell):
    """Original centreline lettering in local design units. The Gyeongin-ro face looks north."""
    # Each stroke has a lit face and recessed, dark returns. Rounded bowls are
    # sampled here so that the sign stays legible without a larger texture.
    oval = [(4+3.2*math.cos(t), 5+4.1*math.sin(t)) for t in np.arange(17)*math.pi/8]
    c = oval[2:-2]
    glyphs = {
        'G': [c+[(7.2, 3.6), (7.2, 4.8), (4.4, 4.8)]],
        'O': [oval],
        'C': [c],
        'H': [[(1, 0), (1, 10)], [(7, 0), (7, 10)], [(1.85, 5), (6.15, 5)]],
        'E': [[(7.4, .9), (1, .9), (1, 9.1), (7.4, 9.1)], [(1.85, 5), (6.5, 5)]],
        'K': [[(1, 0), (1, 10)], [(1.6, 4), (7.3, 9.55)], [(3.8, 5.65), (7.5, .45)]],
        'S': [[(7.1, 8), (5.8, 8.9), (4, 9.2), (2.2, 8.8), (1.1, 7.6), (1.1, 6.6),
               (2.2, 5.7), (5.8, 4.5), (7, 3.5), (7, 2.3), (5.8, 1.1), (4, .8), (2, 1.2), (.7, 2.35)]],
        'Y': [[(.7, 9.6), (4, 4.8), (7.3, 9.6)], [(4, 4.8), (4, 0)]],
        'D': [[(1, .9), (1, 9.1), (4, 9.1), (5.7, 8.6), (6.8, 7.2), (7.15, 5),
               (6.8, 2.8), (5.7, 1.4), (4, .9), (1, .9)]],
        'M': [[(1, 0), (1, 10)], [(7.5, 0), (7.5, 10)], [(1.45, 9.55), (4.25, 3.1), (7.05, 9.55)]],
        '고': [[(.8, 8.9), (8.5, 8.9), (8.5, 3.1)], [(4.4, 5.8), (4.4, 1.8)], [(0, 1.1), (10, 1.1)]],
        '척': [[(2.8, 10), (2.8, 9)], [(.3, 8.3), (5.5, 8.3)], [(2.8, 8), (2.8, 7.3), (2, 5.9), (.3, 4.9)],
               [(2.9, 7.2), (4, 5.95), (5.6, 5.2)], [(5.6, 6.9), (7.9, 6.9)], [(8.6, 10), (8.6, 4.2)],
               [(1.6, 3.1), (8.6, 3.1), (8.6, 0)]],
        '스': [[(5, 9.7), (5, 8), (4, 5.8), (2.5, 4.4), (.65, 3.5)],
               [(5, 7.7), (6.2, 5.65), (7.7, 4.25), (9.35, 3.5)], [(0, 1), (10, 1)]],
        '카': [[(.3, 8.8), (5, 8.8), (4.7, 5.8), (3.3, 3), (.5, 1.1)], [(.3, 5.7), (4.3, 5.7)],
               [(7.6, 10), (7.6, 0)], [(8.3, 5.6), (10, 5.6)]],
        '이': [[(3.1+2.45*math.cos(t), 5.35+3.65*math.sin(t)) for t in np.arange(17)*math.pi/8],
               [(8.7, 10), (8.7, 0)]],
        '돔': [[(8.6, 9.35), (1.4, 9.35), (1.4, 6.9), (8.6, 6.9)], [(5, 6.3), (5, 5.5)],
               [(0, 4.95), (10, 4.95)], [(1.5, 3), (8.5, 3), (8.5, .65), (1.5, .65), (1.5, 3)]],
    }
    # Interpolate between the actual cladding rows, including the taper
    # above the maximum girth. A constant depth would bury the outer letters.
    face = [row[0][66:81] for row in shell]

    def stroke(path, half):
        closed = np.allclose(path[0], path[-1])
        d = np.diff(path, axis=0)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        normals = np.stack([-d[:, 1], d[:, 0]], 1)
        a = np.vstack((normals[-1 if closed else 0], normals))
        b = np.vstack((normals, normals[0 if closed else -1]))
        offset = (a+b)*half/np.maximum(1+(a*b).sum(1, keepdims=True), .42)

        def corner(p, depth):
            x = 6.5-p[0]
            y, z = np.array([(np.interp(x, r[:, 0], r[:, 1]), np.interp(x, r[:, 0], r[:, 2])) for r in face]).T
            return (x, p[1], np.interp(p[1], y, z)-depth)
        prev = None
        for mid, off in zip(path, offset):
            row = [corner(mid+off*side, depth) for side, depth in ((-1, -.09), (-1, .27), (1, .27), (1, -.09))]
            if prev is None:
                if not closed:
                    m.face(row[::-1], 'return')
            else:
                for j, mat in enumerate(('return', 'letter', 'return')):
                    m.face([prev[j], row[j], row[j+1], prev[j+1]], mat)
            prev = row
        if not closed:
            m.face(row, 'return')

    for text, y, scale, pitch, half in [('GOCHEOK SKY DOME', 26.5, .327, 9.7, .85),
                                        ('고척스카이돔', 23.05, .227, 12.8, .62)]:
        run = [pitch if char != ' ' else 4.8 for char in text]
        x = -sum(run)/2
        for char, advance in zip(text, run):
            for path in glyphs.get(char, []):
                stroke((np.array(path)+[x+.82, 0])*scale+[0, y], half*scale)
            x += advance


FRONT = range(70, 76)
DECK, DOOR, RISE = 7.7, .89, .177


def approach(full, dirs):
    """Same glass line, landing and sixteen tread edges for drawing and walking."""
    stairs, bottom = full-2.72*dirs, full+2.96*dirs
    return full-6.6*dirs, [mix(stairs, bottom, i/15) for i in range(16)]


def gocheok_walls():
    shell = gocheok_shell()
    dirs = shell['P'].dirs
    glass, edges = approach(shell['full'], dirs)
    span = slice(FRONT.start, FRONT.stop+1)
    doors = (glass+DOOR*dirs)[span]
    lo, hi = FRONT.start, FRONT.stop
    # The roof spans the whole outline. Only the lower wall steps back at the doors.
    wall = shell['wall']
    ground = np.vstack((wall[0], edges[-1][lo], doors, edges[-1][hi], wall[3:]))
    def points(loop):
        return np.round(loop, 3).tolist()
    coll = [dict(pts=points(ground), h=19), dict(pts=points(wall), low=19)]
    for i in range(lo+1, hi):
        a, b = edges[0][i], edges[-1][i]
        w = np.array([.06, 0])
        coll.append(dict(pts=points([a-w, a+w, b+w, b-w]), h=DECK+.98))
    plat = []
    inner = doors
    for j, edge in enumerate(edges):
        outer = edge[span]
        plat.append(dict(pts=points(np.vstack((inner, outer[::-1]))), h=round(DECK-max(0, j-1)*RISE, 3)))
        inner = outer
    return dict(coll=coll, plat=plat)


def gocheok_concourse(m, full, lip, eave, dirs):
    """Raised spectator deck. The game's north road is ~5.4 m above the pivot,
    the stream-side path about 1 m. Keep the stairs inside the 1.03 collision outline.
    """
    n = len(full)
    deck = DECK
    rim = full*1.018
    glass, edges = approach(full, dirs)
    top = glass+1.9*dirs
    # The main flight spans six bays, with a landing at each set of doors.
    # Lower doors are set behind the edge of the projecting concrete apron.
    front = FRONT
    side = range(82, 86)
    gates = set(front) | set(side) | set(range(23, 26)) | set(range(34, 37))
    sweep(m, [(full, -9), (full, 1.85)], 'wall', 'out', 24)
    sweep(m, [(full, 1.85), (full, deck-.86)], 'arcade', 'out', 18, skip=front)
    sweep(m, [(full, deck-.86), (rim, deck-.86)], 'soffit', 'down', 12, (0, .24), skip=front)
    sweep(m, [(rim, deck-.86), (rim, deck)], 'wall', 'out', 24, (0, .11), shade=.86, skip=front)
    sweep(m, [(glass, deck), (rim, deck)], 'paving', 'up', 12, (0, .7), shade=(.54, 1), skip=front)
    sweep(m, [(glass, deck), (top, eave+.48)], 'glass', 'out', 24, shade=(.9, .72))
    sweep(m, [(top, eave+.48), (lip, eave)], 'soffit', 'down', 12, shade=(.5, .88))
    sweep(m, [(lip, eave), (lip+.13*dirs, eave+.38)], 'edge', 'out', 650)

    def pt(q, y):
        return (q[0], y, q[1])

    def bar(a, y, b, h, radius, material='steel', sides=4):
        m.rod(pt(a, y), pt(b, h), radius, material, sides=sides)

    for i in range(n):
        k = (i+1) % n
        # Actual structure is exposed through a scalloped strip of blue-green glazing.
        # The piers and the diagonal stays meet the inner edge of the fascia.
        d = dirs[i]
        a, b = glass[i]+1.65*d, lip[i]-.8*d
        bar(a, deck, b, eave[i]+.16, .29, 'steel')
        if i in (69, 70, 76, 77):
            # Hang the banners clear of the wind braces, below the eave.
            axis = lip[k]-lip[i-1]
            tangent = axis/np.linalg.norm(axis)
            c = lip[i]+.56*d
            high = eave[i]-.62
            a1, b1 = c+1.34*tangent, c-1.34*tangent
            m.wall(a1, b1, high-8.1, high, 'banner'+str(i % 2))
            for y in (high-8.1, high):
                bar(a1, y, b1, y, .06, 'steel', sides=3)
            for q in (a1, b1):
                bar(q, high, q-d*1.12, high+.92, .035, 'trim', sides=3)
        if i % 2 == 0 and i not in (72, 74):
            for j in ((i-1) % n, k):
                bar(a, deck+.28, lip[j]-2.0*dirs[j], eave[j]+.12, .155, 'steel', sides=3)
        if i not in front and (i-1) % n not in front:
            bar(full[i]+.35*d, -1, rim[i]-.31*d, deck-.76, .47, 'stone')
        if i in gates:
            # Deep dark reveals between the bright jambs. Short canopy with a
            # narrow soffit light, leaving the angled braces visible above it.
            a, b = glass[k]+DOOR*dirs[k], glass[i]+DOOR*d
            m.wall(a, b, deck, deck+3., 'door')
            bar(a, deck, a, deck+3.35, .16, 'steel')
            p, q = a+1.35*dirs[k], b+1.35*d
            if i in front:
                # Recessed horizontal mullions and narrow glass fins across the foyer.
                for y in (deck+4.0, deck+7.55, deck+10.5):
                    bar(glass[i]+1.94*d, y, glass[k]+1.94*dirs[k], y, .11, 'trim')
                for t in np.arange(1, 9)/9:
                    bar(mix(p, q, t)-.12*d, deck+3.43, mix(lip[k], lip[i], t)-2.9*d,
                        mix(eave[k], eave[i], t)+.26, .095, 'fin', sides=3)
            m.wall(p, q, deck+3., deck+3.44, 'trim')
            m.wall(p+.012*dirs[k], q+.012*d, deck+3.02, deck+3.10, 'lamp')
            m.flat([glass[k], glass[i], q, p], deck+3.44, 'steel')
            m.flat([glass[k], glass[i], q, p], deck+3., 'soffit', up=False)
        if i in front:
            continue
        # A continuous steel handrail runs above the louvred parapet.
        a, b = rim[k], rim[i]
        m.wall(a, b, deck-.01, deck+.74, 'screen', v=(0, .19))
        bar(a, deck+1.19, b, deck+1.19, .068, sides=3)
        bar(a, deck+.71, a, deck+1.19, .063, sides=3)
        if i not in gates and eave[i] > 12.9:
            # Narrow vertical aluminium fins on the curved curtain wall.
            count = 9 if 62 <= i <= 83 else 3
            for t in np.arange(count)/count:
                c = mix(a, b, t)
                u = mix(lip[k], lip[i], t)
                h = mix(eave[k], eave[i], t)
                bar(c, deck+.32, u, h+.1, .214, 'fin', sides=3)

    # Below the broad front doors the last treads disappear into the sloping pavement.
    # The arcade stops either side of the flight so it cannot clip through a riser.
    stairs, bottom = edges[0], edges[-1]
    for i in front:
        k = i+1
        m.flat([glass[k], glass[i], stairs[i], stairs[k]], deck, 'paving', shade=(.5, .5, 1, 1))
        for j, (inner, outer) in enumerate(zip(edges, edges[1:])):
            a, b = inner[k], inner[i]
            c, d = outer[k], outer[i]
            y = deck-j*RISE
            m.flat([a, b, d, c], y, 'step', [(0, 0), (.6, 0), (.6, .08), (0, .08)], shade=(.77, .77, 1, 1))
            m.wall(c, d, y-(.178 if j < 14 else 2.5), y, 'step', u=(0, .60), v=(.1, .14), shade=.76)
    for i in range(front.start, front.stop+1):
        a, b = stairs[i], bottom[i]
        bar(a, deck+.98, b, deck-1.51, .066, 'steel')
        for t in (0, .45, .92):
            q = mix(a, b, t)
            bar(q, deck-2.5*t-.14, q, deck-2.5*t+.98, .063)
        if i in (front.start, front.stop):
            side_dir = np.array([dirs[i, 1], -dirs[i, 0]])
            for j in range(3):
                c, d = mix(a, b, j/3), mix(a, b, (j+1)/3)
                frame = lambda u, v: c+side_dir*u+dirs[i]*v
                m.box(frame, .02, .96, .57, 3., deck+.32-j*.88, 1.94, 'stone')


def gocheok(m):
    G = gocheok_shell()
    P, full, surf = G['P'], G['full'], G['surf']
    n = P.n

    def xyz(t, off=0.):
        flat, y = surf(t)
        p = np.stack([flat[:, 0], y, flat[:, 1]], 1)
        up, y1 = surf(np.minimum(t+.01, 1.01))
        q = np.stack([up[:, 0], y1, up[:, 1]], 1)-p
        side = np.roll(p, -1, 0)-np.roll(p, 1, 0)
        nn = np.cross(q, side)
        nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        nn *= np.sign((nn*(p-[P.c[0], 0, P.c[1]])).sum(1))[:, None]
        return p+nn*np.asarray(off).reshape(-1, 1), nn

    # The underside rises to expose the tall lobby on Gyeongin-ro and
    # sweeps down over the smaller river-side bays and the south service end.
    wide = G['wide']
    eave = around([(0, 14), (35, 12.5), (75, 12), (102, 14), (139, 12.3), (165, 11.8),
                   (205, 12.4), (229, 14.2), (252, 19), (274, 20.25), (294, 19.3),
                   (315, 16.5), (332, 13.7)], n)
    lip = wide-P.dirs*(.034*(WAIST-eave)**2+.35)[:, None]
    gocheok_concourse(m, full, lip, eave, P.dirs)
    out = np.column_stack([P.dirs[:, 0], np.zeros(n), P.dirs[:, 1]])
    lines3 = G['lines']
    proud = [around(k, n) for k in PROUD]
    zero = np.zeros(n)
    p0, n0 = xyz(zero)
    low = []
    # Continuous curvature and a narrower seam shadow keep the skin silver
    # even in grazing light. Normals follow the varying spring line.
    for f in (0., .36, .68):
        y = mix(eave+.38, WAIST, f)
        flat = mix(lip+.13*P.dirs, wide, 1-(1-f)**2)
        q = np.column_stack((flat[:, 0], y, flat[:, 1]))
        slope = 2*np.linalg.norm(wide-flat, axis=1)/(WAIST-y)
        nn = n0*[1, 0, 1]-np.column_stack([zero, slope, zero])
        low.append((q, nn/np.linalg.norm(nn, axis=1, keepdims=True)))
    shell = low+[(p0, n0), xyz(lines3[0]*.47), xyz(lines3[0])]
    gocheok_letters(m, shell)
    drape(m, shell, 'skin', (0, .16, .30, .44, .70, .98))
    for j, (t, e) in enumerate(zip(lines3, proud)):
        base, top = xyz(t), xyz(np.minimum(t+.004, 1), e)
        lit = lambda i, j=j: 'edge' if any(a <= x <= b for a, b in STRIP[j] for x in (i*360/n, i*360/n+360)) else 'roof'
        edge = [(base[0], base[1]*.2+out), (top[0], base[1]*.2+out)]
        drape(m, edge, 'roof', (.02, .05), colour=lit, shade=.86)
        stop = lines3[j+1] if j < 2 else np.ones(n)
        drape(m, [top, xyz(t+(stop-t)*.3, e*.62), xyz(t+(stop-t)*.65, e*.25), xyz(stop)], 'roof', (.03, .28, .6, .95), shade=(1., .985, .965)[j])
    # The membrane stands on a kerb and folds into strips that run across the oval.
    ring, c0 = G['ring'], G['centre']
    big = lambda k: c0+(ring-c0)*k
    sweep(m, [(big(1.004), RIM-.3), (big(.996), 60.9)], 'roof', 'out', 24, (0, .06), shade=(.55, .78))
    sweep(m, [(big(.996), 60.9), (big(.972), 60.95)], 'steel', 'up', 8)
    for i in range(0, n, 3):
        a, b = big(1.012)[i], big(.99)[i]
        m.rod((a[0], 60.4, a[1]), (b[0], 61.3, b[1]), .3, 'dark', sides=3)
    A, B, folds = 62.4, 50.9, 17
    us = np.array([-1, -.95, -.72, -.36, 0, .36, .72, .95, 1])
    pitch = 2*A/folds

    def point(s, u, ridge):
        w = B*math.sqrt(max(0., 1-(s/A)**2))
        rho = math.hypot(s/A, u*w/B)
        q = c0+G['along']*s+G['across']*u*w
        return np.array([q[0], 60.7+5.69*(1-rho**2.2)+ridge*1.2*min(1., (1-rho)*9), q[1]])
    cells = []
    for f in range(folds):
        s0 = -A+f*pitch
        cells += [(s0, 0, 1.), (s0+pitch*.56, 1, 1.)]
    cells.append((A, 0, 1.))
    # The two ends of the oval curve quickly: an extra line there keeps the edge under the kerb.
    fine = []
    for (s0, r0, _), (s1, r1, _) in zip(cells, cells[1:]):
        parts = 4 if min(abs(s0), abs(s1)) > A-pitch*1.1 else 1
        fine += [(mix(s0, s1, k/parts), mix(r0, r1, k/parts), r1 > r0) for k in range(parts)]
    fine.append((A, 0, True))
    for (s0, r0, rise), (s1, r1, _) in zip(fine, fine[1:]):
        for u0, u1 in zip(us, us[1:]):
            q = np.array([point(s0, u0, r0), point(s1, u0, r1), point(s1, u1, r1), point(s0, u1, r0)])
            nn = np.cross(q[2]-q[0], q[3]-q[1])
            v = [(.02, .1+.4*(u0+1)), (.24, .1+.4*(u0+1)), (.24, .1+.4*(u1+1)), (.02, .1+.4*(u1+1))]
            if nn[1] < 0:
                q, v = q[::-1], v[::-1]
            tone = (1., 1., 1.) if rise else (.80, .765, .70)
            if np.linalg.norm(q[0]-q[1]) < 1e-3 or np.linalg.norm(q[2]-q[3]) < 1e-3:
                keep = [k for k in range(4) if np.linalg.norm(q[k]-q[k-1]) > 1e-3]
                q, v = q[keep], [v[k] for k in keep]
            if len(q) > 2:
                m.face(q, 'fabric', v, shade=[tone]*len(q))


def kspo(m):
    n = 64
    P = Plan(np.arange(n)*TAU/n, (0., 0.), 0.)
    R = lambda r: P.ellipse(r, r)
    sweep(m, [(R(68.5), -3.4), (R(68.5), 2.6)], 'wall', 'out', 24, (0, .75))
    sweep(m, [(R(64), 2.6), (R(68.5), 2.6)], 'paving', 'up', 12, (0, .4), shade=(.8, 1))
    sweep(m, [(R(64), 2.6), (R(63.2), 5.2)], 'wall', 'out', 24, (0, .33))
    sweep(m, [(R(59.6), 5.2), (R(63.2), 5.2)], 'paving', 'up', 12, (0, .3), shade=(.55, .95))
    sweep(m, [(R(59.6), 5.2), (R(59.6), 11.4)], 'glass', 'out', 24, (0, .655), shade=(1, .6))
    sweep(m, [(R(59.6), 11.4), (R(64.2), 11.1)], 'soffit', 'down', 12, shade=(.6, 1))
    sweep(m, [(R(64.2), 11.1), (R(64.4), 12.2), (R(63.2), 13.9)], 'steel', 'out', 8, (0, .4, 1))
    sweep(m, [(R(64.24), 11.12), (R(64.30), 11.4)], 'lamp', 'out', 8)
    # Fabric over ridge cables, pulled down between them, in four hoops that step like a cable dome.
    fold = np.tile([1., -1.], n//2)
    hoops = [(62.6, 13.9), (47.2, 19.8), (32., 24.6), (17.6, 28.2), (8.5, 29.9)]
    for j, ((r0, y0), (r1, y1)) in enumerate(zip(hoops, hoops[1:])):
        a0, a1 = (.15 if j == 0 else .7), (.7 if j < 3 else .15)
        y0 += .45 if j else 0
        sweep(m, [(R(r0), y0+fold*a0), (R((r0+r1)/2), (y0+y1)/2+.55+fold*1.), (R(r1), y1+fold*a1)], 'fabric', 'up', 12,
              (.33*j, .33*j+.16, .33*j+.32) if j < 3 else (0, .1, .2), shade=1.)
        if j:
            sweep(m, [(R(r0+.35), y0-.55+fold*a0), (R(r0), y0+.05+fold*a0)], 'steel', 'out', 8)
        for i in range(0, n, 2):
            p = [(R(r)[i], y) for r, y in [(r0, y0+a0), ((r0+r1)/2, (y0+y1)/2+1.55), (r1, y1+a1)]]
            for (q, h), (w, k) in zip(p, p[1:]):
                m.rod((q[0], h+.08, q[1]), (w[0], k+.08, w[1]), .13, 'steel')
    sweep(m, [(R(8.6), 29.6), (R(8.6), 31.)], 'glass', 'out', 24, (.02, .2))
    sweep(m, [(R(9.), 31.), (R(5.), 31.6), (R(.1), 31.8)], 'fabric', 'up', 12, (0, .1, .2))
    for i in range(24):
        t = TAU*(i+.5)/24
        p = lambda r, y, d=0.: (r*math.cos(t+d), y, r*math.sin(t+d))
        m.rod(p(65.6, 2.5), p(65.6, 3.4), .85, 'wall', sides=8, v=(0, .1))
        for s in (-.115, .115):
            m.rod(p(65.5, 3.2), p(64.0, 11.6, s), .24, 'steel', sides=8)
    # Eight flights up the plinth.
    for k in range(8):
        a = TAU*k/8
        d = np.array([math.cos(a), math.sin(a)])
        s = np.array([-d[1], d[0]])
        hw = 7.2 if k % 2 == 0 else 4.8
        at = lambda u, v: (s[0]*-u+d[0]*v, s[1]*-u+d[1]*v)
        steps = 24
        for j in range(steps):
            y1 = 2.6-(j+1)*.19
            v0 = 68.0+j*.42 if j else 67.6
            m.box(at, 0, 68.2+j*.42+.21, 2*hw, y1-.19, y1, .42, 'step', sides='s', u=(0, 1), v=(0, .06), shade=1. if j % 2 else .97)
        for sg in (-1, 1):
            for j in range(4):
                m.box(at, sg*(hw+.35), 68.4+2.52*(j+.5), .7, -4, 2.8-j*1.14, 2.56, 'wall', u=(0, .1), v=(0, .8))


if __name__ == '__main__':
    if '--walls' in sys.argv:
        import json
        print(json.dumps(gocheok_walls()))
        sys.exit()
    key = next(a for a in sys.argv[1:] if a in ('gocheok-dome', 'kspo-dome'))
    out = next((Path(a).resolve() for a in sys.argv[1:] if a.endswith('.glb')), ROOT/'public/models/heroes'/(key+'.glb'))
    model = Model(paint(key == 'gocheok-dome'))
    (gocheok if key == 'gocheok-dome' else kspo)(model)
    export(model, out, key.replace('-', '_'))

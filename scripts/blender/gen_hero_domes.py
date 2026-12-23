"""Gocheok Sky Dome and KSPO Dome (Olympic Gymnastics Arena). One mesh, one material each.

python scripts/blender/gen_hero_domes.py gocheok-dome|kspo-dome [out.glb]   (Blender 4.2+ as a module)

Plan: the mapped outline in src/districts.js for Gocheok with its white roof field from OpenStreetMap way
842076947, and way 75956855 for the KSPO Dome (ODbL). Heights follow GOCHEOK_SPEC and
KSPO_DOME_SPEC in landmarks-meta.json, 67.5 m being the published height of Gocheok.
Panel joints, glazing, folds of the fabric, steps and night light are estimates. No lettering or logos.
Gocheok: the membrane oval, the three overlapping edges of the skin, the white strips and the swell of the shell
were fitted by eye to a satellite view that leans 34 degrees. The curve of the section and the doors are estimates.
"""
import json
import math
import re
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_stadiums import Plan, concrete, fan, lines, mix, sweep
from hero_pbr import ROOT, Atlas, Model, export, noise, rgb

TAU = math.tau
rng = np.random.default_rng(2015)
FIELD = [(-35, -27), (-43, -16), (-48, -4), (-51, 7), (-52, 17), (-53, 26), (-50, 40), (-48, 48), (-43, 56), (-37, 64), (-29, 71),
         (-21, 76), (-11, 78), (-3, 78), (6, 78), (15, 74), (25, 68), (31, 62), (38, 53), (44, 42), (48, 31), (49, 18), (49, 3),
         (48, -6), (43, -22), (37, -30), (29, -39), (20, -45), (8, -46), (-4, -47), (-18, -42), (-27, -34)]


def paint(gocheok):
    a = Atlas(1024, 1024, 4)
    # Metal skin: folded panels 1.5 m wide in staggered lengths, each a slightly different silver.
    r = concrete(a.region('skin', 0, 0, 512, 512, (24., 30.)), '#c3c8cb', .006, .10, 10)
    r.rough[:], r.metal[:] = .42, .35
    for i in range(16):
        y = -rng.uniform(0, 4)
        while y < 30:
            h = rng.uniform(3.5, 7.5)
            cut = r.rect(i*1.5, max(y, 0), i*1.5+1.5, min(y+h, 30))
            r.color[cut] *= 1+rng.normal(0, .045)
            r.color[r.rect(i*1.5, max(y, 0), i*1.5+1.5, max(y, 0)+.05)] *= .72
            y += h
    q = (r.X % 1.5)/1.5
    r.height[:] += .16*np.abs(q-.5)*2
    r.color[q < .07] *= .62
    r.light(.14+.55*np.exp(-r.Y/7), '#9cc8ff')
    # Standing seam roof.
    r = concrete(a.region('roof', 512, 0, 256, 512, (24., 48.)), '#bfc5c8', .006, .10, 5)
    r.rough[:], r.metal[:] = .5, .3
    lines(r, 'x', 1.5, .80, .06, .05)
    lines(r, 'y', 8., .82, .08, .03)
    r.light(np.full(r.X.shape, .07), '#bcd8ff')
    # White fabric, seams between strips, brighter at night because light comes through.
    r = concrete(a.region('fabric', 768, 0, 256, 512, (12., 48.)), '#eceeec', .005, .07, 6)
    r.rough[:] = .6
    lines(r, 'x', 3., .90, .06, .02)
    lines(r, 'y', 12., .86, .10, .02)
    r.light(np.full(r.X.shape, .20 if gocheok else .34), '#dfeaff')
    # Lobby glazing, three storeys.
    r = a.region('glass', 0, 512, 512, 224, (24., 10.)).fill('#2f3d45', .09)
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
    r = concrete(a.region('steel', 768, 640, 64, 64, (2., 2.)), '#dfe3e4', .008, .10)
    r.rough[:] = .4
    r.light(np.full(r.X.shape, .42), '#e6f0ff')
    r = concrete(a.region('soffit', 832, 640, 192, 64, (12., 4.)), '#b7bab9', .008, .08)
    lines(r, 'x', 1.5, .72, .06)
    r.light(np.full(r.X.shape, .55), '#fff0d8')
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
    return dict(P=P, full=full, wide=wide, ring=ring, surf=surf, lines=[around(k, n) for k in STEPS], centre=centre, along=along, across=across)


# Read from the satellite view by projecting the shell with its lean, .68 m east and .13 m north per metre of height.
WAIST, RIM = 24., 58.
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


def gocheok(m):
    G = gocheok_shell()
    P, full, surf = G['P'], G['full'], G['surf']
    n = P.n
    at = lambda k: mix(P.c, full, k)
    g = 1.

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

    # Plinth and deck with a railing, lobby glass with fins.
    sweep(m, [(full, -9), (full, -1)], 'wall', 'out', 24)
    sweep(m, [(full, -1), (full, g)], 'wall', 'out', 24, (0, .25))
    sweep(m, [(at(.93), g), (full, g)], 'paving', 'up', 12, (0, .45), shade=(.6, 1))
    sweep(m, [(at(.94), g), (at(.945), 11.)], 'glass', 'out', 24, shade=(1, .55))
    doors = {23: 8., 36: 6., 70: 7., 84: 12.}  # half width; walk from the south, south-west deck, main road, stream plaza
    near = lambda i, more=0: any(min((i-k) % n, (k-i) % n)*TAU/n*95 < w+more for k, w in doors.items())
    out = [np.r_[d[0], 0, d[1]] for d in P.dirs]
    for i in range(n):
        if near(i, -1):
            continue
        a, b = at(.957)[i], at(.948)[i]
        m.rod((a[0], g, a[1]), (b[0], 10.6, b[1]), .16, 'steel', shade=.8)
    rail = at(.992)
    for i in range(n):
        k = (i+1) % n
        a, b = rail[i], rail[k]
        if near(i, 1) or near(k, 1):
            continue
        for h, r in ((g+1.08, .06), (g+.6, .03)):
            m.rod((a[0], h, a[1]), (b[0], h, b[1]), r, 'steel', sides=3, shade=.75)
        m.rod((a[0], g, a[1]), (a[0], g+1.08, a[1]), .05, 'steel', sides=3, shade=.7)
    # The skin overhangs the lobby, leans out to its widest line and closes over in one curve.
    wide = G['wide']
    lip = mix(at(.975), wide, .35)
    sweep(m, [(at(.94), 11.), (lip, 10.2)], 'soffit', 'down', 12, (0, 1), shade=(.6, .95))
    sweep(m, [(lip, 10.2), (mix(lip, wide, .04), 10.8)], 'lamp', 'out', 8)
    lines3 = G['lines']
    proud = [around(k, n) for k in PROUD]
    zero = np.zeros(n)
    p0, n0 = xyz(zero)
    low = []
    for f, y in ((.04, 10.8), (.55, 15.5), (.88, 19.8)):
        flat = mix(lip, wide, f)
        q = np.stack([flat[:, 0], np.full(n, y), flat[:, 1]], 1)
        nn = n0*[1, 0, 1]+[0, -.42*(WAIST-y)/(WAIST-10.8), 0]
        low.append((q, nn/np.linalg.norm(nn, axis=1, keepdims=True)))
    drape(m, low+[(p0, n0), xyz(lines3[0]*.55), xyz(lines3[0])], 'skin', (0, .16, .30, .44, .70, .98))
    for j, (t, e) in enumerate(zip(lines3, proud)):
        base, top = xyz(t), xyz(np.minimum(t+.004, 1), e)
        lit = lambda i, j=j: 'steel' if any(a <= x <= b for a, b in STRIP[j] for x in (i*360/n, i*360/n+360)) else 'roof'
        edge = [(base[0], base[1]*.2+np.array(out)), (top[0], base[1]*.2+np.array(out))]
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
        return np.array([q[0], 60.7+5.6*(1-rho**2.2)+ridge*1.2*min(1., (1-rho)*9), q[1]])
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
    # Entrances: steps up the plinth, a recessed dark front with door frames, and a canopy.
    for i, hw in doors.items():
        d = P.dirs[i]
        s = np.array([-d[1], d[0]])
        c = full[i]
        depth = np.linalg.norm(full[i]-at(.945)[i])
        frame = lambda u, v, c=c, d=d, s=s: (c[0]-s[0]*u+d[0]*v, c[1]-s[1]*u+d[1]*v)
        for j in range(5):
            v0, v1 = (-1.1 if j == 0 else .36*j-.02), .36*(j+1)
            m.box(frame, 0, (v0+v1)/2, 2*hw, g+.01-.2*j-(.2 if j < 4 else 1.8), g+.01-.2*j, v1-v0, 'step', sides='s', v=(0, .06), shade=1. if j % 2 else .95)
        for sg in (-1, 1):
            m.box(frame, sg*(hw+.2), 0.6, .4, -1.6, g+.35, 2.6, 'wall', u=(0, .1), v=(0, .4))
        f0 = -depth
        m.box(frame, 0, f0+.9, 2*hw-1, g, 4.5, 1.8, 'dark', sides='sew', top=False)
        lamps = int(hw//1.5)*2
        for k in range(lamps+1):
            u = -hw+.7+(2*hw-1.4)*k/lamps
            m.box(frame, u, f0+1.85, .14, g, 4.5, .12, 'steel', sides='sew', top=False)
            if k < lamps:
                w = (2*hw-1.4)/lamps
                m.box(frame, u+w/2, f0+1.83, w-.3, g, 3.4, .04, 'glass', sides='s', top=False, u=(.13, .24), v=(0, .24))
        m.box(frame, 0, f0+1.86, 2*hw-1, 3.45, 3.7, .16, 'steel', sides='s', top=False)
        m.box(frame, 0, f0+1.0+depth*.45, 2*hw+1.6, 4.5, 5.05, 2.+depth*.9, 'steel', bottom=True, u=(0, .9))
        for u in np.linspace(-hw, hw, 4 if hw < 10 else 6):
            x, z = frame(-u, -.7)
            m.rod((x, g, z), (x, 4.5, z), .17, 'steel', sides=6)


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
    key = next(a for a in sys.argv[1:] if a in ('gocheok-dome', 'kspo-dome'))
    out = next((Path(a).resolve() for a in sys.argv[1:] if a.endswith('.glb')), ROOT/'public/models/heroes'/(key+'.glb'))
    model = Model(paint(key == 'gocheok-dome'))
    (gocheok if key == 'gocheok-dome' else kspo)(model)
    export(model, out, key.replace('-', '_'))

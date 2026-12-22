"""Gocheok Sky Dome and KSPO Dome (Olympic Gymnastics Arena). One mesh, one material each.

python scripts/blender/gen_hero_domes.py gocheok-dome|kspo-dome [out.glb]   (Blender 4.2+ as a module)

Plan: the mapped outline in src/districts.js for Gocheok with its white roof field from OpenStreetMap way
842076947, and way 75956855 for the KSPO Dome (ODbL). Heights follow GOCHEOK_SPEC and
KSPO_DOME_SPEC in landmarks-meta.json, 67.5 m being the published height of Gocheok.
Panel joints, glazing, folds of the fabric, steps and night light are estimates. No lettering or logos.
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


def gocheok(m):
    spec = json.loads((ROOT/'public/data/landmarks-meta.json').read_text())['specs']['GOCHEOK_SPEC']
    src = (ROOT/'src/districts.js').read_text()
    src = src[src.index('GOCHEOK_DOME_FOOTPRINT'):]
    outline = [(37.49+float(a), 126.86+float(b)) for a, b in re.findall(r'\[(0\.\d+), (0\.\d+)\]', src[:src.index('.map(')])]
    pts = [((lo-126.867048)*88237.38, -(la-37.498196)*110950) for la, lo in outline]
    P = Plan(np.arange(96)*TAU/96, (0., 5.), 0.)
    full, field = P.polygon(pts), P.polygon(FIELD)
    at = lambda k: mix(P.c, full, k)
    g = 1.
    sweep(m, [(full, -9), (full, -1)], 'wall', 'out', 24)
    sweep(m, [(full, -1), (full, g)], 'wall', 'out', 24, (0, .25))
    sweep(m, [(at(.93), g), (full, g)], 'paving', 'up', 12, (0, .45), shade=(.6, 1))
    sweep(m, [(at(.94), g), (at(.945), 11.)], 'glass', 'out', 24, shade=(1, .55))
    # The skin overhangs the lobby, swells and closes over in one curve.
    sweep(m, [(at(.94), 11.), (at(.975), 10.2)], 'soffit', 'down', 12, (0, 1), shade=(.6, .95))
    sweep(m, [(at(.975), 10.2), (at(.977), 10.8)], 'lamp', 'out', 8)
    wall = [(.977, 10.8), (.985, 16.), (.988, 22.), (.982, 28.), (.965, 34.), (.935, 39.)]
    sweep(m, [(at(k), y) for k, y in wall], 'skin', 'out', 24, shade=(.92, 1, 1, 1, 1, 1))
    ring = mix(P.c, field, 1.)
    apex = np.array([-1., 15.9])
    edge = at(.935)
    # Flattening crown towards the white field and its shallow apex.
    roof = [(mix(ring, edge, k), 57.5-18.5*k**2.1) for k in (1., .82, .62, .42, .2, .03)]
    sweep(m, roof, 'roof', 'up', 24, shade=1.)
    sweep(m, [(mix(ring, edge, .03), 57.5), (ring, 58.0), (mix(ring, edge, -.03), 57.9)], 'steel', 'up', 8)
    crown = [(mix(apex, mix(ring, edge, -.03), k), 67.5-9.6*k**1.9) for k in (1., .8, .6, .4, .2, .02)]
    sweep(m, crown, 'fabric', 'up', 12, shade=1.)
    # Radial ribs on the fabric and the two pairs of gantries along the wall head.
    for i in range(0, 96, 6):
        for (a, y0), (b, y1) in zip(crown, crown[1:]):
            m.rod((a[i][0], y0+.15, a[i][1]), (b[i][0], y1+.15, b[i][1]), .22, 'steel')
    # Entrance canopies towards the station and the stream side.
    for i in (8, 40, 64, 88):
        d = P.dirs[i]
        s = np.array([-d[1], d[0]])
        c = mix(P.c, full, .965)[i]
        f = lambda u, v, c=c, d=d, s=s: (c[0]+s[0]*u+d[0]*v, c[1]+s[1]*u+d[1]*v)
        frame = lambda u, v, f=f: f(-u, v)
        m.box(frame, 0, 1.2, 15., 5.2, 5.8, 6., 'steel', bottom=True, u=(0, .9))
        for u in (-6.6, -2.2, 2.2, 6.6):
            x, z = f(u, 3.4)
            m.rod((x, g, z), (x, 5.2, z), .2, 'steel', sides=8)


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

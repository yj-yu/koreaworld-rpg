"""National Assembly Building, Seoul. One mesh, one material, night light in the emissive map.

python scripts/blender/gen_hero_assembly.py [out.glb]   (Blender 4.2+ as a module, or blender -b -P)

Plan: OpenStreetMap ways 270596342, 639632935 (roof), 608162749 (body), 608162297 (terrace),
608164568 to 608164591 (24 columns), 639626344 to 875733801 (stairs and ramps), ODbL.
Published: 122 by 81 m body, 24 octagonal granite columns 32.5 m high, dome base 64 m
(ko.wikipedia.org, 국회의사당). The heights of the terrace, storeys, cornice and dome are
estimates scaled from Seoul-National.Assembly-02.jpg on Wikimedia Commons, looked at only.
Night: cool white floodlight on columns and dome, colours and levels estimated.
"""
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_pbr import ROOT, Atlas, Model, export, noise, rgb

RY, CX, CZ = .6628, -3.9, -10.5            # front faces the avenue, 142 degrees
COS, SIN = math.cos(RY), math.sin(RY)
T, SOFFIT, ROOF = 5., 37.5, 43.2           # terrace, underside and top of the roof slab
BX, BZ, KX, KZ = 67.8, 47.2, 72.6, 51.3    # body and column lines, half sizes
EX, EZ = 77.8, 57.1                        # roof edge
# The roof lies sunk behind a broad stone rim, with a court cut in it on either side of the dome and
# four plant rooms. Places read by eye off a satellite picture, heights estimated from the shadows.
DECK, FX, FZ = 40.4, 73., 52.3             # sunk roof and its half sizes
C0, C1, CV, WELL = 34.5, 45., 18.6, 37.8   # courts: inner and outer line, half length, floor
PX, PZ = 135.6/51, 94.4/36                 # window pitch
STOREY, SILL, WIN = 5.3, 6., 3.15
rng = np.random.default_rng(1975)


def at(u, v):
    return CX+u*COS+v*SIN, CZ-u*SIN+v*COS


def granite(r, tone, grain=.05, stain=.12, joints=(), rough=.78):
    """Speckled flamed granite with rain marks running down and open joints (x, y pitches)."""
    r.fill(tone, rough)
    h, w = r.color.shape[:2]
    cloud = noise(rng, h, w, 90)-.5
    speck = rng.normal(0, 1, (h, w)).astype(np.float32)
    runs = noise(rng, h, w, 26, 3, (7, 1))-.5
    r.shade(1+grain*speck*.55+stain*(cloud+.9*runs))
    r.height += speck*.0006
    for pitch, axis in joints:
        q = (r.X if axis == 'x' else r.Y) % pitch
        px = r.px if axis == 'x' else r.py
        line = np.minimum(q, pitch-q) < .5/px+.008
        r.color[line] *= .66
        r.height[line] -= .012
    return r


def ashlar(r, tone, course, length, spread=.07):
    granite(r, tone)
    rows = int(math.ceil(r.size[1]/course))
    for j in range(rows):
        x = -length*(.5 if j % 2 else 0)
        while x < r.size[0]:
            k = 1+rng.normal(0, spread)
            cut = r.rect(max(x, 0), j*course, min(x+length, r.size[0]), min((j+1)*course, r.size[1]))
            r.color[cut] *= k
            r.paint(max(x, 0), j*course, min(x+.02, r.size[0]), (j+1)*course, height=-.01)
            r.color[r.rect(max(x, 0), j*course, max(x, 0)+.02, (j+1)*course)] *= .7
            x += length
        cut = r.rect(0, j*course, r.size[0], j*course+.02)
        r.color[cut] *= .68
        r.height[cut] = -.01


def paint():
    a = Atlas(1024, 1024, 4)
    # Column faces, full height. Drums about 2.1 m high, brighter light at both ends.
    r = granite(a.region('column', 0, 0, 160, 1024, (5.2, 32.)), '#d6d0c5', joints=[(2.13, 'y')])
    for i in range(4):
        r.shade(np.where((r.X//1.3).astype(int) == i, 1+rng.normal(0, .025), 1))
    for i in range(15):
        r.shade(np.where((r.Y//2.13).astype(int) == i, 1+rng.normal(0, .035), 1))
    r.shade(1-.16*np.exp(-r.Y/1.2)-.10*np.exp(-(32-r.Y)/2.))
    r.light(.30+.62*np.exp(-r.Y/9)+.42*np.exp(-(32-r.Y)/6), '#f1f5ff')
    # Piers between the windows, two storeys.
    r = granite(a.region('pier', 160, 0, 96, 512, (2.7, 10.6)), '#cbc4b8', joints=[(1.35, 'x')])
    for y in (0, 5.3):
        for d in (.98, 4.13):
            r.paint(0, y+d-.02, 2.7, y+d+.02, height=-.012)
            r.color[r.rect(0, y+d-.02, 2.7, y+d+.02)] *= .72
    r.light(np.full(r.X.shape, .115), '#e9eeff')
    # Spandrels: a sill shadow on top, a drip below each window.
    r = granite(a.region('spandrel', 256, 0, 256, 60, (4*PX, 2.15)), '#c6bfb3', joints=[(PX, 'x')])
    r.shade(1-.30*np.exp(-(2.15-r.Y)/.10)-.18*np.exp(-r.Y/.12))
    r.light(np.full(r.X.shape, .10), '#e9eeff')
    # Window units in dark bronze frames, half drawn curtains. Two of eight are lit.
    r = a.region('window', 256, 60, 256, 268, (8*1.72, 2*WIN))
    r.fill('#2b3033', .16, .0)
    for j in range(2):
        for i in range(8):
            x, y = i*1.72, j*WIN
            lit = (i*5+j*3) % 8 in (1, 4)
            cut = r.rect(x, y, x+1.72, y+WIN)
            yy, xx = (r.Y[cut]-y)/WIN, (r.X[cut]-x)/1.72
            sky = rgb('#20272c')+(rgb('#5a6870')-rgb('#20272c'))*(yy[..., None]**1.6)*.75
            r.color[cut] = sky*(1+rng.normal(0, .08))
            style = rng.integers(0, 4)
            edge = .5-(.13+.32*np.clip(yy, 0, 1)**1.7 if style == 0 else .34 if style == 1 else 0)
            drape = np.abs(xx-.5) > .5-edge if style < 2 else yy > (.35 if style == 2 else .82)
            fold = .84+.16*np.sin(xx*(56 if style < 2 else 3))
            cloth = rgb('#8f8b80')*fold[..., None]
            r.color[cut] = np.where(drape[..., None], cloth*.72, r.color[cut])
            if lit:
                room = (.40+.4*yy)[..., None]*rgb('#ffe2ae')
                r.glow[cut] = np.where(drape[..., None], room*.72*fold[..., None], room)
            else:
                r.glow[cut] = rgb('#0c1116')
            for x0, y0, x1, y1 in [(0, 0, .07, WIN), (1.65, 0, 1.72, WIN), (0, 0, 1.72, .07), (0, WIN-.07, 1.72, WIN),
                                   (.835, 0, .885, WIN*.30), (0, WIN*.30-.03, 1.72, WIN*.30+.03)]:
                r.paint(x+x0, y+y0, x+x1, y+y1, '#3a332b', .03, .45, .3, '#050505')
    # Bronze lattice of five tiers over the entrance.
    r = a.region('screen', 512, 128, 256, 256, (18.4, 19.7)).fill('#3b2c20', .55, .25)
    r.shade(.86+.28*noise(rng, *r.X.shape, 60))
    q = r.X % .46
    r.color[q < .20] = rgb('#75593f')
    r.height[q < .20] = .06
    tier = r.Y % 3.94
    r.color[tier < .34] = rgb('#4e3b2b')
    r.height[tier < .34] = .10
    for k in (1.1, 2.0, 2.9):
        band = np.abs(tier-k) < .10
        r.color[band] = rgb('#8d6d4d')
        r.height[band] = .08
    r.shade(1-.55*np.clip((r.Y-15.5)/4.2, 0, 1))
    r.light(np.full(r.X.shape, .55)*(q >= .20)+.25, '#ffe3b8')
    # Two tiers of entrance glazing between white posts.
    r = a.region('door', 512, 384, 256, 132, (18.4, 9.1)).fill('#23292c', .1)
    r.color[:] += (rgb('#48545a')-rgb('#23292c'))*(r.Y[..., None]/9.1)**2
    r.glow[:] = rgb('#ffdca2')*(.36+.22*np.cos(r.X*1.7)**2)[..., None]
    for x in np.arange(0, 18.41, 18.4/12):
        r.paint(max(x-.05, 0), 0, x+.05, 9.1, '#6d675d', .03, .4, .4, '#2c2820')
    for x in (0, 2.75, 7.0, 11.3, 15.55, 18.1):
        r.paint(x, 0, x+.34, 9.1, '#d8d2c6', .08, .7, 0, '#6d6a62')
    r.paint(0, 5.55, 18.4, 5.9, '#d8d2c6', .08, .7, 0, '#6d6a62')
    r.paint(0, 2.6, 18.4, 2.72, '#6d675d', .03, .4, .4, '#2c2820')
    # Roof edge. Broad stone panels between a capping and a lower fillet.
    r = granite(a.region('cornice', 512, 0, 512, 128, (26., ROOF-SOFFIT)), '#d3cdc3', stain=.09, joints=[(2.6, 'x')])
    H = ROOF-SOFFIT
    r.paint(0, 0, 26, .95, height=.05)
    r.paint(0, .95, 26, 1.12, '#6f6a62', -.10)
    r.paint(0, H-.85, 26, H-.72, '#7d776e', -.06)
    r.shade(1-.18*np.exp(-(H-.85-np.minimum(r.Y, H-.85))/.7)-.05*noise(rng, *r.X.shape, 18, 3, (6, 1)))
    r.light(.16+.10*np.exp(-r.Y/2), '#eef2ff')
    # Underside with stone coffers, washed by the column lights.
    r = granite(a.region('soffit', 768, 128, 256, 132, (20.8, 9.8)), '#b9b1a4', joints=[(2.6, 'x'), (2.45, 'y')])
    r.light(.20+.34*np.exp(-((r.Y-4.3)/3.2)**2), '#f1f5ff')
    # Podium blocks, paving, stair and ramp stone.
    r = a.region('podium', 512, 516, 512, 132, (20., 5.))
    ashlar(r, '#bfb7a9', .625, 1.67)
    r.shade(1-.34*np.exp(-r.Y/.55)-.14*noise(rng, *r.X.shape, 30, 3, (8, 1)))
    r.light(np.full(r.X.shape, .07), '#e6ecff')
    r = a.region('paving', 160, 512, 256, 256, (12., 12.))
    ashlar(r, '#b3ada2', 1., 1., .05)
    r.light(np.full(r.X.shape, .05), '#e6ecff')
    r = granite(a.region('roof', 160, 768, 256, 256, (30., 30.)), '#bcb9c0', stain=.10, joints=[(7.5, 'x')], rough=.9)
    r = granite(a.region('step', 416, 328, 96, 184, (6., 11.5)), '#c5beb2', stain=.12)
    r.light(np.full(r.X.shape, .09), '#eef2ff')
    # Copper. One twelfth of the dome from the drum to the crown, standing seams and lapped sheets.
    r = a.region('copper', 416, 648, 608, 376, (16.8, 24.6)).fill('#8fb6a6', .62, .12)
    h, w = r.X.shape
    r.color[:] += (noise(rng, h, w, 120)-.5)[..., None]*np.array([.12, .07, .08])
    streak = noise(rng, h, w, 14, 3, (12, 1))
    r.color[:] = r.color*(1-.17*streak[..., None])+np.array([.018, .012, .016])
    seam = r.X % .56
    ridge = np.minimum(seam, .56-seam) < .045
    r.color[ridge] *= 1.09
    r.color[(seam > .05) & (seam < .11)] *= .84
    r.height[ridge] = .035
    for j in range(14):
        y = 1.75*j
        shift = r.rect(0, y, 16.8, y+1.75)
        r.color[shift] *= 1+rng.normal(0, .022)
        r.color[r.rect(0, y, 16.8, y+.07)] *= .85
    r.shade(1-.20*np.exp(-r.Y/.8))
    r.light(.85*np.exp(-r.Y/15)+.12, '#eefcff')
    # Small flat colours: ribs, bearings, bronze, drum.
    r = granite(a.region('drum', 416, 516, 96, 64, (4.4, 6.)), '#d2cdc3', stain=.24, joints=[(2.2, 'x')])
    # Deep slots between the fins that carry the dome.
    slot = (np.abs(r.X-2.2) < .72) & (r.Y > .5) & (r.Y < 4.7)
    r.color[slot] *= .40
    r.height[slot] = -.12
    r.light(np.where(slot, .12, .34), '#eef6ff')
    a.region('rib', 416, 580, 48, 68, (1, 10)).fill('#7ba294', .6, .1).light(np.full((60, 40), .4), '#e6fbff')
    a.region('dark', 464, 580, 48, 34, (1, 1)).fill('#37342f', .8)
    a.region('bronze', 464, 614, 48, 34, (1, 1)).fill('#5a4030', .5, .3)
    return a


def build(m):
    def slab(u0, u1, v0, v1, y, region, tile, up=True, shade=1., hole=None):
        nu, nv = max(1, round((u1-u0)/tile)), max(1, round((v1-v0)/tile))
        for i in range(nu):
            for j in range(nv):
                a, b = u0+(u1-u0)*i/nu, u0+(u1-u0)*(i+1)/nu
                c, d = v0+(v1-v0)*j/nv, v0+(v1-v0)*(j+1)/nv
                if hole and abs(a+b)/2 < hole[0] and abs(c+d)/2 < hole[1]:
                    continue
                f = shade(a, b, c, d) if callable(shade) else shade
                m.flat([at(a, d), at(b, d), at(b, c), at(a, c)], y, region, up=up, shade=f)

    def band(u0, v0, u1, v1, y0, y1, region, tile, v=(0, 1), shade=1.):
        """Wall along a local line, repeated about every tile metres. Outside is on the right."""
        L = math.hypot(u1-u0, v1-v0)
        n = max(1, round(L/tile))
        for i in range(n):
            s, e = i/n, (i+1)/n
            m.wall(at(u0+(u1-u0)*s, v0+(v1-v0)*s), at(u0+(u1-u0)*e, v0+(v1-v0)*e), y0, y1, region, (0, 1), v, shade)

    def ring(hx, hz, y0, y1, region, tile, v=(0, 1), shade=1.):
        for u0, v0, u1, v1 in [(-hx, hz, hx, hz), (hx, hz, hx, -hz), (hx, -hz, -hx, -hz), (-hx, -hz, -hx, hz)]:
            band(u0, v0, u1, v1, y0, y1, region, tile, v, shade)

    # Terrace at the first floor, side porches, and the deck that carries the drive over the lane.
    W, B, F = 82., 61.6, 61.4
    low = -3.
    for u0, vv0, u1, vv1 in [(-W, F, -23.5, F), (23.5, F, W, F), (W, F, W, 12.5), (W, 12.5, 98, 12.5), (98, 12.5, 98, -12.8),
                             (98, -12.8, W, -12.8), (W, -12.8, W, -B), (W, -B, -W, -B), (-W, -B, -W, -12.8),
                             (-W, -12.8, -98, -12.8), (-98, -12.8, -98, 12.5), (-98, 12.5, -W, 12.5), (-W, 12.5, -W, F)]:
        band(u0, vv0, u1, vv1, 0, T, 'podium', 20.)
        band(u0, vv0, u1, vv1, low, 0, 'podium', 20., (0, .02), .6)
        # Parapet with a clean coping.
        band(u0, vv0, u1, vv1, T, T+.9, 'podium', 20., (.75, .93))
        band(u1, vv1, u0, vv0, T, T+.9, 'podium', 20., (.75, .93), .8)
        k = .28/math.hypot(u1-u0, vv1-vv0)
        du, dv = (vv1-vv0)*k, -(u1-u0)*k
        m.flat([at(u0, vv0), at(u1, vv1), at(u1+du, vv1+dv), at(u0+du, vv0+dv)], T+.9, 'step', shade=1.05)

    def contact(a, b, c, d):
        def k(u, v):
            gap = max(abs(u)-BX, abs(v)-BZ)
            return .58+.42*min(1, max(0, gap/9))
        return [k(a, d), k(b, d), k(b, c), k(a, c)]
    slab(-W, W, -B, F, T, 'paving', 12., shade=contact, hole=(BX-8, BZ-8))
    for s in (-1, 1):
        slab(min(s*W, s*98), max(s*W, s*98), -12.8, 12.5, T, 'paving', 12.)
    # Deck: solid to v=73.8, open lane between 73.8 and 83, then the stair block.
    D0, D1, S0, S1, sw = 61.4, 73.8, 83., 96.5, 23.5
    slab(-sw, sw, D0, S0, T, 'paving', 12.)
    slab(-sw, sw, D1, S0, T-.8, 'soffit', 12., up=False, shade=.7)
    band(-sw, D1, sw, D1, low, T-.8, 'podium', 20., shade=.55)
    band(sw, S0, -sw, S0, low, T-.8, 'podium', 20., shade=.55)
    for s in (-1, 1):
        a, b = ((sw, S0), (sw, D1)) if s > 0 else ((-sw, D1), (-sw, S0))
        band(*a, *b, T-.8, T+.9, 'podium', 20., (.6, .93))
        band(*b, *a, T, T+.9, 'podium', 20., (.75, .93), .8)
    steps = 30
    for i in range(steps):
        y1, z0, z1 = T-T*i/steps, S0+(S1-S0)*i/steps, S0+(S1-S0)*(i+1)/steps
        y0 = y1-T/steps
        for k in range(4):
            a, b = -sw+2*sw*k/4, -sw+2*sw*(k+1)/4
            m.flat([at(a, z1), at(b, z1), at(b, z0), at(a, z0)], y0+T/steps, 'step', [(0, .1), (1, .1), (1, .2), (0, .2)])
            m.wall(at(a, z1), at(b, z1), y0, y1, 'step', (0, 1), (.3, .32), .74)
    # Broad stone cheeks beside the stair, each with a low plinth (the bronze groups are not modelled).
    for s in (-1, 1):
        a, b = sorted((s*sw, s*31.))
        for u0, q0, u1, q1 in [(a, S1, b, S1), (b, S1, b, S0), (b, S0, a, S0), (a, S0, a, S1)]:
            band(u0, q0, u1, q1, low, T, 'podium', 20., (0, 1))
        slab(a, b, S0, S1, T, 'paving', 7.)
        for q0, q1, y in [(86, 93.5, T+.8), (87, 92.5, T+1.5)]:
            m.box(at, s*27.2, (q0+q1)/2, 5.4 if y < T+1 else 4., y-.8, y, q1-q0, 'podium', v=(.3, .5))
    # Vehicle ramps up to the deck from both sides.
    for s in (-1, 1):
        for i in range(6):
            p, q = i/6, (i+1)/6
            a, b = s*(sw+58*p), s*(sw+58*q)
            ya, yb = T*(1-p), T*(1-q)
            quad = [(*at(a, 73.8), ya), (*at(b, 73.8), yb), (*at(b, 65.2), yb), (*at(a, 65.2), ya)]
            pts = [(x, y, z) for x, z, y in quad]
            m.face(pts if s > 0 else pts[::-1], 'paving')
            for v in (65.2, 73.8):
                lo, hi = [(at(a, v), ya), (at(b, v), yb)], None
                (P, yp), (Q, yq) = lo
                wall = [(P[0], low, P[1]), (Q[0], low, Q[1]), (Q[0], yq+.8, Q[1]), (P[0], yp+.8, P[1])]
                uv = [(0, 0), (1, 0), (1, (yq+.8)/6), (0, (yp+.8)/6)]
                m.face(wall, 'podium', uv)
                m.face(wall[::-1], 'podium', uv[::-1])

    # Body. Continuous piers stand out from recessed windows and spandrels.
    pier, depth = PX-1.72, .55

    def side(o, d, n, pitch, skip=0):
        """o: left end, d: direction along the wall, normal on the right."""
        nx, nz = -d[1], d[0]
        def p(s, out=0.):
            return o[0]+d[0]*s+nx*out, o[1]+d[1]*s+nz*out
        L = n*pitch
        gap = (L/2-skip, L/2+skip)
        def shade(y):
            return .62+.38*min(1, max(0, (SOFFIT-y)/13))
        for i in range(n+1):
            c = i*pitch
            w = (pitch-1.72)/2
            lo, hi = max(c-w, 0), min(c+w, L)
            if skip and gap[0] < c < gap[1]:
                continue
            for j in range(3):
                y0, y1 = T+1+10.6*j-(1 if j == 0 else 0), T+1+10.6*(j+1)
                y1 = min(y1, SOFFIT)
                bot = (y0-(T+1+10.6*j)+.98)/10.6
                vv = (max(bot-.09, 0), min(1, (y1-(T+1+10.6*j))/10.6))
                q = rng.integers(0, 2)*.5
                f = [shade(y0), shade(y0), shade(y1), shade(y1)]
                m.wall(at(*p(lo)), at(*p(hi)), y0, y1, 'pier', (q, q+.5), vv, f)
                if i:
                    m.wall(at(*p(lo, -depth)), at(*p(lo)), y0, y1, 'pier', (q, q+.2), vv, [.6*k for k in f])
                if i < n:
                    m.wall(at(*p(hi)), at(*p(hi, -depth)), y0, y1, 'pier', (q, q+.2), vv, [.6*k for k in f])
        runs = [(0, L)] if not skip else [(0, gap[0]), (gap[1], L)]
        for a, b in runs:
            bays = max(1, round((b-a)/(4*pitch)))
            for j in range(7):
                y0 = T if j == 0 else SILL+STOREY*(j-1)+WIN
                y1 = min(SILL+STOREY*j, SOFFIT)
                for k in range(bays):
                    s0, s1 = a+(b-a)*k/bays, a+(b-a)*(k+1)/bays
                    m.wall(at(*p(s0, -.17)), at(*p(s1, -.17)), y0, y1, 'spandrel', shade=.92*shade(y1))
                    if j < 6:
                        m.flat([at(*p(s0, -.17)), at(*p(s1, -.17)), at(*p(s1, -depth)), at(*p(s0, -depth))], y1, 'spandrel',
                               [(0, .2), (1, .2), (1, .3), (0, .3)], shade=.8)
                    if j:
                        m.flat([at(*p(s0, -.17)), at(*p(s1, -.17)), at(*p(s1, -depth)), at(*p(s0, -depth))], y0, 'spandrel',
                               [(0, .2), (1, .2), (1, .3), (0, .3)], up=False, shade=.4)
        for i in range(n):
            c = (i+.5)*pitch
            if skip and gap[0] < c < gap[1]:
                continue
            for j in range(6):
                k, row = rng.integers(0, 8), rng.integers(0, 2)
                y = SILL+STOREY*j
                m.wall(at(*p(c-.90, -depth)), at(*p(c+.90, -depth)), y, y+WIN, 'window', (k/8, (k+1)/8),
                       (row/2, (row+1)/2), [.95, .95, .55, .55])
        return p

    front = side((-BX, BZ), (1, 0), 51, PX, 3.6*PX)
    side((BX, BZ), (0, -1), 36, PZ)
    back = side((BX, -BZ), (-1, 0), 51, PX, 3.6*PX)
    side((-BX, -BZ), (0, 1), 36, PZ)
    for p in (front, back):
        c, h = BX, 9.35
        for a, b, y0, y1, reg, out in [(c-h, c+h, T, 14.1, 'door', -1.6), (c-h, c+h, 16.5, 36.2, 'screen', -.9)]:
            m.wall(at(*p(a, out)), at(*p(b, out)), y0, y1, reg, shade=.92)
            for s in (a, b):
                q = (s, 0.) if s == a else (s, out)
                e = (s, out) if s == a else (s, 0.)
                m.wall(at(*p(*q)), at(*p(*e)), y0, y1, 'pier', (0, .5), (0, .9), .55)
        for y0, y1 in ((14.1, 16.5), (36.2, SOFFIT)):
            for k in range(2):
                m.wall(at(*p(c-h+h*k, .02)), at(*p(c-h+h*(k+1), .02)), y0, y1, 'spandrel', shade=.9 if y0 < 20 else .62)
        for y, o in ((14.1, -1.6), (36.2, -.9)):
            m.flat([at(*p(c-h, .02)), at(*p(c+h, .02)), at(*p(c+h, o)), at(*p(c-h, o))], y, 'soffit', up=False, shade=.5)
        m.flat([at(*p(c-h, .02)), at(*p(c+h, .02)), at(*p(c+h, -.9)), at(*p(c-h, -.9))], 16.5, 'step', shade=.8)

    # Twenty-four octagonal columns with slight taper, plinth and dark bearing at the top.
    spots = [(-KX+2*KX*i/7, s*KZ) for i in range(8) for s in (-1, 1)]
    spots += [(s*KX, -KZ+2*KZ*i/5) for i in range(1, 5) for s in (-1, 1)]
    for n, (u, v) in enumerate(spots):
        x, z = at(u, v)
        turn = RY+math.pi/8
        q = (n % 2)*.5
        for i in range(8):
            f = q+(i % 2)*.25
            m.lathe(x, z, [(1.74, T+.35), (1.52, 36.9)], 1, 'column', u=(f, f+.25), smooth=False,
                    shade=[1, .84], start=turn+math.tau*i/8, arc=math.tau/8)
        m.lathe(x, z, [(1.95, T), (1.95, T+.35), (1.74, T+.35)], 8, 'step', vs=[0, .1, .15], smooth=False, shade=.95, start=turn)
        m.lathe(x, z, [(1.52, 36.9), (.9, 36.95), (.9, SOFFIT)], 8, 'dark', smooth=False, start=turn)

    # Roof slab: coffered soffit with cross beams at every column, deep cornice, stone roof.
    cu, cv = [-KX+2*KX*i/7 for i in range(8)], [-KZ+2*KZ*i/5 for i in range(6)]
    for s in (-1, 1):
        for i in range(7):
            a, b = cu[i], cu[i+1]
            if i == 0:
                a = -EX
            if i == 6:
                b = EX
            q = [at(a, s*EZ), at(b, s*EZ), at(b, s*BZ), at(a, s*BZ)]
            m.flat(q, SOFFIT, 'soffit', [(0, 0), (1, 0), (1, 1), (0, 1)], up=False, shade=[.92, .92, .55, .55])
        for i in range(5):
            a, b = max(cv[i], -BZ), min(cv[i+1], BZ)
            q = [at(s*EX, a), at(s*EX, b), at(s*BX, b), at(s*BX, a)]
            m.flat(q, SOFFIT, 'soffit', up=False, shade=[.92, .92, .55, .55])
        for u in cu[1:-1]:
            m.box(at, u, s*(EZ+BZ)/2, .55, SOFFIT-.45, SOFFIT, EZ-BZ-.6, 'soffit', top=False, bottom=True, shade=.72, u=(.4, .5), v=(.4, .5))
        for v in cv[1:-1]:
            m.box(at, s*(EX+BX)/2, v, EX-BX-.6, SOFFIT-.45, SOFFIT, .55, 'soffit', top=False, bottom=True, shade=.72, u=(.4, .5), v=(.4, .5))
    H = ROOF-SOFFIT
    for off, y0, y1 in [(0, SOFFIT, SOFFIT+.95), (-.35, SOFFIT+.95, ROOF-.85), (.25, ROOF-.85, ROOF)]:
        ring(EX+off, EZ+off, y0, y1, 'cornice', 26., ((y0-SOFFIT)/H, (y1-SOFFIT)/H))
    for o0, o1, y, up, f in [(0, -.35, SOFFIT+.95, True, .9), (.25, -.35, ROOF-.85, False, .55)]:
        for u0, v0_, u1, v1_, a, b in [(-1, 1, 1, 1, 0, 1), (1, 1, 1, -1, 1, 0), (1, -1, -1, -1, 0, -1), (-1, -1, -1, 1, -1, 0)]:
            q = [at(u0*(EX+o0), v0_*(EZ+o0)), at(u1*(EX+o0), v1_*(EZ+o0)), at(u1*(EX+o1), v1_*(EZ+o1)), at(u0*(EX+o1), v0_*(EZ+o1))]
            m.flat(q, y, 'step', up=up, shade=f)
    ex, ez = EX+.25, EZ+.25
    for a, b in [((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1))]:
        m.flat([at(a[0]*ex, a[1]*ez), at(b[0]*ex, b[1]*ez), at(b[0]*FX, b[1]*FZ), at(a[0]*FX, a[1]*FZ)], ROOF, 'step')
        band(b[0]*FX, b[1]*FZ, a[0]*FX, a[1]*FZ, DECK, ROOF, 'cornice', 26., (.2, .8), [.62, .62, .95, .95])
    slab(-C0, C0, -FZ, FZ, DECK, 'roof', 30.)
    for s in (-1, 1):
        lo, hi = sorted((s*C0, s*C1))
        slab(*sorted((s*C1, s*FX)), -FZ, FZ, DECK, 'roof', 30.)
        slab(lo, hi, CV, FZ, DECK, 'roof', 30.)
        slab(lo, hi, -FZ, -CV, DECK, 'roof', 30.)
        slab(lo, hi, -CV, CV, WELL, 'paving', 12., shade=.62)
        for u0, v0, u1, v1 in [(lo, -CV, hi, -CV), (hi, -CV, hi, CV), (hi, CV, lo, CV), (lo, CV, lo, -CV)]:
            band(u0, v0, u1, v1, WELL, DECK+.5, 'cornice', 26., (.2, .8), [.5, .5, .85, .85])
            band(u1, v1, u0, v0, DECK, DECK+.5, 'cornice', 26., (.6, .8))
        for t in (-1, 1):
            m.box(at, s*45.2, t*24.2, 13., DECK, DECK+4.2, 7.6, 'step', shade=.98)
            m.box(at, s*49.4, t*24.2, 3.6, DECK+4.2, DECK+5.6, 5., 'step', shade=.9)
            for i in range(5):
                m.box(at, s*(40.4+2.5*i), t*30.2, 1.5, DECK, DECK+1.3, 2., 'step', shade=.7)
        m.box(at, s*39.8, s*5., 3., WELL, WELL+2., 6., 'step', shade=1.05)

    # Dome: 64 m across on a pale drum, twelve ribs up to a flat crown ring.
    x, z = at(-.4, -.5)
    R, y0, rise, crown = 32., 49., 21., 5.6
    radius = (R*R+rise*rise)/(2*rise)
    m.lathe(x, z, [(33.1, DECK), (32.3, y0-.5), (32.7, y0-.4), (32.7, y0), (R, y0)], 72, 'drum', repeat=48, vs=[0, .82, .84, .94, 1], shade=[.7, 1, 1, 1, 1])
    top = math.asin(crown/radius)
    base = math.asin(R/radius)
    cy = y0+rise-radius
    rings = []
    for j in range(13):
        t = base+(top-base)*j/12
        rings.append((radius*math.sin(t), cy+radius*math.cos(t)))
    turn = RY
    n = 72
    for i in range(12):
        m.lathe(x, z, rings, n//12, 'copper', start=turn+math.tau*i/12, arc=math.tau/12)
    m.lathe(x, z, [rings[-1], (crown-.3, rings[-1][1]+.35), (.2, rings[-1][1]+.75)], 24, 'rib')
    for i in range(12):
        t = turn+math.tau*i/12
        for (r0, a0), (r1, a1) in zip(rings, rings[1:]):
            # Raised box ribs straddle the joints between the sectors.
            side_x, side_z = math.cos(t)*.30, -math.sin(t)*.30
            nr = .28
            def q(r, y, s, o):
                k = (y-cy)/radius
                return x+(r+o*r/radius)*math.sin(t)+s*side_x, y+o*k, z+(r+o*r/radius)*math.cos(t)+s*side_z
            m.face([q(r0, a0, -1, nr), q(r0, a0, 1, nr), q(r1, a1, 1, nr), q(r1, a1, -1, nr)], 'rib')
            m.face([q(r0, a0, 1, nr), q(r0, a0, 1, -.1), q(r1, a1, 1, -.1), q(r1, a1, 1, nr)], 'rib', shade=.8)
            m.face([q(r0, a0, -1, -.1), q(r0, a0, -1, nr), q(r1, a1, -1, nr), q(r1, a1, -1, -.1)], 'rib', shade=.8)
    m.rod((x, y0+rise, z), (x, y0+rise+3.2, z), .09, 'dark')


if __name__ == '__main__':
    out = next((Path(a).resolve() for a in sys.argv[1:] if a.endswith('.glb')), ROOT/'public/models/heroes/assembly.glb')
    model = Model(paint())
    build(model)
    export(model, out, 'National_Assembly')

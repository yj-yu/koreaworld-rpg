"""Seoul Olympic Stadium (Jamsil) and Seoul World Cup Stadium (Sangam). One mesh, one material each.

python scripts/blender/gen_hero_stadiums.py jamsil-stadium|worldcup [out.glb]   (Blender 4.2+ as a module)
python scripts/blender/gen_hero_stadiums.py --walls   prints coll and plat for landmarks-meta.json

Plan: OpenStreetMap, ODbL. Jamsil: ways 1490290949, 1490290950 (outside), 1490290951 (roof opening),
988980366 (track), 408754531 (grass). World Cup: ways 168102974 (deck), 26314080 (roof),
168102971 (roof opening), 168102975 (pitch).
Published (Wikipedia): Jamsil has a concave concrete profile on 80 frames after a white porcelain
vase. The World Cup Stadium has 16 masts and a membrane roof after a shield kite and a soban table.
Every height, the rake of the stands, seat colours, mast length and night light are estimates.
No sponsor boards or emblems. Jamsil uses illustrative gate numbers and an idle board.
After rebuilding Jamsil, check the field with node scripts/fit-jamsil-stadium.mjs
and register the output with node scripts/watermark-assets.mjs --register public/models/heroes/jamsil-stadium.glb.

Sangam dimensions: https://www.sisul.or.kr/open_content/worldcup/guidance/mainst.jsp
Roof, interior: https://www.sisul.or.kr/open_content/worldcup/introduce/history.jsp
Plan comparison: https://data.si.re.kr/photo/06m06002ac62100 (April 2019).
The ornaments, north steps, elevations, seating pattern and screen artwork are estimates.
No photographs, emblems or match-day advertisements in the asset.
Regenerate with Pillow >= 10.1, worldcup --site and node scripts/fit-worldcup.mjs.
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_pbr import ROOT, Atlas, Model, export, noise, rgb

TAU = math.tau
rng = np.random.default_rng(1988)


def concrete(r, tone, grain=.02, stain=.14, run=7):
    r.fill(tone, .85)
    h, w = r.color.shape[:2]
    r.shade(1+stain*(noise(rng, h, w, 90)-.5)+stain*1.2*(noise(rng, h, w, 20, 3, (run, 1))-.5)
            + grain*rng.normal(0, 1, (h, w)).astype(np.float32))
    return r


def lines(r, axis, pitch, dark=.7, width=.03, depth=.01):
    q = (r.X if axis == 'x' else r.Y) % pitch
    px = r.px if axis == 'x' else r.py
    cut = np.minimum(q, pitch-q) < max(width/2, .55/px)
    r.color[cut] *= dark
    r.height[cut] -= depth


def cup_paint(a):
    """Two tiers of grey seats. Paint the tread, cast shadow, pan and rounded back separately."""
    r = a.region('seats', 0, 0, 512, 344, (20, 24)).fill('#787778', .88)
    x, y = r.X, r.Y
    dx, dy = abs(x % .50 - .25), y % .8
    seat = (x//.50).astype(int)
    row = (y//.8).astype(int)
    tone = rng.choice([.55, .74, .86, .97, 1.15, 1.32], (30, 40))[row, seat]
    aisle = abs(x-10) < .78
    r.shade(.38+.57*(dy/.8))
    shell = (dx < .224) & (dy > .12) & (dy < .77-1.6*dx**3) & ~aisle
    r.color[shell] = (rgb('#9298a0')*(tone*np.where(dy > .60, 1.25, .54+.49*dy))[..., None])[shell]
    r.height[shell] = np.where(dy > .61, .051, .018)[shell]
    step = np.where(y % .4 < .093, .6, 1.)
    r.color[aisle] = rgb('#c7beb1')*step[aisle, None]
    # Portal shadows in the aisle, pale cheeks, yellow stair nosings.
    r.paint(9.16, 0, 9.25, 24, '#d6b968')
    r.paint(10.75, 0, 10.84, 24, '#d6b968')
    r.paint(8.25, 6, 11.75, 10.4, '#d2cfc7', .14)
    r.paint(8.49, 6, 11.51, 10.13, '#161821', -.25)
    r.paint(9.46, 9.44, 10.54, 9.65, '#94c8bd')
    r.paint(8.13, 5.62, 11.87, 6.05, '#484d54')
    r.light(.32, '#f6faff')

    def sign(region, label, height, dx):
        # Pillow's built-in scalable font. Supersample including the letter spacing.
        font = ImageFont.load_default(size=height*3)
        mask = Image.new('L', (region.w*3, region.h*3))
        draw = ImageDraw.Draw(mask)
        width = sum(font.getlength(ch) for ch in label)+dx*3*(len(label)-1)
        x = (mask.width-width)/2
        for ch in label:
            draw.text((x, mask.height/2), ch, anchor='lm', font=font, fill=255, stroke_width=2)
            x += font.getlength(ch)+dx*3
        t = np.array(mask.resize((region.w, region.h), Image.Resampling.LANCZOS))/255
        region.color[:] = mix(region.color, rgb('#fafaf6'), t[..., None])
        region.height[:] = .08*t
        region.light(.26+.74*t)

    sign(a.region('north', 512, 388, 192, 60, (4.65, .94)).fill('#263442'), 'N   STAND', 27, 1)
    sign(a.region('exit', 704, 388, 184, 60, (4.65, .94)).fill('#126250'), 'N   EXIT', 28, 1)
    sign(a.region('sector', 888, 388, 60, 60, (1.58, 1.58)).fill('#9c2031'), 'N', 46, 0)
    a.region('band', 948, 388, 38, 60, (6., .65)).fill('#aa2537', .52).light(.23, '#df5553')
    a.region('safety', 986, 388, 38, 60, (1., 1.)).fill('#edb956', .73).light(.34, '#f6bd46')
    r = a.region('gate', 0, 344, 512, 48, (34, 2.7)).fill('#26333e', .36, .25)
    r.shade(.55+r.Y/3)
    sign(r, 'SEOUL WORLD CUP STADIUM', 28, 4)
    r = a.region('board', 0, 392, 184, 56, (24, 7)).fill('#05132a', .32)
    wave = r.Y-2.1*np.sin(r.X*.19)
    r.color += np.exp(-abs(wave)*.69)[..., None]*rgb('#1089af')
    r.color += np.exp(-abs(wave-1.2)*2)[..., None]*rgb('#226ab1')
    sign(r, 'SEOUL', 32, 6)
    r = a.region('lights', 184, 392, 328, 56, (10, 1.5)).fill('#343c43', .5)
    for i in range(12):
        for j in range(2):
            x, y = i*.82+.17, .14+j*.66
            r.paint(x, y, x+.65, y+.54, '#89959d', .04, .25, .18, '#a9bac3')
            r.paint(x+.04, y+.05, x+.61, y+.48, '#f7f8f5', .03, .16, 0., '#ffffff')
    # Continuous turf. The centre circle and other markings are added with the geometry.
    r = a.region('pitch', 512, 0, 512, 336, (117, 78)).fill('#538843', .96)
    stripes = np.sign(np.sin((r.X-58.5)*math.pi/5.25))
    cross = np.sign(np.sin((r.Y-39)*math.pi/5.67))
    grain = noise(rng, r.h, r.w, 64, 5)
    r.shade((1+.082*stripes+.027*cross)*(1+.26*(grain-.5)+.051*rng.normal(size=grain.shape)))
    # Darker runoff at the edges of the carpet.
    r.shade(.74+.26*np.clip(np.minimum(57-abs(r.X-58.5), 38-abs(r.Y-39))/4, 0, 1))
    r.shade(.90+.10*np.cos(r.X/117*math.pi*2-math.pi))
    a.region('apron', 960, 896, 64, 64, (1, 1)).fill('#355a38').light(.73, '#e4f6ff')


def paint(cup):
    if not cup:
        from jamsil_paint import paint as stadium_paint
        return stadium_paint()
    a = Atlas(1024, 1024, 4)
    cup_paint(a)
    # The same strip holds lighting steelwork for Sangam and the track lanes for Jamsil.
    r = a.region('track', 512, 336, 512, 52, (60., 11.))
    r.fill('#202934', .48)
    # Paired chords and a repeated open-web frame along the lighting catwalk.
    for y in (.3, 1.8, 8.9, 10.3):
        r.paint(0, y, 60, y+.65, '#cad2d6', .09)
    for j in (1, -1):
        cut = abs((r.X/12+j*r.Y/15) % 1 - .5) < .035
        r.color[cut] = rgb('#b0bac2')
        r.height[cut] = .06
    r.light(np.full(r.X.shape, .55), '#f2f6ff')
    # Outside bay, two bays wide: open decks behind the frames, with rails, doors and strip lights.
    H = 30.
    r = concrete(a.region('bay', 0, 448, 384, 576, (20., H)), '#c9c4b8')
    decks = [(0, 4.6), (5.6, 10.2), (11.2, 15.8)]
    for y0, y1 in decks:
        cut = r.rect(0, y0, 20, y1)
        t = (r.Y[cut]-y0)/(y1-y0)
        r.color[cut] = rgb('#6d6a63')*(.34+.42*(1-t))[..., None]
        r.height[cut] = -.25
        r.glow[cut] = rgb('#ffe3b4')*(.16+.42*t**2)[..., None]
        for x0 in np.arange(.6, 20, 5.):
            if rng.random() < .75:
                kind = rng.integers(0, 3)
                w = (1.8, 3.4, 2.6)[kind]
                r.paint(x0, y0, x0+w, y0+2.3, ('#3f5562', '#8b8478', '#2e3a40')[kind], -.3, .3 if kind != 1 else .8, 0,
                        ('#ffe9c4', '#4a4030', '#c9a873')[kind])
                r.paint(x0+w/2-.04, y0, x0+w/2+.04, y0+2.3, '#50575a', -.28, .5, .2, '#1b1712')
        if y0:
            r.paint(0, y0, 20, y0+1.05, '#8fa0a6', -.02, .75, 0, '#4c4538')
            r.color[r.rect(0, y0, 20, y0+.08)] *= .6
            r.color[r.rect(0, y0+.97, 20, y0+1.05)] *= 1.15
        r.color[r.rect(0, y1-.35, 20, y1)] *= .5
    r.shade(1-.3*np.exp(-r.Y/.5))
    solid = r.glow.sum(-1) == 0
    r.glow[solid] = (np.clip(r.color, 0, 1)*rgb('#ffeccf')*.34)[solid]
    # Precast frame, light from below.
    r = concrete(a.region('rib', 384, 448, 96, 576, (1.6, H)), '#dcdad3', .012, .12, 9)
    lines(r, 'y', 3., .8, .03)
    r.light(.30+.62*np.exp(-r.Y/10), '#e9f0ff')
    # Roof skin: folded sheet or coated fabric with radial seams.
    r = concrete(a.region('roof', 480, 448, 288, 288, (20., 24.)), '#e9e9e6', .008, .10, 3)
    r.rough[:] = .55
    lines(r, 'x', 2.5, .86, .05, .03)
    lines(r, 'y', 6., .90, .05, .01)
    r.light(np.full(r.X.shape, .50), '#eaf2ff')
    # Underside with purlins and floodlit ribs.
    r = concrete(a.region('soffit', 768, 448, 252, 288, (20., 24.)), '#cfcfca', .008, .08, 2)
    q = r.Y % 3.
    r.color[q < .28] = rgb('#8e9294')
    r.height[q < .28] = .2
    q = r.X % 5.
    r.color[q < .22] = rgb('#9b9fa0')
    r.shade(.86+.2*r.Y/24)
    r.light(np.full(r.X.shape, .62), '#f0f4ff')
    # Paving of the deck.
    r = concrete(a.region('paving', 480, 736, 288, 288, (12., 12.)), '#a8a298', .03, .16, 1)
    for i in range(12):
        for j in range(12):
            r.color[r.rect(i, j, i+1, j+1)] *= 1+rng.normal(0, .035)
    lines(r, 'x', 1., .75, .02, .006)
    lines(r, 'y', 1., .75, .02, .006)
    r.light(np.full(r.X.shape, .10), '#ffe9cf')
    # Retaining wall, plain concrete, steel, lamps, dark tunnel mouth.
    r = concrete(a.region('wall', 768, 736, 252, 160, (16., 8.)), '#b3ab9c')
    lines(r, 'x', 2., .72)
    lines(r, 'y', 1., .72)
    r.shade(1-.22*np.exp(-r.Y/.7))
    r.light(np.full(r.X.shape, .10), '#ffe9cf')
    r = concrete(a.region('steel', 768, 896, 64, 64, (2., 2.)), '#e4e7e8', .008, .10)
    r.rough[:] = .45
    r.light(np.full(r.X.shape, .55), '#e6f0ff')
    a.region('lamp', 832, 896, 64, 64, (1., 1.)).fill('#eef0ee', .4).glow[:] = 1.
    r = a.region('dark', 896, 896, 64, 64, (1., 1.)).fill('#2f2d2a', .9)
    r = a.region('glass', 768, 960, 252, 60, (12., 2.8)).fill('#36474f', .1)
    r.color[:] += (rgb('#7f96a0')-rgb('#36474f'))*(r.Y[..., None]/2.8)*.7
    r.glow[:] = rgb('#ffe6bf')*(.35+.25*r.Y/2.8)[..., None]
    for x in np.arange(0, 12.1, 1.5):
        r.paint(max(x-.05, 0), 0, x+.05, 2.8, '#7b8385', .03, .45, .3, '#141414')
    if cup:
        # The coated membrane has raised welds and a darker edge at each tension line.
        for key in ('roof', 'soffit'):
            r = a.regions[key]
            if key == 'soffit':
                for off in (0, 1):
                    chord = abs((r.X/5 + (-1)**off*r.Y/6) % 1 - .5)
                    r.color[chord < .022] *= .71
            else:
                r.shade(1.-.25*np.exp(-np.minimum(r.X, 20-r.X)/.4))
            r.glow[:] = 0
            r.light(.23 if key == 'roof' else .57, '#dbeaff')
    return a


# Plan loops: N points around, all sampled at the same directions from one centre.
class Plan:
    def __init__(self, angles, centre, turn):
        self.t, self.c = np.array(angles), np.array(centre, float)
        self.n = len(angles)
        self.dirs = np.stack([np.cos(self.t+turn), np.sin(self.t+turn)], 1)
        self.local = np.stack([np.cos(self.t), np.sin(self.t)], 1)

    def ellipse(self, a, b, k=2.):
        """a along the frame's x axis, b along its z axis. k above 2 squares the corners."""
        c, s = np.abs(self.local).T
        return self.c+self.dirs*((c/a)**k+(s/b)**k)[:, None]**(-1/k)

    def polygon(self, pts, scale=1.):
        p = np.array(pts, float)
        out = []
        for d in self.dirs:
            best = 0
            for a, b in zip(p, np.roll(p, -1, 0)):
                m = np.array([d, a-b]).T
                if abs(np.linalg.det(m)) < 1e-9:
                    continue
                r, s = np.linalg.solve(m, a-self.c)
                if -1e-6 <= s <= 1+1e-6:
                    best = max(best, r)
            out.append(self.c+d*best*scale)
        return np.array(out)


def mix(a, b, k):
    return a+(b-a)*k


def sweep(m, rings, region, facing, width, vs=(0, 1), shade=1., smooth=True, skip=()):
    """Closed band through rings of (loop, height). facing is 'out', 'in', 'up' or 'down'."""
    n = len(rings[0][0])
    y = [np.broadcast_to(np.asarray(h, float), n) for _, h in rings]
    pts = [np.stack([loop[:, 0], h, loop[:, 1]], 1) for (loop, _), h in zip(rings, y)]
    centre = pts[0].mean(0)
    shades = [shade]*len(rings) if np.isscalar(shade) else shade
    run = np.linalg.norm(np.roll(pts[-1], -1, 0)-pts[-1], axis=1)
    along = np.r_[0, np.cumsum(run)]
    repeat = max(1, round(along[-1]/width))
    along = along/along[-1]*repeat
    vs = np.linspace(vs[0], vs[1], len(rings)) if len(vs) != len(rings) else vs
    for j in range(len(rings)-1):
        p, q = pts[j], pts[j+1]
        tang = np.roll(p, -1, 0)-np.roll(p, 1, 0)
        norm = np.cross(tang, q-p)
        norm /= np.linalg.norm(norm, axis=1, keepdims=True)+1e-9
        want = {'up': [0, 1, 0], 'down': [0, -1, 0]}.get(facing)
        away = (p-centre)*[1, 0, 1]*(-1 if facing == 'in' else 1) if want is None else np.array(want, float)
        sign = np.sign((norm*away).sum(1))
        norm *= np.where(sign == 0, 1, sign)[:, None]
        for i in range(n):
            if i in skip:
                continue
            k = (i+1) % n
            u0, u1 = along[i], along[i+1]
            cuts = [u0]+[c for c in range(math.ceil(u0+1e-6), math.ceil(u1-1e-6))]+[u1]
            for a, b in zip(cuts, cuts[1:]):
                f, g = (a-u0)/(u1-u0), (b-u0)/(u1-u0)
                base = math.floor((a+b)/2)
                quad = [mix(p[i], p[k], f), mix(p[i], p[k], g), mix(q[i], q[k], g), mix(q[i], q[k], f)]
                uv = [(a-base, vs[j]), (b-base, vs[j]), (b-base, vs[j+1]), (a-base, vs[j+1])]
                nn = [mix(norm[i], norm[k], f), mix(norm[i], norm[k], g)]
                nn = [v/np.linalg.norm(v) for v in (nn[0], nn[1], nn[1], nn[0])]
                ss = [shades[j], shades[j], shades[j+1], shades[j+1]]
                if np.dot(np.cross(quad[1]-quad[0], quad[2]-quad[0])+np.cross(quad[2]-quad[0], quad[3]-quad[0]), nn[0]+nn[2]) < 0:
                    quad, uv, nn, ss = quad[::-1], uv[::-1], nn[::-1], ss[::-1]
                m.face(quad, region, uv, nn if smooth else None, ss)


def fan(m, loop, y, region, metres=12., shade=1.):
    """Flat ring centre in world tiles is not needed: cover a loop with a plain texel."""
    c = loop.mean(0)
    for i in range(len(loop)):
        a, b = loop[i], loop[(i+1) % len(loop)]
        m.flat([tuple(c), tuple(a), tuple(b)], y, region, [(.5, .5), (.3, .6), (.6, .6)], shade=shade)


def grass(m, centre, axis, half, y):
    """axis: direction of the long side in the x, z plane."""
    u = np.array([math.cos(axis), math.sin(axis)])
    v = np.array([-u[1], u[0]])
    c = np.array(centre)
    pts = [tuple(c+u*a*half[0]+v*b*half[1]) for a, b in [(-1, 1), (1, 1), (1, -1), (-1, -1)]]
    m.flat(pts, y, 'pitch', [(0, 0), (1, 0), (1, 1), (0, 1)])


def frame(m, foot, line, out_dir, width, region='rib', vs=(0, 1)):
    """A curved precast frame: section `width` across, following (loop offset, height) points."""
    side = np.array([-out_dir[1], out_dir[0]])*width/2
    for (o0, y0, d0), (o1, y1, d1) in zip(line, line[1:]):
        def q(o, y, s):
            x, z = foot+out_dir*o+side*s
            return x, y, z
        v0, v1 = max(0, y0+4)/46, (y1+4)/46
        for pts, u, sh in [([q(o0, y0, 1), q(o0, y0, -1), q(o1, y1, -1), q(o1, y1, 1)], (0, .5), 1.),
                           ([q(o0-d0, y0, 1), q(o0, y0, 1), q(o1, y1, 1), q(o1-d1, y1, 1)], (.5, .9), .92),
                           ([q(o0, y0, -1), q(o0-d0, y0, -1), q(o1-d1, y1, -1), q(o1, y1, -1)], (.5, .9), .92)]:
            p = np.array(pts)
            want = np.array([out_dir[0], 0, out_dir[1]]) if u[0] == 0 else np.array([side[0], 0, side[1]])*(1 if pts[1] == q(o0, y0, 1) else -1)
            uv = [(u[0], v0), (u[1], v0), (u[1], v1), (u[0], v1)]
            if np.dot(np.cross(p[1]-p[0], p[2]-p[0]), want) < 0:
                p, uv = p[::-1], uv[::-1]
            m.face(p, region, uv, shade=sh)


def jamsil(m):
    from jamsil import build
    build(m, Plan(np.arange(80)*TAU/80, (.5, 2.5), math.radians(-6.5)))


ROOF = [(-88, -110), (-133, 53), (-104, 109), (27, 143), (77, 114), (122, -54), (92, -104), (-42, -140)]
OPEN = [(59, -58), (51, -67), (44, -75), (36, -81), (25, -86), (14, -89), (3, -90), (-7, -89), (-17, -87), (-25, -83), (-31, -81),
        (-69, 63), (-61, 73), (-53, 81), (-42, 88), (-32, 93), (-23, 95), (-11, 96), (-1, 95), (10, 92), (21, 86)]
DECK = [(136, 7), (130, -44), (110, -88), (94, -109), (51, -138), (16, -148), (-16, -150), (-55, -140), (-77, -126), (-117, -83),
        (-140, -36), (-145, 16), (-134, 66), (-122, 91), (-106, 113), (-82, 134), (-56, 149), (-30, 155), (-1, 156), (27, 150),
        (50, 139), (75, 121), (110, 83), (131, 33)]


# Across pitch, along pitch. The long axis points 15 degrees west of south.
CUP_C = np.array([-5.6, 2.2])
CUP_U = np.array([math.cos(math.pi/12), math.sin(math.pi/12)])
CUP_V = np.array([-CUP_U[1], CUP_U[0]])
FIELD = 1.4
TERRACE = 5.1
STAIR_Z, RUN, STEPS = -187., .52, 40
STAIR_Y, RISE = -1.6, (TERRACE+1.6)/STEPS
LANDING = STAIR_Z+RUN*STEPS


def at(x, z):
    return CUP_C+CUP_U*x+CUP_V*z


def pt(q, h):
    return q[0], h, q[1]


def field_detail(m, P, toe):
    # Join right at the touchline apron. A second plane under the grass breaks
    # through at long camera distances even with several centimetres of clearance.
    corners = [at(x, z) for x, z in [(-39, -58.5), (-39, 58.5), (39, 58.5), (39, -58.5)]]
    inside = P.polygon(corners)
    for q in corners:
        inside[np.argmin(np.linalg.norm(inside-q, axis=1))] = q
    for i in range(P.n):
        k = (i+1) % P.n
        m.flat([inside[i], inside[k], toe[k], toe[i]], FIELD, 'apron', shade=(1., 1., .62, .62))
    grass(m, CUP_C, math.radians(105), (58.5, 39), FIELD)

    # Subpixel geometry disappears from the air. Bake the same paint into the turf
    # for filtered coverage, keeping the crisp strip at foot level.
    turf = m.atlas.regions['pitch']
    mask = Image.new('L', (turf.w*6, turf.h*6))
    ink = ImageDraw.Draw(mask)

    def mark(points):
        m.flat([at(x, z) for x, z in points], FIELD+.014, 'lamp')
        poly = [((.5+z/117)*mask.width, (.5-x/78)*mask.height) for x, z in points]
        ink.polygon(poly, fill=255)
        ink.line(poly+poly[:1], fill=255, width=4)

    def line(x, z, w, length):
        mark([(x+i*w/2, z+j*length/2) for i, j in [(-1, -1), (-1, 1), (1, 1), (1, -1)]])

    def arc(x, z, r, a, b, count):
        def p(t, dr):
            return x+(r+dr)*math.cos(t), z+(r+dr)*math.sin(t)
        angles = np.linspace(a, b, count+1)
        for t, u in zip(angles, angles[1:]):
            mark([p(t, -.065), p(t, .065), p(u, .065), p(u, -.065)])

    line(0, 0, 68, .13)
    line(0, 0, .32, .32)
    arc(0, 0, 9.15, 0, TAU, 56)
    for s in (-1, 1):
        line(s*34, 0, .13, 105)
        line(0, s*52.5, 68, .13)
        line(0, s*41.5, .28, .28)
        angle = math.acos(5.5/9.15)
        arc(0, s*41.5, 9.15, -s*math.pi/2-angle, -s*math.pi/2+angle, 17)
        for length, width in [(16.5, 40.32), (5.5, 18.32)]:
            line(0, s*(52.5-length), width, .13)
            for side in (-1, 1):
                line(side*width/2, s*(52.5-length/2), .13, length)
        for side in (-1, 1):
            a = math.atan2(-s, -side)
            arc(34*side, 52.5*s, 1., a-math.pi/4, a+math.pi/4, 6)
            flag = at(34*side, 52.5*s)
            m.rod(pt(flag, FIELD), pt(flag, FIELD+1.55), .03, 'steel')
            m.wall(flag, flag+.4*CUP_U, FIELD+1.28, FIELD+1.55, 'lamp', shade=[(1, .38, .02)]*4)
            m.wall(flag+.4*CUP_U, flag, FIELD+1.28, FIELD+1.55, 'lamp', shade=[(1, .38, .02)]*4)

        def goal(x, y, d=0):
            return pt(at(x, s*(52.5+d)), y+FIELD)
        for side in (-1, 1):
            x = side*3.72
            m.rod(goal(x, 0), goal(x, 2.56), .069, 'steel', sides=6)
            m.rod(goal(x, .04), goal(x, .04, 2.45), .045, 'steel')
            m.rod(goal(x, 2.46), goal(x, 2.46, 1.86), .035, 'steel')
            m.rod(goal(x, .04, 2.45), goal(x, 2.46, 1.86), .04, 'steel')
        m.rod(goal(-3.76, 2.5), goal(3.76, 2.5), .069, 'steel', sides=6)
        # A coarse open net, so the back of the goal still shows the stand.
        for x in np.linspace(-3.72, 3.72, 25):
            m.rod(goal(x, 0, 2.45), goal(x, 2.46, 1.86), .014, 'steel', sides=3)
        for y in np.linspace(.06, 2.46, 9):
            z = 2.45-y*.24
            m.rod(goal(-3.72, y, z), goal(3.72, y, z), .014, 'steel', sides=3)
            for side in (-1, 1):
                m.rod(goal(side*3.72, y), goal(side*3.72, y, z), .014, 'steel', sides=3)

    coverage = np.array(mask.resize((turf.w, turf.h), Image.Resampling.BOX))/255.
    turf.color[:] = mix(turf.color, rgb('#eef2ea'), coverage[..., None])
    turf.light(1.05, '#ecf7ff')

    # Two low shelters on the west touchline and the central tunnel mouth.
    for s in (-1, 1):
        z = s*14
        m.box(at, -40.85, z, 1.85, FIELD, 2.28, 12, 'dark')
        m.box(at, -41.72, z, .14, 2.28, 3.43, 12, 'glass')
        m.box(at, -40.8, z, 2.15, 3.42, 3.62, 12, 'steel', bottom=True)
        for j in range(-6, 7, 3):
            m.rod(pt(at(-39.83, z+j), FIELD), pt(at(-39.83, z+j), 3.43), .064, 'steel')
        m.box(at, -43.95, s*3.1, 4.7, FIELD, 4.5, .25, 'wall', shade=.46)
    m.box(at, -43.93, 0, 4.8, 4.5, 4.8, 6.48, 'dark', bottom=True)
    m.wall(at(-43.75, 2.99), at(-43.75, -2.99), FIELD, 4.51, 'dark', shade=.14)


def north_gate(m):
    # The existing 36 m wide stair footprint bridges the ring road at the top.
    def span(z0, z1, y, material, shade=1., up=True):
        m.flat([at(x, z) for x, z in [(-18, z0), (-18, z1), (18, z1), (18, z0)]],
               y, material, up=up, shade=shade)

    for i in range(STEPS):
        z, y = STAIR_Z+RUN*i, STAIR_Y+RISE*i
        m.wall(at(18, z), at(-18, z), y, y+RISE, 'wall', v=(.2, .24), shade=.55)
        span(z, z+RUN, y+RISE, 'paving', (.97, .56, .56, .97))
    span(LANDING, -146, TERRACE+.018, 'paving')
    span(LANDING, -149, TERRACE-.65, 'wall', .48, up=False)
    m.wall(at(-18, LANDING), at(18, LANDING), -4, TERRACE-.65, 'wall')
    for s in (-1, 1):
        x = s*18
        m.wall(at(x, -149 if s > 0 else LANDING), at(x, LANDING if s > 0 else -149),
               TERRACE-.65, TERRACE, 'wall')
        cheek = [pt(at(x, STAIR_Z), -3), pt(at(x, LANDING), -3),
                 pt(at(x, LANDING), TERRACE+.16), pt(at(x, STAIR_Z), STAIR_Y+.16)]
        m.face(cheek[::-1] if s > 0 else cheek, 'wall')
    for x in np.linspace(-17.94, 17.94, 8):
        def hand(i, h):
            return pt(at(x, STAIR_Z+RUN*i), STAIR_Y+RISE*i+h)
        for h in (.54, 1.):
            m.rod(hand(0, h), hand(STEPS, h), .055, 'steel')
        for i in range(0, STEPS+1, 5):
            m.rod(hand(i, 0), hand(i, 1), .052, 'steel')
        if abs(x) > 17:
            for h in (.54, 1.):
                m.rod(hand(STEPS, h), pt(at(x, -146), TERRACE+h), .055, 'steel')
            for z in range(-165, -146, 3):
                m.rod(pt(at(x, z), TERRACE), pt(at(x, z), TERRACE+1), .05, 'steel')

    # North entrance, deep shade below the projecting fascia.
    for s in (-1, 1):
        x = s*(18+PORTAL)/2
        m.wall(at(x+6.3, -115), at(x-6.3, -115), TERRACE, 9.65, 'glass', shade=.58)
        for u in np.linspace(PORTAL+.08, 17.92, 9):
            m.box(at, s*u, -115.18, .083, TERRACE, 9.62, .14, 'steel', sides='new', top=False, shade=.55)
        for y in (6.4, 8.34):
            m.box(at, x, -115.25, 12.6, y, y+.08, .13, 'steel', sides='n', shade=.55)
        for u in (6, 12, 18):
            m.box(at, s*u, -117.3, .65, TERRACE, 10.1, .72, 'rib')
    m.box(at, 0, -117, 37, 9.65, 10.26, 7, 'steel', bottom=True, shade=.7)
    m.box(at, 0, -118.8, 35, 10.22, 13.04, .55, 'dark', sides='esw')
    m.wall(at(17.5, -119.075), at(-17.5, -119.075), 10.22, 13.04, 'gate')
    for x in (-12, -6, 0, 6, 12):
        m.box(at, x, -116.6, 4.9, 9.56, 9.66, .35, 'lamp', sides='', top=False, bottom=True)


# Estimated visitor route. The front concourse runs all the way around the pitch.
PORTAL, LINTEL, FRONT = 5.4, 9.65, 2.55
NORTH = 46
GAP = (NORTH, NORTH+1)
AISLE, LOWER_ROWS = .99, 29
LOWER_Z, CROSS_Z = -64.36, -70.8
INNER_Z = CROSS_Z-15*RUN
LOW_STEP, HIGH_STEP = (FRONT-FIELD)/7, (TERRACE-FRONT)/15
CUT = (LINTEL-FRONT)/(12.4-FRONT)


def split_north(loop):
    """Insert door jambs in the two edges that meet on the north axis."""
    p = loop[NORTH]
    assert abs((p-CUP_C)@CUP_U) < .001

    def jamb(i):
        q = loop[NORTH+i]
        return mix(p, q, PORTAL/abs((q-p)@CUP_U))
    return np.vstack((loop[:NORTH], jamb(-1), p, jamb(1), loop[NORTH+1:]))


def passage(m, cut):
    # Backlit wayfinding, expansion joints, skirting and ceiling beams.
    end = (split_north(cut)[NORTH]-CUP_C)@CUP_V
    def slab(a, b, h, material, shade=1., up=True):
        m.flat([at(-PORTAL, a), at(-PORTAL, b), at(PORTAL, b), at(PORTAL, a)],
               h, material, shade=shade, up=up)
    slab(-115, end, 9.42, 'soffit', .49, False)
    m.wall(at(-PORTAL, end), at(PORTAL, end), 9.03, LINTEL+.04, 'dark')
    m.wall(at(PORTAL, -115), at(-PORTAL, -115), 9.42, LINTEL, 'dark')
    for i in range(5):
        a, b = mix(-115, end, i/5), mix(-115, end, (i+1)/5)
        z = (a+b)/2
        k = [.85, .68, .64, .73, .88][i]
        slab(a, b, TERRACE+.025, 'paving', (.6*k, .6*k, k, k))
        m.box(at, 0, a+.14, 10.8, 9.04, 9.43, .28, 'rib', sides='ns', top=False, bottom=True, shade=.52)
        for s in (-1, 1):
            x = s*PORTAL
            p, q = (at(x, a), at(x, b)) if s == 1 else (at(x, b), at(x, a))
            m.wall(p, q, TERRACE, 9.46, 'wall', shade=(.28, .28, .78, .78))
            x -= s*.07
            m.box(at, x, z, .16, TERRACE, 5.52, b-a, 'dark', sides='we')
            m.box(at, x, z, .15, 6.22, 6.87, b-a, 'band', sides='we', bottom=True)
            m.box(at, x-.06*s, a+.18, .35, TERRACE, 9.18, .36, 'rib', top=False, shade=.66)
            m.box(at, s*2.85, z, .53, 9.21, 9.45, 4.65, 'dark', top=False)
            m.box(at, s*2.85, z, .34, 9.18, 9.22, 4.45, 'lamp', sides='', top=False, bottom=True)
            m.box(at, s*4.74, z, .13, TERRACE+.03, TERRACE+.047, b-a, 'safety', sides='')
            if i in (0, 2, 4):
                m.wall(at(s*5.30, z-s*.79), at(s*5.30, z+s*.79), 6.98, 8.56, 'sector')
    for z in (-113.5, end-.55):
        m.box(at, 0, z, 4.65, 8.01, 8.95, .21, 'dark', sides='ew', bottom=True)
        m.wall(at(-2.325, z+.105), at(2.325, z+.105), 8.01, 8.95, 'exit')
        m.wall(at(2.325, z-.105), at(-2.325, z-.105), 8.01, 8.95, 'north')
        for x in (-1.96, 1.96):
            m.rod(pt(at(x, z), 8.94), pt(at(x, z), 9.43), .033, 'steel')
    slab(end, INNER_Z, TERRACE+.025, 'paving', (.72, .96, .96, .72))
    for s in (-1, 1):
        x = s*PORTAL
        # Close the cut face under the seats right up to the first full row.
        side = [pt(at(x, end), FRONT), pt(at(x, CROSS_Z), FRONT), pt(at(x, end), LINTEL+.08)]
        m.face(side[::s], 'wall', shade=.58)
        # A continuous stringer under the railing, including the landing.
        for a, b, h, y in [(end, INNER_Z, TERRACE, TERRACE), (INNER_Z, CROSS_Z, TERRACE, FRONT)]:
            face = [pt(at(x, a), FRONT-.04), pt(at(x, b), FRONT-.04),
                    pt(at(x, b), y+.25), pt(at(x, a), h+.25)]
            m.face(face[::s], 'rib', shade=.78)
            m.rod(pt(at(x, a), h+.25), pt(at(x, b), y+.25), .13, 'steel')
    # Guard in front of the first row above the entrance.
    for h in (.44, .91):
        m.rod(pt(at(-PORTAL, end), LINTEL+h), pt(at(PORTAL, end), LINTEL+h), .047, 'steel')
    for x in np.linspace(-PORTAL, PORTAL, 9):
        m.rod(pt(at(x, end), LINTEL-.04), pt(at(x, end), LINTEL+.91), .042, 'steel')
    # Two flights separated by the cross aisle. No barrier at either turn.
    for start, y, rise, count in [(LOWER_Z, FIELD, LOW_STEP, 7), (CROSS_Z, FRONT, HIGH_STEP, 15)]:
        for i in range(count):
            z, h = start-i*RUN, y+i*rise
            m.wall(at(-PORTAL, z), at(PORTAL, z), h, h+rise, 'wall', v=(.07, .11), shade=.56)
            slab(z, z-.063, h+rise, 'safety')
            slab(z-.063, z-RUN, h+rise, 'paving', (.95, .64, .64, .95))
        for s in (-1, 1):
            x = s*(PORTAL-.38)
            def rail(i, offset):
                return pt(at(x, start-i*RUN), y+i*rise+offset)
            for offset in (.56, 1.):
                m.rod(rail(0, offset), rail(count, offset), .048, 'steel', sides=8)
                if count == 15:
                    m.rod(rail(count, offset), pt(at(x, end), TERRACE+offset), .048, 'steel')
            for j in np.linspace(0, count, 1+math.ceil(count/3)):
                m.rod(rail(j, 0), rail(j, 1), .044, 'steel')
            if count == 7:
                m.face([pt(at(s*PORTAL, start), FIELD), pt(at(s*PORTAL, -68), FIELD),
                        pt(at(s*PORTAL, -68), FRONT+.03)][::-s], 'wall')
            else:
                for z in np.linspace(INNER_Z, end, 4)[1:]:
                    m.rod(pt(at(x, z), TERRACE), pt(at(x, z), TERRACE+1), .044, 'steel')


def bowl(m, P, body):
    toe = P.ellipse(68, 44, 7)
    field_detail(m, P, toe)
    walk = toe+2.8*P.dirs
    mid = mix(toe, body, .49)
    upper = mix(toe, body, .47)
    back = mix(toe, body, .965)
    cut = mix(walk, mid, CUT)
    lip = split_north(toe)
    sweep(m, [(lip, FIELD-.05), (lip, FRONT)], 'dark', 'in', 32, skip=GAP)
    sweep(m, [(toe, FRONT), (walk, FRONT)], 'paving', 'up', 12, (0, .23), shade=(.94, .62))
    sweep(m, [(split_north(walk), FRONT), (split_north(cut), LINTEL)],
          'seats', 'up', 20, (0, CUT), shade=(.95, .74), skip=GAP)
    sweep(m, [(cut, LINTEL), (mid, 12.4)], 'seats', 'up', 20, (CUT, 1), shade=(.74, .48))
    passage(m, cut)
    sweep(m, [(mid, 12.4), (mid, 15.4)], 'glass', 'in', 12, shade=.66)
    sweep(m, [(mid, 15.4), (upper, 15.4)], 'dark', 'down', 34)
    sweep(m, [(upper, 15.4), (upper, 16.47)], 'rib', 'in', 20, (.44, .49))
    sweep(m, [(upper, 16.47), (back, 29.3)], 'seats', 'up', 20, shade=(.9, .39))
    sweep(m, [(back, 29.3), (back, 31.65)], 'dark', 'in', 32)
    # Freestanding video boards in the end stands, never a fictional match result.
    for s in (-1, 1):
        m.box(at, 0, s*101.1, 25.8, 24.05, 31.84, 1.65, 'dark', bottom=True)
        m.wall(at(12.4*s, 100.25*s), at(-12.4*s, 100.25*s), 24.47, 31.44, 'board')
        for x in (-9.6, 9.6):
            m.box(at, x, 101*s, .76, 21, 24.06, .85, 'steel', shade=.4)


def canopy(m, P, rim, edge, deck):
    # Eight samples per catenary, four strips from the lighting gantry to the outer hem.
    # A shallow valley down each bay, then a sharper fold over the radial truss.
    n = len(edge)
    bay = np.arange(n) % 8 / 8
    tension = (2*bay-1)**2
    top = []
    for t, y, lift in [(0, 35.8, 1.6), (.18, 36.65, 2.75), (.55, 35.8, 4.7),
                       (.84, 32.6, 4.7), (1, 30.5, 2.8)]:
        loop = mix(rim, edge, t)
        top.append(np.column_stack([loop[:, 0], y+lift*tension, loop[:, 1]]))

    # Smooth the stretched fabric between the sharp ridges. Keep two distinct normals
    # at each girder rather than interpolating through the fold.
    normals = []
    for i in range(0, n, 8):
        indices = np.arange(i, i+9) % n
        along, across = np.gradient(np.array(top)[:, indices], axis=(0, 1))
        ns = np.cross(across, along)
        normals.append(ns/np.linalg.norm(ns, axis=-1, keepdims=True))

    for j, (a, b) in enumerate(zip(top, top[1:])):
        for i in range(n):
            k = (i+1) % n
            u = bay[i]
            v, w = (0, .18, .55, .84)[j], (.18, .55, .84, 1)[j]
            uv = [(u, v), (u+.125, v), (u+.125, w), (u, w)]
            pts = np.array([a[i], a[k], b[k], b[i]])
            shade = [1-.22*tension[q] for q in (i, k, k, i)]
            ns, l = normals[i//8], i % 8
            nn = np.array([ns[j,l], ns[j,l+1], ns[j+1,l+1], ns[j+1,l]])
            m.face(pts, 'roof', uv, nn, shade)
            m.face(pts[::-1]-[0, .24, 0], 'soffit', uv[::-1], -nn[::-1], (1., .94, .84, .68)[j])
    for i in range(n):
        k = (i+1) % n
        def trim(row, a, b, y0, y1, region, shade):
            p, q = row[a], row[b]
            m.face([p-[0, y0, 0], q-[0, y0, 0], q-[0, y1, 0], p-[0, y1, 0]],
                   region, shade=shade)
        trim(top[-1], k, i, .62, -.08, 'steel', .83)
        trim(top[0], i, k, 1.62, -.24, 'track', .87)
        # Banks tilted towards the turf under the inner fascia.
        a, b = top[0][i], top[0][k]
        m.face([a-[0, 2.86, 0], b-[0, 2.86, 0],
                pt(rim[k]-P.dirs[k]*.7, b[1]-1.5), pt(rim[i]-P.dirs[i]*.7, a[1]-1.5)],
               'lights')

    def tube(a, b, size, shade=.86):
        m.rod(a, b, size, 'steel', sides=3, shade=shade)
    for i in range(0, n, 8):
        out = P.dirs[i]
        tangent = np.array([-out[1], out[0]])
        root = edge[i]-out*3.8
        head = edge[i]+out*2.
        # The twin legs and their large cross braces read against the sky from the plaza.
        for s in (-1, 1):
            p = root+s*1.6*tangent
            h = head+s*.84*tangent
            m.rod(pt(p, TERRACE), pt(h, 49.4), .59, 'steel', sides=5, end=.42)
            anchor = mix(edge[i], deck[i], .78)+s*tangent*4.1
            m.rod(pt(anchor, TERRACE), pt(anchor, TERRACE+1.3), .8, 'wall', sides=3)
            tube(pt(h, 48.6), pt(anchor, TERRACE+1.3), .13, .58)
            for j in (1, 2):
                tube(pt(h, 48.6), top[j][i]+[0, 2.5, 0], .12, .54)
        for j in range(6):
            t = .5+j*.098
            c, w = mix(root, head, t), tangent*(1.6-.76*t)
            y = mix(TERRACE, 49.4, t)
            tube(pt(c-w, y), pt(c+w, y), .23)
            if j < 5:
                sign = (-1)**j
                tube(pt(c+sign*w, y), pt(mix(root, head, t+.098)-sign*w, y+4.34), .155)
        tube(pt(root, TERRACE+.12), pt(edge[i]-out*13.8, 21.1), .48)
        # A raised bowstring girder with a triangular web above the fabric.
        chords = [row[i]+[0, h, 0] for row, h in zip(top, [0, 2.5, 2.5, 1.7, 0])]
        for j in range(4):
            tube(chords[j], chords[j+1], .33)
            tube(top[j][i], top[j+1][i], .25, .57)
            if j in (1, 2):
                valley = mix(top[j][i], top[j+1][i], .5)
                tube(chords[j], valley, .17)
                tube(valley, chords[j+1], .17)
            # Lower chord and vertical hangers from the underside of the membrane.
            tube(top[j][i]-[0, 2.24, 0], top[j+1][i]-[0, 2.24, 0], .27)
            tube(top[j][i]-[0, 2.24, 0], top[j+1][i], .14)


def cup_plan():
    # One mast on each chamfer, four on each long edge and two on each end.
    half = [(109, 22), (109, 66), (89, 108), (35, 129),
            (-35, 129), (-89, 108), (-109, 66), (-109, 22)]
    ang = np.unwrap([math.atan2(z, x) for x, z in half+[(-x, -z) for x, z in half]])
    full = np.interp(np.arange(128)/8, np.arange(17), np.r_[ang, ang[0]+TAU])
    P = Plan(full-math.pi/2, CUP_C, math.radians(105))
    roof, opening, deck = P.polygon(ROOF), P.polygon(OPEN), P.polygon(DECK)
    return P, roof, opening, deck


def worldcup(m):
    P, roof, opening, deck = cup_plan()
    canopy(m, P, opening, roof, deck)
    # The stands and the facade share a coarser ring below the membrane.
    P = Plan(P.t[::2], CUP_C, math.radians(105))
    deck = deck[::2]
    body = mix(CUP_C, roof[::2], .885)
    bowl(m, P, body)
    low = mix(CUP_C, body, .965)
    ring = mix(low, deck, .42)
    sweep(m, [(low, TERRACE), (ring, TERRACE), (deck, TERRACE)], 'paving', 'up', 16,
          shade=(.36, .93, 1))
    sweep(m, [(deck, -6.), (deck, TERRACE)], 'wall', 'out', 16)
    # Keep the north stair head open between its railings.
    skip = [i for i, q in enumerate(deck) if (q-CUP_C)@CUP_V < -140 and
            abs(((q+deck[(i+1) % len(deck)])/2-CUP_C)@CUP_U) < 20]
    for face in ('in', 'out'):
        ledge = deck if face == 'out' else deck-.2*P.dirs
        sweep(m, [(ledge, TERRACE), (ledge, TERRACE+1.02)], 'glass', face, 14,
              (.08, .45), skip=skip)
    window = mix(CUP_C, body, .985)
    lintel = mix(low, window, (LINTEL-TERRACE)/(15.6-TERRACE))
    sweep(m, [(split_north(low), TERRACE), (split_north(lintel), LINTEL)],
          'bay', 'out', 20, (0, .15), shade=(.86, .78), skip=GAP)
    sweep(m, [(lintel, LINTEL), (window, 15.6), (body, 21.2)],
          'bay', 'out', 20, (.15, .35, .54), shade=(.78, .68, .42))
    # Raked concrete underside of the upper stand. Recessed clerestory below the eaves.
    cap = mix(CUP_C, body, 1.062)
    sweep(m, [(body, 21.2), (cap, 28.6)], 'wall', 'out', 11, shade=(.56, .92))
    sweep(m, [(cap, 28.6), (cap, 29.42)], 'steel', 'out', 12)
    sweep(m, [(body, 28.55), (body, 31.9)], 'glass', 'out', 15, shade=.43)
    # Overhanging lower balcony with a lit soffit and slender parapet.
    balcony = body+1.82*P.dirs
    sweep(m, [(mix(CUP_C, body, .975), 15.18), (balcony, 15.18)], 'wall', 'down', 25, shade=.48)
    sweep(m, [(balcony, 15.18), (balcony, 15.93)], 'rib', 'out', 20, (.23, .26))
    for i, out in enumerate(P.dirs):
        if i == NORTH:
            continue
        frame(m, low[i]+out*.8, [(0, TERRACE, 1.2), (3, 20.7, 1.8), (10.8, 29.4, 1.4)],
              out, 1.28 if i % 4 == 0 else .77)
    north_gate(m)


def walls(key):
    """Collision and walkways for landmarks-meta.json, in the game's axes."""
    cup = key == 'worldcup'
    P = Plan(np.arange(24)*TAU/24, (-5.6, 2.2) if cup else (.5, 2.5), math.radians(105 if cup else -6.5))
    if cup:
        full, roof, _, deck = cup_plan()
        P = Plan(full.t[::2], CUP_C, math.radians(105))
        toe, foot, deck = P.ellipse(68, 44, 7), mix(CUP_C, roof[::2], .885*.975), deck[::2]
    else:
        toe, foot = P.ellipse(60, 103, 2.3), P.ellipse(105, 122)
    def rounded(value):
        # The shared landmark patches round-trip the catalogue with JS number formatting.
        v = round(float(value), 2)
        return int(v) if v.is_integer() else v

    def r(*points):
        return [[rounded(v) for v in q] for q in points]
    def bands(a, b, h, gap=()):
        return [{'pts': r(a[i], b[i], b[(i+1) % len(a)], a[(i+1) % len(a)]), 'h': h}
                for i in range(len(a)) if i not in gap]
    if not cup:
        from jamsil import FIELD as JAMSIL_FIELD, CAULDRON
        centre = P.c+CAULDRON*P.dirs[0]
        return {'coll': bands(toe, foot, 30)+[{'pts': r(*(centre+2*P.dirs[::3])), 'h': 19.4}],
                'plat': [{'pts': r(*toe), 'h': JAMSIL_FIELD}]}

    walk = toe+2.8*P.dirs
    out = {'coll': bands(split_north(walk), split_north(foot), 30, GAP)}
    out['coll'] += bands(split_north(toe), split_north(toe+.10*P.dirs), FRONT+.72, GAP)
    out['coll'] += bands(foot, deck, 5)
    out['plat'] = bands(foot, deck, TERRACE)+bands(toe, walk, FRONT)

    # Alternate stair and vomitory bays. Cut the seats out of the walkable
    # width on both sides of each stair. The glass at the top closes each run.
    mid = mix(toe, mix(CUP_C, roof[::2], .885), .49)
    rise = (12.4-FRONT)/(2*LOWER_ROWS)
    for i in range(0, P.n, 4):
        def edges(loop):
            def edge(j):
                d = loop[j % P.n]-loop[i]
                return loop[i]+AISLE*d/np.linalg.norm(d)
            return edge(i-1), edge(i+1)
        a, b = edges(walk)
        c, d = edges(foot)
        left, right = out['coll'][(i-1) % P.n]['pts'], out['coll'][i]['pts']
        left[2:] = r(c, a)
        right[:2] = r(b, d)
        p, q = edges(mid)
        out['coll'].append({'pts': r(p, c, d, q), 'h': 15.4})
        # Height changes perpendicular to the nose, including the raked corners.
        normal = np.array([a[1]-b[1], b[0]-a[0]])
        dx, dz = normal*(12.4-FRONT)/np.dot(normal, mid[i]-walk[i])
        out['plat'].append({'pts': r(a, b, q, p), 'slope': [
            FRONT+.043+rise, dz, -walk[i, 1], dx, -walk[i, 0], rise]})

    def rect(z0, z1, left=-18, right=18):
        return r(at(left, z0), at(right, z0), at(right, z1), at(left, z1))

    def flight(z, depth, y, rise):
        base = at(0, z)
        dx, dz = -CUP_V*rise/RUN
        return {'pts': rect(z+.01, z-depth-.01, -PORTAL, PORTAL),
                'slope': [y+rise, dz, -base[1], dx, -base[0], rise]}
    base = at(0, STAIR_Z)
    dx, dz = CUP_V*RISE/RUN
    out['plat'] += [
        {'pts': r(*toe), 'h': FIELD},
        {'pts': rect(STAIR_Z, LANDING),
         'slope': [STAIR_Y+RISE, dz, -base[1], dx, -base[0], RISE]},
        {'pts': rect(LANDING, -145), 'h': TERRACE},
        {'pts': rect(-115.5, INNER_Z+.01, -PORTAL, PORTAL), 'h': TERRACE},
        flight(CROSS_Z, 15*RUN, FRONT, HIGH_STEP),
        flight(LOWER_Z, 7*RUN, FIELD, LOW_STEP),
    ]
    out['coll'] += [
        {'pts': rect(LANDING, -149), 'low': round(TERRACE-.65, 2), 'h': TERRACE},
        {'pts': rect(-115, -109, -18, -PORTAL), 'h': LINTEL},
        {'pts': rect(-115, -109, PORTAL, 18), 'h': LINTEL},
        {'pts': rect(-115, -85, -PORTAL, PORTAL), 'low': 9.04, 'h': 12.4},
    ]
    for i in range(5, STEPS, 5):
        out['coll'].append({'pts': rect(STAIR_Z+i*RUN, STAIR_Z+(i+5)*RUN),
                            'h': round(STAIR_Y+i*RISE, 3)})
    return out


if __name__ == '__main__':
    if '--walls' in sys.argv:
        import json
        print(json.dumps({k: walls(k) for k in ('jamsil-stadium', 'worldcup')}))
        sys.exit()
    key = next(a for a in sys.argv[1:] if a in ('jamsil-stadium', 'worldcup'))
    out = next((Path(a).resolve() for a in sys.argv[1:] if a.endswith('.glb')), ROOT/'public/models/heroes'/(key+'.glb'))
    model = Model(paint(key == 'worldcup'))
    (worldcup if key == 'worldcup' else jamsil)(model)
    export(model, out, key.replace('-', '_'))
    if '--site' in sys.argv and key == 'worldcup':
        import json
        # Bind the runtime seats to exactly the same rings as the static fallback.
        full, roof, _, _ = cup_plan()
        P = Plan(full.t[::2], CUP_C, math.radians(105))
        toe = P.ellipse(68, 44, 7)
        body = mix(CUP_C, roof[::2], .885)
        rings = [toe, toe+2.8*P.dirs, mix(toe, body, .49), mix(toe, body, .47), mix(toe, body, .965)]
        plan = dict(rings=np.round(np.hstack(rings), 4).tolist(), portal=PORTAL, cut=CUT,
                    north=NORTH, aisle=AISLE, lowerRows=LOWER_ROWS)
        (ROOT/'src/landmarks/worldcup-layout.json').write_text(json.dumps(plan, separators=(',', ':'))+'\n')
        path = ROOT/'public/data/landmarks-meta.json'
        data = path.read_text()
        pos = data.index('{"id":"worldcup",')
        site, end = json.JSONDecoder().raw_decode(data, pos)
        site.update(walls(key), r=192, emissiveNight=1.75)
        path.write_text(data[:pos]+json.dumps(site, separators=(',', ':'), ensure_ascii=False)+data[end:])

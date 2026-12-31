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
"""
import math
import sys
from pathlib import Path

import numpy as np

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


def paint(cup):
    if not cup:
        from jamsil_paint import paint as stadium_paint
        return stadium_paint()
    a = Atlas(1024, 1024, 4)
    # Seats: rows .8 m deep, seats .5 m wide, an aisle every 10 m, blocks in a few colours.
    r = a.region('seats', 0, 0, 512, 448, (30., 26.)).fill('#8d8a83', .8)
    colours = ['#a5272b', '#b02d2c', '#8f2429', '#c5a13a', '#2c4a86']
    weights = [.42, .26, .18, .07, .07]
    row = (r.Y//.8).astype(int)
    seat = (r.X//.5).astype(int)
    block = rng.choice(5, size=(12, 3), p=weights)
    shade = 1+rng.normal(0, .07, (40, 70))
    tone = np.array([rgb(c) for c in colours])
    pick = block[np.clip(row//3, 0, 11), np.clip((r.X//10).astype(int), 0, 2)]
    y, x = r.Y % .8, r.X % .5
    chair = (y > .28) & (y < .72) & (x > .05) & (x < .45)
    aisle = np.minimum(r.X % 10, 10-r.X % 10) < .6
    r.color[:] = np.where((chair & ~aisle)[..., None], tone[pick]*shade[np.clip(row, 0, 39), np.clip(seat, 0, 69)][..., None], r.color)
    r.color[(y < .12) & ~aisle] *= .55
    r.color[aisle & (y % .4 < .1)] *= .7
    r.height[:] = np.where(chair & ~aisle, .10*(y-.28)/.44, -.10*(y < .12))
    r.shade(1+.18*(noise(rng, *r.X.shape, 70)-.5))
    r.light(np.full(r.X.shape, .42), '#eef3ff')
    # Pitch with mown bands and white lines, long side along x.
    L, W = 116., 76.
    r = a.region('pitch', 512, 0, 512, 336, (L, W)).fill('#4d7a35', .95)
    r.shade((1+.10*np.sign(np.sin((r.X-L/2)*math.pi/5.25)))*(1+.16*(noise(rng, *r.X.shape, 60)-.5)+.03*rng.normal(0, 1, r.X.shape)))
    X, Y = np.abs(r.X-L/2), np.abs(r.Y-W/2)
    t = .16
    ink = np.zeros(X.shape, bool)
    for hx, hy, off in [(52.5, 34, 0), (16.5, 20.16, 1), (5.5, 9.16, 1)]:
        if off:
            u = 52.5-X
            ink |= ((np.abs(u-hx) < t) & (Y < hy)) | ((np.abs(Y-hy) < t) & (u > 0) & (u < hx))
        else:
            ink |= ((np.abs(X-hx) < t) & (Y < hy)) | ((np.abs(Y-hy) < t) & (X < hx))
    ink |= (X < t) & (Y < 34)
    ink |= np.abs(np.hypot(X, Y)-9.15) < t
    ink |= (np.abs(np.hypot(X-41.5, Y)-9.15) < t) & (X < 36)
    r.color[ink] = rgb('#e6eadf')
    r.light(np.full(X.shape, .62), '#f2f6ff')
    # Green apron around the World Cup pitch.
    r = a.region('track', 512, 336, 512, 52, (60., 11.)).fill('#58803f', .9)
    r.shade(1+.12*(noise(rng, *r.X.shape, 30)-.5))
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


def worldcup(m):
    c = np.array([-5.6, 2.2])
    turn = math.radians(105)            # long side of the pitch in the x, z plane
    # Sixteen masts at equal steps along the roof edge, three plan points per bay between them.
    corner = np.array(ROOF, float)
    edge = np.r_[corner, corner[:1]]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(edge, axis=0), axis=1))]
    masts = [np.array([np.interp(q, s, edge[:, 0]), np.interp(q, s, edge[:, 1])]) for q in (np.arange(16)+.5)*s[-1]/16]
    ang = np.unwrap([math.atan2(p[1]-c[1], p[0]-c[0]) for p in masts])
    if ang[-1] < ang[0]:
        masts, ang = masts[::-1], ang[::-1]
    ang = np.r_[ang, ang[0]+TAU]
    full = np.concatenate([np.linspace(a, b, 5)[:-1] for a, b in zip(ang, ang[1:])])
    P = Plan(full-turn, c, turn)
    roof, open_, deck = P.polygon(ROOF), P.polygon(OPEN), P.polygon(DECK)
    y0, field = 5.1, 1.35
    bow = np.tile([1., .42, 0., .42], 16)       # fabric pulled up at each mast
    # Pitch and stands.
    toe = P.ellipse(65, 41, 5)
    fan(m, toe, field-.05, 'dark')
    sweep(m, [(P.c+(toe-P.c)*.02, field), (toe, field)], 'track', 'up', 60, (.02, .9))
    grass(m, (-7.8, 8.1), turn, (58., 38.), field+.05)
    sweep(m, [(toe, field), (toe, field+1.2)], 'wall', 'in', 16, (0, .15))
    body = mix(P.c, roof, .885)
    mid = mix(toe, body, .46)
    mid2 = mix(toe, body, .49)
    back = mix(toe, body, .93)
    sweep(m, [(toe, field+1.2), (mid, 12.)], 'seats', 'up', 30, (0, .95), shade=(1, .85))
    sweep(m, [(mid, 12.), (mid, 14.9)], 'glass', 'in', 12, shade=.8)
    sweep(m, [(mid, 14.9), (mid, 15.9)], 'wall', 'in', 16, (0, .125))
    sweep(m, [(mid, 15.9), (mid2, 15.9)], 'paving', 'up', 12, (0, .12))
    sweep(m, [(mid2, 15.9), (back, 29.)], 'seats', 'up', 30, (0, .9), shade=(.9, .6))
    sweep(m, [(back, 29.), (back, 32.)], 'wall', 'in', 16, (0, .4), shade=.6)
    # Deck, its wall and the outside of the building.
    low = mix(P.c, body, .965)
    rings = [mix(low, deck, k/3) for k in range(4)]
    for k in range(3):
        sweep(m, [(rings[k], y0), (rings[k+1], y0)], 'paving', 'up', 12, shade=(.6, .95) if k == 0 else (.95, 1))
    sweep(m, [(deck, -6.), (deck, 2.)], 'wall', 'out', 16, (0, 1))
    sweep(m, [(deck, 2.), (deck, y0)], 'wall', 'out', 16, (0, .39))
    sweep(m, [(deck, y0), (deck, y0+1.1)], 'glass', 'out', 12, (.1, .5))
    sweep(m, [(mix(P.c, deck, .998), y0), (mix(P.c, deck, .998), y0+1.1)], 'glass', 'in', 12, (.1, .5))
    sweep(m, [(low, y0), (mix(P.c, body, .985), y0+9.), (body, y0+19.), (mix(P.c, body, 1.02), 30.6)], 'bay', 'out', 20,
          (0, .30, .63, .83), shade=(.85, 1, .95, .7))
    # Sail roof: outer edge low, inner edge high and clear.
    lip = mix(open_, roof, .16)
    ridge = lambda base, k: base+bow*k
    sweep(m, [(open_, ridge(37.2, .8)), (lip, ridge(37.0, 1.2)), (mix(open_, roof, .55), ridge(35.2, 3.2)), (roof, ridge(31.4, 1.6))],
          'roof', 'up', 20, (0, .15, .55, 1), shade=(.86, .98, 1, 1))
    sweep(m, [(open_, ridge(36.9, .8)), (lip, ridge(36.6, 1.2)), (mix(open_, roof, .55), ridge(34.8, 3.2)), (roof, ridge(31.0, 1.6))],
          'soffit', 'down', 20, (0, .15, .55, 1), shade=(1, .95, .85, .7))
    for loop, base, k, f in [(open_, 36.9, .8, 'in'), (roof, 31.0, 1.6, 'out')]:
        sweep(m, [(loop, ridge(base, k)), (loop, ridge(base+.5, k))], 'steel', f, 8)
    sweep(m, [(mix(open_, roof, .03), ridge(36.7, .8)), (mix(open_, roof, .05), ridge(36.65, .85))], 'lamp', 'down', 6)
    for i in range(0, 64, 4):
        out = P.dirs[i]
        r, o = roof[i], open_[i]
        # Leaning lattice-like mast, forestays to the roof truss, back stays to the deck.
        foot, head = mix(P.c, roof[i], .955), mix(P.c, roof[i], 1.035)
        f3, h3 = (foot[0], y0, foot[1]), (head[0], 50., head[1])
        side = np.array([-out[1], out[0]])*.75
        for sg in (-1, 1):
            m.rod((foot[0]+side[0]*sg, y0, foot[1]+side[1]*sg), h3, .42, 'steel', sides=6, end=.22, shade=.97)
        for t in np.linspace(.12, .85, 8):
            a = np.array(f3)*(1-t)+np.array(h3)*t
            w = side*(1-t)
            m.rod((a[0]-w[0], a[1], a[2]-w[1]), (a[0]+w[0], a[1], a[2]+w[1]), .12, 'steel')
        for k, y in [(.08, 38.2), (.36, 38.4), (.68, 36.6)]:
            q = mix(o, r, k)
            m.rod((head[0], 49.4, head[1]), (q[0], y, q[1]), .09, 'steel')
        q = mix(P.c, roof[i], 1.075)
        m.rod((head[0], 49.4, head[1]), (q[0], y0, q[1]), .11, 'steel')
        m.rod((q[0], y0-.1, q[1]), (q[0], y0+.9, q[1]), .7, 'wall', sides=6)
        # Truss below the fabric, back wall to the lip.
        tr = [mix(o, r, k) for k in (.04, .36, .68, 1.)]
        hi, lo = [37.3, 37.7, 36.0, 32.2], [36.6, 34.6, 31.8, 30.9]
        for j in range(3):
            A, B = tr[j], tr[j+1]
            m.rod((A[0], lo[j], A[1]), (B[0], lo[j+1], B[1]), .26, 'steel')
            m.rod((B[0], lo[j+1], B[1]), (A[0], hi[j]-.4, A[1]), .13, 'steel')
            m.rod((B[0], lo[j+1], B[1]), (B[0], hi[j+1]-.4, B[1]), .13, 'steel')
        line = [(0, y0, 1.6), (3., y0+12, 1.8), (6.5, 30.2, 2.4)]
        frame(m, low[i]+out*1.2, line, out, 1.4)
        j = (i+2) % 64
        frame(m, low[j]+P.dirs[j]*1.2, line, P.dirs[j], .9)


def walls(key):
    """Collision and walkways for landmarks-meta.json, in the game's axes."""
    cup = key == 'worldcup'
    P = Plan(np.arange(24)*TAU/24, (-5.6, 2.2) if cup else (.5, 2.5), math.radians(105 if cup else -6.5))
    if cup:
        toe, foot, deck = P.ellipse(65, 41, 5), mix(P.c, P.polygon(ROOF), .885*.975), P.polygon(DECK)
    else:
        toe, foot = P.ellipse(60, 103, 2.3), P.ellipse(105, 122)
    r = lambda *p: [[round(float(v), 2) for v in q] for q in p]
    n = [(i, (i+1) % 24) for i in range(24)]
    # The low steps at Sangam start before the solid wall. Jamsil has a
    # vertical rail at the first row, right at the edge of the apron.
    boundary = mix(toe, foot, .3) if cup else toe
    out = {'coll': [{'pts': r(boundary[i], foot[i], foot[j], boundary[j]), 'h': 30} for i, j in n]}
    if cup:
        out['coll'] += [{'pts': r(foot[i], deck[i], deck[j], foot[j]), 'h': 5} for i, j in n]
        out['plat'] = [{'pts': r(foot[i], deck[i], deck[j], foot[j]), 'h': 5.1} for i, j in n]
        out['plat'].append({'pts': r(*toe), 'h': 1.4})
    else:
        from jamsil import FIELD, CAULDRON
        centre = P.c+CAULDRON*P.dirs[0]
        out['coll'].append({'pts': r(*(centre+2*P.dirs[::3])), 'h': 19.4})
        out['plat'] = [{'pts': r(*toe), 'h': FIELD}]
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

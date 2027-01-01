"""Shoes built around a foot: one upper, one sole and a few lines each. Own designs, no brand marks.

A shoe is described by curves along the foot (s = 0 at the heel, 1 at the toe): how wide and high the upper is, where it opens
and how the sole runs. Only the left shoe is modelled, the right one is its mirror image and shares the texture, so few
triangles and one small sheet are enough: seams, eyelets and grain are painted by `shoes_paint.py`.
"""
from types import SimpleNamespace
import numpy as np
from scipy.spatial import cKDTree
from shoe import Last, ease, grid

LEG = ('LowerLeg', 'Foot', 'Toe')

# heel, ball: height of the sole under heel and ball. lift: how much higher the heel sits in the shoe than the ball.
# toe: extra length in front of the foot, point: 2 is round, more is squarer, less is slimmer. box: height of the toe.
# back, side, front: height of the opening behind, beside and in front of the ankle; throat: where along the foot it ends.
BASE = dict(sole=.026, lift=0., lip=.0030, block=0., edge=.006, spring=.012, toe=.004, point=2.3, box=.036, room=.004, back=.072, side=.054, front=.088, throat=.43, laces=6, tongue=True, sock=.0, shaft=0., open_=False, roll=.004, wide=1., flare=0.)
STYLES = {
    'sneakers': dict(BASE, sock=.058, laces=6),
    'runners': dict(BASE, sole=.034, spring=.020, lip=.0055, flare=.008, point=2.1, box=.033, back=.080, side=.050, sock=.060, laces=6, roll=.006),
    'derby': dict(BASE, sole=.015, lift=.013, block=.27, edge=.0065, lip=.0042, spring=.007, toe=.012, point=2.0, box=.031, back=.064, side=.048, front=.076, throat=.45, laces=4, sock=.14, roll=.0022, room=.0026, wide=.96),
    'ankle-boots': dict(BASE, sole=.016, lift=.016, block=.28, edge=.007, lip=.0034, spring=.007, toe=.012, point=1.95, box=.032, back=.080, side=.076, front=.100, throat=.41, laces=0, tongue=False, shaft=.165, roll=.002, room=.0038),
    'long-boots': dict(BASE, sole=.018, lift=.020, block=.27, edge=.006, lip=.0030, spring=.007, toe=.012, point=2.0, box=.032, back=.080, side=.076, front=.100, throat=.41, laces=0, tongue=False, shaft=.335, roll=.002, room=.0055),
    'winter-boots': dict(BASE, sole=.030, lift=.004, lip=.0060, spring=.013, toe=.010, point=2.4, box=.044, back=.090, side=.088, front=.108, throat=.42, laces=5, tongue=False, shaft=.185, roll=.008, room=.0085),
    'flats': dict(BASE, sole=.008, lift=.005, block=.24, edge=.0035, lip=.0012, spring=.004, toe=.010, point=1.75, box=.024, back=.050, side=.038, front=.037, throat=.735, laces=0, tongue=False, open_=True, roll=.0016, room=.0022),
    'pumps': dict(BASE, sole=.020, lift=.013, block=.25, edge=.0035, lip=.0012, spring=.004, toe=.014, point=1.62, box=.024, back=.052, side=.037, front=.037, throat=.725, laces=0, tongue=False, open_=True, roll=.0016, room=.0020),
    'loafers': dict(BASE, sole=.013, lift=.012, block=.27, edge=.006, lip=.0036, spring=.006, toe=.010, point=2.05, box=.030, back=.058, side=.044, front=.062, throat=.52, laces=0, tongue=False, open_=True, roll=.0020, room=.0030, wide=.97, cover=.03),
    'work-boots': dict(BASE, sole=.030, lift=.006, lip=.0052, spring=.010, toe=.010, point=2.45, box=.043, back=.085, side=.082, front=.104, throat=.42, laces=5, tongue=False, shaft=.160, roll=.006, room=.0055),
    'fur-boots': dict(BASE, sole=.020, lift=.002, lip=.0045, spring=.009, toe=.010, point=2.5, box=.046, back=.090, side=.088, front=.108, throat=.42, laces=0, tongue=False, shaft=.150, roll=.009, room=.0085, puff=.004),
    'gomusin': dict(BASE, sole=.007, lift=.002, edge=.003, lip=.0008, spring=.006, toe=.014, point=1.70, box=.026, back=.046, side=.034, front=.036, throat=.70, laces=0, tongue=False, open_=True, roll=.0018, room=.0024, tip=.016),
    'slides': dict(BASE, sole=.024, spring=.006, lip=.0045, toe=.006, point=2.4, throat=.40, front=.080, box=.034, room=.0045, laces=0, tongue=False, slide=(.44, .73)),
}


def slice_(v, t, y, centre, angles):
    """Radius of a body part cut at height y, seen from `centre` in each direction."""
    p = v[t]; h = p[:, :, 1] - y; pts = []
    for i, j in ((0, 1), (1, 2), (2, 0)):
        k = np.where(h[:, i] * h[:, j] < 0)[0]; a = h[k, i] / (h[k, i] - h[k, j]); pts.append(p[k, i] + (p[k, j] - p[k, i]) * a[:, None])
    q = np.vstack(pts)[:, [0, 2]] - centre; q = q[np.linalg.norm(q, axis=1) < .10]; a = np.arctan2(q[:, 0], q[:, 1]); o = np.argsort(a); r = np.linalg.norm(q, axis=1)[o]; a = a[o]
    return np.interp(angles, np.r_[a - 2 * np.pi, a, a + 2 * np.pi], np.r_[r, r, r])


def ribbon(path, wide, across=(1., 0, 0), arch=.0008):
    """A flat lace: three points across, a little arched."""
    p = np.asarray(path, float); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); up = np.array([0, .8, .6]); up = up - d * (d @ up)[:, None]; up /= np.linalg.norm(up, axis=1, keepdims=True); side = np.cross(up, d)
    r = np.stack([p - side * wide, p + up * arch, p + side * wide], 1); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    return r.reshape(-1, 3), np.stack([np.broadcast_to(run[:, None], (len(p), 3)), np.broadcast_to(np.array([-1, 0, 1]) * wide, (len(p), 3))], -1).reshape(-1, 2), grid(len(p), 3)


class Shoe:
    """The left shoe in the frame of its last: x across (outside is +), y up from the bottom of the foot, z from heel to toe."""

    def __init__(self, last, skin, o, n=30, m=8):
        self.last, self.o, self.skin, self.m = last, o, skin, m; self.parts, self.shade = {}, {}
        s = (1 - np.cos(np.linspace(0, np.pi, n))) / 2 * .8 + np.linspace(0, 1, n) * .2
        extra = [o['throat'], o['throat'] - .02] + ([o['block'] - .003, o['block'] + .003] if o['block'] else []); s = np.unique(np.r_[s, extra].round(5)); s = s[np.r_[True, np.diff(s) > .0055]]
        self.s, self.n, self.L = s, len(s), last.L + o['toe']; f = np.clip(s * self.L / last.L, 0, 1); at = lambda a: np.interp(f, last.s, a); self.at = at
        c, w = at(last.c), at(last.w); wide = w.max(); w = np.maximum(w * o['wide'], np.interp(s, [0, .1, .45, .66, 1], [.030, .031, .031, 0, 0]) * wide / .044) + o['room']
        heel = np.clip(1 - np.clip((.16 - s) / .16, 0, 1) ** 2.3, 0, 1) ** (1 / 2.3); t = np.clip((s - .60) / .40, 0, 1); toe = np.clip(1 - t ** (o['point'] * 1.12), 0, 1) ** (1 / 2.1)
        self.W = w * heel * toe; self.c = c + np.interp(s, [.6, 1], [0, -.002]); self.y0 = o['lift'] * ease(-s, -.62, -.18) - .002 + o['spring'] * ease(s, .72, 1.02) ** 1.3 * .8
        self.y0 = self.y0 + o.get('tip', 0) * ease(s, .84, 1.03) ** 1.6          # a toe that turns up
        self.ground = -o['sole'] + (0 if not o['lift'] else -.0)
        self.upper(); self.collar(); self.sole()
        if o.get('slide'): self.slide()
        if o['tongue']: self.tongue()
        if o['laces']: self.laces()
        if o['shaft']: self.shaft()
        if o['sock']: self.sock()

    def add(self, name, p, flat, tri, shade=1.):
        self.parts[name] = (np.asarray(p, float).reshape(-1, 3), np.asarray(flat, float).reshape(-1, 2), tri); self.shade[name] = np.broadcast_to(shade, (len(self.parts[name][0]),)).copy()

    # ---- upper
    def upper(self):
        o, s, m, n = self.o, self.s, self.m, self.n; h = self.at(self.last.h)
        low = np.where(s > o['throat'] + .02, h, 0); ridge = np.maximum(low + np.interp(s, [.4, .6, .8, 1], [.010, .008, .008, .008]), o['box']); k = s > o['throat']
        ridge = np.where(k, ridge, 0); a = np.interp(s, [o['throat'], .60, .78, .9, 1], [o['front'], self.instep(.60), max(o['box'] + .004, self.instep(.78)), o['box'], o['box']]); ridge = np.where(k, np.maximum(ridge, a) if o['open_'] else np.maximum(a, np.minimum(ridge, a + .006)), 0)
        ker = np.array([.25, .5, .25]); r = ridge.copy()
        for _ in range(3): r[1:-1] = np.where(k[:-2] & k[2:], np.convolve(r, ker, 'same')[1:-1], r[1:-1])
        tip = np.clip(1 - np.clip((s - .80) / .204, 0, 1) ** 2.4, 0, 1) ** .5; ridge = r * (.52 + .48 * tip)
        open_ = s <= o['throat']; u = s / o['throat']
        if o['open_']: K = np.interp(s, [0, .10, .32, .62, o['throat']], [o['back'], o['back'] - .003, o['side'], o['side'] - .003, o['front']])
        else: K = np.interp(u, [0, .12, .45, .75, 1], [o['back'], o['back'] - .001, o['side'], (o['side'] + o['front']) / 2, o['front']])
        for _ in range(4): K[1:-1] = np.where(open_[2:], np.convolve(K, ker, 'same')[1:-1], K[1:-1])
        self.H = np.where(open_, K + self.y0 * .6, ridge + self.y0 * .6); hole = np.clip(1 - np.clip((u - .55) / .45, 0, 1) ** 2.4, 0, 1) ** .5 * np.clip(1 - np.clip((.25 - u) / .25, 0, 1) ** 2.2, 0, 1) ** .5
        ankle = np.interp(s, [0, .2, .45], [.026, .031, .029]) * (self.W.max() / .048)
        self.wk = np.where(open_, (self.W * .90 if o['open_'] else np.minimum(ankle, self.W * .95)) * (np.clip(1 - np.clip((u - .72) / .28, 0, 1) ** 2.2, 0, 1) ** .5 if o['open_'] else hole), 0)
        self.wk = np.minimum(self.wk, self.W); self.open = open_; e = np.where(s < .5, 2 / 2.5, 2 / np.interp(s, [.5, .75, 1], [2.3, 2.5, 2.9]))[:, None]; t = np.linspace(0, 1, m) ** .95 * np.pi / 2; self.rim = {}
        run = np.r_[0, np.cumsum(np.hypot(np.diff(self.W), np.diff(s * self.L)))]
        for side, g in (('In', -1), ('Out', 1)):
            ck = self.c; x = ck[:, None] + g * (self.wk[:, None] + (self.W - self.wk)[:, None] * np.cos(t)[None] ** e); hi = (self.H - self.y0)[:, None]; y = self.y0[:, None] + hi * np.sin(t)[None] ** e
            back = ease(-s, -.12, 0)[:, None]; z = (s * self.L)[:, None] + back * (.0025 * (y / .07).clip(0, 1.4) ** 2 - .004 * np.sin((y / .06).clip(0, 1) * np.pi))
            front = ease(s, .9, 1)[:, None]; z = z - front * .010 * (y / max(self.H[-1], .01)).clip(0, 1) ** 2
            p = np.stack([x, y, z], -1); arc = np.concatenate([np.zeros((self.n, 1)), np.cumsum(np.linalg.norm(np.diff(p, axis=1), axis=2), 1)], 1)
            self.add('upper' + side, p, np.stack([np.broadcast_to(run[:, None], x.shape), arc], -1), self.away(p, grid(self.n, m), [0, .02, self.L / 2])); self.rim[side] = p[open_, -1]
            self.shade['upper' + side] = np.broadcast_to(np.where(y - self.y0[:, None] < .004, .78, 1.), x.shape).reshape(-1).copy()
        self.run = run

    def instep(self, s): return float(np.interp(s * self.L / self.last.L, self.last.s, self.last.h)) + .008

    def loop(self):
        """The edge of the opening, from the throat round the inside and the heel back to the throat."""
        return np.vstack([self.rim['In'][::-1], self.rim['Out'][1:]])

    def collar(self):
        """Padding that rolls over the edge and runs down inside."""
        if self.o['shaft'] or self.o.get('slide'): return
        p = self.loop(); c = np.array([p[:, 0].mean(), 0, 0]); r = self.o['roll']; d = np.gradient(p, axis=0); inn = np.stack([d[:, 2], 0 * d[:, 0], -d[:, 0]], 1); inn /= np.linalg.norm(inn, axis=1, keepdims=True) + 1e-9
        mid = np.array([p[:, 0].mean(), 0, p[:, 2].mean()]); inn *= np.sign(((mid - p) * inn).sum(1, keepdims=True).mean()); rows = [p + inn * a * r + [0, b * r, 0] for a, b in ((0, 0), (.5, .75), (1.5, .8), (2., 0))] + [p + inn * (2.1 * r) - [0, .022, 0]]
        q = np.stack(rows, 1); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; y = np.array([0, .9, 1.9, 2.8, 2.8 + .022 / r]) * r
        g = grid(len(p), 5); self.add('collar', q, np.stack([np.broadcast_to(run[:, None], q.shape[:2]), np.broadcast_to(y, q.shape[:2])], -1), self.facing(q, g, [mid[0], .3, mid[2]]), np.tile([1, 1, .92, .7, .3], len(p)))

    def slide(self):
        """An open slipper: a foot bed and one broad band over the instep, cut out of the closed upper."""
        s, n, m = self.s, self.n, self.m; a, b = (self.parts.pop('upper' + k)[0].reshape(n, m, 3) for k in ('In', 'Out')); [self.shade.pop('upper' + k) for k in ('In', 'Out')]; at = np.linspace(*self.o['slide'], 7)
        whole = np.concatenate([a, b[:, -2::-1]], 1); rows = np.stack([np.stack([np.interp(at, s, whole[:, j, c]) for c in range(3)], 1) for j in range(whole.shape[1])], 1); mid = np.array([rows[3, :, 0].mean(), 0, rows[3, :, 2].mean()]); inn = mid - rows; inn[..., 2] = 0; inn /= np.linalg.norm(inn, axis=2, keepdims=True)
        arch = np.sin(np.linspace(0, np.pi, rows.shape[1]))[None, :, None]; rows[0:1, :, 2] += (.010 * arch[0, :, 0])[None]; rows[1:2, :, 2] += (.005 * arch[0, :, 0])[None]          # the back edge is cut in a curve
        rows = rows - inn * np.r_[0, .0012, .0018, .0018, .0018, .0012, 0][:, None, None]; r = np.concatenate([rows[:1] + inn[:1] * .0045 + [0, 0, .004], rows[:1] + inn[:1] * .0025 - [0, 0, .0008], rows, rows[-1:] + inn[-1:] * .0025 + [0, 0, .0008], rows[-1:] + inn[-1:] * .0045 - [0, 0, .004]])
        arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(r[5], axis=0), axis=1))]; run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(r[:, m - 1], axis=0), axis=1))]; self.add('band', r, np.stack([np.broadcast_to(arc[None], r.shape[:2]), np.broadcast_to(run[:, None], r.shape[:2])], -1), self.away(r, grid(*r.shape[:2]), [*mid[:1], .01, mid[2]]), np.repeat([.5, .8, *[1.] * 7, .8, .5], r.shape[1]))
        W = self.W + .001; bed = np.stack([np.stack([self.c + g * W, self.y0 + .0030 + h, s * self.L], 1) for g, h in ((-1, .0015), (-.6, 0), (.6, 0), (1, .0015))], 1); under = (s > self.o['slide'][0]) & (s < self.o['slide'][1]); self.add('bed', bed, bed.reshape(-1, 3)[:, [2, 0]], self.facing(bed, grid(n, 4), [0, 9, 0]), np.repeat(np.where(under, .62, .95), 4))

    @staticmethod
    def facing(q, g, to):
        """Turn triangles so that they look towards a point."""
        p = q.reshape(-1, 3)[g]; n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); return g if (n * (np.array(to) - p.mean(1))).sum() > 0 else g[:, ::-1]

    @staticmethod
    def away(q, g, to): return Shoe.facing(q, g, to)[:, ::-1]

    def sole(self):
        o, s, L = self.o, self.s, self.L; W, c, y0 = self.W, self.c, self.y0; G = self.ground; n = self.n; rest = G + o['spring'] * ease(s, .74, 1.02) ** 1.5 + o.get('tip', 0) * .8 * ease(s, .84, 1.03) ** 1.6 + .0025 * ease(-s, -.10, 0)
        if o['block']: thin = np.minimum(y0 - o['edge'], G + .5); low = np.where(s < o['block'], rest, np.maximum(thin, rest)); near = ease(-s, -.70, -.62); low = low * near + np.maximum(rest, np.minimum(thin, rest + .001)) * (1 - near)
        else: low = rest
        ring = lambda grow, y: np.vstack([np.stack([c + g * (W + grow), y, s * L + grow * np.where(s < .5, -1, 1) * np.clip(abs(s - .5) * 2, 0, 1) ** 6], 1)[::q] for g, q in ((1, 1), (-1, -1))])
        tall = y0 - low; lip = o['lip']; fl = o['flare'] * np.interp(s, [0, .2, .5, .8, 1], [1, .8, .1, .35, .3]); slim = .0015 * (np.ones(n) if not o['block'] else ease(s, o['block'], o['block'] + .01) + 2.2 * (s < o['block']))
        rows = [ring(-.004 * np.ones(n), y0 + .003), ring(lip * .75, y0 + .0032), ring(lip * np.ones(n), y0 + .0008), ring(lip * .8 + fl * .5 - slim * .4, y0 - tall * .5), ring(lip * .8 + fl - slim, low + np.minimum(.002, tall * .3)), ring(lip * .3 + fl - slim, low)]
        r = np.stack(rows, 1); r = np.concatenate([r, r[:1]]); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(r[:, 2], axis=0), axis=1))]; down = np.concatenate([np.zeros((len(r), 1)), np.cumsum(np.linalg.norm(np.diff(r, axis=1), axis=2), 1)], 1); down = down - down[:, 2:3]
        self.add('wall', r, np.stack([np.broadcast_to(run[:, None], r.shape[:2]), -down], -1), self.outward(r, grid(len(r), 6)), np.tile([.6, .95, 1, 1, .92, .8], len(r)))
        a, b = rows[-1][:n], rows[-1][n:][::-1]; tread = np.stack([a, b], 1); self.add('tread', tread, tread.reshape(-1, 3)[:, [2, 0]], self.facing(tread, grid(n, 2), [0, -9, 0]), .8); self.bottom = low.min()

    @staticmethod
    def outward(q, g):
        p = q.reshape(-1, 3); mid = p.mean(0); f = p[g]; n = np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0]); return g if (n * (f.mean(1) - mid)).sum() > 0 else g[:, ::-1]

    # ---- laces
    def top(self, a, x, lift=0.):
        """A point on the instep at station a, x metres beside the ridge."""
        i = lambda q: np.interp(a, self.s, q); f = np.clip(abs(x) / max(i(self.W), .01), 0, .98); k = 2.35; y = i(self.y0) + (i(np.where(self.open, np.maximum(self.H, 0), self.H)) - i(self.y0)) * (1 - f ** k) ** (1 / k)
        return np.array([i(self.c) + x, y + lift, a * self.L])

    def tongue(self):
        a = self.o['throat'] + .015; q = np.array([self.top(a + d, 0, .0012) for d in (.05, .02)] + [self.top(a, 0, .0012) + [0, .010 * k, -.0065 * k] for k in (.9, 1.8, 2.5)]); q[-1] += [0, -.001, -.001]; wide = np.array([.015, .019, .023, .024, .019]); u = np.linspace(-1, 1, 5)
        T = np.stack([q[:, None, 0] + wide[:, None] * u, q[:, None, 1] - .007 * u ** 2, np.broadcast_to(q[:, None, 2], (5, 5)) - .012 * u ** 2], -1); T[-1, [0, -1], 1] -= .003; run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        self.add('tongue', T, np.stack([wide[:, None] * u, np.broadcast_to(run[:, None], (5, 5))], -1), self.facing(T, grid(5, 5), [0, .4, .3]))

    def rows(self):
        a = self.o['throat'] + .035; return np.linspace(a + .036 * self.o['laces'] * (.226 / self.L) ** .3 * .9, a, self.o['laces'])

    def laces(self):
        o = self.o; R = self.rows(); V, F, T = [], [], []; half = np.linspace(.013, .0165, len(R))
        def lay(path, wide):
            v, f, t = ribbon(path, wide); t = self.facing(v, t, v.mean(0) + [0, 1, .7]); T.append(t + sum(map(len, V))); F.append(f + [0, len(F) * .011]); V.append(v)
        for i, a in enumerate(R):
            h = half[i]
            if i == 0 or not o.get('cross', True): lay([self.top(a, x, .0012 + .0012 * (1 - (x / h) ** 2)) for x in np.linspace(-h, h, 5)], .0032)
            if i < len(R) - 1 and o.get('cross', True):
                for g in (1, -1): lay([self.top(a + (R[i + 1] - a) * f, g * (h - (h + half[i + 1]) * f), .0014 + .0012 * np.sin(np.pi * f) + .0006 * g * (f - .5)) for f in (0, .25, .5, .75, 1)], .0031)
        self.bow = sum(map(len, V)); k = self.top(R[-1] - .012, 0, .0035); w = .0027
        for g in (1, -1):
            lay(k + np.array([[0, .001, 0], [g * .012, .0015, .003], [g * .022, -.004, .007], [g * .026, -.0105, .012], [g * .019, -.0095, .0135], [g * .008, -.003, .009], [0, 0, .003]]), w)
            lay(k + np.array([[0, 0, .001], [g * .007, -.002, .009], [g * .013, -.0095, .019], [g * .016, -.0175, .027]]), w)
        self.add('lace', np.vstack(V), np.vstack(F), np.vstack(T))

    # ---- around the ankle
    def leg_ring(self, y, angles, room, tendon=True):
        """Outline of the leg at height y (metres above the bottom of the foot)."""
        v, t = self.skin; k = v[:, 1] < y + .06; c = self.leg_centre(y); r = slice_(v, t, y, c, angles)
        wide = np.max([slice_(v, t, y, c, (angles + d + np.pi) % (2 * np.pi) - np.pi) for d in np.radians([-8, -4, 4, 8])], 0); r = np.where(tendon & (abs(np.cos(angles / 2)) < .5), np.maximum(r, wide), r) + room          # the sharp tendon behind the ankle lies between two angles
        return np.stack([c[0] + r * np.sin(angles), np.full(len(angles), y), c[1] + r * np.cos(angles)], 1)

    def leg_centre(self, y):
        v = self.skin[0]; k = (abs(v[:, 1] - max(y, .085)) < .022) & (v[:, 2] < .5 * self.L); return np.array([(v[k, 0].max() + v[k, 0].min()) / 2, (v[k, 2].max() + v[k, 2].min()) / 2])

    def shaft(self):
        o = self.o; p = self.loop(); top = o['shaft']; c = self.leg_centre(.10); a = np.unwrap(np.arctan2(p[:, 0] - c[0], p[:, 2] - c[1])); a = np.linspace(a[0], a[-1], len(a)) * .5 + a * .5; k = np.array([.12, .3, .52, .76, 1.]); rows = [p]
        end = self.leg_ring(top, a, np.interp(top, [.1, .2], [.007, .009]) + o['room'] * 1.2); r = np.linalg.norm(end[:, [0, 2]] - self.leg_centre(top), axis=1); even = np.convolve(np.pad(r, 3, 'wrap'), np.ones(7) / 7, 'valid'); cc = self.leg_centre(top); end[:, [0, 2]] = cc + (end[:, [0, 2]] - cc) * (even / r)[:, None]; end[:, 1] = top + .004 * np.cos(a)
        for f in k:
            e = f * f * (3 - 2 * f) * .45 + f * .55; q = p * (1 - e) + end * e; q[:, 1] = p[:, 1] * (1 - f) + end[:, 1] * f; back = (np.cos(a) < 0) * (-np.cos(a)); q[:, 2] += .004 * np.sin(np.pi * f) * back; rows.append(q)
        d = rows[-1] - np.r_[cc[0], 0, cc[1]]; d[:, 1] = 0; d /= np.linalg.norm(d, axis=1, keepdims=True); R = o['roll']; puff = o.get('puff', 0.)
        if puff: rows[-1] = rows[-1] + d * puff; rows.append(end + d * puff * 1.1 + [0, puff * 1.4, 0])
        rows += [rows[-1] - d * R * .5 + [0, R * .6, 0], rows[-1] - d * R * 1.6 + [0, R * .5, 0], rows[4] - d * (R * 1.2 + .002)]
        q = np.stack(rows, 1); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q[:, 3], axis=0), axis=1))]; run -= run[-1] / 2; h = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q[len(q) // 2], axis=0), axis=1))]; self.shaft_rows = h
        self.add('shaft', q, np.stack([np.broadcast_to(run[:, None], q.shape[:2]), np.broadcast_to(h, q.shape[:2])], -1), self.around_leg(q), np.tile(np.r_[np.ones(len(rows) - 2), .85, .3], len(q)))

    def around_leg(self, q):
        """Triangles of rings around the leg, looking outwards."""
        g = grid(*q.shape[:2]); p = q.reshape(-1, 3)[g]; n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); d = p.mean(1)[:, [0, 2]] - self.leg_centre(.1)
        return g if (n[:, [0, 2]] * d).sum() > 0 else g[:, ::-1]

    def sock(self):
        top = self.o['side'] + self.o['sock']; a = np.linspace(-np.pi, np.pi, 21); ys = np.r_[np.arange(self.o['side'] - .018, top - .012, .022), top - .012, top]; q = np.stack([self.leg_ring(y, a, .0004 if y < self.o['back'] + .004 else .0052, y > self.o['back']) for y in ys] + [self.leg_ring(top, a, .0004)], 1)
        run = a * .034; h = np.r_[ys, ys[-1] + .003] - ys[0]; self.add('sock', q, np.stack([np.broadcast_to(run[:, None], q.shape[:2]), np.broadcast_to(h, q.shape[:2])], -1), self.around_leg(q), np.tile(np.r_[.45, .7, np.ones(len(h) - 2)], len(q)))


def pair(name, v, t, W, names, P):
    """Both shoes as one garment dictionary for fabric.lay_out. v, t, W: body in the bind pose."""
    o = STYLES[name]; last = Last(None, v, W, names, P, 'L'); q = (v - last.o) @ last.F; near = t[(W[:, [names.index(f'{k}.L') for k in LEG]].sum(1) > .5)[t].all(1)]; ids, near = np.unique(near, return_inverse=True); made = Shoe(last, (q[ids], near.reshape(-1, 3)), o)
    X, F, T, C, Q, at, panels, base = [], [], [], [], [], {}, {}, 0; foot, toe, shin = (names.index(k + '.L') for k in ('Foot', 'Toe', 'LowerLeg')); tree = cKDTree(v)
    for k, (p, f, tri) in made.parts.items():
        at[k] = base; panels[k] = SimpleNamespace(p=f, rim=0, edge={}); x = last.out(p); X.append(x); F.append(f); T.append(tri + base); C.append(made.shade[k]); w = np.zeros((len(p), len(names)))
        bend = ease(p[:, 2] / last.L, last.toe - .07, last.toe + .10) * (k != 'lace'); w[:, toe] = bend; w[:, foot] = 1 - bend
        if k in ('shaft', 'sock'):                     # rigid on the foot below, moving with the skin above
            d, i = tree.query(x, 6); r = 1 / (d + .006) ** 2; r /= r.sum(1, keepdims=True); b = np.einsum('nk,nkj->nj', r, W[i]); up = ease(p[:, 1], o['side'] - .02, o['side'] + .035)[:, None] if k == 'sock' else ease(p[:, 1], o['side'] + .005, o['side'] + .06)[:, None]; w = w * (1 - up) + b * up
        Q.append(w); base += len(p)
    x, f, tri, w, c = np.vstack(X), np.vstack(F), np.vstack(T), np.vstack(Q), np.concatenate(C); swap = [names.index(n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]]) if n[-2:] in ('.L', '.R') else i for i, n in enumerate(names)]
    solid = np.vstack([T[i] for i, k in enumerate(at) if k[:4] in ('uppe', 'wall', 'shaf', 'band')]); two = lambda a: np.vstack([a, a[:, ::-1] + base]); all_ = np.vstack([x, x * [-1, 1, 1]])
    near = x.copy()
    if 'lace' in at: near[at['lace'] + made.bow:at['lace'] + len(made.parts['lace'][0])] += last.F @ [0, .035, -.012]          # a bow goes when trousers cover the shin above it
    return dict(near=np.vstack([near, near * [-1, 1, 1]]), name=name, o=o, made=made, solid=two(solid), v=all_, t=two(tri), flat=np.vstack([f, f]), W=np.vstack([w, w[:, swap]]), shade=np.r_[c, c], twin=base, at=at, panels=panels, weld=np.unique(all_.round(5), axis=0, return_inverse=True)[1].reshape(-1), hung=all_, hide=hidden(made, last, v, W, names))


def hidden(made, last, v, W, names):
    """Body points that are inside the shoe or the sock for certain."""
    out = np.zeros(len(v), bool); o = made.o
    for side, g in (('L', 1), ('R', -1)):
        k = W[:, [names.index(f'{n}.{side}') for n in LEG]].sum(1) > .5; q = (v * [g, 1, 1] - last.o) @ last.F; s = q[:, 2] / made.L; edge = np.interp(s, made.s, made.H)
        if o.get('slide'): out |= k & (s > o['slide'][0] + .06) & (s < o['slide'][1] - .05) & (q[:, 1] > .012) & (q[:, 1] < edge)
        elif o['open_']: out |= k & (q[:, 1] < np.where(s < o['throat'] + o.get('cover', -.035), edge - .012, 9)) & (q[:, 1] < .09)
        else: out |= k & (q[:, 1] < max(o['side'] + max(o['sock'] - .014, -.012), o['shaft'] - .035, 0))
    return out

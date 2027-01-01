"""Paint for upper body clothes, and the parts that lie flat on the cloth: plackets, lapels, pockets, buttons and cords.

A flat part is drawn on the pattern of the panel it lies on and takes its place, normal and bone weights from the cloth
below, a few millimetres higher. It can therefore never drift away from the garment when the body moves.
"""
import numpy as np
from matplotlib.tri import Triangulation
from scipy.spatial import cKDTree
import fabric
import garment
import sew
from fabric import Sheet, bend, folds, lay_out, seam


def ease(a, lo, hi):
    a = np.clip((a - lo) / (hi - lo), 0, 1); return a * a * (3 - 2 * a)


class Part:
    """A panel added on top of the garment. p: flat points, the outline first."""

    def __init__(self, name, p, t, rim, edge):
        self.name, self.p, self.t, self.rim, self.edge = name, p, t, rim, edge


def neat(q, rounds=24):
    """Open edges of the drape (hems, cuffs, necks) as even lines: smoothed along the edge, the rows beside it follow a little."""
    from scipy.sparse import coo_matrix
    g, t = q['weld'], q['t']; n = g.max() + 1; first = np.zeros(n, int); first[g] = np.arange(len(g)); x = q['v'][first]; f = g[t]; e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); rim = u[c == 1]
    graph = lambda k: coo_matrix((np.ones(len(k) * 2), (np.r_[k[:, 0], k[:, 1]], np.r_[k[:, 1], k[:, 0]])), (n, n)).tocsr()
    L, A = graph(rim), graph(u); two = np.asarray(L.sum(1)).ravel() == 2; d = L @ x / 2 - x; long_ = np.sqrt(np.median(((x[rim[:, 0]] - x[rim[:, 1]]) ** 2).sum(1)))
    flat = L @ (L @ x) / 4 - x; on = two & (np.linalg.norm(flat, axis=1) < long_ * 1.1); y = x.copy()                    # true corners stay
    for _ in range(rounds):
        for s in (.5, -.51): y[on] += s * (L @ y / 2 - y)[on]
    m = y - x; done = np.asarray(L.sum(1)).ravel() > 0; k = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]
    for _ in range(3): m = np.where(done[:, None], m, A @ m / k * 1.4)
    q['v'] = q['v'] + m[g]; q['n'] = garment.normals(q['v'], q['t']); return q


class Trim:
    """Adds parts to a sewn garment q (in the pose the skeleton is bound in)."""

    def __init__(self, q):
        self.q = neat(q); q['panels'], q['at'] = dict(q['panels']), dict(q['at']); self.find = {}; self.sewn = len(q['v']); self.below = np.zeros(0, int); self.fresh()

    def fresh(self): self.n = garment.normals(self.q['v'], self.q['t'])

    def on(self, panel, p):
        """The three garment points around flat points p of a panel, and their shares."""
        P = self.q['panels'][panel]; p = np.atleast_2d(np.asarray(p, float))
        if panel not in self.find: self.find[panel] = (Triangulation(P.p[:, 0], P.p[:, 1], P.t).get_trifinder(), cKDTree(P.p[P.t].mean(1)))
        f, near = self.find[panel]; k = f(p[:, 0], p[:, 1]); k = np.where(k < 0, near.query(p)[1], k); a, b, c = (P.p[P.t[k, i]] for i in range(3))
        x = np.linalg.solve(np.stack([b - a, c - a], 2), (p - a)[..., None])[..., 0]; w = np.clip(np.c_[1 - x.sum(1), x], -.6, 1.6); w /= w.sum(1, keepdims=True)
        return P.t[k] + self.q['at'][panel], w

    def place(self, panel, p, lift=0.):
        i, w = self.on(panel, p); s = lambda a: (a[i] * w[..., None]).sum(1); n = sew.unit(s(self.n)); return s(self.q['v']) + n * np.broadcast_to(lift, len(n))[:, None], n, i, w

    def rim(self, t):
        """Triangles along the open edges of a part."""
        e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); _, k, c = np.unique(e, axis=0, return_inverse=True, return_counts=True)
        return t[(c[k.reshape(-1)] == 1).reshape(3, -1).any(0)]

    def add(self, name, part, v, W, below):
        """Join a part to the garment. Triangles along its rim are listed twice, or library.py takes the rim for an opening of the garment and shows what is below."""
        q = self.q; N = len(q['v']); q['panels'][name], q['at'][name] = part, N; self.below = np.r_[self.below, below]
        q.update(v=np.vstack([q['v'], v]), W=np.vstack([q['W'], W]), flat=np.vstack([q['flat'], part.p]), t=np.vstack([q['t'], part.t + N, self.rim(part.t) + N]), weld=np.r_[q['weld'], q['weld'].max() + 1 + np.arange(len(v))]); self.fresh()

    def weights(self, i, w):
        W = (self.q['W'][i] * w.clip(0)[..., None]).sum(1); return W / W.sum(1, keepdims=True)

    def patch(self, name, panel, edges, lift=.0015, step=.012, wall=.002, open_=()):
        """edges: [(name, points, steps)] around the part. lift: height above the cloth, a number or a function of the flat points.
        open_: edges that run into the cloth and need no side wall."""
        P = sew.Panel(name, edges, None, step); p = P.p; h = lift(p) if callable(lift) else np.full(len(p), lift); x, n, i, w = self.place(panel, p, h); r = p[:P.rim]; k = P.rim
        d = np.roll(r, -1, 0) - np.roll(r, 1, 0); o = sew.unit(np.c_[d[:, 1], -d[:, 0]]); area = (r[:, 0] * np.roll(r[:, 1], -1) - r[:, 1] * np.roll(r[:, 0], -1)).sum(); o *= np.sign(area)
        low, _, j, u = self.place(panel, r + o * .0004, -.0006); a = np.arange(k); b = np.roll(a, -1); shut = np.zeros(k, bool)
        for e in open_: shut[P.edge[e][:-1]] = True
        t = np.vstack([np.c_[a, a + len(p), b], np.c_[b, a + len(p), b + len(p)]])[np.r_[~shut, ~shut]]; top = P.t
        if area < 0: t = t[:, ::-1]
        q = Part(name, np.vstack([p, r + o * wall]), np.vstack([top, t]), k, P.edge); i, w = np.vstack([i, j]), np.vstack([w, u])
        g = np.cross(x[top[:, 1]] - x[top[:, 0]], x[top[:, 2]] - x[top[:, 0]])
        if (g * n[top[:, 0]]).sum() < 0: q.t = q.t[:, ::-1]
        self.add(name, q, np.vstack([x, low]), self.weights(i, w), i[:, 0]); return self

    def buttons(self, name, where, r=.0055, thick=.002, lift=.0006, sides=14, scale=4.):
        """Small round discs. where: [(panel, flat point)]. They share one drawing, made `scale` times larger than life."""
        a = np.arange(sides) / sides * 2 * np.pi; c = np.stack([np.cos(a), np.sin(a)], 1); rings = ((.0, .55), (.70, .55), (.80, 1.), (.95, .9), (1., .5), (1., 0.)); F = np.vstack([[[0, 0]]] + [c * k for k, _ in rings[1:]]) * r; H = np.r_[rings[0][1], np.repeat([h for _, h in rings[1:]], sides)] * thick
        s = np.arange(sides); e = np.roll(s, -1); T = [np.c_[np.zeros(sides, int), s + 1, e + 1]]
        for k in range(len(rings) - 2): o = 1 + k * sides; T += [np.c_[s + o, s + o + sides, e + o + sides], np.c_[s + o, e + o + sides, e + o]]
        T = np.vstack(T); V, W, B, tt = [], [], [], []
        for n, (panel, p) in enumerate(where):
            p = np.asarray(p, float); (x, _, _, _), (o, m, i, w) = self.place(panel, p + np.array([[.004, 0], [-.004, 0]])), self.place(panel, p); m = m[0]; ex = x[0] - x[1]; ex = sew.unit(ex - m * (ex @ m)); ey = np.cross(m, ex)
            V.append(o[0] + F[:, :1] * ex + F[:, 1:] * ey + (H + lift)[:, None] * m); W.append(np.repeat(self.weights(i, w), len(F), 0)); B.append(np.repeat(i[0, 0], len(F))); tt.append(T + n * len(F))
        self.add(name, Part(name, np.tile(F * scale, (len(where), 1)), np.vstack(tt), 0, {}), np.vstack(V), np.vstack(W), np.concatenate(B)); self.r = r * scale; return self

    def cord(self, name, x, weights, below, r=.0022, sides=6):
        """A round cord along the points x."""
        t = sew.unit(np.gradient(x, axis=0)); a = sew.unit(np.cross(t, [.3, .1, 1.])); b = np.cross(t, a); n = len(x); u = np.arange(sides + 1) / sides * 2 * np.pi; s = sides + 1; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1))]
        v = (x[:, None] + r * (np.cos(u)[None, :, None] * a[:, None] + np.sin(u)[None, :, None] * b[:, None])).reshape(-1, 3); p = np.stack([np.repeat((u * r)[None], n, 0), np.repeat(L[:, None], s, 1)], -1).reshape(-1, 2)
        i = np.arange(n * s).reshape(n, s); A, B, C, D = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
        self.add(name, Part(name, p, np.vstack([np.c_[A, B, C], np.c_[A, C, D]]), 0, {}), v, np.repeat(weights, s, 0), np.repeat(below, s)); return self

    def done(self):
        q = self.q; q['n'] = garment.normals(q['v'], q['t']); lay_out(q); return self

    def fold(self, c, over=(), dark=.62, reach=.016):
        """Shading of the added parts: as the cloth they lie on. over: collars and other panels that shade what lies under their edge."""
        c = c.copy(); c[self.sewn:] = c[self.below]; q = self.q
        for n in over:
            i = q['at'][n]; P = q['panels'][n]; e = q['v'][i + np.arange(P.rim)[P.p[:P.rim, 1] > .02]]; rest = np.ones(len(c), bool); rest[i:i + len(P.p)] = False
            d = cKDTree(e).query(q['v'][rest])[0]; c[rest] *= dark + (1 - dark) * ease(d, .003, reach)
        return c


def line(q, panel, key):
    P = q['panels'][panel]; return P.p[P.edge[key]]


def width(p): return np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]


def at(p, d):
    """The point at distance d along a line."""
    s = width(p); return np.array([np.interp(d, s, p[:, 0]), np.interp(d, s, p[:, 1])])


def middle(q, side='L'):
    """The front edge of a garment that opens: neck point, hem point and the direction into the panel."""
    P = q['panels']['front' + side]; e = P.p[P.edge['cfNeck>cfHem']] if 'cfNeck>cfHem' in P.edge else P.p[P.edge['cfHem>cfNeck']][::-1]; return e, 1. if side == 'L' else -1.


def overlap(T, w=.016, lift=.0014, end=0., rounded=0.):
    """The left front laps over the right one: a strip of cloth with a real edge."""
    e, _ = middle(T.q, 'R'); a, b = e[0], e[-1]; L = np.linalg.norm(b - a); n = int(L / .014); d = (b - a) / L; b = b - d * end; o = np.array([-w, 0.])
    T.patch('lap', 'frontR', [('in', np.array([a, b]), n), ('low', np.array([b, b + o]), 2), ('out', np.array([b + o, a + o]), n), ('up', np.array([a + o, a]), 2)], lambda p: lift * ease(-p[:, 0], -.001, .006) + .0002, .012, open_=('in',)); return T


def button_face(S, colour, holes=4, name='button'):
    r = S.trim.r; c = np.linspace(0, 6.283, 40); C = np.stack([np.cos(c), np.sin(c)], 1); S.fill(name, C * r * 1.3, 0, colour); S.shade(name, C * r * .74, r * .10, .7, r * .03); S.shade(name, C * r * .88, r * .14, 1.2, r * .05)
    for k in range(holes): a = 6.283 * (k + .5) / holes; S.fill(name, np.array([np.cos(a), np.sin(a)]) * r * (.24 if holes == 4 else .2) + C * r * .09, -.6, (.02, .02, .02))


def crease(S, n, p, wide, deep, soft=None):
    """One soft fold along p (flat points): a ridge with a hollow beside it, fading at both ends."""
    p = bend(p, 12); d = np.gradient(p, axis=0); o = sew.unit(np.c_[-d[:, 1], d[:, 0]])
    for i in range(0, 12, 2):
        k = np.sin((i + 1.5) / 14 * np.pi) ** .8; q = p[i:i + 4]; r = o[i:i + 4]
        S.line(n, q, wide * .7, deep * k, soft=soft or wide * .55); S.line(n, q + r * wide * 1.15, wide * .7, -deep * k * .8, soft=soft or wide * .55)


def creases(S, amount=2.6, wide=.010, sleeves=True, body=True):
    """The small folds of thin cloth that the coarse drape cannot hold: elbows, armholes and the waist."""
    R = S.R
    for n, P in S.q['panels'].items():
        lo, hi = P.p.min(0), P.p.max(0); w = hi[0] - lo[0]
        if sleeves and n in ('sleeveL', 'sleeveR'):
            pit = P.p[P.edge['wristRight>bicepsRight']][-1][1]; mid = pit + (lo[1] - pit) * .42
            for g in (-1, 1):                                       # inside of the elbow, running out from the seam
                for i in range(5): y = mid + (i - 2) * .030 + R.normal() * .006; x = g * w * R.uniform(.24, .36); L = R.uniform(.05, .10); crease(S, n, [[x, y], [x - g * L * .5, y + R.normal() * .006 + .006], [x - g * L, y + (i - 2) * .010 + .014]], wide * R.uniform(.8, 1.2), amount * R.uniform(.6, 1.2))
                for i in range(4): a = R.uniform(.5, 1.1); x = g * w * .30; y = pit - .005 - i * .022; L = R.uniform(.05, .09); crease(S, n, [[x, y], [x - g * L * np.sin(a) * .6, y + L * .45], [x - g * L, y + L * .8]], wide, amount * R.uniform(.5, 1.))
            for i in range(5): y = lo[1] + .018 + i * .017; x = R.uniform(-.3, .3) * w; L = R.uniform(.05, .11); crease(S, n, [[x - L / 2, y], [x, y + R.normal() * .005], [x + L / 2, y + R.normal() * .008]], wide * .9, amount * R.uniform(.5, .9))
        if body and n in ('front', 'frontL', 'frontR', 'back'):
            for g in ((-1, 1) if n in ('front', 'back') else (1 if n == 'frontL' else -1,)):
                key = next(k for k in P.edge if {j.strip("'") for j in k.split('>')} == {'hem', 'armhole'} and P.p[P.edge[k]][:, 0].mean() * g > 0); e = P.p[P.edge[key]]; e = e if e[0][1] > e[-1][1] else e[::-1]; pit = e[0]; low = e[-1]; H = pit[1] - low[1]
                for i in range(4): L = R.uniform(.07, .13); a = .25 + i * .28 + R.normal() * .05; o = pit + [-g * .012, -.006 - i * .012]; crease(S, n, [o, o + [-g * L * .5 * np.cos(a), L * (.5 - i * .32) * .7], o + [-g * L * np.cos(a * .5), L * (.62 - i * .42)]], wide * 1.1, amount * R.uniform(.5, .9))
                for i in range(5): y = pit[1] - H * R.uniform(.42, .72); x = np.interp(-y, -e[:, 1], e[:, 0]); L = R.uniform(.06, .13); crease(S, n, [[x - g * .006, y], [x - g * L * .5, y - .008 + R.normal() * .006], [x - g * L, y - .022 + R.normal() * .012]], wide * 1.1, amount * R.uniform(.5, 1.))


def shirting(q, base, colour=(.60, .60, .59), button=(.52, .51, .48), stripe=None, pocket=False, pixels=2048):
    """Button shirt: placket, collar and cuffs with stitching close to the edge."""
    T = Trim(q); overlap(T); f, _ = middle(q, 'R'); H = np.ptp(f[:, 1]); step = (H - .10) / 6
    where = [('lap', f[0] + [-.0005, -.055 - i * step]) for i in range(6)]
    c = line(q, 'collar', 'start'); T.buttons('button', [(n, p) for n, p in where] + cuff_buttons(q)); T.done()
    S = Sheet(q, colour, pixels); S.trim = T; S.noise(.03, .012); S.noise(.0016, .02, (1, 6)); th = np.array(colour) * .80
    if stripe is not None:
        for n, P in q['panels'].items():
            if n == 'button': continue
            lo, hi = P.p.min(0), P.p.max(0); up = n[:4] != 'cuff'
            for x in np.arange(0, hi[0], .009).tolist() + (-np.arange(.009, -lo[0], .009)).tolist(): S.line(n, np.array([[x, lo[1]], [x, hi[1]]]), .0018, 0, stripe, .75, .0002)
    for n, P in q['panels'].items():
        if n in ('button', 'lap', 'collar'): continue
        for k in P.edge:
            x, y = (j.strip("'") for j in k.split('>'))
            if {x, y} == {'cfNeck', 'cfHem'}: continue
            if {x, y} <= {'cfHem', 'hem', 'cbHem'}: e = S.edge(n, *k.split('>')); S.line(n, S.inside(n, e, .004), .008, .2, soft=.001); S.stitches(n, S.inside(n, e, .008), th); S.shade(n, e, .003, .85, .001); continue
            if n[:4] == 'cuff':
                e = S.edge(n, *k.split('>')); S.stitches(n, S.inside(n, e, .005), th)
                if k in ('b>c', 'd>a'): S.line(n, e, .0018, -.9, soft=.0006); S.shade(n, e, .005, .72, .0015)
                continue
            seam(S, n, *k.split('>'), thread=th, rows=(.006,) if n[:4] != 'slee' and {x, y} != {'neck', 'cfNeck'} else (), gain=.88, dip=-.6, ridge=.2, wide=.008)
    creases(S)
    y = T.q['panels']['back'].p[:, 1].max() - .088; w = .24; l = np.array([[-w, y], [w, y]]); S.line('back', l, .0016, -.7, soft=.0006); S.shade('back', l, .005, .85); S.stitches('back', l + [0, .005], th)
    e, _ = middle(q, 'L'); p = e + [.016, 0]; S.stitches('frontL', p - [.003, 0], th); S.shade('frontL', p, .003, .88, .001); S.stitches('lap', line(q, 'lap', 'out') + [.0035, 0], th); S.shade('frontR', middle(q, 'R')[0] - [.018, 0], .008, .72, .002)
    for k in ('start', 'top', 'end'): e = line(q, 'collar', k); S.stitches('collar', S.inside('collar', e, .0075 if k == 'top' else .005), th); S.shade('collar', e, .003, .86, .001)
    G = q['panels']['collar']; j = G.j[4]; S.shade('collar', G.p[j], .004, 1.05, .002); b = line(q, 'collar', 'base'); S.stitches('collar', b + [0, .003], th)
    if pocket:
        c = np.array([.045, f[0][1] - .115]); b = c + np.array([[0, 0], [.105, 0], [.105, -.10], [.0525, -.122], [0, -.10], [0, 0]]); S.fill('frontL', b, .3); [S.stitches('frontL', b[i:i + 2], th) for i in range(5)]; S.stitches('frontL', b[:2] - [0, .022], th); S.shade('frontL', b[:2], .003, .7, .001)
    button_face(S, button); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 42, .6, 1.2), ('collar',))[:, None] * np.ones(3)
    return dict(weave='twill', amt=.16, fuzz=.08, rough=.86)


def cuff_buttons(q, at_=.35):
    out = []
    for s in 'LR':
        P = q['panels'].get('cuff' + s)
        if P is not None: lo, hi = P.p.min(0), P.p.max(0); out.append(('cuff' + s, [lo[0] + (.012 if s == 'L' else .012), (lo[1] + hi[1]) / 2]))
    return out


def ribbing(S, n, pitch=.0052, high=1.3, gain=.76):
    """Vertical ribs over a whole panel."""
    P = S.q['panels'][n]; a, b = P.p.min(0), P.p.max(0)
    for x in np.arange(a[0], b[0], pitch): l = np.array([[x, a[1]], [x, b[1]]]); S.line(n, l, pitch * .45, high, soft=.0007); S.shade(n, l + [pitch / 2, 0], pitch * .3, gain, .0006)


def edges(S, skip=(), ends=(), rows=None, thread=None, gain=.84, dip=-1.1, ridge=.3, wide=.007):
    """Sew every edge of the body panels; hems (open edges) get a turned band instead of a seam."""
    for n, P in S.q['panels'].items():
        if n in skip or n[:3] in ('rib', 'cuf', 'nec'): continue
        for k in P.edge:
            x, y = (j.strip("'") for j in k.split('>'))
            if {x, y} & {'cfNeck', 'cbNeck'} and {x, y} & {'cfHem', 'cbHem'}: continue
            e = S.edge(n, *k.split('>'))
            if {x, y} <= {'cfHem', 'hem', 'cbHem'} and 'hem' in ends or {x, y} == {'wristLeft', 'wristRight'} and 'wrist' in ends or {x, y} == {'shoulder', 'armhole'} and 'armhole' in ends:
                S.line(n, S.inside(n, e, .010), .020, .3, soft=.0015); S.stitches(n, S.inside(n, e, .020), thread); S.shade(n, e, .004, .8, .0015); continue
            seam(S, n, *k.split('>'), thread=thread, rows=rows or (), gain=gain, dip=dip, ridge=ridge, wide=wide)


def tshirt(q, base, colour=(.60, .60, .59), pixels=2048):
    neat(q); S = Sheet(q, colour, pixels); S.noise(.03, .012); th = np.array(colour) * .82; edges(S, ends=('hem', 'wrist'), thread=th, gain=.88, dip=-.6, ridge=.15, wide=.006); creases(S, 2.4, sleeves=False)
    for n in q['panels']:
        if n[:3] == 'nec': ribbing(S, n, .0030, .5, .9); S.shade(n, S.edge(n, 'd', 'c'), .004, .75, .001)
    b = S.edge('back', 'neck', 'cbNeck'); f = S.edge('front', 'neck', 'cfNeck')
    for n, l in (('back', b), ('back', S.edge('back', 'cbNeck', "neck'")), ('front', f), ('front', S.edge('front', 'cfNeck', "neck'"))): S.stitches(n, S.inside(n, l, .004), th)
    S.save(base); q['c'] = np.clip(1 + folds(q) * 42, .6, 1.2)[:, None] * np.ones(3)
    return dict(weave='knit', amt=.22, fuzz=.10, rough=.92)


def sweat(q, base, colour=(.58, .57, .55), cord=(.74, .73, .70), metal=(.25, .25, .25), pixels=2048):
    """Hooded sweatshirt: pouch pocket, hood with a channel and cords, ribbed cuffs and hem."""
    T = Trim(q); P = q['panels']['front']; lo = P.p[:, 1].min(); a, b, h = .098, .140, .175; g = P.p[P.edge['cfNeck>neck' if 'cfNeck>neck' in P.edge else 'neck>cfNeck']]; top = g[np.argmin(abs(g[:, 0]))]
    c = lo + .002; right = bend([[a, c + h], [a + .012, c + h * .62], [b, c + .028]], 9)
    T.patch('pocket', 'front', [('top', np.array([[-a, c + h], [a, c + h]]), 15), ('right', right, 12), ('r', np.array([[b, c + .028], [b, c]]), 2), ('low', np.array([[b, c], [-b, c]]), 20), ('l', np.array([[-b, c], [-b, c + .028]]), 2), ('left', (right * [-1, 1])[::-1], 12)],
            lambda p: .0026 + .006 * ease(abs(p[:, 0]), a * .55, a * 1.1) * ease(p[:, 1], c + .02, c + h * .45) * (1 - ease(p[:, 1], c + h * .75, c + h)), .013)
    G = q['panels']['hood']; W = G.p[:, 0].max(); eye = []
    for s in (-1, 1):                                                  # cords come out of eyelets near the front ends of the channel
        i = q['at']['hood'] + np.argmin(np.linalg.norm(G.p - [s * (W - .030), G.p[G.j[-5, 1], 1]], axis=1)); eye.append(G.p[i - q['at']['hood']]); s = 1 if q['v'][i][0] > 0 else -1; L = .205 + .012 * s; y = np.linspace(.012, L, 15); f = np.stack([s * (abs(q['v'][i][0]) + .004 + .014 * np.sin(y / L * 1.9)) + .003 * np.sin(y * 30 + s), top[1] - y], 1)
        x, n, j, w = T.place('front', f, .0036); W_ = T.weights(j, w); start = q['v'][i] + T.n[i] * .003; m = np.array([start * (1 - k) + x[0] * k + (T.n[i] * (1 - k) + n[0] * k) * .010 * np.sin(k * 3.14) for k in (0, .33, .66)])
        T.cord('cord' + 'RL'[s > 0], np.vstack([m, x]), np.vstack([[q['W'][i]], [q['W'][i] * .6 + W_[0] * .4], [q['W'][i] * .3 + W_[0] * .7], W_]), np.r_[np.repeat(j[0, 0], 3), j[:, 0]])
    T.done(); S = Sheet(q, colour, pixels); S.trim = T; S.noise(.02, .02); S.noise(.0018, .02); th = np.array(colour) * .74
    edges(S, skip=('pocket', 'hood', 'cordL', 'cordR'), rows=(.0045,), thread=th, gain=.82); creases(S, 3.2, .015)
    for n in q['panels']:
        if n[:3] in ('rib', 'cuf'): ribbing(S, n, .0045, 1.1, .80); S.shade(n, S.edge(n, 'a', 'b'), .005, .7, .0015)
    for k in ('left', 'right', 'top', 'r', 'l'):
        e = line(q, 'pocket', k); S.shade('pocket', e, .003, .84, .001); [S.stitches('pocket', S.inside('pocket', e, d), th) for d in ((.004, .022) if k in ('left', 'right') else (.004,))]; S.shade('front', e, .012, .70, .004)
    hoodie_lines(S, th, eye, metal)
    for k in ('cordL', 'cordR'): p = q['panels'][k].p; y = p[:, 1].max(); w = p[:, 0].max(); S.fill(k, np.array([[-.002, 0], [w + .002, 0], [w + .002, y], [-.002, y]]), 0, cord); [S.line(k, np.array([[0, t], [w, t + .004]]), .0012, -.5, soft=.0003) for t in np.arange(0, y, .004)]; S.fill(k, np.array([[-.002, y - .018], [w + .002, y - .018], [w + .002, y + .002], [-.002, y + .002]]), .2, np.array(cord) * .72)
    S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 40, .55, 1.2), ('hood',), .70, .03)[:, None] * np.ones(3)
    return dict(weave='knit', amt=.30, fuzz=.25, rough=.95)


def hoodie_lines(S, th, eye=(), metal=(.25, .25, .25)):
    """Seams, channel and eyelets of a hood."""
    G = S.q['panels']['hood']; W = G.p[:, 0].max(); r, c = G.j.shape; m = c // 2; b = G.p[G.j[0]]; S.line('hood', b, .003, -.8, soft=.001); S.shade('hood', b, .010, .72, .003); top = G.p[G.j[-3]]; S.stitches('hood', G.p[G.j[-6]], th); S.shade('hood', top, .003, .82, .001)
    for s in (-1, 1): l = np.stack([G.p[G.j[:-3, m], 0] + s * .032, G.p[G.j[:-3, m], 1]], 1); S.line('hood', l, .0018, -.9, soft=.0007); S.shade('hood', l, .005, .80, .0015); S.stitches('hood', l + [s * .004, 0], th)
    R = S.R; y = G.p[G.j[:, m], 1]
    for i in range(9): h = y[-1] * R.uniform(.38, .72); w = R.uniform(.05, .13); x = R.normal() * .03; sag = R.uniform(.004, .02); crease(S, 'hood', [[x - w, h + sag], [x, h], [x + w, h + sag]], .013, 2.6 * R.uniform(.5, 1.))
    k = np.linspace(0, 6.283, 24); C = np.stack([np.cos(k), np.sin(k)], 1)
    for e in eye: S.fill('hood', e + .0055 * C, .8, metal); S.fill('hood', e + .0028 * C, -1.5, (.02, .02, .02))


def cardigan(q, base, colour=(.60, .58, .54), button=(.30, .26, .20), pixels=2048):
    """Fine knit with a ribbed button band."""
    T = Trim(q); overlap(T, .013, .0018); f, _ = middle(q, 'R'); H = f[0][1] - f[-1][1]; n = 5; T.buttons('button', [('lap', [-.0005, f[0][1] - .016 - i * (H - .03) / (n - 1)]) for i in range(n)], r=.0085, thick=.003).done()
    S = Sheet(q, colour, pixels); S.trim = T; S.noise(.02, .02); S.noise(.0018, .03, (1, 5)); edges(S, skip=('lap', 'button'), gain=.86, dip=-.8, ridge=.2); creases(S, 2.2, .014)
    for n in q['panels']:
        if n[:3] in ('rib', 'cuf', 'nec'): ribbing(S, n, .0040, .9, .82)
    for n, w in (('lap', (-.013, 0)), ('frontL', (0, .013))):
        for y in np.arange(f[-1][1], f[0][1], .0040): S.line(n, np.array([[w[0], y], [w[1], y]]), .0018, .7, soft=.0006)
    S.line('frontL', middle(q, 'L')[0] + [.013, 0], .002, -1.1, soft=.0008); S.shade('frontL', middle(q, 'L')[0] + [.0135, 0], .005, .78, .0015); S.shade('frontR', f - [.015, 0], .009, .70, .002)
    button_face(S, button); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 40, .6, 1.2))[:, None] * np.ones(3)
    return dict(weave='knit', amt=.60, fuzz=.35, rough=.95)


def zip_line(S, names=('frontL', 'frontR', 'neck0', 'neck3'), tape=(.10, .10, .11), teeth=(.26, .26, .27), wide=.008):
    """A zip along the front edge and up the collar."""
    for n in names:
        e = S.edge(n, 'cfNeck', 'cfHem') if n[0] == 'f' else S.edge(n, *(('a', 'd') if n == 'neck0' else ('b', 'c'))); L = width(e)[-1]
        S.line(n, S.inside(n, e, wide / 2), wide, -.6, tape, soft=.0005); S.shade(n, S.inside(n, e, wide + .002), .005, .72, .0015); S.line(n, e, .006, .9, teeth, soft=.0002)
        for u in np.arange(0, L, .0032): a = at(e, u); S.line(n, np.array([a - [.0028, 0], a + [.0028, 0]]), .0014, .6, np.array(teeth) * 1.7, soft=.0002)
        S.stitches(n, S.inside(n, e, wide + .005), S.thread)


def pile(q, base, colour=(.58, .56, .51), trim=(.34, .33, .31), pixels=2048):
    """Fleece jacket: short curly pile, a zip, a chest pocket and bound edges."""
    T = Trim(q); f, _ = middle(q, 'L'); a = np.array([.055, f[0][1] - .085]); box = a + np.array([[0, 0], [.105, 0], [.105, -.115], [0, -.115]]); k = ('top', 'out', 'low', 'in'); T.patch('pocket', 'frontL', [(k[i], box[[i, (i + 1) % 4]], (8, 9, 8, 9)[i]) for i in range(4)], .0025, .013).done()
    S = Sheet(q, colour, pixels); S.trim = T; S.thread = np.array(colour) * .72; S.noise(.006, .055); S.noise(.0028, .06); S.noise(.012, .035); edges(S, skip=('pocket',), gain=.80, dip=-1.4, ridge=.5, wide=.012); creases(S, 1.6, .020)
    im = np.asarray(fabric.Image.fromarray(S.R.normal(size=(pixels // 5,) * 2).astype('f4')).resize((pixels, pixels), 3)); S.h += im * .35
    for n, P in q['panels'].items():
        for e in P.edge:
            if '>' not in e: continue
            x, y = (j.strip("'") for j in e.split('>'))
            if {x, y} <= {'cfHem', 'hem', 'cbHem'} or {x, y} == {'wristLeft', 'wristRight'} or n[:4] == 'neck' and e == 'a>b': l = P.p[P.edge[e]]; S.line(n, S.inside(n, l, .006), .012, .4, trim, soft=.0005); S.shade(n, S.inside(n, l, .0135), .005, .75, .0015)
    t = line(q, 'pocket', 'top'); S.line('pocket', S.inside('pocket', t, .008), .016, .4, trim, soft=.0005); [S.shade('frontL', line(q, 'pocket', e), .012, .7, .004) for e in k]; zip_line(S); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 38, .6, 1.2))[:, None] * np.ones(3)
    return dict(weave='fleece', amt=1., fuzz=.8, rough=1.)


def lapels(T, wide=.078, tuck=.007, lift=.0035, round_=.004):
    """Turned back fronts: from the top button up to the collar, lying on the chest."""
    q = T.q; c = q['v'][q['at']['collar'] + q['panels']['collar'].edge['base'][[0, -1]]]
    for s, g in (('L', 1.), ('R', -1.)):
        n = 'front' + s; P = q['panels'][n]; wide_ = wide * abs(P.p[next(P.edge[k] for k in P.edge if set(k.split('>')) == {'shoulder', 'neck'})][:, 0]).max() / .185; k = next(k for k in P.edge if set(k.split('>')) == {'neck', 'cfNeck'}); e = P.edge[k]; p = P.p[e]; j = np.linalg.norm(q['v'][q['at'][n] + e][:, None] - c[None], axis=2).min(1).argmin()
        if abs(p[0][0]) > abs(p[-1][0]): p, j = p[::-1], len(p) - 1 - j                          # from the button upwards
        top = p[j]; u = sew.unit(top - p[0]); o = np.array([u[1], -u[0]]); o *= np.sign(o[0] * g); roll = np.vstack([p[:j + 1], top + u * tuck]); tip = top + o * wide_ + u * .002; W = width(roll)[-1]
        neck = np.array([roll[-1], top + o * wide_ * .55 + u * tuck, top + o * wide_ * .60, tip]); m = (tip + p[0]) / 2 + o * wide_ * .20 - u * .02; outer = np.array([(1 - t) ** 2 * tip + 2 * t * (1 - t) * m + t * t * p[0] for t in np.linspace(0, 1, 24)])
        a, b = tip - o * .008, outer[1]; outer = np.vstack([[tip - o * round_ * .3 - u * round_ * .3], outer[1:]]); neck[-1] = outer[0]
        def high(x, r0=p[0], o=o): r = (x - r0) @ o; return lift * ease(r, -.0005, .005) * (1 + .8 * np.exp(-(r / .022) ** 2))
        T.patch('lapel' + s, n, [('roll', roll, int(W / .012)), ('neck', neck, 6), ('outer', outer, int(W / .011))], high, .012, .003, open_=('roll',))
    return T


def flaps(T, y, x=(.045, .172), h=.052, names=('L', 'R'), lift=.003, slope=.008):
    for s in names:
        g = 1 if s == 'L' else -1; a, b = np.array([g * x[0], y]), np.array([g * x[1], y + slope]); d = np.array([0, -h]); r = np.array([g * .012, 0]); w = int((x[1] - x[0]) / .013)
        low = bend([a + d * .72, a + d * .95 + r * .3, a + d + r * 1.2, (a + b) / 2 + d * 1.02, b + d - r * 1.2, b + d * .95 - r * .3, b + d * .72], 16)
        T.patch('flap' + s, 'front' + s, [('top', np.array([a, b]), w), ('b', np.array([b, low[-1]]), 3), ('low', low[::-1], 16), ('a', np.array([low[0], a]), 3)], lift, .013, .003)
    return T


def shoulder_pads(q, high=.009, reach=.055):
    """Lift the end of the shoulder as a thin pad does."""
    for s, b in (('L', ''), ('R', '')):
        P = q['panels']['front' + s]; c = q['v'][q['at']['front' + s] + next(P.edge[k] for k in P.edge if set(k.split('>')) == {'shoulder', 'neck'})]; c = c[np.argmax(abs(c[:, 0]))]
        k = np.exp(-(np.linalg.norm((q['v'] - c) * [.75, 1, 1], axis=1) / reach) ** 2); q['v'] = q['v'] + np.outer(k, [np.sign(c[0]) * high * .55, high, 0])


def tailoring(q, base, colour=(.58, .56, .53), button=(.10, .085, .07), rows=2, pitch=.11, r=.0105, wide=.078, flap=-.475, pocket=(.045, .172), fh=.052, welt=True, sleeve_buttons=3, weave='wool', amt=.5, fuzz=.3, pixels=2048, pad=.009, fleck=.05):
    """Jacket or coat with lapels, flap pockets, a breast welt, vent and buttons."""
    q['v'] = q['v'].copy(); shoulder_pads(q, pad); T = Trim(q); T.fresh(); P = q['panels']['frontR']; e = P.p[next(P.edge[k] for k in P.edge if set(k.split('>')) in ({'cfNeck', 'low'}, {'cfNeck', 'cfHem'}))]; e = e if e[0][1] > e[-1][1] else e[::-1]; w = .021; n = max(3, int(np.ptp(e[:, 1]) / .014)); a, b = e[0], e[-1]; long_ = q['panels']['back'].p[:, 1].min() < -.85; closed = P.p[:, 1].min() + .02 > P.p[abs(P.p[:, 0]) < .002][:, 1].min()          # fronts that run straight down to the hem
    if closed: b = np.array([0, P.p[abs(P.p[:, 0]) < .002][:, 1].min()]); n = int((a[1] - b[1]) / .016)
    side = np.array([a + [-w, -.016], b + [-w, .0 if closed else .022]]); low = [b, side[1]] if closed else bend([b, b + [-w * .62, .004], side[1]], 6)
    out = side[::-1]
    T.patch('lap', 'frontR', [('in', np.array([a, b]), n), ('low', np.array(low), 3), ('out', out, max(3, n - 3)), ('up', bend([side[0], a + [-w * .72, -.004], a], 6), 3)], lambda p: .0028 * ease(-p[:, 0], -.001, .007) + .0003, .012, .003, open_=('in',))
    lapels(T, wide); flaps(T, flap, pocket, fh)
    if 'collar' in q['panels']: t = T.rim(q['panels']['collar'].t) + q['at']['collar']; q['t'] = np.vstack([q['t'], t[(abs(q['v'][t][:, :, 0]) > .06).all(1)]])          # the collar's points are no opening either
    if welt: c = np.array([.075, -.205]); T.patch('welt', 'frontL', [('low', c + np.array([[0, 0], [.092, .012]]), 7), ('b', c + np.array([[.092, .012], [.092, .034]]), 2), ('top', c + np.array([[.092, .034], [0, .022]]), 7), ('a', c + np.array([[0, .022], [0, 0]]), 2)], .0025, .012, .002)
    y = a[1] - .012 - np.arange(rows) * pitch; where = [('lap', [-.0005, t]) for t in y]
    for s in 'LR':
        U = q['panels']['sleeve' + s]
        if 'elbowRight>ventRight' not in U.edge and 'ventRight>elbowRight' not in U.edge: continue
        l = U.p[next(U.edge[k] for k in U.edge if set(k.split('>')) == {'elbowRight', 'ventRight'})]; l = l if l[0][1] < l[-1][1] else l[::-1]; g = np.sign(U.p[:, 0].mean() - l[0][0]); where += [('sleeve' + s, at(l, .035 + i * .019) + [g * .013, 0]) for i in range(sleeve_buttons)]
    T.buttons('button', where, r=r, thick=.0036, sides=16); T.done()
    S = Sheet(q, colour, pixels); S.trim = T; th = np.array(colour) * .74; S.noise(.012, .008); S.noise(.0016, fleck); S.noise(.0045, fleck * .5, (1, 3)); added = ('lap', 'lapelL', 'lapelR', 'flapL', 'flapR', 'welt', 'button', 'collar')
    for n, P in q['panels'].items():
        if n in added: continue
        for k in P.edge:
            x, y_ = (j.strip("'") for j in k.split('>')); e_ = S.edge(n, *k.split('>'))
            if {x, y_} in ({'cfNeck', 'low'}, {'cfNeck', 'cfHem'}, {'cbNeck', 'cbHem'}): continue
            if {x, y_} in ({'neck', 'cfNeck'}, {'low', 'cfHem'}): S.shade(n, e_, .003, .82, .001); continue
            if {x, y_} <= {'cfHem', 'hem', 'cbHem', 'sideHem', 'bsHem', 'hemLeft', 'ventRight', 'wristRight', 'wristLeft'}: S.line(n, S.inside(n, e_, .016), .032, .25, soft=.003); S.shade(n, e_, .004, .76, .0015); continue
            arm = {x, y_} & {'armholePitch', 'armholeHollow', 'top', 'usTip', 'pit', 'frontPitchPoint', 'fsArmhole', 'armhole', 'tip'} and {x, y_} & {'shoulder', 'armholePitch', 'pit', 'usLeftEdge', 'top', 'bsArmholeHollow', 'bicepsRight', 'bicepsLeft'}
            seam(S, n, *k.split('>'), gain=.80 if arm else .86, dip=-1.2 if arm else -.8, ridge=.5 if arm and n[:3] == 'sle' else .2, wide=.012 if arm else .009)
    B = q['panels']['back'].p; hi, lo = B[abs(B[:, 0]) < .02][:, 1].max(), B[:, 1].min(); v = lo + (hi - lo) * (.42 if long_ else .30); c = np.array([[0, hi], [0, lo]]); S.line('back', c, .0018, -.9, soft=.0007); S.shade('back', c, .005, .84, .0015); l = np.array([[0, v], [0, lo]]); S.line('back', l + [.002, 0], .003, -2., soft=.0007); S.shade('back', l + [.004, 0], .009, .62, .002); S.stitches('back', np.array([[0, v], [.032, v - .012]]), th)
    for s, g in (('L', 1), ('R', -1)):
        n = 'front' + s; f = line(q, 'flap' + s, 'top'); S.line('flap' + s, f, .004, .9, soft=.0008); S.shade('flap' + s, f - [0, .004], .003, .74, .001); S.shade(n, line(q, 'flap' + s, 'low'), .012, .66, .004); S.shade(n, f + [0, .003], .004, .8, .0015); z = 'flap' + s
        [S.stitches(z, S.inside(z, line(q, z, k), .005), th) for k in ('a', 'low', 'b')]; dart = np.array([[g * .098, f[:, 1].mean()], [g * .096, -.225]]); S.line(n, dart, .0016, -.6, soft=.0007); S.shade(n, dart, .005, .88, .0015)
        z = 'lapel' + s; o = line(q, z, 'outer'); S.stitches(z, S.inside(z, o, .005), th); [S.shade(z, line(q, z, k), .003, .84, .001) for k in ('outer', 'neck')]; S.shade(n, o, .014, .62, .005); t = o[0]; hole = t + [-g * .030, -.030]; S.line(z, np.array([hole, hole + [g * .017, -.004]]), .0022, .5, th, soft=.0004)
    S.stitches('lap', S.inside('lap', line(q, 'lap', 'out'), .005), th); S.shade('lap', line(q, 'lap', 'out'), .003, .84, .001); S.shade('frontR', line(q, 'lap', 'out') - [.003, 0], .012, .60, .003)
    if welt: [S.shade('welt', line(q, 'welt', k), .003, .8, .001) for k in ('low', 'top', 'a', 'b')]; S.shade('frontL', line(q, 'welt', 'low'), .006, .74, .002); S.shade('frontL', line(q, 'welt', 'top') + [0, .002], .005, .6, .0015)
    for k in ('start', 'top', 'end'): o = line(q, 'collar', k); S.stitches('collar', S.inside('collar', o, .009 if k == 'top' else .005), th); S.shade('collar', o, .004, .84, .001)
    button_face(S, button); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 28, .72, 1.15), ('collar',), .7, .02)[:, None] * np.ones(3)
    return dict(weave=weave, amt=amt, fuzz=fuzz, rough=.92)


PAINTS = dict(shirting=shirting, tshirt=tshirt, sweat=sweat, cardigan=cardigan, pile=pile, tailoring=tailoring)

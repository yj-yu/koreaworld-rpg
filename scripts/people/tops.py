"""Shirts, hoodies, blazers, coats and other clothes of the upper body: how their panels are cut and sewn.

The bodies come from FreeSewing (sven, simon, jaeger, hugo). Only the outlines that differ from the draft are changed here:
necklines, hems and the way the front closes. Collars and hoods are shaped after the body of the garment has been draped.
Lapels, plackets, pockets and buttons lie flat on the cloth and are added when the piece is painted (tops_paint.py).
"""
import numpy as np
import cut
import sew
from cut import Piece, box, flat, sleeve, strip


def ease(a, lo, hi):
    a = np.clip((a - lo) / (hi - lo), 0, 1); return a * a * (3 - 2 * a)


def along(p):
    return np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]


def bezier(a, b, c, n=16):
    t = np.linspace(0, 1, n + 1)[1:, None]; return (1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(b) + t * t * np.array(c)


# ---- drafts. They return panels like cut.draft: [corner names, points], y pointing down, the middle of the body at x = 0

def simon(home, m, options):
    """Shirt block. The yoke is joined to the back, its seam is painted."""
    D = cut.draft(home, 'simon', m, options); keep = lambda s, *no: [[n, [list(q) for q in p]] for n, p in s if not set(n) & set(no)]
    front = [[n, [[-x, y] for x, y in p]] for n, p in keep(D['frontRight'], 'placketTopEdge', 'placketBottomEdge')]; k = next(i for i, (n, _) in enumerate(front) if 'cfNeck' in n)
    low = next(p[-1] for n, p in front if 'cfHem' in n); front = front[:k + 1] + [[['cfHem'], [low]]]
    back = keep(D['back'], 'cbYoke'); y = D['yoke']; i = next(i for i, (n, _) in enumerate(y) if 'shoulder' in n); back = back + [list(s) for s in y[i:i + 3]] + [[['cbHem'], [next(p[-1] for n, p in back if 'cbHem' in n)]]]
    return dict(front=front, back=back, sleeve=D['sleeve'])


def sven(home, m, options):
    return cut.draft(home, 'sven', m, options)


def neckline(D, depth=0., wide=0., back=0., v=None):
    """Lower the neckline by `depth` and move it out by `wide` metres. v: height of the point of a V neck below the shoulder."""
    for k, c, down in (('front', 'cfNeck', depth), ('back', 'cbNeck', back)):
        s = D[k]; i = next(i for i, (n, _) in enumerate(s) if c in n); a = np.array(s[i - 1][1][-1]); e = np.array(s[i][1][-1]); sh = np.array(s[i - 2][1][-1]); g = np.sign(a[0])
        u = (sh - a) / np.linalg.norm(sh - a); a = a + u * wide; s[i - 1][1][-1] = list(a)
        if v and k == 'front': e = np.array([0, v]); s[i][1] = [list(p) for p in bezier(a, (a * .52 + e * .48) + [g * .006, 0], e)]
        else: e = e + [0, down]; s[i][1] = [list(p) for p in bezier(a, [a[0] * .92, e[1] + .002], e)]
        for n, p in s:                       # the middle line starts at the new neck
            if c in n: p[-1] = list(e)
    return D


def hem(D, side=0., waist=0., at=None):
    """Raise the hem towards the side seams (shirt tails) and take the sides in at the waist (metres per seam)."""
    for k in ('front', 'back'):
        s = D[k]; low = max(q[1] for _, p in s for q in p); w = max(abs(q[0]) for n, p in s for q in p if 'hem' in n)
        for n, p in s:
            for q in p:
                r = ease(abs(q[0]), w * .35, w) * ease(q[1], low - .15, low); q[1] -= side * r
                if waist: q[0] -= np.sign(q[0]) * waist * np.exp(-((q[1] - at) / .10) ** 2) * ease(abs(q[0]), w * .5, w * .8)
    # straight lines need points in between to follow the change
    return D


def lengthen(D, longer, flare=0.):
    """Move the hem down and out (metres)."""
    for k in ('front', 'back'):
        for n, p in D[k]:
            if set(n) & {'hem', 'cfHem', 'cbHem'}: p[-1] = [p[-1][0] + (np.sign(p[-1][0]) * flare if 'hem' in n else 0), p[-1][1] + longer]
    return D


def dense(D, step=.02):
    """Break long straight lines up, so that they can be bent."""
    for k in ('front', 'back'):
        last, out = None, []
        for n, p in D[k]:
            q = []
            for x in p:
                if last is not None: c = max(1, int(np.linalg.norm(np.subtract(x, last)) / step)); q += [list(np.array(last) + (np.array(x) - last) * j / c) for j in range(1, c)]
                q.append(list(x)); last = x
            out.append([n, q])
        D[k] = out
    return D


# ---- clothes

def coarse(r, step):
    """Ask for a wider mesh than the default (read by cut.assemble)."""
    r[2]['step'] = step; return r


def shirt(home, b, m, at, step=.011, tail=.045, **options):
    o = dict(split=True, rib=0, cuff=.058, collar=0, snug=(1, 1, 1.30), chestEase=.21, hipsEase=.20, waistEase=.34, bicepsEase=.27, cuffEase=.42, lengthBonus=.20, collarEase=.05); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, design=lambda h, m, o: hem(dense(simon(h, m, o)), tail), **o), .0135)


def tee(home, b, m, at, step=.011, short=.33, **options):
    """Short sleeves: the sleeve is cut off at `short` of its length and hangs open."""
    def draft(h, m, o):
        D = neckline(sven(h, m, o), .008, .002); s = D['sleeve']; low = max(q[1] for _, p in s for q in p); w = max(abs(q[0]) for n, p in s for q in p if 'bicepsRight' in n)
        for n, p in s:
            if 'wristRight' in n or 'wristLeft' in n: p[-1] = [np.sign(p[-1][0]) * w * .93, low * short]
        return D
    o = dict(rib=0, cuff=0, collar=.018, snug=(1, .86, 1), chestEase=.20, hipsEase=.20, bicepsEase=.32, lengthBonus=.24); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, design=draft, **o), .0135)


def hoodie(home, b, m, at, step=.011, **options):
    o = dict(rib=.06, cuff=.06, collar=0, snug=(.86, 1, 1.18), chestEase=.27, hipsEase=.27, bicepsEase=.42, cuffEase=.55, shoulderEase=.03, lengthBonus=.08, sleeveLengthBonus=-.03); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, design=lambda h, m, o: neckline(sven(h, m, o), .012, .006), **o), .0135)


# ---- collars and hoods, shaped on the draped garment

def rim(q, chain):
    """Points along a chain of panel edges, as one line."""
    P, ids = q['panels'], []
    for n, a, b in chain:
        e = P[n].edge; k = e[f'{a}>{b}'] if f'{a}>{b}' in e else e[f'{b}>{a}'][::-1]; ids += list((k + q['at'][n])[0 if not ids else 1:])
    return np.array(ids)


NECK = (('frontL', 'cfNeck', 'neck'), ('back', 'neck', 'cbNeck'), ('back', 'cbNeck', "neck'"), ('frontR', 'neck', 'cfNeck'))
NECK1 = (('front', 'cfNeck', 'neck'), ('back', 'neck', 'cbNeck'), ('back', 'cbNeck', "neck'"), ('front', "neck'", 'cfNeck'))


class Grid:
    """A panel made of rows and columns, with the same fields as sew.Panel."""

    def __init__(self, name, flat, close=False):
        r, c = flat.shape[:2]; i = np.arange(r * c).reshape(r, c); ring = np.r_[i[0, :-1], i[:-1, -1], i[-1, :0:-1], i[:0:-1, 0]]; new = np.full(r * c, -1); new[ring] = np.arange(len(ring)); rest = np.where(new < 0)[0]; new[rest] = np.arange(len(ring), r * c)
        self.name, self.place, self.new = name, None, new; self.order = np.argsort(new); self.p = flat.reshape(-1, 2)[self.order]; self.rim = len(ring); j = new[i]
        a, b, d, e = j[:-1, :-1].ravel(), j[:-1, 1:].ravel(), j[1:, 1:].ravel(), j[1:, :-1].ravel(); odd = (np.add.outer(np.arange(r - 1), np.arange(c - 1)) % 2).ravel() > 0
        self.t = np.vstack([np.c_[a, b, d][~odd], np.c_[a, d, e][~odd], np.c_[a, b, e][odd], np.c_[b, d, e][odd]]); self.edge = {'base': j[0], 'end': j[:, -1], 'top': j[-1], 'start': j[:, 0]}; self.j = j


def join(q, G, x, base=None):
    """Add a panel with points x (rows, columns, 3) to a draped garment. base: garment points its first row is sewn to."""
    x = x.reshape(-1, 3)[G.order]; N = len(q['v']); g = q['weld'].max() + 1 + np.arange(len(x)); t = G.t
    if base is not None: x[G.j[0]] = q['v'][base]; g[G.j[0]] = q['weld'][base]
    q['at'][G.name] = N; q['panels'][G.name] = G
    q.update(v=np.vstack([q['v'], x]), t=np.vstack([q['t'], t + N]), flat=np.vstack([q['flat'], G.p]), weld=np.unique(np.r_[q['weld'], g], return_inverse=True)[1])
    return q


def facing(G, X, out):
    """Turn the triangles so that the part before the edge looks outwards."""
    r, c = X.shape[:2]; x = X.reshape(-1, 3)[G.order]; f = np.cross(x[G.t[:, 1]] - x[G.t[:, 0]], x[G.t[:, 2]] - x[G.t[:, 0]]); k = np.isin(G.t, G.j[-4:-2]).all(1); o = np.zeros((r * c, 3)); o[G.j] = out + [0, .5, 0]
    if (f[k] * o[G.t[k, 0]]).sum() < 0: G.t = G.t[:, ::-1]


def even(x, rounds, w):
    """Smooth rows and columns of a grid of points; w is how much each row may move."""
    for _ in range(rounds):
        y = x.copy(); y[1:-1] = (x[:-2] + x[2:]) / 2; z = x.copy(); z[:, 1:-1] = (x[:, :-2] + x[:, 2:]) / 2; x = x + w * ((y + z) / 2 - x) * .5
    return x


def lift(x, field, gap):
    """Push points out of whatever they sank into."""
    s = x.shape; x = x.reshape(-1, 3); gap = np.broadcast_to(gap, s[:-1]).ravel(); d = field.d.astype(float)
    for _ in range(3):
        for i in range(len(x)):
            v, *n = sew.sample(d, field.lo, field.h, *x[i]); n = np.array(n); l = np.linalg.norm(n)
            if v < gap[i] and l > .2: x[i] += n / l * min(gap[i] - v, .006)
    return x.reshape(s)


def turndown(q, field, centre, chain=NECK, stand=.030, front=.022, fall=.044, point=.068, spread=.034, lean=.12, roll=.004, gap=.004, thick=.0016, step=.0085, skip=0., notch=0., name='collar'):
    """A collar that stands on the neckline, turns over and falls outside.

    stand, front: height of the standing part at the back and in front. fall, point: length of the falling part at the
    back and at the front corners. spread: how far the corners point outwards. skip: how much of the line stays free in front.
    notch: share of the corner that lies along a lapel before it turns away from it.
    """
    ids = rim(q, chain); L = q['v'][ids]; s = along(L); k = (s >= skip) & (s <= s[-1] - skip); ids, L = ids[k], L[k]; s = along(L); w = s[-1]; n = len(ids)
    for _ in range(6): L[1:-1] = L[1:-1] * .5 + (L[:-2] + L[2:]) * .25
    u = s / w; end = 1 - ease(np.minimum(u, 1 - u) * w, .0, .10); hs = stand + (front - stand) * (1 - ease(np.minimum(u, 1 - u), 0, .33)); hf = fall + (point - fall) * end
    c = np.array([0, centre]); rows_s, rows_f = 4, max(5, int(point / step)); N = rows_s + rows_f + 3
    out = np.zeros((n, 3)); o = L[:, [0, 2]] - [0, centre]; out[:, [0, 2]] = o / np.linalg.norm(o, axis=1, keepdims=True)
    for _ in range(8): out[1:-1] = sew.unit(out[1:-1] * .5 + (out[:-2] + out[2:]) * .25)
    up = np.array([0, 1., 0]); X = np.zeros((N, n, 3)); V = np.zeros((N, n)); tang = sew.unit(np.gradient(L, axis=0)); side = np.where(u < .5, 1, -1)[:, None] * tang
    for i in range(rows_s + 1): a = i / rows_s; X[i] = L + (up * a - out * lean * a) * hs[:, None]; V[i] = a * hs
    top = X[rows_s].copy(); r = roll
    for j, a in enumerate((50, 105)): a = np.radians(a); X[rows_s + 1 + j] = top + out * r * (1 - np.cos(a)) + up * r * np.sin(a); V[rows_s + 1 + j] = V[rows_s] + r * a
    d = field.d.astype(float); base = X[rows_s + 2].copy(); f = np.repeat([[.55, -.84]], n, 0); x = base.copy(); V0 = V[rows_s + 2]
    for j in range(rows_f - 1):
        h = (hf - 2 * r) / (rows_f - 1); f = f * .62 + np.array([.10, -1.]) * .38
        for i in range(n):
            f[i] /= np.linalg.norm(f[i]); x[i] += (out[i] * f[i, 0] + up * f[i, 1]) * h[i] + side[i] * end[i] * spread * h[i] / point * (1 if not notch else 0 if (j + 1) / (rows_f - 1) < notch else 1 / (1 - notch))
            stem = L[i] + (up - out[i] * lean) * np.clip(x[i, 1] - L[i, 1], 0, hs[i]); keep = (x[i] - stem) @ out[i]          # stay clear of the standing part
            if keep < .006 and x[i, 1] > L[i, 1] - .004: x[i] += out[i] * (.006 - keep)
            for _ in range(4):
                v, *g = sew.sample(d, field.lo, field.h, *x[i]); g = np.array(g); l = np.linalg.norm(g)
                if v < gap and l > .2: m = min(gap - v, .008); x[i] += g / l * m; o_ = np.array([g @ out[i], g[1]]) / l; t = np.array([o_[1], -o_[0]]); t *= np.sign(t @ [.3, -1.]); f[i] = t
                else: break
        X[rows_s + 3 + j] = x; V[rows_s + 3 + j] = V0 + (j + 1) * h
    w_ = np.zeros((N, 1, 1)); w_[rows_s + 2:-1] = 1; X[:-1] = even(X[:-1], 10, w_[:-1]); X[rows_s + 3:-1] = lift(X[rows_s + 3:-1], field, gap)
    X[-1] = X[-2]; e = np.gradient(X[-2], axis=0); inward = sew.unit(X[-3] - X[-2]); nrm = sew.unit(np.cross(e, X[-2] - X[-3])); nrm *= np.sign((nrm * (out + up)).sum(1, keepdims=True)); X[-1] = X[-2] - nrm * thick * 1.6 + inward * thick; V[-1] = V[-2] + thick * 1.5  # the edge turns under
    G = Grid(name, np.stack([np.repeat((s - w / 2)[None], N, 0), V], -1)); facing(G, X, out); return join(q, G, X, ids)


def outside(field, p, out, gap, far=.16):
    """How far a point has to move along `out` to clear the cloth and body it may be in."""
    d = field.d.astype(float); o = np.arange(-.02, far, .004); v = np.array([sew.sample(d, field.lo, field.h, *(p + out * k))[0] for k in o]); k = np.where(v < gap)[0]
    return 0. if not len(k) else o[min(k[-1] + 1, len(o) - 1)]


def spline(p, n):
    """n points at even steps along a smooth line through p (any dimension)."""
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); t = np.linspace(0, 1, 12, endpoint=False)[:, None]; o = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]): o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.vstack(o + [p[-1:]]); s = along(o); return np.stack([np.interp(np.linspace(0, s[-1], n), s, o[:, k]) for k in range(p.shape[1])], 1)


def hood(q, field, centre, chain=NECK1, deep=.215, thick=.062, high=.030, rows=17, gap=.004, seed=4):
    """A hood pushed off the head: it stands around the neck, falls over behind and hangs there as a pouch.

    Seen from the seam the cloth runs down the back, turns at the bottom, comes up outside, folds over at the top and
    ends with its opening edge near the neck. In front the pouch shrinks until only the two edges are left.
    """
    ids = rim(q, chain); L = q['v'][ids].copy(); n = len(ids); s = along(L); w = s[-1]; u = s / w
    for _ in range(10): L[1:-1] = L[1:-1] * .5 + (L[:-2] + L[2:]) * .25
    o = L[:, [0, 2]] - [0, centre]; out = np.zeros((n, 3)); out[:, [0, 2]] = o / np.linalg.norm(o, axis=1, keepdims=True)
    for _ in range(12): out[1:-1] = sew.unit(out[1:-1] * .5 + (out[:-2] + out[2:]) * .25)
    a = np.abs(u - .5) * 2; back = 1 - ease(a, .10, .62); side = 1 - ease(a, .55, 1.)                                    # share of the pouch, share of the roll around the neck
    R = np.random.default_rng(seed); wave = sum(R.normal() * np.sin((k + 1) * 3.14 * u + R.uniform(0, 6)) for k in range(2, 7)) * .10; D = deep * back ** 1.5; T = (.014 + .022 * side + (thick - .036) * back) * (1 + .5 * wave); H = .016 + (.038 * side + (high - .046) * back) * (1 + wave)
    X = np.zeros((rows, n, 3)); V = np.zeros((rows, n)); y = np.array([0, 1., 0])
    for i in range(n):
        d, t, h = D[i], T[i], H[i]
        p = np.array([[0, 0], [.12 * t, .1 * h - .52 * d], [.52 * t, -d * 1.02], [t * 1.02, -.62 * d + .15 * h], [t * 1.0, .50 * h - .10 * d], [t * .68, h], [t * .30, h * .90], [t * .16, h * .35 - .12 * d]])
        c = spline(p, rows); V[:, i] = along(c)
        for j in range(rows): e = L[i] + y * c[j, 1]; X[j, i] = e + out[i] * (c[j, 0] + (max(0., outside(field, e, out[i], gap)) if c[j, 1] < .010 and j else 0.))
    drop = np.clip((L[None, :, 1] - X[..., 1]) / deep, 0, 1); X[..., 0] *= 1 - .42 * drop ** .8 * back                   # the bag narrows towards its bottom
    X[1:] = even(X, 6, np.r_[0, np.ones(rows - 1)][:, None, None])[1:]; X[1:] = lift(X[1:], field, gap)
    G = Grid('hood', np.stack([np.repeat((s - w / 2)[None], rows, 0), V], -1)); r = rows // 2; m = n // 2; x = X.reshape(-1, 3)[G.order]; f = np.cross(x[G.t[:, 1]] - x[G.t[:, 0]], x[G.t[:, 2]] - x[G.t[:, 0]]); k = np.isin(G.t, G.j[r:r + 3, m - 3:m + 4]).all(1)
    if (f[k] @ out[m]).sum() < 0: G.t = G.t[:, ::-1]
    return join(q, G, X, ids)


def cardigan(home, b, m, at, step=.011, v=.23, **options):
    """Fine knit with a V neck. One ribbed band runs around the neck, the button band is laid on later."""
    o = dict(split=True, rib=.050, cuff=.055, collar=.022, snug=(.94, .985, 1.75), chestEase=.19, hipsEase=.18, bicepsEase=.32, cuffEase=.7, lengthBonus=.20, sleeveLengthBonus=.005); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, design=lambda h, m, o: neckline(sven(h, m, o), v=v, wide=.006), **o), .0135)


def pullover(home, b, m, at, step=.011, v=.165, **options):
    """V neck sweater with room for a shirt, whose collar shows in the neckline."""
    o = dict(rib=.055, cuff=.055, collar=.022, snug=(.96, .985, 1.75), chestEase=.20, hipsEase=.19, bicepsEase=.34, cuffEase=.7, shoulderEase=.01, lengthBonus=.20, sleeveLengthBonus=.005); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0130, design=lambda h, m, o: neckline(sven(h, m, o), v=v, wide=.006), **o), .0130)


def fleece(home, b, m, at, step=.011, **options):
    o = dict(split=True, rib=0, cuff=0, collar=.062, snug=(1, .97, 1), chestEase=.30, hipsEase=.30, bicepsEase=.50, shoulderEase=.03, lengthBonus=.25, cuffEase=.62, sleeveLengthBonus=.07); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, **o), .0135)


def vest(home, b, m, at, step=.011, **options):
    """A padded jacket without sleeves; a soft band binds each armhole."""
    def draft(h, m, o):
        D = sven(h, m, o)
        for k in ('front', 'back'):                  # a sleeveless armhole is cut lower and further in
            s = D[k]; i = next(i for i, (n, _) in enumerate(s) if 'armhole' in n); e = s[i][1][-1]; j = [i for i, (n, _) in enumerate(s) if 'shoulder' in n][0]; g = np.sign(e[0]); y0, y1 = s[j][1][-1][1], e[1]
            for n, p in s[i:j]:
                for q in p: t = ease(q[1], y0, y1) if n != s[i][0] or q is p[-1] else 0.; q[0] -= g * .022 * t; q[1] += .022 * t
        return D
    o = dict(split=True, rib=.022, cuff=0, collar=.062, snug=(.90, .97, 1), chestEase=.24, hipsEase=.28, shoulderEase=-.02, lengthBonus=.20); o.update(options)
    P, S, X, H = cut.sweater(home, b, m, at, .0125, design=draft, **o); arm = lambda n: n.startswith('sleeve')
    P, S, X = {n: p for n, p in P.items() if not arm(n)}, [s for s in S if not arm(s[0][0]) and not arm(s[1][0])], {n: x for n, x in X.items() if not arm(n)}
    for f, q in (('frontL', ''), ('frontR', "'")): strip(P, S, X, .0125, [(f, 'armhole', 'shoulder'), ('back', 'shoulder' + q, 'armhole' + q)], 'cuff' + f[-1], .014, .90, True)
    return coarse((P, S, X, H), .0125)


def blouse(home, b, m, at, step=.011, **options):
    """A loose shirt of light cloth with full sleeves gathered into narrow cuffs."""
    return shirt(home, b, m, at, step, **{**dict(tail=.0, chestEase=.26, hipsEase=.26, waistEase=.46, bicepsEase=.55, cuffEase=.95, cuff=.032, snug=(1, 1, 1.32), sleeveLengthBonus=.05, lengthBonus=.20), **options})


def jaeger(home, m, options, v, low, longer=0., flare=0., cutaway=.055, tight=.012, bow=.010):
    """Tailored jacket block: front, side and back panel and a sleeve in two parts.

    v, low: height of the upper and the lower button below the shoulder point. longer: added length, flare: added width
    per seam at the new hem. tight, bow: how much closer to the neck the front is cut than the block, so that the lapels do
    not slide off. cutaway: how far the front edges curve apart below the last button.
    """
    D = cut.draft(home, 'jaeger', m, options); at_ = lambda s, c: next(np.array(p[-1]) for n, p in s if c in n)
    f, sd, bk = D['front'], D['side'], D['back']; hip = at_(f, 'hips')[1]; end = at_(f, 'hem')[1]
    k = next(i for i, (n, _) in enumerate(f) if 'neck' in n); a = np.array(f[k][1][-1]); u = np.array(f[k - 1][1][-1]) - a; a = a - u / np.linalg.norm(u) * tight; f = f[:k] + [[['neck'], [list(a)]]]; e = np.array([0, v])
    base = end - .006; hip += (base - hip) * .5          # the block ends just below the hips and its hem is a few millimetres uneven: it is stretched in the narrow band between the two
    low = min(low, end + longer - .05)                  # the fronts stay open a little above the hem
    if low > hip: low = hip + (low - hip) * (base - hip) / (base - hip + longer)           # everything below the hips is stretched later
    H = np.array([0, end + (0 if longer else .006)]); c = np.array([cutaway, H[1]]); f[0] = [['hem'], f[0][1]]
    f += [[['cfNeck'], [list(p) for p in bezier(a, (a * .5 + e * .5) - [bow, 0], e)]], [['low'], [[0, low]]], [['cfHem'], [list(p) for p in (bezier([0, low], [.002, end - .02 - cutaway * .5], c) if cutaway else [[0, (low + H[1]) / 2], list(H)])]], [['hem'], [list(at_(f, 'hem'))]]]
    for n, p in bk:
        if 'neck' in n: p[-1] = [a[0], a[1]]
    k = [i for i, (n, _) in enumerate(bk) if 'ventSlopeStart' in n][0]; bk = bk[:k] + [[['cbHem'], [[0., end - .004]]], [['hem'], [list(at_(bk, 'hem'))]]]        # the vent is painted
    plain = lambda s: [[n, p] for n, p in s if not any(c.startswith('ventSlope') or c.startswith('ventFold') for c in n)]
    mid = [(at_(sd, 'sideHem')[0] + at_(sd, 'bsHem')[0]) / 2, None]
    for s, side in ((f, 1), (sd, 0), (bk, 1)):
        for n, p in s:
            for x in p:
                t = np.clip((x[1] - hip) / (base - hip), 0, 1); x[1] += t * longer
                if side: x[0] += t * flare * ease(x[0], .03, .14)
                else: x[0] += t * flare * np.sign(x[0] - mid[0])
        prev = None
        for n, p in s:                       # long straight lines get points in between, or the resampled outline overshoots at their ends
            q = []
            for x in p:
                if prev is not None: c_ = max(1, int(np.hypot(x[0] - prev[0], x[1] - prev[1]) / .015)); q += [[prev[0] + (x[0] - prev[0]) * j / c_, prev[1] + (x[1] - prev[1]) * j / c_] for j in range(1, c_)]
                q.append(list(x)); prev = x
            p[:] = q
    return dict(front=f, side=sd, back=bk, top=plain(D['topsleeve']), under=plain(D['undersleeve']))


def tailored(home, b, m, at, step=.0135, v=.30, low=.42, draft=None, **options):
    """Jacket or coat with a V shaped front, closed between the two outer buttons."""
    D = jaeger(home, m, options, v, low, **(draft or {})); H = at['hps']; P, S, X = {}, [], {}; zc = at['zc']
    f = Piece(D['front'], ['cfHem', 'hem', 'fsArmhole', 'armholePitch', 'shoulder', 'neck', 'cfNeck', 'low']); sd = Piece(D['side'], ['sideHem', 'bsHem', 'bsArmholeHollow', 'fsArmhole'])
    bk = Piece(D['back'], ['cbHem', 'hem', 'armholeHollow', 'armholePitch', 'shoulder', 'neck', 'cbNeck']); bk = Piece(lines=[(k, p if set(k) != {'cbNeck', 'cbHem'} else p[[0, -1]]) for k, p in bk.lines]); j = next(p for k, p in bk.lines if set(k) == {'cbNeck', 'cbHem'}); j[:, 0] = 0
    for k, p in bk.lines:                    # the middle of the back is the fold of the cloth
        if 'cbNeck' in k and 'neck' in k: p[np.argmin(p[:, 0]), 0] = 0
    P['back'] = bk.unfold('cbNeck', 'cbHem'); X['back'] = flat(0, H[1], zc - .16); X['frontL'] = X['frontR'] = flat(0, H[1], zc + .16); P['frontL'], P['frontR'] = f, f.mirror(); S.append((('frontL', 'cfNeck', 'low'), ('frontR', 'cfNeck', 'low')))
    x0 = f.corner('fsArmhole')[0]; up = Piece([[n, p] for n, p in D['top']], ['ventRight', 'elbowRight', 'backPitchPoint', 'top', 'frontPitchPoint', 'tsLeftEdge', 'hemLeft']).mirror(); un = Piece([[n, p] for n, p in D['under']], ['ventRight', 'elbowRight', 'usTip', 'usLeftEdge', 'hemLeft'])
    w = abs(up.corner('tsLeftEdge')[0]) + .078 + abs(un.corner('usLeftEdge')[0]) + .066; under = cut.length(sd.line('fsArmhole', 'bsArmholeHollow')); start = up.corner('tsLeftEdge')[1] * .55
    for side, g, q in (('L', 1, ''), ('R', -1, "'")):
        n, F, T, U = 'side' + side, 'front' + side, 'sleeve' + side, 'sleeveU' + side; P[n] = sd if g > 0 else sd.mirror(); X[n] = (lambda g: lambda p: np.c_[np.full(len(p), g * (x0 + .03)), H[1] + p[:, 1], zc + .13 - (p[:, 0] * g - x0) * 2.2])(g)
        P[T] = up; arm = sleeve(b, side, start, w); X[T] = arm; c = un.line('usLeftEdge', 'usTip'); s = along(c) / along(c)[-1]; share = under / (under + cut.length(bk.line('armholeHollow', 'armholePitch')))
        P[U] = Piece(lines=list(un.lines)).split('usTip', 'usLeftEdge', 'pit', lambda p: abs(along(p) / along(p)[-1] - ((1 - share) if np.allclose(p[0], c[-1]) else share))); X[U] = (lambda arm: lambda p: arm(p + [w / 2, 0]))(arm)
        S += [((F, 'fsArmhole', 'hem'), (n, 'fsArmhole', 'sideHem')), (('back', 'armholeHollow' + q, 'hem' + q), (n, 'bsArmholeHollow', 'bsHem')), ((F, 'shoulder', 'neck'), ('back', 'shoulder' + q, 'neck' + q)),
              ((T, 'top', 'frontPitchPoint'), (F, 'shoulder', 'armholePitch')), ((T, 'frontPitchPoint', 'tsLeftEdge'), (F, 'armholePitch', 'fsArmhole')), ((U, 'usLeftEdge', 'pit'), (n, 'fsArmhole', 'bsArmholeHollow')), ((U, 'pit', 'usTip'), ('back', 'armholeHollow' + q, 'armholePitch' + q)),
              ((T, 'top', 'backPitchPoint'), ('back', 'shoulder' + q, 'armholePitch' + q)), ((T, 'tsLeftEdge', 'hemLeft'), (U, 'usLeftEdge', 'hemLeft')), ((T, 'backPitchPoint', 'elbowRight'), (U, 'usTip', 'elbowRight')), ((T, 'elbowRight', 'ventRight'), (U, 'elbowRight', 'ventRight'))]
    return coarse((P, S, X, []), step)


def blazer(home, b, m, at, step=.011, **options):
    o = dict(v=.305, low=.685, draft=dict(cutaway=0., longer=.15, flare=.004), chestEase=.13, waistEase=.17, hipsEase=.13, bicepsEase=.20, shoulderEase=.03, lengthBonus=.02); o.update(options)
    return tailored(home, b, m, at, .0135, **o)


def coat(home, b, m, at, step=.011, padded=False, **options):
    """Long coats: of wool with lapels, or padded with a standing collar."""
    if padded:
        o = dict(split=True, rib=0, cuff=.022, collar=.080, snug=(1, .97, 1.4), chestEase=.32, hipsEase=.36, bicepsEase=.58, shoulderEase=.03, lengthBonus=.30, cuffEase=.75); o.update(options)
        return coarse(cut.sweater(home, b, m, at, .0160, design=lambda h, m, o: lengthen(sven(h, m, o), .60 * m['waistToKnee'] / 1000, .03), **o), .0160)
    o = dict(v=.27, low=.80, draft=dict(cutaway=0., longer=.44, flare=.022), chestEase=.22, waistEase=.34, hipsEase=.24, bicepsEase=.34, shoulderEase=.05, lengthBonus=.02); o.update(options)
    return tailored(home, b, m, at, .0160, **o)


def lapel_collar(q, field, centre, gorge=.72, **k):
    """The upper collar of a jacket. It starts where the lapel ends and leaves a notch above it. Padded coats have a collar already."""
    if 'neck0' in q['panels']: return q
    P = q['panels']['frontL']; e = next(P.edge[n] for n in P.edge if set(n.split('>')) == {'neck', 'cfNeck'}); o = dict(stand=.026, front=.004, fall=.052, point=.060, spread=.022, lean=.10, roll=.0045, gap=.0065, thick=.003, notch=.45, skip=cut.length(P.p[e]) * gorge); o.update(k)
    return turndown(q, field, centre, **o)


cut.GARMENTS.update(shirt=shirt, tee=tee, hoodie=hoodie, cardigan=cardigan, pullover=pullover, fleece=fleece, vest=vest, blouse=blouse, blazer=blazer, coat=coat)
cut.COLLARS.update(shirt=dict(build=turndown), blouse=dict(build=turndown, stand=.016, front=.006, fall=.050, point=.050, spread=.030), hoodie=dict(build=hood), blazer=dict(build=lapel_collar), coat=dict(build=lapel_collar, fall=.062, point=.070, stand=.030))

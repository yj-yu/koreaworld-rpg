"""Low lace-up shoes built around a foot: sole, upper with a collar, tongue and laces. Own design, no brand marks."""
from types import SimpleNamespace
import numpy as np
from fabric import Sheet, bend


def ease(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Last:
    """Foot shape in its own frame: x across, y up from the ground, z from heel to toe."""

    def __init__(self, b, v, W, names, P, side):
        k = W[:, [names.index(f'Foot.{side}'), names.index(f'Toe.{side}')]].sum(1) > .5; p = v[k]; d = P[f'Toe.{side}'] - P[f'Foot.{side}']; d = np.array([d[0], 0, d[2]]); d /= np.linalg.norm(d)
        self.F = np.stack([np.array([d[2], 0, -d[0]]), [0, 1, 0], d], 1); self.o = np.array([P[f'Foot.{side}'][0], 0, P[f'Foot.{side}'][2]]); q = (p - self.o) @ self.F; q = q[q[:, 1] < P[f'Foot.{side}'][1] + .03]
        self.o = self.o + self.F[:, 2] * q[:, 2].min(); q[:, 2] -= q[:, 2].min(); self.L = q[:, 2].max() + .012; low = q[q[:, 1] < .055]; s = np.linspace(0, 1, 33); c, w, h = [], [], []
        for a in s:
            z = np.clip(a * self.L, .02, self.L - .035); n = low[abs(low[:, 2] - z) < .014]; m = q[abs(q[:, 2] - z) < .012]; c.append((n[:, 0].max() + n[:, 0].min()) / 2); w.append(np.ptp(n[:, 0]) / 2); h.append(m[:, 1].max())
        sm = lambda a, k=4: np.convolve(np.pad(a, k, 'edge'), np.hanning(2 * k + 3)[1:-1] / np.hanning(2 * k + 3).sum(), 'valid')
        self.s, self.c, self.w, self.h = s, sm(np.array(c)), sm(np.array(w)), sm(np.array(h)); self.ankle = P[f'Foot.{side}'][1]; self.toe = ((P[f'Toe.{side}'] - self.o) @ self.F)[2] / self.L

    def out(self, p):
        return p @ self.F.T + self.o


def grid(n, m):
    a = np.arange(n * m).reshape(n, m); return np.vstack([np.stack([a[:-1, :-1], a[1:, :-1], a[1:, 1:]], -1).reshape(-1, 3), np.stack([a[:-1, :-1], a[1:, 1:], a[:-1, 1:]], -1).reshape(-1, 3)])


def build(last, sole=.019, room=.005, n=56, m=18):
    """Returns pieces {name: (points, flat metres, triangles)} in the frame of the last."""
    L = last.L; s = (1 - np.cos(np.linspace(0, np.pi, n))) / 2; s = s * .88 + np.linspace(0, 1, n) * .12; at = lambda a: np.interp(s, last.s, a); c, w = at(last.c), at(last.w) + room
    round_ = np.sqrt(np.clip(1 - np.clip((.17 - s) / .17, 0, 1) ** 2.1, 0, 1)) * np.sqrt(np.clip(1 - np.clip((s - .62) / .38, 0, 1) ** 2.25, 0, 1)); W = w * round_; spring = .016 * ease(s, .72, 1) + .005 * ease(-s, -.12, 0)
    collar = np.interp(s, [0, .06, .2, .34, .44], [last.ankle + .012, last.ankle + .010, last.ankle - .014, last.ankle - .004, last.ankle + .014]); open_ = ease(-s, -.50, -.40); top = np.maximum(at(last.h) + .006, .046 * np.ones(n)); top = np.where(s > .8, np.maximum(top * (1 - .28 * ease(s, .8, 1)), .034), top) * np.sqrt(np.clip(1 - np.clip((s - .86) / .142, 0, 1) ** 2.2, 0, 1))
    top = np.interp(s, s, np.where(s < .44, np.minimum(top, collar[-1] + .02), top)); phi = np.pi / 2 - open_ * np.radians(38); e = 2 / 2.6; H = np.where(open_ > 0, (collar * open_ + top * (1 - open_)) / np.sin(phi) ** e, top)
    out = {}
    for side, g in (('In', 1), ('Out', -1)):
        t = np.linspace(0, 1, m)[None] * phi[:, None]; x = c[:, None] + g * (W[:, None] * np.cos(t) ** e + 0); y = H[:, None] * np.sin(t) ** e + spring[:, None]
        lean = np.clip((.14 - s) / .14, 0, 1)[:, None] * .010 * np.sin(np.clip(y / .07, 0, 1) * np.pi); z = (s * L)[:, None] - lean + .004 * 0
        p = np.stack([x, y, np.broadcast_to(z, x.shape)], -1); arc = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(p, axis=1), axis=2), 1)], 1); run = np.r_[0, np.cumsum(np.hypot(np.diff(W), np.diff(s * L)))]
        out['upper' + side] = (p.reshape(-1, 3), np.stack([np.broadcast_to(run[:, None], x.shape), arc], -1).reshape(-1, 2), grid(n, m)[:, ::-g])
        # rolled collar: the edge turns in and goes down inside
        k = np.where(open_ > .02)[0]; edge = p[k, -1]; roll = []
        for dx, dy in ((0, 0), (.0025, .003), (.006, .0035), (.009, 0), (.010, -.012), (.009, -.035)): roll.append(edge + np.stack([-g * dx * np.ones(len(k)), dy * np.ones(len(k)), .4 * dx * np.clip((.1 - s[k]) / .1, 0, 1)], 1))
        roll = np.stack(roll, 1); out['collar' + side] = (roll.reshape(-1, 3), np.stack([np.broadcast_to(run[k][:, None], roll.shape[:2]), np.broadcast_to(np.array([0, .004, .008, .012, .024, .047]), roll.shape[:2])], -1).reshape(-1, 2), grid(len(k), 6)[:, ::-g])
    # sole: a closed outline a little wider than the upper, with a rounded lip on top and a flat tread
    ring_x = np.r_[c + (W + .0045), (c - (W + .0045))[::-1]]; ring_z = np.r_[s * L, (s * L)[::-1]]; mid = np.r_[c, c[::-1]]; ends = np.r_[s, s[::-1]]; ring_z = ring_z + .004 * np.sign(ends - .5) * (np.clip(abs(ends - .5) * 2, 0, 1) ** 4); sp = np.r_[spring, spring[::-1]]
    rows = []
    for grow, y in ((-.0060, .0085), (-.0014, .0092), (.0002, .0078), (.0008, 0), (.0002, -.007), (.0011, -.010), (.0014, -sole + .003), (-.001, -sole)):
        rows.append(np.stack([ring_x + np.sign(ring_x - mid) * grow, y + sp * (1 if y > -.02 else .75), ring_z + grow * np.sign(ends - .5) * (abs(ends - .5) > .47)], 1))
    r = np.stack(rows + [rows[0]][:0], 1); r = np.concatenate([r, r[:1]]); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(r[:, 3], axis=0), axis=1))]; up = np.r_[0, np.cumsum([.005, .0025, .008, .007, .0035, .006, .004])]
    out['wall'] = (r.reshape(-1, 3), np.stack([np.broadcast_to(run[:, None], r.shape[:2]), np.broadcast_to(-up, r.shape[:2])], -1).reshape(-1, 2), grid(len(r), len(up)))
    a, b = rows[-1][:n], rows[-1][n:][::-1]; tread = np.stack([a, (a + b) / 2, b], 1); out['tread'] = (tread.reshape(-1, 3), tread.reshape(-1, 3)[:, [2, 0]], grid(n, 3))
    # tongue and laces follow the ridge of the upper
    ridge = lambda a: np.stack([np.interp(a, s, c), np.interp(a, s, H * np.sin(phi) ** e + spring), a * L], -1); a = np.linspace(.60, .43, 9); q = ridge(a); up = np.linspace(0, 1, 5)[1:]; tip = q[-1] + np.stack([0 * up, .007 * up, -.006 * up], 1); q = np.vstack([q, tip]); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    u = np.linspace(-1, 1, 9); wide = np.interp(run, [0, run[-1] * .8, run[-1]], [.018, .029, .021]); T = np.stack([q[:, None, 0] + wide[:, None] * u, q[:, None, 1] + .0015 - (.010 + .006 * np.linspace(0, 1, len(q)))[:, None] * u ** 2, np.broadcast_to(q[:, None, 2], (len(q), 9)) - .004 * u ** 2], -1)
    out['tongue'] = (T.reshape(-1, 3), np.stack([wide[:, None] * u, np.broadcast_to(run[:, None], T.shape[:2])], -1).reshape(-1, 2), grid(*T.shape[:2]))
    lace, tri, uv, base = [], [], [], 0
    def tube(path, wide=.0034, thick=.0013):
        nonlocal base
        path = np.asarray(path); d = np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); nrm = np.array([0, .8, .6]); nrm = nrm - d * (d @ nrm)[:, None]; nrm /= np.linalg.norm(nrm, axis=1, keepdims=True); sidev = np.cross(d, nrm); f = np.linspace(0, 2 * np.pi, 9)
        r = path[:, None] + wide * np.cos(f)[None, :, None] * sidev[:, None] + thick * np.sin(f)[None, :, None] * nrm[:, None]; lace.append(r.reshape(-1, 3)); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        uv.append(np.stack([np.broadcast_to(run[:, None], r.shape[:2]), np.broadcast_to(f * .001 + len(uv) * .009, r.shape[:2])], -1).reshape(-1, 2)); tri.append(grid(len(path), 9) + base); base += len(lace[-1])
    def over(a, x, lift=.0035):                      # a point on the instep x metres from its ridge
        r = ridge(np.array([a]))[0]; h = np.interp(a, s, H); ww = np.interp(a, s, W); cx = r[0]; f = np.clip(abs(x) / ww, 0, .98); y = h * (1 - f ** 2.6) ** (1 / 2.6) + np.interp(a, s, spring); return np.array([cx + x, y + lift, r[2]])
    rows_ = np.linspace(.600, .468, 6)
    for i, a in enumerate(rows_): tube([over(a, x, .0025 + .002 * (1 - (x / .017) ** 2)) for x in np.linspace(-.017, .017, 9)])
    for i in range(5):
        for g in (1, -1): tube([over(rows_[i] + (rows_[i + 1] - rows_[i]) * f, g * (.016 - .032 * f), .0038 + .001 * g * (f - .5)) for f in np.linspace(.12, .88, 8)], .003, .0012)
    knot = over(rows_[-1] + .006, 0, .0055)
    for g in (1, -1):
        tube(knot + np.array([[0, 0, 0], [g * .010, .001, .003], [g * .022, -.004, .008], [g * .030, -.012, .013], [g * .026, -.013, .017], [g * .014, -.005, .011], [0, .001, .002]]) @ np.eye(3), .0028, .0011)
        tube(knot + np.array([[0, 0, 0], [g * .008, -.002, .009], [g * .016, -.011, .021], [g * .021, -.021, .032]]), .0026, .0011)
    out['lace'] = (np.vstack(lace), np.vstack(uv), np.vstack(tri))
    return out, dict(n=n, m=m, s=s, collar=open_)


def pair(b, v, W, names, P):
    """Both shoes as one garment dictionary, ready for fabric.lay_out. v, W: body in the bind pose."""
    V, T, F, Q, panels, at, base = [], [], [], [], {}, {}, 0
    for side in 'LR':
        last = Last(b, v, W, names, P, side); parts, info = build(last)
        for k, (p, f, t) in parts.items():
            if side == 'R' and k in panels: pass
            name = k + side; at[name] = base; panels[name] = SimpleNamespace(p=f, rim=0, edge={}, info=info, L=last.L); V.append(last.out(p)); T.append(t + base); F.append(f)
            z = p[:, 2] / last.L; w = np.zeros((len(p), len(names))); toe = ease(z, last.toe - .06, last.toe + .10) * (0 if k == 'lace' else 1); w[:, names.index(f'Toe.{side}')] = toe; w[:, names.index(f'Foot.{side}')] = 1 - toe; Q.append(w); base += len(p)
    v, t = np.vstack(V), np.vstack(T); solid = np.vstack([T[i] for i, k in enumerate(at) if k[:4] in ('uppe', 'wall')])
    return dict(solid=solid, v=v, t=t, flat=np.vstack(F), W=np.vstack(Q), at=at, panels=panels, weld=np.unique(v.round(5), axis=0, return_inverse=True)[1].reshape(-1), hung=v)


def leather(q, base, colour=(.80, .79, .76), accent=(.80, .79, .76), sole=(.78, .76, .71), lace=(.86, .86, .84), thread=(.72, .71, .68), pixels=1024):
    S = Sheet(q, colour, pixels); S.noise(.02, .015); k = lambda n, x: np.asarray(x, float)
    for side in 'LR':
        for g in ('In', 'Out'):
            n = f'upper{g}{side}'; P = q['panels'][n]; p = P.p.reshape(P.info['n'], P.info['m'], 2); s = P.info['s']; I = lambda a, f: np.array([np.interp(a, s, p[:, 0, 0]), np.interp(a, s, p[:, -1, 1]) * f])
            for path, d in ((bend([I(.76, 0), I(.735, .4), I(.71, .75), I(.70, 1)]), 1), (bend([I(.625, 1), I(.635, .72), I(.56, .66), I(.46, .62), I(.40, .5), I(.36, .0)]), 1), (bend([I(.25, 1), I(.245, .6), I(.22, .25), I(.21, 0)]), -1)):
                S.line(n, path, .0012, -.7, soft=.0005); S.shade(n, path, .0035, .82, .001); o = np.array([.0022 * d, 0]); S.stitches(n, path + o, thread, .0021, .0009, .0005); S.stitches(n, path + 2 * o, thread, .0021, .0009, .0005)
            for a in np.linspace(.600, .468, 6): S.fill(n, I(a, 1) - [0, .0165] + .0019 * np.stack([np.cos(np.linspace(0, 6.3, 14)), np.sin(np.linspace(0, 6.3, 14))], 1), -.5, (.05, .05, .05))
            r = np.stack([p[:, 0, 0], p[:, 0, 1] + .009], 1); S.shade(n, r, .008, .72, .003)
            S.shade(n, np.stack([p[:, 0, 0], p[:, 0, 1] + .004], 1), .010, .5, .002)
            for i in range(60): a = S.R.uniform(.655, .72); c = I(a, S.R.uniform(.55, .98)); S.line(n, np.array([c, c + [S.R.normal() * .0015, .009]]), .0006, -.16, soft=.0006)
        w = f'wall{side}'; P = q['panels'][w].p; a, b = P[:, 0].min(), P[:, 0].max(); S.fill(w, np.array([[a, P[:, 1].min()], [b, P[:, 1].min()], [b, .001], [a, .001]]), 0, sole)
        for y, d in ((-.006, -.35), (-.0205, -.7)): S.line(w, np.array([[a, y], [b, y]]), .0008, d, soft=.0004); S.shade(w, np.array([[a, y], [b, y]]), .0016, .8, .0008)
        S.stitches(w, np.array([[a, -.0045], [b, -.0045]]), thread, .0026, .0012, .0006); S.shade(w, np.array([[a, -.036], [b, -.036]]), .008, .62, .004)
        t = f'tread{side}'; P = q['panels'][t].p; lo, hi = P.min(0), P.max(0); S.fill(t, np.array([[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]]]), 0, np.array(sole) * .55)
        for x in np.arange(lo[0], hi[0], .007): S.line(t, np.array([[x, lo[1]], [x, hi[1]]]), .002, -1.2)
        t = f'lace{side}'; P = q['panels'][t].p; lo, hi = P.min(0) - .003, P.max(0) + .003; S.fill(t, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), 0, lace)
        for x in np.arange(lo[0], hi[0], .0016): S.line(t, np.array([[x, lo[1]], [x + .001, hi[1]]]), .0006, -.25)
        t = f'tongue{side}'; P = q['panels'][t].p; hi = P[:, 1].max(); S.stitches(t, np.array([[-.019, hi - .004], [.019, hi - .004]]), thread, .0021, .0009, .0005)
        for g in ('In', 'Out'): P = q['panels'][f'collar{g}{side}'].p; S.fill(f'collar{g}{side}', np.array([[P[:, 0].min(), .010], [P[:, 0].max(), .010], [P[:, 0].max(), .05], [P[:, 0].min(), .05]]), 0, np.array(colour) * .55)
    S.save(base); q['c'] = np.ones((len(q['v']), 3)); return dict(weave='pores', amt=.35, fuzz=0, rough=.55)

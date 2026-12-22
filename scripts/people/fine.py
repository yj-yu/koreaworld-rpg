"""Fine folds. The sewn cloth is divided once more and settles again with the stiffness of the real fabric, so that it can
crease where the body bends and where there is more cloth than room. The mesh of the game keeps the broad shape; what is finer
goes into the normal map and the shade of the paint, on the same flat pattern."""
import numpy as np
from scipy.sparse import coo_matrix
import creases
import garment
import sew


def halves(t, g, x, flat):
    """Every triangle becomes four. New points on a seam are shared by both sides, as the old ones are."""
    e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, i = np.unique(e, axis=0, return_inverse=True); i = i.reshape(3, -1) + len(flat); a, b, c = t.T; ab, bc, ca = i
    T = np.vstack([np.c_[a, ab, ca], np.c_[ab, b, bc], np.c_[ca, bc, c], np.c_[ab, bc, ca]]); s = np.sort(g[u], 1); _, k = np.unique(s, axis=0, return_inverse=True)
    return T, np.r_[g, g.max() + 1 + k.reshape(-1)], np.vstack([x, x[u].mean(1)]), np.vstack([flat, flat[u].mean(1)]), u


def graph(e, n):
    A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; return A


def even(x, A, c, rounds, w=.5):
    for _ in range(rounds):
        for s in (w, -w * 1.03): x = x + s * (A @ x / c - x)
    return x


def settle(t, g, y, flat, own, room, field, bend, stiff, gap, steps, gravity, rub, seed, jog=3e-4):
    """One round of falling. y: welded points, the topmost stay at their height; room: how much longer the cloth is at each flat point, (across, along) the thread."""
    n = len(y); s, _ = sew.threads(flat, t)
    def length(e): d = flat[e[:, 0]] - flat[e[:, 1]]; return np.linalg.norm(d * (1 + (room[e[:, 0]] + room[e[:, 1]]) / 2), axis=1)
    st = [(np.vstack([(lambda k: k[sew.stays(flat[k], a)])(np.where(own == i)[0]) for i in range(own.max() + 1)]), k) for a, k in stiff]
    # folding, across the seams as well: the two triangles beside a thread would lie flat
    corner = np.concatenate([t[:, [0, 1, 2]], t[:, [1, 2, 0]], t[:, [2, 0, 1]]]); key = np.sort(g[corner[:, :2]], 1) @ [n, 1]; o = np.argsort(key, kind='stable'); corner, key = corner[o], key[o]; two = np.where(key[1:] == key[:-1])[0]; A, C = corner[two], corner[two + 1]
    def side(k): d = flat[k[:, 1]] - flat[k[:, 0]]; l = np.linalg.norm(d, axis=1); w = flat[k[:, 2]] - flat[k[:, 0]]; return abs(d[:, 0] * w[:, 1] - d[:, 1] * w[:, 0]) / l, (d * w).sum(1) / l, l
    (h1, s1, l1), (h2, s2, _) = side(A), side(C); s2 = np.where(g[A[:, 0]] != g[C[:, 0]], l1 - s2, s2); over = np.stack([g[A[:, 2]], g[C[:, 2]]], 1)
    e = np.vstack([g[s], over] + [g[a] for a, _ in st]); rest = np.r_[length(s), np.hypot(h1 + h2, s1 - s2) * (1 + room[A[:, 2]].mean(1)), np.concatenate([length(a) for a, _ in st])]
    soft = np.r_[np.full(len(s), .05), np.full(len(over), bend), np.concatenate([np.full(len(a), -k) for a, k in st])]; ok = e[:, 0] != e[:, 1]; e, rest, soft = e[ok], rest[ok], soft[ok]
    o = np.argsort(y[e].mean(1)[:, 1].round(2), kind='stable'); y = y + np.random.default_rng(seed).normal(size=y.shape) * jog
    return sew.settle(y, e[o].astype(np.int64), rest[o], soft[o], np.zeros((0, 2), np.int64), .25 * (y[:, 1] > y[:, 1].max() - .035), y[:, 1].copy(), np.full(n, gap), field.d.astype(float), field.lo, field.h, steps, 1, gravity, rub, seed)


def crease(q, field, spots=None, more=.0, broad=dict(bend=5., stiff=((.035, 9.), (.07, 40.)), steps=600), small=dict(bend=3., stiff=((.018, 6.), (.035, 20.)), steps=260), gap=.003, gravity=1.6e-5, rub=.45, keep=2, seed=2, folds=1.):
    """more: how much longer the cloth is than its pattern, everywhere. spots: {start of a panel's name: [(where, spread, share)]}:
    extra length along the thread around a height of the panel (0 bottom, 1 top); it is what gathers at an elbow, a knee or a hem.
    folds: strength of the drawn folds (creases.py). Changes q['v'] and adds q['fine']: panel -> (flat, triangles, height in mm)."""
    names = list(q['at']); at = q['at']; owner = np.zeros(len(q['v']), int); room = np.zeros((len(q['v']), 2)) + more
    for i, n in enumerate(names):
        p = q['panels'][n].p; k = slice(at[n], at[n] + len(p)); owner[k] = i; h = (p[:, 1] - p[:, 1].min()) / np.ptp(p[:, 1])
        for key, list_ in (spots or {}).items():
            if n.startswith(key):
                for where, spread, share in list_: room[k, 1] += share * np.exp(-((h - where) / spread) ** 2)
    weld = lambda g, x: np.stack([np.bincount(g, x[:, k]) for k in range(3)], 1) / np.bincount(g)[:, None]
    y = settle(q['t'], q['weld'], weld(q['weld'], q['v']), q['flat'], owner, room, field, gap=gap, gravity=gravity, rub=rub, seed=seed, jog=1.5e-3, **broad)
    t, g, x, flat, u = halves(q['t'], q['weld'], y[q['weld']], q['flat']); own = np.r_[owner, owner[u[:, 0]]]; tw = g[t]; n = g.max() + 1
    y = settle(t, g, weld(g, x), flat, own, np.vstack([room, room[u].mean(1)]), field, gap=gap, gravity=gravity, rub=rub, seed=seed, **small)
    # the broad shape for the mesh: the fine cloth evened out over about the width of its own triangles
    E = np.unique(np.sort(np.vstack([tw[:, [0, 1]], tw[:, [1, 2]], tw[:, [2, 0]]]), 1), axis=0); G = graph(E, n); c = np.maximum(np.asarray(G.sum(1)).ravel(), 1)[:, None]; y = even(y, G, c, 6); m = len(q['v'])
    nn = garment.normals(y, tw); k = np.concatenate([np.zeros(0)] + [creases.height(nm, q['panels'][nm], flat[own == i], seed, folds) for i, nm in enumerate(names)]); at_ = np.concatenate([np.where(own == i)[0] for i in range(len(names))]); up = np.zeros(len(flat)); up[at_] = k
    y = y + nn * (np.bincount(g, up) / np.bincount(g) / 1000)[:, None]; y = even(y, G, c, 1); wide = even(y, G, c, keep)
    base = wide[g[:m]]
    for nm in names:                                             # a zip or a row of buttons holds its edge straight
        for k, ids in q['panels'][nm].edge.items():
            if set(k.split('>')) == {'cfNeck', 'cfHem'}:
                i = ids + at[nm]; c_ = base[i]
                for _ in range(14): c_[1:-1] = c_[1:-1] * .5 + (c_[:-2] + c_[2:]) * .25
                base[i] = c_
    low = wide[g]; nn = garment.normals(base, q['t']); nn = np.vstack([nn, sew.unit(nn[u].mean(1))]); h = ((y[g] - low) * nn).sum(1) * 1000; h[abs(h) > 12] = 0
    q['v'] = base; q['n'] = garment.normals(base, q['t']); q['fine'] = {nm: (flat[own == i], (lambda k: np.cumsum(k)[t[k[t].all(1)]] - 1)(own == i), h[own == i]) for i, nm in enumerate(names)}
    return q


def relief(S, panels, blur=.010):
    """The fine folds as a height picture (mm) on a painted sheet."""
    from matplotlib.tri import Triangulation, LinearTriInterpolator
    from scipy.ndimage import distance_transform_edt
    H = np.zeros((S.n, S.n), 'f4'); full = np.zeros(H.shape, bool)
    for name, (flat, t, h) in panels.items():
        if name not in S.q['shift']: continue
        p = S.at(name, flat); lo = np.clip(np.floor(p.min(0)).astype(int) - 3, 0, S.n); hi = np.clip(np.ceil(p.max(0)).astype(int) + 4, 0, S.n); X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
        z = LinearTriInterpolator(Triangulation(p[:, 0], p[:, 1], t), h)(X, Y); H[lo[1]:hi[1], lo[0]:hi[0]] = np.where(np.ma.getmaskarray(z), H[lo[1]:hi[1], lo[0]:hi[0]], z.filled(0)); full[lo[1]:hi[1], lo[0]:hi[0]] |= ~np.ma.getmaskarray(z)
    return H[tuple(distance_transform_edt(~full, return_distances=False, return_indices=True))] if full.any() else H          # beyond a seam the height goes on, or every edge would show a step

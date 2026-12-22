"""Cut clothes from flat patterns, sew them around a body and let them drape.

A garment is a set of flat panels (metres). Named edges of the panels are sewn together, the cloth falls on the
body, and the folds that appear are the folds of that cloth on that body. The pattern is also the texture layout,
so weave, seams and zips are drawn straight on the panels and every level of detail shares one layout.
"""
import numpy as np
from matplotlib.path import Path
from numba import njit
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import ConvexHull, Delaunay, cKDTree


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def curve(points, n):
    """n + 1 points at equal steps along a smooth line through `points`."""
    p = np.asarray(points, float)
    if len(p) > 2:
        q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
        for i in range(1, len(q) - 2):
            t = np.linspace(0, 1, 24, endpoint=False)[:, None]
            a, b, c, d = q[i - 1:i + 3]
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
        p = np.vstack(out + [p[-1:]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    return np.stack([np.interp(np.linspace(0, s[-1], n + 1), s, p[:, k]) for k in range(2)], 1)


class Panel:
    """edges: [(name, points, steps)] running once around the panel, each starting where the last one ended."""

    def __init__(self, name, edges, place, step):
        self.name, self.place = name, place
        rim, self.edge, at = [], {}, 0
        for key, pts, n in edges:
            c = curve(pts, n); self.edge[key] = np.arange(at, at + n + 1); rim.append(c[:-1]); at += n
        rim = np.vstack(rim)
        for k in self.edge: self.edge[k] %= len(rim)
        lo, hi = rim.min(0), rim.max(0); h = step * np.sqrt(3) / 2
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0] + step, step), np.arange(lo[1], hi[1] + h, h))
        gx = gx + (np.arange(gx.shape[0]) % 2)[:, None] * step / 2; g = np.stack([gx.ravel(), gy.ravel()], 1)
        shape = Path(np.vstack([rim, rim[:1]])); g = g[shape.contains_points(g)]
        g = g[cKDTree(curve_dense(rim, step / 4)).query(g)[0] > step * .62]
        self.p = np.vstack([rim, g]); t = Delaunay(self.p).simplices
        c = self.p[t].mean(1); a, b, d = (self.p[t[:, i]] for i in range(3))
        area = (b[:, 0] - a[:, 0]) * (d[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (d[:, 0] - a[:, 0])
        t = t[shape.contains_points(c) & (abs(area) > step * step * .01)]; area = area[shape.contains_points(c) & (abs(area) > step * step * .01)]
        t[area < 0] = t[area < 0][:, ::-1]; self.t, self.rim = t, len(rim)


def curve_dense(rim, step):
    a, b = rim, np.roll(rim, -1, 0); out = []
    for p, q in zip(a, b):
        k = max(1, int(np.linalg.norm(q - p) / step)); out.append(p + (q - p) * np.linspace(0, 1, k, endpoint=False)[:, None])
    return np.vstack(out)


class Field:
    """Signed distance to the body, and to clothes already worn, on a grid."""

    def __init__(self, v, t, n, cell=.008, pad=.16):
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        pts = np.vstack([v[np.unique(t)], (a + b + c) / 3, (a + b) / 2, (b + c) / 2, (c + a) / 2])
        nn = np.vstack([n[np.unique(t)], unit(n[t].mean(1)), unit(n[t[:, 0]] + n[t[:, 1]]), unit(n[t[:, 1]] + n[t[:, 2]]), unit(n[t[:, 2]] + n[t[:, 0]])])
        self.lo = v.min(0) - pad; self.h = cell; dim = np.ceil((v.max(0) + pad - self.lo) / cell).astype(int) + 1
        g = np.stack(np.meshgrid(*[np.arange(d) for d in dim], indexing='ij'), -1).reshape(-1, 3) * cell + self.lo
        out = np.empty(len(g), 'f4'); tree = cKDTree(pts)
        for s in range(0, len(g), 400000):
            q = g[s:s + 400000]; d, i = tree.query(q, 3, workers=-1, distance_upper_bound=.10); far = i[:, 2] >= len(pts); i[far] = 0; d[far] = .1; w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True)
            plane = (((q[:, None] - pts[i]) * nn[i]).sum(2) * w).sum(1); near = np.clip((d[:, 0] - .012) / .012, 0, 1)
            out[s:s + 400000] = np.where(far, .1, plane * (1 - near) + np.where(plane < 0, -1, 1) * d[:, 0] * near)
        self.d = out.reshape(dim)


@njit(cache=True)
def sample(d, lo, h, x, y, z):
    gx, gy, gz = (x - lo[0]) / h, (y - lo[1]) / h, (z - lo[2]) / h
    i, j, k = int(gx), int(gy), int(gz)
    if i < 0 or j < 0 or k < 0 or i >= d.shape[0] - 1 or j >= d.shape[1] - 1 or k >= d.shape[2] - 1: return 1., 0., 0., 0.
    a, b, c = gx - i, gy - j, gz - k
    q = [[[d[i + l, j + m, k + n] for n in range(2)] for m in range(2)] for l in range(2)]
    f = lambda l, m: q[l][m][0] * (1 - c) + q[l][m][1] * c
    v00, v01, v10, v11 = f(0, 0), f(0, 1), f(1, 0), f(1, 1)
    e0, e1 = v00 * (1 - b) + v01 * b, v10 * (1 - b) + v11 * b
    dz = ((q[0][0][1] - q[0][0][0]) * (1 - b) + (q[0][1][1] - q[0][1][0]) * b) * (1 - a) + ((q[1][0][1] - q[1][0][0]) * (1 - b) + (q[1][1][1] - q[1][1][0]) * b) * a
    return e0 * (1 - a) + e1 * a, (e1 - e0) / h, ((v01 - v00) * (1 - a) + (v11 - v10) * a) / h, dz / h


@njit(cache=True)
def settle(x, e, rest, soft, seam, hold, hy, gap, d, lo, h, steps, sewing, gravity, rub, seed):
    """Small-step position based cloth. e/rest/soft: threads and folds, seam: pairs pulled together, hold: share of height kept."""
    v = np.zeros_like(x); start = x.copy(); np.random.seed(seed); order = np.arange(len(e))
    for s in range(steps):
        old = x.copy(); g = gravity * min(1., max(0., (s - sewing * .8) / (sewing * .4 + 1)))
        v[:, 1] -= g; x += v; pull = min(1., (s + 1) / sewing)
        order = order[::-1]
        for i in order:
            a, b = e[i]; dx = x[b, 0] - x[a, 0]; dy = x[b, 1] - x[a, 1]; dz = x[b, 2] - x[a, 2]; l = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9
            if soft[i] < 0 and l > rest[i]: continue               # a stay only resists being crushed
            k = (l - rest[i]) / l / (2 + abs(soft[i])); x[a, 0] += dx * k; x[a, 1] += dy * k; x[a, 2] += dz * k; x[b, 0] -= dx * k; x[b, 1] -= dy * k; x[b, 2] -= dz * k
        for i in range(len(seam)):
            a, b = seam[i]
            for c in range(3):
                m = (x[b, c] - x[a, c]) * .5 * min(1., .03 + pull ** 3); x[a, c] += m; x[b, c] -= m
        for i in range(len(x)):
            if hold[i] < 0:                                       # pinned to another piece
                for c in range(3): x[i, c] = start[i, c]
                continue
            if hold[i] > 0: x[i, 1] += (hy[i] - x[i, 1]) * hold[i]
            q, nx, ny, nz = sample(d, lo, h, x[i, 0], x[i, 1], x[i, 2])
            if q < gap[i]:
                l = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9; m = min(gap[i] - q, .02) / l; x[i, 0] += nx * m; x[i, 1] += ny * m; x[i, 2] += nz * m
                for c in range(3): x[i, c] -= (x[i, c] - old[i, c]) * rub
        for i in range(len(x)):
            for c in range(3):
                v[i, c] = (x[i, c] - old[i, c]) * .985
                v[i, c] = max(-.006, min(.006, v[i, c]))
    return x


def stays(p, reach):
    """Pairs of points `reach` apart in a panel, in six directions. They keep folds as wide as the cloth is stiff."""
    tree, out = cKDTree(p), []
    for a in np.arange(6) * np.pi / 6:
        d, i = tree.query(p + reach * np.array([np.cos(a), np.sin(a)])); k = np.where(d < reach * .22)[0]; out.append(np.stack([k, i[k]], 1))
    return np.vstack(out)


def threads(p, t):
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); opp = np.concatenate([t[:, 2], t[:, 0], t[:, 1]])
    o = np.lexsort(e.T); e, opp = e[o], opp[o]; same = np.where((e[1:] == e[:-1]).all(1))[0]
    return np.unique(e, axis=0), np.stack([opp[same], opp[same + 1]], 1)


def sew(panels, seams, field, bend=2., stiff=((.035, 3.), (.07, 8.)), gap=.006, steps=900, sewing=450, gravity=1.6e-5, rub=.35, shrink=None, hold=None, seed=1):
    """seams: [((panel, edge), (panel, edge), flip)]. Returns the draped cloth with its flat layout."""
    at, n = {}, 0
    for q in panels: at[q.name] = n; n += len(q.p)
    flat = np.vstack([q.p for q in panels]); x = np.vstack([q.place(q.p) if q.place else q.start for q in panels]).astype(float)
    t = np.vstack([q.t + at[q.name] for q in panels]); by = {q.name: q for q in panels}
    s, f = threads(flat, t); r = lambda e: np.linalg.norm(flat[e[:, 0]] - flat[e[:, 1]], axis=1)
    pairs = [np.stack([by[a[0]].edge[a[1]] + at[a[0]], (by[b[0]].edge[b[1]] + at[b[0]])[::-1 if flip else 1]], 1) for a, b, flip in seams]
    pairs = np.vstack(pairs); pairs = pairs[pairs[:, 0] != pairs[:, 1]]
    rs = r(s) * (shrink(flat, s, at, by) if shrink else 1)
    lay = [(np.vstack([stays(q.p, a) + at[q.name] for q in panels]), k) for a, k in stiff]
    st, sk = np.vstack([a for a, _ in lay]), np.concatenate([np.full(len(a), -k) for a, k in lay])
    e = np.vstack([s, f, st]); rest = np.r_[rs, r(f), r(st)]; soft = np.r_[np.full(len(s), .05), np.full(len(f), bend), sk]
    H, hy = np.zeros(n), np.zeros(n)
    for name, edge, share in hold or []:
        k = by[name].edge[edge] + at[name]; H[k] = share; hy[k] = x[k, 1]
    d, near = field.d.astype(float), np.full(n, gap) if np.isscalar(gap) else gap
    x = settle(x, e, rest, soft, pairs, H, hy, near, d, field.lo, field.h, sewing, int(sewing * .8), gravity, rub, seed)
    # weld the seams in space, keep both sides in the layout, and let the folds run across the seam
    g = connected_components(coo_matrix((np.ones(len(pairs)), pairs.T), (n, n)), False)[1]; c = np.bincount(g); mean = lambda q: np.bincount(g, q) / c
    y = np.stack([mean(x[:, k]) for k in range(3)], 1); tw = g[t]
    es = np.sort(g[s], 1); es, inv = np.unique(es, axis=0, return_inverse=True); inv = inv.reshape(-1); rest = np.bincount(inv, rs) / np.bincount(inv)
    _, f = threads(y, tw); edge = {}
    corner = np.concatenate([t[:, [0, 1, 2]], t[:, [1, 2, 0]], t[:, [2, 0, 1]]]); key = np.sort(g[corner[:, :2]], 1) @ [len(c), 1]; o = np.argsort(key, kind='stable'); corner, key = corner[o], key[o]
    two = np.where(key[1:] == key[:-1])[0]; A, C = corner[two], corner[two + 1]
    def fold(q):                      # height of the third corner over the shared thread, and where it stands along it
        u = flat[q[:, 1]] - flat[q[:, 0]]; l = np.linalg.norm(u, axis=1); w = flat[q[:, 2]] - flat[q[:, 0]]
        return abs(u[:, 0] * w[:, 1] - u[:, 1] * w[:, 0]) / l, (u * w).sum(1) / l, l
    (h1, s1, l1), (h2, s2, l2) = fold(A), fold(C); turned = g[A[:, 0]] != g[C[:, 0]]; s2 = np.where(turned, l1 - s2, s2)
    f = np.stack([g[A[:, 2]], g[C[:, 2]]], 1); rf = np.hypot(h1 + h2, s1 - s2); ok = f[:, 0] != f[:, 1]; f, rf = f[ok], rf[ok]
    soft = np.r_[np.full(len(es), .05), np.full(len(f), bend), sk]; es = np.vstack([es, f, g[st]]); rest = np.r_[rest, rf, r(st)]; ok = es[:, 0] != es[:, 1]; es, rest, soft = es[ok], rest[ok], soft[ok]
    order = np.argsort(y[es].mean(1)[:, 1].round(2), kind='stable'); es, rest, soft = es[order], rest[order], soft[order]
    y = settle(y, es, rest, soft, np.zeros((0, 2), int), mean(H), np.bincount(g, H * hy) / np.maximum(np.bincount(g, H), 1e-9), mean(near), d, field.lo, field.h, steps, 1, gravity, rub, seed)
    lines = np.vstack([np.stack([g[k[:-1]], g[k[1:]]], 1) for k in (by[a[0]].edge[a[1]] + at[a[0]] for a, _, _ in seams if a[1] != 'b>c')])
    y = calm(y, tw, np.unique(g[pairs]), lines)
    x = y[g]; t = t.copy(); at_ = list(at.values()) + [n]                       # every panel faces away from the body
    fn = np.cross(x[t[:, 1]] - x[t[:, 0]], x[t[:, 2]] - x[t[:, 0]]); c = x[t].mean(1); up = np.array([sample(d, field.lo, field.h, *p)[1:] for p in c])
    for i, j in zip(at_, at_[1:]):
        k = (t[:, 0] >= i) & (t[:, 0] < j)
        if (fn[k] * up[k]).sum() < 0: t[k] = t[k][:, ::-1]
    return dict(v=x, flat=flat, t=t, weld=g, at=at, panels=by)


def fall(panel, x, fixed, field, wider, gap=.004, bend=6., steps=500, gravity=1.6e-5, rub=.35):
    """Drape one more piece whose `fixed` points are already in place. wider: extra length of each thread (1 = as cut)."""
    s, f = threads(panel.p, panel.t); r = lambda e: np.linalg.norm(panel.p[e[:, 0]] - panel.p[e[:, 1]], axis=1); e = np.vstack([s, f]); rest = np.r_[r(s) * wider(panel.p[s]), r(f) * wider(panel.p[f])]
    st = stays(panel.p, .035); e = np.vstack([e, st]); rest = np.r_[rest, r(st) * .97]; soft = np.r_[np.full(len(s), .05), np.full(len(f), bend), np.full(len(st), -2.)]
    st = np.where(fixed[e].any(1) & (soft < 0))[0]; e, rest, soft = np.delete(e, st, 0), np.delete(rest, st), np.delete(soft, st)
    return settle(x.astype(float).copy(), e, rest, soft, np.zeros((0, 2), int), np.where(fixed, -1., 0.), x[:, 1].astype(float), np.full(len(x), gap), field.d.astype(float), field.lo, field.h, steps, 1, gravity, rub, 1)


def press(x, t, fixed, field, rounds=25, gap=.004):
    """Iron a small piece flat: even it out, then lift it back above what it lies on."""
    n = len(x); e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; c = np.asarray(A.sum(1)).ravel()[:, None]
    k, m = np.unique(np.sort(e, 1), axis=0, return_counts=True); k = k[m == 1]; L = coo_matrix((np.ones(len(k) * 2), (np.r_[k[:, 0], k[:, 1]], np.r_[k[:, 1], k[:, 0]])), (n, n)).tocsr(); rim = np.unique(k); lc = np.maximum(np.asarray(L.sum(1)).ravel(), 1)[:, None]
    turn = np.zeros(n, bool); d = L @ x / lc - x; turn[rim] = np.linalg.norm(d[rim], axis=1) > .003; w = np.where(fixed | turn, 0, 1)[:, None]
    for _ in range(rounds):
        for s in (.5, -.51): a = A @ x / c; a[rim] = (L @ x / lc)[rim]; x = x + w * s * (a - x)
        for i in np.where(w[:, 0] > 0)[0]:
            q, nx, ny, nz = sample(field.d, field.lo, field.h, *x[i])
            if q < gap: g = np.array([nx, ny, nz]); x[i] += g / (np.linalg.norm(g) + 1e-9) * min(gap - q, .01)
    return x


def calm(y, t, seam, lines, rounds=14):
    """Take the ripple of single threads out of the seams, without shrinking the cloth."""
    e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); n = len(y); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
    A.data[:] = 1; w = np.full(n, .25); near = np.zeros(n); near[seam] = 1; near = np.maximum(near, (A @ near > 0) * .9); near = np.maximum(near, (A @ near > 0) * .6); w = np.maximum(w, near); c = np.asarray(A.sum(1)).ravel()
    rim = np.sort(e, 1); key, cnt = np.unique(rim, axis=0, return_counts=True); w[key[cnt == 1]] = 0; w[seam] = 0
    L = coo_matrix((np.ones(len(lines) * 2), (np.r_[lines[:, 0], lines[:, 1]], np.r_[lines[:, 1], lines[:, 0]])), (n, n)).tocsr(); L.data[:] = 1; k = np.asarray(L.sum(1)).ravel(); on = (k == 2)[:, None]
    for _ in range(70):                # along the needle line first: a sewn line is smooth, crossings and ends stay
        for s in (.5, -.52): y = y + on * s * (L @ y / np.maximum(k, 1)[:, None] - y)
    for _ in range(rounds):
        for s in (.5, -.52): y = y + (w * s)[:, None] * (A @ y / np.maximum(c, 1)[:, None] - y)
    return y


def girth(v, y, centre=None, reach=9., tall=.012):
    """Tape measure around the body at height y."""
    k = abs(v[:, 1] - y) < tall
    if centre is not None: k &= abs(v[:, 0] - centre) < reach
    p = v[k][:, [0, 2]]; h = ConvexHull(p); return h.area, p[h.vertices]


def around(axis_a, axis_b, v, share, tall=.012, reach=.12):
    """Tape measure around a limb between two joints at `share` of the way."""
    d = axis_b - axis_a; l = np.linalg.norm(d); d = d / l; q = v - axis_a; s = q @ d; r = np.linalg.norm(q - s[:, None] * d, axis=1)
    k = (abs(s - share * l) < tall) & (r < reach); a = unit(np.cross(d, [0, 0, 1.])); b = np.cross(d, a)
    p = np.stack([q[k] @ a, q[k] @ b], 1); return ConvexHull(p).area

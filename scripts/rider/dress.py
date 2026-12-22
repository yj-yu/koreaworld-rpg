"""Helmet, gloves, bands, zip and soft shade for the figure of sculpt.py, written as one dense triangle list.

    python3 scripts/rider/dress.py <dense.npz> <dense.bin>

Every triangle belongs to a part: 1 jacket, 2 trousers, 3 helmet shell, or a fixed colour (4 and up, see COLOUR). The helmet is an own
full-face design (width 25 cm, estimate) around the head of the figure.
"""
import sys
import numpy as np
from numba import njit

Z = np.load(sys.argv[1]); P, N, C, S = [], [], [], []
JACKET, TROUSERS, SHELL, GLOVE, SKIN, VISOR, RUBBER, UPPER, SOLE, BAND, ZIP, LINER = range(1, 13)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def normals(v, t):
    n = np.zeros_like(v); f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], f)
    return unit(n)


def put(v, t, kind, n=None):
    n = normals(v, t) if n is None else n; kind = np.full(len(t), kind) if np.isscalar(kind) else kind
    P.append(v[t]); N.append(n[t]); C.append(kind)


def cut(v, t, f, level, *more):
    """Splits triangles along f = level. more: per-point arrays carried along. Returns v, t, f, *more."""
    d = f - level; d = np.where(abs(d) < 1e-7, 1e-7, d); new, extra, out = {}, [], []; n = len(v)
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: new[k] = n + len(extra); extra.append((a, b, d[a] / (d[a] - d[b])))
        return new[k]
    for tri in t:
        up = d[tri] > 0; c = up.sum()
        if c in (0, 3): out.append(tri); continue
        i = int(np.where(up if c == 1 else ~up)[0][0]); a, b, e = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]; p, q = mid(a, b), mid(a, e); out += [(a, p, q), (p, b, e), (p, e, q)]
    if extra:
        a, b, k = (np.array(x) for x in zip(*extra)); lerp = lambda q: np.concatenate([q, q[a] + (q[b] - q[a]) * (k[:, None] if q.ndim > 1 else k)])
        v, f, more = lerp(v), lerp(f), [lerp(q) for q in more]
    return (v, np.array(out), f, *more)


# ---- cloth. Bands and zip follow the garment as sewn, before the figure sat down
v, t, v0, arm = Z['jacket'], Z['jacket_t'], Z['jacket0'], Z['arm']; n = normals(v, t)
along = unit(Z['el0'] - Z['sh0']); down = lambda q: (np.stack([abs(q[:, 0]), q[:, 1], q[:, 2]], 1) - Z['sh0']) @ along
f = down(v0)
for level in (.165, .197): v, t, f, v0, arm, n = cut(v, t, f, level, v0, arm, n)
f = v0[:, 1]
for level in (1.205, 1.243): v, t, f, v0, arm, n = cut(v, t, f, level, v0, arm, n)
f = v0[:, 0]
for level in (-.005, .005): v, t, f, v0, arm, n = cut(v, t, f, level, v0, arm, n)
hem = lambda q: q[:, 1] - .878 - .108 * np.clip((1.75 - abs(np.arctan2(q[:, 0], q[:, 2]))) / .6, 0, 1)  # in the lap the hem folds under itself and would show through the trousers
v, t, f, v0, arm, n = cut(v, t, hem(v0), 0, v0, arm, n)
m, a, l = v0[t].mean(1), arm[t].mean(1), down(v0)[t].mean(1); kind = np.full(len(t), JACKET)
kind[(a > .5) & (l > .165) & (l < .197)] = BAND; kind[(a < .5) & (m[:, 1] > 1.205) & (m[:, 1] < 1.243)] = BAND
kind[(abs(m[:, 0]) < .005) & (m[:, 2] > .03) & (a < .5)] = ZIP
t, kind = (q[(f[t].mean(1) > 0) | (a > .5)] for q in (t, kind))
put(v, t, kind, unit(n))
put(Z['trousers'], Z['trousers_t'], TROUSERS)
v, t, v0 = Z['shoes'], Z['shoes_t'], Z['shoes0']; v, t, f, _ = cut(v, t, v0[:, 1], .006, v0); put(v, t, np.where(f[t].mean(1) < .006, SOLE, UPPER))

# ---- hands as gloves: a little thicker than the skin, ending inside the cuff
v, t = Z['body'], Z['body_t']; bn = normals(v, t); g = Z['handed']; k = g[t].min(1) > .02; w = v + bn * .0022 * np.minimum(1, g[:, None] * 2); put(w, t[k], GLOVE)
k = (Z['neck'][t].min(1) > .55) & (Z['headed'][t].max(1) < .97); put(v, t[k], SKIN)


# ---- helmet, about the head's own axes: x left, y up, z forward, origin in the middle of the skull
HALF, UP, FRONT, BACK = .125, .131, .157, .152
port = lambda th, y: (abs(th / 1.27) ** 3.2 + abs((y - .006) / (.047 - .012 * np.minimum(1, abs(th / 1.27)) ** 2)) ** 3.2) ** (1 / 3.2)  # 1 on the edge of the eye opening


def shell(th, y):
    """distance from the vertical axis at height y, looking towards th (0 = forward)"""
    k = np.clip(y / UP, -1.2, .99999); round_ = np.where(k > 0, (1 - np.maximum(k, 0) ** 2.25) ** (1 / 2.05), 1 - .10 * np.abs(np.minimum(k, 0)) ** 2.0)
    c, s = np.cos(th), np.sin(th); d = np.where(c > 0, FRONT, BACK); r = 1 / ((abs(s) / HALF) ** 2.12 + (abs(c) / d) ** 2.12) ** (1 / 2.12)
    chin = np.exp(-(th / .62) ** 2) * np.clip(-(y + .020) / .06, 0, 1) * .012
    tail = np.exp(-((abs(th) - np.pi) / .75) ** 2) * (np.exp(-((y - .045) / .022) ** 2) * .006 - np.clip(-(y + .03) / .07, 0, 1) * .012)
    return r * round_ + chin + tail


nu, nv = 256, 150; lo = lambda th: -.118 + .022 * (1 - np.cos(th)) / 2 + .010 * np.exp(-((abs(th) - 1.5) / .5) ** 2)
th = np.linspace(-np.pi, np.pi, nu, endpoint=False); u = np.linspace(0, 1, nv); a = np.pi / 2 * u ** .9
TH = np.tile(th, (nv, 1)); s = np.minimum(a / 1.05, 1); Y = np.where(a[:, None] < 1.05, UP * np.maximum(0, np.cos(a[:, None] * np.pi / 2 / 1.05 * .72)) ** .9, 0); y1 = Y[np.where(a < 1.05)[0][-1], 0]; q = np.clip((a - 1.05) / (np.pi / 2 - 1.05), 0, 1)[:, None]; Y = np.where(a[:, None] < 1.05, Y, y1 + (lo(TH) - y1) * q)
i, j = np.meshgrid(np.arange(nv - 1), np.arange(nu), indexing='ij'); j2 = (j + 1) % nu; A, B, D, E = i * nu + j, (i + 1) * nu + j, (i + 1) * nu + j2, i * nu + j2
T = np.concatenate([np.stack([A, B, D], -1).reshape(-1, 3), np.stack([A, D, E], -1).reshape(-1, 3)])
box = lambda x, w, y, hh: (abs(x / w) ** 6 + abs(y / hh) ** 6) ** (1 / 6)
edge = lambda q: port(*q.T); pivot = lambda q: np.hypot((abs(q[:, 0]) - 1.50) * .13, q[:, 1] - .004); top = lambda q: box(abs(q[:, 0]) - .33, .13, q[:, 1] - .098, .0065); chin = lambda q: box(q[:, 0], .24, q[:, 1] + .072, .0085)
at = np.stack([TH.ravel(), Y.ravel()], 1); last = np.arange((nv - 1) * nu, nv * nu)
for g, level in ((edge, 1), (edge, 1.12), (edge, 1.03), (pivot, .0215), (pivot, .0245), (top, .85), (top, 1.), (top, 1.5), (chin, .85), (chin, 1.)): at, T, _ = cut(at, T, g(at), level)  # clean lines along seals and vents
e, side = edge(at), pivot(at); R = shell(*at.T)
R += np.where(e < 1, .0028 * np.minimum(1, abs(e - 1) * .047 / .004), 0) - .0030 * np.exp(-((e - 1.075) / .035) ** 2)
R += .0040 * np.clip((.0245 - side) / .003, 0, 1)
R += .0032 * np.clip((1.5 - top(at)) / .5, 0, 1) - .009 * np.clip((1.0 - top(at)) / .15, 0, 1); R -= .007 * np.clip((1.0 - chin(at)) / .15, 0, 1)
V = np.stack([R * np.sin(at[:, 0]), at[:, 1], R * np.cos(at[:, 0])], -1)
c = lambda q: q[T].mean(1); K = np.full(len(T), SHELL); K[c(e) < 1] = VISOR; K[(c(e) > 1) & (c(e) < 1.12)] = RUBBER; K[c(side) < .0215] = LINER; K[(c(top(at)) < 1) | (c(chin(at)) < 1)] = RUBBER
# edge roll and the padding inside
rows = [((R[last] - o) if o is not None else 0, at[last, 1] + d) for o, d in ((0, 0), (.001, -.006), (.007, -.009), (.014, -.004), (.020, .02), (.045, .05), (.085, .055))]; base = len(V); th1 = at[last, 0]
V = np.vstack([V] + [np.stack([r * np.sin(th1), np.broadcast_to(y, th1.shape), r * np.cos(th1)], 1) for r, y in rows]); m = len(rows)
i, j = np.meshgrid(np.arange(m - 1), np.arange(nu), indexing='ij'); j2 = (j + 1) % nu; A, B, D, E = (base + x for x in (i * nu + j, (i + 1) * nu + j, (i + 1) * nu + j2, i * nu + j2))
T2 = np.concatenate([np.stack([A, B, D], -1).reshape(-1, 3), np.stack([A, D, E], -1).reshape(-1, 3)]); K2 = np.where(np.tile(i.ravel(), 2) < 3, RUBBER, LINER)
M = Z['head']; tilt = np.array([[1, 0, 0], [0, np.cos(-.05), -np.sin(-.05)], [0, np.sin(-.05), np.cos(-.05)]]); o = M[:, :3] @ (Z['head0'] + [0, .046, -.012]) + M[:, 3]
place = lambda q: q @ (M[:, :3] @ tilt).T + o
G = place(V); put(G, T, K, normals(G, T)); put(G, T2, K2)

P, N, C = np.concatenate(P), np.concatenate(N), np.concatenate(C)


# ---- how much sky and street light reaches each point: depth pictures from many sides
@njit(cache=True)
def depth(Q, W, H):
    z = np.full((H, W), -1e9, np.float32)
    for t in range(len(Q)):
        a, b, c = Q[t]; D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(D) < 1e-9: continue
        for y in range(max(0, int(np.ceil(min(a[1], b[1], c[1])))), min(H - 1, int(max(a[1], b[1], c[1]))) + 1):
            for x in range(max(0, int(np.ceil(min(a[0], b[0], c[0])))), min(W - 1, int(max(a[0], b[0], c[0]))) + 1):
                s = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / D; r = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / D
                if s < 0 or r < 0 or s + r > 1: continue
                q = a[2] + s * (b[2] - a[2]) + r * (c[2] - a[2])
                if q > z[y, x]: z[y, x] = q
    return z


pts = P.reshape(-1, 3); nn = N.reshape(-1, 3); lit, total = np.zeros(len(pts)), np.zeros(len(pts)); step = .004; centre = (pts.min(0) + pts.max(0)) / 2
for i in range(110):
    y = 1 - 2 * (i + .5) / 110; f = i * 2.399963; r = np.sqrt(1 - y * y); d = np.array([r * np.cos(f), y, r * np.sin(f)]); weight = .55 + .45 * y
    a = unit(np.cross(d, [0, 1, 0] if abs(y) < .95 else [1, 0, 0])); b = np.cross(d, a); q = np.stack([(pts - centre) @ a, (pts - centre) @ b, (pts - centre) @ d], 1); q[:, :2] = q[:, :2] / step + 260
    z = depth(q.reshape(-1, 3, 3), 520, 520); xy = np.clip(np.round(q[:, :2]).astype(int), 0, 519); free = q[:, 2] > z[xy[:, 1], xy[:, 0]] - .011
    k = np.maximum(0, nn @ d) * weight; lit += k * free; total += k
S = np.clip(lit / np.maximum(total, 1e-6), 0, 1)
_, same = np.unique(np.round(pts * 1e4).astype(int), axis=0, return_inverse=True); same = same.ravel()  # even out the grain of the depth pictures
same = np.unique(same * 16 + np.repeat(C, 3), return_inverse=True)[1].ravel(); count = np.bincount(same)
for _ in range(4): S = np.repeat(S.reshape(-1, 3).mean(1), 3) * .6 + S * .4; S = (np.bincount(same, S) / count)[same]
with open(sys.argv[2], 'wb') as f:
    f.write(np.array([len(P)], '<u4').tobytes()); f.write(P.astype('<f4').tobytes()); f.write(N.astype('<f4').tobytes()); f.write(S.astype('<f4').tobytes()); f.write(C.astype('u1').tobytes())
print(len(P), 'triangles', {i: int((C == i).sum()) for i in range(1, 13)}, 'height', pts[:, 1].max().round(3), 'lowest', pts[:, 1].min().round(3))

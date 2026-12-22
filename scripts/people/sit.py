"""How skirts and long coats lie on a seated person.

Bones alone cannot fold a skirt over a lap, so the finished piece is draped once more on the body in a few recorded sitting
poses. What is saved is only how far each point differs from where the bones would put it; the game fades it in as the thighs
rise (`skirts()` in public/people/people.js). Both sides must agree on: the helper joints turn with their thigh, and a skirt
draws the knees together to `reach`.
"""
import json
import os
import subprocess
import tempfile
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import garment
import rig
import sew

HERE = os.path.dirname(os.path.abspath(__file__)); MOTION = os.path.join(HERE, '../../public/avatar-assets/motion.bin')
POSES = {'sit': 'sit:.2', 'crossL': 'sitBack:.2', 'crossR': 'sitChin:.2'}                          # both feet down, left leg over, right leg over
ARMS = ('Uppe', 'Lowe', 'Wris', 'Inde', 'Midd', 'Ring', 'Pink', 'Thum')


def recorded(keep={}):
    if not keep:
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(['node', f'{HERE}/poses.mjs', MOTION, d + '/o.json', *POSES.values()], check=True); o = json.load(open(d + '/o.json'))
        keep.update({k: ({n: rig.q2m(q) for n, q in o[c]['turn'].items()}, np.array(o[c]['root'])) for k, c in POSES.items()})
    return keep


def yaw(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def seated(r, pose, reach):
    """World matrices of a sitting pose. reach: how far (radians) a thigh may point outwards, or None."""
    R, root = recorded()[pose]; R = dict(R); leg = np.linalg.norm(r.P['LowerLeg.L'] - r.P['UpperLeg.L']) + np.linalg.norm(r.P['Foot.L'] - r.P['LowerLeg.L']); M = r.pose(R, root * leg)
    if reach is not None:
        for s, g in (('L', 1), ('R', -1)):
            d = M[f'LowerLeg.{s}'][:3, 3] - M[f'UpperLeg.{s}'][:3, 3]; out = np.arctan2(d[0] * g, d[2])
            if out > reach and d[2] > 0: H = M[r.par[f'UpperLeg.{s}']][:3, :3]; R[f'UpperLeg.{s}'] = H.T @ yaw(-(out - reach) * g) @ H @ R[f'UpperLeg.{s}']
        M = r.pose(R, root * leg)
    return M


def affine(r, M):
    """Movement of every joint from the bind pose, the four skirt helpers last."""
    A = []
    for n in r.names: B = np.eye(4); B[:3, :3] = r.R[n]; B[:3, 3] = r.P[n]; A.append(M[n] @ np.linalg.inv(B))
    return np.array(A + [A[r.names.index(f'UpperLeg.{s}')] for s in 'LRLR'])          # FL FR BL BR


def moved(v, A, i, w):
    T = np.einsum('nk,nkij->nij', w, A[i]); return np.einsum('nij,nj->ni', T[:, :3, :3], v) + T[:, :3, 3], T


class Scene(sew.Field):
    """The seated body on a seat that ends a hand's breadth before the knees."""

    def __init__(self, v, t, n, seat, front):
        super().__init__(v, t, n); y = self.lo[1] + np.arange(self.d.shape[1]) * self.h; z = self.lo[2] + np.arange(self.d.shape[2]) * self.h
        slab = np.maximum(y[:, None] - seat, z[None] - front); self.d = np.minimum(self.d, np.maximum(slab, -.03)[None].astype('f4'))


def threads(q):
    """Lengths that cloth keeps, and its folds, over the welded points. Cloth that was pushed together may open up again."""
    g, t = q['weld'], q['t']; n = g.max() + 1; first = np.zeros(n, int); first[g[::-1]] = np.arange(len(g))[::-1]; x = q['v'][first]; s, f = sew.threads(q['v'], t); L = lambda e: np.linalg.norm(q['flat'][e[:, 0]] - q['flat'][e[:, 1]], axis=1)
    out = []
    for e, soft in ((s, .05), (f, 2.)):
        w = np.sort(g[e], 1); ok = w[:, 0] != w[:, 1]; w, fl = w[ok], L(e)[ok]; d = np.linalg.norm(x[w[:, 0]] - x[w[:, 1]], axis=1); w, i = np.unique(w, axis=0, return_index=True); d, fl = d[i], fl[i]; out.append((w, np.where(fl < d * 1.25, np.maximum(d, fl * .985), d), np.full(len(w), soft)))
    for reach, k in ((.035, 3.), (.07, 6.)):                    # stiffness against small creases, as when the piece was first draped
        for n, P in q['panels'].items():
            if P.rim and len(P.p) > 60: w = g[sew.stays(P.p, reach) + q['at'][n]]; w = w[w[:, 0] != w[:, 1]]; d = np.linalg.norm(x[w[:, 0]] - x[w[:, 1]], axis=1); out.append((w, np.maximum(d, reach * .96), np.full(len(w), -k)))
    _, f = sew.threads(x, g[t]); f = f[f[:, 0] != f[:, 1]]; out.append((f, np.linalg.norm(x[f[:, 0]] - x[f[:, 1]], axis=1), np.full(len(f), 2.)))          # folds across seams
    e, r, k = (np.concatenate([o[i] for o in out]) for i in range(3)); o = np.argsort(-x[e].mean(1)[:, 1].round(2), kind='stable'); return x, first, e[o].astype(int), r[o], k[o]


def smooth(x, t, free, S, gap, rounds=8):
    """Even out single threads without shrinking the cloth, then lift it clear of the body again."""
    n = len(x); e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; c = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]
    u, m = np.unique(np.sort(e, 1), axis=0, return_counts=True); rim = u[m == 1]; L = coo_matrix((np.ones(len(rim) * 2), (np.r_[rim[:, 0], rim[:, 1]], np.r_[rim[:, 1], rim[:, 0]])), (n, n)).tocsr(); L.data[:] = 1; k = np.asarray(L.sum(1)).ravel(); edge = k > 0
    for _ in range(rounds):
        for s in (.5, -.52): a = A @ x / c; a[edge] = np.where((k == 2)[edge, None], (L @ x)[edge] / 2, x[edge]); x = x + free[:, None] * s * (a - x)
    d = S.d.astype(float)
    for i in np.where(free)[0]:
        for _ in range(2):
            v, *g = sew.sample(d, S.lo, S.h, *x[i]); g = np.array(g); l = np.linalg.norm(g)
            if v < gap * .8 and l > .2: x[i] += g / l * min(gap * .8 - v, .01)
    return x


def rim(q, least=.05):
    """Points along the real openings of a garment, not along cracks and small parts."""
    g = q['weld']; f = g[q['t']]; e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); u = u[c == 1]; n = g.max() + 1; at = np.zeros(n, int); at[g] = np.arange(len(g)); x = q['v'][at]
    l = connected_components(coo_matrix((np.ones(len(u)), u.T), (n, n)), False)[1]; ids = np.unique(u); size = {k: np.ptp(x[ids[l[ids] == k]], 0).max() for k in np.unique(l[ids])}; return at[ids[[size[k] > least for k in l[ids]]]]


def body_of(q, first):
    """Which welded points belong to the sewn garment itself, not to a part laid on it."""
    n = len(first); f = q['weld'][q['t']]; e = np.vstack([f[:, [0, 1]], f[:, [1, 2]]]); l = connected_components(coo_matrix((np.ones(len(e)), e.T), (n, n)), False)[1]; return l == np.bincount(l).argmax()


def ride(x, z, main, first, t, least=.004):
    """Carry the parts laid on a garment along: each point keeps its place over the nearest triangle. Ribbons stay even and on top."""
    loose = np.where(~main)[0]
    if not len(loose): return z
    own = t[~main[t].any(1)]; t = t[main[t].all(1)]; d, i = cKDTree(x[t].mean(1)).query(x[loose]); f = t[i]
    def frame(p): a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]; u = sew.unit(b - a); n = sew.unit(np.cross(u, c - a)); return (a + b + c) / 3, np.stack([u, np.cross(n, u), n], 1)
    (c0, F0), (c1, F1) = frame(x), frame(z); z = z.copy(); z[loose] = c1 + np.einsum('nji,nj->ni', F1, np.einsum('nij,nj->ni', F0, x[loose] - c0))
    n = len(x); e = np.vstack([own[:, [0, 1]], own[:, [1, 2]], own[:, [2, 0]]]); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; c = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]; up = garment.normals(z, t); T = cKDTree(z[main]); at = np.where(main)[0]; high = np.minimum(np.einsum('ni,ni->n', x[loose] - c0, F0[:, 2]), .010).clip(least)
    for _ in range(4):
        m = z - x
        for _ in range(5): m[loose] = (.4 * m + .6 * (A @ m) / c)[loose]
        z[loose] = (x + m)[loose]; r, k = T.query(z[loose], 5); k = at[k]; w = 1 / (r + .003); w /= w.sum(1, keepdims=True); f = sew.unit((up[k] * w[..., None]).sum(1)); h = (((z[loose][:, None] - z[k]) * f[:, None]).sum(2) * w).sum(1); z[loose] += (np.maximum(high - h, 0) * (r[:, 0] < .06))[:, None] * f
    return z


def over_knees(y, free, front, knees):
    """Before it settles, cloth longer than the thigh is folded down: in front of the shins, or behind the calves."""
    k = np.mean(knees, 0); lim = k[2] - .085 + front * .165; over = np.where(free, np.maximum(y[:, 2] - lim, 0), 0); y = y.copy(); y[:, 2] -= over * .97; y[:, 1] -= over; return y


def thighs(r, M):
    """Where both thighs point, seen from the hips. The game picks the nearest pose by it."""
    H = r.R['Hips'] @ M['Hips'][:3, :3].T; o = []
    for s in 'LR': d = H @ (M[f'LowerLeg.{s}'][:3, 3] - M[f'UpperLeg.{s}'][:3, 3]); o += (d / np.linalg.norm(d)).round(3).tolist()
    return o


def crossed(q, first):
    """(outer, inner) welded points of two fronts that lie over each other, as they were sewn, or None."""
    P = q['panels']
    if 'frontL' not in P or 'frontR' not in P: return None
    g = q['weld']; ids = [np.unique(g[q['at'][n]:q['at'][n] + len(P[n].p)]) for n in ('frontL', 'frontR')]; x = q['v'][first]; d, i = cKDTree(x[ids[1]][:, :2]).query(x[ids[0]][:, :2]); k = d < .012
    if k.sum() < 200: return None
    z = np.median(x[ids[0]][k, 2] - x[ids[1]][i[k], 2]); ids = ids if z > 0 else ids[::-1]; own = np.intersect1d(*ids); return [np.setdiff1d(p, own) for p in ids]


def part(x, t, pair, S, free, gap=.006, rounds=5):
    """Keep the outer front over the inner one after both have settled."""
    o, i = pair; to = np.isin(t, o).all(1); T = t[to]; e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); n = len(x); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; c = np.maximum(np.asarray(A.sum(1)).ravel(), 1); d = S.d.astype(float)
    up = np.zeros((n, 3))
    for k in o: v, *g = sew.sample(d, S.lo, S.h, *x[k]); up[k] = g
    for _ in range(12): up = sew.unit(up + np.stack([A @ up[:, a] for a in range(3)], 1) / c[:, None])
    for _ in range(rounds):
        r, m = cKDTree(x[i]).query(x[o], 6); w = 1 / (r + .003) ** 2; h = (((x[o][:, None] - x[i][m]) * up[o][:, None]).sum(2) * w).sum(1) / w.sum(1); side = np.sqrt(np.maximum(r[:, 0] ** 2 - h ** 2, 0)); need = np.zeros(n); need[o] = np.where((r[:, 0] < .035) & (side < .015), np.clip(gap - h, 0, .02), 0)
        soft = need.copy()
        for _ in range(6): soft = np.maximum(need, A @ soft / c)
        x = x + (soft * free)[:, None] * up
    return x


def turned(T, v, t):
    """Normals of the seated piece, turned back so that the skinning brings them where they belong. Between two thighs the
    mixed bones also shear, and normals measured in the bind pose would come out tilted, as dark blots on the lap."""
    return sew.unit(np.linalg.solve(T[:, :3, :3], garment.normals(v, t)[..., None])[..., 0])


def follow(q, i4, w4, cage, seen):
    """{pose: difference in the bind pose} of a ready-made skirt that lies on a lap the way a sewn one of its length does."""
    r, W, x, t = seen['rig'], w4 / 255., cage['v'], cage['t']; out, new = {}, {}
    def frames(v):          # one turning frame per point of the sewn skirt
        n = garment.normals(v, t); d = np.zeros((len(v), 3)); [np.add.at(d, t[:, a], sew.unit(v[t[:, b]] - v[t[:, a]]) * s) for a, b, s in edges]; d = np.vstack([np.bincount(g, d[:, k]) for k in range(3)]).T[g]; u = sew.unit(d - (d * n).sum(1, keepdims=True) * n); return np.stack([u, np.cross(n, u), n], 1)
    g = cage['weld']; up = x[:, 1]; edges = [(a, b, np.sign(up[t[:, a]] - up[t[:, b]])[:, None]) for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2))]          # downwards along the cloth
    d, i = cKDTree(x).query(q['v'], 10); w = 1 / (d + .008) ** 2; w /= w.sum(1, keepdims=True); A0 = frames(x); local = np.einsum('nkij,nkj->nki', A0[i], q['v'][:, None] - x[i])
    for p, o in seen['poses'].items():
        z = o['v']; y = np.einsum('nk,nkj->nj', w, z[i] + np.einsum('nkji,nkj->nki', frames(z)[i], local)); T = moved(q['v'], affine(r, o['M']), i4, W)[1]
        out[p] = np.linalg.solve(T[:, :3, :3], (y - T[:, :3, 3])[..., None])[..., 0] - q['v']; new[p] = o | dict(v=y, turn=turned(T, y, q['t']))
    return out, new


def drape(F, q, i4, w4, poses, reach, gap, above=None, steps=520):
    """{pose: difference in the bind pose} for a finished piece, and per pose the seated piece itself.
    above: metres over the hip joint where a coat starts to give way (a skirt is held by its waistband)."""
    r = F.rig; g = q['weld']; W = w4 / 255.; hang = np.zeros(len(q['v'])); [np.add.at(hang, np.arange(len(hang)), W[:, k] * (i4[:, k] >= len(r.names))) for k in range(4)]
    legs_only = hang.max() < .5                             # shorts: each leg follows its own thigh
    if legs_only: hang = sum(W[:, k] * np.isin(i4[:, k], [r.names.index(f'UpperLeg.{s}') for s in 'LR']) for k in range(4))
    arm = sum(W[:, k] * np.isin(i4[:, k], [i for i, n in enumerate(r.names) if n[:4] in ARMS and 'Leg' not in n]) for k in range(4)); x, first, e, rest, soft = threads(q); pin = hang[first] < .04 if above is None else (q['v'][first][:, 1] > r.P['UpperLeg.L'][1] + above) | (arm[first] > .3); out, seen = {}, {}
    fronts = crossed(q, first); main = body_of(q, first); pin |= ~main; use = (~pin)[e].any(1)          # buttons and pockets ride on the cloth below, see ride()
    front = np.zeros(len(hang)); [np.add.at(front, np.arange(len(hang)), W[:, k] * np.isin(i4[:, k], len(r.names) + np.arange(2))) for k in range(4)]; front = (front / np.maximum(hang, 1e-6))[first]
    e, rest, soft = e[use], rest[use], soft[use]
    limbs = F.bw[:, [i for i, n in enumerate(r.names) if n[:4] in ARMS and 'Leg' not in n]].sum(1) > .4; shin = F.bw[:, [i for i, n in enumerate(r.names) if n[:8] == 'LowerLeg' or n[:4] in ('Foot', 'Toe.')]].sum(1) > .5; t = F.bt[~(limbs | shin & legs_only)[F.bt].any(1)]; bi, bw = r.top4(F.bw); bw = bw / 255.
    for p in poses:
        M = seated(r, p, reach); A = affine(r, M); b, _ = moved(F.bv, A, bi, bw); bn = garment.normals(b, F.bt); y, T = moved(q['v'], A, i4, W); y = y[first]; legs = F.bw[:, [r.names.index(f'UpperLeg.{s}') for s in 'LR']].sum(1) > .6
        hips = A[r.names.index('Hips')]; low = min(b[legs & (b[:, 2] < b[legs, 2].min() + .22)][:, 1].min(), 9); knee = min((A[r.names.index(f'UpperLeg.{s}')] @ np.r_[r.P[f'LowerLeg.{s}'], 1])[2] for s in 'LR')
        if not legs_only: y = over_knees(y, ~pin, front, [(A[r.names.index(f'UpperLeg.{s}')] @ np.r_[r.P[f'LowerLeg.{s}'], 1])[:3] for s in 'LR'])
        L = np.linalg.norm(y[e[:, 0]] - y[e[:, 1]], axis=1); squeezed = np.minimum(rest, np.maximum(L, rest * .55))          # in the crease of the hip cloth gives way instead of standing up in rolls
        S = Scene(b, t, bn, low - 2 * gap, knee - .10); near = np.full(len(y), gap); hold = np.where(pin, -1., 0.)
        z = sew.settle(y.copy(), e, squeezed, soft, np.zeros((0, 2), int), hold, y[:, 1].copy(), near, S.d.astype(float), S.lo, S.h, steps, 1, 1.6e-5, .25, 1)
        z = smooth(z, g[q['t']], ~pin, S, gap, 24 if above == .14 else 8); z = z if fronts is None else part(z, g[q['t']], fronts, S, ~pin); z = ride(x, z, main, first, g[q['t']]); full = z[g]; k = np.linalg.solve(T[:, :3, :3], (full - T[:, :3, 3])[..., None])[..., 0] - q['v'][first][g]
        if above is None: k *= np.clip((hang - .02) / .06, 0, 1)[:, None]
        big = np.linalg.norm(k, axis=1); k *= np.minimum(1, .9 / np.maximum(big, 1e-9))[:, None]; out[p] = k; v2 = moved(q['v'] + k, A, i4, W)[0]; seen[p] = dict(at=thighs(r, M), v=v2, body=b, normal=bn, M=M, turn=turned(T, v2, q['t']))
    return out, seen

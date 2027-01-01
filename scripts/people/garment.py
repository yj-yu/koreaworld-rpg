"""Refit ready-made garments to KO-OP bodies.

Input: a folder of figures unpacked by unpack_cast.mjs (garments by Style3D CG and scanimate.io, CC BY 4.0,
listed one by one in docs/ASSETS.md). Only cloth, shoes and hats are read. Skin, faces and hair of those
figures are dropped: every KO-OP face and body is our own.
"""
import json
import numpy as np
from numba import njit, prange
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

SKIN, HAIR, TOP, BOTTOM, SHOE, FIXED, EXTRA = range(7)
# garment id: (figure, zones, optional height window)
GARMENTS = {
    'longcoat-f': ('wcoat', (TOP,)), 'puffer': ('wpuff', (TOP, EXTRA)), 'hoodie': ('whood', (TOP,)), 'jacket': ('wzip', (TOP,)), 'boa': ('wskirt', (TOP,)),
    'suit': ('msuit', (TOP, FIXED)), 'longcoat': ('mcoat', (TOP, FIXED)), 'utility': ('mwork', (TOP, EXTRA)), 'anorak': ('mkhaki', (TOP,)),
    'widedenim': ('wpuff', (BOTTOM,)), 'sweatpants': ('whood', (BOTTOM,)), 'longskirt': ('wskirt', (BOTTOM,)), 'slacks': ('msuit', (BOTTOM,)),
    'cargo': ('mwork', (BOTTOM,)), 'widedenim-m': ('mkhaki', (BOTTOM,)),
    'sneakers': ('whood', (SHOE,)), 'derby': ('msuit', (SHOE,)), 'trainers': ('mwork', (SHOE,)),
}
OWN = {0: 'Body', 3: 'Neck', 4: 'Head', 5: 'Shoulder.L', 6: 'UpperArm.L', 7: 'LowerArm.L', 8: 'Wrist.L', 9: 'Shoulder.R', 10: 'UpperArm.R', 11: 'LowerArm.R', 12: 'Wrist.R',
       13: 'UpperLeg.L', 14: 'LowerLeg.L', 15: 'Foot.L', 16: 'Toe.L', 17: 'UpperLeg.R', 18: 'LowerLeg.R', 19: 'Foot.R', 20: 'Toe.R'}
FLIP = np.array([-1., 1, -1])


class Figure:
    def __init__(self, folder, name):
        o = json.load(open(f'{folder}/{name}.json')); b = open(f'{folder}/{name}.bin', 'rb').read()
        g = lambda k, t: np.frombuffer(b, t, offset=o[k][0], count=o[k][1] // np.dtype(t).itemsize)
        self.name, self.folder = name, folder
        self.v = (g('position', '<u2').reshape(-1, 4)[:, :3] / 16383 * o['span'] + o['lo']) * FLIP
        self.uv = g('uv', '<u2').reshape(-1, 2) / 16383
        self.bone, self.weight, more = g('pBone', 'u1').reshape(-1, 4), g('pWeight', 'u1').reshape(-1, 4) / 255., g('pMore', 'u1').reshape(-1, 4)
        self.zone, self.ao = more[:, 0], more[:, 1] / 255.
        self.t = [g(f'i{i}', '<u4').reshape(-1, 3).astype(int) for i in range(4)]
        self.J = np.array(o['joints']).reshape(-1, 3) * FLIP


@njit(cache=True)
def boxes(a, e1, e2, cell):
    """Sort triangles into a grid of cells: start of each cell's list, the lists, corner and size of the grid."""
    lo, hi = np.full(3, 1e9), np.full(3, -1e9); n = len(a); L, H = np.empty((n, 3)), np.empty((n, 3))
    for k in range(n):
        for c in range(3):
            p, q, r = a[k, c], a[k, c] + e1[k, c], a[k, c] + e2[k, c]; L[k, c] = min(p, q, r); H[k, c] = max(p, q, r); lo[c] = min(lo[c], L[k, c]); hi[c] = max(hi[c], H[k, c])
    lo -= 1e-4; dim = np.array([int((hi[c] - lo[c]) / cell) + 1 for c in range(3)]); at = np.zeros(dim[0] * dim[1] * dim[2] + 1, np.int64); items = np.empty(0, np.int64)
    for turn in range(2):
        if turn: at[1:] = np.cumsum(at[1:]); items = np.empty(at[-1], np.int64); fill = at[:-1].copy()
        for k in range(n):
            i0, j0, k0 = [int((L[k, c] - lo[c]) / cell) for c in range(3)]; i1, j1, k1 = [int((H[k, c] - lo[c]) / cell) for c in range(3)]
            for i in range(i0, i1 + 1):
                for j in range(j0, j1 + 1):
                    for m in range(k0, k1 + 1):
                        g = (i * dim[1] + j) * dim[2] + m
                        if turn: items[fill[g]] = k; fill[g] += 1
                        else: at[g + 1] += 1
    return at, items, lo, dim


@njit(parallel=True, cache=True)
def raycast(o, d, a, e1, e2, far, cell, at, items, lo, dim):
    """Nearest hit distance along each ray, or far, walking through the grid cell by cell."""
    out = np.full(len(o), far); hit = np.full(len(o), -1)
    for i in prange(len(o)):
        t0, t1 = 0., far                                       # the part of the ray inside the grid
        for c in range(3):
            if abs(d[i, c]) < 1e-12:
                if o[i, c] < lo[c] or o[i, c] > lo[c] + dim[c] * cell: t1 = -1.
                continue
            u, w = (lo[c] - o[i, c]) / d[i, c], (lo[c] + dim[c] * cell - o[i, c]) / d[i, c]; t0 = max(t0, min(u, w)); t1 = min(t1, max(u, w))
        if t0 > t1: continue
        g, step, nxt, inc = np.empty(3, np.int64), np.empty(3, np.int64), np.empty(3), np.empty(3)
        for c in range(3):
            p = o[i, c] + d[i, c] * (t0 + 1e-9); g[c] = min(dim[c] - 1, max(0, int((p - lo[c]) / cell))); step[c] = 1 if d[i, c] > 0 else -1
            inc[c] = cell / abs(d[i, c]) if abs(d[i, c]) > 1e-12 else 1e30
            nxt[c] = (lo[c] + (g[c] + (step[c] > 0)) * cell - o[i, c]) / d[i, c] if abs(d[i, c]) > 1e-12 else 1e30
        while True:
            b = (g[0] * dim[1] + g[1]) * dim[2] + g[2]
            for r in range(at[b], at[b + 1]):
                k = items[r]
                px = d[i, 1] * e2[k, 2] - d[i, 2] * e2[k, 1]; py = d[i, 2] * e2[k, 0] - d[i, 0] * e2[k, 2]; pz = d[i, 0] * e2[k, 1] - d[i, 1] * e2[k, 0]
                det = e1[k, 0] * px + e1[k, 1] * py + e1[k, 2] * pz
                if abs(det) < 1e-14: continue
                f = 1 / det; sx = o[i, 0] - a[k, 0]; sy = o[i, 1] - a[k, 1]; sz = o[i, 2] - a[k, 2]
                u = f * (sx * px + sy * py + sz * pz)
                if u < 0 or u > 1: continue
                qx = sy * e1[k, 2] - sz * e1[k, 1]; qy = sz * e1[k, 0] - sx * e1[k, 2]; qz = sx * e1[k, 1] - sy * e1[k, 0]
                w = f * (d[i, 0] * qx + d[i, 1] * qy + d[i, 2] * qz)
                if w < 0 or u + w > 1: continue
                t = f * (e2[k, 0] * qx + e2[k, 1] * qy + e2[k, 2] * qz)
                if 1e-6 < t < out[i]: out[i] = t; hit[i] = k
            c = 0 if nxt[0] < nxt[1] and nxt[0] < nxt[2] else (1 if nxt[1] < nxt[2] else 2)
            if nxt[c] > min(t1, out[i]): break
            g[c] += step[c]
            if g[c] < 0 or g[c] >= dim[c]: break
            nxt[c] += inc[c]
    return out, hit


def cast(o, d, v, t, far=9., cell=.02):
    a, e1, e2 = v[t[:, 0]].astype(float), (v[t[:, 1]] - v[t[:, 0]]).astype(float), (v[t[:, 2]] - v[t[:, 0]]).astype(float)
    if not len(t): return np.full(len(o), float(far)), np.full(len(o), -1)
    return raycast(o.astype(float), d.astype(float), a, e1, e2, float(far), cell, *boxes(a, e1, e2, cell))


def frame(a, b):
    """Orthonormal frame with Y from a to b and Z as close to forward as possible."""
    y = (b - a) / np.linalg.norm(b - a)
    z = np.array([0, 0, 1.]) if abs(y[2]) < .8 else np.array([0, 1., 0])
    z = z - y * (y @ z); z /= np.linalg.norm(z)
    return np.stack([np.cross(y, z), y, z], 1), np.linalg.norm(b - a)


def affines(J, P, wide):
    """One affine map per source joint, from the garment's figure to a KO-OP body in its bind pose."""
    mid = lambda a, b: (a + b) / 2
    arm = lambda s: [f'Shoulder.{s}', f'UpperArm.{s}', f'LowerArm.{s}', f'Wrist.{s}']
    leg = lambda s: [f'UpperLeg.{s}', f'LowerLeg.{s}', f'Foot.{s}', f'Toe.{s}']
    A = {}

    def seg(k, a, b, c, d, s=None):
        F, l = frame(a, b); G, m = frame(c, d); s = s or m / l
        M = G @ np.diag([s if np.isscalar(s) else s[0], m / l, s if np.isscalar(s) else s[1]]) @ F.T
        A[k] = (M, c - M @ a)
    ha, hb = mid(J[13], J[17]), mid(P['UpperLeg.L'], P['UpperLeg.R'])
    na, nb = J[3], P['Neck']
    hip = abs(P['UpperLeg.L'][0]) / abs(J[13][0]); sh = abs(P['UpperArm.L'][0]) / abs(J[6][0])
    for k in (0, 1, 2, 5, 9): seg(k, ha, na, hb, nb, (np.clip(sh, .88, 1.) * wide, wide))
    seg(3, J[3], J[4], P['Neck'], P['Head'], wide); seg(4, J[4], J[4] + [0, .2, 0], P['Head'], P['Head'] + [0, .2, 0], 1)
    for o, s in ((5, 'L'), (9, 'R')):
        n = arm(s)
        seg(o + 1, J[o + 1], J[o + 2], P[n[1]], P[n[2]], wide); seg(o + 2, J[o + 2], J[o + 3], P[n[2]], P[n[3]], wide); A[o + 3] = A[o + 2]
    for o, s in ((13, 'L'), (17, 'R')):
        n = leg(s)
        seg(o, J[o], J[o + 1], P[n[0]], P[n[1]], wide); seg(o + 1, J[o + 1], J[o + 2], P[n[1]], P[n[2]], wide)
    return A


def fit(fig, name, P, v, t, n, W, names, wide=1., gap=.006, over=None, zones=None):
    """Garment on body v (metres, bind pose) with triangles t, normals n and rig weights W.

    Returns positions, uv, triangles per level, rotation per vertex, rig weights, zone and ao."""
    zones = zones or GARMENTS[name][1]
    y_chin = fig.J[4][1] + .035
    ok = np.isin(fig.zone, zones) & ((fig.zone != FIXED) | (fig.v[:, 1] < y_chin)) & ((fig.zone != EXTRA) | (fig.v[:, 1] < y_chin + .03))
    lv = [f[ok[f].all(1)] for f in fig.t[:3]]
    use = np.unique(lv[0]); re = np.full(len(fig.v), -1); re[use] = np.arange(len(use)); lv = [re[f] for f in lv]
    x, uv, zone, ao, bi, bw = fig.v[use], fig.uv[use], fig.zone[use], fig.ao[use], fig.bone[use], fig.weight[use]
    x = even_edges(stitch(x, lv[0]), lv[0]) if zones != (SHOE,) else x; shoe = zones == (SHOE,)
    if shoe:
        q = x.copy(); M = np.zeros((len(x), 3, 3))
        for s, side, j in ((1, 'L', 15), (-1, 'R', 19)):
            k = x[:, 0] * s > 0; lv = [f[(x[f, 0] * s > 0).all(1) | (x[f, 0] * s <= 0).all(1)] for f in lv]
            foot = (v[:, 0] * s > 0) & (v[:, 1] < P[f'Foot.{side}'][1] + .01)
            a, b = x[k], v[foot]
            # turn the shoe to the foot, then stretch it to the foot's length and width plus the sole
            d0 = np.array([fig.J[j + 1][0] - fig.J[j][0], 0, abs(fig.J[j + 1][2] - fig.J[j][2])]); d1 = P[f'Toe.{side}'] - P[f'Foot.{side}']; d1[1] = 0
            F, G = frame(np.zeros(3), d0)[0], frame(np.zeros(3), d1)[0]
            a, b = a @ F, b @ G; la, ha, lb, hb = a.min(0), a.max(0), b.min(0), b.max(0)
            sc = np.array([(hb[0] - lb[0] + .014) / (ha[0] - la[0]), (hb[1] - lb[1] + .022) / (ha[1] - la[1]), 1.]); sc = np.clip(sc, .8, 1.25); sc[2] = sc[0]
            off = np.array([(lb[0] + hb[0]) / 2 - sc[0] * (la[0] + ha[0]) / 2, (lb[1] + hb[1]) / 2 - sc[1] * (la[1] + ha[1]) / 2, 0])
            q[k] = (a * sc + off) @ G.T; q[k, 1] = (x[k, 1] - x[k, 1].min()) * sc[2] + v[:, 1].min() - .012
            M[k] = G @ F.T
    else:
        A = affines(fig.J, P, wide)
        q = np.zeros_like(x); M = np.zeros((len(x), 3, 3))
        for c in range(4):
            for k in np.unique(bi[:, c]):
                s = (bi[:, c] == k) & (bw[:, c] > 0)
                if not s.any(): continue
                m, o = A[min(k, 20) if k in A else (14 if k < 17 else 18)]
                q[s] += bw[s, c, None] * (x[s] @ m.T + o); M[s] += bw[s, c, None, None] * m
        q /= bw.sum(1)[:, None]
    if not shoe:                      # collars sit on the neck: keep them under the chin whatever the neck's length
        y0, top = P['Neck'][1] + .01, q[:, 1].max(); lim = P['Head'][1] - .03
        k = q[:, 1] > y0
        if top > lim: q[k, 1] = y0 + (q[k, 1] - y0) * (lim - y0) / (top - y0)
    # rig weights: limbs keep the garment's own spread, the trunk takes its split between spine bones from the body below
    tree = cKDTree(v); _, near = tree.query(q, 6); ix = {m: i for i, m in enumerate(names)}
    Wn = W[near].mean(1); Z = np.zeros((len(q), len(names)))
    spine = [ix[m] for m in ('Hips', 'Abdomen', 'Torso', 'Chest')]
    for c in range(4):
        for k in np.unique(bi[:, c]):
            s = np.where((bi[:, c] == k) & (bw[:, c] > 0))[0]
            if k in OWN: Z[s, ix[OWN[14 if k in (15, 16) else 18 if k in (19, 20) else k]]] += bw[s, c]      # hems follow the shin, not the foot
            else:
                y = q[s, 1]; ys = np.array([P[m][1] for m in ('Hips', 'Abdomen', 'Torso', 'Chest')])
                w = np.maximum(0, 1 - np.abs(y[:, None] - ys) / np.maximum(np.gradient(ys), .05)); w[y < ys[0], 0] = 1; w[y > ys[-1], -1] = 1
                Z[np.ix_(s, spine)] += bw[s, c, None] * w / np.maximum(w.sum(1, keepdims=True), 1e-9)
    if shoe: Z = Wn * 0; [Z.__setitem__((x[:, 0] * s > 0, ix[f'Foot.{d}']), 1) for s, d in ((1, 'L'), (-1, 'R'))]; toe = q[:, 2] > np.where(x[:, 0] > 0, P['Toe.L'][2], P['Toe.R'][2]); Z[toe] = 0; Z[toe & (x[:, 0] > 0), ix['Toe.L']] = 1; Z[toe & (x[:, 0] < 0), ix['Toe.R']] = 1
    else:
        low = (zone == FIXED) | ((zone == EXTRA) & (TOP in zones))
        for part, g in ((low, .004), (~low, gap + (.008 if low.any() else 0))):
            f = lv[0][part[lv[0]].all(1)]
            if len(f): k = np.unique(f); re = np.full(len(q), -1); re[k] = np.arange(len(k)); q[k] = clear(q[k], re[f], v, t, n, g)
    if over is not None: q = clear(q, lv[0], *over, .004)
    return refine(dict(v=q, uv=uv, t=lv, rot=M, W=Z / Z.sum(1, keepdims=True), zone=zone, ao=ao))


def close(v, t, n, W, ok, grow):
    """A layer cut from the body itself: vertices `ok`, lifted by `grow`, bridging hollows instead of clinging."""
    f = t[ok[t].all(1)]; use = np.unique(f); re = np.full(len(v), -1); re[use] = np.arange(len(use)); f = re[f]
    q = v[use] + n[use] * grow
    a = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); a = np.concatenate([a, a[:, ::-1]])
    for _ in range(24):
        s = np.zeros_like(q); c = np.zeros(len(q)); np.add.at(s, a[:, 0], q[a[:, 1]]); np.add.at(c, a[:, 0], 1)
        m = s / np.maximum(c, 1)[:, None]; d = ((m - q) * n[use]).sum(1, keepdims=True); q = q + np.maximum(d, -.0004) * n[use] * .8 + (m - q - d * n[use]) * .1
        low = ((q - v[use]) * n[use]).sum(1, keepdims=True); q = q + np.maximum(0, grow * .7 - low) * n[use]
    return dict(v=q, t=[f], W=W[use], use=use)


def knit(v, t, n, W, P, names, neck=.5, sleeve=1., grow=.004):
    """Close knit or tee worn under open coats. neck: 0 scoop .. 1 turtleneck, sleeve: share of the arm."""
    y = v[:, 1]; low = P['UpperLeg.L'][1] - .03; hi = P['Neck'][1] + (P['Head'][1] - P['Neck'][1]) * (neck * .75 - .25)
    arm = along(v, P, W, names); limb = arm > .02
    brim = hi + .035 * np.clip(-v[:, 2] * 12, -1, 1) * (1 - neck) - y
    F = np.minimum(np.minimum((.97 * sleeve - arm) * .5, y - low), np.where(limb, .2, brim))
    t, (v, n, W, rib) = split(F, t, v, n, W, np.where(limb, 1., brim))
    k = close(v, t, n, W, np.ones(len(v), bool), grow); rib = rib[k['use']]
    k['v'] += n[k['use']] * (.0022 * ((rib < .018) & (rib > .001)))[:, None]             # ribbed collar
    return k


def hips(v, t, n, W, P, names, grow=.004):
    """Fills the gap between trousers and top in the colour of the trousers."""
    y = v[:, 1] - P['UpperLeg.L'][1]
    return close(v, t, n, W, (y > -.16) & (y < .16) & (along(v, P, W, names) < .02), grow)


def along(v, P, W, names):
    """Position along the arm, 0 at the shoulder joint and 1 at the wrist. 0 for everything that is not arm."""
    out = np.zeros(len(v))
    for s in 'LR':
        a, b = P[f'UpperArm.{s}'], P[f'Wrist.{s}']; d = b - a
        w = W[:, [i for i, n in enumerate(names) if n.endswith(s) and n[:4] not in ('Shou', 'Uppe', 'Lowe', 'Foot', 'Toe.') or n in (f'UpperArm.{s}', f'LowerArm.{s}')]].sum(1)
        out = np.where(w > .5, np.maximum(.021, (v - a) @ d / (d @ d)), out)
    return out


def smooth(d, t, count, k=4):
    a = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); a = np.concatenate([a, a[:, ::-1]])
    for _ in range(k):
        s = np.zeros_like(d); c = np.zeros(count); np.add.at(s, a[:, 0], d[a[:, 1]]); np.add.at(c, a[:, 0], 1)
        d = np.maximum(d, .0) * .4 + .6 * s / np.maximum(c, 1).reshape(-1, *[1] * (d.ndim - 1))
    return d


def clear(q, tri, v, t, n, gap):
    """Push cloth out of the body until it floats `gap` above the skin."""
    u, inv = np.unique(q.round(5), axis=0, return_inverse=True); inv = inv.reshape(-1); tu = inv[tri]
    c = v[t].mean(1); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    tree = cKDTree(c)
    for _ in range(8):
        dist, i = tree.query(u, 5)
        h = ((u[:, None] - c[i]) * fn[i]).sum(2).mean(1); nn = fn[i].mean(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
        need = np.where(dist[:, 0] < .09, np.maximum(0, gap - h), 0)
        soft = smooth(need, tu, len(u), 3)
        u = u + np.maximum(need, soft)[:, None] * nn
    return u[inv]


def covered(v, n, outer, edge=.012, deep=.035):
    """Vertices of a lower layer that an outer layer hides, including spots where the lower one would poke through."""
    hide = np.zeros(len(v), bool); out = np.zeros(len(v), bool)
    for g in outer:
        tr = g['t'][0]; u, inv = np.unique(g['v'].round(5), axis=0, return_inverse=True); inv = inv.reshape(-1); tu = inv[tr]
        e = np.sort(np.concatenate([tu[:, [0, 1]], tu[:, [1, 2]], tu[:, [2, 0]]]), 1)
        uq, cnt = np.unique(e, axis=0, return_counts=True); rim = wide_rims(u, uq[cnt == 1])
        pts = np.concatenate([u[rim[:, 0]] * (1 - k) + u[rim[:, 1]] * k for k in (0, .5)]) if len(rim) else np.full((1, 3), 99.)
        far = cKDTree(pts).query(v)[0] > edge
        a = np.cross(n, [0, 1., .1]); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-9; b = np.cross(n, a); hits = np.zeros(len(v))
        for d in (n, n + .4 * a, n - .4 * a, n + .4 * b, n - .4 * b):
            hits += cast(v - n * .002, d / np.linalg.norm(d, axis=1, keepdims=True), u, tu, .25)[0] < .25
        poke = cast(v, -n, u, tu, deep)[0] < deep
        hide |= ((hits >= 3) | poke) & far; out |= poke & (hits < 3) & far
    near = cKDTree(v).query(v, 9)[1]
    for _ in range(3): hide |= hide[near].mean(1) > .6          # a crack in the cloth never shows a lone patch of the layer below
    return hide, out


def wide_rims(v, rim, least=.9):
    """Open edges of a garment, without the small cracks that simplifying leaves around pockets and seams."""
    if not len(rim): return rim
    a, b = rim.T; label = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (len(v), len(v))), False)[1]
    return rim[np.bincount(label[a], np.linalg.norm(v[a] - v[b], axis=1), label.max() + 1)[label[a]] > least]


def stitch(v, t, reach=.007):
    """Close the hairline cracks between panels: open edges that nearly touch are moved onto each other."""
    u, inv = np.unique(v.round(5), axis=0, return_inverse=True); inv = inv.reshape(-1); tu = inv[t]
    for step in range(2):
        e = np.sort(np.concatenate([tu[:, [0, 1]], tu[:, [1, 2]], tu[:, [2, 0]]]), 1); e, c = np.unique(e, axis=0, return_counts=True); e = e[(c == 1) & (e[:, 0] != e[:, 1])]
        rim = np.unique(e)
        if not len(rim): break
        if step == 0:                  # corner to corner
            near = cKDTree(u[rim]).query_pairs(reach * .6, output_type='ndarray')
            lab = connected_components(coo_matrix((np.ones(len(near)), near.T), (len(rim),) * 2), False)[1]
            mean = np.stack([np.bincount(lab, u[rim, k]) for k in range(3)], 1) / np.bincount(lab)[:, None]
            u[rim] = mean[lab]; _, tu2 = np.unique(u.round(6), axis=0, return_inverse=True); keep = np.arange(len(u)); keep[rim] = rim[np.unique(lab, return_index=True)[1]][lab]
            tu, inv = keep[tu], keep[inv]
        else:                          # corner to the middle of a longer edge
            a, d = u[e[:, 0]], u[e[:, 1]] - u[e[:, 0]]
            for i in rim:
                k = np.clip(((u[i] - a) * d).sum(1) / np.maximum((d * d).sum(1), 1e-12), 0, 1); q = a + d * k[:, None]; h = np.linalg.norm(q - u[i], axis=1); h[(e == i).any(1)] = 9
                j = h.argmin()
                if 0 < h[j] < reach: u[i] = q[j]
    return u[inv]


def even_edges(v, t, rounds=5):
    """Take the zigzag out of hems, cuffs and lapels left by simplifying."""
    u, inv = np.unique(v.round(5), axis=0, return_inverse=True); inv = inv.reshape(-1); tu = inv[t]
    e = np.sort(np.concatenate([tu[:, [0, 1]], tu[:, [1, 2]], tu[:, [2, 0]]]), 1); e, c = np.unique(e, axis=0, return_counts=True); e = e[(c == 1) & (e[:, 0] != e[:, 1])]
    e = np.concatenate([e, e[:, ::-1]]); deg = np.bincount(e[:, 0], minlength=len(u)); ok = deg == 2; start = u.copy()
    for _ in range(rounds):
        s = np.stack([np.bincount(e[:, 0], u[e[:, 1], k], len(u)) for k in range(3)], 1) / np.maximum(deg, 1)[:, None]
        turn = np.linalg.norm(s - u, axis=1); step = u + .5 * (s - u); far = step - start; l = np.linalg.norm(far, axis=1, keepdims=True)
        u = np.where((ok & (turn < .03))[:, None], start + far * np.minimum(1, .012 / np.maximum(l, 1e-9)), u)
    return u[inv]


def split(F, t, *arrays):
    """Cut triangles along F = 0. Returns the inner triangles and the arrays with the new points on the line appended."""
    side = F > 0; k = side[t].sum(1); keep = [t[k == 3]]; a, b = [], []; base = len(F); seen = {}

    def at(i, j):
        key = (min(i, j), max(i, j))
        if key not in seen: seen[key] = base + len(a); a.append(key[0]); b.append(key[1])
        return seen[key]
    new = []
    for tri in t[(k == 1) | (k == 2)]:
        one = side[tri].sum() == 1; lone = np.where(side[tri] == one)[0][0]; p, q, r = np.roll(tri, -lone)
        x, y = at(p, q), at(p, r)
        new += [(p, x, y)] if one else [(x, q, r), (x, r, y)]
    a, b = np.array(a, int), np.array(b, int); w = F[a] / (F[a] - F[b] + 1e-12)
    out = [np.concatenate([q, q[a] + (q[b] - q[a]) * w.reshape(-1, *[1] * (q.ndim - 1))]) for q in arrays]
    return np.concatenate(keep + [np.array(new, int).reshape(-1, 3)]), out


def refine(g, bend=.7):
    """Split every triangle of the nearest level in four and round the new points out along the normals, so sleeves and
    shoulders lose their corners. The first vertices and the farther levels stay as they are."""
    v, t = g['v'], g['t'][0]; n = normals(v, t)
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); u, inv = np.unique(np.sort(e, 1), axis=0, return_inverse=True)
    a, b = u.T; m = (v[a] + v[b]) / 2; flat = ((n[a] * n[b]).sum(1) > .45) & ~open_edges(v, t, u)
    onto = lambda i: m - n[i] * ((m - v[i]) * n[i]).sum(1, keepdims=True)
    m = m + (flat * bend)[:, None] * ((onto(a) + onto(b)) / 2 - m)
    q = {k: np.concatenate([g[k], (g[k][a] + g[k][b]) / 2]) for k in ('uv', 'rot', 'W', 'ao')}
    q['v'], q['zone'] = np.concatenate([v, m]), np.concatenate([g['zone'], g['zone'][a]])
    x, y, z = len(v) + inv.reshape(3, -1); i, j, k = t.T
    q['t'] = [np.concatenate([np.stack(c, 1) for c in ((i, x, z), (x, j, y), (z, y, k), (x, y, z))])] + g['t'][1:]
    return q


def open_edges(v, t, e):
    _, inv = np.unique(v.round(5), axis=0, return_inverse=True); inv = inv.reshape(-1); N = inv.max() + 1; f = inv[t]
    key = lambda k: np.sort(k, 1) @ [N, 1]
    k, c = np.unique(key(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])), return_counts=True)
    return np.isin(key(inv[e]), k[c == 1])


def normals(v, t):
    """Smooth normals across texture seams."""
    u, inv = np.unique(v.round(5), axis=0, return_inverse=True); inv = inv.reshape(-1)
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros((len(u), 3))
    for c in range(3): np.add.at(n, inv[t[:, c]], f)
    return (n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12))[inv]


def dressed(v, W, names, P, tops, bottoms):
    """Body parts that are certainly under cloth, whatever holes a garment has: arms up to the cuff, trunk, legs up to the hem."""
    arm = along(v, P, W, names); head = W[:, names.index('Head')] > .4; hide = np.zeros(len(v), bool)
    for g in tops:
        cuff = np.quantile(along(g['v'], P, g['W'], names), .995); hide |= (arm > .02) & (arm < min(cuff, 1.) - .07)
        hide |= (arm < .1) & (v[:, 1] < P['Neck'][1] - .02) & (v[:, 1] > P['UpperLeg.L'][1])
    for g in bottoms:
        hide |= (arm < .02) & (v[:, 1] < P['UpperLeg.L'][1] + .12) & (v[:, 1] > np.quantile(g['v'][:, 1], .02) + .04)
    return hide & ~head


def normal_map(fig, rel, g, size):
    """Turn the figure's object-space relief into an ordinary tangent-space map for the refitted garment."""
    v, uv, t = g['v'], g['uv'], g['t'][0]
    R = g['rot']; U, _, Vt = np.linalg.svd(R); R = U @ Vt
    e1, e2 = v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]; d1, d2 = uv[t[:, 1]] - uv[t[:, 0]], uv[t[:, 2]] - uv[t[:, 0]]
    fn = np.cross(e1, e2); r = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; r = np.where(abs(r) < 1e-12, 1e-12, r)
    ft, fb = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / r[:, None], (e2 * d1[:, :1] - e1 * d2[:, :1]) / r[:, None]
    unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
    u, inv = np.unique(v.round(5), axis=0, return_inverse=True); inv = inv.reshape(-1); vn = np.zeros((len(u), 3))
    for c in range(3): np.add.at(vn, inv[t[:, c]], fn)
    vn = unit(vn)[inv]; vt = np.zeros_like(v); vb = np.zeros_like(v)
    for c in range(3): np.add.at(vt, t[:, c], unit(ft) * np.linalg.norm(fn, axis=1, keepdims=True)); np.add.at(vb, t[:, c], unit(fb) * np.linalg.norm(fn, axis=1, keepdims=True))
    vt = unit(vt - vn * (vt * vn).sum(1, keepdims=True)); sg = np.where((np.cross(vn, vt) * vb).sum(1) < 0, -1., 1.)
    ti, bc = raster(uv, t, size); m = ti >= 0; f = t[ti[m]]; w = bc[m][:, :, None]
    lerp = lambda a: (a[f] * w).sum(1)
    q = rel[m] * 2 - 1; obj = unit(np.stack([-q[:, 0], q[:, 1], -q[:, 2]], 1)) * FLIP      # source looks down -Z, ours +Z
    Rm = (R[f] * w[..., None]).sum(1); obj = unit(np.einsum('nij,nj->ni', Rm, obj))
    N, T = unit(lerp(vn)), unit(lerp(vt)); Bn = np.cross(N, T) * lerp(sg[:, None])
    back = (obj * N).sum(1) < -.2; obj[back] *= -1
    out = np.zeros((size, size, 3)); out[..., 2] = 1; out[m] = np.stack([(obj * T).sum(1), (obj * Bn).sum(1), np.maximum(.15, (obj * N).sum(1))], 1)
    g['n'], g['tan'] = vn, np.concatenate([vt, sg[:, None]], 1)
    return unit(out), m


@njit
def raster(uv, t, size):
    ti = np.full((size, size), -1); bc = np.zeros((size, size, 3))
    for k in range(len(t)):
        a, b, c = uv[t[k, 0]] * size - .5, uv[t[k, 1]] * size - .5, uv[t[k, 2]] * size - .5
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if d == 0: continue
        x0, x1 = max(0, int(np.floor(min(a[0], b[0], c[0])))), min(size - 1, int(np.ceil(max(a[0], b[0], c[0]))))
        y0, y1 = max(0, int(np.floor(min(a[1], b[1], c[1])))), min(size - 1, int(np.ceil(max(a[1], b[1], c[1]))))
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d
                if u >= -.02 and w >= -.02 and u + w <= 1.02: ti[y, x] = k; bc[y, x, 0] = 1 - u - w; bc[y, x, 1] = u; bc[y, x, 2] = w
    return ti, bc


def spread(img, m, k=6):
    """Bleed colours past chart borders so mipmaps stay clean."""
    img = img.copy(); m = m.copy()
    for _ in range(k):
        s = np.zeros_like(img); c = np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            r = np.roll(m, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1)) * r[..., None]; c += r
        f = ~m & (c > 0); img[f] = s[f] / c[f][:, None]; m |= f
    return img

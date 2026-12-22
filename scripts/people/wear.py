"""Dress a body: sewing pose, layers from the skin outwards, then back to the pose the skeleton is bound in."""
import hashlib
import os
import pickle
import numpy as np
from scipy.spatial import cKDTree
import inspect
import creases
import cut
import fine
import garment
import measure
import mh
import rig
import sew

HAND = ('Wris', 'Inde', 'Midd', 'Ring', 'Pink', 'Thum')


def stand(r, v, t, W, arm=24, leg=5):
    """Arms a little out, legs a little apart, so that sleeves and trouser legs hang free. v is in the bind pose."""
    R = {k: (r.R[r.par[k]].T @ r.R[k]) if r.par[k] else r.R[k] for k in r.names}; q = np.radians(arm)
    for s, g in (('L', 1), ('R', -1)):
        for k, c, to in ((f'UpperArm.{s}', f'LowerArm.{s}', [g * np.sin(q), -np.cos(q), .02]), (f'LowerArm.{s}', f'Wrist.{s}', [g * np.sin(q * .8), -np.cos(q * .8), .30]), (f'UpperLeg.{s}', f'LowerLeg.{s}', [g * np.sin(np.radians(leg)), -1, 0])):
            M = r.pose(R); d = M[c][:3, 3] - M[k][:3, 3]; turn = rig.swing(d / np.linalg.norm(d), np.array(to) / np.linalg.norm(to)); R[k] = M[r.par[k]][:3, :3].T @ turn @ M[k][:3, :3]
    M = r.pose(R); x = r.skin(v, W, M)
    return dict(v=x, t=t, n=mh.normals(x, t), W=W, J={k: M[k][:3, 3] for k in r.names}, rig=r, M=M)


def unpose(b, v, W):
    """Where points of the sewing pose are in the bind pose."""
    r = b['rig']; A = np.zeros((len(v), 4, 4))
    for i, n in enumerate(r.names):
        k = W[:, i] > 0
        if k.any(): B = np.eye(4); B[:3, :3] = r.R[n]; B[:3, 3] = r.P[n]; A[k] += W[k, i, None, None] * (b['M'][n] @ np.linalg.inv(B))
    return np.linalg.solve(A[:, :3, :3], (v - A[:, :3, 3])[..., None])[..., 0]


TRUNK, ARM = ('Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Shoulder.L', 'Shoulder.R'), ('UpperArm', 'LowerArm')


def follow(b, v, t, weld, near=8, rounds=12, sleeves=None):
    """Bone weights of the cloth: those of the skin below, evened out over the cloth so that folds move as one.
    sleeves: which points belong to a sleeve. The front and back of a wide coat never follow the arm that hangs beside them."""
    names = b['rig'].names; W = b['W'].copy(); hand = [i for i, n in enumerate(names) if n[:4] in HAND]
    for s in 'LR':
        k = [i for i in hand if names[i].endswith(s)]; W[:, names.index(f'LowerArm.{s}')] += W[:, k].sum(1); W[:, k] = 0
    d, i = cKDTree(b['v']).query(v, near); w = 1 / (d + .01) ** 2; w /= w.sum(1, keepdims=True); Q = np.einsum('nk,nkj->nj', w, W[i])
    if sleeves is not None and sleeves.any():
        J = b['J']; low = np.clip((v[:, 1] - J['UpperArm.L'][1] + .16) / .10, 0, 1); body = ~sleeves          # an armhole gives a little with the arm, the side below it does not
        for s in 'LR':
            u, l = names.index(f'UpperArm.{s}'), names.index(f'LowerArm.{s}'); Q[body, l] = 0; Q[body, u] *= low[body]
        k = [names.index(n) for n in ('Hips', 'Abdomen', 'Torso')]; legs = [i for i, n in enumerate(names) if n[:5] in ('Upper', 'Lower') and 'Leg' in n]; Q[np.ix_(sleeves, k + legs)] = 0
        none = Q.sum(1) < 1e-3; Q[none, names.index('Chest')] = 1; Q /= Q.sum(1, keepdims=True)
    from scipy.sparse import coo_matrix
    n = weld.max() + 1; c = np.bincount(weld); q = np.stack([np.bincount(weld, Q[:, j]) / c for j in range(Q.shape[1])], 1); e = weld[np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])]
    A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; m = np.asarray(A.sum(1)).ravel()[:, None]
    for _ in range(rounds): q = (q + A @ q / np.maximum(m, 1)) / 2
    top = np.sort(q, 1)[:, -4][:, None]; q = np.where(q >= top, q, 0); q /= q.sum(1, keepdims=True)
    return q[weld]


def arms(q):
    """Points on sleeve and cuff panels."""
    k = q['arms'].copy() if 'arms' in q else np.zeros(len(q['v']), bool)
    for n, p in q['panels'].items():
        if n.startswith(('sleeve', 'cuff')): k[q['at'][n]:q['at'][n] + len(p.p)] = True
    return k


def kept(store, make, panels, *inputs):
    """Draping takes a while: keep results by what went into them."""
    for p in panels: p.start, p.place = p.place(p.p), None
    if not store: return make()
    key = hashlib.md5(pickle.dumps([[(p.name, p.p.round(6), p.start.round(6)) for p in panels], *[i.round(6) if isinstance(i, np.ndarray) else i for i in inputs]]) + open(sew.__file__, 'rb').read()).hexdigest(); path = os.path.join(store, key + '.pkl')
    if not os.path.exists(path): pickle.dump(make(), open(path, 'wb'))
    return pickle.load(open(path, 'rb'))


SKIRTED = ('coat', 'blazer', 'skirt', 'dress', 'apron', 'chima', 'robe')
ROUND = ('skirt', 'dress', 'chima')          # closed all around the legs


def ankles(W, names, share=.3):
    """A trouser hem rests on the shoe: it follows the shin and only a little of the foot, so it keeps its shape while the ankle bends."""
    W = W.copy()
    for s in 'LR':
        f = [names.index(f'Foot.{s}'), names.index(f'Toe.{s}')]; W[:, names.index(f'LowerLeg.{s}')] += W[:, f].sum(1) * (1 - share); W[:, f[0]] = W[:, f].sum(1) * share; W[:, f[1]] = 0
    return W


def over_heels(v, shoes, feet, room=.010):
    """Draw a narrow hem out over the back of the shoe, so that no heel comes through it when the foot turns."""
    v = v.copy(); p = np.vstack([p for p, _, _ in shoes])
    for foot in feet:
        side = np.sign(foot[0]); c = foot[[0, 2]]; polar = lambda q: (np.arctan2(q[:, 0] - c[0], c[1] - q[:, 2]), np.hypot(q[:, 0] - c[0], q[:, 2] - c[1]))          # angle 0 points backwards
        a, r = polar(p); k = (p[:, 0] * side > 0) & (abs(a) < 1.9) & (p[:, 1] > .015); bins = np.linspace(-1.8, 1.8, 25); most = np.array([r[k & (abs(a - b) < .15)].max(initial=0) for b in bins])
        a, r = polar(v); i = np.where((v[:, 0] * side > 0) & (abs(a) < 1.7) & (v[:, 1] < .16))[0]; soft = np.clip((1.7 - abs(a[i])) / .5, 0, 1) * np.clip((.16 - v[i, 1]) / .07, 0, 1)
        grow = np.maximum(np.interp(a[i], bins, most) + room - r[i], 0) * soft / np.maximum(r[i], .01); v[i, 0] += (v[i, 0] - c[0]) * grow; v[i, 2] += (v[i, 2] - c[1]) * grow
    return v


def over_toes(v, shoes, feet, room=.010, most=.045):
    """The front of a hem lies on the shoe: where laces or a tongue would come through, the cloth moves forwards over them, down to the height where it ends."""
    v = v.copy(); p = np.vstack([p for p, _, _ in shoes]); turns, ys = np.linspace(-1.9, 1.9, 39), np.arange(.02, .19, .008)
    for foot in feet:
        side = np.sign(foot[0]); c = foot[[0, 2]]; polar = lambda q: (np.arctan2(q[:, 0] - c[0], q[:, 2] - c[1]), np.hypot(q[:, 0] - c[0], q[:, 2] - c[1]))          # angle 0 points forwards
        a, r = polar(p); near = (p[:, 0] * side > 0) & (abs(a[:]) < 2.1); R = np.array([[r[near & (abs(a - t) < .10) & (p[:, 1] > y - .006)].max(initial=0) for t in turns] for y in ys])          # how far the shoe reaches at this height or above
        a, r = polar(v); i = np.where((v[:, 0] * side > 0) & (abs(a) < 1.85) & (v[:, 1] < ys[-1]))[0]; u, w = np.clip((v[i, 1] - ys[0]) / .008, 0, len(ys) - 1.001), (a[i] - turns[0]) / (turns[1] - turns[0]); m, n = u.astype(int), w.astype(int); u, w = u - m, w - n
        reach = (R[m, n] * (1 - w) + R[m, n + 1] * w) * (1 - u) + (R[m + 1, n] * (1 - w) + R[m + 1, n + 1] * w) * u; grow = np.clip(reach + room - r[i], 0, most) * np.clip((1.85 - abs(a[i])) / .5, 0, 1) * (reach > 0) / np.maximum(r[i], .01); v[i, 0] += (v[i, 0] - c[0]) * grow; v[i, 2] += (v[i, 2] - c[1]) * grow
    return v


def yoke(b, v, crotch, room=.001, low=.055, flare=.8):
    """The top of a skirt lies on the hips, so that a sweater hangs over it. It opens only from `low` above the crotch."""
    names = b['rig'].names; body = b['v'][b['W'][:, [names.index(k) for k in ('Hips', 'Body', 'Abdomen', 'Torso', 'Chest', 'UpperLeg.L', 'UpperLeg.R') if k in names]].sum(1) > .5]; v = v.copy()
    c = np.array([0, body[abs(body[:, 1] - crotch - .10) < .02][:, 2].mean()]); turn = np.linspace(-np.pi, np.pi, 73); d = np.stack([np.sin(turn), np.cos(turn)], 1); ys = np.arange(crotch - .02, v[:, 1].max() + .02, .01); R = []
    for y in ys:                                            # support of the outline, as cloth spans hollows, turned back into a radius
        q = body[abs(body[:, 1] - y) < .009][:, [0, 2]] - c
        if len(q) < 20: R.append(R[-1]); continue          # above the waist
        h = (q @ d.T).max(0); R.append((h[None] / np.maximum(np.cos(turn[:, None] - turn[None]), .05)).min(1, where=np.cos(turn[:, None] - turn[None]) > .05, initial=9))
    R = np.maximum.accumulate(np.array(R)[::-1])[::-1]; a = np.arctan2(v[:, 0] - c[0], v[:, 2] - c[1]); r = np.hypot(v[:, 0] - c[0], v[:, 2] - c[1]); i = np.clip((v[:, 1] - ys[0]) / .01, 0, len(ys) - 1.001); j = np.clip((a + np.pi) / (2 * np.pi) * 72, 0, 71.999)
    i0, j0 = i.astype(int), j.astype(int); fi, fj = i - i0, j - j0; most = (R[i0, j0] * (1 - fj) + R[i0, j0 + 1] * fj) * (1 - fi) + (R[i0 + 1, j0] * (1 - fj) + R[i0 + 1, j0 + 1] * fj) * fi
    down = np.maximum(crotch + low - v[:, 1], 0); most = most + room * np.clip((v[:, 1].max() - .080 - v[:, 1]) / .04, .15, 1) + down * flare * down / (down + .06); k = np.minimum(1, most / np.maximum(r, .01)); v[:, 0] = c[0] + (v[:, 0] - c[0]) * k; v[:, 2] = c[1] + (v[:, 2] - c[1]) * k
    return v


def swing(W, names, v, crotch, share=.95, ramp=.30):
    """Cloth that hangs around both legs follows them half way and evenly from left to right, so the hem stays level."""
    W = W.copy(); legs = [[names.index(f'{k}.{s}') for k in ('UpperLeg', 'LowerLeg', 'Foot', 'Toe')] for s in 'LR']; all_ = W[:, legs[0] + legs[1]].sum(1); d = np.clip((crotch + .10 - v[:, 1]) / ramp, 0, 1); k = np.maximum(all_, d) * share
    side = np.clip(v[:, 0] / .18 + .5, 0, 1); side = side * side * (3 - 2 * side); rest = W.copy(); rest[:, legs[0] + legs[1]] = 0; rest[:, names.index('Hips')] += 1e-6; rest /= rest.sum(1, keepdims=True); W = rest * (1 - k)[:, None]
    W[:, legs[0][0]] += k * side; W[:, legs[1][0]] += k * (1 - side)
    return W


def options_support(wear):
    return any(o.get('fine') is not None for _, _, o in wear)


def support(b, v, wide=.016, lift=.003):
    """The chest as it is under underwear: one even, rounded form for the cloth to lie on. The skin itself is not changed."""
    J, W, names = b['J'], b['W'], b['rig'].names; arm = W[:, [i for i, n in enumerate(names) if n[:8] in ('UpperArm', 'LowerArm')]].sum(1); y, t = v[:, 1], b['t']; c = J['UpperArm.L']; go = lambda a, lo, hi: np.clip((a - lo) / (hi - lo), 0, 1)
    k = go(y, c[1] - .24, c[1] - .19) * go(c[1] - y, .015, .065) * go(v[:, 2], c[2] + .02, c[2] + .07) * go(-arm, -.25, 0); near = np.where((k > 0) | (go(y, c[1] - .30, c[1] - .28) * (v[:, 2] > c[2]) * (arm < .3) * (y < c[1] + .03) > 0))[0]
    area = np.zeros(len(v)); np.add.at(area, t.reshape(-1), np.repeat(np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1), 3)); i = np.where(k > 0)[0]; p = v[near]
    w = np.exp(-((v[i][:, None] - p[None]) ** 2).sum(2) / (2 * wide ** 2)) * area[near]; w /= w.sum(1, keepdims=True); x = v.copy(); d = ((w @ p - v[i]) * b['n'][i]).sum(1); x[i, 2] += k[i] * (d + lift * go(-abs(d), -.02, 0)); return x


def dress(b, home, wear, step=.011, shoes=(), store=None):
    """shoes: [(points in the bind pose, triangles, weights)], so that trousers fall on them. wear: [(name, kind, options)] from the skin outwards. Returns the sewn clothes, in both poses."""
    names = b['rig'].names; part = lambda keys: b['W'][:, [i for i, n in enumerate(names) if n[:4] in keys]].sum(1) > .6
    m, at = measure.measure(b); fingers, hand = part(HAND[1:]), part(HAND); whole = b['t'][~fingers[b['t']].any(1)]; palm = hand[whole].any(1)
    v, t, n = b['v'], whole, b['n']; out, worn = {}, []
    if options_support(wear): v = support(b, support(b, support(b, v), .02)); n = garment.normals(v, b['t'])
    for p, f, w in shoes: p = b['rig'].skin(p, w, b['M']); worn.append((p, f, w)); t = np.vstack([t, f + len(v)]); m_ = garment.normals(p, f); n = np.vstack([n, m_]); v = np.vstack([v, p + m_ * .007])          # room for laces and tongue
    for name, kind, options in wear:
        options = dict(options); lay, room = options.pop('fine', None), options.pop('room', .001); look = options.pop('collar_of', kind)
        P, S, X, H = cut.GARMENTS[kind](home, b, m, at, step=step, **options); ps, ss = cut.assemble(P, S, X, step)
        k = np.ones(len(t), bool); k[:len(palm)] = ~palm if kind in ('trousers', 'skirt', 'chima') else True         # hands never catch in trousers, but they carry a cuff
        q = kept(store, lambda: sew.sew(ps, ss, sew.Field(v, t[k], n), hold=H), ps, ss, v, t[k], H); q['n'] = garment.normals(q['v'], q['t']); out[name] = q
        if lay is not None: q = kept(store, lambda: fine.crease(q, sew.Field(v, t[k], n), **lay), [], 'fine 4', open(creases.__file__).read(), q['v'], q['t'], v, t[k], lay, inspect.getsource(fine.settle), inspect.getsource(fine.crease)); out[name] = q
        if kind == 'trousers' and worn: feet = [b['J'][f'Foot.{s}'] for s in 'LR']; q['v'] = over_heels(q['v'], worn, feet); q['v'] = q['v'] if options.get('rib') else over_toes(q['v'], worn, feet); q['n'] = garment.normals(q['v'], q['t'])
        if kind == 'skirt': q['v'] = yoke(b, q['v'], at['crotch'], room); q['n'] = garment.normals(q['v'], q['t'])
        if look in cut.COLLARS:
            both = lambda a, c: np.vstack([a, c]); q = cut.turned_collar(q, sew.Field(both(v, q['v']), both(t[k], q['t'] + len(v)), both(n, q['n'])), (0, at['zc'] - .02), **cut.COLLARS[look]); q['n'] = garment.normals(q['v'], q['t'])
        t = np.vstack([t, q['t'] + len(v)]); v = np.vstack([v, q['v']]); n = np.vstack([n, q['n']])
        q['W'] = follow(b, q['v'], q['t'], q['weld'], sleeves=arms(q))
        if options.get('crop'):                                  # a short leg ends above the knee and never bends with it
            for s in 'LR': k = [names.index(f'{n}.{s}') for n in ('LowerLeg', 'Foot', 'Toe')]; q['W'][:, names.index(f'UpperLeg.{s}')] += q['W'][:, k].sum(1); q['W'][:, k] = 0
        elif kind == 'trousers': q['W'] = ankles(q['W'], names, .3 + .4 * np.clip((b['J']['Foot.L'][2] + .01 - q['v'][:, 2]) / .05, 0, 1))          # behind, the heel lifts the hem
        if kind in SKIRTED: q['W'] = np.where(arms(q)[:, None], q['W'], swing(q['W'], names, q['v'], at['crotch'], ramp=.15 if kind in ('coat', 'blazer', 'robe') else .30))          # a long sleeve does not swing with the skirt beside it
        q['hung'] = q['v']; q['v'] = unpose(b, q['v'], q['W']); q['n'] = garment.normals(q['v'], q['t'])
    return out

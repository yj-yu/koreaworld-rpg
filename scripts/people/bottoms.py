"""Lower body clothes beside plain jeans: cloth that lies on the skin, trouser cuts and skirts.

Patterns come from FreeSewing where one fits (titan for trousers, sandy for skirts); the rest is drawn here.
"""
from types import SimpleNamespace
import numpy as np
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
import garment

HIPS, LEG = ('Hips', 'Abdomen', 'Torso'), ('UpperLeg', 'LowerLeg', 'Foot', 'Toe')


# ---- tights and leggings: a thin layer over the body itself
def halve(v, t, n, W):
    """Four triangles for one, bulging along the normals so that limbs become rounder."""
    e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, inv = np.unique(e, axis=0, return_inverse=True); a, b = u.T; d = v[b] - v[a]
    m = (v[a] + v[b]) / 2 + ((d * n[b]).sum(1, keepdims=True) * n[b] - (d * n[a]).sum(1, keepdims=True) * n[a]) / 8; i = len(v) + inv.reshape(3, -1); x, y, z = i
    return np.vstack([v, m]), np.vstack([np.c_[t[:, 0], x, z], np.c_[x, t[:, 1], y], np.c_[z, y, t[:, 2]], np.c_[x, y, z]]), np.vstack([W, (W[a] + W[b]) / 2])


def cut_at(v, t, W, level, above):
    """Keep what is above (or below) a height, with a clean edge."""
    h = (v[:, 1] - level) * (1 if above else -1); V, T, Q, new = [v], [], [W], {}; count = len(v)
    def mid(a, b):
        nonlocal count
        k = (min(a, b), max(a, b))
        if k not in new: f = h[a] / (h[a] - h[b]); V.append((v[a] + (v[b] - v[a]) * f)[None]); Q.append((W[a] + (W[b] - W[a]) * f)[None]); new[k] = count; count += 1
        return new[k]
    for f in t:
        on = h[f] >= 0
        if on.all(): T.append(f)
        elif on.any():
            k = int(np.argmax(on if on.sum() == 1 else ~on)); a, b, c = f[k], f[(k + 1) % 3], f[(k + 2) % 3]; p, q = mid(a, b), mid(a, c)
            T += [(a, p, q)] if on.sum() == 1 else [(p, b, c), (p, c, q)]
    return tidy(np.vstack(V), np.array(T), np.vstack(Q))


def tidy(v, t, W):
    k, inv = np.unique(t, return_inverse=True); return v[k], inv.reshape(-1, 3), W[k]


def even(v, t, rounds, w=1.):
    """Smooth without shrinking. w: how much each point takes part."""
    n = len(v); e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; c = np.asarray(A.sum(1)).ravel()[:, None]
    s, m = np.unique(np.sort(e, 1), axis=0, return_counts=True); rim = np.zeros(n, bool); rim[np.unique(s[m == 1])] = True; w = np.where(rim, 0, w)[:, None] if np.ndim(w) == 0 else np.where(rim, 0, w)[:, None]
    for _ in range(rounds):
        for k in (.5, -.52): v = v + w * k * (A @ v / c - v)
    return v


def second_skin(F, waist=.10, ankle=.085, thick=.0016, rounds=6):
    """Leggings (or tights with ankle=None, which run over the foot). waist: metres above the hip joint."""
    names, P = F.rig.names, F.rig.P; top = P['UpperLeg.L'][1] + waist; W = F.bw; k = W[:, [i for i, n in enumerate(names) if n.split('.')[0] in LEG + HIPS]].sum(1) > .5
    t = F.bt[k[F.bt].all(1) & (F.bv[F.bt][:, :, 1].min(1) < top)]; v, t, w = tidy(F.bv, t, W); n = garment.normals(v, t); v, t, w = halve(v, t, n, w); v, t, w = cut_at(v, t, w, top, False)
    if ankle: v, t, w = cut_at(v, t, w, ankle, True)
    cleft = np.exp(-(v[:, 0] / .035) ** 2) * (v[:, 1] > P['UpperLeg.L'][1] - .12); s = even(v, t, 40, cleft); n = garment.normals(s, t); s = even(s, t, rounds, .6) + n * thick
    d, i = cKDTree(F.bv).query(s, 1); low = ((s - F.bv[i]) * F.bn[i]).sum(1); s += F.bn[i] * np.where(d < .02, np.maximum(thick * .8 - low, 0), 0)[:, None]; q = unroll(s, t, w, names, P); q['hide'] = None if ankle else F.bv[:, 1] < .06
    return q


def unroll(v, t, W, names, P):
    """Lay both halves flat around the axis of their leg. The left half gives the layout, the right one shares it."""
    x = v[t].mean(1)[:, 0]; V, T, F, Q, C = [], [], [], [], []; base = 0
    for g in (1, -1):
        f = t[x * g > 0]; k, i = np.unique(f, return_inverse=True); i = i.reshape(-1, 3); p = v[k] * [g, 1, 1]
        cx = np.interp(p[:, 1], [P['Foot.L'][1], P['LowerLeg.L'][1], P['UpperLeg.L'][1]], [P[j + '.L'][0] for j in ('Foot', 'LowerLeg', 'UpperLeg')]); cz = np.interp(p[:, 1], [P['Foot.L'][1], P['LowerLeg.L'][1], P['UpperLeg.L'][1]], [P[j + '.L'][2] for j in ('Foot', 'LowerLeg', 'UpperLeg')])
        a = np.arctan2(p[:, 2] - cz, p[:, 0] - cx); c = a[i]; wrap = np.ptp(c, 1) > np.pi; c = np.where(wrap[:, None] & (c < 0), c + 2 * np.pi, c)         # the cut runs along the inside of the leg
        key = np.c_[i.reshape(-1), np.round(c.reshape(-1), 4) > np.pi]; u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); j = i.reshape(-1)[first]; V.append(v[k][j]); Q.append(W[k][j]); F.append(np.c_[c.reshape(-1)[first] * .07, p[j, 1]]); T.append(inv.reshape(-1, 3) + base); base += len(j)
    v = np.vstack(V); at = dict(L=0, R=len(V[0])); panels = {k: SimpleNamespace(p=f, rim=0, edge={}) for k, f in zip('LR', F)}
    return dict(v=v, t=np.vstack(T), flat=np.vstack(F), W=np.vstack(Q), at=at, panels=panels, weld=np.unique(v.round(6), axis=0, return_inverse=True)[1].reshape(-1), hung=v)


# ---- trousers
def below(q, y):
    """Shorten a trouser half: the hem moves up to height y of the pattern."""
    import cut
    L = []
    for (a, b), p in q.lines:
        if {a, b} == {'floorIn', 'floorOut'}: L.append(((a, b), None)); continue
        if 'floor' in a + b:
            k = p[:, 1] > y; i = np.where(k)[0]; j = (i[-1], i[-1] + 1) if 'floor' in b else (i[0], i[0] - 1); f = (p[j[0], 1] - y) / (p[j[0], 1] - p[j[1], 1]); end = p[j[0]] + (p[j[1]] - p[j[0]]) * f; p = np.vstack([p[k], end]) if 'floor' in b else np.vstack([end, p[k]])
        L.append(((a, b), p))
    at = {c: e for (a, b), p in L if p is not None for c, e in ((a, p[0]), (b, p[-1]))}
    return cut.Piece(lines=[((a, b), np.array([at[a], at[b]]) if p is None else p) for (a, b), p in L])


def trousers(home, b, m, at, step=.011, crop=0., rib=0., grip=.62, bib=0., **options):
    """cut.trousers, with a hem `crop` metres above the usual one (shorts) or a ribbed cuff of height `rib` (joggers).
    grip: how much shorter the rib is than the hem it is sewn to. bib: height of the front of dungarees."""
    import cut, tops_more
    P, S, X, H = cut.trousers(home, b, m, at, step=step, **options)
    if crop:
        for k in ('FL', 'FR', 'BL', 'BR'): P[k] = below(P[k], P[k].corner('floorOut')[1] + crop)
    if rib:
        for s in 'LR': cut.strip(P, S, X, step, [('F' + s, 'floorIn', 'floorOut'), ('B' + s, 'floorOut', 'floorIn')], 'ankle' + s, rib, grip, False)
    if bib:
        y = at['waist']; H = H + [tops_more.on_band(P, S, X, bib, .32, .235, ('band0', 'a'), ('band3', 'b'), 'bib', at['zc'] + .17, y, step), tops_more.on_band(P, S, X, bib * .75, .26, .10, ('band1', 'b'), ('band2', 'a'), 'bibB', at['zc'] - .17, y, step)]
    return P, S, X, H


# ---- skirts
def dress(home, b, m, at, step=.011, length=.62, flare=.10, sleeves=1., neck=None, **options):
    """A knitted dress: the long body of sven, a little wider from the hips down. length: from the waist to the hem.
    sleeves: share of the sleeve that stays, 0 takes it off. neck: options for tops.neckline."""
    import cut, tops, tops_more
    o = dict(rib=.035, collar=.030, cuff=.050, snug=(.97, .88, 1.05), lengthBonus=0, shoulderEase=.01); o.update(options); draft = cut.draft
    def longer(*a):
        D = draft(*a)
        for k in ('front', 'back'):
            low = max(p[:, 1].max() for _, p in ((n, np.array(p)) for n, p in D[k])); waist = at['hps'][1] - at['waist']; add = waist + length - o['rib'] - low; start = min(waist + .10, low - .12); f = lambda p: np.c_[p[:, 0] * (1 + flare * np.clip((p[:, 1] - start) / (low - start), 0, 1)), p[:, 1] + add * np.clip((p[:, 1] - start) / (low - start), 0, 1)]
            D[k] = [[n, f(np.array(p)).tolist()] for n, p in D[k]]
        if neck: tops.neckline(D, **neck)
        if not sleeves: tops_more.armholes(D, .026, .012)
        elif sleeves < 1: tops_more.short_sleeve(D, sleeves)
        return D
    cut.draft = longer
    try: r = cut.sweater(home, b, m, at, step=step, **o); return r if sleeves else tops_more.bare(r, step, .010)
    finally: cut.draft = draft


def ring_of(p):
    """Radius and centre of a circle through a curved line."""
    c = np.linalg.lstsq(np.c_[2 * p, np.ones(len(p))], (p ** 2).sum(1), rcond=None)[0]; return np.sqrt(c[2] + c[0] ** 2 + c[1] ** 2), c[:2]


def sector(D, length):
    """Half of a flared skirt as sandy drafts it (a sector of a ring, printed as half a panel), laid upright with the waist line at the top."""
    import cut
    names = [n for n, _ in D['skirt']]; at = lambda k: next(i for i, n in enumerate(names) if k in n); w = np.vstack([p for _, p in D['skirt'][at('in2'):at('in2Flipped') + 1]]); r, _ = ring_of(w); t = np.linspace(-1, 1, 60) * cut.length(w) / r; arc = lambda k: np.c_[k * np.sin(t), r - k * np.cos(t)]; top, low = arc(r), arc(r + length)
    return cut.Piece(lines=[(('waistR', 'waistL'), top), (('waistL', 'hemL'), np.array([top[-1], low[-1]])), (('hemL', 'hemR'), low[::-1]), (('hemR', 'waistR'), np.array([low[0], top[0]]))])


DARTS = ['dart2End', 'dart2Middle', 'dart2Start', 'dart1End', 'dart1Middle', 'dart1Start']


def straight(steps, length, flare):
    """Half of a straight skirt as penelope drafts it, without the vent, a little wider towards the hem, opened at the fold."""
    import cut
    steps = [(n, p) for n, p in steps if not {'lVent', 'vTop', 'vLeg', 'vHem'} & set(n)]; q = cut.Piece(steps, ['lWaist', 'lHem', 'rHem', 'rWaist'] + DARTS); hem = q.corner('rHem')[1]
    q.lines = [(k, np.c_[p[:, 0] * (1 + flare * np.clip((-.20 - p[:, 1]) / (-.20 - hem), 0, 1)), np.where(p[:, 1] < -.30, -.30 + (p[:, 1] + .30) * (length - .30) / (-hem - .30), p[:, 1])]) for k, p in q.lines]
    return q.unfold('lWaist', 'lHem')


def skirt(home, b, m, at, step=.011, shape='flared', length=.72, band=.032, ratio=.24, flare=.07, **options):
    """A skirt of two panels with a waistband. shape: 'flared' (sandy) or 'straight' (penelope, with darts)."""
    import cut
    P, S, X = {}, [], {}; top = at['waist'] - band; z = dict(front=.17, back=-.17)
    if shape == 'flared':
        D = cut.draft(home, 'sandy', m, dict(panels=2, circleRatio=ratio, **options))
        for k in z: P[k] = sector(D, length)
        S += [(('front', f'waist{s}', f'hem{s}'), ('back', f'waist{s}', f'hem{s}')) for s in 'LR']; ring = [('front', 'waistR', 'waistL'), ('back', 'waistL', 'waistR')]
    else:
        D = cut.draft(home, 'penelope', m, options); ring = []
        for k in z:
            P[k] = q = straight(D[k], length, flare)
            for e in ('', "'"): S += [((k, f'dart{i}Start' + e, f'dart{i}Middle' + e), (k, f'dart{i}End' + e, f'dart{i}Middle' + e)) for i in (1, 2)]
        S += [(('front', 'rWaist' + e, 'rHem' + e), ('back', 'rWaist' + e, 'rHem' + e)) for e in ('', "'")]
        half = [('lWaist', 'dart1Start'), ('dart1End', 'dart2Start'), ('dart2End', 'rWaist')]; go = [(a, b, '') for a, b in half]; back = [(b, a, "'") for a, b in half[::-1]]; n = lambda k, e: k if k == 'lWaist' else k + e
        ring = [('front', n(a, e), n(c, e)) for a, c, e in go] + [('back', n(c, ''), n(a, '')) for a, c, _ in go[::-1]] + [('back', n(a, "'"), n(c, "'")) for a, c, _ in go] + [('front', n(a, e), n(c, e)) for a, c, e in back]
    for k in z: X[k] = cut.flat(0, top, at['zc'] + z[k])
    cut.strip(P, S, X, step, ring, 'band', band, .985, True)
    return P, S, X, [(f'band{i}', 'c>d', .25) for i in range(len(ring))]


def hang(q, F, thick=.012):
    """Weights of a skirt on the four helper bones after the real ones (front left, front right, back left, back right), and
    how far (radians) a thigh may lean before it reaches the cloth. A helper leans with its thigh, so cloth down to the knee
    moves fully and cloth further down hangs from there. thick: what else is worn on the thigh."""
    names, P = F.rig.names, F.rig.P; legs = [names.index(f'{k}.{s}') for k in LEG for s in 'LR']; v = q['v']; W = np.hstack([q['W'], np.zeros((len(v), 4))]); k = np.minimum(1, W[:, legs].sum(1) / .95); W[:, legs] = 0; W[:, names.index('Hips')] += 1e-9
    W *= ((1 - k) / W.sum(1))[:, None]; hip, knee = P['UpperLeg.L'][1], P['LowerLeg.L'][1]; down = np.maximum(hip - v[:, 1], .01); ys = np.arange(v[:, 1].min(), v[:, 1].max() + .02, .02)
    low = k > .05; ys = ys[ys < v[low, 1].max()]; lo, hi = (np.interp(v[:, 1], ys, [f(v[low & (abs(v[:, 1] - y) < .022), 2]) for y in ys]) for f in (np.min, np.max)); z = (((v[:, 2] - lo) / np.maximum(hi - lo, .05) - .06) / .66).clip(0, 1); z = z * z * (3 - 2 * z)          # the sides belong mostly to the front, or the leading thigh comes through them
    reach = np.minimum(1, (hip - knee) / down); W[:, names.index('Hips')] += k * (1 - reach); k = k * reach; wide = np.interp(v[:, 1], ys, [2 * abs(v[low & (abs(v[:, 1] - y) < .022), 0]).max() for y in ys]); wide = .22 + np.maximum(wide * .95 - .22, 0) * z; x = np.clip(v[:, 0] / wide + .5, 0, 1)          # in front left passes into right over the whole width, or the middle folds over itself; behind, each calf needs its own half
    x = x * x * (3 - 2 * x)
    for i, share in enumerate((z * x, z * (1 - x), (1 - z) * x, (1 - z) * (1 - x))): W[:, len(names) + i] = k * share
    level = max(knee + .06, np.quantile(v[:, 1], .02) + .02); legs_ = F.bv[F.bw[:, legs].sum(1) > .3]; room = [1.2]
    for y in np.arange(level, hip - .09, .02):                      # the closest the cloth comes in front of each thigh, at any height
        for x in (-.13, -.10, -.07, .07, .10, .13):
            a = v[(abs(v[:, 1] - y) < .02) & (abs(v[:, 0] - x) < .02) & (z > .6), 2]; b = legs_[(abs(legs_[:, 1] - y) < .02) & (abs(legs_[:, 0] - x) < .02), 2]
            if len(a) and len(b): room.append(np.arctan((np.quantile(a, .25) - b.max() - thick) / (hip - y)))
    return W, max(0., float(min(room)))

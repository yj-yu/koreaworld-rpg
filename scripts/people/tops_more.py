"""Work, school and summer clothes: short sleeves, sleeveless tops, light jackets, bibs, aprons and straps.

They start from the blocks in tops.py. Straps and ties are ribbons laid over the draped garment, so they always lie on it.
"""
import numpy as np
import cut
import sew
import tops
from scipy.spatial import cKDTree
from cut import Piece, box, strip
from tops import coarse, ease


def short_sleeve(D, share):
    """Cut the sleeve off at `share` of its length."""
    s = D['sleeve']; low = max(q[1] for _, p in s for q in p); w = max(abs(q[0]) for n, p in s for q in p if 'bicepsRight' in n)
    for n, p in s:
        for q in p:
            if q[1] > low * share: q[:] = [np.clip(q[0] / w, -1, 1) * w * .95, low * share]
        if 'wristRight' in n or 'wristLeft' in n: p[-1] = [np.sign(p[-1][0]) * w * .95, low * share]
    return D


def shirt_short(home, b, m, at, step=.011, share=.36, tail=.02, **options):
    """Button shirt with short sleeves."""
    o = dict(split=True, rib=0, cuff=0, collar=0, snug=(1, 1, 1), chestEase=.21, hipsEase=.20, waistEase=.34, bicepsEase=.34, lengthBonus=.18, collarEase=.05); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, design=lambda h, m, o: short_sleeve(tops.hem(tops.dense(tops.simon(h, m, o)), tail), share), **o), .0135)


def armholes(D, inn=.022, down=.022):
    """A sleeveless armhole is cut lower and further in."""
    for k in ('front', 'back'):
        s = D[k]; i = next(i for i, (n, _) in enumerate(s) if 'armhole' in n); e = s[i][1][-1]; j = [i for i, (n, _) in enumerate(s) if 'shoulder' in n][0]; g = np.sign(e[0]); y0, y1 = s[j][1][-1][1], e[1]
        for n, p in s[i:j]:
            for q in p: t = ease(q[1], y0, y1) if n != s[i][0] or q is p[-1] else 0.; q[0] -= g * inn * t; q[1] += down * t
        s[j][1][-1][0] -= g * inn * .6
        if j > i + 1: s[j - 1][1][-1][0] = s[j][1][-1][0] if s[j - 1][1][-1] == s[j][1][-1] else s[j - 1][1][-1][0]
    return D


def bare(r, step, band=0., ratio=.92):
    """Take the sleeves off a cut garment. band: height of the strip that binds each armhole."""
    P, S, X, H = r; arm = lambda n: n.startswith('sleeve') or n in ('cuffL', 'cuffR'); keep = X.get('step')
    P, S, X = {n: p for n, p in P.items() if not arm(n)}, [s for s in S if not arm(s[0][0]) and not arm(s[1][0])], {n: x for n, x in X.items() if not arm(n)}
    if band:
        for side, q in (('L', ''), ('R', "'")):
            f, e = ('front' + side, '') if 'frontL' in P else ('front', q); strip(P, S, X, step, [(f, 'armhole' + e, 'shoulder' + e), ('back', 'shoulder' + q, 'armhole' + q)], 'cuff' + side, band, ratio, True)
    if keep: X['step'] = keep
    return P, S, X, H


def tank(home, b, m, at, step=.011, v=None, depth=.055, wide=.030, inn=.030, down=.020, band=.012, **options):
    """Sleeveless top: a knitted tank, or with v= a knitted school vest."""
    o = dict(rib=0, cuff=0, collar=.014, snug=(1, .90, 1), chestEase=.12, hipsEase=.16, shoulderEase=-.02, lengthBonus=.22); o.update(options)
    return coarse(bare(cut.sweater(home, b, m, at, .0130, design=lambda h, m, o: tops.neckline(armholes(tops.sven(h, m, o), inn, down), depth, wide, depth * .5, v), **o), .0130, band), .0130)


def work_vest(home, b, m, at, step=.011, v=.24, **options):
    """Light safety vest, worn over a shirt or a jacket. It closes in front and has open armholes."""
    o = dict(split=True, rib=0, cuff=0, collar=0, chestEase=.30, hipsEase=.34, shoulderEase=.0, lengthBonus=.27); o.update(options)
    return coarse(bare(cut.sweater(home, b, m, at, .0140, design=lambda h, m, o: tops.neckline(armholes(tops.sven(h, m, o), .012, .050), wide=.012, back=.008, v=v), **o), .0140), .0140)


def jacket(home, b, m, at, step=.011, **options):
    """Short jacket with a zip and a small standing collar: leather, track and wind jackets differ in their bands and widths."""
    o = dict(split=True, rib=.0, cuff=.0, collar=.050, snug=(.9, .96, 1.2), chestEase=.22, hipsEase=.18, bicepsEase=.36, shoulderEase=.02, lengthBonus=.14, cuffEase=.55, sleeveLengthBonus=.03); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, **o), .0135)


def scrubs(home, b, m, at, step=.011, v=.125, share=.40, **options):
    """Loose hospital top with a V neck and short sleeves."""
    o = dict(rib=0, cuff=0, collar=0, chestEase=.26, hipsEase=.28, bicepsEase=.44, shoulderEase=.03, lengthBonus=.26); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, design=lambda h, m, o: short_sleeve(tops.neckline(tops.sven(h, m, o), v=v, wide=.008), share), **o), .0135)


# ---- bibs and aprons

def on_band(P, S, X, high, low_w, top_w, left, right, name, z, at_y, step):
    """A bib on top of a waistband. left, right: (band piece, corner in the middle) of its two halves."""
    w = low_w / 2; t = top_w / 2; c = np.array
    for k, mid in (left, right):
        x0 = P[k].corner(mid)[0]; lines = []; w0 = min(w, abs(2 * x0) * .92)
        for e, p in P[k].lines:                     # the top edge of the band gets a corner where the bib ends
            if set(e) == {'a', 'b'}: mark = np.array([x0 - np.sign(x0) * w0, p[0][1]]); lines += [((e[0], 'bib'), np.array([p[0], mark])), (('bib', e[1]), np.array([mark, p[-1]]))]
            else: lines.append((e, p))
        P[k] = Piece(lines=lines)
    P[name] = Piece(lines=[(('m', 'lowL'), c([[0, 0], [w, 0]])), (('lowL', 'topL'), sew.curve([[w, 0], [t + (w - t) * .35, high * .45], [t, high]], 14)), (('topL', 'topR'), c([[t, high], [-t, high]])), (('topR', 'lowR'), sew.curve([[-t, high], [-t - (w - t) * .35, high * .45], [-w, 0]], 14)), (('lowR', 'm'), c([[-w, 0], [0, 0]]))])
    X[name] = cut.flat(0, at_y, z); S += [((name, 'm', 'lowL'), (left[0], left[1], 'bib')), ((name, 'm', 'lowR'), (right[0], right[1], 'bib'))]
    return (name, 'topL>topR', .30)


def ribbon(q, field, name, points, wide, gap=.004, side=None, rounds=60, step=.012):
    """A strap through `points`, pulled taut over whatever lies below it. Added as a panel of cloth.
    side: the direction of its width, for a ribbon that stands free and folds back over itself."""
    p = np.asarray(points, float); n = max(6, int(tops.along(p)[-1] / step)); x = tops.spline(p, n); keep = np.zeros(n, bool); keep[[0, -1]] = True
    for _ in range(rounds):
        y = x.copy(); y[1:-1] = (x[:-2] + x[2:]) / 2; x = np.where(keep[:, None], x, y); x = np.where(keep[:, None], x, tops.lift(x.copy(), field, gap)) if side is None else x
    d = field.d.astype(float); t = sew.unit(np.gradient(x, axis=0)); up = np.array([sew.sample(d, field.lo, field.h, *k)[1:] for k in x]) if side is None else np.cross(np.broadcast_to(side, t.shape), t); up *= 1 if side is None or up[0, 2] > 0 else -1
    for _ in range(14): up[1:-1] = up[1:-1] * .5 + (up[:-2] + up[2:]) * .25
    up = sew.unit(up - t * (up * t).sum(1, keepdims=True)); across = np.cross(t, up); u = np.array([-1, -.5, 0, .5, 1]) * wide / 2; X = x[:, None] + across[:, None] * u[None, :, None]; X = tops.lift(X, field, gap) if side is None else X; X = np.concatenate([X[:, :1] - up[:, None] * .0022, X, X[:, -1:] - up[:, None] * .0022], 1)
    s = tops.along(x); f = np.r_[u[0] - .002, u, u[-1] + .002]; G = tops.Grid(name, np.stack([np.repeat(f[None], n, 0), np.repeat(s[:, None], 7, 1)], -1)); y = X.reshape(-1, 3)[G.order]; g = np.cross(y[G.t[:, 1]] - y[G.t[:, 0]], y[G.t[:, 2]] - y[G.t[:, 0]]); o = np.zeros((n * 7, 3)); o[G.j] = up[:, None]
    if (g * o[G.t[:, 0]]).sum() < 0: G.t = G.t[:, ::-1]
    return tops.join(q, G, X)


def corner(q, panel, name):
    """Where a named corner of a panel ended up after draping."""
    P = q['panels'][panel]; k = next(e for e in P.edge if name in e.split('>')); return q['v'][q['at'][panel] + P.edge[k][0 if k.split('>')[0] == name else -1]]


def lay_bib(q, name, field, centre, gap=.014):
    """The straps pull the top of a bib against the chest: move it back until it lies there, more the higher up."""
    P = q['panels'][name]; i = q['at'][name]; k = np.arange(i, i + len(P.p)); high = P.p[:, 1].max(); d = field.d.astype(float); way = -np.sign(q['v'][k, 2].mean() - centre); go = np.zeros(len(k))
    for j, x in enumerate(q['v'][k]):
        for m in np.arange(0, .16, .003):
            if sew.sample(d, field.lo, field.h, *(x + [0, 0, way * (m + .003)]))[0] < gap: break
        go[j] = m
    near = cKDTree(P.p).query(P.p, 40)[1]
    for _ in range(6): go = go[near].mean(1)
    q['v'][k, 2] += way * go * ease(P.p[:, 1], 0, high * .75); q['v'][k] = tops.lift(q['v'][k], field, gap * .7)


def flat_bib(q, field, sewn, gap=.012):
    """The bib of an apron is canvas: one even curve from side to side, clear of the shirt, still sewn to the waistband."""
    P = q['panels']['bib'].p; i = q['at']['bib']; k = np.arange(i, i + len(P)); x, y = P[:, 0] / .15, P[:, 1] / P[:, 1].max(); d = field.d.astype(float)
    B = np.stack([x ** a * y ** b for a in (0, 1, 2) for b in range(3)], 1); v = B @ np.linalg.lstsq(B, q['v'][k], rcond=None)[0]
    for _ in range(3):                                         # forward where it is too close, as evenly as the curve itself
        need = np.array([max(gap - sew.sample(d, field.lo, field.h, *p)[0], 0) for p in v]); v[:, 2] += np.maximum(B @ np.linalg.lstsq(B, need, rcond=None)[0], 0)
    on = ease(P[:, 1], .002, .05)[:, None]; q['v'][k] = sewn[k] * (1 - on) + v * on


def straps(q, field, centre, wide=.034, gap=.004, **k):
    """Shoulder straps of dungarees, or the neck loop of an apron, from the back over the shoulder to the bib."""
    if 'bib' not in q['panels']: return q
    d = field.d.astype(float); far = lambda p, way: next(np.asarray(p) + np.asarray(way) * k for k in np.arange(0, .6, .004) if sew.sample(d, field.lo, field.h, *(np.asarray(p) + np.asarray(way) * k))[0] > gap)          # out of the body
    sewn = q['v'].copy()
    for n in ('bib', 'bibB'): n in q['panels'] and lay_bib(q, n, field, centre)
    if 'bibB' in q['panels']:                                  # room for a shirt from the seat upwards
        y = q['v'][q['at']['band0']:][:len(q['panels']['band0'].p), 1].min(); g = q['weld']; c = np.bincount(g); room = .022 * ease(q['v'][:, 1], y - .11, y); gap = .022; x = tops.lift(q['v'].copy(), field, room); m = np.stack([np.bincount(g, (x - q['v'])[:, i]) / c for i in range(3)], 1); e = g[np.vstack([q['t'][:, [0, 1]], q['t'][:, [1, 2]], q['t'][:, [2, 0]]])]; e = np.vstack([e, e[:, ::-1]]); near = np.maximum(np.bincount(e[:, 0], minlength=len(c)), 1)
        for _ in range(12): m = m * .3 + .7 * np.stack([np.bincount(e[:, 0], m[e[:, 1], i], len(c)) / near for i in range(3)], 1)          # an even swell, no dents
        m = m[g]
        q['v'] = q['v'] + m
        for n in ('bib', 'bibB'):                              # stiff cloth: flat between its edges
            P = q['panels'][n].p; i = q['at'][n]; k = np.arange(i, i + len(P)); near = cKDTree(P).query(P, 30)[1]; hull = np.minimum(P[:, 1], P[:, 1].max() - P[:, 1]); hold = ease(np.minimum(hull, .5 * np.interp(P[:, 1], [0, P[:, 1].max()], [np.ptp(P[P[:, 1] < .02, 0]), np.ptp(P[P[:, 1] > P[:, 1].max() - .02, 0])]) - abs(P[:, 0])), -.002, .022)[:, None]; x = q['v'][k]; y = x.copy()
            for _ in range(10): y = y * (1 - hold) + y[near].mean(1) * hold
            q['v'][k] = y
    else: flat_bib(q, field, sewn)
    a, b = corner(q, 'bib', 'topL'), corner(q, 'bib', 'topR')
    if 'bibB' not in q['panels']:                              # one loop around the neck
        top = far([.066, a[1] + .02, centre], [0, 1., 0])[1]; back = far([0, top - .012, centre], [0, 0, -1.])
        way = [a + [-.012, -.014, .007], far([.070, (a[1] + top) / 2, centre], [0, .3, 1.]), [.066, top + .004, centre], [.040, top + .004, back[2] + .012], back, [-.040, top + .004, back[2] + .012], [-.066, top + .004, centre], far([-.070, (a[1] + top) / 2, centre], [0, .3, 1.]), b + [.012, -.014, .007]]
        ribbon(q, field, 'strapL', way, .022); return q
    for s, g, a in (('L', 1, a), ('R', -1, b)):
        e = corner(q, 'bibB', 'top' + s); room = .017; top = far([g * .080, a[1] + .02, centre], [0, 1., 0]) + [0, room, 0]
        front = far([g * .084, a[1] + (top[1] - a[1]) * .6, centre], [0, .2, 1.]) + [0, 0, room]; back = far([g * .070, a[1] + (top[1] - a[1]) * .4, centre], [0, .2, -1.]) - [0, 0, room]; front[2] = min(front[2], a[2] + .004)
        ribbon(q, field, 'strap' + s, [a + [-g * .017, -.034, .010], a + [-g * .017, -.004, .010], front, top, back, e + [-g * .012, -.004, -.008], e + [-g * .012, -.030, -.008]], wide, gap=room, rounds=12)
    return q


def apron(home, b, m, at, step=.0135, length=.50, bib=.27, side=.30, **options):
    """Apron: a bib and a skirt on one waist tie that runs around the back."""
    P, S, X = {}, [], {}; w = m['waist'] / 1000 + .11; front = side; back = w / 2 - front; y = at['waist'] - .02; R = w / 6.283; zc = at['zc']; h = .030
    def wrap(p): a = p[:, 0] / R; return np.c_[np.sin(a) * R * 1.12, y + p[:, 1], zc + np.cos(a) * R * .95]
    a, c = np.array([[0., 0], [front, 0]]), front
    for k, x0, x1 in (('band0', 0, front), ('band1', front, w / 2), ('band2', -w / 2, -front), ('band3', -front, 0)):
        L = x1 - x0; P[k] = box(L, h); X[k] = (lambda x0, x1: lambda p: wrap(p + [(x0 + x1) / 2, 0]))(x0, x1)
    S += [((f'band{i}', 'b', 'c'), (f'band{j}', 'a', 'd')) for i, j in ((0, 1), (1, 2), (2, 3), (3, 0))]
    P['skirt'] = Piece(lines=[(('m', 'wl'), a), (('wl', 'hl'), np.array([[c, 0], [c + .035, -length + .05]])), (('hl', 'hr'), sew.curve([[c + .035, -length + .05], [c - .02, -length], [0, -length], [-c + .02, -length], [-c - .035, -length + .05]], 40)), (('hr', 'wr'), np.array([[-c - .035, -length + .05], [-c, 0]])), (('wr', 'm'), np.array([[-c, 0], [0., 0]]))])
    X['skirt'] = lambda p: wrap(p) * [1, 1, 1] + np.c_[np.sin(p[:, 0] / R) * .06, np.zeros(len(p)), np.cos(p[:, 0] / R) * .08] * np.clip(-p[:, 1:2] / .2, 0, 1); S += [(('skirt', 'm', 'wl'), ('band0', 'd', 'c')), (('skirt', 'wr', 'm'), ('band3', 'd', 'c'))]
    hold = [(f'band{i}', 'c>d', .25) for i in range(4)] + [on_band(P, S, X, bib, .40, .24, ('band0', 'a'), ('band3', 'b'), 'bib', zc + R + .06, y + h, step)]
    X['bib'] = lambda p: np.c_[p[:, 0], y + h + p[:, 1], np.full(len(p), zc + .17)]
    return coarse((P, S, X, hold), step)


def zip_hoodie(home, b, m, at, step=.011, **options):
    """Hooded sweat or wind jacket that opens in front."""
    o = dict(split=True, rib=.055, cuff=.055, collar=0, snug=(.88, 1, 1.2), chestEase=.28, hipsEase=.27, bicepsEase=.42, cuffEase=.55, shoulderEase=.03, lengthBonus=.12, sleeveLengthBonus=-.02); o.update(options)
    return coarse(cut.sweater(home, b, m, at, .0135, design=lambda h, m, o: tops.neckline(tops.sven(h, m, o), .012, .006), **o), .0135)


cut.GARMENTS.update({'zip-hoodie': zip_hoodie, 'shirt-short': shirt_short, 'tank': tank, 'work-vest': work_vest, 'jacket': jacket, 'scrubs': scrubs, 'apron': apron})
cut.COLLARS.update({'zip-hoodie': dict(build=tops.hood, chain=tops.NECK), 'shirt-short': dict(build=tops.turndown), 'trousers': dict(build=straps), 'apron': dict(build=straps)})

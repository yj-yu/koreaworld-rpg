"""Hanbok for everyday and festive wear: short jacket (jeogori), full skirt (chima), wide trousers (baji) and long coat (durumagi).

Own cuts after the general shape of the modern garments: straight body, sleeves with a curved lower edge, a white band on the
collar and two ribbons tied on the chest. Widths and lengths are estimates.
"""
import numpy as np
import cut
import sew
import tops
import tops_more
from cut import Piece


def sleeve(D, wide, wrist, longer=.0):
    """Wide sleeve whose lower edge hangs in a soft curve: narrow at the wrist and at the armhole, full in between."""
    s = D['sleeve']; low = max(q[1] for _, p in s for q in p); w = max(abs(q[0]) for n, p in s for q in p if 'bicepsRight' in n); y0 = next(p[-1][1] for n, p in s if 'bicepsRight' in n); out = []
    for n, p in s:
        k = [c for c in ('wristRight', 'wristLeft') if c in n]
        if k: p[-1] = [np.sign(p[-1][0]) * wrist, low + longer]
        out.append([n, p])
    r = []                                          # points along both long sides
    for i, (n, p) in enumerate(out):
        a = out[i - 1][1][-1]
        if ('wristLeft' in n or 'bicepsRight' in n or 'bicepsLeft' in n or 'wristRight' in n) and abs(p[-1][1] - a[1]) > .5 * (low - y0) and len(p) == 1:
            b = p[0]; t = np.linspace(0, 1, 16)[1:]; y = a[1] + (b[1] - a[1]) * t; x = a[0] + (b[0] - a[0]) * t; f = np.clip((y - y0) / (low - y0), 0, 1); x = x + np.sign(x) * wide * np.sin(f ** .85 * np.pi) ** 1.1; r.append([n, np.c_[x, y].tolist()])
        else: r.append([n, p])
    D['sleeve'] = r; return D


def jeogori(home, b, m, at, step=.011, v=.150, sleeves=(.035, .105), longer=0., flare=0., **options):
    """Jacket that closes in front with a V and a banded collar. longer, flare: turn it into a long coat."""
    o = dict(split=True, rib=0, cuff=0, collar=.036, snug=(1, .99, 1), chestEase=.17, hipsEase=.18, bicepsEase=.42, shoulderEase=.03, lengthBonus=-.12, cuffEase=.5, sleeveLengthBonus=.0); o.update(options)
    def draft(h, m, o):
        D = tops.neckline(tops.sven(h, m, o), wide=.010, back=.004, v=v)
        if longer: D = tops.lengthen(D, longer, flare)
        return sleeve(D, *sleeves)
    return tops.coarse(cut.sweater(home, b, m, at, .0145, design=draft, **o), .0145)


def bow(q, field, centre, long=.46, wide=.040):
    """The two ribbons (goreum): one loop to the side and two long tails, lying on jacket and skirt."""
    P = q['panels']['frontL']; e = next(P.edge[k] for k in P.edge if set(k.split('>')) == {'cfNeck', 'cfHem'}); f = q['v'][q['at']['frontL'] + e]; k = f[np.argmax(f[:, 1])] + [.012, -.012, 0]; d = field.d.astype(float)
    def on(x, y):                                   # the first free point in front of the clothes
        for z in np.arange(k[2] + .16, k[2] - .20, -.003):
            if sew.sample(d, field.lo, field.h, x, y, z)[0] < .006: return np.array([x, y, z + .004])
        return np.array([x, y, k[2]])
    tops_more.ribbon(q, field, 'tailL', [k + [0, 0, .010], on(k[0] + .012, k[1] - .10), on(k[0] + .022, k[1] - long * .5), on(k[0] + .026, k[1] - long)], wide, rounds=4)
    tops_more.ribbon(q, field, 'tailR', [k + [0, 0, .012], on(k[0] - .020, k[1] - .10), on(k[0] - .032, k[1] - long * .46), on(k[0] - .036, k[1] - long * .90)], wide, rounds=4)
    g = [on(k[0] + a, k[1] - .010)[2] for a in (.035, .075, .112)]          # folded: out in front, back behind
    way = [[-.010, .001, k[2] + .012], [.030, .002, max(g[0], k[2]) + .015], [.075, -.006, g[1] + .017], [.108, -.016, g[2] + .015], [.115, -.019, g[2] + .010], [.108, -.018, g[2] + .005], [.075, -.010, g[1] + .004], [.030, -.003, max(g[0], k[2]) + .004], [0, 0, k[2] + .003]]
    tops_more.ribbon(q, field, 'loop', [[k[0] + a, k[1] + b, c] for a, b, c in way], wide * .92, side=sew.unit(np.array([[.14, 1., 0]]))[0], rounds=1, step=.007)
    knot = [[k[0] + .002, k[1] + .020, k[2] + .006], [k[0] + .003, k[1] + .012, k[2] + .018], [k[0] + .004, k[1] - .012, k[2] + .019], [k[0] + .005, k[1] - .022, k[2] + .008]]; tops_more.ribbon(q, field, 'loopK', knot, .026, side=np.array([1., 0, 0]), rounds=0, step=.005)
    return q


def chima(home, b, m, at, step=.0215, full=2.1, ground=.030, band=.045, **options):
    """Full skirt that hangs from a band around the chest, down to the shoes."""
    top = at['bust'] + .045; w = m['chest'] / 1000 * 1.01; long = top - band - b['v'][:, 1].min() - ground; P, S, X = {}, [], {}; n = 60; t = np.linspace(-1, 1, n); r = w / 2 / ((full - 1) * w / 2 / long)          # a sector: waist line w/2, hem full times as long
    a = t * w / 4 / r; arc = lambda k: np.c_[k * np.sin(a), r - k * np.cos(a)]; u, l = arc(r), arc(r + long)
    for k, g in (('front', 1), ('back', -1)):
        P[k] = Piece(lines=[(('waistR', 'waistL'), u), (('waistL', 'hemL'), np.array([u[-1], l[-1]])), (('hemL', 'hemR'), l[::-1]), (('hemR', 'waistR'), np.array([l[0], u[0]]))]); X[k] = cut.flat(0, top - band, at['zc'] + g * .19)
    S += [(('front', f'waist{s}', f'hem{s}'), ('back', f'waist{s}', f'hem{s}')) for s in 'LR']; cut.strip(P, S, X, step, [('front', 'waistR', 'waistL'), ('back', 'waistL', 'waistR')], 'band', band, .97, True)
    return tops.coarse((P, S, X, [('band0', 'c>d', .35), ('band1', 'c>d', .35)]), step)


cut.GARMENTS.update(jeogori=jeogori, robe=jeogori, chima=chima)
cut.COLLARS.update(jeogori=dict(build=bow), robe=dict(build=bow, long=.52, wide=.046))

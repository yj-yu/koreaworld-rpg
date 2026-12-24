"""Pattern blocks drafted straight from the body they are for.

Every width is the tape measure of that body at that height plus the ease a garment asks for there, the shoulder seam
lies on the shoulder, and the armhole is as deep as the arm needs. Lengths are given from the real waist (up is plus).
"""
import numpy as np
import cut
import sew


def tape(b, trunk=.3):
    """Girth of the trunk at every height, without the arms. Returns a function of height."""
    import measure
    names = b['rig'].names; arm = b['W'][:, measure.limb(names, *measure.ARM)].sum(1); v = b['v'][(arm < .5) & (abs(b['v'][:, 0]) < trunk)]; leg = b['J']['UpperLeg.L'][1]
    ys = np.arange(leg - .10, b['J']['Neck'][1] - .06, .01); g = np.array([sew.girth(v, y)[0] for y in ys]); g = np.convolve(np.pad(g, 2, 'edge'), np.ones(5) / 5, 'valid')
    return lambda y: np.interp(y, ys, g)


def shoulder(b, at):
    """Height of the shoulder over the point of the shoulder joint, and where that point is."""
    v, J = b['v'], b['J']['UpperArm.L']; x = J[0] + .010; k = (abs(v[:, 0] - x) < .010) & (abs(v[:, 2] - J[2]) < .05); return np.array([x, v[k][:, 1].max()])


def bodice(b, m, at, low=0., chest=.06, waist=.08, hips=.06, bust=0., neck=(.012, .075, .018), scye=.012, out=0., drop=0., bicep=.05, wrist=.05, cap=.72, sleeve=.0, flare=0., longer=0.):
    """A set-in sleeve block. low: hem above (+) or below (-) the waist. chest, waist, hips: ease of the whole girth.
    bust: how much of the chest moves from the back to the front. neck: wider, front depth, back depth. scye: armhole below the
    armpit. out, drop: shoulder seam further out and lower. cap: height of the sleeve head as a share of a third of the armhole.
    sleeve: longer sleeve. longer: length added in the middle of the front, which the chest takes up. flare: hem wider than the hips ask for."""
    T = tape(b); H = at['hps']; S = shoulder(b, at); y0 = H[1]; pit = at['pit'] - scye; hem = at['waist'] + low
    nw = H[0] + neck[0]; tip = np.array([S[0] + out, max(y0 - S[1], .022) + drop])

    def ease_at(y):                                             # above the chest line the chest ease counts, below the waist that of the hips
        return np.interp(y, [at['waist'] - .16, at['waist'], at['bust'] - .02], [hips, waist, chest])

    def half(front):
        g = 1 if front else -1; ys = np.linspace(pit, hem, max(4, int((pit - hem) / .02))); w = (T(np.minimum(ys, at['bust'])) + ease_at(ys)) / 4 + g * bust / 4 * np.clip((ys - at['waist']) / (at['bust'] - at['waist']), 0, 1); w = w + flare * np.clip((at['waist'] - ys) / .2, 0, None)
        side = np.c_[w, y0 - ys]; c = side[0]; d = c[1] - tip[1]; inn = .016 if front else .008
        hole = sew.curve([tip, [tip[0] - inn * .8, tip[1] + d * .30], [tip[0] - inn, tip[1] + d * .55], [tip[0] + (c[0] - tip[0]) * .28 - inn * .4, tip[1] + d * .84], [tip[0] + (c[0] - tip[0]) * .62, c[1] - d * .035], c], 24)
        nd = neck[1] if front else neck[2]; collar = sew.curve([[0, nd], [nw * .55, nd * .86 if front else nd * .92], [nw * .90, nd * .42], [nw, 0]], 14)
        e = 'cf' if front else 'cb'
        return [[[e + 'Hem'], [[0, y0 - hem + longer * front]]], [['hem'], [[side[-1][0], y0 - hem]]], [['armhole'], side[::-1][1:].tolist()], [['shoulder'], hole[::-1][1:].tolist()], [['neck'], [[nw, 0]]], [[e + 'Neck'], collar[::-1][1:].tolist()]], np.linalg.norm(np.diff(hole, axis=0), axis=1).sum()
    F, a = half(True); B, c = half(False)
    w = m['biceps'] / 1000 + bicep; h = (a + c) / 3 * cap; L = m['shoulderToWrist'] / 1000 - out + sleeve; cuff = m['wrist'] / 1000 + wrist
    def crown(h):
        r = sew.curve([[w / 2, 0], [w * .40, -h * .16], [w * .27, -h * .62], [w * .12, -h * .95], [0, -h], [-w * .14, -h * .93], [-w * .30, -h * .56], [-w * .42, -h * .13], [-w / 2, 0]], 40); return r
    for _ in range(12):                                          # the head is as long as the armhole, plus a little to ease in
        r = crown(h); h *= np.clip((a + c) * 1.015 / np.linalg.norm(np.diff(r, axis=0), axis=1).sum(), .9, 1.1)
    r = crown(h); el = m['shoulderToElbow'] / 1000 - h; mid = np.interp(.5, [0, 1], [w, cuff]) + .012; low_ = L - h
    s = [[['wristRight'], [[cuff / 2, low_]]], [['bicepsRight'], [[mid / 2, el], [w / 2, 0]]], [['bicepsLeft'], r[1:].tolist()], [['wristLeft'], [[-mid / 2, el], [-cuff / 2, low_]]]]
    return dict(front=F, back=B, sleeve=s)


def knit_top(home, b, m, at, step=.011, low=-.045, rib=.045, cuff=.045, collar=.020, snug=(.95, .92, 1.10), chest=.03, waist=.07, hips=.03, bust=.03, neck=(.012, .070, .014), scye=.004, bicep=.035, wrist=.045, sleeve=0., split=False, **o):
    """A close knit that ends at the waistband."""
    return cut.sweater(home, b, m, at, step, rib=rib, collar=collar, cuff=cuff, snug=snug, split=split, stand=.15, design=lambda h, m, _: bodice(b, m, at, low=low + rib, chest=chest, waist=waist, hips=hips, bust=bust, neck=neck, scye=scye, bicep=bicep, wrist=wrist, sleeve=sleeve - cuff, **o))


def tailored(home, b, m, at, step=.0135, low=-.20, v=.02, chest=.15, waist=.22, hips=.13, bust=.07, neck=(-.022, .075, .002), scye=.022, out=.006, drop=.0, bicep=.10, wrist=.085, sleeve=.012, flare=0., cap=.80, longer=.020, **o):
    """Jacket or coat with a straight roll line from the neck to the top button. v: that button above (+) or below (-) the waist."""
    def design(h, m_, _):
        D = bodice(b, m, at, low=low, chest=chest, waist=waist, hips=hips, bust=bust, neck=neck, scye=scye, out=out, drop=drop, bicep=bicep, wrist=wrist, sleeve=sleeve, flare=flare, cap=cap, longer=longer, **o); F = D['front']
        k = next(i for i, (n, _) in enumerate(F) if n == ['neck']); a = np.array(F[k][1][0]); e = np.array([0, at['hps'][1] - at['waist'] - v]); t = np.linspace(0, 1, 18)[1:, None]
        D['front'] = F[:k + 1] + [[['cfNeck'], (a + (e - a) * t - np.array([.004, 0]) * np.sin(np.pi * t)).tolist()]]; return D
    return cut.sweater(home, b, m, at, step, rib=0, collar=0, cuff=0, split=True, stand=.17, design=design)


def banded(home, b, m, at, step=.0135, rib=0, collar=0, cuff=0, snug=(.9, .9, 1.2), split=False, low=-.15, chest=.18, waist=.28, hips=.16, bust=.04, neck=(.006, .075, .014), scye=.022, out=.010, drop=.004, bicep=.10, wrist=.08, sleeve=.0, longer=.0, **o):
    """Shirts, sweatshirts and short jackets, with or without ribbed or sewn bands at hem, neck and wrists."""
    return cut.sweater(home, b, m, at, step, rib=rib, collar=collar, cuff=cuff, snug=snug, split=split, stand=.17, design=lambda h, m_, _: bodice(b, m, at, low=low + rib, chest=chest, waist=waist, hips=hips, bust=bust, neck=neck, scye=scye, out=out, drop=drop, bicep=bicep, wrist=wrist, sleeve=sleeve - cuff, longer=longer, **o))


def either(old, make_=tailored, **own):
    """The same kind of garment, by the older pattern or, with own=True, drafted from the body."""
    def make(home, b, m, at, step=.011, **options):
        if not options.pop('own', False): return old(home, b, m, at, step, **options)
        if options.pop('closed', False): P, S, X, H = banded(home, b, m, at, **{'step': own.get('step', .0135), 'split': True, 'collar': 0, **options}); X['step'] = options.get('step', own.get('step', .0135)); return P, S, X, H          # buttoned up to the collar
        P, S, X, H = make_(home, b, m, at, **{**own, **options}); X['step'] = options.get('step', own.get('step', .0135)); return P, S, X, H
    return make


cut.GARMENTS.update({'knit-top': knit_top, 'blazer': either(cut.GARMENTS['blazer']), 'coat': either(cut.GARMENTS['coat'], step=.016, low=-.66, v=.0, chest=.18, waist=.28, hips=.20, bicep=.13, wrist=.11, scye=.03, out=.012, flare=.014),
    'shirt': either(cut.GARMENTS['shirt'], banded, split=True, cuff=.055, snug=(1, 1, 1.32), low=-.175, chest=.16, waist=.26, hips=.14, wrist=.10, out=.008),
    'dress': either(cut.GARMENTS['dress'], banded, split=True, cuff=.055, snug=(1, 1, 1.32), low=-.68, chest=.13, waist=.10, hips=.12, bust=.06, longer=.014, wrist=.09, out=.004, flare=.024),
    'hoodie': either(cut.GARMENTS['hoodie'], banded, rib=.060, cuff=.060, snug=(.84, 1, 1.18), low=-.135, chest=.24, waist=.38, hips=.22, bicep=.15, wrist=.12, scye=.034, out=.026, drop=.010, neck=(.014, .085, .020)),
    'jacket': either(cut.GARMENTS['jacket'], banded, split=True, rib=.045, cuff=.045, collar=.055, snug=(.90, .97, 1.35), low=-.060, chest=.20, waist=.32, hips=.24, bicep=.13, wrist=.11, scye=.030, out=.016, drop=.006, neck=(.008, .075, .012)),
    'puffer': either(cut.GARMENTS['puffer'], banded, split=True, rib=.022, cuff=.022, collar=.075, snug=(.86, .97, 1.35), low=-.085, chest=.30, waist=.44, hips=.34, bicep=.24, wrist=.17, scye=.045, out=.020, drop=.006, neck=(.012, .075, .016))})
cut.COLLARS['mac'] = dict(cut.COLLARS['shirt'], stand=.034, front=.024, fall=.060, point=.082, spread=.026, roll=.006, gap=.007, thick=.003)          # turned down collar of a coat that closes to the neck
cut.COLLARS['fold'] = dict(cut.COLLARS['shirt'], stand=.034, front=.026, fall=.072, point=.086, spread=.030, roll=.007, gap=.009, thick=.004)          # thick collar of a shearling or fur jacket, turned down

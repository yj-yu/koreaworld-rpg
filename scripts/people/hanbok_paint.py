"""Paint for hanbok: thin silk, a white band on the collar, ribbons and cuffs in their own colours."""
import numpy as np
from bottoms_paint import gather, halves
from fabric import Sheet, folds, seam
from tops_paint import Trim, creases

WHITE = (.78, .77, .74)


def silk(q, base, colour=(.62, .60, .57), collar=None, ribbon=None, cuff=None, pixels=2048, bands=.055):
    """Jacket or coat of thin silk. collar, ribbon, cuff: their own colours (cuffs: a band at the wrist)."""
    T = Trim(q); T.done(); S = Sheet(q, colour, pixels); S.trim = T; S.noise(.03, .012); S.noise(.0016, .016, (1, 8)); th = np.array(colour) * .85; collar = colour if collar is None else collar; ribbon = colour if ribbon is None else ribbon
    for n, P in q['panels'].items():
        if n[:4] in ('neck', 'tail', 'loop'): continue
        for k in P.edge:
            x, y = (j.strip("'") for j in k.split('>')); e = S.edge(n, *k.split('>'))
            if {x, y} == {'cbNeck', 'cbHem'}: continue
            if {x, y} <= {'cfHem', 'hem', 'cbHem'} or {x, y} == {'wristLeft', 'wristRight'}: S.line(n, S.inside(n, e, .008), .016, .3, soft=.002); S.shade(n, e, .003, .84, .001); continue
            if {x, y} == {'cfNeck', 'cfHem'}: S.shade(n, e, .004, .70, .0012); continue
            seam(S, n, *k.split('>'), gain=.90, dip=-.6, ridge=.2, wide=.008)
    for s in 'LR':
        p = q['panels']['sleeve' + s].p; y = p[:, 1].min()
        if cuff is not None: S.fill('sleeve' + s, np.array([[-.4, y - .02], [.4, y - .02], [.4, y + bands], [-.4, y + bands]]), .3, cuff); S.shade('sleeve' + s, np.array([[-.4, y + bands], [.4, y + bands]]), .003, .8, .001)
        n = 'front' + s; e = S.edge(n, *next(k for k in q['panels'][n].edge if {j.strip("'") for j in k.split('>')} == {'neck', 'cfNeck'}).split('>')); S.shade(n, S.inside(n, e, .003), .006, .78, .002)
    for i in range(4):                                               # the collar in cloth, with a white strip along its upper edge
        z = f'neck{i}'; p = q['panels'][z].p; lo, hi = p.min(0) - .004, p.max(0) + .004; S.fill(z, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), .2, collar); S.fill(z, np.array([[lo[0], hi[1] - .021], [hi[0], hi[1] - .021], [hi[0], hi[1]], [lo[0], hi[1]]]), .5, WHITE); S.shade(z, np.array([[lo[0], hi[1] - .0215], [hi[0], hi[1] - .0215]]), .003, .75, .001)
    creases(S, 2.0, .013)
    for z in ('tailL', 'tailR', 'loop', 'loopK'):
        p = q['panels'][z].p; lo, hi = p.min(0) - .003, p.max(0) + .003; S.fill(z, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), 0, ribbon); [S.shade(z, np.array([[x, lo[1]], [x, hi[1]]]), .003, .8, .001) for x in (lo[0] + .006, hi[0] - .006)]; S.shade(z, np.array([[lo[0], lo[1] + .006], [hi[0], lo[1] + .006]]), .014, .65, .005)
    S.save(base); q['c'] = np.clip(1 + folds(q) * 36, .66, 1.2)[:, None] * np.ones(3)
    return dict(weave='twill', amt=.12, fuzz=.12, rough=.62)


def silk_skirt(q, base, colour=(.62, .60, .57), hem=None, pixels=2048):
    """Chima: small tucks below the band, a plain hem or one with a band of another colour."""
    S = Sheet(q, colour, pixels); S.noise(.03, .012); S.noise(.0016, .016, (1, 8))
    for n in ('front', 'back'):
        gather(S, n, 'waistR', 'waistL', (.10, .30), .011, 1.5); e = S.edge(n, 'hemL', 'hemR')
        if hem is not None: S.line(n, S.inside(n, e, .045), .090, .3, hem, soft=.0004); S.shade(n, S.inside(n, e, .091), .003, .8, .001)
        S.line(n, S.inside(n, e, .010), .020, .3, soft=.002); S.shade(n, e, .003, .85, .001)
        for s in 'LR': seam(S, n, 'waist' + s, 'hem' + s, gain=.92, dip=-.5, ridge=.15, wide=.008)
    S.save(base); q['c'] = np.clip(1 + folds(q) * 24, .66, 1.18)[:, None] * np.ones(3)
    return dict(weave='twill', amt=.12, fuzz=.12, rough=.62)


def silk_trousers(q, base, colour=(.62, .60, .57), tie=None, pixels=2048):
    """Baji: wide trousers gathered into a tied band at the ankle."""
    S = Sheet(q, colour, pixels); S.noise(.03, .012); S.noise(.0016, .016, (1, 8)); tie = colour if tie is None else tie
    for h in halves(S): n = h.n; [seam(S, n, *e, gain=.9, dip=-.6, ridge=.2, wide=.008) for e in (('fork', 'floorIn'), ('styleWaistOut', 'floorOut'), ('fork', 'styleWaistIn'))]; gather(S, n, 'floorOut', 'floorIn', (.05, .16), .007, 1.2); gather(S, n, 'styleWaistIn', 'styleWaistOut', (.04, .10), .008, .8)
    for n, P in q['panels'].items():
        if n[:4] == 'ankl': lo, hi = P.p.min(0) - .003, P.p.max(0) + .003; S.fill(n, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), .4, tie); m = (lo[1] + hi[1]) / 2; S.shade(n, np.array([[lo[0], m], [hi[0], m]]), .003, .75, .001)
    S.save(base); q['c'] = np.clip(1 + folds(q) * 24, .66, 1.18)[:, None] * np.ones(3)
    return dict(weave='twill', amt=.12, fuzz=.12, rough=.62)


PAINTS = dict(silk=silk, silk_skirt=silk_skirt, silk_trousers=silk_trousers)

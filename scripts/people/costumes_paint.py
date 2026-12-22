"""Paint for the costumes (costumes.py): woven gold, laces, sewn panels and webbing. All patterns are plain shapes."""
import numpy as np
import bottoms_paint

from fabric import Sheet, folds, seam
from bottoms_paint import halves
from more_paint import BODY, across
from tops_paint import Trim, creases, edges, middle, ribbing, zip_line

GOLD, LEATHER, STEEL = (.46, .30, .085), (.085, .045, .022), (.30, .31, .32)
SMALL = ('neck', 'cuff', 'rib0', 'rib1')


def inside(S, n, p):
    """Panels share one sheet, so a shape that runs past the side of its panel is cut there."""
    x = S.q['panels'][n].p[:, 0]; p = np.array(p, float); p[:, 0] = p[:, 0].clip(x.min() - .006, x.max() + .006); return p


def cloth(q, colour, pixels, grain=.018):
    T = Trim(q); T.done(); S = Sheet(q, colour, pixels); S.trim = T; fill = S.fill; S.fill = lambda n, p, *a, **k: fill(n, inside(S, n, p), *a, **k); S.flat = lambda n, p: S.at(n, inside(S, n, p)); S.thread = np.array(colour) * .75; S.noise(.03, .02); S.noise(.0016, grain, (1, 6)); return S


def done(S, q, base, gain=42, low=.58, **fx):
    S.save(base); q['c'] = S.trim.fold(np.clip(1 + folds(q) * gain, low, 1.2))[:, None] * np.ones(3); return fx


def hems(S, wide, colour, wrists=True, line=None, gap=.006):
    """A band along the lower edge, and along the wrists."""
    for n, P in S.q['panels'].items():
        for k in P.edge:
            a, b = (j.strip("'") for j in k.split('>')); low = {a, b} <= {'cfHem', 'hem', 'cbHem'}
            if not low and not (wrists and {a, b} == {'wristLeft', 'wristRight'}): continue
            e = S.edge(n, *k.split('>')); S.line(n, S.inside(n, e, wide / 2), wide, .4, colour, soft=.0003); S.shade(n, S.inside(n, e, wide + .001), .004, .72, .0012); S.shade(n, e, .003, .8, .001)
            if line is not None: [S.line(n, S.inside(n, e, d), .0022, .3, line, soft=.0002) for d in (gap, wide - gap)]


def beads(S, wide, colour, pitch=.018):
    """Small diamonds along the band of a hem or wrist."""
    for n, P in S.q['panels'].items():
        for k in P.edge:
            a, b = (j.strip("'") for j in k.split('>'))
            if not ({a, b} <= {'cfHem', 'hem', 'cbHem'} or {a, b} == {'wristLeft', 'wristRight'}): continue
            e = S.inside(n, S.edge(n, *k.split('>')), wide / 2); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]
            for u in np.arange(pitch / 2, s[-1], pitch): c = np.array([np.interp(u, s, e[:, 0]), np.interp(u, s, e[:, 1])]); S.fill(n, c + np.array([[0, .0055], [.0045, 0], [0, -.0055], [-.0045, 0]]), .35, colour)


def neckline(S, wide, colour):
    for n in BODY:
        if n not in S.q['panels']: continue
        for k in S.q['panels'][n].edge:
            if {j.strip("'") for j in k.split('>')} in ({'neck', 'cfNeck'}, {'neck', 'cbNeck'}): e = S.edge(n, *k.split('>')); S.line(n, S.inside(n, e, wide / 2), wide, .4, colour, soft=.0003); S.shade(n, S.inside(n, e, wide + .001), .004, .75, .0012)
    for n in S.q['panels']:
        if n[:4] == 'neck': p = S.q['panels'][n].p; lo, hi = p.min(0) - .003, p.max(0) + .003; S.fill(n, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), .2, colour)


def belt(S, y, wide, colour, metal, slots=False):
    """A strap around the waist with a buckle in front."""
    across(S, y, wide, colour, 1.2, thread=np.array(colour) * 2)
    for g in (-1, 1): [S.shade(n, np.array([[-.4, y + g * (wide / 2 + .003)], [.4, y + g * (wide / 2 + .003)]]), .010, .62, .003) for n in BODY if n in S.q['panels']]
    n = 'front' if 'front' in S.q['panels'] else 'frontL'; w, h = wide * .62, wide * .62; box = np.array([[-w, -h], [w, -h], [w, h], [-w, h]]); S.fill(n, box + [0, y], 1.2, metal); S.fill(n, box * .66 + [0, y], -1., colour); S.line(n, np.array([[-w * .7, y], [w * .7, y]]), .0045, .8, metal)


def weft(S, pitch, colour, share=.5, names=None):
    """A woven pattern of small lozenges, a shade lighter than the cloth."""
    for n, P in S.q['panels'].items():
        if n[:4] in SMALL: continue
        lo, hi = P.p.min(0) - pitch, P.p.max(0) + pitch
        for i, y in enumerate(np.arange(np.floor(lo[1] / pitch) * pitch, hi[1], pitch)):
            for x in np.arange(np.floor(lo[0] / pitch) * pitch, hi[0], pitch) + (i % 2) * pitch / 2:
                r = np.array([[0, .30], [.22, 0], [0, -.30], [-.22, 0]]) * pitch; a = S.at(n, np.array([x, y]) + r); w, m = S.mask(a, lambda d, f: d.polygon(f(a), 255), .0003); S.tint(w, m * share, colour)


def royal(q, base, colour=(.040, .058, .135), pixels=2048):
    """Dark blue wool with a woven pattern, gold borders and a leather belt."""
    S = cloth(q, colour, pixels); weft(S, .034, np.array(colour) * 1.5 + .008); edges(S, gain=.8, dip=-.8, ridge=.25, wide=.008); creases(S, 2.4)
    hems(S, .034, GOLD, line=(.62, .45, .17)); beads(S, .034, (.20, .028, .024)); neckline(S, .020, GOLD); belt(S, -.415, .042, LEATHER, GOLD)
    return done(S, q, base, weave='wool', amt=.4, fuzz=.18, rough=.88)


def moonlit(q, base, colour=(.062, .022, .135), pixels=2048):
    """Violet dress with a golden border and belt."""
    S = cloth(q, colour, pixels, .012); edges(S, gain=.82, dip=-.7, ridge=.2, wide=.007); creases(S, 2.6)
    for g in (-1, 1):                                                # princess seams, the only thing that shapes the bodice
        l = np.array([[g * .100, -.13], [g * .088, -.26], [g * .070, -.38]]); [(S.line(n, l, .0018, -1, soft=.0006), S.shade(n, l, .006, .78, .0016)) for n in ('front', 'back')]
    hems(S, .046, GOLD, line=(.62, .45, .17)); neckline(S, .014, GOLD); belt(S, -.385, .034, np.array(GOLD) * .8, (.55, .40, .15)); low = q['panels']['front'].p[:, 1].min()
    for n in ('front', 'back'):                                      # points that rise out of the border
        for x in np.arange(-.60, .61, .075): S.fill(n, np.array([[x - .030, low + .046], [x + .030, low + .046], [x, low + .125]]), .3, GOLD); S.shade(n, np.array([[x - .030, low + .047], [x, low + .126], [x + .030, low + .047]]), .003, .75, .001)
    return done(S, q, base, weave='twill', amt=.2, fuzz=.14, rough=.72)


def bodice(q, base, colour=(.042, .036, .031), hide=(.125, .058, .026), pixels=2048):
    """Dark wool tunic under a laced leather bodice."""
    S = cloth(q, colour, pixels); edges(S, gain=.8, dip=-.8, ridge=.25, wide=.008); creases(S, 2.4)
    for n in ('front', 'back'):
        side = q['panels'][n].p; c = np.array([[-.40, -.40], [.40, -.40], [.40, -.215], [.155, -.205], [.120, -.110], [.105, .05], [.060, .05], [.045, -.12], [0, -.165], [-.045, -.12], [-.060, .05], [-.105, .05], [-.120, -.110], [-.155, -.205], [-.40, -.215]]); S.fill(n, c, 1.6, hide)
        w, m = S.mask(S.flat(n, c), lambda d, f: d.polygon(f(S.flat(n, c)), 255)); r = S.R.normal(size=(m.shape[0] // 6 + 1, m.shape[1] // 6 + 1)).astype('f4'); g = np.kron(r, np.ones((6, 6), 'f4'))[:m.shape[0], :m.shape[1]]; S.c[w] *= (1 + g * m * .07)[..., None]; S.h[w] += g * m * .03
        S.shade(n, np.vstack([c, c[:1]]), .012, .62, .003); l = S.inside(n, np.vstack([c, c[:1]]) * [.985, 1], .006); S.stitches(n, l, np.array(hide) * 2.4)
        for g in (-1, 1): s = np.array([[g * .098, -.14], [g * .080, -.27], [g * .066, -.40]]); S.line(n, s, .0022, -1.1, soft=.0007); S.shade(n, s, .007, .7, .002)
    p = np.arange(-.185, -.385, -.026)                              # laces over an open front
    S.fill('front', np.array([[-.011, -.170], [.011, -.170], [.011, -.40], [-.011, -.40]]), -1.2, np.array(colour) * 1.1)
    for a, b in zip(p[:-1], p[1:]): [S.line('front', np.array([[g * .020, a], [-g * .020, b]]), .0034, 1.0, (.30, .22, .13), soft=.0003) for g in (-1, 1)]
    for a in p: [S.fill('front', np.array([g * .021, a]) + .0045 * np.stack([np.cos(t := np.linspace(0, 6.283, 14)), np.sin(t)], 1), .8, (.34, .27, .16)) for g in (-1, 1)]
    hems(S, .022, hide); neckline(S, .012, hide); belt(S, -.412, .036, np.array(hide) * .6, (.33, .27, .17))
    return done(S, q, base, weave='wool', amt=.35, fuzz=.10, rough=.80)


def quilt(S, n, y0, y1, pitch):
    p = S.q['panels'][n].p
    for y in np.arange(y0, y1, -pitch): l = np.array([[p[:, 0].min() - .01, y], [p[:, 0].max() + .01, y]]); S.line(n, l, .0022, -1.5, soft=.0008); S.shade(n, l, .010, .80, .003)


def space(q, base, colour=(.66, .655, .63), dark=(.050, .085, .095), pixels=2048):
    """White pressure suit: a stiff chest, ribbed joints at the elbows and a wide zip."""
    S = cloth(q, colour, pixels, .010); edges(S, rows=(.004,), thread=S.thread, gain=.78, dip=-1.2, ridge=.4, wide=.012); creases(S, 1.6); low = q['panels']['back'].p[:, 1].min()
    for s in 'LR':
        n = 'sleeve' + s; p = q['panels'][n].p; y0, y1 = p[:, 1].max(), p[:, 1].min(); m = y1 + (y0 - y1) * .40; [S.fill(n, np.array([[-.4, m - .055], [.4, m - .055], [.4, m + .055], [-.4, m + .055]]), -.4, dark)]; quilt(S, n, m + .050, m - .055, .0135)
        for y in (m - .056, m + .056, y1 + .035): S.line(n, np.array([[-.4, y], [.4, y]]), .007, .7, STEEL, soft=.0003)
        S.fill('front' + s, np.array([[(1 if s == 'L' else -1) * x, y] for x, y in ((.022, -.085), (.125, -.105), (.150, -.205), (.120, -.265), (.022, -.265))]), 1.2, gain=1.03); e = np.array([[(1 if s == 'L' else -1) * x, y] for x, y in ((.022, -.085), (.125, -.105), (.150, -.205), (.120, -.265), (.022, -.265))]); S.shade('front' + s, e, .007, .68, .002); S.stitches('front' + s, S.inside('front' + s, e, .005), S.thread)
        g = 1 if s == 'L' else -1; S.fill('front' + s, np.array([[g * .13, low], [g * .4, low], [g * .4, -.24], [g * .165, -.24]]), .2, dark)
    S.fill('back', np.array([[-.12, -.06], [.12, -.06], [.135, -.30], [-.135, -.30]]), 1., gain=1.02); [S.fill('back', np.array([[g * .15, low], [g * .4, low], [g * .4, -.24], [g * .175, -.24]]), .2, dark) for g in (-1, 1)]
    for n in q['panels']:
        if n[:3] in ('rib', 'cuf'): p = q['panels'][n].p; lo, hi = p.min(0) - .003, p.max(0) + .003; S.fill(n, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), 0, dark); ribbing(S, n, .0052, 1.2, .8)
    zip_line(S, tape=(.22, .22, .22), teeth=(.40, .41, .42), wide=.012); return done(S, q, base, 34, .62, weave='nylon', amt=.35, fuzz=0, rough=.62)


def legs(q, colour, pixels):
    S = Sheet(q, colour, pixels); S.noise(.03, .02); S.noise(.0016, .012, (1, 6)); th = np.array(colour) * .75
    for h in halves(S): n = h.n; [seam(S, n, *e, thread=th, gain=.8, dip=-1, ridge=.3, wide=.010) for e in (('fork', 'floorIn'), ('styleWaistOut', 'floorOut'), ('fork', 'styleWaistIn'))]
    return S


def zone(S, n, y0, y1, colour, height=.3, ring=None):
    """A band across a leg."""
    S.fill(n, clip(S, n, y0, y1), height, colour)
    if ring is not None: [S.line(n, clip(S, n, y, y)[:2], .007, .7, ring, soft=.0003) for y in (y0, y1)]


def clip(S, n, y0, y1): p = S.q['panels'][n].p; a, b = p[:, 0].min() - .01, p[:, 0].max() + .01; return np.array([[a, y0], [b, y0], [b, y1], [a, y1]])


def knee(S, n): p = S.q['panels'][n].p; return p[:, 1].min() + .43


def space_legs(q, base, colour=(.66, .655, .63), dark=(.050, .085, .095), pixels=2048):
    S = legs(q, colour, pixels)
    for h in halves(S):
        n = h.n; k = knee(S, n); zone(S, n, k - .085, k + .065, dark, -.4, STEEL); quilt(S, n, k + .055, k - .085, .0145)
        if h.front: x = h.S.q['panels'][n].p[:, 0]; m = (x.min() + x.max()) / 2; box = np.array([[m - .055, k + .30], [m + .055, k + .30], [m + .055, k + .13], [m - .055, k + .13]]); S.fill(n, box, 1.2, gain=1.03); S.shade(n, np.vstack([box, box[:1]]), .006, .68, .002)
    bottoms_paint.waistband(S, q, None, False, None, None); return bottoms_paint.finish(S, q, base, 30, .66, 1.2, weave='nylon', amt=.35, fuzz=0, rough=.62)


def panels(q, base, colour=(.010, .070, .135), grey=(.13, .135, .14), pixels=2048):
    """Short fitted jacket with welded seams, grey shoulders and thin light lines."""
    S = cloth(q, colour, pixels, .010); edges(S, gain=.72, dip=-1, ridge=.5, wide=.010); creases(S, 1.8)
    for n in ('frontL', 'frontR', 'back'):
        c = np.array([[-.40, -.105], [-.06, -.150], [0, -.150], [.06, -.150], [.40, -.105], [.40, .06], [-.40, .06]]); S.fill(n, c, .5, grey); S.shade(n, c[:5], .006, .65, .0015); S.line(n, c[:5] - [0, .006], .0030, .2, (.36, .60, .66), soft=.0002)
    for s, g in (('L', 1), ('R', -1)):
        n = 'front' + s; l = np.array([[g * .125, -.13], [g * .085, -.24], [g * .105, -.42]]); S.line(n, l, .0024, -1.3, soft=.0006); S.shade(n, l, .007, .62, .0018); n = 'sleeve' + s; p = q['panels'][n].p; y0, y1 = p[:, 1].max(), p[:, 1].min()
        S.fill(n, np.array([[-.030, y0 + .02], [.030, y0 + .02], [.022, y1 - .02], [-.022, y1 - .02]]), .5, grey); [S.shade(n, np.array([[x, y0], [x * .74, y1]]), .005, .66, .0015) for x in (-.031, .031)]; S.line(n, np.array([[0, y0 - .02], [0, y1 + .10]]), .0030, .2, (.36, .60, .66), soft=.0002)
    for n in q['panels']:
        if n[:3] in ('rib', 'cuf') or n[:4] == 'neck': p = q['panels'][n].p; lo, hi = p.min(0) - .003, p.max(0) + .003; S.fill(n, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), .2, np.array(grey) * .35)
    zip_line(S, tape=(.02, .02, .022), teeth=(.20, .21, .22)); return done(S, q, base, 34, .6, weave='nylon', amt=.3, fuzz=0, rough=.60)


def panel_legs(q, base, colour=(.030, .029, .030), blue=(.010, .070, .135), grey=(.13, .135, .14), pixels=2048):
    S = legs(q, colour, pixels)
    for h in halves(S):
        n = h.n; k = knee(S, n); low = h.S.q['panels'][n].p[:, 1].min(); side = h.side[np.argsort(h.side[:, 1])]; inn = h.inseam[:, 0].mean(); way = np.sign(inn - side[:, 0].mean()); on = side[(side[:, 1] > k + .06)]; S.fill(n, np.vstack([on - [way * .01, 0], (on + [way * .042, 0])[::-1]]), .4, blue); S.shade(n, on + [way * .043, 0], .005, .62, .0015); S.line(n, on + [way * .036, 0], .0026, .2, (.36, .60, .66), soft=.0002)
        if h.front: zone(S, n, k - .070, k + .060, grey, .5); quilt(S, n, k + .045, k - .070, .020)
        zone(S, n, low - .01, low + .13, grey, .3); S.shade(n, clip(S, n, low + .131, low + .131)[:2], .005, .62, .0015)
    bottoms_paint.waistband(S, q, None, False, None, None); return bottoms_paint.finish(S, q, base, 28, .66, 1.2, weave='knit', amt=.3, fuzz=.06, rough=.80)


def carrier(q, base, colour=(.030, .029, .029), pixels=2048):
    """Plate carrier of dense nylon with rows of webbing. The pouches are a prop."""
    S = cloth(q, colour, pixels, .03); web = np.array(colour) * 1.45; edges(S, rows=(.004,), thread=web * 1.5, gain=.75, dip=-1, ridge=.5, wide=.012); low = q['panels']['back'].p[:, 1].min()
    for y in np.arange(low + .045, -.16, .038):
        across(S, y, .025, web, .9)
        for n in BODY:
            if n in q['panels']: p = q['panels'][n].p; [S.shade(n, np.array([[x, y - .0125], [x, y + .0125]]), .0018, .55, .0004) for x in np.arange(np.floor(p[:, 0].min() / .038) * .038, p[:, 0].max(), .038)]
    for n in BODY:
        if n not in q['panels']: continue
        for k in q['panels'][n].edge:
            x, y = (j.strip("'") for j in k.split('>'))
            if {x, y} <= {'cfHem', 'hem', 'cbHem'} or {x, y} in ({'shoulder', 'armhole'}, {'neck', 'cfNeck'}, {'neck', 'cbNeck'}): e = S.edge(n, *k.split('>')); S.line(n, S.inside(n, e, .006), .013, 1., web, soft=.0003); S.shade(n, S.inside(n, e, .014), .005, .7, .0015); S.stitches(n, S.inside(n, e, .010), web * 1.5)
    zip_line(S, ('frontL', 'frontR'), tape=(.018, .018, .018)); return done(S, q, base, 34, .62, weave='nylon', amt=.6, fuzz=0, rough=.80)


PAINTS = dict(royal=royal, moonlit=moonlit, bodice=bodice, space=space, space_legs=space_legs, panels=panels, panel_legs=panel_legs, carrier=carrier)

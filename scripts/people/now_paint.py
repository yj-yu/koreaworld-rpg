"""Paint for what teens and people in their twenties wear in Seoul now: field jacket, shearling, short fur jacket, suede blouson and
a sweatshirt with a number. Invented designs: no brand, no real print."""
import numpy as np
import fabric
import garment
import tops_paint
from fabric import Sheet, folds
from more_paint import BODY, across, pocket, pocket_lines, shoulder_tabs
from tops_paint import Trim, creases, edges, line, middle, overlap, ribbing, shoulder_pads, zip_line


def field(q, base, colour=(.60, .585, .565), cord=.62, pixels=2048):
    """Field jacket: four pockets with flaps, shoulder tabs, a covered zip with studs and a drawn cord at the waist. In plain cloth, to be dyed."""
    T = Trim(q); colour = np.array(colour)
    for s in 'LR': pocket(T, 'chest' + s, 'front' + s, .050, -.115, .110, .120, .046); pocket(T, 'pocket' + s, 'front' + s, .052, -.392, .140, .155, .052, .003)
    T.done(); S = Sheet(q, colour, pixels); S.trim = T; S.thread = th = colour * .72; S.noise(.05, .04); S.noise(.010, .025); S.noise(.0016, .02)
    laid = [a + s + f for a in ('chest', 'pocket') for s in 'LR' for f in ('', 'F')]; edges(S, skip=laid, rows=(.0045, .0085), thread=th, gain=.80, ends=('hem', 'wrist')); creases(S, 3.0, .013); shoulder_tabs(S, th, colour * .45)
    for s in 'LR': pocket_lines(S, 'chest' + s, 'front' + s, th); pocket_lines(S, 'pocket' + s, 'front' + s, th)
    y = -.345                                                      # the tunnel of the cord, gathered a little
    for n in ('frontL', 'frontR', 'back'):
        if n not in q['panels']: continue
        p = q['panels'][n].p; lo, hi = p[:, 0].min(), p[:, 0].max()
        for d in (0, .024): l = np.array([[lo, y - d], [hi, y - d]]); S.line(n, l, .0018, -.9, soft=.0007); S.shade(n, l, .005, .80, .0015); S.stitches(n, l + [0, .003], th)
        for x in np.arange(lo + .010, hi - .006, .016): u = x + S.R.normal() * .003; l = np.array([[u, y + S.R.uniform(.010, .035)], [u + S.R.normal() * .004, y - .024 - S.R.uniform(.010, .035)]]); S.line(n, l, .0055, .55, soft=.0024); S.shade(n, l + [.005, 0], .005, .88, .0025)
    e = S.edge('frontL', 'cfNeck', 'cfHem'); S.stitches('frontL', S.inside('frontL', e, .034), th); S.shade('frontL', S.inside('frontL', e, .001), .006, .60, .0018); m = S.inside('frontL', e, .017); L = tops_paint.width(m)[-1]; c = np.linspace(0, 6.283, 24)
    for u in np.linspace(.022, L - .035, 6): o = tops_paint.at(m, u); ring = np.c_[np.cos(c), np.sin(c)]; S.shade('frontL', o + .0085 * ring, .003, .7, .001); S.fill('frontL', o + .0072 * ring, 1.4, colour * cord); S.fill('frontL', o + .0030 * ring, -.6, colour * cord * .7)
    S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 44, .58, 1.2))[:, None] * np.ones(3)
    return dict(weave='twill', amt=.5, fuzz=.05, rough=.9)


def curls(S, n, line, wide, colour, high=1.6):
    """A strip of curly pile along a line of a panel."""
    S.line(n, line, wide, high, colour, soft=.0012); L = tops_paint.width(line); R = S.R
    for u in np.arange(0, L[-1], .0045):
        o = tops_paint.at(line, u)
        for _ in range(max(2, int(wide / .006))): p = o + R.uniform(-.5, .5, 2) * wide; r = R.uniform(.0018, .0034); c = np.linspace(0, 6.283, 10); S.fill(n, p + r * np.c_[np.cos(c), np.sin(c)], R.uniform(-.5, .9), gain=R.uniform(.84, 1.10), soft=.0008)


def bound(S, n):
    """The open edges of a panel: hem, wrist, front and the top of the collar."""
    for k in S.q['panels'][n].edge:
        if '>' not in k: continue
        x, y = (j.strip("'") for j in k.split('>'))
        if {x, y} <= {'cfHem', 'hem', 'cbHem'} or {x, y} == {'wristLeft', 'wristRight'} or {x, y} == {'cfNeck', 'cfHem'}: yield S.edge(n, x, y)


def nap(S, much=.05):
    """Brushed skin: soft patches where a hand has been over it."""
    S.noise(.055, much); S.noise(.016, much * .8); S.noise(.0026, much * .5)


def shearling(q, base, colour=(.60, .585, .565), pile=(.64, .565, .44), pixels=2048):
    """Shearling jacket: brushed skin outside, curly pile at the collar, the front, the hem and the wrists."""
    T = Trim(q); T.done(); colour = np.array(colour); S = Sheet(q, colour, pixels); S.trim = T; S.thread = th = colour * .70; nap(S, .045)
    edges(S, skip=('collar',), rows=(.004,), thread=th, gain=.74, dip=-1.3, ridge=.9, wide=.014); creases(S, 3.0, .016)
    for s, g in (('L', 1), ('R', -1)): n = 'front' + s; l = np.array([[g * .100, -.245], [g * .150, -.375]]); curls(S, n, l, .011, pile, 1.2); S.shade(n, l + [g * .008, 0], .006, .62, .002)
    for n in q['panels']:
        if n == 'collar': p = q['panels'][n].p; lo, hi = p.min(0), p.max(0); S.fill(n, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]) + [[-.004, -.004], [.004, -.004], [.004, .004], [-.004, .004]], 1.2, pile); [curls(S, n, np.array([[lo[0], y], [hi[0], y]]), .024, pile) for y in np.arange(lo[1] + .010, hi[1], .020)]
        else:
            for e in bound(S, n): i = S.inside(n, e, .012); curls(S, n, i, .026, pile); S.shade(n, S.inside(n, e, .027), .006, .66, .002)
    S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 40, .60, 1.2), ('collar',))[:, None] * np.ones(3)
    return dict(weave='wool', amt=.25, fuzz=.35, rough=.95)


def fur(q, base, colour=(.60, .585, .565), long=.005, pixels=2048):
    """Short jacket of fake fur: tufts that lie downwards, a soft outline and hooks instead of a zip."""
    T = Trim(q); T.done(); R = np.random.default_rng(5); g = q['weld']; n_ = g.max() + 1; a = R.normal(size=n_)[g]           # tufts stand off the cloth unevenly
    q['v'] = q['v'] + q['n'] * (long * np.clip(1 + .22 * a, .5, 1.5))[:, None]; q['n'] = garment.normals(q['v'], q['t'] if isinstance(q['t'], np.ndarray) else q['t'][0])
    S = Sheet(q, np.array(colour), pixels); S.trim = T; S.thread = np.array(colour) * .7; edges(S, skip=('collar',), rows=(), thread=S.thread, gain=.86, dip=-.8, ridge=0, wide=.010)
    grain = lambda w, h: np.asarray(fabric.Image.fromarray(R.normal(size=(int(q['sheet'] / h), int(q['sheet'] / w))).astype('f4')).resize((pixels, pixels), 3))
    tuft, hair = grain(.008, .020), grain(.0020, .012); S.h += tuft * .8 + hair * .28; S.c *= np.clip(1 + tuft * .055 + hair * .060, .6, 1.3)[..., None]
    e = S.edge('frontL', 'cfNeck', 'cfHem'); S.shade('frontL', e, .010, .55, .003); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q, 4) * 30, .66, 1.15), ('collar',))[:, None] * np.ones(3)
    return dict(weave='fleece', amt=.8, fuzz=1., rough=1.)


def suede(q, base, colour=(.60, .585, .565), metal=(.40, .38, .34), pixels=2048):
    """Suede blouson: a yoke, slanted pockets, a metal zip and knitted bands."""
    T = Trim(q); T.done(); colour = np.array(colour); S = Sheet(q, colour, pixels); S.trim = T; S.thread = th = colour * .66; nap(S, .042)
    edges(S, rows=(.003, .009), thread=th, gain=.80, dip=-1., ridge=.5, wide=.013); creases(S, 2.8, .014)
    for n in ('frontL', 'frontR', 'back'): l = np.array([[-.4, -.150], [.4, -.150]]); S.line(n, l, .0018, -1., soft=.0006); S.shade(n, l, .006, .74, .0015); [S.stitches(n, l - [0, d], th) for d in (.004, .010)]
    for s, g in (('L', 1), ('R', -1)): n = 'front' + s; l = np.array([[g * .095, -.300], [g * .140, -.415]]); S.line(n, l, .014, .6, soft=.0006); S.shade(n, l + [g * .008, 0], .005, .58, .0016); [S.stitches(n, l + [d, 0], th) for d in (-.009, .012)]
    for n in q['panels']:
        if n[:3] in ('rib', 'cuf'): ribbing(S, n, .0042, 1., .80); p = q['panels'][n].p; lo, hi = p.min(0), p.max(0); m = (lo[1] + hi[1]) / 2; S.shade(n, np.array([[lo[0], m], [hi[0], m]]), hi[1] - lo[1] + .006, .72, .0004)
    zip_line(S, tape=colour * .45, teeth=metal, wide=.010); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 44, .58, 1.25))[:, None] * np.ones(3)
    return dict(weave='wool', amt=.22, fuzz=.30, rough=.95)


def mac(q, base, colour=(.58, .56, .53), button=(.10, .085, .07), fleck=.06, pixels=2048):
    """Wool coat that closes up to its turned down collar: a row of buttons, slanted welt pockets and a vent."""
    q['v'] = q['v'].copy(); shoulder_pads(q, .004); T = Trim(q); overlap(T, .022, .0026); f, _ = middle(q, 'R'); low = f[-1][1]; welt = {}
    for s, g in (('L', 1), ('R', -1)):
        a, b = np.array([g * .098, -.425]), np.array([g * .150, -.575]); d = b - a; o = np.array([-d[1], d[0]]) / np.linalg.norm(d); o *= np.sign(o[0] * g) * .028; welt[s] = (a, b, o)
        T.patch('welt' + s, 'front' + s, [('low', np.array([a, b]), 11), ('b', np.array([b, b + o]), 2), ('top', np.array([b + o, a + o]), 11), ('a', np.array([a + o, a]), 2)], .0026, .013, .002)
    T.buttons('button', [('lap', [-.0005, f[0][1] - .040 - i * .118]) for i in range(5)], r=.0125, thick=.0036, sides=16); T.done(); colour = np.array(colour)
    S = Sheet(q, colour, pixels); S.trim = T; S.thread = th = colour * .74; S.noise(.012, .008); S.noise(.0016, fleck); S.noise(.0045, fleck * .5, (1, 3))
    edges(S, skip=('lap', 'button', 'collar', 'weltL', 'weltR'), ends=('hem', 'wrist'), thread=th, gain=.82, dip=-1., ridge=.35, wide=.011)
    for s, (a, b, o) in welt.items(): S.shade('front' + s, np.array([a, b]), .012, .64, .004); S.shade('front' + s, np.array([a, b]) + o, .006, .60, .002); z = 'welt' + s; [S.stitches(z, S.inside(z, line(q, z, k), .004), th) for k in ('low', 'top', 'a', 'b')]; [S.shade(z, line(q, z, k), .003, .82, .001) for k in ('low', 'top', 'a', 'b')]
    B = q['panels']['back'].p; hi, lo = B[abs(B[:, 0]) < .02][:, 1].max(), B[:, 1].min(); v = lo + (hi - lo) * .36; c = np.array([[0, hi], [0, lo]]); S.line('back', c, .0018, -.9, soft=.0007); S.shade('back', c, .005, .84, .0015); l = np.array([[0, v], [0, lo]]); S.line('back', l + [.002, 0], .003, -2., soft=.0007); S.shade('back', l + [.004, 0], .009, .62, .002)
    e = line(q, 'lap', 'out'); S.stitches('lap', S.inside('lap', e, .006), th); S.shade('lap', e, .003, .84, .001); S.shade('frontR', e - [.003, 0], .012, .60, .003); S.stitches('frontL', middle(q, 'L')[0] + [.040, 0], th)
    for k in ('start', 'top', 'end'): o = line(q, 'collar', k); S.stitches('collar', S.inside('collar', o, .008), th); S.shade('collar', o, .004, .82, .001)
    tops_paint.button_face(S, button); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 30, .70, 1.15), ('collar',), .7, .02)[:, None] * np.ones(3)
    return dict(weave='wool', amt=.8, fuzz=.5, rough=.92)


# Block figures on a grid of 5 by 7, corners cut like sewn felt.
DIGITS = {'2': [(0, 7), (5, 7), (5, 3), (1.6, 3), (1.6, 1.5), (5, 1.5), (5, 0), (0, 0), (0, 4.2), (3.4, 4.2), (3.4, 5.5), (0, 5.5)], '7': [(0, 7), (5, 7), (5, 5.2), (3.0, 0), (1.2, 0), (3.2, 5.4), (0, 5.4)]}


def numbered(q, base, colour=(.62, .605, .585), ink=(.045, .055, .085), text='27', stripes=True, pixels=2048):
    """Heavy sweatshirt with a felt number on the chest and two stripes round the sleeves."""
    T = Trim(q); T.done(); S = Sheet(q, colour, pixels); S.trim = T; S.noise(.03, .012); S.noise(.0022, .025); th = np.array(colour) * .8
    edges(S, thread=th, rows=(.004,), gain=.86, dip=-.7, ridge=.2, wide=.008); creases(S, 2.6, sleeves=False); u = .0205; w = 5 * u; gap = .020; x0 = -(len(text) * w + (len(text) - 1) * gap) / 2
    for i, d in enumerate(text):
        p = np.array(DIGITS[d]) * u + [x0 + i * (w + gap), -.285]; S.fill('front', p, .5, ink); ring = np.vstack([p, p[:1]])
        for a, b in zip(ring, ring[1:]): S.stitches('front', np.array([a, b]), np.array(ink) * 2.2 + .02); S.shade('front', np.array([a, b]), .003, .8, .001)
    for s in 'LR' if stripes else ():
        p = q['panels']['sleeve' + s].p; hi = p[:, 1].max()
        for y in (.205, .240): across(S, hi - y, .018, ink, .2, ('sleeve' + s,))
    for n in q['panels']:
        if n[:3] in ('nec', 'cuf', 'rib'): ribbing(S, n, .0034, .7, .88)
    S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 42, .6, 1.2))[:, None] * np.ones(3)
    return dict(weave='knit', amt=.3, fuzz=.2, rough=.95)


PAINTS = dict(field=field, shearling=shearling, fur=fur, suede=suede, numbered=numbered, mac=mac)

"""Paint for work, school and summer clothes. No brand, crest or real emblem is drawn: badges are plain shapes."""
import numpy as np
import bottoms_paint
import fabric
import garment
import tops_paint
from fabric import Sheet, bend, folds, lay_out, seam
from tops_paint import Trim, button_face, crease, creases, cuff_buttons, edges, hoodie_lines, line, middle, overlap, ribbing, zip_line

SILVER = (.40, .41, .43)
BODY = ('front', 'frontL', 'frontR', 'back')


def across(S, y, wide, colour, height=.5, names=BODY, thread=None):
    """A band of tape around the body at height y (metres, 0 at the shoulder)."""
    for n in names:
        if n not in S.q['panels']: continue
        p = S.q['panels'][n].p; l = np.array([[p[:, 0].min() - .01, y], [p[:, 0].max() + .01, y]]); S.line(n, l, wide, height, colour, soft=.0002)
        for g in (-1, 1): S.shade(n, l + [0, g * (wide / 2 + .001)], .003, .8, .001); thread is not None and S.stitches(n, l + [0, g * (wide / 2 - .003)], thread)


def glint(S, y, wide, names=BODY, pitch=.0045):
    """The fine diamond pattern of reflective tape."""
    for n in names:
        if n not in S.q['panels']: continue
        p = S.q['panels'][n].p
        for x in np.arange(p[:, 0].min() - wide, p[:, 0].max() + wide, pitch):
            for g in (-1, 1): S.line(n, np.array([[x, y - wide / 2 + .001], [x + g * wide, y + wide / 2 - .001]]), .0005, 0, (.45, .46, .48), .5)


def braces(S, x, wide, colour, names=BODY):
    """Two upright bands over the shoulders."""
    for n in names:
        if n not in S.q['panels']: continue
        p = S.q['panels'][n].p; sides = (-1, 1) if p[:, 0].min() < -.05 < .05 < p[:, 0].max() else (np.sign(p[:, 0].mean()),)
        for g in sides: l = np.array([[g * x, p[:, 1].min() - .01], [g * x, .02]]); S.line(n, l, wide, .5, colour, soft=.0002); [S.shade(n, l + [k * (wide / 2 + .001), 0], .003, .8, .001) for k in (-1, 1)]


def pocket(T, name, panel, x, y, w=.105, h=.120, flap=.0, lift=.0022):
    """A patch pocket (and its flap) lying on the cloth. x, y: its upper corner nearest to the middle."""
    g = 1 if panel[-1] != 'R' else -1; a = np.array([g * x, y]); c = a + np.array([[0, 0], [g * w, 0], [g * w, -h], [0, -h]]); k = ('top', 'out', 'low', 'in'); n = [max(2, int(d / .013)) for d in (w, h, w, h)]
    T.patch(name, panel, [(k[i], c[[i, (i + 1) % 4]], n[i]) for i in range(4)], lift, .013)
    if flap: a = a + [-g * .002, .004]; w += .004; c = a + np.array([[0, 0], [g * w, 0], [g * w, -flap], [g * w / 2, -flap - .010], [0, -flap]]); k = ('top', 'out', 'l1', 'l2', 'in'); m = [n[0], 3, max(3, n[0] // 2), max(3, n[0] // 2), 3]; T.patch(name + 'F', panel, [(k[i], c[[i, (i + 1) % 5]], m[i]) for i in range(5)], lift + .0028, .013)


def pocket_lines(S, name, panel, thread, pleat=False):
    for z in (name, name + 'F'):
        if z not in S.q['panels']: continue
        for k in [k for k in S.q['panels'][z].edge if k != 'top' or z == name]:
            e = line(S.q, z, k); S.stitches(z, S.inside(z, e, .003), thread); S.shade(z, e, .003, .84, .001); S.shade(panel, e, .009, .72, .003)
    p = S.q['panels'][name].p; lo, hi = p.min(0), p.max(0); S.stitches(name, np.array([[lo[0], hi[1] - .015], [hi[0], hi[1] - .015]]), thread)
    if pleat: m = (lo[0] + hi[0]) / 2; [S.line(name, np.array([[m + d, lo[1]], [m + d, hi[1]]]), .0014, -.8, soft=.0006) for d in (-.012, .012)]; [S.shade(name, np.array([[m + d, lo[1]], [m + d, hi[1]]]), .004, .85, .0012) for d in (-.012, .012)]


def shoulder_tabs(S, thread, button=(.30, .30, .30)):
    """Epaulettes: a strip along each shoulder seam, buttoned near the neck."""
    for n in ('frontL', 'frontR', 'back'):
        for k in S.q['panels'][n].edge:
            if {j.strip("'") for j in k.split('>')} != {'shoulder', 'neck'}: continue
            e = S.edge(n, *k.split('>')); e = e if abs(e[0][0]) > abs(e[-1][0]) else e[::-1]; e = np.array([e[0], e[0] + (e[-1] - e[0]) * .86]); i = S.inside(n, e, .020); S.fill(n, np.vstack([e, i[::-1]]), .9, gain=.86); S.stitches(n, S.inside(n, e, .017), thread); S.shade(n, i, .005, .68, .0015); S.shade(n, np.array([e[1], i[1]]), .004, .7, .001)
            if n != 'back': c = e[1] + (e[0] - e[1]) * .10; r = np.linspace(0, 6.283, 20); S.fill(n, c + .0055 * np.stack([np.cos(r), np.sin(r)], 1), .8, button)


def shield(S, n, c, r, colour, edge):
    """A blank badge."""
    o = np.array([[-1, 1], [0, 1.15], [1, 1], [1, .1], [.62, -.65], [0, -1.15], [-.62, -.65], [-1, .1]]) * r; S.fill(n, np.asarray(c) + o, .7, edge); S.fill(n, np.asarray(c) + o * .86, -.1, colour); S.shade(n, np.vstack([o, o[:1]]) + c, .003, .75, .001)


def shirt_paint(q, base, colour=(.60, .60, .59), button=(.52, .51, .48), stripe=None, pockets=0, tabs=False, badge=None, tie=None, bow=None, check=None, prints=None, pixels=2048):
    """Shirts with extras. pockets: 1 or 2 on the chest, tabs: epaulettes, tie and bow: colours, check: colour of a window check,
    prints: colours of large leaves (summer shirts)."""
    T = Trim(q); overlap(T); f, _ = middle(q, 'R'); H = np.ptp(f[:, 1]); step = (H - .10) / 6; top = f[0][1]; y0 = top - .105
    for s in ('L', 'R')[:pockets]: pocket(T, 'pocket' + s, 'front' + s, .050, y0, .105, .125, .045 if tabs else 0)
    if tie is not None: necktie(T, top)
    if bow is not None: ribbon_bow(T, top)
    T.buttons('button', [('lap', f[0] + [-.0005, -.055 - i * step]) for i in range(6)] + cuff_buttons(q)); T.done()
    S = Sheet(q, colour, pixels); S.trim = T; S.noise(.03, .012); S.noise(.0016, .02, (1, 6)); th = np.array(colour) * .80; skip = ('button', 'lap', 'collar', 'tieL', 'tieR', 'knotL', 'knotR') + tuple(f'bow{i}' for i in range(4))
    if stripe is not None or check is not None:
        for n, P in q['panels'].items():
            if n in skip and n not in ('lap', 'collar'): continue
            lo, hi = P.p.min(0), P.p.max(0); gap = .009 if stripe is not None else .024
            for x in np.arange(np.floor(lo[0] / gap) * gap, hi[0], gap): S.line(n, np.array([[x, lo[1]], [x, hi[1]]]), .0018, 0, stripe if stripe is not None else check, .75, .0002)
            if check is not None: [S.line(n, np.array([[lo[0], y], [hi[0], y]]), .0018, 0, check, .75, .0002) for y in np.arange(np.floor(lo[1] / gap) * gap, hi[1], gap)]
    if prints is not None:
        for n, P in q['panels'].items():
            if n in skip and n not in ('lap', 'collar'): continue
            leaves(S, n, prints)
    for n, P in q['panels'].items():
        if n in skip or n[:6] == 'pocket': continue
        for k in P.edge:
            if '>' not in k: continue
            x, y = (j.strip("'") for j in k.split('>')); e = S.edge(n, *k.split('>'))
            if {x, y} == {'cfNeck', 'cfHem'} or {x, y} == {'cbNeck', 'cbHem'}: continue
            if {x, y} <= {'cfHem', 'hem', 'cbHem'} or {x, y} == {'wristLeft', 'wristRight'} and 'cuffL' not in q['panels']: d = .008 if 'em' in x else .018; S.line(n, S.inside(n, e, d / 2), d, .3, soft=.001); S.stitches(n, S.inside(n, e, d), th); S.shade(n, e, .003, .85, .001); continue
            if n[:4] == 'cuff': S.stitches(n, S.inside(n, e, .005), th); k in ('b>c', 'd>a') and S.shade(n, e, .005, .72, .0015); continue
            seam(S, n, *k.split('>'), thread=th, rows=(.006,) if n[:4] != 'slee' and {x, y} != {'neck', 'cfNeck'} else (), gain=.88, dip=-.6, ridge=.2, wide=.008)
    creases(S, sleeves='cuffL' in q['panels']); y = q['panels']['back'].p[:, 1].max() - .088; l = np.array([[-.24, y], [.24, y]]); S.line('back', l, .0016, -.7, soft=.0006); S.shade('back', l, .005, .85); S.stitches('back', l + [0, .005], th)
    e, _ = middle(q, 'L'); S.stitches('frontL', e + [.013, 0], th); S.shade('frontL', e + [.016, 0], .003, .88, .001); S.stitches('lap', line(q, 'lap', 'out') + [.0035, 0], th); S.shade('frontR', f - [.018, 0], .008, .72, .002)
    for k in ('start', 'top', 'end'): e = line(q, 'collar', k); S.stitches('collar', S.inside('collar', e, .0075 if k == 'top' else .005), th); S.shade('collar', e, .003, .86, .001)
    G = q['panels']['collar']; S.shade('collar', G.p[G.j[4]], .004, 1.05, .002)
    for s in ('L', 'R')[:pockets]: pocket_lines(S, 'pocket' + s, 'front' + s, th, tabs)
    if tabs: shoulder_tabs(S, th)
    if badge is not None:
        for s in 'LR':
            P = q['panels']['sleeve' + s].p; shield(S, 'sleeve' + s, [0, P[:, 1].max() - .085], .030, badge, np.array(badge) * .3 + .35)
        shield(S, 'frontL', [.10, y0 + .035], .017, (.55, .50, .36), (.68, .62, .42)); S.fill('frontR', np.array([[-.055, y0 + .016], [-.125, y0 + .016], [-.125, y0 + .032], [-.055, y0 + .032]]), .6, np.array(badge) * .6)
    if tie is not None: tie_paint(S, tie)
    if bow is not None: bow_paint(S, bow)
    button_face(S, button); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 42, .6, 1.2), ('collar',))[:, None] * np.ones(3)
    return dict(weave='twill', amt=.16, fuzz=.08, rough=.86)


def leaves(S, n, colours, every=.085):
    """Large plain leaves, scattered evenly."""
    p = S.q['panels'][n].p; lo, hi = p.min(0) - .03, p.max(0) + .03; R = S.R
    for y in np.arange(lo[1], hi[1], every):
        for x in np.arange(lo[0], hi[0], every):
            c = np.array([x, y]) + R.uniform(-.022, .022, 2); a = R.uniform(0, 6.283); col = colours[R.integers(len(colours))]; L = R.uniform(.030, .050)
            for k in range(5):
                b = a + (k - 2) * .55; u = np.array([np.cos(b), np.sin(b)]); v = np.array([-u[1], u[0]]); l = L * (1 - .10 * abs(k - 2)); t = np.linspace(0, 1, 9); w = np.sin(t * np.pi) ** .8 * l * .13; S.fill(n, np.vstack([c + u * (t * l)[:, None] + v * w[:, None], (c + u * (t * l)[:, None] - v * w[:, None])[::-1]]), 0, col); S.line(n, np.array([c, c + u * l * .9]), .0008, 0, np.array(col) * .7)


def necktie(T, top):
    """A tie, one half on each front, hanging from the collar."""
    for s, g in (('L', 1), ('R', -1)):
        x = lambda *a: np.array([[g * p, top + q] for p, q in a]); high = lambda p: .0075 - .0035 * np.clip(abs(p[:, 0]) / .03, 0, 1)
        T.patch('tie' + s, 'front' + s, [('mid', x((0, -.030), (0, -.435)), 30), ('tip', x((0, -.435), (.036, -.385)), 4), ('out', x((.036, -.385), (.011, -.030)), 26), ('up', x((.011, -.030), (0, -.030)), 2)], high, .012, .002, open_=('mid',))
        T.patch('knot' + s, 'front' + s, [('mid', x((0, .006), (0, -.036)), 4), ('low', x((0, -.036), (.0105, -.034)), 2), ('out', x((.0105, -.034), (.019, .004)), 4), ('up', x((.019, .004), (0, .006)), 2)], lambda p: .0125 - .004 * np.clip(abs(p[:, 0]) / .018, 0, 1), .010, .003, open_=('mid',))


def tie_paint(S, colour, stripe=(.55, .53, .48)):
    for z in ('tieL', 'tieR', 'knotL', 'knotR'):
        p = S.q['panels'][z].p; lo, hi = p.min(0) - .004, p.max(0) + .004; S.fill(z, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), 0, colour)
        for y in np.arange(lo[1] - .1, hi[1] + .1, .030): S.line(z, np.array([[-.06, y - .045], [.06, y + .045]]), .0042, .1, stripe)
        S.shade(z, line(S.q, z, 'out'), .003, .75, .001)
        S.shade('front' + z[-1], line(S.q, z, 'out'), .010, .66, .004)


def ribbon_bow(T, top):
    """A flat school ribbon: two loops and two tails below the collar."""
    for i, (s, g) in enumerate((('L', 1), ('R', -1))):
        x = lambda *a: np.array([[g * p, top + q] for p, q in a])
        T.patch(f'bow{i}', 'front' + s, [('mid', x((0, -.012), (0, -.030)), 2), ('low', x((0, -.030), (.030, -.045), (.062, -.040)), 6), ('out', x((.062, -.040), (.066, -.020), (.058, .002)), 4), ('up', x((.058, .002), (.028, -.002), (0, -.012)), 6)], lambda p: .011 + .006 * np.sin(np.clip(abs(p[:, 0]) / .062, 0, 1) * np.pi), .010, .003, open_=('mid',))
        T.patch(f'bow{i + 2}', 'front' + s, [('mid', x((.002, -.026), (.010, -.118)), 8), ('low', x((.010, -.118), (.036, -.108)), 3), ('out', x((.036, -.108), (.012, -.026)), 8), ('up', x((.012, -.026), (.002, -.026)), 2)], .0055, .010, .002)


def bow_paint(S, colour):
    for i in range(4):
        z = f'bow{i}'; p = S.q['panels'][z].p; lo, hi = p.min(0) - .004, p.max(0) + .004; S.fill(z, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), 0, colour)
        for k in ('low', 'out', 'up'): S.shade(z, line(S.q, z, k), .003, .78, .001)
        S.shade('frontL' if i % 2 == 0 else 'frontR', line(S.q, z, 'low'), .010, .68, .004); S.shade(z, line(S.q, z, 'mid'), .012, .6, .004)


def safety(q, base, colour=(.62, .80, .06), tape=SILVER, trim=(.80, .26, .02), pixels=2048):
    """Safety vest: bright mesh with two silver bands around the body and one over each shoulder."""
    T = Trim(q); pocket(T, 'pocketL', 'frontL', .055, -.17, .095, .125); T.done(); S = Sheet(q, colour, pixels); S.trim = T; S.thread = np.array(trim) * .8; S.noise(.02, .02); low = q['panels']['back'].p[:, 1].min()
    edges(S, skip=('pocketL',), gain=.86, dip=-.5, ridge=.2)
    for n, y in ((BODY, low + .095), (BODY, low + .225)): across(S, y, .066, trim, .3, n); across(S, y, .050, tape, .3, n, np.array(tape) * .7); glint(S, y, .050, n)
    braces(S, .118, .064, trim); braces(S, .118, .050, tape)
    for n in BODY:                                                   # bound edges
        if n not in q['panels']: continue
        for k in q['panels'][n].edge:
            x, y = (j.strip("'") for j in k.split('>'))
            if {x, y} <= {'cfHem', 'hem', 'cbHem'} or {x, y} in ({'shoulder', 'armhole'}, {'neck', 'cfNeck'}, {'neck', 'cbNeck'}): e = S.edge(n, *k.split('>')); S.line(n, S.inside(n, e, .005), .011, .6, trim, soft=.0003); S.shade(n, S.inside(n, e, .012), .004, .8, .0012)
    zip_line(S, ('frontL', 'frontR'), tape=(.05, .05, .05)); pocket_lines(S, 'pocketL', 'frontL', np.array(colour) * .7); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 40, .6, 1.2))[:, None] * np.ones(3)
    return dict(weave='nylon', amt=.5, fuzz=0, rough=.75)


def hide(q, base, colour=(.050, .042, .038), metal=(.36, .35, .33), pixels=2048):
    """Leather jacket: panels with raised seams, a metal zip, slanted zip pockets."""
    T = Trim(q); T.done(); S = Sheet(q, colour, pixels); S.trim = T; S.thread = np.array(colour) * 1.6; S.noise(.05, .06); S.noise(.0035, .05); S.noise(.0014, .05)
    grain = np.asarray(fabric.Image.fromarray(S.R.normal(size=(pixels // 3,) * 2).astype('f4')).resize((pixels, pixels), 3)); S.h += grain * .035
    edges(S, rows=(.003, .009), thread=S.thread, gain=.78, dip=-1.1, ridge=.7, wide=.014); creases(S, 3.4, .011)
    for s, g in (('L', 1), ('R', -1)):
        n = 'front' + s; a, b = np.array([g * .085, -.33]), np.array([g * .135, -.45]); [S.stitches(n, np.array([a, b]) + [d, 0], S.thread) for d in (-.012, .012)]; S.line(n, np.array([a, b]), .008, .5, metal); S.shade(n, np.array([a, b]) + [g * .006, 0], .006, .6, .002)
        [S.line(n, a + (b - a) * u + np.array([[-.004, 0], [.004, 0]]), .0013, .4, np.array(metal) * 1.6) for u in np.arange(0, 1, .024)]
        y = np.array([[g * .19, -.150], [0, -.135]]); S.line(n, y, .0018, -1., soft=.0006); S.shade(n, y, .006, .75, .0015); S.stitches(n, y - [0, .004], S.thread)
    y = np.array([[-.24, -.12], [.24, -.12]]); S.line('back', y, .0018, -1., soft=.0006); S.shade('back', y, .006, .75, .0015); S.stitches('back', y - [0, .004], S.thread)
    zip_line(S, tape=np.array(colour) * .6, teeth=metal, wide=.012); S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 46, .55, 1.35))[:, None] * np.ones(3)
    return dict(weave='pores', amt=.40, fuzz=0, rough=.50)


def shell(q, base, colour=(.60, .60, .60), side=None, bands=(), tape=SILVER, yoke=None, pockets=0, rib=True, name=None, sleeves=None, snaps=None, pixels=2048, weave='nylon', rough=.62, amt=.35):
    """Zip jackets of thin cloth, with or without a hood. side: colour of stripes down the sleeves, bands: heights of reflective tape from the hem,
    yoke: colour of the shoulders, sleeves: colour of the sleeves, snaps: colour of press studs instead of the zip."""
    T = Trim(q)
    for s in 'LR'[:pockets]: pocket(T, 'pocket' + s, 'front' + s, .055, -.19, .110, .125, .045)
    T.done(); S = Sheet(q, colour, pixels); S.trim = T; S.thread = th = np.array(colour) * .72; S.noise(.03, .02); S.noise(.0016, .02); low = q['panels']['back'].p[:, 1].min()
    for n in ('sleeveL', 'sleeveR') if sleeves is not None else (): p = q['panels'][n].p; lo, hi = p.min(0) - .006, p.max(0) + .006; S.fill(n, np.array([lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]), 0, sleeves)
    if yoke is not None:
        for n in ('frontL', 'frontR', 'back'): S.fill(n, np.array([[-.4, -.165], [.4, -.165], [.4, .05], [-.4, .05]]), .2, yoke); l = np.array([[-.4, -.165], [.4, -.165]]); S.shade(n, l, .004, .75, .001); S.stitches(n, l + [0, .004], np.array(yoke) * .7)
    if 'hood' in q['panels']: hoodie_lines(S, th)
    edges(S, skip=('pocketL', 'pocketLF', 'pocketR', 'pocketRF', 'hood'), rows=(.0045,), thread=th, gain=.82, ends=() if 'rib0' in q['panels'] else ('hem', 'wrist')); creases(S, 3.2, .013)
    if side is not None:
        for s in 'LR':
            p = q['panels']['sleeve' + s].p; [S.line('sleeve' + s, np.array([[x, p[:, 1].min()], [x * .6, p[:, 1].max()]]), .011, .3, side, soft=.0003) for x in (-.012, .012)]
    for y in bands: across(S, low + y, .050, tape, .4, thread=np.array(tape) * .7); glint(S, low + y, .050)
    if bands: across(S, q['panels']['sleeveL'].p[:, 1].min() + .20, .050, tape, .4, ('sleeveL', 'sleeveR'), np.array(tape) * .7)
    for n in q['panels']:
        if n[:3] in ('rib', 'cuf') or n[:4] == 'neck' and rib: ribbing(S, n, .0042, 1.0, .80)
    for s, g in (('L', 1), ('R', -1)):
        n = 'front' + s; l = np.array([[g * .115, low + .175], [g * .155, low + .045]]); S.line(n, l, .0024, -1.3, soft=.0006); S.shade(n, l, .006, .62, .0015); S.stitches(n, l - [g * .006, 0], th)
        if s in 'LR'[:pockets]: pocket_lines(S, 'pocket' + s, n, th)
    if snaps is None: zip_line(S, names=('frontL', 'frontR') + (() if 'hood' in q['panels'] else ('neck0', 'neck3')))
    else:
        e = S.edge('frontL', 'cfNeck', 'cfHem'); S.stitches('frontL', S.inside('frontL', e, .026), th); S.shade('frontL', S.inside('frontL', e, .001), .005, .62, .0015); c = np.linspace(0, 6.283, 24); m = S.inside('frontL', e, .013); L = tops_paint.width(m)
        for u in np.linspace(.020, L[-1] - .020, 6): o = tops_paint.at(m, u); S.shade('frontL', o + .0085 * np.c_[np.cos(c), np.sin(c)], .003, .7, .001); S.fill('frontL', o + .0072 * np.c_[np.cos(c), np.sin(c)], 1.4, snaps); S.fill('frontL', o + .0030 * np.c_[np.cos(c), np.sin(c)], -.6, np.array(snaps) * .8)
    S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 42, .6, 1.2), ('hood',) if 'hood' in q['panels'] else (), .72, .03)[:, None] * np.ones(3)
    return dict(weave=weave, amt=amt, fuzz=0 if weave == 'nylon' else .25, rough=rough)


def jersey_top(q, base, colour=(.60, .60, .59), stripes=None, number=None, pocket_=False, ribs=True, weave='knit', pixels=2048):
    """Pull-on tops: T-shirts with stripes, tanks and scrubs."""
    T = Trim(q)
    if pocket_: pocket(T, 'pocketL', 'front', .045, -.20, .105, .120)
    T.done(); S = Sheet(q, colour, pixels); S.trim = T; S.noise(.03, .012); th = np.array(colour) * .82
    if stripes is not None:
        c, wide, gap = stripes
        for n in q['panels']:
            if n[:3] in ('nec', 'cuf', 'rib'): continue
            p = q['panels'][n].p; lo, hi = p.min(0), p.max(0)            # only inside the panel's own box: its neighbours lie close by on the sheet
            for y in np.arange(-.10 if n in BODY else hi[1] - .06, lo[1] + .012, -gap): S.line(n, np.array([[lo[0], y], [hi[0], y]]), wide, 0, c, soft=.0002)
    edges(S, skip=('pocketL',), ends=('hem', 'wrist') + (() if 'cuffL0' in q['panels'] else ('armhole',) if 'sleeveL' not in q['panels'] else ()), thread=th, gain=.88, dip=-.6, ridge=.15, wide=.006); creases(S, 2.4, sleeves=False)
    for n in q['panels']:
        if n[:3] in ('nec', 'cuf') and ribs: ribbing(S, n, .0030, .5, .9); S.shade(n, S.edge(n, 'd', 'c'), .004, .75, .001)
    if 'neck0' not in q['panels']:                                   # a bound neckline
        for n in ('front', 'back'):
            for k in q['panels'][n].edge:
                if {j.strip("'") for j in k.split('>')} in ({'neck', 'cfNeck'}, {'neck', 'cbNeck'}): e = S.edge(n, *k.split('>')); S.line(n, S.inside(n, e, .011), .022, .5, soft=.0008); S.stitches(n, S.inside(n, e, .021), th); S.shade(n, S.inside(n, e, .024), .004, .82, .001)
    if pocket_: pocket_lines(S, 'pocketL', 'front', th)
    S.save(base); q['c'] = T.fold(np.clip(1 + folds(q) * 42, .6, 1.2))[:, None] * np.ones(3)
    return dict(weave=weave, amt=.22, fuzz=.10, rough=.92)


def bib_cloth(q, base, paint='cotton', metal=(.42, .40, .36), ties=False, pixels=2048, **look):
    """Dungarees and aprons: the parts above the waistband and the straps."""
    def extra(S, th, colour):
        for n in ('bib', 'bibB'):
            if n not in q['panels']: continue
            for e, d in (('lowL>topL', .008), ('topR>lowR', .008), ('topL>topR', .018)): l = S.edge(n, *e.split('>')); S.line(n, S.inside(n, l, d / 2), d, .5, soft=.0008); S.stitches(n, S.inside(n, l, d), th); S.shade(n, l, .003, 1.1, .001)
            S.shade(n, S.edge(n, 'lowR', 'm'), .006, .75, .002); S.shade(n, S.edge(n, 'm', 'lowL'), .006, .75, .002)
        h = q['panels']['bib'].p[:, 1].max(); w = .16; b = np.array([[-w / 2, h - .055], [w / 2, h - .055], [w / 2, h - .19], [-w / 2, h - .19]]); S.fill('bib', b, .8, gain=1.03); r = np.vstack([b, b[:1]]); [S.stitches('bib', (r[i:i + 2] - b.mean(0)) * .965 + b.mean(0), th) for i in range(4)]; S.shade('bib', r[:2], .004, .65, .0012); S.shade('bib', r[1:], .005, .76, .0016); S.stitches('bib', b[:2] - [0, .014], th)
        for s in 'LR':
            z = 'strap' + s
            if z not in q['panels']: continue
            p = q['panels'][z].p; lo, hi = p.min(0), p.max(0); [S.stitches(z, np.array([[x * .74, lo[1]], [x * .74, hi[1]]]), th) for x in (lo[0], hi[0])]
            if 'bibB' in q['panels']: c = np.array([0, .030]); o = np.linspace(0, 6.283, 20); S.fill(z, np.array([[-.016, .012], [.016, .012], [.016, .052], [-.016, .052]]), .9, metal); S.fill(z, np.array([[-.010, .034], [.010, .034], [.010, .046], [-.010, .046]]), -1, colour); S.fill(z, [0, .023] + .007 * np.stack([np.cos(o), np.sin(o)], 1), .9, np.array(metal) * 1.25)
    if paint == 'apron':
        colour = look.get('colour', (.60, .59, .56)); S = Sheet(q, colour, pixels); S.noise(.03, .02); S.noise(.0018, .02, (1, 6)); th = np.array(colour) * .74
        for i in range(4): p = q['panels'][f'band{i}'].p; lo, hi = p.min(0), p.max(0); [S.stitches(f'band{i}', np.array([[lo[0], y], [hi[0], y]]), th) for y in (.003, hi[1] - .003)]; S.shade(f'band{i}', np.array([[lo[0], 0], [hi[0], 0]]), .005, .78, .0015)
        for e in ('wl>hl', 'hl>hr', 'hr>wr'): l = S.edge('skirt', *e.split('>')); S.line('skirt', S.inside('skirt', l, .007), .014, .4, soft=.0008); S.stitches('skirt', S.inside('skirt', l, .014), th); S.shade('skirt', l, .003, .85, .001)
        b = np.array([[-.17, -.07], [.17, -.07], [.17, -.25], [-.17, -.25], [-.17, -.07]]); S.fill('skirt', b[:4], .8, gain=1.03); S.shade('skirt', b[:2], .004, .65, .0012); S.shade('skirt', b[1:], .005, .76, .0016); [S.stitches('skirt', (b[i:i + 2] - b[:4].mean(0)) * .975 + b[:4].mean(0), th) for i in range(4)]; S.stitches('skirt', np.array([[0, -.07], [0, -.25]]), th)
        extra(S, th, colour); return bottoms_paint.finish(S, q, base, 34, .65, 1.2, weave='twill', amt=.45, fuzz=.06, rough=.9)
    old = Sheet.save                                                 # the trousers are painted as usual, the bib just before saving
    def save(S, b): extra(S, np.array(look.get('thread', np.array(look.get('colour', look.get('wash', (.6, .6, .6)))) * .72)), np.array(look.get('colour', look.get('wash', (.62, .60, .55))))); old(S, b)
    Sheet.save = save
    try: return getattr(fabric, paint)(q, base, pixels=pixels, **look)
    finally: Sheet.save = old


PAINTS = dict(shirt_paint=shirt_paint, safety=safety, hide=hide, shell=shell, jersey_top=jersey_top, bib_cloth=bib_cloth)

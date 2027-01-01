"""Which panels of a FreeSewing design are used, how they are sewn and where they start around the body."""
import json
import os
import subprocess
import tempfile
import numpy as np
import sew

HERE = os.path.dirname(os.path.abspath(__file__))


def draft(home, design, sizes, options):
    """home: folder where the @freesewing packages are installed."""
    with tempfile.TemporaryDirectory() as d:
        f = {k: f'{d}/{k}.json' for k in ('sizes', 'options', 'out')}
        json.dump(sizes, open(f['sizes'], 'w')); json.dump(options, open(f['options'], 'w'))
        subprocess.run(['node', f'{HERE}/pattern.mjs', home, design, f['sizes'], f['options'], f['out']], check=True)
        return json.load(open(f['out']))


class Piece:
    """An outline as named lines between named corners. y points up."""

    def __init__(self, steps=None, corners=None, lines=None):
        if lines is not None: self.lines = lines; return
        pts, names = [], []
        for nm, p in steps:
            for q in p: pts.append(q); names.append([])
            names[-1] = nm
        pts = np.array(pts) * [1, -1]
        if np.linalg.norm(pts[0] - pts[-1]) < 1e-6: names[0] = names[0] + names[-1]; pts, names = pts[:-1], names[:-1]
        at = [next(i for i, n in enumerate(names) if c in n) for c in corners]; k = at[0]; N = len(pts); at = [(i - k) % N for i in at] + [N]; pts = np.roll(pts, -k, 0)
        if at[1] > at[2]: raise ValueError('corners run the other way')
        pts = np.vstack([pts, pts[:1]]); self.lines = [((corners[i], corners[(i + 1) % len(corners)]), pts[at[i]:at[i + 1] + 1]) for i in range(len(corners))]

    def split(self, a, b, name, where):
        """Break line a..b at the point for which where(points) is smallest."""
        i = next(i for i, (k, _) in enumerate(self.lines) if set(k) == {a, b}); (a, b), p = self.lines[i]; j = int(np.clip(np.argmin(where(p)), 1, len(p) - 2))
        self.lines[i:i + 1] = [((a, name), p[:j + 1]), ((name, b), p[j:])]
        return self

    def unfold(self, a, b):
        """The line a..b is the fold of the cloth: open the piece. Mirrored corners get a trailing '."""
        i = next(i for i, (k, _) in enumerate(self.lines) if set(k) == {a, b}); L = self.lines[i + 1:] + self.lines[:i]; x = self.lines[i][1][0, 0]
        m = lambda n: n if n in (a, b) else n + "'"
        M = [((m(k[1]), m(k[0])), (p * [-1, 1] + [2 * x, 0])[::-1]) for k, p in L[::-1]]
        return Piece(lines=L + M)

    def mirror(self):
        return Piece(lines=[((k[1], k[0]), (p * [-1, 1])[::-1]) for k, p in self.lines[::-1]])

    def line(self, a, b):
        return next(p if k == (a, b) else p[::-1] for k, p in self.lines if set(k) == {a, b})

    def corner(self, a):
        return next(p[0] for k, p in self.lines if k[0] == a)


def box(w, h):
    c = dict(a=(-w / 2, h), b=(w / 2, h), c=(w / 2, 0), d=(-w / 2, 0)); k = 'abcd'
    return Piece(lines=[((k[i], k[(i + 1) % 4]), np.array([c[k[i]], c[k[(i + 1) % 4]]])) for i in range(4)])


def assemble(pieces, seams, places, step):
    """seams: ((piece, from, to), (piece, from, to)). Both sides of a seam get the same number of points."""
    count = {}; step = places.pop('step', step)                     # a garment may ask for a wider mesh
    for a, b in seams:
        n = max(2, int(round(max(length(pieces[q].line(x, y)) for q, x, y in (a, b)) / step)))
        for q, x, y in (a, b): count[q, frozenset((x, y))] = n
    panels, flip = {}, lambda q, x, y: (q, '>'.join(k)) if (k := next(k for k, _ in pieces[q].lines if set(k) == {x, y})) == (x, y) else (q, '>'.join(k), 1)
    for name, q in pieces.items():
        E = [('>'.join(k), p, count.get((name, frozenset(k))) or max(2, int(round(length(p) / step)))) for k, p in q.lines]
        panels[name] = sew.Panel(name, E, places[name], step)
    S = []
    for a, b in seams:
        a, b = flip(*a), flip(*b); S.append((a[:2], b[:2], len(a) != len(b)))
    return list(panels.values()), S


def length(p):
    return np.linalg.norm(np.diff(p, axis=0), axis=1).sum()


def flat(x, y, z, sx=1.):
    return lambda p: np.c_[x + p[:, 0] * sx, y + p[:, 1], np.full(len(p), z)]


def ring(centre, y, width, turn=0., slim=1.):
    """A strip closed around an upright axis."""
    r = width / 6.283
    return lambda p: np.c_[centre[0] + r * np.sin(p[:, 0] / width * 6.283 + turn), y + p[:, 1], centre[1] + slim * r * np.cos(p[:, 0] / width * 6.283 + turn)]


def sleeve(b, side, start, width, least=.062):
    """Wrap a panel around the arm. Panel y is measured from `start` metres below the shoulder joint."""
    J = b['J']; c = [J[f'{k}.{side}'] for k in ('UpperArm', 'LowerArm', 'Wrist')]; c.append(c[2] + (c[2] - c[1])); s = np.r_[0, np.cumsum([np.linalg.norm(c[i + 1] - c[i]) for i in range(3)])]
    g = 1 if side == 'L' else -1

    def place(p):
        d = start - p[:, 1]; i = np.clip(np.searchsorted(s, d, 'right') - 1, 0, 2); C = np.array(c); u = sew.unit(C[1:] - C[:-1])
        for _ in range(1): U = sew.unit(np.stack([np.interp(d, (s[:3] + s[1:]) / 2, u[:, k]) for k in range(3)], 1))
        o = C[i] + u[i] * (d - s[i])[:, None]; f = np.array([0, 0, 1.]); a = sew.unit(np.cross(f, U) * g); a = a * np.sign((a * [g, .5, 0]).sum(1, keepdims=True)); h = sew.unit(np.cross(U, a)); h = h * np.sign(h[:, 2:])
        t = p[:, 0] / width * 6.283; r = max(width / 6.283, least)
        return o + r * (np.cos(t)[:, None] * a + np.sin(t)[:, None] * h)
    return place


def sweater(home, b, m, at, step=.011, rib=.055, collar=.024, cuff=.055, snug=(.9, .88, 1.06), split=False, turn=0., stand=.16, design='sven', **options):
    """Knit, sweatshirt or, with split=True, a jacket or coat that opens in front.

    rib, collar, cuff: heights of the bands (0 leaves one out). snug: how tight hem, neck and wrist bands are.
    turn: height at which a collar folds over and falls outside. design: a FreeSewing design, or a function that drafts the panels.
    """
    D = design(home, m, options) if callable(design) else draft(home, design, m, options); H = at['hps']; P, S, X = {}, [], {}; half = Piece(D['front'], ['cfHem', 'hem', 'armhole', 'shoulder', 'neck', 'cfNeck'])
    P['back'] = Piece(D['back'], ['cbHem', 'hem', 'armhole', 'shoulder', 'neck', 'cbNeck']).unfold('cbNeck', 'cbHem'); z = flat(0, H[1], at['zc'] + stand)
    if split: P['frontL'], P['frontR'] = half, half.mirror(); X['frontL'] = X['frontR'] = z; S.append((('frontL', 'cfNeck', 'cfHem'), ('frontR', 'cfNeck', 'cfHem')))
    else: P['front'] = half.unfold('cfNeck', 'cfHem'); X['front'] = z
    X['back'] = flat(0, H[1], at['zc'] - stand); left = half.corner('hem')[0] > 0
    front = {'': ('frontL', ''), "'": ('frontR', '')} if split else {'': ('front', ''), "'": ('front', "'")}
    for q in ('', "'"):
        f, e = front[q]; S += [((f, x + e, y + e), ('back', x + q, y + q)) for x, y in (('hem', 'armhole'), ('shoulder', 'neck'))]
    for side, q in (('L', ''), ('R', "'")):
        A = Piece(D['sleeve'], ['wristRight', 'bicepsRight', 'bicepsLeft', 'wristLeft']).split('bicepsRight', 'bicepsLeft', 'tip', lambda p: abs(p[:, 0])); f, e = front[q]
        n = 'sleeve' + side; P[n] = A; w = np.ptp([A.corner('bicepsRight')[0], A.corner('bicepsLeft')[0]]); tip = A.corner('tip')[1]
        X[n] = sleeve(b, side, tip * .45, w)
        S += [((n, 'tip', 'bicepsRight'), (f, 'shoulder' + e, 'armhole' + e)), ((n, 'tip', 'bicepsLeft'), ('back', 'shoulder' + q, 'armhole' + q)), ((n, 'bicepsRight', 'wristRight'), (n, 'bicepsLeft', 'wristLeft'))]
        if cuff:
            c = 'cuff' + side; cw = m['wrist'] / 1000 * snug[2]; P[c] = box(cw, cuff); X[c] = sleeve(b, side, tip * .45 - A.corner('wristLeft')[1] + cuff, cw, .045)
            S += [((c, 'a', 'b'), (n, 'wristLeft', 'wristRight')), ((c, 'a', 'd'), (c, 'b', 'c'))]
    (r, e), (l, _) = front["'"], front['']
    if rib: strip(P, S, X, step, [(r, 'hem' + e, 'cfHem'), (l, 'cfHem', 'hem'), ('back', 'hem', 'cbHem'), ('back', 'cbHem', "hem'")], 'rib', rib, snug[0], False)
    if collar and split: strip(P, S, X, step, [(l, 'cfNeck', 'neck'), ('back', 'neck', 'cbNeck'), ('back', 'cbNeck', "neck'"), (r, 'neck', 'cfNeck')], 'neck', collar, snug[1], True, bool(not turn), turn, (0, at['zc']))
    elif collar: strip(P, S, X, step, [(r, 'neck' + e, 'cfNeck'), (l, 'cfNeck', 'neck'), ('back', 'neck', 'cbNeck'), ('back', 'cbNeck', "neck'")], 'neck', collar, snug[1], True)
    return P, S, X, []


def strip(P, S, X, step, chain, name, height, ratio, up, closed=True, turn=0., centre=(0, 0)):
    """A band of cloth (ribbing, waistband, neckband) sewn onto a chain of lines that runs once around the body."""
    n = len(chain)
    for i, (q, a, b) in enumerate(chain):
        line = P[q].line(a, b); w = length(line) * ratio; k = f'{name}{i}'; P[k] = box(w, height)
        at = X[q](line); u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; u /= u[-1]

        def place(p, at=at, u=u, w=w):
            r = np.stack([np.interp(p[:, 0] / w + .5, u, at[:, c]) for c in range(3)], 1); y = p[:, 1] - (0 if up else height)
            if turn: d = r[:, [0, 2]] - centre; d = d / np.linalg.norm(d, axis=1, keepdims=True); out = np.clip((y - turn) / .02, 0, 1) * .022; r[:, [0, 2]] += d * out[:, None]; y = np.where(y > turn, 2 * turn - y, y)
            r[:, 1] += y
            return r
        X[k] = place; S.append(((k, 'd', 'c') if up else (k, 'a', 'b'), (q, a, b)))
        if closed or i < n - 1: S.append(((k, 'b', 'c'), (f'{name}{(i + 1) % n}', 'a', 'd')))


def leg(b, q, side, g, waist, z):
    """Hang a trouser half: the middle seam on the body's middle, the leg part in front of or behind its own leg."""
    J = b['J']; w, f, o, i = (q.corner(k) for k in ('styleWaistIn', 'fork', 'floorOut', 'floorIn')); top = waist - max(w[1], q.corner('styleWaistOut')[1])
    hip, knee, foot = (J[f'{k}.{side}'] for k in ('UpperLeg', 'LowerLeg', 'Foot')); mid = (o[0] + i[0]) / 2
    ys = np.array([o[1], knee[1] - top, f[1], (w[1] + f[1]) / 2, w[1]]); xs = np.array([foot[0] - mid, knee[0] - mid, -f[0] - .01 * g, -w[0] - (f[0] - w[0]) * .3, -w[0]])
    return lambda p: np.c_[p[:, 0] + np.interp(p[:, 1], ys, xs), top + p[:, 1], np.full(len(p), z)]


def taper(p, knee, floor, k, h):
    """Narrow a trouser half around its own middle: k at the knee, h at the hem."""
    f = np.interp(p[:, 1], [floor[1], knee, knee + .32], [h, k, 1]); return np.c_[floor[0] + (p[:, 0] - floor[0]) * f, p[:, 1]]


def trousers(home, b, m, at, step=.011, band=.038, narrow=(.96, .92), **options):
    """Two legs of a tailored trouser block, joined at the middle, with a waistband."""
    D = draft(home, 'titan', m, options); P, S, X = {}, [], {}
    F = Piece(D['front'], ['styleWaistOut', 'floorOut', 'floorIn', 'fork', 'styleWaistIn']); B = Piece(D['back'], ['fork', 'floorIn', 'floorOut', 'styleWaistOut', 'styleWaistIn'])
    for side, g in (('L', 1), ('R', -1)):
        for k, q, z in (('F', F, .15), ('B', B, -.15)):
            c = (q.corner('floorOut') + q.corner('floorIn')) / 2; q = Piece(lines=[(n, taper(p, q.corner('styleWaistIn')[1] - m['waistToKnee'] / 1000, c, *narrow)) for n, p in q.lines])
            if (q.corner('floorOut')[0] - q.corner('floorIn')[0]) * g < 0: q = q.mirror()
            P[k + side] = q; X[k + side] = leg(b, q, side, g, at['waist'] - band, at['zc'] + z)
        S += [(('F' + side, 'styleWaistOut', 'floorOut'), ('B' + side, 'styleWaistOut', 'floorOut')), (('F' + side, 'fork', 'floorIn'), ('B' + side, 'fork', 'floorIn'))]
    S += [((k + 'L', 'fork', 'styleWaistIn'), (k + 'R', 'fork', 'styleWaistIn')) for k in 'FB']
    ring_ = [('FL', 'styleWaistIn', 'styleWaistOut'), ('BL', 'styleWaistOut', 'styleWaistIn'), ('BR', 'styleWaistIn', 'styleWaistOut'), ('FR', 'styleWaistOut', 'styleWaistIn')]
    strip(P, S, X, step, ring_, 'band', band, .985, True)
    return P, S, X, [(f'band{i}', 'c>d', .25) for i in range(4)]


def puffer(home, b, m, at, step=.011, **options):
    o = dict(split=True, rib=.022, collar=.075, cuff=.022, snug=(.86, .97, 1.35), chestEase=.34, hipsEase=.34, bicepsEase=.62, shoulderEase=.04, lengthBonus=.19, cuffEase=.75); o.update(options)
    return sweater(home, b, m, at, step, **o)


def turned_collar(q, field, centre, build, **k):
    """Collar, lapel or hood of a draped garment, shaped by the function named in COLLARS."""
    return build(q, field, centre[1], **k)


COLLARS = {}
GARMENTS = dict(puffer=puffer, sweater=sweater, trousers=trousers)
import tops  # noqa: E402  upper body clothes add themselves to the lists above
import bottoms          # noqa: E402  more lower body cuts
import hanbok           # noqa: E402,F401
import tops_more        # noqa: E402,F401  work, school and summer clothes
GARMENTS |= dict(trousers=bottoms.trousers, skirt=bottoms.skirt, dress=bottoms.dress)

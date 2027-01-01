"""Carves the stone figures of the royal tombs: civil official, general, horse, sheep, tiger.

Each figure is a smooth union of simple solids on a fine grid, turned into a mesh and thinned out. What the thinning loses
in folds and faces stays in the corners as shade (how open the stone is to the sky there, read from the same grid).
Proportions follow what the tombs share: heads as large as a quarter of the figure, sleeves down to the knees, hands before the chest
with a tablet or on a planted sword, animals with the stone left standing between their legs. Not measured from any single statue: estimates.

  python3 scripts/palaces/carve_tomb_figures.py     needs numpy, scipy, scikit-image, fast-simplification

Writes data/palaces/tomb-figures.json (metres, +u the way the figure looks, y up from its plinth), read by scripts/blender/gen_palaces.py.
"""
import json
import os

import fast_simplification
import numpy as np
from scipy.ndimage import label
from skimage.measure import marching_cubes

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'data/palaces/tomb-figures.json')
STEP = .02


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


class Stone:
    """Points of the grid and the solid so far. x forward, y up, z to the side. Everything is mirrored in z."""

    def __init__(self, x, y, z):
        self.lo = np.array([x[0], y[0], -z])
        ax = [np.arange(a, b + STEP, STEP) for a, b in (x, y, (-z, z))]
        self.X, self.Y, self.S = np.meshgrid(*ax, indexing='ij')
        self.Z = np.abs(self.S)
        self.d = np.full(self.X.shape, 9.)

    def at(self, c, tilt=0., yaw=0.):
        """Coordinates round c, turned by tilt in the x y plane (nose up is positive) and by yaw in the x z plane"""
        x, y, z = self.X - c[0], self.Y - c[1], self.Z - c[2]
        ca, sa = np.cos(tilt), np.sin(tilt)
        x, y = x * ca + y * sa, -x * sa + y * ca
        ca, sa = np.cos(yaw), np.sin(yaw)
        return x * ca + z * sa, y, -x * sa + z * ca

    def add(self, d, k=.04): self.d = smin(self.d, d, k)
    def cut(self, d, k=.02): self.d = -smin(-self.d, d, k)

    def egg(self, c, r, tilt=0., yaw=0.):
        x, y, z = self.at(c, tilt, yaw)
        q = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
        return (q - 1) * min(r)

    def block(self, c, r, soft=.03, tilt=0., yaw=0.):
        q = [np.abs(a) - (b - soft) for a, b in zip(self.at(c, tilt, yaw), r)]
        return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - soft

    def limb(self, a, b, ra, rb):
        a, b = np.array(a, float), np.array(b, float)
        v = b - a
        t = np.clip(((self.X - a[0]) * v[0] + (self.Y - a[1]) * v[1] + (self.Z - a[2]) * v[2]) / (v @ v), 0, 1)
        return np.sqrt((self.X - a[0] - t * v[0]) ** 2 + (self.Y - a[1] - t * v[1]) ** 2 + (self.Z - a[2] - t * v[2]) ** 2) - ra - (rb - ra) * t

    def column(self, rows, power=2.6, folds=0.):
        """Upright body: rows of height, half depth, half width, how far forward"""
        h, dx, dz, cx = np.array(rows, float).T
        y = np.clip(self.Y, h[0], h[-1])
        a, b, c = (np.interp(y, h, q) for q in (dx, dz, cx))
        x = np.abs(self.X - c) / a
        q = (x ** power + (self.Z / b) ** power) ** (1 / power)
        side = (q - 1) * np.minimum(a, b)
        if folds: side = side + folds * np.cos(np.arctan2(self.S, self.X - c) * 14) * np.clip((1.2 - self.Y) / 1., 0, 1)
        return np.maximum(side, np.maximum(h[0] - self.Y, self.Y - h[-1]))


def face(s, y, x, wide=1., fierce=0.):
    """Brow, nose, eyes, mouth and long ears on a head whose front is at x, eyes at height y"""
    s.add(s.block((x - .015, y + .075, .085), (.035, .022 + .008 * fierce, .085), .015, yaw=.25), .03)
    s.add(s.egg((x + .02, y - .035, 0), (.05, .095, .042 * wide)), .03)
    s.add(s.egg((x + .03, y - .085, .02), (.035, .03, .032 * wide)), .02)
    s.add(s.egg((x - .02, y + .015, .09), (.03 + .015 * fierce, .026 + .012 * fierce, .048)), .008)
    s.cut(s.block((x + .01, y - .165, 0), (.05, .009, .07 * wide), .008), .012)
    s.add(s.egg((x - .02, y - .225, 0), (.05, .045, .08)), .03)
    s.add(s.egg((x - .22, y - .03, .245 * wide), (.05, .14, .035)), .02)


def official():
    s = Stone((-.62, .72), (-.04, 2.98), .72)
    s.add(s.column([(0, .37, .46, 0), (.5, .35, .43, 0), (1.05, .33, .42, 0), (1.55, .34, .49, 0), (1.8, .31, .49, -.01), (1.97, .23, .36, -.02), (2.05, .17, .2, 0)], 2.7, .014))
    s.add(s.egg((.3, .03, .17), (.2, .09, .12)), .03)  # shoes under the hem
    # Arms, and sleeves that hang to the knees
    s.add(s.limb((-.02, 1.72, .42), (.06, 1.3, .47), .17, .16), .08)
    s.add(s.limb((.06, 1.3, .47), (.42, 1.48, .1), .16, .13), .06)
    s.add(s.block((.2, 1.02, .37), (.29, .42, .09), .07, yaw=-.85), .08)
    s.add(s.limb((.02, .68, .46), (.4, .64, .17), .1, .09), .08)
    for x, z in ((.13, .55), (.32, .4)): s.cut(s.limb((x, .6, z), (x + .03, 1.2, z), .02, .008), .04)
    s.add(s.egg((.45, 1.55, .0), (.1, .13, .16)), .04)
    s.add(s.block((.5, 1.68, 0), (.03, .3, .08), .015, tilt=.12), .01)  # the tablet
    # Belt on the back
    s.add(s.block((-.33, 1.2, 0), (.05, .05, .36), .02), .02)
    # Head and court hat of two steps
    s.add(s.egg((.03, 2.27, 0), (.245, .33, .25)), .05)
    s.add(s.egg((.06, 2.12, 0), (.2, .19, .2)), .05)
    face(s, 2.3, .26)
    s.add(s.block((0, 2.57, 0), (.255, .13, .262), .07), .03)
    s.add(s.block((-.08, 2.76, 0), (.17, .17, .225), .07), .02)
    s.add(s.limb((-.24, 2.5, .1), (-.27, 2.36, .2), .035, .03), .02)  # tails of the hat, laid against the back
    return s, 820


def general():
    s = Stone((-.66, .76), (-.04, 3.16), .8)
    s.add(s.column([(0, .36, .45, 0), (.5, .37, .47, 0), (.54, .42, .53, 0), (.8, .41, .51, 0), (1.12, .37, .46, 0), (1.15, .4, .49, 0), (1.27, .4, .49, 0), (1.3, .37, .47, 0), (1.6, .38, .54, 0), (1.85, .33, .53, -.01), (2.02, .23, .36, -.02), (2.1, .18, .2, 0)], 2.7))
    s.cut(s.block((.36, .24, 0), (.1, .3, .03), .02), .03)  # between the boots
    s.add(s.egg((.3, .04, .2), (.22, .1, .14)), .03)
    # Armour: hem, skirt plates, belt, collar
    for y in (.72, .9): s.cut(np.maximum(np.abs(s.Y - y) - .012, -.03 - s.d), .015)  # rows of plates
    # Shoulder guards, arms, both hands on the sword
    s.add(s.block((-.01, 1.74, .53), (.23, .2, .09), .07), .05)
    s.add(s.limb((0, 1.6, .5), (.12, 1.26, .5), .17, .16), .06)
    s.add(s.limb((.12, 1.26, .5), (.45, 1.38, .1), .16, .12), .06)
    s.add(s.egg((.5, 1.42, .0), (.12, .14, .15)), .03)
    s.add(s.block((.55, .66, 0), (.04, .66, .065), .02), .02)  # planted sword and its guard
    s.add(s.block((.54, 1.27, 0), (.06, .035, .15), .02), .015)
    s.add(s.egg((.52, 1.62, 0), (.06, .07, .06)), .02)
    # Head, helmet with neck guard and spike
    s.add(s.egg((.04, 2.32, 0), (.25, .3, .26)), .05)
    s.add(s.egg((.08, 2.16, 0), (.2, .18, .22)), .05)
    face(s, 2.36, .285, 1.2, 1.)
    s.add(s.egg((-.08, 2.26, .2), (.23, .33, .12)), .03)
    s.add(np.maximum(s.egg((0, 2.52, 0), (.31, .34, .32)), 2.5 - s.Y), .015)
    s.add(np.maximum(s.egg((0, 2.52, 0), (.335, .3, .345)), np.abs(s.Y - 2.53) - .035), .01)
    s.add(s.limb((0, 2.84, 0), (0, 3.04, 0), .07, .035), .04)
    s.add(s.egg((0, 2.97, 0), (.065, .05, .065)), .02)
    return s, 860


def horse():
    s = Stone((-1.02, 1.2), (-.04, 1.72), .46)
    s.add(s.egg((-.02, .84, 0), (.74, .29, .3)))
    s.add(s.egg((-.5, .88, .06), (.3, .31, .24)), .08)
    s.add(s.egg((.42, .9, .05), (.27, .32, .23)), .08)
    for x, knee in ((-.62, -.05), (.48, .03)):
        s.add(s.limb((x, .8, .17), (x + knee, .4, .19), .15, .095), .06)
        s.add(s.limb((x + knee, .4, .19), (x + knee * .4, .06, .19), .09, .08), .03)
        s.add(s.block((x + knee * .4 + .02, .05, .19), (.13, .075, .105), .03), .02)
    s.add(s.block((-.06, .36, 0), (.5, .4, .13), .04), .05)  # the stone is left standing between the legs
    s.add(s.limb((.5, 1.02, 0), (.8, 1.34, 0), .23, .165), .09)  # neck
    s.add(s.limb((.8, 1.38, 0), (1.03, 1.14, 0), .15, .095), .05)  # head, held low
    s.add(s.egg((.88, 1.28, .05), (.13, .14, .1)), .04)
    s.add(s.egg((1.07, 1.11, .0), (.08, .085, .085)), .04)
    s.add(s.egg((.9, 1.38, .115), (.035, .03, .02)), .012)
    s.cut(s.egg((1.13, 1.13, .05), (.025, .02, .018)), .01)
    s.cut(s.block((1.1, 1.055, 0), (.07, .008, .1), .008), .01)
    s.add(s.egg((.73, 1.56, .08), (.045, .11, .035), .2), .02)
    for t in np.linspace(0, 1, 6):  # mane in locks
        s.add(s.egg((.33 + .38 * t, 1.17 + .35 * t, .02), (.09, .075, .055), .7), .015)
    s.add(s.limb((-.77, 1.0, 0), (-.85, .3, 0), .075, .09), .04)
    return s, 560


def sheep():
    s = Stone((-.8, 1.0), (-.04, 1.12), .4)
    s.add(s.egg((-.05, .53, 0), (.62, .27, .27)))
    s.add(s.egg((-.4, .54, .04), (.25, .27, .22)), .07)
    for x in (-.44, .33):
        s.add(s.limb((x, .5, .14), (x, .06, .15), .1, .07), .04)
        s.add(s.block((x + .02, .035, .15), (.09, .055, .075), .02), .02)
    s.add(s.block((-.05, .22, 0), (.42, .26, .12), .04), .04)
    s.add(s.limb((.38, .66, 0), (.6, .86, 0), .18, .14), .07)
    s.add(s.limb((.6, .88, 0), (.82, .74, 0), .135, .08), .04)
    s.add(s.egg((.66, .9, .09), (.03, .025, .02)), .01)
    s.cut(s.block((.86, .7, 0), (.06, .007, .08), .007), .01)
    # Horns curl once, lying close to the cheeks
    a = np.linspace(-.6, 3.9, 9)
    P = [(.55 - .085 * np.cos(t), .845 + .09 * np.sin(t), .13 + .006 * i) for i, t in enumerate(a)]
    for i in range(len(P) - 1): s.add(s.limb(P[i], P[i + 1], .062 - .003 * i, .062 - .003 * (i + 1)), .015)
    s.add(s.egg((-.68, .52, 0), (.06, .14, .07)), .03)
    return s, 460


def tiger():
    s = Stone((-.86, .86), (-.04, 1.3), .44)
    s.add(s.egg((-.36, .3, .1), (.36, .28, .24)), .07)  # haunches
    s.add(s.limb((-.32, .38, 0), (.2, .72, 0), .27, .23), .08)
    s.add(s.limb((-.12, .1, .27), (.12, .07, .28), .1, .08), .04)  # hind paws
    s.add(s.limb((.22, .62, .13), (.32, .1, .15), .13, .09), .05)
    s.add(s.egg((.38, .06, .15), (.15, .08, .09)), .03)
    s.add(s.block((.12, .24, 0), (.2, .26, .1), .04), .05)
    # A broad flat face with round cheeks, a wide mouth and small ears at the corners
    s.add(s.egg((.27, .92, 0), (.23, .23, .29)), .06)
    s.add(s.egg((.36, .83, .13), (.16, .13, .14)), .04)
    s.add(s.egg((.47, .86, .05), (.09, .085, .1)), .03)
    s.add(s.block((.5, .94, 0), (.045, .06, .05), .025), .02)
    s.add(s.egg((.46, .985, .125), (.05, .05, .055)), .008)
    s.add(s.block((.43, 1.055, .12), (.06, .025, .09), .02, yaw=.3), .02)
    s.cut(s.block((.52, .8, 0), (.12, .014, .18), .012), .012)
    s.add(s.egg((.2, 1.1, .2), (.04, .06, .055)), .02)
    # Tail laid over the haunch and up the back
    T = [(-.6, .08, .12), (-.7, .28, .06), (-.6, .52, .0), (-.4, .68, .0), (-.2, .82, .0)]
    for a, b in zip(T, T[1:]): s.add(s.limb(a, b, .075, .07), .012)
    return s, 520


def shade(d, i):
    """0 to 1: how much of the air round a corner is free, near and a little farther"""
    s = 0.
    for r, w in ((3, .5), (7, .5)):
        q = np.array([[a, b, c] for a in (-1, 0, 1) for b in (-.4, .3, 1) for c in (-1, 0, 1) if a or b != .3 or c], float)
        q = q / np.linalg.norm(q, axis=1)[:, None] * r
        p = np.clip(np.rint(i[:, None, :] + q[None]).astype(int), 0, np.array(d.shape) - 1)
        s = s + w * np.clip(d[p[..., 0], p[..., 1], p[..., 2]] / (r * STEP) + .15, 0, 1).mean(1)
    return s


def normals(p, t):
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    c = np.zeros_like(p)
    for i in range(3): np.add.at(c, t[:, i], n)
    return n, c / (np.linalg.norm(c, axis=1)[:, None] + 1e-12)


def clean(p, t, thin=.021):
    """Takes out slivers and folded faces one by one: a model 500 m wide keeps its corners to 8 mm only, which would flatten them"""
    for _ in range(400):
        n, c = normals(p, t)
        q = p[t]
        side = np.linalg.norm(q - np.roll(q, -1, 1), axis=2)  # from corner i to corner i + 1
        high = np.linalg.norm(n, axis=1) / side.max(1)
        fold = (n * c[t].sum(1)).sum(1) < .6 * np.linalg.norm(n, axis=1)
        bad = np.flatnonzero((high < thin) | fold)
        if not len(bad): return p, t
        k = bad[np.argmin(np.where(fold[bad], side[bad].min(1), high[bad]))]
        i = int(np.argmin(side[k]))
        a, b = t[k][i], t[k][(i + 1) % 3]
        p = p.copy()
        p[a] = (p[a] + p[b]) / 2
        t = np.where(t == b, a, t)
        t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])]
        # Two faces on the same three corners have shut like a book: neither is needed
        key = np.sort(t, 1)
        _, back, times = np.unique(key, axis=0, return_inverse=True, return_counts=True)
        t = t[times[back.ravel()] == 1]
    raise SystemExit('still slivers left')


def carve(make, share=1.):
    s, count = make()
    count = int(count * share)
    d = np.pad(s.d, 1, constant_values=9.)
    solid, n = label(d < 0)
    d[(solid > 0) & (solid != np.bincount(solid[solid > 0]).argmax())] = STEP  # crumbs beside the figure
    free, n = label(d >= 0)
    d[(free > 0) & (free != free[0, -1, 0])] = -STEP  # hollows inside it
    d[:, 0] = np.abs(d[:, 1])  # a flat sole, a little below the top of the plinth. A bumpy one would eat up the triangles
    # No surface right through a grid point: triangles without area would stop the thinning
    d = np.where(np.abs(d) < .1 * STEP, np.where(d < 0, -.1, .1) * STEP, d)
    v, f, _, _ = marching_cubes(d.astype(np.float32), 0.)
    p, t = v.astype(np.float32), f.astype(np.int32)
    if os.environ.get('LOOK'): print(make.__name__, len(t), n, 'hollows', np.histogram(v[:, 1] * STEP, 8)[0])
    for agg in (2, 3, 4, 5, 6, 7, 8):  # gently first, so that faces and hands keep theirs longest
        if len(t) > count: p, t = fast_simplification.simplify(p, t, target_count=count, agg=agg)
    p, t = clean(p * STEP, t)
    use, t = np.unique(t, return_inverse=True)
    p, t = p[use], t.reshape(-1, 3)
    a = shade(d, p / STEP)
    p = p - STEP + s.lo
    keep = ~(p[t][:, :, 1] < -.02).all(1)  # the sole is never seen
    t = t[keep]
    n = normals(p, t)[0]
    if (n * (p[t].mean(1) - p.mean(0))).sum() < 0: t = t[:, ::-1]
    lo, hi = np.percentile(a, 4), np.percentile(a, 92)
    a = np.clip((a - lo) / (hi - lo), 0, 1)
    return {'p': [[round(float(c), 3) for c in q] for q in p], 't': t.tolist(), 'a': [round(float(c), 2) for c in a]}


if __name__ == '__main__':
    out = {}
    for f in (official, general, horse, sheep, tiger):
        out[f.__name__] = carve(f)
        out[f.__name__ + '-light'] = carve(f, .83)  # for the sites with several tombs in one model
    for k, v in out.items(): print(k, len(v['p']), 'corners', len(v['t']), 'triangles')
    with open(OUT, 'w') as h: h.write(json.dumps(out, separators=(',', ':')) + '\n')

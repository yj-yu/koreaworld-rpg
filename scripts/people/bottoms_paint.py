"""Cloth, seams, pockets and creases of lower body clothes, painted on the flat pattern. Colours are linear and light: the game tints them."""
import numpy as np
from matplotlib.path import Path
import garment
import hang
from fabric import Sheet, folds, seam, bend

DOWN = np.array([0, -1.])
DOT = np.stack([np.cos(np.linspace(0, 6.283, 20)), np.sin(np.linspace(0, 6.283, 20))], 1)


def jersey(q, base, colour=(.62, .61, .60), pixels=1024):
    """Leggings and tights: smooth knitted jersey."""
    S = Sheet(q, colour, pixels); S.noise(.03, .015); S.save(base); q['c'] = np.ones((len(q['v']), 3))
    return dict(weave='nylon', amt=.35, fuzz=.18, rough=.78)


class Half:
    """One of the four trouser panels, in tailor's terms: wi and wo are the inner and outer end of the waist line."""

    def __init__(self, S, name):
        self.S, self.n, self.front = S, name, name[0] == 'F'; e = lambda a, b: S.edge(name, a, b)
        self.waist, self.side, self.inseam, self.rise, self.hem = e('styleWaistIn', 'styleWaistOut'), e('styleWaistOut', 'floorOut'), e('fork', 'floorIn'), e('styleWaistIn', 'fork'), e('floorOut', 'floorIn')
        self.wi, self.wo = self.waist[0], self.waist[-1]; self.w = np.linalg.norm(self.wo - self.wi); self.u = (self.wo - self.wi) / self.w; self.mid = self.hem.mean(0); self.fork = self.inseam[0]

    def at(self, x, y): return self.wi + self.u * x + DOWN * y

    def along(self, d, line=None):
        """The point d metres down the side seam."""
        p = self.side if line is None else line; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return np.array([np.interp(d, L, p[:, c]) for c in (0, 1)])

    def outline(self, line, d): return self.S.inside(self.n, line, d)

    def press_line(self, top):
        """Where the crease runs: straight up from the middle of the hem."""
        return np.array([[self.mid[0], self.mid[1]], [self.mid[0], self.wi[1] - top]])

    def pocket(self, c, w, h, dep=.7, thread=None, rows=(.002,), flap=0., tip=.0, gain=1.02):
        """A patch pocket hanging from c, w wide and h deep."""
        S, n = self.S, self.n; a = np.array([c - self.u * w / 2, c + self.u * w / 2]); box = np.vstack([a, a[1] + DOWN * h, (a[0] + a[1]) / 2 + DOWN * (h + tip), a[0] + DOWN * h]); r = np.vstack([box, box[:1]]); m = box.mean(0)
        S.fill(n, box, dep, gain=gain); S.shade(n, r[1:], .005, .74, .0016); S.shade(n, r[:2], .004, .7, .0012); sides = r[1:]
        for o in rows if thread is not None else ():
            q = m + (r - m) * (1 - 2 * o / np.array([w, h])); [S.stitches(n, q[i:i + 2], thread) for i in range(1, 5)]
        if thread is not None: S.stitches(n, a + DOWN * .012, thread)
        if flap:
            f = np.vstack([a + [[-.003, .004], [.003, .004]] * np.sign([[self.u[0]], [self.u[0]]]), a[1] + self.u * .003 + DOWN * flap, (a[0] + a[1]) / 2 + DOWN * (flap + .010), a[0] - self.u * .003 + DOWN * flap]); S.fill(n, f, 1.0, gain=1.03); g = np.vstack([f, f[:1]]); S.shade(n, g[1:5], .007, .66, .0022)
            if thread is not None: k = f.mean(0); g = k + (g - k) * (1 - .004 / np.array([w, flap])); [S.stitches(n, g[i:i + 2], thread) for i in range(0, 5)]
        return box


def waistband(S, q, thread=None, loops=True, button=None, height=None):
    for i in range(4):
        n = f'band{i}'; p = q['panels'][n].p; w, h = np.ptp(p[:, 0]), np.ptp(p[:, 1]); low = np.array([[-w / 2, 0], [w / 2, 0]]); S.line(n, low, .0020, -1.2, soft=.0006); S.shade(n, low, .009, .62, .002)
        if thread is not None: [S.stitches(n, np.array([[-w / 2, y], [w / 2, y]]), thread) for y in (.0025, h - .0025)]
        if loops:
            x = w / 2 - .075 if i in (1, 3) else -w / 2 + .075; S.fill(n, np.array([[x - .0045, 0], [x + .0045, 0], [x + .0045, h], [x - .0045, h]]), 1.2); S.shade(n, np.array([[x + .006, 0], [x + .006, h]]), .004, .8, .001); S.shade(n, np.array([[x - .006, 0], [x - .006, h]]), .004, .8, .001)
    if button is not None: w = np.ptp(q['panels']['band0'].p[:, 0]); c = np.array([-w / 2 + .013, .019]); S.shade('band0', c + .009 * DOT, .003, .7, .001); S.fill('band0', c + .0078 * DOT, 1.2, button); S.fill('band0', c + .0056 * DOT, -.5, np.array(button) * 1.15); [S.fill('band0', c + np.array(d) * .0018 + .0008 * DOT, -.5, (.02, .02, .02)) for d in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def gather(S, n, a, b, reach=(.02, .05), every=.006, deep=.55):
    """Small folds running away from a gathered or elastic edge."""
    e = S.edge(n, a, b); far = S.inside(n, e, 1.); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]
    for d in np.arange(.004, L[-1], every):
        d += S.R.normal() * .0015; p, q = (np.array([np.interp(d, L, k[:, c]) for c in (0, 1)]) for k in (e, far)); r = S.R.uniform(*reach); m = p + (q - p) * r; S.line(n, np.array([p, (p + m) / 2 + [S.R.normal() * .001, 0], m + [S.R.normal() * .002, 0]]), .0026, -S.R.uniform(.4, 1) * deep, soft=.0012); S.shade(n, np.array([p, m]), .003, .90, .0014)


def raise_(q, name, inside, height):
    """Lift the points of a panel for which inside(p) (0..1) says so, along their normals: pocket bags, creases."""
    i = q['at'][name]; p = q['panels'][name].p; h = np.zeros(len(q['v'])); h[i:i + len(p)] = inside(p) * height; g = q['weld']; h = (np.bincount(g, h) / np.bincount(g))[g]; q['v'] = q['v'] + q['n'] * h[:, None]; q['n'] = garment.normals(q['v'], q['t'])


def crease(S, q, half, top, sharp=.0050, wide=.012):
    """A pressed crease: a ridge in the cloth itself plus a fine line."""
    l = half.press_line(top); x, y0, y1 = l[0, 0], l[0, 1], l[1, 1]; ramp = lambda y: np.clip((y1 - y) / .12, 0, 1)
    raise_(q, half.n, lambda p: np.clip(1 - abs(p[:, 0] - x) / wide, 0, 1) * ramp(p[:, 1]), sharp)
    for a in np.linspace(0, 1, 9)[:-1]: k = l[0] + (l[1] - l[0]) * np.array([a, min(1, a + .135)])[:, None]; f = min(1, (1 - a) * 3); S.line(half.n, k, .0016, .55 * f, soft=.0007); S.shade(half.n, k, .0022, 1 + .16 * f, .0007); S.shade(half.n, k + [.0045, 0], .006, 1 - .11 * f, .002); S.shade(half.n, k - [.0045, 0], .006, 1 - .11 * f, .002)


def finish(S, q, base, hollow=42, low=.6, high=1.25, **fx):
    S.save(base); f = folds(q); q['c'] = np.clip(1 + f * hollow, low, high)[:, None] * np.ones(3); return fx


def halves(S): return [Half(S, k + s) for s in 'LR' for k in 'FB']


def slacks(q, base, colour=(.60, .59, .57), pressed=True, pixels=2048):
    """Tailored trousers: slanted side pockets, welt pockets behind, pressed creases, invisible hem."""
    S = Sheet(q, colour, pixels); S.noise(.03, .02); S.noise(.0016, .035); th = np.array(colour) * .72
    for h in halves(S):
        n = h.n; seam(S, n, 'fork', 'floorIn', gain=.86, dip=-.7, ridge=.2, wide=.010); seam(S, n, 'styleWaistOut', 'floorOut', gain=.86, dip=-.7, ridge=.2, wide=.010); seam(S, n, 'fork', 'styleWaistIn', gain=.86, dip=-.8, ridge=.2, wide=.010)
        S.line(n, h.outline(h.hem, .019), .038, .30, soft=.002); S.shade(n, h.outline(h.hem, .039), .004, .78, .0014); S.shade(n, h.hem, .005, .66, .0014)
        if h.front:
            a, b = h.at(h.w - .042, 0), h.along(.165); S.line(n, np.array([a, b]), .0020, -1.3, soft=.0006); S.shade(n, np.array([a, b]), .005, .66, .0012); S.stitches(n, np.array([a, b]) - h.u * .005, th); S.shade(n, np.array([a, b]) + h.u * .006, .009, .88, .003)
            if n[1] == 'L': fly = bend([h.at(.036, 0), h.at(.036, .09), h.at(.031, .125), h.at(.004, .152)]); S.stitches(n, fly, th); S.line(n, fly - h.u * .018, .03, .2, soft=.002)
            for x in (h.w * .52,): S.line(n, np.array([h.at(x, 0), h.at(x, .045)]), .0016, -1., soft=.0008); S.shade(n, np.array([h.at(x, 0), h.at(x, .05)]), .006, .84, .002)          # a small tuck
        else:
            c = h.at(h.w * .50, .078); a, b = c - h.u * .064, c + h.u * .064
            for o in (0, .0058): S.line(n, np.array([a, b]) + DOWN * o, .0012, -1.1, soft=.0004)
            S.line(n, np.array([a, b]) + DOWN * .0029, .0052, .5, soft=.0005); S.shade(n, np.array([a, b]) + DOWN * .0075, .005, .72, .0015); S.shade(n, np.array([a, b]) + DOWN * .0029, .0014, .62, .0004); [S.line(n, np.array([k - DOWN * .001, k + DOWN * .007]), .0016, -.4, th, soft=.0002) for k in (a, b)]
            d = np.array([h.at(h.w * .5, 0), c]); S.line(n, d, .0014, -.8, soft=.0007); S.shade(n, d, .004, .86); p = c + DOWN * .019; S.fill(n, p + DOT * .0062, 1.1, np.array(colour) * .55); S.fill(n, p + DOT * .0042, -.4, np.array(colour) * .62)
        if pressed: crease(S, q, h, .10 if h.front else .22)
        hang.leg(S, h, .85)
    waistband(S, q, None, True); w = np.ptp(q['panels']['band0'].p[:, 0]); S.line('band0', np.array([[-w / 2 + .024, 0], [-w / 2 + .024, .038]]), .0014, -1., soft=.0005); S.shade('band0', np.array([[-w / 2 + .024, 0], [-w / 2 + .024, .038]]), .004, .75, .001)
    return finish(S, q, base, 11, .86, 1.08, weave='wool', amt=.32, fuzz=.22, rough=.88)


def cotton(q, base, colour=(.62, .60, .55), pixels=2048, cargo=False, thread=(.44, .42, .38)):
    """Chinos, or with cargo=True work trousers with bellows pockets on the thighs."""
    S = Sheet(q, colour, pixels); S.noise(.03, .025); S.noise(.0020, .012, (1, 10)); two = (.002, .008)
    for h in halves(S):
        n = h.n; seam(S, n, 'fork', 'floorIn', thread, two if cargo else (.002,)); seam(S, n, 'styleWaistOut', 'floorOut', thread, () if h.front else two if cargo else (.002,)); seam(S, n, 'fork', 'styleWaistIn', thread, two if n[1] == 'L' else ())
        S.line(n, h.outline(h.hem, .010), .020, .5, soft=.0008); S.stitches(n, h.outline(h.hem, .021), thread); S.shade(n, h.outline(h.hem, .024), .005, .74, .0015); S.shade(n, h.hem, .003, 1.12, .001); hang.leg(S, h, .95)
        if h.front:
            a, b = h.at(h.w - .045, 0), h.along(.17); l = np.array([a, b]); S.line(n, l, .0022, -1.3, soft=.0006); S.shade(n, l, .005, .68, .0012); [S.stitches(n, l - h.u * o, thread) for o in (.0025, .0085)]
            if n[1] == 'L': fly = bend([h.at(.038, 0), h.at(.038, .09), h.at(.033, .125), h.at(.004, .152)]); S.stitches(n, fly, thread); S.stitches(n, fly - h.u * .006, thread); S.line(n, fly - h.u * .02, .03, .25, soft=.002)
        elif cargo: h.pocket(h.at(h.w * .52, .085), .135, .150, thread=thread, rows=two, flap=.045)
        else:
            c = h.at(h.w * .52, .078); l = np.array([c - h.u * .066, c + h.u * .066]); [S.line(n, l + DOWN * o, .0012, -1.1, soft=.0004) for o in (0, .012)]; S.fill(n, np.vstack([l, (l + DOWN * .012)[::-1]]), .5); S.shade(n, l + DOWN * .014, .005, .72, .0015); S.stitches(n, l - DOWN * .0025, thread); S.stitches(n, l + DOWN * .0145, thread); S.fill(n, c + DOWN * .026 + DOT * .0058, 1., np.array(colour) * .5)
        if cargo:                                                  # the bag spans the side seam, half on each panel
            top = h.along(.335); low = h.along(.335 + .185); inn = -h.u * (1 if h.front else 1); w = .092; box = np.array([top, top + inn * w, low + inn * w, low]); S.fill(n, box, 1.0, gain=1.02); S.shade(n, box[1:3], .007, .66, .002); S.shade(n, box[2:4], .007, .66, .002)
            for o in two: S.stitches(n, box[1:3] - inn * o, thread); S.stitches(n, box[2:4] + [[0, o]], thread)
            m = np.array([top + inn * w * .33, low + inn * w * .33]); S.line(n, m, .0016, -1.2, soft=.0008); S.shade(n, m, .007, .8, .002)          # bellows pleat
            f = np.array([top + [0, .006], top + inn * (w + .004) + [0, .006], top + inn * (w + .004) - [0, .050], top - [0, .056]]); S.fill(n, f, 1.2, gain=1.03); S.shade(n, f[1:3], .007, .62, .002); S.shade(n, f[2:4], .009, .58, .0025); [S.stitches(n, f[2:4] + [0, o], thread) for o in (.0025, .009)]; S.stitches(n, f[0:2] - [0, .003], thread); S.fill(n, (f[2] * .75 + f[3] * .25) + [0, .013] + DOT * .0065, .9, np.array(colour) * .45)
            P = Path(box); raise_(q, n, lambda p: np.minimum(P.contains_points(p) * 1., np.clip(np.min([np.linalg.norm(p - (a + (b - a) * np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None]), axis=1) for a, b in ((box[1], box[2]), (box[2], box[3]))], 0) / .012, 0, 1)), .006)
            if h.front: k = [h.along(.62, h.side), h.along(.55, h.inseam) * .0 + [h.inseam[:, 0].mean(), h.along(.62, h.side)[1]]]; k = np.array([[h.side[np.argmin(abs(h.side[:, 1] - k[0][1])), 0], k[0][1]], [h.inseam[np.argmin(abs(h.inseam[:, 1] - k[0][1])), 0], k[0][1]]]); S.line(n, k, .0014, -.7, soft=.0006); S.shade(n, k, .004, .82); S.stitches(n, k - [0, .003], thread)
    waistband(S, q, thread, True, np.array(colour) * .42)
    return finish(S, q, base, 11, .86, 1.10, weave='twill', amt=.45, fuzz=.08, rough=.9)


def track(q, base, colour=(.62, .61, .60), pixels=2048, side=None, cord=(.75, .74, .72)):
    """Jogger pants in sweatshirt cloth: elastic waist with a cord, ribbed ankles, pockets in the side seam."""
    S = Sheet(q, colour, pixels); S.noise(.02, .02); S.noise(.0018, .035); th = np.array(colour) * .8
    for h in halves(S):
        n = h.n; [seam(S, n, *e, th, (.0022,), .86, -.7, .3, .007) for e in (('fork', 'floorIn'), ('styleWaistOut', 'floorOut'), ('fork', 'styleWaistIn'))]; gather(S, n, 'styleWaistIn', 'styleWaistOut'); gather(S, n, 'floorOut', 'floorIn', (.02, .07)); hang.leg(S, h, .8)
        if h.front: l = bend([h.at(h.w - .035, 0), h.at(h.w - .026, .07), h.along(.17)]); S.line(n, l, .0022, -1.2, soft=.0006); S.shade(n, l, .006, .66, .0014); S.stitches(n, l - h.u * .006, th)
        elif n[1] == 'R': h.pocket(h.at(h.w * .5, .09), .125, .135, .6, th, (.002,))
        if side is not None: S.line(n, h.outline(h.side, .010), .020, .4, side, soft=.0004)
    for n, P in q['panels'].items():
        if n[:4] not in ('band', 'ankl'): continue
        a, b = P.p.min(0), P.p.max(0); d = .0045 if n[0] == 'a' else .0055
        for x in np.arange(a[0], b[0], d): x += 0 if n[0] == 'a' else S.R.normal() * .0008; l = np.array([[x, a[1]], [x, b[1]]]); S.line(n, l, d * .45, 1.1, soft=.0007); S.shade(n, l + [d / 2, 0], d * .35, .76, .0006)
        if n[0] == 'b': [S.stitches(n, np.array([[a[0], y], [b[0], y]]), th) for y in (.012, .026)]
        S.shade(n, np.array([[a[0], a[1] if n[0] == 'b' else b[1]], [b[0], a[1] if n[0] == 'b' else b[1]]]), .006, .74, .002)
    f = {k: Half(S, k) for k in ('FL', 'FR')}; w = np.ptp(q['panels']['band0'].p[:, 0]); top = f['FL']
    for n, h, s in (('FL', f['FL'], 1), ('FR', f['FR'], -1)):                      # the two ends of the cord
        e = bend([h.at(.010, .002), h.at(.014, .05), h.at(.020, .10), h.at(.017, .145)]); S.shade(n, e + h.u * .003, .008, .7, .002); S.line(n, e, .0055, 2.2, cord, soft=.0006); S.line(n, e[-3:], .0065, .6, np.array(cord) * .6)
        for i in range(0, 39): S.line(n, np.array([e[i] - h.u * .002, e[i + 1] + h.u * .002]), .0008, -.5, soft=.0002)
    return finish(S, q, base, 9, .88, 1.08, weave='knit', amt=.35, fuzz=.35, rough=.95)


def knife_pleats(S, q, n, count):
    """Narrow pressed pleats that all lie to one side and open towards the hem, drawn along the radius of the panel."""
    from bottoms import ring_of
    P = q['panels'][n].p; w = S.edge(n, 'waistR', 'waistL'); r, c = ring_of(w); long = np.ptp(np.linalg.norm(P - c, axis=1)); half = np.arcsin(np.clip((w[-1, 0] - c[0]) / r, -1, 1))
    lo, hi = S.at(n, P).min(0).astype(int) - 8, S.at(n, P).max(0).astype(int) + 8; lo, hi = lo.clip(0, S.n), hi.clip(0, S.n); yy, xx = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]; x = xx / S.k - q['shift'][n][0] - c[0]; y = (S.n - yy) / S.k - q['shift'][n][1] - c[1]
    d = np.hypot(x, y); a = np.arctan2(x, -y); down = np.clip((d - r) / long, -.02, 1.02); on = (abs(a) < half * 1.02) & (d > r - .006) & (d < r + long + .006); f = (a / half + 1) / 2 * count % 1; wide = 2 * half * d / count * 1000          # f runs across one pleat, wide is its width in mm
    deep = (.35 + .65 * down.clip(0, 1)) * wide; face = np.where(f < .82, f / .82, (1 - f) / .18); S.h[lo[1]:hi[1], lo[0]:hi[0]] += np.where(on, face * deep * .17, 0)
    shade = 1 - (.20 + .32 * down.clip(0, 1)) * np.exp(-((f - .90) / .075) ** 2) - .10 * np.exp(-(f / .12) ** 2) + .05 * np.exp(-((f - .76) / .05) ** 2); S.c[lo[1]:hi[1], lo[0]:hi[0]] *= np.where(on, shade, 1)[..., None]


def skirt(q, base, colour=(.60, .59, .57), pixels=2048, weave='wool', pleats=0, thread=None):
    """Plain skirts. pleats: number of narrow pressed pleats around the hem (flared skirts only)."""
    S = Sheet(q, colour, pixels); S.noise(.03, .02); S.noise(.0016, .03); th = np.array(colour) * .74 if thread is None else thread; flared = 'waistL' in ' '.join(q['panels']['front'].edge)
    for n in ('front', 'back'):
        P = q['panels'][n]
        for k in P.edge:
            x, y = k.split('>')
            if 'hem' in k.lower() and ('waist' not in k.lower()): e = S.edge(n, x, y); S.line(n, S.inside(n, e, .016), .032, .22, soft=.002); S.stitches(n, S.inside(n, e, .032), th); S.shade(n, S.inside(n, e, .034), .005, .78, .0015); S.shade(n, e, .005, .68, .0014)
            elif 'dart' in k and 'Middle' in k: S.line(n, S.edge(n, x, y), .0014, -.8, soft=.0006); S.shade(n, S.edge(n, x, y), .004, .84)
            elif 'hem' in k.lower(): seam(S, n, x, y, gain=.86, dip=-.8, ridge=.25, wide=.010)
            else: S.shade(n, S.edge(n, x, y), .006, .78)
        if pleats and flared: knife_pleats(S, q, n, pleats // 2)
        elif not pleats: hang.skirt(S, n, count=7 if flared else 4, drag=not flared)
    for n in [k for k in q['panels'] if k[:4] == 'band']: p = q['panels'][n].p; a, b = p.min(0), p.max(0); S.line(n, np.array([[a[0], 0], [b[0], 0]]), .0016, -.9, soft=.0006); S.shade(n, np.array([[a[0], 0], [b[0], 0]]), .006, .76)
    if not flared: e = S.edge('back', 'lWaist', 'lHem') if 'lWaist>lHem' in q['panels']['back'].edge else np.array([[0, 0], [0, q['panels']['back'].p[:, 1].min()]]); S.line('back', e, .0016, -.9, soft=.0006); S.shade('back', e, .005, .82); S.stitches('back', e[:1] + [[.007, 0], [.007, -.19]], th)          # centre seam with a hidden zip
    return finish(S, q, base, 16, .82, 1.12, weave=weave, amt=.35, fuzz=.25, rough=.9)

"""Lay the panels of a sewn garment out on one sheet and paint cloth, seams, stitches and pockets on them.

Everything is drawn in metres on the flat pattern, so a seam sits where the needle went and pockets keep their size.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import uniform_filter
from scipy.sparse import coo_matrix


def lay_out(q, gap=.017):
    """Shelf packing. Adds q['uv'] (0..1, image rows downwards), q['sheet'] (side in metres) and q['shift'] per panel."""
    P = q['panels']; size = {k: (np.ptp(p.p, 0) + 2 * gap) for k, p in P.items()}; order = sorted(P, key=lambda k: -size[k][1]); area = sum(a * b for a, b in size.values())
    side = np.sqrt(area)
    while True:
        x = y = row = 0.; at = {}
        for k in order:
            w, h = size[k]
            if x + w > side: x, y, row = 0., y + row, 0.
            at[k] = (x, y); x += w; row = max(row, h)
        if y + row <= side and max(w for w, _ in size.values()) <= side: break
        side *= 1.02
    q['sheet'] = side; q['shift'] = {}; uv = np.zeros((len(q['v']), 2))
    for k, p in P.items():
        s = np.array(at[k]) + gap - p.p.min(0); q['shift'][k] = s; i = q['at'][k]; uv[i:i + len(p.p)] = (p.p + s) / side
    q['uv'] = np.stack([uv[:, 0], 1 - uv[:, 1]], 1)
    return q


def folds(q, reach=5):
    """Hollows (-) and ridges (+) of the drape, one value per point."""
    g, t = q['weld'], q['t']; n = g.max() + 1; y = np.zeros((n, 3)); y[g] = q['v']; m = np.zeros((n, 3)); m[g] = q['n']
    e = g[np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])]; A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1
    c = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]; s = y
    for _ in range(reach * 3): s = (s + A @ s / c) / 2
    h = ((y - s) * m).sum(1)
    for _ in range(2): h = (h + A @ h / c[:, 0]) / 2
    return h[g]


class Sheet:
    def __init__(self, q, colour, pixels=2048, seed=3):
        self.q, self.n = q, pixels; self.k = pixels / q['sheet']; self.R = np.random.default_rng(seed)
        self.c = np.ones((pixels, pixels, 3), 'f4') * np.array(colour, 'f4'); self.h = np.zeros((pixels, pixels), 'f4')   # colour, height in mm

    def at(self, panel, p):
        p = (np.asarray(p) + self.q['shift'][panel]) * self.k
        return np.stack([p[:, 0], self.n - p[:, 1]], 1)

    def inside(self, panel, p, d):
        """A line moved d metres into its panel."""
        t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; n = np.stack([-t[:, 1], t[:, 0]], 1)
        P = self.q['panels'][panel]; m = P.p[:P.rim]; k = p[len(p) // 2]
        from matplotlib.path import Path
        if not Path(m).contains_point(k + n[len(p) // 2] * .004): n = -n
        return p + n * d

    def edge(self, panel, a, b):
        P = self.q['panels'][panel]
        for k in (f'{a}>{b}', f'{b}>{a}'):
            if k in P.edge: return P.p[P.edge[k]] if k[0:len(a)] == a and k == f'{a}>{b}' else P.p[P.edge[k]][::-1]
        raise KeyError((panel, a, b))

    def mask(self, pts, draw, soft=0.):
        """Draw in the small window that holds pts (pixels). Returns the window and its coverage."""
        pts = np.asarray(pts); m = 4 + 3 * soft * self.k + .02 * self.k; lo = np.clip((pts.min(0) - m).astype(int), 0, self.n - 1); hi = np.clip((pts.max(0) + m).astype(int) + 1, 1, self.n)
        im = Image.new('L', (int(hi[0] - lo[0]), int(hi[1] - lo[1]))); draw(ImageDraw.Draw(im), lambda q: [(x - lo[0], y - lo[1]) for x, y in q])
        if soft: im = im.filter(ImageFilter.GaussianBlur(float(soft * self.k)))
        return (slice(lo[1], hi[1]), slice(lo[0], hi[0])), np.asarray(im, 'f4') / 255

    def tint(self, w, m, colour):
        self.c[w] += m[..., None] * (np.array(colour, 'f4') - self.c[w])

    def line(self, panel, p, width, height=0., colour=None, mix=1., soft=0.):
        pts = self.at(panel, p); w, m = self.mask(pts, lambda d, f: d.line(f(pts), 255, max(1, round(width * self.k)), 'curve'), soft)
        self.h[w] += m * height
        if colour is not None: self.tint(w, m * mix, colour)
        return w, m

    def shade(self, panel, p, width, gain, soft=.004):
        w, m = self.line(panel, p, width, soft=soft); self.c[w] *= (1 + (gain - 1) * m)[..., None]

    def stitches(self, panel, p, colour, long=.0032, gap=.0012, thick=.0007):
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; at = lambda x: np.stack([np.interp(x, s, p[:, 0]), np.interp(x, s, p[:, 1])], 1)
        a = np.arange(0, s[-1] - long, long + gap); A, B = self.at(panel, at(a)), self.at(panel, at(a + long)); k = max(1, round(thick * self.k))
        w, m = self.mask(np.vstack([A, B]), lambda d, f: [d.line(f(x), 255, k) for x in zip(A, B)], .0002)
        m = np.minimum(m * 1.6, 1); self.line(panel, p, .0022, -.22, soft=.0006); self.h[w] += m * .25; self.tint(w, m * .85, colour)

    def fill(self, panel, p, height, colour=None, gain=1., soft=.0004):
        pts = self.at(panel, p); w, m = self.mask(pts, lambda d, f: d.polygon(f(pts), 255), soft); self.h[w] += m * height; self.c[w] *= (1 + (gain - 1) * m)[..., None]
        if colour is not None: self.tint(w, m, colour)

    def noise(self, scale, amount, stretch=(1, 1)):
        k = max(4, int(self.q['sheet'] / scale)); a = self.R.normal(size=(max(4, int(k / stretch[1])), max(4, int(k / stretch[0])))).astype('f4')
        im = np.asarray(Image.fromarray(a).resize((self.n, self.n), Image.BICUBIC)); self.c *= (1 + im * amount)[..., None]

    def save(self, base):
        if self.q.get('fine'):
            import fine
            r = fine.relief(self, self.q['fine']); self.h += r; deep = .07 if 'FL' in self.q['panels'] else .16          # the long, open folds of a trouser leg keep more light
            self.c *= np.clip(1 + (r - uniform_filter(r, int(.024 * self.k))) * deep, .55, 1.25)[..., None]          # light does not reach into a crease
        gx = np.gradient(self.h, axis=1) * self.k / 1000; gy = np.gradient(self.h, axis=0) * self.k / 1000; n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        c = np.clip(self.c, 0, 1); c = np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
        for a, k in ((c, 'c'), (n * .5 + .5, 'n')): Image.fromarray((a * 255 + .5).clip(0, 255).astype('u1')).save(f'{base}-{k}.png', compress_level=1)


def seam(S, panel, a, b, thread=None, rows=(), gain=.86, dip=-.8, ridge=.35, wide=.011):
    """A sewn edge: the cloth dips into the seam, the allowance underneath lifts a band beside it."""
    p = S.edge(panel, a, b); S.line(panel, p, .0016, dip, soft=.0007); S.line(panel, S.inside(panel, p, wide / 2), wide, ridge, soft=.0012); S.shade(panel, p, .006, gain)
    for d in rows: S.stitches(panel, S.inside(panel, p, d), thread)


def bend(points, n=40):
    from sew import curve
    return curve(points, n)


def jeans(q, base, wash=(.075, .118, .205), pale=(.27, .36, .49), thread=(.50, .27, .09), fade=.42, pixels=2048):
    """Five pocket jeans. Colours are linear."""
    S = Sheet(q, wash, pixels); S.noise(.03, .035); S.noise(.0022, .05, (1, 14)); S.noise(.0022, .03, (9, 1))
    yy, xx = np.mgrid[0:pixels, 0:pixels].astype('f4'); pale = np.array(pale, 'f4')
    for s in 'LR':
        for k in 'FB':
            n = k + s; P = q['panels'][n]; wi, wo, fork = (S.edge(n, 'styleWaistIn', 'styleWaistOut')[0], S.edge(n, 'styleWaistIn', 'styleWaistOut')[-1], S.edge(n, 'fork', 'floorIn')[0]); fl = (S.edge(n, 'floorOut', 'floorIn')).mean(0)
            # wear: the front of the thigh, the knee and the seat lose colour first
            for (cx, cy, rx, ry, a) in (((fl[0] * .55 + fork[0] * .1 + wo[0] * .35, fork[1] - .13, .065, .22, 1.), (fl[0], fork[1] - .42, .06, .10, .8)) if k == 'F' else (((wi[0] + wo[0]) / 2, fork[1] + .03, .07, .08, .8), (fl[0], fork[1] - .28, .05, .22, .35))):
                c = S.at(n, np.array([[cx, cy]]))[0]; m = np.exp(-((xx - c[0]) / (rx * S.k)) ** 2 - ((yy - c[1]) / (ry * S.k)) ** 2) * a * fade; S.c += m[..., None] * (pale - S.c)
            seam(S, n, 'fork', 'floorIn', thread, (.002, .008)); seam(S, n, 'styleWaistOut', 'floorOut', thread if k == 'B' else None, ()); seam(S, n, 'fork', 'styleWaistIn', thread, (.002, .008) if s == 'L' else ())
            hem = S.edge(n, 'floorOut', 'floorIn'); up = S.inside(n, hem, .014); S.line(n, S.inside(n, hem, .007), .014, .5, soft=.0008); S.stitches(n, up, thread); S.shade(n, S.inside(n, hem, .016), .004, 1.35, .002); S.shade(n, hem, .004, 1.5, .0015)
            u = (wo - wi) / np.linalg.norm(wo - wi); d = S.inside(n, S.edge(n, 'styleWaistIn', 'styleWaistOut'), .1); down = np.array([0, -1.])
            along = lambda x, y: wi + u * x + down * y
            w = np.linalg.norm(wo - wi)
            if k == 'F':
                side = S.edge(n, 'styleWaistOut', 'floorOut'); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(side, axis=0), axis=1))]; low = np.array([np.interp(.075, L, side[:, c]) for c in (0, 1)])
                arc = bend([wi + u * (w - .105), wi + u * (w - .092) + down * .035, wi + u * (w - .055) + down * .066, low]); S.line(n, arc, .0022, -1.1, soft=.0007); S.shade(n, arc, .005, .72); inner = [arc + (d_ * (np.array([wi + u * w * .3 + down * .12]) - arc) / np.linalg.norm(wi + u * w * .3 + down * .12 - arc, axis=1, keepdims=True)) for d_ in (.0025, .0085)]
                for a in inner: S.stitches(n, a, thread)
                S.shade(n, inner[0], .004, 1.3, .002)
                if s == 'L':
                    fly = bend([wi + u * .040, wi + u * .040 + down * .09, wi + u * .034 + down * .125, wi + u * .004 + down * .15]); S.stitches(n, fly, thread); S.stitches(n, fly - u * .006, thread); S.line(n, fly - u * .02, .03, .25, soft=.002)
            else:
                yoke = [wi + down * .062, wo + down * .032]; yoke = bend(yoke); S.line(n, yoke, .0016, -.8, soft=.0007); S.shade(n, yoke, .005, .82)
                for o in (.002, .008): S.stitches(n, yoke + down * -o, thread)
                c = (wi + wo) / 2 + down * .085 + u * .004; tilt = u * .97 + down * .06; tilt /= np.linalg.norm(tilt); dn = np.array([tilt[1], -tilt[0]]); dn = dn * np.sign(-dn[1])
                box = np.array([c - tilt * .073, c + tilt * .073, c + tilt * .066 + dn * .125, c + dn * .152, c - tilt * .066 + dn * .125]); S.fill(n, box, .6, gain=1.05); ring = np.vstack([box, box[:1]])
                S.line(n, ring, .003, -.25, soft=.001); S.shade(n, ring, .004, 1.25, .0015); mid = box.mean(0)
                for o in (.0022, .008):
                    r = ring + (mid - ring) / np.linalg.norm(mid - ring, axis=1, keepdims=True) * o * 1.25
                    for i in range(1, 5): S.stitches(n, np.array([r[i], r[i + 1]]), thread)
                top = lambda o: np.array([box[0] + dn * o + tilt * .002, box[1] + dn * o - tilt * .002])
                S.stitches(n, top(.004), thread); S.stitches(n, top(.014), thread); S.shade(n, top(0), .003, .6, .0015)
    from bottoms_paint import Half
    import hang
    for k in ('FL', 'FR', 'BL', 'BR'): hang.leg(S, Half(S, k), 1.)
    for i in range(4):
        n = f'band{i}'; w = np.ptp(q['panels'][n].p[:, 0]); h = np.ptp(q['panels'][n].p[:, 1])
        for y in (.0025, h - .0025): S.stitches(n, np.array([[-w / 2, y], [w / 2, y]]), thread)
        S.line(n, np.array([[-w / 2, 0], [w / 2, 0]]), .0016, -.9, soft=.0006); S.shade(n, np.array([[-w / 2, 0], [w / 2, 0]]), .006, .75)
        for x in ((w / 2 - .075 if i in (1, 3) else -w / 2 + .075),): S.fill(n, np.array([[x - .005, 0], [x + .005, 0], [x + .005, h], [x - .005, h]]), 1.3); [S.stitches(n, np.array([[x + o, 0], [x + o, h]]), thread) for o in (-.003, .003)]
    r = np.linspace(0, 6.283, 24); w = np.ptp(q['panels']['band0'].p[:, 0]); b = np.array([-w / 2 + .012, .019]); S.fill('band0', b + .0085 * np.stack([np.cos(r), np.sin(r)], 1), 1.2, (.30, .22, .13)); S.fill('band0', b + .0055 * np.stack([np.cos(r), np.sin(r)], 1), -.5, (.40, .30, .18))
    S.save(base); f = folds(q); q['c'] = np.clip(1 + f * 24, .78, 1.22)[:, None] * np.ones(3)
    return dict(weave='twill', amt=.55, fuzz=.05, rough=.88)


def knit(q, base, colour=(.55, .50, .43), pixels=2048, rib=.0052):
    """Sweater: plain body, ribbed neck, cuffs and hem."""
    tops_paint.neat(q); S = Sheet(q, colour, pixels); S.noise(.02, .02); S.noise(.0018, .03, (1, 5))
    for n, P in q['panels'].items():
        if n[:3] in ('rib', 'cuf', 'nec'):
            a, b = P.p.min(0), P.p.max(0); X = np.arange(a[0], b[0], rib)
            for x in X: l = np.array([[x, a[1]], [x, b[1]]]); S.line(n, l, rib * .45, 1.5, soft=.0007); S.shade(n, l + [rib / 2, 0], rib * .3, .72, .0006)
        for k in P.edge:
            x, y = k.split('>')
            if n[:3] in ('rib', 'nec') and k in ('b>c', 'd>a'): continue
            if {x, y} & {'cfNeck', 'cfHem', 'cbNeck', 'cbHem'} and n in ('front', 'back'): gain = .9
            else: gain = .84
            if n[:3] == 'rib' and k == 'c>d' or n[:3] == 'cuf' and k == 'c>d' or n[:3] == 'nec' and k == 'a>b': continue
            seam(S, n, x, y, gain=gain, dip=-1.1, ridge=.3, wide=.007)
    S.save(base); f = folds(q); q['c'] = np.clip(1 + f * 40, .6, 1.2)[:, None] * np.ones(3)
    return dict(weave='knit', amt=.95, fuzz=.35, rough=.95)


def channels(q, pitch=.062):
    """Height (0..1) of the filling between quilting lines, per point, and the lines themselves per panel."""
    h, lines = np.zeros(len(q['v'])), {}
    for n, P in q['panels'].items():
        i = q['at'][n]; p = P.p; lo, hi = p[:, 1].min(), p[:, 1].max()
        ys = np.array([hi]) if n[:3] in ('rib', 'cuf') else np.array([lo, (lo + hi) / 2, hi]) if n[:4] == 'neck' else np.arange(-1.2, .3, pitch) if n[:4] != 'slee' else lo + np.arange(0, 20) * pitch
        lines[n] = ys[(ys > lo + .01) & (ys < hi - .01)]
        if n[:3] in ('rib', 'cuf'): continue
        d = np.abs(p[:, 1][:, None] - ys[None]).min(1) / (pitch / 2); e = np.linalg.norm(p[:, None] - p[None, :P.rim], axis=2).min(1) / (pitch / 2)
        h[i:i + len(p)] = np.sqrt(np.clip(1 - (1 - np.clip(np.minimum(d, e), 0, 1)) ** 2, 0, 1))
    return h, lines


def pucker(S, n, p, d, long, deep, sides=(-1, 1)):
    """A soft hollow that starts at the needle and widens as it runs out. Two of them leave a stitch like an open fan."""
    for s in sides:
        for k in range(4): a, b = p + d * s * long * k / 4, p + d * s * long * (k + 1.3) / 4; S.line(n, np.array([a, b]), .0020 + .0014 * k, -deep * (1 - k / 4.4), soft=.0014 + .0007 * k)


def quilted(q, base, colour=(.022, .024, .030), zip_=(.03, .03, .035), puff=.013, pitch=.062, pixels=2048):
    """Down jacket: filled channels, stitched lines with small puckers, a zip in front."""
    import garment
    tops_paint.neat(q); h, lines = channels(q, pitch); g = q['weld']; c = np.bincount(g); h = (np.bincount(g, h) / c)[g]; q['v'] = q['v'] + q['n'] * (puff * h)[:, None]; q['n'] = garment.normals(q['v'], q['t'] if isinstance(q['t'], np.ndarray) else q['t'][0])
    S = Sheet(q, colour, pixels); S.noise(.03, .03); R = S.R
    for n, P in q['panels'].items():
        lo, hi = P.p.min(0), P.p.max(0)
        for y in lines[n]:
            l = np.array([[lo[0], y], [hi[0], y]]); S.line(n, l, .0016, -1.1, soft=.0008); S.stitches(n, l, np.array(colour) * 1.8 + .01, .0026, .0014, .0005); S.shade(n, l, .012, .72, .004)
            for x in np.arange(lo[0], hi[0], .019): pucker(S, n, np.array([x + R.normal() * .005, y]), np.array([R.normal() * .30, 1.]), R.uniform(.014, .026), R.uniform(.35, .75))
        for k in P.edge:
            x, y = k.split('>')
            if n[:4] in ('neck', 'cuff') or n[:3] == 'rib': continue
            seam(S, n, x, y, gain=.8, dip=-1., ridge=.3, wide=.006); e = S.edge(n, x, y); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]
            for u in np.arange(.008, L[-1], .024): a = np.array([np.interp(u, L, e[:, 0]), np.interp(u, L, e[:, 1])]); c = S.inside(n, e, .01); c = np.array([np.interp(u, L, c[:, 0]), np.interp(u, L, c[:, 1])]) - a; pucker(S, n, a, c / .01 + R.normal(size=2) * .25, R.uniform(.012, .022), R.uniform(.3, .55), (1,))
        if n[:3] in ('rib', 'cuf'):
            for x in np.arange(lo[0], hi[0], .004): S.line(n, np.array([[x, lo[1]], [x, hi[1]]]), .0016, .5, soft=.0006)
    for n in ('frontL', 'frontR', 'neck0', 'neck3'):
        e = S.edge(n, 'cfNeck', 'cfHem') if n[0] == 'f' else S.edge(n, *(('a', 'd') if n == 'neck0' else ('b', 'c')))
        S.line(n, S.inside(n, e, .006), .012, 1.2, zip_, soft=.0006); S.line(n, e, .006, .8, (.045, .045, .05), soft=.0002); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]
        for u in np.arange(0, L[-1], .0026): a = np.array([np.interp(u, L, e[:, 0]), np.interp(u, L, e[:, 1])]); S.line(n, np.array([a - [.0028, 0], a + [.0028, 0]]), .0012, .5, (.10, .10, .105), soft=.0002)
        S.stitches(n, S.inside(n, e, .0135), np.array(colour) * 1.8 + .01)
    S.save(base); f = folds(q, 4); q['c'] = np.clip(1 + f * 45, .55, 1.15)[:, None] * np.ones(3)
    return dict(weave='nylon', amt=.45, fuzz=0, rough=.52)


import tops_paint  # noqa: E402  paint for upper body clothes
globals().update(tops_paint.PAINTS)
from bottoms_paint import jersey, slacks, cotton, track, skirt  # noqa: E402,F401  paint for lower body clothes
import more_paint  # noqa: E402  work, school and summer clothes
globals().update(more_paint.PAINTS)
import hanbok_paint  # noqa: E402
globals().update(hanbok_paint.PAINTS)
import costumes_paint  # noqa: E402  king, space, witch and the other costumes
globals().update(costumes_paint.PAINTS)
import now_paint  # noqa: E402  what teens and people in their twenties wear now
globals().update(now_paint.PAINTS)

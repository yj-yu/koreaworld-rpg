"""Hair for KO-OP people, grown as strips over an invented head.

Roots are spread over the scalp and combed along a flow (away from a parting, a crown, or towards a tie).
The hair lies on the skull, falls where the skull curves away, rests on shoulders, and is cut at a level like
at a barber. Strips gather into locks and carry fine painted strands that end at different heights.
Strips are stored in random order, so the first part of the triangle list is a thinner version of the same hair.
All units are metres, y up, z forward. Heights of a cut are measured from the eyes.
"""
import functools
import hashlib
import os
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
import thin

# elevation of the hairline (degrees) by azimuth from the face (0) to the nape (180)
LINE_F = ([0, 8, 18, 28, 35, 41, 46, 50, 54, 58, 62, 66, 70, 73, 86, 90, 96, 101, 110, 128, 180], [24.5, 25, 25, 23, 19, 14, 8, 2, -4, -9, -13, -13, -8, -5, -5, -11, -24, -31, -35, -37, -40])
LINE_M = ([0, 9, 20, 30, 37, 42, 45, 49, 54, 58, 62, 66, 70, 74, 86, 90, 96, 101, 110, 128, 180], [25, 26.5, 27.5, 26.5, 23, 17, 10, 2, -6, -13, -17, -15, -10, -6, -6, -11, -24, -31, -35, -38, -41])
LINE_S = ([0, 7, 15, 22, 28, 33, 37, 41, 45, 50, 56, 62, 66, 70, 73, 86, 90, 96, 101, 110, 128, 180], [25.5, 26, 26, 24, 20.5, 16, 11, 5, 0, -6, -10, -13, -12, -7, -5, -5, -11, -24, -31, -35, -37, -40])          # a little further in at the temples
LINE_B = ([0, 8, 17, 25, 31, 36, 40, 44, 48, 53, 58, 63, 67, 71, 75, 86, 90, 96, 101, 110, 128, 180], [26, 27, 27, 25, 21, 15.5, 9.5, 4, -2, -8, -14, -18, -15, -9, -6, -5, -11, -24, -32, -39, -45, -49])
LINE_R = ([0, 9, 16, 24, 32, 38, 43, 47, 51, 55, 58, 62, 66, 70, 74, 86, 90, 96, 101, 110, 128, 180], [31, 33, 37, 43, 44, 38, 28, 17, 6, -4, -12, -17, -15, -10, -6, -6, -11, -24, -31, -35, -38, -41])          # gone back at the temples with age
LINE_O = ([0, 14, 28, 44, 56, 64, 80, 92, 104, 111, 118, 128, 180], [58, 60, 66, 60, 34, 4, -13, 1, 1, -10, -27, -36, -40])          # little left on top
DOWN = np.array([0, -1., 0])
CROWN = np.array([.008, .085, -.052])        # the whorl, from the middle of the head
PART_END = .012                              # where a parting ends (z): behind it hair falls back over itself, without a groove


def uneven(az):
    """A hairline is no drawn curve: it moves in and out by some millimetres (degrees)."""
    return (1.3 * np.sin(az * .31 + 1) + 1. * np.sin(az * .73 + 4) + .7 * np.sin(az * 1.67)) * smooth(-abs(az), -62, -45)


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Head:
    cover = None                              # share of the scalp a thinning style still covers, set while it grows

    def __init__(self, v, t, n, eye_y, solid_v, solid_n, store=None):
        """v, t, n: head skin (metres). solid_*: everything hair must stay outside of."""
        self.v, self.t = v, t
        cr = v[v[:, 1] > eye_y + .02]
        self.c = np.array([0, eye_y + .018, (cr[:, 2].min() + cr[:, 2].max()) / 2])
        self.top, self.eye = v[:, 1].max(), eye_y
        self.solid = solid_v, solid_n
        self.fields, self.store = {}, store          # distances are the same for every style, so they are kept between runs

    def cast(self, d):
        """Where rays from the middle of the head leave the skin."""
        a, b, c = (self.v[self.t[:, i]] - self.c for i in range(3))
        e1, e2 = b - a, c - a
        out, nr = np.full((len(d), 3), np.nan), np.zeros((len(d), 3))
        for i, r in enumerate(d):
            p = np.cross(r, e2); det = (e1 * p).sum(1)
            det = np.where(abs(det) < 1e-12, 1e-12, det)
            u = -(a * p).sum(1) / det
            q = np.cross(-a, e1); w = (q @ r) / det; k = (e2 * q).sum(1) / det
            ok = (u >= -1e-6) & (w >= -1e-6) & (u + w <= 1 + 1e-6) & (k > 0)
            if ok.any():
                j = np.where(ok)[0][np.argmax(k[ok])]
                out[i] = self.c + r * k[j]; nr[i] = unit(np.cross(e1[j], e2[j]))
        nr *= np.sign((nr * d).sum(1, keepdims=True)) + (nr == 0).all(1, keepdims=True)
        return out, nr

    def angles(self, p):
        q = p - self.c
        return np.degrees(np.arctan2(q[:, 0], q[:, 2])), np.degrees(np.arctan2(q[:, 1], np.hypot(q[:, 0], q[:, 2])))

    def scalp(self, p, line, soft=5, inner=0, front=None):
        """How much of the skin is painted as roots: it fades out over a good centimetre, at the forehead a little further out (front)."""
        az, el = self.angles(p); inner = inner if front is None else inner + (front - inner) * smooth(-abs(az), -80, -60)
        s = smooth(el - np.interp(abs(az), *line) - (0 if front is None else uneven(az)) - inner - 3 * (line is not LINE_M) * smooth(abs(az), 100, 125), -soft, soft)          # the paint ends inside the hair at the nape, or it shows as dirt on the neck
        return s if Head.cover is None else s * np.clip(Head.cover(az, el), 0, 1)

    @staticmethod
    def fade(az, el, line):
        """Clipped sides: thin at the edge above the ears and at the nape, full three centimetres higher."""
        return 1 - .36 * smooth(abs(az), 56, 74) * (1 - smooth(el - np.interp(abs(az), *line), 1, 24))

    def field(self, close, step=.005):
        """Smooth distance to head and clothes on a grid. Gaps narrower than 2 * close (eye sockets, behind the
        ears, inside a collar) are filled, so hair passes over them without a kink."""
        if close not in self.fields:
            v, n = self.solid; kept = self.store and os.path.join(self.store, 'field-%s.npz' % hashlib.sha1(np.round(np.vstack([v, n]), 5).tobytes() + repr((close, step)).encode()).hexdigest()[:16])
            if kept and os.path.exists(kept): z = np.load(kept); self.fields[close] = z['lo'], step, z['f']; return self.fields[close]
            lo, hi = np.array([-.30, self.eye - .50, self.c[2] - .27]), np.array([.30, self.top + .10, self.c[2] + .27])
            size = np.ceil((hi - lo) / step).astype(int)
            g = np.stack(np.meshgrid(*[np.arange(s) for s in size], indexing='ij'), -1).reshape(-1, 3) * step + lo
            d, i = cKDTree(v).query(g, k=4, workers=2)
            w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True)
            s = ((g[:, None] - v[i]) * n[i]).sum(2); s = (s * w).sum(1)
            s = np.where(d[:, 0] > .012, np.copysign(d[:, 0], s), s).reshape(size)
            if close:
                filled = close - distance_transform_edt(s <= close) * step
                s = np.where((s <= close) & (filled < s - step), filled, s)
            s = gaussian_filter(s, 1.2 if close else .7)
            self.fields[close] = lo, step, np.stack([s, *np.gradient(s, step)]).astype('f4')
            if kept: np.savez(f'{kept}.{os.getpid()}.npz', lo=lo, f=self.fields[close][2]); os.replace(f'{kept}.{os.getpid()}.npz', kept)
        return self.fields[close]

    def dist(self, p, close=.02):
        """Distance to the solid and the way out of it."""
        lo, step, f = self.field(close); x = ((p - lo) / step).reshape(-1, 3).T
        d, *g = (map_coordinates(a, x, order=1, mode='nearest') for a in f)
        return d.reshape(p.shape[:-1]), unit(np.stack(g, 1)).reshape(p.shape)

    def push(self, p, off, close=.02):
        d, n = self.dist(p, close)
        return p + n * np.maximum(off - d, 0)[..., None]


# ---- growing

def roots(head, lay, line, R):
    """About lay['n'] even points on the part of the scalp this layer grows from."""
    if 'tie' in lay and lay['grow'] == 'tail':
        a, r = R.random(lay['n']) * 6.283, np.sqrt(R.random(lay['n'])) * lay.get('ring', .008)
        out = unit(lay['tie']); u = unit(np.cross(out, [0, 1, .01])); w = np.cross(out, u)
        p, _ = head.cast(out[None]); p = p + out * (lay['off'] + .004) + (u * np.cos(a)[:, None] + w * np.sin(a)[:, None]) * r[:, None]
        n = unit(out * .7 + (u * np.cos(a)[:, None] + w * np.sin(a)[:, None]) * lay.get('spread', .5)); m = np.where(R.random((len(p), 1)) < .5, 1, -1) if lay.get('sides') else 1
        return (p - head.c) * np.c_[m * np.ones((len(p), 1)), np.ones((len(p), 2))] + head.c, n * np.c_[m * np.ones((len(p), 1)), np.ones((len(p), 2))], np.full(len(p), 180.), np.zeros(len(p))
    k = lay['n'] * 4; turn = R.random() * 6
    for _ in range(2):                        # the second round has the right count
        i = np.arange(int(k)) + .5; y = 1 - 2 * i / int(k); a = i * 2.399963 + turn; r = np.sqrt(1 - y * y)
        d = np.stack([np.sin(a) * r, y, np.cos(a) * r], 1) + R.normal(size=(int(k), 3)) * .012; d = unit(d)
        az, el = np.degrees(np.arctan2(d[:, 0], d[:, 2])), np.degrees(np.arcsin(d[:, 1]))
        ok = el > np.interp(abs(az), *line) + lay.get('inset', 1) + (0 if lay.get('fuzz') else lay.get('ramp', 3)) * R.random(int(k)) + lay.get('bare', 0) * smooth(-abs(az), -55, -35)
        if 'where' in lay: ok &= lay['where'](az, el, d)
        k = max(k * lay['n'] / max(ok.sum(), 1), 1)
        if k > 4e5: break
    p, n = head.cast(d[ok]); good = ~np.isnan(p[:, 0]) & ~((abs(p[:, 0]) > (.077 if lay.get('fuzz') else .082)) & (el[ok] < (10 if lay.get('fuzz') else 0)) & (abs(az[ok]) > 66) & (abs(az[ok]) < 122))      # never on the ears
    return p[good], n[good], az[ok][good], el[ok][good]


def comb(head, lay, p, n, az, el, R, steps=72):
    """Walk every strand along the flow, over the skull and down. Returns the paths and how much of each is kept."""
    N = len(p); close = lay.get('close', .02)
    L = lay['len'](az, el) if callable(lay['len']) else np.full(N, float(lay['len']))
    L = np.maximum(L * (1 + (R.random(N) - .5) * lay.get('uneven', .15)), .003); h = L / steps
    off = lay['off'] * (1 + (R.random(N) - .5) * lay.get('noise', .16)); stiff = lay.get('stiff', .02); hug = lay.get('hug', .5); rise = lay.get('rise', .025)
    stray = R.normal(size=(N, 3)) * lay.get('stray', .08); split = lay.get('split', 66) + R.normal(size=N) * 6
    flow = lay['flow']; q = p + n * .0008
    aim = flow(q - head.c, az, el); aim = unit(aim - n * (aim * n).sum(1, keepdims=True))
    dr = unit(aim + n * lay.get('lift', .3) + stray); path = [q]; s = np.zeros(N)
    for _ in range(steps):
        d, nn = head.dist(q, close)
        lie = smooth(nn[:, 1], *lay.get('fall', (-.2, .3))) * smooth(-d, -.06, -.03) * smooth(q[:, 1] - head.eye, *lay.get('free', (-.03, .03)))      # 1 on the skull, 0 where it hangs
        if 'nape' in lay: lie = np.maximum(lie, smooth(-d, -.06, -.03) * smooth(head.c[2] - q[:, 2], .0, .035) * smooth(q[:, 1] - head.eye, -.12, -.09))          # short hair follows the back of the head down to the neck
        want = unit(flow(q - head.c, az, el) + stray) * lie[:, None] + (DOWN + stray * .5) * (1 - lie * (1 - lay.get('grav', .25)))[:, None]
        low = head.eye - q[:, 1]; beside = smooth(low, -.02, .10) * smooth(-low, -.30, -.22) * lay.get('part_ways', 1)          # over a shoulder hair goes to the front or the back, not down the arm
        want = want + np.stack([-np.sign(q[:, 0]) * smooth(abs(q[:, 0]) - .022 * (abs(az) < split), .100, .145) * .8, 0 * low, np.where(abs(az) < split, .75, -.75) * smooth(-abs(q[:, 2] - head.c[2] + .02), -.10, -.04)], 1) * beside[:, None]
        into = np.minimum((want * nn).sum(1), 0) * (d < off * 1.5 + .002); want = unit(want - nn * into[:, None])
        dr = unit(dr + (want - dr) * np.minimum(1, h / stiff)[:, None])
        new = q + dr * h[:, None]; s = s + h
        d, nn = head.dist(new, close); o = (off * np.clip(.12 + s / rise, 0, 1) + lay.get('clear', .012) * smooth(head.eye - new[:, 1], .07, .12) * (1 + .4 * smooth(head.c[2] - new[:, 2], -.02, .04))) * (lay['body'](new - head.c) if 'body' in lay else 1) + lay.get('over', 0) * np.clip(s / .03, 0, 1)
        new = new + nn * (np.maximum(o - d, 0) - np.maximum(d - o, 0) * lie * np.minimum(1, hug * h / .006) * (d < .05))[:, None]
        dr = unit(unit(new - q) + dr * .5); q = new; path.append(q)
    path = np.array(path); keep = np.full(N, 1.)
    if 'level' in lay:                        # the cut: every strand ends where it first drops below its level
        cut = head.eye + lay['level'](az, el) + R.normal(size=N) * lay.get('ragged', .008)
        below = path[..., 1] < cut; keep = np.where(below.any(0), np.maximum(below.argmax(0), 3) / steps, 1.)
    return path, keep


def pull(head, lay, p, n, az, el, R, steps=40):
    """Hair drawn tight over the head to a tie: great circles that end together."""
    f = np.linspace(0, 1, steps + 1)[:, None, None]; tie = lay['tie']; a, b = unit(p - head.c), unit(tie)
    if lay.get('sides'): b = np.where(p[:, :1] > 0, b, b * [-1, 1, 1])
    b = unit(b + R.normal(size=p.shape) * lay.get('miss', .022)); w = np.arccos(np.clip((a * b).sum(-1, keepdims=True), -1, 1)) + 1e-6
    d = unit((np.sin((1 - f) * w) * a + np.sin(f * w) * b) / np.sin(w)); r = np.full(d.shape[:2], .16)
    if 'over_ears' in lay:                    # combed back: up over the head or over the ear first, then down to the nape
        b = unit(np.c_[lay['over_ears'] * np.tanh(a[:, :1] / .45), np.full((len(a), 1), tie[1]), np.full((len(a), 1), tie[2])] + R.normal(size=p.shape) * lay.get('miss', .022)); x = a[:, 0] * 1.05; m = unit(np.stack([x, np.sqrt(np.maximum(1 - x * x - .09, .03)), 0 * x - .3], 1)); k = smooth(a[:, 2], -.45, .15)[:, None]
        m = m * k + unit(a + b) * (1 - k); w = np.arccos(np.clip((a * b).sum(-1, keepdims=True), -1, 1)) + 1e-6; d = unit((1 - f) ** 2 * a + 2 * f * (1 - f) * m * 1.15 + f ** 2 * b)
    # hair combed back keeps a slight sag instead of the shortest way
    d = unit(d + DOWN * (lay.get('sag', .08) * np.sin(f * np.pi) * np.minimum(w, 1)))
    if 'open' in lay: side = np.sign(p[:, 0]) * lay['open'] * smooth(a[:, 1], .2, .6) * smooth(a[:, 2], -.5, .3); d[..., 0] += side * np.sin(np.clip(f[..., 0] * 1.15, 0, 1) ** .7 * np.pi) * smooth(-abs(p[:, 0]), -.075, -.02); d = unit(d)          # from a parting to the sides first
    off = lay['off'] * (1 + (R.random(len(p)) - .5) * lay.get('noise', .12)) * np.clip(lay.get('start', .1) + f[..., 0] * w[:, 0] * .1 / .045, 0, 1) * (1 + (.5 if 'body' not in lay else -.65) * smooth(f[..., 0], .6, 1))
    over = lay.get('over', 0) * np.minimum(1, f[..., 0] * w[:, 0] * .1 / .03)          # layers keep the same small distance where the hair stands high, or the top one floats and its strips show as steps
    for _ in range(40 if 'over_ears' in lay else 14):
        q = d * r[..., None]; r = r + off * (lay['body'](q.reshape(-1, 3)).reshape(r.shape) if 'body' in lay else 1) + over - head.dist(head.c + q, lay.get('close', .012))[0]
    return head.c + d * r[..., None], np.ones(len(p))


def coil(head, lay, R, steps=26):
    """Strands wound around a knot of hair."""
    N = lay['n']; out = unit(lay['tie']); u = unit(np.cross(out, [0, 1, .01])); w = np.cross(out, u); r = lay['r']
    p, _ = head.cast(out[None]); f = np.linspace(0, 1, steps + 1)[:, None]
    a = R.random(N) * 6.283 + f * R.uniform(2.4, 4.2, N); lat = R.uniform(-.7, 1.45, N) + R.uniform(-.6, .6, N) * (f - .5); size = r * (1 + (R.random(N) - .5) * .16)
    ring = u * np.cos(a)[..., None] + w * np.sin(a)[..., None]
    path = p + out * (r * .62) + (ring * np.cos(lat)[..., None] + out * (np.sin(lat) * .8)[..., None]) * size[..., None]
    return path, np.ones(N)


def rope(head, lay, R, steps=40):
    """A tied tail: strands around one falling middle line, narrow at the band, full below it, thin at the end.
    With `plait` three such strands cross over each other. Returns paths and the direction out of the tail."""
    N, tie, L = lay['n'], unit(lay['tie']), lay['len']; p, _ = head.cast(tie[None]); q = p[0] + tie * (lay.get('start', .010)); d = unit(tie * lay.get('push', 1.) + np.array(lay.get('up', (0, .2, 0)))); h = L / steps
    size = lambda f: np.interp(f, [0, .05, .16, .38, .72, 1], lay.get('girth', [.45, .5, .85, 1, .8, .42])) * lay['r']; mid = [q]
    for k in range(steps):
        d = unit(d + (DOWN + np.array(lay.get('lean', (0, 0, 0)), float) - d) * min(1, h / lay.get('stiff', .045))); q = q + d * h
        for _ in range(3): e, nn = head.dist(q[None]); q = q + nn[0] * max(size((k + 1) / steps) * .62 + .004 - e[0], 0) * min(1, (k + 1) / 4)
        mid.append(q)
    mid = np.array(mid)
    for _ in range(3): mid[1:-1] = mid[1:-1] * .5 + (mid[:-2] + mid[2:]) * .25
    f = np.linspace(0, 1, steps + 1); tg = unit(np.gradient(mid, axis=0)); _, out = head.dist(mid); out = unit(out + tie * .6); w = unit(np.cross(tg, out)); u = np.cross(w, tg)
    a, rho = R.random(N) * 6.283, np.sqrt(R.uniform(lay.get('core', .25), 1, N)); keep = 1 - lay.get('uneven', .25) * R.random(N) ** 1.5; r = size(f)[:, None] * rho * (1 + R.normal(size=N) * .06)
    turn = a + lay.get('twist_', .5) * (f[:, None] - .3) * R.normal(1, .4, N); x, y = np.cos(turn) * r, np.sin(turn) * r * .72; cx = cy = 0
    if 'plait' in lay:                        # each strand swings to the side and passes over at twice the pace
        three = np.arange(N) % 3; t = f[:, None] * L / lay['plait'] * 6.283 + three * 2.0944; loose = smooth(f, .86, .93)[:, None]; g = size(f)[:, None]
        cx, cy = np.sin(t) * g * .62 * (1 - loose), np.sin(2 * t) * g * .34 * (1 - loose); x, y = x * (.62 + .3 * loose), y * (.75 + .2 * loose)
    if 'wave' in lay: ph = R.normal(0, .35, N) + np.round(a / 1.05) * 1.9; am = lay['wave'][0] * smooth(f, .15, .5)[:, None]; x = x + am * np.sin(f[:, None] * L / lay['wave'][1] * 6.283 + ph); y = y + am * .7 * np.cos(f[:, None] * L / lay['wave'][1] * 6.283 + ph)
    path = mid[:, None] + w[:, None] * (x + cx)[..., None] + u[:, None] * (y + cy)[..., None]; way = w[:, None] * x[..., None] + u[:, None] * (y * 1.4)[..., None]
    if lay.get('sides'): m = np.where(np.arange(N) // 3 % 2, 1, -1)[None, :, None] * [1, 0, 0] + [0, 1, 1]; path, way = path * m, way * m
    return path, keep, unit(way)


def at(path, t):
    """Points of every path at fractions t (rows, strands)."""
    x = np.clip(t, 0, 1) * (len(path) - 1); i = np.minimum(x.astype(int), len(path) - 2); k = (x - i)[..., None]; j = np.arange(path.shape[1])
    return path[i, j] * (1 - k) + path[i + 1, j] * k


def locks(path, lay, R):
    """Neighbours run together towards their ends."""
    N = path.shape[1]; k = max(2, N // lay.get('lock', 7)); lead = R.choice(N, k, replace=False); key = path[0] * .6 + path[-1] * .4
    _, near = cKDTree(key[lead]).query(key, k=2); own = lead[near[:, 0]]
    f = np.linspace(0, 1, len(path))[:, None, None]; g = lay.get('gather', .5) * R.uniform(.5, 1.2, N)[None, :, None]
    return path + (path[:, own] - path) * np.clip(g, 0, .95) * f ** 1.6, own


def bundle(head, lay, path):
    """Every layer runs together into the same few large locks, by the direction in which a strand hangs, and each lock
    waves and curls as one body. So a cut ends in soft thick locks instead of single points."""
    q = path - head.c; mid = q[int(len(path) * .7)]; a = np.arctan2(mid[:, 0], mid[:, 2]); n = lay['bundle']; step = 2 * np.pi / n
    own = np.floor(a / step + .5).astype(int) % n; heart = (own + .22 * np.sin(own * 12.9)) * step; off = (heart - a + np.pi) % (2 * np.pi) - np.pi
    low = head.eye + .03 - path[..., 1]; g = lay.get('gather', .5) * smooth(low, 0, .13); c, sn = np.cos(off * g), np.sin(off * g)
    x, z = q[..., 0] * c + q[..., 2] * sn, q[..., 2] * c - q[..., 0] * sn; rad = np.hypot(x, z) + 1e-6; x, z = x / rad, z / rad
    b = np.clip(low / .02, 0, 28.99); k = b.astype(int); key = own * 30 + k; count = np.bincount(key.ravel(), minlength=n * 30) + 1e-6          # how far out each lock hangs at each height
    far = (np.bincount(key.ravel(), rad.ravel(), n * 30) / count).reshape(n, 30); far = np.where(far > .02, far, rad.mean()); far[:, 1:-1] = far[:, 1:-1] * .5 + (far[:, :-2] + far[:, 2:]) * .25
    heavy = far[own, k] * (1 - b + k) + far[own, np.minimum(k + 1, 29)] * (b - k); rad = rad + (heavy - rad) * g * .8
    amp, wl = lay['swing'] if 'swing' in lay else (0, 1); a = own * 1.1 + .8 * np.sin(own * 78.2) + low / (wl * (1 + .10 * np.sin(own * 51.3))) * 6.283; amp = amp * (1 + .25 * np.sin(own * 37.7)) * smooth(low, .0, .09)
    rad = rad + (np.cos(a) + .6) * amp; side = np.sin(a) * amp * .8
    return head.c + np.stack([x * rad + z * side, q[..., 1], z * rad - x * side], -1), own


def relax(path, rounds=2):
    for _ in range(rounds): path[1:-1] = path[1:-1] * .5 + (path[:-2] + path[2:]) * .25
    return path


def shape(head, lay, path, keep, R):
    """Cut, gather, curl, then place more points where a strand bends."""
    M, N = 41, path.shape[1]; close = lay.get('close', .02); grown = lay['grow'] not in ('coil', 'rope')
    path = at(path, np.linspace(0, 1, M)[:, None] * keep); f = np.linspace(0, 1, M)[:, None]
    own = np.arange(N)
    if grown and 'bundle' in lay: path, own = bundle(head, lay, path)
    elif grown and lay.get('gather', .5) and N > 20: path, own = locks(path, lay, R)
    L = np.linalg.norm(np.diff(path, axis=0), axis=2).sum(0); arc = f * L
    _, nn = head.dist(path, close); tg = unit(np.gradient(path, axis=0)); side = unit(np.cross(tg, nn))
    if 'turn' in lay:                         # ends bend in (> 0) or out over the last `turnFrom` metres
        x = np.clip(1 - (L - arc) / lay.get('turnFrom', .07), 0, 1); out = path - head.c; out[..., 1] = 0; h = smooth(head.eye - path[..., 1], 0, .05)[..., None]
        out = unit(nn * (1 - h) + unit(out) * h)          # level where it hangs: over a shoulder the nearest surface points up
        path = path - out * (lay['turn'] * (x ** 2 - lay.get('swell', 0) * np.sin(x * np.pi)))[..., None]; path[..., 1] += lay.get('roll', 0) * x ** 3          # roll: the last bit rises again
    if 'hook' in lay:                         # ends of a fringe swing back towards the middle
        x = np.clip(1 - (L - arc) / lay.get('turnFrom', .07), 0, 1); path[..., 0] -= np.sign(path[-1, :, 0]) * lay['hook'] * x ** 2 * smooth(path[-1, :, 2], head.c[2] + .03, head.c[2] + .06)
    if 'wave' in lay:                         # amplitude, wavelength, how round: a lock swings as one
        amp, wl, rnd = lay['wave']; ph = path[0, own] @ [26., 9., 26.] + (R.random(N) * lay.get('loose', 1.5))[own] + R.normal(size=N) * .22; size = (R.uniform(.7, 1.3, N))[own]
        a = ph + arc / (wl * R.uniform(.88, 1.14, N)[own]) * 6.283; grow_ = amp * size * smooth(arc, *lay.get('waveFrom', (.02, .10)))
        path = path + side * (np.sin(a) * grow_)[..., None] + nn * ((np.cos(a) + 1) * grow_ * rnd)[..., None]
    if grown:
        path = relax(path, lay.get('calm', 4)); base = lay['off'] * np.clip(.1 + arc / .02, 0, 1) * .55 + lay.get('clear', .012) * smooth(head.eye - path[..., 1], .07, .12) * (1 + .4 * smooth(head.c[2] - path[..., 2], -.02, .04))
        for _ in range(2): path = relax(head.push(path, base, close), 1)
        path[1:] = head.push(path[1:], base[1:] * .8, close)
    seg = lay.get('seg', 12); bend = np.zeros((M, N)); t = unit(np.diff(path, axis=0)); bend[1:-1] = np.linalg.norm(np.diff(t, axis=0), axis=2)
    c = np.cumsum(1 / M + bend * lay.get('bends', .35), 0); c = (c - c[0]) / (c[-1] - c[0]); x = np.linspace(0, 1, seg + 1)
    k = np.stack([np.interp(x, c[:, i], f[:, 0]) for i in range(N)], 1)
    return at(path, k), k, L, own


def grow(head, st, seed=1):
    """One style to strips: returns v, n, uv, t, tangent, plus per vertex (root 0 .. tip 1, depth)."""
    R = np.random.default_rng(seed); line = st.get('hairline') or (LINE_M if st.get('line') == 'm' else LINE_F); Head.cover = st.get('cover'); strips = []
    for lay in filter(lambda x: x['n'], st['layers']):
        lay = {'grow': 'comb', **lay}; close = lay.get('close', .02)
        if lay['grow'] == 'coil': path, keep = coil(head, lay, R)
        elif lay['grow'] == 'rope': path, keep, way = rope(head, lay, R)
        elif lay['grow'] == 'lent':               # along a shape somebody else modelled, see borrow.py
            path = head.lent.paths(head.lent_v, head.c + [0, .11, -.02], lay['n'], 40, R)
            if 'open' in lay: q = path - head.c; path = path[:, ~((abs(q[..., 0]) < lay['open']) & (q[..., 2] > .05) & (q[..., 1] < .066)).any(0)]          # keeps the forehead free
            keep = np.ones(path.shape[1]); p = path[0]; az, el = head.angles(p); path = path + np.cumsum(R.normal(size=path.shape), 0) * lay.get('loose', .0004)
        else:
            p, n, az, el = roots(head, lay, line, R)
            if len(p) < 2: continue
            if callable(lay['off']): lay['off'] = lay['off'](az, el)
            path, keep = (pull if lay['grow'] == 'pull' else comb)(head, lay, p, n, az, el, R)
        pts, f, L, own = shape(head, lay, path, keep, R); S, N = f.shape
        nn = head.dist(pts, close)[1]; axis = head.c + [0, -.02, 0]; round_ = pts - axis; hang = smooth(head.eye + .04 - pts[..., 1], 0, .08)[..., None]; round_[..., 1] *= 1 - hang[..., 0]
        if lay['grow'] == 'coil': nn = round_ = pts - (path.mean((0, 1)) - unit(lay['tie']) * lay['r'] * .3); hang = 0
        if lay['grow'] == 'rope': nn = round_ = unit(at(way, f)); hang = 0
        nrm = unit(nn * (.5 - .45 * hang) + unit(round_) * (.5 + .45 * hang)); tg = unit(np.gradient(pts, axis=0)); flat = unit(nn * (1 - .95 * hang) + unit(round_) * .95 * hang) if lay['grow'] in ('comb', 'pull') else nrm; side = unit(np.cross(tg, flat)); side[0] = side[1]          # strips lie flat on the shape, or its outline gets steps
        tilt = R.normal(size=N) * lay.get('tilt', .14) + (R.random(N) - .5) * lay.get('twist', .3) * f
        side, up = side * np.cos(tilt)[..., None] + flat * np.sin(tilt)[..., None], nrm
        wid = lay['w'] * (lay['slim'](az, el) if 'slim' in lay else lay.get('thin', 1)) * R.uniform(.7, 1.3, N) * (.6 + .4 * np.minimum(1, f * L / .012) if lay['grow'] in ('coil', 'rope') or lay.get('fuzz') else .10 + .90 * smooth(f * L, 0, np.minimum(lay.get('point', .022), L * .5))) * (1 - lay.get('taper', .25) * f ** 2)
        tip = np.minimum(lay.get('tip', .07) * R.uniform(.6, 1.4, N), L * .75)             # the painted ends keep their length on long hair
        v = np.where(f * L < L - tip, .5 * f * L / np.maximum(L - tip, 1e-6), 1 - .5 * (L - f * L) / np.maximum(tip, 1e-6))
        col = R.integers(*lay.get('cols', (0, 4)), N); flip = R.choice([-1, 1], N); deep = lay.get('depth', 1.) * (1 - R.random(N) ** 2 * lay.get('patchy', .3)) * (1 - R.random(N)[own] * lay['by_lock'] if 'by_lock' in lay else 1); root = np.clip(np.maximum(f, f * L / lay.get('shade', .11)), 0, 1)
        arm = ((abs(pts[..., 0]) > .142) & (pts[..., 1] < head.eye - .13)).any(0)                      # nor over the arms
        face = ((abs(pts[..., 0]) < lay.get('cheek', .058)) & (abs(pts[..., 1] - head.eye + .055) < .04) & (pts[..., 2] > head.c[2] + .03)).any(0) | ((abs(pts[..., 0]) < lay.get('cheek', .058) - .009) & (abs(pts[..., 1] - head.eye + .012) < .013) & (pts[..., 2] > head.c[2] + .03)).any(0)     # nor across the eyes
        throat = arm | face | ((pts[..., 1] < head.eye - .095) & (abs(pts[..., 0]) < .045 + .017 * smooth(head.eye - pts[..., 1], .11, .15)) & (pts[..., 2] > .02)).any(0)     # nothing hangs down the middle of the throat
        if lay['grow'] in ('rope', 'coil'): throat = np.zeros(N, bool)          # a tail is placed as a whole
        ends = np.array([-1, 1.])[None, None, :]
        P = pts[:, :, None] + side[:, :, None] * (wid[..., None] * ends / 2)[..., None]
        B = unit(nrm[:, :, None] + side[:, :, None] * (ends * .16)[..., None])
        U = np.stack([np.broadcast_to((col + .5)[None, :, None] / 8 + ends * flip[None, :, None] * .47 / 8, P.shape[:3]), np.broadcast_to(v[..., None], P.shape[:3])], -1)
        A = np.stack([np.broadcast_to(.035 + .965 * root[..., None], P.shape[:3]), np.broadcast_to(deep[None, :, None], P.shape[:3])], -1)
        T = np.broadcast_to(tg[:, :, None], P.shape); free = f * L / .4 if lay['grow'] == 'rope' else 0 * f if lay['grow'] in ('coil', 'pull') else np.minimum((head.eye - .02 - pts[..., 1]) / .4, f * L / .4)          # how long a piece of the strand can swing
        G = np.broadcast_to((np.clip(free, 0, 1) ** 1.4)[..., None, None], (*P.shape[:3], 1))
        i = np.arange(S - 1)[:, None] * 2; quad = (i + np.array([0, 2, 1, 1, 2, 3])).reshape(-1, 3)
        if lay['grow'] in ('comb', 'pull') and 'inset' in lay and 'start' not in lay:                              # fine strands along the edge, so the forehead has no steps
            if lay.get('sides'): wid = wid * (.4 + .6 * smooth(abs(p[:, 0]), .002, .02))
            P = pts[:, :, None] + side[:, :, None] * ((wid * (.4 + .6 * smooth(el - np.interp(abs(az), *line), 1, 14)))[..., None] * ends / 2)[..., None]
        step_ = unit(np.diff(pts, axis=0)); kink = ((step_[1:] * step_[:-1]).sum(-1) < lay.get('kink', -.1 if 'wave' in lay else .25)).any(0) if lay['grow'] == 'comb' and S > 3 else np.zeros(N, bool)
        flat_ = ((abs(step_[..., 1]) < (.5 if lay.get('off_arm') else .35)) & (pts[1:, :, 1] < head.eye - .06) & (abs(pts[1:, :, 0]) > .05)).sum(0) > 1 if lay['grow'] == 'comb' and not ('bundle' in lay and lay.get('off_arm')) else kink      # nothing lies across a collar
        if lay['grow'] == 'coil' and lay.get('sides'): m = np.where(np.arange(N) % 2, 1., -1.)[None, :, None, None] * [1, 0, 0] + [0, 1, 1]; P, B, T = P * m, B * m, T * m[:, :, 0:1]
        if 'level' in lay and lay['grow'] == 'comb': throat = throat | (pts[..., 1].min(0) < head.eye + lay['level'](az, el) - .010 - 1.5 * lay.get('ragged', .008))          # nor far below the cut
        rank = R.random(N) + lay.get('late', 0); fine = lay.get('fuzz', lay['w'] < .0045); tips = lay.get('soft', .5 if lay['w'] < .0115 else 2)      # what the second, blended pass draws: the painted ends (the shader fades them in)
        starts = np.arange(S - 1) < (1 if lay['grow'] in ('comb', 'pull') and lay.get('depth', 1) > .85 else 0); ends_ = [quad[np.repeat((v[1:, j] > tips) | starts, 2)] if not fine else quad for j in range(N)]
        strips += [(rank[j], [x[:, j].reshape(-1, x.shape[-1]) for x in (P, B, U, T, A, G)], quad[:0] if fine else quad, ends_[j]) for j in np.where(~(throat | kink | flat_))[0]]
    strips = thin.thin(sorted(strips, key=lambda s: s[0]), head, atlas()[1]); base = np.cumsum([0] + [len(s[1][0]) for s in strips])
    v, n, uv, tan, depth, sway = (np.concatenate([s[1][i] for s in strips]) for i in range(6)); t, soft = (np.concatenate([s[k] + b for s, b in zip(strips, base)]) for k in (2, 3))
    if not st.get('tight') and len(v) > 5000:          # neighbours share one direction of light: a crossing strand would catch it as a pale chip
        flat = unit(tan); _, near = cKDTree(v).query(v, k=40, distance_upper_bound=.016); near = np.where(near < len(v), near, np.arange(len(v))[:, None]); mean = flat[near]
        mean = (mean * np.sign((mean * flat[:, None]).sum(2, keepdims=True))).mean(1); tan = unit(flat * .15 + mean * .85)
    print(f'  {len(strips)} strips, {len(t)} solid and {len(soft)} blended triangles')
    return v, n, uv, t, tan, depth, soft, sway[:, 0]


@functools.lru_cache(1)
def atlas(): return strand_atlas()


def strand_atlas(size=1024, seed=3):
    """8 columns of fine strands, root at the top: 4 dense, 2 medium, 2 loose. L = tone, A = coverage.
    The upper half is full; below it strands end one by one in small uneven tufts."""
    R = np.random.default_rng(seed); W = H = size; cw = W // 8; tone, al = np.zeros((H, W)), np.zeros((H, W)); y = np.arange(H) / H
    for c in range(8):
        n = [230, 215, 200, 185, 95, 72, 30, 16][c]; tufts = R.random(9 if c < 6 else 5) * .84 + .08; late = R.uniform(-.12, .06, len(tufts))
        x0 = (np.arange(n) + R.random(n)) / n * .94 + .03; mean = R.normal(0, .03); wander = np.c_[R.normal(0, .035, 40), R.uniform(9, 24, 40)]; bunch = R.normal(0, .16, 60)          # hairs lie in bunches, light and dark, that still show from a few metres away
        for k in R.permutation(n):
            j = abs(tufts - x0[k]).argmin(); end = np.clip(1 - R.random() ** (1.15 if c < 4 else .9) * .5 + late[j], .5, 1); a, b, ph = R.normal(0, .012), R.normal(0, .06), R.random() * 6.28
            low = np.clip(y - .35, 0, 1) / .65
            x = np.clip(x0[k] + a * np.sin(y * 7 + ph) + wander[k % 40, 0] * np.sin(y * wander[k % 40, 1] + ph) + R.normal(0, .006) * np.sin(y * 47 + ph) + b * low ** 2 + (tufts[j] - x0[k]) * .45 * low ** 1.5, .012, .988) * cw + c * cw
            wd = R.uniform(.7, 1.5) * (1 - .55 * np.clip((y - end + .3) / .3, 0, 1)); t = np.clip(R.normal(.60 + mean, .13) + bunch[int(x0[k] * 14)] * .7 + bunch[14 + int(x0[k] * 37)], .10, 1) * (1 + .12 * np.sin(y * R.uniform(3, 9) + ph))
            fade = np.clip((end - y) / .10, 0, 1) ** .7 * np.clip(y / (.006 if c < 4 else .02), 0, 1)
            for o in (-1, 0, 1, 2):
                xi = np.floor(x).astype(int) + o; cov = np.clip(wd - abs(xi - x) + .15, 0, 1) * fade; ok = (xi >= c * cw) & (xi < (c + 1) * cw) & (cov > .02)
                yy, xx, cc = np.arange(H)[ok], xi[ok], cov[ok]; tone[yy, xx] = tone[yy, xx] * (1 - cc) + t[ok] * cc; al[yy, xx] = np.maximum(al[yy, xx], cc)
    for c in range(8):                        # strips lie across each other: a column of another average tone would show as a patch
        part = np.s_[:, c * cw:(c + 1) * cw]; full = al[part].sum(1); mean = gaussian_filter1d((tone[part] * al[part]).sum(1), 50) / (gaussian_filter1d(full, 50) + 1e-6)
        tone[part] = np.clip(tone[part] + (.56 - mean)[:, None] * .85, .05, 1)
    # bleed tone outwards so mipmaps never pick up a dark rim
    m = gaussian_filter(al, 3) + 1e-4; fill = gaussian_filter(tone * al, 3) / m
    return np.where(al > .15, tone, fill), al


# ---- flows: the way hair is combed at a point q, measured from the middle of the head

def parted(x=0., front=0., back=.25):
    """Away from a parting that runs from the forehead to the crown. front > 0 combs the front forward, < 0 back."""
    a = np.array([x, .072])

    def flow(q, az, el):
        b = np.array([x * .6, PART_END]); t = np.clip(((q[:, [0, 2]] - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None]
        away = q[:, [0, 2]] - (a + (b - a) * t); d = np.zeros_like(q); d[:, [0, 2]] = unit(away)
        d[:, 2] += front * smooth(q[:, 2], 0, .06) - back * smooth(-q[:, 2], -.08, 0)
        if front < .3: d[:, 2] -= .45 * smooth(q[:, 2], .062, .082)          # the first hair behind the forehead goes back before it falls
        d[:, 1] = -.15
        return d
    return flow


def from_crown(sweep=0., forward=1.2):
    """Out of the whorl in all directions, with the top combed forward and a little to one side."""
    def flow(q, az, el):
        d = q - CROWN; d[:, 1] = -.03; d = unit(d); k = smooth(q[:, 1], .035, .075) * smooth(q[:, 2], -.05, .0)
        turn = np.stack([-d[:, 2], d[:, 1] * 0, d[:, 0]], 1) * .35 * smooth(-np.linalg.norm(q - CROWN, axis=1), -.05, -.01)[:, None]     # the hair turns around the whorl
        front = np.stack([sweep + q[:, 0] * 3, q[:, 0] * 0 - .2, q[:, 0] * 0 + forward], 1)
        return (d + turn) * (1 - k)[:, None] + unit(front) * k[:, None]
    return flow


def towards(x, y, z):
    return lambda q, az, el: np.tile(unit(np.array([x, y, z], float)), (len(q), 1))


def puff(top=.5, side=.25, low=-.1, part=None, back=0., notch=.42, flat=0., dome=0.):
    """Where hair stands off the head: most at the crown, some at the sides above the ears, less below them.
    dome: how much the height gathers in the middle, so the outline is round and not square."""
    def body(q):
        up = smooth(q[:, 1], .02, .085) * (1 - dome * np.maximum(.75 * smooth(abs(q[:, 0]), .015, .07), .6 * smooth(q[:, 2], .03, .085))); wide = smooth(abs(q[:, 0]), .035, .07) * smooth(q[:, 1], -.045, .0) * (1 - up)
        near = 1 if part is None else notch + (1 - notch) * smooth(abs(q[:, 0] - part * smooth(q[:, 2], -.05, .07)) + .06 * smooth(-q[:, 2], -PART_END - .02, .03), .0, .075)          # low beside a parting, or the head gets two humps
        return near * (1 + top * up * (.75 + .25 * smooth(-q[:, 2], -.03, .03)) + side * wide + low * smooth(-q[:, 1], *((.03, .08) if low > -.5 else (-.02, .065)))) * (1 - back * smooth(-q[:, 2], .045, .085) * smooth(-q[:, 1], -.055, -.01)) * (1 - flat * smooth(abs(q[:, 0]), .045, .072) * smooth(-q[:, 1], -.095, .005))          # flat: sides that lie close above the ear
    return body


def near_part(x, wide):
    """Roots within `wide` of the parting or the whorl: this hair ends up on the outside."""
    a = np.array([x, .072]); b = np.array([x * .6, PART_END])

    def where(az, el, d):
        q = d[:, [0, 2]] * .095; t = np.clip(((q - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None]
        return (np.minimum(np.linalg.norm(q - (a + (b - a) * t), axis=1), np.linalg.norm(q - CROWN[[0, 2]], axis=1) + .004) < wide) & (d[:, 1] > 0)          # the whorl covers the back
    return where


# ---- parts that several styles share

def rim(line, inner=.22, deep=20):
    """Hair combed flat shows the roots of its edge and few of those further in."""
    def where(az, el, d):
        x = np.modf(abs(np.sin(d @ [127.1, 311.7, 74.7]) * 43758.5))[0]; return x < inner + (1 - inner) * (1 - smooth(el - np.interp(abs(az), *line), deep * .5, deep))
    return where


def baby(n=420, line=LINE_F, length=.024, flow=None, **more):
    """Short fine hairs along the edge of the scalp, so the hair does not start at a line."""
    edge = lambda az, el, d: (el < np.interp(abs(az), *line) + 8) & ((abs(az) < 55) | (abs(az) > 98))
    flow = flow or (lambda q, az, el: np.stack([np.sin(np.radians(az)) * .9, np.where(abs(az) > 120, -1, .1), np.full(len(az), -.5)], 1))
    return {**dict(n=n, where=edge, inset=-2.5, len=length, uneven=1, flow=flow, off=.0012, lift=.12, stray=.3, w=.0075, cols=(6, 8), fuzz=True, tip=.02, seg=2, depth=.9, gather=0, close=0, calm=1, soft=0, shade=.02), **more}


def lent(folder, base, n=1500, w=.0085, more=(), **own):
    """Our strips along borrowed locks, over a dark base of our own that hides the scalp."""
    lay = dict(grow='lent', off=.004, gather=0, calm=1, seg=16, bends=.5, tip=.07, tilt=.12, patchy=.25, part_ways=0, clear=0, close=.012, kink=-1, cheek=.079, **own)
    under = [x for x in base['layers'][:2]]
    return {**base, 'lent': folder, 'layers': under + [{**lay, **dict(n=int(n * .6), w=w, cols=(0, 6), depth=.85)}, {**lay, **dict(n=int(n * .4), w=w * .55, cols=(4, 8), loose=.0007)}, baby(420), *more,
        dict(n=260, where=lambda az, el, d: abs(d[:, 0]) < .16, inset=.5, len=.055, uneven=.5, flow=lambda q, az, el: np.stack([np.sign(q[:, 0]) * .35, 0 * az, -np.ones(len(q))], 1), off=.0035, lift=.1, w=.010, cols=(0, 4), depth=.7, tip=.02, seg=5, gather=0)]}          # closes the parting


def stray(flow, length, n=36, level=None, off=.013, where=lambda az, el, d: abs(az) > 45):
    """A few single hairs that leave the shape."""
    lay = dict(n=n, len=length, uneven=.7, flow=flow, off=off, lift=.6, stray=.25, hug=.35, w=.003, cols=(7, 8), tip=.10, seg=16, taper=.6, gather=0, bends=.6, late=.5, inset=4, where=where)
    return {**lay, 'level': level, 'ragged': .012} if level else lay


def fringe(n, low=.020, wide=54, fan=2.2, back=84, sweep=0., **more):
    """Hair combed over the forehead, a little longer towards the temples."""
    where = lambda az, el, d: (abs(az) < wide) & (el < back) & (el > 31 - .10 * abs(az))
    flow = lambda q, az, el: np.stack([sweep + q[:, 0] * fan * 4, np.full(len(q), -.35), np.full(len(q), 1.)], 1)
    level = lambda az, el: low - .022 * smooth(abs(az), 18, 34) - .050 * smooth(abs(az), 34, 52)
    return {**dict(n=n, where=where, inset=0, len=.16, level=level, ragged=.009, flow=flow, off=.011, lift=.3, rise=.02, stiff=.016, stray=.10, grav=.3, w=.005, cols=(3, 8), tip=.045, seg=8, lock=5, gather=.18, taper=.1, close=.012, hug=.7), **more}


def ends(n, low, sweep=.2, **more):
    """Single hairs at the lower edge of a short fringe, some a little longer: without them it ends in a row of teeth."""
    return fringe(n, low=low, sweep=sweep, w=.0024, cols=(5, 8), off=.0125, tip=.035, taper=.6, gather=.1, ragged=.007, uneven=.5, seg=6, **{'wide': 40, 'back': 60, **more})


def temple(n=200, low=-.075):
    """Longer hair beside a fringe that joins it to the sides, so no bare strip is left."""
    where = lambda az, el, d: (abs(az) > 34) & (abs(az) < 72) & (el > 20) & (el < 58)
    flow = lambda q, az, el: np.stack([np.sign(az) * (.9 - .5 * smooth(abs(az), 40, 70)), np.full(len(q), -.8), np.full(len(q), .35)], 1)
    level = lambda az, el: low + .06 * smooth(-abs(az), -56, -34)
    return dict(n=n, where=where, inset=0, len=.24, level=level, ragged=.016, flow=flow, off=.009, lift=.25, w=.0075, cols=(2, 7), tip=.05, seg=9, gather=.35, turn=.004, depth=.9)


def long_hair(level, part=0., front=.08, n=900, off=.016, more=(), reach=.62, face=9, frame=130, frame_low=-.095, notch=.62, fill=0, layers=(), **ends):
    """Loose hair with a parting, cut at `level`: a dark base, the body, the outer hair from the parting, and the parting itself."""
    F = parted(part, front); lay = {**dict(len=reach, level=level, flow=F, inset=1, bare=1, cheek=.079, tip=.09, seg=13, ragged=.02, gather=.38, rise=.010, body=puff(.18, .60, part=part, notch=notch), tilt=.03, twist=.10, patchy=.08), **ends}
    under, half = (dict(gather=ends['gather'] * k) for k in (.25, .7)) if 'bundle' in ends else ({}, {})          # the hair below stays spread, so no gap opens between the locks
    over = lambda az, el, d: (abs(az) > 48) & (abs(az) < 138)          # hair that would part over the shoulder is layered to end on it, so the neck stays covered
    return dict(layers=[
        {**lay, **dict(n=int(n * .34), level=lambda az, el: level(az, el) + .012, off=off * .35, lift=.1, w=.019, seg=max(8, round(lay['seg'] * .6)), cols=(0, 3), depth=.72, lock=5, **under)},
        {**lay, **dict(n=int(n * .40), off=off * .7, lift=.2, point=.05, w=.0145, cols=(0, 5), depth=.97, **half)},
        {**lay, **dict(n=int(n * .34), off=off, lift=.3, point=.06, seg=round(lay['seg'] * 1.5), bends=.6, w=.0105, cols=(1, 6), where=near_part(part, .036))},
        {**lay, **dict(n=int(n * .14), off=off, lift=.5, seg=round(lay['seg'] * 1.4), bends=.6, w=.007, cols=(0, 6), where=near_part(part, .007))},
        {**lay, **dict(n=int(n * .12), off=off * 1.05, lift=.45, seg=round(lay['seg'] * 1.5), bends=.6, w=.007, cols=(4, 7), where=near_part(part, .05), **(dict(ragged=.012) if 'bundle' in ends else dict(ragged=.03, gather=.15)))},
        {**lay, **dict(n=int(n * fill), off=off * .55, lift=.25, w=.013, cols=(0, 5), depth=.8, where=over, part_ways=0, split=0, ragged=.022, level=lambda az, el: -.150 + .02 * smooth(abs(abs(az) - 92), 12, 45), turn=.012, turnFrom=.06, clear=.004)},
        baby(560, flow=F, length=lambda az, el: .016 + .022 * smooth(abs(az), 20, 45), stray=.10, w=.0055, inset=.2, seg=4, lift=.12), stray(F, reach, 36, level),
        seal(part, off),
        dict(n=round(face * .6), where=lambda az, el, d: (abs(az) > 22) & (abs(az) < 50), inset=-.5, len=reach, level=lambda az, el: level(az, el) * .75, ragged=.02, uneven=.5, cheek=.069, flow=F, off=off * 1.1, lift=.3, stray=.1, w=.004, cols=(6, 8), tip=.12, seg=14, taper=.6, gather=.2),
        curtain(round(frame * 1.05), low=frame_low, part=part, reach=.30, cheek=.064, w=.0026, cols=(5, 8), point=.03, taper=.6, tip=.12, gather=.22, lock=20, uneven=.5, ragged=.03), *(curtain(n_, low=lo, part=part, reach=.40, w=.0085, cols=(0, 6), off=off * 1.05, cheek=.069, turn=-.040, swell=.30, turnFrom=.09, gather=.3, lock=16, ragged=.012, split=70) for n_, lo in layers), curtain(frame // 5, low=frame_low, part=part, reach=.30, w=.004, cols=(6, 8), off=.018, cheek=.069), *more])


def soft_line(line, flow, n=1300, length=.045, deep=11, nape=True, **more):
    """Single hairs that make the edge of the scalp: few at the line itself, close together a centimetre behind it."""
    size = lambda az, el: length * (1 - .45 * smooth(abs(az), 38, 52)) * (1 - .4 * smooth(abs(az), 70, 100)) * (1 - .5 * smooth(abs(az), 120, 150)); way = (lambda q, az, el: np.where(abs(az)[:, None] > 95, DOWN, flow(q, az, el))) if nape else flow
    where = lambda az, el, d: (el < np.interp(abs(az), *line) - 3.2 + uneven(az) + deep * np.modf(abs(np.sin(d @ [91.7, 247.3, 153.1]) * 43758.5))[0] ** .7) & ((abs(az) < 62) | (abs(az) > 107))
    return {**dict(n=n, where=where, inset=-2.6, ramp=0, len=size, uneven=.9, flow=way, off=.0022, lift=.16, stray=.13, w=.0027, cols=(6, 8), fuzz=True, tip=.02, seg=4, depth=.95, gather=.12, lock=5, close=0, calm=1, soft=0, shade=.03, point=.012, taper=.5), **more}


def tied(tie, tail, n=620, sides=False, wisps=16, strays=60, locks_=54, line=LINE_F, locks_low=-.095, edge_=800, **pulled):
    """Hair drawn over the scalp to one tie, or to one on each side, and what hangs or sits there."""
    tie = np.array(tie, float); lay = dict(grow='pull', tie=tie, sides=sides, flow=None, inset=1.2, ramp=8, gather=.15, lock=6, calm=2, tip=.015, taper=.35, close=.012, seg=14, tilt=.01, twist=.05, patchy=.12, shade=.14, where=rim(line), noise=.05, body=puff(1., .5, 0)); lay.update(pulled)
    def back(q, az, el):                      # the way the drawn hair leaves its root
        a, b = unit(q), unit(tie * (np.where(q[:, :1] > 0, [1, 1, 1], [-1, 1, 1]) if sides else 1)); d = unit(b - a * (a * b).sum(1, keepdims=True)); front = smooth(-abs(az), -60, -25)
        d[:, 0] += np.tanh(q[:, 0] / (.010 if 'open' in lay else .03)) * (.25 + .5 * lay.get('open', 0)) * front; d[:, 1] = d[:, 1] * (1 - front) + .12 * front; d[:, 2] -= .6 * front
        return unit(d)
    face = lambda az, el, d: (abs(az) > 36) & (abs(az) < 58) & (el < np.interp(abs(az), *LINE_F) + 7)
    old = lay['where']; wide = {**lay, 'where': lambda az, el, d: old(az, el, d) & ((abs(az) > 62) | (el > np.interp(abs(az), *line) + 3.5 + 8 * np.modf(abs(np.sin(d @ [61.7, 173.3, 119.9]) * 43758.5))[0])) & ~((abs(az) > 50) & (abs(az) < 100) & (el < np.interp(abs(az), *line) + 4))}          # a wide strip along the edge above the ear would show as one pale band
    return dict(tight=True, **({} if line is LINE_F else {'hairline': line}), layers=[
        dict(n=int(n * .42), off=.006, over=-.0022, w=.016, cols=(0, 3), depth=.8, **wide), dict(n=int(n * .58), off=.006, w=.0105, cols=(1, 5), **wide), dict(n=edge_, off=.006, over=-.0004, w=.0045, cols=(4, 8), **{**lay, 'where': lambda az, el, d: ((abs(az) < 96) & (el > np.interp(abs(az), *line) + 3.5 * smooth(abs(az), 54, 62))) & (el < np.interp(abs(az), *line) + 11), 'inset': 1.5, 'ramp': 9, 'point': .03, 'shade': .08}),
        dict(n=460, off=.006, over=-.0008, w=.007, cols=(2, 6), **{**lay, 'where': lambda az, el, d: (abs(az) > 98) & (el < np.interp(abs(az), *line) + 14), 'inset': 0, 'ramp': 4, 'point': .012, 'shade': .06}),
        dict(n=420 if tie[1] > 0 else 0, off=.0056, start=.5, w=.0055, cols=(3, 7), **{**lay, 'point': .007, 'shade': .05, 'close': .02, 'inset': -13, 'where': lambda az, el, d: (abs(az) > 63) & (abs(az) < 84) & (el > -10 + 9 * np.modf(abs(np.sin(d @ [269.5, 183.3, 97.1]) * 43758.5))[0]) & (el < 13)}),          # over the top of the ear, where a high tie would leave a gap
        dict(n=int(n * .16), off=.006, over=.0007, w=.0065, cols=(5, 8), **{**lay, 'soft': 0}), dict(n=150 if sides else 0, off=.005, w=.008, cols=(0, 5), **{**lay, 'where': lambda az, el, d: abs(d[:, 0]) < .06}),
        soft_line(line, back, 1900, .05, nape=False, gather=0, w=.0019, seg=3, fall=(-2, -1)),
        *([dict(n=230, off=.0066, w=.0085, cols=(0, 5), **{**lay, 'where': near_part(0, .016), 'point': .012, 'start': .3}), dict(n=120, off=.0070, w=.005, cols=(5, 8), **{**lay, 'where': near_part(0, .010), 'point': .012, 'start': .3}),
          dict(n=300, off=.0125, w=.0095, cols=(0, 5), **{**lay, 'open': 0, 'inset': 0, 'where': lambda az, el, d: (abs(d[:, 0]) < .62) & (d[:, 2] < .50) & (d[:, 2] > -.25) & (d[:, 1] > .5), 'point': .02, 'start': .12, 'body': lambda q: 1 - .55 * smooth(abs(q[:, 0]), .015, .068), 'ragged': 0})] if 'open' in lay else []),          # lifted at the crown, or the head looks flat from the front
        *tail,
        dict(n=strays, len=.055, uneven=1, flow=back, off=.007, lift=.5, stray=.35, hug=.15, w=.003, cols=(7, 8), tip=.05, seg=6, taper=.6, gather=0, inset=2, late=.5, depth=1),
        dict(n=wisps, where=face, inset=-.5, len=.2, level=lambda az, el: -.045 + 0 * az, ragged=.03, flow=towards(0, -1, -.1), off=.005, lift=.3, w=.0022, cols=(7, 8), tip=.12, seg=16, calm=8, taper=.6, split=0),
        side_locks(locks_, locks_low)])


def side_locks(n=54, low=-.095):
    """Thin locks left out at the temples, which soften the face under tied hair: they bow outwards and come back in at the jaw."""
    where = lambda az, el, d: (abs(az) > 40) & (abs(az) < 58) & (el < np.interp(abs(az), *LINE_F) + 9)
    flow = lambda q, az, el: np.stack([np.sign(az) * .75, np.full(len(q), -.7), np.full(len(q), .12)], 1)
    return dict(n=round(n * 1.3), where=where, inset=0, len=.24, level=lambda az, el: low + .035 * smooth(-abs(az), -50, -42), ragged=.018, flow=flow, off=.008, lift=.45, stiff=.03, w=.0021, cols=(6, 8), tip=.14, seg=18, lock=9, gather=.55, taper=.6, turn=.012, swell=.9, turnFrom=.10, hug=.3, calm=8, clear=.004, soft=0)


def tail(tie, length, n=170, r=.030, band=.013, **more):
    """The free end of a ponytail or plait, with the band around it."""
    lay = {**dict(grow='rope', tie=tie, len=length, r=r, seg=12, tip=.09, taper=.35, tilt=.25, twist=.4, patchy=.25, shade=.05), **more}
    return [dict(n=n, w=.012, cols=(0, 5), **lay), dict(n=n // 3, w=.0065, cols=(5, 8), **{**lay, 'core': .92, 'uneven': .4}),
            dict(grow='coil', tie=tie, sides=lay.get('sides'), n=30, r=band, off=.004, w=.007, cols=(0, 3), seg=8, gather=0, depth=.45)]


def half_up(tie, level, tail_, n=880, **ends):
    """The top drawn back to a tie, the rest loose."""
    st = long_hair(level, n=int(n * .75), part=0, front=-.3, face=0, split=40, **ends); above = lambda az, el, d: el > 4 + 14 * smooth(abs(az), 60, 150); top = [x for x in tied(tie, tail_, n=420, wisps=18, strays=40)['layers']]
    for x in st['layers']: old = x.get('where'); x['where'] = (lambda old: lambda az, el, d: ~above(az, el, d) & (abs(az) > 78) & (old(az, el, d) if old else True))(old)
    for x in top[:4]: old = x['where']; x['where'] = (lambda old: lambda az, el, d: above(az, el, d) & old(az, el, d))(old); x['off'] = x['off'] + .003
    under = dict(n=220, where=lambda az, el, d: (el < 24) & (abs(az) > 78), split=40, len=.62, level=level, flow=parted(0, -.3), off=.009, lift=.2, w=.013, cols=(0, 5), tip=.09, seg=13, ragged=.02, gather=.38, rise=.03, inset=.5, tilt=.09)
    return dict(layers=[x for x in st['layers'] if x['n']] + [under] + top)


def bun(tie, r=.034, n=230):
    return [dict(grow='coil', tie=tie, n=n, r=r, off=.02, w=.010, cols=(0, 6), seg=12, gather=0, tip=.03), dict(grow='coil', tie=tie, n=24, r=r * 1.12, off=.02, w=.004, cols=(6, 8), seg=12, gather=0, tip=.05, late=.4)]


def seal(part=0., off=.012):
    """Hair laid over the point where a parting ends, where strands leave in every direction."""
    end = unit(np.array([part * .6, .098, PART_END])); where = lambda az, el, d: d @ end > np.cos(.17)
    return dict(n=46, where=where, len=.10, uneven=.3, flow=towards(0, -.05, -1), off=off * .6, lift=.12, rise=.02, w=.012, cols=(0, 5), depth=.95, tip=.05, seg=7, gather=0, stray=.12)


def curtain(n=170, low=-.045, part=0., reach=.21, **more):
    """A long fringe that rises from the parting, opens over the temples and sweeps in at the cheek."""
    where = lambda az, el, d: (abs(az) < 52) & (el < 60) & (el > 24)
    flow = lambda q, az, el: np.stack([np.where(q[:, 0] + az * 1e-4 > part, 1, -1) * .9, np.full(len(q), -.3), .75 - 1.1 * smooth(abs(q[:, 0]), .02, .06)], 1)
    level = lambda az, el: low + .035 * smooth(-abs(az), -24, -4) - .03 * smooth(abs(az), 28, 48)
    return {**dict(n=n, where=where, inset=0, len=reach, level=level, ragged=.022, flow=flow, off=.017, lift=.6, rise=.012, body=puff(.4, .3, part=part), stiff=.022, stray=.08, grav=.35, w=.0065, cols=(3, 8), tip=.08, seg=12, lock=12, gather=.10, taper=.3, close=.012, hug=.4, turn=-.014, turnFrom=.07, tilt=.08), **more}


def sideways(x):
    """Combed over from a low parting on one side."""
    def flow(q, az, el):
        k = np.where(q[:, 0] > x, 1., -.6); back = smooth(-q[:, 2], .02, .06)[:, None]          # behind the crown it falls
        return np.stack([k, -.1 - .5 * smooth(abs(q[:, 0]), .05, .08), -.35 - .2 * smooth(q[:, 2], .05, .08)], 1) * (1 - back) + np.stack([k * .25, -np.ones(len(q)), 0 * k], 1) * back
    return flow


def swept(x, up=.2):
    """Off the forehead and back, falling to both sides of a loose parting."""
    def flow(q, az, el):
        k = np.tanh((q[:, 0] - x) / .018); back = smooth(-q[:, 2], .01, .06)[:, None]
        return np.stack([k * .75, up - .9 * smooth(abs(q[:, 0]), .045, .075), np.full(len(q), -.75)], 1) * (1 - back) + np.stack([q[:, 0] * 5, -np.ones(len(q)), 0 * k - .1], 1) * back
    return flow


def short_f(off=.016, **more):
    """A short cut with volume at the crown, close at the nape."""
    F = parted(-.035, .7, 0); level = by_side(.024, -.040, -.062)
    lay = {**dict(len=.15, level=level, flow=F, ragged=.018, tip=.06, seg=9, lock=6, gather=.25, close=.010, stiff=.018, grav=.25, clear=.002, part_ways=0, inset=.5, tilt=.09, patchy=.2, turn=.008, turnFrom=.05), **more}
    return dict(layers=[{**lay, **dict(n=420, off=off * .35, lift=.2, w=.015, cols=(0, 4), depth=.6)}, {**lay, **dict(n=620, off=off * .7, lift=.3, w=.0105, cols=(0, 6), depth=.85)}, {**lay, **dict(n=560, off=off, lift=.4, w=.0075, cols=(2, 7), where=near_part(-.035, .07))},
        {**lay, **dict(n=170, off=off * 1.05, lift=.4, w=.005, cols=(5, 8), where=near_part(-.035, .06))}, baby(360), stray(F, .15, 26, level, off * 1.1)])


def short_cut(flow, top, level, side=.024, nape=.008, edge_flow=None, n=900, off=.012, edge=30, seg=8, sides=1050, top_more=None, more=(), edge_len=.035, fade=False, volume=(.42, .0, -.72, None, .45, .42, .55), **style):
    """A barber's cut: long top over clipped sides that get shorter towards the nape.
    level: how low the top may hang, by azimuth. edge: elevation where the long hair starts."""
    down = lambda q, az, el: np.stack([q[:, 0] * .5, np.full(len(q), -1.), np.full(len(q), -.35) * smooth(abs(az), 50, 80)], 1)
    cut = lambda az, el: level(az, el) + .009 * np.sin(az * .23 + 1) + .006 * np.sin(az * .51) + .012 * np.sin(az * .37 + 2) * smooth(abs(az), 100, 130)          # ends in soft points, not at one line
    clip = lambda az, el: nape + (side - nape) * smooth(el, -30, 22) * (1 - .35 * smooth(-abs(az), -80, -60))
    lay = {**dict(len=top, level=cut, flow=flow, stray=.05, ragged=.015, tip=.065, nape=1, point=.045, taper=.55, seg=seg, lock=9, gather=.5, close=.008, stiff=.016, grav=.2, clear=0, part_ways=0, tilt=.08, patchy=.1, rise=.018, body=puff(*volume)), **(top_more or {})}
    thin = lambda az, el, d: (not fade) | (np.modf(abs(np.sin(d @ [57.3, 181.9, 233.7]) * 43758.5))[0] < Head.fade(az, el, LINE_M) ** 1.5)
    return dict(line='m', fade=fade, **style, layers=[
        dict(n=sides, where=lambda az, el, d: (el < edge + 14) & thin(az, el, d) & ((abs(az) < 46) | (abs(az) > 74) | (el > np.interp(abs(az), *LINE_M) + 7 * np.modf(abs(np.sin(d @ [157.1, 81.3, 211.9]) * 43758.5))[0])) & ((abs(az) > 44) | (edge_flow is None)), inset=-1, len=clip, uneven=.5, flow=down, off=.0035, lift=.3, stray=.09, stiff=.012, w=.011, cols=(6, 8), fuzz=True, tip=.012, seg=2, gather=.1, close=0, clear=0, part_ways=0, taper=.3, tilt=.06, twist=.1, patchy=.15, shade=.03, soft=2),
        {**dict(n=int(n * .38), where=lambda az, el, d: el > edge), **lay, **dict( inset=0, off=off * .4, lift=.25, w=.012, cols=(0, 4), depth=.74)},
        {**dict(n=int(n * .55), where=lambda az, el, d: el > edge), **lay, **dict( inset=0, off=off * .75, lift=.15, w=.0085, cols=(1, 6), depth=.97)},
        {**lay, **dict(n=int(n * .55), where=lambda az, el, d: el > edge + 10, ragged=lay['ragged'] * 1.7, uneven=.3, inset=0, off=off * .92, lift=.12, w=.0065, cols=(3, 8), gather=.25)},
        soft_line(LINE_M, edge_flow, 1900, edge_len, inset=-1.2, gather=0, w=.0022, stray=.2) if edge_flow else baby(420, LINE_M, .014), *([] if edge_flow else [soft_line(LINE_M, down, 900, .017, gather=0, w=.0022)]), neck(700, max(side - .014, 0)), stray(flow, top, 26, level, off * 1.1), *more])


def taper(flow, top=.036, side=.017, nape=.008, front=None, n=1.0, line=LINE_M, high=62, thin=None, wild=.10, part=None, seg=3, body=1., **style):
    """A cut with scissors over a comb: the hair gets longer without a step, from millimetres at the nape and the ears to `top`
    on the crown, and stands off the skull by a share of its length. So there is no edge where long hair hangs over clipped sides.
    front: length over the forehead. high: elevation where the full length is reached. thin: share of the hair left, by azimuth and elevation.
    part: where a parting runs (x); the hair beside it is close and fine, so that the scalp shows as a line. seg: bends along the long hair. body: how far hair stands off the head."""
    front = top if front is None else front
    def size(az, el):
        round_ = np.interp(el, [-38, -12, 12, 34, high], [nape, (nape + side) / 2, side, side + (top - side) * .45, top]); k = smooth(-abs(az), -66, -36)
        return round_ * (1 - k) + (front + (top - front) * smooth(el, 30, high)) * k
    def way(q, az, el):                      # the way of the cut on top turns little by little into straight down at the sides and the back
        d = unit(q); k = np.maximum(smooth(d[:, 1], .30, .92 if part is None else .62), smooth(d[:, 2], .15, .62) * smooth(d[:, 1], .05, .45))[:, None]
        return unit(unit(flow(q, az, el)) * k + unit(np.stack([d[:, 0] * .5, -np.ones(len(q)), -.22 + .5 * np.minimum(d[:, 2], 0)], 1)) * (1 - k))
    chance = lambda d: np.modf(abs(np.sin(d @ [57.3, 181.9, 233.7]) * 43758.5))[0]; share = lambda az, el: 1 if thin is None else thin(az, el); ear = lambda az, el: (abs(az) > 74) & (abs(az) < 104) & (el < 0)
    full = lambda az, el, d: ~ear(az, el) & (chance(d) < share(az, el) * (.35 + .65 * smooth(el - np.interp(abs(az), *line), -1, 9)))
    edge = lambda az, el, d: ~ear(az, el) & (chance(d) < share(az, el) * smooth(el - np.interp(abs(az), *line), 1, 13))          # wide strips stay a little inside the line
    lay = dict(flow=way, len=size, slim=lambda az, el: np.clip(size(az, el) / .024, .42, 1), uneven=.30, stray=wild, stiff=.014, grav=.12, hug=.35, rise=.012, close=.006, clear=0, part_ways=0, nape=1, inset=0, ramp=5, gather=.12, lock=5, tilt=.07, twist=.12, patchy=.16, point=.010, taper=.35, shade=.035, seg=3, fall=(-2, -1))
    top_ = lambda k: lambda az, el, d: (el > 24) & k(az, el, d)
    crown = lambda az, el, d: (d @ unit(CROWN + [0, .03, 0]) > .80) & (chance(d) < share(az, el))
    return dict(line='m', fade=True, **style, layers=[
        {**lay, **dict(n=int(850 * n), off=lambda az, el: .0010 + .10 * body * size(az, el), lift=.25, w=.0110, cols=(0, 4), depth=.80, tip=.012, seg=seg, where=top_(edge))},
        {**lay, **dict(n=int(850 * n), off=lambda az, el: .0016 + .17 * body * size(az, el), lift=.4, w=.0080, cols=(1, 6), depth=.95, tip=.016, seg=seg, where=top_(edge))},
        {**lay, **dict(n=int(900 * n), off=lambda az, el: .0020 + .23 * body * size(az, el), lift=.55, w=.0046, cols=(3, 8), tip=.02, soft=.4, seg=seg, where=top_(full))},
        *([] if part is None else [{**lay, **dict(n=int(900 * n), off=lambda az, el: .0012 + .16 * body * size(az, el), lift=.3, w=.0060, cols=(2, 7), tip=.02, soft=.4, seg=seg, stray=wild * .6, where=near_part(part, .022))}]),
        {**lay, **dict(n=int(2300 * n), off=lambda az, el: .0010 + .14 * body * size(az, el), lift=.3, w=.0100, cols=(0, 6), depth=.92, tip=.007, seg=2, soft=.4, stray=wild * 1.1, where=lambda az, el, d: (el < 30) & (abs(az) > 42) & full(az, el, d))},
        {**lay, **dict(n=int(620 * n), len=lambda az, el: np.minimum(.75 * size(az, el), .036), off=lambda az, el: .0012 + .12 * size(az, el), stray=.6, w=.0125, cols=(0, 4), depth=.9, tip=.012, seg=2, where=crown)},          # the whorl: hair starts every way there, and none of it may leave a hole
        soft_line(line, way, 1500, front * .6, inset=-1.4, gather=0, w=.0021, stray=.18), neck(420, max(side - .010, .001)),
        dict(n=26, len=lambda az, el: size(az, el) * 1.25, flow=way, off=lambda az, el: .003 + .3 * size(az, el), lift=.7, stray=.3, w=.003, cols=(7, 8), tip=.03, seg=4, taper=.6, gather=0, inset=6, late=.5)])


def bald(az, el):
    """How much hair is left on a head that has gone thin on top."""
    return 1 - .8 * smooth(el, 34, 52) * smooth(-abs(az), -120, -60) - .5 * smooth(el, 48, 70)


def mane(n, longest=.115, off=.008, w=.008, cols=(1, 6)):
    """The longer hair of a shag or a mullet: from behind the ears down the whole width of the neck, ends turned out."""
    return dict(n=n, where=lambda az, el, d: (abs(az) > 98) & (el < 22) & (el > -30), inset=0, ramp=8, len=lambda az, el: longest * (.62 + .38 * smooth(abs(az), 98, 135)), uneven=.35, flow=towards(0, -1, -.12), off=off, lift=.15, stray=.13, stiff=.014, grav=.2, w=w, cols=cols, tip=.06, seg=6, gather=.45, lock=11, turn=-.014, turnFrom=.05, close=.006, clear=.004, part_ways=0, taper=.55, tilt=.08, ragged=.012, nape=1)


def neck(n=1100, longest=.024):
    """Short hair at the nape that gets longer upwards and lies down along the neck."""
    return dict(n=n, where=lambda az, el, d: (abs(az) > 100) & (el < -2 - 22 * smooth(-abs(az), -118, -108)), inset=0, ramp=8, len=lambda az, el: .014 + longest * smooth(el, -36, -12), uneven=.5, flow=towards(0, -1, -.1), off=.0035, lift=.2, stray=.09, stiff=.012, w=.007, cols=(6, 8), fuzz=True, tip=.02, seg=3, gather=.1, close=0, clear=0, part_ways=0, taper=.5, shade=.03, soft=0, nape=1)


def combed_back(n=1300):
    """Longer hair combed off the forehead, over the ears and down to the nape, close to the head and smooth."""
    tie = np.array([0, -.80, -1.]); rims = rim(LINE_B, .3, 26); at_edge = lambda az, el: el < np.interp(abs(az), *LINE_B) + 5
    lay = dict(grow='pull', tie=tie, over_ears=.42, flow=None, off=.006, miss=.09, sag=0, inset=3.5, ramp=9, noise=.05, gather=.12, lock=6, calm=2, tip=.05, taper=.35, close=.012, seg=14, tilt=.01, twist=.05, patchy=.12, shade=.14, body=puff(2.0, 1.7, -.3, None, flat=.72, dome=1.))
    wide = lambda az, el, d: rims(az, el, d) & ~((abs(az) > 50) & at_edge(az, el)); edge = lambda az, el, d: (abs(az) < 96) & (el > np.interp(abs(az), *LINE_B) + 3 * smooth(abs(az), 54, 62)) & (el < np.interp(abs(az), *LINE_B) + 12)
    back = towards(0, .1, -1)
    return dict(tight=True, hairline=LINE_B, layers=[
        {**lay, **dict(n=int(n * .4), over=-.0022, w=.016, cols=(0, 3), depth=.8, where=wide)}, {**lay, **dict(n=int(n * .6), w=.0105, cols=(1, 5), where=wide)},
        {**lay, **dict(n=900, over=-.0004, w=.0045, cols=(4, 8), where=edge, inset=1.5, ramp=9, point=.03, shade=.08)}, {**lay, **dict(n=int(n * .26), over=.0007, w=.006, cols=(5, 8), where=wide, soft=0)},
        neck(1500, .040),
        soft_line(LINE_B, back, 1900, .045, gather=0, w=.0019, seg=3, fall=(-2, -1)),
        dict(n=20, len=.05, uneven=1, flow=back, off=.007, lift=.4, stray=.3, hug=.15, w=.003, cols=(7, 8), tip=.05, seg=6, taper=.6, gather=0, inset=6, late=.5, where=lambda az, el, d: el > 10)])


def perm(n=720):
    """Short tight waves with volume, as many older women wear them."""
    F = from_crown(.1, .8); level = by_side(.036, -.012, -.052)
    lay = dict(flow=F, len=.085, uneven=.3, level=level, ragged=.012, wave=(.0052, .027, 1.), waveFrom=(0, .018), calm=1, seg=13, bends=.15, tip=.03, lock=4, gather=.45, stray=.2, part_ways=0, clear=0, grav=.15, inset=.5)
    return dict(layers=[dict(n=int(n * .4), off=.004, w=.011, cols=(0, 4), depth=.55, **lay), dict(n=int(n * .5), off=.011, w=.009, cols=(1, 6), depth=.8, lift=.6, **lay), dict(n=int(n * .55), off=.018, w=.0075, cols=(2, 7), lift=.9, **{**lay, 'inset': 4}), baby(700)])


def by_side(front, side, back):
    """A level by azimuth: over the forehead, over the ears, over the nape."""
    return lambda az, el: np.interp(abs(az), [30, 55, 85, 98, 112, 140, 180], [front, (front + side) / 2, side, side, side * .5 + back * .5, back, back])


def styles():
    chest = lambda az, el: -.33 - .03 * smooth(abs(az), 60, 130) + .05 * smooth(-abs(az), -50, -20)
    layered = lambda az, el: -.31 + .10 * smooth(el, 35, 80) + .05 * smooth(-abs(az), -60, -25)
    chin = lambda az, el: -.110 + .012 * smooth(abs(az), 90, 160)
    jaw = lambda az, el: -.100 + .010 * smooth(abs(az), 90, 160)
    shoulder = lambda az, el: -.165 + .02 * smooth(el, 40, 80) + .030 * smooth(abs(az), 50, 70) * smooth(-abs(az), -125, -100)          # shorter where it would lie on the shoulder
    curl_in = dict(turn=.012, turnFrom=.06, tip=.05, seg=11, reach=.36, part_ways=0, clear=.006, ragged=.008, gather=.25)
    collar = lambda az, el: -.116 + .016 * smooth(abs(az), 50, 70) * smooth(-abs(az), -125, -100) + .025 * smooth(-abs(az), -60, -25)
    neckline = lambda az, el: -.128 + .008 * smooth(abs(az), 90, 160)
    bunlow = (0, -.27, -1.); piglow = (.60, -.42, -.80)
    high, mid, low, nape, pig, top = (0, .62, -.80), (0, .22, -1.), (0, -.22, -1.), (0, -.08, -1.), (.80, -.12, -.62), (0, 1., -.42)
    return {
        'long': long_hair(chest, part=.004, fill=.22, layers=((70, -.10), (90, -.18)), split=78, bundle=17, kink=.1, swing=(.008, .23), gather=.38, turn=.03, swell=.2, turnFrom=.14, ragged=.03, taper=.5, tip=.12),
        'wave': long_hair(layered, part=-.018, fill=.22, layers=((70, -.10), (90, -.17)), split=78, front=.20, off=.015, n=1060, thin=.85, bundle=15, kink=.1, swing=(.015, .165), ragged=.025, gather=.5, seg=14, turn=.03, turnFrom=.10, taper=.45),
        'bangs': long_hair(chest, part=.0, notch=.85, n=860, fill=.22, split=78, layers=((60, -.11), (80, -.19)), bundle=17, kink=.1, swing=(.007, .25), gather=.36, turn=.03, swell=.2, turnFrom=.14, ragged=.03, taper=.5, tip=.12, more=[fringe(190, w=.0045, cols=(4, 8)), fringe(90, w=.004, cols=(6, 8), off=.0085), temple(170, -.10)]),
        's-wave': long_hair(lambda az, el: collar(az, el) - .036 + .022 * smooth(abs(az), 50, 75) * smooth(-abs(az), -130, -100), part=-.032, front=.12, n=1100, off=.019, tilt=.01, twist=.05, bundle=15, gather=.62, kink=-.5, swing=(.012, .150), turn=-.009, swell=1., roll=.004, turnFrom=.08, tip=.022, taper=.15, seg=16, reach=.44, part_ways=0, clear=.006, off_arm=1, ragged=.005, uneven=.06, face=0, frame=0, cheek=.076),
        'mid': long_hair(shoulder, part=-.012, off=.014, turn=.026, turnFrom=.07, swell=.25, tip=.035, seg=12, reach=.40, part_ways=0, clear=.008, off_arm=1, ragged=.009, gather=.42, bundle=19, kink=-.5, swing=(.004, .19), tilt=.01, twist=.05, taper=.35, n=1000, layers=()),
        'bob': long_hair(chin, part=.012, notch=.85, n=820, off=.013, more=[fringe(385), fringe(165, w=.004, cols=(5, 8), off=.0085), temple()], **curl_in),
        'bob-open': long_hair(jaw, part=-.022, front=.05, n=950, off=.014, **curl_in),
        'layered': lent('elvs_ashley_may_hair', long_hair(collar, part=-.004, n=900, off=.012, frame=0, notch=.7), n=1100, open=.044, more=[curtain(110, low=-.06, part=-.004)]),
        'layered-bob': lent('elvs_short_daisy_hair', long_hair(collar, part=.0, n=600, off=.010, frame=0), n=1300),
        'layered-bangs': lent('elvs_katherine_hair', long_hair(shoulder, part=.0, n=1100, off=.013, frame=0, notch=.85, turn=.02, swell=.25, gather=.16, ragged=.010), more=[fringe(230, w=.0045, cols=(5, 8), low=.026)]),
        'pony': tied(high, tail(high, .30, up=(0, .5, 0))),
        'pony-bangs': tied(high, tail(high, .28, up=(0, .5, 0)) + [fringe(230, w=.0045, cols=(4, 8), back=62), fringe(90, w=.004, cols=(6, 8), off=.0085, back=62)], locks_=70),
        'pony-low': tied(low, tail(low, .27, r=.026, up=(0, -.3, 0)), sag=-.10, open=.55, wisps=10, locks_=46, body=puff(1.3, .5, -.2, 0, notch=1.0, flat=.7, dome=.6)),
        'bun': tied(nape, bun(nape), sag=-.08, open=.50, wisps=8, locks_=26, locks_low=-.11, body=puff(1.15, .4, -.2, 0, notch=1.0, flat=.7, dome=.6)),
        'tied-soft': tied(low, tail(low, .20, r=.024, up=(0, -.3, 0)), sag=-.10, open=.75, wisps=14, locks_=80, locks_low=-.120, body=puff(1.6, .9, -.1, 0, notch=1.0, flat=.7, dome=.6)),
        'tied-loose': tied(mid, tail(mid, .26, r=.028, up=(0, -.1, 0), wave=(.006, .09, 1.)), open=.12, wisps=26, strays=170, locks_=90, locks_low=-.115, noise=.16, miss=.03, gather=.5, lock=12, seg=12, wave=(.0045, .060, .25), waveFrom=(.02, .07), body=puff(2.1, .9, -.1, 0, notch=1.2, flat=.7, dome=.5)),
        'sleek': tied(bunlow, bun(bunlow, .029, 250), n=700, sag=-.08, wisps=0, locks_=0, strays=26, line=LINE_S, body=puff(2.1, 1.2, -.2, None, flat=.95, dome=.8)),
        'bun-top': tied(top, bun(top, .037, 250), wisps=26, strays=90),
        'braid': tied(low, tail(low, .34, n=130, r=.025, plait=.115, seg=26, core=.55, tilt=.1, twist=.1, girth=[.7, 1, 1, .95, .8, .5], uneven=.06, up=(0, -.3, 0))),
        'braids': tied(pig, tail(pig, .27, n=190, r=.0195, band=.009, plait=.095, seg=22, core=.55, tilt=.1, twist=.1, girth=[.7, 1, 1, .95, .8, .5], uneven=.06, sides=True, push=.7, up=(0, -.7, 0)), sides=True, wisps=8, locks_=30),
        'half-up': half_up((0, .22, -1.), chest, tail((0, .22, -1.), .21, n=80, r=.017, band=.009, start=.014, stiff=.03, up=(0, -.8, 0), uneven=.5)),
        'hush': long_hair(lambda az, el: layered(az, el) + .06, part=0, front=.27, n=1000, off=.016, thin=.8, bundle=17, kink=.1, swing=(.007, .14), ragged=.03, turn=-.012, turnFrom=.07, gather=.5, split=80, tip=.09, seg=13, more=[curtain(170), curtain(70, w=.004, cols=(6, 8), off=.0125)]),
        'c-curl': long_hair(collar, part=-.026, front=.15, n=1000, off=.015, turn=.034, swell=.28, turnFrom=.09, tip=.03, seg=13, reach=.40, part_ways=0, clear=.005, ragged=.007, gather=.45, bundle=17, kink=-.5, swing=(.004, .17), tilt=.01, twist=.05, taper=.35, more=[curtain(110, low=-.075)]),
        'short': short_f(),
        'silver': short_f(wave=(.0042, .050, .6), waveFrom=(.01, .05), off=.019),
        'perm': perm(),
        'girl-bob': long_hair(jaw, part=.0, notch=.85, n=760, off=.012, more=[fringe(480, low=.024, ragged=.006), temple(180, -.07)], **curl_in),
        'tassel': long_hair(neckline, part=-.012, front=.13, n=1000, off=.013, reach=.36, tip=.075, ragged=.011, gather=.16, taper=.45, seg=11, turn=-.004, turnFrom=.05, part_ways=0, clear=.005, off_arm=1, inset=5, body=puff(.18, .42, part=-.012, notch=.62), more=[curtain(110, low=-.075, inset=5)]),
        'tassel-bangs': long_hair(neckline, part=.0, notch=.85, n=860, off=.013, reach=.36, tip=.075, ragged=.011, gather=.16, taper=.45, seg=11, turn=-.004, turnFrom=.05, part_ways=0, clear=.005, off_arm=1, body=puff(.18, .30, part=0, notch=.85), more=[fringe(230, w=.0045, cols=(4, 8), low=.014), fringe(110, w=.004, cols=(6, 8), off=.0085, low=.012), temple(170, -.095)]),
        'wolf': long_hair(lambda az, el: -.105 - .115 * smooth(abs(az), 84, 128) * (1 - .8 * smooth(el, 8, 40)), part=.0, front=.2, notch=.9, frame_low=-.085, n=1040, off=.020, split=82, bundle=19, kink=.1, swing=(.005, .13), gather=.5, turn=-.018, swell=.15, turnFrom=.055, ragged=.018, taper=.55, tip=.075, seg=12, more=[fringe(200, w=.0045, cols=(4, 8), low=.012), fringe(90, w=.004, cols=(6, 8), off=.0085, low=.010), temple(190, -.085)]),
        'pigtails-low': tied(piglow, tail(piglow, .27, n=190, r=.020, band=.009, sides=True, uneven=.4, push=.7, up=(0, -.6, 0)), sides=True, wisps=10, locks_=50),
        'pigtails': tied(pig, tail(pig, .19, n=260, r=.024, band=.010, sides=True, uneven=.35, push=.9, up=(0, -.25, 0)), sides=True, wisps=8),
        'dandy': short_cut(from_crown(1.15), .15, lambda az, el: by_side(.030, .004, -.075)(az, el) + .024 * smooth(-az, -25, 35) * smooth(-abs(az), -75, -55), n=1000, off=.014, top_more=dict(ragged=.010, gather=.30, taper=.3), more=[ends(230, .021, 1.15)]),
        'part': short_cut(parted(-.040, .38, 0), .15, by_side(.014, .000, -.075), n=1000, off=.017),
        'comma': short_cut(parted(-.034, .62, 0), .14, by_side(.020, -.010, -.075), n=1000, off=.017, top_more=dict(hook=.026, turn=.006, turnFrom=.05)),
        'down': short_cut(from_crown(.08), .13, by_side(.020, -.006, -.075), n=1100, side=.026, top_more=dict(gather=.32, taper=.3, ragged=.010), more=[ends(200, .013, .08)]),
        'crop': taper(lambda q, az, el: np.stack([q[:, 0] * 5 + .30, np.full(len(q), .20), np.full(len(q), .60)], 1), top=.036, side=.016, front=.026),
        'slick': combed_back(),
        'curls': short_cut(from_crown(.2), .12, by_side(.026, .002, -.066), n=770, off=.017, seg=12, top_more=dict(wave=(.0095, .055, .8), waveFrom=(.006, .04), loose=6, calm=2, gather=.9, lock=26, patchy=.2, by_lock=.16, thin=.72, taper=.45, tip=.045, tilt=.03)),
        'thin': taper(lambda q, az, el: np.stack([q[:, 0] * 5 + .25, np.full(len(q), .1), np.full(len(q), -.65)], 1), top=.030, side=.020, front=.024, hairline=LINE_O, line=LINE_O, thin=bald, cover=bald),
        'swept': short_cut(swept(-.006), .125, lambda az, el: np.interp(abs(az), [0, 115, 150, 180], [.012, .008, -.03, -.062]), n=1300, off=.017, side=.024, edge=24, seg=10, edge_flow=swept(-.006, 1.), edge_len=.045, volume=(.75, .25, -.72, -.006, .3, .62, .25), top_more=dict(ramp=8, inset=2, where=lambda az, el, d: el > 18, lift=.55, rise=.020, stiff=.026, stray=.09, gather=.6, lock=14, tilt=.05, tip=.05, turn=-.006, turnFrom=.04, ragged=.012)),
        'leaf': short_cut(parted(-.004, .75, .1), .16, by_side(.026, .010, -.060), n=1300, off=.018, side=.026, edge=26, seg=10, volume=(.62, .22, -.72, -.006, .4, .62, .25), top_more=dict(hook=-.006, turn=.010, turnFrom=.06, ragged=.012, stiff=.026, tip=.05, lock=14, gather=.55)),
        'shag': short_cut(parted(.012, .55, .1), lambda az, el: .19 + .02 * smooth(abs(az), 95, 140), by_side(.020, -.030, -.110), n=900, off=.020, side=.040, edge=14, seg=10, volume=(.55, .2, -.72, .004, .45, .55, .4), top_more=dict(hug=.3, gather=.5, lock=13, by_lock=.1, wave=(.0045, .085, .6), waveFrom=(.03, .09), loose=5, ragged=.022, taper=.55, tip=.075, turn=-.012, turnFrom=.05), more=[fringe(110, w=.0045, cols=(5, 8), low=.018), mane(420), mane(200, off=.013, w=.0055, cols=(4, 8))]),
        'part-perm': short_cut(parted(-.026, .75, .05), .155, by_side(.012, -.008, -.072), n=930, off=.019, side=.022, seg=12, top_more=dict(wave=(.0060, .085, .6), waveFrom=(.02, .06), loose=8, calm=2, gather=.42, lock=11, by_lock=.08, thin=.85, taper=.5, tip=.06, tilt=.03), more=[fringe(240, w=.0045, cols=(5, 8), low=.016, sweep=.3, wave=(.0040, .07, .6), waveFrom=(.02, .06), loose=8), ends(200, .012, .35, len=.075)]),
        'ivy': short_cut(lambda q, az, el: np.stack([q[:, 0] * 3 + .55, np.full(len(q), .12), np.full(len(q), -.55)], 1), lambda az, el: .016 + .022 * smooth(el, 34, 62) * smooth(-abs(az), -120, -40), by_side(-1, .012, -.060), n=1350, off=.010, side=.012, seg=5, edge_flow=towards(.45, .35, -.6), fade=True, top_more=dict(uneven=.4, lift=.75, hug=.2, stiff=.025, grav=.1, gather=.25, tip=.025)),
        'side-part': taper(sideways(-.045), top=.080, side=.022, nape=.007, front=.070, high=50, wild=.06, part=-.045, seg=6, body=.72),
        'up': short_cut(lambda q, az, el: np.stack([q[:, 0] * 4 + .25, np.full(len(q), .25), np.full(len(q), -.8)], 1), lambda az, el: .022 + .030 * smooth(el, 34, 62) * smooth(-abs(az), -120, -40), by_side(-1, .012, -.060), n=1250, off=.013, side=.014, seg=5, edge_flow=towards(.15, .5, -.7), fade=True, top_more=dict(uneven=.4, lift=.9, hug=.12, stiff=.030, grav=.1, gather=.45, tip=.03)),
        'buzz': short_cut(from_crown(.1), .012, by_side(-1, -1, -1), n=1300, side=.008, nape=.004, off=.006, seg=3, fade=True, top_more=dict(uneven=.4, lift=.9, hug=0, gather=0, tip=.012, w=.0085, cols=(4, 8))),
        'thin-top': taper(lambda q, az, el: np.stack([q[:, 0] * 5 + .35, np.full(len(q), .25), np.full(len(q), -.55)], 1), top=.038, side=.018, front=.030, hairline=LINE_R, line=LINE_R, thin=lambda az, el: 1 - .72 * smooth(el, 44, 66)),
        'boy-short': short_cut(from_crown(.35), .055, by_side(.052, .012, -.060), n=1250, side=.014, off=.010, seg=6, fade=True, top_more=dict(uneven=.4, lift=.5, gather=.2, tip=.03)),
        'boy': short_cut(from_crown(.15), .11, by_side(.028, .002, -.066), n=1000, side=.018, off=.010, top_more=dict(gather=.32, taper=.3, ragged=.010), more=[ends(150, .023, .15)]),
    }

"""Broad folds that still read from across a street: long, open, never stacked. They are painted (height and lost light) on the
flat pattern after everything else, so changing them needs no new drape. The fine folds of creases.py lie on top of them."""
import zlib
import numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter
import creases


def across(P, y):
    """Left and right end of a panel at height y."""
    p = P.p[:P.rim]; q = np.roll(p, -1, 0); k = (p[:, 1] - y) * (q[:, 1] - y) <= 0; a, b = p[k], q[k]; x = a[:, 0] + (b[:, 0] - a[:, 0]) * np.clip((y - a[:, 1]) / np.where(abs(b[:, 1] - a[:, 1]) < 1e-9, 1, b[:, 1] - a[:, 1]), 0, 1); return x.min(), x.max()


def paint(S, panel, lines, much=1., dark=.080, step=4):
    """lines: [(points in metres, half width, height in mm, (fade in, fade out))]."""
    q = S.at(panel, S.q['panels'][panel].p); lo = np.clip(q.min(0).astype(int) - 12, 0, S.n) // step * step; hi = np.clip(q.max(0).astype(int) + 12, 0, S.n); X, Y = np.meshgrid(np.arange(lo[0], hi[0], step) + step / 2, np.arange(lo[1], hi[1], step) + step / 2)
    p = np.stack([X.ravel(), S.n - Y.ravel()], 1) / S.k - np.asarray(S.q['shift'][panel]); h = np.zeros(len(p), 'f4')
    for line, wide, high, ends in lines: h += creases.ridge(p, np.array(line), wide, high * much, ends)
    h = h.reshape(X.shape).astype('f4'); size = (int(hi[0] - lo[0]), int(hi[1] - lo[1])); big = lambda a: np.asarray(Image.fromarray(a).resize((a.shape[1] * step, a.shape[0] * step), Image.BICUBIC))[:size[1], :size[0]]
    w = (slice(lo[1], hi[1]), slice(lo[0], hi[0])); low = h - uniform_filter(h, max(3, int(.07 * S.k / step))); S.h[w] += big(h); S.c[w] *= big(np.clip(1 + low * dark, .60, 1.12).astype('f4'))[..., None]


def leg(S, half, much=1.):
    """half: a Half of bottoms_paint. Wide legs also get upright folds. Every leg gets its own numbers, so left and right are no mirror images."""
    P = S.q['panels'][half.n]; R = np.random.default_rng(zlib.crc32(('hang' + half.n).encode())); f, low = half.fork[1], half.hem[:, 1].mean(); knee = low + (f - low) * .58; wide = np.linalg.norm(half.hem[-1] - half.hem[0]) > .235; inner = np.sign(half.inseam[:, 0].mean() - half.side[:, 0].mean())
    def at(t, y):                                               # t runs from the inner seam (0) to the side (1)
        y = np.clip(y, low + .012, P.p[:, 1].max() - .01); a, b = across(P, y); return [b + (a - b) * t, y] if inner > 0 else [a + (b - a) * t, y]
    u = lambda s=.012: R.uniform(-s, s); k = lambda: R.uniform(.8, 1.15); s = R.random() < .5; o = []
    if half.front:
        o += [([at(.06, f - .005), at(.32, f + .012 + u()), at(.66, f + .045 + u())], .010, 3.0 * k(), (.06, .6)), ([at(.05, f - .030), at(.34, f - .042 + u()), at(.62, f - .030 + u())], .012, 2.6 * k(), (.08, .6))]
        o += [([at(.80, f + .03), at(.70 + u(.05), (f + knee) / 2), at(.55, knee + .06)], .017, 2.6 * k(), (.4, .4))]
        o += [([at(.04, knee + .035 + u()), at(.40, knee + .004), at(.80, knee + .022 + u())], .012, 3.4 * k(), (.12, .5)), ([at(.97, knee - .020 + u()), at(.62, knee - .050), at(.30, knee - .055 + u())], .013, 3.2 * k(), (.12, .5))]
    else:
        o += [([at(.05, f - .012), at(.40, f - .040 + u()), at(.80, f - .030 + u())], .012, 3.0 * k(), (.08, .55)), ([at(.05, f - .050), at(.35, f - .085), at(.70, f - .090 + u())], .014, 2.6 * k(), (.10, .6))]
        o += [([at(.03, knee + .050 + u()), at(.45, knee + .022), at(.88, knee + .046 + u())], .011, 4.4 * k(), (.12, .35)), ([at(.96, knee + .012 + u()), at(.55, knee - .014), at(.12, knee + .002 + u())], .011, 4.8 * k(), (.12, .4)), ([at(.05, knee - .042 + u()), at(.45, knee - .062), at(.75, knee - .050)], .012, 3.6 * k(), (.12, .5))]
    a, b = (.92, .22) if s else (.10, .74)                       # one long fold runs down the shin or calf, one lies over the shoe
    o += [([at(a, knee - .085 + u()), at((a + b) / 2, (knee + low) / 2 + u()), at(b, low + .105 + u())], .016, 3.8 * k(), (.3, .4)), ([at(1 - a, low + .072 + u()), at(.5, low + .058), at(a, low + .080 + u())], .013, 4.2 * k(), (.15, .3))]
    if wide: o += [([at(t + u(.04), f - .10 - R.uniform(0, .10)), at(t + u(.05), knee), at(t + u(.06), low + .03)], .019, 3.6 * k(), (.45, .12)) for t in (.24, .76)]
    paint(S, half.n, o, much)


def skirt(S, name, much=1., count=5, drag=False):
    """Upright folds that open towards the hem. drag: a narrow skirt is also pulled across the thighs."""
    P = S.q['panels'][name]; p = P.p[:P.rim]; R = np.random.default_rng(zlib.crc32(('hang' + name).encode())); top, low = p[:, 1].max(), p[:, 1].min(); tall = top - low
    def at(t, y): a, b = across(P, np.clip(y, low + .03 * tall, top - .02)); return [a + (b - a) * t, y]
    o = []
    for i in range(count):
        t = (i + .5 + R.uniform(-.28, .28)) / count; y = top - tall * R.uniform(.16, .50); lean = R.uniform(-.05, .05); o.append(([at(t, y), at(t + lean * .6, (y + low) / 2), at(t + lean, low - .02)], R.uniform(.014, .021), R.uniform(3.4, 5.2), (.55, .02)))
    if drag:                                                   # from the hip bones down towards the middle, one a side
        for side in (0, 1): y = R.uniform(.20, .29); g = lambda t: 1 - t if side else t; o.append(([at(g(.02), top - tall * y), at(g(.20), top - tall * (y + .045)), at(g(.44), top - tall * (y + .125))], .015, R.uniform(2.0, 2.8), (.10, .7)))
    paint(S, name, o, much)

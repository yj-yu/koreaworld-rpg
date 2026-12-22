"""Small tiling surfaces seen up close: skin pores, wool, nylon, knit, twill and fleece.

Each is square and seamless. R, G hold the slope (128 is flat), B the height, which also shades the colour.
SIZE gives the width of one tile in metres on the body.
"""
import numpy as np
from scipy.ndimage import gaussian_filter

N = 256
SIZE = dict(pores=.022, wool=.030, nylon=.012, knit=.034, twill=.014, fleece=.045)


def blur(a, s):
    return gaussian_filter(a, s, mode='wrap')


def level(a):
    a = a - np.median(a)
    return np.clip(a / (np.percentile(abs(a), 98) + 1e-9), -1, 1)


def fibres(R, n, length, width, bend, lean=None):
    """Random curled threads laid over each other."""
    h = np.zeros((N, N))
    for _ in range(n):
        x, y = R.random(2) * N; a = R.random() * 6.28 if lean is None else R.normal(lean, .45); top = R.uniform(.4, 1)
        for _ in range(int(length * R.uniform(.5, 1.4))):
            a += R.normal(0, bend); x += np.cos(a); y += np.sin(a)
            h[int(y) % N, int(x) % N] = max(h[int(y) % N, int(x) % N], top)
    return blur(h, width)


def surface(kind, seed=4):
    R = np.random.default_rng(seed); y, x = np.mgrid[0:N, 0:N] / N; T = 2 * np.pi
    if kind == 'pores':
        pits = np.zeros((N, N)); pits[R.integers(0, N, 620), R.integers(0, N, 620)] = R.uniform(.4, 1, 620)
        lines = blur(R.random((N, N)), (1.1, 3.2)) + blur(R.random((N, N)), (3.2, 1.1))
        return level(-level(blur(pits, 1.7)) * 1.1 + level(lines) * .55 + level(blur(R.random((N, N)), 7)) * .3)
    if kind == 'wool': return level(level(fibres(R, 1500, 34, .8, .28)) + .45 * level(blur(R.random((N, N)), 9)))
    if kind == 'fleece':
        curl = level(blur(R.random((N, N)), 6)); return level(curl + .55 * level(fibres(R, 1300, 26, .9, .6)))
    if kind == 'nylon': return level(np.cos(T * 32 * x) * np.where(np.cos(T * 16 * y) > 0, 1, .4) + np.cos(T * 32 * y) * .7 + R.normal(0, .25, (N, N)))
    if kind == 'twill':
        d = (x * 18 + y * 18) % 1; return level(np.sin(np.pi * d) ** .6 + .3 * np.cos(T * 36 * (x - y)) + .35 * blur(R.random((N, N)), (4, .8)) * 4)
    if kind == 'knit':          # columns of V stitches
        c, r = x * 12, y * 14; u = c % 1 - .5; v = (r + abs(u) * 1.5) % 1 - .5
        h = np.sqrt(np.clip(1 - (v / .5) ** 2, 0, 1)) * np.clip(np.cos(np.pi * (abs(u) - .25) * 1.9), 0, 1) ** .6
        return level(h + .22 * level(fibres(R, 700, 20, .7, .4)))
    raise KeyError(kind)


def texture(kind):
    h = surface(kind); k = 2.2
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k / 2
    n = np.sqrt(gx * gx + gy * gy + 1)
    return ((np.dstack([-gx / n, -gy / n, h]) * .5 + .5) * 255).clip(0, 255).astype('u1')

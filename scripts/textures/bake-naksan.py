"""The picture sheet of Naksan Park and Ihwa Mural Village: public/textures/naksan.webp (2048 x 1664) and the places in it, public/visit/naksan-cells.js.

Everything is drawn here from numbers: no photograph, no logo. Road view of July 2026 and April 2015 (Kakao Map) and photographs of the city's own
magazine (mediahub.seoul.go.kr/archives/2000295, 2001915) were looked at to learn which walls carry a picture and what sort: a gold fish on blue, wings on blue,
a sunflower on a stone wall, a clock with two shadows, line drawings at the stairs, a mosaic of people sewing. The pictures here are new ones on the same subjects.
  python3 scripts/textures/bake-naksan.py
"""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); S = 2; N = 2048
rng = np.random.default_rng(1978); sheet = np.zeros((N, N, 3)); CELLS = {}
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def noise(h, w, cell, oct=4, wrap=True):
    out = np.zeros((h, w)); amp, tot = 1., 0.
    for o in range(oct):
        c = max(2, cell / 2 ** o); ny, nx = max(2, round(h / c)), max(2, round(w / c)); g = rng.random((ny, nx))
        y, x = np.arange(h) * ny / h, np.arange(w) * nx / w; yi, xi = y.astype(int), x.astype(int); fy, fx = (y - yi)[:, None], (x - xi)[None]; fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        a, b, c2, d = g[yi % ny][:, xi % nx], g[yi % ny][:, (xi + 1) % nx], g[(yi + 1) % ny][:, xi % nx], g[(yi + 1) % ny][:, (xi + 1) % nx]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c2 * (1 - fx) + d * fx) * fy); tot += amp; amp *= .55
    return out / tot * 2 - 1


def put(name, x, y, a):
    h, w = a.shape[:2]; sheet[y:y + h, x:x + w] = a; CELLS[name] = [x, y, w, h]


def flat(h, w, col, big=.1, fine=.06, cell=90): return hexc(col)[None, None] * (1 + big * noise(h, w, cell)[..., None] + fine * (rng.random((h, w, 1)) - .5) * 2)


def light(z, k=.5):
    gy, gx = np.gradient(z); return np.clip(1 + (gy * .8 + gx * .35) * k, .45, 1.45)[..., None]


def stones(h, w, pts, cols, joint, relief, jc, metric=None):
    """Irregular stones: every point owns the ground nearest to it, joints where two are equally near. Closes left to right and top to bottom."""
    Y, X = np.mgrid[0:h, 0:w].astype(float); X += noise(h, w, 40) * 5; Y += noise(h, w, 40) * 5; d1 = np.full((h, w), 1e9); d2 = d1.copy(); own = np.zeros((h, w), int)
    for i, (px, py) in enumerate(pts):
        dx, dy = (X - px + w / 2) % w - w / 2, (Y - py + h / 2) % h - h / 2; d = metric(dx, dy) if metric else np.hypot(dx, dy); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); own = np.where(n, i, own); d1 = np.where(n, d, d1)
    e = (d2 - d1) / 2; f = np.clip((e - joint) / 3, 0, 1); z = (1 - np.exp(-np.maximum(e - joint, 0) / 7)) * relief + noise(h, w, 22) * 3 * f; tone = rng.uniform(.74, 1.14, len(pts))[own][..., None]
    c = np.array([hexc(q) for q in cols])[rng.integers(0, len(cols), len(pts))][own] * tone * light(z, .3) * (1 + .1 * noise(h, w, 60)[..., None] + .08 * (rng.random((h, w, 1)) - .5) * 2)
    return c * f[..., None] + hexc(jc) * (1 - f[..., None]) * (1 + .2 * noise(h, w, 12)[..., None])


# ---- ground and walls
def block(h, w):          # the retaining wall below the city wall: cast blocks with a rough split face, a deep slit every 1.2 m
    a = np.zeros((h, w, 3)); bh, bw = h // 4, w // 8; z = np.zeros((h, w)); t = np.ones((h, w)); Y, X = np.mgrid[0:h, 0:w]
    for r in range(4):
        x = 0
        while x < 8:
            n = 2 if rng.random() < .3 and x % 2 == 0 else 1; y0, x0, y1, x1 = r * bh, x * bw, (r + 1) * bh, (x + n) * bw; m = (Y >= y0) & (Y < y1) & (X >= x0) & (X < x1); e = np.minimum(np.minimum(Y - y0, y1 - 1 - Y), np.minimum(X - x0, x1 - 1 - X))[m]
            z[m] = np.clip(e / 7, 0, 1) * 9; t[m] = rng.uniform(.86, 1.08); x += n
    z += noise(h, w, 20) * 7 * (z > 3); c = hexc('#9c9484')[None, None] * t[..., None] * light(z, .16) * (1 + .12 * noise(h, w, 120)[..., None]); s = np.minimum(X % (w // 2), w // 2 - X % (w // 2)); c *= np.clip(.35 + s / 6, .35, 1)[..., None]
    return c * (1 - .28 * np.clip(noise(h, w, 50) * 2 - .3, 0, 1))[..., None]


def grid(h, w, cw, ch, cols, joint, jc, shift=.5, wear=.1):
    Y, X = np.mgrid[0:h, 0:w]; r = Y // ch; xx = (X + (r % 2) * int(cw * shift)) % w; i = (r * 97 + xx // cw) % 4096; tone = rng.uniform(.88, 1.1, 4096)[i]; pick = rng.integers(0, len(cols), 4096)[i]; e = np.minimum(np.minimum(xx % cw, cw - 1 - xx % cw), np.minimum(Y % ch, ch - 1 - Y % ch))
    c = np.array([hexc(q) for q in cols])[pick] * tone[..., None] * (1 + wear * noise(h, w, 70)[..., None] + .09 * (rng.random((h, w, 1)) - .5) * 2); f = np.clip((e - joint + 1) / 1.5, 0, 1)[..., None]; return c * f + hexc(jc) * (1 - f)


def herring(h, w):          # red paving bricks laid crosswise, 24 pixels long
    Y, X = np.mgrid[0:h, 0:w]; k = 16; gx, gy = X // k, Y // k; s = (gx - gy) % 4; hor = s < 2; kx = np.where(hor, gx - s, gx); ky = np.where(hor, gy, gy - (3 - s) * 0 - (s == 2)); i = (kx * 131 + ky * 17) % 997
    lx = np.where(hor, X - (gx - s) * k, X % k); ly = np.where(hor, Y % k, Y - (gy - (s == 2) * 1) * k if False else np.where(s == 3, Y % k, Y % k + k)); W, H = np.where(hor, 2 * k, k), np.where(hor, k, 2 * k); e = np.minimum(np.minimum(lx, W - 1 - lx), np.minimum(ly, H - 1 - ly))
    f = np.clip(e / 1.4, 0, 1)[..., None]; c = np.array([hexc('#96513d'), hexc('#8a4736'), hexc('#a05b45'), hexc('#7f4336')])[i % 4] * rng.uniform(.88, 1.1, 997)[i][..., None] * (1 + .1 * noise(h, w, 60)[..., None]); return c * f + hexc('#5a4a40') * (1 - f)


def leaves(h, w):          # ground ivy: leaf over leaf
    im = Image.new('RGB', (w, h), '#1c2a16'); d = ImageDraw.Draw(im)
    for k in range(2600):
        x, y, r, a = rng.uniform(-6, w), rng.uniform(-6, h), rng.uniform(5, 10), rng.uniform(0, 6.3); q = k / 2600; g = np.array([48, 78, 32]) * (.45 + .8 * q) * rng.uniform(.8, 1.2) + np.array([12, 10, 0]) * rng.random()
        P = [(x + math.cos(a + t) * r * s, y + math.sin(a + t) * r * s) for t, s in ((0, 1.1), (.7, .62), (1.3, .95), (2.2, .6), (3.1, .4), (4.1, .6), (5, .95), (5.6, .62))]
        for ox in (0, w, -w): d.polygon([(px + ox, py) for px, py in P], fill=tuple(int(v) for v in np.clip(g, 0, 255)))
        d.line([(x, y), (x + math.cos(a) * r, y + math.sin(a) * r)], fill=tuple(int(v) for v in np.clip(g * 1.3, 0, 255)))
    return np.asarray(im, float)


def tiles(h, w):          # roof of grey clay tiles, ridges run down
    Y, X = np.mgrid[0:h, 0:w]; u = X % 32; ridge = np.where(u < 13, np.sin(u / 13 * math.pi), .1 + .12 * np.cos((u - 13) / 19 * 2 * math.pi)); st = (Y % 26) / 26; z = ridge * 12 + st * 3; return hexc('#62646a')[None, None] * light(z, .12) * (.72 + .3 * ridge + .12 * st)[..., None] * (1 + .16 * noise(h, w, 30)[..., None])


def wood(h, w):
    Y, X = np.mgrid[0:h, 0:w]; b = Y // 32; tone = rng.uniform(.84, 1.12, 64)[b]; g = noise(h, w, 200, 1); s = np.sin((Y + noise(h, w, 80) * 14 + g * 6) * 1.1) * .05; e = np.clip(np.minimum(Y % 32, 31 - Y % 32) / 2, .35, 1); return hexc('#7a5438')[None, None] * (tone * (1 + s + .06 * noise(h, w, 9)) * e)[..., None]


put('block', 0, 0, block(256, 512))
R = [(x * 64 + (32 if y % 2 else 0) + rng.uniform(-7, 7), y * 32 + rng.uniform(-5, 5)) for y in range(16) for x in range(8)]
put('rubble', 512, 0, stones(512, 512, R, ['#8d8474', '#a0968a', '#7c7466', '#958a76'], 2.2, 10, '#5e574c', lambda x, y: np.abs(x) / 1.0 + np.abs(y) / .92))
put('boulder', 0, 256, stones(256, 512, [(x * 57 + rng.uniform(-14, 14), y * 51 + rng.uniform(-12, 12)) for y in range(5) for x in range(9)], ['#8f8a80', '#a7a196', '#77736b', '#9a8f7e'], 3, 15, '#2c3320'))
put('ochre', 1024, 0, flat(256, 256, '#c98f3c', .06, .16)); put('brick', 1280, 0, herring(256, 256)); put('granite', 1536, 0, grid(256, 256, 64, 64, ['#aaa69e', '#b4afa5', '#9f9b94', '#a8a096'], 1.4, '#6e6b65', .5)); put('soil', 1792, 0, flat(256, 256, '#b09a7c', .14, .12, 60))
put('ivy', 1024, 256, leaves(256, 256)); put('wood', 1280, 256, wood(256, 256)); put('tile', 1536, 256, tiles(256, 256)); c = flat(256, 256, '#a8a59d', .1, .06); c *= (1 - .22 * np.clip(noise(256, 256, 40) * 2 - .5, 0, 1))[..., None]; put('concrete', 1792, 256, c)


# ---- pictures: drawn at twice the size, then worn like paint on plaster
class Pic:
    def __init__(s, w, h, bg): s.w, s.h = w, h; s.im = Image.new('RGB', (w * S, h * S), bg); s.d = ImageDraw.Draw(s.im)
    def poly(s, P, c): s.d.polygon([(x * S, y * S) for x, y in P], fill=c)
    def line(s, P, c, w=3): Q = [(x * S, y * S) for x, y in P]; s.d.line(Q, fill=c, width=int(w * S), joint='curve'); [s.d.ellipse([x - w * S / 2, y - w * S / 2, x + w * S / 2, y + w * S / 2], fill=c) for x, y in (Q[0], Q[-1])]
    def dot(s, x, y, rx, c, ry=None): ry = ry or rx; s.d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], fill=c)
    def ring(s, x, y, r, c, w=3): s.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], outline=c, width=int(w * S))
    def rect(s, x, y, w, h, c): s.d.rectangle([x * S, y * S, (x + w) * S, (y + h) * S], fill=c)
    def done(s, wear=.5, stroke=.09):
        a = np.asarray(s.im.filter(ImageFilter.GaussianBlur(.8)).resize((s.w, s.h), Image.LANCZOS), float); h, w = s.h, s.w
        wob = noise(h, w, 26) * 1.6; Y, X = np.mgrid[0:h, 0:w]; a = a[np.clip(Y + wob, 0, h - 1).astype(int), np.clip(X + noise(h, w, 30) * 1.6, 0, w - 1).astype(int)]
        a *= (1 + stroke * noise(h, w, 9)[..., None] + .07 * noise(h, w, 110)[..., None]); chip = np.clip((noise(h, w, 34, 5) - .52 + .1 * wear) * 14, 0, 1)[..., None] * (wear > 0); a = a * (1 - chip) + hexc('#b9b3a6') * (1 + .1 * noise(h, w, 8)[..., None]) * chip
        crack = np.abs(noise(h, w, 95, 5)); a *= np.where((crack < .006) & (noise(h, w, 70) > .1), .72, 1)[..., None]; a *= (1 - .3 * wear * np.clip((Y / h - .8) * 4 + noise(h, w, 40) * .5, 0, 1))[..., None] * (1 - .12 * wear * np.clip(noise(h, w, 24) * (1 - Y / h) * 2, 0, 1))[..., None]; return a


def curve(P, n=16):
    out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): t = k / n; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return out + [P[-1]]


def fish(p, x, y, l, body, dark, lite, scale=True, flip=1):
    X = lambda u, v: (x + u * l * flip, y + v * l); top = curve([(-.5, .02), (-.38, -.1), (-.12, -.17), (.16, -.12), (.36, -.04)]); bot = curve([(.36, .03), (.14, .12), (-.12, .17), (-.36, .12), (-.5, .02)])
    p.poly([X(*q) for q in curve([(.32, -.03), (.46, -.12), (.66, -.2), (.58, -.04), (.64, .14), (.46, .08), (.32, .03)])], dark); p.poly([X(*q) for q in curve([(-.18, -.13), (-.04, -.29), (.2, -.2), (.1, -.1)])], dark); p.poly([X(*q) for q in curve([(-.14, .12), (0, .29), (.1, .22), (.02, .1)])], dark)
    p.poly([X(*q) for q in top + bot], body); p.poly([X(*q) for q in curve([(-.48, .03), (-.3, .1), (-.05, .14), (.2, .08), (.3, .03), (.05, .05), (-.25, .05), (-.48, .03)])], lite)
    if scale:
        for i in range(9):
            for j in range(-3, 4):
                u, v = -.22 + i * .06 + (j % 2) * .03, j * .036
                if abs(v) < .125 - max(0, u) * .27: P = [X(u - .03 * math.cos(t), v + .02 * math.sin(t)) for t in np.linspace(-1.4, 1.4, 8)]; p.line(P, dark, max(1, l * .007))
    p.line([X(*q) for q in curve([(-.27, -.13), (-.21, 0), (-.27, .13)])], dark, l * .012); p.line([X(-.485, .035), X(-.42, .045)], dark, l * .012)
    p.dot(*X(-.385, -.02), l * .03, '#fbf7ea'); p.dot(*X(-.39, -.018), l * .017, '#15161a')
    for k in (-.05, 0, .05): p.line([X(.42, k * .6), X(.58, k * 2.2)], body, l * .01)


p = Pic(768, 256, '#1f4f93')          # the gold fish
for i in range(60): x, y = rng.uniform(0, 768), rng.uniform(0, 256); p.line(curve([(x, y), (x + 26, y - 5), (x + 54, y + 3), (x + 84, y - 4)]), ['#285ca4', '#18437f', '#3a72b6'][i % 3], 3)
fish(p, 380, 126, 330, '#e8b228', '#b67a14', '#f6d96a'); fish(p, 92, 70, 92, '#d8553a', '#9c2f22', '#f3a37a'); fish(p, 664, 194, 104, '#f0ede2', '#c9593e', '#ffffff', True, -1)
for i in range(16): p.ring(rng.uniform(140, 230), rng.uniform(20, 200), rng.uniform(3, 8), '#a9cdea', 1.6)
for x in (24, 700, 738): p.line(curve([(x, 256), (x + 10, 200), (x - 8, 160), (x + 8, 110)]), '#2f8a5a', 8)
put('goldfish', 0, 512, p.done(.5))


def wing(p, x, y, s, k):
    # three rows of feathers fanned out from the shoulder, long ones below
    for row, (n, a0, a1, l0, l1, w, c) in enumerate(((11, 1.62, .1, 92, 118, 15, '#dfe6ea'), (10, 1.5, -.1, 62, 84, 13, '#eef2f3'), (8, 1.4, -.35, 36, 52, 11, '#ffffff'))):
        for i in range(n):
            t = i / (n - 1); a = a0 + (a1 - a0) * t; l = l0 + (l1 - l0) * math.sin(t * math.pi * .8); bx, by = x + k * (8 + t * 44) * s, y + (24 - t * 62) * s; ex, ey = bx + k * math.cos(a) * l * s, by + math.sin(a) * l * s; nx, ny = -(ey - by), (ex - bx); q = math.hypot(nx, ny); nx, ny = nx / q * w * s / 2, ny / q * w * s / 2
            P = curve([(bx - nx, by - ny), ((bx + ex * 2) / 3 - nx * 1.25, (by + ey * 2) / 3 - ny * 1.25), (ex, ey), ((bx + ex * 2) / 3 + nx * 1.25, (by + ey * 2) / 3 + ny * 1.25), (bx + nx, by + ny)], 8); p.poly(P, c); p.line(P, '#9fb4c4', 1.3); p.line([(bx, by), (ex, ey)], '#c3d0da', 1)
    p.line(curve([(x + k * 4 * s, y + 34 * s), (x + k * 10 * s, y - 10 * s), (x + k * 34 * s, y - 46 * s), (x + k * 60 * s, y - 50 * s)]), '#ffffff', 11 * s)


p = Pic(512, 256, '#3f8fcf')
for i in range(40): x, y = rng.uniform(0, 512), rng.uniform(0, 256); p.line([(x, y), (x + rng.uniform(30, 90), y)], ['#4a99d6', '#3785c4'][i % 2], 7)
for cx, cy, r in ((60, 46, 22), (90, 40, 28), (124, 50, 20), (404, 34, 20), (434, 28, 26), (466, 40, 18), (30, 226, 26), (66, 236, 30), (470, 226, 30), (430, 238, 24)): p.dot(cx, cy, r * 1.5, '#f2f6f8', r)
wing(p, 236, 112, 1.16, -1); wing(p, 276, 112, 1.16, 1); put('wings', 768, 512, p.done(.35, .05))

p = Pic(512, 256, '#eceae2')          # the clock and the two who drink to each other
p.ring(384, 118, 92, '#7a5836', 20); p.dot(384, 118, 82, '#e2c796'); p.ring(384, 118, 84, '#4a3520', 3)
for i in range(12): a = i * math.pi / 6; q = 60 if i % 3 else 54; p.line([(384 + math.sin(a) * q, 118 - math.cos(a) * q), (384 + math.sin(a) * 74, 118 - math.cos(a) * 74)], '#3a2a1c', 4 if i % 3 else 8)
p.line([(384, 118), (350, 84)], '#2a2018', 7); p.line([(384, 118), (398, 58)], '#2a2018', 5); p.dot(384, 118, 7, '#2a2018')
for k, x in ((1, 96), (-1, 236)):
    X = lambda u: x + u * k; p.dot(X(0), 74, 21, '#22242a', 24); p.poly(curve([(X(-34), 190), (X(-38), 130), (X(-22), 100), (X(8), 98), (X(26), 128), (X(30), 190)]) + [(X(-34), 190)], '#22242a'); p.line(curve([(X(12), 116), (X(36), 138), (X(48), 112)]), '#22242a', 13); p.rect(X(48) - 8, 86, 16, 24, '#22242a'); p.line([(X(18), 74), (X(27), 80), (X(17), 84)], '#22242a', 5)
for i in range(5): x = 468 + 18 * math.cos(i * 1.257); y = 46 + 18 * math.sin(i * 1.257); p.dot(x, y, 13, '#e08aa4')
p.dot(468, 46, 9, '#f2d25c'); p.rect(0, 206, 512, 50, '#8fae3e'); put('clock', 1280, 512, p.done(.5))

p = Pic(256, 256, '#ecebe6'); fish(p, 128, 120, 170, '#ecebe6', '#2b2c30', '#ecebe6', False); X = 128          # a fish of one black line
p.line([(X - 85 + i, 120) for i in (0, 1)], '#2b2c30', 3); p.line([(q[0] * 170 + 128, q[1] * 170 + 120) for q in curve([(-.5, .02), (-.38, -.1), (-.12, -.17), (.16, -.12), (.36, -.04)]) + curve([(.36, .03), (.14, .12), (-.12, .17), (-.36, .12), (-.5, .02)])], '#2b2c30', 5)
for i in range(4): p.line(curve([(100 + i * 18, 104), (106 + i * 18, 120), (100 + i * 18, 138)]), '#2b2c30', 4)
put('linefish', 1792, 512, p.done(.4, .04))

p = Pic(256, 256, '#ecebe6')          # roses and a mouth
for x, h, s in ((66, 150, 1), (186, 100, .75), (222, 130, .6)):
    p.line(curve([(x + 14, 236), (x - 8, 236 - h * .4), (x + 12, 236 - h * .75), (x, 236 - h)]), '#4c7a45', 5 * s)
    for t, k in ((.3, 1), (.5, -1), (.7, 1)): lx, ly = x, 236 - h * t; p.poly(curve([(lx, ly), (lx + 16 * k, ly - 13), (lx + 32 * k, ly - 8), (lx + 17 * k, ly + 3), (lx, ly)]), '#5f8f52')
    for r, c in ((21, '#b52a3c'), (15, '#cf4456'), (9, '#9c1f30'), (4, '#e0707c')): p.dot(x + (21 - r) * .2, 236 - h - 6, r * s, c, r * s * .9)
p.poly(curve([(98, 196), (118, 184), (130, 189), (142, 184), (164, 196), (132, 203), (98, 196)]), '#c22d3d'); p.poly(curve([(98, 197), (132, 205), (164, 197), (132, 219), (98, 197)]), '#d5495a'); put('roses', 0, 768, p.done(.4, .04))

a = sheet[0:256, 512:768].copy()          # the sunflower on the stone wall: paint lies on the stones, joints stay dark
p = Pic(256, 256, '#000000')
for i in range(18): t = i * math.pi / 9; P = curve([(128 + math.cos(t - .16) * 48, 122 + math.sin(t - .16) * 48), (128 + math.cos(t - .1) * 84, 122 + math.sin(t - .1) * 84), (128 + math.cos(t) * 108, 122 + math.sin(t) * 108), (128 + math.cos(t + .1) * 84, 122 + math.sin(t + .1) * 84), (128 + math.cos(t + .16) * 48, 122 + math.sin(t + .16) * 48)], 6); p.poly(P, '#edb21c' if i % 2 else '#f4c93a')
p.dot(128, 122, 50, '#6b3f1d'); p.dot(128, 122, 34, '#8a5526')
for i in range(70): r, t = 46 * math.sqrt(i / 70), i * 2.4; p.dot(128 + math.cos(t) * r, 122 + math.sin(t) * r, 2.4, '#3d2412')
for x, y in ((20, 60), (30, 206), (228, 214), (236, 40)): [p.dot(x + 10 * math.cos(i * 1.257), y + 10 * math.sin(i * 1.257), 7, '#edb21c') for i in range(5)]
q = np.asarray(p.im.resize((256, 256), Image.LANCZOS), float); m = np.clip(q.max(2, keepdims=True) / 60, 0, 1) * .9; lum = a.mean(2, keepdims=True) / 135; put('sunflower', 256, 768, a * (1 - m) + q * np.clip(lum, .25, 1.25) * m)

p = Pic(512, 256, '#d9d8d2')          # carp in ink
for i in range(9): y = 24 + i * 27; p.line(curve([(-10, y), (90, y - 9), (190, y + 6), (300, y - 7), (410, y + 6), (520, y - 5)]), '#b9bcbb', 3)
fish(p, 176, 98, 220, '#f4f2ea', '#23262b', '#ffffff'); fish(p, 352, 182, 200, '#2c3036', '#111318', '#5a6068', True, -1)
for x, y in ((420, 60), (460, 90), (60, 206)): p.dot(x, y, 26, '#6f7a74', 15); p.line([(x, y), (x + 22, y - 6)], '#d9d8d2', 3)
put('carp', 512, 768, p.done(.6, .05))


def mosaic(im, k, joint='#8d877b'):          # small broken tiles that take the colour below them
    h, w = im.shape[:2]; pts = [((i + .5 + rng.uniform(-.24, .24)) * k, (j + .5 + rng.uniform(-.24, .24)) * k) for j in range(h // k) for i in range(w // k)]; Y, X = np.mgrid[0:h, 0:w]; out = np.zeros((h, w, 3)); d1 = np.full((h, w), 1e9); d2 = d1.copy(); own = np.zeros((h, w), int)
    for i, (x, y) in enumerate(pts):
        x0, x1, y0, y1 = int(max(0, x - 2 * k)), int(min(w, x + 2 * k)), int(max(0, y - 2 * k)), int(min(h, y + 2 * k)); s = (slice(y0, y1), slice(x0, x1)); d = np.maximum(abs(X[s] - x), abs(Y[s] - y)) * .6 + np.hypot(X[s] - x, Y[s] - y) * .5; n = d < d1[s]; d2[s] = np.where(n, d1[s], np.minimum(d2[s], d)); own[s] = np.where(n, i, own[s]); d1[s] = np.where(n, d, d1[s])
    col = np.array([im[min(h - 1, int(y)), min(w - 1, int(x))] * rng.uniform(.8, 1.16) for x, y in pts]); f = np.clip(d2 - d1 - 1, 0, 1)[..., None]; return col[own] * f * (1 + .06 * noise(h, w, 8)[..., None]) + hexc(joint) * (1 - f)


p = Pic(512, 256, '#e3b43c')          # two at their sewing machines
p.rect(0, 196, 512, 60, '#7a5a3a')
for x, k, shirt, hair in ((150, 1, '#2f6fa8', '#22201e'), (366, -1, '#b8433a', '#2c2320')):
    X = lambda u: x + u * k; p.poly(curve([(X(-60), 200), (X(-54), 128), (X(-26), 106), (X(6), 116), (X(16), 150), (X(6), 200)]), shirt); p.dot(X(-14), 80, 26, '#eebf95', 29); p.poly(curve([(X(-42), 88), (X(-42), 54), (X(-10), 44), (X(14), 62), (X(-14), 68), (X(-28), 96)]), hair); p.line(curve([(X(-26), 132), (X(12), 162), (X(46), 170)]), shirt, 20); p.dot(X(50), 172, 10, '#eebf95')
    p.poly([(X(36), 196), (X(36), 184), (X(74), 184), (X(74), 128), (X(28), 128), (X(28), 108), (X(98), 108), (X(98), 196)], '#24262b'); p.rect(min(X(32), X(36)), 128, 4, 50, '#d9d9d6'); p.dot(X(98), 128, 13, '#c9ccd0'); p.poly([(X(20), 184), (X(60), 184), (X(74), 204), (X(24), 208)], '#e9e3d3')
put('sewing', 1024, 768, mosaic(p.done(0, .02), 8))

p = Pic(512, 256, '#e8c14e')          # a tree and the people of the hill
p.poly([(0, 256), (0, 196), *curve([(0, 196), (120, 166), (260, 182), (400, 158), (512, 184)]), (512, 256)], '#8fae4c'); p.poly(curve([(238, 230), (246, 160), (232, 110), (250, 120), (262, 90), (266, 128), (290, 104), (274, 160), (284, 230)]), '#6b4526')
for i in range(120): r, t = 86 * math.sqrt(rng.random()), rng.uniform(0, 6.3); p.dot(258 + r * 1.35 * math.cos(t), 74 + r * .72 * math.sin(t), rng.uniform(7, 14), ['#4e8a3c', '#6aa548', '#3d7433', '#92bf55'][i % 4])
for i in range(16): r, t = 80 * math.sqrt(rng.random()), rng.uniform(0, 6.3); p.dot(258 + r * 1.3 * math.cos(t), 76 + r * .7 * math.sin(t), 6, '#d8453a')
for i, x in enumerate((40, 84, 128, 172, 340, 388, 432, 476)):
    s = .8 + .3 * rng.random(); y = 226; c = ['#c94f3f', '#3d77b0', '#f2efe4', '#7c569a', '#2f8b78', '#d9803a', '#3a4a6a', '#c96a94'][i]; p.poly([(x - 15 * s, y), (x - 11 * s, y - 40 * s), (x + 11 * s, y - 40 * s), (x + 15 * s, y)], c); p.dot(x, y - 54 * s, 12 * s, '#f0c49b', 13 * s); p.poly(curve([(x - 13 * s, y - 52 * s), (x - 11 * s, y - 68 * s), (x, y - 71 * s), (x + 11 * s, y - 68 * s), (x + 13 * s, y - 54 * s), (x, y - 62 * s)]), ['#2a2422', '#8d8a86', '#33261f'][i % 3]); p.dot(x - 4 * s, y - 53 * s, 1.5, '#222'); p.dot(x + 4 * s, y - 53 * s, 1.5, '#222'); p.line(curve([(x - 4 * s, y - 47 * s), (x, y - 45 * s), (x + 4 * s, y - 47 * s)]), '#a33', 1.4)
put('hill', 1536, 768, p.done(.45))

p = Pic(512, 256, '#8fc3d8')          # Namsan with its tower over the roofs of the village, a camel on its way
p.poly([(0, 190), *curve([(0, 150), (90, 118), (190, 74), (290, 112), (400, 140), (512, 128)]), (512, 190)], '#4f8f62'); p.rect(186, 26, 7, 54, '#e6e6e2'); p.dot(190, 40, 13, '#d9dcdd', 8); p.line([(190, 26), (190, 6)], '#c9443a', 3)
for i in range(26): x, y = (i * 47) % 512, 168 + (i % 3) * 20; c = ['#d86a4a', '#5a7fb0', '#e9d9b0', '#c94f5f', '#f2efe6', '#6a8f6a'][i % 6]; p.rect(x, y, 40, 40, c); p.poly([(x - 5, y), (x + 20, y - 17), (x + 45, y)], ['#7a4a35', '#4a5568', '#8a3f3a'][i % 3]); p.rect(x + 8, y + 10, 9, 10, '#fff3b8'); p.rect(x + 24, y + 10, 9, 10, '#33465c')
p.poly(curve([(336, 104), (330, 62), (352, 34), (372, 60), (384, 58), (400, 30), (420, 60), (424, 100), (436, 96), (448, 54), (438, 34), (456, 26), (478, 36), (462, 48), (460, 92), (440, 120), (420, 124), (350, 122)]), '#d9a75a')
for x in (348, 364, 410, 426): p.line([(x, 112), (x + 2, 178)], '#c9954a', 9)
p.dot(454, 35, 2.4, '#222'); p.poly([(346, 66), (420, 66), (414, 92), (352, 92)], '#b23a4a'); p.line([(346, 79), (420, 79)], '#f0d060', 4); put('camel', 0, 1024, p.done(.5))

p = Pic(256, 256, '#d9738a')          # a lady with a finger on her lips
p.poly(curve([(48, 256), (54, 206), (100, 182), (156, 182), (206, 208), (212, 256)]), '#2b3350'); p.poly(curve([(70, 176), (56, 110), (84, 44), (134, 28), (186, 50), (204, 112), (190, 180), (130, 196)]), '#2a1d1c'); p.rect(112, 158, 36, 36, '#f0c6a4'); p.dot(130, 112, 45, '#f6d2b2', 57); p.poly(curve([(84, 110), (90, 62), (130, 50), (172, 64), (176, 108), (158, 76), (120, 74), (96, 88)]), '#2a1d1c')
for x in (112, 149): p.line(curve([(x - 11, 104), (x, 98), (x + 11, 104)]), '#2a1d1c', 4); p.dot(x, 107, 5, '#2a1d1c'); p.line(curve([(x - 13, 90), (x, 85), (x + 12, 89)]), '#2a1d1c', 3)
p.poly(curve([(114, 146), (124, 140), (130, 143), (136, 140), (147, 146), (130, 156), (114, 146)]), '#c2283c'); p.line([(131, 140), (133, 206)], '#f6d2b2', 13); p.dot(131, 137, 5, '#c2283c', 7); p.dot(136, 214, 24, '#f6d2b2', 20); p.line([(118, 206), (156, 212)], '#dcae8c', 2); put('hush', 512, 1024, p.done(.4))

for k, (bg, cs) in enumerate((('#3f86b8', ['#f2d04c', '#e8743c', '#f4f0e4']), ('#d9c79c', ['#c8433c', '#3f8a4a', '#e6a02e']), ('#4e9a78', ['#f3e9d0', '#e05a78', '#f2c63a']))):          # risers: flowers of broken tile
    p = Pic(512, 48, bg)
    for i in range(11): x, y = 24 + i * 46 + rng.uniform(-6, 6), rng.uniform(18, 30); [p.dot(x + 11 * math.cos(j * 1.257 + i), y + 11 * math.sin(j * 1.257 + i), 7.5, cs[i % 3]) for j in range(5)]; p.dot(x, y, 5.5, '#7a3f1f'); p.line(curve([(x + 14, 48), (x + 22, 30), (x + 20, 12)]), '#2f6a3a', 4)
    put('riser%d' % k, 768, 1024 + k * 48, mosaic(p.done(0, .02), 6))

p = Pic(512, 112, '#2a2c2f')          # the frieze on the square: bronze figures of old crafts and the wall on the ridge
a = noise(112, 512, 60) * 2
for i in range(8): x = 32 + i * 64; p.dot(x, 40, 9, '#6a665d'); p.poly(curve([(x - 16, 96), (x - 13, 60), (x, 50), (x + 13, 60), (x + 17, 96)]), '#5d5a52'); p.line([(x + 9, 62), (x + 22, 50 + 14 * (i % 2))], '#6a665d', 6)
p.line(curve([(0, 26), (90, 14), (180, 24), (280, 10), (390, 22), (512, 14)]), '#77736a', 4); q = np.asarray(p.im.resize((512, 112), Image.LANCZOS), float); put('frieze', 1280, 1024, q * light(np.asarray(Image.fromarray(q.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)), float).mean(2) * .16 + a, .5))

p = Pic(384, 256, '#1f4a3a')          # map of the park: the ridge with the wall, paths, squares
p.rect(12, 12, 360, 34, '#285c48'); p.poly(curve([(60, 226), (40, 150), (90, 96), (150, 70), (210, 64), (260, 110), (330, 130), (350, 200), (290, 236), (160, 240)]), '#4f9a5a'); p.poly(curve([(90, 200), (80, 150), (120, 112), (180, 100), (220, 130), (200, 190), (140, 214)]), '#6db56a')
W = curve([(56, 60), (110, 84), (170, 74), (226, 80), (268, 118), (282, 170), (300, 236)]); p.line(W, '#d9d3c4', 7)
for x, y in W[::5]: p.dot(x, y, 4.6, '#f3efe2')
p.line(curve([(66, 226), (100, 180), (150, 158), (210, 160), (262, 134)]), '#f0dc9a', 3); p.line(curve([(100, 180), (120, 130), (180, 104)]), '#f0dc9a', 3)
for i, (x, y) in enumerate(((100, 180), (150, 158), (210, 160), (120, 130), (180, 104), (262, 134))): p.dot(x, y, 8, '#f7f3e6'); p.dot(x, y, 6, ['#d8453a', '#2f6fa8', '#e0a02e'][i % 3])
put('parkmap', 1280, 1136, p.done(.12, .03)); p = Pic(384, 256, '#f0e9d6')          # map of the village: lanes and numbered spots
for P in ([(20, 220), (90, 200), (170, 206), (250, 170), (360, 176)], [(90, 200), (100, 120), (80, 60)], [(170, 206), (190, 130), (260, 90), (350, 60)], [(100, 120), (190, 130)]): p.line(curve(P), '#c9b98e', 15); p.line(curve(P), '#fffaf0', 10)
for i in range(46): x, y = rng.uniform(16, 360), rng.uniform(56, 236); p.poly([(x, y), (x + 15, y - 3), (x + 17, y + 8), (x + 2, y + 10)], ['#d98a6a', '#8fb0c4', '#c9c0a8', '#b8c48f'][i % 4])
for i, (x, y) in enumerate(((60, 208), (96, 150), (180, 170), (230, 104), (300, 172), (330, 70))): p.dot(x, y, 10, '#c8374a'); p.dot(x, y, 4, '#ffffff')
p.rect(12, 10, 360, 34, '#c8374a'); put('villagemap', 1664, 1136, p.done(.1, .03))

p = Pic(256, 256, '#e9e4d6')          # bright plaster of the village walls, worn below
put('plaster', 0, 1280, p.done(.8, .03)); put('roofblue', 256, 1280, grid(256, 256, 32, 256, ['#3f79b4', '#3b73ad'], 1, '#28507c', 0, .08)); put('ivywall', 512, 1280, leaves(256, 256) * .85)
c = grid(256, 512, 22, 9, ['#8f4b3a', '#9c5644', '#7f4032', '#a5604b'], 1, '#b3a79a', .5, .14); put('redbrick', 768, 1280, c)
# sheets for the guests: drinks and cakes on a tray are plain shapes; here only the menu board
p = Pic(256, 256, '#24302a')
for i in range(7): p.line([(26, 70 + i * 25), (26 + rng.uniform(70, 110), 70 + i * 25)], '#e9e6da', 4); p.line([(186, 70 + i * 25), (228, 70 + i * 25)], '#f0cf7a', 4)
p.line(curve([(60, 36), (100, 24), (150, 40), (196, 26)]), '#f3b6c0', 6); put('menu', 1280, 1392, p.done(0, .05))

# rooms behind the panes of the village shops, seen a little dark by day (the glass) and lit from inside at night
p = Pic(256, 256, '#3a3a3c'); p.rect(0, 0, 256, 34, '#2b2b2e'); p.rect(0, 206, 256, 50, '#5c4a3a'); p.rect(20, 52, 216, 5, '#b9bdc0')
for i in range(17): x = 26 + i * 12.4; w, h = rng.uniform(8, 13), rng.uniform(70, 118); p.poly([(x, 62), (x + w, 62), (x + w + 4, 62 + h), (x - 3, 60 + h)], ['#d8cfc0', '#38506e', '#8c3f3a', '#e8e4da', '#55684c', '#1f2126', '#b98a4c', '#9fb4c4'][int(rng.integers(8))]); p.line([(x + w / 2, 54), (x + w / 2, 63)], '#c9cccf', 1.5)
for x in (34, 140): p.rect(x, 172, 82, 8, '#a57a4d'); p.rect(x + 4, 180, 5, 40, '#6d4d30'); p.rect(x + 72, 180, 5, 40, '#6d4d30'); [p.rect(x + 6 + j * 25, 160, 20, 12, c) for j, c in enumerate(('#c9574a', '#e9e2d0', '#4f7a8c'))]
for x in (60, 128, 196): p.dot(x, 24, 7, '#ffe9b8')
put('shopwin', 1536, 1392, p.done(0, .03) * np.linspace(1.05, .8, 256)[:, None, None])
p = Pic(256, 256, '#4a4038'); p.rect(0, 0, 256, 40, '#332c27'); p.rect(0, 200, 256, 56, '#6a4c34'); p.rect(8, 74, 104, 5, '#9a7048'); p.rect(8, 112, 104, 5, '#9a7048')
for y in (74, 112):
    for i in range(7): p.rect(14 + i * 14, y - 20, 8, 20, ['#d9d2c2', '#7fa08c', '#c98a4a', '#efe9dc', '#8c4a3c'][int(rng.integers(5))])
p.rect(0, 150, 122, 60, '#8a5f3c'); p.rect(0, 144, 126, 8, '#c49a68'); p.rect(20, 124, 34, 22, '#aeb3b6'); p.rect(26, 130, 10, 9, '#2a2c2e')
for x in (150, 206): p.rect(x, 178, 40, 5, '#c79a63'); p.rect(x + 18, 183, 4, 34, '#2c2a28'); p.dot(x + 12, 172, 5, '#f4efe4'); p.dot(x - 8, 196, 9, '#5c7f6a', 6); p.rect(x - 10, 196, 3, 24, '#2c2a28')
for x in (40, 96, 168, 224): p.line([(x, 0), (x, 34)], '#1c1a18', 2); p.dot(x, 40, 11, '#ffdf9e', 8)
p.poly(curve([(236, 200), (226, 150), (244, 120), (256, 150), (256, 200)]), '#4d7a4a'); put('cafewin', 1792, 1392, p.done(0, .03) * np.linspace(1.05, .8, 256)[:, None, None])
p = Pic(256, 112, '#cfa768')          # straw of the parasols, in three layers
for i in range(520): x, y = rng.uniform(0, 256), rng.uniform(-10, 112); p.line([(x, y), (x + rng.uniform(-5, 5), y + rng.uniform(16, 38))], ['#e6c485', '#b98f52', '#d9b374', '#a87f45', '#f0d59c'][int(rng.integers(5))], 1.6)
for y in (36, 74): p.line([(0, y), (256, y)], '#8a6535', 3)
put('straw', 768, 1168, p.done(0, .05))
p = Pic(128, 112, '#2f8a63')          # a painter with a straw hat, for the brown wall
p.poly(curve([(18, 112), (28, 84), (52, 76), (78, 76), (102, 86), (112, 112)]), '#2f4a7c'); p.dot(64, 56, 19, '#e2b27c', 24); p.poly(curve([(46, 62), (50, 80), (64, 88), (78, 80), (82, 62), (74, 72), (64, 68), (54, 72), (46, 62)]), '#b8622c'); p.dot(57, 54, 2.4, '#20352c'); p.dot(71, 54, 2.4, '#20352c'); p.line([(64, 54), (62, 64)], '#b57f4c', 2)
p.dot(64, 40, 34, '#e3bd4a', 9); p.poly(curve([(44, 40), (46, 20), (64, 13), (82, 20), (84, 40)]), '#d9ae3c'); p.line([(45, 36), (83, 36)], '#8a5f22', 4)
for i in range(60): x, y = rng.uniform(0, 128), rng.uniform(0, 112); p.line([(x, y), (x + 7, y + 2)], '#3f9c74' if y < 80 else '#3b5a90', 1.4) if abs(x - 64) > 36 else None
put('painter', 1024, 1168, p.done(0, .04)); put('stripes', 1152, 1168, np.where((np.arange(128) // 16 % 2)[None, :, None] > 0, flat(112, 128, '#5f9ccb', .05), flat(112, 128, '#e9ecef', .05)))

put('stucco', 0, 1536, flat(128, 256, '#efece4', .045, .035, 60) * (1 - .05 * np.clip(noise(128, 256, 30), 0, 1)[..., None]))          # clean plaster of the shops
c = grid(128, 512, 32, 11, ['#f1f0ec', '#ecebe6', '#f4f3f0', '#e6e6e2'], 1, '#a9a8a4', .5, .03); g = grid(128, 512, 32, 11, ['#f1f0ec', '#b9d3a2', '#e9c9cb', '#f1f0ec', '#c9dcb6', '#f4f3f0'], 1, '#a9a8a4', .5, .03)
put('whitebrick', 256, 1536, c); put('mixbrick', 768, 1536, g)

img = Image.fromarray((np.clip(sheet, 0, 255) + .5).astype(np.uint8)); img.crop((0, 0, 2048, 1664)).save(os.path.join(ROOT, 'public/textures/naksan.webp'), quality=84, method=6)
open(os.path.join(ROOT, 'public/visit/naksan-cells.js'), 'w', encoding='utf8').write('// Written by scripts/textures/bake-naksan.py: where each picture lies in public/textures/naksan.webp [x, y, width, height in pixels].\nexport const SHEET = [2048, 1664];\nexport const CELLS = ' + json.dumps(CELLS).replace('"', "'") + ';\n')
print(len(CELLS), 'cells', os.path.getsize(os.path.join(ROOT, 'public/textures/naksan.webp')) // 1024, 'KB')

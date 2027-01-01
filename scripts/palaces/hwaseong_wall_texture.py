"""수원 화성 성벽 그림 두 장: public/models/heroes/tex/hwaseong-wall.jpg (돌, 여장, 옥개전, 흙길), hwaseong-wall-glow.png (밤 조명).

Draws the two textures of the Suwon Hwaseong wall by formula (no photograph). Bands of the 512 x 512 sheet (4 m wide, it repeats along the wall):
K dark brick capping, P one parapet unit with three loopholes and white lime joints, C small top stones, B middle stones, A large foot
stones, W trodden walkway. Known from the 1801 construction record (Hwaseong seongyeok uigwe) in outline only: large stones below, small
above, a parapet unit with one far and two near loopholes under a brick capping. Every size and colour here is an estimate.
The masonry painter follows make_courses() of scripts/blender/gen_citywall.py (same project).
Usage: python3 scripts/palaces/hwaseong_wall_texture.py [out dir]
"""
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'public/models/heroes/tex')
SS, TS = 3, 512
N = TS * SS
STRIP = {'K': (2, 30), 'P': (34, 134), 'C': (138, 214), 'B': (218, 318), 'A': (322, 454), 'W': (458, 510)}
rng = np.random.default_rng(1796)


def noise(h, cells, oct=3):
    out = np.zeros((h, N)); amp = 1.0; tot = 0
    for o in range(oct):
        cx = cells * 2 ** o; cy = max(2, int(round(cx * h / N)) + 1)
        g = rng.random((cy + 1, cx)) * 2 - 1
        ys = np.linspace(0, cy - 1e-6, h); xs = np.arange(N) * cx / N
        yi, xi = ys.astype(int), xs.astype(int)
        fy, fx = (ys - yi)[:, None], (xs - xi)[None]
        fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        a, b = g[yi][:, xi], g[yi][:, (xi + 1) % cx]
        c, d = g[yi + 1][:, xi], g[yi + 1][:, (xi + 1) % cx]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy)
        tot += amp; amp *= .55
    return out / tot


def masonry(h, rows, wmin, wmax, round_, warp, relief, tone, hue=.03, joint=2.2, lime=0.0, base=(1, .975, .93), notch=0.0):
    """rows: course heights as shares. lime: brightness of the joints (0: dark earth). notch: share of stones cut into the course above."""
    H_ = h * SS
    X = np.arange(N)[None].repeat(H_, 0).astype(float); Y = np.arange(H_)[:, None].repeat(N, 1).astype(float)
    X = X + noise(H_, 10) * warp * SS * 1.6
    Yw = Y + noise(H_, 8) * warp * SS * np.minimum(1, np.minimum(Y, H_ - Y) / (6 * SS))
    ed = np.cumsum([0] + list(rows)); ed = ed / ed[-1] * H_
    if notch and len(rows) > 1:      # stones of one course reach a little into the next, as the joints of the real wall do
        k = np.interp(np.arange(N), np.linspace(0, N, 15), np.r_[(q := rng.choice([-1, 0, 0, 1], 14)), q[0]])
        k = np.sign(np.round(k)) * notch * SS
        Yw = Yw + k[None] * np.exp(-((Y - ed[1]) / (14 * SS)) ** 2)
    ht = np.zeros((H_, N)); ton = np.ones((H_, N)); hu = np.zeros((H_, N))
    for r in range(len(rows)):
        xs, x = [], float(rng.integers(0, 40))
        while x < TS - wmin * .7:
            xs.append(x); x += rng.uniform(wmin, wmax)
        xs = np.array(xs) * SS
        m = (Yw >= ed[r]) & (Yw < ed[r + 1])
        for i, x0 in enumerate(xs):
            w = (xs[(i + 1) % len(xs)] - x0) % N
            dx = (X - x0) % N
            s = m & (dx < w)
            if not s.any(): continue
            a, b = dx[s], w - dx[s]
            j0, j1 = rng.uniform(0, warp, 2) * SS * .6
            c, d = Yw[s] - ed[r] - j0, ed[r + 1] - Yw[s] - j1
            q = round_ * SS
            ex, ey = np.maximum(0, q - np.minimum(a, b)), np.maximum(0, q - np.minimum(c, d))
            dist = np.where((ex > 0) & (ey > 0), q - np.hypot(ex, ey), np.minimum(np.minimum(a, b), np.minimum(c, d)))
            ht[s] = np.clip(dist / SS, 0, 9)
            ton[s] = rng.uniform(*tone); hu[s] = np.clip(rng.normal(.2 * hue, hue), -1.2 * hue, 1.8 * hue)
    face = np.clip((ht - joint * .5) / joint, 0, 1)
    z = (1 - np.exp(-np.maximum(0, ht - joint * .5) / 2.6)) * relief * SS
    z += (noise(H_, 60, 2) * .55 + noise(H_, 24, 2) * .8) * SS * face * (.35 + relief * .12)
    gy, gx = np.gradient(z)
    lit = np.clip(1 + (gy * .62 + gx * .28) * .55, .55, 1.28)
    col = ton * lit * (1 + .06 * noise(H_, 14)) * (1 + .06 * (rng.random((H_, N)) - .5) * 2)
    speck = rng.random((H_, N)); col = np.where(speck > .985, col * .8, col)
    stain = np.clip(noise(H_, 16, 4) * 1.6 - .1, 0, 1)
    col = col * (1 + .11 * noise(H_, 90, 3)) * (1 - .18 * stain)
    gap = (lime or .30) + (.05 if lime else .14) * np.clip(noise(H_, 70, 2) * 1.5, -1, 1)
    col = col * face + gap * (1 - face)
    hu = hu * face
    return np.stack([col * (base[0] + hu * .9), col * (base[1] + hu * .1), col * (base[2] - hu * 1.3)], -1)


def loopholes(rgb):
    """Three square holes in one parapet unit: the two near ones slope down to the foot of the wall, the middle one looks level."""
    H_ = rgb.shape[0]
    Xr, Yr = np.arange(N)[None], np.arange(H_)[:, None]
    for u, slope in ((.2, 1), (.5, 0), (.8, 1)):
        cx, cy, w, hh = TS * u * SS, 58 * SS, 23 * SS, 26 * SS
        rx, ry = np.broadcast_to((Xr - cx) / (w / 2), (H_, N)), np.broadcast_to((Yr - cy) / (hh / 2), (H_, N))
        ins = (np.abs(rx) < 1) & (np.abs(ry) < 1); t = np.maximum(np.abs(rx), np.abs(ry))
        v = np.where(t < .66, .045, .12)
        v = np.where(ins & (ry > np.abs(rx)) & (ry > (.25 if slope else .62)), .34 if slope else .26, v)
        rgb[ins] = np.stack([v, v * .97, v * .92], -1)[ins]
    return rgb


img = np.full((TS, TS, 3), .5)
glow = np.zeros((128, 64))


def put(k, a):
    y0, y1 = STRIP[k]
    a = a.reshape(y1 - y0, SS, TS, SS, 3).mean((1, 3))
    img[y0:y1] = a
    img[max(0, y0 - 2):y0] = a[:1]; img[y1:min(TS, y1 + 2)] = a[-1:]


ln = lambda k: STRIP[k][1] - STRIP[k][0]
put('A', masonry(ln('A'), (1.12, .95), 52, 112, 5, 1.5, 1.25, (.66, .92), .022, 1.7, notch=7))
put('B', masonry(ln('B'), (1.06, .94), 38, 82, 4, 1.4, 1.15, (.68, .95), .024, 1.6, notch=5))
put('C', masonry(ln('C'), (1.05, .95), 28, 58, 3.2, 1.1, 1.0, (.70, .97), .024, 1.4))
put('P', loopholes(masonry(ln('P'), (1, 1, 1, 1, 1), 20, 34, 2.4, .7, .7, (.55, .80), .016, 1.9, lime=.86, base=(.985, .985, .965))))
put('K', masonry(ln('K'), (1, 1, 1), 15, 17, 1, .3, .8, (.24, .38), .008, 1.0, lime=.17, base=(.97, 1, 1.03)))
h = ln('W') * SS
walk = .74 + .10 * noise(h, 12, 4) + .07 * noise(h, 60, 3) + .05 * (rng.random((h, N)) - .5)
walk = np.where(rng.random((h, N)) > .988, walk * .82, walk)
put('W', np.stack([walk * 1.0, walk * .93, walk * .80], -1))
Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, 'hwaseong-wall.jpg'), quality=86, optimize=True)
# Night: a floodlight on the ground every 8 m washes the face. Rows from the top: 0..3 no light, 4..119 the face (top to foot), 120..127 the faint light of the path
u = np.arange(64) / 64
for j in range(4, 120):
    t = 1 - (j - 4) / 115                       # 0 at the foot, 1 at the top
    pool = np.exp(-((np.abs(u - .5) * 8 / (1.1 + 2.6 * t)) ** 2))
    glow[j] = (.20 + .80 * pool) * (1.0 - .62 * t) * min(1, .35 + 6 * t)
glow[120:] = .07
Image.fromarray((np.clip(glow, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, 'hwaseong-wall-glow.png'), optimize=True)
for f in ('hwaseong-wall.jpg', 'hwaseong-wall-glow.png'): print(f, os.path.getsize(os.path.join(OUT, f)))

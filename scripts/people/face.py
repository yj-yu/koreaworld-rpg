"""What makes a face read as skin: shadow in its hollows, a little blood under the surface, brows and lashes in place."""
import numpy as np
from garment import cast


def occlusion(v, n, over, tris, rays=40, reach=.16, seed=2):
    """Share of the sky each point sees (1 open), with nearer blockers counting more."""
    k = np.arange(rays) + .5; z = np.sqrt(1 - k / rays); a = k * 2.399963; h = np.stack([np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z], 1)          # cosine weighted
    u = np.cross(n, np.where(abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]])); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(n, u); out = np.zeros(len(v))
    for x, y, c in h:
        d = u * x + w * y + n * c; t = cast(v + n * .0012, d, over, tris, reach)[0]; out += np.where(t < reach, np.sqrt(np.clip(t / reach, 0, 1)), 1)
    return out / rays


def even(a, t, rounds=2):
    from scipy.sparse import coo_matrix
    e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); m = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(a), len(a))).tocsr(); m.data[:] = 1; c = np.maximum(np.asarray(m.sum(1)).ravel(), 1)
    for _ in range(rounds): a = (a + m @ a / c) / 2
    return a


def blood(p, eye, nose, sex='f'):
    """Redness: cheeks, nose tip, ears, chin. eye: left eye centre, nose: tip (metres)."""
    q = p * [1, 1, 1]; x = abs(q[:, 0]); g = lambda cx, y, z, rx, ry, a: a * np.exp(-((x - cx) / rx) ** 2 - ((q[:, 1] - y) / ry) ** 2 - ((q[:, 2] - z) / .03) ** 2)
    f = eye[2]; e = eye[1]; out = g(eye[0] + .012, e - .036, f + .008, .021, .015, .75 if sex == 'f' else .55) + g(0, nose[1], nose[2], .011, .010, .6) + g(0, e - .098, f + .018, .012, .008, .25)
    ear = np.clip((x - .066) / .008, 0, 1) * np.clip(1 - abs(q[:, 1] - e + .008) / .04, 0, 1); return np.clip(out + ear * .16, 0, 1)


def lids(p, n, lash, eyes, step=.012):
    """Per skin point: distance to the upper and to the lower lid edge (1 = step or more), wet rim (1), place along the eye (0 inner, 1 outer)."""
    out = np.tile([1., 1, 0, 0], (len(p), 1)); half = len(lash) // 2; cols = half // 6
    for i, side in enumerate((1, -1)):
        q = lash[i * half:(i + 1) * half]; up, low = q[:cols], q[3 * cols:4 * cols]; k = np.where((p[:, 0] * side > 0) & (np.linalg.norm(p - eyes[i], axis=1) < .06))[0]; flat = np.array([1, 1, .5]); dense = lambda a: np.stack([np.interp(np.linspace(0, 1, 200), np.linspace(0, 1, cols), a[:, j]) for j in range(3)], 1)
        a, b = dense(up), dense(low); du, dl = np.linalg.norm((p[k, None] - a[None]) * flat, axis=2).min(1), np.linalg.norm((p[k, None] - b[None]) * flat, axis=2).min(1); x = p[k, 0] * side; lo, hi = abs(up[0, 0]), abs(up[-1, 0])
        c = eyes[i] + [0, 0, .004]; r = p[k] - c; back = (n[k] * r).sum(1) / np.maximum(np.linalg.norm(r, axis=1), 1e-9) < .35
        s = np.argsort(abs(a[:, 0])); under = ((np.interp(x, abs(a[s, 0]), a[s, 1]) - p[k, 1]) / .003).clip(0, 1)          # below the corner the fold of the upper lid ends
        out[k] = np.c_[np.minimum(du / step + under, .98), (dl / step).clip(0, 1), back * (np.minimum(du, dl) < .0024), ((x - lo) / (hi - lo)).clip(0, 1)]
    return out


# ---- textures
def lin(a): return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def srgb(a): a = a.clip(0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def soft(a, s, mask):
    """Blur that ignores what the mask leaves out."""
    from scipy.ndimage import gaussian_filter as g
    w = g(mask, s) + 1e-4; return np.dstack([g(a[..., i] * mask, s) / w for i in range(a.shape[2])]) if a.ndim == 3 else g(a * mask, s) / w


HEAD = (1310, 700, 738, 760)               # x, y, width, height of the face in the skin texture (2048 a side)
MEAN = (.475, .300, .205)                  # linear colour every skin is brought to; people are tinted from there


def skins(young, old, out, sex):
    """Skin without the light that was painted into it. Alpha marks the lips (128 full, 255 none). The old face is a crop of its own."""
    from PIL import Image
    from scipy.ndimage import gaussian_filter as g
    def flat(path, lids):
        a = lin(np.asarray(Image.open(path).convert('RGB')) / 255.); y = a @ [.3, .6, .1]; base = g(y, 45); odd = np.clip(1.6 - abs(np.log(y / base)) * 5, .02, 1)
        red = (a[..., 0] - a[..., 1]) / a[..., 0]; lip = np.zeros(y.shape); q = red[955:1135, 1810:1925]; ref = np.median(red[700:1400, 1700:1840]); r0 = np.percentile(q, 95)
        lip[955:1135, 1810:1925] = np.clip((q - ref - .30 * (r0 - ref)) / (.35 * (r0 - ref)), 0, 1); lip = g(lip, 1.6)
        m = odd * (1 - lip) + .001; low = soft(a, 34, m); wide = soft(a, 120, m); even = .88; b = a * (np.array(MEAN) / low) ** even * (np.array(MEAN) / wide) ** (1 - even)
        near = soft(b, 11, m); tint = near / (near @ [.3, .6, .1])[..., None]; b = b * (np.array(MEAN) / (np.array(MEAN) @ [.3, .6, .1]) / tint) ** .65          # painted redness of nose and cheeks: the game adds its own
        b = np.where(b > MEAN, MEAN + (b - MEAN) * .35, b)                    # painted highlights go, dark detail stays
        k = np.zeros(y.shape); k[:, :1560] = 1; k[:905, :1680] = 1; k[1185:, :1680] = 1; k[:, :1300] = 0; k = (g(k, 22) * .7)[..., None]       # cropped hair painted on the skull: the game draws the hair
        for cy in (977, 1118): k = np.maximum(k, lids * np.exp(-(((np.arange(2048)[:, None] - cy) / 52.) ** 2 + ((np.arange(2048) - 1712) / 34.) ** 2) ** 2)[..., None])          # painted lashes and shadow on the lids
        return b * (1 - k) + k * np.array(MEAN) * (b / MEAN) ** .3, lip
    a, lip = flat(young, .8); b, lip2 = flat(old, .45)
    a = a * (1 - lip[..., None]) + lip[..., None] * a ** .5 * np.array([.44, .165, .15]) ** .5
    rgba = np.dstack([srgb(a), 1 - lip * .5]); Image.fromarray((rgba * 255).round().astype('u1'), 'RGBA').save(f'{out}/skin-{sex}.webp', quality=86, method=5)
    x, y, w, h = HEAD; c = b[y:y + h, x:x + w]; l = lip2[y:y + h, x:x + w, None]; c = c * (1 - l) + l * a[y:y + h, x:x + w] * .5 + l * c * .5
    Image.fromarray((srgb(c) * 255).round().astype('u1')).save(f'{out}/skin-{sex}-old.webp', quality=82, method=5)


def eye(path, out, size=512, limbus=.44):
    """One eye seen from the front, 27 mm wide. Alpha marks the iris, whose lightness the game colours."""
    from PIL import Image
    im = Image.open(path).convert('RGB'); c = np.array([227, 420 - 325]) * 3.2; r = 294 * .402 / limbus
    cut = lambda r: np.asarray(im.crop([int(round(v)) for v in (c[0] - r, c[1] - r, c[0] + r, c[1] + r)]).resize((size, size), 3)) / 255.; p, i = cut(r), cut(r * .93); y, x = (np.mgrid[0:size, 0:size] + .5) / size * 2 - 1; d = np.hypot(x, y) / limbus
    k = 1 - np.clip((d - .97) / .05, 0, 1); l = i @ [.45, .45, .1]; l = (l / np.median(l[(d > .5) & (d < .8)]) * .5).clip(0, 1); white = p * .55 + p.mean(2, keepdims=True) * .45
    a = white * (1 - k[..., None]) + (l * k)[..., None]; Image.fromarray((np.dstack([a, 1 - .5 * k]).clip(0, 1) * 255).astype('u1'), 'RGBA').save(out, quality=90, method=5)


# brow styles: thickness inner / middle / outer (share of the sheet), arch, tail drop, length, hairs, disorder, softness
BROWS = {'straight': (.30, .33, .20, .02, .10, .86, 420, .10, .55), 'soft': (.27, .32, .17, .09, .16, .90, 400, .10, .5), 'arched': (.25, .29, .13, .17, .20, .92, 420, .08, .5), 'thin': (.17, .19, .10, .10, .15, .90, 260, .08, .4), 'natural': (.29, .35, .20, .07, .15, .84, 300, .20, .32),
         'full': (.36, .43, .24, .05, .14, .92, 640, .14, .55), 'bold': (.40, .46, .27, .10, .17, .95, 760, .12, .6), 'sparse': (.28, .32, .17, .08, .16, .78, 170, .24, .22), 'bushy': (.42, .50, .32, .07, .20, .94, 520, .34, .35), 'low': (.34, .38, .22, -.03, .10, .90, 520, .14, .5)}


def hairs(out, side=1024):
    """Brows (two styles a row) and lashes drawn hair by hair. Green: hairs. Red: the shadow and powder between them."""
    from PIL import Image, ImageDraw
    from scipy.ndimage import gaussian_filter as g
    R = np.random.default_rng(3); k = 3; W, H = side // 2, 180; sheet = np.zeros((side, side, 3))
    def stroke(d, p, w, shade):
        n = len(p) - 1
        for i in range(n): d.line([tuple(p[i]), tuple(p[i + 1])], fill=shade, width=max(1, round(w * (1 - (i / n) ** 1.6 * .8))))
    for j, (t0, t1, t2, arch, drop, long, count, mess, powder) in enumerate(BROWS.values()):
        im = Image.new('L', (W * k, H * k)); d = ImageDraw.Draw(im); s = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
        mid = lambda u: .55 - arch * np.sin(np.pi * np.clip(u / 1.15, 0, 1) ** 1.25) + drop * np.clip((u - .55) / .45, 0, 1) ** 1.7; thick = lambda u: np.interp(u, [0, .12, .5, .75, 1], [t0 * .75, t0, t1, t2 * 1.15, t2 * .25]) / 2
        x = lambda u: (.05 + .9 * long * u) * W * k; y = lambda u, v: (mid(u) + v * thick(u)) * H * k
        for _ in range(count):
            u = max(R.random() ** .92, abs(R.normal(0, .05))); v = np.clip(R.normal(0, .55), -1, 1); a = np.radians(np.interp(u, [0, .1, .35, 1], [66, 46, 22, 3]) - v * -16 * s(.1, .5, u) - drop * 60 * s(.6, 1, u) + R.normal(0, 60 * mess)); L = R.uniform(.7, 1.15) * W * k * np.interp(u, [0, .2, .8, 1], [.075, .115, .10, .06]); q = np.array([x(u), y(u, v)]) - np.array([np.cos(a), -np.sin(a)]) * L * .5; bend = R.normal(-.5, .4) * .09; p = [q]
            for _ in range(8): q = q + np.array([np.cos(a), -np.sin(a)]) * L / 8; a += bend * (1 if v > 0 else -.6) - .03; p.append(q)
            stroke(d, p, R.uniform(2.2, 4.0), int(R.uniform(110, 230)))
        h = np.asarray(im.resize((W, H), 3)) / 255.; uu, vv = np.meshgrid((np.arange(W) / W - .05) / (.9 * long), np.arange(H) / H); body = np.exp(-np.clip(abs(vv - mid(uu)) / np.maximum(thick(uu), .02), 0, 9) ** 2.6 * .8) * s(-.04, .16, uu) * (1 - s(.86, 1.03, uu))
        o = np.s_[j // 2 * H:(j // 2 + 1) * H, j % 2 * W:(j % 2 + 1) * W]; edge = np.minimum(1, np.minimum(np.arange(H), np.arange(H)[::-1])[:, None] / 6.); sheet[o][..., 1] = h * edge * (.35 + .65 * s(.0, .16, uu)); sheet[o][..., 0] = g(body, 4) * powder * edge
    for (y0, y1), n, reach in (((900, 980), 78, .95), ((984, 1024), 48, .8)):
        im = Image.new('L', (side * k, (y1 - y0) * k)); d = ImageDraw.Draw(im); hh = (y1 - y0) * k
        for i in range(n):
            u = (i + R.uniform(-.3, .3) + .5) / n; tuft = np.round(u * n / 4.) * 4. / n; L = R.uniform(.62, 1) * reach * np.interp(u, [0, .3, .82, 1], [.55, .80, 1, .85]); lean = R.normal(.0, .006) + (tuft - u) * .75 + (u - .30) * .075          # tufts, fanned out and longest towards the outer corner
            p = [((u + lean * w ** 1.4) * side * k, hh * (1 - L * w)) for w in np.linspace(0, 1, 9)]; stroke(d, p, R.uniform(8, 12) if n > 60 else R.uniform(5, 8), int(R.uniform(200, 255)))
        q = np.asarray(im.resize((side, y1 - y0), 3)) / 255.; q[:3] = 0; sheet[y0:y1, :, 1] = q
        if n > 60: sheet[y1 - 12:y1, :, 0] = np.linspace(0, 1, 12)[:, None] ** 1.5 * .9          # the dark line where the lashes grow
    sheet[..., 2] = sheet[..., 1]; Image.fromarray((sheet.clip(0, 1) * 255).astype('u1')).save(f'{out}/hairline.webp', quality=88, method=5)

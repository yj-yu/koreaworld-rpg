"""Where cloth folds on a person who stands, walks and sits: at the inside of the elbow, under the arm, above a tight hem, from
the crotch, behind the knee and over the shoe. Each fold is a line on the flat pattern with a round ridge and a sharper hollow
beside it, so it stays with the cloth. A number drawn from the piece's name keeps left and right from being mirror images."""
import zlib
import numpy as np
import sew


def ridge(p, line, wide, high, ends=(.25, .45)):
    """Height at points p of one fold along a curved line. wide: half its width in metres. ends: how long it fades in and out."""
    c = sew.curve(line, 26); a, d = c[:-1], np.diff(c, axis=0); l = np.maximum((d ** 2).sum(1), 1e-12); q = p[:, None] - a[None]; t = np.clip((q * d).sum(2) / l, 0, 1); r = q - t[..., None] * d; n = (r ** 2).sum(2); i = n.argmin(1); k = np.arange(len(p))
    u = d[i] / np.sqrt(l[i])[:, None]; s = r[k, i, 0] * u[:, 1] - r[k, i, 1] * u[:, 0]; o = np.abs((q[k, i] * u).sum(1) - t[k, i] * np.sqrt(l[i])); at = (i + t[k, i]) / len(a); w = wide * (.65 + .7 * at)
    f = np.clip(at / ends[0], 0, 1) * np.clip((1 - at) / ends[1], 0, 1); f = f * f * (3 - 2 * f); x = s / w
    return high * f * (np.exp(-x * x) - .75 * np.exp(-((x - 1.35) / .62) ** 2) - .25 * np.exp(-((x + 1.7) / .9) ** 2)) * np.exp(-(o / w) ** 2)


def sleeve(P, R, much):
    """x > 0 is the front of the sleeve; its seam runs under the arm, the inside of the elbow looks forwards and inwards."""
    b, c = P['bicepsRight'], P['wristRight']; w = b[0]; top = P['tip'][1]; elbow = np.interp(.46, [0, 1], [top, c[1]]); out = []
    for i, a in enumerate((-.95, -.45, .0, .42, .85)):                        # a fan from the inside of the elbow around to its back
        r = R.uniform(.8, 1.2, 3); x = w * .52; out.append(([(x + .01, elbow + a * .022), (w * .05 * r[1], elbow + a * .055 * r[0] + .006), (-w * .55, elbow + a * .075 * r[2] + .012)], .0075 * r[0], 3.2 * r[1] * (1 - .25 * abs(a))))
        out.append(([(-w * .92, elbow + a * .03 + .006), (-w * .7, elbow + a * .05), (-w * .35, elbow + a * .07 + .01)], .007, 1.8 * r[2]))
    for i in range(4):                                                        # rings of spare length above the cuff, each going only part of the way round
        y = c[1] + .025 + i * .030 + R.uniform(-.006, .006); x = R.uniform(-.5, .2) * w; out.append(([(x - w * .45, y - .008), (x, y + R.uniform(-.004, .010)), (x + w * .5, y + .010)], .0075, 2.2 * R.uniform(.6, 1.1) * (1 - i * .16)))
    for g in (1, -1):                                                         # pulled from under the arm towards the shoulder
        for a, l in ((.35, .055), (.75, .075), (1.15, .070)): out.append(([(g * w * .93, b[1] - .004), (g * (w * .93 - l * np.cos(a) * .6), b[1] + l * np.sin(a) * .55), (g * (w * .9 - l * np.cos(a) * 1.25), b[1] + l * np.sin(a) * 1.2)], .0065, 2.4 * R.uniform(.7, 1.1), (.1, .7)))
    return [(l, w_, h * much, *e) for l, w_, h, *e in out]


def body(P, R, much, front):
    """Half of a front or back: hem and armhole are corners on the side seam."""
    a, h = P['armhole'], P['hem']; g = np.sign(a[0]); tall = a[1] - h[1]; out = []
    for ang, l in ((-.25, .085), (-.75, .10), (-1.2, .09)) if front else ((-.15, .10), (-.6, .12), (-1.05, .11)):          # from the armpit across the chest or the shoulder blade
        d = np.array([-g * np.cos(ang), np.sin(ang)]); n = np.array([0, .012]); out.append(([a - d * -.004, a + d * l * .5 + n, a + d * l * 1.1], .0085, 2.3 * R.uniform(.7, 1.15), (.1, .7)))
    for i in range(4):                                                        # cloth that rests on the hem, more at the side
        y = h[1] + .016 + i * min(.028, tall * .10) + R.uniform(-.004, .004); x = abs(h[0]) * R.uniform(.25, .55); out.append(([(g * abs(h[0]) * 1.0, y + .004), (g * (abs(h[0]) + x) / 2, y + .010 * R.uniform(-.4, 1)), (g * x, y + R.uniform(-.004, .012))], .0085, 2.2 * R.uniform(.6, 1.1) * (1 - i * .17), (.12, .6)))
    return [(l, w, k * much, *e) for l, w, k, *e in out]


def leg(P, R, much, front):
    """Half of a pair of trousers."""
    f, o, i, w = P['fork'], P['floorOut'], P['floorIn'], P['styleWaistOut']; g = np.sign(o[0] - i[0]); knee = np.interp(.56, [0, 1], [i[1], f[1]]); wide = abs(o[0] - i[0]); mid = (o[0] + i[0]) / 2; out = []
    for a, l in ((.35, .11), (.75, .13), (1.1, .10)) if front else ((-.25, .12), (.05, .15), (.35, .15)):          # whiskers from the crotch, smile lines under the seat
        d = np.array([g * np.cos(a), np.sin(a)]); out.append(([f + d * .006, f + d * l * .5 + [0, -.008], f + d * l * 1.1 + [0, -.004]], .0085, 2.5 * R.uniform(.75, 1.15), (.08, .65)))
    for k in range(3 if front else 6):                                       # the knee: short folds in front, deep ones behind
        y = knee + (k - (1 if front else 2.5)) * .026 + R.uniform(-.005, .005); s = 1 if R.random() < .5 else -1; a = 1.6 if front else 3.
        out.append(([(mid - s * wide * .47, y - .010), (mid - s * wide * .05, y + R.uniform(0, .012)), (mid + s * wide * .32, y + .016)], .0085, a * R.uniform(.6, 1.1), (.15, .6)))
    for k in range(3 if front else 2):                                       # the hem stands on the shoe
        y = i[1] + .038 + k * .030; s = 1 if k % 2 else -1; out.append(([(mid - s * wide * .45, y - .006), (mid, y + .010 * R.uniform(.4, 1.2)), (mid + s * wide * .42, y - .004)], .0095, (3.2 - k * .7) * R.uniform(.8, 1.1), (.2, .45)))
    return [(l, w_, k * much, *e) for l, w_, k, *e in out]


def height(name, panel, flat, seed, much):
    """Folds of one panel in millimetres, at points of its flat pattern. much: {'arm', 'body', 'leg'}: strength of each kind."""
    R = np.random.default_rng(zlib.crc32(f'{seed} {name}'.encode())); P = {}
    for k, ids in panel.edge.items(): a, b = k.split('>'); P[a], P[b] = panel.p[ids[0]], panel.p[ids[-1]]
    m = much if isinstance(much, dict) else dict(arm=much, body=much, leg=much); sets = []
    if name.startswith('sleeve') and 'tip' in P: sets = sleeve(P, R, m.get('arm', 1))
    elif name.startswith(('front', 'back')) and 'armhole' in P:
        sets = body(P, R, m.get('body', 1), name.startswith('front'))
        if "armhole'" in P: sets += body({'armhole': P["armhole'"], 'hem': P["hem'"]}, R, m.get('body', 1), name.startswith('front'))
    elif 'fork' in P and 'floorIn' in P: sets = leg(P, R, m.get('leg', 1), name.startswith('F'))
    h = np.zeros(len(flat))
    for line, w, k, *e in sets: h += ridge(flat, np.array(line), w, k, *(e or [(.25, .45)]))
    return h

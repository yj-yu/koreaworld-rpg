"""The picture sheet of Tongin Market: boards in real sign faces, round signs, folk paintings, notices. python3 art.py OUT.png OUT.json
Faces (SIL OFL 1.1) come from the @fontsource packages, unpacked below FONTS. Everything here is drawn by this script; nothing is taken from a photograph."""
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
sys.path.insert(0, os.path.dirname(__file__)); from layout import *; from faces import Face; from signs import SIGNS, WAYS, UNDER, ROUND, make
W = 2048; random.seed(5); np.random.seed(5)
FACE = {'gothic': ('gothic-a1', 800, .92), 'black': ('black-han-sans', 400, 1), 'brush': ('yeon-sung', 400, 1.06), 'brushfat': ('bagel-fat-one', 400, 1), 'pen': ('nanum-pen-script', 400, 1.25), 'serif': ('song-myung', 400, 1),
        'myeongjo': ('hahmlet', 800, .95), 'round': ('jua', 400, 1), 'logo': ('east-sea-dokdo', 400, 1.35), 'plain': ('gothic-a1', 600, .9), 'square': ('do-hyeon', 400, 1), 'cute': ('gaegu', 700, 1.1), 'dry': ('nanum-brush-script', 400, 1.3), 'clerk': ('song-myung', 400, 1)}
faces = {k: Face(n, w) for k, (n, w, _) in FACE.items()}
S = 3          # drawn three times as large, then brought down
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mask(text, face, size, gap=0, wob=0):
    """Letters as a grey picture, cut to their ink. gap: between letters, wob: how unevenly a hand would set them"""
    f, k = faces[face], FACE[face][2]; size = int(size * k); x = size; im = Image.new('L', (int(size * (len(text) + 3) * 1.25 + gap * len(text)), size * 3)); d = ImageDraw.Draw(im)
    for c in text:
        if c == ' ': x += size * .34 + gap; continue
        q = (f if ord(c) in f.part else faces['plain']).at(c, size); d.text((x, size + (random.uniform(-wob, wob) * size if wob else 0)), c, 255, q); x += q.getlength(c) * (.98 if face != 'pen' else .9) + gap
    return im.crop(im.getbbox())
def fit(text, face, w, h, spread=1.0, wob=0):
    m = mask(text, face, h * 1.18, 0, wob); n = len(text.replace(' ', '')) - 1
    if spread > 1 and n > 0 and m.width < w * .7: m = mask(text, face, h * 1.18, min((w * .84 - m.width) / n, h * .55) * (spread - 1), wob)
    k = min(w / m.width, h / m.height); return m.resize((max(1, int(m.width * k)), max(1, int(m.height * k))), Image.LANCZOS)
def put(im, m, x, y, ink, a=1.0): im.paste(Image.new('RGB', m.size, ink), (int(x), int(y)), m.point(lambda v: int(v * a)) if a < 1 else m)
def grow(m, r):
    b = Image.new('L', (m.width + 2 * r + 2, m.height + 2 * r + 2)); b.paste(m, (r + 1, r + 1)); return b.filter(ImageFilter.MaxFilter(2 * (r // 2) + 1)).filter(ImageFilter.GaussianBlur(r * .3)).point(lambda v: min(255, v * 2))
def age(im, dirt=.10, seed=0):
    """years: soft stains, runs from the upper edge, a paler middle"""
    r = np.random.RandomState(seed); a = np.asarray(im).astype(float); h, w = a.shape[:2]
    n = np.asarray(Image.fromarray((r.rand(max(2, h // 40), max(2, w // 40)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)) / 255.
    s = np.zeros((h, w))
    for _ in range(max(1, int(w / 170))):          # single drips from the upper edge, not a pattern of stripes
        x, q, l = r.randint(0, w), r.randint(2, 6), int(h * r.uniform(.12, .5)); s[:l, x:x + q] = np.linspace(1, 0, l)[:, None] * r.uniform(.3, .9)
    s = np.asarray(Image.fromarray((s * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2))) / 255.; s = s + np.linspace(1, 0, h)[:, None] ** 12 * .5 + np.linspace(0, 1, h)[:, None] ** 14 * .7
    g = np.asarray(Image.fromarray((r.rand(h, w) * 255).astype('uint8'))) / 255.
    k = 1 - dirt * (.34 * n + 1.1 * s) - .02 * g; m = a.mean(axis=2, keepdims=True); a = a * (1 - dirt * .7) + m * dirt * .7
    return Image.fromarray(np.clip(a * k[..., None] + np.array([6, 5, 2]) * dirt * 4 * n[..., None], 0, 255).astype('uint8'))

def upright(text, ground, ink, w=72, h=288):
    im = Image.new('RGB', (w * S, h * S), rgb(ground)); d = ImageDraw.Draw(im); t = text.replace(' ', '') if len(text) < 6 else text.split()[0] + text.split()[-1] if ' ' in text else text; n = len(t); q = (h * S - w * S * .3) / n
    d.rectangle([S * 2, S * 2, w * S - S * 3, h * S - S * 3], outline=rgb(ink), width=S)
    for k, c in enumerate(t): m = fit(c, 'black' if n < 5 else 'brushfat', w * S * .78, q * .86); put(im, m, (w * S - m.width) / 2, w * S * .15 + q * (k + .5) - m.height / 2, rgb(ink))
    return age(im, .08, n).resize((w, h), Image.LANCZOS)

# ---- folk paintings on hemp cloth, as they hang under the roof: a tiger under a pine with a magpie, a leopard, cranes, a carp. Our own brush.
def cloth(w, h, seed, kind):
    w2, h2 = w * 3, h * 3; r = np.random.RandomState(seed); base = np.array([[186, 166, 112], [178, 158, 116], [192, 176, 130], [170, 148, 98], [182, 160, 104]][seed % 5], float); a = np.ones((h2, w2, 3)) * base
    def blob(k): return np.asarray(Image.fromarray((r.rand(max(2, h2 // k), max(2, w2 // k)) * 255).astype('uint8')).resize((w2, h2), Image.BICUBIC)) / 255. - .5
    a *= (1 + .22 * blob(90) + .12 * blob(24) + .05 * blob(5))[..., None]; a[::3] *= .965; a[:, ::3] *= .965
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); ink = Image.new('RGBA', (w2, h2)); d = ImageDraw.Draw(ink); q = random.Random(seed); u = h2 / 100
    X = lambda x, y: (w2 / 2 + (x - 50 * w2 / h2 * 0) * u, y * u)          # x from the middle, y from above, in hundredths of the height
    def stroke(pts, w0, w1, col, n=26):
        P = np.array(pts, float); t = np.linspace(0, 1, n); m = len(P) - 1; C = sum(np.outer(math.comb(m, k) * t ** k * (1 - t) ** (m - k), P[k]) for k in range(m + 1))
        for k in range(n): x, y = X(*C[k]); z = (w0 + (w1 - w0) * t[k]) * (.6 + .4 * math.sin(math.pi * min(1, t[k] * 1.1))) * u * q.uniform(.86, 1.1); d.ellipse([x - z, y - z, x + z, y + z], fill=col)
    BLACK, GOLD, PALE, RUST, WHITE = (32, 27, 22, 235), (172, 116, 38, 205), (214, 190, 132, 215), (138, 62, 30, 215), (232, 222, 190, 230)
    if kind in ('tiger', 'leopard', 'tiger2'):
        f = -1 if kind == 'tiger2' else 1; T = lambda P: [(f * x, y) for x, y in P]
        for P, a0, b0 in [([(-40, 62), (-20, 40), (8, 42), (30, 60)], 15, 17), ([(-44, 66), (-46, 78), (-42, 90)], 7, 4.5), ([(-28, 68), (-30, 80), (-26, 91)], 6.5, 4.5), ([(20, 66), (22, 80), (18, 91)], 7, 5), ([(33, 66), (37, 78), (36, 91)], 7, 5)]: stroke(T(P), a0, b0, GOLD, 40)
        stroke(T([(-52, 60), (-74, 66), (-78, 34), (-58, 22), (-50, 34)]), 3.2, 2.2, GOLD, 44); stroke(T([(-30, 72), (0, 76), (24, 74)]), 5, 5, PALE, 30)
        x, y = X(f * 42, 40); R = 17 * u; d.ellipse([x - R * 1.06, y - R, x + R * 1.06, y + R], fill=GOLD)
        for e in (-1, 1): d.ellipse([x + e * R * .85 - R * .3, y - R * 1.05, x + e * R * .85 + R * .3, y - R * .5], fill=GOLD); d.ellipse([x + e * R * .85 - R * .15, y - R * .95, x + e * R * .85 + R * .15, y - R * .62], fill=BLACK)
        d.ellipse([x - R * .62, y + R * .1, x + R * .62, y + R * .95], fill=WHITE)
        for e in (-1, 1):
            d.ellipse([x + e * R * .42 - R * .27, y - R * .34, x + e * R * .42 + R * .27, y + R * .16], fill=WHITE, outline=BLACK, width=int(u)); d.ellipse([x + e * R * .42 - R * .11, y - R * .2, x + e * R * .42 + R * .13, y + R * .05], fill=BLACK)
            for k in range(3): d.line([x + e * R * .5, y + R * (.45 + k * .13), x + e * R * 1.35, y + R * (.3 + k * .24)], fill=BLACK, width=max(1, int(u * .35)))
        d.polygon([(x - R * .16, y + R * .18), (x + R * .16, y + R * .18), (x, y + R * .42)], fill=RUST); d.arc([x - R * .36, y + R * .3, x, y + R * .72], 10, 170, fill=BLACK, width=int(u)); d.arc([x, y + R * .3, x + R * .36, y + R * .72], 10, 170, fill=BLACK, width=int(u))
        if kind == 'leopard':
            for _ in range(90):
                t = q.random(); px, py = -44 + t * 78, 62 - math.sin(t * 3.1) * 14 + q.uniform(-11, 12); a0, b0 = X(f * px, py); z = u * q.uniform(1.5, 2.5); d.ellipse([a0 - z, b0 - z, a0 + z, b0 + z], outline=BLACK, width=int(u * .75))
        else:
            for k in range(15): t = k / 14; px = -48 + t * 78; py = 62 - math.sin(t * 3.1) * 15; stroke(T([(px, py - 13), (px + 4, py - 4), (px - 1, py + 6), (px + 3, py + 13 * q.uniform(.4, 1))]), 1.5, .5, BLACK, 18)
            for P in ((-44, 76), (-29, 78), (21, 76), (35, 76)):
                for k in range(3): stroke(T([(P[0] - 5, P[1] + k * 5), (P[0], P[1] + 1.6 + k * 5), (P[0] + 5, P[1] + k * 5)]), 1, .5, BLACK, 10)
            for k in range(6): t = k / 5; stroke(T([(-60 - 12 * math.sin(t * 3), 62 - t * 36), (-56 - 14 * math.sin(t * 3), 60 - t * 36)]), 1.3, 1, BLACK, 6)
        for k in (-1, 0, 1): stroke([(f * 42 + k * 5, 25), (f * 42 + k * 3, 31)], 1.2, .5, BLACK, 8)
    elif kind == 'crane':
        for cx, f in ((-34, 1), (30, -1)):
            for P, a0, b0, c in [([(cx, 52), (cx + f * 12, 44), (cx + f * 24, 52)], 9, 5, WHITE), ([(cx + f * 22, 46), (cx + f * 34, 38), (cx + f * 26, 24), (cx + f * 38, 18)], 2.4, 1.7, WHITE), ([(cx - f * 4, 52), (cx - f * 16, 60), (cx - f * 22, 70)], 5, 1.5, BLACK), ([(cx + f * 38, 18), (cx + f * 49, 20)], 1.1, .3, BLACK), ([(cx + f * 6, 60), (cx + f * 4, 76), (cx + f * 8, 90)], .8, .7, BLACK), ([(cx + f * 12, 60), (cx + f * 14, 74), (cx + f * 10, 90)], .8, .7, BLACK)]: stroke(P, a0, b0, c, 30)
            x, y = X(cx + f * 37, 15.6); d.ellipse([x - 2.2 * u, y - 1.4 * u, x + 2.2 * u, y + 1.4 * u], fill=(164, 44, 30, 235))
    elif kind == 'carp':
        for cx, cy, f in ((-26, 40, 1), (34, 64, -1)):
            stroke([(cx - 30, cy), (cx - 8, cy - 10), (cx + 12, cy), (cx + 28, cy + 2)], 4, 7.5, RUST if f > 0 else (70, 66, 58, 220), 40); stroke([(cx - 30, cy), (cx - 40, cy - 10)], 4, 1, RUST, 12); stroke([(cx - 30, cy), (cx - 41, cy + 8)], 4, 1, RUST, 12)
            for i in range(10):
                for j in range(3): x, y = X(cx - 22 + i * 4.6, cy - 6 + j * 4 + (i % 2) * 2); d.arc([x - 2.4 * u, y - 2.4 * u, x + 2.4 * u, y + 2.4 * u], 60, 300, fill=BLACK, width=max(1, int(u * .4)))
            x, y = X(cx + 27, cy - 1); d.ellipse([x - 1.8 * u, y - 1.8 * u, x + 1.8 * u, y + 1.8 * u], fill=WHITE, outline=BLACK, width=int(u * .5))
        for k in range(7): stroke([(-90 + k * 26, 86), (-80 + k * 26, 80), (-70 + k * 26, 88)], .9, .5, (60, 84, 92, 200), 14)
    if kind in ('tiger', 'tiger2', 'leopard', 'crane'):          # pine: trunk, branches, needles in fans
        e = -1 if kind == 'tiger' else 1
        stroke([(e * 86, 100), (e * 68, 60), (e * 88, 30), (e * 58, 6)], 5, 2.6, (74, 48, 30, 215), 50); stroke([(e * 78, 38), (e * 50, 22), (e * 24, 20)], 2.6, 1, (74, 48, 30, 215), 30)
        for x, y in ((58, 8), (40, 18), (24, 18), (76, 22), (88, 14), (62, 30)):
            x0, y0 = X(e * x, y)
            for k in range(26): t = math.pi + k / 25 * math.pi; z = u * q.uniform(8, 11); d.line([x0, y0, x0 + math.cos(t) * z * 1.2, y0 + math.sin(t) * z * .8 + u], fill=(42, 66, 40, 215), width=max(1, int(u * .5)))
    ink = ink.filter(ImageFilter.GaussianBlur(.7)); al = np.asarray(ink.getchannel('A')).astype(float) * (.82 + .3 * blob(4)); ink.putalpha(Image.fromarray(np.clip(al, 0, 255).astype('uint8'))); im.paste(ink, (0, 0), ink)
    return im.resize((w, h), Image.LANCZOS)
def striped(w, h):
    a = np.zeros((h, w, 3)); C = [(176, 58, 52), (222, 206, 160), (62, 110, 90), (214, 150, 60), (226, 214, 180), (70, 92, 140), (222, 206, 160), (150, 60, 90)]; k = 0; x = 0; r = np.random.RandomState(3)
    while x < h: q = r.randint(4, 11); a[x:x + q] = C[k % len(C)]; x += q; k += 1
    return age(Image.fromarray(a.astype('uint8')), .22, 4)

# ---- the two gates: TONGIN MARKET in white brush letters, the second one set higher, on the dark fins. Drawn as a mask in grey for cut-out letters.
def gate(w, h):
    im = Image.new('RGB', (w * S, h * S), (0, 0, 0)); x = 0; q = h * S * .56
    ms = [mask(c, 'logo', q) for c in '통인시장']; tot = sum(m.width for m in ms) + q * .06 * 3; k = min(1, w * S * .94 / tot); x = (w * S - tot * k) / 2
    for m, up in zip(ms, (.1, -.12, .06, .06)): m = m.resize((int(m.width * k), int(m.height * k)), Image.LANCZOS); m = m.filter(ImageFilter.MaxFilter(5)); put(im, m, x, h * S * (.5 + up) - m.height / 2, (255, 255, 255)); x += m.width + q * .06 * k
    return im.resize((w, h), Image.LANCZOS)
def banner(w, h, text, small, ground, ink):
    im = Image.new('RGB', (w * S, h * S), rgb(ground)); d = ImageDraw.Draw(im); r = random.Random(4)
    for _ in range(26): x, y, z = r.random() * w * S, r.random() * h * S, r.random() * h * S * .3; d.ellipse([x - z, y - z, x + z, y + z], fill=tuple(int(a * .86 + b * .14) for a, b in zip(rgb(ground), rgb(r.choice(['#ffffff', '#e8a0a8', '#f0c040', '#9ab8e0'])))))
    m = fit(text, 'round', w * S * .72, h * S * .46); e = grow(m, 7); put(im, e, (w * S - m.width) / 2 - 8, h * S * .6 - m.height / 2 - 8, (255, 255, 255)); put(im, m, (w * S - m.width) / 2, h * S * .6 - m.height / 2, rgb(ink)); q = fit(small, 'plain', w * S * .6, h * S * .15); put(im, q, (w * S - q.width) / 2, h * S * .1, rgb(ink))
    return age(im, .1, 9).resize((w, h), Image.LANCZOS)
def note(w, h, lines, ground, ink, face='plain', head=None):
    im = Image.new('RGB', (w * S, h * S), rgb(ground)); d = ImageDraw.Draw(im); y = h * S * .06
    if head: d.rectangle([0, 0, w * S, h * S * .24], fill=rgb(head[1])); m = fit(head[0], 'black', w * S * .86, h * S * .16); put(im, m, (w * S - m.width) / 2, h * S * .12 - m.height / 2, rgb(head[2])); y = h * S * .3
    q = (h * S * .96 - y) / len(lines)
    for t in lines: m = fit(t, face, w * S * .86, q * .7); put(im, m, (w * S - m.width) / 2, y + q / 2 - m.height / 2, rgb(ink)); y += q
    return age(im, .1, len(lines)).resize((w, h), Image.LANCZOS)
def photos(w, h, names):          # a strip of food photographs over an opening: our own rendered goods
    im = Image.new('RGB', (w * 2, h * 2), (236, 230, 214)); q = w * 2 / len(names)
    for i, n in enumerate(names): c = cells[n]; c = c.crop((20, 20, c.width - 20, c.height - 20)).resize((int(q) - 6, int((q - 6) * .8))); im.paste(c.crop((0, 0, c.width, min(c.height, h * 2 - 8))), (int(i * q) + 3, 4))
    return age(im, .16, len(names)).resize((w, h), Image.LANCZOS)
def poster(w, h, name, text, ground, ink, price):
    im = Image.new('RGB', (w * S, h * S), rgb(ground)); c = cells[name].resize((int(w * S * .88), int(h * S * .54))); im.paste(c, (int(w * S * .06), int(h * S * .27))); m = fit(text, 'brush' if len(text) < 5 else 'square', w * S * .84, h * S * .18); put(im, m, (w * S - m.width) / 2, h * S * .06, rgb(ink)); m = fit(price, 'gothic', w * S * .6, h * S * .1); put(im, m, w * S * .92 - m.width, h * S * .85, rgb(ink))
    return age(im, .12, len(text)).resize((w, h), Image.LANCZOS)
def noren(w, h, text, ground, ink):          # a short cloth with a word brushed on it
    im = Image.new('RGB', (w * S, h * S), rgb(ground)); n = len(text)
    for k, c in enumerate(text): m = fit(c, 'dry', w * S * .62, h * S * (.38 if n > 1 else .6)); put(im, m.filter(ImageFilter.MaxFilter(3)), (w * S - m.width) / 2, h * S * ((.29 + .43 * k) if n > 1 else .5) - m.height / 2, rgb(ink))
    a = np.asarray(im).astype(float); x = np.linspace(0, 1, w * S)[None, :, None]; a *= .86 + .14 * np.sin(x * 21 + n); return age(Image.fromarray(a.astype('uint8')), .2, n).resize((w, h), Image.LANCZOS)
def tiled(w, h):          # the front of the laver shop: coloured glass panes between brown bars
    im = Image.new('RGB', (w * 2, h * 2), (58, 36, 22)); d = ImageDraw.Draw(im); C = [(226, 176, 40), (232, 222, 170), (206, 88, 30), (232, 214, 140), (70, 140, 150), (150, 160, 40), (226, 176, 40), (236, 228, 190)]; r = random.Random(3); y = 0
    while y < h * 2:
        q = r.choice([44, 62, 80]); x = 0
        while x < w * 2: z = r.choice([54, 80, 110]); d.rectangle([x + 3, y + 3, x + z - 3, y + q - 3], fill=r.choice(C)); x += z
        y += q
    return age(im, .1, 2).resize((w, h), Image.LANCZOS)
def member(w, h):          # the plate of a shop that takes coins
    im = Image.new('RGB', (w * S, h * S), (226, 224, 216)); d = ImageDraw.Draw(im); d.rectangle([w * S * .1, h * S * .1, w * S * .46, h * S * .46], fill=(178, 34, 84)); m = fit('통', 'myeongjo', w * S * .28, h * S * .28); put(im, m, w * S * .28 - m.width / 2, h * S * .28 - m.height / 2, (250, 244, 240))
    m = fit('도시락카페', 'plain', w * S * .4, h * S * .12); put(im, m, w * S * .52, h * S * .16, (40, 40, 40)); m = fit('엽전 받아요', 'plain', w * S * .4, h * S * .1); put(im, m, w * S * .52, h * S * .33, (90, 90, 90)); m = fit('가맹점', 'gothic', w * S * .6, h * S * .24); put(im, m, (w * S - m.width) / 2, h * S * .6, (110, 108, 104))
    return im.resize((w, h), Image.LANCZOS)
def oldmap(w, h):          # the wall of the customer centre: an old map of the streets with notes round it
    w2, h2 = w * 2, h * 2; im = Image.new('RGB', (w2, h2), (148, 120, 74)); a = np.asarray(im).astype(float); r = np.random.RandomState(2); a *= (1 + .5 * (np.asarray(Image.fromarray((r.rand(7, 22) * 255).astype('uint8')).resize((w2, h2), Image.BICUBIC)) / 255. - .5))[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); q = random.Random(2)
    cx, cy = w2 * .3, h2 * .52; d.polygon([(cx + math.cos(t) * w2 * .1 * q.uniform(.85, 1.1), cy + math.sin(t) * h2 * .24 * q.uniform(.85, 1.1)) for t in [k / 12 * 6.28 for k in range(12)]], fill=(206, 190, 138))
    for _ in range(26): x, y = cx + q.uniform(-.08, .08) * w2, cy + q.uniform(-.18, .18) * h2; d.line([x, y, x + q.uniform(-40, 40), y + q.uniform(-40, 40)], fill=(96, 72, 40), width=2)
    for k in range(18): t = k / 18 * 6.28; x, y = cx + math.cos(t) * w2 * .19, cy + math.sin(t) * h2 * .39; d.rounded_rectangle([x - 17, y - 15, x + 17, y + 15], 4, fill=(232, 228, 214)); d.rectangle([x - 12, y - 10, x + 12, y + 2], fill=(120, 116, 104)); d.line([x - 10, y + 8, x + 8, y + 8], fill=(90, 84, 70), width=2)
    d.rounded_rectangle([w2 * .57, h2 * .2, w2 * .96, h2 * .66], 8, fill=(222, 196, 196)); y = h2 * .45; P = [(w2 * (.59 + k * .0125), y + math.sin(k * .8) * 4 + (8 if k > 9 else 0)) for k in range(29)]; d.line(P, fill=(150, 60, 110), width=3)
    for k in range(29):
        for e in (-1, 1): x, y0 = P[k]; d.rectangle([x - 5, y0 + e * h2 * .12 - 8, x + 4, y0 + e * h2 * .12 + 6], fill=q.choice([(150, 140, 130), (120, 110, 110), (170, 150, 120)]))
    m = fit('통인시장 이야기', 'pen', w2 * .2, h2 * .1); put(im, m, w2 * .3 - m.width / 2, h2 * .02, (50, 36, 20)); return im.resize((w, h), Image.LANCZOS)

if __name__ == '__main__':
    T = {}; row, strip, roundel, cells = make((mask, put, grow, rgb, age)); PPM = 82          # points a metre of a board
    for i, s in enumerate(SHOPS):
        if s[3] != 'center': T[f'board{i}'] = row(SIGNS[s[:2]], round((s[1] - s[2]) * PPM / 4) * 4, 84, i * 13 + 5)
    for i, ((side, x), (t, c)) in enumerate(ROUND.items()): T[f'round{side}{x}'] = roundel(t, c)
    for i, u in enumerate(UNDER): T[f'under{i}'] = strip(round(u[2] * 30) * 4, round(u[3] * 30) * 4, *u[4:7], seed=i)
    for i, u in enumerate(UPRIGHTS): T[f'upright{i}'] = upright(*u[2:5])
    for i, k in enumerate(['tiger', 'leopard', 'crane', 'tiger2', 'carp']): T[f'cloth{i}'] = cloth(256, 144, i, k)
    T['cloth5'] = striped(128, 72)
    T['gate'] = gate(384, 160); T['banner-e'] = banner(384, 64, '통인시장에서 만나요', '엽전 도시락 기름떡볶이', '#f0c34a', '#3a2a6a'); T['banner-w'] = banner(384, 64, '통인시장 할인행사', '이번 주 금요일부터 일요일까지', '#d9b8d8', '#6a2a7a')
    T['way-s'] = banner(384, 72, '통인시장을 찾아 주셔서 감사합니다', '경복궁역 방향', '#4aa0c8', '#173a5a'); T['center'] = note(256, 48, ['고객만족센터'], '#8b9096', '#f7f7f4', 'black')
    for i, a in enumerate(ALLEYS): T[f'alley{i}'] = row(WAYS[i], round((a[1] - a[2]) * PPM / 4) * 4, 84, i * 17 + 3)
    for t, L in MENUS.items():
        for i, (m, g, k, fc, hd) in enumerate(L): T[f'menu-{t}{i}'] = note(80, 108, m.split(), g, k, fc, hd)
    P = [('namul-spinach', '시금치나물'), ('kimchi', '배추김치'), ('glass-noodle', '잡채'), ('egg-roll', '계란말이'), ('tteokbokki', '기름떡볶이'), ('smalljeon', '모듬전'), ('bindae', '녹두빈대떡'), ('kimbap', '김밥'), ('ricecake-rolls', '가래떡'), ('dumpling', '손만두'), ('beef', '한우'), ('trotters', '족발'), ('ricecake-half', '꿀떡')]
    for i, (n, t) in enumerate(P): T[f'poster{i}'] = poster(72, 92, n, t, ['#f4efe2', '#8a1f1c', '#f0c632', '#2f5a3a'][i % 4], ['#7a1c14', '#fbf3e0', '#22262c', '#f6f0e0'][i % 4], '%d,000원' % (3 + i * 5 % 9))
    for i, q in enumerate([(0, 1, 3, 5, 2, 8, 6), (4, 6, 5, 7, 9, 3), (10, 11, 10, 11, 10), (12, 7, 8, 12, 8, 2)]): T[f'photos{i}'] = photos(320, 44, [P[k][0] for k in q])
    for i, (t, g, k, f) in enumerate([('참기름 들기름', '#2b3634', '#d8442c', 'black'), ('어서 오세요', '#2f3b3a', '#e9e6da', 'round'), ('옷 수선', '#2b3436', '#e8c23a', 'gothic'), ('포장 환영', '#28352f', '#f0ede2', 'brush'), ('국산 고춧가루', '#33302b', '#e8dcb8', 'brush'), ('택배 배달', '#2a3438', '#e9e6da', 'black')]): T[f'pane{i}'] = note(96, 96, t.split(), g, k, f)
    for i, (t, g, k) in enumerate([('식혜', '#a81c20', '#f4ead8'), ('김치', '#e9e3d2', '#22242a'), ('젓갈', '#a81c20', '#f4ead8'), ('반찬', '#e9e3d2', '#7a1c14'), ('떡', '#24386a', '#eee6d2'), ('국수', '#e9e3d2', '#24386a'), ('풍', '#3a4a86', '#eee9da'), ('산', '#3a4a86', '#eee9da')]): T[f'noren{i}'] = noren(68, 80, t, g, k)
    T['tiled'] = tiled(128, 192)
    for i, (t, g, k) in enumerate([('순대 떡볶이', '#f0c62e', '#b3262b'), ('국내산 쌀 100%', '#f4f1e6', '#b3262b'), ('엽전 두 냥', '#fffdf4', '#c02a50'), ('택배 됩니다', '#e8f0e4', '#23508f'), ('무료 시식', '#f7e06a', '#222222'), ('소화기', '#c4211c', '#ffffff')]): T[f'note{i}'] = note(96, 64, t.split() if i != 5 else [t], g, k, ['black', 'gothic', 'pen', 'round', 'cute', 'black'][i])
    for i, (t, g, k, fc) in enumerate([('엽전 도시락 카페', '#4a2f1b', '#f3d58c', 'brush'), ('엽전 한 냥 500원', '#f6efdc', '#8b1f22', 'myeongjo'), ('스무 냥 10,000원', '#f6efdc', '#2a2522', 'myeongjo'), ('평일 11~15시 주말 11~16시', '#f6efdc', '#2a2522', 'plain')]): T[f'coin{i}'] = note(256, 48, [t], g, k, fc)
    T['member'] = member(96, 112); T['oldmap'] = oldmap(384, 128)
    for i in range(6): T[f'price{i}'] = note(64, 40, [['한 근', '4,000'], ['한 봉지', '3,000'], ['1만원'], ['국산', '5,000'], ['세 개', '2,000'], ['두 팩', '5,000']][i], ['#fbf8ea', '#f7e25a', '#ffffff', '#fbf8ea', '#f2f0e8', '#f7e25a'][i], ['#c02020', '#1a1a1a', '#c02020', '#223f8a', '#1a1a1a', '#c02020'][i], ['pen', 'pen', 'cute', 'pen', 'pen', 'cute'][i])
    extra = os.environ.get('GOODS')          # pictures of goods and rooms made by goods.py: name.png
    if extra:
        for f in sorted(os.listdir(extra)):
            if f.endswith('.png') and not f.endswith('_h.png'): T[f[:-4]] = Image.open(os.path.join(extra, f)).convert('RGB')
    PAD = 4; R = {}; H = int(os.environ.get('SHEET_H', 3040)); sheet = Image.new('RGB', (W, H), (90, 90, 90)); top = np.zeros(W // 4, int); full = 0
    for k in sorted(T, key=lambda k: (-T[k].height, -T[k].width, k)):          # each where it lies highest; every picture is drawn on over its edge for the smaller copies
        im = T[k]; w, h = im.size; w2, h2 = (w + 2 * PAD + 3) // 4 * 4, (h + 2 * PAD + 3) // 4 * 4; n = w2 // 4
        y, i = min((int(top[i:i + n].max()), i) for i in range(len(top) - n + 1)); x = i * 4
        if y + h2 > H: raise SystemExit(f'sheet full at {k}')
        top[i:i + n] = y + h2; full = max(full, y + h2); a = np.asarray(im); a = np.pad(a, ((PAD, h2 - h - PAD), (PAD, w2 - w - PAD), (0, 0)), mode='edge'); sheet.paste(Image.fromarray(a), (x, y)); R[k] = [x + PAD, y + PAD, w, h]
    sheet.save(sys.argv[1]); json.dump({'w': W, 'h': H, 'at': R}, open(sys.argv[2], 'w')); print(len(R), 'pictures, used to', full, 'of', H)

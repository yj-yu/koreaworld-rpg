# The boards and fronts of the shops along 종로58길, each copied from the real one as read in road view of 2026-07-27 (Kakao): name, order of the words,
# colours, lettering, small print and wear. Drawn anew; no picture, emblem or telephone number of the real boards is kept (the lines with numbers are left out).
#   python3 signs.py OUT     signs.webp 2048 x 1152 and signs.js
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pictures import fit, noise, hexc, worn, covers, spines, pack
r = np.random.default_rng(58); img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
def grid(w, h, s, k=4): n = max(w, h); return noise(n, s, r, k)[:h, :w]
def aged(im, k=.7, rust=0, peel=0, drip=.5):
    """years in the sun: faded, dust under the upper edge, rain streaks, rust at the lower edge, letters that peel"""
    a = np.asarray(im.convert('RGB')) / 255.; h, w = a.shape[:2]; g = a.mean(-1, keepdims=True); a = a * (1 - .16 * k) + (g * .5 + .4) * .16 * k
    if peel: m = grid(w, h, 60) * .6 + grid(w, h, 17) > .5 - peel * .3; a[m] = a[m] * .25 + np.array([.8, .8, .77]) * .75
    y = np.arange(h)[:, None] / h; s = np.repeat(np.clip(grid(w, w, w / 5)[:1, :w] - .05, 0, 1), h, 0) * (1 - y * .7); a = a * (1 - drip * s * .55)[..., None]
    if rust: e = np.clip(np.maximum(y - .8, 0) * 5 + grid(w, h, 24) - .55, 0, 1)[..., None] * rust; a = a * (1 - e) + np.array([.42, .24, .13]) * e
    return worn(img(a), r, .55 * k)
def board(w, h, bg, items, frame='#c9ccce', b=3, **k):
    """items: text, x0, y0, x1, y1 in shares of the board, colour, face, and more for fit"""
    im = Image.new('RGB', (w, h), bg)
    for t, x0, y0, x1, y1, c, f, *o in items: fit(im, (x0 * w, y0 * h, x1 * w, y1 * h), t, f, c, **(o[0] if o else {}))
    if frame: ImageDraw.Draw(im).rectangle([0, 0, w - 1, h - 1], outline=frame, width=b)
    return aged(im, **k)
def down(im, t, box, face, c, **k):
    """letters below one another"""
    x0, y0, x1, y1 = box; q = (y1 - y0) / len(t)
    for i, ch in enumerate(t): fit(im, (x0, y0 + i * q + q * .05, x1, y0 + (i + 1) * q - q * .05), ch, face, c, **k)
DOT = chr(183); B9 = dict(weight=900); B7 = dict(weight=700)

def ginseng():
    """orange board with white letters, yellow ends with a brush drawing of a ginseng root"""
    w, h = 800, 128; im = Image.new('RGB', (w, h), '#e58a4e'); d = ImageDraw.Draw(im)
    for x0, x1 in ((0, 118), (w - 78, w)):
        d.rectangle([x0, 0, x1, h], '#dcc53c'); c = (x0 + x1) / 2; k = '#4a4a24'
        for a, l in ((-.9, 26), (-.4, 34), (.1, 38), (.6, 32), (1., 24)): d.line([(c, 62), (c + np.sin(a) * l, 62 - np.cos(a) * l)], k, 3); d.ellipse([c + np.sin(a) * l - 5, 58 - np.cos(a) * l, c + np.sin(a) * l + 5, 66 - np.cos(a) * l], k)
        for s in (-1, 1): d.line([(c, 64), (c + s * 6, 86), (c + s * 20, 104), (c + s * 24, 116)], k, 4)
        d.ellipse([c - 11, 62, c + 11, 90], outline=k, width=4)
    fit(im, (142, 24, w - 100, 106), '건강식품할인매장', 'song', '#fbf6ea', outline='#fbf6ea', stroke=.02); d.rectangle([0, 0, w - 1, h - 1], outline='#b9b2a2', width=3); return aged(im, .8, .25)
def suldang():
    """the tall blade of 술마당: brush letters on white"""
    w, h = 150, 372; im = Image.new('RGB', (w, h), '#eceaf0'); down(im, '술마당', (36, 104, 124, 312), 'brush', '#1b1b26', outline='#1b1b26', stroke=.03); q = '#6b5c84'
    fit(im, (16, 14, 128, 38), '각종안주', 'brush', q); fit(im, (30, 42, 134, 66), '주류일체', 'brush', q); down(im, '酒場', (10, 70, 36, 124), 'sans', q, weight=500); fit(im, (12, 322, 138, 352), '골목안술집', 'brush', '#4a3f66'); ImageDraw.Draw(im).rectangle([0, 0, w - 1, h - 1], outline='#b9bbc4', width=4); return aged(im, .6, .3)
def buburn():
    im = Image.new('RGB', (252, 100), '#eeebe4'); fit(im, (8, 10, 150, 90), '불타는', 'brush', '#c8281f', outline='#c8281f', stroke=.02); fit(im, (158, 26, 244, 82), '유통', 'dohyeon', '#242428'); ImageDraw.Draw(im).rectangle([0, 0, 251, 99], outline='#bfbdb6', width=3); return aged(im, .8, .3)
def blade(t, bg, c, face, w=84, h=236, small=None, edge='#d8d9da', **k):
    im = Image.new('RGB', (w, h), bg); y = 10
    if small: fit(im, (10, 8, w - 10, 8 + h * .13), small[0], small[2] if len(small) > 2 else face, small[1]); y = 14 + h * .13
    e = h - 10
    if small and len(small) > 3: fit(im, (8, h * .86, w - 8, h - 9), small[3], 'dohyeon', small[1]); e = h * .84
    down(im, t, (w * .16, y, w * .84, e), face, c, **k); ImageDraw.Draw(im).rectangle([0, 0, w - 1, h - 1], outline=edge, width=3); return aged(im, .6, .2)
def wholesale():
    im = Image.new('RGB', (300, 104), '#e7d83c'); [fit(im, (12, y, 60, y + 42), c, 'black', '#cf2f2a') for c, y in (('2', 8), ('층', 54))]; fit(im, (74, 20, 290, 86), '대도매유통', 'dohyeon', '#2741a0'); ImageDraw.Draw(im).rectangle([0, 0, 299, 103], outline='#bdb97a', width=3); return aged(im, .6, .3)
def letters(items, w, h, side=None):
    """letters cut from sheet metal: only they are to be seen"""
    m = Image.new('RGB', (w, h), '#000'); c = Image.new('RGB', (w, h), items[0][5])
    for t, x0, y0, x1, y1, col, f, *o in items: fit(m, (x0 * w, y0 * h, x1 * w, y1 * h), t, f, '#fff', **(o[0] if o else {})); c.paste(Image.new('RGB', (int((x1 - x0) * w), h), col), (int(x0 * w), 0))
    c = aged(c, .6, .1); c.putalpha(m.convert('L')); return c
def fishing(w=460, h=196):
    """violet board of the fishing shop: yellow, red and white letters with a dark edge, a splash of water at the right end"""
    y, x = np.mgrid[0:h, 0:w] / h; a = hexc('#6558a0')[None, None] * (1 + .12 * np.sin(x * 2.2 + y * 1.4) + .14 * (1 - y))[..., None]; im = img(a); d = ImageDraw.Draw(im)
    for _ in range(46): t = r.uniform(0, 1); q = r.uniform(6, 26) * (1 - t * .6); c = (w + 4 - t * 70 + r.normal(0, 7), 60 + t * 110 + r.normal(0, 12)); d.ellipse([c[0] - q, c[1] - q * .7, c[0] + q, c[1] + q * .7], '#8fb4dc' if r.random() < .7 else '#a9c8e6')
    k = dict(outline='#241c44', stroke=.045); fit(im, (24, 12, 160, 56), '도깨비', 'black', '#ecd84a', **k); fit(im, (20, 62, 212, 150), '낚시', 'black', '#dc2c30', outline='#241c44', stroke=.03); fit(im, (238, 92, 444, 152), '할인마트', 'black', '#f6f3f2', **k)
    fit(im, (262, 60, 436, 86), '선상 출조 전문', 'black', '#e4566a', outline='#efe6ee', stroke=.03); fit(im, (24, 160, 200, 186), f'각종 도{DOT}소매', 'black', '#e6d650'); fit(im, (376, 18, 444, 42), '전문점', 'dohyeon', '#f2eff4'); d.rectangle([0, 0, w - 1, h - 1], outline='#8d86ad', width=3); return aged(im, .6, .25)
def daeho(w=600, h=84):
    im = Image.new('RGB', (w, h), '#e6e3d2')
    for i, c in enumerate('대호만물백화점'): fit(im, (16 + i * (w - 32) / 7, 8, 16 + (i + .9) * (w - 32) / 7, h - 8), c, 'black', '#2f56a4' if c in '만물' else '#1d4a3c')
    return aged(im, 1., .45, .12)
def antiques(w=300, h=110):
    """dark red board of the shop for old art: one sign for mountain above, four words on a plate below"""
    im = Image.new('RGB', (w, h), '#5b1c2a'); d = ImageDraw.Draw(im); c = '#cfa79c'; q = '#a8746c'
    for a in ([(150, 10), (150, 48)], [(126, 24), (126, 48), (174, 48), (174, 24)]): d.line(a, q, 4)
    d.rectangle([3, 60, w - 4, h - 4], outline='#7d3c44', width=2); [fit(im, b, t, 'song', c, outline=c, stroke=.02) for t, b in (('근 현 대 사', (40, 63, 158, 83)), ('고 미 술 품', (40, 85, 158, 105)), ('공 예 품', (186, 63, 270, 83)), ('골 동 품', (186, 85, 270, 105)))]
    d.rectangle([0, 0, w - 1, h - 1], outline='#7a4048', width=3); return aged(im, .7, .2)
def torn(w=420, h=92):
    """banners that tore years ago, one over the other: of the older ones only a few letters are left"""
    im = Image.new('RGB', (w, h), '#6d6a66'); d = ImageDraw.Draw(im); edge = lambda x0, x1, y0, dip: [(x0, 2)] + [(x1, 2 + r.integers(0, 6))] + [(x1 - (x1 - x0) * i / 9, y0 + dip * np.sin(i / 9 * 3.1) + r.integers(-3, 4)) for i in range(10)]
    d.polygon(edge(4, 180, 40, 14), '#e6e4e0'); d.polygon(edge(150, 232, 58, 8), '#dcdad6'); fit(im, (40, 6, 108, 20), 'DVD.CD', 'sans', '#3c3f44', weight=900); d.rectangle([20, 60, 172, 88], '#c9c7c4'); [d.rectangle([20 + i * 38, 62, 50 + i * 38, 86], c) for i, c in enumerate(('#e9e7e2', '#8c8a86', '#e4d6d2', '#9a9894'))]; fit(im, (24, 66, 46, 82), '2층', 'dohyeon', '#7a8478')
    d.rectangle([236, 12, 412, 50], '#e2c878'); d.polygon([(232, 8), (320, 12), (300, 30), (352, 14), (414, 20), (410, 44), (236, 38)], '#efece7'); fit(im, (242, 13, 296, 31), '보청기', 'black', '#e2547e'); d.rectangle([398, 18, 414, 46], '#b8322e')
    d.polygon([(240, 54), (412, 58), (410, 84), (330, 77), (262, 87)], '#e9e6e0'); d.rectangle([302, 56, 342, 76], '#2f56a4'); fit(im, (304, 58, 340, 74), '우리보청기', 'black', '#f2f0ea'); return aged(im, .9, .1)
def bike(d, x, y, k, c):
    """a bicycle in lines"""
    for a in (0, 30): d.ellipse([x + a * k, y, x + (a + 18) * k, y + 18 * k], outline=c, width=max(2, round(k * 1.4)))
    p = lambda *q: d.line([(x + a * k, y + b * k) for a, b in q], c, max(2, round(k * 1.4))); p((9, 9), (15, -4), (33, -4), (22, 9), (9, 9)); p((22, 9), (14, -8), (11, -8), (17, -8)); p((39, 9), (32, -9), (37, -11))
def altonboard(w=420, h=84):
    y, x = np.mgrid[0:h, 0:w] / w; im = img(hexc('#dba23a')[None, None] * (1 + .12 * np.sin(x * 7))[..., None]); c = '#f7f1e4'; fit(im, (22, 14, 212, 72), '알톤스포츠', 'black', c); bike(ImageDraw.Draw(im), 234, 40, 1.5, c); fit(im, (326, 16, 402, 36), '알톤스포츠', 'dohyeon', c); fit(im, (350, 42, 402, 62), '종로점', 'dohyeon', c); ImageDraw.Draw(im).rectangle([0, 0, w - 1, h - 1], outline='#c9bf9c', width=3); return aged(im, .8, .3)
def dvdboard(w=360, h=100):
    """film reels and a camera at the left, raised cream letters on white stripes"""
    im = Image.new('RGB', (w, h), '#2b5f8e'); d = ImageDraw.Draw(im); c = '#dfe6ea'
    for a in (26, 52): d.ellipse([a - 13, 8, a + 13, 34], outline=c, width=4); d.ellipse([a - 4, 17, a + 4, 25], c)
    d.rectangle([20, 38, 58, 66], c); d.polygon([(20, 46), (8, 40), (8, 62), (20, 56)], c); [d.rectangle([70, 46 + i * 9, 346, 50 + i * 9], '#c7d2da') for i in range(4)]
    fit(im, (70, 8, 266, 32), f'영화{DOT}음악{DOT}게임 도소매', 'song', '#eef2f4', outline='#eef2f4', stroke=.015); fit(im, (70, 36, 236, 86), '청계DVD', 'black', '#e6dcb6', outline='#3a3a34', stroke=.05); fit(im, (246, 42, 344, 80), '백화점', 'black', '#f2f2ee', outline='#27303c', stroke=.05); d.rectangle([0, 0, w - 1, h - 1], outline='#6f8ea6', width=3); return aged(im, .8, .3)
def riceboard(w=200, h=88):
    im = Image.new('RGB', (w, h), '#eceeee'); d = ImageDraw.Draw(im); [fit(im, (5, 5 + i * 19, 23, 23 + i * 19), c, 'dohyeon', '#6a7888') for i, c in enumerate('미소식당')]; fit(im, (34, 8, 194, 54), '콩나물밥', 'song', '#7f98ac', outline='#7f98ac', stroke=.03); d.rectangle([28, 62, 194, 80], '#e6b93a'); fit(im, (56, 63, 104, 79), '동동주', 'dohyeon', '#d0562e'); return aged(im, .8, .1)
def lolly(n=112):
    """round lamp on a post: red, white rim"""
    im = Image.new('RGBA', (n, n)); q = Image.new('RGB', (n, n), '#c23440'); fit(q, (n * .12, n * .32, n * .88, n * .7), '옛날국밥', 'black', '#f6efe8'); q = aged(q, .5); q = q.convert('RGBA'); m = Image.new('L', (n, n)); ImageDraw.Draw(m).ellipse([1, 1, n - 2, n - 2], fill=255); im.paste(q, (0, 0), m); ImageDraw.Draw(im).ellipse([2, 2, n - 3, n - 3], outline='#ece8e2', width=5); return im

# ---- walls, awnings, shutters, what is seen behind the glass
def beige(n=256):
    """long cream tiles, laid upright in rows, with rust and soot of forty years"""
    a = np.ones((n, n, 3)) * hexc('#8f8674'); H, W = 32, 13
    for j in range(n // H):
        for i in range(-1, n // W + 1): x = i * W; c = hexc('#d8d0b9') * r.uniform(.92, 1.05); a[j * H + 1:(j + 1) * H - 1, max(0, x + 1):max(0, min(n, x + W))] = c
    a *= (1 + .16 * noise(n, 4, r))[..., None]; return img(a + r.normal(0, .012, (n, n))[..., None])
def panes(w=150, h=150, art=0):
    """an aluminium window of the tiled house. art: paper cut-outs stuck behind the panes, as on its third floor"""
    y, x = np.mgrid[0:h, 0:w] / h; im = img(np.array([.36, .42, .44]) * (1 + .45 * (y < .5) * (1 - y) + .5 * grid(w, h, 3))[..., None]); d = ImageDraw.Draw(im)
    if art:
        for i in range(7): c, q = 6 + i * 18 + r.integers(-3, 4), 12 + r.integers(0, 26); d.ellipse([c, q, c + r.integers(24, 40), q + r.integers(20, 34)], ['#e9ebe8', '#dfe4e4', '#f0efe8'][i % 3])
        d.line([(30, 34), (46, 28), (60, 36)], '#30343a', 2); d.ellipse([92, 24, 104, 36], '#e2b13c')
        for i in range(9): c = 8 + i * 15; q = r.integers(84, 108); d.rectangle([c, q, c + 11, h - 8], ['#2f8a56', '#e6e7e0', '#22302c', '#d8a23a', '#3f9b6a', '#e6e7e0'][i % 6])
    f = '#b9bdbd'; [d.rectangle(q, f) for q in ((0, 0, w, 7), (0, h - 8, w, h), (0, 0, 7, h), (w - 8, 0, w, h), (w // 2 - 4, 0, w // 2 + 4, h), (0, h * .52, w, h * .52 + 7))]; return worn(im, r, .5)
def stripes(cols, w=128, h=64, k=6, fade=.5):
    """awning cloth, the slope runs down the picture"""
    x = np.arange(w) * k * 2 // w % len(cols); a = np.array([hexc(c) for c in cols])[x][None].repeat(h, 0); a = a * (1 + .14 * grid(w, h, 3) - .16 * fade * np.abs(np.sin(np.arange(h) / h * 9))[:, None] ** 6)[..., None]; return aged(img(a), fade)
def ribs(c, w=128, h=64, n=16, k=.22, rust=.3):
    x = np.arange(w)[None, :] / w; a = hexc(c)[None, None] * (1 - k + k * np.sin(x * n * 6.283))[..., None].repeat(h, 0); return aged(img(a), .8, rust)
def shutter(cols, w=192, h=160):
    """a roller shutter: slats, now and then a painted one"""
    y = np.arange(h); a = np.array([hexc(cols[(v // 8) % len(cols)]) for v in y])[:, None].repeat(w, 1) * (.92 + .1 * np.sin(y / 8 * 6.283))[:, None, None]; im = img(a); d = ImageDraw.Draw(im); d.rectangle([w * .44, h - 14, w * .56, h - 9], '#55585a'); return aged(im, .9, .5, 0, .3)
def inside(kind, w=256, h=176):
    """a look into the shop from the street: dark at the back, lamps under the ceiling, goods to the roof"""
    y, x = np.mgrid[0:h, 0:w] / h; im = img(np.array([.2, .185, .165]) * (1.3 - .5 * y + .3 * grid(w, h, 3))[..., None]); d = ImageDraw.Draw(im)
    def dim(c, k=None): return tuple(int(v) for v in (hexc(c) * 255 * (k or r.uniform(.55, .95))))
    if kind == 'clothes':
        for j, (t, b) in enumerate(((26, 84), (92, 158))):
            d.line([(0, t), (w, t)], (150, 150, 150), 2); q = 2
            while q < w: l = int(r.integers(7, 15)); c = ['#59606f', '#c8c0b0', '#8d4038', '#4f6b58', '#8a7c6e', '#b8955f', '#5f7ba4', '#38383e', '#ad7a74', '#6a4c74'][r.integers(0, 10)]; e = b - r.integers(0, 14); d.polygon([(q, t + 5), (q + l / 2, t), (q + l, t + 5), (q + l - 1, e), (q + 1, e + r.integers(-2, 3))], dim(c)); d.line([(q + l - 1, t + 6), (q + l - 1, e)], dim('#1c1c20', 1)); q += l
    elif kind == 'books':
        S = img(spines(np.random.default_rng(3), 512, 512)).resize((w, w)); S = img(np.asarray(S) / 255. * .72)
        for j in range(5): t = 12 + j * 33; im.paste(S.crop((0, j * 34, w, j * 34 + 28)), (0, t)); d.rectangle([0, t + 28, w, t + 32], (92, 66, 42))
        [d.rectangle([q, 8, q + 5, h], (80, 58, 38)) for q in (0, 84, 168, w - 5)]
    elif kind == 'rods':
        [d.line([(q, 20 + r.integers(0, 16)), (q + r.integers(-3, 4), 120)], dim(['#23262c', '#8a2a26', '#2f4f7c', '#b79a3a'][i % 4]), 2) for i, q in enumerate(range(4, w, 6))]
        for i in range(44): q, t = 6 + i % 22 * 11.4, 124 + i // 22 * 24; d.rectangle([q, t, q + 9, t + 19], dim(['#e6e3da', '#d8b43a', '#c0392f', '#3a6cb0', '#4f9a5c'][r.integers(0, 5)])); d.rectangle([q + 2, t + 7, q + 7, t + 15], dim('#202428', 1))
    elif kind == 'health':
        # roots in jars of spirit, honey, boxes with a red or gold lid
        for j in range(4):
            t = 12 + j * 40; q = 4; d.rectangle([0, t + 34, w, t + 38], (104, 78, 50))
            while q < w - 12:
                if r.random() < .55: l = int(r.integers(14, 22)); e = int(r.integers(22, 32)); c = dim(['#b8742c', '#c99a4a', '#8a4a22', '#d8c08a'][r.integers(0, 4)]); d.rounded_rectangle([q, t + 34 - e, q + l, t + 33], 4, c); d.rectangle([q + 2, t + 31 - e, q + l - 2, t + 35 - e], dim(['#a8282a', '#c9a23a', '#e6e2d6'][r.integers(0, 3)])); d.line([(q + l / 2, t + 38 - e), (q + l / 2 - 3, t + 30)], dim('#ecd9ac', .9), 2); d.line([(q + l / 2, t + 40 - e), (q + l / 2 + 4, t + 29)], dim('#ecd9ac', .9), 2)
                else: l = int(r.integers(26, 40)); e = int(r.integers(12, 20)); c = ['#9c2428', '#c9a23a', '#2f5a3c', '#e2d6b6'][r.integers(0, 4)]; [d.rectangle([q, t + 33 - e * (k + 1) * .5, q + l, t + 32 - e * k * .5], dim(c), outline=(40, 30, 24)) for k in range(int(r.integers(2, 4)))]
                q += l + 3
    elif kind == 'socks':
        # socks, handkerchiefs and scarves in cellophane, hung on hooks in rows, fans above
        for j in range(5):
            for i in range(16): c = ['#d9d4cc', '#4a5a78', '#b04a52', '#7a8a72', '#33353c', '#d8b8b8', '#8aa0b8', '#c9a86a'][r.integers(0, 8)]; q, t = 2 + i * 16, 14 + j * 32; d.rectangle([q, t, q + 13, t + 28], dim(c)); d.rectangle([q, t, q + 13, t + 5], dim('#e9e6de', .85)); k = r.integers(0, 3); k and d.line([(q + 1, t + 12 + k * 3), (q + 12, t + 12 + k * 3)], dim('#f2efe6', .7), 2); d.line([(q + 3, t + 7), (q + 3, t + 26)], tuple(int(v) for v in hexc('#ffffff') * 150), 1)
    elif kind == 'tools':
        # what a shop for everything hangs up: pans, ropes, tools, sieves; tins and boxes below
        for i in range(26): q, t = 4 + i % 13 * 19.5, 14 + i // 13 * 44; c = dim(['#8c9094', '#b8b2a4', '#3a6cb0', '#c0392f', '#b98a3a', '#4c5055'][r.integers(0, 6)], .8); k = r.integers(0, 4); d.ellipse([q, t + 8, q + 16, t + 24], c) if k == 0 else d.ellipse([q, t + 4, q + 16, t + 34], outline=c, width=4) if k == 1 else (d.line([(q + 7, t), (q + 7, t + 36)], c, 4), d.rectangle([q + 2, t, q + 13, t + 8], dim('#6e7276'))) if k == 2 else d.rectangle([q + 2, t + 2, q + 13, t + 34], c); k == 0 and d.line([(q + 8, t - 2), (q + 8, t + 9)], c, 3)
        for i in range(34): q, l = r.integers(0, w - 20), int(r.integers(14, 30)); t = 128 + int(r.integers(0, 28)); d.rectangle([q, t - int(r.integers(8, 20)), q + l, t + 16], dim(['#8a6a44', '#a98555', '#3a6cb0', '#d8b43a', '#5a8a5c', '#6d6f74', '#b0432f'][r.integers(0, 7)], .75), outline=(36, 32, 28))
    else:
        for j in range(5):
            t = 14 + j * 32; q = 3; d.rectangle([0, t + 26, w, t + 30], (110, 112, 114))
            while q < w - 8: l = int(r.integers(9, 26)); e = int(r.integers(12, 25)); d.rectangle([q, t + 26 - e, q + l - 2, t + 25], dim(['#d9d4c4', '#c0392f', '#3a6cb0', '#d8b43a', '#8a6a44', '#5a8a5c', '#e8e6e0', '#6d6f74'][r.integers(0, 8)])); e > 15 and d.rectangle([q + 2, t + 30 - e, q + l - 4, t + 34 - e], dim('#f0eee6')); q += l
    for q in (w * .25, w * .7): d.rectangle([q - 26, 3, q + 26, 7], (250, 246, 230))
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(.4))) / 255.; return img(a * (1.15 - .35 * np.abs(x / x.max() - .5) * 2 - .2 * y)[..., None])
def soup(w=200, h=176):
    """front of the soup house: dark glass doors, a notice and price papers stuck on them, red letters with a white edge"""
    im = Image.new('RGB', (w, h), '#2a2f30'); d = ImageDraw.Draw(im); [d.rectangle([q, 8, q + 44, h - 6], c) for q, c in ((6, '#333c3c'), (54, '#384242'), (102, '#323a3b'), (150, '#394343'))]
    for q, t, e, l in ((36, 14, 34, 44), (112, 12, 40, 24), (112, 38, 40, 26), (156, 12, 36, 52)):
        d.rectangle([q, t, q + e, t + l], '#e6e4de'); [d.line([(q + 5, v), (q + e - 5 - r.integers(0, 9), v)], '#6a6a70', 1) for v in range(t + 6, t + l - 3, 5)]
    fit(im, (16, 70, 92, 92), '옛 날 국 밥', 'song', '#cf3430', outline='#efe9e4', stroke=.06); return worn(im, r, .6)
def tarp(w=256, h=128):
    """grey builder's sheet pulled over the upper wall: soft folds that hang from the nails, dust"""
    y, x = np.mgrid[0:h, 0:w] / h; q = grid(w, h, 3) * 1.6; f = np.sin((x * 3.1 + q + y * .5) * 6.283) * .5 + np.sin((x * 1.3 - y * .9 + q) * 6.283) * .5
    return aged(img(np.array([.43, .435, .44]) * (1 + .13 * f + .12 * grid(w, h, 7))[..., None]), .5)
def plaster(w=192, h=128): return aged(img(np.array([.8, .8, .76]) * (1 + .12 * grid(w, h, 6))[..., None]), 1., .5, .3, 1)
def glasswool(w=460, h=96):
    im = Image.new('RGB', (w, h), '#5d63a4'); d = ImageDraw.Draw(im); d.rectangle([w * .7, 0, w, h], '#b4b5b6'); fit(im, (34, 18, 292, 78), '그라스울', 'sans', '#f2f1f4', weight=900); fit(im, (346, 32, 444, 54), '(주)진영단열', 'sans', '#4c4e54', weight=700); d.rectangle([0, 0, w - 1, h - 1], outline='#a9abb2', width=3); return aged(im, .7, .1)
def brown(n=192):
    """small glazed tiles in orange and brown, laid in uprights of uneven colour"""
    a = np.ones((n, n, 3)) * hexc('#6d4a34'); C = [hexc(c) for c in ('#a9632f', '#b8743c', '#8f4a2a', '#c08a52', '#9c5a34', '#7e4128')]
    for j in range(24):
        for i in range(32): a[j * 8:j * 8 + 7, i * 6:i * 6 + 5] = C[r.integers(0, 6)] * r.uniform(.9, 1.1)
    return aged(img(a), .5)
def entry(w=192, h=160):
    """dark glazing in black frames, blinds half down behind it"""
    y, x = np.mgrid[0:h, 0:w] / h; im = img(np.array([.17, .19, .2]) * (1.2 - .4 * y + .4 * grid(w, h, 3))[..., None]); d = ImageDraw.Draw(im); [d.line([(2, v), (w * .5, v)], '#565a5a', 1) for v in range(34, 84, 4)]
    d.rectangle([0, 0, w, 24], '#3a3c3d'); [d.line([(0, v), (w, v)], '#2a2b2c', 2) for v in range(3, 24, 5)]; [d.rectangle([q, 24, q + 5, h], '#8a8d8e') for q in (0, w * .33, w * .66, w - 5)]; d.rectangle([0, 24, w, 29], '#8a8d8e'); d.rectangle([w * .72, 76, w * .75, 104], '#c9cbcc'); return worn(im, r, .5)
def metal(gate=0, w=192, h=160):
    """steel sheet of the store sheds: fine ribs lying down, or upright on a sliding gate; rain marks"""
    y, x = np.mgrid[0:h, 0:w]; t = x / 8 if gate else y / 5; a = np.array([.62, .64, .64])[None, None] * (.95 + .07 * np.sin(t * 6.283))[..., None]
    if not gate: a[h // 2 - 9:h // 2 + 9] = [.69, .71, .71]
    else: a[:, :5] *= .75; a[:, w // 2 - 3:w // 2 + 3] *= .7
    return aged(img(a), .7, .15)
def slate(w=128, h=128):
    a = np.ones((h, w, 3)) * hexc('#3b3e43') * (1 + .15 * grid(w, h, 4))[..., None]; a[::43] *= .6; a[:, ::64] *= .6; return img(a)
def bricks(w=128, h=128):
    a = np.ones((h, w, 3)) * hexc('#b9afa2')
    for j in range(16):
        for i in range(-1, 5): x = i * 28 + j % 2 * 14; a[j * 8 + 1:j * 8 + 8, max(0, x + 1):max(0, min(w, x + 27))] = hexc(['#a8583e', '#9a4c38', '#b56a4b', '#8d4636'][r.integers(0, 4)]) * r.uniform(.9, 1.1)
    return img(a)
def main(out):
    W = '#f4f2ee'; K = '#25262a'; S = dict(
        ginseng=ginseng(), ginseng2=board(300, 60, '#7c2f2a', [('건강식품할인매장', .06, .18, .94, .82, '#ecd9c8', 'song')], '#5b2320'), suldang=suldang(), bultaneun=buburn(), wholesale=wholesale(),
        wholesaleB=blade('대도매유통', '#33509e', '#f0e04a', 'dohyeon', small=('2층', '#f4f2ee', 'black')), karaokeB=blade('행운노래방', '#c02a5c', '#f6e9ee', 'black', 72, 236), inn=blade('여관', '#efe6da', '#c22c26', 'black', 72, 112),
        karaoke=letters([('노래방', .03, .08, .97, .92, '#efe4bd', 'black')], 240, 92), banner=torn(),
        embroid=letters([(c, .02 + i * .25, .1, .23 + i * .25, .9, '#cfe2e2', 'sans', B9) for i, c in enumerate('태원자수')], 360, 90),
        bicycle=board(400, 84, '#e2e6dc', [('종 로 자 전 거', .05, .12, .95, .88, '#5c7f6c', 'song', dict(outline='#5c7f6c', stroke=.02))], '#a9ac9f', k=1., rust=.55, peel=.1), gugu=board(260, 74, '#e6e6e0', [('구구상사', .1, .2, .66, .84, K, 'dohyeon')], None, k=1., rust=.6, peel=.12),
        alton=altonboard(),
        hotel=letters([('HOTEL', .0, .26, .4, .84, '#e8e8e4', 'sans', B7), ('동 양 장', .43, .06, 1, .94, '#f1f1ec', 'song', dict(outline='#fff', stroke=.012))], 330, 70), gukbap=letters([('옛 날 국 밥 삼 계 탕', .0, .06, 1, .94, '#f1f1ec', 'song', dict(outline='#fff', stroke=.012))], 560, 70),
        cheap=board(176, 54, '#b92630', [('싸고맛있는', .07, .16, .93, .84, W, 'song', dict(outline='#f4f2ee', stroke=.02))], '#e6d9d4'), gukbapB=blade('옛날국밥', '#e2c81e', '#bf2f22', 'brush', 84, 200, outline='#bf2f22', stroke=.03), dongB=blade('동양장', '#26282c', '#f1f1ec', 'song', 84, 236, small=('HOTEL', '#dcdcd8', 'sans')), lolly=lolly(),
        books=board(500, 118, '#2566b2', [('영 광 서 점', .1, .24, .92, .8, '#f1e6cd', 'black'), ('헌', .16, .05, .195, .2, W, 'song'), ('책', .197, .03, .238, .22, '#ee5a48', 'song', dict(outline='#ee5a48', stroke=.02)), ('사고팝니다', .24, .05, .43, .2, W, 'song')], '#7fa3cc', k=.45), haetae=board(290, 112, '#e6e3da', [('해 태 유 통', .05, .07, .95, .6, K, 'song', dict(outline=K, stroke=.03)), ('양말.손수건', .06, .69, .47, .92, '#3a3c42', 'song', dict(outline='#3a3c42', stroke=.01)), ('스카프.부채', .53, .69, .94, .92, '#3a3c42', 'song', dict(outline='#3a3c42', stroke=.01))], k=.9, rust=.45), blank=board(240, 84, '#dfdedb', [], '#9f6a58', k=1.1, rust=.35),
        kukje=board(250, 92, '#2a79bd', [('국제동광', .08, .08, .92, .48, W, 'black'), ('만물유통', .08, .53, .92, .93, W, 'black')], '#dfe3e6', k=.4), kure=board(250, 92, '#ebe6da', [('KURE', .29, .27, .68, .66, '#d0402f', 'sans', dict(weight=900, outline='#c9b7a4', stroke=.03)), ('Kure Vintage', .04, .05, .24, .17, '#9a8f84', 'song'), (f'수입구제{DOT}수입빈티지', .64, .8, .96, .92, '#6a645e', 'song')], '#d6d2c8', k=.5), keny=board(260, 92, '#e2127e', [('KENY', .29, .27, .69, .67, W, 'sans', B9), ('Vintage Store', .05, .06, .31, .18, '#f3cf9a', 'song'), (f'수입구제{DOT}수입빈티지', .66, .82, .97, .94, W, 'song')], '#efc6da', k=.35), seoul=board(250, 92, '#2272b9', [('서울상회', .07, .24, .93, .78, W, 'black')], '#dfe3e6', k=.4), hangil=board(260, 92, '#2272b9', [('한길상사', .06, .18, .94, .82, W, 'dohyeon', dict(outline='#f4f2ee', stroke=.02))], '#dfe3e6', k=.4),
        antiques=antiques(), fishing=fishing(), fishingB=blade('낚시', '#bf2430', '#f6f1ea', 'black', 96, 200, small=('도깨비', '#f1e9e2', 'black', '할인매장')), daeho=daeho(), dvd=dvdboard(), rice=riceboard(), modern=blade('근대패션', '#ecdc34', '#2f3c8a', 'dohyeon', 44, 150),
        glasswool=glasswool(), pipe=board(400, 104, '#3b3d42', [('PIPE', .07, .16, .5, .62, W, 'sans', B9), ('진영씨앤아이', .56, .64, .94, .86, '#e8e8e6', 'sans', B7)], '#2c2e32', k=.5), folkway=board(150, 40, '#efefec', [('서울풍물시장', .06, .16, .94, .84, '#2a2c30', 'sans', B7)], '#3f7fa8', k=.3), metal=metal(), gate=metal(1), brown=brown(), entry=entry(),
        beige=beige(), pane=panes(), paneart=panes(art=1), blue=stripes(['#2f74c0', '#e8ebee'], k=8), teal=stripes(['#1f8a92', '#1a7a84'], k=10), green=stripes(['#2c6e58', '#e2e6de'], k=6), red=stripes(['#cf3448'], fade=.8), pink=ribs('#b98a80'), tin=ribs('#8b8272', rust=.7), plain=shutter(['#9da3a4']), worn=shutter(['#aab39c']), striped=shutter(['#e4e2dc', '#e4e2dc', '#d8a23a', '#e4e2dc', '#e4e2dc', '#c0503c', '#e4e2dc', '#4f8ab0']),
        clothes=inside('clothes'), bookshop=inside('books'), rods=inside('rods'), goods=inside('goods'), health=inside('health'), socks=inside('socks'), tools=inside('tools'), soup=soup(), tarp=tarp(), plaster=plaster(), slate=slate(), brick=bricks(), glow=Image.new('RGB', (12, 12), '#fff'), led=Image.new('RGB', (12, 12), '#fff'), white=Image.new('RGB', (12, 12), '#fff'))
    pack(S, 2048, 1152, out, 'signs', 'signs.py', 88)
main(sys.argv[1])

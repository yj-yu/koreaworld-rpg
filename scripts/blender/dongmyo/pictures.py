# Pictures the flea market goods are painted with: cloth weaves, book spines and covers, handwritten price boards, printed boards.
# All drawn here (own work, CC-BY-SA-4.0). Letters use OFL fonts from the @fontsource packages (FONTS: a folder with the unpacked
# packages); only the drawn pictures ship. Texts here are invented general words; the real shops' boards are in signs.py.
import os, re, glob, json, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FONTS = os.environ.get('FONTS', '/tmp/kit/fonts/x'); CACHE = os.environ.get('KIT', '/tmp/kit') + '/ttf'
FACE = dict(pen='nanum-pen-script', brush='nanum-brush-script', black='black-han-sans', dokdo='east-sea-dokdo', gaegu='gaegu', dohyeon='do-hyeon', song='song-myung', sans='noto-sans-kr', yeon='yeon-sung')

@functools.lru_cache(None)
def ranges(face, weight):
    d = glob.glob(f'{FONTS}/fontsource-{FACE[face]}-*/package')[0]; css = open(f'{d}/{weight}.css').read(); out = []
    for m in re.finditer(r'url\(\./files/([^)]+\.woff2)\).*?unicode-range:\s*([^;}]+)', css, re.S):
        s = []
        for p in m[2].split(','):
            p = p.strip()[2:]; a, *b = p.split('-'); s.append((int(a, 16), int(b[0] if b else a, 16)))
        out.append((f'{d}/files/{m[1]}', s))
    return out
@functools.lru_cache(None)
def font(face, size, ch, weight=400):
    for f, s in ranges(face, weight):
        if any(a <= ord(ch) <= b for a, b in s):
            t = f'{CACHE}/{os.path.basename(f)[:-6]}.ttf'
            if not os.path.exists(t):
                from fontTools.ttLib import TTFont
                os.makedirs(CACHE, exist_ok=True); q = TTFont(f); q.flavor = None; q.save(t)
            return ImageFont.truetype(t, size)
    if ord(ch) == 183 and face != 'sans': return font('sans', size, ch)
    raise ValueError(face + ' has no ' + ch)
def ink(text, face, size, weight=400, jitter=0, r=None, track=0):
    """the text as a grey mask, letters a little uneven when written by hand"""
    x, spots = 0, []
    for ch in text:
        if ch == ' ': x += size * .28; continue
        f = font(face, size, ch, weight); w = f.getlength(ch); spots.append((ch, f, x, (r.normal(0, jitter) if jitter else 0))); x += w + track
    pad = size // 3; im = Image.new('L', (int(x) + pad * 2 + 2, int(size * 1.6)), 0); d = ImageDraw.Draw(im)
    for ch, f, a, j in spots: d.text((pad + a, size * 1.12 + j * size), ch, 255, font=f, anchor='ls')
    return im.crop(im.getbbox())
def fit(im, box, text, face, colour, weight=400, jitter=0, r=None, squeeze=1.0, outline=None, align='c', stroke=.05):
    """writes the text into box = x0, y0, x1, y1"""
    x0, y0, x1, y1 = [int(round(v)) for v in box]; w, h = x1 - x0, y1 - y0; m = ink(text, face, max(24, h * 3), weight, jitter, r); k = min(w / m.width, h / m.height); m = m.resize((max(1, int(m.width * k * squeeze)), max(1, int(m.height * k))), Image.LANCZOS)
    x = x0 + (0 if align == 'l' else w - m.width if align == 'r' else (w - m.width) // 2); y = y0 + (h - m.height) // 2
    if outline:
        n = max(1, round(h * stroke)); im.paste(Image.new('RGB', m.size, outline), (x, y), m); big = Image.new('L', (m.width + 4 * n, m.height + 4 * n)); big.paste(m, (2 * n, 2 * n)); big = big.filter(ImageFilter.MaxFilter(2 * n + 1)); im.paste(Image.new('RGB', big.size, outline), (x - 2 * n, y - 2 * n), big)
    im.paste(Image.new('RGB', m.size, colour), (x, y), m); return im

def noise(n, s, r, oct=4):
    out = np.zeros((n, n)); a = 1.
    for _ in range(oct):
        k = max(2, int(s)); g = r.random((k, k)); im = Image.fromarray((g * 255).astype('uint8')).resize((n + 2 * (n // k), n + 2 * (n // k)), Image.BICUBIC); o = n // k
        out += a * (np.asarray(im)[o:o + n, o:o + n] / 255. - .5); a *= .5; s *= 2
        if s > n: break
    return out
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.
def save(a, f): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f)

def cloth(kind, r, n=512):
    y, x = np.mgrid[0:n, 0:n]; w = 1 + .05 * np.sin(x * np.pi) * np.cos(y * np.pi) + r.normal(0, .035, (n, n)); soft = 1 + .16 * noise(n, 5, r)
    base = lambda h: np.ones((n, n, 3)) * hexc(h)
    if kind.startswith('#'): a = base(kind)
    elif kind.startswith('denim'):
        a = base({'denim': '#3a5170', 'denimL': '#7a97b5', 'denimD': '#1f2a3c'}[kind]); t = ((x + y) % 4 < 2) * .16 - .08; a = a * (1 + t[..., None]) + np.clip(noise(n, 3, r), 0, 1)[..., None] * .5; w = w + r.normal(0, .05, (n, n))
        for u in (n // 4, 3 * n // 4): a[:, u - 1:u + 1] = hexc('#a77c3e') * .9; a[:, u + 6:u + 8] = hexc('#a77c3e') * .9; a[:, u + 2:u + 6] *= .8
    elif kind.startswith('plaid'):
        c = [('#8e2a28', '#171518', '#e6dfd0'), ('#27406b', '#9fb7cf', '#e9e4d6'), ('#2f5a40', '#161b22', '#c9a24a'), ('#cbb894', '#5a4634', '#8e2a28'), ('#d9d5cc', '#33363c', '#5877a0')][int(kind[5:])]; a = base(c[0]); p = 128
        for v in (x, y): b = (v % p < 44); a[b] = a[b] * .52 + hexc(c[1]) * .48
        for v in (x, y):
            for q in (70, 100): b = (abs(v % p - q) < 2.5); a[b] = a[b] * .35 + hexc(c[2]) * .65
    elif kind.startswith('stripe'):
        c = [('#e8e5dc', '#23324f'), ('#2a2c33', '#b8b9bb'), ('#d8d2c4', '#a5483e'), ('#3d4757', '#8892a3')][int(kind[6:])]; a = base(c[0]); b = (y % 42) < (18 if int(kind[6:]) != 1 else 4); a[b] = hexc(c[1])
    elif kind.startswith('knit'):
        a = base(['#c9b993', '#7e2f33', '#5b6672', '#ded8ca', '#41533f', '#a9683a'][int(kind[4:])]); v = np.abs(((x % 14) - 7)) / 7.; s = np.sin((y + 7 * v) / 10 * 2 * np.pi); a = a * (.72 + .22 * (1 - v) + .16 * s)[..., None]; cable = np.abs(((x % 128) - 64) - 10 * np.sin(y / 32 * np.pi)) < 9; a[cable] *= 1.13; a[np.abs(((x % 128) - 64)) == 22] *= .6
    elif kind.startswith('flower'):
        a = base(['#2d2a3d', '#e4d9cb', '#7b1f2c'][int(kind[6:])]); im = Image.fromarray((a * 255).astype('uint8')); d = ImageDraw.Draw(im)
        for _ in range(120):
            px, py, q = *r.integers(0, n, 2), r.integers(6, 16); c = ['#c8586a', '#e2b24c', '#e9e2d2', '#6f8f5a', '#6a86b4'][r.integers(0, 5)]
            for k in range(5): t = k * 1.257 + px; d.ellipse([px + np.cos(t) * q - q * .7, py + np.sin(t) * q - q * .7, px + np.cos(t) * q + q * .7, py + np.sin(t) * q + q * .7], c)
            d.ellipse([px - q * .4, py - q * .4, px + q * .4, py + q * .4], '#f1d26a')
        a = np.asarray(im) / 255.
    elif kind == 'camo':
        a = base('#6c6a48'); q = noise(n, 6, r, 3)
        for lo, c in ((.08, '#4a4b33'), (.24, '#2b2a22')): a[q > lo] = hexc(c)
        a[q < -.2] = hexc('#9b8f69')
    elif kind == 'puffer': a = base('#ffffff'); v = (y % 86) / 86.; a = a * (.55 + .5 * np.sin(v * np.pi) ** .6)[..., None]; soft = soft + .3 * noise(n, 22, r)
    elif kind == 'leather': a = base('#4a2c1c') * (1 + .7 * noise(n, 26, r))[..., None]
    else: raise ValueError(kind)
    return np.clip(a * (w * soft)[..., None], 0, 1)

WORDS = '국어 수학 역사 과학 지리 음악 미술 한자 옥편 사전 소설 시집 수필 요리 바둑 낚시 등산 여행 건강 세계사 한국사 물리 화학 영어 일본어 만화 동화 전집 철학 경제 문학 식물 동물 천문 지도 사진 목공 서예 불교 기독교 의학 법학 농업 원예 자수 뜨개 장기 야구 축구'.split()
BOOK = ['#7c1f22', '#1f3a5f', '#22513c', '#ece6d6', '#d9d2bf', '#c59a3a', '#2b2b30', '#5a3a28', '#8fa7b8', '#e3e0d8', '#b34a2c', '#41305a', '#d8c7a0', '#f0ede4', '#3f6f7c', '#a33b46', '#d3b13c', '#efeae0']
def spines(r, w=1024, h=1024, rows=16):
    """book backs lying on their side, one above the other, in columns"""
    im = Image.new('RGB', (w, h), '#1b1712'); cols = 4; cw = w // cols
    for c in range(cols):
        for k in range(rows):
            ph = h / rows; x0, y0, x1, y1 = c * cw, k * ph, (c + 1) * cw, (k + 1) * ph; col = BOOK[r.integers(0, len(BOOK))]; dark = hexc(col).mean() < .5; b = Image.new('RGB', (cw, int(ph)), col); d = ImageDraw.Draw(b)
            fg = ['#e9d9a0', '#f4f0e4', '#d8b45a'][r.integers(0, 3)] if dark else ['#1c1c20', '#8c1d1f', '#1e3b66'][r.integers(0, 3)]
            for q in ([.05, .93] if r.random() < .6 else []): d.rectangle([q * cw, 0, q * cw + cw * .02, ph], fg)
            if r.random() < .3: d.rectangle([cw * .66, 0, cw * .86, ph], ['#c33', '#d9b23c', '#2f5f8f', '#eee'][r.integers(0, 4)])
            t = WORDS[r.integers(0, len(WORDS))] + (f' {r.integers(1, 9)}' if r.random() < .3 else ''); fit(b, (cw * .12, ph * .2, cw * .62, ph * .8), t, ['song', 'sans', 'black', 'dohyeon'][r.integers(0, 4)], fg, 700 if False else 400, squeeze=1, align='l')
            fit(b, (cw * .8, ph * .34, cw * .91, ph * .66), WORDS[r.integers(0, len(WORDS))][:2], 'sans', fg)
            im.paste(b, (int(x0), int(y0)))
    a = np.asarray(im) / 255.; g = 1 + .22 * noise(w, 12, r)[:h] + r.normal(0, .03, (h, w)); yy = (np.arange(h) % (h / rows)) / (h / rows); a = a * (g * (.55 + .5 * np.sin(yy * np.pi)[:, None] ** .35))[..., None]; wear = noise(w, 60, r)[:h] > .42; a[wear] = a[wear] * .5 + .38; return a
def pages(r, n=256):
    y, x = np.mgrid[0:n, 0:n]; a = np.ones((n, n, 3)) * hexc('#d8cbab'); return a * (1 + .1 * np.repeat(r.normal(0, 1, (n, 1)), n, 1) + .3 * noise(n, 4, r))[..., None]
def covers(r, n=1024, k=4):
    im = Image.new('RGB', (n, n)); s = n // k
    for i in range(k * k):
        col = BOOK[r.integers(0, len(BOOK))]; b = Image.new('RGB', (s, s), col); d = ImageDraw.Draw(b); dark = hexc(col).mean() < .5; fg = '#f2ecda' if dark else '#22222a'; t = r.integers(0, 4)
        if t == 0: d.rectangle([s * .12, s * .45, s * .88, s * .9], BOOK[r.integers(0, len(BOOK))]); d.ellipse([s * .3, s * .5, s * .7, s * .85], BOOK[r.integers(0, len(BOOK))])
        elif t == 1:
            for q in range(7): d.polygon([(r.integers(0, s), r.integers(s // 2, s)) for _ in range(3)], BOOK[r.integers(0, len(BOOK))])
        elif t == 2: d.rectangle([s * .08, s * .08, s * .92, s * .92], outline=fg, width=3)
        else: d.rectangle([0, s * .62, s, s], BOOK[r.integers(0, len(BOOK))])
        fit(b, (s * .14, s * .12, s * .86, s * .34), WORDS[r.integers(0, len(WORDS))], ['song', 'black', 'brush', 'dohyeon'][r.integers(0, 4)], fg); im.paste(b, (i % k * s, i // k * s))
    a = np.asarray(im) / 255.; return a * (1 + .25 * noise(n, 10, r) + r.normal(0, .02, (n, n)))[..., None]

# ---- boards. Every one is worn a little: paper creases, drips, dust at the lower edge
def worn(im, r, k=1.):
    a = np.asarray(im.convert('RGB')) / 255.; h, w = a.shape[:2]; n = max(w, h); g = noise(n, 5, r)[:h, :w]; f = noise(n, 40, r)[:h, :w]; a = a * (1 + k * (.16 * g + .1 * f))[..., None]; e = np.minimum.reduce([np.arange(w)[None, :] + np.zeros((h, 1)), (w - 1 - np.arange(w))[None, :] + np.zeros((h, 1)), np.arange(h)[:, None] + np.zeros((1, w)), (h - 1 - np.arange(h))[:, None] + np.zeros((1, w))]); a = a * (1 - .28 * k * np.exp(-e / (h * .05)))[..., None]
    a = a * (1 - .12 * k * (np.arange(h) / h)[:, None] ** 3)[..., None]; return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
def card(lines, w, h, r, bg='#efe9da', box=None):
    """a piece of cardboard or paper written on with a marker: [text, colour, share of the height, face]"""
    im = Image.new('RGB', (w, h), bg); y = h * .07; tot = sum(l[2] for l in lines)
    for t, c, s, *f in lines: q = h * .86 * s / tot; fit(im, (w * .07, y + q * .06, w * .93, y + q * .94), t, f[0] if f else 'pen', c, jitter=.02, r=r); y += q
    if box: ImageDraw.Draw(im).rectangle([3, 3, w - 4, h - 4], outline=box, width=max(2, h // 40))
    return worn(im, r, 1.1)
def retro(text, sub, colour, w, h, r):
    """a board of 청춘1번가: white tin with a worn black line inside a wooden frame, brush letters, English below"""
    im = Image.new('RGB', (w, h), '#a8743d'); d = ImageDraw.Draw(im); b = int(h * .045)
    for i in range(0, h, 3): d.line([(0, i), (w, i + r.integers(-3, 4))], tuple(int(v) for v in (hexc('#a8743d') * 255 * r.uniform(.8, 1.12)).clip(0, 255)))
    d.rectangle([b, b, w - b, h - b], '#f0f1ee'); q = int(h * .11); d.rounded_rectangle([q, q, w - q, h - q], int(h * .1), outline='#1d1f24', width=max(3, h // 34))
    fit(im, (w * .1, h * .2, w * .9, h * (.66 if sub else .82)), text, 'brush', colour, jitter=.015, r=r)
    if sub: fit(im, (w * .24, h * .7, w * .76, h * .83), sub, 'sans', '#22242a')
    a = np.asarray(im).copy(); n = noise(max(w, h), 34, r)[:h, :w]; g = noise(max(w, h), 90, r)[:h, :w]; m = (n > .44) & (g > .1); a[m] = (a[m] * .35 + np.array([225, 226, 222]) * .65); rust = (n < -.52); a[rust] = a[rust] * .5 + np.array([120, 78, 48]) * .5
    return worn(Image.fromarray(a.astype('uint8')), r, .8)
def pack(S, W, H, out, name, by, q):
    """all pictures of S on one sheet out/name.webp, and where each lies in out/name.js"""
    g = 3; free = [(0, 0, W, H)]; at = {}
    for k in sorted(S, key=lambda k: -max(S[k].size)):
        w, h = S[k].width + g, S[k].height + g; b = min((f for f in free if f[2] >= w and f[3] >= h), key=lambda f: (min(f[2] - w, f[3] - h), max(f[2] - w, f[3] - h)), default=None)
        if not b: raise SystemExit('no room for ' + k + f' {sum(i.width * i.height for i in S.values()) / W / H:.2f}')
        x, y = b[:2]; at[k] = (x, y); new = []
        for a, e, c, f in free:
            if x >= a + c or x + w <= a or y >= e + f or y + h <= e: new.append((a, e, c, f)); continue
            if x > a: new.append((a, e, x - a, f))
            if x + w < a + c: new.append((x + w, e, a + c - x - w, f))
            if y > e: new.append((a, e, c, y - e))
            if y + h < e + f: new.append((a, y + h, c, e + f - y - h))
        free = [f for i, f in enumerate(new) if not any(j != i and q[0] <= f[0] and q[1] <= f[1] and q[0] + q[2] >= f[0] + f[2] and q[1] + q[3] >= f[1] + f[3] and (q != f or j < i) for j, q in enumerate(new))]
    im = Image.new('RGBA', (W, H), (150, 146, 138, 255))
    for k, (x, y) in at.items(): im.paste(Image.fromarray(np.pad(np.asarray(S[k].convert('RGBA')), ((0, g), (0, g), (0, 0)), mode='edge')), (x, y))
    im.save(f'{out}/{name}.webp', quality=q, method=6, exact=True); open(f'{out}/{name}.js', 'w').write('// Made by scripts/blender/dongmyo/' + by + ': where each picture lies on ' + name + '.webp [x, y, w, h].\nexport const WIDE = ' + f'{W}, HIGH = {H}, PIC = ' + json.dumps({k: [*at[k], *S[k].size] for k in at}, separators=(',', ':')) + ';\n'); print(os.path.getsize(f'{out}/{name}.webp'))

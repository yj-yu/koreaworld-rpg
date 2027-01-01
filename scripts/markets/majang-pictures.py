"""Puts the pictures and letters of Majang market on two sheets: python scripts/markets/majang-pictures.py RENDERS FONTS
   pictures.webp (colour): what scripts/blender/majang_meat.py, majang_rooms.py and majang_cattle.py rendered into RENDERS, and the picture wall
   letters.webp (grey): one distance field for every letter of the signboards in majang-signs.txt, in each face it is written in
   signs.json: where each letter lies and how wide it is, and the boards. sheet.json: where the pictures lie.
   FONTS holds NotoSansKR, NotoSerifKR (variable), BlackHanSans-, Jua-, YeonSung- and NanumBrushScript-Regular .ttf from github.com/google/fonts (SIL OFL 1.1).
   Needs pillow, numpy, scipy, fonttools."""
import hashlib, json, math, random, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import distance_transform_edt
from fontTools.ttLib import TTFont
ROOT = Path(__file__).resolve().parents[2]; SRC = Path(sys.argv[1]); OUT = ROOT / 'public/markets/majang'; OUT.mkdir(exist_ok=True); R = random.Random(5); N = np.random.default_rng(5)

# ---- letters: one cell for every letter in a face, drawn big where a board shows it big. A distance field stays sharp from close by
TXT = [l.rstrip() for l in open(Path(__file__).with_name('majang-signs.txt'), encoding='utf-8') if l.strip() and l[0] != '#']
FONTS = Path(sys.argv[2])
def face(f, w=None):
    t = ImageFont.truetype(str(FONTS / f), 240)
    if w: t.set_variation_by_axes([w])
    return t
FACE = {'H': face('NotoSansKR.ttf', 820), 'K': face('BlackHanSans-Regular.ttf'), 'R': face('Jua-Regular.ttf'), 'B': face('YeonSung-Regular.ttf'), 'P': face('NanumBrushScript-Regular.ttf'), 'S': face('NotoSerifKR.ttf', 800), 'L': face('NotoSansKR.ttf', 320), 'h': face('NotoSansKR.ttf', 700)}
KNOWS = {k: set(TTFont(FONTS / f.path.split('/')[-1]).getBestCmap()) for k, f in FACE.items()}
INK = dict(black=0x15161b, char=0x26272b, white=0xf4f4ef, cream=0xf1ead6, pale=0xd6d3ca, ice=0xdfeef2, silver=0xb9bdc0, grey=0x5d5f63, taupe=0x6b655e, slate=0x4b545c, navy=0x1a2d6e, royal=0x1f3fa8, blue=0x1d57b8, sky=0x2790d8, teal=0x1c7f78, green=0x1d7a45, forest=0x1f4a36, leaf=0x5da338, lime=0x8fb63a, meadow=0x7d9a52,
  yellow=0xf3c514, amber=0xe3a01c, gold=0xd9a531, straw=0xe6cf86, beige=0xd8c7a0, peach=0xf2cfa8, orange=0xe8641e, rust=0x8a4526, copper=0xb87848, brown=0x6d3f22, red=0xcf1f24, crimson=0xb0182c, wine=0x74182a, maroon=0x5f1620, pink=0xe88fae, lilac=0xb9a6cc, brick=0x9a5540, frost=0xe3e9ea, herd=0x8c9a62, field=0xb6b08c)
boards = []; need = {}; lane = None
def letters(face, t, tall):
    for c in t.replace(' ', ''): need[face + c] = max(need.get(face + c, 0), tall)
for n, l in enumerate(TXT):
    q = l.split(' ; '); h = q[0].split()
    if len(h) == 2: lane = h[0] + h[1]; continue
    a, b, lo, hi = map(float, h[:4]); g = h[4].split('/'); st, fr = 0, 0
    if len(g) > 1: k = g[1].split('.', 1); st = INK[k[0]]; fr = float('.' + k[1]) if len(k) > 1 else .27
    words = []; tel = 0
    for w in q[1:]:
        f = w.split('^'); t = f[0]; strip = t[0] == '_'; t = t.lstrip('_')
        if t[0] == '@': words.append([t] + [float(v) for v in f[1:5]]); continue
        while '#' in t: r = R.randrange(1000, 9999); t = t.replace('#', f'000-{r}' if tel % 2 == 0 else f'010-0000-{r}', 1); tel += 1      # exchange 000 belongs to nobody
        F = f[2] if len(f) > 2 else 'H'; how = f[6] if len(f) > 6 else ''; tall = (hi - lo) * (float(f[5]) if len(f) > 5 and f[5] else .3 * fr / .27 * .6 if strip else .5)
        if F in 'HR' and tall < .2: F = 'h'
        if F == 'H' and 'r' in how: F = 'K'
        if F == 'P' and tall > .28: F = 'B'
        t = ''.join(t); F2 = ''.join(F if ord(c) in KNOWS[F] or c == ' ' else 'H' if ord(c) in KNOWS['H'] else '?' for c in t); assert '?' not in F2, (t, F)
        for c, k in zip(t, F2): letters(k, c, tall)
        words.append([t, F if set(F2) <= {F} else F2, INK[f[1]], (1 if strip else 0) + (2 if 'r' in how else 0) + (4 if 'l' in how else 0) + (8 if 'v' in how else 0) + (16 if 'o' in how else 0)] + [float(v) for v in f[3:6]])
    boards.append([lane, a, b, lo, hi, INK[g[0]], st, fr, g[0] if g[0] in ('silver', 'brick', 'rust', 'pale') else 0, words])
# two pictures of one place put a board a metre or two apart: neighbours of one row share what they overlap, and the later one moves on when it would get too narrow
row = lambda p, q: min(p[4], q[4]) - max(p[3], q[3]) > .25 * min(p[4] - p[3], q[4] - q[3])
for k in {b[0] for b in boards}:
    B = sorted((b for b in boards if b[0] == k), key=lambda b: b[1] + b[2]); own = {id(b): b[2] - b[1] for b in B}
    for _ in range(6):
        for i, p in enumerate(B):
            for q in B[i + 1:i + 14]:
                o = p[2] - q[1]
                if o <= .02 or q[2] <= p[1] or not row(p, q): continue
                m = o / 2; p[2] = round(p[2] - min(m, max(0, p[2] - p[1] - own[id(p)] * .8)), 2); q[1] = round(q[1] + min(m, max(0, q[2] - q[1] - own[id(q)] * .8)), 2); o = p[2] - q[1]
                if o > .02: q[1] = round(q[1] + o, 2); q[2] = round(q[2] + o, 2)
TRADE = ['한우', '축산', '한우 전문']      # over the name on the signs that hang out
for c in '0123456789북남서': letters('h', c, .1)
for c in ''.join(TRADE) + ''.join(q[0] for b in boards for q in b[9] if q[0][0] != '@' and not q[3] & 1 and len(q[0]) < 9): letters('H' if ord(c) > 0x3000 else 'h', c, .1)
PAD, W, BIG, SMALL = 4, 1024, 38, 24; cells = []; same = {k: 'H' + k[1] for k in need if k[0] == 'h' and 'H' + k[1] in need}      # small print shares the big letter where there is one
for k, tall in need.items():
    if k in same: continue
    f = FACE[k[0]]; px = BIG if tall > .2 else SMALL; s = 240 / px; x0, y0, x1, y1 = f.getbbox(k[1], anchor='ls'); w, h = math.ceil((x1 - x0) / s) + 2 * PAD, math.ceil((y1 - y0) / s) + 2 * PAD; S8 = 8; im = Image.new('L', (w * S8, h * S8)); ff = FACE[k[0]].font_variant(size=px * S8)
    if k[0] in 'HSLh': ff.set_variation_by_axes([{'H': 820, 'S': 800, 'L': 320, 'h': 700}[k[0]]])
    ImageDraw.Draw(im).text((PAD * S8 - x0 / s * S8, PAD * S8 - y0 / s * S8), k[1], 255, ff, anchor='ls'); a = np.asarray(im) > 127; d = distance_transform_edt(a) - distance_transform_edt(~a); d = d.reshape(h, S8, w, S8).mean((1, 3)) / S8
    cells.append((k, np.clip(np.round((127.5 + d / PAD * 127.5) / 4) * 4, 0, 255).astype(np.uint8), px, round(x0 / 240 - PAD / px, 4), round(-y1 / 240 - PAD / px, 4), round(f.getlength(k[1]) / 240, 4)))
cells.sort(key=lambda c: (-c[1].shape[0], -c[1].shape[1])); shelves = []; H = 0; sheet = np.zeros((2048, W), np.uint8); glyphs = {}
for k, a, px, ox, oy, adv in cells:
    h, w = a.shape; q = next((q for q in shelves if q[2] + w <= W and h <= q[1]), None)
    if not q: q = [H, h, 0]; shelves.append(q); H += h
    sheet[q[0]:q[0] + h, q[2]:q[2] + w] = a; glyphs[k] = [q[2], q[0], w, h, px, ox, oy, adv]; q[2] += w
for k, o in same.items(): glyphs[k] = glyphs[o]
H = math.ceil(H / 32) * 32; Image.fromarray(sheet[:H]).save(OUT / 'letters.webp', lossless=True, method=6); print('letters', len(glyphs), W, H, 'boards', len(boards))
json.dump({'v': hashlib.md5((OUT / 'letters.webp').read_bytes()).hexdigest()[:8], 'size': [W, H], 'pad': PAD, 'say': {'trade': TRADE, 'post': list('북남서')}, 'glyphs': glyphs, 'boards': boards}, open(OUT / 'signs.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ---- pictures
def noise(w, h, s, seed=0, oct=5):
    g = np.random.default_rng(seed); a = np.zeros((h, w)); k = 1.
    for o in range(oct): q = max(1, int(s / 2 ** o)); small = Image.fromarray((g.random((h // q + 3, w // q + 3)) * 255).astype(np.uint8)); a += k * np.asarray(small.resize((w, h), Image.BICUBIC), float) / 255; k *= .5
    return (a - a.min()) / (a.max() - a.min())
def view(k):
    """a rendered meadow as an old print shows it: a little darker, less green"""
    a = np.asarray(Image.open(SRC / (k + '.png')).convert('RGB'), float) / 255; g = a.mean(2, keepdims=True); a = np.clip(a * .82 + g * .18, 0, 1) ** 1.18 * np.array([.98, .97, .88]); return Image.fromarray((a * 255).astype(np.uint8))
def part(w, h):
    v = view(R.choice(['herd', 'field', 'field'])); k = v.height; ww = min(v.width, int(k * w / h)); x = R.randrange(0, v.width - ww + 1); return v.crop((x, 0, x + ww, k)).resize((w, h), Image.LANCZOS)
def wall(w, h):
    """the picture wall: grey plaster, broken open at two places onto a meadow, and old framed photographs"""
    a = 158 + (noise(w, h, 60, 3)[..., None] - .5) * 40 + (noise(w, h, 5, 4, 3)[..., None] - .5) * 16 + np.array([-4, 0, 8]); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for x, ww in ((40, 170), (590, 200)):
        y, hh = 14, h - 34
        for i in range(-1, hh // 7 + 2):
            for j in range(-1, ww // 15 + 2):
                e = i < 1 or i > hh // 7 - 1 or j < 1 or j > ww // 15 - 1
                if e and R.random() < .86: c = R.choice([(156, 74, 52), (138, 60, 44), (176, 98, 74), (120, 52, 40)]); X = x + j * 15 + (i % 2) * 7; Y = y + i * 7; d.rectangle((X, Y, X + 13, Y + 5), c); d.line((X, Y + 6, X + 13, Y + 6), (84, 60, 54))
        m = part(ww - 26, hh - 14); im.paste(m, (x + 15, y + 8)); d.line((x + 15, y + 8, x + ww - 12, y + 8), (50, 40, 36), 2)
    for x, y, ww, hh in ((250, 22, 130, 84), (420, 30, 120, 70), (840, 24, 140, 82)):
        d.rectangle((x + 4, y + 5, x + ww + 5, y + hh + 6), (118, 120, 126)); d.rectangle((x, y, x + ww, y + hh), (104, 66, 34)); d.rectangle((x + 3, y + 3, x + ww - 3, y + hh - 3), (150, 104, 58)); m = part(ww - 14, hh - 14).convert('L'); g = np.asarray(m, float) * .75 + 20 + N.normal(0, 7, (hh - 14, ww - 14)); im.paste(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).convert('RGB'), (x + 7, y + 7))
    return im
W2, H2 = 1024, 1008; S = Image.new('RGB', (W2, H2), (120, 120, 120)); P = {}
def put(k, im, x, y, w, h): S.paste(im.convert('RGB').resize((w, h), Image.LANCZOS), (x, y)); P[k] = [x, y, w, h]
LIFT = {'bright': 1.75, 'white': 1.75, 'glazed': 1.5, 'passage': 1.3, 'offal': 1.05}   # the rooms came out darker than the tubes in the market make them
get = lambda k: Image.open(SRC / (k + '.png')).convert('RGB').point([min(255, round(255 * (1 - (1 - v / 255) ** LIFT.get(k, 1)))) for v in range(256)] * 3)
put('beef', get('beef'), 0, 0, 512, 96); put('pork', get('pork'), 512, 0, 512, 96); put('loose', get('loose'), 0, 96, 512, 96); put('heap', get('heap').crop((10, 10, 512, 338)), 512, 96, 256, 168); put('offal', get('offal').crop((10, 10, 512, 338)), 768, 96, 256, 168)
def screen(w, h):
    """the lit price list on a case: small pictures of cuts, lines under them that cannot be read"""
    im = Image.new('RGB', (w * 2, h * 2), (244, 244, 240)); d = ImageDraw.Draw(im); b = get('beef'); p = get('pork'); d.rectangle((0, 0, w * 2, 12), (170, 26, 32)); n = 6; c = w * 2 / n
    for i in range(n):
        src = (b if i % 2 else p); q = src.crop((int((.5 + i) * 127) - 54, 12, int((.5 + i) * 127) + 54, 160)); im.paste(q.resize((int(c - 14), 62)), (int(i * c + 7), 20))
        for k in range(3): ww = R.uniform(.4, .8) * (c - 14); d.rectangle((i * c + 7, 92 + k * 15, i * c + 7 + ww, 99 + k * 15), (190, 30, 34) if k == 1 else (70, 70, 74))
    return im
put('screen', screen(256, 72), 0, 192, 256, 72); t = view('tree'); put('tree', t.crop((0, 60, 512, 204)), 256, 192, 256, 72); put('herd', view('herd'), 0, 864, 512, 144); put('field', view('field'), 512, 864, 512, 144)
for i, k in enumerate(['bright', 'white', 'glazed', 'passage']): put(k, get(k), i % 2 * 512, 264 + i // 2 * 236, 512, 236)
put('wall', wall(1024, 160), 0, 736, 1024, 128); S = S.crop((0, 0, W2, H2)); S.save(OUT / 'pictures.webp', quality=86, method=6)
json.dump({'pictures': {'size': [W2, H2], **P}}, open(OUT / 'sheet.json', 'w'), separators=(',', ':')); print({f.name: f.stat().st_size for f in OUT.iterdir()})

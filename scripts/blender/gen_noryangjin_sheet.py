#!/usr/bin/env python3
"""Packs the seafood renders and draws signs, boards and boxes of the fish market.

  python3 scripts/blender/gen_noryangjin_sheet.py RENDER_DIR FONT_DIR

RENDER_DIR is what gen_noryangjin_seafood.py wrote. FONT_DIR holds BlackHanSans, DoHyeon, Jua, NanumPenScript, NanumBrushScript,
GothicA1-Black, GothicA1-Bold (SIL OFL 1.1, from Google Fonts); only drawn letters end up in the picture. Writes
public/markets/sheets/seafood.webp + .js (shared by all markets) and public/markets/noryangjin/sheet.webp + sheet.js.
The names on the signs are the real ones of public/markets/noryangjin-signs.js, in the colours and the lettering of the real lit boxes.
The digits below them are nobody's telephone number: there is no exchange 0000.
"""
import base64, json, math, random, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
SRC, FD = sys.argv[1:3]; R = random.Random(4); N = np.random.default_rng(4)
F = dict(black='BlackHanSans-Regular', do='DoHyeon-Regular', jua='Jua-Regular', pen='NanumPenScript-Regular', brush='NanumBrushScript-Regular', goth='GothicA1-Black', bold='GothicA1-Bold')
font = lambda f, s: ImageFont.truetype(f'{FD}/{F[f]}.ttf', int(s))

def lively(im, g=1.22, c=1.08, s=1.06): a = np.asarray(im.convert('RGB'), float) / 255; im = Image.fromarray((np.clip(a, 0, 1) ** (1 / g) * 255).astype('uint8')); return ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(c)).enhance(s).filter(ImageFilter.UnsharpMask(1, 60, 2))
def grain(im, k=4, blot=6):
    w, h = im.size; a = np.asarray(im.convert('RGB'), float); b = np.asarray(Image.fromarray((N.random((max(2, h // 12), max(2, w // 12))) * 255).astype('uint8')).resize((w, h), 3), float) / 255 - .5; return Image.fromarray(np.clip(a + N.normal(0, k, (h, w, 1)) + b[..., None] * 2 * blot, 0, 255).astype('uint8'))
def text(im, box, s, f, ink, grow=1., edge=None, ew=0, turn=0, hold=None):
    """fills the box with the words"""
    x0, y0, x1, y1 = box; k = 4; W, H = int((x1 - x0) * k), int((y1 - y0) * k); size = H * 1.2 * grow
    while True:
        q = font(f, size); b = q.getbbox(s, stroke_width=ew * k)
        if b[2] - b[0] <= W and b[3] - b[1] <= H or size < 12: break
        size *= .95
    L = Image.new('L', (W, H), 0); E = Image.new('L', (W, H), 0); at = ((W - b[2] - b[0]) / 2, (H - b[3] - b[1]) / 2); ImageDraw.Draw(L).text(at, s, font=q, fill=255)
    if edge: ImageDraw.Draw(E).text(at, s, font=q, fill=255, stroke_width=ew * k)
    for m, c in ((E, edge), (L, ink)):
        if c:
            if turn: m = m.rotate(turn, 3)
            im.paste(Image.new('RGB', (W // k, H // k), c), (int(x0), int(y0)), m.resize((W // k, H // k), 1))

# ---- seafood, 20 cells and a strip of materials
CELLS = 'mackerel croaker bream hairtail salmon ice conch clam oyster scallop abalone razor squirt squid octopus shrimp bluecrab kingcrab flattop rocktop'.split()
S = Image.new('RGB', (1024, 1024), '#808080'); out = {}
for i, n in enumerate(CELLS):
    S.paste(lively(Image.open(f'{SRC}/{n}.png')), (i % 4 * 256, i // 4 * 192)); g = np.array(json.load(open(f'{SRC}/{n}.json'))); g = np.pad(g, 1, mode='edge'); g = sum(g[a:a + 13, b:b + 17] * (4 if a == b == 1 else 1) for a in range(3) for b in range(3)) / 12; g -= g.min(); up = float(g.max()); out[n] = dict(at=i, w=.56, d=.42, up=round(up, 3), view='top', h=base64.b64encode((g / max(up, 1e-6) * 255).round().astype('uint8').tobytes()).decode())
def foam(w, h, lid=True):
    im = Image.new('RGB', (w, h), '#e9ecea'); d = ImageDraw.Draw(im)
    for _ in range(w * h // 9): x, y = R.random() * w, R.random() * h; d.ellipse((x, y, x + 2.4, y + 2.4), outline=R.choice(('#dfe3e1', '#f6f8f7', '#e3e6e4')))
    if lid: d.line((0, h * .27, w, h * .27), fill='#aeb6b6', width=1); d.line((0, h * .27 + 1, w, h * .27 + 1), fill='#f8faf9', width=1)
    d.line((0, h - 1, w, h - 1), fill='#b5bcbc'); return grain(im, 2, 4)
def basket(w, h, c, dark):
    im = Image.new('RGB', (w, h), c); d = ImageDraw.Draw(im)
    for x in range(3, w - 2, 5):
        for y in range(int(h * .24), h - 5, 7): d.rectangle((x, y, x + 2, y + 4), fill=dark)
    d.rectangle((0, 0, w, h * .13), fill=tuple(min(255, int(v * 1.18) + 14) for v in Image.new('RGB', (1, 1), c).getpixel((0, 0)))); return grain(im, 3, 7)
def carton(w, h):
    im = Image.new('RGB', (w, h), '#b48a58'); d = ImageDraw.Draw(im); d.rectangle((w * .44, 0, w * .56, h), fill='#c9a878'); d.line((0, h * .5, w * .4, h * .5), fill='#9b7446'); d.rectangle((w * .08, h * .2, w * .34, h * .42), outline='#7c5a34'); text(im, (w * .62, h * .3, w * .94, h * .66), '냉동', 'goth', '#5b3f6e'); return grain(im, 4, 8)
def sack(w, h, bg, net, src='clam'):
    im = lively(Image.open(f'{SRC}/{src}.png')).crop((0, 0, w, h)); d = ImageDraw.Draw(im)
    for i in range(-h, w + h, 5): d.line((i, 0, i + h, h), fill=net); d.line((i + h, 0, i, h), fill=net)
    return Image.blend(im, Image.new('RGB', (w, h), bg), .18)
def steel(w, h): im = Image.new('RGB', (w, h), '#aeb6ba'); a = np.asarray(im, float) + N.normal(0, 7, (1, w, 1)) + np.linspace(14, -20, h)[:, None, None]; return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
PLAIN = [('foam', foam(128, 64)), ('foam2', foam(128, 64, False)), ('basket-red', basket(128, 64, '#c22a2c', '#6e1013')), ('basket-brown', basket(128, 64, '#6b3a26', '#2f170d')), ('crate-blue', basket(128, 64, '#2358a8', '#0e2c60')), ('sack', sack(128, 64, '#3a1c18', '#a8322a')), ('carton', carton(128, 64)), ('steel', steel(128, 64))]; plain = {}
for i, (n, im) in enumerate(PLAIN): S.paste(im, (i * 128, 960)); plain[n] = [i * 128, 960, 128, 64]
S.save('public/markets/sheets/seafood.webp', quality=86, method=6)
open('public/markets/sheets/seafood.js', 'w').write('// Seafood seen from above, made by scripts/blender/gen_noryangjin_seafood.py and gen_noryangjin_sheet.py. at: cell of 256 x 192 in seafood.webp,\n// w, d: metres, up: height of the relief, h: 17 x 13 bytes from the far edge, 255 = up\nexport default {\n' + ''.join(f"  {k}: {{ at: {v['at']}, w: {v['w']}, d: {v['d']}, up: {v['up']}, view: 'top', h: '{v['h']}' }},\n" for k, v in out.items()) + '};\n// boxes and baskets from the side: x, y, width, height in pixels\nexport const plain = ' + json.dumps(plain) + ';\n')

# ---- the market's own sheet
W, H = 1024, 0; bag = []; cells = {}
def add(n, im): bag.append((n, im.convert('RGB')))
def at(n, im, *_): add(n, im)
SIGNS = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import * as m from './public/markets/noryangjin-signs.js'; console.log(JSON.stringify({ names: m.NAMES, tall: m.TALL, wide: m.WIDE, front: m.FRONT, hang: m.HANG.map(h => h[0]) }))"], capture_output=True, text=True, check=True).stdout)
for n in ('sidemix', 'sidebig', 'sideflat', 'sidecrab'): im = Image.open(f'{SRC}/{n}.png').convert('RGB').resize((256, 118), 1).crop((0, 12, 256, 108)); a = np.asarray(lively(im, 1.35), float); a *= np.linspace(1.25, .82, 96)[:, None, None]; add(n, Image.fromarray(np.clip(a, 0, 255).astype('uint8')))
# lit panels: one colour a trade, the name in a bold narrow gothic with an edge, spread over the whole width whether it has two letters or five
TONE = dict(live=('#1c17d6', '#ffee3c', '#0c0a80'), fresh=('#5cc21c', '#c04be0', '#f6fff0'), shell=('#f0790c', '#ffffff', '#3a24c4'), frozen=('#b514b4', '#fbeffc', '#6a0a72'))
def glow(w, h, bg, seed=0): # tubes behind a sheet of plastic: brighter in the middle, dust in the corners
    a = np.asarray(Image.new('RGB', (w, h), bg), float); yy, xx = np.mgrid[0:h, 0:w]; r = np.random.default_rng(seed); k = .90 + .16 * np.exp(-((xx - w * r.uniform(.35, .65)) / (w * .5)) ** 2) + .03 * np.cos(yy * 2 * math.pi / 13); return np.clip(a * k[..., None], 0, 255)
def spread(im, box, s, f, ink, edge=None, ew=1., fill=.93):
    x0, y0, x1, y1 = box; k = 6; W, H = int((x1 - x0) * k), int((y1 - y0) * k); q = font(f, H * 1.25); L, E = (Image.new('L', (W, H), 0) for _ in 'le'); n = len(s); slot = W / n
    lo, hi = q.getbbox('훌')[1], q.getbbox('훌')[3]
    for i, c in enumerate(s):
        b = q.getbbox(c); cw = b[2] - b[0]; g = Image.new('L', (cw + 8, hi - lo + 8), 0); ImageDraw.Draw(g).text((4 - b[0], 4 - lo), c, font=q, fill=255); tw = min(slot * fill * (.72 if c.isdigit() else 1), cw * H / (hi - lo) * 1.06); g = g.resize((max(1, int(tw)), H), 1); L.paste(g, (int(slot * (i + .5) - tw / 2), 0), g)
    if s == '大信': # no Chinese letters in these fonts: drawn stroke by stroke
        d = ImageDraw.Draw(L); w = int(H * .13); P = lambda ox, pts: d.line([(ox + a * H, b * H) for a, b in pts], fill=255, width=w, joint='curve'); a, b = W * .06, W * .54
        for q in ([(.05, .34), (1.1, .34)], [(.57, .02), (.55, .45), (.1, .97)], [(.58, .4), (1.08, .97)]): P(a, q)
        for q in ([(.32, .02), (.05, .5)], [(.22, .3), (.22, .98)], [(.7, .0), (.8, .12)], [(.4, .2), (1.15, .2)], [(.5, .36), (1.05, .36)], [(.5, .51), (1.05, .51)], [(.5, .67), (1.05, .67), (1.05, .93), (.5, .93), (.5, .67)]): P(b, q)
    if edge: E = L.filter(ImageFilter.MaxFilter(int(ew * k) * 2 + 1))
    for m, c in ((E, edge), (L, ink)):
        if c: im.paste(Image.new('RGB', (W // k, H // k), c), (int(x0), int(y0)), m.resize((W // k, H // k), 1))
for i, (t, s) in enumerate(SIGNS['names']): # as a small picture only for boxes far away
    bg, ink, edge = TONE[t]
    if t == 'live' and i % 7 == 3: ink, edge = '#fbfbd0', '#0c0a80' # some have paler letters
    if t == 'fresh' and i % 3 == 1: ink = '#7a3fe0'
    if t == 'shell' and i % 4 == 2: ink, edge = '#4a30d8', '#ffffff'
    im = Image.fromarray(glow(44, 18, bg, i).astype('uint8')); spread(im, (3, 2, 41, 16), s, 'black', ink, edge, .6), add(f'n-{t}-{s}', im)
for t in TONE: add('bg-' + t, Image.fromarray(glow(64, 40, TONE[t][0], 3).astype('uint8'))) # the lit sheet without words
# letters that stay sharp however close one stands: how far each point is from the edge of the letter, .5 on the edge itself. The shader cuts them out
def edge_map(a, r): # a: True inside; distance to the edge up to r, by rows and then by columns
    def to(b): # distance to the nearest True
        g = np.full(b.shape, 9e3); run = np.full(b.shape[0], 9e3)
        for x in range(b.shape[1]): run = np.where(b[:, x], 0, run + 1); g[:, x] = run
        run[:] = 9e3
        for x in range(b.shape[1] - 1, -1, -1): run = np.where(b[:, x], 0, run + 1); g[:, x] = np.minimum(g[:, x], run)
        P = np.pad(g, ((r, r), (0, 0)), constant_values=9e3); return np.sqrt(np.min([P[r + k:P.shape[0] - r + k] ** 2 + k * k for k in range(-r, r + 1)], 0))
    return np.clip(.5 + (to(~a) - to(a)) / (2 * r), 0, 1)
def outline(L, pad, k): return Image.fromarray((edge_map(np.asarray(L) > 127, pad * k) * 255).astype('uint8')).resize((L.width // k, L.height // k), 4).convert('RGB')
PAD, TALLNESS, K = 5, 46, 8
def letter(c, f='black'):
    h = (TALLNESS - 2 * PAD) * K; q = font(f, h * 1.25); lo, hi = q.getbbox('훌')[1], q.getbbox('훌')[3]; b = q.getbbox(c); w = int(min(1.08, (b[2] - b[0]) / (hi - lo)) * h); hanja = c in '大信'
    if hanja: w = int(h * 1.02)
    g = Image.new('L', (w, h), 0)
    if hanja:
        d = ImageDraw.Draw(g); t = int(h * .13)
        for q in {'大': ([(.03, .34), (.97, .34)], [(.5, .02), (.48, .45), (.06, .97)], [(.5, .4), (.96, .97)]), '信': ([(.27, .02), (.04, .5)], [(.19, .3), (.19, .98)], [(.58, .0), (.68, .12)], [(.34, .2), (.99, .2)], [(.42, .36), (.92, .36)], [(.42, .51), (.92, .51)], [(.42, .67), (.92, .67), (.92, .93), (.42, .93), (.42, .67)])}[c]: d.line([(a * w, e * h) for a, e in q], fill=255, width=t, joint='curve')
    else: a = Image.new('L', (b[2] - b[0] + 8, hi - lo + 8), 0); ImageDraw.Draw(a).text((4 - b[0], 4 - lo), c, font=q, fill=255); g = a.resize((w, h), 1)
    W = (w // K + 2 * PAD) * K; L = Image.new('L', (W, TALLNESS * K), 0); L.paste(g, ((W - w) // 2, PAD * K)); return outline(L, PAD, K)
for c in sorted(set(''.join(s for _, s in SIGNS['names'])) | set(''.join([*SIGNS['tall'], *SIGNS['wide'], *SIGNS['hang']])) | set('0123456789-')): add('g-' + c, letter(c))
def strip(n, s, f, w, h, pad): # a whole line in small letters
    k = 6; L = Image.new('L', (w * k, h * k), 0); size = h * k
    while True:
        q = font(f, size); b = q.getbbox(s)
        if b[2] - b[0] <= (w - 2 * pad) * k and b[3] - b[1] <= (h - 2 * pad) * k: break
        size -= 2
    ImageDraw.Draw(L).text(((w * k - b[2] - b[0]) / 2, (h * k - b[3] - b[1]) / 2), s, font=q, fill=255); add(n, outline(L, pad, k))
for k in range(5): strip(f'p-{k}', '010-0000-%04d' % N.integers(1000, 9999), 'bold', 168, 24, 3)
for s, v in SIGNS['wide'].items():
    if len(v) > 2: strip('w-' + s, v[2], 'black', 168, 24, 3)
for k, s in (('live', '활어'), ('fresh', '선어'), ('shell', '패류'), ('frozen', '냉동')): strip('h-' + k, s, 'goth', 72, 40, 4)
im = Image.new('RGB', (64, 40), '#dfe5e8'); d = ImageDraw.Draw(im); [d.line((4, y, 60, y), fill='#ffffff', width=3) or d.line((4, y + 3, 60, y + 3), fill='#a9b2b8') for y in (7, 16, 25, 34)]; [d.rectangle((x, 3, x + 2, 37), fill='#8d979e') for x in (10, 31, 52)]; add('tubes', im) # a box whose sheet was taken off
for k, s in (('dried', '건어물'), ('salted', '젓갈'), ('knife', '칼'), ('fried', '튀김')): im = Image.new('RGB', (48, 28), '#000000'); text(im, (2, 3, 46, 25), s, 'goth', '#ffffff'); add('t-' + k, im)
for c in '0123456789-ABCDE': im = Image.new('RGB', (18, 28), '#000000'); text(im, (1, 3, 17, 25) if c != '-' else (4, 9, 14, 19), c, 'goth', '#ffffff'); add('dash' if c == '-' else 'd' + c if c.isdigit() else 'L' + c, im)
im = Image.new('RGB', (28, 28), '#000000'); text(im, (1, 2, 27, 26), '남', 'goth', '#ffffff'); add('nam', im); add('plain', Image.new('RGB', (8, 8), '#ffffff'))
for n in (1, 2, 3): im = Image.new('RGB', (64, 28), '#1d3f78'); text(im, (4, 3, 60, 25), f'남{n}문', 'goth', '#ffffff'); add(f'south{n}', im)
def simple(n, s, w, h, bg, ink, f='goth', pad=5, frame=None): im = Image.new('RGB', (w, h), bg); text(im, (pad, pad - 1, w - pad, h - pad + 1), s, f, ink); d = ImageDraw.Draw(im); frame and d.rectangle((1, 1, w - 2, h - 2), outline=frame); add(n, grain(im, 2, 3))
simple('nosmoke', '금연구역', 64, 28, '#f3f4f2', '#c4252b', 'goth', 5, '#c4252b')
# boards of white foam with a marker, written by hand
for i, (a, b) in enumerate([('자연산 광어', '도다리'), ('산낙지', '낙지 문어'), ('활전복', '참소라'), ('대방어', '부위별'), ('제철 꽃게', '암 수'), ('참돔', '농어'), ('생물 고등어', '손질 해 드림'), ('은갈치', '국내산'), ('생새우', '왕새우'), ('회 떠 드립니다', '포장')]):
    im = foam(102, 48, False); d = ImageDraw.Draw(im); c = ('#1c3f9c', '#b3262a', '#20242c')[i % 3]; text(im, (5, 2, 97, 30), a, ('pen', 'brush')[i % 2], c, 1, c, .35, R.uniform(-2, 2)); text(im, (22, 29, 80, 46), b, 'pen', '#c23a2c' if i % 3 != 1 else '#1c3f9c', 1, None, 0, R.uniform(-3, 3)); add(f'hand{i}', im.resize((92, 43), 1))
# printed boards, red with yellow letters and yellow with red ones, tied to the stands
for i, (s, bg, ink) in enumerate([('살아있는 꽃게', '#b8141c', '#ffe23a'), ('킹크랩 대게', '#f4d722', '#c0141c'), ('도다리 세꼬시', '#c01820', '#ffe64a'), ('산낙지', '#ffdc28', '#1a1a1a'), ('참소라 전복', '#17348c', '#ffffff'), ('대방어', '#c4161c', '#ffffff'), ('동태포 대구포', '#a8d21e', '#c2147a'), ('민어', '#c0141c', '#ffe64a')]): im = Image.new('RGB', (102, 31), bg); spread(im, (5, 4, 97, 27), s.replace(' ', ''), ('black', 'do', 'black', 'black')[i % 4], ink); add(f'red{i}', grain(im, 3, 10))
# boards with round plates of sliced fish under a blue head, on many counters
dish = lively(Image.open(f'{SRC}/sashimi.png').convert('RGB'), 1.15)
def plates(w, h, head, words, nx, ny, bg='#eef1ee'):
    im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); d.rectangle((0, 0, w, 15), fill=head); text(im, (5, 2, w - 5, 14), words, 'goth', '#ffffff'); cw, ch = w / nx, (h - 17) / ny; NAMES = ['모둠회', '대방어', '광어', '참돔', '연어', '도미', '농어', '우럭']
    for i in range(nx * ny):
        x, y = i % nx * cw, 17 + i // nx * ch; q = dish.rotate(R.choice((0, 180, 8, -8)), 3, fillcolor='#4a4c50').resize((int(cw - 5), int(ch - 11)), 1); q = ImageEnhance.Color(ImageEnhance.Brightness(q).enhance(R.uniform(.92, 1.15))).enhance(R.uniform(.7, 1.3)); m = Image.new('L', q.size, 0); ImageDraw.Draw(m).ellipse((0, 0, q.width - 1, q.height - 1), fill=255); im.paste(q, (int(x + 2.5), int(y)), m); text(im, (x + 6, y + ch - 11, x + cw - 6, y + ch - 1), NAMES[(i + nx) % 8], 'bold', '#23262c')
    return grain(im, 2, 4)
add('plates0', plates(96, 112, '#1f5fb4', '제철 모둠회', 2, 3)); add('plates1', plates(160, 64, '#18345f', '포장 모둠회', 4, 1, '#26303c')); add('plates2', plates(96, 112, '#0f7a58', '오늘의 회', 2, 3, '#f6f4ec'))
# signs of the restaurants upstairs
for n, s, f in (('fee', '상차림 5,000원', 'goth'), ('menu0', '모둠회 매운탕', 'goth'), ('menu1', '초밥 회덮밥', 'do')): strip('m-' + n, s, f, 144, 34, 4)
for n, v in SIGNS['front'].items(): strip('e-' + n, n, v[2], 150, 36, 4)
# the same foam boxes after a few trips: tape, a strap, a label, brown marks
for n, c in (('foamA', '#2f78c8'), ('foamB', '#c8453a')):
    im = foam(72, 32); d = ImageDraw.Draw(im); d.rectangle((0, 7, 72, 11), fill=c) if n == 'foamA' else [d.rectangle((x, 0, x + 2, 32), fill=c) for x in (18, 52)]; d.rectangle((30, 14, 46, 26), fill='#f7f5ea', outline='#9aa0a0'); [d.line((32, y, 44 - y % 5, y), fill='#4a5058') for y in (17, 20, 23)]
    for _ in range(9): x, y = R.random() * 72, R.random() * 32; d.ellipse((x, y, x + R.uniform(1, 5), y + R.uniform(1, 2.5)), fill='#c9c0ac')
    add(n, grain(im, 3, 12))
for n in ('foamC', 'foamD'): # a worn one with a printed side, and one gone yellow
    im = foam(72, 32); d = ImageDraw.Draw(im)
    if n == 'foamC': text(im, (8, 12, 64, 25), '수산물', 'goth', '#3565a8'); d.line((8, 28, 64, 28), fill='#3565a8')
    else: im = Image.fromarray(np.clip(np.asarray(im, float) * [.93, .90, .80], 0, 255).astype('uint8')); d = ImageDraw.Draw(im); d.polygon([(60, 0), (72, 0), (72, 9)], fill='#6d6a5e'); d.rectangle((6, 0, 11, 32), fill='#d8c48a')
    add(n, grain(im, 4, 16))
STACKS = [('stack', [0, 1, 2, 3, 4, 5]), ('stack2', [2, 0, 6, 3, 7, 0])]
for name, kinds in STACKS:
  im = Image.new('RGB', (64, 96)) # six of them on top of each other, for stacks further off
  for q, i in enumerate(kinds):
      b = grain(foam(64, 16), 3, 8); d = ImageDraw.Draw(b); w = [0, 3, -2, 1, -3, 2, 4, -4][i]
      if i == 6: text(b, (14, 4, 50, 13), '수산물', 'goth', '#3565a8')
      if i == 7: b = Image.fromarray((np.asarray(b, float) * [.92, .88, .77]).astype('uint8')); d = ImageDraw.Draw(b)
      if i in (1, 4): d.rectangle((0, 5, 64, 7), fill=('#2f78c8', '#c9a23a')[i > 2])
      if i in (2, 5): [d.rectangle((x, 0, x + 1, 16), fill='#c8453a') for x in (14, 48)]
      if i % 2: d.rectangle((26 + w * 3, 6, 36 + w * 3, 13), fill='#f7f5ea', outline='#8a9090')
      d.line((0, 15, 64, 15), fill='#7e8686'); d.line((0, 14, 64, 14), fill='#b4bab9'); a = np.asarray(b, float) * [.94, 1, .86, .97, .9, 1, 1, .92][i]; im.paste(Image.fromarray(np.clip(a, 0, 255).astype('uint8')), (0, q * 16))
  add(name, im)
# small price cards standing in the goods: how it is sold, no made up price
X0 = Y0 = x = y = 0
for n, s, e in (('zone-live', '활어 판매장', 'Raw Fish Stores'), ('sale', '경매장', 'Auction Area')): # sky blue lit plates across the aisles
    im = Image.new('RGB', (192, 24), '#54bfe2'); d = ImageDraw.Draw(im); d.polygon([(0, 0), (42, 0), (34, 24), (0, 24)], fill='#eef7fa'); text(im, (3, 7, 34, 17), '노량진', 'goth', '#2b4f86'); text(im, (54, 3, 122, 21), s, 'goth', '#ffffff'); text(im, (128, 7, 186, 18), e, 'bold', '#ffffff'); add(n, im)
for i, s in enumerate(['국내산', '1kg', '한 마리', '생물', '한 상자', '자연산', '제철', '수입산', '활', '손질', '특', '당일', '한 접시', '양식']): im = Image.new('RGB', (48, 32), '#f8f9f7'); d = ImageDraw.Draw(im); d.rectangle((0, 0, 47, 8), fill=('#1d55b0', '#c4252b', '#1f8a4a')[i % 3]); text(im, (4, 11, 44, 30), s, ('goth', 'jua')[i % 2], '#16181c'); add(f'tag{i}', im.resize((42, 28), 1))
for i, (n, s, bg, ink) in enumerate([('up2', '2층 식당가', '#17335f', '#ffffff'), ('gate', '수산시장 입구', '#e9e0c4', '#1d4f8f')]): im = Image.new('RGB', (112, 28), bg); text(im, (7, 4, 105, 25), s, ('goth', 'do')[i], ink); at(n, grain(im, 2, 3), X0 + i * 112, Y0 + 128)
for i, (n, s, bg, ink) in enumerate([('banner1', '노량진수산시장은', '#2f8fd0', '#ffffff'), ('banner2', '살아 숨쉬는 바다입니다', '#2a86c8', '#0d2c5c')]): im = Image.new('RGB', (224, 20 * 1), bg); text(im, (6, 1, 218, 19), s, 'goth', ink); at(n, im, X0 + i * 224, Y0 + 156)
# big pictures of the void: lit posters of the sea, a banner about scales, a screen with a lake
def sea(w, h, top, low, waves=True):
    a = np.zeros((h, w, 3)); t, b = (np.array(Image.new('RGB', (1, 1), c).getpixel((0, 0)), float) for c in (top, low))
    for y in range(h): a[y] = t + (b - t) * (y / h) ** .8
    if waves:
        for k in range(7): y0 = h * (.52 + .07 * k); f = [N.uniform(.02, .07), N.uniform(0, 6)]; yy, xx = np.mgrid[0:h, 0:w]; e = yy - y0 - 5 * np.sin(xx * f[0] + f[1]) - 2 * np.sin(xx * .11 + k); a += (np.exp(-(e / 1.2) ** 2) * 46 - (e > 0) * 5)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
im = sea(256, 100, '#d6f0fb', '#4fa6dc'); text(im, (14, 16, 170, 46), '모둠회', 'black', '#123c78'); m = Image.open(f'{SRC}/sashimi.png').convert('RGB').resize((112, 56), 1); k = Image.new('L', m.size, 0); ImageDraw.Draw(k).ellipse((8, 4, 104, 52), fill=255); im.paste(lively(m), (136, 38), k.filter(ImageFilter.GaussianBlur(1))); add('poster0', im)
a = np.zeros((100, 180, 3)); yy, xx = np.mgrid[0:100, 0:180]; ridge = 30 - 9 * np.sin(xx * .045) - 6 * np.sin(xx * .1 + 1) - 2 * np.sin(xx * .4); m = np.where(yy < 50, yy, 100 - yy); a[:] = np.stack([70 + m * 2.0, 130 + m * 1.9, 200 + m * .7], -1); land = m > ridge; col = np.stack([96 + 40 * np.sin(xx * .21), 74 + 14 * np.sin(xx * .33), 34 + 0 * xx], -1) + N.normal(0, 14, (100, 180, 1)); a[land] = col[land]; a[yy > 50] = a[yy > 50] * .8 + 14; add('screen', Image.fromarray(np.clip(a, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)).resize((144, 80), 1))
add('sashimi', lively(Image.open(f'{SRC}/sashimi.png').convert('RGB'), 1.1).resize((208, 104), 1))
at('notice', (lambda q: (text(q, (4, 3, 44, 14), '주차 제한', 'goth', '#c4252b'), [ImageDraw.Draw(q).line((5, 20 + 6 * i, 43 - 9 * (i % 2), 20 + 6 * i), fill='#8894a8', width=2) for i in range(6)], ImageDraw.Draw(q).rectangle((0, 0, 47, 63), outline='#2b5fb0'), q)[-1])(Image.new('RGB', (48, 64), '#f4f7fb')), x, y)

add('sides', lively(Image.open(f'{SRC}/sides.png').convert('RGB'), 1.1).resize((156, 78), 1))

def noise_cell(n, w, h, bg, inks, k, r0, r1, line=False):
    im = Image.new('RGB', (w * 2, h * 2), bg); d = ImageDraw.Draw(im)
    for _ in range(k):
        x, y, t, r = R.random() * w * 2, R.random() * h * 2, R.random() * 6.3, R.uniform(r0, r1) * 2; c = R.choice(inks)
        d.line((x, y, x + math.cos(t) * r * 2, y + math.sin(t) * r * 2), fill=c, width=5) if line else d.ellipse((x - r, y - r * .8, x + r, y + r * .8), fill=c)
    add(n, grain(im.resize((w, h), 1), 4, 6))
add('soup', lively(Image.open(f'{SRC}/soup.png').convert('RGB'), 1.05).resize((78, 78), 1)); noise_cell('dry', 80, 64, '#7c5c34', ['#c9a56a', '#a8844c', '#e0c48c', '#6d4f2c'], 150, 4, 7, True); noise_cell('jar', 80, 64, '#7c1f12', ['#b8341c', '#d9582c', '#e8a07a', '#5e140a'], 260, 1.5, 4); noise_cell('fry', 64, 64, '#a8691f', ['#d99a48', '#8a5218', '#ecbd72', '#c4822e'], 170, 2, 5)
im = Image.new('RGB', (96, 64), '#4a3a2e'); d = ImageDraw.Draw(im)
for i in range(7): x = 6 + i * 13; d.polygon([(x, 4), (x + 8, 4), (x + 8, 40), (x + 1, 34)], fill='#cfd6da'); d.line((x + 1, 34, x + 8, 40), fill='#f4f8fa'); d.rectangle((x + 2, 40, x + 7, 60), fill='#1b1613')
add('blade', im)
im = Image.new('RGB', (32, 24), '#f1e4dc'); d = ImageDraw.Draw(im); [d.line((0, 3 + i * 5, 32, 1 + i * 5), fill=('#e9bfb2', '#fbf5f0')[i % 2], width=2) for i in range(5)]; add('slice', im.filter(ImageFilter.GaussianBlur(.5)))
for n, w in (('bare', 192), ('steamed', 128)): add(n, lively(Image.open(f'{SRC}/{n}.png').convert('RGB'), 1.1).resize((w * 13 // 16, 78), 1))
# shelves, the tall ones first; what is low goes into the gap at the end of a shelf where it fits
def lay(order):
    sky = [0] * W; out = {} # height that each column is filled to: every cell goes where it ends lowest
    for n, im in order:
        w, h = im.size; best = (1e9, 0, 0)
        for x in {0} | {x for x in range(1, W) if sky[x] != sky[x - 1]}:
            if x + w <= W: t = max(sky[x:x + w]); best = min(best, (t, t * w - sum(sky[x:x + w]), x))
        y, _, x = best; out[n] = [x, y, w, h]; sky[x:x + w] = [y + h] * w
    return max(sky), out
Z = random.Random(1); H = 1e9; same = [c for c in bag if c[0].startswith(('n-', 'g-'))]; other = [c for c in bag if not c[0].startswith(('n-', 'g-'))]; same.sort(key=lambda c: (-c[1].height, c[0]))
for k in range(160): # the names first, they fill whole rows; the rest in the best of many orders
    f = {id(c): c[1].height * Z.uniform(1, 1 + k * .01) + c[1].width * (k % 4) * .06 for c in other}; got = lay(same + sorted(other, key=lambda c: -f[id(c)]))
    if got[0] < H: H, cells = got
print('used', H, sum(i.width * i.height for _, i in bag) / W); H = (H + 127) // 128 * 128; O = Image.new('RGB', (W, H), '#777777'); [O.paste(im, tuple(cells[n][:2])) for n, im in bag]; print('sheet', W, H)
O.save('public/markets/noryangjin/sheet.webp', quality=84, method=6)
open('public/markets/noryangjin/sheet.js', 'w').write('// Cells of sheet.webp: x, y, width, height in pixels. Made by scripts/blender/gen_noryangjin_sheet.py\nexport const SIZE = [%d, %d];\nexport default {\n' % (W, H) + ''.join(f"  '{k}': {json.dumps(v)},\n" for k, v in cells.items()) + '};\n')
S.save('/tmp/sea/S.png'); O.save('/tmp/sea/O.png')

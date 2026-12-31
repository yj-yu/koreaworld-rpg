# Draws the signs of Seoul Jungang market into a picture sheet of the market kit (1024 x 1024, cells of 256 x 192, see public/markets/kit/sheets.js).
# The gates, the way down, the banner and the boxes over the aisle carry the words, colours and layout of the real ones, read by eye from city photographs of 2023 and 2025; no picture is copied, no telephone number. Typefaces: Google Fonts, Open Font License, only used to draw.
#   python3 scripts/markets/jungang-signs.py FONTDIR      (pip install pillow numpy)
import math, os, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
fonts = sys.argv[1]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/markets/sheets'); R = random.Random(7); K = 4
F = lambda n, s: ImageFont.truetype(f'{fonts}/{n}.ttf', int(s * K))
sheet = Image.new('RGBA', (1024, 1024), (128, 128, 126, 255)); out = {}
def text(im, xy, s, f, fill, w=None, h=None, stroke=0, ink=None, skew=0, turn=0, gap=0):
    """a line set to fill w x h around the middle xy, all in fractions of the picture's height"""
    W, H = im.size; q = ImageFont.truetype(f.path, 400); b = q.getbbox(s); pad = 60; t = Image.new('L', (b[2] - b[0] + pad * 2 + gap * len(s), b[3] - b[1] + pad * 2)); d = ImageDraw.Draw(t); o = t.copy(); e = ImageDraw.Draw(o); x = pad - b[0]
    for c in (s if gap else [s]): d.text((x, pad - b[1]), c, 255, q); e.text((x, pad - b[1]), c, 255, q, stroke_width=stroke); x += q.getlength(c) + gap
    k = min((w or 9e9) * W / (t.width - pad * 2), (h or 9e9) * H / (t.height - pad * 2)); size = (max(1, round(t.width * k)), max(1, round(t.height * k)))
    for m, col in ((o, ink), (t, fill)):
        if col is None: continue
        m = m.resize(size, Image.LANCZOS)
        if skew: m = m.transform(m.size, Image.AFFINE, (1, skew, -skew * m.height / 2, 0, 1, 0), Image.BICUBIC)
        if turn: m = m.rotate(turn, expand=True, resample=Image.BICUBIC)
        im.paste(col, (round(xy[0] * W - m.width / 2), round(xy[1] * H - m.height / 2)), m)
def tall(im, x, s, f, fill, y0, y1, w, ink=None, stroke=0):
    n = len(s); [text(im, (x, y0 + (i + .5) * (y1 - y0) / n), c, f, fill, w, (y1 - y0) / n * .84, stroke, ink) for i, c in enumerate(s)]
def worn(im, dirt=.5, lamp=.14, seed=1):
    """sun, dust from the top edge, streaks of rain and grime, a lamp above"""
    W, H = im.size; g = np.random.default_rng(seed); a = np.asarray(im.convert('RGB')).astype(float); up = lambda n, m, s: np.asarray(Image.fromarray((g.random((n, m)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)) / 255 * s
    y = np.linspace(0, 1, H)[:, None]; x = np.linspace(-1, 1, W)[None]; streak = up(3, 90, 1) ** 3; blot = up(6, 14, .5) + up(20, 50, .3) + up(90, 200, .2)
    a *= (1 + lamp * (1 - y * 1.6) - .06 * x * x)[..., None]; a = a * (1 - .10 * dirt * blot[..., None]) ; m = (dirt * (.16 * streak * (1 - y * .5) + .14 * np.exp(-y * 14) + .10 * np.exp(-(1 - y) * 16)))[..., None]; a = a * (1 - m) + np.array([92, 82, 68]) * m; lum = a.mean(2, keepdims=True); a = lum + (a - lum) * (1 - .10 * dirt); a += g.normal(0, 2.2, a.shape)
    r = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).convert('RGBA')
    if im.mode == 'RGBA': r.putalpha(im.getchannel('A'))
    return r
def frame(im, col=(178, 180, 180), w=.02):
    W, H = im.size; t = max(2, round(w * H)); d = ImageDraw.Draw(im)
    for i in range(t): k = i / t; c = tuple(int(v * (.7 + .5 * math.sin(k * math.pi))) for v in col); d.rectangle((i, i, W - 1 - i, H - 1 - i), outline=c)
    return im
def put(name, im, at, across, w, d, **more):
    c = im.resize((round(256 * across), 192), Image.LANCZOS); c = Image.merge('RGBA', (*c.convert('RGB').filter(ImageFilter.UnsharpMask(1, 50, 2)).split(), c.getchannel('A') if im.mode == 'RGBA' else Image.new('L', c.size, 255))); sheet.paste(c, (round(at % 4 * 256), at_row(at) * 192)); out[name] = dict(at=at, across=across, w=w, d=d, **more)
at_row = lambda at: int(at // 4)
def board(w, h, bg): return Image.new('RGB', (round(w * 420), round(h * 420)), bg)
def grad(im, a, b, box=None, vert=False):
    W, H = im.size; x0, y0, x1, y1 = box or (0, 0, 1, 1); w, h = round((x1 - x0) * W), round((y1 - y0) * H); t = np.linspace(0, 1, h if vert else w)[:, None] if vert else np.linspace(0, 1, w)[None]; t = np.broadcast_to(t, (h, w))[..., None]; im.paste(Image.fromarray((np.array(a) * (1 - t) + np.array(b) * t).astype('uint8')), (round(x0 * W), round(y0 * H)))
BH, DH, JUA, GUGI, NAN, BRUSH, PEN, SANS, SONG, YEON, STY = [F(n, 40) for n in ('BlackHanSans-Regular', 'DoHyeon-Regular', 'Jua-Regular', 'Gugi-Regular', 'GothicA1-Bold', 'EastSeaDokdo-Regular', 'NanumPenScript-Regular', 'GothicA1-Black', 'SongMyung-Regular', 'YeonSung-Regular', 'Gugi-Regular')]
clear = lambda w, h, c: Image.new('RGBA', (round(w * 420), round(h * 420)), (*c, 0))

# ---- the two gates: raised letters, cut out
g = clear(4.8, .95, (206, 30, 40)); text(g, (.5, .52), '서울중앙시장', SANS, (206, 30, 40, 255), .97, .8, gap=26); put('gate', worn(g, .35, .1, 2), 0, 3, 4.8, .95)
g = clear(2.4, 1.2, (226, 222, 206)); text(g, (.5, .5), '천천히', SANS, (214, 208, 188, 255), .94, .86); a = np.asarray(g).copy(); q = np.random.default_rng(3); wear = np.asarray(Image.fromarray((q.random((48, 96)) * 255).astype('uint8')).resize(g.size, Image.BICUBIC)).astype(float) + q.normal(0, 26, (g.size[1], g.size[0])); a[..., 3] = np.where(wear > 82, a[..., 3], 0); put('slow', Image.fromarray(a).filter(ImageFilter.GaussianBlur(1)), 3, 1, 2.4, 1.6)
# ---- the way down: orange and blue box, lit
s = board(3.4, .95, (238, 118, 32)); d = ImageDraw.Draw(s); W, H = s.size; grad(s, (243, 134, 40), (232, 98, 26)); d.polygon([(W * .60, H), (W * .69, 0), (W, 0), (W, H)], fill=(24, 104, 176)); d.ellipse((W * .27, -H * .5, W * .64, H * .52), outline=(250, 170, 90), width=5); d.polygon([(W * .60, H), (W * .69, 0), (W * .70, 0), (W * .61, H)], fill=(250, 240, 226))
text(s, (.31, .50), '신당창작아케이드', STY, (62, 32, 16), .54, .36); text(s, (.17, .84), 'SINDANG CREATIVE ARCADE', NAN, (92, 48, 22), .28, .08); text(s, (.845, .40), '신당지하쇼핑센터', NAN, (255, 255, 255), .27, .2); text(s, (.845, .70), '내려가는 곳', DH, (186, 222, 250), .17, .16); put('under', worn(frame(s, (200, 200, 198), .03), .5, .1, 4), 4, 2, 3.4, .95)
g = clear(2.9, .55, (218, 220, 218)); text(g, (.5, .5), '신당지하상가', NAN, (222, 224, 222, 255), .95, .84, gap=30); put('gate2', worn(g, .5, .1, 5), 6, 1, 2.9, .55)
s = board(3.2, .3, (40, 42, 45)); text(s, (.5, .5), 'SEOUL CENTRAL MARKET', DH, (232, 230, 220), .9, .56, gap=22); put('gate3', worn(s, .5, .05, 6), 7, 1, 3.2, .3)
# ---- a banner across the street, as in the city's photograph of March 2025
s = board(8.0, .95, (238, 236, 232)); s = s.resize((1920, 228)); W, H = s.size; grad(s, (196, 40, 96), (44, 74, 150), (0, .80, 1, 1)); d = ImageDraw.Draw(s)
text(s, (.185, .27), '2026년', SANS, (44, 44, 50), .12, .30); text(s, (.40, .27), '황학동의 대변신', SANS, (200, 34, 60), .27, .32); text(s, (.665, .27), '을 기대합니다', SANS, (44, 44, 50), .25, .31); text(s, (.5, .60), '신중앙시장 디자인 아케이드, 서울시로부터 154억원 확보 (1차 투자심사, 잠정)', NAN, (54, 54, 60), .62, .17); text(s, (.5, .90), '황학동 주민자치위원회', NAN, (255, 255, 255), .2, .11); put('banner', worn(s, .35, .04, 7), 8, 4, 8.0, .95)
# ---- round boxes that hang over the aisle, read from the photographs of 2023 and 2025: names, colours, bulbs
def round_(at, name, lines, bg, rim, band=None, bulbs=False, wide=.75):
    n = 600; b = Image.new('RGBA', (n, n), (*rim, 0)); d = ImageDraw.Draw(b); d.ellipse((4, 4, n - 4, n - 4), fill=(*rim, 255)); k = 46 if bulbs else 26; d.ellipse((k, k, n - k, n - k), fill=(*bg, 255))
    if band: q = Image.new('L', (n, n)); e = ImageDraw.Draw(q); e.ellipse((k, k, n - k, n - k), fill=255); e.rectangle((0, 0, n, n * .36), fill=0); e.rectangle((0, n * .64, n, n), fill=0); b.paste((*band, 255), (0, 0), q)
    for s, y, h, w, f, col in lines: text(b, (.5, y), s, f, (*col, 255), w, h)
    if bulbs:
        for i in range(30): a = i / 30 * 6.2832; x, y = n / 2 + math.cos(a) * 274, n / 2 + math.sin(a) * 274; d.ellipse((x - 17, y - 17, x + 17, y + 17), fill=(255, 250, 226, 255))
    put(name, worn(b, .3, .06, int(at * 7)), at, wide, .95, .95)
R_, B_, K_, W_ = (206, 26, 32), (24, 44, 140), (34, 34, 38), (250, 250, 246)
round_(12, 'r_chungnam', [('식당납품', .22, .10, .42, NAN, R_), ('충남닭집', .50, .20, .80, SANS, W_), ('도소매', .78, .12, .34, NAN, R_)], (250, 226, 40), (228, 232, 236), B_)
round_(12.75, 'r_seonju', [('선주네', .24, .17, .5, JUA, (250, 226, 60)), ('김 밥', .50, .19, .5, SANS, W_), ('떡볶이', .76, .19, .56, SANS, W_)], (212, 34, 36), (226, 60, 50))
round_(13.5, 'r_kal', [('칼국수', .38, .23, .66, YEON, (150, 60, 30)), ('손만두', .66, .23, .66, YEON, (150, 60, 30))], (250, 196, 44), (120, 84, 40), None, True)
round_(14.25, 'r_ok', [('옥이네', .36, .24, .68, YEON, (160, 30, 36)), ('먹거리', .66, .24, .68, YEON, (160, 30, 36))], (246, 242, 234), (120, 40, 40))
round_(15, 'r_yachae', [('야채곱창', .34, .19, .74, DH, (206, 40, 50)), ('냉    면', .60, .20, .66, DH, (30, 80, 180)), ('신당지하쇼핑센터', .80, .07, .5, NAN, (130, 134, 140))], (240, 244, 250), (206, 214, 226))
round_(16, 'r_yang', [('일품', .16, .11, .2, SONG, (150, 40, 30)), ('양평해장국', .40, .19, .84, BRUSH, K_), ('황금족발', .66, .23, .76, BRUSH, R_)], (250, 206, 30), (70, 130, 210), None, True)
round_(17.875, 'r_sinbal', [('신발', .5, .34, .7, JUA, R_)], (250, 246, 244), (222, 200, 200), None, False, .625)
# tall boxes
def hang(at, name, across, w, cols, edge=None, foot=None):
    b = board(w, 1.55, cols[0][1]); d = ImageDraw.Draw(b); W, H = b.size; n = len(cols)
    for i, (s, bg, col, f) in enumerate(cols): d.rectangle((i * W / n, 0, (i + 1) * W / n, H), fill=bg); tall(b, (i + .5) / n, s, f, col, .04, .82 if foot else .96, .78 / n)
    if '왕' in cols[0][0] and n == 1: i = cols[0][0].index('왕'); y = (.04 + (i + .5) * .78 / len(cols[0][0])) * H; r = W * .25; d.ellipse((W / 2 - r, y - r, W / 2 + r, y + r), fill=(206, 26, 32)); text(b, (.5, y / H), '왕', cols[0][3], (255, 255, 255), .34, .08)
    if foot: text(b, (.5, .90), foot, NAN, (40, 40, 40), .84, .05)
    if edge: d.rectangle((0, 0, W - 1, H - 1), outline=edge, width=12)
    put(name, worn(frame(b, w=.01), .35, .06, int(at * 9)), at, across, w, 1.55)
hang(16.75, 'h_jang', .25, .62, [('장충동왕족발', (246, 226, 30), (190, 40, 40), DH)], (206, 30, 30), '본관 별관')
hang(17, 'h_mak', .5, 1.0, [('왕족발', (214, 28, 70), (255, 255, 255), SANS), ('막국수', (244, 248, 246), (30, 160, 100), SANS)])
n = (430, 860); b = Image.new('RGBA', n, (250, 206, 30, 0)); d = ImageDraw.Draw(b); d.rounded_rectangle((4, 4, 426, 856), 200, fill=(150, 90, 40, 255)); d.rounded_rectangle((26, 26, 404, 834), 180, fill=(250, 206, 30, 255)); [d.ellipse((x - 11, y - 11, x + 11, y + 11), fill=(255, 250, 230, 255)) for i in range(26) for x, y in [(15, 200 + i * 18), (415, 200 + i * 18)]]
text(b, (.5, .14), '기호네', YEON, (40, 34, 30, 255), .56, .08); text(b, (.5, .245), '연탄', YEON, (40, 34, 30, 255), .4, .08); text(b, (.5, .44), '곱', SANS, (206, 26, 32, 255), .5, .19); text(b, (.5, .67), '창', SANS, (206, 26, 32, 255), .5, .19); tall(b, .13, '야채곱창', NAN, (60, 40, 30, 255), .40, .74, .1); tall(b, .87, '구이곱창', NAN, (60, 40, 30, 255), .40, .74, .1); put('h_giho', worn(b, .3, .06, 71), 17.5, .375, .8, 1.6)
# the plain plates the market gave its stalls: a drawing in white lines, the name below
def plate(at, name, s, bg, kind):
    b = board(.62, .9, bg); d = ImageDraw.Draw(b); W, H = b.size; w = (244, 246, 244); d.rectangle((0, H * .72, W, H), fill=(238, 240, 238)); text(b, (.5, .86), s, NAN, (70, 74, 90), .86, .13)
    if kind == 'pepper': d.arc((W * .22, -H * .10, W * .86, H * .60), 60, 176, fill=w, width=9); d.arc((W * .34, -H * .12, W * .86, H * .48), 70, 170, fill=w, width=9); d.line((W * .26, H * .24, W * .22, H * .12), fill=w, width=9)
    else: d.ellipse((W * .30, H * .26, W * .74, H * .56), outline=w, width=9); d.ellipse((W * .24, H * .10, W * .44, H * .28), outline=w, width=9); d.line((W * .46, H * .56, W * .46, H * .66), fill=w, width=9); d.line((W * .58, H * .56, W * .58, H * .66), fill=w, width=9); d.polygon([(W * .24, H * .18), (W * .15, H * .21), (W * .24, H * .23)], fill=w)
    put(name, worn(b, .4, .08, int(at * 5)), at, .375, .62, .9)
plate(18.5, 'p_gongju', '공주네야채', (112, 166, 146), 'pepper'); plate(18.875, 'p_jinu', '진우네닭', (140, 130, 166), 'hen')
b = board(.6, .62, (253, 226, 20)); d = ImageDraw.Draw(b); W, H = b.size; text(b, (.5, .13), '쫀득 쫀득', NAN, (30, 30, 30), .5, .1); text(b, (.5, .41), '찰옥수수', BH, (206, 20, 110), .9, .32, 8, (255, 255, 255)); text(b, (.5, .66), '한 봉지 2개', NAN, (30, 30, 30), .7, .13); text(b, (.5, .86), '3,000', SANS, (206, 24, 30), .62, .17); put('c_corn', worn(b, .25, .05, 90), 19.25, .75, .6, .62)
sheet.save(f'{here}/jungang-signs.webp', quality=90, method=6)
q = lambda v: "'%s'" % v if isinstance(v, str) else ('%g' % v)
open(f'{here}/jungang-signs.js', 'w').write('// Signs of Seoul Jungang market, drawn by scripts/markets/jungang-signs.py. Gates, banner and the boxes over the aisle.\nexport default {\n' + ''.join("  %s: { %s, view: 'front' },\n" % (n, ', '.join(f'{k}: {q(v)}' for k, v in c.items())) for n, c in out.items()) + '};\n')

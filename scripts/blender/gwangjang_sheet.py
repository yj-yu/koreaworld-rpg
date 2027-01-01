"""The picture sheet of Gwangjang Market: rendered goods (gwangjang_pictures.py), menus, stall plates, cloth and surfaces on 2048 x 1024 points.

  python scripts/blender/gwangjang_sheet.py PICTURES_DIR FONT_DIR OUT.webp PLACES.json      (pip install pillow numpy)

FONT_DIR: BlackHanSans, Jua, DoHyeon, EastSeaDokdo, YeonSung, BagelFatOne, GothicA1, NanumPenScript, SongMyung, NanumMyeongjo, Gugi (SIL OFL 1.1,
https://github.com/google/fonts/tree/main/ofl). The boards of the shops are not here: public/markets/gwangjang-signs.js. Prices are estimates.
"""
import json, math, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

PICS, FONTS, OUT, PLACES = sys.argv[1:5]
W, H, G = 2048, 1024, 2
R = random.Random(5); N = np.random.default_rng(5)
F = dict(heavy='BlackHanSans-Regular', round='Jua-Regular', square='DoHyeon-Regular', brush='EastSeaDokdo-Regular', wave='YeonSung-Regular', fat='BagelFatOne-Regular', black='GothicA1-Black', bold='GothicA1-Bold', plain='GothicA1-Medium',
         pen='NanumPenScript-Regular', serif='SongMyung-Regular', old='NanumMyeongjo-ExtraBold', tech='Gugi-Regular')
S = 3  # drawn three times as large
tiles = {}


def font(n, px): return ImageFont.truetype(f'{FONTS}/{F[n]}.ttf', max(4, int(px)))
def pic(n): im = Image.open(f'{PICS}/{n}.png').convert('RGB'); return im


def words(im, text, cx, cy, h, wide, face, ink, edge=None, ew=0, edge2=None, ew2=0, slant=0, spread=0):
    """One line, its letters `h` high at most and `wide` long at most, with up to two outlines"""
    f = font(face, h * 1.12); d = ImageDraw.Draw(im); L = d.textlength(text, f) + spread * (len(text) - 1)
    if L > wide: f = font(face, h * 1.12 * wide / L); L = d.textlength(text, f) + spread * (len(text) - 1)
    m = Image.new('RGBA', (int(L + h * 2), int(h * 2.4)), (0, 0, 0, 0)); q = ImageDraw.Draw(m)
    for w, c in ((ew + ew2, edge2), (ew, edge), (0, ink)):
        if c is None: continue
        x = h
        for ch in (text if spread else [text]): q.text((x, h * 1.2), ch, c, f, 'lm', stroke_width=int(w), stroke_fill=c); x += d.textlength(ch, f) + spread
    if slant: m = m.transform(m.size, Image.AFFINE, (1, slant, -slant * h * 1.2, 0, 1, 0), Image.BICUBIC)
    im.paste(m, (int(cx - m.width / 2), int(cy - m.height / 2)), m)


def photo(im, name, x0, x1, side, zoom=1.25, dy=0, round_=False):
    """A food picture let into the board, its inner edge fading (or a round plate with a white rim)"""
    a = pic(name); w, h = int(x1 - x0), im.height
    if round_: w = h = int(im.height * .86)
    k = max(w / a.width, h / a.height) * zoom; a = a.resize((int(a.width * k), int(a.height * k)), Image.LANCZOS); a = a.crop(((a.width - w) // 2, int((a.height - h) / 2 + dy * h), (a.width - w) // 2 + w, int((a.height - h) / 2 + dy * h) + h)); a = ImageEnhance.Brightness(ImageEnhance.Contrast(a).enhance(1.1)).enhance(1.12)
    m = Image.new('L', (w, h), 255)
    if round_:
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).ellipse((0, 0, w - 1, h - 1), fill=255); x = int((x0 + x1) / 2 - w / 2); y = int(im.height * .07); ImageDraw.Draw(im).ellipse((x - 5, y - 5, x + w + 4, y + h + 4), fill='#ffffff'); im.paste(a, (x, y), m); return
    e = np.asarray(m).astype(float); r = np.linspace(0, 1, w); f = np.clip((r if side > 0 else 1 - r) / .28, 0, 1); im.paste(a, (int(x0), 0), Image.fromarray((e * f[None, :]).astype('uint8')))


def age(im, years, lit=True):
    """Light of the tubes behind the sheet, dirt from the top and the joints, faded colour"""
    a = np.asarray(im.convert('RGB')).astype(float) / 255; h, w = a.shape[:2]; y = np.linspace(0, 1, h)[:, None, None]; g = a.mean(2, keepdims=True); a = a + (g - a) * .10 * years + .035 * years
    n = np.asarray(Image.fromarray((N.random((6, 24)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float)[..., None] / 255; run = np.asarray(Image.fromarray((N.random((3, w // 11)) ** 9 * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float)[..., None] / 255
    if lit: a *= .93 + .1 * np.exp(-((y - .32) / .16) ** 2) + .1 * np.exp(-((y - .7) / .16) ** 2)
    d = years * (.10 * n + .26 * run * (1 - y) ** .6 + .20 * np.exp(-y * 16) + .16 * np.exp(-(1 - y) * 20)); a = a * (1 - np.clip(d, 0, .6)) + np.array([.28, .25, .2]) * np.clip(d, 0, .6) * .35
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))


def frame(im, c, w): ImageDraw.Draw(im).rectangle((0, 0, im.width - 1, im.height - 1), outline=c, width=int(w))


def grad(w, h, a, b, across=False):
    a, b = [np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) for c in (a, b)]; t = np.linspace(0, 1, w if across else h); t = t[None, :, None] if across else t[:, None, None]; return Image.fromarray(np.broadcast_to(a + (b - a) * t, (h, w, 3)).astype('uint8').copy())


# ---------------------------------------------------------------- what the boards of the shops (public/markets/gwangjang-signs.js, letters of the game's own sheet) take from here
def waves(w, h):
    """the five-coloured ripples printed at the end of many boards"""
    im = Image.new('RGB', (w * S, h * S), '#f1efe8'); d = ImageDraw.Draw(im); C = ['#2f63a8', '#e9b92c', '#3d8f52', '#cf3f35', '#f1efe8', '#5e94bf', '#e2782f']
    for i in range(-14, 30):
        p = [(x, (i * .062 + .05 * math.sin(x / w / S * 5.4 + i * .19) + .10 * x / w / S) * h * S) for x in range(0, w * S + 6, 6)]; d.line(p, C[i % 7], int(h * S * .036))
    return im
tiles['waves'] = age(waves(84, 168), .8).resize((84, 168), Image.LANCZOS)
im = Image.new('RGB', (380 * S, 44 * S), '#e9e7e0'); d = ImageDraw.Draw(im)
for i, n in enumerate(['cakes', 'beef', 'noodle', 'gimbap', 'cakes', 'banchan', 'beef', 'noodle']):  # the row of dishes under the boards of the food shops
    z = 40 * S; a = pic(n); q = min(a.size) * .8; a = a.crop((int((a.width - q) / 2), int((a.height - q) / 2), int((a.width + q) / 2), int((a.height + q) / 2))).resize((z, z), Image.LANCZOS); m = Image.new('L', (z, z), 0); ImageDraw.Draw(m).ellipse((z * .09, z * .09, z * .91, z * .91), fill=255); x = int((i + .5) * 380 * S / 8 - z / 2); d.rectangle((x - 3 * S, 0, x + z + 2 * S, 44 * S), fill=['#2b2a28', '#f4f2ec'][i % 2 if i != 5 else 0]); d.ellipse((x + z * .04, 2 * S + z * .04, x + z * .96, 2 * S + z * .96), fill='#ffffff'); im.paste(a, (x, 2 * S), m)
tiles['dishes'] = age(im, .5).resize((380, 44), Image.LANCZOS)
def menu(name, title, bg, head, rows):
    """a tall printed menu that hangs beside the counter"""
    w, h = 64 * S, 184 * S; im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); d.rectangle((0, 0, w, h * .15), fill=head); words(im, title, w / 2, h * .075, h * .06, w * .84, 'heavy', '#ffffff'); r = h * .84 / len(rows)
    for i, (n, t, won) in enumerate(rows):
        y = h * .155 + i * r; a = pic(n); k = max(w * .9 / a.width, r * .6 / a.height); a = a.resize((int(a.width * k), int(a.height * k)), Image.LANCZOS); im.paste(a.crop((0, int((a.height - r * .6) / 2), int(w * .9), int((a.height + r * .6) / 2))), (int(w * .05), int(y))); words(im, t, w * .36, y + r * .77, r * .19, w * .58, 'black', '#231a14'); words(im, won, w * .81, y + r * .77, r * .17, w * .3, 'black', head)
    tiles[name] = age(im, .6).resize((64, 184), Image.LANCZOS)
menu('menu0', '빈대떡', '#f8dd3e', '#b8201c', [('cakes', '녹두빈대떡', '6,000'), ('griddle', '모둠전', '15,000'), ('beef', '육회', '20,000'), ('noodle', '잔치국수', '6,000')]); menu('menu1', '육회', '#fbfaf5', '#8f1a1e', [('beef', '육회', '20,000'), ('cakes', '육회빈대떡', '28,000'), ('noodle', '육회물회', '15,000'), ('gimbap', '꼬마김밥', '3,000')])
menu('menu2', '분식', '#fdf6e0', '#1c6a44', [('gimbap', '꼬마김밥', '3,000'), ('noodle', '손칼국수', '7,000'), ('donut', '찹쌀도너츠', '1,500'), ('cakes', '부침개', '5,000')])

# ---------------------------------------------------------------- plates that hang over the stalls, sheets of paper, printed cloths
def plate(name, lines, bg, ink, w, h, face='square', n=1.0, border=True, sizes=None, ph=None):
    im = Image.new('RGB', (w * S, h * S), bg); hh = h * S; top = 0
    if ph: a = pic(ph); k = w * S / a.width; a = a.resize((w * S, int(a.height * k)), Image.LANCZOS); im.paste(a.crop((0, 0, w * S, int(hh * .5))), (0, 0)); top = hh * .5
    if border: frame(im, ink, S * 1.2)
    row = (hh - top) / len(lines)
    for i, t in enumerate(lines): words(im, t, w * S / 2, top + row * (i + .5), row * (.72 if not sizes else sizes[i]), w * S * .86, face, ink)
    tiles[name] = age(im, n, False).resize((w, h), Image.LANCZOS)
plate('hang0', ['강원도 원조', '손칼국수'], '#0f4a32', '#f4f6f0', 112, 60, 'black'); plate('hang1', ['광장 수라간', '손칼국수', '칼만두 냉면'], '#0f3f2c', '#f4f6f0', 104, 84, 'black'); plate('hang2', ['녹두', '빈대떡'], '#ffffff', '#b3151b', 88, 60, 'heavy'); plate('hang3', ['순대', '떡볶이'], '#ffffff', '#12513a', 88, 60, 'square')
plate('hang4', ['고향손칼국수', '칼만두'], '#12513a', '#ffffff', 88, 60, 'black'); plate('hang5', ['비빔밥'], '#f3c61c', '#1d1a17', 88, 34, 'heavy'); plate('hang6', ['모둠회', '산낙지'], '#1b3f7c', '#ffffff', 88, 60, 'square'); plate('hang7', ['마약김밥'.replace('마약', '꼬마')], '#c81e1e', '#ffffff', 88, 34, 'round')
plate('cloth0', ['비빔냉면', 'Spicy Cold Noodles', '7,000'], '#fbf9f4', '#8f1a16', 96, 120, 'heavy', .5, False, [.62, .3, .5], 'noodle'); plate('cloth1', ['육회', 'Raw Beef', '20,000'], '#fbf9f4', '#8f1a16', 96, 120, 'heavy', .5, False, [.66, .3, .5], 'beef'); plate('cloth2', ['빈대떡', 'Mung Bean Pancake', '6,000'], '#fdf6da', '#6a2a10', 96, 120, 'heavy', .5, False, [.62, .3, .5], 'cakes')
plate('cloth3', ['꼬마김밥', 'Mini Gimbap', '3,000'], '#fbf9f4', '#1c5a3c', 96, 120, 'heavy', .5, False, [.62, .3, .5], 'gimbap')
def paper(name, title, rows, w=70, h=94, face='pen', bg='#f7f4ea', ink='#1d1b22', head='#b3151b'):
    im = Image.new('RGB', (w * S, h * S), bg); words(im, title, w * S / 2, h * S * .11, h * S * .13, w * S * .8, face, head)
    for i, (a, b) in enumerate(rows):
        y = h * S * (.27 + i * .7 / len(rows)); s = h * S * min(.13, .6 / len(rows)) * (.62 if face == 'bold' else .88); f = font(face, s * 1.15); d = ImageDraw.Draw(im); d.text((w * S * .08, y), a, ink, f, 'lm'); d.text((w * S * .93, y), b, ink, f, 'rm')
    tiles[name] = age(im, .9, False).resize((w, h), Image.LANCZOS)
paper('paper0', '차림표', [('손칼국수', '7,000'), ('칼만두', '8,000'), ('잔치국수', '6,000'), ('비빔냉면', '7,000'), ('보리밥', '7,000')]); paper('paper1', '메뉴', [('녹두빈대떡', '6,000'), ('고기완자', '4,000'), ('해물파전', '12,000'), ('막걸리', '5,000')], bg='#fffdf6'); paper('paper2', '가격표', [('떡볶이', '4,000'), ('순대', '6,000'), ('김밥', '3,000'), ('어묵', '1,000')], bg='#fbf3cf')
paper('paper3', '육회', [('육회', '20,000'), ('탕탕이', '30,000'), ('간 천엽', '15,000'), ('비빔밥', '10,000')], face='bold', bg='#ffffff')
im = Image.new('RGB', (70 * S, 40 * S), '#e2552a'); words(im, '선불입니다', 35 * S, 13 * S, 13 * S, 62 * S, 'heavy', '#ffffff'); words(im, '카드 됩니다', 35 * S, 28 * S, 10 * S, 60 * S, 'bold', '#fff3c0'); tiles['note'] = age(im, .8, False).resize((70, 40), Image.LANCZOS)
im = Image.new('RGB', (56 * S, 34 * S), '#0c8a4e'); d = ImageDraw.Draw(im); d.rectangle((33 * S, 4 * S, 52 * S, 30 * S), fill='#f4fff8'); d.ellipse((17 * S, 4 * S, 22 * S, 9 * S), fill='#f4fff8'); d.line([(18 * S, 11 * S), (16 * S, 20 * S), (10 * S, 28 * S)], '#f4fff8', 9); d.line([(16 * S, 20 * S), (24 * S, 22 * S), (24 * S, 30 * S)], '#f4fff8', 9); d.line([(10 * S, 16 * S), (18 * S, 12 * S), (26 * S, 15 * S)], '#f4fff8', 8); tiles['exit'] = im.resize((56, 34), Image.LANCZOS)
im = grad(150 * S, 60 * S, '#f8cf1e', '#f0bd10'); words(im, '찹쌀꽈배기', 75 * S, 20 * S, 22 * S, 136 * S, 'fat', '#d8281c', '#ffffff', 5); ImageDraw.Draw(im).rectangle((0, 38 * S, 150 * S, 60 * S), fill='#cf1f1c'); words(im, '한 개 1,500원', 75 * S, 49 * S, 13 * S, 130 * S, 'round', '#ffffff'); tiles['front_donut'] = age(im, .8, False).resize((150, 60), Image.LANCZOS)
# the gates: blue plates with a number, a printed cloth, the letters (white with grey sides are shapes, this is the Latin line of one gate)
for i, (t, e) in enumerate([('북1문', 'North 1st Gate'), ('북2문', 'North 2nd Gate'), ('동문', 'East Gate'), ('남1문', 'South 1st Gate'), ('남2문', 'South 2nd Gate'), ('남3문', 'South 3rd Gate')]):
    im = Image.new('RGB', (72 * S, 40 * S), '#1763ae'); frame(im, '#e8f0f6', 3); words(im, t, 36 * S, 15 * S, 17 * S, 60 * S, 'bold', '#ffffff'); words(im, e, 36 * S, 31 * S, 7.5 * S, 64 * S, 'bold', '#ffffff'); tiles[f'gate{i}'] = age(im, .7, False).resize((72, 40), Image.LANCZOS)
w, h = 380, 54; im = grad(w * S, h * S, '#f7f2f6', '#ece4ec'); words(im, '광장시장에 오신 것을 환영합니다', w * S * .54, h * S * .36, h * S * .36, w * S * .8, 'round', '#8a3a86'); words(im, '반갑게 맞이하고 정직하게 팔겠습니다', w * S * .54, h * S * .76, h * S * .2, w * S * .7, 'bold', '#2a2a2c'); words(im, 'Welcome', w * S * .065, h * S * .5, h * S * .22, w * S * .1, 'bold', '#2a2a2c'); tiles['welcome'] = age(im, .8, False).resize((w, h), Image.LANCZOS)
im = Image.new('RGB', (256 * S, 30 * S), '#8b9297'); words(im, 'Kwangjang Market', 128 * S, 15 * S, 19 * S, 230 * S, 'bold', '#f2f3f3'); tiles['latin'] = im.resize((256, 30), Image.LANCZOS)

# ---------------------------------------------------------------- rendered goods
for n, w, h in [('silks', 384, 288), ('rolls', 352, 264), ('gowns', 384, 288), ('quilts', 352, 264), ('drapes', 224, 168), ('shirts', 352, 220), ('rail', 352, 176), ('buttons', 224, 168), ('seafood', 244, 152), ('banchan', 288, 125), ('nuts', 288, 125), ('snacks', 280, 140), ('fruit', 224, 97), ('griddle', 256, 128), ('donut', 160, 120), ('gimbap', 176, 132), ('beef', 120, 90)]: k = 1.27 if w > 200 else 1.3; tiles[n] = pic(n).resize((round(w * k), round(h * k)), Image.LANCZOS)

# ---------------------------------------------------------------- surfaces and cloth
def surf(name, w, h, col, f):
    a = np.ones((h, w, 3)) * np.array([int(col[i:i + 2], 16) for i in (1, 3, 5)]) / 255; y, x = np.mgrid[0:h, 0:w]; tiles[name] = Image.fromarray((np.clip(f(a, x / w, y / h), 0, 1) * 255).astype('uint8'))
def blur(w, h, nx, ny, p=1): return np.asarray(Image.fromarray((N.random((ny, nx)) ** p * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float)[..., None] / 255
surf('tarp', 128, 128, '#dcdcd4', lambda a, x, y: a * (.80 + .16 * blur(128, 128, 7, 6) + .08 * blur(128, 128, 30, 5) - .10 * (np.abs(x - .5) < .012)[..., None]))
surf('card', 128, 96, '#a87f4e', lambda a, x, y: a * (.86 + .16 * blur(128, 96, 9, 3) - .35 * ((np.abs(x - .37) < .008) | (np.abs(y - .55) < .010))[..., None]))
im = tiles['card'].resize((384, 288)); words(im, '밀가루 20kg', 96, 80, 34, 150, 'black', '#7a2418'); words(im, '파손주의', 270, 220, 44, 170, 'heavy', '#5a3a1e'); tiles['card'] = im.resize((128, 96), Image.LANCZOS)
surf('ribbed', 96, 64, '#a3a8a6', lambda a, x, y: a * (.78 + .24 * np.sin(x * 2 * np.pi * 8)[..., None] ** 2 - .18 * blur(96, 64, 14, 3, 3) * (1 - y[..., None])))
surf('slats', 96, 96, '#d3d7d6', lambda a, x, y: a * (.86 + .3 * ((y * 16) % 1)[..., None] - .16 * blur(96, 96, 18, 2, 5) * y[..., None]) + np.array([.10, .02, -.02]) * blur(96, 96, 12, 8, 6))
surf('louvre', 48, 48, '#55595a', lambda a, x, y: a * (.4 + 1.0 * ((y * 7) % 1)[..., None]))
surf('steel', 96, 48, '#b9bec1', lambda a, x, y: a * (.86 + .1 * blur(96, 48, 4, 24) + .12 * blur(96, 48, 5, 3)))
surf('wood', 96, 32, '#a5743f', lambda a, x, y: a * (.76 + .22 * blur(96, 32, 4, 14) + .1 * blur(96, 32, 8, 3) - .3 * (np.abs((y * 2) % 1 - .02) < .05)[..., None]))
surf('pane', 192, 96, '#e2e8e4', lambda a, x, y: a * (.93 + .07 * blur(192, 96, 10, 5) - .14 * blur(192, 96, 22, 3, 3) - .30 * (((y * 4) % 1) < .06)[..., None] - .12 * (((x * 3) % 1) < .02)[..., None]))
surf('white', 32, 32, '#ffffff', lambda a, x, y: a); surf('paint', 96, 64, '#eceded', lambda a, x, y: a * (.93 + .07 * blur(96, 64, 6, 6) - .20 * blur(96, 64, 26, 2, 7)) - np.array([.02, .10, .16]) * blur(96, 64, 16, 7, 9))
surf('tiles', 64, 64, '#e9ebe8', lambda a, x, y: a * (.9 + .1 * blur(64, 64, 8, 8) - .35 * ((((x * 8) % 1) < .12) | (((y * 8) % 1) < .12))[..., None]))
surf('dark', 48, 48, '#2a2723', lambda a, x, y: a * (.5 + .5 * blur(48, 48, 5, 5)))
yy, xx = np.mgrid[0:96, 0:96] / 96
def flower(col, sep, n, r):
    im = Image.new('RGB', (288, 288), col); d = ImageDraw.Draw(im); q = random.Random(n)
    for i in range(n):
        x, y, s, c = q.random() * 288, q.random() * 288, r * (.7 + q.random() * .6), q.choice(sep)
        for dx in (-288, 0, 288):
            for dy in (-288, 0, 288):
                for k in range(5): a = k * 1.257 + i; d.ellipse((x + dx + math.cos(a) * s - s * .7, y + dy + math.sin(a) * s - s * .7, x + dx + math.cos(a) * s + s * .7, y + dy + math.sin(a) * s + s * .7), fill=c)
                d.ellipse((x + dx - s * .4, y + dy - s * .4, x + dx + s * .4, y + dy + s * .4), fill='#fff2c0')
    return im.resize((96, 96), Image.LANCZOS)
tiles['brocade'] = flower('#c9c9c9', ['#ffffff', '#efefef'], 26, 13); tiles['floral'] = flower('#6a1f2c', ['#d8586a', '#e8a0a8', '#3f6a3a', '#e9c86a'], 34, 11)
tiles['gauze'] = Image.fromarray((np.clip(.86 + .09 * np.sin(xx * 2 * np.pi * 12)[..., None] + .05 * blur(96, 96, 12, 12), 0, 1) * np.ones(3) * 255).astype('uint8'))
tiles['saek'] = Image.new('RGB', (96, 32)); d = ImageDraw.Draw(tiles['saek']); [d.rectangle((i * 8, 0, i * 8 + 7, 31), fill=['#b52a38', '#e2b832', '#27609e', '#efeae0', '#348a50', '#d8708f'][i % 6]) for i in range(12)]

# ---------------------------------------------------------------- laid out from the top, each where it comes to lie highest; G points round each tile repeat its edge
print('share', sum((t.width + 4) * (t.height + 4) for t in tiles.values()) / W / H); sheet = Image.new('RGB', (W, H), '#8a8a86'); places = {}; sky = np.zeros(W, int)
for n in sorted(tiles, key=lambda n: (-tiles[n].height, -tiles[n].width, n)):
    t = tiles[n]; w, h = t.width + 2 * G, t.height + 2 * G; top = np.lib.stride_tricks.sliding_window_view(sky, w).max(1); fx = int(top.argmin()); fy = int(top[fx])
    if fy + h > H: sys.exit(f'the sheet is full at {n}: {fy + h} of {H}')
    sky[fx:fx + w] = fy + h; e = Image.new('RGB', (w, h)); e.paste(t.resize((w, h), Image.NEAREST)); e.paste(t, (G, G)); sheet.paste(e, (fx, fy)); places[n] = [fx + G, fy + G, t.width, t.height]
print('used rows', sky.max(), 'mean', int(sky.mean()), 'of', H, len(places), 'pictures'); sheet.save(OUT, quality=88, method=6); json.dump({'w': W, 'h': H, 'at': places}, open(PLACES, 'w'))

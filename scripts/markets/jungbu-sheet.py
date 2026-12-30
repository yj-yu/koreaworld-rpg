# One picture sheet for Jungbu market and Bangsan market: boards, banners, price cards and cartons drawn here,
# goods taken from jungbu-goods.py. Letters are cut from open fonts (SIL Open Font License 1.1, packages @fontsource/*):
# Black Han Sans, Do Hyeon, Jua, Gothic A1, Noto Sans KR, Nanum Myeongjo, Nanum Pen Script, Song Myung, East Sea Dokdo.
# No board carries the name, number or emblem of a real shop; the words say what is sold.
#   python3 -I jungbu-sheet.py GOODSDIR FONTDIR OUTDIR   (FONTDIR holds x_<font>/package/files/*.woff2; needs Pillow, fontTools, brotli, numpy)
import sys, os, glob, io, math, json, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from fontTools.ttLib import TTFont
GOODS, FONTS, OUT = sys.argv[1:4]
W, H, Q = 2048, 864, 3 # sheet size; everything is drawn Q times as large first
rng = np.random.default_rng(7)
FACE = dict(black=('black-han-sans', 400), do=('do-hyeon', 400), jua=('jua', 400), go=('gothic-a1', 900), gom=('gothic-a1', 600), noto=('noto-sans-kr', 900), notom=('noto-sans-kr', 600), my=('nanum-myeongjo', 800), pen=('nanum-pen-script', 400), song=('song-myung', 400), dok=('east-sea-dokdo', 400))
_maps, _ttf, _fonts = {}, {}, {}
def faces(k):
    if k in _maps: return _maps[k]
    n, w = FACE[k]; m = {}
    for f in sorted(glob.glob(f'{FONTS}/x_{n}/package/files/*-{w}-normal*.woff2')):
        for c in TTFont(f, lazy=True).getBestCmap(): m.setdefault(c, f)
    _maps[k] = m; return m
def font(f, px):
    if f not in _ttf: t = TTFont(f); t.flavor = None; b = io.BytesIO(); t.save(b); _ttf[f] = b.getvalue()
    if (f, px) not in _fonts: _fonts[f, px] = ImageFont.truetype(io.BytesIO(_ttf[f]), px)
    return _fonts[f, px]
def mask(text, k, px, track=0, squash=1., slant=0., bold=0, vertical=False):
    """white letters on black, cropped to the ink"""
    m, x, y, spots = faces(k), px, px, []
    for c in text:
        if c == ' ': x, y = (x, y + px * .4) if vertical else (x + px * .3, y); continue
        f = font(m.get(ord(c)) or faces('noto')[ord(c)], px); w = f.getlength(c); spots.append((x + ((px - w) / 2 if vertical else 0), y, c, f))
        if vertical: y += px * (1.02 + track)
        else: x += w + px * track
    im = Image.new('L', (int(x + px * 2), int(y + px * 2.4))); d = ImageDraw.Draw(im)
    for a, b, c, f in spots: d.text((a, b), c, 255, font=f, stroke_width=bold)
    if slant: im = im.transform(im.size, Image.AFFINE, (1, slant, -slant * px * 1.5, 0, 1, 0), Image.BICUBIC)
    im = im.crop(im.getbbox()); return im.resize((max(1, int(im.width * squash)), im.height), Image.LANCZOS) if squash != 1 else im
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def noise(w, h, cells, amp):
    a = Image.fromarray((rng.random((max(2, cells * h // w + 2), cells + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); return (np.asarray(a) / 255 - .5) * amp
class Board:
    def __init__(s, w, h, bg):
        s.w, s.h = w * Q, h * Q; s.im = Image.new('RGB', (s.w, s.h), rgb(bg)); s.d = ImageDraw.Draw(s.im)
    def fit(s, text, k, cx, cy, wide, high, col, depth=0, shade=None, outline=None, ow=1.2, **a):
        """letters centred at cx, cy (shares of the board), as large as fits; depth: raised letters with a side and a shadow"""
        m = mask(text, k, int(high * s.h * 1.5) + 8 if not a.get('vertical') else int(wide * s.w * 1.2) + 8, **a)
        g = min(wide * s.w / m.width, high * s.h / m.height); m = m.resize((max(1, int(m.width * g)), max(1, int(m.height * g))), Image.LANCZOS); x, y = int(cx * s.w - m.width / 2), int(cy * s.h - m.height / 2)
        if depth:
            n = int(depth * Q); sh = Image.new('L', s.im.size); sh.paste(m, (x + n * 2, y + n * 2)); sh = sh.filter(ImageFilter.GaussianBlur(n)); s.im.paste((0, 0, 0), None, sh.point(lambda v: v * .5))
            for i in range(n, 0, -1): s.im.paste(rgb(shade or '#333333'), (x + i, y + i), m)
        if outline: o = m.copy(); b = Image.new('L', (m.width + 40, m.height + 40)); b.paste(o, (20, 20)); b = b.filter(ImageFilter.MaxFilter(int(ow * Q) * 2 + 1)); s.im.paste(rgb(outline), (x - 20, y - 20), b)
        s.im.paste(rgb(col), (x, y), m); return x / s.w, (x + m.width) / s.w
    def rect(s, x0, y0, x1, y1, col): s.d.rectangle([x0 * s.w, y0 * s.h, x1 * s.w - 1, y1 * s.h - 1], fill=rgb(col))
    def slats(s, n, k=.55):
        a = np.asarray(s.im).astype(float); y = np.arange(s.h) / s.h * n % 1; a *= (np.interp(y, [0, .12, .2, .75, 1], [k * .55, 1.12, 1.05, .92, k]))[:, None, None]; s.put(a)
    def put(s, a): s.im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); s.d = ImageDraw.Draw(s.im)
    def frame(s, col='#b9bdc0', t=1.6):
        n = int(t * Q); c = rgb(col)
        for i in range(n): k = 1.15 - .5 * i / n; s.d.rectangle([i, i, s.w - 1 - i, s.h - 1 - i], outline=tuple(min(255, int(v * k)) for v in c))
        return s
    def age(s, k=.5, lit=.10, seams=0):
        """what years outside do: lit from within unevenly, streaks under the upper edge, dust along the lower edge, bleached patches"""
        a = np.asarray(s.im).astype(float); y = np.linspace(0, 1, s.h)[:, None]; x = np.linspace(0, 1, s.w)
        st = noise(s.w, 2, max(12, s.w // 14), 1)[0][:s.w]; st = np.clip(st * 2.2 - .35, 0, 1) * np.clip(1.15 - y * 1.3, 0, 1)
        f = 1 + lit * np.sin(y * math.pi) + noise(s.w, s.h, 5, .10 * k) - st * .26 * k - np.clip((y - .86) / .14, 0, 1) * .20 * k - np.clip((.05 - y) / .05, 0, 1) * .25 * k
        a = a * f[..., None]; g = a.mean(-1, keepdims=True); fade = np.clip(noise(s.w, s.h, 3, .5) + .12, 0, .3)[..., None] * k; a = a * (1 - fade) + (g * .5 + 120) * fade
        for i in range(seams): q = int((i + 1) / (seams + 1) * s.w); a[:, q:q + Q] *= .72; a[:, q + Q:q + 2 * Q] = a[:, q + Q:q + 2 * Q] * .9 + 22
        s.put(a + rng.normal(0, 2.5 * k, a.shape[:2])[..., None]); return s
PIC, EDGE = {}, {}
def keep(name, b): PIC[name] = (b.im if isinstance(b, Board) else b)

# ---- fascia boards of Bangsan (about 4 m x 1 m), each in the manner of one seen in the street
def fascia(n, bg, main, col, face, top=None, low=None, slats=0, depth=0, shade=None, outline=None, strip=None, side=None, frame='#b9bdc0', age=.6, w=288, h=72, **a):
    b = Board(w, h, bg)
    if slats: b.slats(slats)
    y0, y1 = .08, .94
    if strip: b.rect(0, 0, 1, .24, strip[0]); b.fit(top, strip[2] if len(strip) > 2 else 'gom', .5, .125, .9, .15, strip[1]); y0 = .27
    elif top: b.fit(top, 'gom', .5, .15, .86, .14, low[1] if low else col); y0 = .25
    if low:
        if len(low) > 2: b.rect(0, .78, 1, 1, low[2])
        b.fit(low[0], low[3] if len(low) > 3 else 'go', .5, .875, .84, .135, low[1]); y1 = .76
    x0 = .04
    if side: # small words in lines beside the large ones
        x0 = side[2]
        if len(side) > 3: b.rect(0, y0 - .02, x0 - .015, y1 + .02, side[3])
        for i, t in enumerate(side[0]): e = (y1 - y0) / len(side[0]); b.fit(t, 'go', x0 / 2, y0 + e * (i + .5), x0 - .05, e * .74, side[1])
    b.fit(main, face, (x0 + .96) / 2, (y0 + y1) / 2, .94 - x0, (y1 - y0) * .86, col, depth, shade, outline, **a)
    b.age(age, seams=1 if w > 200 else 0)
    if frame: b.frame(frame)
    keep(n, b)
fascia('f0', '#c4183c', '포장박스', '#ffffff', 'black', low=('칼라박스  택배박스  주문 제작', '#ffe9a8'), track=.03)
fascia('f1', '#17285e', '비닐 포장', '#f4f4f0', 'go', low=('PE  PP  OPP  HD  각종 봉투', '#f0c62c'), track=.04)
fascia('f2', '#e9ebea', '패키지', '#26292c', 'do', slats=13, depth=2.2, shade='#6a6e70', side=(['종이컵', '용기'], '#1f9a68', .36), frame='#d9dcdc', age=.35)
fascia('f3', '#18a7a0', '지물 벽지', '#ffd91f', 'black', top='벽지  장판  바닥재  인테리어 필름', strip=('#f0f2ee', '#22418a'), low=('시공 상담 환영', '#22418a', '#ffd91f'), depth=1, shade='#0c5f5c', track=.12)
fascia('f4', '#e2512a', '포장자재', '#ffffff', 'my', top='PE PP OPP HD 인쇄, 각종 비닐, 대형 봉투', strip=('#f3f1ea', '#33414f'), side=(['비니루', '봉투류'], '#fff3d8', .3), bold=2, low=('도매 소매 전국 배송', '#3b3f44', '#f3f1ea'))
fascia('f5', '#8d1426', '칼라박스', '#5b7be8', 'black', slats=12, depth=2.4, shade='#e9ecf6', top='박스 및 디자인 상담환영', low=('디자인  목형  인쇄', '#ffd23a'), frame='#5c0f1b', age=.4)
fascia('f6', '#f7f5ee', '벽지', '#c8202a', 'black', side=(['실크', '합지', '수입'], '#1d3f8f', .34), low=('벽지  장판  타일  시트지', '#ffffff', '#c8202a'), track=.5, outline=None)
fascia('f7', '#f3c41c', '제과 제빵 재료', '#5a2412', 'jua', top='베이킹 도구  초콜릿  몰드  포장', low=('소량 구매 환영', '#b3261e'), outline='#fff6d8', ow=1.4)
fascia('f8', '#2b46a6', '인쇄 스티커', '#ff6a2a', 'noto', slant=.18, outline='#ffffff', ow=.8, low=('카탈로그  라벨  명함  박스  쇼핑백', '#dfe6ff'), track=.02)
fascia('f9', '#f1efe9', '종이가방', '#2456a8', 'my', bold=2, strip=('#e87a93', '#ffffff'), top='OPP 인쇄  PET 전문포장지  PE PP HD PVC', low=('쇼핑백  부직포  에코백', '#24356b'))
fascia('f10', '#f3f0ea', '리본 포장지', '#33363a', 'song', strip=None, low=('선물포장  리본끈  꽃 포장', '#a07a86', '#f0c9cf'), track=.12, age=.8)
fascia('f11', '#24282b', '에어캡 완충재', '#f2f2ee', 'do', depth=1.6, shade='#8a8f92', slats=10, low=('뽁뽁이  테이프  스트레치 필름', '#7fd7c4'), frame='#3b4044', age=.3)
fascia('f12', '#12703f', '인조잔디 매트', '#ffffff', 'black', low=('현관매트  미끄럼방지  롤 판매', '#ffe14a'), track=.02)
fascia('f13', '#c01f2e', '달력 판촉물', '#ffffff', 'dok', strip=('#eceae2', '#2b2b2b', 'go'), top='카렌다 제작 판매', side=(['봉투', '스티커', '쇼핑백'], '#ffe9e0', .24), bold=1)
# ---- boards over the shops inside Jungbu market (about 3 m x 0.7 m)
def small(n, *a, **k): fascia(n, *a, w=232, h=56, **k)
small('j0', '#f6d021', '건어물 도매', '#c01820', 'black', low=('멸치  황태  오징어  새우', '#1c2f7a'))
small('j1', '#f4f3ec', '멸치 전문', '#1b3f96', 'go', low=('볶음용  국물용  선물세트', '#ffffff', '#c9202c'), side=(['남해', '여수'], '#c9202c', .24))
small('j2', '#1c3f94', '황태 북어', '#ffffff', 'black', low=('황태채  북어포  코다리', '#ffe14a'), track=.05)
small('j3', '#0f7a48', '김 미역 다시마', '#ffffff', 'go', low=('산지 직송  도매 소매', '#ffe98a'))
small('j4', '#c81e2a', '오징어 쥐포', '#fff7e0', 'black', low=('마른안주  반건조', '#ffffff'), outline='#7d0f18', ow=.8)
small('j5', '#f3efe2', '견과류', '#6a3a18', 'jua', side=(['호두', '아몬드', '잣'], '#2f7a3a', .3), low=('호두 땅콩 대추 곶감', '#ffffff', '#6a3a18'), track=.18)
small('j6', '#f2b91c', '제수용품', '#1b1b1b', 'my', bold=2, low=('굴비  북어  대추  밤', '#8f1a1a'), track=.1)
small('j7', '#ffffff', '굴비', '#14408e', 'black', side=(['영광', '법성포'], '#c9202c', .36), low=('선물용  제사용  택배', '#ffffff', '#14408e'), track=.4)
small('j8', '#a51622', '건고추 고춧가루', '#ffffff', 'go', low=('국산  직접 빻아 드립니다', '#ffe14a'))
small('j9', '#3b2a1e', '버섯 나물', '#f4ead2', 'song', low=('표고  목이  고사리  취나물', '#d9b46a'), track=.14, bold=1)
# ---- boards that hang over the aisle, both sides alike (0.9 m x 0.55 m), and round lit ones
def hang(n, bg, big, col, face, low=None, lc='#ffffff', lb=None, **a):
    b = Board(88, 56, bg)
    if low: b.rect(0, .68, 1, 1, lb or bg); b.fit(low, 'go', .5, .83, .86, .19, lc); b.fit(big, face, .5, .36, .88, .5, col, **a)
    else: b.fit(big, face, .5, .5, .86, .72, col, **a)
    keep(n, b.age(.5).frame('#c9ccce', 1.2))
hang('h0', '#f7d51d', '멸치', '#c81d25', 'black', '다시용 볶음용', '#ffffff', '#1b3f96'); hang('h1', '#f6f5ef', '황태채', '#1b3f96', 'go', '도매가격', '#ffffff', '#c81d25'); hang('h2', '#1d4a9e', '오징어', '#ffffff', 'black', '마른안주', '#ffe14a')
hang('h3', '#f6f5ef', '진미채', '#c81d25', 'jua', '맛보고 사세요', '#ffffff', '#12703f'); hang('h4', '#12703f', '돌김 파래김', '#ffffff', 'go', '백 장 한 톳', '#ffe98a'); hang('h5', '#f7d51d', '호두 잣', '#4a2512', 'black', '햇견과', '#ffffff', '#4a2512'); hang('h6', '#c81d25', '건새우', '#ffffff', 'go', '꽃새우 두절새우', '#ffe9c0'); hang('h7', '#26292c', '굴비 세트', '#f4d79a', 'my', '택배 발송', '#ffffff', bold=2)
def disc(n, bg, rim, a, b, col):
    s = Board(80, 80, '#4b4640'); s.d.ellipse([2 * Q, 2 * Q, 78 * Q, 78 * Q], fill=rgb('#d5d8d8')); s.d.ellipse([4 * Q, 4 * Q, 76 * Q, 76 * Q], fill=rgb(rim)); s.d.ellipse([10 * Q, 10 * Q, 70 * Q, 70 * Q], fill=rgb(bg)); s.fit(a, 'go', .5, .33, .5, .15, rim); s.fit(b, 'black', .5, .56, .66, .26, col); keep(n, s.age(.25, .2))
disc('o0', '#fbfaf2', '#1b3f96', '건어물', '도매', '#c81d25'); disc('o1', '#fbfaf2', '#c81d25', '국물용', '멸치', '#1b3f96'); disc('o2', '#fff3b8', '#12703f', '제사용', '황태', '#c81d25')
# ---- upright signs on the walls (0.6 m x 1.8 m)
def up(n, bg, t, col, face, foot=None, fb='#ffffff', fc='#222222', **a):
    b = Board(48, 144, bg); y = .97
    if foot: b.rect(0, .84, 1, 1, fb); b.fit(foot, 'go', .5, .92, .84, .09, fc); y = .82
    b.fit(t, face, .5, y / 2 + .01, .74, y - .07, col, vertical=True, track=.02, **a); keep(n, b.age(.6).frame('#c2c6c8', 1.4))
up('u0', '#c4183c', '포장자재', '#ffffff', 'black', '도매'); up('u1', '#f3c41c', '벽지장판', '#1c2f7a', 'go', '2층', '#1c2f7a', '#ffffff'); up('u2', '#1f3f98', '인쇄박스', '#ffffff', 'go', '제작', '#ffe14a', '#1f3f98'); up('u3', '#f5f3ec', '제과제빵', '#8a3a18', 'jua', '재료', '#8a3a18', '#ffffff'); up('u4', '#12703f', '비닐봉투', '#ffffff', 'black'); up('u5', '#f5f3ec', '스티커', '#c4183c', 'go', '라벨', '#1f3f98', '#ffffff')
# ---- pieces of the two gates: blue letters standing on a white board
WHITE = '#eceff1'; NAVY = '#1b3a8c'
def letters(n, w, h, rows, seams=0):
    b = Board(w, h, WHITE)
    for t, k, cx, cy, ww, hh, dep in rows: b.fit(t, k, cx, cy, ww, hh, NAVY if dep else '#3b4a6a', dep, '#0f2157')
    keep(n, b.age(.22, 0))
letters('gname', 400, 88, [('중부건어물시장', 'jua', .5, .36, .97, .58, 1.6), ('Jungbu Dried Seafoods Market', 'gom', .5, .84, .86, .2, 0)])
letters('gbest', 400, 60, [('국내 최대 건어물 전문시장', 'jua', .5, .5, .97, .8, 1.6)])
for i in '125': letters('g' + i, 68, 44, [(i + '문', 'jua', .5, .5, .84, .84, 1.6)])
letters('ghan', 148, 32, [('中部乾海物市場', 'my', .5, .5, .95, .76, .8)])
def emblem(s, cx, cy, r, blue, pale, eye='#16233f'):
    """our own round mark: a fish leaping over two waves"""
    P = lambda x, y: ((cx + x * r) * Q, (cy + y * r) * Q); s.d.ellipse([*P(-1, -1), *P(1, 1)], fill=rgb(blue)); t = np.linspace(0, 1, 40); q = lambda k: (-.62 + 1.1 * t, -.12 - .42 * np.sin(t * 2.6) + .30 * t + k * .23 * np.sin(np.pi * t ** .8))
    (x, a), (_, b) = q(-1), q(1); s.d.polygon([P(u, v) for u, v in zip(x, a)] + [P(u, v) for u, v in zip(x[::-1], b[::-1])], fill=rgb(pale)); u, v = x[-1], (a[-1] + b[-1]) / 2; s.d.polygon([P(u - .1, v), P(u + .28, v - .16), P(u + .17, v + .06), P(u + .2, v + .3)], fill=rgb(pale)); s.d.ellipse([*P(-.45, -.36), *P(-.36, -.27)], fill=rgb(eye))
    for dy in (.42, .64): e = np.linspace(-.75 if dy < .5 else -.6, .75 if dy < .5 else .6, 40); s.d.line([P(c, dy + .06 * math.sin(c * 12)) for c in e], fill=rgb(pale), width=int(.07 * r * Q))
s = Board(88, 96, WHITE); emblem(s, 44, 40, 37, '#1d4ea3', '#f4f6f7'); s.fit('SINCE 1957', 'gom', .5, .91, .72, .11, '#3b4a6a'); keep('gmark', s.age(.2, 0))
b = Board(360, 56, '#efe6e1'); b.fit('시장 정기휴무 안내', 'go', .5, .23, .5, .3, '#2b2b2b'); b.fit('매월 첫째, 셋째 일요일은 쉽니다', 'go', .5, .62, .84, .36, '#b7232c'); b.fit('중부건어물시장 상인회', 'gom', .5, .91, .26, .11, '#555555'); a = np.asarray(b.im).astype(float); a *= (1 + .05 * np.sin(np.arange(b.w) / b.w * 40 + np.sin(np.arange(b.w) / 60)))[None, :, None]; b.put(a); keep('gban', b.age(.4, 0))
# half round panel with sun rays over the arcade's end, and the band of circles under it
s = Board(256, 132, '#e3d3a0'); c = (128 * Q, 130 * Q)
for i in range(13): t = math.pi * (i + .5) / 13; s.d.line([c, (c[0] + math.cos(t) * 140 * Q, c[1] - math.sin(t) * 140 * Q)], fill=rgb('#f6f1e0'), width=2 * Q)
emblem(s, 128, 84, 27, '#d8574a', '#fbf2dc')
for i, ch in enumerate('국내최대 건어물전문시장'):
    if ch != ' ': t = math.pi * (.90 - .80 * i / 11); m = mask(ch, 'jua', 20 * Q).rotate(math.degrees(t) - 90, expand=True, resample=Image.BICUBIC); x, y = c[0] + math.cos(t) * 98 * Q, c[1] - math.sin(t) * 98 * Q; s.im.paste(rgb('#1b3a8c'), (int(x - m.width / 2), int(y - m.height / 2)), m)
keep('gsun', s.age(.35, 0))
s = Board(176, 40, '#7fa9c9'); 
for i, (x, y, r, q) in enumerate([(14, 40, 26, '#e9dfb8'), (46, 6, 24, '#a9cbe0'), (78, 38, 28, '#cfd9d2'), (112, 4, 26, '#e9dfb8'), (140, 40, 26, '#8fb6d6'), (172, 8, 24, '#cfd9d2')]): s.d.ellipse([(x - r) * Q, (y - r) * Q, (x + r) * Q, (y + r) * Q], fill=rgb(q), outline=rgb('#5b6f86'), width=Q); s.d.ellipse([(x - r * .55) * Q, (y - r * .55) * Q, (x + r * .55) * Q, (y + r * .55) * Q], fill=rgb('#6f9cc2' if i % 2 else '#d7e6ec'), outline=rgb('#5b6f86'), width=Q)
keep('gmos', s.age(.4, 0))
# faint fish-scale lines of the white gate boards
s = Board(128, 88, WHITE)
for x, y, r in ((20, 30, 34), (70, 74, 44), (112, 16, 38), (44, -14, 40)): s.d.ellipse([(x - r) * Q, (y - r) * Q, (x + r) * Q, (y + r) * Q], outline=rgb('#dbe1e6'), width=2 * Q)
keep('gplain', s.age(.25, 0))
# ---- price cards written by hand on card, and on fluorescent paper
def card(n, bg, rows, w=60, h=44):
    b = Board(w, h, bg)
    for i, (t, k, col, hh) in enumerate(rows): b.fit(t, k, .5, (i + .5) / len(rows), .9, hh, col, bold=1 if k == 'pen' else 0)
    keep(n, b.age(.3, 0))
card('p0', '#f4efdf', [('볶음멸치', 'pen', '#1b1b1b', .42), ('1근 9,000', 'pen', '#c01820', .42)]); card('p1', '#fbfbf4', [('황태채', 'pen', '#1b2f86', .42), ('만원', 'pen', '#c01820', .44)]); card('p2', '#f7ee6a', [('건새우', 'pen', '#1b1b1b', .4), ('8,000원', 'pen', '#c01820', .42)]); card('p3', '#f7a8b8', [('오징어 5미', 'pen', '#1b1b1b', .36), ('15,000', 'pen', '#1b2f86', .42)]); card('p4', '#c9b48c', [('돌김 1톳', 'pen', '#1b1b1b', .4), ('12,000', 'pen', '#7d1414', .42)]); card('p5', '#a9e07a', [('쥐포 특', 'pen', '#1b1b1b', .4), ('만원', 'pen', '#c01820', .44)])
# ---- cartons, seen from the side
def carton(n, bg, big, sub, col, face='go', tape='#c9a56a', w=112, h=72):
    b = Board(w, h, bg); a = np.asarray(b.im).astype(float) * (1 + noise(b.w, b.h, 9, .07) + noise(b.w, b.h, 90, .04))[..., None]; b.put(a)
    if big: b.rect(.06, .2, .94, .225, col); b.rect(.06, .9, .94, .92, col); b.fit(big, face, .5, .5, .8, .38, col); b.fit(sub, 'go', .5, .8, .7, .1, col)
    else: b.fit(sub, 'go', .5, .55, .4, .12, col)
    a = np.asarray(b.im).astype(float); y = np.linspace(0, 1, b.h)[:, None, None]; a *= .84 + .2 * y ** .5 - .12 * (y < .03); t = slice(int(b.w * .46), int(b.w * .54)); a[:int(b.h * .16), t] = a[:int(b.h * .16), t] * .35 + np.array(rgb(tape)) * .65; b.put(a); keep(n, b)
carton('c0', '#c39a66', '남해 멸치', '건어물 10 kg', '#1b3f96'); carton('c1', '#efece2', '황태', '덕장에서 말린 명태', '#c01820', 'my'); carton('c2', '#b98c58', '', '취급주의', '#5a3d20'); carton('c3', '#2f6fb0', '건오징어', '동해안  20미', '#f7f3e4', 'black'); carton('c4', '#e8c23a', '구운김', '선물세트', '#12603a', 'jua'); carton('c5', '#c8a273', '포장박스', '3호  50매', '#2b2b2b', 'do')
# ---- cloth and metal
def field(n, w, h, f):
    y, x = np.mgrid[0:h * Q, 0:w * Q] / Q; a = f(x / w, y / h); keep(n, Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
C = lambda h: np.array(rgb(h), float)
def stripes(n, a, b, k=8):
    def f(x, y): m = ((x * k) % 1 < .5)[..., None]; q = np.where(m, C(a), C(b)); st = np.interp(noise(q.shape[1], q.shape[0], 5, 1), [-.5, 0, .5], [.88, 1, 1.03]); return q * (st * (1.04 - .22 * y ** 2))[..., None] * (1 - .28 * (y > .93))[..., None]
    field(n, 96, 72, f)
stripes('a0', '#26282a', '#e9e7df'); stripes('a1', '#1f6fb5', '#2a7cc2', 12); stripes('a2', '#8f3f34', '#97473a', 5); stripes('a3', '#f1efe6', '#d9a62c', 9); stripes('a4', '#c2514c', '#f0e6de', 7); stripes('a5', '#1c7f6a', '#23896f', 10)
field('shut', 64, 64, lambda x, y: C('#aeb4b6')[None, None] * np.interp((y * 11) % 1, [0, .1, .2, .8, 1], [.55, 1.12, 1.04, .9, .62])[..., None] * (1 + noise(x.shape[1], x.shape[0], 6, .12))[..., None])
field('louv', 64, 48, lambda x, y: C('#c3c6c5')[None, None] * np.interp((y * 7) % 1, [0, .25, .6, .75, 1], [1.08, .95, .7, .3, .28])[..., None])
field('poly', 64, 64, lambda x, y: C('#d5dcd9')[None, None] * (1 - .16 * ((x * 8) % 1 < .12) + noise(x.shape[1], x.shape[0], 5, .16) - .1 * y)[..., None])
field('grass', 48, 64, lambda x, y: C('#2f6d33')[None, None] * (.55 + .9 * rng.random(x.shape))[..., None])
def paperrolls():
    w, h = 176, 112; b = Board(w, h, '#40362c'); x = 0; tone = ['#efe9db', '#d9ccb4', '#c5d2cc', '#b5bfc8', '#ead9d2', '#cdbd9f', '#f4f2ea', '#8f9d8a', '#a9927a', '#dedbd3', '#6f7f8f', '#c98f86', '#5f6a58']; i = 0
    while x < w:
        r = 9.5 + rng.random() * 2; top = rng.random() * 14; n = int(r * Q); X = int(x * Q); u = (np.arange(n) + .5) / n * 2 - 1; q = C(tone[rng.integers(len(tone))]); L = (.42 + .62 * np.sqrt(1 - u * u) * (1 - .25 * u))[None, :, None]; hh = b.h - int(top * Q); v = np.arange(hh)[:, None] / Q; t = np.arcsin(u)[None] * r / 2; k = i % 4
        pat = [np.zeros_like(v + t), .10 * (np.sin(t * 2.2) > .2), .09 * (np.sin(v * .7) * np.sin(t * .9 + (np.floor(v / 4.5) % 2) * 1.6) > .35), .07 * np.sin(v * 1.9 + np.sin(t) * 2)][k]
        a = np.asarray(b.im).copy(); a[int(top * Q):, X:X + n] = np.clip((q * (1 - pat + rng.normal(0, .012, pat.shape))[..., None] * L)[:, :a.shape[1] - X], 0, 255); b.put(a); b.d.ellipse([X, (top - 1.6) * Q, X + n, (top + 1.6) * Q], fill=tuple(int(v * .8) for v in q)); b.d.ellipse([X + n * .3, (top - .5) * Q, X + n * .7, (top + .5) * Q], fill=(60, 44, 30)); x += r + .3; i += 1
    keep('rolls', b)
paperrolls()
def colourrolls(): # wrapping vinyl in many colours, standing side by side
    w, h = 128, 96; b = Board(w, h, '#2c2a28'); x = 0
    for i, q in enumerate(['#1c1c1e', '#b8202a', '#d85a28', '#e8c12a', '#f2efe6', '#e79ab4', '#d1d5d8', '#2a6fb4', '#7a4a9a', '#2c8a54', '#c9a24a', '#e8e4d8', '#b8202a', '#20304f']):
        r = w / 14; n = int(r * Q); X = int(x * Q); u = (np.arange(n) + .5) / n * 2 - 1; top = int((4 + rng.random() * 18) * Q); a = np.asarray(b.im).astype(float).copy(); L = .35 + .6 * np.sqrt(1 - u * u) + .5 * np.exp(-((u + .35) / .12) ** 2); a[top:, X:X + n] = (C(q) * L[None, :, None])[..., :3] + 60 * np.exp(-((u + .35) / .08) ** 2)[None, :, None]; b.put(a); x += r
    keep('vinyl', b)
colourrolls()

# ---- goods from Blender
for f in sorted(glob.glob(GOODS + '/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f)
    if n in ('hwangtae', 'gulbi', 'squidflat'):
        a = np.asarray(im.convert('RGBA')).astype(float); A = a[..., 3] > 60; hh, ww = A.shape; out = []
        for i in range(7): # outline as pairs of heights along the length
            x = min(ww - 1, int((.008 + .984 * i / 6) * ww)); col = A[:, max(0, x - 5):x + 6].any(1); ys = np.nonzero(col)[0]; out.append([round(x / ww, 3), round(1 - ys.max() / hh, 3), round(1 - ys.min() / hh, 3)] if len(ys) else [round(x / ww, 3), .5, .5])
        EDGE[n] = out; mean = a[A][:, :3].mean(0); rgbp = np.where(A[..., None], a[..., :3], mean); base = Image.fromarray(rgbp.astype(np.uint8)); m = Image.fromarray((A * 255).astype(np.uint8)) # colour runs over the edge, so that no pale seam shows
        for k in (24, 12, 6): bl = Image.fromarray(np.where(A[..., None], a[..., :3], 0).astype(np.uint8)).filter(ImageFilter.GaussianBlur(k)); mm = np.asarray(m.filter(ImageFilter.GaussianBlur(k))).astype(float)[..., None] / 255; q = np.asarray(bl) / np.maximum(mm, .02); base = Image.fromarray(np.where(A[..., None], a[..., :3], np.where(mm > .05, np.clip(q, 0, 255), np.asarray(base))).astype(np.uint8))
        im = base
    im = im.convert('RGB')
    if n in ('bagpollack', 'baganchovy', 'bagshrimp', 'bagsquid', 'bagred', 'bagjwipo', 'bagmushroom', 'bagkelp', 'laver'):
        b = Board(1, 1, '#ffffff'); b.im = im; b.w, b.h = im.size; b.d = ImageDraw.Draw(im); q = {'bagpollack': ('황태채', '#1b3f96', '#f7f7f0'), 'baganchovy': ('멸치', '#ffffff', '#1b3f96'), 'bagshrimp': ('건새우', '#c01820', '#f7f7f0'), 'bagsquid': ('오징어', '#ffffff', '#c01820'), 'bagred': None, 'bagjwipo': ('쥐포', '#c01820', '#f7d51d'), 'bagmushroom': ('표고', '#ffffff', '#12703f'), 'bagkelp': ('다시마', '#12703f', '#f7f7f0'), 'laver': ('재래김', '#ffffff', '#c01820')}[n]
        if q: x0, y0, x1, y1 = (.30, .0, .70, 1.) if n == 'laver' else (.60, .08, .93, .36); b.rect(x0, y0, x1, y1, q[2]); b.fit(q[0], 'go', (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * .84, .26 if n == 'laver' else (y1 - y0) * .66, q[1])
        if n == 'laver': b.rect(.30, .1, .70, .13, '#f4e9c0'); b.rect(.30, .87, .70, .9, '#f4e9c0')
        im = b.im
    keep(n, im)

# ---- all on one sheet: cells start on whole blocks of 4 texels and carry 4 texels of their own edge round them, for the smaller copies
SMALL = {n: 112 / 144 for n in 'anchovy anchovybig shrimps pollackshred squidshred chillies walnut almond peanut jujube pinenut shiitake kelp'.split()} | {n: 6 / 7 for n in 'inbox invinyl inpaper inbake indried'.split()}
cells = []
for n, im in PIC.items():
    k = 2 if os.path.exists(f'{GOODS}/{n}.png') else Q; g = SMALL.get(n, 1) if k == 2 else 1; w, h = round(im.width / k * g), round(im.height / k * g); im = im.resize((w, h), Image.LANCZOS)
    if k == 2: im = im.filter(ImageFilter.UnsharpMask(1, 60, 2))
    cells.append((n, im))
cells.sort(key=lambda c: (-c[1].height, -c[1].width)); G = 4; up4 = lambda v: (v + 3) // 4 * 4
rows, SPOT, S = [], {}, Image.new('RGB', (W, H), (128, 124, 118))
for n, im in cells:
    w, h = up4(im.width + 2 * G), up4(im.height + 2 * G)
    for r in rows:
        if r[1] >= h and r[2] + w <= W: break
    else:
        r = [sum(q[1] for q in rows), h, 0]; rows.append(r)
        if r[0] + h > H: print('no room for', n, w, h); continue
    if r[0] + h > H: print('no room for', n); continue
    a = np.pad(np.asarray(im), ((G, h - im.height - G), (G, w - im.width - G), (0, 0)), 'edge'); S.paste(Image.fromarray(a), (r[2], r[0])); SPOT[n] = [r[2] + G, r[0] + G, im.width, im.height]; r[2] += w
print('rows end at', sum(q[1] for q in rows), 'free', [(q[0], q[1], W - q[2]) for q in rows])
os.makedirs(OUT, exist_ok=True); S.save(OUT + '/sheet.webp', quality=88, method=6); S.save('/tmp/jb/sheet.png'); print(os.path.getsize(OUT + '/sheet.webp') // 1024, 'KB')
open(OUT + '/spots.js', 'w').write('// Written by scripts/markets/jungbu-sheet.py: where each picture lies on sheet.webp (left, top, width, height in texels).\nexport const W = %d, H = %d;\nexport const SPOT = {\n%s\n};\n// outlines of the fish: [along, lower edge, upper edge] in shares of the picture\nexport const EDGE = %s;\n' % (W, H, '\n'.join('  %s: %s,' % (k, json.dumps(v)) for k, v in SPOT.items()), json.dumps(EDGE)))

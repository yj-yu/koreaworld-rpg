"""Prints for packs, boxes, notebooks: drawn here, no brand and no known figure. labels(out) gives a list of files."""
import math, os, random, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FONTS = os.environ.get('FONTS', '/tmp/fonts')
def face(n, s): return ImageFont.truetype([f for f in glob.glob(FONTS + '/**/*.ttf', recursive=True) if n in f][0], s)
HUE = ['#e23b3b', '#f0b31c', '#2c78c8', '#2fa35c', '#ec6f9f', '#7b54b5', '#f07f22', '#39b3cc', '#f3efe4', '#22304f', '#b7d334', '#f7c9d8']
WORDS = ['슬라임', '미니카', '블록', '비눗방울', '물총', '스티커', '팽이', '요요', '색연필', '공기', '퍼즐', '로봇', '왕구슬', '인형', '클레이', '딱지', '풍선', '낚시놀이', '병원놀이', '소꿉놀이', '크레용', '지우개', '색종이', '구급차']
def dk(h, k): return tuple(max(0, min(255, round(int(h[i:i + 2], 16) * k))) for i in (1, 3, 5))
def thing(d, r, x, y, s, c, c2):
    k = r.randrange(9)
    if k == 0: # face
        for a in (-1, 1): d.ellipse([x + a * s * .55 - s * .3, y - s * .95, x + a * s * .55 + s * .3, y - s * .35], fill=dk(c, .9))
        d.ellipse([x - s * .85, y - s * .75, x + s * .85, y + s * .8], fill=c)
        for a in (-1, 1): d.ellipse([x + a * s * .32 - s * .1, y - s * .15, x + a * s * .32 + s * .1, y + s * .08], fill='#222'); d.ellipse([x + a * s * .5 - s * .13, y + s * .15, x + a * s * .5 + s * .13, y + s * .33], fill=c2)
        d.arc([x - s * .2, y + s * .05, x + s * .2, y + s * .35], 0, 180, fill='#222', width=max(1, int(s * .06)))
    elif k == 1: # car
        d.rounded_rectangle([x - s, y - s * .1, x + s, y + s * .45], s * .2, fill=c); d.rounded_rectangle([x - s * .5, y - s * .55, x + s * .45, y + s * .1], s * .2, fill=dk(c, .85)); d.rectangle([x - s * .35, y - s * .4, x + s * .3, y - s * .08], fill='#cfe9f5')
        for a in (-1, 1): d.ellipse([x + a * s * .55 - s * .25, y + s * .2, x + a * s * .55 + s * .25, y + s * .7], fill='#26262b'); d.ellipse([x + a * s * .55 - s * .1, y + s * .35, x + a * s * .55 + s * .1, y + s * .55], fill='#ccc')
    elif k == 2: # star
        d.polygon([(x + (s if i % 2 == 0 else s * .45) * math.sin(i * math.pi / 5), y - (s if i % 2 == 0 else s * .45) * math.cos(i * math.pi / 5)) for i in range(10)], fill=c, outline='#fff')
    elif k == 3: # blocks
        for a, b, q in ((-.6, .3, c), (.1, .3, c2), (-.25, -.35, '#fff')): d.rectangle([x + a * s, y + b * s - s * .3, x + (a + .65) * s, y + (b + .3) * s], fill=q, outline='#333'); [d.rectangle([x + (a + e) * s, y + (b - .42) * s, x + (a + e + .18) * s, y + (b - .3) * s], fill=q, outline='#333') for e in (.1, .38)]
    elif k == 4: # balls
        for a, b, q in ((-.4, .2, c), (.35, .25, c2), (0, -.35, '#ffffff')): d.ellipse([x + a * s - s * .45, y + b * s - s * .45, x + a * s + s * .45, y + b * s + s * .45], fill=q); d.ellipse([x + a * s - s * .25, y + b * s - s * .3, x + a * s - s * .02, y + b * s - s * .1], fill='#fff')
    elif k == 5: # dress figure
        d.polygon([(x, y - s * .3), (x - s * .6, y + s * .8), (x + s * .6, y + s * .8)], fill=c); d.ellipse([x - s * .42, y - s, x + s * .42, y - s * .1], fill='#6a3f28'); d.ellipse([x - s * .3, y - s * .8, x + s * .3, y - s * .15], fill='#f6d3b8')
    elif k == 6: # robot
        d.rectangle([x - s * .4, y - s * .8, x + s * .4, y - s * .2], fill=c2); d.rectangle([x - s * .28, y - s * .62, x + s * .28, y - s * .42], fill='#dff'); d.rectangle([x - s * .55, y - s * .15, x + s * .55, y + s * .55], fill=c); d.rectangle([x - s * .4, y + s * .55, x - s * .1, y + s * .95], fill=c2); d.rectangle([x + s * .1, y + s * .55, x + s * .4, y + s * .95], fill=c2)
    elif k == 7: # pencils
        for i in range(5): X = x - s * .8 + i * s * .4; q = HUE[(i * 3 + r.randrange(3)) % 8]; d.rectangle([X - s * .13, y - s * .5, X + s * .13, y + s * .9], fill=q); d.polygon([(X - s * .13, y - s * .5), (X + s * .13, y - s * .5), (X, y - s * .95)], fill='#f1d9b0')
    else: # dinosaur
        d.ellipse([x - s * .7, y - s * .1, x + s * .5, y + s * .75], fill=c); d.ellipse([x + s * .05, y - s * .85, x + s * .85, y - s * .15], fill=c); d.polygon([(x + s * .1, y - s * .5), (x + s * .5, y - s * .3), (x + s * .3, y + s * .3), (x - s * .1, y + s * .2)], fill=c); d.polygon([(x - s * .6, y + s * .2), (x - s * 1.1, y - s * .1), (x - s * .5, y + s * .6)], fill=c); d.ellipse([x + s * .4, y - s * .65, x + s * .55, y - s * .5], fill='#222')
def labels(out, n=72, seed=5):
    os.makedirs(out, exist_ok=True); F = {}
    for i in range(n):
        p = f'{out}/l{i}.png'; F[i] = p
        if os.path.exists(p): continue
        r = random.Random(seed * 100 + i); shape = i % 3; w, h = ((160, 220), (240, 160), (180, 180))[shape]; c, c2, c3 = r.sample(HUE, 3); im = Image.new('RGB', (w, h), c); d = ImageDraw.Draw(im)
        t = r.randrange(5)
        if t == 0:
            for a in range(0, 24): A = a * math.pi / 12; d.polygon([(w / 2, h / 2), (w / 2 + 300 * math.cos(A), h / 2 + 300 * math.sin(A)), (w / 2 + 300 * math.cos(A + .13), h / 2 + 300 * math.sin(A + .13))], fill=dk(c, 1.18))
        elif t == 1: d.rectangle([0, h * .62, w, h], fill=c2); d.ellipse([-w * .2, h * .5, w * 1.2, h * .85], fill=c2)
        elif t == 2: [d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=dk(c, .85)) for x in range(8, w, 28) for y in range(8, h, 28)]
        elif t == 3: [d.line([(x, 0), (x - h, h)], fill=dk(c, 1.12), width=10) for x in range(0, w + h, 34)]
        else: d.rounded_rectangle([12, 34, w - 12, h - 12], 14, fill='#f7f4ea')
        s = min(w, h) * .27; thing(d, r, w * .5, h * .6, s, c3, c2)
        if r.random() < .5: thing(d, r, w * .2, h * .82, s * .4, c2, c3)
        word = r.choice(WORDS); f = face(r.choice(['BlackHanSans', 'Jua_', 'BagelFat', 'DoHyeon']), int(h * .2)); b = d.textbbox((0, 0), word, font=f); x = (w - b[2]) / 2
        d.text((x, 5), word, font=f, fill='#ffffff' if c not in ('#f3efe4', '#f7c9d8') else c3, stroke_width=3, stroke_fill=dk(c3 if c3 != '#f3efe4' else '#22304f', .6))
        if r.random() < .5: d.rectangle([w - 42, h - 26, w - 8, h - 8], fill='#fff'); [d.line([(w - 40 + k * 3, h - 24), (w - 40 + k * 3, h - 11)], fill='#111', width=1 + k % 2) for k in range(10)]
        im.save(p)
    return [F[i] for i in range(n)]

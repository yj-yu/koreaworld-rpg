# Flat pictures of the two streets: price boards by hand, the printed boards, the wall of the shrine, cloth, tarpaulin, wood, letters on the road.
import numpy as np
from PIL import Image, ImageDraw
from pictures import card, worn, fit, noise, hexc
r = np.random.default_rng(77)
img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
RED, BLACK, BLUE, GREEN = '#c0211c', '#1a1a1d', '#1d3f8a', '#1c6a3c'
CARD, PAPER, YELLOW, PINK = '#b98f5e', '#f1ece0', '#f1da55', '#f3b7bd'
def cards():
    C = dict(
        c1=([['골라 골라', RED, 1], ['1,000원', BLACK, 1.2, 'dokdo']], CARD), c2=([['바지', BLUE, .8], ['2,000원', RED, 1.1]], PAPER), c3=([['무조건', BLACK, .8], ['3천원', RED, 1.3, 'brush']], YELLOW), c4=([['신발', BLACK, .9], ['5,000원', BLUE, 1.1]], PAPER),
        c5=([['잠바 5천원', BLACK, 1], ['깎지 마세요', RED, .8]], CARD), c6=([['모자 3,000', RED, 1]], PAPER), c7=([['가방', BLACK, 1], ['만원', RED, 1.3, 'dokdo']], CARD), c8=([['헌책', BLACK, .9, 'brush'], ['권당 2,000원', BLUE, .9]], PAPER),
        c9=([['시계 고침', BLUE, 1], ['약 갈아요', BLACK, .9]], YELLOW), c10=([['옛날 물건', RED, 1, 'brush'], ['삽니다 팝니다', BLACK, .8]], PAPER), c11=([['LP 판', BLACK, 1.1, 'dokdo'], ['3천원부터', RED, .9]], CARD), c12=([['공구', BLACK, 1.1, 'brush'], ['골라잡아', RED, .9]], CARD),
        c13=([['라디오', BLUE, 1], ['소리 나옴', RED, .9]], PAPER), c14=([['만지지 마세요', BLACK, 1]], PINK), c15=([['토스트', RED, 1.1, 'brush'], ['1,000원', BLACK, 1]], PAPER), c16=([['식혜 2,000', RED, 1], ['냉커피 2,000', BLACK, .9]], PAPER))
    return {k: card(l, 164, 108, r, bg, None if i % 3 else RED) for i, (k, (l, bg)) in enumerate(C.items())}
def stone(n=256):
    """dressed granite in courses, the joints pointed, darker at the foot"""
    a = np.zeros((n, n, 3)); rows = 8; q = n // rows; g = noise(n, 60, r); big = noise(n, 6, r)
    a[:] = hexc('#8d887c')
    for j in range(rows):
        x = -int(r.integers(0, 30))
        while x < n:
            w = int(r.integers(40, 68)); t = r.normal(0, .045); c = hexc(['#b3b1aa', '#a6a5a0', '#bab6ab', '#9f9d97'][r.integers(0, 4)]) + t; y0, y1, x0, x1 = j * q + 2, (j + 1) * q - 2, max(0, x + 2), min(n, x + w - 2)
            if x1 > x0: yy, xx = np.mgrid[y0:y1, x0:x1]; e = np.minimum(np.minimum(yy - y0, y1 - 1 - yy), np.minimum(xx - (x + 2), x + w - 3 - xx)) / 5.; a[y0:y1, x0:x1] = c * (.8 + .22 * np.clip(e, 0, 1))[..., None] * np.where((yy - y0 < 2), 1.1, 1)[..., None]
            x += w
    a *= (1.06 + .16 * g + .16 * big + r.normal(0, .03, (n, n)))[..., None]; d = np.clip((np.arange(n) / n - .72) / .28, 0, 1)[:, None, None]; return img(a * (1 - d * .3) + hexc('#4b5140') * d * .1)
def tarp(n=192):
    y, x = np.mgrid[0:n, 0:n] / n; h = noise(n, 4, r) * 1.4
    for _ in range(26): a = r.uniform(0, 3.14); u = (x - r.random()) * np.cos(a) + (y - r.random()) * np.sin(a); h += r.uniform(.03, .12) * np.exp(-np.abs(u) * r.uniform(18, 60))
    gx, gy = np.gradient(h); s = np.clip(.78 + (gx + gy * .6) * 5, .42, 1.08); w = 1 + .05 * (((x * n).astype(int) % 4 < 2) ^ ((y * n).astype(int) % 4 < 2)); return img(np.repeat((s * w)[..., None], 3, 2))
def canvas(n=128):
    y, x = np.mgrid[0:n, 0:n] / n; s = .93 - .16 * np.exp(-np.abs(x - .02) * 40) - .16 * np.exp(-np.abs(x - .98) * 40) + .07 * np.sin(x * 3.14) + .14 * noise(n, 4, r) - .1 * y ** 3; s = s * (1 + r.normal(0, .025, (n, n))); return img(np.repeat(s[..., None], 3, 2))
def wood(n=128):
    y, x = np.mgrid[0:n, 0:n] / n; s = .92 + .1 * np.sin((y * 14 + noise(n, 3, r) * 1.8) * 6.28) + .3 * np.repeat(noise(n, 30, r).mean(1)[:, None], n, 1) + r.normal(0, .02, (n, n)); s = s * np.where((y * 4) % 1 < .03, .5, 1); return img(s[..., None] * hexc('#a67a4c') * 1.1)
def fine(kind, n=128):
    """cloth on the tables and mats on the ground"""
    from pictures import cloth
    if kind == 'silver': y, x = np.mgrid[0:n, 0:n]; s = .72 + .08 * (((x // 8) + (y // 8)) % 2) + .3 * noise(n, 6, r); return img(s[..., None] * np.ones(3))
    return img(cloth(kind, r, 512)).resize((n, n), Image.LANCZOS)
def concrete(n=128): return img((.72 + .2 * noise(n, 4, r) + r.normal(0, .03, (n, n)))[..., None] * np.ones(3))
def folds(w=64, h=160):
    """cloth that hangs: long soft folds, darker towards the hem"""
    x = np.arange(w) / w; y = np.arange(h)[:, None] / h; s = .84 + .1 * np.sin(x * 6.28 * 2.2 + .7 * np.sin(y * 3)) * (.3 + y) + .07 * np.sin(x * 6.28 * 5 + 1 + y) * y + .1 * noise(h, 5, r)[:, :w] - .12 * y; return img((s * (1 + r.normal(0, .02, (h, w))))[..., None] * np.ones(3))
def road(t, w, h):
    m = Image.new('RGB', (w, h), '#d9a92f'); a = Image.new('RGB', (w, h)); fit(a, (3, 3, w - 3, h - 3), t, 'black', '#ffffff'); k = np.asarray(a)[..., 0] / 255.; g = noise(max(w, h), 60, r)[:h, :w]; k = k * (g < .46); q = np.asarray(m) * (1 + .3 * g)[..., None]; return Image.fromarray(np.concatenate([q.clip(0, 255), k[..., None] * 255], -1).astype('uint8'), 'RGBA')
def letters(t, bg, ink, w, h, face='dohyeon', k=.16, edge=None, wear=.7):
    im = Image.new('RGB', (w, h), bg); fit(im, (w * .05, h * k, w * .95, h * (1 - k)), t, face, ink)
    if edge: ImageDraw.Draw(im).rectangle([2, 2, w - 3, h - 3], outline=edge, width=max(2, h // 30))
    return worn(im, r, wear)
def led():
    """a bar of lamps that runs over the street: letters made of dots"""
    w, h = 512, 56; im = Image.new('RGB', (w // 4, h // 4)); im2 = Image.new('RGB', (w, h)); fit(im2, (8, 6, w - 8, h - 6), '영업시간 10시~19시  식당가 21시까지', 'sans', '#ffffff', 700 if False else 400); a = np.asarray(im2)[..., 0] / 255.; y, x = np.mgrid[0:h, 0:w]; dot = ((x % 3 < 2) & (y % 3 < 2)) * 1.; g = a * (.35 + .65 * dot); return img(np.stack([g + .035, g * .52 + .035, g * .12 + .04], -1))
def board():
    w, h = 256, 208; im = Image.new('RGB', (w, h), '#b3202a'); d = ImageDraw.Draw(im); d.rectangle([0, 0, w, h * .24], '#f3efe6'); fit(im, (20, h * .04, w - 20, h * .2), '서울풍물시장', 'dohyeon', '#b3202a'); fit(im, (24, h * .32, w - 24, h * .56), '매주 화요일 휴무', 'black', '#ffffff'); fit(im, (30, h * .64, w - 30, h * .76), '상가 10:00~19:00', 'dohyeon', '#ffe9b0'); fit(im, (30, h * .81, w - 30, h * .93), '식당가 10:00~21:00', 'dohyeon', '#ffe9b0'); return worn(im, r, .6)
def all_():
    S = cards(); S |= dict(stone=stone(), tarp=tarp(), canvas=canvas(), wood=wood(), rug=fine('flower2'), felt=fine('#2b3550'), plaidcloth=fine('plaid3'), silver=fine('silver', 96), concrete=concrete(96), folds=folds(), denimcloth=fine('denim', 96), knitcloth=fine('knit0', 96), check=fine('plaid0', 96), led=led(), hours=board(), name=letters('서울풍물시장', '#8f86c4', '#f7f6ff', 256, 44, 'dohyeon', .12), when=road('토,일,공휴일 12~18시', 448, 50), white=Image.new('RGB', (12, 12), '#fff'), glow=Image.new('RGB', (12, 12), '#fff'))
    q = Image.new('RGBA', (7 * 64, 64))
    for i, c in enumerate('보행자전용도로'): q.paste(road(c, 64, 64), (i * 64, 0))
    S['only'] = q; return S
if __name__ == '__main__':
    S = all_(); im = Image.new('RGB', (1500, 1100), '#666'); x = y = h = 0
    for k, v in S.items():
        if x + v.width > 1500: x, y, h = 0, y + h + 4, 0
        im.paste(v, (x, y), v if v.mode == 'RGBA' else None); x += v.width + 4; h = max(h, v.height)
    im.save('/tmp/kit/sw.jpg')

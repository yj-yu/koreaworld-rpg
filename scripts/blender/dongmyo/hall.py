# Pictures of the inside of the Seoul Folk Flea Market: floor paint, ceiling, columns with the names of the parts, the boards of 청춘1번가, brick, tiles.
#   python3 hall.py OUT     hall.webp 1440 x 1024 and hall.js
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pictures import fit, noise, hexc, worn, retro, card, covers, spines, pack
r = np.random.default_rng(41); img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')); one = np.ones(3)
ZONES = [('빨강동', '식당가', '#c4302b'), ('주황동', '구제 의류', '#df7a22'), ('노랑동', '생활잡화', '#d8a51c'), ('초록동', '골동품, 만물', '#2f9a4e'), ('파랑동', '의류', '#2878c4'), ('남색동', '생활잡화', '#2c3f8f'), ('보라동', '취미생활', '#8a4aa0')]
def floor(n=256):
    """grey paint that shines: the lamp above mirrored in the middle, scuffs"""
    y, x = np.mgrid[0:n, 0:n] / n - .5; q = np.exp(-(x * x * 26 + y * y * 5)) * .2 + np.exp(-(x * x * 200 + y * y * 60)) * .2; s = .56 + .05 * noise(n, 5, r) + q; a = s[..., None] * (np.array([.93, .98, 1.02])); im = img(a); d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(46): X, Y, t, l = r.integers(0, n), r.integers(0, n), r.uniform(0, 3), r.uniform(6, 40); d.line([(X, Y), (X + np.cos(t) * l, Y + np.sin(t) * l)], (50, 54, 60, int(r.uniform(14, 50))), 1)
    return im
def ceiling(n=192):
    y, x = np.mgrid[0:n, 0:n]; s = .9 + r.normal(0, .012, (n, n)); g = noise(n, 90, r); s = s - .1 * (g > .42) * (noise(n, 40, r) > 0); m = n // 4; s = s * np.where((x % (2 * m) < 1.5) | (y % m < 1.5), .8, 1); return img(s[..., None] * np.array([1, 1, .985]))
def brick(n=192):
    a = np.ones((n, n, 3)) * hexc('#b9afa2'); h = 16
    for j in range(n // h):
        x = -int(j % 2 * 20)
        while x < n: c = hexc(['#a8583e', '#9a4c38', '#b56a4b', '#8d4636', '#a35f48'][r.integers(0, 5)]) * r.uniform(.9, 1.12); a[j * h + 1:(j + 1) * h - 1, max(0, x + 1):min(n, x + 39)] = c; a[j * h + 1:j * h + 3, max(0, x + 1):min(n, x + 39)] = c * 1.15; x += 40
    return img(a * (1 + .3 * noise(n, 40, r) + r.normal(0, .04, (n, n)))[..., None])
def rubble(w=192, h=192):
    """a wall of flat stones, as in the tea room"""
    a = np.ones((h, w, 3)) * hexc('#4c4640'); y = 0
    while y < h:
        q = int(r.integers(9, 20)); x = -int(r.integers(0, 20))
        while x < w: l = int(r.integers(18, 52)); c = hexc(['#8f8472', '#756b5d', '#a2947c', '#6a6660', '#8a7257'][r.integers(0, 5)]) * r.uniform(.85, 1.15); a[y + 1:min(h, y + q - 1), max(0, x + 1):min(w, x + l - 1)] = c; a[y + 1:y + 3, max(0, x + 1):min(w, x + l - 1)] = c * 1.2; x += l
        y += q
    return img(a * (1 + .35 * noise(w, 30, r)[:h] + r.normal(0, .04, (h, w)))[..., None])
def panel(w=128, h=192, c='#a8703c', boards=4):
    """wooden boards, upright, varnished"""
    x = np.arange(w)[None, :] / w; y = np.arange(h)[:, None] / h; q = noise(h, 3, r)[:, :w]; s = .9 + .12 * np.sin((x * 22 + q * 1.5) * 6.28) + .2 * np.repeat(noise(h, 40, r)[:1, :w], h, 0); s = s * np.where((x * boards) % 1 < .035, .5, 1) * (1.05 - .15 * y); return img(s[..., None] * hexc(c))
def tiles(w=256, h=128):
    """the eave of blue glazed tiles: round tiles in rows, white ends below"""
    x = np.arange(w)[None, :] / w; y = np.arange(h)[:, None] / h; u = (x * 12) % 1; ridge = np.clip(1 - np.abs(u - .5) * 3.2, 0, 1) ** .5; s = .32 + .55 * ridge + .5 * np.exp(-((u - .42) * 14) ** 2) * (ridge > 0); s = s * (.82 + .2 * ((y * 5) % 1)); a = np.repeat((s + np.zeros((h, w)))[..., None], 3, 2) * hexc('#2c5a9e') * 1.25; im = img(a * (1 + .15 * noise(w, 20, r)[:h])[..., None]); d = ImageDraw.Draw(im); d.rectangle([0, h - 18, w, h], '#1c2f52')
    for k in range(12): c = (k + .5) * w / 12; d.ellipse([c - 8, h - 17, c + 8, h - 1], '#eceae2', '#8b9099', 1); d.ellipse([c - 4, h - 13, c + 4, h - 5], outline='#9aa0aa')
    return im
def column(name, sub, col, w=100, h=400):
    im = Image.new('RGB', (w, h), '#eeede8'); d = ImageDraw.Draw(im); d.rectangle([0, h - 26, w, h], col)
    for i, c in enumerate(name): fit(im, (8, 34 + i * 84, w - 8, 34 + i * 84 + 78), c, 'black', col)
    a, *b = sub.split(', '); fit(im, (10, 292, w - 10, 316), a, 'sans', col); b and fit(im, (10, 320, w - 10, 344), b[0], 'sans', col); return worn(im, r, .5)
def way(items, w=448, h=64):
    im = Image.new('RGB', (w, h), '#e9e7f4'); d = ImageDraw.Draw(im); q = w / len(items)
    for i, (t, c, a) in enumerate(items):
        x = i * q; m = (x + 26, h / 2); d.ellipse([m[0] - 19, m[1] - 19, m[0] + 19, m[1] + 19], c); p = [(0, -12), (9, -1), (3, -1), (3, 11), (-3, 11), (-3, -1), (-9, -1)]; p = [{'u': (u, v), 'l': (v, u), 'r': (-v, u)}[a] for u, v in p]; d.polygon([(m[0] + u, m[1] + v) for u, v in p], '#fff'); fit(im, (x + 50, 16, x + q - 8, h - 16), t, 'dohyeon', '#2b2b38', align='l')
    return worn(im, r, .4)
def studio(w=384, h=84):
    """five square boards of the photo studio on brick"""
    im = brick(192).resize((h, h)); o = Image.new('RGB', (w, h)); [o.paste(im, (x, 0)) for x in range(0, w, h)]
    for i, c in enumerate('청춘사진관'): q = w / 5; b = Image.new('RGB', (62, 62), '#f2f1ec'); ImageDraw.Draw(b).rectangle([0, 0, 61, 61], outline='#8a5a30', width=4); fit(b, (11, 11, 51, 51), c, 'brush', '#2450a8'); o.paste(worn(b, r, .7), (int(i * q + q / 2 - 31), 11))
    return o
def blackboard(w=256, h=128):
    im = Image.new('RGB', (w, h), '#8a5a30'); d = ImageDraw.Draw(im); d.rectangle([6, 6, w - 6, h - 6], '#23473a'); g = lambda b, t, f='pen', c='#e8ece2': fit(im, b, t, f, c, jitter=.03, r=r, align='l'); g((18, 14, 120, 34), '12월 30일 수요일'); g((60, 44, 200, 78), '바르게 살자', 'brush', '#f2e9b0'); g((18, 90, 110, 110), '떠든 사람: 나'); g((150, 90, 240, 110), '숙제: 일기 쓰기'); return worn(im, r, .9)
def posters(w=256, h=160):
    im = img(np.ones((h, w, 3)) * hexc('#e6dfcc') * (1 + .15 * noise(w, 8, r)[:h])[..., None]); T = ['불조심', '저축', '쥐를 잡자', '독서 주간', '산불 조심', '표어', '국민 체조', '혼식', '달력', '운동회']
    for i in range(10):
        pw, ph = r.integers(38, 48), r.integers(56, 70); x, y = 6 + i % 5 * 50 + r.integers(-3, 4), 6 + i // 5 * 78 + r.integers(-3, 5); c = ['#c2402e', '#2f5f93', '#d6a634', '#3d7350', '#ece4cf', '#7c4a78'][r.integers(0, 6)]; p = Image.new('RGB', (pw, ph), c); d = ImageDraw.Draw(p); ink = '#22201c' if c in ('#ece4cf', '#d6a634') else '#fbf4e0'; fit(p, (4, 5, pw - 4, 19), T[i], 'black', ink); d.ellipse([pw * .25, 24, pw * .75, 24 + pw * .5], ['#f2dca0', '#e08a4a', '#dfe6ea'][i % 3]); d.polygon([(4, ph - 6), (pw / 2, ph * .6), (pw - 4, ph - 6)], ['#33302a', '#7c1f1a', '#1f3a5c'][i % 3]); p = worn(p, r, 1.2).rotate(r.normal(0, 1.4), expand=False, fillcolor='#d8d0bc'); im.paste(p, (int(x), int(y)))
    return im
def discs(w=256, h=128):
    """records on a wooden wall"""
    im = panel(256, 256, '#a8703c', 6).crop((0, 0, w, h)); C = img(covers(np.random.default_rng(8), 512)); d = ImageDraw.Draw(im)
    for i in range(8):
        x, y = 8 + i % 4 * 62, 6 + i // 4 * 62
        if i % 3 == 1: d.ellipse([x, y, x + 54, y + 54], '#141416'); [d.ellipse([x + k, y + k, x + 54 - k, y + 54 - k], outline='#34343a') for k in range(4, 18, 3)]; d.ellipse([x + 18, y + 18, x + 36, y + 36], ['#b8352a', '#d3a12f'][i % 2]); d.ellipse([x + 25, y + 25, x + 29, y + 29], '#eee')
        else: k = int(r.integers(0, 16)); im.paste(C.crop((k % 4 * 128, k // 4 * 128, k % 4 * 128 + 128, k // 4 * 128 + 128)).resize((54, 54), Image.LANCZOS), (x, y))
    return im
def door(w=128, h=256):
    """a wooden door with panes of ribbed glass"""
    im = panel(128, 256, '#b27a42', 1); d = ImageDraw.Draw(im)
    for j in range(4):
        for i in range(2): x, y = 16 + i * 50, 16 + j * 36; g = np.linspace(.62, .88, 44)[None, :] + .06 * np.sin(np.arange(44) * 1.6)[None, :]; p = img(np.repeat((g + np.zeros((30, 44)))[..., None], 3, 2) * np.array([.88, .97, .95])); im.paste(p, (x, y)); d.rectangle([x - 2, y - 2, x + 45, y + 31], outline='#6b4524', width=2)
    d.rectangle([14, 170, 114, 240], outline='#6b4524', width=3); d.rectangle([22, 178, 106, 232], outline='#c99559', width=2); d.ellipse([112, 146, 121, 155], '#c9a24a'); return im
def shopwindow(w=256, h=160):
    """the window of the radio repair shop: painted panes, sets behind glass"""
    im = Image.new('RGB', (w, h), '#a55a35'); d = ImageDraw.Draw(im)
    for i in range(3):
        for j in range(3):
            x, y = 8 + i * 60, 8 + j * 50; d.rectangle([x, y, x + 52, y + 42], '#1c2022')
            if i < 2: t = [['출장', 'TV'], ['수리', '가전'], ['판매', '제품']][j][i]; fit(im, (x + 7, y + 8, x + 46, y + 35), t, 'dohyeon', '#e0533c' if j + i < 2 else '#efe9da')
    for j in range(3): x, y = 190, 8 + j * 50; d.rectangle([x, y, w - 8, y + 42], '#5a5044'); d.rounded_rectangle([x + 6, y + 8, x + 50, y + 40], 4, '#3a2a1e'); d.rounded_rectangle([x + 10, y + 12, x + 36, y + 35], 5, '#6d7f80'); d.ellipse([x + 40, y + 14, x + 47, y + 21], '#c9b27a')
    return worn(im, r, .7)
def menu(w=320, h=112):
    im = Image.new('RGB', (w, h), '#f6f1e2'); d = ImageDraw.Draw(im); d.rectangle([0, 0, w, 24], '#a3241f'); fit(im, (90, 4, w - 90, 21), '차림표', 'black', '#fff3d6'); M = [('소머리국밥', '9,000'), ('잔치국수', '5,000'), ('빈대떡', '10,000'), ('콩나물밥', '6,000'), ('막걸리', '4,000'), ('칼국수', '7,000')]
    for i, (a, b) in enumerate(M): x, y = 10 + i // 3 * 156, 31 + i % 3 * 26; fit(im, (x, y, x + 86, y + 20), a, 'dohyeon', '#26221c', align='l'); fit(im, (x + 92, y + 2, x + 144, y + 19), b, 'dohyeon', '#b3241f', align='r')
    return worn(im, r, .5)
def kitchen(w=160, h=112):
    a = np.ones((h, w, 3)) * .9; a[(np.arange(h) % 14) < 1] *= .8; a[:, (np.arange(w) % 14) < 1] *= .8; im = img(a * (1 + .12 * noise(w, 6, r)[:h])[..., None]); d = ImageDraw.Draw(im)
    for i in range(7): x = 10 + i * 21; d.line([(x, 8), (x, 34)], '#8d9296', 3); d.ellipse([x - 7, 30, x + 7, 44], ['#aeb4b8', '#7f868b'][i % 2], '#5f6468')
    d.rectangle([0, 6, w, 9], '#777d82'); d.rectangle([0, 62, w, 66], '#9aa0a4')
    for i in range(9): x = 6 + i * 17; d.rectangle([x, 62 - 6 - i % 3 * 5, x + 14, 62], ['#eef0ee', '#d8dcdc', '#c94a3a'][i % 3])
    return im
def leaves(n=128):
    im = Image.new('RGBA', (n, n)); d = ImageDraw.Draw(im)
    for _ in range(150): x, y = r.normal(n / 2, n * .2, 2); t = r.uniform(0, 6.3); l = r.uniform(8, 15); c = tuple(int(v) for v in np.array([64, 104, 48]) * r.uniform(.6, 1.5)); d.polygon([(x, y), (x + np.cos(t - .4) * l * .5, y + np.sin(t - .4) * l * .5), (x + np.cos(t) * l, y + np.sin(t) * l), (x + np.cos(t + .4) * l * .5, y + np.sin(t + .4) * l * .5)], (*c, 255))
    return im
def flat(t, bg, ink, w, h, face='dohyeon', sub=None):
    im = Image.new('RGB', (w, h), bg); fit(im, (w * .07, h * .16, w * .93, h * (.62 if sub else .84)), t, face, ink); sub and fit(im, (w * .15, h * .68, w * .85, h * .86), sub, 'sans', ink); return worn(im, r, .5)
def main(out):
    B, G, R_ = '#2450a8', '#1c7a44', '#c22a24'; S = dict(floor=floor(), ceil=ceiling(), brick=brick(), rubble=rubble(), panel=panel(), tiles=tiles(), door=door(), blackboard=blackboard(), posters=posters(), discs=discs(), window=shopwindow(), menu=menu(), kitchen=kitchen(), leaves=leaves(), studio=studio(),
        s0=retro('청춘일번가', None, '#e8dcb8', 300, 100, r), s1=retro('청춘다방', '(tea room)', R_, 300, 128, r), s2=retro('레코드방', '(record room)', R_, 300, 128, r), s4=retro('문구점', '(stationery store)', B, 300, 128, r), s5=retro('추억의 교실', '(classroom)', G, 300, 128, r), s6=retro('풍물복덕방', '(real estate agency)', G, 300, 128, r), s7=retro('풍물전파사', '(radio repair)', G, 300, 128, r), s8=retro('청춘국밥', '(rice soup restaurant)', R_, 300, 128, r),
        way0=way([('초록동', '#2f9a4e', 'l'), ('청춘1번가', '#a3479a', 'u'), ('화장실', '#2878c4', 'r')]), way1=way([('파랑동', '#2878c4', 'l'), ('식당가', '#c4302b', 'u'), ('보라동', '#8a4a9e', 'r')]), exit=flat('나가는 곳', '#12813e', '#f2fff4', 160, 52, sub='EXIT'), music=flat('음악 신청', '#8c1c3c', '#f3d79a', 160, 44, 'brush'), post=flat('우편', '#b8251d', '#fff', 64, 28), court=flat('식당가', '#7c1f1a', '#f7e3b0', 256, 72, 'brush'), f1=flat('소머리국밥', '#8c1f1c', '#fff3d6', 200, 64, 'brush'), f2=flat('녹두빈대떡', '#26262a', '#f3cf62', 200, 64, 'brush'), f3=flat('잔치국수', '#c98a1e', '#241204', 200, 64, 'brush'), white=Image.new('RGB', (12, 12), '#fff'), glow=Image.new('RGB', (12, 12), '#fff'))
    s0 = Image.new('RGB', (300, 100), '#4a3a26'); fit(s0, (24, 18, 276, 82), '청춘1번가', 'brush', '#efe3bf'); S['s0'] = worn(s0, r, .8)
    for i, (a, b, c) in enumerate(ZONES): S[f'c{i}'] = column(a, b, c)
    d = Image.new('RGB', (200, 28), '#fff'); [fit(d, (i * 20 + 3, 3, i * 20 + 17, 25), str(i), 'dohyeon', '#111') for i in range(10)]; S['digits'] = Image.fromarray(np.concatenate([np.full((28, 200, 3), 255, 'uint8'), 255 - np.asarray(d)[..., :1]], -1), 'RGBA')
    pack(S, 1440, 1024, out, 'hall', 'hall.py', 86)
main(sys.argv[1])

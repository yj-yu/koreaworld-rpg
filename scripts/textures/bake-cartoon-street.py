"""The picture sheet of the cartoon street in Seongnae-dong: public/textures/cartoon-street.webp (2048 x 2048). Cells: public/visit/cartoon-street-line.js.

Everything is drawn here from numbers: no photograph, no logo, nobody's comic figures. Road view of June 2026 (Kakao Map) was looked at only to learn which walls
are painted and what the subject is: a night sky with a moon, a yellow sunburst with a clock, white rays on orange brick, a green garden wall with speech bubbles,
an ink pine, a patchwork picture on blue. The real pictures show the figures of a comic artist; the cat, the birds, the whale and the paper planes here are our own.
  python3 scripts/textures/bake-cartoon-street.py FONT_DIR      (FONT_DIR: Gaegu-Bold.ttf and Jua-Regular.ttf, SIL OFL 1.1, github.com/google/fonts)
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); N = 2048; S = 2
FONTS = sys.argv[1]; rng = np.random.default_rng(168)
sheet = Image.new('RGB', (N, N), '#8a8a86')
font = lambda f, s: ImageFont.truetype(os.path.join(FONTS, f + '.ttf'), int(s * S))
sin, cos, pi = math.sin, math.cos, math.pi


def noise(h, w, cell, oct=4):
    out = np.zeros((h, w)); amp, tot = 1., 0.
    for o in range(oct):
        c = max(2, cell / 2 ** o); g = Image.fromarray(rng.random((max(2, round(h / c)) + 1, max(2, round(w / c)) + 1)).astype('float32')).resize((w, h), Image.BICUBIC)
        out += amp * np.asarray(g); tot += amp; amp *= .55
    return out / tot * 2 - 1


class Wall:
    """A wall of w x h pixels, drawn at twice the size. Coordinates are final pixels."""
    def __init__(s, w, h, top, low=None):
        s.w, s.h = w, h; a = np.array(Image.new('RGB', (1, 1), top).getpixel((0, 0)), float); b = np.array(Image.new('RGB', (1, 1), low or top).getpixel((0, 0)), float)
        t = np.linspace(0, 1, h * S)[:, None, None]; s.im = Image.fromarray(np.clip(np.broadcast_to(a * (1 - t) + b * t, (h * S, w * S, 3)), 0, 255).astype('uint8')); s.d = ImageDraw.Draw(s.im)
    def poly(s, p, c): s.d.polygon([(x * S, y * S) for x, y in p], fill=c); return s
    def line(s, p, c, w=3): s.d.line([(x * S, y * S) for x, y in p], fill=c, width=max(1, int(w * S)), joint='curve'); [s.disc(x, y, w / 2, c) for x, y in (p if w > 3 else [])]; return s
    def disc(s, x, y, r, c, ry=None, out=None, w=3): ry = ry or r; s.d.ellipse([(x - r) * S, (y - ry) * S, (x + r) * S, (y + ry) * S], fill=c, outline=out, width=int(w * S)); return s
    def rect(s, x, y, w, h, c): s.d.rectangle([x * S, y * S, (x + w) * S, (y + h) * S], fill=c); return s
    def text(s, x, y, t, f, size, c, edge=None, ew=0): s.d.text((x * S, y * S), t, font=font(f, size), fill=c, anchor='mm', stroke_width=int(ew * S), stroke_fill=edge); return s
    def soft(s, draw, blur, k=1.):          # a blurred layer of light
        m = Image.new('L', s.im.size, 0); c = draw(ImageDraw.Draw(m)); m = m.filter(ImageFilter.GaussianBlur(blur * S)).point(lambda v: int(v * k)); s.im.paste(Image.new('RGB', s.im.size, c), (0, 0), m); s.d = ImageDraw.Draw(s.im); return s
    def star(s, x, y, r, c, a=0., n=5, inner=.45): return s.poly([(x + (r if i % 2 == 0 else r * inner) * sin(a + i * pi / n), y - (r if i % 2 == 0 else r * inner) * cos(a + i * pi / n)) for i in range(2 * n)], c)
    def done(s, x, y, brick=None, worn=.35, size=None):
        s.w, s.h = size or (s.w, s.h); a = np.asarray(s.im.resize((s.w, s.h), Image.LANCZOS), float); h, w = s.h, s.w
        a = a * (1 + .05 * noise(h, w, 140)[..., None] + .05 * noise(h, w, 9, 2)[..., None] + .035 * (rng.random((h, w, 1)) - .5))
        if brick:          # paint over brickwork: joints sink, every brick a little different
            bw, bh = brick; yy, xx = np.mgrid[0:h, 0:w]; r = (yy / bh).astype(int); u = xx / bw + .5 * (r % 2); q = u.astype(int); fx, fy = np.minimum(u % 1, 1 - u % 1) * bw, np.minimum(yy / bh % 1, 1 - yy / bh % 1) * bh
            tone = rng.uniform(.9, 1.07, (r.max() + 2, q.max() + 2))[r, q]; j = np.clip(np.minimum(fx, fy) / 1.6, 0, 1); lip = np.where((yy / bh % 1) * bh < 2.4, 1.06, 1); a = a * (tone * (.68 + .32 * j) * lip)[..., None]
        else:              # cement: fine cracks and chips where the paint has come off
            chip = np.clip((noise(h, w, 46, 5) - .62 + .1 * worn) * 9, 0, 1)[..., None] * worn; a = a * (1 - chip) + np.array([168, 160, 148.]) * chip
        run = np.clip(noise(h, w, 22, 3).mean(0) * 5, 0, 1)[None, :, None] * np.linspace(.0, .1, h)[:, None, None]; a *= 1 - run
        sheet.paste(Image.fromarray(np.clip(a, 0, 255).astype('uint8')), (x, y))


def curve(p, n=24):
    """Smooth line through points (Catmull-Rom)."""
    p = [p[0], *p, p[-1]]; out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = (np.array(q, float) for q in p[i - 1:i + 3])
        for k in range(n): t = k / n; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [tuple(p[-2])]


# ---- 1. night sky, 5.5 x 6.6 m: 1000 x 1200
def night():
    w, h = 1000, 1200; s = Wall(w, h, '#0c1a3e', '#1d3566')
    def milky(d):
        for i in range(260): t = rng.random(); x = (80 + t * 880 + rng.normal(0, 60)) * S; y = (900 - t * 760 + rng.normal(0, 55)) * S; r = rng.uniform(14, 60) * S; d.ellipse([x - r, y - r, x + r, y + r], fill=int(rng.uniform(40, 120)))
        return '#4a64a8'
    s.soft(milky, 34, .55)
    for i in range(900):
        t = rng.random(); near = rng.random() < .45; x = 80 + t * 880 + rng.normal(0, 70) if near else rng.random() * w; y = 900 - t * 760 + rng.normal(0, 64) if near else rng.random() * 1000; s.disc(x, y, rng.choice([.9, 1.3, 1.9, 2.8], p=[.42, .33, .19, .06]), ['#ffffff', '#dfe8ff', '#fff2c8'][rng.integers(3)])
    def halo(d): d.ellipse([90 * S, 120 * S, 430 * S, 460 * S], fill=200); return '#f4e7ae'
    s.soft(halo, 60, .42); s.disc(260, 290, 118, '#f3e6b2'); s.soft(lambda d: (d.ellipse([196 * S, 200 * S, 372 * S, 402 * S], fill=190), '#fbf4d2')[1], 16, .8)
    for x, y, r in [(214, 250, 26), (300, 332, 34), (248, 356, 15), (322, 238, 17), (190, 318, 13), (272, 214, 10)]: s.disc(x + 2, y + 2, r, '#d5c48a').disc(x - 2, y - 3, r * .86, '#e6d79c')
    for x, y, r, a in [(560, 190, 30, .2), (640, 262, 20, -.2), (742, 150, 16, .1), (488, 420, 18, .3), (850, 330, 24, -.15), (120, 560, 20, .1)]: s.star(x, y, r, '#f6cf4a', a).star(x - r * .06, y - r * .08, r * .55, '#fde58c', a)
    s.line([(930, 60), (770, 130)], '#cfd9f5', 2).disc(768, 131, 5, '#ffffff')
    # painted windows with a light on, flower boxes below
    for x, y, c in [(560, 640, '#fbd77c'), (760, 520, '#ffe7a6')]:
        s.rect(x - 12, y - 12, 144, 164, '#e9e2d0').rect(x, y, 120, 140, c); s.soft(lambda d: (d.ellipse([(x + 20) * S, (y + 24) * S, (x + 100) * S, (y + 120) * S], fill=150), '#fff6d8')[1], 14, .8)
        s.rect(x + 56, y, 8, 140, '#e9e2d0').rect(x, y + 64, 120, 7, '#e9e2d0').rect(x - 20, y + 150, 160, 12, '#c9b893')
        for k in range(16): s.disc(x - 12 + k * 9.6, y + 146 - rng.random() * 12, 8, ['#3f6b3c', '#58894a'][k % 2]); s.disc(x - 10 + k * 9.6, y + 140 - rng.random() * 14, 5, ['#e6647a', '#f4b7c2', '#f2d35a'][k % 3])
    # snow hill, sleeping village
    hill = curve([(-20, 1010), (160, 950), (360, 985), (560, 1040), (790, 985), (1020, 1020)]); s.poly(hill + [(1020, 1220), (-20, 1220)], '#dfe6f2')
    front = curve([(-20, 1110), (220, 1070), (470, 1120), (720, 1090), (1020, 1130)])
    for x, y, k, c in [(600, 1035, 1, '#8c4b43'), (690, 1018, .8, '#4f6a86'), (780, 1000, 1.1, '#a3623f'), (880, 1010, .9, '#5d7a62')]:
        W, H = 64 * k, 46 * k; s.rect(x, y - H, W, H + 30, '#c8bba6').poly([(x - 9, y - H + 3), (x + W / 2, y - H - 34 * k), (x + W + 9, y - H + 3)], c).poly([(x - 9, y - H + 1), (x + W / 2, y - H - 34 * k), (x + W / 2 + 4, y - H - 24 * k), (x + 6, y - H + 2)], '#f3f6fb'); s.rect(x + 13 * k, y - 33 * k, 14 * k, 16 * k, '#ffd35e').rect(x + 39 * k, y - 33 * k, 14 * k, 16 * k, '#ffd35e')
    s.poly(front + [(1020, 1220), (-20, 1220)], '#f4f7fc')
    for x, y, k in [(470, 1100, 1.1), (950, 1100, .9), (40, 1060, 1)]:
        for j in range(4): W = (46 - j * 9) * k; Y = y - j * 26 * k; s.poly([(x - W, Y), (x, Y - 44 * k), (x + W, Y)], ['#2c4a52', '#35575c'][j % 2]).line([(x - W * .9, Y - 3), (x - W * .1, Y - 34 * k)], '#e7eef7', 4)
    # the cat with the red scarf, looking at the moon
    K = '#22222c'; x, y = 250, 1080
    s.line(curve([(x + 52, y - 12), (x + 112, y - 20), (x + 128, y - 70), (x + 104, y - 100)]), K, 17); s.disc(x, y - 52, 62, K, 72).disc(x - 8, y - 146, 46, K, 42)
    s.poly([(x - 50, y - 160), (x - 44, y - 214), (x - 12, y - 184)], K).poly([(x + 2, y - 186), (x + 32, y - 212), (x + 36, y - 156)], K).poly([(x - 44, y - 170), (x - 40, y - 200), (x - 22, y - 182)], '#c98a92')
    s.disc(x - 30, y + 14, 24, K, 12).disc(x + 16, y + 15, 24, K, 12).line(curve([(x - 52, y - 108), (x - 8, y - 92), (x + 36, y - 110)]), '#d2413a', 20).poly([(x + 22, y - 104), (x + 84, y - 84), (x + 76, y - 58), (x + 20, y - 84)], '#c23630')
    s.disc(x - 30, y - 154, 7, '#f2d35a', 9).disc(x - 4, y - 156, 6, '#f2d35a', 9).disc(x - 31, y - 155, 3, '#111', 7).disc(x - 5, y - 157, 3, '#111', 7); s.disc(x - 20, y - 138, 3.4, '#d98d95')
    for q in (-1, 1): s.line([(x - 22 + q * 12, y - 134), (x - 22 + q * 44, y - 140)], '#c9c9d2', 1.4).line([(x - 22 + q * 12, y - 130), (x - 22 + q * 42, y - 126)], '#c9c9d2', 1.4)
    s.done(0, 0, worn=.3)


# ---- 2. sunburst with a clock and paper planes, 5.8 x 6.6 m: 1000 x 1138
def burst():
    w, h = 1000, 1138; s = Wall(w, h, '#8e9196'); cx, cy = 660, 690
    for i in range(13): a = -pi * 1.06 + i * pi * 1.12 / 13; b = a + pi * 1.12 / 26; R = 1500; s.poly([(cx, cy), (cx + R * cos(a), cy + R * sin(a)), (cx + R * cos(b), cy + R * sin(b))], ['#f4d136', '#f0c929', '#f7d945'][i % 3])
    s.poly([(0, 860), (w, 800), (w, h), (0, h)], '#7c8087').poly([(0, 850), (w, 790), (w, 806), (0, 866)], '#5d6168')
    K = '#33363c'; R = 470
    arc = lambda r, a, b, n=70: [(cx + r * cos(a + (b - a) * k / n), cy + r * sin(a + (b - a) * k / n)) for k in range(n + 1)]
    s.line(arc(R, -pi * 1.02, -.12), K, 15).line(arc(R - 36, -pi * 1.02, -.12), K, 4)
    for i in range(61):
        a = -pi + i * pi / 30
        if -pi * 1.02 < a < -.1: q = 62 if i % 5 == 0 else 26; s.line([(cx + (R - 36) * cos(a), cy + (R - 36) * sin(a)), (cx + (R - 36 - q) * cos(a), cy + (R - 36 - q) * sin(a))], K, 9 if i % 5 == 0 else 3)
    for n, i in [(9, 0), (10, 1), (11, 2), (12, 3), (1, 4), (2, 5)]: a = -pi + i * pi / 6 + (.1 if i == 0 else 0); s.text(cx + (R - 140) * cos(a), cy + (R - 140) * sin(a), str(n), 'Jua-Regular', 84, K)
    for a, L, t in [(-2.15, 300, 20), (-1.02, 220, 26)]:
        ux, uz = cos(a), sin(a); s.poly([(cx - uz * t, cy + ux * t), (cx + ux * L - uz * t * .4, cy + uz * L + ux * t * .4), (cx + ux * (L + 46), cy + uz * (L + 46)), (cx + ux * L + uz * t * .4, cy + uz * L - ux * t * .4), (cx + uz * t, cy - ux * t)], K)
    s.disc(cx, cy, 40, K).disc(cx, cy, 17, '#f4d136')
    def plane(x, y, k, a):
        P = lambda u, v: (x + k * (u * cos(a) - v * sin(a)), y + k * (u * sin(a) + v * cos(a)))
        s.poly([P(100, 0), P(-74, -62), P(-44, -6)], '#fbfbf8').poly([P(100, 0), P(-44, -6), P(-30, 40)], '#c9ccd2').poly([P(100, 0), P(-30, 40), P(-64, 74), P(-44, -6)], '#e6e8ec').line([P(100, 0), P(-74, -62), P(-44, -6), P(100, 0), P(-30, 40), P(-44, -6)], K, 4)
        for j in range(5): s.line([P(-110 - j * 44, 8 + 7 * sin(j)), P(-132 - j * 44, 8 + 7 * sin(j + .5))], K, 4)
    plane(330, 890, 1.5, -.55); plane(160, 560, .85, -.3); plane(205, 1040, .7, -.2)
    s.done(1024, 0, worn=.2)


# ---- 3. white rays on orange brick, 5.4 x 5.6 m: 860 x 890
def rays():
    w, h = 860, 890; s = Wall(w, h, '#c5623c', '#b9542f'); cx, cy = 430, 540
    for i in range(44):
        a = i * 2 * pi / 44 + rng.normal(0, .02); r0 = 92 + rng.random() * 60; r1 = (430, 560, 680)[i % 3] * rng.uniform(.84, 1.06); t0, t1 = 5, rng.uniform(8, 15); ux, uz = cos(a), sin(a)
        s.poly([(cx + ux * r0 - uz * t0, cy + uz * r0 + ux * t0), (cx + ux * r1 - uz * t1, cy + uz * r1 + ux * t1), (cx + ux * r1 + uz * t1, cy + uz * r1 - ux * t1), (cx + ux * r0 + uz * t0, cy + uz * r0 - ux * t0)], ['#f2ebe0', '#ece1d2', '#f7f2ea'][i % 3])
    s.disc(cx, cy, 74, '#f4ede2').disc(cx, cy, 56, '#c5623c').disc(cx, cy, 34, '#f4ede2'); s.done(1024, 1150, brick=(31, 10.6))


# ---- 4. green garden wall with three birds who talk, 4.8 x 2.2 m: 1000 x 458
def birds():
    w, h = 1000, 458; s = Wall(w, h, '#1f8a58', '#2a9a5e'); G = ['#2f9c62', '#3aac6a', '#57bd72', '#7fcf7c']
    for q, n in [(0, 26), (1, 22), (2, 18)]:
        for i in range(n): s.disc(rng.random() * 720, 60 + q * 105 + rng.normal(0, 34), rng.uniform(34, 66), G[q])
    s.poly(curve([(-20, 350), (180, 290), (420, 340), (680, 300), (790, 330)]) + [(790, 480), (-20, 480)], '#a4db7a')
    edge = curve([(742, -10), (700, 60), (756, 120), (706, 190), (752, 262), (712, 330), (760, 400), (724, 470)], 10); s.poly(edge + [(1010, 470), (1010, -10)], '#a9adaf')
    for y in range(28, 458, 36): s.line([(770, y), (1000, y - 4)], '#8d9193', 3)
    K = '#20252a'
    def bubble(x, y, a, b, t, size, tail): s.poly([tail[0], tail[1], tail[2]], K).disc(x, y, a + 6, K, b + 6).disc(x, y, a, '#fbfaf3', b).poly([(tail[0][0] + 8, tail[0][1] - 9), (tail[1][0], tail[1][1] - 16), (tail[2][0] - 8, tail[2][1] - 9)], '#fbfaf3').text(x, y, t, 'Gaegu-Bold', size, K)
    bubble(200, 92, 150, 60, '안녕! 어디 가?', 44, [(190, 140), (246, 212), (254, 138)]); bubble(560, 84, 132, 54, '별 보러 가!', 42, [(520, 128), (500, 204), (586, 126)]); bubble(884, 96, 92, 50, '같이 가!', 38, [(858, 136), (868, 206), (908, 136)])
    def bird(x, y, k, c, belly, f):
        s.line([(x - 14 * k, y + 64 * k), (x - 16 * k, y + 98 * k), (x - 30 * k, y + 102 * k)], '#d98c2b', 6).line([(x + 14 * k, y + 64 * k), (x + 16 * k, y + 98 * k), (x + 2 * k, y + 102 * k)], '#d98c2b', 6)
        s.poly([(x - f * 60 * k, y + 10 * k), (x - f * 120 * k, y - 16 * k), (x - f * 112 * k, y + 26 * k), (x - f * 50 * k, y + 50 * k)], K).disc(x, y, 76 * k, K, 72 * k).disc(x, y, 70 * k, c, 66 * k).disc(x + f * 12 * k, y + 22 * k, 46 * k, belly, 40 * k)
        s.poly([(x - f * 58 * k, y - 4 * k), (x - f * 4 * k, y + 2 * k), (x - f * 40 * k, y + 40 * k)], K).poly([(x - f * 53 * k, y), (x - f * 12 * k, y + 5 * k), (x - f * 40 * k, y + 33 * k)], belly)
        s.poly([(x + f * 62 * k, y - 20 * k), (x + f * 104 * k, y - 8 * k), (x + f * 62 * k, y + 8 * k)], K).poly([(x + f * 64 * k, y - 14 * k), (x + f * 94 * k, y - 8 * k), (x + f * 64 * k, y + 2 * k)], '#f0a52f')
        for e in (22, 50): s.disc(x + f * e * k, y - 26 * k, 13 * k, '#ffffff', 15 * k, K, 3).disc(x + f * (e + 3) * k, y - 24 * k, 5.5 * k, K)
        for j in (-1, 0, 1): s.line(curve([(x, y - 66 * k), (x + j * 10 * k, y - 84 * k), (x + j * 22 * k, y - 92 * k)], 6), K, 5)
    bird(252, 318, 1, '#e2574b', '#fbe3c4', 1); bird(480, 320, .92, '#4a86c9', '#dceaf7', -1); bird(868, 318, .86, '#f0c23a', '#fff3c9', -1)
    for i in range(40): x = rng.random() * 720; y = 400 + rng.random() * 50; s.disc(x, y, 5, ['#ffffff', '#f7d84a', '#f2899b'][i % 3]).disc(x, y, 2, '#e8a12c')
    s.done(0, 1216, worn=.75)


# ---- 5. ink pine on white plaster, 3.2 x 2.6 m: 440 x 360
def pine():
    w, h = 500, 360; s = Wall(w, h, '#f1efe8')
    for a, b in [(0, 190), (120, 150), (260, 200)]: s.poly(curve([(a - 120, 360), (a, b), (a + 90, b + 50), (a + 210, 360)]), '#d9dcd9')
    K = '#3b2c26'; trunk = curve([(330, 372), (318, 300), (352, 240), (300, 184), (322, 130), (286, 84)])
    for i, (x, y) in enumerate(trunk): r = 17 - 12 * i / len(trunk); s.disc(x, y, r, K)
    for i, (x, y) in enumerate(trunk[::4]): s.line([(x - 8, y - 3), (x + 7, y + 3)], '#6d5247', 2)
    for p in [[(345, 236), (400, 214), (446, 222)], [(304, 184), (240, 176), (180, 190)], [(318, 136), (372, 112), (410, 118)], [(290, 92), (236, 76), (196, 84)]]:
        s.line(curve(p), K, 8)
        for t in range(1, 7):
            q = curve(p)[min(t * 8, 47)]
            for v in range(2):
                x, y = q[0] + rng.normal(0, 12), q[1] - 10 + rng.normal(0, 8)
                for j in range(22): a = -pi * (j + .5) / 22; r = rng.uniform(22, 32); s.line([(x, y), (x + r * cos(a), y + r * .72 * sin(a))], ['#26493a', '#33624a', '#1e3a30'][j % 3], 1.8)
    for x, y, k in [(90, 76, 1), (150, 112, .7)]: s.line(curve([(x - 40 * k, y - 10 * k), (x - 14 * k, y - 20 * k), (x, y), (x + 20 * k, y - 22 * k), (x + 46 * k, y - 8 * k)], 8), '#2a2a2a', 5 * k).line([(x, y), (x + 26 * k, y + 14 * k)], '#2a2a2a', 3)
    s.rect(446, 300, 30, 34, '#b8322b'); s.text(461, 317, '솔', 'Gaegu-Bold', 26, '#f5ede4'); s.done(0, 1686, worn=.35, size=(440, 360))


# ---- 6. patchwork whale on blue, 2.3 x 1.66 m: 360 x 260
def whale():
    w, h = 500, 360; s = Wall(w, h, '#1f5fa6', '#174a8a'); s.poly(curve([(-10, 300), (120, 280), (250, 306), (380, 282), (510, 302)]) + [(510, 370), (-10, 370)], '#2b8a7a')
    m = Image.new('L', s.im.size, 0); d = ImageDraw.Draw(m); body = curve([(70, 200), (90, 130), (180, 96), (280, 112), (350, 160), (404, 168), (420, 120), (404, 84), (440, 96), (458, 128), (486, 110), (480, 156), (440, 184), (400, 226), (320, 262), (200, 272), (110, 252), (70, 200)]); d.polygon([(x * S, y * S) for x, y in body], fill=255)
    q = Wall(w, h, '#e9dcc4'); P = ['#d9483b', '#f0c23a', '#f3ead6', '#e58a3c', '#6fa7c9', '#8dbb6a', '#c86f8a', '#2f3f5c']
    for i in range(16):
        for j in range(12):
            x, y = i * 32, j * 31; c = P[(i * 5 + j * 3 + (i * j) % 4) % 8]; q.rect(x, y, 32, 31, c); e = P[(i + j * 5 + 3) % 8]
            if (i + j) % 3 == 0: [q.disc(x + 8 + a * 16, y + 8 + b * 15, 3, e) for a in (0, 1) for b in (0, 1)]
            elif (i + j) % 3 == 1: [q.line([(x, y + 6 + b * 9), (x + 32, y + 6 + b * 9)], e, 2) for b in range(3)]
            for a in range(4): q.line([(x + 2 + a * 8, y + 1), (x + 6 + a * 8, y + 1)], '#fbf6ea', 1.4).line([(x + 1, y + 2 + a * 8), (x + 1, y + 6 + a * 8)], '#fbf6ea', 1.4)
    s.im.paste(q.im, (0, 0), m); s.d = ImageDraw.Draw(s.im); s.line(body, '#14233c', 5).disc(128, 184, 9, '#14233c').disc(125, 181, 3, '#fff').line(curve([(76, 222), (120, 226), (160, 212)], 8), '#14233c', 4)
    for a in (-1, 1): s.line(curve([(196, 92), (196, 60), (196 + a * 34, 36), (196 + a * 52, 58)], 8), '#dbeaf6', 6)
    for i in range(14): s.star(rng.random() * 480 + 10, rng.random() * 70 + 8, 5, '#f4e6a0', rng.random())
    s.done(448, 1686, worn=.25, size=(360, 260))


# ---- 7. words in the large star on the road, 1.5 x .95 m: 160 x 100
def words():
    w, h = 500, 300; s = Wall(w, h, '#e9b51c'); s.text(250, 92, '강풀', 'Jua-Regular', 120, '#2c2a26').text(250, 212, '만화거리', 'Jua-Regular', 120, '#2c2a26'); s.done(816, 1686, worn=.3, size=(200, 120))


# ---- 8. dark brick for the wall of the hearts, repeats every 1.24 x 1.26 m: 200 x 204
def brick():
    s = Wall(200, 204, '#6e5047'); rng2 = np.random.default_rng(3); s.done(816, 1816, brick=(50, 17), worn=0)


night(); burst(); rays(); birds(); pine(); whale(); words(); brick()
out = os.path.join(ROOT, 'public', 'textures', 'cartoon-street.webp'); sheet.save(out, quality=86, method=6); print(os.path.getsize(out))

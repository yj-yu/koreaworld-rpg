"""Paint the shared palace textures (own work, no photographs). MIT License.

python3 scripts/blender/palace_textures.py [out dir]   (numpy, pillow, one serif CJK font for the name boards)

palace-atlas.jpg       strips used by every palace, temple and hanok GLB. The UV layout is fixed: STRIPS below.
palace-royal.jpg       taller strips for the royal precincts (green lattice doors, name boards, ramp stones).
palace-royal-glow.jpg  same layout, night light only: paper lit from inside, eaves lit from below.
palace-giwa.jpg, palace-giwa-n.jpg   four tile rows by four courses, colour and normal.

Every strip runs the full width and repeats in u. Colours and joinery were compared by eye with the
Korea Heritage Service survey models in public/models/khs. Panel sizes are estimates.
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 2048
Q = 2          # painted at twice the size, then reduced
# name, height at 1024. Same order and height as STRIPS in gen_palaces.py.
STRIPS = [('white', 16), ('plaster', 32), ('floorwood', 32), ('plainband', 32), ('tileend', 48), ('ashlar', 80),
          ('band', 96), ('gongpo', 160), ('rafter', 96), ('wall', 128), ('gate', 96), ('gable', 48), ('doors', 160)]
# name, height at 2048
ROYAL = [('white', 16), ('lacquer', 16), ('plaster', 32), ('floorwood', 48), ('plainband', 48), ('tileend', 72),
         ('ashlar', 200), ('band', 160), ('gongpo', 256), ('rafter', 160), ('wall', 192), ('gate', 128), ('gable', 80),
         ('doors', 320), ('doorswood', 160), ('misc', 160)]
# Repeats painted side by side in the royal atlas. Texels stay closer to square on the building, so
# distant walls keep their detail in the smaller mipmaps. The generator divides u by the same number.
SPAN = {'doors': 2, 'wall': 4, 'band': 2, 'gongpo': 2, 'rafter': 4, 'ashlar': 2, 'gate': 2, 'tileend': 2, 'doorswood': 2}
# u ranges inside the misc strip, in px of 2048. The boards read right to left.
BOARDS = ['殿政勤', '門政勤', '樓會慶', '殿政思']
RANKS = ['正一品', '從一品', '正二品', '從二品', '正三品', '從三品', '正四品', '正五品', '正六品', '正七品', '正八品', '正九品']
MISC = {**{b[::-1]: (i * 320, i * 320 + 312) for i, b in enumerate(BOARDS)}, 'ramp': (1284, 1404),
        **{r: (1412 + i * 52, 1460 + i * 52) for i, r in enumerate(RANKS)}}

JADE = (96, 137, 113); JADE_D = (52, 88, 72); JADE_L = (152, 187, 158); MOSS = (38, 66, 54)
BLUE = (48, 84, 132); BLUE_L = (118, 156, 186); RED = (150, 52, 38); OXIDE = (112, 42, 32); OXIDE_D = (72, 28, 23)
OCHRE = (212, 158, 74); CREAM = (228, 219, 196); PINK = (198, 122, 108); INK = (30, 30, 30); PAPER = (222, 214, 194)
rng = np.random.default_rng(11)


class Strip:
    """One strip, y = 0 at the bottom. Units are strip fractions in y and px of 2048 in x."""

    def __init__(self, h, base, asp=1.0):
        # asp: height over width of one pixel on the building, so that round things stay round
        self.asp = asp; self.w, self.h = S * Q, h * Q
        self.im = Image.new('RGB', (self.w, self.h), base)
        self.d = ImageDraw.Draw(self.im)

    def Y(self, y): return self.h * (1 - y)

    def rect(self, x0, y0, x1, y1, col):
        a, b = self.Y(y1), self.Y(y0) - 1
        if b >= a: self.d.rectangle([x0 * Q, a, x1 * Q - 1, b], fill=col)

    def poly(self, pts, col): self.d.polygon([(x * Q, self.Y(y)) for x, y in pts], fill=col)

    def line(self, pts, col, w): self.d.line([(x * Q, self.Y(y)) for x, y in pts], fill=col, width=max(1, round(w * Q)))

    def disk(self, x, y, r, col):
        self.d.ellipse([x * Q - r * Q, self.Y(y) - r * Q * self.asp, x * Q + r * Q, self.Y(y) + r * Q * self.asp], fill=col)

    def done(self, h, grain=.05, soft=.05):
        """Reduce, then add fine grain and slow streaks that still repeat in u."""
        a = np.asarray(self.im.resize((S, h), Image.LANCZOS), np.float32)
        n = rng.random((h, S)) - .5
        x = np.arange(S) / S * 2 * math.pi
        slow = sum(np.sin(x * k + rng.random() * 6.3)[None] * np.sin(np.arange(h)[:, None] / h * m + rng.random() * 6.3)
                   for k, m in ((3, 2), (7, 5), (17, 3), (41, 2))) / 4
        return np.clip(a * (1 + grain * n + soft * slow)[..., None], 0, 255)


def flower(s, x, y, r, a=PINK, b=RED, c=OCHRE, n=8):
    for k in range(n):
        t = 2 * math.pi * k / n
        s.disk(x + math.cos(t) * r * .62, y + math.sin(t) * r * .62 * Q * s.asp / s.h, r * .36, a)
    s.disk(x, y, r * .55, b); s.disk(x, y, r * .28, c)


def plain(h, col, grain=.06): return Strip(h, col).done(h, grain, .03)


def boards_h(h, col, step, dark, grain=.12):
    s = Strip(h, col)
    for x in range(0, S, step): s.rect(x, 0, x + 3, 1, dark)
    for k in range(260):
        x, y = rng.integers(0, S - 300), rng.random()
        s.line([(x, y), (x + rng.integers(60, 300), y)], tuple(int(v * rng.uniform(.84, 1.08)) for v in col), 1)
    return s.done(h, grain, .05)


def tileend(h):
    # 4 m, 16 round end tiles and the drooping tile between them
    s = Strip(h, (40, 42, 45), .45); p = S // 16
    for i in range(16):
        x = i * p
        s.poly([(x + p * .30, .80), (x + p * 1.70, .80), (x + p * 1.45, .30), (x + p, .12), (x + p * .55, .30)], (88, 91, 95))
        s.line([(x + p * .38, .70), (x + p * .62, .34), (x + p, .20), (x + p * 1.38, .34), (x + p * 1.62, .70)], (58, 60, 64), 3)
    for i in range(17):
        x = i * p; r = p * .27
        s.disk(x, .62, r * 1.12, (30, 31, 34)); s.disk(x, .64, r, (122, 125, 128)); s.disk(x, .64, r * .76, (82, 85, 89))
        flower(s, x, .64, r * .62, (118, 121, 124), (74, 77, 81), (126, 129, 132), 6)
    s.rect(0, .92, S, 1, (28, 30, 33))
    return s.done(h, .10, .03)


def ashlar(h, courses=2):
    # 4 m of dressed granite. Uneven block lengths, recessed joints, chisel marks, rain streaks.
    s = Strip(h, (120, 118, 114)); r2 = np.random.default_rng(5)
    for c in range(courses):
        y0, y1 = c / courses, (c + 1) / courses
        xs = [int((k + (.5 if c % 2 else 0) + r2.uniform(-.13, .13)) * S / 3) for k in range(3)]
        for k in range(3):
            a, b = xs[k], xs[(k + 1) % 3] + (S if k == 2 else 0)
            t = r2.uniform(192, 222); col = (int(t), int(t * .99), int(t * .965))
            g = 7 / h * 1.0
            for o in (0, -S):
                s.rect(a + 4 + o, y0 + g * .5, b - 3 + o, y1 - g * .4, tuple(int(v * .86) for v in col))
                s.rect(a + 7 + o, y0 + g, b - 5 + o, y1 - g * .5, tuple(min(255, int(v * 1.05)) for v in col))
                s.rect(a + 7 + o, y0 + g, b - 8 + o, y1 - g * 1.1, col)
    a = s.done(h, .0, .015)
    def cloud(ny, nx):
        return np.asarray(Image.fromarray((r2.random((ny, nx)) * 255).astype(np.uint8)).resize((S, h), Image.BICUBIC), np.float32) / 255 - .5
    # Grain sized for the wall: a texel is about 2 mm wide and 3 to 5 mm tall
    a *= (1 + .10 * cloud(h // 2, S // 4) + .12 * cloud(h // 8, S // 14) + .14 * cloud(5, 23) + .10 * cloud(3, 9))[..., None]
    fleck = cloud(h, S // 2)
    a *= (1 - .22 * (fleck > .47) + .08 * (fleck < -.46))[..., None]
    return np.clip(a, 0, 255)


def band(h):
    # Lintel for one bay: rosettes and colour bars at both ends, a quiet green field, two flower cartouches
    s = Strip(h, JADE_D, .55)
    for y0, y1, c in ((0, .07, MOSS), (.07, .10, CREAM), (.10, .13, RED), (.87, .90, RED), (.90, .93, CREAM), (.93, 1, MOSS)):
        s.rect(0, y0, S, y1, c)
    s.rect(0, .13, S, .87, JADE)
    s.rect(620, .20, S - 620, .80, JADE_D); s.rect(628, .24, S - 628, .76, BLUE); s.rect(640, .28, S - 640, .72, (58, 100, 88))
    for k in range(6): flower(s, 720 + k * 121.6, .5, 40, BLUE_L if k % 2 else PINK, RED if k % 2 else BLUE, OCHRE)
    for m in (0, 1):
        X = (lambda x: S - x) if m else (lambda x: x)
        def bar(x0, x1, c): s.rect(min(X(x0), X(x1)), .13, max(X(x0), X(x1)), .87, c)
        for x0, x1, c in ((0, 26, OXIDE_D), (26, 40, CREAM), (40, 330, BLUE), (330, 344, CREAM), (344, 372, RED), (372, 384, OCHRE)): bar(x0, x1, c)
        cx = X(185)
        for r, c in ((.36, CREAM), (.335, RED), (.27, CREAM), (.25, JADE)): s.disk(cx, .5, 300 * r, c)
        flower(s, cx, .5, 60, PINK, OCHRE, RED)
        for q in (62, 308):
            for y in (.13, .87):
                for r, c in ((.17, CREAM), (.15, JADE), (.10, OCHRE), (.06, RED)): s.disk(X(q), y, 230 * r, c)
        # stepped colour bars (hwi)
        for k, c in enumerate((CREAM, JADE_L, JADE, CREAM, BLUE_L, BLUE, CREAM, PINK, RED, OCHRE)):
            x = X(384 + k * 20); sg = -1 if m else 1
            s.poly([(x, .13), (x + sg * 20, .13), (x + sg * 58, .5), (x + sg * 20, .87), (x, .87), (x + sg * 38, .5)], c)
        s.rect(min(X(0), X(26)), 0, max(X(0), X(26)), 1, OXIDE_D)
    a = s.done(h, .05, .05)
    a *= np.linspace(.72, 1.02, h)[:, None, None]   # shade below the brackets
    return a


def gongpo(h):
    # Three bracket sets to a bay. Narrow bearing block below, arms spreading upward, tongues in the middle.
    s = Strip(h, OXIDE_D, .5); w = S / 3
    for i in range(4):
        x = i * w                                   # painted plaster between the sets
        s.poly([(x - 78, .10), (x + 78, .10), (x + 46, .46), (x, .74), (x - 46, .46)], CREAM)
        s.poly([(x - 68, .13), (x + 68, .13), (x + 38, .44), (x, .69), (x - 38, .44)], (120, 60, 46))
        flower(s, x, .34, 40, PINK, JADE, OCHRE)
        s.line([(x - 40, .16), (x - 22, .40), (x, .58), (x + 22, .40), (x + 40, .16)], JADE_L, 4)
    for i in range(3):
        cx = (i + .5) * w
        s.poly([(cx - 40, 0), (cx + 40, 0), (cx + 58, .06), (cx + 58, .12), (cx - 58, .12), (cx - 58, .06)], JADE_D)
        s.rect(cx - 58, .10, cx + 58, .12, CREAM)
        for k in range(4):
            y0 = .13 + k * .205; hw = 104 + k * 74; c = JADE if k % 2 == 0 else BLUE
            cl = JADE_L if k % 2 == 0 else BLUE_L; e = .058
            s.rect(cx - hw, y0 - .012, cx + hw, y0 + .125, (24, 28, 26))
            s.poly([(cx - hw + 34, y0), (cx + hw - 34, y0), (cx + hw, y0 + e), (cx + hw, y0 + .115), (cx - hw, y0 + .115), (cx - hw, y0 + e)], CREAM)
            s.poly([(cx - hw + 38, y0 + .012), (cx + hw - 38, y0 + .012), (cx + hw - 6, y0 + e + .004), (cx + hw - 6, y0 + .10), (cx - hw + 6, y0 + .10), (cx - hw + 6, y0 + e + .004)], cl)
            s.poly([(cx - hw + 46, y0 + .026), (cx + hw - 46, y0 + .026), (cx + hw - 16, y0 + e + .010), (cx + hw - 16, y0 + .088), (cx - hw + 16, y0 + .088), (cx - hw + 16, y0 + e + .010)], c)
            for sg in (-1, 0, 1):                   # small bearing blocks
                bx = cx + sg * (hw - 26); t = y0 + .12
                s.poly([(bx - 18, t), (bx + 18, t), (bx + 27, t + .03), (bx + 27, t + .07), (bx - 27, t + .07), (bx - 27, t + .03)], (18, 22, 20))
                s.poly([(bx - 16, t), (bx + 16, t), (bx + 24, t + .03), (bx + 24, t + .066), (bx - 24, t + .066), (bx - 24, t + .03)], RED if k % 2 else OCHRE)
                s.rect(bx - 18, t + .034, bx + 18, t + .058, OXIDE if k % 2 else (150, 104, 48))
        for k in range(4):                          # tongue ends
            y0 = .12 + k * .205
            s.poly([(cx - 21, y0 - .03), (cx + 21, y0 - .03), (cx + 24, y0 + .13), (cx - 24, y0 + .13)], (22, 26, 24))
            s.poly([(cx - 17, y0 - .02), (cx + 17, y0 - .02), (cx + 19, y0 + .12), (cx - 19, y0 + .12)], JADE_L)
            s.poly([(cx - 11, y0 + .005), (cx + 11, y0 + .005), (cx + 12, y0 + .10), (cx - 12, y0 + .10)], JADE)
            s.rect(cx - 17, y0 - .02, cx + 17, y0 + .0, RED)
    s.rect(0, .955, S, 1, MOSS)
    a = s.done(h, .06, .05)
    a *= np.linspace(.50, 1.05, h)[:, None, None]
    return a


def rafter(h):
    # Underside of the eave, 4 m, v = 0 at the tile edge: square flying rafters, a purlin, then round rafters
    s = Strip(h, (110, 48, 38)); n = 13; p = S / n
    s.rect(0, .46, S, 1, (196, 186, 162))
    for i in range(n):
        x = (i + .5) * p; hw = p * .27
        s.rect(x - hw - 7, 0, x + hw + 7, .44, (58, 26, 21)); s.rect(x - hw, 0, x + hw, .44, JADE)
        s.rect(x - hw, 0, x - hw * .62, .44, JADE_D); s.rect(x + hw * .66, 0, x + hw, .44, JADE_L)
        for y0, y1, c in ((0, .04, CREAM), (.04, .085, BLUE), (.085, .10, CREAM), (.10, .14, RED), (.14, .16, OCHRE), (.16, .19, CREAM)): s.rect(x - hw, y0, x + hw, y1, c)
        for t, c in ((1.22, (92, 82, 68)), (1.0, JADE_D), (.74, JADE), (.30, JADE_L)): s.rect(x - hw * t, .50, x + hw * t, 1, c)
        s.rect(x - hw * .16, .50, x + hw * .16, 1, JADE)
        for y0, y1, c in ((.50, .53, CREAM), (.53, .57, RED), (.57, .59, OCHRE), (.59, .62, BLUE), (.62, .635, CREAM)): s.rect(x - hw, y0, x + hw, y1, c)
    s.rect(0, .43, S, .50, OXIDE); s.rect(0, .485, S, .50, OXIDE_D)
    a = s.done(h, .05, .04)
    a *= np.linspace(.62, 1.05, h)[:, None, None]
    return a


def wall(h, base=.30):
    # One bay: red frame, lime plaster, faced lower wall of squared stone in lime joints
    s = Strip(h, OXIDE)
    x0, x1 = 78, S - 78
    s.rect(x0, base + .05, x1, .90, (226, 217, 198))
    for x in (x0, x1 - 10): s.rect(x, base + .05, x + 10, .90, (176, 164, 146))
    s.rect(x0, .875, x1, .90, (168, 156, 138))
    s.rect(x0, .60, x1, .645, OXIDE); s.rect(x0, .595, x1, .602, (172, 160, 142)); s.rect(x0, .64, x1, .645, (150, 66, 50))
    s.rect(S / 2 - 26, base + .05, S / 2 + 26, .60, OXIDE); s.rect(S / 2 + 26, base + .05, S / 2 + 34, .59, (178, 166, 148))
    if base > .1:
        s.rect(x0, .02, x1, base, (206, 200, 186)); r2 = np.random.default_rng(3); rows = 4 if h > 160 else 3
        for j in range(rows):
            n = 15; q = (x1 - x0) / n
            for i in range(n):
                a = x0 + i * q + 7; g = (base - .02) / rows; t = int(r2.uniform(128, 164))
                s.rect(a, .02 + j * g + g * .08, a + q - 12, .02 + (j + 1) * g - g * .06, (t, t - 2, t - 7))
    s.rect(0, base, S, base + .05, OXIDE); s.rect(0, 0, S, .02, OXIDE_D)
    for x in (14, S - 30): s.rect(x, 0, x + 16, 1, (140, 58, 44))
    s.rect(0, 0, 10, 1, OXIDE_D); s.rect(S - 10, 0, S, 1, OXIDE_D)
    return s.done(h, .05, .05)


def gate(h):
    s = Strip(h, (118, 40, 30), .32)
    for x in range(0, S, 128):
        c = (int(rng.uniform(108, 128)), 39, 29); s.rect(x, 0, x + 128, 1, c); s.rect(x, 0, x + 5, 1, (66, 24, 19)); s.rect(x + 5, 0, x + 9, 1, (148, 62, 46))
    for y in (.20, .53, .86):
        for x in range(64, S, 128): s.disk(x + 2, y - .03, 10, (50, 20, 16)); s.disk(x, y, 9, (54, 50, 46)); s.disk(x - 2, y + .02, 4, (118, 110, 98))
    s.rect(S / 2 - 7, 0, S / 2 + 7, 1, (40, 17, 14)); s.rect(0, 0, 7, 1, (40, 17, 14))
    return s.done(h, .07, .05)


def gable(h):
    s = Strip(h, (106, 42, 33))
    for x in range(0, S, 64): s.rect(x, 0, x + 64, 1, (int(rng.uniform(98, 114)), 42, 33)); s.rect(x, 0, x + 5, 1, (62, 26, 21))
    s.rect(0, 0, S, .05, (150, 138, 118))
    return s.done(h, .06, .05)


def lattice(s, x0, y0, x1, y1, col, dark, step, w):   # step, w in px across
    """Diagonal lattice with a small flower at each crossing."""
    im = Image.new('L', (round((x1 - x0) * Q), round((y1 - y0) * s.h)), 0); d = ImageDraw.Draw(im); W, H = im.size
    p = step * Q; g = s.asp; X = H / g                # the drawing slopes so that it is 45 degrees on the door
    for k in range(-int(X / p) - 2, int(W / p) + 2):
        c = k * p
        for q in ([(c, 0), (c + X, H)], [(c, H), (c + X, 0)]):
            (ax, ay), (bx, by) = q; t = w * Q * .7
            d.polygon([(ax - t, ay), (ax + t, ay), (bx + t, by), (bx - t, by)], fill=255)
    r = w * Q * 1.25
    for j in range(int(2 * X / p) + 2):
        for i in range(-1, int(W / p) + 2):
            cx, cy = i * p + (p / 2 if j % 2 else 0), j * p / 2 * g
            d.ellipse([cx - r, cy - r * g, cx + r, cy + r * g], fill=255)
    pos = (round(x0 * Q), round(s.Y(y1)))
    sh = Image.new('RGB', im.size, dark); s.im.paste(sh, (pos[0] + 3, pos[1] + 2), im)
    s.im.paste(Image.new('RGB', im.size, col), pos, im); s.d = ImageDraw.Draw(s.im)


def doors(h, glow=False, wood=False, painted=None):
    """Four folding leaves to a bay, eight in the painted strip (two bays). wood: unpainted. glow: only the paper is lit."""
    if painted is None: painted = not wood
    fr, fl, fd = ((104, 141, 114), (146, 176, 146), (54, 82, 66)) if painted else ((146, 106, 78), (176, 136, 104), (84, 56, 42)) if wood else ((124, 56, 40), (150, 78, 56), (66, 30, 24))
    post = OXIDE if painted or not wood else (128, 92, 68)
    paper = PAPER
    if glow: fr = fl = fd = post = (0, 0, 0); paper = (255, 188, 108)
    s = Strip(h, post, .45); n = 8 if painted else 4; bay = S / n * 4; e = 22 if painted else 40; k = .5 if painted else 1
    top = .80 if painted else .985; lw = (bay - 2 * e) / 4
    for i in range(n):
        a = i // 4 * bay + e + i % 4 * lw; b = a + lw
        if painted:                                 # transom panels above the leaves
            s.rect(a, .82, b, .985, fd); s.rect(a + 5, .835, b - 5, .972, fr); s.rect(a + 14, .856, b - 14, .952, paper)
            lattice(s, a + 14, .856, b - 14, .952, fr, fd, 22, 3.0)
        s.rect(a, .015, b, top, fd); s.rect(a + 7 * k, .02, b - 7 * k, top - .005, fr); s.rect(a + 7 * k, .02, a + 13 * k, top - .005, fl)
        ph = .215                                   # lower panel
        s.rect(a + 42 * k, .055, b - 42 * k, ph, fd); s.rect(a + 48 * k, .064, b - 46 * k, ph - .006, fl); s.rect(a + 56 * k, .074, b - 56 * k, ph - .016, fr)
        y0, y1 = ph + .035, top - .03
        s.rect(a + 38 * k, y0, b - 38 * k, y1, fd); s.rect(a + 46 * k, y0 + .008, b - 46 * k, y1 - .008, paper)
        if painted: lattice(s, a + 46 * k, y0 + .008, b - 46 * k, y1 - .008, fr, fd, 24, 3.1)
        else:
            m = 13
            for j in range(1, m): x = a + 48 + (b - a - 96) * j / m; s.rect(x - 2.5, y0, x + 4.5, y1, fd); s.rect(x - 3, y0, x + 2.5, y1, fr)
            for y in (.08, .115, .46, .495, .53, .885, .92):
                yy = y0 + (y1 - y0) * y; s.rect(a + 48, yy - 3 / h, b - 48, yy + 2 / h, fd); s.rect(a + 48, yy - 1.5 / h, b - 48, yy + 2 / h, fr)
    if not glow:
        s.rect(0, 0, S, .015, OXIDE_D)
        return s.done(h, .05, .04)
    a = s.done(h, .0, .0); u = np.arange(S)
    pool = .55 + .45 * np.abs(np.sin(u / bay * math.pi * 2))   # one lamp behind each pair of leaves
    return a * (np.linspace(.62, 1, h)[:, None] * pool[None])[..., None]


def font(size):
    for f in ('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc', '/usr/share/fonts/truetype/noto/NotoSerifCJK-Bold.ttc',
              '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'):
        if os.path.exists(f): return ImageFont.truetype(f, size)
    raise SystemExit('a CJK font is needed for the name boards')


def misc(h):
    s = Strip(h, (24, 23, 22)); d = s.d; H = s.h
    for name in BOARDS:                              # gold on black, painted frame
        x0, x1 = (v * Q for v in MISC[name[::-1]])
        d.rectangle([x0, 0, x1, H], fill=JADE_D); d.rectangle([x0 + 8, 8, x1 - 8, H - 8], fill=RED); d.rectangle([x0 + 18, 18, x1 - 18, H - 18], fill=OCHRE)
        d.rectangle([x0 + 24, 24, x1 - 24, H - 24], fill=(20, 19, 18)); f = font(176)
        for i, ch in enumerate(name): d.text((x0 + (x1 - x0) * (.2 + .3 * i), H * .49), ch, font=f, fill=(222, 178, 84), anchor='mm')
    x0, x1 = (v * Q for v in MISC['ramp']); m = (x0 + x1) / 2      # ramp stone: border, cloud scrolls, pair of birds as relief
    d.rectangle([x0 - 8, 0, x1 + 8, H], fill=(176, 175, 171)); d.rectangle([x0 + 10, 10, x1 - 10, H - 10], outline=(128, 127, 124), width=6)
    for k in range(34):
        a = rng.uniform(x0 + 34, x1 - 34); b = rng.uniform(34, H - 34); r = rng.uniform(9, 17)
        d.arc([a - r, b - r, a + r, b + r], rng.uniform(0, 180), rng.uniform(300, 480), fill=(134, 133, 130), width=5)
        d.arc([a - r + 3, b - r + 3, a + r + 3, b + r + 3], 200, 380, fill=(206, 205, 200), width=3)
    for r, c in ((66, (150, 149, 145)), (60, (184, 183, 178)), (50, (158, 157, 153)), (46, (180, 179, 174))):
        d.ellipse([m - r, H * .5 - r, m + r, H * .5 + r], fill=c)
    for sg in (-1, 1):                               # two birds circling, wings as nested arcs
        for k in range(4):
            r = 40 - k * 7; d.arc([m - r + sg * 6, H * .5 - r + sg * 8, m + r + sg * 6, H * .5 + r + sg * 8], 200 if sg < 0 else 20, 330 if sg < 0 else 150, fill=(134, 133, 129), width=4)
        d.ellipse([m + sg * 14 - 7, H * .5 + sg * 12 - 7, m + sg * 14 + 7, H * .5 + sg * 12 + 7], fill=(202, 201, 196))
    for name in RANKS:
        x0, x1 = (v * Q for v in MISC[name]); d.rectangle([x0 - 4, 0, x1 + 4, H], fill=(206, 204, 198)); f = font(68)
        for i, ch in enumerate(name): d.text(((x0 + x1) / 2, H * (.22 + .25 * i)), ch, font=f, fill=(52, 48, 44), anchor='mm')
    return s.done(h, .07, .02)


def squeeze(parts):
    for n, k in SPAN.items():
        if n == 'doors': continue                    # already painted as two bays
        a = np.asarray(Image.fromarray(np.clip(parts[n], 0, 255).astype(np.uint8)).resize((S // k, parts[n].shape[0]), Image.LANCZOS), np.float32)
        parts[n] = np.tile(a, (1, k, 1))
    return parts


def stack(parts, layout):
    out = np.zeros((S, S, 3), np.float32); y = 0
    for name, h in layout:
        out[S - y - h:S - y] = parts[name]; y += h
    assert y == S
    return out


def giwa(n=1024):
    """u: 4 tile rows, v: 4 courses. Round cover tiles over shallow troughs, each course lapped over the one below."""
    r2 = np.random.default_rng(3); v, u = np.meshgrid(1 - (np.arange(n) + .5) / n, (np.arange(n) + .5) / n, indexing='ij')
    ph = (u * 4) % 1; x = ph - .5; half = .235
    cover = np.sqrt(np.clip(1 - (x / half) ** 2, 0, 1)); on = np.abs(x) < half
    trough = np.where(on, 0, .30 * (1 - (np.abs(x) - half) / (.5 - half)) ** 2)
    row = np.floor(u * 4).astype(int) % 4
    shift = np.where(on, 0, .5); c = (v * 4 + shift) % 1; k = np.floor(v * 4 + shift).astype(int) % 4
    lap = 1 - c                                       # each tile is thickest at its lower edge
    z = np.where(on, .30 + .62 * cover, trough * .9) + np.where(on, .085, .13) * lap
    tone = r2.uniform(.86, 1.12, (8, 4))[(row + 4 * on).astype(int), k]
    ao = np.where(on, .62 + .38 * cover, .46 + .30 * np.clip((np.abs(x) - half) / (.5 - half), 0, 1))
    edge = np.clip((c - .93) / .07, 0, 1) * np.where(on, .45, .55); lip = np.clip((.05 - c) / .05, 0, 1) * .22
    m = np.asarray(Image.fromarray((r2.random((64, 64)) * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC), np.float32) / 255 - .5
    base = 128 * tone * ao * (1 - edge + lip) * (1 + .22 * m) * (1 + .10 * (r2.random((n, n)) - .5))
    rgb = np.stack([base * .985, base, base * 1.02], -1)
    zs = z * n / 4 * .5
    dx = (np.roll(zs, -1, 1) - np.roll(zs, 1, 1)) / 2; dy = (np.roll(zs, 1, 0) - np.roll(zs, -1, 0)) / 2
    nn = np.stack([-dx * .75, -dy * .75, np.ones_like(dx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    return rgb, (nn * .5 + .5) * 255


def save(out, name, a, size, q):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if im.size[0] != size: im = im.resize((size, size), Image.LANCZOS)
    p = os.path.join(out, name + '.jpg'); im.save(p, quality=q, subsampling=0 if q > 86 else 2, optimize=True, progressive=True)
    print(name, size, os.path.getsize(p) // 1024, 'KB')


def main(out):
    os.makedirs(out, exist_ok=True); common = dict(tileend=tileend, ashlar=ashlar, band=band, gongpo=gongpo, rafter=rafter, gate=gate, gable=gable)
    old = [(n, h * 2) for n, h in STRIPS]; H = dict(old)
    p = {n: f(H[n]) for n, f in common.items()}
    p.update(white=np.full((32, S, 3), 255.), plaster=plain(64, (238, 232, 218)), floorwood=boards_h(64, (168, 132, 96), 256, (112, 84, 60)),
             plainband=boards_h(64, (156, 120, 84), 512, (112, 84, 58)), wall=wall(256, .10), doors=doors(320, painted=False))
    # The other halls stretch these strips over long, low plinths and eaves. Keep the granite calm there,
    # put the bracket sets on dark green, and hold the beam paint back so it does not wash out from afar.
    st = p['ashlar']; m = np.median(st, (0, 1)); joint = st.mean(2, keepdims=True) < m.mean() * .72
    p['ashlar'] = np.where(joint, st, m + (st - m) * .3) * np.array([1.0, .975, .93])
    b = p['gongpo']; red = np.clip((b[..., :1] - b[..., 1:2] * 1.6) / 20, 0, 1) * np.clip((105 - b[..., :1]) / 25, 0, 1)
    p['gongpo'] = b * (1 - red) + np.array([28, 56, 47]) * red
    b = p['band']; p['band'] = np.clip((b.mean(2, keepdims=True) + (b - b.mean(2, keepdims=True)) * 1.2) * .86, 0, 255)
    save(out, 'palace-atlas', stack(p, old), 1024, 86)
    H = dict(ROYAL); p = {n: f(H[n]) for n, f in common.items()}
    p.update(white=np.full((16, S, 3), 255.), lacquer=np.full((16, S, 3), 255.), plaster=plain(32, (232, 224, 206)), floorwood=boards_h(48, (168, 132, 96), 256, (112, 84, 60)),
             plainband=boards_h(48, (156, 120, 84), 512, (112, 84, 58)), wall=wall(192), doors=doors(320), doorswood=doors(160, wood=True), misc=misc(160))
    st = p['ashlar']; m = np.median(st, (0, 1)); joint = st.mean(2, keepdims=True) < m.mean() * .72
    p['ashlar'] = np.where(joint, st, m + (st - m) * .5)      # long plinths stretch the grain: too much of it looks like planks
    p = squeeze(p)
    save(out, 'palace-royal', stack(p, ROYAL), 2048, 84)
    # Night: floodlights from the terrace reach the brackets and eaves, lamps stand behind the paper
    g = {n: np.zeros((h, S, 3)) for n, h in ROYAL}
    warm = np.array([1, .72, .42]); up = lambda n, lo, hi: p[n] * warm * np.linspace(hi, lo, H[n])[:, None, None]
    g.update(lacquer=np.full((16, S, 3), 1.) * np.array([36, 11, 6]), doors=doors(320, True), doorswood=squeeze({n: doors(160, True, True) * .8 for n in SPAN})['doorswood'],
             band=up('band', .42, .34), gongpo=up('gongpo', .40, .30), rafter=up('rafter', .10, .34), wall=up('wall', .16, .07),
             gate=up('gate', .2, .2), gable=up('gable', .10, .06), tileend=up('tileend', .10, .10), misc=p['misc'] * warm * .32)
    g['misc'][:, MISC['ramp'][0] - 8:] *= .3; g['ashlar'] = p['ashlar'] * warm * .05
    save(out, 'palace-royal-glow', stack(g, ROYAL), 1024, 80)
    rgb, nrm = giwa(); save(out, 'palace-giwa', rgb, 512, 86); save(out, 'palace-giwa-n', nrm, 512, 88)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models/heroes/tex'))

#!/usr/bin/env python3
"""Picture of the Namsangol hanok village: public/models/heroes/tex/namsangol-atlas.jpg (drawn at 1024 x 1024, stored at 512 x 1024, 4 m across).

The upper half is bukchon-atlas.jpg with white paper doors in place of the glazed ones, because these five houses were put back to
their Joseon and 1900s look. The lower half holds what only this village has: rubble walls, the painted timber of Cheonugak and the
main gate, needles, sand, signs. Everything is drawn here, no photograph is used. The rows must match ROWS in scripts/bukchon/kit.mjs.
Run after atlas.py: python3 scripts/bukchon/atlas-namsangol.py   (needs numpy, Pillow and the free IPA Gothic for the Chinese letters)
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models/heroes/tex')
W, H, T = 1024, 1024, 512
rng = np.random.default_rng(52)
img = np.zeros((H, W, 3), np.float32)
img[:T] = np.asarray(Image.open(os.path.join(TEX, 'bukchon-atlas.jpg')).convert('RGB').resize((W, T), Image.BICUBIC), np.float32)
WOOD, DARK, PAPER = (98, 64, 42), (58, 39, 28), (226, 221, 208)
RED, GREEN, PALE = (128, 46, 34), (46, 104, 84), (128, 172, 146)


def rect(x0, y0, x1, y1, c, amp=0.0):
    x0, x1, y0, y1 = max(0, int(x0)), min(W, int(x1)), max(0, int(y0)), min(H, int(y1))
    if x1 <= x0 or y1 <= y0: return
    img[y0:y1, x0:x1] = np.array(c, np.float32) * (1 + amp * (rng.random((y1 - y0, x1 - x0, 1)) - .5))


def grain(x0, y0, x1, y1, c, along='x'):
    x0, x1, y0, y1 = int(x0), min(W, int(x1)), int(y0), int(y1)
    if x1 <= x0 or y1 <= y0: return
    n = rng.random((y1 - y0, 1, 1)) if along == 'x' else rng.random((1, x1 - x0, 1))
    img[y0:y1, x0:x1] = np.array(c, np.float32) * (.86 + .2 * n + .08 * rng.random((y1 - y0, x1 - x0, 1)))


# brick of these older houses is grey, not red
g = img[176:232].mean(axis=2, keepdims=True); img[176:232] = g * np.array((.98, .96, .92), np.float32) * .92

# doors, 2.35 m high: posts every 2 m, two pairs of white papered leaves with a timber foot, or a fine lattice window
a, b = 232, 336
grain(0, a, W, b, WOOD, 'y')
for bay in (0, 512):
    grain(bay, a, bay + 512, a + 9, WOOD); rect(bay, a + 9, bay + 512, a + 11, DARK)
    grain(bay, b - 8, bay + 512, b, WOOD)
    if bay == 0:
        for x0, x1 in ((24, 138), (142, 256), (260, 374), (378, 492)):
            rect(x0 - 2, a + 11, x1 + 2, b - 8, DARK)
            rect(x0 + 4, a + 14, x1 - 4, b - 30, PAPER, .05)
            rect(x0 + 4, b - 27, x1 - 4, b - 10, DARK); grain(x0 + 8, b - 25, x1 - 8, b - 12, (128, 84, 52))
            rect(x1 - 16, a + 46, x1 - 11, a + 50, (40, 36, 32))
    else:
        rect(bay + 22, a + 11, bay + 494, b - 8, DARK)
        for k in range(4):
            x0 = bay + 28 + k * 117; rect(x0, a + 15, x0 + 108, b - 32, (188, 176, 150), .06)
            for x in range(x0, x0 + 108, 9): rect(x, a + 15, x + 3, b - 32, DARK)
            for y in range(a + 15, b - 32, 6): rect(x0, y, x0 + 108, y + 1, DARK)
            grain(x0, b - 28, x0 + 108, b - 11, WOOD)

# rubble, 1.3 m high: round field stones of many greys set apart in white lime, bigger at the foot
a, b = 512, 620
rect(0, a, W, b, (214, 206, 188), .05)
yy, xx = np.mgrid[a:b, 0:W].astype(np.float32)
y, r = b - 11, 0
while y > a - 4:
    h = 22 - r * 1.6; x = -(r % 2) * 24
    while x < W:
        w = int(rng.integers(34, 76)); 
        if W - x < 40: w = W - x
        t = float(rng.choice([88, 104, 122, 138, 150])); c = np.array((t, t * .98, t * (.93 + .06 * rng.random())), np.float32)
        if rng.random() < .12: c = np.array((132, 108, 84), np.float32)
        cx, cy, rx, ry = x + w / 2, y + rng.uniform(-2, 2), w * .43, h * .43
        # squarish pebble outline
        d = np.abs((xx - cx) / rx) ** 2.6 + np.abs((yy - cy) / ry) ** 2.6
        m = d < 1
        shade = 1.12 - .3 * np.clip((yy - cy) / ry, -1, 1)[m][:, None] * .5 - .16 * d[m][:, None] + .1 * (rng.random((int(m.sum()), 1)) - .5)
        img[a:b][m] = c * shade
        x += w
    y -= h + 1; r += 1

# dan, 0.5 m: painted beam, green with ringed ends in red, white and blue every 2 m
a, b = 620, 660
rect(0, a, W, b, GREEN, .08); rect(0, a, W, a + 3, (30, 50, 44)); rect(0, b - 4, W, b, (150, 62, 42))
for x in range(0, W + 1, 512):
    for s in (-1, 1):
        for k, c in enumerate(((186, 74, 48), (232, 220, 190), (52, 84, 132), (232, 220, 190), PALE)):
            q = x + s * (22 + k * 15); rect(min(q, q + s * 12), a + 3, max(q, q + s * 12), b - 4, c)
for x in range(256, W, 512): rect(x - 50, a + 15, x + 50, a + 20, PALE); rect(x - 50, a + 24, x + 50, a + 26, (232, 220, 190))

# danraft: underside of the painted eaves, green round rafters with a flower at the end, reddish boards between
a, b = 660, 688
rect(0, a, W, b, (138, 66, 46), .05)
for i in range(16):
    x = i * 64 + 14
    for k in range(36): rect(x + k, a, x + k + 1, b, tuple(v * (.62 + .5 * np.sin((k + .5) / 36 * np.pi)) for v in (72, 140, 112)))
    rect(x + 4, b - 7, x + 32, b - 2, (214, 200, 164)); rect(x + 12, b - 6, x + 24, b - 3, (186, 74, 48))

# rail, 0.9 m: red balustrade with cloud shaped openings under a round green rail (the openings are dark)
a, b = 688, 740
grain(0, a, W, b, RED); rect(0, a, W, a + 7, (62, 128, 102)); rect(0, a + 7, W, a + 18, (170, 176, 158), .05)
for x in range(0, W, 128):
    rect(x, a, x + 14, b, RED); rect(x + 3, a + 6, x + 11, a + 18, (62, 128, 102))
    for q in (48, 94): rect(x + q, a + 7, x + q + 7, a + 18, (62, 128, 102))
    e = ((xx - (x + 71)) / 36) ** 2; f = (np.mgrid[a:b, 0:W][0] - (a + 32)) / 8.0
    m = np.abs((np.arange(W) - (x + 71)) / 36.0)[None, :] ** 2.4 + np.abs(f) ** 2.4
    img[a:b][m < 1] = (62, 78, 68); img[a:b][m < .55] = (112, 122, 108)

# grid, 1 m: grey lattice between the stone legs of Cheonugak
a, b = 740, 780
rect(0, a, W, b, (74, 72, 68))
for x in range(0, W, 16): rect(x, a, x + 6, b, (168, 163, 152))
for y in range(a, b, 8): rect(0, y, W, y + 3, (168, 163, 152))

# board, planks of a floor or a deck, 1 m
a, b = 780, 820
for y in range(a, b, 8): grain(0, y, W, y + 8, (126, 88, 58)); rect(0, y, W, y + 1, DARK)
for x in range(0, W, 256): rect(x, a, x + 2, b, DARK)

# needle: tufts of pine, dark below and lighter on top
a, b = 820, 880
rect(0, a, W, b, (34, 50, 33), .3)
for _ in range(9000):
    x, y, l = rng.uniform(0, W), rng.uniform(a, b), int(rng.integers(3, 8)); g = rng.uniform(.6, 1.35) * (1.15 - .4 * (y - a) / (b - a))
    rect(x, y, x + 2 + l, y + 1, (62 * g, 88 * g, 52 * g)) if rng.random() < .5 else rect(x, y, x + 2, min(b, y + l), (56 * g, 80 * g, 48 * g))

# sand, trodden pale earth, about 2 m high
a, b = 880, 964
big = np.asarray(Image.fromarray((rng.random((6, 40)) * 255).astype(np.uint8)).resize((W, b - a), Image.BICUBIC), np.float32)[..., None] / 255
img[a:b] = np.array((206, 186, 154), np.float32) * (.93 + .12 * big) * (1 + .1 * (rng.random((b - a, W, 1)) - .5))

# signs, 36 px high: the plaque of the main gate (0 to 2 m), of Cheonugak (2 to 3 m), spring wishes on white paper (3 to 4 m)
a, b = 964, 1000
S = 4; plate = Image.new('RGB', (W, (b - a) * S), (236, 230, 214)); D = ImageDraw.Draw(plate)
FONT = '/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
D.rectangle((0, 0, 511, 143), fill=(30, 29, 28)); D.rectangle((512, 0, 767, 143), fill=(30, 29, 28))
INK = (238, 232, 214)
# Hangul in strokes on a 10 x 10 field: no Korean font is needed
G = {'남': '1,1,1,4 1,4,5,4 7,0,7,5 7,2,9,2 2,6,8,6 8,6,8,9 2,9,8,9 2,6,2,9', '산': '3,0,1,4 3,1,5,4 7,0,7,6 7,2,9,2 2,6,2,9 2,9,8,9',
     '골': '2,0,8,0 8,0,8,2 5,2,5,4 1,4,9,4 2,5.5,8,5.5 8,5.5,8,7.2 2,7.2,8,7.2 2,7.2,2,9 2,9,8,9', '한': '2,0,4,0 1,1.4,5,1.4 1.6,2.6,4.4,2.6 4.4,2.6,4.4,5 1.6,5,4.4,5 1.6,2.6,1.6,5 7,0,7,6 7,3,9,3 2,7,2,9 2,9,8,9',
     '옥': '3.4,0,6.6,0 6.6,0,6.6,2 3.4,2,6.6,2 3.4,0,3.4,2 5,2.6,5,4 1,4.2,9,4.2 2,6,8,6 8,6,8,9', '마': '1,2,5,2 5,2,5,7 1,7,5,7 1,2,1,7 7,0,7,9 7,4,9,4', '을': '3.4,0,6.6,0 6.6,0,6.6,2.4 3.4,2.4,6.6,2.4 3.4,0,3.4,2.4 1,4,9,4 2,5.5,8,5.5 8,5.5,8,7.2 2,7.2,8,7.2 2,7.2,2,9 2,9,8,9'}
for i, ch in enumerate('남산골한옥마을'):
    ox, oy, kx, ky = 24 + i * 67, 22, 5.8, 11
    for s in G[ch].split(): x0, y0, x1, y1 = map(float, s.split(',')); D.line((ox + x0 * kx, oy + y0 * ky, ox + x1 * kx, oy + y1 * ky), fill=INK, width=9 if y0 == y1 else 6)
for text, x0, ink, sx, step in (('泉雨閣', 528, INK, 70, 76), ('立春大吉', 776, (30, 28, 26), 27, 29), ('建陽多慶', 900, (30, 28, 26), 27, 29)):
    f = ImageFont.truetype(FONT, 120)
    for i, ch in enumerate(text):
        g = Image.new('L', (124, 124)); ImageDraw.Draw(g).text((2, 2), ch, fill=255, font=f, stroke_width=3, stroke_fill=255)
        g = g.resize((sx, 112)); plate.paste(ink, (x0 + i * step, 16), g)
img[a:b] = np.asarray(plate.resize((W, b - a), Image.LANCZOS), np.float32)

# plain colours from the second set of SWATCHES, 16 px each
SW = [0x7d2f24, 0x2f6b56, 0x7fae93, 0xc6c1b5, 0x54321f, 0x38241b, 0xcdb694, 0xb59a63, 0x5d4a3c, 0x2b2a28, 0xb8292b, 0x27479b, 0x8d8a83, 0xe9e4d6, 0x9c4a2e, 0x6d6a64]
a, b = 1000, 1024
for i, c in enumerate(SW): rect(i * 64, a, i * 64 + 64, b, (c >> 16 & 255, c >> 8 & 255, c & 255))

out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((512, H), Image.LANCZOS)
out.save(os.path.join(TEX, 'namsangol-atlas.jpg'), quality=84, optimize=True)
print('namsangol-atlas.jpg', os.path.getsize(os.path.join(TEX, 'namsangol-atlas.jpg')))

#!/usr/bin/env python3
"""Shared picture of the Bukchon hanok kit: public/models/heroes/tex/bukchon-atlas.jpg (drawn at 1024 x 512, stored at 512 x 512, 4 m across).

Everything is drawn here, no photograph is used. The rows must match ROWS in scripts/bukchon/kit.mjs.
Run: python3 scripts/bukchon/atlas.py   (needs numpy and Pillow)
"""
import os
import numpy as np
from PIL import Image

W, H = 1024, 512
ROWS = {'street': (0, 112), 'sago': (112, 176), 'brick': (176, 232), 'doors': (232, 336), 'shop': (336, 408),
        'raft': (408, 436), 'tile': (436, 456), 'gate': (456, 512)}
SWATCHES = [0x7a5b40, 0x553d2a, 0x484c51, 0x3d4146, 0xa39d92, 0xd9d3c6, 0xddd5c4, 0xe4ddcd, 0x8f897e, 0xffffff, 0xb3aea3, 0x6e3c2f]
rng = np.random.default_rng(31)
img = np.zeros((H, W, 3), np.float32)
WOOD, DARK, LIGHT = (112, 78, 50), (74, 51, 34), (146, 106, 70)
PLASTER, PAPER = (229, 222, 206), (222, 212, 188)


def rect(x0, y0, x1, y1, c, amp=0.0):
    x0, x1, y0, y1 = max(0, int(x0)), min(W, int(x1)), max(0, int(y0)), min(H, int(y1))
    if x1 <= x0 or y1 <= y0: return
    img[y0:y1, x0:x1] = np.array(c, np.float32)
    if amp: img[y0:y1, x0:x1] *= 1 + amp * (rng.random((y1 - y0, x1 - x0, 1)) - .5)


def grain(x0, y0, x1, y1, c, along='x'):
    """Timber: long streaks along the piece."""
    x0, x1, y0, y1 = int(x0), min(W, int(x1)), int(y0), int(y1)
    if x1 <= x0 or y1 <= y0: return
    n = rng.random((y1 - y0, 1, 1)) if along == 'x' else rng.random((1, x1 - x0, 1))
    fine = rng.random((y1 - y0, x1 - x0, 1))
    img[y0:y1, x0:x1] = np.array(c, np.float32) * (.86 + .2 * n + .08 * fine)


def mottled(y0, y1, c, amp):
    """Hand-trowelled plaster: soft patches and a fine grain."""
    big = rng.random((max(2, (y1 - y0) // 16), W // 32)).astype(np.float32)
    big = np.asarray(Image.fromarray((big * 255).astype(np.uint8)).resize((W, y1 - y0), Image.BICUBIC), np.float32) / 255
    img[y0:y1] = np.array(c, np.float32) * (1 - amp + 2 * amp * big[..., None]) * (1 + .03 * (rng.random((y1 - y0, W, 1)) - .5))


def lattice(x0, y0, x1, y1, step=9, cross=(.12, .5, .88)):
    """Slatted window: paper behind upright bars and three groups of cross bars."""
    rect(x0, y0, x1, y1, PAPER, .05)
    for x in range(int(x0) + step // 2, int(x1), step): rect(x, y0, x + 2, y1, DARK)
    for f in cross:
        y = y0 + (y1 - y0) * f
        for k in (-3, 1): rect(x0, y + k, x1, y + k + 2, DARK)


# Upper street wall, 1.35 m high: posts every 2 m, plaster fields, a small high window in every other bay
a, b = ROWS['street']
mottled(a, b, PLASTER, .06)
for x in (0, 512):
    grain(x - 0, a, x + 20, b, WOOD, 'y'); grain(x + 492, a, x + 512, b, WOOD, 'y')
grain(0, a, W, a + 15, WOOD); rect(0, a + 15, W, a + 18, DARK)
grain(0, b - 9, W, b, WOOD)
grain(20, a + 34, 492, a + 40, WOOD)
grain(150, a + 40, 362, b - 9, WOOD); lattice(162, a + 47, 252, b - 20); lattice(260, a + 47, 350, b - 20)
grain(512 + 20, a + 60, 512 + 492, a + 66, WOOD); grain(512 + 250, a + 18, 512 + 262, b - 9, WOOD, 'y')

# Square granite blocks in white mortar, two flat brick courses on top, 1 m high
a, b = ROWS['sago']
rect(0, a, W, b, (214, 208, 196), .06)
hb = 13
for r in range(4):
    y, x = a + 10 + r * hb + r // 2, -((r % 2) * 30)
    while x < W:
        w = 58 + int(rng.integers(-6, 7))
        if W - x < 70: w = W - x + (0 if r % 2 == 0 else 0)
        t = 152 + int(rng.integers(-20, 22))
        rect(x + 3, y + 2, x + w - 2, y + hb - 1, (t, t - 3, t - 10), .16)
        x += w
for r in range(2):
    for x in range(-(r * 32), W, 64): rect(x + 2, a + r * 5, x + 62, a + r * 5 + 4, (104, 100, 98), .12)

# Dark clay brick in white mortar, 1 m high
a, b = ROWS['brick']
rect(0, a, W, b, (206, 200, 190), .05)
for r in range((b - a) // 6 + 1):
    for x in range(-(r % 2) * 30, W + 60, 60):
        t = float(rng.uniform(.86, 1.12))
        rect(x + 1, a + r * 6 + 1, x + 58, min(b, a + r * 6 + 6), tuple(v * t for v in (142, 92, 76)), .1)

# Courtyard side, 2.35 m high: four leaves to 2 m, glass above a timber panel, lattice in the outer pair
a, b = ROWS['doors']
grain(0, a, W, b, WOOD, 'y')
for bay in (0, 512):
    grain(bay, a, bay + 512, a + 8, WOOD); rect(bay, a + 8, bay + 512, a + 10, DARK)
    for i in range(4):
        x0, x1 = bay + 14 + i * 122, bay + 14 + (i + 1) * 122 - 6
        rect(x0 - 2, a + 11, x1 + 2, b - 3, DARK)
        grain(x0, a + 12, x1, b - 4, LIGHT, 'y')
        if (i in (0, 3)) == (bay == 0): lattice(x0 + 8, a + 18, x1 - 8, b - 34, 10)
        else:
            rect(x0 + 8, a + 18, x1 - 8, b - 34, (70, 78, 80))
            for k in range(b - 34 - (a + 18)): img[a + 18 + k, x0 + 8:x1 - 8] += 26 * (1 - k / 60)
            rect((x0 + x1) // 2 - 1, a + 18, (x0 + x1) // 2 + 2, b - 34, LIGHT); rect(x0 + 8, a + 44, x1 - 8, a + 46, LIGHT)
        rect(x0 + 8, b - 28, x1 - 8, b - 10, DARK); grain(x0 + 10, b - 26, x1 - 10, b - 12, WOOD)

# Shop front, 2.35 m high: wide glass between slim posts over a low sill
a, b = ROWS['shop']
grain(0, a, W, b, WOOD, 'y'); grain(0, a, W, a + 9, WOOD)
for x in range(0, W, 256):
    for k in range(b - 11 - a - 12):   # daylight on the glass above, a warm room below
        f = k / (b - a - 23)
        img[a + 12 + k, x + 9:x + 247] = np.array((158, 166, 166)) * (1 - f) + np.array((112, 98, 78)) * f
    for s in range(2):   # shelves deep in the room
        y = a + 38 + s * 13; rect(x + 24, y, x + 232, y + 1, (96, 78, 58))
        for q in range(14):
            t = int(rng.integers(0, 40)); rect(x + 28 + q * 14, y - 4 - q % 3, x + 35 + q * 14, y, (120 + t, 108 + t, 92 + t))
    for k in range(60):  # one slanted reflection
        rect(x + 60 + k // 2, a + 12 + k * (b - a - 24) // 60, x + 84 + k // 2, a + 13 + k * (b - a - 24) // 60, (170, 176, 174))
    rect(x + 126, a + 12, x + 130, b - 11, WOOD)
grain(0, b - 11, W, b, WOOD)

# Underside of the eaves: round rafters 0.3 m apart on lime
a, b = ROWS['raft']
rect(0, a, W, b, (196, 184, 162), .05)
for i in range(13):
    x = i * W / 13 + 14
    for k in range(38): rect(x + k, a, x + k + 1, b, tuple(v * (.62 + .5 * np.sin((k + .5) / 38 * np.pi)) for v in LIGHT))

# Tile ends along the eaves, 0.25 m apart
a, b = ROWS['tile']
rect(0, a, W, b, (66, 69, 72))
yy, xx = np.ogrid[a:b, 0:W]
for i in range(16):
    cx = i * 64 + 32
    for rr, c in ((9.4, (40, 42, 45)), (8.2, (128, 131, 132)), (5, (96, 99, 101)), (2.4, (136, 139, 140))):
        img[a:b][((xx - cx) ** 2 / 3.2 + (yy - a - 9) ** 2) <= rr * rr] = c
    rect(cx + 20, a + 7, cx + 44, a + 15, (92, 95, 98)); rect(cx + 22, a + 10, cx + 42, a + 12, (60, 63, 66))
rect(0, a, W, a + 2, (48, 50, 53))

# Plank gate (0 to 2 m), bare planks (2 to 3.75 m), swatches of plain colours (3.75 to 4 m)
a, b = ROWS['gate']
for i in range(8):
    grain(i * 64, a, i * 64 + 64, b, (118, 78, 46), 'y'); rect(i * 64, a, i * 64 + 2, b, DARK)
rect(253, a, 259, b, (38, 27, 20))
for y in (a + 10, b - 14):
    rect(0, y, 512, y + 4, (52, 40, 32))
    for x in range(14, 512, 28): rect(x, y - 1, x + 7, y + 3, (150, 134, 104))
for x in (226, 274): rect(x, a + 26, x + 12, a + 32, (168, 142, 86)); rect(x + 3, a + 28, x + 9, a + 30, (60, 46, 34))
for i in range(7): grain(512 + i * 64, a, 576 + i * 64, b, (114, 79, 53), 'x')
# Plain colours, the same list as SWATCHES in kit.mjs
for i, c in enumerate(SWATCHES): rect(960 + i % 4 * 16, 464 + i // 4 * 16, 976 + i % 4 * 16, 480 + i // 4 * 16, (c >> 16, c >> 8 & 255, c & 255))

out = os.path.join(os.path.dirname(__file__), '../../public/models/heroes/tex/bukchon-atlas.jpg')
# Half the width: across, the rows were three times finer than up and down
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((W // 2, H), Image.LANCZOS).save(out, quality=86, subsampling=0, optimize=True)
print(os.path.getsize(out), 'bytes')

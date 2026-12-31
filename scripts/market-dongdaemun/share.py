"""One sheet of dry goods for the other markets, cut from the big pictures: python share.py TILES OUT (public/markets/sheets). 4 x 5 cells of 256 x 192 px, .5 x .375 m each"""
import sys, os, json, base64, numpy as np
from PIL import Image, ImageEnhance
G, OUT = sys.argv[1:3]
# name: picture, metres of the picture across and up, left and lower edge of the cut in metres, size across in metres
CUT = dict(clothbolt=('bolts', 2, 2, .05, .1, .8), clothfold=('bolts', 2, 2, 1.05, .9, .8), clothroll=('rolls', 2, 2, .1, .5, .8), swatches=('swatch', 2, 2, .2, 1.2, .8),
           shoebox=('shoebox', 1.3, 1.2, .02, .05, .64), shoeboxes=('shoebox', 1.3, 1.2, .62, .05, .64), pens=('pens', 2, 2, .1, .1, .7), notebooks=('pens', 2, 2, 1.1, 1, .7),
           toypack=('packs', 1.2, 1.2, .02, .02, .5), toypack2=('packs', 1.2, 1.2, .6, .1, .5), toypack3=('packs', 1.2, 1.2, .3, .7, .5), toybox=('boxes', 1.2, 1.2, .05, .05, .5), toybox2=('boxes', 1.2, 1.2, .62, .7, .5), toymix=('mixed', 1.2, 1.2, .05, .4, .5),
           toymix2=('mixed', 1.2, 1.2, .6, .05, .5), toyball=('balls', 1.2, 1.2, .3, .3, .5), beads=('beads', None, None, .05, .05, .5), yarn=('yarn', None, None, .1, .1, .6), ribbon=('ribbon', None, None, .1, .1, .6), buttons=('tubes', None, None, .05, .05, .6))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from goods import TILES
S = Image.new('RGB', (1024, 1024), '#8a857b'); out = {}
for i, (n, (t, w, h, x, y, s)) in enumerate(CUT.items()):
    im = Image.open(f'{G}/{t}.png').convert('RGB'); w, h = TILES[t][1:3]; s = min(s, w - x); k = im.width / w; d = s * .75; y = max(0, min(y, h - d)); box = (round(x * k), round(im.height - (y + d) * k), round((x + s) * k), round(im.height - y * k))
    S.paste(ImageEnhance.Color(im.crop(box).resize((256, 192), Image.LANCZOS)).enhance(.86), (i % 4 * 256, i // 4 * 192)); f = f'{G}/{t}.npy'; up = 0; H = np.zeros((13, 17))
    if os.path.exists(f):
        a = np.load(f)
        for r in range(13):
            for c in range(17): H[r, c] = a[min(a.shape[0] - 1, round((y + d * (1 - r / 12)) / h * (a.shape[0] - 1))), min(a.shape[1] - 1, round((x + s * c / 16) / w * (a.shape[1] - 1)))]
        up = float(H.max()) or .01; H = H / up * 255
    out[n] = f"{{ at: {i}, w: {s:.3g}, d: {d:.3g}, up: {up:.3g}, view: '{'top' if up else 'front'}', h: '{base64.b64encode(H.round().astype('uint8').tobytes()).decode()}' }}"
for i, c in enumerate(['#b08a5c', '#8f9497', '#e9e5da', '#6f4f34']): S.paste(c, (i * 256, 960, i * 256 + 256, 1024))
os.makedirs(OUT, exist_ok=True); S.save(f'{OUT}/dongdaemun.webp', quality=86, method=6)
with open(f'{OUT}/dongdaemun.js', 'w') as f: f.write('// Cloth, shoe boxes, packed toys and pens for any market. Written by scripts/market-dongdaemun/share.py, format in the kit of the markets\nexport default {\n' + ''.join(f'  {n}: {v},\n' for n, v in out.items()) + '};\n')

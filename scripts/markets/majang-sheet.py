"""Puts the meat of Majang on a sheet of the shared market kit, for butchers in every market: python scripts/markets/majang-sheet.py RENDERS
   RENDERS: the folder scripts/blender/majang_meat.py wrote. Writes public/markets/sheets/meat.webp (1024 x 1024, 4 x 5 cells of 256 x 192, 64 px of plain
   materials at the bottom) and meat.js (number of the cell, size in metres, heights of 17 x 13 points)."""
import base64, json, sys
from pathlib import Path
from PIL import Image, ImageDraw
import random
SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parents[2] / 'public/markets/sheets'; OUT.mkdir(exist_ok=True); R = random.Random(3)
NAMES = [('beef', ['beefsteak', 'beefthin', 'beefcubes', 'beefsirloin']), ('pork', ['porkbelly', 'porkribs', 'porkneck', 'porkshort']), ('loose', ['cutsa', 'cutsb', 'cutsc', 'cutsd']), ('heap', ['meatheap']), ('offal', ['offal'])]
S = Image.new('RGB', (1024, 1024), (122, 40, 42)); out = {}; at = 0
for pic, names in NAMES:
    im = Image.open(SRC / (pic + '.png')).convert('RGB'); H = json.load(open(SRC / (pic + '.json'))); one = len(names) == 1; px = 580
    for k, n in enumerate(names):
        w, d = (.8, .6) if one else (.44, .33); x = (.05 if one else 0) + k * w; q = im.crop((round(x * px), 0, round((x + w) * px), round(d * px))).resize((256, 192), Image.LANCZOS)
        S.paste(q, (at % 4 * 256, at // 4 * 192)); h = H[k]; up = max(max(h), .02); out[n] = {'at': at, 'w': w, 'd': d, 'view': 'top', 'up': round(up, 3), 'h': base64.b64encode(bytes(round(v / up * 255) for v in h)).decode()}; at += 1
D = ImageDraw.Draw(S)      # plain strip: steel, white board, black tray, green mat
for i, c in enumerate([(166, 172, 176), (236, 236, 230), (34, 34, 38), (28, 110, 58)]):
    D.rectangle((i * 256, 960, i * 256 + 255, 1023), c)
    for _ in range(900): x, y, v = R.randrange(256), R.randrange(64), R.randint(-9, 9); S.putpixel((i * 256 + x, 960 + y), tuple(max(0, min(255, q + v)) for q in c))
S.save(OUT / 'meat.webp', quality=88, method=6)
(OUT / 'meat.js').write_text('// Written by scripts/markets/majang-sheet.py. Where each piece lies on meat.webp, its size in metres and its heights.\nexport default {\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in out.items()) + '\n};\n'); print(at, 'cells', (OUT / 'meat.webp').stat().st_size)

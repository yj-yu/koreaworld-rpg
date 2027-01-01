#!/usr/bin/env python3
"""The letter sheet of Yeongdeungpo market: one byte a pixel, the distance to the edge of the letter, so that letters stay sharp from close by.

Usage: python3 scripts/markets/yeongdeungpo-letters.py      (pip install fonttools brotli pillow numpy scipy)
Fonts: public/data/sign-fonts/ (SIL OFL 1.1, already in the repository); letters that the small set of Song Myung or Gothic A1 lacks come from the whole font (same licence, fetched from github.com/google/fonts). Words: public/markets/yeongdeungpo-plan.js.
Writes public/markets/yeongdeungpo/letters.webp and letters.json: { face: { letter: [column, row, advance in share of the letter size] } }.
"""
import json, os, subprocess, tempfile, urllib.request
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
OUT = os.path.join(ROOT, 'public/markets/yeongdeungpo')
W, H, CELL, SIZE, SPREAD, UP = 1024, 836, 44, 33, 5, 6      # pixels; UP: how much larger the letter is drawn first
words = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import { TEXT, SHOPS, HOUSE_NAME, WEST } from './public/markets/yeongdeungpo-signs.js'; const f = o => typeof o === 'string' ? [o] : Object.values(o || []).flatMap(f); console.log(JSON.stringify([[...Object.values(SHOPS).map(q => q[0] || ''), HOUSE_NAME, ...TEXT.inn], f(TEXT), ...['b', 'r', 's'].map(k => Object.values(WEST).flatMap(o => [...o[-1], ...o[1]]).map(q => q[2]).filter(Boolean).flatMap(q => [q.face === k ? q.name || '' : '', ...(k === 'b' ? [q.sub?.[0], q.foot?.[1], ...(q.round?.[2] || []), ...(q.hang || []).slice(2), q.big?.[2].length > 1 ? q.big[2][0] : ''] : []), k === 's' ? q.big?.[2].at(-1) || '' : '']).join(''))]))"], cwd=ROOT))
WHOLE = {'serif': 'https://raw.githubusercontent.com/google/fonts/main/ofl/songmyung/SongMyung-Regular.ttf', 'black': 'https://raw.githubusercontent.com/google/fonts/main/ofl/gothica1/GothicA1-Black.ttf'}
def whole(name):
    to = os.path.join(tempfile.gettempdir(), name + '-whole.ttf')
    if not os.path.exists(to): urllib.request.urlretrieve(WHOLE[name], to)
    return to
FACES = {'b': ('black', ''.join(words[1]) + words[2] + '0123456789원,'), 'r': ('round', '영등포순대국머리고기술국왕순대포장백반찌개식사국밥' + words[3]), 's': ('serif', ''.join(words[0]) + words[4] + '영신상가고려인삼도매')}
BOLD = {'s': .9}       # the lit letters of the market are a stroke fatter than the font, pixels
sheet, table, n = np.zeros((H, W), np.uint8), {}, 0
for face, (name, text) in FACES.items():
    f = TTFont(f'{ROOT}/public/data/sign-fonts/{name}.woff2')
    if set(text) - {' ', '/'} - set(map(chr, f.getBestCmap())): f = TTFont(whole(name)) if name in WHOLE else f
    cmap = f.getBestCmap(); f.flavor = None
    with tempfile.NamedTemporaryFile(suffix='.ttf') as t:
        f.save(t.name); font = ImageFont.truetype(t.name, SIZE * UP); table[face] = {}
        for c in sorted(set(text) - {' ', '/'}):
            if ord(c) not in cmap:
                print(name, 'has no', c); continue
            im = Image.new('L', (CELL * UP, CELL * UP)); ImageDraw.Draw(im).text((CELL * UP / 2, CELL * UP / 2 + SIZE * UP * .36), c, font=font, fill=255, anchor='ms')
            a = np.asarray(im) > 127; d = (edt(a) - edt(~a)) / UP
            d = d.reshape(CELL, UP, CELL, UP).mean((1, 3)); x, y = n % (W // CELL), n // (W // CELL)
            assert y < H // CELL, 'the sheet is full'
            sheet[y * CELL:(y + 1) * CELL, x * CELL:(x + 1) * CELL] = np.clip(128 + (d + BOLD.get(face, 0)) / SPREAD * 127, 0, 255)
            table[face][c] = [x, y, round(font.getlength(c) / (SIZE * UP), 3)]; n += 1
# the golden drawing at the left end of each brown bar: a sun behind clouds, or clouds alone; curls drawn here after the photographs, not traced
table['m'] = {}
for c, sun in (('*', True), ('~', False)):
    q = CELL * UP; im = Image.new('L', (q, q)); d = ImageDraw.Draw(im); u = q / 44; w = int(1.5 * u)
    if sun: d.ellipse([13 * u, 5 * u, 31 * u, 23 * u], fill=255)
    for x, y, r in ((8, 27, 5), (17, 25, 6), (28, 25, 7), (37, 28, 4)): d.pieslice([(x - r) * u, (y - r) * u, (x + r) * u, (y + r) * u], 180, 360, fill=0); d.arc([(x - r) * u, (y - r) * u, (x + r) * u, (y + r) * u], 180, 390, fill=255, width=w)
    for y, a, b in ((29, 4, 26), (33, 14, 40), (37, 8, 30)): d.line([a * u, y * u, b * u, y * u], fill=255, width=w); d.arc([(b - 3) * u, (y - 5) * u, (b + 2) * u, y * u + w / 2], 270, 90, fill=255, width=w)
    a = np.asarray(im) > 127; d = ((edt(a) - edt(~a)) / UP).reshape(CELL, UP, CELL, UP).mean((1, 3)); x, y = n % (W // CELL), n // (W // CELL); assert y < H // CELL, 'the sheet is full'
    sheet[y * CELL:(y + 1) * CELL, x * CELL:(x + 1) * CELL] = np.clip(128 + d / SPREAD * 127, 0, 255); table['m'][c] = [x, y, 1]; n += 1
os.makedirs(OUT, exist_ok=True)
Image.fromarray(sheet).save(f'{OUT}/letters.webp', lossless=True, method=6)
json.dump({'w': W, 'h': H, 'cell': CELL, 'size': SIZE, 'faces': table}, open(f'{OUT}/letters.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(n, 'letters of', (W // CELL) * (H // CELL), os.path.getsize(f'{OUT}/letters.webp'), 'bytes')

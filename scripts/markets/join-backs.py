#!/usr/bin/env python3
"""Puts two shop insides of sheets/backs.webp (scripts/markets/shop-backs.py) into the free cells of sheets/dried.webp, so that the shop rows
need no further texture: python3 scripts/markets/join-backs.py. Run it again after pack-sheet.py has written dried anew. Colours a little duller than rendered: the walls stand in the shade of the shop."""
import re
from PIL import Image, ImageEnhance
D = 'public/markets/sheets/'
AT = {'back-produce': 10, 'back-fish': 12}
sheet, backs = Image.open(D + 'dried.webp').convert('RGB'), Image.open(D + 'backs.webp').convert('RGB')
src = {k: int(re.search(r"'%s': \{\"at\":(\d+)" % k, open(D + 'backs.js').read()).group(1)) for k in AT}
rows = ''
sheet.paste((136, 136, 136), (0, 480 + 96, 1024, 960))
for k, at in AT.items():
    a = src[k]; cut = backs.crop((a % 4 * 256, a // 4 * 192, a % 4 * 256 + 512, a // 4 * 192 + 192))
    cut = ImageEnhance.Brightness(ImageEnhance.Color(cut).enhance(.62)).enhance(.86)
    sheet.paste(cut, (at % 4 * 256, at // 4 * 192)); rows += '  "%s": {"at": %d, "across": 2, "w": 3.2, "d": 1.6, "view": "front"},\n' % (k, at)
sheet.save(D + 'dried.webp', quality=88, method=6)
s = re.sub(r'  "back-[^\n]*\n', '', open(D + 'dried.js').read()); open(D + 'dried.js', 'w').write(s.replace('\n};', '\n' + rows + '};'))

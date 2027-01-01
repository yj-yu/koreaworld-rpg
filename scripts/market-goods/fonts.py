#!/usr/bin/env python3
"""Small fonts for the signs of Namdaemun Market, with only the letters of public/sites/namdaemun-words.js.
Usage: python3 scripts/market-goods/fonts.py FONT_DIR   (pip install fonttools brotli)
FONT_DIR holds the fonts below from https://github.com/google/fonts/tree/main/ofl (SIL OFL 1.1)."""
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
             black='GothicA1-Black', myeongjo='NanumMyeongjo-ExtraBold', yeonsung='YeonSung-Regular', jua='Jua-Regular', kaisei='KaiseiTokumin-ExtraBold')
text = open(os.path.join(ROOT, 'public/sites/namdaemun-words.js'), encoding='utf-8').read()
import re
rows = re.findall(r"\[((?:'[^']*'(?:, )?)+)\]", text)
want = {k: set(map(chr, range(32, 127))) for k in FONTS}
for r in rows:
    q = re.findall(r"'([^']*)'", r)
    for f in q:
        if f in want: want[f] |= set(''.join(w for w in q if w not in want and not w.startswith('#')))
for k in ('black', 'kaisei'): want[k] |= set(re.sub(r'//.*', '', text))
out = os.path.join(ROOT, 'public/markets/fonts'); os.makedirs(out, exist_ok=True)
for k, f in FONTS.items():
    font = TTFont(os.path.join(sys.argv[1], f + '.ttf')); cmap = font.getBestCmap(); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.hinting = False; o.name_IDs = [0, 1, 2, 13, 14]
    s = subset.Subsetter(o); s.populate(text=''.join(want[k])); s.subset(font); font.flavor = 'woff2'; p = os.path.join(out, k + '.woff2'); font.save(p)
    print(k, os.path.getsize(p), 'missing:', ''.join(sorted(c for c in want[k] if ord(c) > 127 and ord(c) not in cmap)))

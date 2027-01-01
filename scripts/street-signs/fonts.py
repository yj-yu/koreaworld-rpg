#!/usr/bin/env python3
"""Letters of the real signs of data/street-signs/.

Usage: python3 scripts/street-signs/fonts.py FONT_DIR [KEY ...]   (pip install fonttools brotli)
FONT_DIR holds the fonts below from https://github.com/google/fonts (SIL OFL 1.1, Roboto Slab Apache 2.0). Missing ones are fetched.
Writes public/data/street-signs/fonts/: the Latin faces, which all streets share, and for each street the letters that
no shared face holds (Chinese, Japanese, rare Hangul), a file per face. `node scripts/street-signs/build.mjs --letters KEY` says which.
The name of a file carries a hash of its letters, so an old file is never mistaken for a new one.
"""
import glob, json, os, re, statistics, subprocess, sys, urllib.parse, urllib.request
from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'public/data/street-signs/fonts')
ASCII = ''.join(map(chr, range(33, 127))) + 'ÀÁÂÄÅÇÈÉÊËÍÎÏÑÓÔÖØÚÛÜàáâäåçèéêëíîïñóôöøúûü'
# number in the atlas key, file, axes, height of a capital as a share of the type size
LATIN = {'sans': ('montserrat/Montserrat[wght].ttf', {'wght': 700}), 'sansblack': ('montserrat/Montserrat[wght].ttf', {'wght': 900}),
         'thin': ('montserrat/Montserrat[wght].ttf', {'wght': 400}), 'grotesk': ('archivo/Archivo[wdth,wght].ttf', {'wght': 700, 'wdth': 100}),
         'cond': ('oswald/Oswald[wght].ttf', {'wght': 600}), 'wide': ('kronaone/KronaOne-Regular.ttf', {}),
         'didone': ('playfairdisplay/PlayfairDisplay[wght].ttf', {'wght': 700}), 'roman': ('crimsontext/CrimsonText-Bold.ttf', {}),
         'slab': ('robotoslab/RobotoSlab[wght].ttf', {'wght': 700}), 'script': ('pacifico/Pacifico-Regular.ttf', {}),
         'softsans': ('nunito/Nunito[wght].ttf', {'wght': 850}), 'speed': ('kanit/Kanit-BoldItalic.ttf', {})}
CAP = .72
# Source and height of a Hangul letter, as in scripts/build-sign-faces.py
HANGUL = {'heavy': ('blackhansans/BlackHanSans-Regular.ttf', .9), 'round': ('jua/Jua-Regular.ttf', .9), 'brush': ('eastseadokdo/EastSeaDokdo-Regular.ttf', .98),
          'serif': ('songmyung/SongMyung-Regular.ttf', .92), 'square': ('dohyeon/DoHyeon-Regular.ttf', .9), 'pen': ('nanumpenscript/NanumPenScript-Regular.ttf', .98),
          'black': ('gothica1/GothicA1-Black.ttf', .88), 'gothic': ('gothica1/GothicA1-Bold.ttf', .86), 'light': ('gowundodum/GowunDodum-Regular.ttf', .86),
          'myeongjo': ('nanummyeongjo/NanumMyeongjo-ExtraBold.ttf', .88), 'fat': ('bagelfatone/BagelFatOne-Regular.ttf', .9), 'writing': ('yeonsung/YeonSung-Regular.ttf', .94),
          'tech': ('gugi/Gugi-Regular.ttf', .88), 'retro': ('kiranghaerang/KirangHaerang-Regular.ttf', .94)}
# Japanese forms first, then simplified Chinese, then the symbols of the Korean font
HAN = {'han': ['notosansjp/NotoSansJP[wght].ttf', 'notosanssc/NotoSansSC[wght].ttf', 'notosanskr/NotoSansKR[wght].ttf'],
       'ming': ['notoserifjp/NotoSerifJP[wght].ttf', 'notoserifsc/NotoSerifSC[wght].ttf']}


def source(src, file):
    p = os.path.join(src, file)
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        lic = 'apache' if file.startswith('robotoslab') else 'ofl'
        urllib.request.urlretrieve(f'https://raw.githubusercontent.com/google/fonts/main/{lic}/' + urllib.parse.quote(file), p)
    return p


def write(font, chars, out, tall=None, cap=None, like=None):
    """Keep chars, one letter height for all faces, the middle of the letters on the middle of the atlas cell (see build-sign-faces.py)."""
    s = subset.Subsetter(subset.Options(flavor='woff2', hinting=False, layout_features=[], name_IDs=[], notdef_outline=True))
    s.populate(text=chars)
    s.subset(font)
    glyphs, cmap, em, mid = font.getGlyphSet(), font.getBestCmap(), None, None
    if like:
        em, mid = like
    else:
        em, mid = measure(font, tall, cap, [c for c in chars if ord(c) in cmap])
    up, down = round(mid + em / 2), max(0, round(em / 2 - mid))
    font['head'].unitsPerEm = em
    font['hhea'].ascent, font['hhea'].descent, font['hhea'].lineGap = up, -down, 0
    o = font['OS/2']
    o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap, o.usWinAscent, o.usWinDescent = up, -down, 0, up, down
    font['name'].names = []
    for v, n in (('KO-OP street sign', 1), ('KO-OP street sign', 4), ('KOOPstreet', 6), ('SIL Open Font License 1.1 / Apache 2.0, see OFL.txt', 13)):
        font['name'].setName(v, n, 3, 1, 0x409)
    font.flavor = 'woff2'
    font.save(out)
    print(os.path.basename(out), os.path.getsize(out), 'bytes', len(chars), 'letters')


def measure(font, tall, cap, chars):
    glyphs, cmap, box = font.getGlyphSet(), font.getBestCmap(), []
    for c in ('HEX' if cap else chars):
        pen = BoundsPen(glyphs)
        glyphs[cmap[ord(c)]].draw(pen)
        if pen.bounds:
            box.append(pen.bounds)
    em = round(statistics.median(b[3] - b[1] for b in box) / (cap or tall))
    return em, statistics.median((b[3] + b[1]) / 2 for b in box) - em * .04


def main(src, keys):
    os.makedirs(OUT, exist_ok=True)
    for name, (file, axes) in LATIN.items():
        out = os.path.join(OUT, name + '.woff2')
        if os.path.exists(out) and '--latin' not in sys.argv:
            continue
        font = TTFont(source(src, file))
        if axes:
            font = instancer.instantiateVariableFont(font, axes)
        have = font.getBestCmap()
        write(font, ''.join(c for c in ASCII if ord(c) in have), out, cap=CAP)
    for key in keys or sorted(os.listdir(os.path.join(ROOT, 'data/street-signs'))):
        if not os.path.isdir(os.path.join(ROOT, 'data/street-signs', key)):
            continue
        need = json.loads(subprocess.check_output(['node', os.path.join(ROOT, 'scripts/street-signs/build.mjs'), '--letters', key]))
        keep = {n['file'] for n in need}
        for f in glob.glob(os.path.join(OUT, key + '-*.woff2')):
            if os.path.basename(f) not in keep:
                os.remove(f)
        left = {}
        for n in need:  # {face, part, chars, file}. part: which of the HAN sources
            out = os.path.join(OUT, n['file'])
            if os.path.exists(out):
                continue
            if n['face'] in HAN:
                font = TTFont(source(src, HAN[n['face']][n['part']]))
                font = instancer.instantiateVariableFont(font, {'wght': 700})
                em, mid = measure(font, .88, None, '国日本語' if n['part'] != 2 else '가나다라')
                write(font, n['chars'], out, like=(em, mid))
            else:
                file, tall = HANGUL[n['face']]
                font = TTFont(source(src, file))
                have = font.getBestCmap()
                lost = [c for c in n['chars'] if ord(c) not in have]
                assert not lost, (key, n['face'], lost, 'take another face for these letters')
                write(font, n['chars'], out, like=measure(font, tall, None, '가나다라마바사아자차카타파하고노도로'))


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    main(args[0], args[1:])

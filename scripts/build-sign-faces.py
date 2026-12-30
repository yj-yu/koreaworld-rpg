#!/usr/bin/env python3
"""Lettering of shop signs: which trade uses which face, and small fonts with only the letters in use.

Usage: python3 scripts/build-sign-faces.py FONT_DIR   (pip install fonttools brotli)
FONT_DIR holds the fonts below from https://github.com/google/fonts/tree/main/ofl (SIL OFL 1.1).
Writes public/data/sign-fonts/*.woff2 and `look.faces` in public/data/sign-brands.json. Rerun after a
rebuild of the shop lists (public/chunks/s_*.json): names with a letter outside a set keep the plain face.

Every letter of every face costs 4 KB of the shared atlas, so a face knows only the letters that let it
write the most names. The shares per trade are an estimate, there is no survey behind them.
"""
import collections, glob, json, os, re, statistics, sys
from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# file, source font, height of a Hangul letter as a share of the type size, letters kept
FACES = [('heavy', 'blackhansans/BlackHanSans-Regular.ttf', .9, 520), ('round', 'jua/Jua-Regular.ttf', .9, 480),
         ('brush', 'eastseadokdo/EastSeaDokdo-Regular.ttf', .98, 400), ('serif', 'songmyung/SongMyung-Regular.ttf', .92, 360),
         ('square', 'dohyeon/DoHyeon-Regular.ttf', .9, 560), ('pen', 'nanumpenscript/NanumPenScript-Regular.ttf', .98, 300),
         None,  # 7 holds the pictures
         ('black', 'gothica1/GothicA1-Black.ttf', .88, 900), ('gothic', 'gothica1/GothicA1-Bold.ttf', .86, 1500),
         ('light', 'gowundodum/GowunDodum-Regular.ttf', .86, 480), ('myeongjo', 'nanummyeongjo/NanumMyeongjo-ExtraBold.ttf', .88, 440),
         ('fat', 'bagelfatone/BagelFatOne-Regular.ttf', .9, 340), ('writing', 'yeonsung/YeonSung-Regular.ttf', .94, 380),
         ('tech', 'gugi/Gugi-Regular.ttf', .88, 300), ('retro', 'kiranghaerang/KirangHaerang-Regular.ttf', .94, 260)]
# Small pictures of a trade (Noto Emoji, one colour, SIL OFL 1.1), as face 7. The key is the letter used in `look.trades`.
ICONS = {'c': '\u2615', 's': '\u2702', 'r': '\U0001F35A', 'n': '\U0001F35C', 'b': '\U0001F37A', 'k': '\U0001F357', 'm': '\U0001F356', 'f': '\U0001F41F',
         'p': '\U0001F355', 'h': '\U0001F3E0', 'w': '\U0001F455', 'd': '\U0001F457', 'l': '\U0001F337', 'e': '\U0001F453', 't': '\U0001F4F1', 'o': '\U0001F4D6',
         'a': '\U0001F3A8', 'u': '\U0001F3B5', 'i': '\U0001F3A4', 'y': '\U0001F511', 'g': '\U0001F527', 'q': '\U0001F697', 'z': '\U0001F6D2', 'j': '\U0001F43E',
         'v': '\U0001F48E', 'x': '\U0001F45F', 'B': '\U0001F950', 'P': '\U0001F4F7', 'N': '\U0001F485', 'T': '\U0001F9B7', 'S': '\U0001F363', 'M': '\U0001F3AE', 'R': '\U0001F374'}
# The first rule that fits a name gives its choices, one digit of base 36 each: 1 heavy, 2 round, 3 brush, 4 serif, 5 square, 6 pen, 8 black gothic,
# 9 bold gothic, a light gothic, b myeongjo, c fat, d calligraphy, e tech, f retro. The name picks one of them. Shares after a look at about 150 boards of
# nine Seoul streets on the road view of June 2026: more than half gothic of every weight, handwriting on every third place to eat (estimate).
RULES = [
    ['한의원|한복|한정식|한식|서예|전통|떡집|방앗간|화랑|갤러리|찻집|다방|다원|국악|인삼|홍삼|칼국수|두부|보리밥', '3db4d8b3'],
    ['약국|의원|치과|병원|클리닉|내과|외과|안과|피부과|소아과', '98958a9'],
    ['세무|법무|법률|변호사|회계|행정사|양복|웨딩|교회|성당|서점|서적|책방|호텔', '9b448ab'],
    ['PC|피씨|게임|오락|통신|모바일|폰|모터스|타이어|카센[타터]|전자|컴퓨터|골프|스크린|헬스|휘트니스', '8e1958e5'],
    ['치킨|호프|분식|떡볶|김밥|피자|버거|핫도그|닭강정|통닭|만두|노래|당구', '1c85f2c1'],
    ['식당|국밥|갈비|[곱막]창|주점|막걸리|포차|해장|족발|보쌈|삼겹|고기|찌개|순대|횟집|수산|감자탕|추어탕|아구|낙지|쭈꾸미|주꾸미|장어|밥집|숯불|화로|정육|반찬|손맛|할머니|할매', '3d1b5d68312f'],
    ['부동산|공인중개|철물|열쇠|상사|마트|슈퍼|유통|설비|건설|건축|공구|세탁|인쇄|간판|조명|가구|전기', '81598512'],
    ['헤어|미용|네일|뷰티|살롱|왁싱|속눈썹|카페|커피|베이커|디저트|케이크|꽃|플라워|유치원|어린이|키즈|아동|문구|완구|애견|펫|피아노|미술|태권도|요가|필라테스', 'a2ba694c625d'],
    ['', '89a5b91d5a18c25f'],
]


def hash_str(s):
    h = 2166136261
    for c in map(ord, s):
        h = (h ^ c) * 16777619 & 0xffffffff
    return h


def choices(name, rules):
    """Faces in the order the name asks for them. The same walk as `letters` in src/signs.js."""
    picks = next(p for r, p in rules if r.search(name))
    n, h = len(picks), hash_str(name) >> 11
    out = []
    for k in range(n):
        p = int(picks[(h + k) % n], 36)
        out.append(p - 1)
    return out + [8]  # the bold gothic holds nearly every letter


def main(src):
    path = os.path.join(ROOT, 'public/data/sign-brands.json')
    raw = open(path, encoding='utf-8').read()
    data = json.loads(raw)
    names = collections.Counter()
    for f in glob.glob(os.path.join(ROOT, 'public/chunks/s_*.json')):
        for row in json.load(open(f, encoding='utf-8')):
            if row[4] not in data['brands'] and all(ord(c) < 0xffff for c in row[4]):
                names[row[4]] += 1
    rules = [(re.compile(r, re.I), p) for r, p in RULES]
    want = {n: choices(n, rules) for n in names}
    letters = {n: set(n.replace(' ', '')) for n in names}
    drawn = [set(map(chr, TTFont(os.path.join(src, f[1])).getBestCmap())) if f else set() for f in FACES]  # not every font has Chinese letters
    now = {n: want[n][:1] for n in names}  # the face a name counts for: its first choice, later the one that can write it
    for turn in range(5):
        sets = []
        for f in range(len(FACES)):
            if not FACES[f]:
                sets.append('')
                continue
            mine = [n for n in names if now[n] == [f] and letters[n] <= drawn[f]]
            lim = 1500
            while True:  # drop the letters that serve the fewest names, count again, until the wanted number is left
                use = collections.Counter()
                for n in mine:
                    for c in letters[n]:
                        use[c] += names[n]
                keep = {c for c, _ in sorted(use.items(), key=lambda x: (-x[1], x[0]))[:lim]}
                mine = [n for n in mine if letters[n] <= keep]
                if lim == FACES[f][3]:
                    break
                lim = max(FACES[f][3], lim * 3 // 4)
            sets.append(''.join(sorted(keep)))
        have = [set(x) for x in sets]
        now = {n: next(([f] for f in want[n] if letters[n] <= have[f]), want[n][:1]) for n in names}
    share = collections.Counter()
    for n, k in names.items():
        share[next((f + 1 for f in want[n] if letters[n] <= have[f]), 0)] += k
    total = sum(share.values())
    print('letters', [len(s) for s in sets], 'share of names', {k: round(v / total, 3) for k, v in sorted(share.items())})

    out = os.path.join(ROOT, 'public/data/sign-fonts')
    os.makedirs(out, exist_ok=True)
    for spec, chars in zip(FACES, sets):
        if not spec:
            continue
        key, file, tall, _ = spec
        font = TTFont(os.path.join(src, file))
        opt = subset.Options(flavor='woff2', hinting=False, layout_features=[], name_IDs=[], notdef_outline=True)
        s = subset.Subsetter(opt)
        s.populate(text=chars)
        s.subset(font)
        glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
        missing = [c for c in chars if ord(c) not in cmap]
        assert not missing, (key, missing)
        box = []
        for c in chars:
            if '가' <= c <= '힣':
                pen = BoundsPen(glyphs)
                glyphs[cmap[ord(c)]].draw(pen)
                box.append(pen.bounds)
        # Bring all faces to one letter height and set their middle on the middle of the atlas cell
        # (sign-glyphs.js draws 2 px below it at a size of 50), so that the game needs no numbers per face.
        em = round(statistics.median(b[3] - b[1] for b in box) / tall)
        mid = statistics.median((b[3] + b[1]) / 2 for b in box) - em * .04
        up, down = round(mid + em / 2), max(0, round(em / 2 - mid))
        font['head'].unitsPerEm = em
        font['hhea'].ascent, font['hhea'].descent, font['hhea'].lineGap = up, -down, 0
        o = font['OS/2']
        o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap, o.usWinAscent, o.usWinDescent = up, -down, 0, up, down
        for n, v in ((1, 'KO-OP sign ' + key), (4, 'KO-OP sign ' + key), (6, 'KOOPsign-' + key), (13, 'SIL Open Font License 1.1')):
            font['name'].setName(v, n, 3, 1, 0x409)
        font.flavor = 'woff2'
        p = os.path.join(out, key + '.woff2')
        font.save(p)
        print(key, os.path.getsize(p), 'bytes, em', em)
    font = TTFont(os.path.join(src, 'notoemoji/NotoEmoji-Bold.ttf'))
    s = subset.Subsetter(subset.Options(flavor='woff2', hinting=False, layout_features=[], name_IDs=[], notdef_outline=True))
    s.populate(text=''.join(ICONS.values()))
    s.subset(font)
    old = font.getBestCmap()
    for t in font['cmap'].tables:
        if t.format in (4, 12):
            t.cmap = {ord(k): old[ord(v)] for k, v in ICONS.items() if ord(v) in old}
    print('icons missing', [k for k, v in ICONS.items() if ord(v) not in old])
    glyphs, box = font.getGlyphSet(), []
    for g in font.getBestCmap().values():
        pen = BoundsPen(glyphs); glyphs[g].draw(pen); box.append(pen.bounds)
    em = round(max(b[3] - b[1] for b in box) / .95)
    mid = statistics.median((b[3] + b[1]) / 2 for b in box) - em * .04
    font['head'].unitsPerEm = em
    font['hhea'].ascent, font['hhea'].descent = round(mid + em / 2), -round(em / 2 - mid)
    o = font['OS/2']
    o.sTypoAscender, o.sTypoDescender, o.usWinAscent, o.usWinDescent = font['hhea'].ascent, font['hhea'].descent, font['hhea'].ascent, -font['hhea'].descent
    font.flavor = 'woff2'
    font.save(os.path.join(out, 'icons.woff2'))
    print('icons', os.path.getsize(os.path.join(out, 'icons.woff2')))
    data['look']['faces'] = {'files': [f[0] if f else 'icons' for f in FACES], 'sets': sets, 'rules': RULES}
    open(path, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ('\n' if raw.endswith('\n') else ''))


main(sys.argv[1])

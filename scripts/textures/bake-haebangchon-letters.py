"""Outlines of the letters on the boards of Sinheung Market, for thick letters that stay sharp from close up.
  node scripts/markets/haebangchon-letters.mjs FONTS      reads public/markets/haebangchon-signs.js and writes public/markets/haebangchon-letters.js
FONTS: a folder with the open fonts named in FONT (all SIL OFL 1.1, from github.com/google/fonts). Needs fonttools and shapely."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon
from shapely.ops import unary_union
from shapely.validation import make_valid

FONT = dict(heavy='BlackHanSans-Regular', serif='SongMyung-Regular', square='DoHyeon-Regular', round='Jua-Regular', gothic='GothicA1-Bold', medium='GothicA1-Medium', brush='NanumBrushScript-Regular', pen='NanumPenScript-Regular', old='YeonSung-Regular',
  gugi='Gugi-Regular', bagel='BagelFatOne-Regular', dela='DelaGothicOne-Regular', yuji='YujiBoku-Regular', boldital='Poppins-BoldItalic', poppins='Poppins-Medium', anton='Anton-Regular', script='Yesteryear-Regular', caslon='LibreCaslonDisplay-Regular', krona='KronaOne-Regular', lilita='LilitaOne-Regular', rye='Rye-Regular', serifb='SongMyung-Regular', dela2='BlackHanSans-Regular')
FAT = dict(serifb=7)         # how much an outline is thickened: cut letters are bolder than print
EM = 400                      # units of the output to one em
ROUGH = {'rye', 'brush', 'pen', 'yuji', 'old'}

def flat(font, ch, tol, fat=0):
    g = font.getBestCmap().get(ord(ch))
    if not g: raise SystemExit('no letter ' + ch)
    gs = font.getGlyphSet(); pen = DecomposingRecordingPen(gs); gs[g].draw(pen); k = EM / font['head'].unitsPerEm; rings, r = [], []
    for op, a in pen.value:
        if op == 'moveTo': r = [a[0]]
        elif op == 'lineTo': r.append(a[0])
        elif op == 'qCurveTo':
            q = list(a); p = r[-1]
            if q[-1] is None: q = q[:-1]; q.append(q[0])
            ctl, end = q[:-1], q[-1]
            for i, c in enumerate(ctl):
                e = end if i == len(ctl) - 1 else ((c[0] + ctl[i + 1][0]) / 2, (c[1] + ctl[i + 1][1]) / 2)
                r += [((1 - t) ** 2 * p[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]) for t in [j / 6 for j in range(1, 7)]]; p = e
        elif op == 'curveTo':
            p, (b, c, e) = r[-1], a; r += [tuple((1 - t) ** 3 * p[k_] + 3 * t * (1 - t) ** 2 * b[k_] + 3 * t * t * (1 - t) * c[k_] + t ** 3 * e[k_] for k_ in (0, 1)) for t in [j / 8 for j in range(1, 9)]]
        elif op in ('closePath', 'endPath'):
            if len(r) > 2: rings.append([(x * k, y * k) for x, y in r])
            r = []
    # nonzero winding: rings that run the way of the largest are solid, the others are holes
    P = [Polygon(q) for q in rings]
    if not P: return [], gs[g].width * k
    way = lambda q: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) > 0
    big = way(rings[max(range(len(P)), key=lambda i: P[i].area)]); fix = lambda p: p if p.is_valid else make_valid(p)
    s = unary_union([fix(p) for p, q in zip(P, rings) if way(q) == big]); h = [fix(p) for p, q in zip(P, rings) if way(q) != big]
    if h: s = s.difference(unary_union(h))
    s = (s.buffer(fat, join_style=2, mitre_limit=2) if fat else s).simplify(tol); out = []
    for p in getattr(s, 'geoms', [s]):
        if p.geom_type != 'Polygon' or p.area < 12: continue
        ring = lambda c, ccw: [v for q in (lambda L: L if (sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(L, L[1:] + L[:1])) > 0) == ccw else L[::-1])(list(c.coords)[:-1]) for v in (round(q[0]), round(q[1]))]
        out.append([ring(p.exterior, True), *[ring(i, False) for i in p.interiors if Polygon(i).area > 10]])
    return out, gs[g].width * k

if __name__ == '__main__':
    need = json.load(sys.stdin); out = {}
    for f, chars in need.items():
        font = TTFont('%s/%s.ttf' % (sys.argv[1], FONT[f])); out[f] = {}
        for c in chars: s, w = flat(font, c, (5 if f == 'rye' else 3.2) if f in ROUGH else 2.2, FAT.get(f, 0)); out[f][c] = [round(w), s]
    print(json.dumps(out, ensure_ascii=False, separators=(',', ':')))

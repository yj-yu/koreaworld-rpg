# Puts every tile onto one sheet and every shape into one file, for public/markets/dongmyo/:  python3 pack.py DRY OUT
#   DRY: public/markets/sheets (dry goods of the shared kit, by the thread of 남대문): the cells used here are copied into this sheet
#   goods.webp  2048 x 2048     goods.bin  position int16 x 3 (1/8000 m), normal int8 x 3, uv uint16 x 2, then uint16 triangles     goods.js  the table
import sys, os, re, glob, json, base64, numpy as np
from PIL import Image
import swatches
KIT = os.environ.get('KIT', '/tmp/kit'); DRY, OUT = sys.argv[1:3]; N = 2048; GAP = 3
SMALL = dict(sneakers=.7, loafers=.65, blacks=.65, boots=.65, A=.8, B=.76, shelfA=.86, shelfB=.86, shelfC=.78, g0=.8, g1=.8, g2=.8, g3=.8, g4=.8, g5=.75, bookstacks=.86, bookpile=.85, gramophone=.8, tv=.75, guitar=.8, smallchest=.75, pendulum=.8, bluevase=.7, moonjar=.7, celadon=.75, onggi=.75, turntable=.9, wallclock=.9, framed=.9, typewriter=.85, sewing=.8, radio=1, lantern=.85, helmet=.7, canteen=.75, bookbox=.9, ox=.85, tray=.6, millstone=.75, suitcase=.9, chest=.75, records=.8, laptop=.8, stool=.5, chair=.65, crate=.7, carton=.6, fan=.75, wallfan=.7)
tiles, shapes = {}, {}
for f in sorted(glob.glob(KIT + '/tiles/*.npz')):
    n = os.path.basename(f)[:-4]; im = Image.open(f[:-4] + '.png').convert('RGBA'); k = SMALL.get(n, 1); tiles[n] = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS) if k != 1 else im; q = np.load(f); shapes[n] = {k: q[k] for k in q.files}; shapes[n]['tile'] = n
# ---- the shared dry goods
def table(f): t = open(f).read(); return {m[1]: dict(at=int(m[2]), w=float(m[3]), d=float(m[4]), up=float(m[5]), view=m[6], h=np.frombuffer(base64.b64decode(m[7]), 'uint8').reshape(13, 17)) for m in re.finditer(r"(\w+): \{ at: (\d+), w: ([\d.]+), d: ([\d.]+), up: ([\d.]+), view: '(\w+)', h: '([^']+)'", t)}
T = {f: (table(f'{DRY}/{f}.js'), Image.open(f'{DRY}/{f}.webp').convert('RGBA')) for f in ('dry', 'dry2')}
def dry(name, src, part=(0, 0, 1, 1), as_=None, nx=12, ny=8):
    f = next(k for k in T if src in T[k][0]); c = T[f][0][src]; a, b, a1, b1 = part; X, Y = c['at'] % 4 * 256, c['at'] // 4 * 192; box = [round(v) for v in (X + a * 256, Y + b * 192, X + a1 * 256, Y + b1 * 192)]; im = T[f][1].crop(box); tiles[name] = im; W, D = c['w'] * (a1 - a), c['d'] * (b1 - b); pos, uv = [], []
    up = lambda u, v: float(np.asarray(Image.fromarray(c['h']).resize((65, 49), Image.BILINEAR))[min(48, int(v * 48)), min(64, int(u * 64))]) / 255 * c['up']; Z = np.array([[up(a + (a1 - a) * i / nx, b + (b1 - b) * (1 - j / ny)) for j in range(ny + 1)] for i in range(nx + 1)]); Z -= Z.min(); gx, gy = np.gradient(Z, W / nx, axis=0) * .5, np.gradient(Z, D / ny, axis=1) * .5; nor = np.stack([-gx, -gy, np.ones_like(gx)], -1); nor /= np.linalg.norm(nor, axis=2)[..., None]
    pos = np.array([[((i / nx - .5) * W, (j / ny - .5) * D, Z[i, j]) for j in range(ny + 1)] for i in range(nx + 1)]).reshape(-1, 3); nor = nor.reshape(-1, 3)
    if c['view'] == 'front': pos = np.stack([pos[:, 0], -pos[:, 2], pos[:, 1] + D / 2], 1); nor = np.stack([nor[:, 0], -nor[:, 2], nor[:, 1]], 1)
    idx = [v for i in range(nx) for j in range(ny) for k in [i * (ny + 1) + j] for v in (k, k + ny + 1, k + ny + 2, k, k + ny + 2, k + 1)]; shapes[name] = dict(pos=pos, nor=nor, uv=np.array([(i / nx, j / ny) for i in range(nx + 1) for j in range(ny + 1)]), idx=np.array(idx), tile=name)
for n, s in dict(sleeves='sleeves', coats='coats', shoesT='shoesT', hatsT='hatsT', bagsT='bagsT', hatwall='hats', bagwall='bags', packs='packs', shoewall='shoes', glassesT='glassesT', cameras='cameras').items(): dry(n, s)
for i, n in enumerate(('shirt', 'coat', 'dress')): dry(n, 'pClothes', (i / 3, 0, (i + 1) / 3, 1), nx=5, ny=7)
dry('plaidshirt', 'pPrints', (0, 0, 1 / 3, .75), nx=5, ny=6)
for i, n in enumerate(('handbag', 'pack')): dry(n, 'pBags', (i / 3, 0, (i + 1) / 3, 1), nx=4, ny=5)
flat = swatches.all_(); tiles.update({k: v.convert('RGBA') for k, v in flat.items()})
# ---- the sheet: tallest first, in shelves; a narrow leftover to the right of a shelf takes smaller tiles on top of each other
order = sorted(tiles, key=lambda k: (-max(tiles[k].size), -tiles[k].height)); free = [(0, 0, N, N)]; at = {}
for k in order:
    w, h = tiles[k].width + GAP, tiles[k].height + GAP; best = min((f for f in free if f[2] >= w and f[3] >= h), key=lambda f: (min(f[2] - w, f[3] - h), max(f[2] - w, f[3] - h)), default=None)
    if not best: raise SystemExit(f'{sum(t.width * t.height for t in tiles.values()) / N / N:.2f} of the sheet; no room for {k} {w}x{h}, placed {len(at)} of {len(order)}')
    x, y = best[0], best[1]; at[k] = (x, y); new = []
    for a, b, c, d in free: # free rectangles that overlap one another (maximal rectangles)
        if x >= a + c or x + w <= a or y >= b + d or y + h <= b: new.append((a, b, c, d)); continue
        if x > a: new.append((a, b, x - a, d))
        if x + w < a + c: new.append((x + w, b, a + c - x - w, d))
        if y > b: new.append((a, b, c, y - b))
        if y + h < b + d: new.append((a, y + h, c, b + d - y - h))
    free = [f for i, f in enumerate(new) if not any(j != i and g[0] <= f[0] and g[1] <= f[1] and g[0] + g[2] >= f[0] + f[2] and g[1] + g[3] >= f[1] + f[3] and (g != f or j < i) for j, g in enumerate(new))]
sheet = Image.new('RGBA', (N, N), (120, 116, 110, 255)); used = 0
for k, (x, y) in at.items():
    im = np.asarray(tiles[k]); im = np.pad(im, ((0, GAP), (0, GAP), (0, 0)), mode='edge'); sheet.paste(Image.fromarray(im), (x, y)); used += im.shape[0] * im.shape[1]
os.makedirs(OUT, exist_ok=True); sheet.save(f'{OUT}/goods.webp', quality=84, method=6, exact=True, alpha_quality=80)
P, Nn, U, I, table_, v0 = [], [], [], [], {}, 0
for n, s in shapes.items():
    x, y = at[s['tile']]; w, h = tiles[s['tile']].size; p = s['pos']; q = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1); m = np.stack([s['nor'][:, 0], s['nor'][:, 2], -s['nor'][:, 1]], 1); e = .6
    uv = np.stack([(x + e + s['uv'][:, 0].clip(0, 1) * (w - 2 * e)) / N, (y + e + (1 - s['uv'][:, 1].clip(0, 1)) * (h - 2 * e)) / N], 1); table_[n] = [v0, len(q), sum(map(len, I)), len(s['idx']), *[round(float(np.ptp(q[:, a])), 3) for a in range(3)]]; v0 += len(q); P.append((q * 8000).round().clip(-32767, 32767)); Nn.append((m * 127).round()); U.append((uv * 65535).round()); I.append(s['idx'])
P, Nn, U, I = np.concatenate(P).astype('<i2'), np.concatenate(Nn).astype('i1'), np.concatenate(U).astype('<u2'), np.concatenate(I).astype('<u2'); open(f'{OUT}/goods.bin', 'wb').write(U.tobytes() + P.tobytes() + I.tobytes() + Nn.tobytes())
cells = {k: [*at[k], *tiles[k].size] for k in flat}
open(f'{OUT}/goods.js', 'w').write('// Made by scripts/blender/dongmyo/pack.py: where each shape lies in goods.bin [first point, points, first index, indices, width, height, depth] and each flat picture on goods.webp [x, y, w, h].\n' + f'export const SIZE = {N}, POINTS = {len(P)}, INDICES = {len(I)};\nexport const SHAPE = ' + json.dumps(table_, separators=(',', ':')) + ';\nexport const FLAT = ' + json.dumps(cells, separators=(',', ':')) + ';\n')
print(len(tiles), 'tiles', round(used / N / N, 2), 'of the sheet', len(P), 'points', len(I) // 3, 'triangles', [os.path.getsize(f'{OUT}/goods.{e}') for e in ('webp', 'bin', 'js')])

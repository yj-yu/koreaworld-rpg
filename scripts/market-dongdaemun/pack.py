"""Puts the rendered tiles on three sheets, one for each part of the market: public/markets/dongdaemun/PART.webp and dongdaemun-sheet.js (places, sizes, heights).
Run: python pack.py TILES SIGNS STREET OUT_DIR   (STREET: pictures of street-signs.mjs and fabric-signs.mjs)"""
import sys, os, base64, random, math, glob, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont
from goods import TILES
from labels import face
G, S, R, OUT = sys.argv[1:5]
rng = np.random.default_rng(7)
def lane():
    """painted blocks laid on the slant, white here and coloured in the game"""
    im = Image.new('RGB', (384, 384), '#e9efe9'); d = ImageDraw.Draw(im)
    for k in range(-384, 800, 48): d.line([(k, 0), (k + 384, 384)], fill='#c2cdc6', width=3); d.line([(k, 384), (k + 384, 0)], fill='#c2cdc6', width=3)
    a = np.asarray(im, float); n = np.asarray(Image.fromarray((rng.random((24, 24)) * 255).astype('uint8')).resize((384, 384), Image.BICUBIC), float)[..., None] / 255; f = rng.random((384, 384, 1)); return Image.fromarray(np.clip(a * (.84 + .16 * n) * (.94 + .1 * f), 0, 255).astype('uint8')).resize((192, 192), Image.LANCZOS)
def floor():
    """ground stone chips, polished, 1.2 m with a brass joint"""
    im = Image.new('RGB', (768, 768), '#c9c2b2'); d = ImageDraw.Draw(im); r = random.Random(3)
    for _ in range(9000):
        x, y, s = r.random() * 768, r.random() * 768, r.uniform(2, 8); d.polygon([(x + s * math.cos(t + r.random()) * r.uniform(.5, 1), y + s * math.sin(t + r.random()) * r.uniform(.5, 1)) for t in (0, 1.2, 2.4, 3.7, 5)], fill=r.choice(['#a89f8d', '#e3ddcf', '#8f8573', '#d6cfc0', '#b7a98f', '#efeade', '#7d766a']))
    d.rectangle([0, 0, 767, 767], outline='#8d8260', width=4); return im.resize((192, 192), Image.LANCZOS)
def digits():
    """numbers for the plates of the stalls, navy on white, then 층, 지하 and the arrow"""
    im = Image.new('RGB', (384, 48), '#f4f2ea'); d = ImageDraw.Draw(im); f = face('GothicA1_800', 38)
    for i, t in enumerate('0123456789'): b = d.textbbox((0, 0), t, font=f); d.text((i * 28 + 14 - (b[0] + b[2]) / 2, 24 - (b[1] + b[3]) / 2), t, font=f, fill='#243c66')
    for x, w, t in ((280, 40, '층'), (320, 64, '지하')): f2 = face('GothicA1_800', 32); b = d.textbbox((0, 0), t, font=f2); d.text((x + w / 2 - (b[0] + b[2]) / 2, 24 - (b[1] + b[3]) / 2), t, font=f2, fill='#243c66')
    return im
MADE = {'lane': (lane, 1.2, 1.2), 'floor': (floor, 1.2, 1.2), 'digits': (digits, 1.6, .2)}
sign = lambda part, n: [f'sign-{part}-{i}' for i in range(n)]
PARTS = {
 'toys': (2048, dict(shelf=512, pens=512, hang=384, cards=384, packs=384, boxes=384, mixed=384, balls=384, cartons=384, plush=384, bags=384, capsule=128, box1=128, awn0=192, awn1=192, awn2=192, awn3=192, awn4=192, shutter=192, tarp=192, lane=192), sign('banner', 1)),
 'cloth': (2048, dict(bolts=512, rolls=384, drapes=384, swatch=384, tubes=384, beads=384, strings=320, charms=320, yarn=320, ribbon=320, beds=384, cartons=320, box1=128, awn3=192, awn4=192, shutter=192, tarp=192, floor=192, digits=384), []),
 'shoes': (2048, dict(shoes=512, shoebox=384, front=512, cartons=256, box1=128, awn0=192, awn4=192, awn5=192, shutter=192, tarp=192), []),
}
PAD = 4
STREET = {p: json.load(open(f'{R}/{f}.json')) for p, f in (('toys', 'street'), ('cloth', 'cloth'), ('shoes', 'shoes'))}
# pixels a metre: the wide letters on the walls of the arcade are 7 m up, so half is enough
PX = lambda part, n: 104 if part == 'toys' else 48 if n.startswith('name') or n in ('mg', 'sinbal', 'valance') else 132 if n.startswith('in') else 88
def outline(a):
    """corners of what stands free, in shares from the upper left: every piece walked round once, then thinned to the points that matter"""
    h, w = a.shape; m = np.zeros((h + 2, w + 2), bool); m[1:-1, 1:-1] = a > 140; seen = np.zeros_like(m); out = []
    for y in range(1, h + 1):
        for x in range(1, w + 1):
            if not m[y, x] or m[y, x - 1] or m[y - 1, x] or seen[y, x]: continue
            edge, p, d = [], (x, y), 0 # along the cracks between the pixels, the piece on the right
            V = [(1, 0), (0, 1), (-1, 0), (0, -1)]; solid = lambda q, e: m[q[1] + (0 if e in (0, 1) else -1), q[0] + (0 if e in (0, 3) else -1)]
            while True:
                if d == 3: seen[p[1] - 1, p[0]] = True
                p = (p[0] + V[d][0], p[1] + V[d][1]); edge.append(p)
                L, F = solid(p, (d + 3) % 4), solid(p, d); d = (d + 3) % 4 if L else d if F else (d + 1) % 4
                if p == (x, y): break
            area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(edge, edge[1:] + edge[:1])) / 2 # holes come out negative; ys = [q[1] for q in edge]
            for q in edge: seen[min(q[1], h), min(q[0], w)] = True
            if area < 60: continue
            def thin(L):
                if len(L) < 3: return L
                (ax, ay), (bx, by) = L[0], L[-1]; l = math.hypot(bx - ax, by - ay) or 1e-6; D = [abs((bx - ax) * (ay - q[1]) - (ax - q[0]) * (by - ay)) / l if l > .01 else math.hypot(q[0] - ax, q[1] - ay) for q in L]; i = max(range(len(L)), key=D.__getitem__)
                return thin(L[:i + 1])[:-1] + thin(L[i:]) if D[i] > 1.1 else [L[0], L[-1]]
            far = max(range(len(edge)), key=lambda i: (edge[i][0] - x) ** 2 + (edge[i][1] - y) ** 2); P = thin([(x, y)] + edge[:far + 1])[:-1] + thin(edge[far:])[:-1]; out.append([round(v, 4) for q in P for v in ((q[0] - 1) / w, (q[1] - 1) / h)])
    return out
def grade(im, k): return ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.86)).enhance(k)
js = {}
for part, (W, goods, signs) in PARTS.items():
    L = []
    for n, w in goods.items():
        if n in MADE: im = MADE[n][0](); size = MADE[n][1:]
        else: im = Image.open(f'{G}/{n}.png').convert('RGB'); size = TILES[n][1:3]; im = grade(im, 1 if n.startswith('awn') else .96)
        L.append((n, im.resize((w, round(w * im.height / im.width / 4) * 4), Image.LANCZOS) if im.width != w else im, size))
    for n in signs: im = grade(Image.open(f'{S}/{n}.png').convert('RGB'), 1); L.append((n[5:], im.resize((1024, 256) if 'banner' in n else (512, 128), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2)), (3.6, .9)))
    CUT = {}
    for n, v in STREET.get(part, {}).items():
        im = Image.open(f'{R}/{n}.png').convert('RGBA').resize(tuple(-(-round(v[k] * PX(part, n)) // 4) * 4 for k in 'wh'), Image.LANCZOS); a = np.asarray(im)[..., 3]; flat = Image.new('RGB', im.size, v['bg'] or '#34333a'); flat.paste(im, (0, 0), im)
        L.append((n, grade(flat, 1).filter(ImageFilter.UnsharpMask(1, 60, 2)), (v['w'], v['h']))); CUT[n] = v['bg'] or outline(a)
    # highest first, each into the lowest gap that takes it (skyline)
    def lay(order):
        sky = [0] * (W // 4); put = []
        for n, im, size in order:
            w, h = -(-(im.width + 2 * PAD) // 4), -(-(im.height + 2 * PAD) // 4); y, x = min((max(sky[i:i + w]), i) for i in range(0, len(sky) - w + 1)); sky[x:x + w] = [y + h] * w; put.append((n, im, size, x * 4 + PAD, y * 4 + PAD))
        return max(sky), put, sky
    # the best of many orders: tall first, shuffled a little
    L.sort(key=lambda t: (-t[1].height, -t[1].width)); best = lay(L); dice = random.Random(5)
    for k in range(400): o = sorted(L, key=lambda t: -(t[1].height ** 1.0) * (1 + dice.random() * (.2 + k % 5 * .3))); t = lay(o); best = min(best, t, key=lambda v: v[0])
    _, put, sky = best
    H = -(-max(sky) * 4 // 128) * 128; sheet = Image.new('RGB', (W, H), '#8a857b'); cells = {}
    for n, im, size, x, y in put:
        e = np.pad(np.asarray(im), ((PAD, PAD), (PAD, PAD), (0, 0)), 'edge'); sheet.paste(Image.fromarray(e), (x - PAD, y - PAD)); c = [x, y, im.width, im.height, *size]; f = f'{G}/{n}.npy'
        if os.path.exists(f): a = np.load(f); up = float(a.max()); c += [a.shape[1], a.shape[0], round(up, 3), base64.b64encode(np.clip(a / up * 255, 0, 255).round().astype('uint8').tobytes()).decode()]
        if n in CUT: c.append(CUT[n])
        if size == (3.6, .9): p = np.median(np.asarray(im)[2:-2, -10:-3].reshape(-1, 3), 0); c.append('#%02x%02x%02x' % tuple(int(v) for v in p)) # colour of its ground, for the wall behind
        cells[n] = c
    os.makedirs(f'{OUT}/dongdaemun', exist_ok=True); sheet.save(f'{OUT}/dongdaemun/{part}.webp', quality=84, method=6); js[part] = (W, H, cells); print(part, W, H, os.path.getsize(f'{OUT}/dongdaemun/{part}.webp'), f'{sum(i.width * i.height for _, i, *_ in L) / W / H:.2f}')
q = lambda v: "'" + v + "'" if isinstance(v, str) else repr(v)
with open(f'{OUT}/dongdaemun-sheet.js', 'w') as f:
    f.write('// Written by scripts/market-dongdaemun/pack.py. name: [x, y, width, height in pixels from the top left, metres across, metres up, then for things seen from above: columns, rows, highest point, heights]\nexport const SHEETS = {\n')
    for p, (w, h, c) in js.items(): f.write(f'  {p}: {{ w: {w}, h: {h}, cells: {{\n' + ''.join(f"    '{n}': [{', '.join(map(q, v))}],\n" for n, v in c.items()) + '  } },\n')
    f.write('};\n')

# Puts pictures of goods on a sheet of the markets: public/markets/sheets/NAME.webp and NAME.js (format: public/markets/kit/sheets.js).
#   python3 scripts/markets/pack-sheet.py NAME FOLDER piece piece ...     needs Pillow and numpy
#   NAME FOLDER + piece ...   puts them behind those that the sheet already holds (one of the same name is replaced)
# FOLDER holds for each piece PIECE.png (any size, 4 : 3) and, for goods seen from above, PIECE.json: 13 rows of 17 heights in metres from the
# far edge. PIECE:w,d gives another size than .5 x .375 m; PIECE:w,h,front is a picture seen from the front (its clear parts stay clear).
import base64, json, os, sys
import numpy as np
from PIL import Image, ImageEnhance
name, folder, *pieces = sys.argv[1:]
root = os.path.join(os.path.dirname(__file__), '../../public/markets/sheets'); os.makedirs(root, exist_ok=True); old = {}
if pieces[0] == '+': pieces.pop(0); old = dict((json.loads('{' + l.strip().rstrip(',') + '}').popitem()) for l in open(os.path.join(root, name + '.js')) if l.startswith('  "'))
assert len(set(old) | {p.partition(':')[0] for p in pieces}) <= 20, 'a sheet holds 20 pieces'
sheet = Image.new('RGBA', (1024, 1024), (128, 128, 128, 255)); sheet.paste((255, 255, 255, 255), (0, 960, 64, 1024)); rows = []
if old: sheet = Image.open(os.path.join(root, name + '.webp')).convert('RGBA'); rows = [(p, r) for p, r in old.items() if p not in {q.partition(':')[0] for q in pieces}]
free = [i for i in range(20) if i not in [r['at'] for _, r in rows]]
for i, p in zip([old[q.partition(':')[0]]['at'] if q.partition(':')[0] in old else None for q in pieces], pieces):
    i = free.pop(0) if i is None else i
    p, _, more = p.partition(':'); size = more.split(',') if more else []; front = 'front' in size; w, d = (float(size[0]), float(size[1])) if size else (.5, .375)
    im = Image.open(os.path.join(folder, p + '.png')).convert('RGBA'); im = im.resize((256, 192), Image.LANCZOS)
    if not front: im.putalpha(255); im = ImageEnhance.Color(im).enhance(1.12); im.putalpha(255)
    sheet.paste(im, (i % 4 * 256, i // 4 * 192)); row = dict(at=i, w=w, d=d, view='front' if front else 'top'); f = os.path.join(folder, p + '.json')
    if not front and os.path.exists(f):
        h = np.array(json.load(open(f))); assert h.shape == (13, 17), p + ' heights'
        # the picture already shows the pieces: the relief gives the shape of the heap, spikes would only pull the picture apart
        for _ in range(2): q = np.pad(h, 1, 'edge'); h = sum(q[1 + a:14 + a, 1 + b:18 + b] * (2 - abs(a)) * (2 - abs(b)) for a in (-1, 0, 1) for b in (-1, 0, 1)) / 16
        h -= h.min() * .8; h *= min(1, .12 / h.max()); up = round(float(h.max()), 3)
        row.update(up=up, h=base64.b64encode(np.round(h / up * 255).astype('uint8').tobytes()).decode())
    rows.append((p, row))
sheet.save(os.path.join(root, name + '.webp'), quality=88, method=6, exact=True)
open(os.path.join(root, name + '.js'), 'w').write('// Written by scripts/markets/pack-sheet.py. Where each piece lies on ' + name + '.webp, its size in metres and its heights.\nexport default {\n' + ''.join(f'  {json.dumps(p)}: {json.dumps(r)},\n' for p, r in rows) + '};\n')
print(name, len(rows), 'pieces', os.path.getsize(os.path.join(root, name + '.webp')), 'bytes')

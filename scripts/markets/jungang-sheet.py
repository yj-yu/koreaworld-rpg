# Packs the renders of jungang-goods.py into the picture sheet of the market kit: 1024 x 1024, 4 x 5 cells of 256 x 192, a strip of plain material below.
#   python3 scripts/markets/jungang-sheet.py RENDERS      (pip install pillow numpy)
import base64, json, os, sys
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/markets/sheets')
TOP = ['chicken', 'giblets', 'feet', 'trotters', 'dryfish', 'flatfish', 'gopchang', 'corn', 'chestnuts', 'beans', 'rice', 'yams', 'greens', 'twist']; FRONT = {'ceramics': (1.6, 1.2), 'glass': (1.6, 1.2), 'craft': (1.6, 1.2), 'tank': (1.2, .9)}
sheet = Image.new('RGB', (1024, 1024), (128, 128, 126)); out = {}
for at, n in enumerate(TOP + list(FRONT)):
    im = Image.open(f'{src}/{n}.png').convert('RGB').resize((256, 192), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2)); sheet.paste(im, (at % 4 * 256, at // 4 * 192))
    if n in FRONT: w, d = FRONT[n]; out[n] = dict(at=at, w=w, d=d, up=0, view='front'); continue
    h = np.array(json.load(open(f'{src}/{n}.json'))); up = float(max(h.max(), .004)); out[n] = dict(at=at, w=.5, d=.375, up=round(up, 3), view='top', h=base64.b64encode(np.round(h / up * 255).astype('uint8').tobytes()).decode())
g = np.random.default_rng(4).normal(0, 5, (64, 1024, 1)); sheet.paste(Image.fromarray(np.clip(np.array([188, 190, 190]) + g, 0, 255).astype('uint8')), (0, 960))
sheet.paste((255, 255, 255), (0, 960, 64, 1024))  # plain boxes take their colour from here
sheet.save(f'{here}/jungang.webp', quality=86, method=6)
q = lambda v: "'%s'" % v if isinstance(v, str) else ('%g' % v)
open(f'{here}/jungang.js', 'w').write('// Goods of Seoul Jungang market: chicken, offal, trotters, half dried fish, corn, rice cakes; workshop shelves and a fish tank seen from the front.\n// Made with Blender by scripts/markets/jungang-goods.py and jungang-sheet.py. No photograph is in them.\nexport default {\n' + ''.join('  %s: { %s },\n' % (n, ', '.join(f'{k}: {q(v)}' for k, v in c.items())) for n, c in out.items()) + '};\n')

"""Puts the goods Tongin sells on two sheets of its own, taken from the sheets of the markets, so that only those pictures lie in memory.
python3 pick.py SHEETS_DIR...   writes public/markets/sheets/tongin1 and tongin2 (.webp, .js); format: public/markets/kit/sheets.js"""
import json, os, re, subprocess, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/markets/sheets')
WANT = """raw: spinach lettuce cabbage cucumber carrot onion potato greenchilli radish scallion apple tangerine
dried: anchovy laver pollack drychilli bean
seafood: mackerel
dry: shoes dresses sleeves2
dry2: shoesT socksT giftsT
cooked: tteokbokki kimbap dumpling smalljeon bindae trotters
sides: kimchi glass-noodle namul-spinach egg-roll ricecake-rolls ricecake-half beef pork
backs: quilts wares"""
def table(f):
    js = "import('file://" + os.path.abspath(f) + "').then(m => console.log(JSON.stringify(m.default)))"; return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout)
found = {}
for d in sys.argv[1:]:
    for f in os.listdir(d):
        if f.endswith('.webp') and not f.startswith('tongin'): t = table(os.path.join(d, f[:-5] + '.js')); found[f[:-5]] = (Image.open(os.path.join(d, f)).convert('RGBA'), t)
cells = []
for line in WANT.split('\n'):
    s, names = line.split(': ')
    for n in names.split():
        if s in found and n in found[s][1]: im, t = found[s]; c = t[n]; a = c['at']; cells.append((n, im.crop((a % 4 * 256, a // 4 * 192, a % 4 * 256 + 256, a // 4 * 192 + 192)), c, s))
        else: print('missing', s, n)
assert len(cells) <= 40
for k in (0, 1):
    sheet = Image.new('RGBA', (1024, 1024), (128, 128, 128, 255)); sheet.paste((255, 255, 255, 255), (0, 960, 64, 1024)); rows = []
    for i, (n, im, c, s) in enumerate(cells[k * 20:k * 20 + 20]): sheet.paste(im, (i % 4 * 256, i // 4 * 192)); rows.append(f'  {json.dumps(n)}: {json.dumps({**c, "at": i})},          // {s}\n')
    sheet.save(f'{ROOT}/tongin{k + 1}.webp', quality=88, method=6, exact=True); open(f'{ROOT}/tongin{k + 1}.js', 'w').write('// Written by scripts/markets/tongin/pick.py: goods of the shared sheets that Tongin Market sells. Behind each piece the sheet it comes from.\nexport default {\n' + ''.join(rows) + '};\n')
print(len(cells), 'pieces')

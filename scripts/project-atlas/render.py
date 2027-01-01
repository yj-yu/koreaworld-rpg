"""Run with python3 scripts/project-atlas/render.py after npm ci and Playwright Chromium setup.
CHROMIUM_PATH chooses another browser.

Render all placed landmark models north to south. The WebP images, labels and
publication counts are regenerated together. No game server is needed.
"""
import base64
from collections import Counter
from hashlib import sha256
import json
import os
import re
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PROJECT = ROOT / 'public/project'


def local_file(route):
    url = urlsplit(route.request.url)
    if url.netloc != 'atlas.invalid':
        return route.abort()
    path = url.path.lstrip('/')
    if path in ('render.html', 'procedural.mjs'):
        base = HERE
    elif path.startswith('node_modules/three/'):
        base = (ROOT / 'node_modules/three').resolve()
        path = path.removeprefix('node_modules/three/')
    elif path.startswith('src/'):
        base = ROOT
    else:
        # Source imports can be relative to src/ rather than the published site.
        base = ROOT / 'public'
        path = path.removeprefix('public/')
    target = (base / path).resolve()
    if not target.is_relative_to(base) or not target.is_file():
        return route.abort()
    mime = 'text/javascript' if target.suffix in ('.js', '.mjs') else None
    route.fulfill(path=target, content_type=mime)


plans = json.loads(subprocess.check_output(['node', 'scripts/project-atlas/bodies.mjs'], cwd=ROOT))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page()
    page.route('**/*', local_file)
    page.on('pageerror', lambda error: print(error, flush=True))
    page.on('console', lambda msg: print(msg.text, flush=True) if msg.type == 'log' else None)
    page.goto('https://atlas.invalid/render.html')
    page.wait_for_function('window.run !== undefined')
    data = page.evaluate('plans => run(plans)', plans)
    browser.close()

models = data['models']
assert len(models) == len(json.loads((ROOT / 'public/data/landmarks-meta.json').read_text())['meta'])
script = PROJECT / 'atlas.js'
translations = json.loads((ROOT / 'public/i18n/en.json').read_text())
translations.update(json.loads((HERE / 'labels.json').read_text()))
counts = Counter(m['name'] for m in models)
names, english = [], []
for model in models:
    name = model['name']
    label = translations[name]
    if counts[name] > 1:
        district = model['gu']
        name += f' ({district})'
        label += f' ({translations[district]})'
    names.append(name)
    english.append(label)
assert len(set(names)) == len(set(english)) == len(models), 'Ambiguous atlas labels'
encode = lambda values: json.dumps(values, ensure_ascii=False, separators=(',', ':'))
labels = 'english ? ' + encode(english) + ' : ' + encode(names)

updated, count = re.subn(r'const names = .*?;\n', lambda _: 'const names = ' + labels + ';\n', script.read_text())
assert count == 1
updated, count = re.subn(r'const cols = \d+;', f"const cols = {data['cols']};", updated)
assert count == 1
outputs = {script: updated.encode()}
for key, name in [('atlas', 'landmarks-full'), ('thumb', 'landmarks')]:
    assert data[key].startswith('data:image/webp;base64,')
    outputs[PROJECT / 'img' / (name + '.webp')] = base64.b64decode(data[key].split(',')[1])

assert len(data['blocks']) == 25
for i, image in enumerate(data['blocks']):
    assert image.startswith('data:image/webp;base64,')
    outputs[PROJECT / 'img' / f'landmarks-{i}.webp'] = base64.b64decode(image.split(',')[1])

# Version every image with the script. A single insertion shifts later tiles.
version = sha256(b''.join(outputs.values())).hexdigest()[:12]
for page in [PROJECT / 'index.html', PROJECT / 'tour.html']:
    html, count = re.subn(r'(?<= data-atlas-count>)\d+', str(len(models)), page.read_text())
    assert count == 3
    html, count = re.subn(r'atlas\.js\?v=[a-f0-9]+', 'atlas.js?v=' + version, html)
    assert count == 1
    outputs[page] = html.encode()

for path, content in outputs.items():
    path.write_bytes(content)
print(f"Published {len(models)} models, {data['cols']} columns ({version})")

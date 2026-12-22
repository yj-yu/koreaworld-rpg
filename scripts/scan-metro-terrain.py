"""Read the regional DEM through a local, built game. No account or save."""
import base64
import os
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

url = sys.argv[1]
if urlparse(url).hostname not in ('localhost', '127.0.0.1', '::1'):
    raise ValueError('Use a local KO-OP build')
cache = Path(os.environ['METRO_TILE_CACHE'])
cache.mkdir(parents=True, exist_ok=True)
keys = subprocess.check_output(
    ['node', 'scripts/audit-metro-clearance.mjs', '--list-tiles'], text=True).splitlines()
keys = [k for k in keys if not (cache / k).exists()]
keys.sort(key=lambda k: tuple(int(i) // 4 for i in k.split(',')))

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page = browser.new_page()
    page.goto(url.rstrip('/') + '/index.html?touch=0&lowspec=1&lang=ko',
              wait_until='domcontentloaded')
    page.wait_for_function("window.__game && document.getElementById('start').style.display === 'block'",
                           timeout=60000)
    page.click('#start')
    page.evaluate("""async () => {
      const g=window.__game;
      await Promise.all([g.ensureAll(),g.ensureInteract()]);
      await g.teleport(23428,2182);
      await g.settleScene();
    }""")
    missing = []
    for start in range(0, len(keys), 6):
        rows = page.evaluate("""async keys => Promise.all(keys.map(async key=>{
          const kr=window.__game.streamer.korea,[x,z]=key.split(',').map(Number);
          const buffer=await kr.buildTerrain(x,z);
          return [key,kr.demMissed(x,z),btoa(String.fromCharCode(...new Uint8Array(buffer)))];
        }))""", keys[start:start+6])
        for key, miss, payload in rows:
            if miss:
                missing.append(key)
            else:
                (cache / key).write_bytes(base64.b64decode(payload))
    browser.close()
    if missing:
        raise RuntimeError(f'Retry with the same cache for {len(missing)} unavailable DEM tiles')
print('Regional terrain tiles captured', len(keys))

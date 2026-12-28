"""Compare retained client indexes in fresh touch Chromium pages against a Git revision.

Run from repository root: python scripts/journey/profile-mobile.py origin/main
Requires Playwright and its Chromium. No server, GPU, secret or user state needed.
Measures JS and ArrayBuffer backing stores, not total GPU or phone memory.
"""
import io
import json
import mimetypes
import statistics
import subprocess
import sys
import tarfile
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


def baseline(ref):
    raw = subprocess.check_output([
        'git', 'archive', '--format=tar', ref, 'public/journey', 'public/i18n/en.json',
        'public/i18n/i18n.js', 'src/map-base.js', 'public/app-ext/korea-stream.js'
    ])
    with tarfile.open(fileobj=io.BytesIO(raw)) as archive:
        return {entry.name: archive.extractfile(entry).read() for entry in archive if entry.isfile()}


def serve(route, files):
    path = urlsplit(route.request.url).path.lstrip('/')
    if not path:
        return route.fulfill(body='<html lang="ko"><meta charset="utf-8"><body></body></html>', content_type='text/html')
    if path == 'src/streamer.js':
        # The index builder never creates a canvas or renders terrain.
        return route.fulfill(body='export function mkCv(){};export function getCachedT(){}', content_type='text/javascript')
    if '..' in path or not path.startswith(('public/', 'src/')):
        return route.abort()
    content = files.get(path)
    if content is None:
        content = Path(path).read_bytes()
    mime = 'text/javascript' if path.endswith('.js') else mimetypes.guess_type(path)[0]
    route.fulfill(body=content, content_type=mime)


SOURCES = """async () => {
  const get = p => fetch('/public/' + p).then(r => r.json());
  const [manifest, atlas, links] = await Promise.all([
    get('chunks/manifest.json'), get('data/korea-atlas.json'), get('data/road-links.json')
  ]);
  window.roads = [manifest.mapRoads, atlas.roads, links.roads];
  window.catalogue = ['mTiles','lcTiles','sgTiles','rTiles','xwTiles','psTiles'].map(k => atlas[k]);
  const {lat,lon,kx,kz} = manifest.origin;
  window.project = (a,b) => [(b-lon)*kx,(lat-a)*kz];
}"""

INDEX = """async packed => {
  const {makeMiniBase} = await import('/src/map-base.js');
  const base = makeMiniBase({}, {}, () => null, () => false, () => {});
  window.base = base;
  roads.forEach((ways,i) => base.index(ways,i));
  if (packed) {
    const {catalogueLayers} = await import('/public/app-ext/catalogue-layers.js');
    window.layers = catalogueLayers(catalogue);
  } else {
    window.layers = catalogue.map(pairs => {
      const keys = new Set();
      for (let i = 0; i < (pairs?.length || 0); i += 2) keys.add(pairs[i] + '_' + pairs[i+1]);
      return keys;
    });
  }
}"""

JOURNEY = """async () => {
  const names = ['city-core','city-data','food-data','photo-core','photo-data','rail-data','rail-core',
                 'view-core','view-data','view-top','market-core','market-data','scenic-core'];
  const api = Object.assign({}, ...await Promise.all(names.map(n=>import('/public/journey/'+n+'.js'))));
  const c = api.createCityCore(api.CITY_DATA,project,{},api.FOOD_DATA);
  const p = api.createPhotoCore(api.PHOTO_DATA,project,{});
  const v = api.createViewCore(api.VIEW_DATA,project,{},api.VIEW_TOP);
  window.journey = [c,p,v,api.createRailCore(api.RAIL_DATA,project,{}),
     api.createMarketCore(api.MARKET_DATA,project),api.scenicSpots(api.CITY_DATA.cities,project,{
       projected:c.cities, skipCities:api.PHOTO_DATA.cities.map(t=>t.id), avoid:[...p.spots,...v.views]
     })];
}"""


def measure(browser, files):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page.on('pageerror', lambda e: print(str(e)))
    page.route('**/*', lambda route: serve(route, files))
    page.goto('http://local.test/')
    dev = page.context.new_cdp_session(page)

    def heap():
        dev.send('HeapProfiler.collectGarbage')
        m = dev.send('Runtime.getHeapUsage')
        return m['usedSize'] + m['backingStorageSize']

    page.evaluate(SOURCES)
    start = heap()
    page.evaluate(INDEX, not files or b'catalogueLayers' in files['public/app-ext/korea-stream.js'])
    maps = heap()
    page.evaluate(JOURNEY)
    korean = heap()
    page.evaluate("window.__i18nDict = fetch('/public/i18n/en.json'); void 0")
    page.add_script_tag(content=files.get('public/i18n/i18n.js', Path('public/i18n/i18n.js').read_bytes()).decode('utf8'))
    page.evaluate('window.__i18n.enable()')
    english = heap()
    page.close()
    return {'map': maps-start, 'journey': korean-maps, 'combinedKo': korean-start, 'combinedEn': english-start}


if __name__ == '__main__':
    old = baseline(sys.argv[1] if len(sys.argv) > 1 else 'origin/main')
    with sync_playwright() as client:
        browser = client.chromium.launch()
        for label, inputs in [('base', old), ('working', {})]:
            runs = [measure(browser, inputs) for _ in range(3)]
            print(label, json.dumps({k: statistics.median(t[k] for t in runs) for k in runs[0]}), flush=True)
        browser.close()

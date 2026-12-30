// Run after npm run build. A visitor who returns right after a deploy must not mix cached and new files, and a page
// that did end up on an old build reloads once.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runInNewContext } from 'node:vm';
import { once } from 'node:events';
import { Worker } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { parseSync } from 'vite';
import { publicScriptsIn } from './helpers/public-scripts.mjs';
import { publicVersions, versionHtml } from '../scripts/vite-public-modules.mjs';
import { keyOf } from '../scripts/content-keys.mjs';
import { tileKeys, unpackChunkIndex } from '../src/chunk-format.js';

const html = fs.readFileSync('dist/index.html', 'utf8');
const map = JSON.parse(/<script type="importmap" data-build="[\w-]{6,12}">(.*?)<\/script>/.exec(html)[1]).imports;
assert.ok(html.indexOf('importmap') < html.search(/rel="modulepreload"|type="module"|import\(/), 'the map comes before any module');

// Every module outside the bundle has a content key.
const keyed = new Map(Object.entries(map).map(([from, to]) => [from.slice(2), to.slice(2)]));
for (const [file, to] of keyed) assert.match(to.slice(file.length), /^\?[\w-]{6}$/, file);
let modules = 0, named = 0, sent = 0;
for (const file of publicScriptsIn('dist').map(f => f.replaceAll('\\', '/'))) {
  if (/(?:^|\/)vendor\/|^(?:contribute|project)\/|^sw\.js$/.test(file)) continue;
  assert.ok(keyed.has(file), file + ' is loaded without a content key');
  modules++;
  // Workers do not read the map. Each address they get in their code must equal the one in the map.
  const text = fs.readFileSync('dist/' + file, 'utf8'), key = keyed.get(file).slice(-6);
  // public/sw.js keeps a module only when its last line or its bytes confirm the key.
  assert.ok(text.endsWith('\n//' + key) || keyOf(text) === key, file + ' does not confirm its key');
  // Tables, pictures and style sheets a module names: the key of the bytes that are published.
  for (const [, , ref] of text.matchAll(/new URL\(\s*(["'`])([\w./-]+\.(?:css|json|bin|webp)\?[\w-]+)\1\s*,\s*import\.meta\.url/g)) {
    const { pathname, search } = new URL(ref, 'http://x/' + file); named++;
    assert.equal(search, '?' + keyOf(fs.readFileSync('dist' + pathname)), file + ' -> ' + ref);
  }
  const keep = [...text.matchAll(/new URL\(\s*(["'`])([\w./-]+\.js(?:\?[\w-]+)?)\1\s*,\s*import\.meta\.url/g)]
    .filter(m => !/import\s*\(\s*$/.test(text.slice(0, m.index))).map(m => m[2]);
  const refs = parseSync(file, text).module.staticImports.map(i => i.moduleRequest.value).filter(v => v.includes('?'));
  // A module that sends itself to the shared helper worker is loaded there with its imports.
  if (/import\.meta\.url,\s*["'`]\w+["'`],\s*\[/.test(text)) {
    sent++;
    for (const i of parseSync(file, text).module.staticImports) assert.match(i.moduleRequest.value, /\?[\w-]{6}$/, file + ' sends ' + i.moduleRequest.value + ' to the helper worker without a key');
  }
  for (const ref of [...keep, ...refs]) {
    const { pathname, search } = new URL(ref, 'http://x/' + file);
    assert.equal(pathname.slice(1) + search, keyed.get(pathname.slice(1)), file + ' -> ' + ref);
  }
}
assert.ok(modules > 600 && named > 20);
assert.ok(sent >= 2, 'rock domes and hero signs use the helper worker');

// The chunk worker fetches this entry when a road touches the surveyed
// bank. A static import through the renderer once gave it the entire
// browser streamer. Tile 6,14 then failed on document and never settled.
const chunks = fs.readdirSync('dist/assets');
const worker = chunks.find(f => /^chunk-worker-[\w-]+\.js$/.test(f));
const survey = chunks.find(f => /^survey-surface-[\w-]+\.js$/.test(f));
assert.ok(worker && survey && fs.readFileSync('dist/assets/' + worker, 'utf8').includes(survey));
const [code] = await once(new Worker('./dist/assets/' + survey), 'exit');
assert.equal(code, 0, 'load the packed survey without a page');

for (const f of fs.readdirSync('dist/assets').filter(f => f.endsWith('.js')))
  for (const [ref] of fs.readFileSync('dist/assets/' + f, 'utf8').matchAll(/structs\/road-structs\.js[?\w-]*/g)) assert.equal(ref, keyed.get('structs/road-structs.js'));

// fetch() asks for the same address as the preload link.
const wrap = /<script>(\(\(\)=>\{const V=[^]*?)<\/script>/.exec(html)[1];
const asked = [], page = 'https://example.com/koreaworld-rpg/?lang=ko';
const window = { fetch: u => asked.push(u) };
const kept = {}, localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
runInNewContext(wrap, { window, fetch: u => asked.push(u.url || String(u)), document: { baseURI: page }, URL, Request, Date, localStorage });
const get = u => (window.fetch(u), asked.at(-1));
const links = [...html.matchAll(/rel="preload"[^>]*href="(\.\/[^"]+\?[^"]+)"/g)].map(m => new URL(m[1].replaceAll('&amp;', '&'), page).href);
assert.ok(links.length >= 10);
for (const link of links) { const { pathname, search } = new URL(link); assert.equal(search.slice(-6), keyOf(fs.readFileSync('dist' + pathname.replace('/koreaworld-rpg', ''))), link); }
for (const link of links) assert.equal(get(link.replace(/[?&][\w-]{6}$/, '')), link);
// Check the built lookup, including negative coordinates and gaps in
// coastal columns. Each file still gets its own six-character version.
for (const directory of ['heritage-kr', 'civic-kr', 'road-signs', 'junction-names', 'building-names', 'atlas-poi']) {
  const folder = 'data/' + directory + '/';
  const names = fs.readdirSync('dist/' + folder).filter(f => /_-?\d+\.json$/.test(f));
  assert.ok(names.length, folder);
  for (const name of names) {
    const file = folder + name;
    assert.match(get(file), /\?[\w-]{6}$/, file);
    assert.equal(get(get(file)), get(file));
  }
  const missing = folder + '0_99999.json';
  assert.equal(get(missing), missing);
}

assert.match(get('data/traffic-meta.json'), /\/data\/traffic-meta\.json\?[\w-]{6}$/);
assert.match(get('chunks/manifest.json'), /\/chunks\/manifest\.json\?[\w-]{6}$/);
assert.equal(get(get('data/traffic-meta.json')), get('data/traffic-meta.json'), 'one key, never two');
assert.equal(get('chunks/c_0_0.bin?AbC1'), 'chunks/c_0_0.bin?AbC1');
assert.equal(get('index.html.id'), 'index.html.id');
// Only the mutable trail catalog belongs to the boot key map.
assert.match(get('data/trails/index.json'), /\/data\/trails\/index\.json\?[\w-]{6}$/);
assert.doesNotMatch(wrap, /data\/trails\/[0-9a-f]{16}\.json/);
assert.doesNotMatch(wrap, /data\/local-meals\/[0-9a-f]{16}\.json/);
const pageKey = JSON.parse(fs.readFileSync('dist/data/trails/index.json')).routes[0].pages[0];
const detailUrl = 'data/trails/' + pageKey + '.json?v=' + pageKey.slice(0, 10);
assert.equal(get(detailUrl), detailUrl);
assert.match(get(new Request(new URL('zones/snu-roads.glb', page))), /\/zones\/snu-roads\.glb\?[\w-]{6}$/, 'model loaders pass a Request');
// Map tiles: the manifest gives each its key.
const manifest = JSON.parse(fs.readFileSync('dist/chunks/manifest.json')), tile = tileKeys(manifest, unpackChunkIndex(manifest.chunksP));
for (const f of ['c_0_0.bin', 's_0_0.json', 'height_0_0.bin']) assert.equal(tile(f), '?' + keyOf(fs.readFileSync('dist/chunks/' + f), 4));
assert.equal(get('https://other.example/data/traffic-meta.json'), 'https://other.example/data/traffic-meta.json');

// Files without a key: an old copy may be in the cache only in the ten minutes after the build changed.
const mode = (stored, u, o) => {
  let seen; const w = {};
  runInNewContext(wrap, { window: w, fetch: (_, x) => { seen = x?.cache; }, document: { baseURI: page }, URL, Request, Date,
    localStorage: { getItem: () => stored, setItem() {} } });
  w.fetch(u, o);
  return seen;
};
const id = /data-build="([^"]+)"/.exec(html)[1], chunk = 'chunks/c_0_0.bin';
assert.equal(mode(null, chunk), undefined, 'a first visit has nothing old');
assert.equal(mode('older 0', chunk), 'no-cache');
assert.equal(mode('older 0', new Request(new URL(chunk, page))), 'no-cache', 'model loaders pass a Request');
assert.equal(mode('older 0', chunk, { cache: 'reload' }), 'reload');
assert.equal(mode('older 0', 'https://other.example/x'), undefined);
assert.equal(mode('older 0', 'data/traffic-meta.json'), undefined, 'a key is enough');
assert.equal(mode('older 0', chunk + '?AbC1'), undefined);
assert.equal(mode(id + ' ' + (Date.now() + 1e5), chunk), 'no-cache', 'also after a reload');
assert.equal(mode(id + ' ' + (Date.now() - 1), chunk), undefined);
assert.equal(fs.readFileSync('dist/index.html.id', 'utf8'), id);

// A changed leaf changes the files that name it and nothing else.
fs.mkdirSync('.cache', { recursive: true });
const dir = fs.mkdtempSync('.cache/versions-');
try {
  const put = (f, t) => fs.writeFileSync(dir + '/' + f, t);
  put('page.js', "import './leaf.js'; export const w = new Worker(new URL('./worker.js', import.meta.url));");
  put('worker.js', "import { a } from './leaf.js'; a();");
  put('leaf.js', 'export const a = 1;'); put('other.js', 'export {};'); put('classic.js', 'var x;');
  fs.mkdirSync(dir + '/data/trails', { recursive: true });
  const body = '{"0":{}}', key = createHash('sha256').update(body).digest('hex').slice(0, 16);
  const detail = 'data/trails/' + key + '.json';
  put(detail, body);
  fs.mkdirSync(dir + '/data/local-meals', { recursive: true });
  const menu = 'data/local-meals/' + key + '.json';
  put(menu, body);
  put('data/trails/index.json', '{}');
  put('data/trails/notes.json', '[]');
  const one = publicVersions(dir); put('leaf.js', 'export const a = 2;'); const two = publicVersions(dir);
  assert.deepEqual(Object.keys(one.data).sort(), ['data/trails/index.json', 'data/trails/notes.json']);
  put(menu, body + ' ');
  assert.throws(() => publicVersions(dir), /Incorrect menu page digest/);
  put(menu, body);
  put(detail, body + ' ');
  assert.throws(() => publicVersions(dir), /Incorrect trail page digest/);
  const changed = [...one.modules.keys()].filter(f => one.modules.get(f) !== two.modules.get(f)).sort();
  assert.deepEqual(changed, ['leaf.js', 'page.js', 'worker.js']);
  assert.match(versionHtml("<!doctype html><script>s.src = new URL('classic.js', b)</script>", one), /new URL\('classic\.js\?[\w-]{6}'/);
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

// The reload: only for a newer build, once per build, and never for a bug in the same build.
const guard = html.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('koop.skew'));
const main = /<script[^>]*type=\\?"module\\?"[^>]*src=\\?"([^"\\]+)/.exec(html)[1], build = /data-build="([^"]+)"/.exec(html)[1];
async function visit(server, storage, act, started = true, ms = 900) {
  const on = {}; let reloads = 0;
  // `started` false: the page is loading for `ms`; true: the player is in the world.
  const toast = visit.toast = { style: {} };
  runInNewContext(guard, { window: {}, performance: { now: () => ms }, setInterval: () => 0, clearInterval() {}, console, Date, JSON, isFinite, setTimeout: (f, ms) => { if (ms < 5000) f(); },
    sessionStorage: { getItem: k => storage[k] ?? null, setItem: (k, v) => { storage[k] = v; } },
    location: { pathname: '/', search: '', reload: () => reloads++ }, fetch: async u => ({ ok: true, text: async () => String(u).endsWith('.id') ? started ? build : /data-build="([^"]+)"/.exec(server)[1] : server }),
    addEventListener: (k, f) => { on[k] = f; },
    document: { documentElement: { lang: 'en' }, getElementById: k => k === 'loading' ? { style: { display: started ? 'none' : '' } } : k === 'toast' ? toast : null, addEventListener() {},
      querySelector: s => s.includes('data-build') ? { dataset: { build } } : { getAttribute: () => main } } });
  act(on);
  for (let i = 0; i < 3; i++) await new Promise(r => setImmediate(r));
  return reloads;
}
const freeze = on => { for (let i = 0; i < 100; i++) on.error({ message: 'r is not a function' }); };
const newer = html.replace('data-build="' + build, 'data-build="newone'), session = {};
assert.equal(await visit(html, {}, freeze), 0, 'a bug in the current build does not reload');
assert.equal(await visit(newer, session, freeze), 0, 'the page never reloads by itself during play');
assert.match(visit.toast.textContent, /Tap to reload/, 'it offers the new build instead');
assert.equal(await visit(newer, {}, freeze, false), 1, 'a mixed page that has just begun to load moves to the new build');
assert.equal(await visit(newer, {}, freeze, false, 20000), 0, 'a long loading screen does not start over');
assert.equal(await visit(newer, {}, on => { for (let i = 0; i < 29; i++) on.error({ message: 'once ' + i }); }), 0, 'separate errors do not reload');
assert.equal(await visit(newer, {}, on => on.unhandledrejection({ reason: { message: 'Failed to fetch dynamically imported module: x' } })), 0);
assert.match(visit.toast.textContent, /Tap to reload/);
// An old page from the cache moves on before play, once, and a current page stays.
const again = {}, idle = () => {};
assert.equal(await visit(newer, again, idle, false), 1, 'an old page reloads at start');
assert.equal(await visit(newer, again, idle, false), 0, 'and does not loop when the server still answers with it');
assert.equal(await visit(html, {}, idle, false), 0);

// A page that the browser closed without a word leaves a note, and play goes on from the same place.
const journal = html.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('koop.ends'));
function open(tab, device, { hidden = false, play = true, now = 1e12, phone = true } = {}) {
  const on = {}, box = o => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } });
  const document = { hidden, addEventListener: (k, f) => { on[k] = f; }, querySelector: () => ({ dataset: { build: 'b1' } }),
    getElementById: () => ({ style: { display: play ? 'none' : '' } }) };
  const window = { __game: { st: { pos: { x: 100, z: -200 } }, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } }, renderer: { info: { memory: { textures: 5, geometries: 7 } } } } };
  on.window = window; on.wait = ms => { now += ms; on.visibilitychange(); return on; };
  class Clock extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  runInNewContext(journal, { window, document, sessionStorage: box(tab), localStorage: box(device), performance: {}, Date: Clock, JSON, Math, isFinite,
    URLSearchParams, location: { search: '' }, matchMedia: () => ({ matches: phone }), innerWidth: 390, innerHeight: 664, devicePixelRatio: 3,
    setInterval: () => 0, addEventListener: (k, f) => { on[k] = f; } });
  return on;
}
const ends = d => JSON.parse(d['koop.ends'] || '[]').map(e => e.why), resume = t => { const r = JSON.parse(t['koop.resume'] || 'null'); delete t['koop.resume']; return r; };
{
  const tab = {}, device = {};
  open(tab, device); assert.equal(resume(tab), null, 'a first visit starts normally');
  open(tab, device, { now: 1e12 + 6e4 }).pagehide(); // the browser closed the first page
  assert.deepEqual(ends(device), ['closed-by-browser']);
  const back = resume(tab);
  assert.deepEqual([back.lat, back.lon, back.go], [37.5018, 127.00114, true]);
  assert.ok(!/37\.|127\./.test(device['koop.ends']), 'the note holds no place');
  open(tab, device, { now: 1e12 + 7e4 }); // reloaded by hand
  assert.equal(resume(tab), null, 'an ordinary reload starts normally');
  assert.equal(ends(device).length, 1);
  for (const [i, go] of [[1, true], [2, true], [3, false]]) { open(tab, device, { now: 1e12 + 7e4 + i * 1e4 }); assert.equal(resume(tab).go, go, 'the third time it waits for a tap'); }
}
{
  const tab = {}, device = {};
  open(tab, device, { hidden: true }); open(tab, device, { now: 1e12 + 12e5 });
  assert.deepEqual(ends(device), ['background']); assert.equal(resume(tab).go, true);
}
{
  const tab = {}, device = {};
  open(tab, device, { play: false }); open(tab, device, { now: 1e12 + 9e3 });
  assert.equal(resume(tab), null, 'a page closed while loading has no place to return to');
}
// A phone that closed the page in play opens it lighter, two steps at most, and goes back up when it stays open.
{
  const tab = {}, device = {}, T = 1e12, lean = o => o.window.__koopLean;
  assert.equal(lean(open(tab, device, { now: T }).wait(97e3)), 0);
  let page = open(tab, device, { now: T + 1e5 }).wait(6e4);
  assert.deepEqual([lean(page), page.window.__koopLeaner], [1, 1]);
  assert.match(device['koop.ends'], /"scr":"390x664@3"/);
  page = open(tab, device, { now: T + 2e5 }).wait(6e4); assert.equal(lean(page), 2);
  page = open(tab, device, { now: T + 3e5 }).wait(6e4); assert.equal(lean(page), 2, 'two steps at most');
  page.pagehide(); page = open({}, device, { now: T + 4e5 }); assert.deepEqual([lean(page), page.window.__koopLeaner], [2, undefined], 'kept for the next visit, told once');
  const later = T + 3e5 + 3 * 864e5 + 1;
  assert.equal(lean(open({}, device, { now: later })), 1); assert.equal(lean(open({}, device, { now: later + 1e3 })), 1, 'one step per three days');
  page = open({}, device, { now: later + 3 * 864e5 }); assert.equal(lean(page), 0); assert.equal(device['koop.lean'], undefined);
  page.wait(6e3).webglcontextlost(); assert.equal(lean(page), 1, 'graphics taken away in view count too');
  page.window.__koopFull(); assert.equal(lean(page), 0); assert.equal(device['koop.lean'], undefined, 'choosing a quality undoes it');
}
for (const opt of [{ phone: false }, { hidden: true }]) {
  const tab = {}, device = {};
  open(tab, device, opt).wait(6e4);
  assert.equal(open(tab, device, { ...opt, now: 1e12 + 1e5 }).window.__koopLean, 0, 'not on a computer, nor after a rest in the background');
}
console.log('[PASS] Content keys on', modules, 'modules, workers and data, no reload during play, and play goes on after the browser closes a page');

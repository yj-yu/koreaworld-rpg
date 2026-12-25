// The copies of the last visits (public/sw.js, public/lib/keep-files.js) and the keys they rest on (scripts/content-keys.mjs).
// A wrong version must never be kept or served, and every way to switch it off must work. Run: node tests/keep-files.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createHash, webcrypto } from 'node:crypto';
import { allowed, fresh, start } from '../public/lib/keep-files.js';
import { keyOf, keyPeople, keyTiles, rekeyHtml } from '../scripts/content-keys.mjs';
import { publicVersions, versionHtml } from '../scripts/vite-public-modules.mjs';
import { tileKeys, unpackChunkIndex } from '../src/chunk-format.js';

const BASE = 'https://example.com/koreaworld-rpg/', source = fs.readFileSync('public/sw.js', 'utf8');

// A browser around the worker. `http` is the browser's own cache: address -> text, or null for one that is only on the network.
function browser({ http = {}, code = source, quota = 1e9, routes = true, full = 0 } = {}) {
  const on = {}, store = new Map(), log = [], state = { unregistered: 0, deleted: [], rules: null, skip: 0, puts: 0, hang: false };
  const abs = u => new URL(typeof u === 'string' ? u : u.url, BASE).href;
  const answer = (url, body) => { const r = new Response(body); Object.defineProperty(r, 'url', { value: url }); return r; };
  const cache = {
    match: async u => store.has(abs(u)) ? answer(abs(u), store.get(abs(u))) : undefined,
    put: async (u, r) => { if (full && ++state.puts > full) throw Object.assign(Error('full'), { name: 'QuotaExceededError' }); store.set(abs(u), await r.text()); },
    delete: async u => store.delete(abs(u)), keys: async () => [...store.keys()].map(url => ({ url })),
  };
  const self = { location: { href: BASE + 'sw.js' }, skipWaiting: () => state.skip++, registration: { unregister: async () => state.unregistered++ },
    addEventListener: (k, f) => { on[k] = f; } };
  const context = { self, location: self.location, URL, Response, TextDecoder, Uint8Array, crypto: webcrypto, btoa, Map, Set, Error, Infinity,
    setTimeout: (f, ms) => { if (ms < 1000) setImmediate(f); else setTimeout(f, 20); },
    URLPattern: class { constructor(o) { Object.assign(this, o); } }, navigator: { storage: { estimate: async () => ({ quota, usage: 0 }) } },
    caches: { open: async () => cache, delete: async n => { state.deleted.push(n); store.clear(); }, match: (u, o) => { assert.equal(o.cacheName, 'koop-files-1'); return state.hang ? new Promise(() => {}) : cache.match(u); } },
    fetch: async (u, o = {}) => {
      const url = abs(u); log.push([url, o.cache]);
      const body = http[url.slice(BASE.length)];
      if (o.cache === 'only-if-cached') { if (body == null) throw TypeError('Failed to fetch'); return answer(url, body); }
      return answer(url, 'network');
    } };
  vm.runInNewContext(code, context);
  const fire = async (type, extra = {}) => { const waits = []; let got; on[type]({ waitUntil: p => waits.push(p), respondWith: p => { got = p; }, addRoutes: routes ? async r => { state.rules = r; } : undefined, ...extra }); await Promise.all(waits); return got && await got; };
  const request = (u, more = {}) => ({ url: abs(u), method: 'GET', headers: new Headers(), ...more });
  return { fire, store, log, state, http, keep: (files, room = 1e9) => fire('message', { data: { files: files.map(abs), room } }),
    get: (u, more) => fire('fetch', { request: request(u, more) }), kept: () => [...store.keys()].map(u => u.slice(BASE.length)).filter(u => u !== 'sw-index').sort() };
}
const at = (file, body, n) => `${file}?${keyOf(Buffer.from(body), n)}`;

{ // Only keyed files whose bytes fit the key are kept, and nothing is asked of the network.
  const tile = at('chunks/c_0_0.bin', 'tile', 4), tint = at('textures/tint.webp', 'tint'), paint = at('data/x.json?paint=2', 'x').replace(/\?([\w-]+)$/, '&$1');
  const hd = 'data/hd/-2_4.bin?v=' + createHash('sha256').update('hd').digest('hex').slice(0, 10);
  const http = { [tile]: 'tile', [tint]: 'tint', [paint]: 'x', 'assets/main-AbCd_123.js': 'main', 'lib/a.js?AAAAAA': 'code\n//AAAAAA',
    'chunks/c_1_0.bin?AbCd': 'of another build', 'lib/b.js?BBBBBB': 'code\n//CCCCCC', 'chunks/c_2_0.bin': 'no key', 'index.html': 'page', 'index.html.id': 'id',
    'people-packs/a.kpl?v=3a74c2438f': 'p', [hd]: 'hd', 'models/tree.glb?v=2': 't', [at('music/a.mp3', 'song')]: 'song', '': 'page' };
  const b = browser({ http });
  await b.keep([...Object.keys(http), 'lib/gone.js?DDDDDD', 'https://other.example/lib/a.js?AAAAAA']);
  assert.deepEqual(b.kept(), [tile, tint, paint, hd, 'assets/main-AbCd_123.js', 'lib/a.js?AAAAAA'].sort());
  assert.ok(b.log.length && b.log.every(([u, mode]) => mode === 'only-if-cached' && u.startsWith(BASE)));
  const n = b.log.length; await b.keep([tile, tint]); assert.equal(b.log.length, n, 'a kept file is not read again');

  // Answers for web workers: the copy, else the network. Everything else is left to the browser.
  assert.equal(await (await b.get(tile)).text(), 'tile');
  assert.equal(await (await b.get('lib/new.js?EEEEEE')).text(), 'network');
  for (const u of ['', 'index.html', 'index.html.id', 'chunks/c_0_0.bin', 'api/x?abc123', 'music/a.mp3?AbC123', 'https://other.example/a.js?AAAAAA']) assert.equal(await b.get(u), undefined, u);
  assert.equal(await b.get(tile, { method: 'POST' }), undefined);
  assert.equal(await b.get(tile, { headers: new Headers({ range: 'bytes=0-1' }) }), undefined);
  b.state.hang = true; assert.equal(await (await b.get(tile)).text(), 'network', 'a storage that never answers does not stop the game');
  b.http['lib/new.js?EEEEEE'] = '\n//EEEEEE'; b.state.hang = false;
  await b.keep([]); assert.ok(b.kept().includes('lib/new.js?EEEEEE'), 'what a worker asked for is kept in the next round');
}
{ // A new version takes the place of the old one. Files named by a kept module come along, seen from the file or from the page.
  const http = { 'structs/road.js?AAAAAA': "import'./kerb.js?KKKKKK';ask('../data/ends.json?" + keyOf('ends') + "')\n//AAAAAA", 'structs/kerb.js?KKKKKK': '\n//KKKKKK', [at('data/ends.json', 'ends')]: 'ends',
    'assets/worker-AbCd1234.js': 'new URL("structs/road.js?AAAAAA",base)', 'structs/road.js?BBBBBB': '\n//BBBBBB' };
  const b = browser({ http });
  await b.keep(['assets/worker-AbCd1234.js']);
  assert.deepEqual(b.kept(), ['assets/worker-AbCd1234.js', at('data/ends.json', 'ends'), 'structs/kerb.js?KKKKKK', 'structs/road.js?AAAAAA'].sort());
  await b.keep(['structs/road.js?BBBBBB']);
  assert.ok(b.kept().includes('structs/road.js?BBBBBB') && !b.kept().includes('structs/road.js?AAAAAA'));
}
{ // Room: the longest unused goes first, files of this visit stay, and a full device is no error.
  const body = c => c.repeat(1000), file = c => at(c + '.bin', body(c)), http = Object.fromEntries([...'abcde'].map(c => [file(c), body(c)]));
  const b = browser({ http });
  await b.keep([...'abc'].map(file), 3500);
  await b.keep([file('a')], 3500);
  await b.keep([file('d')], 3500);
  assert.deepEqual(b.kept(), [...'acd'].map(file).sort());
  await b.keep([...'abcde'].map(file), 2500);
  assert.ok(b.kept().length <= 3 && b.kept().includes(file('a')));
  const small = browser({ http, quota: 5000 }); await small.keep([...'abcde'].map(file)); assert.equal(small.kept().length, 2, 'half of the free space at most');
  const none = browser({ http, full: 2 }); await none.keep([...'abcde'].map(file)).catch(() => assert.fail()); assert.ok(none.kept().length <= 2);
  // An index that was lost or never written is made again from the store.
  b.store.delete(BASE + 'sw-index'); await b.keep([file('e')], 1e9); assert.ok(b.kept().includes(file('e')) && b.kept().includes(file('a')));
}
{ // Installing: page loads always go to the network, files are looked up without the worker. Without that ability it is not installed.
  const b = browser(); await b.fire('install');
  assert.deepEqual(JSON.parse(JSON.stringify(b.state.rules)), [
    { condition: { requestMode: 'navigate' }, source: 'network' },
    { condition: { requestMethod: 'GET', urlPattern: { baseURL: BASE, pathname: '/koreaworld-rpg/*', search: '*' } }, source: { cacheName: 'koop-files-1' } }]);
  await b.fire('activate'); assert.equal(b.state.unregistered, 0);
  await assert.rejects(browser({ routes: false }).fire('install'), /static routes/);

  // The switch in sw.js.
  assert.match(source, /^const ON = true;$/m);
  const off = browser({ code: source.replace('const ON = true;', 'const ON = false;'), http: { 'lib/a.js?AAAAAA': '\n//AAAAAA' } });
  off.store.set(BASE + 'lib/a.js?AAAAAA', 'x');
  await off.fire('install'); await off.fire('activate');
  assert.deepEqual([off.state.skip, off.state.rules, off.state.unregistered, off.kept()], [1, null, 1, []]);
  await off.keep(['lib/a.js?AAAAAA']); assert.deepEqual(off.kept(), []); assert.equal(await off.get('lib/a.js?AAAAAA'), undefined);
}
{ // Who gets it.
  const W = (href, more = {}, kept = {}) => ({ location: new URL(href), navigator: { serviceWorker: {} }, caches: {}, localStorage: { getItem: k => kept[k] ?? null, removeItem: k => { delete kept[k]; } }, ...more });
  assert.equal(allowed(W(BASE)), true);
  assert.equal(allowed(W(BASE + '?sw=0')), false);
  assert.equal(allowed(W(BASE, { __koopApp: 'desktop' })), false);
  assert.equal(allowed(W(BASE, { __koopApp: 'android' })), false);
  assert.equal(allowed(W(BASE + '?sw=1', { __koopApp: 'desktop' })), false);
  assert.equal(allowed(W(BASE, { navigator: {} })), false, 'a private or embedded browser without workers');
  assert.equal(allowed(Object.defineProperty(W(BASE), 'localStorage', { get() { throw Error('no storage'); } })), false);
  assert.equal(allowed(W(BASE, {}, { 'koop.sw.off': '9e15' })), false);
  assert.equal(allowed(W(BASE, {}, { 'koop.sw.off': '1' })), true);
  for (const h of ['http://localhost:5199/', 'https://localhost:8443/', 'http://127.0.0.1:4173/', 'https://192.168.0.7/', 'http://[::1]:80/']) {
    assert.equal(allowed(W(h)), false, h); assert.equal(allowed(W(h + '?sw=1')), true, h);
  }
  assert.equal(allowed(W('http://example.com/?sw=1')), false);
  const told = new Set(), list = [{ name: BASE + 'a.js?AAAAAA' }, { name: 'https://x.example/a.js?AAAAAA' }];
  assert.deepEqual([fresh(list, BASE, told), fresh(list, BASE, told)], [[BASE + 'a.js?AAAAAA'], []]);
  const kept = { 'koop.sw.try': '3' }; await start(W('http://localhost/', {}, kept)); assert.deepEqual(kept, {}, 'reaching play ends the count of failed starts');
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'keep-files-'));
try {
  const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), t); };
  // Tile keys: only the changed tile gets another address.
  const m = { chunksP: [[0, 1], [0, 0], [1, 1], [0, 0], [0, 0], [0, 0], [1, 0]], terrain: { tiles: ['0,-1', '5,5'] } };
  const tiles = () => { put('chunks/manifest.json', JSON.stringify(m)); keyTiles(tmp); const d = JSON.parse(fs.readFileSync(tmp + '/chunks/manifest.json')); return tileKeys(d, unpackChunkIndex(d.chunksP)); };
  for (const f of ['c_0_0.bin', 'c_1_0.bin', 's_0_0.json', 'height_0_-1.bin']) put('chunks/' + f, f);
  const one = tiles(); put('chunks/c_1_0.bin', 'new'); const two = tiles();
  for (const f of ['c_0_0.bin', 's_0_0.json', 'height_0_-1.bin']) { assert.equal(one(f), '?' + keyOf(f, 4)); assert.equal(two(f), one(f)); }
  assert.notEqual(two('c_1_0.bin'), one('c_1_0.bin'));
  assert.equal(one('height_5_5.bin'), '', 'a tile that is not there'); assert.equal(one('c_9_9.bin'), ''); assert.equal(tileKeys({}, {})('c_0_0.bin'), '');
  put('people-packs/list.json', '{"v":"1"}'); put('people-packs/a.kpl', 'a'); put('people-packs/small/a.webp', 'w');
  assert.equal(keyPeople(tmp), 2);
  assert.deepEqual(JSON.parse(fs.readFileSync(tmp + '/people-packs/list.json')), { v: '1', k: { 'a.kpl': keyOf('a', 4), 'small/a.webp': keyOf('w', 4) } });

  // The page: keys of the final bytes in the table and in the preload links, and another build when only a file changed.
  put('data/a.json', 'A'); put('lib/x.js', "import './y.js'; new URL('../data/a.json', import.meta.url);"); put('lib/y.js', 'export {};');
  const before = publicVersions(tmp), page = v => versionHtml('<!doctype html><link rel="preload" href="./data/a.json?paint=2"><link rel="preload" href="./chunks/map-roads.bin">', v);
  put('data/a.json', 'packed'); put('chunks/map-roads.bin', 'roads');
  const html = rekeyHtml(page(before), tmp), key = keyOf('packed');
  assert.ok(html.includes(`"data/a.json":"${key}"`) && html.includes(`href="./data/a.json?paint=2&amp;${key}"`) && html.includes(`href="./chunks/map-roads.bin?${keyOf('roads')}"`), html);
  assert.equal(rekeyHtml(html, tmp), html, 'a second run changes nothing');
  put('chunks/map-roads.bin', 'other roads'); assert.notEqual(/data-build="([^"]+)/.exec(rekeyHtml(html, tmp))[1], /data-build="([^"]+)/.exec(html)[1]);
  // A module that names a changed file is another module, for whoever loads it.
  const after = publicVersions(tmp);
  assert.notEqual(before.modules.get('lib/x.js'), after.modules.get('lib/x.js')); assert.equal(before.modules.get('lib/y.js'), after.modules.get('lib/y.js'));
  put('sw.js', source); assert.ok(!publicVersions(tmp).modules.has('sw.js'), 'the worker keeps its plain address');

  // First script of the page: ?sw=0, and three starts that never reached play.
  const guard = /<script>(\(\(\)=>\{try\{performance[^]*?)<\/script>/.exec(html)[1];
  const open = (kept, search = '', controller = {}) => { const did = open.did = [];
    vm.runInNewContext(guard, { setTimeout: f => { open.later = f; },  performance: { setResourceTimingBufferSize() {} }, location: { search }, Date, localStorage: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } },
      navigator: { serviceWorker: { controller, getRegistration: () => ({ then: f => (f({ unregister: () => did.push('off'), update: () => did.push('look') }), { catch() {} }) }) } }, caches: { delete: n => did.push(n) } });
    return did; };
  const kept = {}, gone = ['koop-files-1', 'off'];
  for (let i = 0; i < 3; i++) { assert.deepEqual(open(kept), []); open.later(); assert.deepEqual(open.did, ['look'], 'each visit looks for a new sw.js'); }
  assert.deepEqual(open(kept), gone); assert.ok(+kept['koop.sw.off'] > Date.now() && !kept['koop.sw.try']);
  assert.deepEqual(open({}, '?sw=0'), gone); const back = { 'koop.sw.off': '9e15' }; open(back, '?a=1&sw=1'); assert.equal(back['koop.sw.off'], undefined);
  const never = {}; open(never, '', null); assert.deepEqual(never, {}, 'without copies nothing is counted');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
console.log('[PASS] Copies of the last visits: keys, room, workers, switches and limits');

// The files of the downloadable apps: the list the build writes (scripts/app-files.mjs) and the stores of the PC app
// (apps/desktop/files.js) and the Android app (Files.java), which run through the same cases against a small site.
// Without a JDK the Android half is left out, unless CI asks for it: node tests/app-files.mjs [--java]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { listFiles, sorter, PACKS } from '../scripts/app-files.mjs';

const { createFiles, parse, fits } = createRequire(import.meta.url)('../apps/desktop/files.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-app-files-'));
const sha = s => createHash('sha256').update(s).digest(), key = (s, n = 6) => sha(s).toString('base64url').slice(0, n);

// 1. The list of a build
const dist = path.join(tmp, 'dist');
function build(files) {
  fs.rmSync(dist, { recursive: true, force: true });
  const all = {
    'chunks/manifest.json': JSON.stringify({ origin: { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 } }),
    'data/korea-atlas.json': JSON.stringify({ regions: [['부산', '중구', 35.1, 129.03], ['제주', '제주시', 33.5, 126.53], ['경기', '수원시', 37.26, 127.03]] }),
    'data/world-static.json': JSON.stringify({ districts: [{ name: '중구', lat: 37.56, lon: 126.99 }], heroLandmarks: [{ id: 'busan-tower', lat: 35.1, lon: 129.03 }, { id: 'n-tower', lat: 37.55, lon: 126.99 }] }),
    'index.html': '<html data-build="' + files.build + '">', 'index.html.id': files.build, 'sw.js': 'x', 'project/index.html': 'x', '.nojekyll': '', '_headers': 'x', ...files };
  delete all.build;
  for (const [f, text] of Object.entries(all)) { fs.mkdirSync(path.dirname(path.join(dist, f)), { recursive: true }); fs.writeFileSync(path.join(dist, f), text); }
  const list = listFiles(dist);
  fs.writeFileSync(path.join(dist, 'app-files.txt'), list);
  return list;
}
const guideFiles = ['korea/camp-search/0.json', 'korea/coach-links/index.json', 'korea/coach-links/example.json',
  'app-ext/regional-initials.json', 'app-ext/regional/nearby-index.json', 'korea/bus-links/20.json',
  'korea/rail-links/-3_15.json', 'korea/rail-inbound/stations.json', 'korea/rail-inbound/-3_15.json'];
const first = { ...Object.fromEntries(guideFiles.map(name => [name, '[]'])), 'korea/regional-pages/abc.json': '[]', 'app-ext/regional-index.json': '{}',
  'app-ext/regional/lookup.js': 'export{}', build: 'aaaaa1', 'data/a.json': '{"a":1}', 'data/한글 b.json': 'b', 'lib/x.js': 'export{};\n//Key_-1', 'models/heroes/busan-tower-far.glb': 'far', 'models/heroes/busan-gate.glb': 'gate',
  'models/heroes/n-tower.glb': 'seoul', 'models/khs/hall.glb': 'hall', 'north/a.bin': 'north', 'korea/m_0_1.bin': 'suwon', 'korea/lc_0_28.bin': 'jeju', 'korea/x.json': 'x', 'assets/index-12345678.js': 'main' };
{
  const raw = 'korea/sg_0_28.bin', packed = 'korea/sp123456789abc_0_28.bin';
  const files = { build: 'aaaaa1', [raw]: 'old', [packed]: 'new',
    'korea/spffffffffffff_0_28.bin': 'stale', 'korea/sg_-1_5.bin': 'raw only' };
  const old = parse(build(files));
  assert.ok(old.files.has(raw) && !old.files.has(packed));
  const next = parse(build({ ...files, 'index.html': '<html data-sg="123456789abc">' }));
  assert.ok(!next.files.has(raw) && next.files.has(packed));
  assert.equal(next.files.get(packed).pack, old.files.get(raw).pack);
  assert.ok(next.files.has('korea/sg_-1_5.bin'));
  assert.ok(!next.files.has('korea/spffffffffffff_0_28.bin'));
}
const list = parse(build(first)), packOf = f => list.packs[list.files.get(f).pack].id;
assert.equal(list.build, 'aaaaa1');
for (const name of [...guideFiles, 'app-ext/regional-index.json', 'app-ext/regional/lookup.js', 'korea/regional-pages/abc.json']) {
  assert.equal(packOf(name), 'regional');
  assert.equal(list.packs[list.files.get(name).pack].first, false, 'no bulk download on first install');
}
assert.deepEqual(list.packs.map(p => p.id), PACKS.map(p => p[0]));
assert.deepEqual(list.packs.filter(p => p.first).map(p => p.id), ['base', 'seoul']);
for (const f of ['sw.js', 'index.html.id', 'project/index.html', '_headers', '.nojekyll', 'app-files.txt']) assert.ok(!list.files.has(f), f + ' always comes from the site');
assert.equal(packOf('models/heroes/busan-tower-far.glb'), 'gyeongsang'); assert.equal(packOf('models/heroes/busan-gate.glb'), 'gyeongsang', 'a model without a place goes with its town');
assert.equal(packOf('models/heroes/n-tower.glb'), 'seoul'); assert.equal(packOf('models/khs/hall.glb'), 'palaces'); assert.equal(packOf('north/a.bin'), 'north');
assert.equal(packOf('korea/lc_0_28.bin'), 'jeju'); assert.equal(packOf('korea/m_0_1.bin'), 'capital'); assert.equal(packOf('korea/x.json'), 'base'); assert.equal(packOf('data/a.json'), 'base');
assert.equal(list.files.get('lib/x.js').key, 'Key_-1', 'built modules keep their own key'); assert.equal(list.files.get('data/a.json').key, '');
assert.throws(() => parse(build(first).slice(0, -1)), /bad list/, 'a list that was cut off is refused');
{ // the real places: every pack gets something, Busan is not in Seoul
  const pub = path.resolve('public'), place = sorter(pub), names = fs.readdirSync(path.join(pub, 'models/heroes')).map(f => 'models/heroes/' + f);
  const busRoot = 'data/regional-transit/';
  const { regions } = JSON.parse(fs.readFileSync(path.join(pub, busRoot, 'index.json'), 'utf8'));
  assert.equal(place(busRoot + 'index.json'), 'base');
  assert.equal(place('phone/transit/boards/0.bin'), 'base');
  for (const area of ['buseoksa', 'sosu', 'station', 'museom'])
    assert.equal(place('data/yeongju-' + area + '.bin'), 'gyeongsang', 'keep terrain with its landmarks');
  assert.equal(place('data/slopes-hyoseok.bin'), 'gangwon');
  for (const area of ['hangpaduri', 'bangju', 'altteureu', 'dongmun'])
    assert.equal(place('data/slopes-' + area + '.bin'), 'jeju');
  const optional = new Set(PACKS.filter(([, selected]) => !selected).map(([key]) => key));
  for (const { id } of regions) {
    const key = place(busRoot + id + '.json');
    assert.ok(optional.has(key) && key !== 'palaces' && key !== 'north', id + ' assigned to ' + key);
  }
  assert.equal(place(busRoot + 'kr-jeju-jeju.json'), 'jeju');
  assert.equal(place(busRoot + 'kr-gyeongbuk-gumi.json'), 'gyeongsang');
  const seen = new Set([...names, ...fs.readdirSync(path.join(pub, 'korea')).map(f => 'korea/' + f)].map(place));
  for (const id of ['seoul', 'capital', 'gangwon', 'chungcheong', 'jeolla', 'gyeongsang', 'jeju']) assert.ok(seen.has(id), id);
  assert.ok(names.filter(f => /\/busan-/.test(f)).every(f => place(f) === 'gyeongsang')); assert.ok(names.filter(f => /\/jeju-/.test(f)).every(f => place(f) === 'jeju'));
}
// 2. Keys in addresses
{ const f = { hash: sha('{"a":1}').toString('hex').slice(0, 20), key: '' };
  assert.ok(fits(key('{"a":1}'), f) && fits(key('{"a":1}', 4), f) && fits('q=1&' + key('{"a":1}'), f) && fits('v=' + f.hash.slice(0, 10), f) && fits('', f));
  assert.ok(!fits('abcdef', f) && !fits('v=0123456789', f)); }

// 3. The stores
let down = false, hits = [], spoil = '';
const site = http.createServer((q, r) => {
  const f = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice('/game/'.length) || 'index.html'; hits.push(f);
  if (down) return r.socket.destroy();
  let bytes; try { bytes = fs.readFileSync(path.join(dist, f)); } catch { r.writeHead(404); return r.end('no'); }
  if (f === spoil) bytes = Buffer.from('cut');
  if (/gzip/.test(q.headers['accept-encoding'])) { bytes = zlib.gzipSync(bytes); r.setHeader('content-encoding', 'gzip'); }
  r.end(bytes);
}).listen(0, '127.0.0.1');
await new Promise(done => site.once('listening', done));
const base = `http://127.0.0.1:${site.address().port}/game/`;

function desktop(dir) {
  const get = async url => { const r = await fetch(url, { headers: { connection: 'close' } }); return { status: r.status, bytes: Buffer.from(await r.arrayBuffer()) }; };
  const s = createFiles({ dir, base, get });
  return { async do(what, arg = '') {
    if (what === 'answer') { try { const r = await s.answer(arg); return r ? r.name + ' ' + (r.status === 200 ? r.bytes.toString().replaceAll('\n', '|') : 'failed') : 'null'; } catch { return new URL(arg).pathname.slice(6) + ' failed'; } }
    if (what === 'refresh') await s.refresh(0); else if (what === 'choose') await s.choose(arg); else if (what === 'sync') await s.sync(+arg); else if (what === 'remove') await s.remove(arg);
    return what === 'state' ? JSON.stringify(s.state()) : 'ok';
  }, end() {} };
}
const classes = path.join(tmp, 'classes');
function android(dir) {
  const p = spawn('java', ['-cp', classes, 'io.github.yjyu.koop.Driver', dir, base], { stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, JAVA_TOOL_OPTIONS: '' } }), lines = createInterface(p.stdout)[Symbol.asyncIterator]();
  return { async do(what, arg = '') { p.stdin.write(what + ' ' + arg + '\n'); return (await lines.next()).value; }, end() { p.stdin.end(); } };
}

async function cases(name, open) {
  const dir = path.join(tmp, name); fs.mkdirSync(dir);
  const state = async s => JSON.parse(await s.do('state')), pack = (st, id) => st.packs.find(p => p.id === id), eq = (a, b, m) => assert.equal(a, b, name + ': ' + m);
  build(first); down = false; spoil = '';
  let s = open(dir), st = await state(s);
  assert.ok(!st.ready && !st.chosen, name + ': empty at first');
  // Seen files are kept
  eq(await s.do('answer', base + '?source=app'), 'index.html <html data-build="aaaaa1">', 'the page');
  eq(await s.do('answer', base + 'data/a.json?' + key('{"a":1}')), 'data/a.json {"a":1}', 'first from the site');
  hits = []; eq(await s.do('answer', base + 'data/a.json?' + key('{"a":1}')), 'data/a.json {"a":1}', 'then from here'); assert.deepEqual(hits, []);
  eq(await s.do('answer', base + encodeURI('data/한글 b.json')), 'data/한글 b.json b', 'names in Korean');
  eq(await s.do('answer', base + 'lib/x.js?Key_-1'), 'lib/x.js export{};|//Key_-1', 'the key of a module');
  for (const u of ['data/a.json?abcdef', 'index.html.id', 'sw.js', 'nothing.bin']) eq(await s.do('answer', base + u), 'null', u + ' is for the site');
  eq(await s.do('answer', 'https://example.com/a.js'), 'null', 'another site');
  // Packs
  spoil = 'models/heroes/n-tower.glb';
  await s.do('choose', 'base,seoul'); await s.do('sync', '4'); st = await state(s);
  eq(st.error, 'changed', 'bytes that do not fit the list are not kept'); eq(pack(st, 'seoul').haveFiles, 0, 'nothing wrong kept');
  spoil = ''; await s.do('sync', '4'); st = await state(s);
  eq(st.error, '', 'goes on'); eq(pack(st, 'base').haveFiles, pack(st, 'base').files, 'base whole'); eq(pack(st, 'seoul').haveBytes, 5, 'Seoul whole'); eq(pack(st, 'north').haveFiles, 0, 'nothing unasked');
  assert.ok(st.chosen && st.online && !st.running && st.free > 0); s.end();
  // Without a network, after a new start, with a write that never ended
  fs.writeFileSync(path.join(dir, 'store/ab/' + 'ab'.repeat(10) + '.1.part'), 'x');
  down = true; s = open(dir); hits = [];
  eq(await s.do('answer', base), 'index.html <html data-build="aaaaa1">', 'opens offline');
  eq(await s.do('answer', base + 'assets/index-12345678.js'), 'assets/index-12345678.js main', 'the code offline');
  eq(await s.do('answer', base + 'models/khs/hall.glb'), 'models/khs/hall.glb failed', 'what is not here fails');
  eq((await state(s)).online, false, 'knows that it is offline'); eq(fs.readdirSync(path.join(dir, 'store/ab')).filter(f => f.endsWith('.part')).length, 0, 'cleans up');
  // A new version: only what changed is loaded, what is gone is dropped
  down = false; build({ ...first, build: 'bbbbb2', 'data/a.json': '{"a":2}', 'models/heroes/n-tower.glb': 'seoul 2' });
  await s.do('refresh'); hits = []; await s.do('sync', '4'); st = await state(s);
  assert.deepEqual(hits.filter(f => !/\.id$|app-files/.test(f)).sort(), ['data/a.json', 'index.html', 'models/heroes/n-tower.glb'], name + ': only the changed files'); eq(st.build, 'bbbbb2', 'new list');
  eq(await s.do('answer', base + 'data/a.json?' + key('{"a":1}')), 'null', 'an old key is not answered with new bytes');
  eq(await s.do('answer', base + 'data/a.json?' + key('{"a":2}')), 'data/a.json {"a":2}', 'the new one');
  const stored = () => fs.readdirSync(path.join(dir, 'store'), { recursive: true }).filter(f => /[0-9a-f]{20}$/.test(f)).length, distinct = ids => new Set([...parse(fs.readFileSync(path.join(dist, 'app-files.txt'), 'utf8')).files.values()].filter(f => ids.includes(PACKS[f.pack][0])).map(f => f.hash)).size;
  eq(stored(), distinct(['base', 'seoul']), 'the old ones are gone');
  // Simulate stopping between the two renames on a JVM that cannot
  // replace paths directly. A completed choice wins over its backup.
  if (name === 'android') {
    s.end();
    fs.renameSync(path.join(dir, 'list.txt'), path.join(dir, 'list.txt.previous'));
    fs.writeFileSync(path.join(dir, 'packs.txt.previous'), 'north,');
    down = true;
    s = open(dir);
    eq(await s.do('answer', base), 'index.html <html data-build="bbbbb2">', 'updated page offline');
    eq(pack(await state(s), 'seoul').want, true, 'last installed selection');
    assert.ok(!fs.existsSync(path.join(dir, 'packs.txt.previous')));
    const choices = path.join(dir, 'packs.txt');
    fs.renameSync(choices, choices + '.saved');
    fs.mkdirSync(choices);
    try {
      assert.match(await s.do('choose', 'north'), /^threw /);
      eq(pack(await state(s), 'seoul').want, true, 'failed selection is not published');
    } finally {
      fs.rmdirSync(choices);
      fs.renameSync(choices + '.saved', choices);
    }
    down = false;
  }
  // The site has a new version, but its list is not there yet: no mixing
  fs.writeFileSync(path.join(dist, 'index.html.id'), 'ccccc3'); await s.do('refresh');
  eq(await s.do('answer', base), 'null', 'the page comes from the site'); eq(await s.do('answer', base + 'korea/x.json'), 'null', 'no key, no answer');
  eq(await s.do('answer', base + 'korea/x.json?' + key('x')), 'korea/x.json x', 'the same bytes are still good');
  fs.writeFileSync(path.join(dist, 'index.html.id'), 'bbbbb2'); await s.do('refresh');
  // Giving a pack back
  await s.do('remove', 'seoul'); st = await state(s);
  eq(pack(st, 'seoul').haveFiles, 0, 'removed'); eq(pack(st, 'seoul').want, false, 'and not wanted'); eq(pack(st, 'base').haveFiles, pack(st, 'base').files, 'the rest stays');
  s.end();
}
await cases('desktop', desktop);
const jdk = spawnSync('javac', ['-version']).status === 0;
if (jdk || process.argv.includes('--java')) {
  const src = 'apps/android/app/src/main/java/io/github/yjyu/koop/Files.java';
  execFileSync('javac', ['-d', classes, src, 'tests/app-files/io/github/yjyu/koop/Driver.java'], { stdio: 'pipe' });
  await cases('android', android);
}
site.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log(`[PASS] app files: the list and its packs, keys, kept files, offline start, updates, giving packs back (desktop${jdk ? ', android' : ''})`);

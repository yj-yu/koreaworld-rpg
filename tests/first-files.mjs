// The first minute: what is fetched first, what waits for it, and the joined prop models.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';

const asked = [], held = new Map();
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, querySelector: () => ({}) };
globalThis.localStorage = { getItem: () => null };
const answer = u => {
  const f = u.replace(document.baseURI, '');
  return f.endsWith('traffic-core.fmb') ? new Response('x') : fs.existsSync('public/' + f) ? new Response(fs.readFileSync('public/' + f)) : new Response('', { status: 404 });
};
globalThis.fetch = (u, o) => {
  u = String(u); asked.push([u.replace(document.baseURI, ''), o?.priority]);
  return /traffic-core/.test(u) ? new Promise(ok => held.set('cars', () => ok(answer(u)))) : Promise.resolve(answer(u));
};
const src = fs.readFileSync('public/app-ext/first-files.js', 'utf8');
for (const [, f] of src.matchAll(/'((?:data|avatar|avatar-assets|people|npc|models)\/[\w./-]+\.\w+)'/g))
  if (!f.endsWith('traffic-core.fmb')) assert.ok(fs.existsSync('public/' + f), 'missing file ' + f);

const { files } = await import('../public/app-ext/street-files.js');
assert.ok(files.length > 300);
for (const f of files) assert.ok(fs.existsSync('public/' + f), 'missing file ' + f + ': run scripts/street-files.mjs again, or take the line out');
assert.ok(files.reduce((n, f) => n + fs.statSync('public/' + f).size, 0) < 16e6, 'the street list has become too large for a phone line');

const m = await import('data:text/javascript,' + encodeURIComponent(src.replaceAll('import.meta.resolve(url)', 'url')));
const t0 = performance.now();
void m.start();
assert.equal(globalThis.__koopWhen, m.when, 'installed games recognize the live queue by its own function');
assert.equal(await Promise.race([m.when('body', 9e3).then(() => 'body'), m.when('cars', 9e3).then(() => 'cars')]), 'body');
assert.ok(asked.some(([f]) => f === 'avatar-assets/manifest.json') && asked.some(([f]) => f.endsWith('motion.bin')) && asked.some(([f]) => /people-packs\/.*body-f/.test(f)), 'the body comes with its movement and packs');
assert.ok(['avatar/avatar.js', 'npc/npc.js', 'people/player.js', 'people/people.js'].every(f => asked.some(([a]) => a === f)), 'modules come with their imports');
assert.equal(new Set(asked.map(([f]) => f)).size, asked.length, 'nothing twice');
assert.deepEqual([...src.matchAll(/\bimport\(at\('([^']+)/g)].map(m => m[1]).filter(f => /__koopLib|__game/.test(fs.readFileSync('public/' + f, 'utf8'))), [], 'only modules that need nothing run early');
assert.ok(asked.every(([f, p]) => p === 'low' || f === 'people-packs/list.json'), 'the city goes first');
await m.when('cars', 40);
assert.equal(m.arrived('cars'), false, 'a timeout alone cannot start PC traffic');
assert.ok(performance.now() - t0 < 8e3, 'a wait has an end');
while (!held.has('cars')) await new Promise(r => setTimeout(r, 5));
held.get('cars')();
await m.when('cars', 9e3);
assert.equal(m.arrived('cars'), true);
globalThis.__game = { streamer: { stats: () => ({ inFlight: 1, queued: 0 }) } };
const t1 = performance.now(); await m.when('calm', 300);
assert.ok(performance.now() - t1 >= 290, 'a busy city holds the rest back, up to the limit');
globalThis.__game.streamer.stats = () => ({ inFlight: 0, queued: 0 });
await m.when('calm', 9e3);
assert.ok(performance.now() - t1 < 3e3);

// The joined file gives the same models as the single ones, once each.
const models = ['seoul-park-bench', ...JSON.parse(fs.readFileSync('public/data/rooftop-props-meta.json')).files].filter(f => fs.existsSync(`public/models/${f}.glb`)).slice(0, 6);
const parts = models.map(f => fs.readFileSync(`public/models/${f}.glb`)), head = Buffer.from(JSON.stringify(models.map((f, i) => [f, parts[i].length]))), size = Buffer.alloc(4);
size.writeUInt32LE(head.length);
const pack = Buffer.concat([size, head, ...parts]);
const { loadGlbPack, loadGlbGeometries, readGlb, consumeGlb } = await import('../src/glb-lite.js');
globalThis.fetch = async u => String(u) === 'pack' ? new Response(gzipSync(pack)) : String(u) === 'cut' ? new Response(pack.subarray(0, -9)) : new Response(fs.readFileSync('public/models/' + u + '.glb'));
const take = await loadGlbPack('pack');
for (const f of models) {
  const bytes = take(f), own = bytes.slice(0);
  const a = await readGlb(bytes), b = await loadGlbGeometries(f), c = await consumeGlb(own);
  assert.ok(bytes.byteLength, 'a borrowed file can be read again');
  if (ArrayBuffer.prototype.transfer) assert.equal(own.byteLength, 0);
  for (const k in a) assert.deepEqual(c[k].attributes.position.array, a[k].attributes.position.array, f);
  assert.deepEqual(Object.keys(a), Object.keys(b));
  for (const k in a) assert.deepEqual(a[k].attributes.position.array, b[k].attributes.position.array, f);
  assert.equal(take(f), null);
}
const broken = new ArrayBuffer(12);
await assert.rejects(consumeGlb(broken), /Truncated GLB header/);
if (ArrayBuffer.prototype.transfer) assert.equal(broken.byteLength, 0);
assert.equal((await loadGlbPack('cut'))(models[0]), null, 'a cut file is not used');
console.log('PASS: first files in order, waits end, joined prop models');
process.exit(0);

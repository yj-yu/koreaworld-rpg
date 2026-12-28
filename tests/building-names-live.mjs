// Block numbers and tower names outside Seoul in play (src/apt-numbers.js and public/props-ext/sign-extras.js with
// public/props-ext/building-names/): Seoul asks for nothing and looks as before, a province shows mapped numbers or a blank wall.
// Run: node tests/building-names-live.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { placeNumbers, placeNumbersSteps } from '../src/apt-numbers.js';
import { createBlockNumbers } from '../public/props-ext/building-names/numbers.js';
import { TILE } from '../public/props-ext/building-names/codec.js';

// sign-extras.js brings some fifty other layers with it. Only the tower names are wanted here, so their imports never answer
const extras = new URL('../public/props-ext/sign-extras.js', import.meta.url);
const { createTowerNames } = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(extras, 'utf8')
  .replace(/import\('([^']+)'\)/g, (_, f) => f.includes('building-names') ? `import('${new URL(f, extras)}')` : 'new Promise(() => {})')
  .replace(/from '(\.[^']+)'/g, (_, f) => `from '${new URL(f, extras)}'`)));

const settle = () => new Promise(r => setTimeout(r, 20));
const slab = (x, z, h, w = 60, d = 14) => ({ k: 1, pts: [x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2], x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top: h });
const words = items => { const out = []; let w = ''; for (const it of items) if (it.g < 10) w += it.g; else { out.push(w); w = ''; } return out; };

// tiles: one request each, let go, a broken one gives up as blank and is asked again on a later visit
{
  const asked = []; let time = 0, broken = true;
  const T = createBlockNumbers(async f => { asked.push(f); if (f === 'index.json') return { size: TILE, tiles: ['0_0', '1_0'] }; if (f === 't_1_0.json' && broken) throw Error('504'); return { 33: [510, 520, 101] }; }, () => time);
  assert.equal(T.cell(1, 1), undefined); T.cell(2, 2); await settle();
  assert.deepEqual(T.cell(1, 1), [[510, 520, 101]]); assert.deepEqual(T.cell(2, 2), []);
  assert.deepEqual(asked, ['index.json', 't_0_0.json']);
  T.cell(1, 40); await settle(); assert.deepEqual(T.cell(1, 40), []); assert.equal(asked.length, 2, 'a tile the index does not list is not asked for');
  for (let i = 0; i < 3; i++) { T.cell(33, 1); T.cell(33, 1); await settle(); if (i < 2) assert.equal(T.cell(33, 1), undefined); time += 5e3; }
  assert.deepEqual(T.cell(33, 1), [], 'blank after three tries'); assert.equal(asked.filter(f => f === 't_1_0.json').length, 3);
  for (let i = 5; i < 12; i++) T.cell(i * 32, 0);
  assert.equal(T.size, 4); await settle(); broken = false; T.cell(33, 1); await settle(); assert.deepEqual(T.cell(33, 1), [[TILE + 510, 520, 101]]);
  T.dispose(); assert.equal(T.size, 0); assert.deepEqual(T.cell(1, 1), []);
}

// the layer: mapped numbers only, blank otherwise, and the Seoul rule untouched
{
  const a = slab(100, 100, 45), b = slab(100, 160, 45), c = slab(100, 220, 17), H = () => 0, bAt = () => [], own = [a, b, c];
  const kr = (points, more) => placeNumbers({ coll: own, bAt, H, kr: true, tx: 0, tz: 0, real: () => points, ...more });
  const it = kr([[100, 100, 1203], [90, 220, 7], [300, 300, 101]]);
  assert.deepEqual(words(it), ['1203', '1203', '7', '7'], 'both ends, and nothing on the block without a number or off the map');
  assert.ok(it.every(i => i.r <= 350) && it.filter(i => i.y === 45 - 4.8).every(i => i.sc === 1) && it.filter(i => i.y === 17 - 4.8).every(i => i.sc < .6));
  assert.ok(it.slice(0, 5).every(i => Math.abs(i.x - 130.08) < 1e-9 && Math.abs(i.yaw - Math.PI / 2) < 1e-9), 'in front of the end wall');
  assert.deepEqual(kr([]), []);
  assert.deepEqual(words(kr([[100, 100, 101]], { bAt: () => [slab(138, 100, 60, 14, 20)] })), ['101'], 'an end wall behind a taller building stays blank');
  assert.deepEqual(kr([[100, 100, 101]], { H: () => 40 }), [], 'a low block on high ground');
  const never = () => assert.fail('Seoul asks for no tile');
  assert.deepEqual(placeNumbers({ coll: own, bAt, H, kr: false, real: never }), placeNumbers({ coll: own, bAt, H, kr: false }));
  let points; const g = placeNumbersSteps({ coll: own, bAt, H, kr: true, tx: 0, tz: 0, real: () => points });
  assert.equal(g.next().value, 'wait'); assert.equal(g.next().value, 'wait'); points = [[100, 100, 101]]; let r; while (!(r = g.next()).done); assert.equal(r.value.length, 8);
}

// the densest chunks of the country fit the 800 glyphs of the mesh around a player who stands among them
{
  const read = f => JSON.parse(fs.readFileSync(new URL('../public/data/building-names/' + f, import.meta.url)));
  let most = 0;
  for (const id of read('index.json').tiles) for (const cell of Object.values(read(`t_${id}.json`))) most = Math.max(most, cell.length / 3);
  const own = [], points = [];
  for (let i = 0; i < most; i++) { const x = i % 10 * 50 + 25, z = Math.floor(i / 10) * 500 / Math.ceil(most / 10) + 10; own.push(slab(x, z, 45, 40, 10)); points.push([Math.round(x), Math.round(z), 1000 + i]); }
  const it = placeNumbers({ coll: own, bAt: () => [], H: () => 0, kr: true, tx: 0, tz: 0, real: () => points });
  const perM2 = it.length / 25e4, seen = perM2 * Math.PI * it[0].r ** 2;
  assert.ok(most > 40 && seen <= 701, `${most} blocks in one chunk, ${Math.round(seen)} glyphs in reach`);
}

// tower names: the second list comes with the first step outside Seoul and joins the same mesh
{
  const asked = [], box = { chunks: { '0,0': 1 }, origin: { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 } }, meshes = [];
  const lists = { 'tower-names.json': [[100, 100, 1, 0, 20, 12, 60, '서울타워']], 'towers.json': [[5000, 100, 1, 0, 20, 12, 60, '센텀T타워']] };
  globalThis.document = { baseURI: 'http://game/' };
  globalThis.requestAnimationFrame = f => setTimeout(f, 0); globalThis.cancelAnimationFrame = clearTimeout;
  globalThis.fetch = async u => { const f = String(u).split('/').pop(); asked.push(f); if (!lists[f]) throw Error(f); return { ok: true, json: async () => lists[f] }; };
  globalThis.__game = { manifest: box };
  const drawn = []; // names of the last mesh
  const deps = { atlas: {}, line: (_, __, P, ___, ____, text) => { P.push(0, 0, 0); drawn.push(text); }, legendMesh: (_, __, ___, ____, name) => ({ name, geometry: { attributes: { color: { array: [] } }, dispose() {} }, removeFromParent() {} }) };
  const scene = { userData: {}, add: m => meshes.push(m.name) }, T = createTowerNames(deps, scene, () => 0);
  await settle(); T.update(100, 100); await settle(); await settle();
  assert.ok(drawn.length && drawn.every(n => n === '서울타워') && !asked.includes('towers.json'), 'Seoul loads its own list only');
  drawn.length = 0; T.update(5000, 100); await settle(); await settle(); T.update(5000, 100); await settle(); await settle();
  assert.ok(drawn.length && drawn.every(n => n === '센텀T타워'), String(drawn)); assert.equal(asked.filter(f => f === 'towers.json').length, 1);
  assert.deepEqual([...new Set(meshes)], ['tower-names'], 'one mesh');
}
console.log('[PASS] building-names-live');
process.exit(0);

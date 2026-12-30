// Road signs outside Seoul in play (public/props-ext/route-shields.js with public/props-ext/road-signs/): nothing is asked for on the
// Seoul map and its signs stay as they were, a province fills the same mesh, tiles are few and let go, a failed tile is asked for again.
// Run: node tests/road-signs-live.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSignTiles } from '../public/props-ext/road-signs/tiles.js';
import { boardLines, boardHeight, beside, HALF } from '../public/props-ext/road-signs/boards.js';
import { TILE } from '../public/props-ext/road-signs/codec.js';
import { createRouteShields } from '../public/props-ext/route-shields.js';

const settle = () => new Promise(r => setTimeout(r, 30));

// tiles
{
  const asked = [], tile = { s: [[10, 10, 0, 40, 'n3']], b: [] };
  let time = 0, broken = true;
  const T = createSignTiles(f => { asked.push(f); return f === 'index.json' ? Promise.resolve({ size: TILE, tiles: ['0_0', '1_0'] }) : f === '1_0.json' && broken ? Promise.reject(Error('504')) : Promise.resolve(tile); }, () => time);
  const count = (x, z) => { let n = 0; T.near(x, z, 1000, s => { n += s.length; }); return n; };
  assert.equal(count(8000, 8000), 0); await settle();
  assert.equal(T.version, 1); assert.equal(count(8000, 8000), 1);
  assert.deepEqual(asked, ['index.json', '0_0.json'], 'one tile in the middle of it');
  count(8000, 40000); await settle(); assert.equal(asked.length, 2, 'a tile the index does not list is not asked for');
  count(24000, 8000); await settle(); const v = T.version; count(24000, 8000); await settle();
  assert.equal(asked.filter(f => f === '1_0.json').length, 1, 'no request at every step after a failure');
  broken = false; time = 2e4; assert.notEqual(T.version, v, 'a player who stands still gets the signs too');
  count(24000, 8000); await settle(); assert.equal(count(24000, 8000), 1);
  for (let i = 5; i < 12; i++) count(i * TILE + 8000, 8000);
  assert.ok(T.size <= 4); T.dispose(); assert.equal(T.size, 0);
}

// what a board reads
assert.deepEqual(boardLines({ name: '진주IC', ref: '23', dest: ['진주', '사천'], km: 0 }).map(l => l[0]), ['진주  사천', '진주IC', '23번 출구']);
assert.deepEqual(boardLines({ name: '진주IC', ref: '23', dest: [], km: 1 }).map(l => l[0]), ['진주IC', '1 km']);
assert.ok(boardHeight(boardLines({ name: '', ref: '', dest: ['가', '나', '다'], km: 0 })) < 3 && beside(6) - HALF >= 7, 'beside the road, not over it');

// the drawing, with the real files
const root = new URL('../public/', import.meta.url), asked = [];
globalThis.document = { baseURI: 'http://game/' };
globalThis.fetch = async u => { const f = new URL(u).pathname.slice(1); asked.push(f); return { ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(f, root))) }; };
const { origin: O, chunks } = JSON.parse(fs.readFileSync(new URL('chunks/manifest.json', root)));
globalThis.__game = { manifest: { chunks }, streamer: { committedCount: 0 } };
const buffer = n => ({ array: new Float32Array(n) });
let texts = [];
const deps = {
  atlas: { solidUv: () => [.5, .5] },
  line: (atlas, uv, P, U, I, s) => { texts.push(s); const v = P.length / 3; for (const _ of s) { P.push(...Array(12).fill(0)); U.push(...Array(8).fill(0)); I.push(v, v + 1, v + 2, v, v + 2, v + 3); } },
  legendMesh: (atlas, P, U, I, name) => ({ name, tris: I.length / 3, geometry: { attributes: { color: buffer(P.length), aSgEm: buffer(P.length / 3) }, dispose() {} }, removeFromParent() { shown.delete(this); } }),
};
const shown = new Set(), api = createRouteShields(deps, { add: m => shown.add(m) }, () => 0);
const at = async (lat, lon) => { const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz; for (let i = 0; i < 4; i++) { texts = []; api.update(x, z); await settle(); } return [...shown]; };
await settle();
{
  const own = JSON.parse(fs.readFileSync(new URL('data/route-shields.json', root))).s, x = (126.978 - O.lon) * O.kx, z = -(37.5665 - O.lat) * O.kz;
  api.update(x, z);
  assert.deepEqual(texts, own.filter(r => (r[0] - x) ** 2 + (r[1] - z) ** 2 <= 1e6).map(r => r[5].slice(1)), 'Seoul draws its own rows only');
  assert.ok(texts.length && shown.size === 1); await settle();
  assert.deepEqual(asked, ['data/route-shields.json'], 'nothing of the provinces is asked for in Seoul');
}
const jinju = await at(35.158, 128.1131);
assert.ok(jinju.length === 1 && jinju[0].name === 'route-shields', 'the provinces fill the mesh of Seoul: no draw call more');
assert.ok(jinju[0].tris < 20000, jinju[0].tris + ' triangles');
assert.ok(asked.filter(f => /road-signs\/-?\d/.test(f)).length <= 4);
globalThis.__game.streamer.committedCount = 80; texts = []; api.update((128.1131 - O.lon) * O.kx, -(35.158 - O.lat) * O.kz);
assert.ok(['진주IC', '23번 출구'].every(s => texts.includes(s)), texts.join());
const seoul = await at(37.5665, 126.978); assert.equal(seoul.length, 1);
api.dispose(); assert.equal(shown.size, 0);
console.log(`[PASS] road signs in play: Seoul untouched, ${jinju[0].tris} triangles in the one mesh at Jinju interchange, tiles released`);

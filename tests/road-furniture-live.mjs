// The runtime of the street signs outside Seoul: what it downloads and when, how much it draws, how it leaves
// (public/props-ext/road-furniture.js, public/props-ext/road-furniture-tiles.js, public/props-ext/sign-extras.js). Run: node tests/road-furniture-live.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { deps, grid, ground } from './helpers/furniture-world.mjs';
import { createFurnitureTiles, REACH } from '../public/props-ext/road-furniture-tiles.js';
import { encodeTile } from '../public/props-ext/road-furniture-core.js';
import { waysNear } from '../scripts/road-furniture/ways.mjs';

const rest = () => new Promise(r => setTimeout(r, 20)), dir = new URL('../public/data/', import.meta.url);
const bytes = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

{ // tiles
  const asked = []; let broken = true, clock = 1, told = 0;
  const T = createFurnitureTiles(async f => {
    asked.push(f);
    if (f === 'road-furniture/index.json') return { tiles: ['1_1', '5_5'] };
    if (broken) throw Error('offline');
    return bytes(encodeTile('1_1', { hump: [[24000, 24000, 0]] }));
  }, () => told++, () => clock);
  const box = [23900, 23900, 24100, 24100];
  T.follow(24000, 24000);
  assert.equal(T.rows('hump', ...box), null, 'on its way');
  await rest();
  assert.deepEqual(asked, ['road-furniture/index.json', 'road-furniture/1_1.bin']); assert.deepEqual(T.rows('hump', ...box), [], 'a failed tile does not hold the estimates back');
  broken = false; T.follow(24000, 24000); await rest(); assert.equal(asked.length, 2, 'no retry at once');
  clock = 20000; T.follow(24000, 24000); await rest();
  assert.equal(T.rows('hump', ...box).length, 1); assert.equal(told, 1);
  T.follow(8000, 24000); await rest(); assert.equal(asked.length, 3, 'a tile without points is not requested');
  T.follow(300000, 300000); assert.equal(T.size, 1, 'left behind'); assert.deepEqual(T.rows('hump', ...box), []);
  T.dispose();
  console.log('[PASS] tiles come near the player, retry and go');
}
{ // the densest places of each kind, on the real streets
  globalThis.document = { baseURI: 'http://game/' };
  globalThis.__game = { streamer: { ...grid, roadWaysAround: waysNear, roadSegsAround: (x, z, r) => waysNear(x, z, r).filter(w => w.c <= 5).flatMap(w => w.pts.slice(1).map((b, i) => ({ c: w.c, w: w.w, ax: w.pts[i][0], az: w.pts[i][1], bx: b[0], bz: b[1] }))) }, st: { pos: null }, surfaceAt: (x, z, y) => y - 2 };
  const asked = [];
  const get = async f => { asked.push(f); const b = fs.readFileSync(new URL(f, dir)); return f.endsWith('.json') ? JSON.parse(b) : bytes(b); };
  const { createRoadFurniture } = await import('../public/props-ext/road-furniture.js');
  const src = JSON.parse(fs.readFileSync(new URL('../data/road-furniture/points.json', import.meta.url)));
  const busiest = (k, r) => src.points[k].map(p => [src.points[k].filter(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < r).length, p]).sort((a, b) => b[0] - a[0])[0][1];
  const scene = new THREE.Scene(), api = createRoadFurniture(deps, scene, ground, get), worst = {};
  for (const [k, r] of [['stop', 700], ['bar', 800], ['entrance', 500]]) {
    const [x, z] = busiest(k, r);
    api.update(x, z); await rest(); api.update(x, z);
    const tris = scene.children.reduce((s, m) => s + m.geometry.index.count / 3, 0);
    assert.equal(scene.children.length, 1, 'one draw');
    assert.ok(tris > 0 && tris < 2e4, `${k}: ${tris} triangles`);
    for (const m of scene.children) { const n = m.geometry.attributes.position; assert.ok(m.geometry.index.array.every(i => i < n.count) && n.array.every(Number.isFinite)); }
    worst[k] = tris;
  }
  assert.ok(asked.length <= 1 + 3 * 4, 'only tiles in reach');
  const [hx, hz] = busiest('hump', 260);
  assert.equal(scene.userData.mappedHumpRows(Math.floor(hx / 500), Math.floor(hz / 500)).length, 0, 'nothing is known of a far tile');
  api.update(hx, hz); await rest();
  assert.ok(scene.userData.mappedHumpRows(Math.floor(hx / 500), Math.floor(hz / 500)).length > 0);
  api.show(false); assert.ok(scene.children.every(m => !m.visible));
  api.dispose(); assert.equal(scene.children.length, 0); assert.equal(scene.userData.mappedHumpRows, undefined);
  console.log('[PASS] one draw, triangles at the busiest places', JSON.stringify(worst));
}
{ // speed-humps.js lays mapped humps where they are and keeps its guesses off that street
  globalThis.fetch = async () => ({ ok: true, json: async () => [[9e5, 9e5, 1, 0, 20, 20]] }); // one school zone, far away
  const { createSpeedHumps } = await import('../public/props-ext/speed-humps.js');
  const way = z => ({ c: 5, w: 5, pts: [[10, z], [490, z]] }), ways = [way(100), way(300)], scene = new THREE.Scene();
  globalThis.__game = { st: { pos: null }, streamer: { roadsOfChunk: () => ways, roadWaysAround: () => ways, isChunkLoaded: () => true, collider: { roadAt: () => 5, kindAt: () => 1, sidewalkAt: () => -1e9 } } };
  const interval = globalThis.setInterval, rows = () => scene.userData.speedHumpRows(0, 0);
  let tick, humps;
  try {
    globalThis.setInterval = fn => { tick = fn; };
    humps = createSpeedHumps(deps, scene);
  } finally { globalThis.setInterval = interval; }
  await rest();
  const guessed = rows().map(r => [r[0], r[2]]);
  assert.ok(guessed.length > 0);
  // No draw between these moves. Each placement replaces the pending range.
  for (const x of [250, 50, 1200, 250]) {
    globalThis.__game.st.pos = { x, z: 200 };
    tick();
    const mesh = scene.getObjectByName('speed-humps');
    const count = guessed.filter(([a, b]) => (a - x) ** 2 + (b - 200) ** 2 <= 260 ** 2).length;
    assert.equal(humps.count, count);
    if (count) assert.deepEqual(mesh.instanceMatrix.updateRanges, [{ start: 0, count: count * 16 }]);
    else assert.equal(mesh, undefined);
  }
  globalThis.__game.st.pos = null;
  humps.dispose();
  const run = async mapped => { const s = new THREE.Scene(), h = createSpeedHumps(deps, s); if (mapped !== undefined) s.userData.mappedHumpRows = Object.assign(() => mapped, { version: () => 1 }); await rest(); const r = s.userData.speedHumpRows(0, 0); h.dispose(); return r; };
  assert.equal(await run(null), null, 'waits for the tile');
  assert.deepEqual((await run([])).map(r => [r[0], r[2]]), guessed, 'a chunk without mapped humps is as before');
  const got = (await run([[222, 101, 0]])).map(r => [r[0], r[2]]);
  assert.deepEqual(got, [[222, 100], ...guessed.filter(q => q[1] === 300)]);
  console.log('[PASS] mapped humps in speed-humps.js');
}
{ // Seoul does not load any of it
  const text = fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8');
  assert.match(text, /rfAsked \|\| !P \|\| inSeoul\(P\.x, P\.z\)\) return;/); assert.match(text, /rf\?\.dispose\(\)/);
  assert.equal(text.match(/road-furniture\.js'\)/g).length, 1, 'one lazy import');
  assert.ok(!fs.readFileSync(new URL('../public/app-ext/street-files.js', import.meta.url), 'utf8').includes('road-furniture'), 'not among the first files');
  assert.ok(REACH >= 800, 'the reach of the farthest sign');
  console.log('[PASS] loaded outside Seoul only');
}
process.exit(0);

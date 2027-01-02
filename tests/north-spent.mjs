// Northern scenes empty what they made and dropped, instead of leaving it for the browser's clean up (tests/flight-waste.mjs
// measures that in a real flight over Pyongyang). Only arrays the code made itself and nobody else holds.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { json, emptied, terrainReader } from '../public/app-ext/north-world.js';
import { createRelief } from '../public/app-ext/north-land.js';

assert.equal(typeof ArrayBuffer.prototype.transfer, 'function', 'this Node can empty a buffer');

// 1. A text file read once.
{
  const file = new TextEncoder().encode('{"rows":[1,2,3]}').buffer;
  assert.deepEqual(json(file), { rows: [1, 2, 3] });
  assert.equal(file.byteLength, 0, 'the bytes of a parsed file left memory');
  emptied(null); emptied(file); emptied(new Uint8Array(4)); // nothing to do, and a view is not a file
}

// 2. One terrain tile: the answer is whole, the working water grid is gone.
{
  const M = 16000, cell = 40, n = M / cell + 1;
  const values = new Int16Array(n * n), cover = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, wet = i > 9 && i < 16; // a river 240 m wide
    cover[k] = wet ? 3 : 2;
    values[k] = wet ? 12 : 40 + ((i * 7 + j * 3) % 50);
  }
  const field = { cell, res: cell, n, values, cover };
  const made = [], F = globalThis.Float32Array;
  globalThis.Float32Array = new Proxy(F, { construct(t, a) { const r = Reflect.construct(t, a); made.push(r); return r; } });
  let tile;
  try {
    tile = await terrainReader(async () => field, { grade() {} }, () => {})(0, 0);
  } finally { globalThis.Float32Array = F; }
  const grids = made.filter(a => a.length === 105 * 105 || a.byteLength === 0);
  assert.equal(tile.heights.length, 105 * 105, 'the caller gets the heights');
  assert.equal(tile.cover.length, 105 * 105);
  assert.ok(tile.heights.some(v => v > 19) && tile.heights.some(v => v < 6), 'land and river bed are both there');
  assert.ok(tile.lake?.pos.length > 0 && tile.lake.idx.length > 0, 'the river has its own mesh numbers');
  assert.ok(tile.lake.pos.every(Number.isFinite));
  assert.equal(grids.filter(a => a.byteLength === 0).length, 1, 'only the water levels were emptied');
  assert.equal(values.byteLength, n * n * 2, 'the cached field is left alone');
  assert.equal(cover.byteLength, n * n);
}

// 3. A relief patch: grids emptied after the shapes are made, vertex lists given up, index lists kept.
{
  class Attr { constructor(array) { this._a = array; this._own = null; } }
  class Geometry { constructor() { this.attributes = {}; this.index = null; } setAttribute(k, a) { this.attributes[k] = a; } setIndex(a) { this.index = a; } dispose() {} }
  globalThis.__game = { THREE: { BufferGeometry: Geometry, BufferAttribute: Attr, Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; } } } };
  const N = 16000 / 40 + 1, values = new Int16Array(N * N), cover = new Uint8Array(N * N);
  for (let k = 0; k < N * N; k++) { const wet = k % N > 100 && k % N < 110; cover[k] = wet ? 3 : 1; values[k] = wet ? 8 : 60 + k % 31; }
  const field = { cell: 40, res: 40, n: N, values, cover };
  const qW = 8, h = {
    x0: 0, z0: 0, qW, sq: new Uint8Array(qW * qW), qC: new Uint8Array(qW * qW), mT: new Set(), sv: new Map(), iA: {},
    source: { heights: new Float32Array((qW + 1) ** 2).fill(30), cover: new Uint8Array((qW + 1) ** 2), nx: qW + 1 },
    mat: { emissive: { getHex: () => 0, setHex() {} } },
  };
  const segment = (o, p, n, hide) => { if (hide) o.sv.set(p, 1); else o.sv.delete(p); };
  const scene = { list: new Set(), add(m) { this.list.add(m); }, remove(m) { this.list.delete(m); } };
  const seen = [];
  const build = (s, ov, o) => {
    // What the real builder reads: everything is still there at this moment.
    assert.equal(ov.heights.length, 251 * 251); assert.equal(ov.cover.length, 251 * 251);
    assert.ok(ov.heights.every(Number.isFinite));
    seen.push({ ov, sum: ov.heights.reduce((a, b) => a + b, 0) });
    const idx = new Uint32Array(250 * 250 * 6).fill(1), g = new Geometry();
    o.mask(idx);
    for (const k of ['position', 'color', 'normal']) g.setAttribute(k, new Attr(new Float32Array(251 * 251 * 3)));
    const iA = new Attr(idx); g.setIndex(iA);
    const mesh = { geometry: g }; s.add(mesh);
    return { mesh, mat: { dispose() {}, emissive: h.mat.emissive }, idx, sv: new Map(), iA, x0: ov.x0, z0: ov.z0 };
  };
  const relief = createRelief({ scene, horizon: () => h, field: async () => field, surf: { terrainAt: () => true }, build, segment, hook() {}, lakeMat: {}, water: () => null });
  await relief.update(7000, 7000);
  assert.equal(seen.length, 1);
  assert.ok(seen[0].sum > 0);
  assert.equal(seen[0].ov.heights.byteLength, 0, 'the height grid of the patch left memory once both shapes were made');
  assert.equal(seen[0].ov.cover.byteLength, 0, 'and its land cover');
  assert.equal(values.byteLength, N * N * 2, 'the cached field is left alone');
  assert.equal(h.source.heights.byteLength, (qW + 1) ** 2 * 4, 'and the overview');
  const [ground, water] = [...scene.list];
  assert.ok(ground && water, 'ground and river are both drawn');
  for (const g of [ground.geometry, water.geometry]) {
    for (const a of Object.values(g.attributes)) { assert.ok(a._own === a._a && a._a.byteLength > 0, 'a vertex list is given up, not emptied here'); }
    assert.equal(g.index._own, null, 'the index list stays a normal array: tile masks rewrite it');
  }
  // The next patch replaces this one and goes through the same steps.
  await relief.update(9000, 7000);
  assert.equal(seen.length, 2);
  assert.equal(seen[1].ov.heights.byteLength, 0);
  assert.equal(scene.list.size, 2, 'the former patch was removed');
  relief.dispose();
  assert.equal(scene.list.size, 0);
  delete globalThis.__game;
}

// 4. Where the page alone can show it: the files of a district and the grids behind a streamed terrain tile.
const nw = fs.readFileSync(new URL('../public/app-ext/north-world.js', import.meta.url), 'utf8');
const ks = fs.readFileSync(new URL('../public/app-ext/korea-stream.js', import.meta.url), 'utf8');
assert.ok(!/JSON\.parse\(td\.decode\((?!buf\)\);\n  emptied)/.test(nw), 'every text file goes through json()');
assert.ok(nw.includes('if(d.detail.get(hash)!==job)return emptied(buf);'), 'a fine model file that arrives after its place was left');
assert.ok(nw.includes('emptied(job.data?.buffer);'), 'fine model files of a district that was left');
assert.ok(nw.includes('d.own=d.pack?models:null;') && nw.includes('emptied(d.own);') && nw.includes('if(d.pack)emptied(models);'), 'only a district\'s own pack is emptied, never the shared ones');
assert.ok(!nw.includes('d.city.dispose()') && !nw.includes('d.city?.dispose();\n        releaseDetail'), 'every district leaves through leaveCity()');
assert.ok(ks.includes('for (const a of [heights, cover]) if (a.buffer instanceof ArrayBuffer && a.byteLength === a.buffer.byteLength) a.buffer.transfer?.(0);\n      return tile;'), 'the grids behind a northern terrain tile');
console.log('[PASS] north spent: parsed files, terrain and relief grids emptied, shared and cached data kept');

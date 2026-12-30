// Walk from the moon arch to the water at Wollyubong with the external
// terrain service blocked. The whole 20 m rim belongs to both tiles.
import assert from 'node:assert/strict';
import { readFileSync as read, existsSync } from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { decodeDemPatches, patchHeight } from '../src/dem-patches.js';
import { level, traced } from '../public/app-ext/chogang.js';

const way = { x0: 79636, z0: 147631, x1: 81635, z1: 148154 };
const crossing = [80581, 147870, 80543, 147865];
assert.ok(traced(way, ...crossing), 'centre line below pavilion');
assert.ok(traced(way, ...crossing.slice(2), ...crossing.slice(0, 2)), 'both directions');
assert.ok(!traced({ ...way, x1: 80581 }, ...crossing), 'side channel');
assert.ok(!traced(way, 80228, 148136, 80191, 148105), 'western tie-in');
assert.ok(!traced(way, 80862, 148024, 80886, 148002), 'eastern tie-in');

const local = s => new URL('../public/' + s, import.meta.url);
const manifest = JSON.parse(read(local('chunks/manifest.json')));
const buf = read(local('data/chogang.bin'));
assert.ok(buf.length < 5400);
const ps = decodeDemPatches(Uint8Array.from(buf).buffer);
assert.equal(ps.length, 1);
assert.equal(ps[0].cell, 30);
assert.equal(patchHeight(ps, 80564, 147884)[1], 1);
assert.equal(patchHeight(ps, ps[0].x0, 147884)[1], 0);
assert.equal(patchHeight(ps, ps[0].x0 - 1, 147884), null);

let gets = 0, torn = false;
globalThis.fetch = async url => {
  if (/^https?:/.test(String(url))) return new Response(null, { status: 404 });
  if (url === 'data/chogang.bin') {
    gets++;
    if (torn) return new Response(buf.subarray(0, -1));
  }
  const file = local(url);
  return existsSync(file) ? new Response(read(file)) : new Response(null, { status: 404 });
};
const make = async () => {
  const kr = createKoreaStreamer({ manifest, assetUrl: s => s });
  await kr.readyP;
  return async (x, z, fast) => decodeTerrainTile(await kr.buildTerrain(x, z, undefined, fast), true);
};
const at = (t, x, z) => Math.round((z - t.z0) / 10) * t.n + Math.round((x - t.x0) / 10);
const start = await make();
await start(80, 146, true);
await start(82, 147, true);
assert.equal(gets, 0);

for (const fast of [true, false]) {
  const south = await start(80, 148, fast), north = await start(80, 147, fast);
  const water = new Set();
  for (let z = 147820; z <= 148200; z += 10) {
    for (let x = 80190; x <= 80900; x += 10) {
      const t = z < 148000 ? north : south;
      const q = at(t, x, z);
      if (Math.abs(z - 148000) <= 20) {
        const a = at(north, x, z), b = at(south, x, z);
        assert.equal(north.cover[a], south.cover[b], 'shore ' + [x, z]);
        assert.equal(north.heights[a], south.heights[b], 'bed ' + [x, z]);
      }
      if (t.cover[q] === 3) water.add(z * 1000 + (x - 80000));
    }
  }
  const point = (x, z) => z * 1000 + x - 80000;
  assert.ok(water.has(point(80580, 147850)), 'river between the two banks');
  assert.ok(water.has(point(80450, 148000)) && water.has(point(80680, 148000)) && water.has(point(80870, 148000)), 'both bends');
  assert.ok(!water.has(point(80560, 147880)), 'pavilion');
  assert.ok(!water.has(point(80610, 147820)), 'boardwalk');
  assert.ok(!water.has(point(80500, 147910)), 'sand bar');
  const here = north.heights[at(north, 80560, 147880)];
  assert.ok(here > 150 && here < 158, 'keep the rocky spur');
  assert.ok(water.size > 330 && water.size < 400, 'do not flood the banks');
  const stack = [point(80580, 147850)];
  while (stack.length) {
    const key = stack.pop();
    if (water.delete(key)) stack.push(key-10, key+10, key-10000, key+10000);
  }
  assert.equal(water.size, 0, 'no disconnected pools');
  // The bed grade must leave real lakes and sea cells alone.
  const h = north.heights.slice(), mark = new Uint8Array(h.length).fill(1);
  const lake = new Float32Array(h.length).fill(146);
  level(north.x0, north.z0, north.n, north.cell, h, north.cover, mark, lake);
  assert.deepEqual(h, north.heights);
  mark.fill(0);
  lake.fill(-1e9);
  level(north.x0, north.z0, north.n, north.cell, h, north.cover, mark, lake);
  assert.deepEqual(h, north.heights);
}
assert.equal(gets, 1, 'the two tiles share one request');

torn = true;
const original = await (await make())(80, 147, true);
assert.ok(original.heights[at(original, 80560, 147880)] > 185);
assert.notEqual(original.cover[at(original, 80580, 147850)], 3);
console.log('[PASS] Chogangcheon banks, continuous bed, both maps, offsite, missing samples and shared edges');

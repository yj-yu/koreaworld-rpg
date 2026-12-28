// node tests/nature-estuary-flats.mjs
// The estimated slope in the flats texture also exists over freshwater.
// Only the sea bit in the near/wide pictures makes that slope walkable.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { N, M, LC, LN, readLand, sampleFlat, seaMap } from '../public/nature/sea.js';
import { groundOf, footing, WADE } from '../public/nature/flat-ground.js';
import { flatAt } from '../public/nature/tidal-flats.js';
import { between, reach } from '../public/nature/tides.js';

const publicFile = path => readFileSync(new URL('../public/' + path, import.meta.url));
const { ports } = JSON.parse(publicFile('data/nature/tides.json'));
const lat = z => 37.5665 - z / 110950;
const lon = x => 126.978 + x / 88237.38064104556;

// Check the two resolutions independently, including a sub-cell estuary
// boundary and the strip where the shader blends in the 128 m map.
{
  const data = new Uint8Array(N * (N + M) * 4);
  const u = [-2560, -2560, .1, 1, -16384, -16384, 1 / 128];
  const flat = ((N + 128) * N + M + 128) * 4;
  data.set([0, 255, 255, 255, 204, 255, 255, 255], flat);
  const sample = x => sampleFlat(data, u, x, 0);
  assert.equal(sample(0), null);
  data[(256 * N + 257) * 4 + 3] = 255;
  assert.equal(sample(0), null);
  assert.equal(sample(.005), null, 'below the shader sea threshold');
  assert.deepEqual(sample(5), [.2, 1, 1, 1]);
  assert.deepEqual(sample(10), [.4, 1, 1, 1]);
  assert.equal(sample(20), null);
  assert.equal(sample(2350), null);
  data.fill(255, N * N * 4);
  assert.equal(sample(100), null, 'wide sea cannot override inland water in the centre');
  assert.equal(sample(2350)[3], .5, 'wide sea and partial flat fade');
  assert.equal(sample(2480), null);
  assert.equal(sample(-3000), null);
}

// ESA WorldCover cells as decoded by createSea before detailed tiles arrive.
// A file beyond the coast has no land and is treated as open water.
function coast() {
  const files = new Map();
  return (x, z) => {
    const i = Math.floor(x / LC), j = Math.floor(z / LC);
    const key = i * 4096 + j;
    if (!files.has(key)) {
      try {
        files.set(key, readLand(inflateRawSync(publicFile('korea/lc_' + i + '_' + j + '.bin'))));
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
        files.set(key, null);
      }
    }
    const tile = files.get(key);
    return tile ? tile[Math.floor((z - j * LC) / 40) * LN + Math.floor((x - i * LC) / 40)] : 1;
  };
}

for (const [name, x, z] of [
  ['Haenam', -61060, 325420], ['Seosan', -56860, 73540],
  ['Eulsukdo', 173660, 273980], ['Gwangyang', 69500, 287980],
]) {
  const land = coast();
  const range = 2 * reach(between(ports, lat(z), lon(x)));
  const build = seaMap(x, z, () => -1, land, undefined, (a, b) => flatAt(lat(b), lon(a), range));
  let result;
  do { result = build.next(); } while (!result.done);
  const { data, box, wide } = result.value;
  const u = new Float32Array([...box, ...wide]);
  let blocked = 0, preserved = 0;
  // Sample the 20 m flats at texel centres inside the full-strength near map.
  for (let j = 16; j < 240; j++) for (let i = 16; i < 240; i++) {
    const a = box[0] + i * 20, b = box[1] + j * 20;
    const water = land(a, b);
    if (water < 0) continue;
    const o = ((N + j) * N + M + i) * 4;
    const raw = [data[o] / 255, data[o + 1] / 255, data[o + 2] / 255, data[o + 3] / 255];
    const ground = groundOf(raw, a, b);
    if (ground.firm < .5 || footing(ground, .25, range).depth >= WADE) continue;
    const flat = sampleFlat(data, u, a, b);
    if (!data[(2 * j * N + 2 * i) * 4 + 3]) {
      assert.equal(water, 0);
      assert.equal(flat, null, name + ' inland water');
      blocked++;
    } else {
      assert(flat && raw.every((v, k) => Math.abs(v - flat[k]) < .0001), name + ' marine flat');
      preserved++;
    }
  }
  assert(blocked && preserved, name + ' needs both freshwater and marine samples');
  console.log(name, { blocked, preserved });
}

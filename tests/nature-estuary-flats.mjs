// node tests/nature-estuary-flats.mjs
// The estimated slope in the flats texture also exists over freshwater.
// Only the sea bit in the near/wide pictures makes that slope walkable.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { inflateRawSync } from 'node:zlib';
import * as THREE from 'three';
import { N, M, LC, LN, createSea, readLand, sampleFlat, seaMap } from '../public/nature/sea.js';
import { groundOf, footing, WADE } from '../public/nature/flat-ground.js';
import { createFlatWalk, warning } from '../public/nature/flat-walk.js';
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
        files.set(key, readLand(inflateRawSync(publicFile('korea/lc_' + i + '_' + j + '.bin')), i, j));
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
        files.set(key, null);
      }
    }
    const tile = files.get(key);
    return tile ? tile[Math.floor((z - j * LC) / 40) * LN + Math.floor((x - i * LC) / 40)] : 1;
  };
}

// Sacheon Bay. A low share in either texture is still seawater. At low
// tide a walker here used to miss the warning because shore returned 0.
{
  const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
  const land = coast();
  // Supply the same local files as below through the regional cover hook.
  const korea = { atlas: { lcTiles: [] }, north: { seaMap: () => ({ land }) } };
  globalThis.__game = { manifest: { origin }, streamer: { korea, hasTerrainAt: () => false } };
  globalThis.__koopSea = { tSea: { value: null }, uSea: { value: new Float32Array(24) } };
  const sea = createSea({ THREE, json: async () => ({ ports }) });
  try {
    sea.tick(92740, 283000);
    await flush();
    assert.ok(sea.stats.on);
    const x = 94380, z = 283180;
    assert.equal(land(x, z), 1);
    const ground = groundOf(sea.flat(x, z), x, z);
    const { dry } = footing(ground, .05, sea.stats.tide.range);
    assert.ok(ground.firm >= .5 && dry > .45);
    const shore = sea.at(x, z);
    assert.equal(warning({ rising: true, dry, shore }, {}, 1), 'turned');
    assert.equal(warning({ rising: true, dry: .1, shore }, {}, 1), 'close');
    assert.ok(sea.at(92740, 283120) >= 100, 'offshore distance in the wide estuary map');
    assert.equal(sea.at(92740, 282900), 0, 'freshwater stays outside the tidal area');

    // Before fine terrain arrives the atlas near Incheon has a wet flat
    // over 100 m out. The coarser cell samples a freshwater neighbour.
    sea.tick(-38420, -7020);
    await flush();
    const a = -38860, b = -7000;
    assert.equal(land(a, b), 1);
    const mud = groundOf(sea.flat(a, b), a, b);
    const walk = footing(mud, .05, sea.stats.tide.range);
    assert.ok(mud.firm >= .5 && walk.dry > .45);
    assert.equal(warning({ rising: true, dry: walk.dry, shore: sea.at(a, b) }, {}, 1), 'turned');
    assert.ok(sea.at(a, b) >= 100, 'a coarse freshwater cell cannot erase an offshore warning');

    // A walker 3 m west of the freshwater sample in the Geum estuary is
    // already on a mudflat. The nearest 10 m sample is still a river cell.
    sea.tick(-20980, 173460);
    await flush();
    const pos = { x: -21003, z: 175110 };
    assert.equal(land(pos.x, pos.z), 1);
    assert.equal(land(-21000, pos.z), 0);
    assert.equal(sea.flat(-21000, pos.z), null);
    assert.equal(sea.at(-21000, pos.z, true), 0, 'do not extend a previous tidal step onto a freshwater centre');
    assert.equal(sea.at(pos.x, pos.z), 0, 'leave the farm placement query alone');
    assert.ok(sea.at(-21006, pos.z) >= 60);
    const st = { pos, mode: 'walk' }, messages = [];
    Object.assign(globalThis.__game, { st, coverAt: () => 3, toast: text => messages.push(text) });
    const rising = { ...sea, stats: { tide: { ...sea.stats.tide, share: .05 } }, next: () => ({ high: true, ms: 0 }) };
    const walkIn = createFlatWalk(rising, { walk() {}, tick() {}, dispose() {} });
    try {
      const stride = () => {
        st.mire(pos.x, 0, pos.z, .05);
        walkIn.tick();
      };
      stride();
      assert.ok(walkIn.stats.on && walkIn.stats.dry > .45);
      assert.equal(messages.length, 1, 'warn on a walkable sliver next to a river sample');
      pos.x = -21006;
      stride();
      assert.equal(messages.length, 1, 'crossing the sample boundary cannot repeat the warning');
      pos.x = -21000;
      stride();
      assert.ok(!walkIn.stats.on, 'the freshwater centre is not a walkable flat');
      assert.equal(messages.length, 1);
    } finally {
      walkIn.dispose();
    }
  } finally {
    sea.dispose();
    delete globalThis.__game;
    delete globalThis.__koopSea;
  }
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

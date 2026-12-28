// node tests/sea-inland-window.mjs
// Verify the compact inland index against every deployed 40 m ESA cell,
// then exercise the shader's real map builder on both sides of the coast.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { setImmediate as flush } from 'node:timers/promises';
import { createSea, inlandWindow, LC, LN, M, readLand, WIDE } from '../public/nature/sea.js';

const file = path => readFileSync(new URL('../public/' + path, import.meta.url));
const atlas = JSON.parse(file('data/korea-atlas.json'));
const { origin: O } = JSON.parse(file('chunks/manifest.json'));
const listed = new Set(), sizes = new Map();
const dry = new Set(), key = (i, j) => i + '_' + j;
const half = M / 2 * WIDE + 100, step = LC / 2;
assert.ok(half >= M / 2 * WIDE + WIDE / 2 + 32);

for (let i = 0; i < atlas.lcTiles.length; i += 2) {
  const gx = atlas.lcTiles[i], gz = atlas.lcTiles[i + 1], cell = key(gx, gz);
  listed.add(cell);
  const raw = file('korea/lc_' + cell + '.bin');
  sizes.set(cell, raw.length);
  const data = readLand(inflateRawSync(raw));
  for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) {
    let inland = true;
    for (let j = v * LN / 2; j < (v + 1) * LN / 2; j++) {
      const start = j * LN + u * LN / 2;
      if (data.subarray(start, start + LN / 2).includes(1)) inland = false;
    }
    const x = gx * 2 + u, z = gz * 2 + v;
    if (inland) dry.add(key(x, z));
    assert.equal(inlandWindow(x * step, z * step, 0, listed), inland, key(x, z));
  }
}

const towns = atlas.regions.filter(([province]) => province !== '서울').map(([province, name, lat, lon]) =>
  ({ province, name, x: (lon - O.lon) * O.kx, z: (O.lat - lat) * O.kz }));
let reads = 0, bytes = 0, skipped = 0;
const provinces = new Set();
for (const { province, name, x, z } of towns) {
  const window = new Set();
  let expected = true;
  for (let j = Math.floor((z - half) / step); j <= Math.floor((z + half) / step); j++) {
    for (let i = Math.floor((x - half) / step); i <= Math.floor((x + half) / step); i++) {
      if (!dry.has(key(i, j))) expected = false;
      window.add(key(Math.floor(i / 2), Math.floor(j / 2)));
    }
  }
  assert.equal(inlandWindow(x, z, half, listed), expected, name);
  if (!expected) continue;
  provinces.add(province);
  skipped++;
  for (const id of window) {
    reads++;
    bytes += sizes.get(id);
    listed.delete(id);
    assert.equal(inlandWindow(x, z, half, listed), false, 'allow macro fallback at ' + id);
    listed.add(id);
  }
}
assert.ok(skipped >= 50 && provinces.size >= 10 && reads >= 450 && bytes > 9e6);
console.log('[PASS] Known inland windows', {
  tiles: listed.size, towns: towns.length, skipped, provinces: provinces.size, reads, bytes
});

const originals = new Map(['fetch', 'document', 'performance', '__game', '__koopSea', '__koopWork']
  .map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
const requests = [];
let clock = 1, maps = 0, macro = 0, disposed = 0;
try {
  globalThis.performance = { now: () => ++clock };
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
  globalThis.fetch = async url => {
    requests.push(url.href);
    return new Response(readFileSync(url));
  };
  const korea = { atlas, macroCoverAt: () => { macro++; return 3; } };
  globalThis.__game = { manifest: { origin: O }, streamer: { korea, hasTerrainAt: () => false } };
  const uniforms = globalThis.__koopSea = { uSea: { value: new Float32Array(20) }, tSea: { value: null } };
  globalThis.__koopWork = { run(it) {
    maps++;
    let s;
    do s = it.next(); while (!s.done);
    return s.value;
  } };
  const sea = createSea({
    THREE: { DataTexture: class {
      constructor(data) { this.image = { data }; }
      dispose() { disposed++; }
    } },
    json: async path => { requests.push(path); return JSON.parse(file('data/' + path)); }
  });
  const visit = async name => {
    const { x, z } = towns.find(p => p.name === name);
    clock += 5000;
    sea.stats.ms = -1;
    requests.length = 0;
    sea.tick(x, z);
    for (let i = 0; sea.stats.ms < 0 && i < 20000; i++) await flush();
    assert.ok(sea.stats.ms >= 0, name);
    await flush();
    return { x, z };
  };
  for (const name of ['춘천시', '유성구', '충주시']) {
    await visit(name);
    assert.equal(requests.length, 0);
    assert.equal(maps, 0);
    assert.equal(sea.stats.on, false);
  }
  const coast = await visit('강릉시');
  assert.ok(requests.length && sea.stats.on && uniforms.uSea.value[3]);
  const pixels = uniforms.tSea.value.image.data.slice();
  await visit('춘천시');
  assert.equal(requests.length, 0);
  assert.equal(uniforms.uSea.value[3], 0);
  assert.equal(sea.at(coast.x, coast.z), null);
  assert.equal(sea.next(), null);
  await visit('강릉시');
  assert.deepEqual(uniforms.tSea.value.image.data, pixels);

  // An unlisted central tile must still consult the coarse overview.
  const town = towns.find(t => t.name === '충주시');
  const absent = key(Math.floor(town.x / LC), Math.floor(town.z / LC));
  korea.atlas = { lcTiles: [...listed].filter(id => id !== absent).flatMap(id => id.split('_').map(Number)) };
  macro = 0;
  await visit(town.name);
  assert.ok(macro > 0 && sea.stats.on);

  korea.atlas = atlas;
  korea.north = { seaMap: () => ({ land: () => 1 }) };
  await visit('춘천시');
  assert.ok(requests.length && sea.stats.on);
  assert.equal(maps, 4);
  sea.dispose();
  assert.equal(disposed, 1);
  console.log('[PASS] Inland travel, returning coastal texture, missing file and local sea override');
} finally {
  for (const [key, desc] of originals) {
    if (desc) Object.defineProperty(globalThis, key, desc);
    else delete globalThis[key];
  }
}

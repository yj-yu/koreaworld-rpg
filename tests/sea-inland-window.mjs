// node tests/sea-inland-window.mjs
// Verify the compact inland index against every deployed 40 m ESA cell,
// then exercise the shader's real map builder on both sides of the coast.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { setImmediate as flush } from 'node:timers/promises';
import * as THREE from 'three';
import { catalogueLayers } from '../public/app-ext/catalogue-layers.js';
import { createSlopes } from '../public/visit/east/ski/slopes.js';
import { createSea, inlandWindow, LC, LN, M, readLand, WIDE } from '../public/nature/sea.js';

const file = path => readFileSync(new URL('../public/' + path, import.meta.url));
const atlas = JSON.parse(file('data/korea-atlas.json'));
const { origin: O } = JSON.parse(file('chunks/manifest.json'));
const listed = new Set(), sizes = new Map();
const hasCover = (x, z) => listed.has(key(x, z));
const dry = new Set(), key = (i, j) => i + '_' + j;
const half = M / 2 * WIDE + 100, step = LC / 2;
assert.ok(half >= M / 2 * WIDE + WIDE / 2 + 32);

for (let i = 0; i < atlas.lcTiles.length; i += 2) {
  const gx = atlas.lcTiles[i], gz = atlas.lcTiles[i + 1], cell = key(gx, gz);
  listed.add(cell);
  const raw = file('korea/lc_' + cell + '.bin');
  sizes.set(cell, raw.length);
  const data = readLand(inflateRawSync(raw), gx, gz);
  for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) {
    let inland = true;
    for (let j = v * LN / 2; j < (v + 1) * LN / 2; j++) {
      const start = j * LN + u * LN / 2;
      if (data.subarray(start, start + LN / 2).includes(1)) inland = false;
    }
    const x = gx * 2 + u, z = gz * 2 + v;
    if (inland) dry.add(key(x, z));
    assert.equal(inlandWindow(x * step, z * step, 0, hasCover), inland, key(x, z));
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
  assert.equal(inlandWindow(x, z, half, hasCover), expected, name);
  if (!expected) continue;
  provinces.add(province);
  skipped++;
  for (const id of window) {
    reads++;
    bytes += sizes.get(id);
    listed.delete(id);
    assert.equal(inlandWindow(x, z, half, hasCover), false, 'allow macro fallback at ' + id);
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
let clock = 1, maps = 0, macro = 0, disposed = 0, probes = 0;
try {
  globalThis.performance = { now: () => ++clock };
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
  globalThis.fetch = async url => {
    requests.push(url.href);
    return new Response(readFileSync(url));
  };
  const korea = { atlas, macroCoverAt: () => { macro++; return 3; } };
  const [cover] = catalogueLayers([atlas.lcTiles]);
  let checks = 0;
  korea.hasCoverTile = (x, z) => { checks++; return cover(x, z); };
  globalThis.__game = { manifest: { origin: O }, streamer: { korea, hasTerrainAt: () => { probes++; return false; } } };
  const placeholder = {};
  const uniforms = globalThis.__koopSea = { uSea: { value: new Float32Array(20) }, tSea: { value: placeholder } };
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
  for (const { name, x, z } of towns) {
    if (!inlandWindow(x, z, half, hasCover)) continue;
    clock += 5000;
    sea.tick(x, z);
    assert.equal(requests.length, 0);
    assert.equal(maps, 0);
    assert.equal(sea.stats.on, false);
    assert.equal(probes, 0, name);
  }
  assert.ok(checks >= skipped, 'borrow the regional streamer index');
  const east = towns.find(t => t.name === '강릉시');
  const inland = towns.find(t => t.name === '춘천시');
  const fetchTile = globalThis.fetch, work = globalThis.__koopWork;
  const held = [];
  globalThis.fetch = (url, { signal }) => new Promise(resolve => {
    held.push({ signal, finish: () => resolve(fetchTile(url)) });
  });
  clock += 5000;
  sea.tick(east.x, east.z);
  assert.ok(held.length);
  clock += 500;
  sea.tick(inland.x, inland.z);
  assert.ok(held.every(tile => tile.signal.aborted));
  globalThis.fetch = fetchTile;
  // Immediately return while the old transport ignores cancellation.
  let finish;
  globalThis.__koopWork = { run(steps) {
    assert.equal(steps.next().done, false);
    return new Promise(resolve => {
      finish = () => {
        const last = steps.next();
        assert.ok(last.done, 'retire the abandoned frame queue');
        resolve(last.value);
      };
    });
  } };
  clock += 500;
  sea.tick(east.x, east.z);
  held.forEach(tile => tile.finish());
  for (let i = 0; !finish && i < 20000; i++) await flush();
  assert.ok(finish);
  clock += 500;
  sea.tick(inland.x, inland.z);
  const lake = uniforms.tSea.value = {};
  uniforms.uSea.value[3] = -1;
  finish();
  await flush();
  assert.equal(sea.stats.maps, 0);
  assert.equal(sea.stats.on, false);
  assert.equal(uniforms.tSea.value, lake);
  assert.equal(uniforms.uSea.value[3], -1);
  globalThis.__koopWork = work;
  const coast = await visit('강릉시');
  assert.ok(requests.length && sea.stats.on && uniforms.uSea.value[3]);
  const pixels = uniforms.tSea.value.image.data.slice();
  assert.ok(probes >= 625);
  probes = 0;
  await visit('춘천시');
  assert.equal(probes, 0);
  assert.equal(uniforms.tSea.value, placeholder);
  assert.equal(disposed, 1);
  assert.equal(requests.length, 0);
  assert.equal(uniforms.uSea.value[3], 0);
  assert.equal(sea.at(coast.x, coast.z), null);
  assert.equal(sea.next(), null);
  await visit('강릉시');
  assert.deepEqual(uniforms.tSea.value.image.data, pixels);

  // An unlisted central tile must still consult the coarse overview.
  const town = towns.find(t => t.name === '충주시');
  const absent = key(Math.floor(town.x / LC), Math.floor(town.z / LC));
  delete korea.hasCoverTile; // previous streaming client, only raw coordinate pairs
  korea.atlas = { lcTiles: [...listed].filter(id => id !== absent).flatMap(id => id.split('_').map(Number)) };
  macro = 0;
  await visit(town.name);
  assert.ok(macro > 0 && sea.stats.on);

  korea.atlas = atlas;
  korea.north = { seaMap: () => ({ land: () => 1 }) };
  await visit('춘천시');
  assert.ok(requests.length && sea.stats.on);
  assert.equal(maps, 4);
  delete korea.north;
  function borrow() {
    const slopes = createSlopes({ THREE, G: () => globalThis.__game }, {}, [[0, 0, 6]], []);
    Array.from(slopes.make());
    uniforms.uSea.value[3] = 0;
    slopes.step(false);
    return slopes;
  }
  const resort = borrow();
  await visit('충주시');
  assert.equal(uniforms.uSea.value[3], -2);
  resort.dispose();
  assert.equal(uniforms.tSea.value, placeholder);
  assert.equal(disposed, 2);
  await visit('강릉시');
  const ice = {};
  uniforms.tSea.value = ice;
  uniforms.uSea.value[3] = -1;
  await visit('충주시');
  assert.equal(uniforms.tSea.value, ice);
  assert.equal(uniforms.uSea.value[3], -1);
  await visit('강릉시');
  const last = borrow();
  sea.dispose();
  assert.equal(disposed, 4);
  assert.equal(uniforms.uSea.value[3], -2);
  last.dispose();
  assert.equal(uniforms.tSea.value, placeholder, 'never restore a retired sampler on shutdown');
  console.log('[PASS] Inland travel, returning coastal texture, missing file and local sea override');
} finally {
  for (const [key, desc] of originals) {
    if (desc) Object.defineProperty(globalThis, key, desc);
    else delete globalThis[key];
  }
}

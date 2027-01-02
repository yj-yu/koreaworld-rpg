// Count cache warming separately from in-game loads. The street list is a
// superset of the first view, including the controls of aircraft and boats.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getEventListeners } from 'node:events';
import { chunkKey, terrainTileKey } from '../src/chunk-format.js';
import { chunkTerrainOffsets, n3 } from '../src/streamer.js';

const base = new URL('../public/', import.meta.url).href;
globalThis.document = { baseURI: base, querySelector: () => ({}) };
globalThis.localStorage = { getItem: () => null };
const { files } = await import('../public/app-ext/street-files.js');
const { streetTiles } = await import('../public/app-ext/first-files.js');
const src = fs.readFileSync(new URL('app-ext/first-files.js', base), 'utf8')
  .replaceAll('import.meta.resolve(url)', 'url');

async function reads(lean, pressed = false, seoul = false, saveData = false) {
  const button = Object.assign(new EventTarget(), { disabled: pressed });
  document.getElementById = id => id === 'start' ? button : null;
  globalThis.__koopLean = lean;
  const urls = new Set();
  let bytes = 0, requests = 0;
  globalThis.fetch = async url => {
    const f = String(url).replace(base, '');
    urls.add(f);
    requests++;
    // The built car pack is made during the release build.
    if (f === 'models/traffic-core.fmb') return new Response('cars');
    const data = fs.readFileSync(new URL(f, base));
    bytes += data.length;
    return new Response(data);
  };
  const env = saveData ? 'const navigator = { connection: { saveData: true } };\n' : '';
  const first = await import('data:text/javascript,' + encodeURIComponent(env + src) + '#' + lean + '-' + pressed + '-' + seoul);
  const hd = Promise.resolve({ hdChunk() {} });
  await first.streetTiles(map, seoul ? 13 : -32, seoul ? 5 : -64, {
    prefix: 'chunks/', hd, ahead: () => null, n3, chunkKey, terrainTileKey, chunkTerrainOffsets,
  });
  const before = requests, ready = first.start();
  if (saveData) {
    assert.equal(first.start(), ready, 'starting twice shares the same wait');
    if (!pressed) {
      await Promise.resolve();
      assert.equal(requests, before, 'no extra requests before the player presses start');
      assert.equal(getEventListeners(button, 'click').length, 1);
      button.disabled = true;
      button.dispatchEvent(new Event('click'));
    }
    assert.equal(getEventListeners(button, 'click').length, 0, 'a disabled start button cannot be pressed again');
  }
  await ready;
  assert.ok(first.arrived('body') && first.arrived('cars'));
  assert.equal(first.arrived('street'), !lean && !button.disabled);
  assert.ok(urls.has('models/traffic-core.fmb') && urls.has('data/traffic-meta.json'));
  assert.ok(urls.has('npc/npc.js') && urls.has('avatar/avatar.js'));
  const n = requests;
  await first.start();
  assert.equal(requests, n);
  return { urls, requests, bytes };
}

const map = JSON.parse(fs.readFileSync(new URL('chunks/manifest.json', base)));
const packs = new TextEncoder().encode(JSON.stringify({ rTiles: [-2, -3, -1, -2, 0, 0], lcTiles: [-1, -2] }));
const filesAt = async (x, z) => {
  const hits = new Map(), corners = [];
  const ahead = (file, key) => {
    hits.set(file, key);
    if (file === 'data/korea-atlas.json') return packs;
  };
  const hd = Promise.resolve({ hdChunk: ({ tx, tz }) => corners.push([tx, tz]) });
  await streetTiles({ ...map, tileKey: file => '?' + file }, x, z, {
    prefix: 'chunks/', hd, ahead, n3, chunkKey, terrainTileKey, chunkTerrainOffsets,
  });
  assert.deepEqual(corners, [[x-1,z-1], [x-1,z+1], [x+1,z-1], [x+1,z+1]]);
  assert.ok(hits.has('data/sign-brands.json') && hits.has('data/seoul-crossings.bin'));
  return hits;
};
// Seongsu and the south-west side of the origin both need the terrain
// under neighbouring buildings. Keep the content keys on all three layers.
for (const [x, z] of [[13, 5], [-5, 18]]) {
  const hits = await filesAt(x, z), needed = new Set();
  n3((a, b) => {
    const m = map.chunks[chunkKey(x + a, z + b)];
    if (m.sFile) needed.add(m.sFile);
    n3((c, d) => {
      const neighbour = map.chunks[chunkKey(m.tx + c, m.tz + d)];
      if (neighbour) needed.add(neighbour.file);
    });
    for (const [c, d] of chunkTerrainOffsets(m.tx, m.tz)) {
      const tx = Math.floor(m.tx / 2) + c, tz = Math.floor(m.tz / 2) + d;
      if (map.terrain.tiles.includes(terrainTileKey(tx, tz))) needed.add(`height_${tx}_${tz}.bin`);
    }
  });
  for (const f of needed) assert.equal(hits.get('chunks/' + f), '?' + f);
  assert.equal(hits.size, needed.size + 2);
}
const edge = await filesAt(-32, -64);
assert.deepEqual([...edge.keys()].filter(p => p.startsWith('korea/')).sort(),
  ['korea/lc_-1_-2.bin', 'korea/r_-1_-2.bin', 'korea/r_-2_-3.bin']);
assert.ok(![...edge.keys()].some(f => f.startsWith('chunks/')));
const full = await reads(0), reduced = await reads(1), lite = await reads(2);
const survey = 'data/seoul-transit-points.bin';
assert.ok(!full.urls.has(survey), 'regional warmup leaves the Seoul stop survey to traffic');
const capital = await reads(0, false, true);
assert.deepEqual(capital.urls, new Set([...full.urls, survey]), 'Seoul still preloads its survey');
assert.deepEqual(lite.urls, reduced.urls);
for (const url of reduced.urls) assert.ok(full.urls.has(url), 'unexpected extra warmup ' + url);
assert.ok(files.some(f => f.startsWith('airports/') && full.urls.has(f) && !reduced.urls.has(f)));
assert.ok(files.filter(f => full.urls.has(f) && !reduced.urls.has(f)).length > 300);
assert.ok(reduced.bytes < full.bytes);
assert.deepEqual(await reads(0, true), reduced, 'pressing start gives the chosen street priority');
for (const pressed of [true, false]) {
  assert.deepEqual(await reads(0, pressed, false, true), reduced, 'save data, start pressed before module loaded: ' + pressed);
}
console.log('First files, cache warming only (uncompressed fixtures)', full.requests, full.bytes, reduced.requests, reduced.bytes);

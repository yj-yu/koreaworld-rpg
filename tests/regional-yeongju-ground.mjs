// The first view, a failed terrain service and the detailed view must all
// meet the same buildings. Use only the files shipped with the game.
import assert from 'node:assert/strict';
import { existsSync, readFileSync as read } from 'node:fs';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { decodeDemPatches, patchHeight } from '../src/dem-patches.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { sampleTri } from '../src/streamer.js';
import { MU, LEVEL } from '../public/nature/museom-ground.js';
import { JOINTS } from '../scripts/lib/north-gyeongbuk/museom.mjs';
import { openMap } from '../tools/pc/world/terrain.mjs';
import { landmarks, placements } from '../tools/pc/world/landmarks.mjs';

const local = path => new URL('../public/' + path, import.meta.url);
const manifest = JSON.parse(read(local('chunks/manifest.json'))), O = manifest.origin;
const { heroLandmarks, landmarkDemY } = JSON.parse(read(local('data/world-static.json')));
const requests = [];
let torn = false;
globalThis.fetch = async path => {
  if (/^https?:/.test(path) || !existsSync(local(path))) return new Response(null, { status: 404 });
  const bytes = read(local(path));
  if (/^data\/yeongju-/.test(path)) {
    requests.push(path);
    if (torn) return new Response(bytes.subarray(0, -1));
    const ps = decodeDemPatches(Uint8Array.from(bytes).buffer);
    assert.equal(ps.length, 1);
    assert.ok(ps[0].cell === 10 && bytes.length < 30000);
  }
  return new Response(bytes);
};
async function make() {
  const kr = createKoreaStreamer({ manifest, assetUrl: s => s });
  await kr.readyP;
  return kr;
}
const build = async (kr, x, z, fast) => decodeTerrainTile(await kr.buildTerrain(x, z, undefined, fast), true);
const height = (t, x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
const index = (t, x, z) => (z - t.z0) / t.cell * t.n + (x - t.x0) / t.cell;
const visited = new Set();
function seat(t, id) {
  visited.add(id);
  const h = heroLandmarks.find(p => p.id === id);
  const y = height(t, (h.lon - O.lon) * O.kx, (O.lat - h.lat) * O.kz);
  assert.ok(Math.abs(y - landmarkDemY[id]) < .15, id + ' ground at ' + y);
}
function edge(a, b) {
  const x0 = Math.max(a.x0, b.x0) + 20, z0 = Math.max(a.z0, b.z0) + 20;
  for (let i = 0; i <= 100; i++) {
    const x = x0 + (a.x0 === b.x0 ? i * 10 : 0), z = z0 + (a.z0 === b.z0 ? i * 10 : 0);
    const u = index(a, x, z), v = index(b, x, z);
    assert.equal(a.heights[u], b.heights[v], 'height ' + [x, z]);
    assert.equal(a.cover[u], b.cover[v], 'cover ' + [x, z]);
  }
}
for (const fast of [true, false]) {
  requests.length = 0;
  const kr = await make(), tile = (x, z) => build(kr, x, z, fast);
  await tile(146, 83);
  assert.equal(requests.length, 0, 'no regional patch on a trip outside these hills');

  const halls = await tile(150, 63);
  seat(halls, 'yeongju-buseoksa-halls');
  edge(halls, await tile(150, 62));

  const north = await tile(141, 70), south = await tile(141, 71);
  seat(north, 'yeongju-seonbichon-outer');
  seat(north, 'yeongju-seonbichon-okgye');
  seat(south, 'yeongju-sosuseowon-yard');
  seat(south, 'yeongju-sosu-museum');
  edge(north, south);

  const station = await tile(145, 83), approach = await tile(145, 84);
  seat(station, 'yeongju-station-link');
  assert.ok(Math.abs(height(station, 145591.8, 83743.51) - 142) < .15, 'railway crossing');
  edge(station, approach);
  edge(approach, await tile(144, 84));

  const west = await tile(144, 92), east = await tile(145, 92);
  seat(east, 'folk-yeongju-museom-houses');
  edge(west, east);
  edge(west, await tile(144, 93));
  edge(east, await tile(145, 93));
  assert.equal(west.cover[index(west, 145000, 93000)], 8, 'no second channel on the sand');
  assert.equal(height(west, 145000, 92950), LEVEL, 'water in the bend');
  const base = height(west, MU.x, MU.z);
  JOINTS.forEach(([x, y, z], i) => {
    const gap = base + y - height(west, MU.x + x, MU.z + z);
    assert.ok(gap > -.1 && gap < 1, 'log ' + i + ' clearance ' + gap);
    if (!i || i === JOINTS.length - 1) assert.ok(Math.abs(gap) < .1, 'landing ' + i);
  });
  assert.deepEqual(requests, ['buseoksa', 'sosu', 'station', 'museom'].map(name => 'data/yeongju-' + name + '.bin'));
}

// A broken response may fall back to the overview. Replace it after the
// normal file retry, even if there is still no external terrain service.
const kr = await make(), readTile = () => build(kr, 141, 70, true);
torn = true;
const coarse = await readTile();
assert.ok(height(coarse, 141555, 70897) > 290);
assert.ok(kr.demMissed(141, 70) && kr.demWait(141, 70));
torn = false;
const now = performance.now.bind(performance);
performance.now = () => now() + 4000;
try {
  assert.ok(!kr.demWait(141, 70));
  seat(await readTile(), 'yeongju-seonbichon-outer');
  assert.ok(!kr.demMissed(141, 70));
} finally { delete performance.now; }
console.log('[PASS] Yeongju fast and offline terrain, seven sites, shared edges, bridge landings and file retry');

// Export the same seven anchors through the PC terrain mesh. A fast
// arrival, a detailed tile and its neighbours should share each file.
const map = await openMap(), fetchLocal = globalThis.fetch;
const reads = [], grids = [], tiles = new Map();
globalThis.fetch = async url => {
  if (/^data\/yeongju-/.test(url)) {
    reads.push(url);
    grids.push(...decodeDemPatches(Uint8Array.from(read(local(url))).buffer));
  }
  return fetchLocal(url);
};
try {
  assert.equal(visited.size, 7);
  for (const id of visited) {
    const { x, y, z, tile } = landmarks.find(p => p.id === id);
    const key = tile.join(',');
    if (!tiles.has(key)) {
      const fast = await build(map.korea, ...tile, true);
      const mesh = await map.mesh(...tile);
      tiles.set(key, { fast, actors:placements(...tile, mesh) });
    }
    const { fast, actors } = tiles.get(key), placed = actors.find(p => p.id === id);
    assert.equal(patchHeight(grids, x, z)?.[1], 1, id);
    assert.ok(Math.abs(height(fast, x, z) - y) < .1, 'fast ground ' + id);
    assert.equal(placed.datum, 'terrain');
    assert.ok(Math.abs(placed.location[2] / 100 - y) < .1, 'PC ' + id);
  }
  assert.equal(reads.length, 4);
  assert.equal(new Set(reads).size, 4);
} finally { map.restore(); }
console.log('[PASS] Seven PC model anchors on the same four shared terrain files');

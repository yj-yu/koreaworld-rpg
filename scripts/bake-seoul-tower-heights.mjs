import { fineHeight } from '../src/chunk-decode.js';
// Keep distant silhouettes, local meshes and their collision volumes on
// the same ground as the streamed tile. Re-run with --write after DEM
// changes. Mesh offsets belong to the asset and are never added here.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { hasFixedGround } from '../src/landmarks/ground-reference.js';
import { terrainTileCoords } from '../src/chunk-format.js';
import { setHanRiverData } from '../src/hanriver.js';
import { setCheonggyeData, cgcFloorAt } from '../src/cheonggyecheon.js';
import { decodeSurfaceTile, sampleTri } from '../src/streamer.js';

const worldPath = 'public/data/world-static.json';
const world = JSON.parse(readFileSync(worldPath));
const { meta } = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const { origin, terrain } = JSON.parse(readFileSync('public/chunks/manifest.json'));
setHanRiverData(JSON.parse(readFileSync('public/data/han-river.json')));
setCheonggyeData(JSON.parse(readFileSync('public/data/cheonggyecheon.json')));

const available = new Set(terrain.tiles),
  tiles = new Map();
const sites = new Map(world.heroLandmarks.map((p) => [p.id, p]));
const changes = [];
let checked = 0;
for (const item of meta) {
  const { id } = item;
  if (item.kr || item.water || hasFixedGround(id)) continue;
  const site = item.inline ? item : sites.get(id);
  assert.ok(site, id);
  const x = (site.lon - origin.lon) * origin.kx,
    z = (origin.lat - site.lat) * origin.kz;
  assert.ok(Number.isFinite(x + z), id);
  const [tx, tz] = terrainTileCoords(x, z),
    key = [tx, tz].join(',');
  if (!available.has(key)) continue; // regional model outside the Seoul tile set
  if (!tiles.has(key)) {
    const file = terrain.template.replace('{tx}', tx).replace('{tz}', tz);
    tiles.set(key, decodeSurfaceTile(Uint8Array.from(readFileSync('public/' + file)).buffer));
  }
  const t = tiles.get(key);
  assert.ok(t && x >= t.x0 && z >= t.z0 && x < t.x0 + (t.n - 1) * t.cell && z < t.z0 + (t.n - 1) * t.cell, id);
  const height = cgcFloorAt(x, z) ?? fineHeight(t,x,z) ?? sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
  assert.ok(Number.isFinite(height), id);
  const previous = world.landmarkDemY[id];
  // Keep sub-centimetre values when an asset was fitted at higher precision.
  if (!Number.isFinite(previous) || Math.abs(previous - height) > 0.00500001) {
    const y = Number(height.toFixed(2));
    changes.push([id, previous, y]);
    world.landmarkDemY[id] = y;
  }
  checked++;
}
if (process.argv.includes('--write') && changes.length) {
  writeFileSync(worldPath, JSON.stringify(world, null, 2) + '\n');
  console.table(changes);
} else {
  assert.deepEqual(changes, [], 'Height mismatch, run node scripts/bake-seoul-tower-heights.mjs --write');
  console.log('[PASS] Seoul landmark terrain anchors', checked);
}

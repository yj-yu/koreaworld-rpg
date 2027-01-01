// Test the same block as near geometry, skyline and pedestrian arrivals.
// Use real streamed road triangles so a corner that moves into a live lane fails.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { decodeChunk, decodeHLOD, decodeTerrainOverview } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';

const read = path => readFileSync('public/' + path);
const json = path => JSON.parse(read(path + '.json'));
const file = name => new Uint8Array(read('chunks/' + name + '.bin')).buffer;
const { origin, namedBuildings, chunks } = json('chunks/manifest');
const world = json('data/world-static');
const models = json('data/landmarks-meta');
const signs = json('data/tower-names');
const sites = [
  ['ferrum-tower', 329, 525, -72, 19],
  ['center-one', 330, 630, -86, 18],
  ['hanwha-hq', 332, 753, -115, 118.4]
];
const bytes = file('c_1_-1'), { buildings } = decodeChunk(bytes);
const hash = createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
assert.equal(json('data/arch-map/index').chunks['c_1_-1.bin'].chunkSha256, hash);
assert.equal(read('data/arch-inst/1_-1.bin').toString('hex', 16, 48), hash);
assert.equal(chunks['1,-1'].maxH, Math.round(Math.max(...buildings.map(b => b.h))));
assert.ok(!signs.some(s => s[7] === '미래에셋센터원빌딩' || (s[7] === '한화빌딩' && Math.hypot(s[0] - 753, s[1] + 115) < 20)));
for (const name of ['삼화타워', '서울고용노동청본청']) assert.ok(signs.some(s => s[7] === name));
assert.ok(namedBuildings.some(([x, z, , n]) => x === 798 && z === -78 && n === '한화빌딩'));
const skyline = decodeHLOD(file('hlod'));
models.meta = models.meta.filter(m => sites.some(([id]) => m.id === id));
assert.equal(models.meta.length, 3);

const coll = new ChunkCollider();
const workerUrl = new URL('../src/chunk-worker.js', import.meta.url);
let response;
globalThis.self = { postMessage: msg => { response = msg; }, location: { href: workerUrl.href } };
await import(workerUrl.href);
const send = data => self.onmessage({ data });
send({ type: 'init', tables: WORKER_TABLES, overview: decodeTerrainOverview(file('terrain_overview')) });
const terrain = (i, j) => file('height_' + i + '_' + j);
const blocks = [[1, -1], [0, -1], [0, 0], [1, 0]];
// Use the adjacent blocks by default. The wider sample is for a street audit.
if (process.argv.includes('--fronts')) blocks.push([-2, -2], [-1, -1], [2, -1], [2, 0], [-2, 0], [0, 1], [0, 2], [-1, 2]);
const fronts = [], doors = [[556.05, -62.5], [631.6, -131.85]];
for (const [i, j] of blocks) {
  const a = Math.floor(i / 2), b = Math.floor(j / 2);
  const c = a + (i & 1 ? 1 : -1), d = b + (j & 1 ? 1 : -1);
  const key = i + ',' + j;
  send({ type: 'build', buffer: file('c_' + i + '_' + j), lod: 'near',
    demBuf: terrain(a, b), extraDemBufs: [terrain(c, b), terrain(a, d), terrain(c, d)] });
  assert.equal(response.type, 'built', response.message);
  // Each shop quad starts with its two sill endpoints. A central ray on
  // the two downhill shopfronts used to hit a 1.93 m and 3.12 m plinth.
  const p = response.shop.pos;
  assert.equal(p.length % 12, 0);
  for (let k = 0; k < p.length; k += 12) {
    const x = (p[k] + p[k + 3]) / 2, z = (p[k + 2] + p[k + 5]) / 2;
    assert.ok(p[k + 7] > p[k + 1], 'shop height');
    fronts.push({ x, z, gap: p[k + 1] - heightAt(x, z) });
  }
  coll.setChunk(key, response.coll);
  coll.setRoad(key, response.road);
}
for (const [u, v] of doors) {
  const storefront = fronts.find(({ x, z }) => Math.hypot(x - u, z - v) < .02);
  assert.ok(storefront && Math.abs(storefront.gap) < .02, 'sill alignment at ' + [u, v]);
}
const raised = fronts.filter(p => p.gap > 1).length, buried = fronts.filter(p => p.gap < -1).length;
console.log('Storefront midpoints', { blocks: blocks.length, fronts: fronts.length, raised, buried });
assert.ok(fronts.length > 1000);
assert.equal(raised, 0, 'shop over 1 m above the terrain');
assert.equal(buried, 0, 'shop over 1 m below the terrain');
const { fetch, document } = globalThis;
globalThis.fetch = async () => Response.json(models);
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
}) }) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({ scene: new Scene(), coll, nearScale: () => .6 });
globalThis.document = document;
globalThis.fetch = fetch;
try {
  const roof = (x, z, y = Infinity) => coll.roofAt(x, z, y);
  for (const [id, i, cx, cz, h] of sites) {
    const model = lm.get(id), b = buildings[i];
    const name = models.meta.find(m => m.id === id).name;
    assert.equal(b.h, h);
    assert.deepEqual(skyline.filter(m => Math.hypot(m.cx - cx, m.cz - cz) < 1).map(m => Math.round(m.h * 10)), [h * 10]);
    assert.ok(Math.hypot(model.x - cx, model.z - cz) < .01);
    const arrivals = world.jumpSpots.filter(p => p[0] === name);
    assert.equal(arrivals.length, 1);
    const [, , lon, lat, yaw] = arrivals[0];
    const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
    const y = coll.sidewalkAt(x, z);
    assert.ok(Number.isFinite(y) && y === coll.roadAt(x, z));
    for (const [u, v] of [[0, 0], [-.55, 0], [.55, 0], [0, -.55], [0, .55]])
      assert.equal(coll.kindAt(x + u, z + v), 2, name + ' sidewalk');
    for (let r = 0; r <= 4; r++) for (let k = 0; k < 16; k++) {
      const p = { x: x + r * Math.cos(k * Math.PI / 8), z: z + r * Math.sin(k * Math.PI / 8) };
      assert.ok(!coll.hits(p, .45) && !coll.push(p, .45, y + .35), name);
      assert.equal(roof(p.x, p.z), -Infinity);
    }
    let visible = false;
    for (let d = 0; d < 42; d += .1) {
      const u = x - Math.sin(yaw) * d, v = z - Math.cos(yaw) * d;
      if (roof(u, v) > y + 1.7) {
        visible = pointInPoly(u, v, b.pts);
        break;
      }
    }
    assert.ok(visible, name + ' first building in view');
  }
  // Land on the stepped roofs, with a lower podium under the two wings.
  for (const [id, x, z, top] of [
    ['center-one', 603, -101, 148], ['center-one', 658, -78, 148],
    ['ferrum-tower', 540, -57, 119], ['ferrum-tower', 540, -78, 115], ['ferrum-tower', 527, -78, 121],
    ['hanwha-hq', 753, -115, 118.4]
  ]) {
    const y = world.landmarkDemY[id] + models.meta.find(m => m.id === id).yOff + top;
    assert.ok(Math.abs(roof(x, z) - y) < .05, [id, x, z, roof(x, z), y].join(' '));
    assert.ok(!coll.push({ x, z }, .35, y + .5));
    assert.ok(coll.push({ x, z }, .35, y - .5));
  }
  assert.ok(Math.abs(roof(630, -106) - 57.24) < .05);
  assert.equal(roof(630, -86), -Infinity, 'open gap between the two wings');
  for (const [id, top] of [['center-one', 148], ['ferrum-tower', 121]]) {
    const g = lm.get(id).farMesh.geometry;
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.max.y - top) < .01, id + ' far skyline');
  }
} finally {
  lm.dispose();
}
assert.equal(coll.extra.length, 0);
console.log('Euljiro: 3 sidewalk arrivals, 6 roof landings, centre passage, HLOD and adjacent signs');

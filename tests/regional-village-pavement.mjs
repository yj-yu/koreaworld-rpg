// Village stops keep their transport pins. Only the visual foundation
// and sign need to clear the sidewalk drawn by the near road worker.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { mergeParts, warm } from '../src/street-props.js';
import { make } from '../public/props/rural-stops.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const { create, placeStop } = make({ THREE, mergeParts, warm });
const top = parts => parts[0].y + parts[0].s[1] / 2;
const base = parts => parts.at(-1).y - 2.35;
const scene = new THREE.Scene(), user = scene.userData;
const s = Object.freeze({ x: 501, z: 10, tx: 1, tz: 0, v: 1, name: 'crossing' });
let warmed = false, western = false, probes = 0;
const layer = create({
  scene, heightAt: () => 10,
  streamer: { hasTerrainAt: () => true, roadsOfChunk: tx => tx || western ? [] : null },
  coll: {
    roadReady: () => warmed,
    sidewalkAt(x, z, detail) {
      assert.ok(warmed && (western || x >= 500), 'never force cold grid construction');
      assert.equal(detail, 2);
      probes++;
      return x === 501 && z === 10 ? 14 : x < 500 ? 10.35 : 10.24;
    },
  },
});
user.xs = [s];
layer.update(.01, s);
assert.deepEqual(layer.items, placeStop(s, () => 10));
assert.equal(probes, 0);
warmed = true;
layer.update(.3, s);
assert.ok(Math.abs(top(layer.items) - 10.265) < 1e-6, 'ignore unrelated raised deck');
assert.equal(base(layer.items), 10, 'the sign is in the neighbouring tile');
western = true;
layer.update(.3, s);
assert.ok(Math.abs(top(layer.items) - 10.375) < 1e-6);
assert.ok(Math.abs(base(layer.items) - 10.35) < 1e-6);
assert.equal(layer.stops[0], s);
const settled = probes, version = layer.mesh.instanceMatrix.version;
for (let i = 0; i < 180; i++) layer.update(.016, s);
assert.equal(probes, settled);
assert.equal(layer.mesh.instanceMatrix.version, version);
layer.dispose();

const read = file => JSON.parse(readFileSync('public/' + file + '.json'));
const originalFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const path = 'public/' + String(url).replace(/^\.?\//, '');
  if (String(url).includes('://') || !existsSync(path)) return new Response(null, { status: 404 });
  return new Response(readFileSync(path));
};
const manifest = read('chunks/manifest');
const world = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await world.readyP;
const localFetch = globalThis.fetch;
let last, ready;
const initialized = new Promise(resolve => { ready = resolve; });
globalThis.self = {
  location: { href: 'https://example.test/src/chunk-worker.js' },
  postMessage(v) { last = v; if (v.type === 'ready') ready(); },
};
globalThis.postMessage = v => self.postMessage(v);
try {
  globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
  await import('../src/chunk-worker.js');
  self.onmessage({ data: {
    type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 },
    tables: WORKER_TABLES, roofPalette: ROOF_PALETTE,
  } });
  await initialized;
  globalThis.fetch = localFetch;
  const fixtures = [
    ['-3_2', '블랙트리캠핑장'], ['-4_8', '초전항'], ['0_18', '한지리2구'],
    ['10_9', '금천2리'], ['4_13', '거기마을'], ['7_-7', '화곡리'],
  ];
  for (const [tile, name] of fixtures) {
    const [a, b, u, v] = read('korea/bs_' + tile).find(row => row[4] === name);
    const x = a / 10, z = b / 10, stop = { x, z, tx: u / 1000, tz: v / 1000, name, v: 1 };
    const cx = Math.floor(x / 500), cz = Math.floor(z / 500);
    const demBuf = await world.buildTerrain(Math.floor(x / 1000), Math.floor(z / 1000));
    const t = decodeTerrainTile(demBuf, true);
    const heightAt = (px, pz) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, px, pz, t.cover);
    const buffer = (await world.buildChunk(cx, cz)).raw;
    self.onmessage({ data: { type: 'build', lod: 'near', demBuf, buffer } });
    assert.equal(last.type, 'built');
    const coll = new ChunkCollider();
    coll.setRoad(cx + ',' + cz, last.road, last.roadSegs, last.roadCells);
    coll.warm(10000);
    user.xs = [stop];
    const api = create({ scene, coll, heightAt });
    api.update(1, stop);
    const old = placeStop(stop, heightAt);
    const plate = old.at(-1), level = coll.sidewalkAt(plate.x, plate.z, 2);
    assert.ok(level > base(old) + .1, name);
    assert.ok(Math.abs(base(api.items) - level) < 1e-6);
    assert.equal(api.mesh.count, 15);
    const len = Math.hypot(u, v);
    let high = -Infinity;
    for (const [i, j] of [[0, 0], [-1.9, -1], [1.9, -1], [-1.9, 1], [1.9, 1], [0, -1], [1, -1]]) {
      const h = coll.sidewalkAt(x + (u*i - v*j)/len, z + (v*i + u*j)/len, 2);
      high = Math.max(high, h);
    }
    assert.ok(high > top(old) + .05, name);
    assert.ok(top(api.items) >= high + .024, name);
    assert.ok(Math.abs(api.items[0].y - api.items[0].s[1]/2 - (old[0].y - old[0].s[1]/2)) < 1e-6);
    api.dispose();
  }
} finally {
  globalThis.fetch = originalFetch;
  delete globalThis.self;
  delete globalThis.postMessage;
}
console.log('[PASS] Village shelter pavement, delayed road grids and terrain seams');

// Nakwon Arcade: one model over an open road. The old block is gone, both carriageways run through, and cars and people pass between the piers.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Scene } from 'three';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import '../scripts/lib/world-static.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri, setStreamerShaders } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { NORTHBOUND, SOUTHBOUND, EAST, WEST } from '../scripts/fit-nakwon-street.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

for (const script of ['fit-nakwon-street', 'gen-nakwon-arcade']) execFileSync(process.execPath, [`scripts/${script}.mjs`, '--check'], { stdio: 'pipe' });
const read = p => readFileSync('public/' + p), json = p => JSON.parse(read(p)), id = 'nakwon-arcade', X = 866, Z = -690;
const catalog = json('data/landmarks-meta.json'), meta = catalog.meta.find(m => m.id === id), manifest = json('chunks/manifest.json'), { origin } = manifest;
assert.ok(meta.approxDims && meta.approxFacade, 'estimates are marked');
assert.equal(json('i18n/en.json')[meta.name], 'Nakwon Arcade');
assert.ok(Math.hypot((meta.lon - origin.lon) * origin.kx - X, (origin.lat - meta.lat) * origin.kz - Z) < .02);

// The old glass block may stand neither over the road nor in the far city.
const tile = decodeChunk(Uint8Array.from(read('chunks/c_1_-2.bin')).buffer), old = tile.buildings[603].pts;
assert.equal(new Set([...old].filter((_, i) => i % 2 === 0)).size, 1, 'old block still stands');
assert.ok(!decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer).some(b => Math.hypot(b.cx - X, b.cz - Z) < 25 && b.h > 40), 'old far block');
const lies = p => tile.roads.some(r => r.pts.length === p.length && p.every((v, i) => Math.abs(r.pts[i] - v) < .06));
for (const [name, p] of Object.entries({ NORTHBOUND, SOUTHBOUND, EAST, WEST })) assert.ok(lies(p), name + ' is in the tile');

const glb = read(meta.glb), stats = inspectGlb(glb), file = `contributions/assets/${id}.json`;
const { errors, warnings } = checkManifestDoc(JSON.parse(readFileSync(file)), id, file, f => readFileSync('public/' + f));
assert.deepEqual([...errors, ...warnings], []);
assert.ok(stats.tris < 12000 && stats.drawCalls === 2 && glb.length < 600000, `${stats.tris} triangles, ${stats.drawCalls} draws, ${glb.length} bytes`);
const root = (await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(glb)).getRoot(), nodes = root.listNodes().filter(n => n.getMesh());
const plain = nodes.reduce((sum, n) => sum + (n.getExtras().standardCount ?? n.getMesh().listPrimitives()[0].getIndices().getCount()), 0) / 3;
assert.ok(plain < 6000, 'plain version is light: ' + plain);
assert.equal(catalog.farShapes[id].length, catalog.skyline.walls[id].length);
// Seen from afar the road is open too.
const feet = catalog.farShapes[id].filter(([, , y]) => y < 5);
assert.ok(feet.length);
for (const line of [NORTHBOUND, SOUTHBOUND]) for (let i = 0; i < line.length - 2; i += 2) for (let s = 0; s <= 1; s += .05) {
  const u = line[i] + (line[i + 2] - line[i]) * s - X, v = line[i + 1] + (line[i + 3] - line[i + 1]) * s - Z;
  for (const [, x, , z, w, , d, turn] of feet) { const a = u - x, b = v - z, c = Math.cos(turn), n = Math.sin(turn); assert.ok(Math.abs(a * c - b * n) > w / 2 + 3 || Math.abs(a * n + b * c) > d / 2 + 3, 'far shape closes the road at ' + [u + X, v + Z]); }
}

// The street as the game builds it, with the building on top.
setStreamerShaders(json('data/streamer-shaders.json'));
let built;
globalThis.self = { postMessage: m => { built = m; } };
await import('../src/chunk-worker.js');
const chunk = key => Uint8Array.from(read('chunks/' + key + '.bin')).buffer, demBuf = chunk('height_0_-1');
self.onmessage({ data: { type: 'init', grid: manifest.grid, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE, overview: decodeTerrainOverview(chunk('terrain_overview')) } });
self.onmessage({ data: { type: 'build', lod: 'near', buffer: chunk('c_1_-2'), demBuf } });
delete globalThis.self;
assert.equal(built.type, 'built', built.message);
const t = decodeTerrainTile(demBuf), ground = (x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);

const restore = localLandmarkFiles(), local = globalThis.fetch;
globalThis.fetch = async f => (f.url ?? f) === 'data/landmarks-meta.json' ? Response.json({ ...catalog, meta: [meta] }) : local(f);
let manager;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider(), base = json('data/world-static.json').landmarkDemY[id];
  coll.setRoad('1,-2', built.road, built.roadSegs); coll.setChunk('1,-2', built.coll);
  assert.ok(Math.abs(base - heightAt(X, Z)) < .02);
  manager = createLandmarkManager({ scene: new Scene(), coll, origin, heightAt: () => base, hasTerrainAt: () => true });
  const [entry] = manager.entries; await manager.ensureNear(entry); manager.update(entry);
  const hit = (x, z, y = .5, r = .35) => !!coll.push({ x, z }, r, ground(x, z) + y);
  // Every metre of both carriageways, in both lanes, from the bumper to the roof of a city bus, and the lanes to the sides.
  let checked = 0;
  const drive = (name, line, lanes, r, to = 1e9) => {
    for (let i = 0, done = 0; i + 3 < line.length; i += 2) {
      const [a, b, c, d] = line.slice(i, i + 4), l = Math.hypot(c - a, d - b);
      for (let s = 0; s < l && done + s < to; s++) for (const o of lanes) {
        const x = a + (c - a) * s / l - (d - b) / l * o, z = b + (d - b) * s / l + (c - a) / l * o;
        if (x < 500 || x > 1000 || z < -1000 || z > -500) continue;
        for (const y of [.5, 2, 3.3]) assert.ok(!hit(x, z, y, r), `${name} blocked at ${x.toFixed(1)}, ${z.toFixed(1)}, ${y} m up`);
        assert.equal(coll.kindAt(x, z), 1, `${name} has no asphalt at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        checked++;
      }
      done += l;
    }
  };
  drive('northbound', NORTHBOUND, [-1.8, 0, 1.8], 1.25); drive('southbound', SOUTHBOUND, [-1.8, 0, 1.8], 1.25); drive('Donhwamun-ro 11-gil', EAST, [-2, 2], 1.2);
  assert.ok(checked > 700, 'metres checked: ' + checked);
  // On foot from the south front to the north one beside the road, and through to Insadong 5-gil.
  for (let i = 0; i + 3 < WEST.length; i += 2) for (let s = 0; s <= 1; s += .05) { const x = WEST[i] + (WEST[i + 2] - WEST[i]) * s, z = WEST[i + 1] + (WEST[i + 3] - WEST[i + 1]) * s; assert.ok(!hit(x, z), 'Insadong 5-gil at ' + [x, z]); }
  // Citizens take a roof overhead for a wall (npc.js rfA) unless it hangs well above the street.
  assert.ok(coll.roofAt(858, -660, Infinity) > 0 && coll.roofAt(858, -660, Infinity, .6, ground(858, -660) + 3) < -1e8, 'the pavement below is open to walkers');
  // Solid: shops at street level, the storeys over the road, and the flats.
  for (const [x, z] of [[846.5, -630], [857, -708], [852, -753], [895, -705]]) assert.ok(hit(x, z), `shop at ${x}, ${z}`);
  for (const [x, z] of [[858, -630], [862, -700], [870, -760], [875, -660]]) assert.ok(hit(x, z, 9), `storeys over the road at ${x}, ${z}`);
  assert.ok(hit(875, -706, 40), 'flats'); assert.ok(!hit(860, -625, 40), 'air over the cinema');
  assert.ok(!hit(862, -668, 17), 'the garden court is open to the sky');
} finally { manager?.dispose(); restore(); }
console.log(`nakwon arcade ok: ${stats.tris} triangles, ${plain} when plain`);

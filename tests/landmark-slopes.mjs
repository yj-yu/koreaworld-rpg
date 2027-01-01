// Regional terrain with no external tile server. The gate, foundations
// and paths are modelled on a slope relative to each building's origin.
import assert from 'node:assert/strict';
import { existsSync, readFileSync as read } from 'node:fs';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import '../scripts/lib/world-static.mjs';
import { Group, Raycaster, Scene, Vector3 } from 'three';
import { createWalking } from '../src/walking.js';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { authoredFootprints } from '../src/landmarks/palace-grounds.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';

const local = file => new URL('../public/' + file, import.meta.url);
const manifest = JSON.parse(read(local('chunks/manifest.json'))), O = manifest.origin;
const { heroLandmarks, landmarkDemY } = JSON.parse(read(local('data/world-static.json')));
const { meta } = JSON.parse(read(local('data/landmarks-meta.json')));
const requests = [];
let torn = false;
globalThis.fetch = async file => {
  if (/^https?:/.test(file) || !existsSync(local(file))) return new Response(null, { status: 404 });
  const data = read(local(file));
  if (file.startsWith('data/slopes-')) {
    requests.push(file);
    assert.ok(data.length < 22000);
    if (torn) return new Response(data.subarray(0, -1));
  }
  return new Response(data);
};

async function make() {
  const kr = createKoreaStreamer({ manifest, assetUrl: s => s });
  await kr.readyP;
  return kr;
}
const build = async (kr, tx, tz, fast) => decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, fast), true);
const height = (t, x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
function edge(a, b) {
  const x0 = Math.max(a.x0, b.x0) + 20, z0 = Math.max(a.z0, b.z0) + 20;
  for (let i = 0; i <= 100; i++) {
    const x = x0 + (a.x0 === b.x0 ? i * 10 : 0), z = z0 + (a.z0 === b.z0 ? i * 10 : 0);
    const at = t => (z - t.z0) / t.cell * t.n + (x - t.x0) / t.cell;
    assert.equal(a.heights[at(a)], b.heights[at(b)], 'tile edge ' + [x, z]);
  }
}

// Sample through the open part of each arch, in both mesh ranges.
// The roof narrows towards the back. A walker must meet the wall before
// reaching the low spring of the arch, without losing the centre aisle.
async function shelters(tile, x, z, base, row) {
  const meshes = await landmarkMeshes(row), ray = new Raycaster(), walls = new ChunkCollider();
  walls.addExtra(authoredFootprints({ ...row, x, z }, base));
  for (const reduced of [false, true]) {
    if (reduced) for (const m of meshes) m.geometry.setDrawRange(0, m.userData.standardCount ?? Infinity);
    for (const [cx, cz, a] of [[0, 0, 0], [-92, 20, .5], [80, 62, -.45]]) {
      const c = Math.cos(a), s = Math.sin(a);
      for (const [v, width] of [[-1.5, 2.5], [0, 4], [2, 5.75], [5, 7.25]]) {
        for (const u of [0, width, -width, width + 1, -width - 1]) {
          const dx = cx + u * c + v * s, dz = cz + v * c - u * s;
          const p = { x: x + dx, z: z + dz }, h = height(tile, p.x, p.z);
          const blocked = walls.push(p, .35, h + .5);
          if (Math.abs(u) > width) { assert.ok(blocked, 'low edge of shelter ' + cx); continue; }
          assert.ok(!blocked, 'shelter entrance ' + cx);
          ray.ray.origin.set(dx, h - base - row.yOff + .4, dz);
          ray.ray.direction.set(0, -1, 0);
          const floor = ray.intersectObjects(meshes, false)[0];
          assert.ok(floor && floor.distance > .36 && floor.distance < .40, 'floor just above earth at ' + [dx, dz]);
          ray.ray.direction.set(0, 1, 0);
          const roof = ray.intersectObjects(meshes, false)[0];
          assert.ok(roof && roof.distance + .4 > 1.9, 'clearance at ' + [dx, dz]);
        }
      }
    }
  }
}

// Use the actual platform sampler. The sloping banks, the lawn and
// the stepped seats are not part of the ten metre elevation grid.
async function courtyard(tile, x, z, base, row) {
  const meshes = await landmarkMeshes(row), ray = new Raycaster(), coll = new ChunkCollider();
  const restore = localLandmarkFiles();
  let grounds;
  try {
    const pack = JSON.parse(read(local('data/landmarks-meta.json')));
    pack.meta = [row];
    globalThis.fetch = async file => {
      assert.equal(file, 'data/landmarks-meta.json');
      return Response.json(pack);
    };
    const { createLandmarkManager } = await import('../src/landmarks/index.js');
    grounds = createLandmarkManager({ scene: new Scene(), coll, heightAt: () => base, hasTerrainAt: () => true });
    coll.addExtra(grounds.get(row.id).footprints);
    const c = Math.cos(row.ry), s = Math.sin(row.ry);
    function probe(u, v, checkSurface = false) {
      const dx = u * c + v * s, dz = v * c - u * s, p = { x: x + dx, z: z + dz };
      const g = height(tile, p.x, p.z), h = Math.max(g, grounds.platformAt(p.x, p.z));
      if (checkSurface) {
        ray.ray.origin.set(dx, h - base - row.yOff + .15, dz);
        ray.ray.direction.set(0, -1, 0);
        const hit = ray.intersectObjects(meshes, false)[0];
        assert.ok(hit && Math.abs(hit.distance - .15) < .012, 'walk on the visible surface at ' + [u, v]);
        assert.ok(h > g + .025, 'visible above the earth at ' + [u, v]);
        // A bank has no path underneath. A citizen starting there, resting
        // feet and a returning player must all see the same top surface.
        for (const [step, walking] of [[2.55, true], [.6, true], [1.2, false]])
          assert.equal(grounds.platformAt(p.x, p.z, g, step, walking), h, 'on the ground at ' + [u, v, step]);
      }
      return !!coll.push(p, .35, h + .5);
    }
    for (let v = 63; v <= 85; v++) assert.ok(!probe(-20, v), 'through the gate');
    for (const [u, v] of [[-15.43, 71.85], [-24.57, 72.95], [-30.4, 71.7], [-34, 68], [5, -34], [1, 32.2]]) {
      assert.ok(probe(u, v), 'gate, kiosk, building and rail at ' + [u, v]);
    }
    for (let v = 34; v <= 43; v += .5) assert.ok(!probe(1, v, true), 'grass bank');

    // Run down the bank on a slow device. Keep the feet on the grass,
    // but still let the same visitor jump away from it on the next frame.
    const keys = new Set(['KeyW', 'ShiftLeft']), noop = () => {};
    const ground = (u, v) => height(tile, u, v);
    const floor = (u, v, y, step, hit) => Math.max(ground(u, v), grounds.platformAt(u, v, y, step, false, hit));
    const pos = new Vector3(x + c + 34 * s, 0, z + 34 * c - s);
    pos.y = floor(pos.x, pos.z);
    const player = new Group(), st = { pos, mode: 'walk', camYaw: row.ry - Math.PI, onGround: true, vy: 0, yaw: 0, walkPhase: 0 };
    for (const k of ['ra', 'la', 'rl', 'll']) player.userData[k] = new Group();
    const { updateWalk } = createWalking([coll, st, {}, {}, keys, new Vector3()],
      [ground, floor, noop, () => player, noop, noop, noop], { t: [], lsK: [] });
    const top = pos.y;
    for (let n = 0; n < 34; n++) {
      updateWalk(.05);
      assert.ok(st.onGround && Math.abs(pos.y - floor(pos.x, pos.z)) < .01, 'downhill step ' + n);
    }
    assert.ok(pos.y < top - 10);
    keys.add('Space');
    updateWalk(.05);
    assert.ok(!st.onGround && st.vy > 0, 'jump away from the slope');
    assert.ok(!probe(-15.5, 8.5, true), 'lawn');
    for (let i = 0; i < 12; i++) for (let j = 0; j <= 8; j++) {
      const a = -2.45 + 1.4 * (i + .5) / 12, r = j ? 9 + (j - .5) * 1.25 : 6;
      assert.ok(!probe(-46.5 + r * Math.cos(a), 70 + r * Math.sin(a), true), 'theatre floor and rows');
    }
  } finally {
    grounds?.dispose();
    restore();
  }
}

// Relative heights in metres from the detailed terrain, after road grading.
// The drive at (-20, 72) crosses below the entrance canopy.
const sites = [
  ['hyoseok', 'lit-pyeongchang-leehyoseok', [[-20, 72, -13.43], [-12, 40, -6.58], [0, -25, 1.74]]],
  ['hangpaduri', 'ancient-jeju-hangpaduri', [[-60, -45, .01], [60, 45, .08]]],
  ['bangju', 'seogwipo-bangju-church', [[0, 40.2, -5.33], [32, 40.2, -4.77]]],
  ['altteureu', 'seogwipo-altteureu-hangars', [[-92, 20, -2.1], [80, 62, -2.1], [0, 20, -.8]]],
  ['dongmun', 'jeju-dongmun-market', [[-60, -45, -4.15], [60, 45, 1.85]]],
];
for (const fast of [true, false]) {
  requests.length = 0;
  const kr = await make(), tile = (x, z) => build(kr, x, z, fast);
  await tile(120, -6);
  await tile(-44, 450);
  assert.deepEqual(requests, []);
  for (const [name, id, points] of sites) {
    const { lat, lon } = heroLandmarks.find(h => h.id === id);
    const row = meta.find(h => h.id === id), { ry = 0 } = row, c = Math.cos(ry), s = Math.sin(ry);
    const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
    const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000);
    const t = await tile(tx, tz), base = height(t, x, z);
    assert.ok(Math.abs(base - landmarkDemY[id]) < .15, id + ' ground at ' + base);
    for (const [u, v, y] of points) {
      const h = height(t, x + u * c + v * s, z + v * c - u * s) - base;
      assert.ok(Math.abs(h - y) < .1, id + ' slope at ' + [u, v] + ' is ' + h);
    }
    if (name === 'hyoseok') await courtyard(t, x, z, base, row);
    if (name === 'altteureu') await shelters(t, x, z, base, row);
    edge(t, await tile(tx + Math.sign(x - tx * 1000 - 500), tz));
    edge(t, await tile(tx, tz + Math.sign(z - tz * 1000 - 500)));
    assert.equal(requests.at(-1), 'data/slopes-' + name + '.bin');
  }
  assert.equal(requests.length, sites.length, 'share a file across the tile boundary');
}

// A departing viewer can stop waiting for terrain. Another viewer of
// the same file can still finish, and a return trip can reuse it.
const next = await make(), ac = new AbortController(), loaded = globalThis.fetch;
const waiting = Promise.withResolvers(), resume = Promise.withResolvers();
requests.length = 0;
globalThis.fetch = async file => {
  if (file === 'data/slopes-hyoseok.bin') {
    waiting.resolve();
    await resume.promise;
  }
  return loaded(file);
};
const leaving = next.buildTerrain(122, -6, ac.signal, true);
await waiting.promise;
const arriving = build(next, 122, -6, true);
ac.abort();
resume.resolve();
await assert.rejects(leaving, { name: 'AbortError' });
globalThis.fetch = loaded;
for (const t of [await arriving, await build(next, 122, -6, true)])
  assert.ok(height(t, 122840, -5190) < 590);
assert.deepEqual(requests, ['data/slopes-hyoseok.bin']);

// Truncation in the small second grid must also trigger a retry.
const kr = await make(), gate = () => build(kr, 122, -6, true);
torn = true;
assert.ok(height(await gate(), 122840, -5190) > 610);
assert.ok(kr.demMissed(122, -6) && kr.demWait(122, -6));
torn = false;
const now = performance.now.bind(performance);
performance.now = () => now() + 4000;
try {
  assert.ok(!kr.demWait(122, -6));
  assert.ok(height(await gate(), 122840, -5190) < 590);
  assert.ok(!kr.demMissed(122, -6));
} finally { delete performance.now; }
console.log('[PASS] Pyeongchang and Jeju terrain, fast and offline, five sites, museum paths, shelter floors and headroom, shared edges, return trip and file retry');

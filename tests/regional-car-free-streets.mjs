// [BLDG-A] V64 car-free downtown streets (gpu-a shots-1213-y Dongseong-ro 1: at 35.8700,128.5950 Friday 21:00 the camera stood among
// cars on Daegu Jungang-daero and Dongseong-ro, OSM living streets that the road tiles carry as class 1 car roads):
//  1. public/traffic-ext/car-free.js rules: an edge along a car-free line (half its length or more) is car-free; a crossing road, a
//     parallel road 20 m off and a road touching the line for a short stretch are not; parked spots on the street are refused, 10 m off
//     are fine
//  2. public/traffic-ext/car-free.json (scripts/bake-car-free-streets.mjs): OSM lines at the shot (Jungang-daero and Dongseong-ro living
//     streets), every way inside its downtown circles
//  3. the traffic manager on the real regional roads (harness of tests/regional-night-traffic.mjs, copied), Friday 21:00, 40 s at
//     the shot and at Gwangju Chungjang-ro: the regional edges along car-free lines are flagged (e.cf; the graph is built as before,
//     same edges); no car or truck drives on a flagged edge; no vehicle but a bus (moving or parked, every instanced traffic mesh)
//     stands within 15 m of a car-free line (the tiles carry Jungang-daero 13 m to each side) unless it is on an open edge crossing it
//     or in a stall of a registered parking lot beside the street;
//     none within 8 m of the shot eye; traffic still runs on the open roads around (the Daegu class 2 road 100 m north)
// Run: node tests/regional-car-free-streets.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createCarFree, loadCarFree } from '../public/traffic-ext/car-free.js';
import { TILE, Q } from '../public/traffic-ext/parking-lots-tile.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

// 1) rules on a made-up street: car-free line along x from 0 to 200 at z 0
{
  const CF = createCarFree({ w: [[0, 0, 0, 200, 0]] });
  assert.equal(CF.edgeCarFree([10, 0.5, 100, 0.5, 190, 0.5]), 1, 'an edge on the street is car-free');
  assert.equal(CF.edgeCarFree([-100, 0.5, 0, 0.5, 150, 0.5]), 1, 'an edge more than half on the street is car-free');
  assert.equal(CF.edgeCarFree([-150, 0.5, 0, 0.5, 40, 0.5]), 0, 'an edge touching the street for 40 of 190 m is open');
  assert.equal(CF.edgeCarFree([100, -120, 100, 120]), 0, 'the crossing road is open');
  assert.equal(CF.edgeCarFree([0, 20, 200, 20]), 0, 'the parallel road 20 m off is open');
  assert.ok(!CF.parkOk(50, 2) && CF.parkOk(50, 10), 'no parked car on the street, fine 10 m off');
  console.log('[PASS] 1. rules: edges on the street car-free, crossing, parallel and touching roads open, parking refused on the street');
}

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
// 2) data
const CF = await loadCarFree(), DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/traffic-ext/car-free.json'), 'utf8'));
{
  assert.ok(DATA.w.length >= 40 && /OpenStreetMap/.test(DATA.src), `OSM car-free ways (${DATA.w.length})`);
  for (const [la, lo, what] of [[35.86986, 128.5947, 'Jungang-daero living street'], [35.8692, 128.59492, 'Dongseong-ro living street']]) { const [x, z] = toXZ(la, lo); assert.ok(CF.near(x, z, 3), `${what} is car-free`); }
  const zs = DATA.zones.map(([, la, lo, r]) => [...toXZ(la, lo), r]);
  for (const r of DATA.w) assert.ok(zs.some(([x, z, R]) => { for (let i = 1; i < r.length; i += 2) if (Math.hypot(r[i] - x, r[i + 1] - z) < R) return true; return false; }), 'every way inside a downtown circle');
  console.log(`[PASS] 2. data: ${DATA.w.length} OSM ways (${DATA.w.filter(r => r[0] === 0).length} pedestrian), Jungang-daero and Dongseong-ro living streets at the shot`);
}

// 3) traffic on the real regional roads
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
// Stalls of registered parking lots (public/data/parking-std) beside a car-free street. A lot is not the street: its cars may stand
// there as long as the street and its kerbs stay clear (parkOk, the game's own rule).
const lotStalls = (X, Z) => {
  const out = [];
  for (let i = Math.floor((X - 300) / TILE); i <= Math.floor((X + 300) / TILE); i++) for (let j = Math.floor((Z - 300) / TILE); j <= Math.floor((Z + 300) / TILE); j++) {
    const f = `public/data/parking-std/p_${i}_${j}.bin`;
    if (!fs.existsSync(f)) continue;
    const b = fs.readFileSync(f), n = b.readUInt32LE(4);
    for (let k = 0, o = 8; k < n; k++, o += 6) { const x = i * TILE + b.readUInt16LE(o) * Q, z = j * TILE + b.readUInt16LE(o + 2) * Q; if (Math.hypot(x - X, z - Z) < 300 && CF.parkOk(x, z)) out.push([x, z]); }
  }
  return out;
};
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
async function run(la, lo, secs, hour, wd) {
  const [X, Z] = toXZ(la, lo), full = await chunksAt(X, Z), stalls = lotStalls(X, Z), inLot = (x, z) => stalls.some(s => Math.hypot(s[0] - x, s[1] - z) < .3);
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: wd };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { along: 0, flagged: 0, carOnCf: 0, busOnCf: 0, onCf: 0, eye: 0, seen: 0, live: 0, samples: [] };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 20) continue;
    const live = T.graph.edges.filter(e => e.kr && !e.dead && e.pts?.length >= 4);
    S.live = Math.max(S.live, live.length);
    // an edge along a car-free line (by the module's own rule) that is not flagged; flagged edges near the shot
    for (const e of live) if (Math.hypot(e.mx - X, e.mz - Z) < 400) { if (CF.edgeCarFree(e.pts) && !e.cf) S.along++; if (e.cf) S.flagged++; }
    for (const a of T.agents) if (a.active && a.edge?.cf) a.isBus ? S.busOnCf++ : S.carOnCf++;
    const onLive = (x, z) => live.some(e => { if (e.cf) return false; for (let i = 0; i + 3 < e.pts.length; i += 2) if (segD(x, z, e.pts[i], e.pts[i + 1], e.pts[i + 2], e.pts[i + 3]) < (e.w || 6) / 2 + 1) return true; return false; });
    scene.traverse(o => {
      // vehicle meshes only (not the signal poles, lamps, road signs, debris or bus doors)
      // (buses keep their routes along car-free streets: bus meshes left out)
      if (!o.isInstancedMesh || !/^traffic-/.test(o.name) || /^traffic-(light|road-signs)/.test(o.name) || /Bus|coach/.test(o.name)) return;
      const M = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) {
        const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14];
        if (y < -1000 || M[i * 16] === 0 && M[i * 16 + 2] === 0 || Math.hypot(x - X, z - Z) > 250) continue;
        S.seen++;
        if (Math.hypot(x - X, z - Z) < 8) S.eye++;
        if (CF.near(x, z, 15) && !onLive(x, z) && !inLot(x, z)) { S.onCf++; if (S.samples.length < 5) S.samples.push([o.name, Math.round(x), Math.round(z)]); }
      }
    });
  }
  S.T = T; S.X = X; S.Z = Z;
  return S;
}
const res = [];
for (const [name, la, lo] of [['daegu-dongseong 35.8700,128.5950', 35.8700, 128.5950], ['gwangju-chungjang 35.1480,126.9165', 35.1480, 126.9165]]) {
  const S = await run(la, lo, 40, 21, 5);
  console.log(`[info] ${name} Fri 21:00: ${S.live} live regional edges, ${S.flagged} flagged car-free near the shot (${S.along} along a line unflagged), car samples on flagged edges ${S.carOnCf} (buses ${S.busOnCf}), ${S.seen} vehicle samples in 250 m; vehicles on car-free streets ${S.onCf} ${JSON.stringify(S.samples)}, within 8 m of the eye ${S.eye}`);
  res.push([name, S]);
}
for (const [name, S] of res) {
  assert.ok(S.flagged > 0 && S.along === 0, `${name}: edges along car-free streets flagged (${S.flagged}, ${S.along} not)`);
  assert.equal(S.carOnCf, 0, `${name}: no car on a car-free edge`);
  assert.equal(S.onCf, 0, `${name}: no vehicle on a car-free street`);
  assert.equal(S.eye, 0, `${name}: no vehicle at the eye`);
  assert.ok(S.live > 50 && S.seen > 50, `${name}: traffic still runs around (${S.live} edges, ${S.seen} samples)`);
}
{
  const S = res[0][1], [x, z] = toXZ(35.87072, 128.59661);
  assert.ok(S.T.graph.edges.some(e => e.kr && !e.dead && e.pts.some((v, i) => i % 2 === 0 && Math.hypot(v - x, e.pts[i + 1] - z) < 60)), 'the Daegu class 2 road north of the shot keeps its edges');
}
console.log(`[PASS] 3. traffic: ${res.map(([n, S]) => `${n.split(' ')[0]} ${S.live} edges (${S.flagged} car-free), 0 cars on them, 0 vehicles on car-free streets or at the eye`).join('; ')}`);
console.log('=== REGIONAL CAR-FREE STREETS TESTS PASSED ===');
process.exit(0);

// [BLDG-B] regional coverage round KTX stations (gpu-a shots-1214-s: Cheonan-Asan station 36.7940,127.1040 with 0 citizens, cars and
// signals within 300 m at 20 h; Pyeongtaek 36.9910,127.0850 crosswalk-like stripes through a lot). Checks:
//  1. minorRoadsFill (src/korea-stream.js): in a chunk where OSM's class 1..4 length reaches 1.6x the official one and its arterials 1 km
//     (new towns the road-name map lacks), OSM arterials fill in 6 m clear of official roads, runs under 30 m dropped; a chunk with full
//     official data keeps its arterials to the official map;
//  2. buildRoadGraph opt.arms (src/traffic/index.js, regional graphs only): a side road meeting one carriageway of a one-way pair takes a
//     light; without opt (Seoul) it does not;
//  3. clearLaneStalls: stall-line lot cover along a lane becomes plain asphalt lot, a lot block 60 m off keeps its lines;
//  4. real tiles (offline, child run): Gwangmyeong station 37.41706,126.88524 next to Seoul's signal tiles builds a regional graph and
//     carries cars within 300 m (a real-signal tile refresh took the chunk commit tag, so no regional graph was built).
// Run: node tests/regional-ktx-coverage.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer, minorRoadsFill, clearLaneStalls } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, buildRoadGraph } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

if (!process.argv[2]) {
  const mk = (c, w, pts) => ({ c, w, fl: 0, pts: Float32Array.from(pts) });
  {
    // thin chunk: one official street, OSM grid of arterials 1.2 km and more
    const base = [{ c: 3, w: 10, flags: 0, pts: [0, 100, 300, 100] }];
    const mv = [{ r: [
      mk(2, 14, [0, 103, 300, 103]), // duplicate of the official street, 3 m off
      mk(2, 14, [0, 300, 480, 300]), // new-town boulevard
      mk(2, 14, [0, 400, 480, 400]),
      mk(3, 10, [200, 100, 200, 480]), // from the official street to the boulevards
      mk(3, 10, [450, 490, 450, 499]), // 9 m stub
    ] }];
    const out = minorRoadsFill(base, mv, 0, 0), art = out.filter(r => r.c <= 3);
    assert.ok(art.some(r => r.c === 2 && r.pts[1] === 300) && art.some(r => r.c === 2 && r.pts[1] === 400), `boulevards filled ${JSON.stringify(art.map(r => [r.c, r.pts[1]]))}`);
    assert.ok(!art.some(r => r.pts[1] > 100 && r.pts[1] < 106 && r.pts[3] < 106), 'duplicate of the official street dropped');
    const side = art.find(r => r.c === 3 && r.pts[0] === 200);
    assert.ok(side && side.pts[1] > 100 && side.pts[1] < 120, `side street filled and still meets the official street (starts z ${side?.pts[1]})`);
    assert.ok(!art.some(r => r.pts[0] === 450), 'stub under 30 m dropped');
    // full official data: the same boulevards stay out
    const base2 = [...base, ...[150, 250, 350, 450].map(z => ({ c: 3, w: 10, flags: 0, pts: [0, z, 480, z] }))];
    assert.equal(minorRoadsFill(base2, mv, 0, 0).filter(r => r.c <= 3).length, 0, 'official data complete: no OSM arterials');
    console.log('[PASS] 1. minorRoadsFill fills OSM arterials only where the official map is thin');
  }
  {
    // one-way pair (eastbound z 0, westbound z 14, class 2) and a two-way side road (class 3) from the eastbound carriageway southwards
    // (split at the junction as noderizeWays hands regional ways over)
    const roads = [[2, 7, -200, 0, 0, 0], [2, 7, 0, 0, 200, 0], [2, 7, 200, 14, -200, 14], [3, 8, 0, 0, 0, -200]], ow = ['1', '1', '1', 0];
    const lit = g => g.lights.filter(L => Math.hypot(L[0], L[1]) < 40).length;
    const a = buildRoadGraph(roads, null, null, ow, undefined, { arms: 1 }), b = buildRoadGraph(roads, null, null, ow);
    assert.ok(lit(a) >= 1, `with opt.arms the junction takes a light (${lit(a)})`);
    assert.equal(lit(b), 0, 'without opt (Seoul rule) unchanged: no light at a 2-outgoing node');
    console.log(`[PASS] 2. buildRoadGraph opt.arms: ${lit(a)} light at the one-way pair junction, Seoul rule 0`);
  }
  {
    const n = 40, cell = 10, cv = new Uint8Array(n * n), S = 25;
    // strip 2 cells wide along a lane at z 105 (cells z 100 and 110), x 50..300; a 6 x 6 lot block at x 100..150, z 200..250
    for (let i = 5; i <= 30; i++) { cv[10 * n + i] = S; cv[11 * n + i] = S; }
    for (let j = 20; j <= 25; j++) for (let i = 10; i <= 15; i++) cv[j * n + i] = S;
    clearLaneStalls(cv, n, cell, 0, 0, [[[40, 105, 310, 105], 5.2]]);
    let strip = 0, block = 0;
    for (let i = 5; i <= 30; i++) strip += (cv[10 * n + i] === S) + (cv[11 * n + i] === S);
    for (let j = 20; j <= 25; j++) for (let i = 10; i <= 15; i++) block += cv[j * n + i] === S;
    assert.equal(strip, 0, `no stall lines left along the lane (${strip})`);
    assert.equal(cv[10 * n + 12], 14, 'the lane strip is plain asphalt lot');
    assert.equal(block, 36, `lot block 95 m off keeps its lines (${block})`);
    console.log('[PASS] 3. clearLaneStalls: lane strip cleared, lot block kept');
  }
  const me = fileURLToPath(import.meta.url);
  const r = spawnSync(process.execPath, [me, '37.41706', '126.88524'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const line = (r.stdout || '').split('\n').find(l => l.startsWith('{"kr"'));
  assert.ok(line, `Gwangmyeong child run (${r.status}) ${(r.stderr || '').slice(-600)}`);
  const g = JSON.parse(line);
  console.log(`[info] Gwangmyeong station at 20:00: ${g.kr} regional edges, ${g.near} within 300 m, ${g.cars} cars within 300 m`);
  assert.ok(g.kr > 300 && g.near >= 5, `regional graph built (${g.kr}, ${g.near} near)`);
  assert.ok(g.cars >= 5, `cars round the station (${g.cars})`);
  console.log('[PASS] 4. Gwangmyeong station: regional traffic');
  console.log('=== REGIONAL KTX COVERAGE TESTS PASSED ===');
  process.exit(0);
}
const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

const LAT = +process.argv[2], LON = +process.argv[3], X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 200, `real near chunks carry city roads (${nRoads})`);
const order = [...full.keys()].sort((a, b) => { const d = k => { const [x, z] = k.split(',').map(Number); return (x - ctx) ** 2 + (z - ctz) ** 2; }; return d(a) - d(b); });

const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, weekday: 3 }; // a Wednesday: the weekday rush curve (weekends, holidays: tests/korea-weekend-traffic.mjs)
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  const [gx, gz] = f.slice(3, -5).split('_').map(Number);
  if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);



const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
globalThis.__game = { hour: 20, weekday: 5 };
for (let k = 0; k < 900; k++) { frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1)); }
const near = (x, z, R) => Math.hypot(x - X, z - Z) < R;
const krE = T.graph.edges.filter(e => e.kr && !e.dead);
console.log(JSON.stringify({ kr: krE.length, near: krE.filter(e => e.pts.some((v, j) => j % 2 === 0 && near(v, e.pts[j + 1], 300))).length, cars: T.agents.filter(a => a.active && near(a.motion[4], a.motion[6], 300)).length }));
process.exit(0);

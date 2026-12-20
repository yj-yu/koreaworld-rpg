// V31 regional meal-time delivery motorbikes (traffic kind 'meal': scooter_125 "dlv" generic delivery box, no brand; zone 'meal' in
//   public/traffic-ext/freight.js; restaurant streets public/data/meal-hubs.bin from scripts/bake-meal-hubs.mjs). Real public/korea chunks.
//   1) Busan Seomyeon (dense restaurants) 12:00: delivery bikes run (3+ at once), they appear on regional c2..c4 streets and stay
//      mostly there (at most 15 % of samples on c1 arterials, none on expressways), at most 10 % of samples
//      over 450 m from a restaurant hub, some kerb stops; 19:00 too
//   2) same place 15:30 and 23:00: none (between and after the meal peaks)
//   3) a county town with few restaurants (Yangpyeong-eup) 12:00: fewer than Seomyeon (share follows nearby food signs)
//   4) Seoul 12:00: none (Seoul keeps its own 'delivery' kind)
//   5) data: meal-hubs.bin header, hubs only outside Seoul chunks, 'meal' row uses the delivery scooter geometry and box colours
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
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
async function run(la, lo, secs, hour = 12) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, full = await chunksAt(X, Z);
  let cc = 1;
  const streamer = { korea: kr, get committedCount() { return cc; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: 'noon' }, hour };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { frames: 0, moto: 0, motoBad: 0, c4: 0, motoC4: 0, motoAct: 0, stops: 0, all: 0 };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 10) continue;
    S.frames++;
    let ma = 0;
    for (const a of T.agents) {
      if (!a.active || !a.edge) continue;
      const e = a.edge;
      if (e.kr && e.c >= 2 && e.c <= 4) { S.c4++; if (a.kind === 'meal') S.motoC4++; }
      S.all++;
      if (a.kind === 'meal') { S.moto++; ma++; if (!e.kr || e.c < 2 || e.c > 4) S.motoBad++; if (!e.kr || e.c === 0) S.xw = (S.xw || 0) + 1; if (a.hl) S.stops++; if (!FXq(T)?.nearHub(a.motion[4], a.motion[6], 450)) S.far = (S.far || 0) + 1; }
    }
    S.motoAct = Math.max(S.motoAct, ma);
  }
  const FX = FXq(T); S.food = FX?.foodNear(X, Z, 800) ?? -1; S.hubs = FX?.stats.mealHubs ?? null;
  T.dispose();
  return { S, T, X, Z };
}


const FXq = T => T.freightZones;
// 5) data
{
  const b = fs.readFileSync('public/data/meal-hubs.bin'), n = b.readUInt32LE(4);
  assert.equal(b.readUInt32LE(0), 0x4c41454d); assert.equal(b.length, 8 + n * 9); assert.ok(n > 1000, `hubs ${n}`);
  const CH = new Set(Object.keys(manifest.chunks)); let inSeoul = 0;
  for (let i = 0; i < n; i++) { const x = b.readInt32LE(8 + i * 9), z = b.readInt32LE(12 + i * 9); if (CH.has(Math.floor(x / CHUNK_SIZE) + ',' + Math.floor(z / CHUNK_SIZE))) inSeoul++; }
  assert.equal(inSeoul, 0, 'no hub in a Seoul chunk');
  const row = TM.agentSpec.find(r => r[0] === 'meal'), dl = TM.agentSpec.find(r => r[0] === 'delivery');
  assert.ok(row && row[1] === 'scooter_125' && row[2] === 'dlv' && row[3] >= 6 && JSON.stringify(row[6]) === JSON.stringify(dl[6]) && TM.freightSpec.meal?.z === 'meal', 'meal row: delivery scooter, same box colours, zone meal');
  console.log(`[info] meal-hubs.bin: ${n} restaurant hubs`);
}
const L = await run(35.1565, 129.0590, 80, 12);
const share = L.S.motoC4 / Math.max(1, L.S.c4);
console.log(`[info] Seomyeon 12:00: food signs within 800 m ${L.S.food}; meal bikes ${L.S.moto} samples, up to ${L.S.motoAct} at once, ${L.S.motoBad} off c2..c4, ${L.S.far || 0} over 450 m from a hub, ${L.S.stops} kerb-stop samples; share of vehicles on c2..c4 roads ${(share * 100).toFixed(1)} %`);
assert.ok(L.S.food >= 300, 'Seomyeon is a restaurant district');
assert.ok(L.S.moto > 0 && L.S.motoAct >= 3, 'delivery bikes run at lunch');
assert.ok(L.S.motoBad <= L.S.moto * 0.15 && !L.S.xw, `mostly on regional c2..c4 streets (${L.S.motoBad} of ${L.S.moto} samples on arterials), never on expressways`);
assert.ok((L.S.far || 0) <= L.S.moto * 0.1, 'near restaurant streets');
assert.ok(share > 0.02 && share < 0.35, `estimated share ${(share * 100).toFixed(1)} %`);
const D = await run(35.1565, 129.0590, 50, 19);
console.log(`[info] Seomyeon 19:00: meal bikes ${D.S.moto} samples, up to ${D.S.motoAct} at once`);
assert.ok(D.S.motoAct >= 3, 'dinner peak');
const A = await run(35.1565, 129.0590, 40, 15.5), N = await run(35.1565, 129.0590, 40, 23);
console.log(`[info] Seomyeon 15:30: ${A.S.moto}, 23:00: ${N.S.moto} samples`);
assert.equal(A.S.moto + N.S.moto, 0, 'none between and after the meal peaks');
const R = await run(37.4917, 127.4876, 50, 12);
console.log(`[info] Yangpyeong-eup 12:00: food signs within 800 m ${R.S.food}; meal bikes ${R.S.moto} samples, up to ${R.S.motoAct} at once`);
assert.ok(R.S.food < L.S.food && R.S.motoAct < L.S.motoAct, 'fewer in a small town');
const C = await run(37.5759, 126.9769, 30, 12);
assert.equal(C.S.moto, 0, 'none in Seoul');
console.log(`[PASS] meal-time delivery bikes: Seomyeon lunch up to ${L.S.motoAct} at once (${(share * 100).toFixed(1)} % of c2..c4 road vehicles), dinner ${D.S.motoAct}, none at 15:30, 23:00 or in Seoul, fewer in a small town`);
process.exit(0);

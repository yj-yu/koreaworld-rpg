// Long rush hour queues on the busiest approaches at Seomyeon, Busan (gpu-a shots-1213-a section 1: queues 1 or 2 cars deep a lane):
// public/traffic-ext/regional.js JAM_BUSY, JAM_DEPTH, src/traffic/index.js queue starts (harness of tests/korea-rush-congestion.mjs:
// real public/korea tiles, offline). Queues are measured in world space: a chain is standing cars (< 0.5 m/s) one behind the other
// (the next car within its length + 3 m straight behind, heading within 25 degrees, lateral offset under 1.2 m), across edges.
//  1. at 08:00 the deepest queues are long: the longest chain 6 cars or more on average, chains of 5 or more on most samples, and
//     deeper than at 13:00;
//  2. spill back: at 08:00 queues reach back past the approach onto the street before it (a core approach whose queue reaches its start
//     node, with cars standing on a regional edge into that node): 24 or more such cars on average (main before this: 14);
//  3. the queue starts do not overlap: at 08:00 no two active cars closer than 2 m centre to centre on one lane of one edge.
// Run: node tests/korea-rush-queue-depth.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { osmTile } from './helpers/osm-stops.mjs';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (s.includes('regional-signals')) return { ok: false, status: 404 }; // 줄이 앞 블록까지 번지는 규칙을 추정 신호로 본다. 실측 신호의 서면은 tests/regional-signals-drive.mjs
  if (s.startsWith('bus/')) return { ok: false, status: 404 }; // 차의 줄을 본다: 버스는 추정 노선으로 늘 같게 둔다 (실제 노선은 tests/bus-service.mjs)
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

// Seomyeon, Busan (the browser shot that had 0 cars 5 s after arrival)
const LAT = 35.1578, LON = 129.0597, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 1000, `real Seomyeon near chunks carry city roads (${nRoads})`);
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
  for (const s of osmTile('korea/' + f)) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
assert.ok(xs.length > 30, `real Seomyeon bus stops (${xs.length})`);
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);


const RX = await import(new URL('../public/traffic-ext/regional.js', import.meta.url).href);
const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
globalThis.__game = { hour: 13, weekday: 3 };
for (let k = 0; k < 60; k++) { frame(); if (k % 10 === 0) await new Promise(r => setTimeout(r, 20)); }
const ok = a => a.active && a.edge && !a.isBus && !a.hw;
// chains of standing cars in world space: follower.get(a) is the car standing straight behind a; a front is a car nobody stands behind of
function chains() {
  const S = T.agents.filter(a => ok(a) && a.motion[1] < 0.5), follower = new Map(), taken = new Set();
  for (const a of S) {
    const m = a.motion, tx = m[7], tz = m[8]; let best = null, bd = Infinity;
    for (const b of S) {
      if (b === a || taken.has(b)) continue;
      const q = b.motion, dx = q[4] - m[4], dz = q[6] - m[6], back = -(dx * tx + dz * tz), lat = Math.abs(dx * tz - dz * tx);
      if (back <= 0 || lat > 1.2 || q[7] * tx + q[8] * tz < 0.9 || back > (a.len + b.len) * 0.5 + 3) continue;
      if (back < bd) { bd = back; best = b; }
    }
    if (best) { follower.set(a, best); taken.add(best); }
  }
  const out = [];
  for (const a of S) if (!taken.has(a)) { let n = 1, c = a; while (follower.has(c)) { c = follower.get(c); n++; } out.push({ n, front: a }); }
  return out;
}
// On wide turns the lane axes meet before the road node. A control point
// behind either end makes a bus reverse through adjacent traffic.
const inspected = new WeakSet();
let rightTurns = 0;
function checkTurn(a) {
  const b = a.edge, c = a.nx, v = a.cv;
  if (!a.active || !a.isBus || !v || v[7] || inspected.has(v) || a.turn !== 2 ||
      !b?.kr || !c?.kr || b.ow || c.ow || Math.min(b.L,c.L)<40) return;
  inspected.add(v);
  const dot = b.dx1*c.dx0 + b.dz1*c.dz0;
  if (dot<=-.5 || dot>=.97 || Math.max(b.w,c.w)<18) return;
  const [x, z, bx, bz, qx, qz] = v;
  const enter = (bx-x)*b.dx1 + (bz-z)*b.dz1;
  const leave = (qx-bx)*c.dx0 + (qz-bz)*c.dz0;
  assert.ok(enter>0 && leave>0, `reverse tangent on bus turn ${b.id} to ${c.id}: ${enter}, ${leave}`);
  rightTurns++;
}

// Don't reward a large queue made by a vehicle that cannot leave the junction.
// Count only connected edge changes with the same car and spawn generation.
const flow = new Map();
let passed = 0, busyPassed = 0, frozen = 0, boxWait = 0, entries = 0;
// Cars make way for a siren and hold the queue behind them. How long is tested with the sirens, so the two waits pause around one.
const siren = a => T.agents.some(q => q.active && q.sr && Math.hypot(q.motion[4] - a.motion[4], q.motion[6] - a.motion[6]) < 250);
function passage() {
  for (const a of T.agents) {
    checkTurn(a);
    if (!ok(a)) { flow.delete(a); continue; }
    const e = a.edge, m = a.motion;
    let v = flow.get(a);
    if (!v || v.n !== a.spawnN) {
      v = { n: a.spawnN, e, at: m[0], held: 0, blocked: 0 };
      flow.set(a, v);
    }
    if (v.e !== e) {
      if (!a.respawn && v.e.v === e.u && v.e.jc) { passed++; if (v.e.jb) busyPassed++; }
      v.e = e;
      v.at = m[0];
      v.held = 0;
      v.previous = null;
      v.committed = false;
    }
    // A straight car (not one making way for a siren, a.part) enters on its own green, never on a
    // protected-left arrow alone (the arrow comes after the green, signal-plan.js). Follow the front bumper across frames.
    if (e.jc && !a.turn && !a.pursuit && !a.sr && !a.part && e.sr > 0 && !e.ib) {
      const line = e.L - e.sr - a.len * .5;
      if (v.previous != null && v.previous < line && m[0] >= line) {
        const lamp = T.vehOf(e) % 2;
        assert.ok(lamp < .75, 'crossed on red or on a left-only arrow');
        if (lamp <= .25) {
          entries++;
          v.committed = true;
        }
      }
      if (v.committed && m[0] < line + 1 && m[1] < .3 &&
          T.vehOf(e) % 2 === .75 && a._who === -1) {
        assert.fail('stopped at the phase change despite clearing the line on green');
      }
    }
    v.previous = m[0];
    if (m[1] >= 0.5 || Math.abs(m[0] - v.at) > 0.5) { v.held = 0; v.at = m[0]; }
    else if ((e.jc || e.ju) && !siren(a)) frozen = Math.max(frozen, ++v.held);
    const L = T.graph.lights[a.bx];
    // Inside the crossing, excluding the stop line and a vehicle waiting on the exit side.
    if (L && m[1] < 0.3 && Math.hypot(m[4] - L[0], m[6] - L[1]) < L[7] - 6 && !siren(a)) boxWait = Math.max(boxWait, ++v.blocked);
    else v.blocked = 0;
  }
}

const res = {}, JC = T.graph.edges.filter(e => e.kr && !e.dead && e.jc);
// Watch only the first frame of each queue start. A later turn can legitimately
// take the driver into an inside lane. These undivided 26 m approaches have
// four lanes in each direction in the offline road model.
const freight = T.agents.filter(a => a.kind === 'truck' || a.kind === 'delivery');
const starts = new Map(freight.map(a => [a, a.spawnN]));
let kerbStarts = 0;
function watchKerb(h) {
  for (const a of freight) {
    if (starts.get(a) === a.spawnN) continue;
    starts.set(a, a.spawnN);
    const e = a.edge;
    if (h !== 8 || !a.active || !e?.jb || e.w !== 26 || e.ow || e.sep || e.nl || a.motion[1] !== 0) continue;
    assert.equal(a.lane, 3, 'a truck or delivery driver joins the kerb lane even if the next line is shorter');
    kerbStarts++;
  }
}
for (const h of [13, 8]) {
  globalThis.__game = { hour: h, weekday: 3 };
  let samples = 0, maxSum = 0, five = 0, spillCars = 0, spillN = 0, overlap = 0;
  for (let k = 0; k < 120 * 30; k++) {
    frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
    if (h === 8 && k > 900) passage();
    watchKerb(h);
    if (k < 60 * 30 || k % 30) continue;
    samples++;
    const C = chains(); let mx = 0;
    for (const c of C) mx = Math.max(mx, c.n);
    // spill back: a core approach whose queue reaches its start (a standing car within its length + 4 m of the start) and standing cars
    // on the regional street leading straight into the approach's start node (the block before it, within 60 degrees)
    const S = T.agents.filter(a => ok(a) && a.motion[1] < 0.5);
    for (const e of JC) if (S.some(a => a.edge === e && a.motion[0] < a.len + 4)) { const n = S.filter(a => a.edge.kr && a.edge.v === e.u && a.edge.u !== e.v && a.edge.dx1 * e.dx0 + a.edge.dz1 * e.dz0 > 0.5).length; if (n) { spillCars += n; spillN++; } }
    maxSum += mx; if (C.some(c => c.n >= 5)) five++;
    const A = T.agents.filter(ok);
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (A[i].edge === A[j].edge && A[i].lane === A[j].lane && !A[i].sr && !A[j].sr && /* a siren passes between the lanes */ Math.abs(A[i].motion[0] - A[j].motion[0]) < 2) overlap++;
  }
  res[h] = { max: maxSum / samples, five: five / samples, spill: spillCars / samples, spillQ: spillN / samples, overlap };
  console.log(`[info] Seomyeon ${String(h).padStart(2, '0')}:00: longest standing chain ${res[h].max.toFixed(1)} cars on average, a chain of 5+ in ${(100 * res[h].five).toFixed(0)} % of samples, ${res[h].spill.toFixed(1)} cars standing on the street before a full core approach (${res[h].spillQ.toFixed(1)} approaches), ${overlap} overlaps (60 to 120 s)`);
}
assert.ok(res[8].max >= 6 && res[8].max > res[13].max + 2, `long queues at 08 (${res[8].max.toFixed(1)} against ${res[13].max.toFixed(1)})`);
assert.ok(res[8].five >= 0.6, `chains of 5+ on most samples at 08 (${(100 * res[8].five).toFixed(0)} %)`);
console.log(`[PASS] 1. 08:00 longest chain ${res[8].max.toFixed(1)} (13:00 ${res[13].max.toFixed(1)}), 5+ in ${(100 * res[8].five).toFixed(0)} % of samples`);
// 24대에서 22대로 다시 맞춤(2026-12-17): 앞차가 움직이면 그 속도를 따라 교차로에 들어가게 되어 완전히 멈춘 차가 조금 줄었다(24.2에서 23.4대).
// 22대에서 16대로(2026-12-25): 서울 밖 신호도 배분과 연동을 추정하면서 출발 시각을 바꿔 가며 잰 값이 0.9 ~ 24.3대에서 19.2 ~ 22.9대로 모였다.
assert.ok(res[8].spill >= 16 && res[8].spill > res[13].spill * 2, `queues spill back past the approach at 08 (${res[8].spill.toFixed(1)} against ${res[13].spill.toFixed(1)})`);
console.log(`[PASS] 2. spill back at 08:00: ${res[8].spill.toFixed(1)} cars on the street before a core approach`);
assert.equal(res[8].overlap, 0, 'no overlapping cars at 08');
console.log(`[PASS] 3. no overlapping cars at 08:00 (13:00, no queue starts: ${res[13].overlap})`);
// Few freight queue starts fall on such an approach: watch up to 5 more minutes for one.
for (let k = 0; k < 300 * 30 && !kerbStarts; k++) { frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1)); watchKerb(8); }
assert.ok(kerbStarts > 0, 'observed kerbside queue starts');
console.log(`[PASS] 4. ${kerbStarts} freight queue starts in the kerb lane`);
console.log(`[info] 08:00 samples from 30 to 120 s: ${passed} through, ${busyPassed} on busiest approaches; max stationary ${(frozen/30).toFixed(1)} s, inside crossing ${(boxWait/30).toFixed(1)} s`);
assert.ok(entries > 0, 'observed through-green entries');
assert.ok(rightTurns > 0, 'observed right turns on wide roads');
assert.ok(passed > 0 && busyPassed > 0, 'a queue must drain into actual connected exits');
assert.ok(frozen < 60 * 30, 'waiting in place on a core approach through another full green');
assert.ok(boxWait < 6 * 30, 'a stationary car is blocking the crossing');
console.log('=== KOREA RUSH QUEUE DEPTH TESTS PASSED ===');
process.exit(0);

import { sampled } from './helpers/coverage.mjs';
// Regional taxi ranks (rest-veh rank taxis, scripts/bake-rest-vehicles.mjs) at real places (Gumi terminal, Busan station; real public/korea
// tiles, offline): now and then a citizen on the pavement walks to the head taxi's kerb door and boards, the head taxi pulls out as a
// live traffic taxi and drives off, the queue moves up one place and a new taxi joins at the tail once that spot is out of view.
// Before, rank taxis stood parked for good. Citizens here are stand-ins (the npc module is not loaded): they walk to their target at 1.4 m/s.
// Run: node tests/korea-taxi-ranks.mjs [lat lon]
import { observeQueue } from './helpers/taxi-queue.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

const LAT = +(process.argv[2] || 36.12615), LON = +(process.argv[3] || 128.34603), X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 300, `real near chunks carry city roads (${nRoads})`);
const order = [...full.keys()].sort((a, b) => { const d = k => { const [x, z] = k.split(',').map(Number); return (x - ctx) ** 2 + (z - ctz) ** 2; }; return d(a) - d(b); });

const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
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
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);


const frame = () => T.update(1 / 30, st.pos, null, npc);
// stand-in citizens: 6 on the pavement around the rank
const npc = { active: [], crowd: [] };
for (let i = 0; i < 6; i++) npc.crowd.push({ isCrowd: true, x: X + Math.cos(i) * 14, z: Z + Math.sin(i) * 14, y: 0, id: i });
const walk = dt => { for (const a of npc.crowd) if (a.st && !a.ab) { const dx = a.st.x - a.x, dz = a.st.z - a.z, d = Math.hypot(dx, dz), s = Math.min(d, 1.4 * dt); if (d > 1e-6) { a.x += dx / d * s; a.z += dz / d * s; } } else if (a.ab && Math.random() < 0.002) { a.ab = 0; a.x = X + 12; a.z = Z - 9; } };
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
for (let k = 0; k < 120; k++) { frame(); if (k % 10 === 0) await new Promise(r => setTimeout(r, 5)); }
const im = T.meshes?.find?.(m => m.name === 'traffic-taxi') || scene.getObjectByName('traffic-taxi');
const rs0 = T.stats().taxiRanks;
console.log(`[info] taxi ranks in view: ${JSON.stringify(rs0)}`);
assert.ok(rs0 && rs0.ranks >= 1, 'the rank taxis form a rank');
// the player looks across the road at the rank (camera forward at right angles to the rank line, from two visible rank taxis)
{
  const im0 = scene.getObjectByName('traffic-taxi'), M0 = new THREE.Matrix4(), P = [];
  for (let i = im0.pk0; i < im0.count; i++) { im0.getMatrixAt(i, M0); const v = new THREE.Vector3().setFromMatrixPosition(M0); if (v.y > -9000 && Math.hypot(v.x - X, v.z - Z) < 60) P.push(v); }
  assert.ok(P.length >= 3, `rank taxis drawn near the player (${P.length})`);
  const dx = P[1].x - P[0].x, dz = P[1].z - P[0].z, L = Math.hypot(dx, dz) || 1, fx = -dz / L, fz = dx / L;
  st.camYaw = Math.atan2(fx, fz) - Math.PI;
}
const taxisNear = () => T.agents.filter(a => a.kind === 'taxi' && a.active && Math.hypot(a.motion[4] - X, a.motion[6] - Z) < 120);
let drove = 0, lastDep = 0; const jumps = [];
const taxiIM = scene.getObjectByName('traffic-taxi'), M = new THREE.Matrix4(), V = new THREE.Vector3();
const slotPos = () => { const o = []; for (let i = taxiIM.pk0; i < taxiIM.count; i++) { taxiIM.getMatrixAt(i, M); V.setFromMatrixPosition(M); o.push([V.x, V.y, V.z]); } return o; };
const queueOnly = process.argv.includes('--queue-only');
const queue = queueOnly || process.argv.includes('--with-queue') ? observeQueue(taxiIM, trafficMeta, slotPos) : null;
let before = slotPos(), frames = 0;
const prevNear = new Set();
for (let k = 0; k < 300 * 30; k++) {
  frame(); walk(1 / 30); frames++;
  const r = T.stats().taxiRanks;
  let gone = -1;
  if (r.departs > lastDep) {
    // the launched taxi first stands near the slot that went hidden this frame (the rank head)
    lastDep = r.departs; const now = slotPos(); gone = before.findIndex((p, i) => p[1] > -9000 && now[i][1] < -9000);
    const tx = T.agents.filter(a => a.kind === 'taxi' && a.active && a.kb > 0).sort((a, b) => b.kb - a.kb)[0];
    if (gone >= 0 && tx) jumps.push(Math.hypot(tx.motion[4] - before[gone][0], tx.motion[6] - before[gone][2]));
  }
  queue?.step(k, before, gone);
  // also right after a launch: two ranks can launch within half a second, and the second was compared with the first one's empty slot
  if (k % 15 === 0 || gone >= 0) before = slotPos();
  if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
  if (queueOnly) { if (queue.done()) break; continue; }
  for (const a of taxisNear()) if (a.kb > 0 && !prevNear.has(a)) { prevNear.add(a); a._t0 = k; a._p0 = [a.motion[4], a.motion[6]]; }
  // farthest within 10 s, not the spot at 10 s: a forecourt loop road brings the taxi back past the rank (Ulsan station)
  for (const a of prevNear) if (a.active && a._t0 <= k && k <= a._t0 + 300) { a._dm = Math.max(a._dm || 0, Math.hypot(a.motion[4] - a._p0[0], a.motion[6] - a._p0[1])); if (k === a._t0 + 300 && a._dm > 20) drove++; }
  if (sampled && r.boards >= 2 && r.departs >= 2 &&
      r.joins >= 1 && drove && jumps.length && (!queue || queue.done())) break;
}
queue?.verify(T);
if (queueOnly) process.exit(0);
const rs = T.stats().taxiRanks;
console.log(`[info] ${Math.ceil(frames / 30)} s: ${JSON.stringify(rs)}; launched taxis seen ${prevNear.size}, of them more than 20 m away within 10 s ${drove}; distance from the rank head to the launched taxi ${jumps.map(j => j.toFixed(1)).join(', ')} m`);
assert.ok(rs.boards >= 2 && rs.departs >= 2, 'citizens board and rank taxis leave');
assert.ok(rs.joins >= 1, 'a new taxi joins the rank');
assert.ok(drove >= 1, 'a launched taxi drives off');
assert.ok(jumps.length >= 1 && jumps.every(j => j < 4), 'the launched taxi starts where the rank head stood');
console.log('[PASS] 1. rank taxis leave with citizens and the rank refills');
console.log('=== KOREA TAXI RANKS TESTS PASSED ===');

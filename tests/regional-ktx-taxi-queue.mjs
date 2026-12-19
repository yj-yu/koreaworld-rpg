// [BLDG-A] V54 regional KTX station taxi queues (rest-veh rank taxis, runtime public/traffic-ext/regional.js createTaxiRanks; built in V30
//   by bldg-b, tests/regional-taxi-stands.mjs and tests/korea-taxi-ranks.mjs cover boarding, departure and refill). This test checks
//   what those do not: the queue moves up. At Busan, Dongdaegu, Daejeon and Gwangju-Songjeong stations, each time a rank head pulls
//   out with a citizen, 5 s later (RANK_SHIFT 4 s ease) a rank taxi stands where the head stood (within 1.5 m) and the others of that
//   rank each moved about one place towards it (4 to 8 m, the bake gap 5.6 m), none further; rank taxis keep the plain taxi body colours
//   (traffic-meta agentSpec taxi colours and per-city taxiPal). Estimated behaviour. Stand-in citizens as in tests/korea-taxi-ranks.mjs.
// Run: node tests/regional-ktx-taxi-queue.mjs (all four), or node tests/regional-ktx-taxi-queue.mjs lat lon (one station)
import { execFileSync } from 'node:child_process';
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
const STATIONS = [['busan', 35.11702, 129.04134], ['dongdaegu', 35.88047, 128.62825], ['daejeon', 36.33377, 127.43212], ['gwangju-songjeong', 35.13815, 126.79279]];
if (process.argv.length < 4) {
  const res = [];
  for (const [name, la, lo] of STATIONS) {
    const o = execFileSync(process.execPath, [new URL(import.meta.url).pathname, String(la), String(lo)], { encoding: 'utf8', maxBuffer: 1 << 24 });
    const line = o.split('\n').find(l => l.startsWith('[result]'));
    console.log(`[info] ${name}: ${line}`);
    res.push(name + ' ' + line.slice(9));
  }
  console.log(`[PASS] regional KTX taxi queues move up: ${res.join('; ')}`);
  process.exit(0);
}
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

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

const taxiIM = scene.getObjectByName('traffic-taxi'), M = new THREE.Matrix4(), V = new THREE.Vector3(), C = new THREE.Color();
const slotPos = () => { const o = []; for (let i = taxiIM.pk0; i < taxiIM.count; i++) { taxiIM.getMatrixAt(i, M); V.setFromMatrixPosition(M); o.push([V.x, V.y, V.z]); } return o; };
// generic livery: every drawn rank taxi colour is one of the plain taxi body colours, the agentSpec taxi colours or the per-city
// traffic-meta taxiPal (scripts/patches/taxi-colours.mjs; no marks), linear as setHex stores them
const pal = [...trafficMeta.agentSpec.find(r => r[0] === 'taxi')[6], ...Object.values(trafficMeta.taxiPal || {}).flat()].map(h => new THREE.Color().setHex(h));
let offPal = 0, drawn = 0;
for (let i = taxiIM.pk0; i < taxiIM.count; i++) { taxiIM.getMatrixAt(i, M); V.setFromMatrixPosition(M); if (V.y < -9000) continue; drawn++; taxiIM.getColorAt(i, C); if (!pal.some(p => Math.abs(p.r - C.r) + Math.abs(p.g - C.g) + Math.abs(p.b - C.b) < 0.02)) offPal++; }
let before = slotPos(), lastDep = 0;
const checks = [], pend = [];
for (let k = 0; k < 300 * 30 && checks.length < 3; k++) {
  frame(); walk(1 / 30);
  const r = T.stats().taxiRanks;
  if (r.departs > lastDep) {
    lastDep = r.departs; const now = slotPos(), gone = before.findIndex((p, i) => p[1] > -9000 && now[i][1] < -9000);
    if (gone >= 0) {
      const h = before[gone], mem = [];
      for (let i = 0; i < now.length; i++) if (i !== gone && now[i][1] > -9000 && Math.hypot(now[i][0] - h[0], now[i][2] - h[2]) < 45) mem.push([i, now[i][0], now[i][2]]);
      pend.push({ k: k + 150, h, mem });
    }
  }
  for (const p of pend.filter(p => p.k === k)) {
    const now = slotPos(), mv = p.mem.map(([i, x, z]) => Math.hypot(now[i][0] - x, now[i][2] - z));
    const atHead = Math.min(...p.mem.map(([i]) => Math.hypot(now[i][0] - p.h[0], now[i][2] - p.h[2])), Infinity);
    checks.push({ atHead, moved: mv.filter(d => d >= 4 && d <= 8).length, far: mv.filter(d => d > 8).length, n: mv.length });
  }
  if (k % 15 === 0) before = slotPos();
  if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
}
console.log(`[info] ${JSON.stringify(T.stats().taxiRanks)}; ${drawn} rank taxis drawn, ${offPal} off the taxi palette; departures checked ${checks.length}: ${checks.map(c => `head spot ${c.atHead.toFixed(1)} m, ${c.moved} of ${c.n} moved one place, ${c.far} further`).join(' | ')}`);
assert.equal(offPal, 0, 'rank taxis keep the generic taxi palette');
assert.ok(checks.length >= 1, 'a rank head pulled out');
const good = checks.filter(c => c.atHead < 1.5 && c.moved >= 1 && c.far === 0);
assert.ok(good.length >= 1 && good.length >= checks.length - 1, `the queue moves up after a departure (${good.length} of ${checks.length})`);
console.log(`[result] ${good.length} of ${checks.length} departures: next taxi at the head spot ${Math.max(...good.map(c => c.atHead)).toFixed(1)} m, ${good.reduce((s, c) => s + c.moved, 0)} taxis moved one place`);

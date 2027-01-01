// V38 regional bus labels players see (gpu-a shots-1212-t C: the ride toast read '심야 추정 2' / 'Night estimated 2').
//   src/traffic/index.js busLine keeps lineNo / lineName as the data label (with 추정, as tests/korea-regional-traffic.mjs and
//   tests/regional-night-buses.mjs check) and sets showNo / showName from public/traffic-ext/regional.js routeShow / nightShow;
//   every player-facing site (board, alight and near toasts, traffic.riding, nearestBus, quests, bus stop ETA list, phone) uses the shown label.
//   Real Seomyeon (Busan) roads and stops, offline, the harness of tests/regional-night-buses.mjs (copied).
//   noon and 23:30: every regional bus shows a label without 추정 / estimated; day: a plain number; night: N + number, name '심야 ...';
//     different routes show different numbers; boarding, the near-bus toast and alighting toasts carry no 추정
//   Seoul (before the regional graph): the shown label is lineNo / lineName unchanged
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
  if (s.startsWith('bus/')) return { ok: false, status: 404 }; // 추정 노선의 표시를 본다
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
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  const [gx, gz] = f.slice(3, -5).split('_').map(Number);
  if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
assert.ok(xs.length > 30, `real Seomyeon bus stops (${xs.length})`);
const toasts = [];
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines, onToast: m => toasts.push(String(m)) });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const EST = /추정|estimated/i;
// Seoul: shown label = data label
{ const sb = T.agents.filter(a => a.isBus && a.active); assert.ok(sb.length > 0, 'Seoul buses');
  const nb = T.nearestBus(sb[0].motion ? { x: sb[0].motion[4], z: sb[0].motion[6] } : st.pos, 5);
  assert.ok(nb && nb.showNo === nb.lineNo && nb.showName === nb.lineName, 'Seoul: shown label is the line label'); }
const RX = await import('../public/traffic-ext/regional.js');
const frame = () => T.update(1 / 10, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
const bus = () => T.agents.filter(a => a.isBus && a.active && a.edge?.kr && !a.off);
const run = async (h, s) => { globalThis.__game.hour = h; for (let k = 0; k < s * 10; k++) { if (k % 100 === 99) st.yaw += Math.PI; frame(); if (k % 50 === 0) await new Promise(r => setTimeout(r, 0)); } return bus(); };
const ride = (B, tag) => {
  const b = B[0], P = { x: b.motion[4], z: b.motion[6] };
  // Another line can be right beside a point 300 m from the first bus.
  // Stand 300 m east of the easternmost active bus for the approach toast.
  const east = T.agents.filter(a => a.isBus && a.active).reduce((a, b) => a.motion[4] > b.motion[4] ? a : b);
  toasts.length = 0; st.mode = 'walk'; st.pos.set(east.motion[4] + 300, 0, east.motion[6]);
  assert.equal(T.toggleBusRide(), false, `${tag}: approach does not board`);
  assert.equal(T.riding, null);
  assert.ok(toasts[0]?.includes(east.showNo ?? east.lineNo) && toasts[0].includes('300m'), `${tag}: approach shows the nearby route and distance`);
  st.pos.set(P.x, 0, P.z); assert.equal(T.toggleBusRide(), true, `${tag}: boards`);
  const r = T.riding; assert.ok(r && r.showNo === b.showNo && EST.test(r.lineNo + r.lineName) && !EST.test(r.showNo + r.showName), `${tag}: riding shows the clean label, keeps the data label`);
  assert.equal(T.toggleBusRide(), false, `${tag}: alights`); assert.equal(T.riding, null); st.pos.set(X, 0, Z);
  assert.ok(toasts.length >= 3 && toasts.every(t => !EST.test(t)), `${tag}: toasts ${JSON.stringify(toasts)}`);
  return toasts.slice();
};
const check = (B, tag, re) => {
  assert.ok(B.length >= 1, `${tag}: buses`);
  for (const a of B) assert.ok(EST.test(a.lineNo + a.lineName) && !EST.test(a.showNo + a.showName) && re.test(a.showNo) && a.showName.includes('~'), `${tag}: ${a.lineNo} / ${a.lineName} shows ${a.showNo} / ${a.showName}`);
  const by = new Map(); for (const a of B) { if (by.has(a.showNo)) assert.equal(by.get(a.showNo), a.krt, `${tag}: one number per route`); by.set(a.showNo, a.krt); }
};
const day = await run(12.5, 60); check(day, 'noon', /^\d+$/); const dayL = [...new Set(day.map(a => a.showNo))].join(' '); const dt = ride(day, 'noon');
const night = await run(23.5, 120); check(night, '23:30', /^N\d+$/); assert.ok(night.every(a => a.showName.startsWith('심야 ')), 'night names'); const nt = ride(night, '23:30');
// fallbacks for routes without show labels, and the data label untouched
assert.deepEqual(RX.routeShow({ est: 2, no: '추정 3', name: 'A ~ B (추정)' }), { no: '3', name: 'A ~ B' });
assert.deepEqual(RX.nightShow({ est: 1, no: '102', name: 'A ~ B (추정)', showNo: '102', showName: 'A ~ B' }), { no: 'N102', name: '심야 A ~ B' });
assert.equal(RX.nightLine({ est: 2, no: '추정 1', name: 'x' }).no, '심야 추정 1');
// display sites read the shown label
for (const [f, s] of [['src/traffic/index.js', "fmt(bT('board', ag), { no: shNo(ag)"], ['public/jobs/bus.js', 'r.showNo ??'], ['public/interact/city-interact.js', 'no: ag.showNo ?? ag.lineNo'], ['public/phone/phone.js', 'lv.showNo ?? lv.lineNo']]) assert.ok(fs.readFileSync(path.join(ROOT, f), 'utf8').includes(s), `${f} shows the clean label`);
console.log(`[info] noon ${day.length} buses, labels ${dayL}; 23:30 ${night.length}, ${[...new Set(night.map(a => a.showNo))].join(' ')}; toasts ${JSON.stringify([dt[1], nt[1]])}`);
console.log(`[PASS] regional route labels: day and night buses, riding, near / board / alight toasts show numbers and names without 추정; the data labels keep it`);
process.exit(0);

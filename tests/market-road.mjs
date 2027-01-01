// 오일장 노점 길 고르기 (shots-1211-j 3번, 정선 아리랑시장에서 노점이 안 보임):
// 가장 가까운 길이 3.4 m 골목이면 노점이 길 밖으로 나가고 화면 밖이었음. 넓은 장 길을 먼저 고르고(pickRoad), 길 폭에 맞춰 놓음(layoutFit),
// 청크가 덜 들어온 순간에는 골목으로 굳히지 않음. 실제 정선 청크(오프라인 빌드, 공식 도로)로 고른 길과 노점 좌표를 확인
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const { createMarketCore, WIDE_W, PICK_R, MIN_SEGS, STALL_GAP } = await import('../public/journey/market-core.js');
const { MARKET_DATA } = await import('../public/journey/market-data.js');
const mc = createMarketCore(MARKET_DATA, toXZ);

// 1. pickRoad: 더 가까운 좁은 골목보다 넓은 길, 짧은 마디와 보행로(c>5) 제외, 줄이 마디 안에 들게 가운데를 당김
const lane = { c: 4, w: 3.4, ax: -50, az: 5, bx: 50, bz: 5 }, wide = { c: 3, w: 8.6, ax: 0, az: 30, bx: 40, bz: 30 };
let r = mc.pickRoad([lane, wide], 0, 0);
assert.equal(r.w, 8.6); assert.ok(Math.abs(r.z - 30) < 1e-9);
assert.ok(Math.abs(r.x - 9.2) < 1e-9, 'centre pulled in so the 18.4 m row stays on the segment');
assert.equal(mc.pickRoad([lane], 0, 0), null, 'no wide road');
assert.equal(mc.pickRoad([{ ...wide, c: 7, w: 10 }], 0, 0), null, 'footways are not market streets');
assert.equal(mc.pickRoad([{ ...wide, bx: 8 }], 0, 0), null, 'short segment');
assert.equal(mc.pickRoad([{ ...wide, az: PICK_R + 5, bz: PICK_R + 5 }], 0, 0), null, 'beyond the pick radius');

// 2. layoutFit: 넓은 길은 두 줄(가장자리 안), 좁은 길은 가운데 한 줄 5칸(노점 깊이 2.8 m 가 길 안)
const stallHalfDepth = 1.4;
for (const w of [WIDE_W, 8.6, 12]) {
  const L = mc.layoutFit({ x: 0, z: 0, dx: 1, dz: 0, w });
  assert.equal(L.length, 10);
  for (const [, z] of L) assert.ok(Math.abs(z) + stallHalfDepth <= w / 2 + 1e-9, `inside the edge on a ${w} m road`);
}
const N = mc.layoutFit({ x: 0, z: 0, dx: 1, dz: 0, w: 3.4 });
assert.equal(N.length, 5); assert.ok(N.every(([x, z]) => z === 0 && Math.abs(x) <= 2 * STALL_GAP + 1e-9), 'one row on the lane centre');
assert.deepEqual(mc.layoutFit({ x: 1, z: 2, dx: 0, dz: 1, w: 12 }), mc.layout({ x: 1, z: 2, dx: 0, dz: 1, w: 12 }), 'wide roads keep the old layout');

// 3. 실제 정선 아리랑시장 근처 공식 도로(오프라인 청크 빌드): 가장 가까운 길은 3.4 m 골목, 고른 길은 8.6 m
const js = mc.markets.find(m => m.name === '정선 아리랑시장');
assert.deepEqual(toLL(js.x, js.z).map(v => +v.toFixed(4)), [37.3807, 128.6608]);
const { CHUNK_SIZE, decodeChunk } = await import('../src/chunk-format.js');
const { createKoreaStreamer } = await import('../src/korea-stream.js');
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const segs = [];
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  const tx = Math.floor(js.x / CHUNK_SIZE), tz = Math.floor(js.z / CHUNK_SIZE);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const b = await kr.buildChunk(tx + dx, tz + dz); if (!b) continue;
    for (const rd of decodeChunk(b.raw).roads) for (let i = 0; i + 3 < rd.pts.length; i += 2) segs.push({ c: rd.c, w: rd.w, ax: rd.pts[i], az: rd.pts[i + 1], bx: rd.pts[i + 2], bz: rd.pts[i + 3] });
  }
} finally { globalThis.fetch = origFetch; }
const near = segs.filter(s => s.c <= 5 && Math.min(Math.hypot(s.ax - js.x, s.az - js.z), Math.hypot(s.bx - js.x, s.bz - js.z)) < PICK_R + 100);
assert.ok(near.length >= MIN_SEGS, 'roads loaded around the market');
const dist = s => { const vx = s.bx - s.ax, vz = s.bz - s.az, L = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((js.x - s.ax) * vx + (js.z - s.az) * vz) / L)); return Math.hypot(js.x - s.ax - vx * t, js.z - s.az - vz * t); };
const nearest = near.reduce((a, b) => (dist(b) < dist(a) ? b : a));
assert.ok(nearest.w < WIDE_W, `the nearest road is a narrow lane (${nearest.w} m), the old pick`);
const pick = mc.pickRoad(near, js.x, js.z);
assert.ok(pick && pick.w >= WIDE_W && pick.d < 60, `a wide road near the spot (${pick?.w} m at ${pick?.d?.toFixed(1)} m)`);
const [pla, plo] = toLL(pick.x, pick.z);
assert.ok(Math.abs(pla - 37.380988) < 2e-5 && Math.abs(plo - 128.660751) < 2e-5, `stall row centre ${pla.toFixed(6)},${plo.toFixed(6)} (given to gpu-a)`);
for (const [x, z] of mc.layoutFit(pick)) assert.ok(Math.abs((x - pick.x) * -pick.dz + (z - pick.z) * pick.dx) + stallHalfDepth <= pick.w / 2 + 1e-6, 'stalls inside the 8.6 m road');

// 4. 화면 경로: roadSegsAround 가 있으면 넓은 길, 근처 길이 덜 들어왔으면 기다림, 충분하면 가장 가까운 길로, 노점 좌표 노출
const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
const at = (y, mo, d, h) => Date.UTC(y, mo - 1, d, h - 9);
const day = at(2026, 12, 12, 10.5);
const scene = new THREE.Scene();
let segsNow = [], nearestQ = 0;
const G = { st: { pos: { x: 0, z: 0 } }, env: { tod: 'noon' }, THREE, scene, heightAt: () => 300,
  streamer: { roadSegsAround: (x, z, rr, c) => (assert.ok(rr === PICK_R && c === 5), segsNow), nearestRoad: (x, z) => (nearestQ++, { x, z, dx: 0, dz: 1, w: 3.4 }) } };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
cd.checkMarket(js.x, js.z, day);
assert.equal(cd.stalls, null, 'few roads loaded yet: wait, do not lock in a lane'); assert.equal(nearestQ, 0);
segsNow = near; cd.checkMarket(js.x, js.z, day);
assert.ok(cd.stalls && cd.stalls.road.w === pick.w && cd.stalls.at.length === 10, 'wide road chosen in the game path');
assert.ok(Math.abs(cd.stalls.at[0][0] - mc.layoutFit(pick)[0][0]) < 1e-9);
cd.dropStalls?.(); if (cd.stalls) cd.checkMarket(js.x + 5000, js.z, day);
assert.equal(cd.stalls, null);
segsNow = near.filter(s => s.w < WIDE_W).slice(0, MIN_SEGS); cd.checkMarket(js.x, js.z, day);
assert.ok(cd.stalls && cd.stalls.at.length === 5 && nearestQ === 1, 'no wide road but roads loaded: nearest lane, one row');
console.log(`[PASS] market road: wide market street over the nearest lane, stalls fitted inside the road, wait for roads, Jeongseon real roads (nearest ${nearest.w.toFixed(1)} m lane, picked ${pick.w} m road at ${pick.d.toFixed(0)} m, row centre ${pla.toFixed(6)},${plo.toFixed(6)})`);

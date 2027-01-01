// 지방 소품 배치가 철도 선로 위에 안 놓임 (node tests/regional-props-rail.mjs). 선로 = public/korea/rw_*.json(scripts/lib/korea-cells.mjs railOf), 선로 바닥 = 가운데선 ±2 m
//  1. 역 둘레 지방 청크 8곳(대구역, 동대구, 부산역, 대전역, 익산, 천안, 수원, 구미) + 칠성시장(가운데 청크 + 이웃 3 × 3, 워커 빌드): 단위 상자 소품
//     corner-stores, apt-grounds(주차,놀이터,경비실,정자,분리수거장,문주), town-fronts, school-yards, market-arcades의 상자 발자국(가운데 + 1 m 격자)이 지상 선로 바닥과 안 겹침. 고가 밑은 따로 셈(정보)
//  2. 지방 버스정류장: 7개 대도시 fitFixedStops 쉘터 발자국(지붕 + 표지 기둥)과 작은 쉘터,기둥(compact, 가운데 1.5 m)이 지상 선로 바닥과 안 겹침
//  3. 시장 아케이드: 1의 9곳에 칠성시장(원 안에 지상 선로 약 1.2 km)을 더해 market-arcades 상자도 같은 판정, 원 안 선로 길이는 정보로 출력
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { railOf, cellOf, inPoly, xz as kxz } from '../scripts/lib/korea-cells.mjs';
import { fitFixedStops } from '../src/props/bus-stop-placement.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SITES = [['daegu-stn', 35.8767, 128.5963], ['dongdaegu', 35.8796, 128.6286], ['busan-stn', 35.1151, 129.0414], ['daejeon-stn', 36.3323, 127.4342], ['iksan', 35.9405, 126.9459], ['cheonan', 36.8098, 127.1462], ['suwon', 37.2664, 127.0001], ['gumi', 36.1281, 128.3311], ['chilseong-market', 35.8748, 128.6054]];
// 선로 점(1 m 간격, 상태) 5 m 격자
const RG = new Map(), seen = new Set();
const addRail = (tx, tz) => { const k = tx + ',' + tz; if (seen.has(k)) return; seen.add(k); for (const [ax, az, bx, bz, s] of railOf(tx, tz)) { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L)); for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, g = Math.floor(x / 5) + ',' + Math.floor(z / 5); (RG.get(g) || RG.set(g, []).get(g)).push([x, z, s]); } } };
// 회전 사각형(가운데, yaw, 반폭 hx, hz) + 여유 m 안 선로 점: 상태 목록
const railIn = (x, z, yaw, hx, hz, m) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), r = Math.hypot(hx, hz) + m, out = new Set();
  for (let i = Math.floor((x - r) / 5); i <= Math.floor((x + r) / 5); i++) for (let j = Math.floor((z - r) / 5); j <= Math.floor((z + r) / 5); j++) for (const [px, pz, st] of RG.get(i + ',' + j) || []) {
    const dx = px - x, dz = pz - z, lx = c * dx - s * dz, lz = s * dx + c * dz;
    if (Math.abs(lx) <= hx + m && Math.abs(lz) <= hz + m) out.add(st);
  }
  return out;
};
const origFetch = globalThis.fetch;
const raws = [], need = new Map();
for (const [label, lat, lon] of SITES) { const [wx, wz] = toXZ(lat, lon), tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) need.set(`${tx + a},${tz + b}`, [tx + a, tz + b]); raws.push({ label, tx, tz }); }
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const bufs = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const [k, [tx, tz]] of need) { assert.ok(!manifest.chunks[k], `${k} regional`); bufs.set(k, (await kr.buildChunk(tx, tz)).raw); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const [k, buf] of bufs) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } }); assert.equal(last?.type, 'built', k); built.set(k, { coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, lin: rp.lin };
const PROPS = {};
for (const n of ['corner-stores', 'apt-grounds', 'town-fronts', 'school-yards', 'market-arcades']) PROPS[n] = (await import(`../public/props/${n}.js`)).make(L);
const mk = PROPS['market-arcades'].circlesOf({ manifest });
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1)); return g; };
// 1
const res = { props: {}, sites: {} };
for (const s of raws) {
  const cc = new ChunkCollider(), nb = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = `${s.tx + a},${s.tz + b}`, c = built.get(k); cc.setChunk(k, c.coll); nb.push(c); addRail(s.tx + a, s.tz + b); }
  const c = built.get(`${s.tx},${s.tz}`);
  const blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const ctx = { tx: s.tx, tz: s.tz, coll: c.coll, roads, rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H: () => 0, shop: c.shop ? makeGeo(c.shop) : null, mk };
  let railPts = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) railPts += railOf(s.tx + a, s.tz + b).length;
  res.sites[s.label] = railPts;
  for (const [n, M] of Object.entries(PROPS)) {
    const items = M.place(ctx), r = res.props[n] ||= { items: 0, near15: 0, onTrack: [], underViaduct: 0 };
    r.items += items.length;
    for (const it of items) {
      if (!it.s) continue;
      const S = railIn(it.x, it.z, it.yaw || 0, Math.abs(it.s[0]) / 2, Math.abs(it.s[2] ?? it.s[0]) / 2, 2);
      if (railIn(it.x, it.z, it.yaw || 0, Math.abs(it.s[0]) / 2, Math.abs(it.s[2] ?? it.s[0]) / 2, 15).size) r.near15++;
      if (S.has(0) || S.has(2)) r.onTrack.push(`${s.label} ${(O.lat - it.z / O.kz).toFixed(5)},${(O.lon + it.x / O.kx).toFixed(5)} s ${it.s.map(v => +v.toFixed(2)).join('x')}`);
      else if (S.has(1)) r.underViaduct++;
    }
  }
}
// 2
const FP = [];
for (let i = 0; i <= 16; i++) for (let j = 0; j <= 4; j++) FP.push([3.95 * (i / 8 - 1), -1.15 + 2.03 * j / 4]);
for (const u of [4.19, 4.5, 4.81]) for (const v of [-0.515, -0.45, -0.385]) FP.push([u, v]);
const ALL = [];
for (const f of fs.readdirSync('public/korea').filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) for (const q of JSON.parse(fs.readFileSync(path.join('public/korea', f), 'utf8'))) ALL.push({ x: q[0] / 10, z: q[1] / 10, tx: q[2] / 1000, tz: q[3] / 1000 });
const G = new Map(), gk = (x, z) => Math.floor(x / 400) + ',' + Math.floor(z / 400);
for (const q of ALL) { const k = gk(q.x, q.z); (G.get(k) || G.set(k, []).get(k)).push(q); }
const n400 = q => { let n = 0; const i0 = Math.floor(q.x / 400), j0 = Math.floor(q.z / 400); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const p of G.get(i + ',' + j) || []) if (Math.hypot(p.x - q.x, p.z - q.z) < 400) n++; return n; };
const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const ax = P[j], az = P[j + 1], bx = P[i], bz = P[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };
const blockedAt = (x, z) => cellOf(Math.floor(x / 500), Math.floor(z / 500)).b.some(P => inPoly(x, z, P) || edgeD(x, z, P) < 0.45);
const roadsNear = (x, z, R) => { const out = []; for (let a = Math.floor((x - R) / 500); a <= Math.floor((x + R) / 500); a++) for (let b = Math.floor((z - R) / 500); b <= Math.floor((z + R) / 500); b++) for (const [hw, P, c, br] of cellOf(a, b).r) { const pts = []; for (let i = 0; i < P.length; i += 2) pts.push([P[i], P[i + 1]]); out.push({ w: hw * 2, pts, c, bridge: br }); } return out; };
const CITIES = { busan: [129.0596, 35.1577], daegu: [128.596, 35.8694], incheon: [126.705, 37.456], gwangju: [126.917, 35.1479], daejeon: [127.385, 36.351], ulsan: [129.3114, 35.5384], sejong: [127.289, 36.48] };
res.bus = { fitted: 0, compact: 0, onTrack: [] };
for (const [city, [lo, la]] of Object.entries(CITIES)) {
  const [cx, cz] = kxz(lo, la), R = 1200;
  for (let a = Math.floor((cx - R - 60) / 500); a <= Math.floor((cx + R + 60) / 500); a++) for (let b = Math.floor((cz - R - 60) / 500); b <= Math.floor((cz + R + 60) / 500); b++) addRail(a, b);
  const xs = ALL.filter(q => Math.hypot(q.x - cx, q.z - cz) < R + 30).map(q => ({ ...q, v: n400(q) <= 2 ? 1 : undefined }));
  const fit = fitFixedStops(xs, { cx, cz, R, roads: roadsNear(cx, cz, R + 60), isBlocked: blockedAt });
  for (const { f, x, z } of fit.placed) {
    const tl = Math.hypot(f.tx, f.tz), ux = f.tx / tl, uz = f.tz / tl;
    res.bus.fitted++;
    // 쉘터 로컬 u = 길 방향, v = 길에서 안쪽: 발자국 점마다 선로 바닥(±2 m) 안인지
    const on = FP.some(([u, v]) => { const px = x + ux * u - uz * v, pz = z + uz * u + ux * v, S = railIn(px, pz, 0, 0, 0, 2); return S.has(0) || S.has(2); });
    if (on) res.bus.onTrack.push(`${city} ${(O.lat - z / O.kz).toFixed(5)},${(O.lon + x / O.kx).toFixed(5)}`);
  }
  // 작은 쉘터(k 1, 약 2.4 x 1.4 m)/표지 기둥(k 2): 가운데 반경 1.5 m 안이 선로 바닥이면 겹침
  for (const c of fit.compact) { res.bus.compact++; const S = railIn(c.x, c.z, 0, 1.5, 1.5, 2); if (S.has(0) || S.has(2)) res.bus.onTrack.push(`${city} compact ${(O.lat - c.z / O.kz).toFixed(5)},${(O.lon + c.x / O.kx).toFixed(5)}`); }
}
// 3
{
  const MA = await import('../public/props/market-arcades.js'), circles = [...MA.MARKETS, ...MA.MARKETS_BIG];
  res.markets = {};
  for (const [id, la, lo, r] of circles) {
    const [x, z] = toXZ(la, lo);
    for (let a = Math.floor((x - r) / 500); a <= Math.floor((x + r) / 500); a++) for (let b = Math.floor((z - r) / 500); b <= Math.floor((z + r) / 500); b++) addRail(a, b);
    let n = 0;
    for (let i = Math.floor((x - r) / 5); i <= Math.floor((x + r) / 5); i++) for (let j = Math.floor((z - r) / 5); j <= Math.floor((z + r) / 5); j++) for (const [px, pz, st] of RG.get(i + ',' + j) || []) if (st !== 1 && Math.hypot(px - x, pz - z) < r) n++;
    if (n) res.markets[id] = n;
  }
}
for (const [n, r] of Object.entries(res.props)) { assert.ok(r.items > 0, `${n} placed something`); assert.equal(r.onTrack.length, 0, `${n} on the track bed: ${r.onTrack.slice(0, 5).join(' | ')}`); }
assert.equal(res.bus.onTrack.length, 0, `bus shelters on the track bed: ${res.bus.onTrack.slice(0, 5).join(' | ')}`);
// 검출이 살아 있음: 선로 15 m 안 상자가 있음(9곳 모두 선로가 지남)
assert.ok(Object.values(res.sites).every(n => n > 0) && Object.values(res.props).reduce((a, r) => a + r.near15, 0) > 0, 'rail data present and some props near the track');
const sum = Object.entries(res.props).map(([n, r]) => `${n} ${r.items} (15 m: ${r.near15}, under viaduct ${r.underViaduct})`).join(', ');
console.log(`[PASS] regional-props-rail 9 station areas: ${sum} | bus shelters ${res.bus.fitted} + compact ${res.bus.compact} in 7 cities | market circles with track inside ${JSON.stringify(res.markets)}`);

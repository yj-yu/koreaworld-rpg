// 큰 지방 시장 아케이드 더(public/props/market-arcades.js MARKETS_BIG: 국제, 양동, 대전 중앙, 칠성) 검사 (node tests/regional-market-arcades-big.mjs)
//  1. 근거: 원 안에 시장 이름 줄기가 든 저장소 가게 표지(m_, buildChunk signs) 또는 버스 정류장 이름(public/korea bs_)이 1개+,
//     food-data 좌표가 있는 시장(칠성, 대전 중앙)은 그 좌표가 원 안. 지방 청크, 원끼리(기존 MARKETS 포함) 겹치지 않음
//  2. 시장마다 지방 3×3(워커 빌드) 배치: 아케이드 줄 1+, 지붕 칸마다 그 시장 원 안(+8m), 등급 3~5 폭 ≤ 8m 골목에서 6m 안,
//     양 처마 0.6m 바깥에 건물, 처마 ≥ 지반 + 4.2, ≤ 낮은 이웃 옥상 − 0.6, 칸마다 철골 8. 결정적
//  3. 원 두 개가 겹치면 골목은 한 번만(같은 원을 두 번 넣어도 배치가 같음)
//  4. 런타임 원 목록(circlesOf) = MARKETS + MARKETS_BIG
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const { MARKETS, MARKETS_BIG, make } = await import('../public/props/market-arcades.js');
const { FOOD_DATA } = await import('../public/journey/food-data.js');
assert.deepEqual(MARKETS_BIG.map(m => m[0]), ['busan-gukje', 'gwangju-yangdong', 'daejeon-jungang', 'daegu-chilseong']);
const KR = 'public/korea', stops = [];
for (const f of fs.readdirSync(KR).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) for (const s of JSON.parse(fs.readFileSync(path.join(KR, f), 'utf8'))) stops.push([s[0] / 10, s[1] / 10, String(s[4] || '').replace(/\s+/g, '')]);
const foodM = [];
JSON.stringify(FOOD_DATA).replace(/\["([^"]*시장)","m",(3\d\.\d+),(12\d\.\d+)/g, (_, n, la, lo) => { foodM.push([n.replace(/\s+/g, ''), +la, +lo]); return ''; });
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const SITES = MARKETS_BIG.map(([id, la, lo, r, stem]) => { const [x, z] = toXZ(la, lo); return { id, x, z, r, stem, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] }; });
const evidence = {};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  // 1
  for (const st of SITES) {
    const re = new RegExp(st.stem);
    assert.ok(!manifest.chunks[`${st.TX},${st.TZ}`], `${st.id} is regional`);
    let sg = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const ch = await kr.buildChunk(st.TX + dx, st.TZ + dz);
      st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: ch.raw });
      for (const s of ch.signs || []) if (Math.hypot(s[0] - st.x, s[1] - st.z) <= st.r && re.test(String(s[4] || '').replace(/\s+/g, ''))) sg++;
    }
    const bs = stops.filter(([x, z, n]) => Math.hypot(x - st.x, z - st.z) <= st.r && re.test(n)).length;
    const fd = foodM.filter(([n]) => re.test(n));
    for (const [n, la, lo] of fd) { const [fx, fz] = toXZ(la, lo); assert.ok(Math.hypot(fx - st.x, fz - st.z) <= st.r, `${st.id}: food-data ${n} inside the circle`); }
    evidence[st.id] = { signs: sg, stops: bs, food: fd.length };
    assert.ok(sg + bs >= 1, `${st.id}: a repo sign or bus stop carrying the market name inside the circle`);
  }
} finally { globalThis.fetch = origFetch; }
{
  const all = [...MARKETS, ...MARKETS_BIG].map(([id, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { id, x, z, r }; });
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) assert.ok(Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z) > all[i].r + all[j].r, `${all[i].id} and ${all[j].id} do not overlap`);
}
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of SITES) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const MA = make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, isBldg: sp.isBldg, warm: sp.warm });
const mk = MA.circlesOf({ manifest });
// 4
assert.deepEqual(mk.map(m => m.id), [...MARKETS, ...MARKETS_BIG].map(m => m[0]), 'circles = MARKETS + MARKETS_BIG');
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const res = {};
for (const st of SITES) {
  const H = (x, z) => 0.002 * (x - st.x) + 0.001 * (z - st.z);
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads), bAt = sp.gridIndex(blds, b => [b.x0, b.z0, b.x1, b.z1]);
  const inB = (x, z) => bAt(x, z).filter(o => sp.pip(x, z, o.pts));
  const m = mk.find(q => q.id === st.id);
  let lanes = 0, panels = 0, span = 0;
  for (const c of st.built) {
    // 2
    // 이 시장 원만(이웃 시장 원, 예: 국제 3×3 안 부평은 따로)
    const ctx = { tx: c.tx, tz: c.tz, roads, H, bAt, mk: [m] }, items = MA.place(ctx);
    assert.deepEqual(MA.place(ctx), items, 'deterministic');
    lanes += MA.placeSteps.last.lanes.length;
    for (const l of MA.placeSteps.last.lanes) span = Math.max(span, l.span);

    const P = items.filter(i => i.t === 0), S = items.filter(i => i.t === 1);
    assert.equal(S.length, 8 * P.length, 'eight steel pieces per panel');
    // 3
    const full = MA.place({ ...ctx, mk });
    assert.deepEqual(MA.place({ ...ctx, mk: [...mk, ...mk.map(q => ({ ...q, id: q.id + '-dup' }))] }), full, 'overlapping circles place a lane once');
    assert.deepEqual(MA.place({ ...ctx, mk: [m, { ...m, id: 'dup' }] }), items, 'same circle twice = once');
    for (const p of P) {
      panels++;
      const nx = Math.cos(p.yaw), nz = -Math.sin(p.yaw), w = p.s[0];
      assert.ok(Math.hypot(p.x - m.x, p.z - m.z) <= m.r + 8, `${st.id}: inside the market circle`);
      let dl = Infinity;
      for (const r of roads) if (r.c >= 3 && r.c <= 5 && r.w <= 8) for (let i = 1; i < r.pts.length; i++) dl = Math.min(dl, segD(p.x, p.z, ...r.pts[i - 1], ...r.pts[i]) - r.w / 2);
      assert.ok(dl <= 6, `${st.id}: panel over a market lane (${dl.toFixed(2)} m off)`);
      const tops = [];
      for (const s of [1, -1]) { const hit = inB(p.x + nx * (w / 2 + 0.6) * s, p.z + nz * (w / 2 + 0.6) * s); assert.ok(hit.length, `${st.id}: building just beyond each eave`); tops.push(Math.min(...hit.map(o => o.top))); }
      assert.ok(p.y >= H(p.x, p.z) + 4.2 - 0.05, 'eave at least 4.2 m up');
      assert.ok(p.y <= Math.min(...tops) - 0.6 + 0.3, 'eave below the lower neighbour roof');
    }
  }
  res[st.id] = { lanes, panels, span: +span.toFixed(1) };
  assert.ok(lanes >= 1 && panels >= 3, `${st.id}: arcade lanes placed ${JSON.stringify(res[st.id])}`);
}
console.log(`[PASS] regional-market-arcades-big evidence ${JSON.stringify(evidence)} | ${Object.entries(res).map(([k, r]) => `${k}: ${r.lanes} lanes, ${r.panels} panels (max span ${r.span} m)`).join(' | ')}`);

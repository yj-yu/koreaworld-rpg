// 지방 판상 동 높이 규칙 = 워커 밑면 기준 검사 (gpu-a shots-1212-a 3: 전주 학교 운동장 2가 오프라인에서도 없음)
// 원인: 워커 충돌체 top = min(꼭짓점 지반 평균, 꼭짓점 평균점 지반) + h(src/chunk-worker.js). school-yards,apt-blocks,apt-grounds는 h를 옥상 − 최저 꼭짓점 지반으로 재서
//   기운 땅에선 h가 실제보다 커짐. 전주 학교 2(워커 높이 22.0m)는 오프라인 지형(DEM 없이 개관 높이, 기복 0.2m)에서 22.2m로 재져 상한 22m를 넘어 운동장이 빠졌음
//  1. 합성 경사(지반 = 0.03z + 0.01x): 워커 밑면 + 22m 학교 = 운동장(옛 식으로는 22m 넘음), + 22.5m = 없음(상한 유지)
//  2. 합성 경사: 워커 밑면 + 44.9m 판상 아파트 = apt-blocks 배치 + apt-grounds isApt(옛 식으로는 45m 넘음), + 45.3m = 둘 다 없음
//  3. 실제 오프라인 경로: korea-stream buildTerrain(DEM 타일 못 받음 = 오프라인 대체 지형)으로 지반, 워커 top을 같은 식으로 지반만큼 올려
//     전주 학교 2 청크에서 school-yards가 35.824766,127.141000 가까이(120m 안) 운동장을 놓음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { decodeTerrainTile, TERRAIN_TILE_SIZE } from '../src/chunk-decode.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, edge: sp.edge, rnd: rp.rnd, insideWithMargin: rp.insideWithMargin, lin: rp.lin };
const SY = (await import('../public/props/school-yards.js')).make(L), AB = (await import('../public/props/apt-blocks.js')).make(L), AG = (await import('../public/props/apt-grounds.js')).make(L);
// 워커와 같은 밑면
const base = (P, H) => { const n = P.length / 2; let s = 0, x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { s += H(P[i], P[i + 1]); x += P[i]; z += P[i + 1]; } return Math.min(s / n, H(x / n, z / n)); };
const minG = (P, H) => Math.min(...P.filter((_, i) => i % 2 === 0).map((x, i) => H(x, P[i * 2 + 1])));

// 1. 학교
const H1 = (x, z) => 0.03 * z + 0.01 * x;
const sPts = [-30, -7, 30, -7, 30, 7, -30, 7];
const school = h => { const b = { k: 4, top: base(sPts, H1) + h, pts: sPts, x0: -30, z0: -7, x1: 30, z1: 7 }; SY.place({ coll: [b], H: H1, rd: () => false, bAt: () => [b] }); return { b, yards: SY.placeSteps.yards }; };
const s22 = school(22);
assert.ok(s22.b.top - minG(sPts, H1) > 22 + 0.1, 'old measure (lowest vertex) puts a 22 m school over 22 m');
assert.equal(s22.yards.length, 1, '22 m school on sloped ground (worker base): yard');
assert.equal(school(22.5).yards.length, 0, '22.5 m school: none (upper bound kept)');
assert.equal(school(8.8).yards.length, 0, '8.8 m: none (lower bound kept)');

// 2. 아파트
const aPts = [-35, -7, 35, -7, 35, 7, -35, 7];
const apt = h => { const b = { k: 1, top: base(aPts, H1) + h, pts: aPts, x0: -35, z0: -7, x1: 35, z1: 7 }; return { b, n: AB.place({ coll: [b], H: H1, bAt: () => [b] }).length, ok: !!AG.isApt(b, H1) }; };
const a449 = apt(44.9), a453 = apt(45.3);
assert.ok(a449.b.top - minG(aPts, H1) >= 45, 'old measure puts a 44.9 m slab at 45 m or more');
assert.ok(a449.n > 0 && a449.ok, `44.9 m slab on sloped ground: apt-blocks ${a449.n} items, apt-grounds isApt`);
assert.ok(a453.n === 0 && !a453.ok, '45.3 m slab: none');

// 3. 전주 학교 2, 오프라인 지형
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const [wx, wz] = toXZ(35.824766, 127.141), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
const raws = [], tiles = new Map();
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  // DEM,지도 타일 등 외부 요청 = 오프라인처럼 실패
  return new Response(null, { status: 404 });
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`]);
    raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
  }
  const T0 = Math.floor((TX - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE) - 1, T1 = Math.floor((TX + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE) + 1, U0 = Math.floor((TZ - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE) - 1, U1 = Math.floor((TZ + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE) + 1;
  for (let a = T0; a <= T1; a++) for (let b = U0; b <= U1; b++) tiles.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b)));
} finally { globalThis.fetch = origFetch; }
const HT = (x, z) => {
  const t = tiles.get(Math.floor(x / TERRAIN_TILE_SIZE) + ',' + Math.floor(z / TERRAIN_TILE_SIZE)), u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, h = (a, b) => t.heights[b * t.n + a];
  return (h(i, j) * (1 - fu) + h(i + 1, j) * fu) * (1 - fv) + (h(i, j + 1) * (1 - fu) + h(i + 1, j + 1) * fu) * fv;
};
let rng = [Infinity, -Infinity];
for (let dx = -60; dx <= 60; dx += 10) for (let dz = -60; dz <= 60; dz += 10) { const h = HT(wx + dx, wz + dz); rng = [Math.min(rng[0], h), Math.max(rng[1], h)]; }
assert.ok(rng[1] - rng[0] < 2.5, `offline ground around yard 2 is near flat (${(rng[1] - rng[0]).toFixed(2)} m): the step rule was not the cause`);
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built');
    // 노드 워커는 지반 0으로 지으므로 top을 워커와 같은 밑면만큼 올림
    built.push({ ...r, coll: last.coll.map(b => b.pts ? { ...b, top: b.top + base(b.pts, HT) } : b), roads: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const c = built.find(c => c.tx === TX && c.tz === TZ), blds = built.flatMap(n => n.coll.filter(b => sp.isBldg(b) && b.pts)), roads = built.flatMap(n => n.roads);
const ctx = { coll: c.coll, H: HT, rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]) };
SY.place(ctx);
const yards = SY.placeSteps.yards, y2 = yards.find(y => Math.hypot(y.cx - wx, y.cz - wz) < 120);
assert.ok(y2, `school yard 2 placed on the offline terrain (yards ${yards.length})`);
const sch = y2.b, old = sch.top - minG(sch.pts, HT);
console.log(`[PASS] regional-worker-base-height synthetic: 22 m school yard (old measure ${(s22.b.top - minG(sPts, H1)).toFixed(2)} m), 44.9 m slab kept | Jeonju yard 2 offline: ground range ${(rng[1] - rng[0]).toFixed(2)} m, school old measure ${old.toFixed(2)} m, yard ${Math.hypot(y2.cx - wx, y2.cz - wz).toFixed(0)} m from the point`);

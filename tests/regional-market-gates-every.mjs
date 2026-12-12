// 지방 전통시장 입구 문이 자료(market-streets-data.js gates)마다 하나씩 실제로 그려지는지(gpu-a shots-1213-o 2: 대인시장 35.15496, 126.91629 문이 자료에 있는데 안 그려짐)
//   까닭: 그 자료 점이 시장 어귀 가로 길 위라 한쪽 기둥 자리가 늘 차도(등급 ≤ 5)였음. public/props/market-streets.js가 골목 안쪽 0 ~ 8 m, 옆 ±2.5 m 안에서 옮겨 다시 시도
//  워커 빌드(문이 든 청크마다 3 × 3): 자료 문 8곳(자갈치 4, 대인 4)이 모두 그 청크 placeSteps 기록에 있음(옮긴 거리 ≤ 8.4 m)
//  그린 문마다: 두 기둥 자리 건물 밖,차도(등급 ≤ 5) 0.2 m 밖(placeGates 규칙), 가운데 건물 밖, 옮긴 문은 가운데가 길 1 m 안, 기둥 상자가 실제로 결과에 있음
//  자료 점에서 되던 문은 옮기지 않음(옮긴 문은 대인 35.15496 하나뿐), 결정적
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { facesFromShop } from '../src/projecting-signs.js';
import { MARKET_STREETS } from '../public/props/market-streets-data.js';


const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, hash: sp.hash, facesFromShop };
const MS = (await import('../public/props/market-streets.js')).make(L), MA = (await import('../public/props/market-arcades.js')).make(L), MG = (await import('../public/props/market-gates.js')).make(L);
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
// 자갈치,대인시장 문마다 그 문이 든 청크(같은 청크는 한 번)
const sites = [...new Map(MARKET_STREETS.gates.map(g => { const TX = Math.floor(g[0] / CHUNK_SIZE), TZ = Math.floor(g[1] / CHUNK_SIZE); return [TX + ',' + TZ, [TX + ',' + TZ, g[0], g[1]]]; })).values()].map(([id, x, z]) => { return { id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] }; });
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const st of sites) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of sites) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs, shop: last.shop }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); return g; };
const MAm = (await import('../public/props/market-arcades.js')).make(L), mk = MAm.circlesOf({ manifest }), H = () => 0;
const drawn = [];
for (const st of sites) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const c = st.built.find(c => c.tx === st.TX && c.tz === st.TZ), shop = c.shop ? makeGeo(c.shop) : null;
  const ctx = { tx: st.TX, tz: st.TZ, roads, bAt, rd, H, shop, mk };
  const items = MS.place(ctx), rec = JSON.parse(JSON.stringify(MS.placeSteps.last));
  assert.deepEqual(MS.place(ctx), items, 'deterministic');
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const gs = MARKET_STREETS.gates.filter(g => Math.floor(g[0] / CHUNK_SIZE) === st.TX && Math.floor(g[1] / CHUNK_SIZE) === st.TZ);
  assert.equal(rec.gatesAt.length, gs.length, `${st.id}: every data gate in this chunk is drawn (${rec.gatesAt.length}/${gs.length})`);
  gs.forEach((g, k) => {
    const r = rec.gatesAt[k], yaw = g[2], ux = Math.sin(yaw), uz = Math.cos(yaw), nx = uz, nz = -ux;
    assert.ok(Math.hypot(r.x - g[0], r.z - g[1]) <= 8.4 + 1e-6, 'gate moved at most 8.4 m');
    for (const sd of [1, -1]) {
      const px = r.x + nx * r.e * sd, pz = r.z + nz * r.e * sd;
      assert.ok(!inB(px, pz) && !rd(px, pz, 0.2, 5), `${st.id}: pillar off buildings and carriageway`);
      assert.ok(items.some(it => it.t === 0 && Math.abs(it.s[0] - 0.55) < 1e-9 && Math.hypot(it.x - px, it.z - pz) < 1e-6), 'pillar box drawn');
    }
    assert.ok(!inB(r.x, r.z), 'gate centre outside buildings');
    if (r.du || r.dn) assert.ok(rd(r.x, r.z, 1, 9), 'a moved gate stands on a way');
    drawn.push({ g, r });
  });
}
assert.equal(drawn.length, MARKET_STREETS.gates.length, 'all data gates checked');
const moved = drawn.filter(d => d.r.du || d.r.dn);
const [dx, dz] = toXZ(35.15496, 126.91629);
assert.ok(moved.length >= 1 && moved.every(d => Math.hypot(d.g[0] - dx, d.g[1] - dz) < 10), 'only the Daein 35.15496 gate needed moving: ' + moved.map(d => d.g.slice(0, 2).map(v => v.toFixed(0))).join(' | '));
console.log(`[PASS] regional-market-gates-every ${drawn.length}/${MARKET_STREETS.gates.length} gates drawn; moved ${moved.map(d => `du ${d.r.du} dn ${d.r.dn} hw ${d.r.hw}`).join(', ')}`);

// [BLDG-D] gpu-a shots-1214-c 창원 4: 35.2220,128.6825 상남동 큰 상가(대형 마트꼴, 높이 14 m, 2만 m² 넘음) 1층이 맨 회색 벽(가게 띠 없음)
//   public/props/town-fronts.js bigbox 모드(k3, 높이 BB_H ~ DT_TH, 넓이 BB_A 이상, 변 길이 BB_L 이상, 해시 < BB_P, 변 밖 6 m 빈 땅)와 fullb(= fullk + bigbox, 런타임)
//  1. 쏜 자리 블록 변에 bigbox 항목 ≥ 60, 칸 ≥ 15, 항목이 블록 외곽 1.3 m 안, 모든 건물 밖, 차도 밖
//  2. fullb = fullk + bigbox(여러 벌 집합), bigbox 항목은 fullk에 없던 것, 결정적
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['cw2', 35.22219, 128.68336]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);



const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1)); return g; };
const { facesFromShop } = await import('../src/projecting-signs.js'), { placeBoardsSteps } = await import('../src/sidewalk-boards.js'), { lin } = await import('../src/rooftop-props.js');
const TFM = await import('../public/props/town-fronts.js'), TF = TFM.make({ ...L, facesFromShop, placeBoardsSteps, groundIndex: sp.groundIndex, lin }), CS = (await import('../public/props/corner-stores.js')).make(L);
const DTW = new Set([0, 2, 5, 9, 10, 14]), res = {};
let seo = null;

for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const shop = c.shop ? makeGeo(c.shop) : null, ctx = { tx: TX, tz: TZ, coll: c.coll, bAt, rd, H: () => 0, shop };
  const P0 = shop?.attributes.position.array || [], N0 = shop?.attributes.normal.array || [], bf = [];
  for (let v = 0; v + 3 < P0.length / 3; v += 4) bf.push([(P0[v * 3] + P0[v * 3 + 3]) / 2, (P0[v * 3 + 2] + P0[v * 3 + 5]) / 2, N0[v * 3], N0[v * 3 + 2], Math.hypot(P0[v * 3 + 3] - P0[v * 3], P0[v * 3 + 5] - P0[v * 3 + 2])]);
  const all = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b) && b.pts));
  const full = sp.run(TF.placeSteps({ ...ctx, ter: () => true, mode: 'fullk' }));
  const bb = sp.run(TF.placeSteps({ ...ctx, ter: () => true, mode: 'bigbox' })), rec = { ...TF.placeSteps.last };
  const [px, pz] = toXZ(35.22219, 128.68336), blk = all.find(b => sp.pip(px, pz, b.pts));
  assert.ok(blk && blk.k === 3 && blk.top >= TFM.BB_H && blk.top < TFM.DT_TH && (blk.x1 - blk.x0) * (blk.z1 - blk.z0) >= TFM.BB_A, `target big-box block ${JSON.stringify(blk && { k: blk.k, top: blk.top })}`);
  const ed = (x, z, P) => { let m = Infinity; for (let i = 0; i < P.length; i += 2) { const ax = P[i], az = P[i + 1], bx = P[(i + 2) % P.length], bz = P[(i + 3) % P.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; };
  const near = bb.filter(it => ed(it.x, it.z, blk.pts) <= 1.3);
  assert.ok(near.length >= 60 && rec.dtCells >= 15, `bigbox on the block: ${near.length} items, ${rec.dtCells} cells`);
  for (const it of bb) {
    assert.ok([it.x, it.y, it.z, it.yaw, ...it.s].every(Number.isFinite), 'finite');
    assert.ok(!all.some(b => sp.pip(it.x, it.z, b.pts)), 'outside every building');
    assert.ok(!rd(it.x, it.z, 0.3, 6), 'off the carriageway');
  }
  // fullb = fullk + bigbox (여러 벌 집합), 예전 모드는 이 변 그대로(fullk엔 이 블록 1.3 m 안 항목이 bigbox와 안 겹침)
  const key = it => JSON.stringify([it.t, it.x, it.y, it.z, it.yaw, it.s, it.col, it.ph]), cnt = L => { const m = new Map(); for (const it of L) m.set(key(it), (m.get(key(it)) || 0) + 1); return m; };
  const fb = sp.run(TF.placeSteps({ ...ctx, ter: () => true, mode: 'fullb' })), want = cnt([...full, ...bb]), got = cnt(fb);
  assert.equal(fb.length, full.length + bb.length, 'fullb count');
  for (const [k, n] of want) assert.equal(got.get(k), n, 'fullb = fullk + bigbox');
  const fk = new Set(full.map(key));
  assert.ok(bb.every(it => !fk.has(key(it))), 'bigbox items are new');
  assert.deepEqual(sp.run(TF.placeSteps({ ...ctx, ter: () => true, mode: 'bigbox' })), bb, 'deterministic');
  res[id] = { block: { top: blk.top, area: Math.round((blk.x1 - blk.x0) * (blk.z1 - blk.z0)) }, bigbox: bb.length, near: near.length, cells: rec.dtCells, fullk: full.length, fullb: fb.length };
}
console.log('[PASS] regional-bigbox-fronts', JSON.stringify(res));
process.exit(0);

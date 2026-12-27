// [BLDG-D] gpu-a shots-1214-f 창원 5: 35.2220,128.6825, 90° 큰 상가 1층이 bigbox 뒤에도 '조금 나아짐'(진회색 띠 + 기둥, 가게 문,창,간판으로 안 읽힘)
//   public/props/town-fronts.js bigbox 규칙 변(bbE)만 큰 매장 1층: 밝은 진열 유리, 빈 가게 없음, 칸마다 차양, 간판 2.8 ~ BB_SIGN m, 변 전체 밝은 처마 띠
//  1. 쏜 자리 블록: 빈 칸 0, 칸마다 밝은 유리(휘도 > 0.2), 차양 ≥ 칸 × 0.8, 간판 판,글자 = 칸, 처마 띠 = 변 수(휘도 > 0.6, 높이 BB_SIGN + 0.25, 외곽 0.2 m 안)
//  2. 항목이 외곽 1.3 m 안, 모든 건물 밖, 차도 밖. 다른 도심 변(dtx) 유리는 예전 어두운 색(휘도 < 0.1)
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
  const bb = sp.run(TF.placeSteps({ ...ctx, ter: () => true, mode: 'bigbox' })), rec = { ...TF.placeSteps.last };
  const [px, pz] = toXZ(35.22219, 128.68336), blk = all.find(b => sp.pip(px, pz, b.pts));
  const ed = (x, z, P) => { let m = Infinity; for (let i = 0; i < P.length; i += 2) { const ax = P[i], az = P[i + 1], bx = P[(i + 2) % P.length], bz = P[(i + 3) % P.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; };
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const cells = rec.dtCells, glass = bb.filter(it => it.t === 0 && it.s[1] === 2.2), shut = bb.filter(it => it.t === 0 && it.s[1] === 2.5 && it.s[2] === 0.06);
  const awn = bb.filter(it => it.t === 0 && it.p), words = bb.filter(it => it.t === 1), fascia = bb.filter(it => it.t === 0 && it.s[1] === 0.5 && it.s[2] === 0.16);
  assert.equal(rec.dtVacant, 0, 'no vacant big-box cells');
  assert.ok(glass.length === cells && glass.every(it => lum(it.col) > 0.2), `bright display glass ${glass.length}/${cells} lum ${lum(glass[0].col).toFixed(3)}`);
  assert.ok(awn.length >= 0.8 * cells, `awnings ${awn.length}/${cells}`);
  assert.ok(words.length === cells && words.every(it => Math.abs(it.s[1] - (TFM.BB_SIGN - 2.8)) < 1e-9), `sign boards 2.8 to ${TFM.BB_SIGN} m`);
  assert.ok(fascia.length === rec.dtEdges && fascia.every(it => lum(it.col) > 0.6 && Math.abs(it.y - (TFM.BB_SIGN + 0.25)) < 1e-9 && ed(it.x, it.z, blk.pts) <= 0.2), `one light fascia per edge ${fascia.length}/${rec.dtEdges}`);
  assert.ok(bb.every(it => ed(it.x, it.z, blk.pts) <= 1.3 && !all.some(b => sp.pip(it.x, it.z, b.pts)) && !rd(it.x, it.z, 0.3, 6)), 'outline, buildings, carriageway');
  // 도심 변(dtx, 이 규칙 아님)은 상가 재질 면(t 2)
  const dx = sp.run(TF.placeSteps({ ...ctx, ter: () => true, mode: 'dtx' })), dg = dx.filter(it => it.t === 2);
  assert.ok(dg.length > 0 && !dx.some(it => it.t === 0 && it.s[1] === 2.2) && !bb.some(it => it.t === 2), `other downtown bays have the shop front (${dg.length})`);
  res[id] = { cells, glass: glass.length, awnings: awn.length, words: words.length, fascia: fascia.length, items: bb.length, dtxGlass: dg.length, glassLum: +lum(glass[0].col).toFixed(3) };
}
console.log('[PASS] regional-bigbox-retail', JSON.stringify(res));

process.exit(0);

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['gumi', 36.12778, 128.33098], ['andong', 36.56611, 128.7291]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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




// 지형 덮개(런타임 buildTerrain, 오프라인 자료): 1 km 타일을 미리 지어 동기 조회
const ROOT = process.cwd(), f1 = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return new Response(null, { status: 404 }); };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 60) / 1000); a <= Math.floor((TX * 500 + 560) / 1000); a++) for (let b = Math.floor((TZ * 500 - 60) / 1000); b <= Math.floor((TZ * 500 + 560) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
const BY = (await import('../public/props/block-yards.js')).make(L);
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8'))))];
const MK = (await import('../public/props/apt-lots.js')).make(L).circlesOf({ manifest });



const SPDATA = (await import('../public/props/small-parks-data.js')).SMALL_PARKS, PARKS = BY.parksOf(SPDATA);
const Hh = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); if (!t) return 0; const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
// 맨 포장 판 광장 처리(block-yards bare, gpu-a shots-1214-o 구미역 앞,안동 원도심 넓은 회색 판): 자리 가까이 광장(화분 나무,의자,가로등) + 포장 바둑판,
//   bare 끔 = 예전 소품 그대로(모든 예전 소품이 켬 결과에 있음), 결정적, 새 소품은 건물 밖,길 0.5 m 밖, 청크당 늘어남 상한
const res = {};
for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  let bare = [], paves = 0, near = { plaza: 0, paves: 0, trees: 0, lamps: 0, benches: 0 }, maxAdd = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const c = built.get((TX + a) + ',' + (TZ + b));
    const ctx = { tx: TX + a, tz: TZ + b, coll: c.coll, bAt, rd, H: Hh, cover, ex: EX, roads, parks: PARKS, mk: MK, lots: true, plazas: true };
    const on = BY.place({ ...ctx, bare: true }), R = { ...BY.placeSteps.last };
    assert.equal(JSON.stringify(BY.place({ ...ctx, bare: true })), JSON.stringify(on), `${id}: deterministic`);
    const off = BY.place(ctx);
    const cnt = new Map(); for (const it of on) { const k = JSON.stringify(it); cnt.set(k, (cnt.get(k) || 0) + 1); }
    for (const it of off) { const k = JSON.stringify(it), v = cnt.get(k); assert.ok(v, `${id}: bare off item kept`); cnt.set(k, v - 1); }
    const add = on.filter(it => { const k = JSON.stringify(it), v = cnt.get(k); if (v) { cnt.set(k, v - 1); return true; } return false; });
    assert.equal(add.length, on.length - off.length, `${id}: added count`);
    maxAdd = Math.max(maxAdd, add.length);
    assert.ok(R.paves <= 500, `${id}: paving cap per chunk ${R.paves}`);
    for (const it of add) {
      if (it.tree) continue;
      assert.ok(!inB(it.x, it.z), `${id}: bare item in a building ${it.x},${it.z}`);
      if (it.s[1] === 0.02) assert.ok(!rd(it.x, it.z, 0.5, 9, 0, 1) && cover(it.x, it.z) === 0, `${id}: paving off road, urban cover`);
    }
    bare.push(...R.bare); paves += R.paves;
    for (const it of add) if (Math.hypot(it.x - x, it.z - z) < 80) { if (it.s[1] === 0.02) near.paves++; else if (it.tree) near.trees++; else if (it.lh) near.lamps++; else if (it.s[0] === 1.6 && it.s[1] === 0.06) near.benches++; }
  }
  near.plaza = bare.filter(p => Math.hypot(p.x - x, p.z - z) < 80).length;
  const r = res[id] = { bare: bare.length, paves, maxAdd, near };
  assert.ok(near.plaza >= 1 && near.paves >= 20 && near.trees >= 1 && near.benches >= 1, `${id}: plaza treatment at the shot ${JSON.stringify(r)}`);
  assert.ok(maxAdd < 1500, `${id}: added items per chunk ${maxAdd}`);
}
console.log('[PASS] regional-bare-plazas', JSON.stringify(res));
process.exit(0);

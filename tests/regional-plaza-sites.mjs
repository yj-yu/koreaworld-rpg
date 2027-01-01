// [BLDG-D 89] 여수 이순신광장 검사 (node tests/regional-plaza-sites.mjs)
//   gpu-a shots-1215-e 34.7393,127.7362: 넓은 빈 땅이 일반 상가 블록(마당 칸,주차 줄)처럼 읽힘 -> public/props/plaza-sites.js(OSM way 408541855 고리, 나머지 추정)
//  1. 자리: 광장 하나, 가장 깊은 점이 고리 안 변에서 30 m 넘고 bldg-a 깊은 점(34.739270,127.735913) 50 m 안, 받침은 물(덮개 8) 쪽을 봄
//  2. 3 × 3 청크: 결정적, 항목은 제 청크 3 m 안이고 겹침 없음, 판이 고리 면적의 70 % 넘게 덮음, 받침 1, 의자 ≥ 8, 가로등 ≥ 8, 모든 항목이 고리 안(줄눈 2.5 m 여유),
//     의자,가로등이 건물 밖, 바닥(판,줄눈)에 붉은 색 없음
//  3. block-yards: exP(EX_POLYS)에 광장 고리가 들고, 고리 안 마당 항목,칸 0(exP 없으면 있었음 = 증거)
//  4. small-parks create가 광장 층을 2 km 안에서 만들고 update,dispose를 잇는다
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
const SPOTS = [['ys', 34.73927, 127.735913]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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

const PS = await import('../public/props/plaza-sites.js'), PM = PS.make(L), PSITES = PM.sitesOf(O), g = PSITES[0];
const ctxOf = (TX, TZ) => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = built.get((TX + a) + ',' + (TZ + b)); if (q) nb.push(q); }
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  return { nb, c, roads, rd, bAt };
};
// 1
assert.equal(PSITES.length, 1);
const [dx0, dz0] = [(127.735913 - O.lon) * O.kx, -(34.73927 - O.lat) * O.kz];
assert.ok(g.deep[2] > 30 && Math.hypot(g.deep[0] - dx0, g.deep[1] - dz0) < 50 && sp.pip(g.deep[0], g.deep[1], g.P), `deepest point ${g.deep.map(v => v.toFixed(1))}`);
const fy = PM.faceOf(g, cover), wet = [20, 40, 60, 80, 100, 120, 140].filter(r => cover(g.deep[0] + Math.sin(fy) * r, g.deep[1] + Math.cos(fy) * r) === 8).length;
assert.ok(wet >= 1, 'plinth faces the water');
// 2
let area = 0; for (let i = 0, n = g.n; i < n; i++) { const j = (i + 1) % n; area += g.P[2 * i] * g.P[2 * j + 1] - g.P[2 * j] * g.P[2 * i + 1]; } area = Math.abs(area) / 2;
const all = [], rec = { plates: 0, joints: 0, plinth: 0, benches: 0, lamps: 0 };
const [, , , TX, TZ] = SPOTS[0];
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
  const tx = TX + a, tz = TZ + b, { bAt } = ctxOf(tx, tz), ctx = { tx, tz, H: () => 0, bAt, cover, sites: PSITES };
  const out = PM.place(ctx); assert.equal(JSON.stringify(PM.place(ctx)), JSON.stringify(out), 'deterministic');
  for (const k in rec) rec[k] += PM.placeSteps.last[k];
  for (const it of out) { assert.ok(it.x > tx * 500 - 3 && it.x < tx * 500 + 503 && it.z > tz * 500 - 3 && it.z < tz * 500 + 503, 'item within 3 m of its own chunk'); all.push(it); }
  const inB = (x, z) => bAt(x, z).some(q => sp.isBldg(q) && sp.pip(x, z, q.pts));
  for (const it of out) if (it.t === 1 || (it.s[0] === 1.8 && it.s[1] === 0.06)) assert.ok(!inB(it.x, it.z), 'bench and lamp outside buildings');
}
assert.equal(new Set(all.map(i => `${i.t},${i.x.toFixed(2)},${i.z.toFixed(2)},${i.y.toFixed(2)},${i.s.join(':')}`)).size, all.length, 'no duplicate items');
assert.ok(rec.plates * 16 > 0.7 * area && rec.plinth === 1 && rec.benches >= 8 && rec.lamps >= 8, `square ${JSON.stringify(rec)} area ${area.toFixed(0)}`);
for (const it of all) {
  assert.ok(sp.pip(it.x, it.z, g.P) || g.edgeD(it.x, it.z) < 2.5, 'inside the square');
  if (it.t === 0 && it.s[1] <= 0.04) assert.ok(!(it.col[0] > it.col[2] * 1.6 && it.col[0] > 0.15), `no red ${it.col}`);
}
// 3
assert.ok(BY.EX_POLYS.some(r => r === g.P), 'block-yards excludes the square ring');
let in0 = 0, in1 = 0;
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
  const tx = TX + a, tz = TZ + b, { nb, c, roads, rd, bAt } = ctxOf(tx, tz);
  if (nb.length < 9) continue;
  const ctx = { tx, tz, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, mk: MK, lots: true, plazas: true, bare: true };
  const a0 = BY.place(ctx), S0 = BY.placeSteps.last.stalls.slice(), a1 = BY.place({ ...ctx, exP: BY.EX_POLYS }), S1 = BY.placeSteps.last.stalls.slice();
  const inR = q => sp.pip(q.x, q.z, g.P);
  in0 += a0.filter(inR).length + S0.filter(inR).length; in1 += a1.filter(inR).length + S1.filter(inR).length;
}
assert.ok(in0 > 0 && in1 === 0, `block-yards inside the square: before ${in0}, after ${in1}`);
// 4
const srcP = fs.readFileSync('public/props/small-parks.js', 'utf8');
assert.ok(/import \{ make as makePlazaSites, NEAR_ON as PS_ON, NEAR_OFF as PS_OFF \} from '\.\/plaza-sites\.js'/.test(srcP) && /if \(p && scene\) squares\(p\)/.test(srcP) && /psz = PSZ\.create\(o\)/.test(srcP) && /psz\?\.update\(t, p\)/.test(srcP) && /psz\?\.dispose\(\); psz = null;/.test(srcP), 'small-parks hosts the plaza layer');
console.log('[PASS] regional-plaza-sites', JSON.stringify({ ...rec, area: Math.round(area), deep: +g.deep[2].toFixed(1), blockYards: [in0, in1] }));
process.exit(0);

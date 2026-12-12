// 지방 작은 공원 바닥과 면 안 건물 검사(public/props/small-parks.js, scripts/bake-small-parks.mjs), gpu-a shots-1213-h 1: 공원 바닥이 둘레 회색 포장과 같음, 2: 35.86771,128.58771 공원 면 안 건물(파란 지붕 십자꼴)
//  1. 자료: 공원마다 면 고리(3점 이상, 고리 넓이가 자료 넓이와 15 % 안), 면 안 건물이 있는 공원도 소품 바닥 사각이 건물에서 정자,운동 마당,의자 1.5 m, 나무 가운데 3.5 m 밖(굽기 건물)
//  2. 도시마다 공원 청크 3곳 워커 빌드 + placeSteps: 바닥 판이 있음(칸 넓이 합 ≥ 공원 넓이 합 × 0.5), 판 가운데가 면 안, 판 위 점(세계 0.5 m 격자, 가로 0, ±0.5)이 건물 밖,길(등급 ≤ 6) 밖,
//     윗면 = 지반 + 0.04(± 0.02), 풀색(초록이 빨강보다 큼), 정자,운동 마당 5 m 안 흙색, 운동 마당 판이 바닥 판보다 위, 나무 둘레 2.5 m 건물 없음
//  3. 시험 자리 공원(35.86771,128.58771): 바닥 있음, 건물 아래 칸 없음, 소품이 건물 밖 1.5 m(나무 2.5 m)
//  4. 런타임: 상자 수 = 배치 수 ≤ maxCount 16000
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createKoreaStreamer } from '../src/korea-stream.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const CITIES = ['busan', 'daegu', 'incheon', 'gwangju', 'daejeon', 'ulsan', 'sejong'];
import { SMALL_PARKS } from '../public/props/small-parks-data.js';
import { xz, cellOf, inPoly, segD } from '../scripts/lib/korea-cells.mjs';
const [SX, SZ] = xz(128.58771, 35.86771);
const ringOf = p => { const G = p[5], R = []; for (let i = 0; i < G.length; i += 2) R.push(p[0] + G[i] / 10, p[1] + G[i + 1] / 10); return R; };
const areaOf = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1]; return Math.abs(a) / 2; };
const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); return d; };
// 1
execFileSync(process.execPath, ['scripts/bake-small-parks.mjs', '--check'], { stdio: 'pipe' });
let withB = 0;
for (const p of SMALL_PARKS) {
  const R = ringOf(p);
  assert.ok(R.length >= 6 && Math.abs(areaOf(R) - p[2]) <= 0.15 * p[2], `ring ${p[0]},${p[1]} ${areaOf(R).toFixed(0)} vs ${p[2]}`);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < R.length; i += 2) { x0 = Math.min(x0, R[i]); x1 = Math.max(x1, R[i]); z0 = Math.min(z0, R[i + 1]); z1 = Math.max(z1, R[i + 1]); }
  const B = [];
  for (let tx = Math.floor((x0 - 10) / 500); tx <= Math.floor((x1 + 10) / 500); tx++) for (let tz = Math.floor((z0 - 10) / 500); tz <= Math.floor((z1 + 10) / 500); tz++) for (const b of cellOf(tx, tz).b) { let i = 0; for (; i < b.length; i += 2) if (b[i] > x0 - 6 && b[i] < x1 + 6 && b[i + 1] > z0 - 6 && b[i + 1] < z1 + 6) break; if (i < b.length) B.push(b); }
  if (B.some(b => { for (let i = 0; i < b.length; i += 2) if (inPoly(b[i], b[i + 1], R)) return true; return false; })) withB++;
  const F = p[4];
  for (let i = 0; i < F.length; i += 4) {
    const x = p[0] + F[i + 1] / 10, z = p[1] + F[i + 2] / 10, yaw = F[i + 3] * Math.PI / 180, c = Math.cos(yaw), s = Math.sin(yaw);
    const dB = (qx, qz) => Math.min(...B.map(b => inPoly(qx, qz, b) ? -1 : edgeD(qx, qz, b)), Infinity);
    // 소품 바닥 사각(정자 3.1, 운동 마당 4.1 × 2.85, 의자 1.0 × 0.45) 0.5 m 격자가 건물에서 1.5 m 밖, 나무 가운데 3.5 m 밖
    const [hx, hz, m] = [[3.1, 3.1, 1.5], [4.1, 2.85, 1.5], [1.0, 0.45, 1.5], [0, 0, 3.5], [0, 0, 3.5]][F[i]];
    for (let a = -hx; a <= hx + 1e-6; a += hx ? 0.5 : 1) for (let b = -hz; b <= hz + 1e-6; b += hz ? 0.5 : 1) {
      const d = dB(x + c * a + s * b, z - s * a + c * b);
      assert.ok(d >= m - 0.2, `prop ${F[i]} ${d.toFixed(2)} m from a building at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
  }
}
const spot = SMALL_PARKS.find(p => inPoly(SX, SZ, ringOf(p)));
assert.ok(spot, 'shot spot park in the data');
// 2
const pick = [`${Math.floor(spot[0] / 500)},${Math.floor(spot[1] / 500)}`];
for (let c = 0; c < 7; c++) {
  const cnt = new Map(); for (const p of SMALL_PARKS) if (p[3] === c) { const k = `${Math.floor(p[0] / 500)},${Math.floor(p[1] / 500)}`; cnt.set(k, (cnt.get(k) || 0) + 1); }
  pick.push(...[...cnt].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map(e => e[0]));
}
const siteKeys = new Set(pick);
const keys = [...new Set([...siteKeys].flatMap(k => { const [tx, tz] = k.split(',').map(Number), o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${tx + a},${tz + b}`); return o; }))].sort();
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const raws = [];
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const k of keys) { const [tx, tz] = k.split(',').map(Number); raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
} finally { globalThis.fetch = origFetch; }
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
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const SP = (await import('../public/props/small-parks.js')).make(L);
const BY = SP.index(SMALL_PARKS);
const G = { parks: 0, area: 0, cells: 0, ground: 0, earth: 0 };
let spotRes = null;
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz);
  const out = SP.place({ tx: c.tx, tz: c.tz, bAt, rd, H, BY }), st = SP.placeSteps.last;
  const parks = BY.get(`${c.tx},${c.tz}`) || [];
  G.parks += st.parks; G.area += parks.reduce((a, p) => a + p.A, 0); G.cells += st.cells; G.ground += st.ground;
  const gnd = out.filter(it => it.g);
  assert.equal(gnd.length, st.ground, 'ground count');
  for (const it of gnd) {
    assert.ok(parks.some(p => sp.pip(it.x, it.z, p.ring)), 'ground inside a park ring');
    const l = it.s[2] - 0.02, x0 = it.x - l / 2;
    for (let x = Math.ceil(x0 * 2 - 1e-6) / 2; x <= x0 + l + 1e-6; x += 0.5) for (const dz of [-0.5, 0, 0.5]) assert.ok(!inB(x, it.z + dz) && !rd(x, it.z + dz, 0, 6), 'ground off buildings and roads');
    const y0 = it.y + 0.15 + Math.sin(-it.p) * l / 2 * 0, topA = it.y + 0.15 + (-Math.tan(it.p)) * (-l / 2), topB = it.y + 0.15 + (-Math.tan(it.p)) * (l / 2);
    const want = s => Math.max(H(s, it.z - 0.5), H(s, it.z + 0.5)) + 0.04;
    assert.ok(Math.abs(topA - want(x0)) < 0.02 && Math.abs(topB - want(x0 + l)) < 0.02, `ground top ${topA.toFixed(3)} ${want(x0).toFixed(3)} ${y0}`);
    const earth = it.col[0] > it.col[1];
    if (earth) G.earth++; else assert.ok(it.col[1] > it.col[0] && it.col[1] > it.col[2], 'grass tone');
  }
  for (const it of out.filter(i => i.s[0] === 7 && i.s[2] === 4.5)) {
    const pad = it.y + it.s[1] / 2;
    for (const g of gnd) if (Math.abs(g.z - it.z) < 2 && Math.abs(g.x - it.x) < g.s[2] / 2) assert.ok(pad > g.y + 0.15 + 0.02, 'gym pad above the ground');
  }
  for (const it of out.filter(i => i.tree)) for (const [a, b] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) assert.ok(!inB(it.x + a, it.z + b), 'tree 2.5 m clear of buildings');
  const sp0 = parks.find(p => Math.abs(p.x - spot[0]) < 0.01 && Math.abs(p.z - spot[1]) < 0.01);
  if (sp0) {
    const near = blds.filter(b => { for (let i = 0; i < b.pts.length; i += 2) if (sp.pip(b.pts[i], b.pts[i + 1], sp0.ring)) return true; return false; });
    const g0 = gnd.filter(it => sp.pip(it.x, it.z, sp0.ring)), props = out.filter(it => !it.g && sp.pip(it.x, it.z, sp0.ring));
    const dB = (x, z) => Math.min(...near.map(b => sp.pip(x, z, b.pts) ? -1 : edgeD(x, z, b.pts)), Infinity);
    for (const it of props) assert.ok(dB(it.x, it.z) >= (it.tree ? 2.5 : 1.5), `spot park prop ${dB(it.x, it.z).toFixed(2)} m from the building`);
    spotRes = { buildingsInRing: near.length, ground: g0.length, props: props.length, minPropD: Math.min(...props.map(it => dB(it.x, it.z))).toFixed(1) };
  }
}
assert.ok(spotRes && spotRes.buildingsInRing >= 1 && spotRes.ground >= 10, `shot spot park ${JSON.stringify(spotRes)}`);
assert.ok(G.cells >= 0.5 * G.area && G.earth > 0, `ground ${JSON.stringify(G)}`);
// 4
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) }, addTrees: () => () => {} });
const scene = new THREE.Scene(), layer = SP.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks: {} } }, SMALL_PARKS);
const p0 = { x: spot[0], y: 0, z: spot[1] };
for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
const rk = { count: layer.mesh.count, items: layer.items.length, ground: layer.items.filter(i => i.g).length };
assert.ok(rk.count === rk.items && rk.ground > 100 && rk.items <= 16000, `runtime ${JSON.stringify(rk)}`);
layer.dispose();
console.log(`[PASS] regional-small-parks-ground ${SMALL_PARKS.length} parks with rings, ${withB} with a building inside | built ${JSON.stringify(G)} | shot spot park ${JSON.stringify(spotRes)} | runtime ${JSON.stringify(rk)}`);

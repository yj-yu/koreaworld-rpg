// 지방 강변 공원(public/props/river-parks.js + river-parks.json) 검사 (node tests/regional-river-parks.mjs)
//  1. 굽기 --check, 자료: 강 넷(taehwa, geumho, yeongsan, gapcheon), 강마다 OSM 길 20 km 이상, 추정 길은 강마다 전체의 45% 이하, 영산강 길 있음,
//     길 값 범위(종류 0~2, 폭 1~12 m, water ±1, e 0|1), OSM 길 선분 가운데가 둑 자전거길(promenades 강 선) 5 m 밖, 자료에 글(한글) 없음
//  2. 배치(워커 빌드 3 × 3, 강마다 가장 긴 OSM 길 가운데 + 가장 긴 추정 길 가운데 + OSM 운동 기구 점 청크; 가운데 청크만 정밀 검사):
//     결정적, 유한, 길 조각 가운데,양끝이 건물 밖이고 이미 있는 길(등급 ≤ 9) 위 아님, 둑 자전거길 3.5 m 밖, 경사 지형에서 조각 기울기 = 양끝 지반 차,
//     가운데 선은 그려진 조각 위(이웃 청크 조각 포함), 의자,가로등,운동 기구 마당 상자 가운데가 건물,차도(≤ 5) 밖, 의자는 물 쪽(등판 땅 쪽), 가로등은 땅 쪽,
//     선로(고가 아님) 2 m 안 상자 없음, 합계: 조각 300+, 의자 15+, 가로등 25+, 마당 2+, OSM 점 소품 1+
//  3. 런타임: 지방 = 그림(수 = 배치), 서울 청크 = 0, dispose, 번들 URL 적재(자료 둘은 모듈 URL 기준 fetch) streetPoles.life × 6, 메시 이름 river-parks,
//     가로수 층 streetPoles.life × 5 그대로, 서울 청크에만 있으면 자료를 받지 않음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { railOf, segD } from '../scripts/lib/korea-cells.mjs';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const parks = JSON.parse(fs.readFileSync('public/props/river-parks.json', 'utf8')), bike = JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths.json', 'utf8'));
const pairs = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
const lenOf = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
// 1
execFileSync(process.execPath, ['scripts/bake-river-parks.mjs', '--check'], { stdio: 'pipe' });
assert.ok(!/[가-힣]/.test(fs.readFileSync('public/props/river-parks.json', 'utf8')), 'no text in the data');
assert.deepEqual(parks.rivers.map(r => r.id), ['taehwa', 'geumho', 'yeongsan', 'gapcheon']);
const bikeSegs = bike.rivers.flatMap(r => r.paths.map(pairs));
const nearBike = (x, z, d) => bikeSegs.some(P => P.some((p, i) => i && segD(x, z, P[i - 1][0], P[i - 1][1], p[0], p[1]) < d));
const km = {};
for (const r of parks.rivers) {
  let osm = 0, est = 0;
  for (const q of r.paths) {
    assert.ok([0, 1, 2].includes(q.k) && q.w >= 1 && q.w <= 12 && Math.abs(q.water) === 1 && [0, 1].includes(q.e) && q.pts.length >= 4 && q.pts.every(Number.isFinite), 'path values');
    const P = pairs(q.pts), L = lenOf(P);
    if (q.e) est += L; else { osm += L; for (let i = 1; i < P.length; i++) assert.ok(!nearBike((P[i - 1][0] + P[i][0]) / 2, (P[i - 1][1] + P[i][1]) / 2, 5), `${r.id}: OSM path kept off the promenade line`); }
  }
  km[r.id] = [+(osm / 1000).toFixed(1), +(est / 1000).toFixed(1)];
  assert.ok(osm >= 20000 && est <= 0.45 * (osm + est), `${r.id}: OSM ${osm.toFixed(0)} m, estimated ${est.toFixed(0)} m`);
}
// 2 자리
const sites = [];
for (const r of parks.rivers) for (const e of [0, 1]) {
  const q = r.paths.filter(q => q.e === e).sort((a, b) => lenOf(pairs(b.pts)) - lenOf(pairs(a.pts)))[0];
  if (!q) continue;
  const P = pairs(q.pts), m = P[P.length >> 1];
  sites.push({ id: `${r.id}-${e ? 'est' : 'osm'}`, x: m[0], z: m[1] });
}
for (const r of parks.rivers) for (const [x, z] of r.fitness) sites.push({ id: `${r.id}-fit`, x, z, fit: 1 });
for (const s of sites) { s.TX = Math.floor(s.x / CHUNK_SIZE); s.TZ = Math.floor(s.z / CHUNK_SIZE); }
const keys = [...new Set(sites.flatMap(s => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${s.TX + a},${s.TZ + b}`); return o; }))];
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const k of keys) { assert.ok(!manifest.chunks[k]); const [tx, tz] = k.split(',').map(Number); raws.set(k, (await kr.buildChunk(tx, tz)).raw); }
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
  for (const [k, buf] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { coll: last.coll, roads: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const RP = (await import('../public/props/river-parks.js')).make(L);
const P = RP.prepare(parks, bike);
const rail = new Map();
const onRail = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const tx = Math.floor(x / 500) + a, tz = Math.floor(z / 500) + b, k = `${tx},${tz}`; if (!rail.has(k)) rail.set(k, railOf(tx, tz)); for (const [ax, az, bx, bz, s] of rail.get(k)) if (s !== 1 && segD(x, z, ax, az, bx, bz) < r) return true; } return false; };
const HS = (x, z) => 0.004 * x - 0.003 * z + 2 * Math.sin(x * 0.01) * Math.cos(z * 0.013);
const tot = { pieces: 0, dashes: 0, benches: 0, lamps: 0, fits: 0, osm: 0 }, per = {};
const done = new Set();
for (const s of sites) {
  const k0 = `${s.TX},${s.TZ}`;
  if (done.has(k0)) continue; done.add(k0);
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) nb.push(built.get(`${s.TX + a},${s.TZ + b}`));
  const blds = nb.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ctx = { tx: s.TX, tz: s.TZ, bAt, rd, H: () => 0, ...P };
  const items = RP.place(ctx), st = RP.placeSteps.last;
  assert.deepEqual(RP.place(ctx), items, 'deterministic');
  for (const k of Object.keys(tot)) tot[k] += st[k];
  per[s.id] = items.length;
  const pieceCols = [0.46, 0.66, 0.55].map(v => v ** 2.2);
  const pieces = items.filter(it => near(it.s[1], 0.3) && pieceCols.some(c => near(it.col[0], c)));
  for (const it of items) {
    assert.ok([it.x, it.y, it.z, it.yaw, it.p || 0, ...it.s, ...it.col].every(Number.isFinite), 'finite');
    assert.ok(!onRail(it.x, it.z, 2), `${s.id}: item off the track bed`);
    assert.ok(!inB(it.x, it.z), `${s.id}: outside buildings`);
  }
  for (const it of pieces) {
    const L2 = it.s[2] - 0.3, ux = Math.sin(it.yaw), uz = Math.cos(it.yaw);
    for (const f of [-0.5, 0, 0.5]) { const x = it.x + ux * L2 * f, z = it.z + uz * L2 * f; assert.ok(!inB(x, z) && !rd(x, z, 0, 9) && !nearBike(x, z, 3.5), `${s.id}: path piece clear`); }
  }
  for (const it of items.filter(it => !pieces.includes(it) && !near(it.s[1], 0.02))) assert.ok(!rd(it.x, it.z, 0.3, 5), `${s.id}: prop off the carriageway`);
  // 가운데 선: 그려진 조각 위(같은 선, 6 m 안 조각 가운데)
  // (조각 가운데가 이웃 청크일 수 있어 이웃 청크 배치도 같은 3 × 3 자료로)
  const nbPieces = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) nbPieces.push(...RP.place({ ...ctx, tx: s.TX + a, tz: s.TZ + b }).filter(it => near(it.s[1], 0.3) && pieceCols.some(c => near(it.col[0], c))));
  for (const d of items.filter(it => near(it.s[1], 0.02) && near(it.s[2], 2))) assert.ok([...pieces, ...nbPieces].some(p => Math.hypot(p.x - d.x, p.z - d.z) < 6), `${s.id}: dash on a drawn piece`);
  // 경사 지형: 조각 기울기 = 양끝 지반(가로 세 점 최고 + 0.05) 차
  for (const it of RP.place({ ...ctx, H: HS }).filter(it => near(it.s[1], 0.3) && pieceCols.some(c => near(it.col[0], c))).slice(0, 40)) {
    const L2 = it.s[2] - 0.3, ux = Math.sin(it.yaw), uz = Math.cos(it.yaw), w = it.s[0], nx = -uz, nz = ux;
    const top = (x, z) => Math.max(HS(x, z), HS(x + nx * w / 2, z + nz * w / 2), HS(x - nx * w / 2, z - nz * w / 2)) + 0.05;
    const y0 = top(it.x - ux * L2 / 2, it.z - uz * L2 / 2), y1 = top(it.x + ux * L2 / 2, it.z + uz * L2 / 2);
    assert.ok(near(it.p || 0, -Math.atan2(y1 - y0, L2), 1e-6) && near(it.y + 0.15, (y0 + y1) / 2, 1e-6), `${s.id}: piece drapes the ground`);
  }
  // 의자,가로등 쪽: 표본 법선(물 쪽) 기준
  for (const q of P.samples.get(k0) || []) {
    if (q.osm || (q.k !== 'bench' && q.k !== 'lamp')) continue;
    const ln = P.lines[q.line];
    let bd = Infinity, lx = 0, lz = 0;
    for (let i = 1; i < ln.P.length; i++) { const [ax, az] = ln.P[i - 1], [bx, bz] = ln.P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(q.x - px, q.z - pz); if (d < bd) { bd = d; lx = px; lz = pz; } }
    const side = (q.x - lx) * q.nx + (q.z - lz) * q.nz;
    // 굽은 곳은 가까운 점이 표본 자리와 달라 부호만
    if (q.k === 'bench') assert.ok(side > 0, `bench on the water side ${side.toFixed(2)}`);
    else assert.ok(side < 0, `lamp on the land side ${side.toFixed(2)}`);
  }
}
assert.ok(tot.pieces >= 300 && tot.benches >= 15 && tot.lamps >= 25 && tot.fits >= 2 && tot.osm >= 1, `totals ${JSON.stringify(tot)}`);
// 3 런타임
const s0 = sites[0], cc = new ChunkCollider();
for (const [k, c] of built) cc.setChunk(k, c.coll);
function* ways(x, z) { const c = built.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = RP.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks } }, { parks, bike });
  const pp = { x: s0.x, y: 0, z: s0.z };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { n: layer.mesh.count, items: layer.items.length, name: layer.mesh.name };
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.n > 100 && rk.n === rk.items && rk.name === 'river-parks', `runtime ${JSON.stringify(rk)}`);
const rs = await runtime(Object.fromEntries([...built.keys()].map(k => [k, {}])));
assert.equal(rs.n, 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  // 노드 fetch는 file: URL을 못 받음: 모듈이 자기 URL 기준으로 받는 자료만 디스크에서
  globalThis.fetch = async url => { const s = String(url); if (s.startsWith('file:') && /\.json$/.test(s)) { const b = fs.readFileSync(fileURLToPath(s), 'utf8'); return { ok: true, json: async () => JSON.parse(b) }; } return origFetch(url); };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
    const pp = { x: s0.x, y: 0, z: s0.z };
    let m;
    for (let f = 0; f < 6000 && !(m = game.streetPoles.life.life.life.life.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'river-parks.js and its data loaded through the bundle (streetPoles.life x6)');
    assert.ok(scene.getObjectByName('river-parks'), 'mesh name');
    assert.ok(game.streetPoles.life.life.life.life.life.items !== undefined, 'regional-trees layer still at streetPoles.life x5');
    layers.forEach(a => a.dispose());
    // 서울 청크에만 있으면 자료를 받지 않음
    let asked = 0;
    globalThis.fetch = async url => { if (/river-parks\.json/.test(String(url))) asked++; return { ok: false }; };
    const k = Object.keys(manifest.chunks)[0], [stx, stz] = k.split(',').map(Number), g2 = {};
    const l2 = createAllStreetProps({ scene: new THREE.Scene(), streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest }, g2);
    for (let f = 0; f < 300; f++) { for (const a of l2) a.update(1 / 60, { x: stx * 500 + 250, y: 0, z: stz * 500 + 250 }); await new Promise(r => setImmediate(r)); }
    assert.equal(asked, 0, 'no river-parks data fetch while in Seoul');
    l2.forEach(a => a.dispose());
  } finally { delete globalThis.document; globalThis.fetch = origFetch; }
}
console.log(`[PASS] regional-river-parks km [OSM, est] ${JSON.stringify(km)} | centre chunks ${JSON.stringify(per)} totals ${JSON.stringify(tot)} | runtime ${rk.n}`);

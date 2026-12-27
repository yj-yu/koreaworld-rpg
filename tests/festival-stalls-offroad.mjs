// 축제 노점은 차도 밖에만(shots-1212-s 3절: 진주 유등 축제 노점 6동이 차도 위에 서서 차가 그 사이로 다님).
// 모든 축제 자리(festival-data 모든 곳)에서 실제 청크(public/korea 오프라인, korea-stream buildChunk)와 지형 타일(cover, 높이)로 festival-core stallSites 를 돌려
// 노점마다 상자 7x7 점이 차도(c <= CARRIAGE_C) 반폭 + ROAD_CLEAR 밖, 물 아님, 건물 안 아님, 비탈 STALL_SLOPE 안, 서로,등불 기둥과 떨어짐을 따로 확인.
// 예전 배치(차도 가장자리 안,가운데)는 진주에서 6/6 이 차도 위였음. 게임은 여기에 더해 충돌체 차도 판(kindAt) 도 봄
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'public/korea'))) { console.log('[SKIP] festival stalls off road: public/korea tiles not present'); process.exit(0); }
globalThis.fetch = async url => {
  const s = String(url);
  if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  return new Response(null, { status: 404 });
};
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const { FEST_DATA } = await import('../public/journey/festival-data.js');
const FC = await import('../public/journey/festival-core.js');
const { createFestivalCore, segDist, CARRIAGE_C, ROAD_CLEAR, STALL_W, STALL_D, STALL_MIN, STALL_MAX, STALL_SLOPE, POLE_CLEAR } = FC;
const core = createFestivalCore(FEST_DATA, toXZ);
assert.equal(core.fests.length, FEST_DATA.fests.length); assert.ok(FEST_DATA.fests.length >= 15);

const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const rows = [];
let maxMs = 0, jinju = null;
for (const f of core.fests) {
  // 청크(500 m): 자리 둘레 330 m 상자. 도로 [{ c, w, pts: [[x, z]] }](streamer roadWaysAround 모양), 건물 다각형
  const R = 330, ways = [], blds = [];
  for (let tx = Math.floor((f.x - R) / CHUNK_SIZE); tx <= Math.floor((f.x + R) / CHUNK_SIZE); tx++) for (let tz = Math.floor((f.z - R) / CHUNK_SIZE); tz <= Math.floor((f.z + R) / CHUNK_SIZE); tz++) {
    const d = decodeChunk((await kr.buildChunk(tx, tz)).raw);
    for (const r of d.roads) { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); ways.push({ c: r.c, w: r.w, pts }); }
    for (const b of d.buildings) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < b.pts.length; i += 2) { x0 = Math.min(x0, b.pts[i]); x1 = Math.max(x1, b.pts[i]); z0 = Math.min(z0, b.pts[i + 1]); z1 = Math.max(z1, b.pts[i + 1]); } blds.push({ P: b.pts, x0, x1, z0, z1 }); }
  }
  // 등불 길: streamer nearestRoad 와 같은 질의(c <= 5, 250 m 안 가장 가까운 조각)
  let road = null, bd = 250;
  for (const r of ways) if (r.c <= 5) for (let i = 0; i + 1 < r.pts.length; i++) {
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], d = segDist(f.x, f.z, ax, az, bx, bz);
    if (d < bd) { bd = d; const ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez) || 1, t = Math.max(0, Math.min(1, ((f.x - ax) * ex + (f.z - az) * ez) / (L * L))); road = { x: ax + ex * t, z: az + ez * t, dx: ex / L, dz: ez / L, w: r.w }; }
  }
  if (!road) { rows.push(`${f.id}: no road within 250 m (no lanterns, no stalls)`); continue; }
  // 지형 타일(1 km): 물(cover 3), 높이
  const tiles = new Map(), key = (x, z) => Math.floor(x / 1000) + ',' + Math.floor(z / 1000);
  for (const dx of [-300, 0, 300]) for (const dz of [-300, 0, 300]) { const k = key(f.x + dx, f.z + dz); if (!tiles.has(k)) tiles.set(k, decodeTerrainTile(await kr.buildTerrain(Math.floor((f.x + dx) / 1000), Math.floor((f.z + dz) / 1000), undefined, false), 1)); }
  const cell = (x, z) => { const t = tiles.get(key(x, z)); if (!t) return null; const i = Math.min(t.n - 1, Math.max(0, Math.round((x - t.x0) / t.cell))), j = Math.min(t.n - 1, Math.max(0, Math.round((z - t.z0) / t.cell))); return [t, j * t.n + i]; };
  const water = (x, z) => { const c = cell(x, z); return !!c && c[0].cover[c[1]] === 3; };
  const ground = (x, z) => { const c = cell(x, z); return c ? c[0].heights[c[1]] : 0; };
  const inBld = (x, z) => blds.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.P));
  const t0 = performance.now();
  const S = core.stallSites(road, { ways, water, blocked: inBld, ground, center: [f.x, f.z] });
  const ms = performance.now() - t0; maxMs = Math.max(maxMs, ms);

  assert.ok(S.length >= STALL_MIN && S.length <= STALL_MAX, `${f.id}: ${S.length} stalls`);
  const carr = [];
  for (const r of ways) if (r.c <= CARRIAGE_C) for (let i = 0; i + 1 < r.pts.length; i++) carr.push([...r.pts[i], ...r.pts[i + 1], r.w / 2]);
  const poles = core.layout(road).poles;
  let minClear = Infinity;
  for (const [cx, cz, yaw] of S) {
    // 노점 지역 x(가로 STALL_W) = (cos yaw, -sin yaw), 지역 z(깊이 STALL_D) = (sin yaw, cos yaw)
    const ux = Math.cos(yaw), uz = -Math.sin(yaw), vx = Math.sin(yaw), vz = Math.cos(yaw), hs = [];
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      const a = (i / 6 - 0.5) * STALL_W, b = (j / 6 - 0.5) * STALL_D, x = cx + ux * a + vx * b, z = cz + uz * a + vz * b;
      for (const [ax, az, bx, bz, hw] of carr) { const c = segDist(x, z, ax, az, bx, bz) - hw; minClear = Math.min(minClear, c); assert.ok(c >= ROAD_CLEAR - 1e-6, `${f.id}: stall at ${cx.toFixed(1)},${cz.toFixed(1)} reaches a carriageway (${c.toFixed(2)} m from its edge)`); }
      assert.ok(!water(x, z), `${f.id}: stall in water`);
      assert.ok(!inBld(x, z), `${f.id}: stall inside a building`);
      if ((i === 0 || i === 6) && (j === 0 || j === 6)) hs.push(ground(x, z));
    }
    assert.ok(Math.max(...hs) - Math.min(...hs) <= STALL_SLOPE + 0.25, `${f.id}: stall on a slope`);
    // 앞(지역 +z)이 등불 길 쪽
    const side = (cx - road.x) * -road.dz + (cz - road.z) * road.dx, front = vx * -road.dz + vz * road.dx;
    assert.ok(front * side < 0, `${f.id}: counter faces the road`);
    for (const [px, pz] of poles) assert.ok(Math.hypot(px - cx, pz - cz) >= POLE_CLEAR - 1e-9, `${f.id}: stall clear of lantern poles`);
  }
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) assert.ok(Math.hypot(S[i][0] - S[j][0], S[i][1] - S[j][1]) >= Math.hypot(STALL_W, STALL_D), `${f.id}: stalls apart`);
  // 예전 배치(차도 가장자리 1.4 m 안, 좁은 길은 가운데)라면 차도 위: 같은 자리 판정이 받지 않음
  const onOld = [0, (road.w || 6) / 2 - 1.4].filter(b => carr.some(([ax, az, bx, bz, hw]) => segDist(road.x - road.dz * b, road.z + road.dx * b, ax, az, bx, bz) < hw)).length;
  assert.ok(onOld >= 1, `${f.id}: the old stall line lies on the carriageway`);
  if (f.id === 'jinju-lantern') jinju = { n: S.length, w: road.w, sides: new Set(S.map(([x, z]) => Math.sign((x - road.x) * -road.dz + (z - road.z) * road.dx))).size };
  rows.push(`${f.id}: ${S.length} stalls, ${minClear.toFixed(1)} m+ from carriageway edges, ${ms.toFixed(0)} ms`);
}
assert.ok(jinju && jinju.n === STALL_MAX && jinju.sides === 2, 'Jinju: 12 stalls on both sides of the lantern street, off its carriageway');
assert.equal(rows.filter(r => r.includes('stalls,')).length, rows.filter(r => !r.includes('no road')).length, 'all festival sites with a lantern road get stalls'); assert.ok(rows.filter(r => r.includes('stalls,')).length >= 14);
for (const r of rows) if (r.includes('no road')) console.log('[info] ' + r);
assert.ok(maxMs < 400, `stall search stays cheap (max ${maxMs.toFixed(0)} ms)`);
// 게임 연결(city-discovery checkFestStalls): 충돌체 차도 판(kindAt 1, 예: 교차로 앞 넓은 판)도 피함, 도로 격자가 아직이면 기다림, 빈자리가 STALL_MIN 보다 적으면 노점 없음
const THREE = await import('three'), NS = await import('../src/three-ns.js');
const mkEl = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} });
globalThis.document = { createElement: mkEl, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setInterval = () => ({ unref() {} }); globalThis.setTimeout = () => 0;
const jf = core.fests.find(f => f.id === 'jinju-lantern'), RD = { x: jf.x, z: jf.z + 15, dx: 1, dz: 0, w: 5.8 };
let ready = false, apron = 9, kinds = 0, waterAll = false;
const scene = new THREE.Scene();
const collider = { roadReady: () => ready, kindAt: (x, z) => { kinds++; return z < RD.z && z > RD.z - apron ? 1 : 0; }, roofAt: () => -1e9, push: () => null };
const G = { st: { mode: 'walk', pos: { x: jf.x, z: jf.z } }, env: {}, map: { dest: null }, scene, THREE: NS, heightAt: () => 20, coverAt: () => (waterAll ? 3 : 0),
  streamer: { collider, nearestRoad: () => RD, *roadWaysAround() { yield { c: 3, w: 5.8, pts: [[RD.x - 400, RD.z], [RD.x + 400, RD.z]] }; } } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
const oct5 = Date.UTC(2026, 9, 5, 3);
assert.equal(cd.checkFestStalls(jf.x, jf.z, oct5), null, 'waits for the road collision grid');
ready = true;
const st = cd.checkFestStalls(jf.x, jf.z, oct5); await st?.up.ready; const up = scene.userData.streetStalls?.field.rows;
assert.ok(st && up?.length && kinds > 0, 'built once the grid is ready, asking the collider');
const cz = up.map(q => q.z - RD.z);
assert.equal(cz.length, STALL_MAX);
// 길 남쪽 9 m 는 차도 판(kindAt 1): 그쪽 노점은 그 판 밖(+ 깊이 반 + 여유)
for (const d of cz) assert.ok(d > 0 ? d >= 2.9 + ROAD_CLEAR + STALL_D / 2 : d <= -apron - STALL_D / 2, 'clear of the collider carriageway: ' + d.toFixed(2));
// 온통 물이면 노점 없음, 다시 묻지 않음(멀어졌다 오면 다시)
cd.dropFestStalls(); waterAll = true;
assert.equal(cd.checkFestStalls(jf.x, jf.z, oct5), null); kinds = 0;
assert.equal(cd.checkFestStalls(jf.x, jf.z, oct5), null); assert.equal(kinds, 0, 'no retry every poll');
waterAll = false;
assert.equal(cd.checkFestStalls(jf.x, jf.z, oct5), null, 'still skipped while nearby');
cd.checkFestStalls(jf.x + 5000, jf.z, oct5);
assert.ok(cd.checkFestStalls(jf.x, jf.z, oct5), 'tries again after leaving');

assert.ok(!/[\u00b7\u2013\u2014]/.test(fs.readFileSync(path.join(ROOT, 'public/journey/festival-core.js'), 'utf8')));
console.log(rows.join('\n'));
console.log(`[PASS] festival stalls off road: at all ${rows.filter(r => r.includes('stalls,')).length} festival sites with a lantern road (real offline chunks), every stall footprint (7x7 points) is ${ROAD_CLEAR}+ m off every carriageway (c <= ${CARRIAGE_C}), not in water or a building, on level ground, facing the road, clear of poles and each other; Jinju gets ${STALL_MAX} on both pavements; in game also clear of the collider carriageway (kindAt), waits for the road grid, none when too few spots fit; search max ${maxMs.toFixed(0)} ms`);
